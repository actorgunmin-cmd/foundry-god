import { PixelPainter, makeRamp, getBakedSprite, drawBakedSprite } from '../isoSprites.js';
import { SHUTTLE_DOCKS, TRANSIT, ANCHORS } from './archLayout.js';
import { buildMaps, floorZAt } from './archMap.js';
import { ARCH_STATE } from './archBus.js';
import { spline } from './archCinema.js';

export const mix = (a,b,u) => a + (b-a)*u;
export const smooth = u => u * u * (3 - 2 * u);
const cap = u => Math.max(0, Math.min(1,u));
const islandZ = id => buildMaps().islandById.get(id).z;
export function baked(key, gx, gy, z, frame, builder, art = key) {
  return { key, gx, gy, z, draw(ctx, sx, sy, hw) {
    drawBakedSprite(ctx, getBakedSprite('arch-' + art, hw, frame, builder), sx, sy, hw);
  }};
}

export function pixelRect(ctx, sx, sy, k, x, y, w, h, color) {
  const left = Math.round(sx + x*k), top = Math.round(sy + y*k);
  ctx.fillStyle = color;
  ctx.fillRect(left, top, Math.max(1, Math.round(sx + (x+w)*k)-left), Math.max(1, Math.round(sy + (y+h)*k)-top));
}

const navy = '#203345', brass = '#dea954', glass = '#9be7ea';
const paint = makeRamp('#df5647');
function shuttle(frame) {
  const p = new PixelPainter(40,24,20,18);
  const rotor = frame % 4, ramp = Math.floor(frame / 4);
  for (const x of [6,33]) {
    p.rect(x-1,3,3,7,navy);
    const span = [6,4,1,4][rotor];
    p.rect(x-span,2,span*2+1,2,'#83adb8');
    p.rect(x-1,1,3,2,brass);
  }
  p.rect(4,10,32,6,navy);
  p.rect(7,7,25,10,navy);
  p.rect(10,5,19,3,'#d2ede3');
  p.rect(7,9,26,5,'#6897a4');
  for (let i=0;i<6;i++) {
    p.rect(8+i*4,9,3,4,glass);
    p.px(9+i*4,12,navy);
  }
  p.rect(5,14,30,2,'#f1cd82');
  p.rect(10,17,20,2,navy);
  p.rect(17,17,7,2+ramp,brass);
  p.rect(15,19+ramp,11,1,'#f3da9f');
  p.px(4,12,'#fb6356'); p.px(35,12,'#aaffb9');
  return p;
}

function cabin() {
  const p = new PixelPainter(12,14,6,0);
  p.rect(5,0,2,4,navy);
  p.rect(1,3,10,11,navy);
  p.rect(0,4,12,8,paint.mid);
  for (const x of [2,7]) {
    p.rect(x,5,3,4,glass);
    p.rect(x+1,7,2,2,'#ebbc84');
  }
  p.rect(1,10,10,2,paint.hi);
  p.rect(2,12,8,1,paint.lo);
  return p;
}

function lift(frame) {
  const p = new PixelPainter(24,28,12,7);
  for (const x of [5,18]) {
    p.rect(x-1,2,2,5,navy);
    const r = frame ? 2 : 5;
    p.rect(x-r,1,2*r+1,1,'#c0f2ef');
  }
  p.rect(4,6,16,4,navy);
  p.rect(6,5,12,4,brass);
  p.rect(7,6,3,2,glass); p.rect(14,6,3,2,glass);
  p.rect(11,10,1,13,'#878e94');
  p.rect(11,22,5,2,brass); p.rect(15,20,1,3,brass);
  return p;
}

const stops = TRANSIT[2].loop;
const dock = i => SHUTTLE_DOCKS[stops[(i + stops.length) % stops.length]];
const legs = stops.map((_,i) => {
  const a = dock(i), b = dock(i+1);
  return 4 + Math.hypot(b[0]-a[0], b[1]-a[1])/6;
});
const period = legs.reduce((a,b)=>a+b,0);

function shuttleAt(i,t) {
  let clock = (t + i*period/2) % period, leg = 0;
  while (leg < legs.length-1 && clock >= legs[leg]) clock -= legs[leg++];
  const u = smooth(cap((clock-4)/(legs[leg]-4)));
  const axis = k => 0.5 + spline(dock(leg-1)[k],dock(leg)[k],dock(leg+1)[k],dock(leg+2)[k],u);
  const a = islandZ(stops[leg])+24, b = islandZ(stops[(leg+1)%stops.length])+24;
  const z = u < 0.5 ? mix(a,184,smooth(cap(u*4))) : mix(b,184,smooth(cap((1-u)*4)));
  const ramp = clock < 4 ? Math.min(2, Math.floor(Math.min(clock,4-clock)*4)) : 0;
  return baked('shuttle-'+i,axis(0),axis(1),z,Math.floor(t*10)%4 + ramp*4,shuttle,'shuttle');
}

const cable = TRANSIT[1], drone = TRANSIT[3];
const cableZ = u => mix(islandZ(cable.a),islandZ(cable.b),u)+40-72*u*(1-u);
function infrastructure() {
  const [a,b] = [cable.aTile, cable.bTile];
  const [dx,dy] = [b[0]-a[0], b[1]-a[1]];
  const base=islandZ(cable.a);
  return { key:'gondola-cable', gx:a[0]+0.5, gy:a[1]+0.5, z:base, draw(ctx,sx,sy,hw) {
    const k = hw/16, span = Math.max(1,Math.round((dx-dy)*hw));
    for (let x=0;x<=span;x++) {
      const u=x/span, y=(dx+dy)*hw*0.5*u - (cableZ(u)-base)*k;
      pixelRect(ctx,sx+x,sy+y,k,0,0,1,1,navy);
      pixelRect(ctx,sx+x,sy+y,k,0,2,1,1,'#c4b48c');
    }
    for (const u of [0,1]) {
      const x=sx+u*span, y=sy+u*((dx+dy)*hw*0.5-(islandZ(cable.b)-islandZ(cable.a))*k);
      pixelRect(ctx,x,y,k,-2,-40,4,40,navy);
      pixelRect(ctx,x,y,k,-1,-39,1,39,brass);
      pixelRect(ctx,x,y,k,-5,-41,10,3,'#677c83');
      pixelRect(ctx,x,y,k,-4,-3,8,3,navy);
    }
  }};
}

function beamSprite(key,gx,gy,z,green,burst,t) {
  return { key,gx,gy,z,draw(ctx,sx,sy,hw) {
    const k=hw/16, height=burst ? 148 : 96;
    const c=green ? '#84ff99' : '#79f9fa';
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=burst ? 0.35 : 0.12;
    pixelRect(ctx,sx,sy,k,-3,-height,6,height,c);
    ctx.globalAlpha=burst ? 0.8 : 0.32;
    pixelRect(ctx,sx,sy,k,-1,-height,2,height,c);
    for(let j=0;j<height;j+=12) pixelRect(ctx,sx,sy,k,-2,-((j+Math.floor(t*32))%height),4,2,'#efffff');
    const radius=burst ? 3+Math.floor(t*24)%9 : 4;
    pixelRect(ctx,sx,sy,k,-radius,0,radius*2,2,c);
    ctx.restore();
  }};
}

export class ArchTransit {
  constructor() { this.bursts=[]; this.cableClock=0; this.serial=0; }
  burst(dest,actor) {
    const green=dest==='z4';
    const [gx,gy]=green ? ANCHORS.z4.leafPortal : ANCHORS.z7.teleportRing;
    const points=[[gx,gy,islandZ(dest)]];
    if (Number.isFinite(actor?.gx) && Number.isFinite(actor?.gy)) points.push([actor.gx,actor.gy,floorZAt(actor.gx,actor.gy)]);
    for (const [x,y,z] of points) this.bursts.push({key:'burst-'+this.serial++,x,y,z,green,age:0});
    if (this.bursts.length>32) this.bursts.splice(0,this.bursts.length-32);
  }
  update(dt) {
    this.cableClock += dt * (ARCH_STATE.sim.load.rateLimitedCount ? 2 : 1);
    for (const b of this.bursts) b.age+=dt;
    this.bursts=this.bursts.filter(b=>b.age<0.7);
  }
  sprites(t) {
    const time=this.cableClock%30, outward=time<15;
    const pos=smooth(cap((time%15)/6)), u=outward ? pos : 1-pos;
    const l=(1-Math.cos(t*Math.PI/3))/2;
    const coordinate=(route,n,f)=>0.5+mix(route.aTile[n],route.bTile[n],f);
    const beam=TRANSIT[0];
    return [
      infrastructure(),baked('gondola',coordinate(cable,0,u),coordinate(cable,1,u),cableZ(u),0,cabin),
      shuttleAt(0,t),shuttleAt(1,t),
      baked('drone-lift',coordinate(drone,0,l),coordinate(drone,1,l),mix(islandZ(drone.a),islandZ(drone.b),l)+30+18*Math.sin(Math.PI*l),Math.floor(t*9)%2,lift),
      beamSprite('hub-beam',...beam.aTile,islandZ(beam.a),false,false,t),
      beamSprite('z7-beam',...beam.bTile,islandZ(beam.b),true,false,t),
      ...this.bursts.map(b=>beamSprite(b.key,b.x,b.y,b.z,b.green,true,b.age))
    ];
  }
}
