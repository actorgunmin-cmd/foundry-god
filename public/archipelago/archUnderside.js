// FOUNDRY GOD — Archipelago 8 Sculptural Floating Island Undersides + Animated Overlays (public/archipelago/archUnderside.js)
// Implements Claude Opus 5.5 ARCHIPELAGO_WORLD_SPEC.md §5 (ZERO arcs/gradients/stroke!):
//  - Static underside per island baked ONCE per hwPx into an offscreen canvas (inverted rock cones,
//    dangling moss roots, jagged obsidian stalactites, steel X-trusses, marble inverted arches,
//    sandstone Roman aqueducts, curved wood/steel airship hulls, 340ap tall basalt spire, copper pods, fortress keel!)
//  - Dynamic animated underside overlays (spinning brass propellers + gondola on z2 Airship,
//    ducted fans + thrusters on z11 Launch Carrier, pulsing cyan/green anti-gravity vernier plumes on z1/z8,
//    rotating 3-ring brass Aether Gyroscope suspended on 4 chains −130ap below hub ZERO NEXUS!)

import { hash2 } from './archLayout.js';
import { ARCH_STATE } from './archBus.js';

const underCache = new Map();

function hexRGB(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const UNDER_PAL = {
  U1_MOSS_ROOT_FALLS:     { l: hexRGB('#4A3628'), r: hexRGB('#664C38'), dark: hexRGB('#2B1D14'), strata: hexRGB('#5C4432'), acc: hexRGB('#4F7A3A') },
  U2_OBSIDIAN_LAVA:       { l: hexRGB('#16101D'), r: hexRGB('#271C33'), dark: hexRGB('#09060D'), strata: hexRGB('#3B2A4D'), acc: hexRGB('#FF6A1A') },
  U3_STEEL_VERNIER:       { l: hexRGB('#2A3342'), r: hexRGB('#3F4C61'), dark: hexRGB('#151A24'), strata: hexRGB('#566680'), acc: hexRGB('#38BDF8') },
  U4_MARBLE_CRYSTAL:      { l: hexRGB('#787094'), r: hexRGB('#A49BC4'), dark: hexRGB('#423C58'), strata: hexRGB('#C7BFE3'), acc: hexRGB('#7DD3FC') },
  U4S_SANDSTONE_AQUEDUCT: { l: hexRGB('#8F7043'), r: hexRGB('#BA955D'), dark: hexRGB('#4E3B20'), strata: hexRGB('#D6B47C'), acc: hexRGB('#E2C48A') },
  U5_AIRSHIP_HULL:        { l: hexRGB('#5C381E'), r: hexRGB('#85532E'), dark: hexRGB('#2B180B'), strata: hexRGB('#B87333'), acc: hexRGB('#FFE08A') },
  U5_STEEL_HULL:          { l: hexRGB('#363E4F'), r: hexRGB('#546078'), dark: hexRGB('#1A1F29'), strata: hexRGB('#7C889E'), acc: hexRGB('#38BDF8') },
  U6_SPIRE_ROCK:          { l: hexRGB('#363140'), r: hexRGB('#4F485C'), dark: hexRGB('#191621'), strata: hexRGB('#685F78'), acc: hexRGB('#8A5A32') },
  U7_COPPER_POD:          { l: hexRGB('#733E1E'), r: hexRGB('#A85E32'), dark: hexRGB('#3B1D0B'), strata: hexRGB('#D48952'), acc: hexRGB('#4FA38A') },
  U8_GYRO_ANCHOR:         { l: hexRGB('#3B354D'), r: hexRGB('#574F70'), dark: hexRGB('#1C1829'), strata: hexRGB('#736A8F'), acc: hexRGB('#D9A441') }
};

function depthApForTile(unit, e, n) {
  switch (unit.under) {
    case 'U1_MOSS_ROOT_FALLS':     return 22 + 28 * Math.min(e, 6) + Math.round(16 * n);
    case 'U2_OBSIDIAN_LAVA':       return 26 + 32 * Math.min(e, 6) + (n > 0.6 ? Math.round(52 * n) : 0);
    case 'U3_STEEL_VERNIER':       return e >= 2 ? 26 : 16;
    case 'U4_MARBLE_CRYSTAL':      return 24 + 24 * Math.min(e, 6) + Math.round(10 * n);
    case 'U4S_SANDSTONE_AQUEDUCT': return 22 + 22 * Math.min(e, 3);
    case 'U5_AIRSHIP_HULL':        return 18 + 15 * Math.min(e, 5);
    case 'U6_SPIRE_ROCK':          return 30 + 48 * Math.min(e, 6) + Math.round(18 * n);
    case 'U7_COPPER_POD':          return 14 + 20 * Math.min(e, 4);
    case 'U8_GYRO_ANCHOR':         return 22 + 22 * Math.min(e, 5);
    default:                       return 24 + 20 * Math.min(e, 4);
  }
}

export function getBakedUnderside(unit, maps, hwPx) {
  const key = `${unit.id}|under|${hwPx}`;
  const hit = underCache.get(key);
  if (hit) return hit;

  const hhPx = hwPx >> 1;
  const zoom = hwPx / 16;
  const [x0, y0, x1, y1] = unit.bbox;
  const tw = x1 - x0 + 1, th = y1 - y0 + 1;
  const maxDepthAp = unit.under === 'U6_SPIRE_ROCK' ? 360 : (unit.under === 'U2_OBSIDIAN_LAVA' ? 280 : 220);
  const maxDropPx = Math.ceil(maxDepthAp * zoom) + 20;
  const maxLiftPx = Math.ceil(40 * zoom) + 12;
  const w = (tw + th) * hwPx + 12;
  const h = (tw + th) * hhPx + maxDropPx + maxLiftPx;
  const anchorX = th * hwPx + 6;
  const anchorY = maxLiftPx;

  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;

  const palKey = (unit.under === 'U5_AIRSHIP_HULL' && unit.underVariant === 'steel') ? 'U5_STEEL_HULL' : unit.under;
  const P = UNDER_PAL[palKey] || UNDER_PAL.U1_MOSS_ROOT_FALLS;
  const accRGB = unit.underVariant === 'gold' ? hexRGB('#F0ABFC')
    : unit.underVariant === 'green' ? hexRGB('#76B900')
    : P.acc;

  const setP = (px, py, rgb) => {
    if (px < 0 || px >= w || py < 0 || py >= h) return;
    const i = (py * w + px) * 4;
    data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; data[i + 3] = 255;
  };

  // Sort island tiles back-to-front so inner deep pillars naturally emerge below outer rims as a crisp inverted cone!
  const sorted = [...unit.tiles].sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]) || a[0] - b[0]);

  for (const [gx, gy] of sorted) {
    const k = gy * maps.gridW + gx;
    const e = maps.edgeMap[k];
    const n = hash2(gx, gy, 5);
    const fz = maps.altMap[k];
    const dz = fz - unit.z;
    const dropAp = depthApForTile(unit, e, n);
    const dropPx = Math.max(4, Math.round(dropAp * zoom));

    const lx = gx - x0, ly = gy - y0;
    const cx = anchorX + (lx - ly) * hwPx;
    const cy = anchorY + (lx + ly) * hhPx - Math.round(dz * zoom);

    // Draw Left & Right extruded underside columns
    for (let sx = -hwPx; sx <= hwPx; sx++) {
      const isLeft = sx < 0;
      const frac = Math.abs(sx) / hwPx;
      const yTop = Math.round(cy + hhPx * (1 - frac));
      const baseC = isLeft ? P.l : P.r;

      for (let dy = 0; dy <= dropPx; dy++) {
        const apY = Math.floor(dy / Math.max(0.25, zoom));
        let col = baseC;
        const bottomFade = dy > dropPx * 0.68 && (((cx + sx + yTop + dy) & 1) === 0);

        if (unit.under === 'U1_MOSS_ROOT_FALLS' && apY < 5 && e === 0) col = P.acc; // green moss overhang!
        else if (unit.under === 'U2_OBSIDIAN_LAVA' && ((gx + apY) % 19 === 0) && apY > 6) col = P.acc; // glowing magma vein!
        else if (unit.under === 'U3_STEEL_VERNIER' && (((Math.abs(sx) + dy) % 8) < 2)) col = P.dark; // X steel truss!
        else if (unit.under === 'U4_MARBLE_CRYSTAL' && e === 0 && apY > 4 && apY < 16 && frac > 0.25 && frac < 0.75) continue; // inverted marble arch cutout!
        else if (unit.under === 'U4S_SANDSTONE_AQUEDUCT' && e === 0 && apY > 4 && apY < 16 && frac > 0.28 && frac < 0.72) continue; // Roman aqueduct cutout!
        else if (unit.under === 'U5_AIRSHIP_HULL' && apY > dropAp * 0.55) col = P.strata; // copper sheathing / armored keel!
        else if (unit.under === 'U6_SPIRE_ROCK' && (Math.abs(sx) % 4 === 0)) col = P.strata; // columnar basalt ribs!
        else if ((apY % 12) === 0) col = P.strata;
        else if ((apY % 12) === 1) col = P.dark;
        if (bottomFade) col = P.dark;

        setP(cx + sx, yTop + dy, col);
      }

      // Hanging details off bottom of outer edge (e===0): roots, crystal clusters, stalactites!
      if (e === 0 && sx === 0) {
        if (unit.under === 'U1_MOSS_ROOT_FALLS' && n > 0.65) {
          const rootLen = Math.round((16 + n * 28) * zoom);
          for (let ry = 0; ry < rootLen; ry++) setP(cx + (ry >> 3) % 2, cy + hhPx + dropPx + ry, P.dark);
        } else if (unit.under === 'U4_MARBLE_CRYSTAL' && n > 0.52) {
          const cLen = Math.round((14 + n * 26) * zoom);
          for (let ry = 0; ry < cLen; ry++) {
            const cw = Math.max(1, Math.round((1 - ry / cLen) * 3 * zoom));
            for (let rx = -cw; rx <= cw; rx++) setP(cx + rx, cy + hhPx + dropPx + ry, rx < 0 ? accRGB : P.strata);
          }
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  const res = { canvas: c, anchorX, anchorY, originGX: x0, originGY: y0 };
  if (underCache.size > 40) underCache.clear();
  underCache.set(key, res);
  return res;
}

// Animated underside overlays (drawn right over baked underside for living motion!)
export function drawUndersideOverlay(ctx, unit, cam, bobPx, hwPx, t) {
  const zoom = hwPx / 16;
  const load = ARCH_STATE.sim.load || {};
  const loadFactor = Math.min(1, (load.toolCallsPerMin || 12) / 30);
  const px = Math.max(1, Math.round(zoom));

  // 1. ZERO NEXUS Hub: Giant Rotating 3-Ring Brass Aether Gyroscope suspended −110ap below on 4 chains!
  if (unit.under === 'U8_GYRO_ANCHOR') {
    const p = cam.isoToScreen(unit.cx, unit.cy, unit.z - 88);
    const gx = p.x, gy = p.y + bobPx;
    // 4 pixel chains from corner bastions down to gyro
    ctx.fillStyle = '#52496B';
    for (const [bx, by] of [[36, 36], [48, 36], [36, 48], [48, 48]]) {
      const bp = cam.isoToScreen(bx, by, unit.z - 16);
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const lx = Math.round(bp.x + (gx - bp.x) * (i / steps));
        const ly = Math.round((bp.y + bobPx) + (gy - (bp.y + bobPx)) * (i / steps));
        ctx.fillRect(lx, ly, px, px);
      }
    }
    // Rotating 3 brass rings (pure integer pixel points, zero vector ovals!)
    const rpm = 1.6 + Math.min(4, (load.activeAgents || 3) * 0.4);
    const ang = t * rpm;
    const drawPixelRing = (rx, ry, tilt, col) => {
      ctx.fillStyle = col;
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2 + ang * tilt;
        const x = Math.round(gx + Math.cos(a) * rx * zoom);
        const y = Math.round(gy + Math.sin(a) * ry * zoom);
        ctx.fillRect(x, y, Math.max(2, Math.round(2 * zoom)), Math.max(2, Math.round(2 * zoom)));
      }
    };
    drawPixelRing(34, 14, 1.0, '#D9A441');
    drawPixelRing(24, 18, -1.4, '#FFE08A');
    // Glowing cyan Aether Core
    const cr = Math.max(3, Math.round(7 * zoom));
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.fillRect(gx - cr * 2, gy - cr * 2, cr * 4, cr * 4);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(gx - cr, gy - cr, cr * 2, cr * 2);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(gx - (cr >> 1), gy - (cr >> 1), cr, cr);
  }

  // 2. z2 COMMAND DECK Airship: 4 Outrigger Brass Propellers + Hanging Observation Gondola!
  if (unit.id === 'z2') {
    const f = Math.floor(t * (8 + (ARCH_STATE.sim.wind?.speed || 0.3) * 10)) % 4;
    const props = [[11.5, 38], [24.5, 38], [11.5, 50], [24.5, 50]];
    for (const [ox, oy] of props) {
      const pp = cam.isoToScreen(ox, oy, unit.z - 8);
      const sx = pp.x, sy = pp.y + bobPx;
      // Chunky outrigger brass strut + circular brass shroud + bold 4-frame spinning propeller blades!
      ctx.fillStyle = '#4D2F18';
      ctx.fillRect(sx - Math.round(7 * zoom), sy - Math.round(2 * zoom), Math.round(14 * zoom), Math.max(4, Math.round(4 * zoom)));
      ctx.fillStyle = '#B87333';
      ctx.fillRect(sx - Math.round(6 * zoom), sy - Math.round(1 * zoom), Math.round(12 * zoom), Math.max(3, Math.round(3 * zoom)));
      const bladeW = (f % 2 === 0) ? Math.round(14 * zoom) : Math.round(6 * zoom);
      ctx.fillStyle = '#FFE08A';
      ctx.fillRect(sx - bladeW, sy - Math.round(4 * zoom), bladeW * 2, Math.max(3, Math.round(3 * zoom)));
      ctx.fillStyle = '#D9A441';
      ctx.fillRect(sx - Math.round(3 * zoom), sy - Math.round(6 * zoom), Math.max(4, Math.round(6 * zoom)), Math.round(10 * zoom));
    }
    // Under-hull observation gondola suspended below center keel
    const gp = cam.isoToScreen(18, 45, unit.z - 42);
    const gx = gp.x, gy = gp.y + bobPx;
    ctx.fillStyle = '#4D2F18';
    ctx.fillRect(gx - Math.round(12 * zoom), gy, Math.round(24 * zoom), Math.round(9 * zoom));
    ctx.fillStyle = '#FFE08A';
    ctx.fillRect(gx - Math.round(8 * zoom), gy + Math.round(2 * zoom), Math.round(4 * zoom), Math.round(4 * zoom));
    ctx.fillRect(gx + Math.round(4 * zoom), gy + Math.round(2 * zoom), Math.round(4 * zoom), Math.round(4 * zoom));

    // Stern Orange->Cyan Aether Thruster & Spark Wake (Fable Art Direction!)
    const sp = cam.isoToScreen(13, 49, unit.z - 14);
    const tx = sp.x, ty = sp.y + bobPx;
    const fl = Math.round((12 + (Math.floor(t * 14) % 4) * 4) * zoom);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(tx - fl - Math.round(4 * zoom), ty - Math.round(3 * zoom), fl + Math.round(4 * zoom), Math.max(4, Math.round(7 * zoom)));
    ctx.fillStyle = '#F97316';
    ctx.fillRect(tx - Math.round(fl * 0.65), ty - Math.round(2 * zoom), Math.round(fl * 0.65), Math.max(3, Math.round(5 * zoom)));
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(tx - Math.round(fl * 0.35), ty - Math.round(1 * zoom), Math.round(fl * 0.35), Math.max(2, Math.round(3 * zoom)));
    // Drifting stern wake sparks
    for (let k = 0; k < 5; k++) {
      const dist = ((t * 28 + k * 7) % 28) * zoom;
      const sy = ty + Math.round(Math.sin(t * 9 + k * 2) * 4 * zoom);
      ctx.fillStyle = k % 2 === 0 ? '#7DF9FF' : '#FDE047';
      ctx.fillRect(Math.round(tx - fl - dist), sy, Math.max(2, Math.round(2 * zoom)), Math.max(2, Math.round(2 * zoom)));
    }
  }

  // 2b. Glowing Cyan Levitation Aether Stones (#7DF9FF) embedded in floating rock undersides!
  if (unit.id !== 'z2') {
    const pulse = 0.65 + Math.sin(t * 3.2 + unit.cx * 0.4) * 0.35;
    const lp = cam.isoToScreen(unit.cx, unit.cy, unit.z - 22);
    const sx = lp.x, sy = lp.y + bobPx;
    const sw = Math.max(4, Math.round(6 * zoom));
    const sh = Math.max(5, Math.round(8 * zoom));
    ctx.save();
    ctx.globalAlpha = pulse * 0.42;
    ctx.fillStyle = '#7DF9FF';
    ctx.fillRect(sx - sw * 2, sy - sh, sw * 4, sh * 2);
    ctx.globalAlpha = 0.92;
    ctx.fillRect(sx - (sw >> 1), sy - (sh >> 1), sw, sh);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(sx - Math.max(1, sw >> 2), sy - Math.max(1, sh >> 2), Math.max(2, sw >> 1), Math.max(2, sh >> 1));
    ctx.restore();
  }

  // 3. Anti-Gravity Blue/Green Vernier Thruster Plumes (z1 NEON DEV, z8 RTX FORGE, z11 LAUNCH CARRIER, z6 POD)
  if (unit.under === 'U3_STEEL_VERNIER' || unit.id === 'z11' || unit.id === 'z6') {
    const pods = unit.id === 'z1' ? [[41, 16], [49, 16], [58, 13]]
      : unit.id === 'z8' ? [[66, 62], [66, 75], [78, 69]]
      : unit.id === 'z11' ? [[90, 44], [98, 44], [90, 62], [98, 62]]
      : [[97, 16]];
    const plumeH = Math.round((8 + loadFactor * 12 + (Math.floor(t * 10) % 3) * 2) * zoom);
    const colOuter = unit.underVariant === 'green' ? '#76B900' : '#38BDF8';
    for (const [vx, vy] of pods) {
      const vp = cam.isoToScreen(vx, vy, unit.z - 22);
      const sx = vp.x, sy = vp.y + bobPx;
      ctx.fillStyle = colOuter;
      ctx.fillRect(sx - Math.round(3 * zoom), sy, Math.round(6 * zoom), plumeH);
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(sx - Math.round(1.5 * zoom), sy, Math.max(2, Math.round(3 * zoom)), Math.round(plumeH * 0.55));
    }
  }
}
