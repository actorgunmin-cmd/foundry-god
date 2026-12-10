// FOUNDRY GOD — Complete 104x104 Floating Sky-Archipelago Render Engine (public/archipelago/archRender.js)
// Implements Claude Opus 5.5 ARCHIPELAGO_WORLD_SPEC.md (§1–§9.2) at 60fps pure integer pixels:
//  - Per-island clipped procedural floor chunk baker (reuses shadeFloorTexel from isoTextures.js with 0 edits!)
//  - Depth-sorted render units (13 islands + 11 bridges + 8 decor floating rocks + Codex dynamic air sprites)
//  - Integer-snapped Floating Breath bobbing (unitBobPx) synced across underside, walls, floor, props, agents & plaques!
//  - Bobbing-compensated front-to-back hit-testing for crisp island clicks & Section Inspector Card dimming/highlight!

import { GRID_W, GRID_H, ANCHORS, ISLAND_PALETTE } from './archLayout.js';
import { buildMaps, unitBobPx, sortKey } from './archMap.js';
import { ARCH_STATE } from './archBus.js';
import { ArchipelagoSky } from './archSky.js';
import { getBakedUnderside, drawUndersideOverlay } from './archUnderside.js';
import { getArchWallSprite } from './archWalls.js';
import { drawArchBridge } from './archBridges.js';
import { drawIslandLandmark } from './archLandmarks.js';
import { ArchipelagoEvolution } from './archEvolution.js';
import { shadeFloorTexel } from '../isoTextures.js';
import { drawFootprintShadow, drawPixelLightPool } from '../isoSprites.js';
import { drawBakedProp, drawPropLightPool } from '../isoProps.js';
import { BRAND_THEMES } from '../sprites.js';
import { SECTION_IDENTITY } from '../sectionIdentity.js';
import { drawAgentActivityIcon } from '../isoAmbientAndPortals.js';

const floorCache = new Map();

// Bake one crisp pixel-exact floor surface canvas per island per integer hwPx!
function getBakedIslandFloor(unit, maps, hwPx) {
  const key = `${unit.id}|floor|${hwPx}`;
  const hit = floorCache.get(key);
  if (hit) return hit;

  const hhPx = hwPx >> 1;
  const zoom = hwPx / 16;
  const [x0, y0, x1, y1] = unit.bbox;
  const tw = x1 - x0 + 1, th = y1 - y0 + 1;
  const maxLift = Math.ceil(40 * zoom) + 12;
  const maxDrop = Math.ceil(40 * zoom) + 12;
  const w = (tw + th) * hwPx + 8;
  const h = (tw + th) * hhPx + maxLift + maxDrop;
  const anchorX = th * hwPx + 4;
  const anchorY = maxLift;

  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;

  const setP = (px, py, rgb) => {
    if (px < 0 || px >= w || py < 0 || py >= h) return;
    const i = (py * w + px) * 4;
    data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; data[i + 3] = 255;
  };
  const tint = (rgb, m) => [
    Math.max(0, Math.min(255, Math.round(rgb[0] * m))),
    Math.max(0, Math.min(255, Math.round(rgb[1] * m))),
    Math.max(0, Math.min(255, Math.round(rgb[2] * m)))
  ];

  const sorted = [...unit.tiles].sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]) || a[0] - b[0]);
  const uIdx = unit.unitIdx;
  const sameUnit = (gx, gy) => gx >= 0 && gy >= 0 && gx < GRID_W && gy < GRID_H && maps.unitMap[gy * GRID_W + gx] === uIdx;

  for (const [gx, gy] of sorted) {
    const k = gy * GRID_W + gx;
    const fz = maps.altMap[k];
    const dz = fz - unit.z;
    const lx = gx - x0, ly = gy - y0;
    const cx = anchorX + (lx - ly) * hwPx;
    const cy = anchorY + (lx + ly) * hhPx - Math.round(dz * zoom);

    // Tier riser step (for z4 3-tier hanging garden!)
    if (unit.tiers) {
      const fzL = sameUnit(gx, gy + 1) ? maps.altMap[(gy + 1) * GRID_W + gx] : fz;
      const fzR = sameUnit(gx + 1, gy) ? maps.altMap[gy * GRID_W + (gx + 1)] : fz;
      const drawRiser = (side, dropAp) => {
        const dropPx = Math.round(dropAp * zoom);
        if (dropPx <= 0) return;
        const col = side === 'L' ? [82, 72, 62] : [108, 96, 82];
        for (let sx = 0; sx <= hwPx; sx++) {
          const px = side === 'L' ? (cx - hwPx + sx) : (cx + sx);
          const yt = side === 'L' ? Math.round(cy + (sx / hwPx) * hhPx) : Math.round(cy + hhPx - (sx / hwPx) * hhPx);
          for (let dy = 0; dy <= dropPx; dy++) setP(px, yt + dy, dy < 2 ? [79, 122, 58] : col);
        }
      };
      if (fz > fzL) drawRiser('L', fz - fzL);
      if (fz > fzR) drawRiser('R', fz - fzR);
    }

    const nN = sameUnit(gx, gy - 1);
    const nW = sameUnit(gx - 1, gy);
    const nS = sameUnit(gx, gy + 1);
    const nE = sameUnit(gx + 1, gy);

    // Map local island tile coords cleanly into shadeFloorTexel so signature patterns (crystal pool, sand arena, etc.) sit centered!
    const localGX = gx;
    const localGY = gy;

    for (let py = -hhPx; py <= hhPx; py++) {
      const dy = py / Math.max(1, hhPx);
      const maxDx = Math.floor((1 - Math.abs(dy)) * hwPx);
      for (let px = -maxDx; px <= maxDx; px++) {
        const dx = px / Math.max(1, hwPx);
        const u = Math.max(0, Math.min(31, Math.floor((dx + dy + 1) * 16)));
        const v = Math.max(0, Math.min(31, Math.floor((dy - dx + 1) * 16)));
        let col = shadeFloorTexel(unit.mat || 'corridor', u, v, localGX, localGY, 0);

        // Soft AO along back walls & bright 2ap outer rim highlight on exposed island cliff lips!
        if ((!nN && v < 6) || (!nW && u < 6)) col = tint(col, 0.74);
        if ((!nS && v >= 29) || (!nE && u >= 29)) col = tint(col, 1.18);
        setP(cx + px, cy + py, col);
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  const res = { canvas: c, anchorX, anchorY, originGX: x0, originGY: y0 };
  if (floorCache.size > 40) floorCache.clear();
  floorCache.set(key, res);
  return res;
}

export class ArchipelagoRenderer {
  constructor() {
    this.maps = buildMaps();
    this.sky = new ArchipelagoSky();
    this.evolution = new ArchipelagoEvolution();
    this.lastHwPx = 0;
    this.lastTime = 0;
  }

  // Hit-test screen pixel -> island code (front-to-back with Floating Breath compensation!)
  hitTest(sx, sy, cam, t) {
    const zoom = cam.hwPx / 16;
    const sortedFront = [...this.maps.islands].sort((a, b) => b.sortKey - a.sortKey);
    for (const isl of sortedFront) {
      const bob = unitBobPx(isl, t, zoom, ARCH_STATE.render.reduceMotion);
      // Reverse isometric projection compensating for island's floorZ AND bobbing!
      const pZ = cam.isoToScreen(0, 0, isl.z);
      const dx = sx - pZ.x;
      const dy = (sy - bob) - pZ.y;
      const gx = Math.floor((dx / cam.hwPx + dy / cam.hhPx) * 0.5);
      const gy = Math.floor((dy / cam.hhPx - dx / cam.hwPx) * 0.5);
      if (gx >= 0 && gy >= 0 && gx < GRID_W && gy < GRID_H && this.maps.unitMap[gy * GRID_W + gx] === isl.unitIdx) {
        return { room: isl.code, island: isl, gx, gy };
      }
    }
    return { room: 0, island: null, gx: 52, gy: 52 };
  }

  render(ctx, cw, ch, dpr, cam, t, assets, actors, jensen, sim, opts = {}) {
    const hwPx = cam.hwPx;
    const hhPx = cam.hhPx;
    const zoom = hwPx / 16;
    ARCH_STATE.render.activeHwPx = hwPx;

    const dtEvo = this.lastTime > 0 ? Math.min(0.15, Math.max(0.001, t - this.lastTime)) : 0.016;
    this.lastTime = t;
    this.evolution.update(dtEvo, this.maps.islands, actors);

    if (this.lastHwPx !== hwPx) {
      floorCache.clear();
      this.lastHwPx = hwPx;
    }

    const shake = ARCH_STATE.sim.shakePx ? Math.round(Math.sin(t * 50) * ARCH_STATE.sim.shakePx * dpr) : 0;
    ctx.save();
    if (shake) ctx.translate(shake, 0);

    // 1. L0–L3 Parallax Sky, Stars, Distant Silhouettes, Aether Whale, Sunbeams & Cloud Sea
    this.sky.drawBack(ctx, cam, cw, ch, dpr, t);

    // 2. Collect & Sort All Render Units (13 islands + 11 bridges + 8 decor rocks + Codex air sprites!)
    const renderList = [];
    for (const isl of this.maps.islands) renderList.push({ type: 'island', key: isl.sortKey, ref: isl });
    for (const br of this.maps.bridges) renderList.push({ type: 'bridge', key: br.sortKey, ref: br });
    for (const dc of this.maps.decorList) renderList.push({ type: 'decor', key: dc.sortKey, ref: dc });

    const airSprites = sim?.getAirSprites ? sim.getAirSprites(t) : [];
    for (const a of airSprites) {
      const k = typeof a.key === 'number' ? a.key : ((a.gx + a.gy) + (a.z || 0) / 8);
      renderList.push({ type: 'air', key: k, ref: a });
    }
    renderList.sort((a, b) => a.key - b.key);

    // Group live actors by island code so each island draws its own bobbing agents cleanly
    const actorsByCode = new Map();
    for (const ent of actors.values()) {
      const code = ent.room || 99;
      if (!actorsByCode.has(code)) actorsByCode.set(code, []);
      actorsByCode.get(code).push(ent);
    }

    const inView = (p, pad = 160) => p.x > -pad && p.x < cw + pad && p.y > -pad && p.y < ch + pad;
    const selectedRoom = opts.selectedRoom || 0;
    const showLabels = opts.showLabels !== false;
    const placedTags = [];
    if (cw >= 520 * dpr) {
      const mSize = Math.round(200 * dpr);
      placedTags.push({ x: cw - mSize - Math.round(14 * dpr), y: ch - mSize - Math.round(38 * dpr), w: mSize + Math.round(14 * dpr), h: mSize + Math.round(38 * dpr) });
      placedTags.push({ x: cw - Math.round(340 * dpr), y: 0, w: Math.round(340 * dpr), h: Math.round(52 * dpr) });
      if (selectedRoom) placedTags.push({ x: cw - Math.round(338 * dpr), y: Math.round(40 * dpr), w: Math.round(338 * dpr), h: ch - Math.round(74 * dpr) });
    }
    const placeTag = (rawX, rawY, tagW, tagH) => {
      let tx = Math.max(8 * dpr, Math.min(cw - tagW - 8 * dpr, rawX));
      let ty = Math.max(12 * dpr, Math.min(ch - 36 * dpr, rawY));
      for (let tries = 0; tries < 5; tries++) {
        const hit = placedTags.some((r) => !(tx + tagW + 4 < r.x || tx - 4 > r.x + r.w || ty + tagH + 4 < r.y || ty - 4 > r.y + r.h));
        if (!hit) break;
        ty = Math.max(12 * dpr, ty - (tagH + Math.round(4 * dpr)));
      }
      placedTags.push({ x: tx, y: ty, w: tagW, h: tagH });
      return { tx, ty };
    };

    const maxBubbles = zoom <= 0.55 ? 0 : 4;
    let shownBubbles = 0;
    const animFrame = Math.floor(t * 6);
    const deferredPlaques = [];

    // Helper: draw one floating island completely (underside -> back walls -> floor -> props+agents+unitFX -> front rails -> landmark)
    const drawIsland = (isl) => {
      const [x0, y0, x1, y1] = isl.bbox;
      const pCenter = cam.isoToScreen(isl.cx, isl.cy, isl.z);
      const cullPad = Math.max(240, (x1 - x0 + y1 - y0) * hwPx + 180 * zoom);
      if (!inView(pCenter, cullPad)) return;

      const bob = unitBobPx(isl, t, zoom, ARCH_STATE.render.reduceMotion);
      const origin = cam.isoToScreen(x0, y0, isl.z);
      const uIdx = isl.unitIdx;
      const sameUnit = (gx, gy) => gx >= 0 && gy >= 0 && gx < GRID_W && gy < GRID_H && this.maps.unitMap[gy * GRID_W + gx] === uIdx;
      const isBridgeAdj = (gx, gy) => {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = gx + dx, ny = gy + dy;
          if (nx >= 0 && ny >= 0 && nx < GRID_W && ny < GRID_H) {
            const r = this.maps.roomMap[ny * GRID_W + nx];
            if (r >= 100 && r <= 110) return true;
          }
        }
        return false;
      };

      // ① Baked Floating Island Underside + Animated Overlays (Gyro, Propellers, Vernier Plumes!)
      const under = getBakedUnderside(isl, this.maps, hwPx);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(under.canvas, Math.round(origin.x - under.anchorX), Math.round(origin.y - under.anchorY + bob));
      drawUndersideOverlay(ctx, isl, cam, bob, hwPx, t);

      // ② Baked Island Floor Surface (clipped cleanly to exact non-rectangular silhouette!)
      const fl = getBakedIslandFloor(isl, this.maps, hwPx);
      ctx.drawImage(fl.canvas, Math.round(origin.x - fl.anchorX), Math.round(origin.y - fl.anchorY + bob));

      // ③ Depth-Sorted Back Walls + Props + Live Agents + Codex Unit FX (Waterfalls, Lavafalls, Embers!)
      const drawables = [];

      for (const [gx, gy] of isl.tiles) {
        const fz = this.maps.altMap[gy * GRID_W + gx];
        const isBack = !sameUnit(gx, gy - 1) || !sameUnit(gx - 1, gy);
        const isFront = !sameUnit(gx, gy + 1) || !sameUnit(gx + 1, gy);
        if (isBack && !isBridgeAdj(gx, gy)) {
          const wp = cam.isoToScreen(gx, gy, fz);
          if (inView(wp, hwPx * 4)) {
            // For z10 Colosseum inner ring/center disc, use low 6ap sandstone parapet so the abyss void gap stays wide open!
            const isInnerRing = isl.id === 'z10' && Math.hypot(gx - 50, gy - 93) < 7.8;
            drawables.push({
              depth: gx + gy - 0.45,
              draw: () => {
                const ws = getArchWallSprite(isl.wall, isInnerRing ? 7 : isl.wallH, hwPx, (gx + gy) & 3, animFrame, isInnerRing);
                ctx.drawImage(ws.canvas, Math.round(wp.x - ws.anchorX), Math.round(wp.y - ws.anchorY + bob));
              }
            });
          }
        } else if (isFront && !isBridgeAdj(gx, gy) && ((gx + gy) & 1) === 0 && zoom >= 0.75) {
          const wp = cam.isoToScreen(gx, gy, fz);
          if (inView(wp, hwPx * 3)) {
            drawables.push({
              depth: gx + gy + 0.48,
              draw: () => {
                const ws = getArchWallSprite(isl.wall, isl.railH || 8, hwPx, (gx + gy) & 3, animFrame, true);
                ctx.drawImage(ws.canvas, Math.round(wp.x - ws.anchorX), Math.round(wp.y - ws.anchorY + bob));
              }
            });
          }
        }
      }

      // Island Hero Models & Signature Props (ANCHORS[isl.id])
      const anc = ANCHORS[isl.id];
      if (anc?.props) {
        for (const pr of anc.props) {
          const fz = this.maps.altMap[Math.round(pr.gy) * GRID_W + Math.round(pr.gx)] || isl.z;
          const pp = cam.isoToScreen(pr.gx, pr.gy, fz);
          if (!inView(pp, hwPx * 8)) continue;
          drawFootprintShadow(ctx, pp.x, pp.y + bob, pr.fw || 1, pr.fd || 1, hwPx, hhPx);
          drawPropLightPool(ctx, pr.prop, pp.x, pp.y + bob, hwPx, t);
          drawables.push({
            depth: pr.gx + (pr.fw || 1) * 0.4 + pr.gy + (pr.fd || 1) * 0.4,
            draw: () => drawBakedProp(ctx, pr.prop, pp.x, pp.y + bob, hwPx, t, pr.accent || '#E07850')
          });
        }
      }

      // Codex Unit-Attached FX (waterfalls pouring off z4, lavafalls off z7, steam/embers!)
      const unitFx = sim?.getUnitSprites ? sim.getUnitSprites(isl.id, t) : [];
      for (const fx of unitFx) {
        const fp = cam.isoToScreen(fx.gx, fx.gy, fx.z ?? isl.z);
        drawables.push({
          depth: fx.depth ?? (fx.gx + fx.gy + 0.55),
          draw: () => fx.draw(ctx, fp.x, fp.y + bob, hwPx, t)
        });
      }

      // Live Agents stationed on this island (plus CEO Jensen on z2 COMMAND DECK Airship!)
      const islActors = [...(actorsByCode.get(isl.code) || [])];
      if (isl.code === 2 && jensen) {
        islActors.push({
          gx: jensen.gx, gy: jensen.gy, z: jensen.z || 0, tx: jensen.tx, ty: jensen.ty,
          quip: jensen.quip, quipTimer: jensen.quipTimer, room: 2,
          data: { provider: 'jensen', model: 'CEO 젠슨황', level: 99, isBusy: true }
        });
      }

      for (const ent of islActors) {
        const fz = this.maps.altMap[Math.round(ent.gy) * GRID_W + Math.round(ent.gx)] || isl.z;
        const cp = cam.isoToScreen(ent.gx, ent.gy, fz + (ent.z || 0));
        if (!inView(cp, hwPx * 4)) continue;
        const prov = ent.data?.provider || 'gemini';
        const mdl = String(ent.data?.model || '');
        const label = prov === 'jensen' ? 'CEO 젠슨황'
          : prov === 'hermes' ? '헤르메스 마린'
          : prov === 'claude' ? (/fable/i.test(mdl) ? '클로드 페이블' : '클로드 오푸스')
          : prov === 'codex' ? (/astra/i.test(mdl) ? '코덱스 아스트라' : '코덱스 솔')
          : '제미나이 네온';
        const moving = Math.hypot((ent.tx ?? ent.gx) - ent.gx, (ent.ty ?? ent.gy) - ent.gy) > 0.2;
        const showQ = ent.quipTimer > 0 && ent.quip && (++shownBubbles <= maxBubbles);

        drawables.push({
          depth: ent.gx + ent.gy + 0.25,
          draw: () => {
            const th = BRAND_THEMES[prov] || BRAND_THEMES.gemini;
            const sy = cp.y + bob;
            drawFootprintShadow(ctx, cp.x, sy, 0.7, 0.7, hwPx, hhPx);
            const sw = Math.max(10, Math.round(20 * zoom));
            const shh = Math.max(20, Math.round(40 * zoom));
            const sheet = assets?.characters?.[prov]?.[0]?.sheet;
            if (sheet) {
              const col = moving ? [0, 1, 2, 1][Math.floor(t * 7) % 4] : 1;
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(sheet, col * 16, 0, 16, 32, Math.round(cp.x - sw / 2), Math.round(sy - shh + Math.round(4 * zoom)), sw, shh);
            }
            // Agent nameplate (hidden when labels=0, and hidden in 37.5%/50% overview except CEO Jensen!)
            let tagPos = { tx: cp.x, ty: Math.round(sy - shh - 10 * dpr) };
            if (showLabels && (zoom > 0.6 || prov === 'jensen')) {
              const tag = `${label} Lv.${ent.data?.level || 2}`;
              ctx.font = `bold ${Math.round(10 * dpr)}px "Pretendard", "JetBrains Mono", sans-serif`;
              const tw = Math.ceil(ctx.measureText(tag).width);
              const tagH = Math.round(15 * dpr);
              tagPos = placeTag(Math.round(cp.x - tw / 2 - 5 * dpr), Math.round(sy - shh - 10 * dpr), tw + Math.round(10 * dpr), tagH);
              ctx.fillStyle = 'rgba(7, 10, 16, 0.88)';
              ctx.fillRect(tagPos.tx, tagPos.ty, tw + Math.round(10 * dpr), tagH);
              ctx.fillStyle = th.primary;
              ctx.fillRect(tagPos.tx, tagPos.ty, Math.round(2 * dpr), tagH);
              ctx.fillStyle = th.light || '#FFFFFF';
              ctx.fillText(tag, tagPos.tx + Math.round(5 * dpr), tagPos.ty + Math.round(11.5 * dpr));
            }
            if (!moving && zoom >= 0.75) drawAgentActivityIcon(ctx, cp.x + sw * 0.48, sy - shh * 0.65, zoom * 0.8, t, isl.code, !!ent.data?.isBusy);
            if (showQ) {
              ctx.font = `bold ${Math.round(10.5 * dpr)}px "Pretendard", sans-serif`;
              const qw = Math.ceil(ctx.measureText(ent.quip).width);
              const qW = qw + Math.round(14 * dpr), qH = Math.round(18 * dpr);
              const qp = placeTag(Math.round(cp.x - qW / 2), tagPos.ty - qH - Math.round(4 * dpr), qW, qH);
              ctx.fillStyle = 'rgba(255, 252, 242, 0.96)';
              ctx.fillRect(qp.tx, qp.ty, qW, qH);
              ctx.fillStyle = '#5C4026';
              ctx.fillRect(qp.tx, qp.ty, qW, Math.max(1, Math.round(dpr)));
              ctx.fillRect(qp.tx, qp.ty + qH - Math.max(1, Math.round(dpr)), qW, Math.max(1, Math.round(dpr)));
              ctx.fillStyle = '#1E140B';
              ctx.fillText(ent.quip, qp.tx + Math.round(7 * dpr), qp.ty + Math.round(13 * dpr));
            }
          }
        });
      }

      drawables.sort((a, b) => a.depth - b.depth);
      for (const d of drawables) d.draw();

      // ④ Iconic Island Landmark (Sails, Halo Ring, Windmill, Volcano, Smokestacks, Dome Ribs!)
      drawIslandLandmark(ctx, isl, cam, bob, hwPx, t);

      // ④a Continuous Island Evolution & Live Construction (drones, rising scaffolds, Stage 2..5+ towers & crystals!)
      const busyLead = islActors.find((e) => e.data?.isBusy);
      this.evolution.drawIslandEvolution(ctx, isl, cam, bob, hwPx, t, Boolean(busyLead));

      // ④b Sleek Tapered Active-Agent Sky-Pillar Beacon (smoothly fades upward — ZERO abrupt cut-off!)
      if (busyLead) {
        const provCol = busyLead.data.provider === 'claude' ? '#E07A5F'
          : busyLead.data.provider === 'codex' ? '#22C55E'
          : busyLead.data.provider === 'hermes' ? '#818CF8'
          : '#38BDF8';
        const bp = cam.isoToScreen(isl.cx, isl.cy, isl.z + 4);
        const bx = bp.x, by = bp.y + bob;
        const beamH = Math.round(138 * Math.max(0.55, zoom));
        const baseW = Math.max(6, Math.round(11 * Math.max(0.55, zoom)));
        const pulse = 0.24 + Math.sin(t * 3.6 + isl.code) * 0.06;
        const segs = 14;
        const segH = Math.max(2, Math.ceil(beamH / segs));
        ctx.save();
        // Base light flare pad on island surface
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = provCol;
        ctx.fillRect(bx - Math.round(baseW * 1.4), by - Math.round(baseW * 0.3), Math.round(baseW * 2.8), Math.round(baseW * 0.6));
        // Smooth upward fade & gentle taper (never clips sharply at top!)
        for (let s = 0; s < segs; s++) {
          const frac = s / segs;
          const fade = Math.pow(1 - frac, 1.85);
          const w = Math.max(2, Math.round(baseW * (1 - frac * 0.45)));
          const syTop = by - (s + 1) * segH;
          ctx.globalAlpha = pulse * fade;
          ctx.fillStyle = provCol;
          ctx.fillRect(bx - w, syTop, w * 2, segH);
          ctx.globalAlpha = Math.min(0.6, pulse * 1.8) * fade;
          ctx.fillStyle = '#FFFFFF';
          const cwCore = Math.max(1, Math.round(w * 0.32));
          ctx.fillRect(bx - cwCore, syTop, cwCore * 2, segH);
        }
        // Tiny rising pixel energy motes along pillar
        for (let m = 0; m < 4; m++) {
          const mf = (t * 0.55 + m * 0.25 + isl.code * 0.13) % 1;
          const my = Math.round(by - mf * beamH * 0.85);
          const mx = Math.round(bx + Math.sin(t * 4 + m * 2.3) * baseW * 0.7);
          const msz = Math.max(2, Math.round(2 * zoom));
          ctx.globalAlpha = (1 - mf) * 0.85;
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(mx, my, msz, msz);
        }
        ctx.restore();
      }

      // Queue 3-tier bobbing Zone Nameplate (plus live work detail & dev level for active islands!)
      if (showLabels && isl.code !== 99) {
        const activeLead = islActors.find((e) => e.data?.isBusy)?.data || null;
        const evo = this.evolution.getState(isl.id);
        deferredPlaques.push({ isl, bob, actCnt: islActors.filter((e) => e.data?.isBusy).length, activeLead, evo });
      }
    };

    // Draw Sculpted Floating Decor Mini-Islets (orbiting rune crystals, cafe floating parasol island, mossy boulders — ZERO crude T-blocks!)
    const drawDecor = (dc) => {
      let cx = dc.cx, cy = dc.cy;
      if (dc.kind === 'rune') {
        const ang = Math.atan2(dc.cy - 15, dc.cx - 16) + t * 0.14;
        const rad = Math.hypot(dc.cx - 16, dc.cy - 15);
        cx = 16 + Math.cos(ang) * rad;
        cy = 15 + Math.sin(ang) * rad;
      }
      const p = cam.isoToScreen(cx, cy, dc.z);
      if (!inView(p, hwPx * 4)) return;
      const bob = Math.round(2.5 * zoom * Math.sin(t * 1.4 + cx));
      const sy = p.y + bob;
      const r = Math.max(4, Math.round(hwPx * 0.85));
      const px = Math.max(1, Math.round(zoom));

      // Sculpted isometric floating rock crystal (tapered inverted pyramid underside + diamond top!)
      const coneH = Math.max(5, Math.round(9 * zoom));
      for (let dy = 0; dy < coneH; dy += px) {
        const frac = 1 - dy / coneH;
        const hw = Math.max(px, Math.round(r * frac));
        ctx.fillStyle = dy < px * 2 ? '#4A3F5C' : '#261F36';
        ctx.fillRect(p.x - hw, sy + dy, hw * 2, px);
        ctx.fillStyle = '#5E5173';
        ctx.fillRect(p.x - hw, sy + dy, Math.max(px, hw >> 1), px);
      }
      // Crisp isometric top cap
      const topH = Math.max(2, r >> 1);
      ctx.fillStyle = `rgb(${dc.col[0]},${dc.col[1]},${dc.col[2]})`;
      for (let ty = -topH; ty <= topH; ty += px) {
        const rw = Math.max(px, Math.round((1 - Math.abs(ty) / Math.max(1, topH)) * r));
        ctx.fillRect(p.x - rw, sy - (topH >> 1) + ty, rw * 2, px);
      }
      // Tiny glowing levitation core underneath rune rocks
      if (dc.kind === 'rune') {
        ctx.fillStyle = '#7DF9FF';
        ctx.fillRect(p.x - px, sy + coneH, px * 2, px * 2);
      }
      if (dc.kind === 'parasol') {
        const pw = Math.max(8, Math.round(13 * zoom));
        ctx.fillStyle = '#EC4899'; ctx.fillRect(p.x - pw, sy - Math.round(12 * zoom), pw * 2, Math.max(3, Math.round(4 * zoom)));
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(p.x - (pw >> 1), sy - Math.round(12 * zoom), pw, Math.max(3, Math.round(4 * zoom)));
        ctx.fillStyle = '#8A5A32'; ctx.fillRect(p.x - px, sy - Math.round(8 * zoom), Math.max(2, px), Math.round(8 * zoom));
      }
    };

    // 3. Execute Depth-Sorted Archipelago Draw Loop (with optional 46% dim for unselected units when Inspector is open!)
    const drawRenderItem = (item) => {
      if (item.type === 'island') drawIsland(item.ref);
      else if (item.type === 'bridge') {
        const occ = sim?.getBridgeOccupants ? sim.getBridgeOccupants(item.ref.id, actors) : [];
        drawArchBridge(ctx, item.ref, this.maps, cam, hwPx, t, occ);
      } else if (item.type === 'decor') drawDecor(item.ref);
      else if (item.type === 'air') {
        const sp = cam.isoToScreen(item.ref.gx, item.ref.gy, item.ref.z ?? 60);
        if (inView(sp, 220)) item.ref.draw(ctx, sp.x, sp.y, hwPx, t);
      }
    };

    if (!selectedRoom) {
      for (const item of renderList) drawRenderItem(item);
    } else {
      // Draw all NON-selected units, apply 46% dim sheet, then draw the SELECTED island crisp & glowing on top!
      let selItem = null;
      for (const item of renderList) {
        if (item.type === 'island' && item.ref.code === selectedRoom) { selItem = item; continue; }
        drawRenderItem(item);
      }
      ctx.fillStyle = 'rgba(5, 7, 16, 0.46)';
      ctx.fillRect(0, 0, cw, ch);
      if (selItem) {
        drawRenderItem(selItem);
        // Subtle glowing accent corner indicator around selected island
        const isl = selItem.ref;
        const bob = unitBobPx(isl, t, zoom, ARCH_STATE.render.reduceMotion);
        const pal = ISLAND_PALETTE[isl.id]?.glow || '#76B900';
        const ptC = cam.isoToScreen(isl.cx, isl.cy, isl.z);
        drawPixelLightPool(ctx, ptC.x, ptC.y + bob, 48, pal, hwPx, 0.35);
      }
    }

    // 4. Codex Foreground FX (splashes, lightning flashes, Grand Tour cinema letterbox!)
    if (sim?.drawFrontFx) sim.drawFrontFx(ctx, cam, cw, ch, t);

    // 5. L8 Foreground Wispy Cloud Edge
    this.sky.drawFront(ctx, cw, ch, dpr, t);

    // 6. 3-Tier Zoom-Adaptive Zone Nameplates (riding each island's Floating Breath + live Dev Lv!)
    const isMobile = cw < 520 * dpr;
    for (const { isl, bob, actCnt, activeLead, evo } of deferredPlaques) {
      if (selectedRoom === isl.code && zoom > 0.55) continue;
      const sec = SECTION_IDENTITY[isl.code];
      if (!sec) continue;
      const lp = cam.isoToScreen(isl.cx, isl.bbox[1] + 1.5, isl.z + (isl.wallH || 20) + 14);
      const lx = lp.x, ly = lp.y + bob;
      if (!inView({ x: lx, y: ly }, 120)) continue;
      const devLv = evo?.stage || 1;
      const devPct = Math.round(((evo?.xp || 0) / Math.max(1, evo?.nextXp || 100)) * 100);

      if (zoom <= 0.55) {
        // Tier 1 (37.5% / 50% Overview): Compact Number + Emoji + Live Dev Lv Badge!
        const badgeTxt = `${sec.num}${sec.icon} Lv.${devLv}`;
        ctx.font = `bold ${Math.round(12 * dpr)}px "Pretendard", sans-serif`;
        const tw = Math.ceil(ctx.measureText(badgeTxt).width);
        const bw = tw + Math.round((actCnt > 0 ? 18 : 10) * dpr);
        const bh = Math.round(20 * dpr);
        const bx = Math.round(lx - bw / 2), by = Math.round(ly - bh / 2);
        ctx.fillStyle = 'rgba(8, 12, 22, 0.90)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = sec.accent;
        ctx.fillRect(bx, by, Math.round(3 * dpr), bh);
        ctx.fillRect(bx, by, bw, Math.max(1, Math.round(dpr)));
        ctx.fillRect(bx, by + bh - Math.max(1, Math.round(dpr)), bw, Math.max(1, Math.round(dpr)));
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(badgeTxt, bx + Math.round(6 * dpr), by + Math.round(14 * dpr));
        if (actCnt > 0) {
          const pr = Math.round((2.5 + 0.8 * Math.sin(t * 6 + isl.code)) * dpr);
          ctx.fillStyle = '#76B900';
          ctx.fillRect(bx + bw - Math.round(9 * dpr), by + Math.round(bh / 2 - pr), pr * 2, pr * 2);
        }
        // Compact inline live task ticker directly under active islands so you see WHAT they're doing without entering!
        if (activeLead && !isMobile) {
          const rawWork = activeLead.activity?.detail || activeLead.activity?.label || activeLead.title || '';
          const shortWork = String(rawWork).replace(/\s+/g, ' ').trim().slice(0, 14);
          if (shortWork) {
            const wTxt = `⚡${shortWork}`;
            ctx.font = `700 ${Math.round(9.5 * dpr)}px "Pretendard", sans-serif`;
            const wtw = Math.ceil(ctx.measureText(wTxt).width);
            const wbw = wtw + Math.round(10 * dpr);
            const wbh = Math.round(15 * dpr);
            const wbx = Math.round(lx - wbw / 2);
            const wby = by + bh + Math.round(2 * dpr);
            ctx.fillStyle = 'rgba(6, 10, 19, 0.92)';
            ctx.fillRect(wbx, wby, wbw, wbh);
            ctx.fillStyle = '#FDE047';
            ctx.fillRect(wbx, wby, Math.round(2 * dpr), wbh);
            ctx.fillStyle = '#FEF9C3';
            ctx.fillText(wTxt, wbx + Math.round(5 * dpr), wby + Math.round(11 * dpr));
          }
        }
      } else {
        // Tier 2/3 (>= 75%): Crisp 2-line architectural plaque w/ resident chip & skill line!
        const titleFont = Math.round(11 * dpr);
        const subFont = Math.round(9.5 * dpr);
        ctx.font = `bold ${titleFont}px "Pretendard", sans-serif`;
        const titleTxt = `${sec.num} ${isMobile ? sec.shortName : sec.name}`;
        const tw = Math.ceil(ctx.measureText(titleTxt).width);
        const chip = sec.residents[0];
        ctx.font = `bold ${Math.round(9 * dpr)}px "Pretendard", sans-serif`;
        const chipW = chip ? (isMobile ? Math.round(10 * dpr) : Math.ceil(ctx.measureText(chip.short).width) + Math.round(10 * dpr)) : 0;
        ctx.font = `bold ${subFont}px "JetBrains Mono", "Pretendard", sans-serif`;
        const subTxt = `🏗️ Lv.${devLv} (${devPct}%) · ${sec.skillLine}`;
        const subW = zoom >= 1.0 ? Math.ceil(ctx.measureText(subTxt).width) : 0;

        const bw = Math.max(tw + chipW + Math.round(18 * dpr), subW + Math.round(16 * dpr));
        const bh = zoom >= 1.0 ? Math.round(32 * dpr) : Math.round(20 * dpr);
        const pos = placeTag(Math.round(lx - bw / 2), Math.round(ly - bh / 2), bw, bh);

        ctx.fillStyle = 'rgba(7, 11, 20, 0.90)';
        ctx.fillRect(pos.tx, pos.ty, bw, bh);
        ctx.fillStyle = sec.accent;
        ctx.fillRect(pos.tx, pos.ty, Math.round(3 * dpr), bh);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = `bold ${titleFont}px "Pretendard", sans-serif`;
        ctx.fillText(titleTxt, pos.tx + Math.round(8 * dpr), pos.ty + Math.round(14 * dpr));
        if (chip) {
          const cxp = pos.tx + tw + Math.round(12 * dpr);
          ctx.fillStyle = chip.col;
          ctx.fillRect(cxp, pos.ty + Math.round(4 * dpr), chipW - Math.round(2 * dpr), Math.round(12 * dpr));
          if (!isMobile) {
            ctx.font = `bold ${Math.round(9 * dpr)}px "Pretendard", sans-serif`;
            ctx.fillStyle = '#05080F';
            ctx.fillText(chip.short, cxp + Math.round(4 * dpr), pos.ty + Math.round(13 * dpr));
          }
        }
        if (zoom >= 1.0) {
          ctx.font = `bold ${subFont}px "JetBrains Mono", "Pretendard", sans-serif`;
          ctx.fillStyle = sec.accent;
          ctx.fillText(subTxt, pos.tx + Math.round(8 * dpr), pos.ty + Math.round(27 * dpr));
        }
      }
    }

    ctx.restore();
  }
}
