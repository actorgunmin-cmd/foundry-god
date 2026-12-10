// FOUNDRY GOD — Archipelago 13 Iconic Minimum-Clamped Island Landmarks (public/archipelago/archLandmarks.js)
// Implements Claude Opus 5.5 ARCHIPELAGO_WORLD_SPEC.md §3 & §7-D12 (ZERO arcs/gradients/stroke!):
//  - Every landmark uses pure integer PixelPainter / fillRect and stays bold & unmistakable even at 37.5%/50% overview!

import { ARCH_STATE } from './archBus.js';
import { PixelPainter, makeRamp, getBakedSprite, drawBakedSprite } from '../isoSprites.js';

const R = {
  cream: makeRamp('#F5ECD7'),
  wood:  makeRamp('#8A5A32'),
  gold:  makeRamp('#D9A441'),
  red:   makeRamp('#C82A3B'),
  steel: makeRamp('#596578'),
  green: makeRamp('#4F8A3A'),
  stone: makeRamp('#6B657D'),
  cyan:  makeRamp('#38BDF8')
};

function buildAirshipMast(f) {
  const p = new PixelPainter(48, 86, 24, 78);
  const cx = 24, by = 78;
  const billow = [0, 1, 2, 1][f % 4];
  // Tall teak mast + crow's nest
  p.rect(cx - 2, by - 72, 4, 72, R.wood.mid);
  p.rect(cx - 1, by - 72, 1, 72, R.wood.hi);
  p.rect(cx - 6, by - 58, 12, 4, R.gold.mid);
  // Twin horizontal yardarms + billowing cream airship sails!
  p.rect(cx - 18, by - 54, 36, 3, R.wood.lo);
  p.rect(cx - 16, by - 24, 32, 3, R.wood.lo);
  for (let y = 0; y < 28; y++) {
    const curve = Math.round(Math.sin((y / 28) * Math.PI) * (3 + billow));
    p.rect(cx - 16 + curve, by - 51 + y, 32, 1, y < 6 ? R.cream.hi2 : (y > 22 ? R.cream.lo : R.cream.mid));
  }
  // Golden Royal Crest emblem on Flagship sail (Fable Art Direction!)
  p.rect(cx - 5 + billow, by - 41, 10, 8, R.gold.lo);
  p.rect(cx - 4 + billow, by - 40, 8, 6, R.gold.mid);
  p.rect(cx - 2 + billow, by - 39, 4, 4, R.gold.hi2);
  p.rect(cx - 1 + billow, by - 43, 2, 12, R.gold.hi);
  p.rect(cx - 6 + billow, by - 38, 12, 2, R.gold.hi);
  // Fluttering crimson pennant at masthead!
  const flagW = 12 + (f % 2) * 2;
  p.rect(cx + 2, by - 74, flagW, 4, R.red.mid);
  p.rect(cx + 2, by - 74, flagW - 2, 1, R.red.hi);
  p.autoOutline('#1B120C');
  return p;
}

function buildWindmill(f) {
  const p = new PixelPainter(56, 76, 28, 68);
  const cx = 28, by = 68;
  p.isoBox(cx, by, 12, 6, 38, R.wood);
  p.isoBox(cx, by - 38, 10, 5, 8, R.red);
  // 4-frame rotating wooden windmill sails!
  const diag = (f % 2 === 1);
  const arms = diag
    ? [[-16, -16], [16, 16], [-16, 16], [16, -16]]
    : [[0, -22], [0, 22], [-22, 0], [22, 0]];
  for (const [ax, ay] of arms) {
    p.line(cx, by - 34, cx + ax, by - 34 + ay, R.cream.hi2);
    p.line(cx + 1, by - 34, cx + ax + 1, by - 34 + ay, R.wood.mid);
    p.rect(cx + Math.round(ax * 0.65) - 2, by - 34 + Math.round(ay * 0.65) - 2, 5, 5, R.cream.mid);
  }
  p.disc(cx, by - 34, 3, 3, R.gold.hi2);
  p.autoOutline('#1A120A');
  return p;
}

function buildGreatTree() {
  const p = new PixelPainter(64, 72, 32, 64);
  const cx = 32, by = 64;
  p.rect(cx - 5, by - 30, 10, 30, R.wood.mid);
  p.rect(cx - 4, by - 30, 3, 30, R.wood.hi);
  p.disc(cx - 14, by - 34, 15, 11, R.green.lo);
  p.disc(cx + 14, by - 34, 15, 11, R.green.mid);
  p.disc(cx, by - 46, 18, 13, R.green.hi);
  p.dither(cx - 12, by - 54, 22, 9, R.green.hi2, R.green.hi, 2);
  p.autoOutline('#142412');
  return p;
}

function buildVolcanoCone(f) {
  const p = new PixelPainter(56, 54, 28, 46);
  const cx = 28, by = 46;
  for (let y = 0; y < 34; y++) {
    const hw = Math.round(8 + (y / 34) * 18);
    p.rect(cx - hw, by - 34 + y, hw * 2, 1, y < 8 ? '#2A1E36' : '#18111F');
    if (y % 4 === 0) p.rect(cx - 2 + (y % 3), by - 34 + y, 3, 2, '#FF6A1A');
  }
  // Glowing volcanic crater rim + smoke
  p.rect(cx - 7, by - 35, 14, 3, f % 2 === 0 ? '#FFE45C' : '#FF6A1A');
  p.glow(cx, by - 35, 12, '#FF6A1A');
  const sy = by - 42 - (f % 4) * 2;
  p.disc(cx + (f % 3) - 1, sy, 6, 4, 'rgba(100, 116, 139, 0.72)');
  p.autoOutline('#09060D');
  return p;
}

function buildSmokestack(f) {
  const p = new PixelPainter(36, 72, 18, 64);
  const cx = 18, by = 64;
  p.rect(cx - 6, by - 52, 12, 52, R.steel.mid);
  p.rect(cx - 5, by - 52, 3, 52, R.steel.hi);
  p.rect(cx - 6, by - 44, 12, 4, '#F5C518'); // hazard band
  p.rect(cx - 6, by - 28, 12, 4, '#F5C518');
  const sy = by - 58 - (f % 4) * 3;
  p.disc(cx + (f % 3), sy, 6, 4, 'rgba(148, 163, 184, 0.65)');
  p.autoOutline('#111827');
  return p;
}

function buildHourglassTower(f) {
  const p = new PixelPainter(36, 56, 18, 48);
  const cx = 18, by = 48;
  p.isoBox(cx, by, 10, 5, 6, R.gold);
  p.rect(cx - 10, by - 36, 20, 3, R.gold.hi);
  p.rect(cx - 10, by - 8, 20, 3, R.gold.hi);
  p.rect(cx - 9, by - 33, 2, 25, R.gold.mid);
  p.rect(cx + 7, by - 33, 2, 25, R.gold.mid);
  // Upper & lower glass bulbs w/ falling golden sand!
  for (let y = 0; y < 11; y++) {
    const hw = Math.max(1, 7 - Math.floor(y * 0.65));
    p.rect(cx - hw, by - 32 + y, hw * 2, 1, y > (f % 4) + 2 ? '#FDE047' : '#7DD3FC');
    p.rect(cx - hw, by - 10 - y, hw * 2, 1, y < (f % 4) + 3 ? '#FDE047' : '#7DD3FC');
  }
  p.glow(cx, by - 21, 9, '#FACC15');
  p.autoOutline('#2B180B');
  return p;
}

export function drawIslandLandmark(ctx, unit, cam, bobPx, hwPx, t) {
  // Minimum-clamped scale so landmarks stay unmistakable even at 37.5% / 50% overview! (Opus §7-D12)
  const clampedHw = Math.max(10, hwPx);
  const zoom = hwPx / 16;
  const px = Math.max(1, Math.round(zoom));
  const windSpd = 0.4 + (ARCH_STATE.sim.wind?.speed || 0.3) * 1.4;

  if (unit.id === 'z2') {
    // COMMAND DECK Airship: Twin Towering Cream Sails + Golden Figurehead!
    const mastHw = Math.max(14, Math.round(hwPx * 1.25));
    const f = Math.floor(t * 4 * windSpd) % 4;
    for (const [mx, my] of [[18, 41], [18, 53]]) {
      const p = cam.isoToScreen(mx, my, unit.z);
      const spr = getBakedSprite('arch_mast', mastHw, f, buildAirshipMast);
      drawBakedSprite(ctx, spr, p.x, p.y + bobPx, mastHw);
    }
    // Golden Figurehead at bow (18, 61)
    const bp = cam.isoToScreen(18, 61.5, unit.z + 6);
    ctx.fillStyle = '#FFE08A';
    ctx.fillRect(bp.x - Math.round(4 * zoom), bp.y + bobPx - Math.round(8 * zoom), Math.round(8 * zoom), Math.round(10 * zoom));
  } else if (unit.id === 'z3') {
    // OPUS CORE: Giant Rotating Cyan Halo Ring hovering +64ap above temple!
    const hp = cam.isoToScreen(16, 15, unit.z + 58);
    const sx = hp.x, sy = hp.y + bobPx;
    const rx = Math.max(18, Math.round(36 * zoom));
    const ry = Math.max(8, Math.round(15 * zoom));
    const dot = Math.max(2, Math.round(2.5 * zoom));
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2 + t * 0.9;
      const x = Math.round(sx + Math.cos(a) * rx);
      const y = Math.round(sy + Math.sin(a) * ry);
      ctx.fillStyle = (i % 4 === 0) ? '#E0F2FE' : '#38BDF8';
      ctx.fillRect(x, y, dot, dot);
    }
  } else if (unit.id === 'z1') {
    // NEON DEV: Tall Glass Tech Antenna w/ Blinking Magenta Beacon!
    const ap = cam.isoToScreen(45, 6.5, unit.z + 32);
    const sx = ap.x, sy = ap.y + bobPx;
    const h = Math.max(16, Math.round(34 * zoom));
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(sx - px, sy - h, px * 2, h);
    ctx.fillStyle = Math.floor(t * 3) % 2 === 0 ? '#F472B6' : '#E0F2FE';
    ctx.fillRect(sx - px * 2, sy - h - px * 2, px * 4, px * 4);
  } else if (unit.id === 'z12') {
    // SHOHEI SCREEN: Art-Deco Golden Translucent Dome Ribs arching over theater!
    const cp = cam.isoToScreen(76, 18, unit.z + 34);
    const sx = cp.x, sy = cp.y + bobPx;
    const rw = Math.max(22, Math.round(42 * zoom));
    const rh = Math.max(14, Math.round(24 * zoom));
    ctx.fillStyle = 'rgba(217, 164, 65, 0.72)';
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI + (i / 20) * Math.PI;
      const x = Math.round(sx + Math.cos(a) * rw);
      const y = Math.round(sy + Math.sin(a) * rh);
      ctx.fillRect(x, y, Math.max(2, px * 2), Math.max(2, px * 2));
    }
  } else if (unit.id === 'z4') {
    // COOLDOWN GARDEN: Great Cooldown Canopy Tree + drifting golden fireflies!
    const tp = cam.isoToScreen(35.5, 61.5, unit.z);
    const spr = getBakedSprite('arch_great_tree', clampedHw, 0, buildGreatTree);
    drawBakedSprite(ctx, spr, tp.x, tp.y + bobPx, clampedHw);
    const ffCount = Math.min(18, 6 + ((ARCH_STATE.sim.load?.contextPeakPct || 0) >= 85 ? 10 : 0));
    ctx.fillStyle = '#FDE047';
    for (let i = 0; i < ffCount; i++) {
      const fx = tp.x + Math.round(Math.sin(t * 1.4 + i * 2.1) * 32 * zoom);
      const fy = tp.y + bobPx - Math.round((16 + (i % 5) * 8 + Math.cos(t * 2 + i) * 5) * zoom);
      ctx.fillRect(fx, fy, Math.max(2, px), Math.max(2, px));
    }
  } else if (unit.id === 'z6') {
    // TOKEN RESET POD: Golden Hourglass Tower (spins/flips on 429 rate-limit!)
    const hp = cam.isoToScreen(96.8, 12.8, unit.z + 6);
    const f = Math.floor(t * (ARCH_STATE.sim.load?.rateLimitedCount > 0 ? 8 : 2)) % 4;
    const spr = getBakedSprite('arch_hourglass', clampedHw, f, buildHourglassTower);
    drawBakedSprite(ctx, spr, hp.x, hp.y + bobPx, clampedHw);
  } else if (unit.id === 'z7') {
    // BUG DUNGEON: Smoking Obsidian Volcanic Cone!
    const vp = cam.isoToScreen(76, 86, unit.z + 4);
    const f = Math.floor(t * (ARCH_STATE.sim.load?.errorRate5m > 0.1 ? 8 : 3)) % 4;
    const spr = getBakedSprite('arch_volcano', clampedHw, f, buildVolcanoCone);
    drawBakedSprite(ctx, spr, vp.x, vp.y + bobPx, clampedHw);
  } else if (unit.id === 'z8') {
    // RTX FORGE: Twin Hazard-Striped Smokestacks!
    const f = Math.floor(t * 4) % 4;
    for (const [sx, sy] of [[64.5, 60.5], [67.5, 60.5]]) {
      const sp = cam.isoToScreen(sx, sy, unit.z + 6);
      const spr = getBakedSprite('arch_smokestack', clampedHw, f, buildSmokestack);
      drawBakedSprite(ctx, spr, sp.x, sp.y + bobPx, clampedHw);
    }
  } else if (unit.id === 'z9') {
    // THREAD INN: Spinning 4-Blade Timber Windmill!
    const wp = cam.isoToScreen(8.5, 70.5, unit.z + 4);
    const f = Math.floor(t * 3 * windSpd) % 4;
    const spr = getBakedSprite('arch_windmill', clampedHw, f, buildWindmill);
    drawBakedSprite(ctx, spr, wp.x, wp.y + bobPx, clampedHw);
  } else if (unit.id === 'z10') {
    // PRECISION ARENA: 3 Crimson Flags + 4 Orbiting Aerial Precision Targets!
    for (const [fx, fy] of [[44, 86], [56, 86], [56, 98]]) {
      const fp = cam.isoToScreen(fx, fy, unit.z + 10);
      const ph = Math.max(12, Math.round(22 * zoom));
      ctx.fillStyle = '#D9A441';
      ctx.fillRect(fp.x, fp.y + bobPx - ph, Math.max(2, px), ph);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(fp.x + px, fp.y + bobPx - ph, Math.max(6, Math.round(8 * zoom)), Math.max(4, Math.round(5 * zoom)));
    }
    const cp = cam.isoToScreen(50, 93, unit.z + 36);
    for (let i = 0; i < 4; i++) {
      const a = t * 1.1 + (i * Math.PI) / 2;
      const tx = Math.round(cp.x + Math.cos(a) * 26 * zoom);
      const ty = Math.round(cp.y + bobPx + Math.sin(a) * 11 * zoom);
      const r = Math.max(3, Math.round(4 * zoom));
      ctx.fillStyle = '#F8FAFC'; ctx.fillRect(tx - r, ty - r, r * 2, r * 2);
      ctx.fillStyle = '#EF4444'; ctx.fillRect(tx - (r >> 1), ty - (r >> 1), r, r);
    }
  } else if (unit.id === 'hub') {
    // ZERO NEXUS: Central Floating Aether Spire Beacon + 4 Bastion Pennants!
    const bp = cam.isoToScreen(42.5, 42.5, unit.z + 24);
    const sx = bp.x, sy = bp.y + bobPx;
    const beamH = Math.max(24, Math.round(46 * zoom));
    ctx.fillStyle = 'rgba(125, 211, 252, 0.25)';
    ctx.fillRect(sx - Math.round(3 * zoom), sy - beamH, Math.round(6 * zoom), beamH);
    ctx.fillStyle = '#E0FFFF';
    ctx.fillRect(sx - px, sy - beamH, px * 2, beamH);
    // Floating Nexus Orb
    const orbY = sy - Math.round((26 + Math.sin(t * 3) * 3) * zoom);
    const r = Math.max(3, Math.round(5 * zoom));
    ctx.fillStyle = '#38BDF8'; ctx.fillRect(sx - r, orbY - r, r * 2, r * 2);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(sx - (r >> 1), orbY - (r >> 1), r, r);
  }
}
