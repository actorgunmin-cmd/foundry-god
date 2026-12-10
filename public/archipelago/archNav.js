import { buildMaps, isWalkable } from './archMap.js';
import { emit } from './archBus.js';
import { updateWind } from './archWind.js';
import { ArchTelemetry } from './archTelemetry.js';
import { ArchTransit } from './archTransit.js';
import { ArchLife } from './archLife.js';
import { ArchFx } from './archFx.js';
import { ArchCinema } from './archCinema.js';

const walkTiles = new Map();
export function pickIslandTile(islandId) {
  const m = buildMaps();
  const island = m.islandById.get(islandId) ?? m.islandByCode.get(Number(islandId));
  if (!island) return null;
  if (!walkTiles.has(island.id)) {
    walkTiles.set(island.id, island.tiles.filter(([x,y]) =>
      m.unitMap[y*m.gridW+x] === island.unitIdx && isWalkable(x,y)));
  }
  const tiles = walkTiles.get(island.id);
  if (!tiles.length) return null;
  const [x,y] = tiles[Math.floor(Math.random()*tiles.length)];
  return { x, y };
}

export function getBridgeOccupants(bridgeId, actors) {
  const m = buildMaps(), bridge = m.bridgeById.get(bridgeId);
  if (!bridge || !actors) return [];
  const result = [];
  for (const a of actors.values?.() ?? Object.values(actors)) {
    if (!Number.isFinite(a?.gx) || !Number.isFinite(a?.gy)) continue;
    const x=Math.round(a.gx), y=Math.round(a.gy);
    if (x<0 || y<0 || x>=m.gridW || y>=m.gridH) continue;
    const index=y*m.gridW+x;
    if (m.unitMap[index]!==bridge.unitIdx) continue;
    // Interpolate toward the neighboring lane tile so crossing feet load the rope smoothly.
    const dx=a.gx-x, dy=a.gy-y;
    let t=m.bridgeT[index];
    for (const [offset,frac] of [[Math.sign(dx),Math.abs(dx)],[Math.sign(dy)*m.gridW,Math.abs(dy)]]) {
      if (m.unitMap[index+offset]===bridge.unitIdx) t+=frac*(m.bridgeT[index+offset]-m.bridgeT[index]);
    }
    result.push({ t:Math.max(0,Math.min(1,t)), weight:Number.isFinite(a.weight) ? Math.max(0,a.weight) : 1 });
  }
  return result;
}

export class ArchipelagoSim {
  constructor(camera = null) {
    this.clock=0;
    this.actors=null;
    this.telemetry=new ArchTelemetry();
    this.transit=new ArchTransit();
    this.life=new ArchLife();
    this.fx=new ArchFx();
    this.cinema=new ArchCinema(camera);
    this.onKey=event=>{
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
          event.target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName)) return;
      if (event.key?.toLowerCase()==='t') {
        this.toggleGrandTour();
        event.preventDefault();
      }
    };
    globalThis.window?.addEventListener('keydown',this.onKey);
  }

  update(dt, agents=[], actorsMap=null, t) {
    const step=Number.isFinite(dt) ? Math.max(0,dt) : 0;
    this.clock=Number.isFinite(t) ? Math.max(0,t) : this.clock+step;
    this.actors=actorsMap;
    updateWind(this.clock);
    this.transit.update(step);
    const list=Array.isArray(agents) ? agents : [];
    this.telemetry.update(step,list,actorsMap,(dest,actor)=>this.transit.burst(dest,actor));
    this.life.update(step,this.clock,list,actorsMap);
    this.fx.update(step);
    this.cinema.update(step);
  }

  getAirSprites(t=this.clock) { return [...this.transit.sprites(t),...this.life.sprites(t)]; }
  getUnitSprites(id,t=this.clock) { return [...this.fx.sprites(id,t),...this.life.shadows(id)]; }
  getBridgeOccupants(id,actors=this.actors) { return getBridgeOccupants(id,actors); }
  pickIslandTile(id) { return pickIslandTile(id); }
  triggerLaunch() { this.telemetry.launch(); }
  triggerSupplyDrop() { emit('supplyDrop',{islandId:'hub'}); }
  toggleGrandTour() { return this.cinema.toggle(); }

  drawFrontFx(ctx,cam,cw,ch,t=this.clock) {
    this.cinema.bind(cam);
    if (this.cinema.active && cam && !cam.setOverride) {
      const pose=this.cinema.pose();
      cam.camGX=pose.gx; cam.camGY=pose.gy; cam.zoomLevel=cam.targetZoom=pose.zoom;
    }
    ctx.save();
    this.fx.front(ctx,cam,cw,ch,t);
    this.cinema.draw(ctx,cw,ch);
    ctx.restore();
  }

  dispose() {
    globalThis.window?.removeEventListener('keydown',this.onKey);
    if (this.cinema.active) this.cinema.toggle();
    this.life.dispose();
  }
}
