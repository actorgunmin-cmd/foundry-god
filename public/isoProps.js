// FOUNDRY GOD — Complete Pixel-Baked 3D Asset & Hero Model Library (public/isoProps.js)
// Implements Claude Opus Master Spec §3 & §6:
//  - Pure integer art-pixel rendering only (no vector curves, gradients, or path outlines).
//  - 100% pure integer art-pixel PixelPainter sprites baked & cached via isoSprites.js.
//  - 5-tone hue-shifted makeRamp() shading, silhouette-only outlines, hi2 front-edge highlights,
//    footprint diamond shadows, and 3-step additive pixel floor lightpools.

import {
  PixelPainter, makeRamp, getBakedSprite, drawBakedSprite, drawPixelLightPool
} from './isoSprites.js';

// Shared 5-tone ramps
const R = {
  wood:     makeRamp('#8A5E3C'),
  oak:      makeRamp('#B5834B'),
  ebony:    makeRamp('#362823'),
  gold:     makeRamp('#D9A441'),
  stone:    makeRamp('#6B657D'),
  marble:   makeRamp('#D2CCE0'),
  steel:    makeRamp('#596578'),
  white:    makeRamp('#DCE3EC'),
  crimson:  makeRamp('#C82A3B'),
  dragon:   makeRamp('#E5484D'),
  orange:   makeRamp('#E07850'),
  green:    makeRamp('#4F8A3A'),
  nvidia:   makeRamp('#76B900'),
  cyan:     makeRamp('#38BDF8'),
  blue:     makeRamp('#2563EB'),
  pink:     makeRamp('#EC4899'),
  purple:   makeRamp('#8B5CF6'),
  yellow:   makeRamp('#EAB308'),
  porcel:   makeRamp('#CBD9E4')
};

// ── ① HERO: BOSS DRAGON ON TIERED MOSSY ALTAR (4x4, 96x88ap, 8f breath + 4f wings) ──
function buildBossDragon(f) {
  const p = new PixelPainter(104, 96, 52, 74);
  const cx = 52, by = 74;
  // 2-tier mossy stone altar base
  p.isoBox(cx, by + 6, 42, 21, 7, R.stone);
  p.isoBox(cx, by - 1, 32, 16, 6, R.stone);
  // Crimson summoning circle decal on altar top
  p.disc(cx, by - 8, 22, 11, '#8E1B2E');
  p.disc(cx, by - 8, 18, 9, R.stone.hi);
  p.disc(cx, by - 8, 12, 6, f % 2 === 0 ? '#E5484D' : '#FF7B54');
  p.disc(cx, by - 8, 9, 4, R.stone.hi);

  const bob = (f % 4 === 1 || f % 4 === 2) ? -2 : 0;
  const flap = [0, -6, -10, -4][f % 4];
  const cy = by - 22 + bob;

  // Far wing (70% scale, darker lo tone for perspective depth)
  p.line(cx + 6, cy - 8, cx + 26, cy - 26 + flap, R.dragon.lo2);
  for (let i = 0; i < 16; i++) {
    p.line(cx + 8 + Math.round(i * 0.9), cy - 6, cx + 25 - Math.round(i * 0.2), cy - 24 + flap + Math.round(i * 0.7), i % 2 ? R.dragon.lo : R.dragon.lo2);
  }

  // Near wing (full scale, 3 wing bones + dithered membrane)
  for (let i = 0; i < 24; i++) {
    p.line(cx - 4 - Math.round(i * 0.4), cy - 6, cx - 34 + Math.round(i * 0.7), cy - 28 + flap + Math.round(i * 0.75), i % 3 === 0 ? R.dragon.mid : R.dragon.lo);
  }
  p.line(cx - 4, cy - 8, cx - 35, cy - 29 + flap, R.dragon.hi);
  p.line(cx - 4, cy - 8, cx - 28, cy - 16 + flap, R.dragon.hi);
  p.line(cx - 4, cy - 8, cx - 18, cy - 8 + Math.round(flap * 0.5), R.dragon.hi);

  // Coiled scaly tail wrapping forward around altar + spiked tip
  for (let i = 0; i < 8; i++) {
    const tx = cx + 10 + i * 3 - Math.max(0, i - 3) * 4;
    const ty = by - 14 + i * 2;
    p.disc(tx, ty, 5 - Math.floor(i * 0.4), 4 - Math.floor(i * 0.3), i % 2 ? R.dragon.mid : R.dragon.lo);
    if (i % 2 === 0) p.px(tx, ty - 4, '#F4E9D0');
  }
  p.line(cx + 15, by + 1, cx + 22, by + 4, R.dragon.hi);

  // Clawed dragon feet gripping the stone altar
  for (const fx of [cx - 10, cx + 8]) {
    p.disc(fx, by - 10, 5, 3, R.dragon.lo);
    p.rect(fx - 4, by - 8, 2, 3, '#F4E9D0');
    p.rect(fx - 1, by - 8, 2, 3, '#F4E9D0');
    p.rect(fx + 2, by - 8, 2, 3, '#F4E9D0');
  }

  // Scaled crimson body (armored scale rows + wing-joint shadow + crisp high-contrast cream-gold belly!)
  p.disc(cx, cy + 4, 15, 12, R.dragon.lo2);
  p.disc(cx - 1, cy + 2, 14, 10, R.dragon.lo);
  p.disc(cx - 2, cy, 12, 8, R.dragon.mid);
  p.disc(cx - 4, cy - 3, 8, 5, R.dragon.hi);
  p.rect(cx - 8, cy - 5, 7, 2, R.dragon.hi2); // crisp shoulder specular ridge
  // Staggered armored scale highlights & shadows along back/flank
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const sx = cx + 1 + col * 3 - row;
      const sy = cy - 2 + row * 3;
      p.rect(sx, sy, 2, 1, R.dragon.hi);
      p.px(sx + 1, sy + 1, R.dragon.lo2);
    }
  }
  // Muscular curved neck connecting body to horned head
  for (let n = 0; n < 5; n++) {
    p.disc(cx - 4 - n, cy - 5 - n * 2, 6, 5, n % 2 ? R.dragon.mid : R.dragon.hi);
    p.rect(cx - 7 - n, cy - 6 - n * 2, 2, 2, R.dragon.hi2);
    p.rect(cx + 1 - n, cy - 8 - n * 2, 3, 2, '#F4E9D0'); // ivory dorsal spines
  }
  // High-contrast segmented cream-gold plated belly armor
  p.disc(cx - 4, cy + 5, 8, 6, '#F2C14E');
  p.disc(cx - 5, cy + 4, 6, 4, '#FFF3B0');
  for (let y = cy + 1; y <= cy + 10; y += 3) {
    p.rect(cx - 10, y, 12, 1, '#9A3412');
    p.rect(cx - 9, y + 1, 9, 1, '#FFF3B0');
  }

  // Horned dragon head (3/4 facing left) + open roaring jaw
  const hx = cx - 9, hy = cy - 14;
  p.disc(hx, hy, 9, 7, R.dragon.mid);
  p.disc(hx - 2, hy - 2, 6, 4, R.dragon.hi);
  p.rect(hx - 13, hy - 3, 9, 5, R.dragon.mid); // upper snout
  p.rect(hx - 13, hy - 3, 8, 1, R.dragon.hi2);
  p.px(hx - 12, hy - 2, '#1A0B0E'); // nostril
  // Lower jaw + white fangs
  const jawDrop = f >= 4 ? 2 : 0;
  p.rect(hx - 12, hy + 2 + jawDrop, 8, 3, R.dragon.lo);
  p.px(hx - 11, hy + 2, '#FFFFFF');
  p.px(hx - 8, hy + 2, '#FFFFFF');
  // Twin ivory curved horns + cheek spikes
  p.line(hx + 2, hy - 6, hx + 10, hy - 18, '#F4E9D0');
  p.line(hx + 3, hy - 6, hx + 11, hy - 17, '#C9B896');
  p.line(hx - 3, hy - 6, hx + 2, hy - 17, '#F4E9D0');
  p.line(hx + 5, hy - 1, hx + 10, hy - 3, '#F4E9D0');
  // Glowing fierce yellow eye + dark brow shadow
  p.rect(hx - 6, hy - 4, 4, 3, R.dragon.lo2);
  p.rect(hx - 5, hy - 3, 3, 2, '#FFE45C');
  p.px(hx - 5, hy - 3, '#FFFFFF');

  // 8-frame roaring fire breath cone on frames 4..7 + floating hot embers!
  if (f >= 4) {
    const len = 12 + (f - 4) * 5;
    p.glow(hx - 16, hy + 2, 12, '#FF8A1F');
    for (let i = 0; i < len; i += 2) {
      const r = 2 + Math.floor(i * 0.36);
      const col = i < 6 ? '#FFFFFF' : (i < 12 ? '#FFE45C' : (i < 20 ? '#FF8A1F' : '#E5484D'));
      p.disc(hx - 14 - i, hy + 2 + Math.floor(i * 0.28), r, r, col);
    }
    p.px(hx - 18 - (f % 4) * 4, hy - 3, '#FFE45C');
    p.px(hx - 24 - (f % 3) * 3, hy + 9, '#FF8A1F');
  }
  p.autoOutline(R.dragon.outline);
  return p;
}

// ── ② HERO: GIANT RTX MECHA + 5x4 STEEL GANTRY (88x124ap, 6f RTX core & scanner visor) ──
function buildGiantMecha(f) {
  const p = new PixelPainter(92, 128, 46, 108);
  const cx = 46, by = 108;
  // Steel assembly deck
  p.isoBox(cx, by + 6, 38, 19, 6, R.steel);
  // Rear 2 gantry I-beam columns
  p.rect(cx - 32, by - 94, 6, 86, R.steel.lo);
  p.rect(cx - 31, by - 94, 2, 86, R.steel.hi);
  p.rect(cx + 26, by - 94, 6, 86, R.steel.lo);
  p.rect(cx + 27, by - 94, 2, 86, R.steel.hi);
  // Overhead crane girder + swaying hook
  p.rect(cx - 34, by - 98, 68, 7, R.steel.mid);
  p.rect(cx - 34, by - 98, 68, 2, R.steel.hi2);
  const hookX = cx + [-4, -2, 0, 2, 0, -2][f % 6];
  p.rect(hookX, by - 91, 2, 10, R.steel.lo2);
  p.rect(hookX - 2, by - 81, 6, 3, R.yellow.mid);

  // Armored Mecha Legs (calves, knee spheres, thighs, pelvis)
  for (const sx of [-11, 11]) {
    p.isoBox(cx + sx, by - 2, 7, 4, 20, R.white);
    p.disc(cx + sx, by - 24, 5, 4, R.steel.mid);
    p.isoBox(cx + sx, by - 26, 6, 3, 14, R.white);
    // Hazard knee trim
    p.rect(cx + sx - 4, by - 12, 8, 2, R.orange.mid);
  }
  p.isoBox(cx, by - 38, 12, 6, 9, R.steel);

  // Armored White/Gunmetal Torso + Glowing 6f Hexagonal NVIDIA RTX Core!
  p.isoBox(cx, by - 47, 18, 9, 26, R.white);
  p.rect(cx - 12, by - 68, 24, 16, R.steel.lo);
  const coreCols = ['#76B900', '#8FD400', '#BEF264', '#D9F99D', '#BEF264', '#8FD400'];
  p.glow(cx, by - 60, 11, '#76B900');
  p.disc(cx, by - 60, 6, 6, R.steel.lo2);
  p.disc(cx, by - 60, 5, 5, coreCols[f % 6]);
  p.disc(cx, by - 60, 2, 2, '#F7FEE7');

  // Heavy Orange Shoulder Armor Cannons + Forearms
  for (const sx of [-22, 22]) {
    p.isoBox(cx + sx, by - 58, 8, 5, 16, R.orange);
    p.isoBox(cx + sx, by - 38, 6, 4, 18, R.steel);
    p.rect(cx + sx - 3, by - 76, 6, 5, R.steel.hi); // shoulder barrel
  }

  // Iconic Horned V-Fin Mecha Head + 4f Scanning Cyan Visor!
  p.isoBox(cx, by - 74, 9, 5, 13, R.white);
  p.rect(cx - 6, by - 82, 12, 4, '#0B1220');
  p.rect(cx - 5, by - 81, 10, 2, '#38BDF8');
  const scanX = cx - 4 + (f % 4) * 2;
  p.rect(scanX, by - 81, 2, 2, '#E0F2FE');
  // Gold V-fin antenna (2:1 crisp pixel stair lines!)
  p.line(cx, by - 84, cx - 12, by - 94, R.gold.hi2);
  p.line(cx, by - 85, cx - 12, by - 95, R.gold.mid);
  p.line(cx, by - 84, cx + 12, by - 94, R.gold.hi2);
  p.line(cx, by - 85, cx + 12, by - 95, R.gold.mid);

  p.autoOutline(R.steel.outline);
  return p;
}

// ── Articulated Industrial Orange Welding Arm (6f rotation + welding arc flash) ──
function buildWelderArm(f) {
  const p = new PixelPainter(48, 56, 24, 46);
  const cx = 24, by = 46;
  p.isoBox(cx, by, 10, 5, 7, R.yellow);
  const ang = [-5, -2, 2, 5, 2, -2][f % 6];
  p.line(cx, by - 8, cx - 8 + Math.round(ang * 0.4), by - 26, R.orange.hi);
  p.line(cx + 1, by - 8, cx - 7 + Math.round(ang * 0.4), by - 26, R.orange.lo);
  p.disc(cx - 8 + Math.round(ang * 0.4), by - 26, 3, 3, R.steel.mid);
  p.line(cx - 8 + Math.round(ang * 0.4), by - 26, cx + 10 + ang, by - 22, R.yellow.hi);
  p.line(cx - 8 + Math.round(ang * 0.4), by - 25, cx + 10 + ang, by - 21, R.yellow.lo);
  if (f % 2 === 0) {
    p.glow(cx + 12 + ang, by - 21, 9, '#38BDF8');
    p.disc(cx + 12 + ang, by - 21, 3, 3, '#FFFFFF');
    p.px(cx + 16 + ang, by - 25, '#FEF08A');
    p.px(cx + 15 + ang, by - 16, '#FEF08A');
  }
  p.autoOutline(R.steel.outline);
  return p;
}

// ── ③ HERO: JENSEN CEO L-DESK + 32" CHART MONITOR + MINI RTX 5090 + TUFTED CHAIR ──
function buildJensenDesk(f) {
  const p = new PixelPainter(84, 64, 42, 50);
  const cx = 42, by = 50;
  // Executive Tufted Leather High-Back Chair behind desk
  p.isoBox(cx, by - 14, 7, 4, 20, R.ebony);
  p.px(cx - 2, by - 26, R.ebony.lo2); p.px(cx + 2, by - 26, R.ebony.lo2);
  p.px(cx - 2, by - 22, R.ebony.lo2); p.px(cx + 2, by - 22, R.ebony.lo2);

  // L-shaped Ebony Executive Desk + Gold Molding Trim
  p.isoBox(cx, by, 30, 15, 16, R.ebony);
  p.line(cx - 29, by - 16, cx, by - 1, R.gold.hi2);
  p.line(cx, by - 1, cx + 29, by - 16, R.gold.mid);
  // Gold "CEO" nameplate on front
  p.rect(cx - 6, by - 6, 12, 4, R.gold.hi);
  p.rect(cx - 5, by - 5, 10, 2, R.ebony.lo2);
  p.rect(cx - 4, by - 5, 8, 1, R.gold.hi2);

  // 32" Widescreen Monitor w/ 4f NVIDIA Green Stock Chart!
  p.rect(cx - 16, by - 36, 20, 14, '#0B1218');
  p.rect(cx - 15, by - 35, 18, 12, '#0E1F14');
  for (let i = 0; i < 6; i++) {
    const hBar = 3 + ((i * 2 + f) % 8);
    p.rect(cx - 13 + i * 3, by - 24 - hBar, 2, hBar, '#76B900');
  }
  p.rect(cx - 8, by - 22, 4, 4, R.steel.mid);

  // Miniature RTX 5090 Founder's Edition Trophy on right side of desk!
  p.isoBox(cx + 12, by - 17, 10, 5, 6, R.steel);
  p.rect(cx + 5, by - 21, 14, 2, '#76B900');
  p.glow(cx + 12, by - 20, 7, '#76B900');

  p.autoOutline(R.ebony.outline);
  return p;
}

// ── RTX 5090 MARBLE & GLASS DISPLAY PEDESTAL (4f spinning twin fans!) ──
function buildRtxDisplay(f) {
  const p = new PixelPainter(40, 56, 20, 46);
  const cx = 20, by = 46;
  p.isoBox(cx, by, 13, 7, 18, R.marble);
  // RTX 5090 GPU inside glass case
  p.rect(cx - 10, by - 30, 20, 9, '#1A1A1C');
  p.rect(cx - 10, by - 30, 20, 1, '#C9CED6');
  p.rect(cx - 10, by - 22, 20, 1, '#C9CED6');
  // Twin spinning 7-blade fans
  for (const fx of [cx - 5, cx + 5]) {
    p.disc(fx, by - 26, 3, 3, '#333842');
    const ox = (f % 2 === 0) ? 2 : 1, oy = (f % 2 === 0) ? 1 : 2;
    p.line(fx - ox, by - 26 - oy, fx + ox, by - 26 + oy, '#94A3B8');
  }
  p.rect(cx - 6, by - 29, 12, 1, '#76B900');
  // Translucent glass cube overlay + diagonal reflection streaks
  p.rect(cx - 12, by - 38, 24, 20, 'rgba(186,230,253,0.16)');
  p.line(cx - 12, by - 38, cx + 12, by - 38, '#E0F2FE');
  p.line(cx - 12, by - 38, cx - 12, by - 18, '#E0F2FE');
  p.line(cx + 12, by - 38, cx + 12, by - 18, '#BAE6FD');
  p.line(cx - 9, by - 35, cx - 3, by - 21, 'rgba(255,255,255,0.55)');
  p.line(cx - 5, by - 35, cx + 1, by - 21, 'rgba(255,255,255,0.35)');
  p.autoOutline(R.steel.outline);
  return p;
}

// ── ④ HERO: SATURN/STARSHIP ROCKET + LATTICE LAUNCH TOWER (64x164ap, 8-band cylinder + 8f flame) ──
function buildSpaceRocket(f) {
  const p = new PixelPainter(76, 168, 38, 148);
  const cx = 42, by = 148;

  // Red Lattice X-Braced Launch Gantry Tower (left of rocket)
  const tx = 14;
  p.rect(tx, by - 126, 3, 126, R.crimson.mid);
  p.rect(tx + 12, by - 126, 3, 126, R.crimson.lo);
  for (let y = by - 120; y < by; y += 16) {
    p.rect(tx, y, 15, 2, R.crimson.hi);
    p.line(tx + 2, y + 2, tx + 12, y + 14, R.crimson.mid);
    p.line(tx + 12, y + 2, tx + 2, y + 14, R.crimson.lo);
  }
  // 2 Umbilical arms reaching the rocket
  p.rect(tx + 14, by - 96, 18, 3, R.steel.hi);
  p.rect(tx + 14, by - 64, 18, 3, R.steel.mid);
  // Blinking red aviation beacon on tower top
  p.disc(tx + 7, by - 130, 3, 3, f % 2 === 0 ? '#FF4D4D' : '#7F1D1D');
  if (f % 2 === 0) p.glow(tx + 7, by - 130, 8, '#EF4444');

  // Exhaust thruster flame + steam clouds at base!
  const flameH = 14 + (f % 4) * 4;
  p.glow(cx, by - 4, 18, '#F97316');
  for (let y = 0; y < flameH; y++) {
    const hw = Math.max(1, Math.round((1 - y / flameH) * 9));
    p.rect(cx - hw, by - 8 + y, hw * 2, 1, y < flameH * 0.4 ? '#FFFFFF' : (y < flameH * 0.72 ? '#FDE047' : '#F97316'));
  }
  // White pixel steam billows
  p.disc(cx - 12 - (f % 3), by + 2, 7, 4, '#CBD5E1');
  p.disc(cx + 12 + (f % 3), by + 2, 7, 4, '#E2E8F0');

  // Red Rocket Stabilizer Fins (3 visible in iso perspective)
  for (let y = 0; y < 22; y++) {
    const ext = Math.round((y / 22) * 11);
    p.rect(cx - 10 - ext, by - 36 + y, ext + 2, 1, R.crimson.lo);
    p.rect(cx + 9, by - 36 + y, ext + 2, 1, R.crimson.mid);
  }

  // 8-band Cylindrical Shaded White Fuselage (Opus §6 ④ exact 8-band shading!)
  const bands = [R.white.lo, R.white.mid, R.white.hi, R.white.hi2, R.white.hi2, R.white.hi, R.white.mid, R.white.lo, R.white.lo2];
  const rLeft = cx - 9;
  for (let i = 0; i < 18; i++) {
    const col = bands[Math.floor((i / 18) * bands.length)];
    p.rect(rLeft + i, by - 114, 1, 102, col);
  }
  // Stage separation rings + Saturn black-white roll bands
  p.rect(rLeft, by - 44, 18, 10, '#1E2430');
  p.rect(rLeft + 4, by - 44, 6, 10, R.white.hi2);
  p.rect(rLeft, by - 78, 18, 2, R.steel.lo2);
  p.rect(rLeft, by - 104, 18, 2, R.steel.lo2);
  // NVIDIA Green + GitHub Emblem & Porthole
  p.rect(rLeft, by - 72, 18, 5, '#76B900');
  p.disc(cx, by - 90, 4, 4, '#0F172A');
  p.disc(cx, by - 90, 3, 3, '#38BDF8');
  p.px(cx - 1, by - 91, '#FFFFFF');

  // Pointed Red Nosecone
  for (let y = 0; y < 26; y++) {
    const hw = Math.max(1, Math.round((y / 26) * 9));
    p.rect(cx - hw, by - 140 + y, hw * 2, 1, hw > 4 ? R.crimson.mid : R.crimson.hi);
    p.px(cx - Math.max(0, hw - 2), by - 140 + y, R.crimson.hi2);
  }
  p.autoOutline(R.steel.outline);
  return p;
}

// ── ⑤ HERO: TESLA CYBERTRUCK + EV CHARGER (68x38ap, 6 flat stainless facets!) ──
function buildCybertruck(f) {
  const p = new PixelPainter(74, 42, 37, 34);
  const cx = 37, by = 34;
  // EV Charger stand beside truck
  p.rect(6, by - 22, 6, 22, R.steel.mid);
  p.rect(7, by - 20, 4, 4, f % 2 === 0 ? '#76B900' : '#4ADE80');

  // Angular 6-facet flat-shaded stainless Cybertruck (ZERO gradients!)
  // Roof slope (hi2) & Bonnet (hi)
  for (let x = -22; x <= 24; x++) {
    const topY = x < -4 ? Math.round(-12 - ((x + 22) / 18) * 10) : Math.round(-22 + ((x + 4) / 28) * 7);
    const midY = -12;
    p.rect(cx + x, by + topY, 1, midY - topY, x < -4 ? '#E8EDF2' : '#FFFFFF');
    // Tinted dark angular glass window
    if (x >= -14 && x <= 10 && topY < -14) {
      p.rect(cx + x, by + topY + 2, 1, Math.max(1, (-13) - (topY + 2)), '#1A2230');
    }
    // Upper side panel (mid) & lower brushed steel skirt (lo)
    p.rect(cx + x, by - 12, 1, 5, '#B8C1CC');
    p.rect(cx + x, by - 7, 1, 4, '#8A94A3');
  }
  // Full-width glowing white LED headlight bar!
  p.rect(cx - 24, by - 12, 4, 2, '#FFFFFF');
  p.glow(cx - 23, by - 11, 6, '#38BDF8');
  // Rear red tail light bar
  p.rect(cx + 23, by - 14, 2, 2, '#EF4444');
  // Twin angular wheel arches + hexagonal wheels
  for (const wx of [cx - 13, cx + 13]) {
    p.disc(wx, by - 4, 6, 5, '#11151E');
    p.disc(wx, by - 4, 3, 3, '#64748B');
    p.px(wx, by - 4, '#CBD5E1');
  }
  p.autoOutline('#141A24');
  return p;
}

// ── ⑥ HERO: HIGGSFIELD CINEMA WIDESCREEN ON 3D THEATER STAGE (156x92ap, gold frame, pleated velvet curtains, 12f movie!) ──
function buildCinemaScreen(f) {
  const p = new PixelPainter(156, 94, 78, 84);
  // Grounded oak theater podium & crimson velvet stage runner
  p.isoBox(78, 86, 68, 16, 12, R.ebony);
  p.rect(14, 70, 128, 4, R.crimson.mid);
  p.rect(14, 70, 128, 1, R.gold.hi2);
  // Stage footlights (5 warm glowing bulbs along stage edge)
  for (let i = 0; i < 5; i++) {
    const lx = 26 + i * 26;
    p.rect(lx - 2, 68, 5, 3, R.gold.lo);
    p.rect(lx - 1, 67, 3, 2, '#FFE45C');
    p.glow(lx, 67, 5, '#F59E0B');
  }
  // Twin brass stage support pillars holding the screen frame
  p.rect(12, 60, 6, 14, R.gold.mid);
  p.rect(138, 60, 6, 14, R.gold.mid);
  // Gold 3-step molded proscenium frame
  p.rect(4, 4, 148, 62, R.gold.lo);
  p.rect(6, 6, 144, 58, R.gold.hi);
  p.rect(8, 8, 140, 54, R.gold.hi2);
  p.rect(10, 10, 136, 50, '#0B0E1A');

  // 12-frame Animated Sci-Fi Movie Loop inside screen (116x46ap)
  const sx = 20, sy = 12, sw = 116, sh = 46;
  p.dither(sx, sy, sw, 25, '#1E1B4B', '#4C1D95', 2);
  p.dither(sx, sy + 25, sw, 21, '#701A75', '#EC4899', 2);
  // Perspective synthwave grid lines on lower half
  for (let gx = 0; gx < 6; gx++) {
    p.line(sx + 58, sy + 25, sx + gx * 23, sy + 46, 'rgba(56,189,248,0.45)');
  }
  // Giant glowing retro sun
  p.disc(sx + 58, sy + 23, 13, 13, '#FDE047');
  p.rect(sx + 44, sy + 25, 28, 2, '#EC4899');
  p.rect(sx + 44, sy + 29, 28, 2, '#701A75');
  // Animated starship flying across the cinema screen!
  const shipX = sx + 8 + ((f * 9) % 94);
  const shipY = sy + 15 + (f % 3) * 2;
  p.rect(shipX, shipY, 12, 4, '#FFFFFF');
  p.rect(shipX + 3, shipY - 2, 5, 2, '#38BDF8');
  p.rect(shipX - 6, shipY + 1, 6, 2, '#F97316');
  // Subtle scanlines
  for (let y = sy; y < sy + sh; y += 3) p.rect(sx, y, sw, 1, 'rgba(0,0,0,0.16)');

  // Pleated Crimson Velvet Curtains (left & right, 4ap vertical pleat rhythm + gold bottom fringe!)
  for (const bx of [10, 136]) {
    for (let x = 0; x < 10; x++) {
      const col = [R.crimson.hi, R.crimson.mid, R.crimson.lo, R.crimson.mid][x & 3];
      p.rect(bx + x, 10, 1, 50, col);
    }
    p.rect(bx, 58, 10, 2, R.gold.hi2);
  }
  p.autoOutline(R.ebony.outline);
  return p;
}

// ── ⑦ HERO: ESPRESSO CAFE BAR + CHROME MACHINE + PASTRY CASE + STRIPED AWNING ──
function buildCafeBar(f) {
  const p = new PixelPainter(96, 68, 48, 58);
  const cx = 48, by = 58;
  // Oak louvered counter + white marble slab top
  p.isoBox(cx, by, 38, 14, 18, R.wood);
  p.isoBox(cx, by - 18, 39, 15, 3, R.marble);
  // Brass footrest rail
  p.line(cx - 34, by - 2, cx, by + 13, R.gold.hi2);
  // Chrome 2-group Espresso Machine + pressure gauges + 4f steam
  p.isoBox(cx - 14, by - 21, 10, 6, 12, R.white);
  p.disc(cx - 16, by - 28, 2, 2, '#FFFFFF'); p.px(cx - 16, by - 28, '#EF4444');
  p.disc(cx - 10, by - 28, 2, 2, '#FFFFFF'); p.px(cx - 10, by - 28, '#EF4444');
  const sy = by - 34 - (f % 4) * 2;
  p.rect(cx - 12, sy, 2, 3, 'rgba(255,255,255,0.75)');
  p.rect(cx - 10, sy - 3, 2, 2, 'rgba(255,255,255,0.5)');
  // Glass Pastry Display Case w/ croissants & cakes
  p.rect(cx + 6, by - 31, 20, 11, 'rgba(186,230,253,0.22)');
  p.rect(cx + 8, by - 24, 5, 3, R.oak.hi);
  p.rect(cx + 15, by - 25, 5, 4, R.pink.hi);
  p.rect(cx + 21, by - 24, 4, 3, R.yellow.hi);
  // Scalloped Pink/White Striped Awning supported by wooden posts
  p.rect(cx - 34, by - 50, 3, 30, R.wood.lo);
  p.rect(cx + 31, by - 50, 3, 30, R.wood.lo);
  for (let i = 0; i < 12; i++) {
    const col = i % 2 === 0 ? R.pink.mid : '#FFF5F7';
    const hi  = i % 2 === 0 ? R.pink.hi  : '#FFFFFF';
    p.rect(cx - 36 + i * 6, by - 56, 6, 10, col);
    p.rect(cx - 36 + i * 6, by - 56, 6, 2, hi);
    p.rect(cx - 35 + i * 6, by - 46, 4, 2, col); // scalloped bottom edge
  }
  p.autoOutline(R.ebony.outline);
  return p;
}

// ── ⑧ HERO: TAVERN STONE FIREPLACE + ANTLERS + 6f ANIMATED HEARTH FIRE ──
function buildFireplace(f) {
  const p = new PixelPainter(64, 78, 32, 68);
  const cx = 32, by = 68;
  // Stone chimney & arch body
  p.isoBox(cx, by, 22, 11, 46, R.stone);
  p.isoBox(cx, by - 46, 14, 7, 18, R.stone);
  // Wooden mantle shelf + candlesticks + antlers
  p.isoBox(cx, by - 26, 24, 12, 4, R.wood);
  p.rect(cx - 16, by - 35, 3, 7, R.gold.hi); p.px(cx - 15, by - 36, '#FFE45C');
  p.rect(cx + 13, by - 35, 3, 7, R.gold.hi); p.px(cx + 14, by - 36, '#FFE45C');
  p.line(cx, by - 36, cx - 10, by - 44, '#E8D8B8');
  p.line(cx, by - 36, cx + 10, by - 44, '#E8D8B8');
  // Recessed dark firebox + logs + 6-frame blazing fire!
  p.rect(cx - 11, by - 20, 22, 17, '#150F0E');
  p.rect(cx - 9, by - 6, 18, 3, R.wood.lo);
  const fl = [0, -2, -4, -2, -3, -1][f % 6];
  p.glow(cx, by - 12, 14, '#FF8A1F');
  p.disc(cx, by - 10, 8, 6, '#E5484D');
  p.disc(cx, by - 12 + fl, 6, 5, '#FF8A1F');
  p.disc(cx, by - 10 + Math.round(fl * 0.5), 3, 3, '#FFE45C');
  // Rising chimney smoke pixel puffs
  const sy = by - 66 - (f % 6) * 2;
  p.disc(cx + (f % 3) - 1, sy, 5, 3, 'rgba(226,232,240,0.65)');
  p.autoOutline(R.stone.outline);
  return p;
}

// ── ⑨ HERO: GLASS SMOKING BOOTH + 4f EXHAUST FAN + 6f SMOKE (96x72ap) ──
function buildSmokingBooth(f) {
  const p = new PixelPainter(92, 74, 46, 62);
  const cx = 46, by = 62;
  // Wooden deck base
  p.isoBox(cx, by, 36, 18, 4, R.wood);
  // Interior bench & 2 standing ashtrays
  p.isoBox(cx - 8, by - 5, 14, 6, 7, R.oak);
  p.isoBox(cx + 14, by - 4, 4, 2, 14, R.steel);
  p.px(cx + 14, by - 19, '#FF6A1A');
  // Translucent cyan glass walls + frosted bottom 30% + diagonal reflections!
  p.rect(cx - 32, by - 42, 64, 34, 'rgba(125,211,252,0.16)');
  p.dither(cx - 32, by - 18, 64, 10, 'rgba(224,242,254,0.28)', 'rgba(125,211,252,0.08)', 2);
  p.line(cx - 24, by - 40, cx - 10, by - 12, 'rgba(255,255,255,0.48)');
  p.line(cx - 18, by - 40, cx - 4, by - 12, 'rgba(255,255,255,0.28)');
  // Black aluminum corner posts
  for (const px of [cx - 32, cx + 30, cx - 2]) p.rect(px, by - 46, 3, 42, '#1E242E');
  // Cantilevered flat roof + 4f spinning ventilation fan!
  p.isoBox(cx, by - 44, 38, 19, 4, R.steel);
  p.disc(cx, by - 50, 7, 4, R.steel.lo2);
  const bx = (f % 2 === 0) ? 5 : 2, by2 = (f % 2 === 0) ? 1 : 3;
  p.line(cx - bx, by - 50 - by2, cx + bx, by - 50 + by2, R.white.hi);
  // 6f smoke rising into exhaust fan & venting out top!
  const sy = by - 54 - (f % 6) * 2;
  p.disc(cx + (f % 3) - 1, sy, 4, 3, 'rgba(226,232,240,0.62)');
  // Cigarette sign badge on roof edge
  p.rect(cx - 10, by - 44, 16, 6, '#0F172A');
  p.rect(cx - 7, by - 42, 8, 2, '#FFFFFF');
  p.rect(cx + 1, by - 42, 3, 2, '#F97316');
  p.autoOutline('#10141C');
  return p;
}

// ── ⑩ HERO: DUAL-MONITOR WALNUT DEV DESK + MESH CHAIR (58x46ap, 4f scrolling code!) ──
function buildDevDesk(f, accent = '#E07850') {
  const p = new PixelPainter(60, 48, 30, 38);
  const cx = 30, by = 38;
  // Black metal legs + walnut desktop (3ap thick + hi2 front edge)
  p.rect(cx - 20, by - 14, 3, 14, '#181E29');
  p.rect(cx + 17, by - 14, 3, 14, '#181E29');
  p.isoBox(cx, by - 10, 22, 11, 4, R.wood);
  // Dual 24ap Monitors angled inward 15° (left uses right-face tone, right uses left-face tone!)
  p.rect(cx - 19, by - 31, 17, 13, R.steel.lo2);
  p.rect(cx - 18, by - 30, 15, 11, '#0C1420');
  p.rect(cx + 2, by - 31, 17, 13, R.steel.lo);
  p.rect(cx + 3, by - 30, 15, 11, '#0F1926');
  // 4-frame colorful scrolling syntax lines
  const cols = [accent, '#4ADE80', '#38BDF8', '#FACC15'];
  for (let i = 0; i < 4; i++) {
    const c = cols[(i + f) % 4];
    p.rect(cx - 16, by - 28 + i * 2, 5 + ((i * 3 + f) % 8), 1, c);
    p.rect(cx + 5, by - 28 + i * 2, 4 + ((i * 2 + f) % 9), 1, cols[(i + f + 1) % 4]);
  }
  // Keyboard, mouse, steaming coffee mug, yellow post-it notes
  p.rect(cx - 7, by - 14, 12, 3, R.steel.lo2);
  p.dither(cx - 6, by - 13, 10, 1, R.white.hi, R.steel.lo2, 2);
  p.rect(cx + 8, by - 14, 3, 2, R.white.mid);
  p.rect(cx + 14, by - 17, 4, 4, '#FFFFFF'); // mug
  if (f % 2 === 0) p.px(cx + 15, by - 19, 'rgba(255,255,255,0.7)');
  p.rect(cx - 19, by - 21, 3, 3, '#FDE047'); // post-it
  // Mesh Ergonomic Chair in front
  p.isoBox(cx, by + 2, 7, 4, 8, R.steel);
  p.dither(cx - 5, by - 9, 10, 8, accent, '#1E293B', 2);
  p.autoOutline(R.ebony.outline);
  return p;
}

// ── ⑩b HERO: 5-SHELF PACKED COLORFUL BOOKSHELF (52x60ap) ──
function buildBookshelf() {
  const p = new PixelPainter(54, 62, 27, 54);
  const cx = 27, by = 54;
  p.isoBox(cx, by, 20, 8, 44, R.wood);
  const bCols = ['#E5484D', '#3B82F6', '#22C55E', '#FACC15', '#A855F7', '#F97316', '#EC4899', '#38BDF8'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = by - 40 + shelf * 9;
    p.rect(cx - 17, sy + 7, 34, 1, R.wood.hi2);
    let x = cx - 16;
    let idx = shelf * 7;
    while (x < cx + 14) {
      const bw = 2 + ((idx * 3) % 3);
      const bh = 5 + ((idx * 5) % 3);
      const col = bCols[idx % bCols.length];
      p.rect(x, sy + 7 - bh, bw, bh, col);
      p.rect(x, sy + 7 - bh, bw, 1, '#FFFFFF');
      x += bw + 1;
      idx++;
    }
  }
  // Tiny potted plant & gold trophy on top shelf
  p.rect(cx - 10, by - 48, 5, 4, R.orange.mid);
  p.disc(cx - 8, by - 51, 4, 3, R.green.hi);
  p.rect(cx + 8, by - 50, 4, 6, R.gold.hi);
  p.autoOutline(R.ebony.outline);
  return p;
}

// ── GRAND PLAZA 3x3 FOUNTAIN (Opus §2.1 Central Hub Landmark, 4f animated water!) ──
function buildPlazaFountain(f) {
  const p = new PixelPainter(88, 64, 44, 46);
  const cx = 44, by = 46;
  p.isoBox(cx, by + 6, 36, 18, 9, R.marble);
  p.disc(cx, by - 3, 28, 13, '#1E88C9');
  p.disc(cx, by - 3, 22, 10, '#4FC3F7');
  // Center pedestal + rising jet + animated splash droplets
  p.isoBox(cx, by - 4, 8, 4, 18, R.marble);
  p.isoBox(cx, by - 22, 12, 6, 4, R.marble);
  const jet = 6 + (f % 4) * 2;
  p.rect(cx - 2, by - 26 - jet, 4, jet, '#BFF3FF');
  p.disc(cx - 10 - (f % 3), by - 14 + (f % 4) * 3, 2, 2, '#E0F2FE');
  p.disc(cx + 10 + (f % 3), by - 14 + (f % 4) * 3, 2, 2, '#E0F2FE');
  p.autoOutline(R.stone.outline);
  return p;
}

// ── ALL REMAINING PROPS PORTED 100% TO PURE INTEGER ART-PIXEL PRIMITIVES! ──
function buildSimpleBuilder(id, f) {
  const p = new PixelPainter(60, 68, 30, 56);
  const cx = 30, by = 56;
  switch (id) {
    case 'server_rack':
      p.isoBox(cx, by, 12, 6, 36, R.steel);
      for (let r = 0; r < 6; r++) {
        p.rect(cx - 9, by - 32 + r * 5, 6, 2, (r + f) % 2 === 0 ? '#76B900' : '#38BDF8');
        p.rect(cx + 3, by - 32 + r * 5, 6, 2, (r === f % 6) ? '#FACC15' : '#22C55E');
      }
      p.autoOutline(R.steel.outline);
      return p;
    case 'plant':
      p.isoBox(cx, by, 7, 4, 10, R.orange);
      p.disc(cx - 5, by - 14, 6, 5, R.green.lo);
      p.disc(cx + 5, by - 15, 6, 5, R.green.mid);
      p.disc(cx, by - 19, 7, 5, R.green.hi);
      p.autoOutline(R.green.outline);
      return p;
    case 'chandelier':
      p.isoBox(cx, by, 7, 4, 4, R.gold);
      p.rect(cx - 2, by - 36, 4, 34, R.gold.mid);
      p.rect(cx - 14, by - 30, 28, 3, R.gold.hi);
      for (const ox of [-12, 0, 12]) {
        p.rect(cx + ox - 1, by - 35, 3, 5, '#FEF3C7');
        p.glow(cx + ox, by - 37, 6, '#F59E0B');
        p.disc(cx + ox, by - 37 - (f % 2), 2, 2, '#FFE45C');
      }
      p.autoOutline(R.gold.outline);
      return p;
    case 'marine_armor':
      p.isoBox(cx, by, 10, 5, 5, R.steel);
      p.isoBox(cx, by - 6, 9, 5, 18, R.blue);
      p.disc(cx - 10, by - 20, 5, 5, R.blue.hi);
      p.disc(cx + 10, by - 20, 5, 5, R.blue.hi);
      p.disc(cx, by - 28, 6, 5, R.blue.mid);
      p.rect(cx - 4, by - 29, 8, 3, f % 2 === 0 ? '#38BDF8' : '#FACC15');
      p.autoOutline(R.blue.outline);
      return p;
    case 'crystal_core': {
      const bob = [0, -2, -4, -2][f % 4];
      p.isoBox(cx, by, 18, 9, 7, R.marble);
      p.glow(cx, by - 28 + bob, 18, '#38BDF8');
      for (let y = -18; y <= 18; y++) {
        const hw = Math.max(1, Math.round((1 - Math.abs(y) / 18) * 12));
        p.rect(cx - hw, by - 28 + bob + y, hw, 1, y < 0 ? '#E0F2FE' : '#38BDF8');
        p.rect(cx, by - 28 + bob + y, hw, 1, y < 0 ? '#38BDF8' : '#0284C7');
      }
      p.autoOutline('#0C4A6E');
      return p;
    }
    case 'ice_block':
      p.isoBox(cx, by, 14, 7, 18, R.cyan);
      p.rect(cx - 7, by - 19, 3, 10, '#E0F2FE');
      p.autoOutline('#0369A1');
      return p;
    case 'stone_pillar':
      p.isoBox(cx, by, 10, 5, 5, R.marble);
      p.isoBox(cx, by - 5, 7, 4, 34, R.marble);
      p.isoBox(cx, by - 39, 10, 5, 5, R.marble);
      p.autoOutline(R.stone.outline);
      return p;
    case 'velvet_seat':
      p.isoBox(cx, by, 9, 5, 7, R.crimson);
      p.isoBox(cx + 2, by - 7, 8, 3, 10, R.crimson);
      p.autoOutline(R.crimson.outline);
      return p;
    case 'projector':
      p.line(cx, by - 16, cx - 8, by, R.steel.mid);
      p.line(cx, by - 16, cx + 8, by, R.steel.mid);
      p.isoBox(cx, by - 16, 10, 5, 9, R.steel);
      p.disc(cx - 5, by - 28, 5, 5, R.white.mid);
      p.disc(cx + 5, by - 28, 5, 5, R.white.mid);
      p.glow(cx + 12, by - 21, 7, '#FDE047');
      p.autoOutline(R.steel.outline);
      return p;
    case 'treasure_chest':
      p.isoBox(cx, by, 12, 6, 12, R.oak);
      p.rect(cx - 3, by - 10, 6, 6, R.gold.hi2);
      if (f % 2 === 0) p.px(cx, by - 18, '#FEF08A');
      p.autoOutline(R.ebony.outline);
      return p;
    case 'flower_hedge':
      p.isoBox(cx, by, 14, 7, 12, R.green);
      for (const [ox, oy, c] of [[-6,-14,'#F472B6'],[4,-15,'#FDE047'],[0,-12,'#FFFFFF'],[-2,-16,'#FB7185'],[7,-12,'#C4B5FD']]) {
        p.rect(cx + ox, by + oy, 3, 3, c);
      }
      p.autoOutline(R.green.outline);
      return p;
    case 'garden_tree': {
      // Multi-cluster Bayer-dithered pixel tree (Opus §6)
      p.rect(cx - 4, by - 22, 8, 22, R.wood.mid);
      p.rect(cx - 4, by - 22, 3, 22, R.wood.hi);
      p.disc(cx - 10, by - 26, 11, 9, R.green.lo);
      p.disc(cx + 10, by - 26, 11, 9, R.green.mid);
      p.disc(cx, by - 36, 13, 10, R.green.hi);
      p.dither(cx - 8, by - 42, 12, 7, R.green.hi2, R.green.hi, 2);
      p.autoOutline(R.green.outline);
      return p;
    }
    case 'park_bench':
      p.isoBox(cx, by, 16, 7, 6, R.oak);
      p.isoBox(cx - 2, by - 6, 15, 3, 8, R.oak);
      p.autoOutline(R.ebony.outline);
      return p;
    case 'ashtray':
      p.isoBox(cx, by, 6, 3, 18, R.steel);
      p.rect(cx - 2, by - 20, 4, 2, '#F97316');
      p.disc(cx + (f % 3) - 1, by - 26 - (f % 4) * 3, 3, 2, 'rgba(226,232,240,0.65)');
      p.autoOutline(R.steel.outline);
      return p;
    case 'arcade':
      p.isoBox(cx, by, 12, 6, 30, R.purple);
      // Glowing arcade marquee banner
      p.rect(cx - 10, by - 31, 14, 4, '#FDE047');
      p.rect(cx - 9, by - 30, 12, 2, f % 2 === 0 ? '#EC4899' : '#38BDF8');
      // Recessed CRT monitor w/ animated Space Invader sprites + glow
      p.rect(cx - 10, by - 25, 13, 10, '#070C18');
      p.glow(cx - 4, by - 20, 7, f % 2 === 0 ? '#38BDF8' : '#EC4899');
      p.rect(cx - 8 + (f % 4), by - 23, 3, 2, '#4ADE80');
      p.rect(cx - 3 - (f % 3), by - 23, 3, 2, '#F472B6');
      p.rect(cx - 5 + (f % 3), by - 18, 4, 2, '#38BDF8');
      // Control deck w/ red joystick & buttons + coin slot
      p.rect(cx - 10, by - 14, 13, 3, R.steel.lo);
      p.px(cx - 8, by - 15, '#EF4444');
      p.px(cx - 4, by - 13, '#FACC15');
      p.px(cx - 1, by - 13, '#4ADE80');
      p.rect(cx - 6, by - 8, 4, 4, '#111827');
      p.px(cx - 4, by - 6, '#EF4444');
      p.autoOutline(R.purple.outline);
      return p;
    case 'sofa':
      p.isoBox(cx, by, 18, 9, 8, R.crimson);
      p.isoBox(cx - 3, by - 8, 16, 4, 9, R.crimson);
      p.autoOutline(R.crimson.outline);
      return p;
    case 'pizza_table':
      p.isoBox(cx, by, 13, 7, 7, R.wood);
      p.rect(cx - 7, by - 11, 14, 7, '#F8FAFC');
      p.disc(cx, by - 8, 5, 3, '#FACC15');
      p.px(cx - 2, by - 8, '#EF4444'); p.px(cx + 2, by - 7, '#EF4444');
      p.autoOutline(R.ebony.outline);
      return p;
    case 'wc_stall':
      p.isoBox(cx, by, 12, 6, 26, R.porcel);
      p.rect(cx - 8, by - 21, 7, 17, R.steel.lo);
      p.rect(cx - 6, by - 24, 4, 2, f % 2 === 0 ? '#EF4444' : '#22C55E');
      p.autoOutline(R.steel.outline);
      return p;
    case 'sink_vanity':
      p.isoBox(cx, by, 11, 6, 13, R.porcel);
      p.disc(cx, by - 13, 5, 3, '#38BDF8');
      p.rect(cx - 8, by - 28, 16, 13, '#BAE6FD');
      p.line(cx - 6, by - 26, cx - 2, by - 17, '#FFFFFF');
      p.autoOutline(R.steel.outline);
      return p;
    case 'fire_brazier':
      p.isoBox(cx, by, 8, 4, 12, R.steel);
      p.glow(cx, by - 16, 11, '#F97316');
      p.disc(cx, by - 15, 5, 5, '#EF4444');
      p.disc(cx, by - 17 - (f % 2), 3, 4, '#FDE047');
      p.autoOutline(R.steel.outline);
      return p;
    case 'slime': {
      const hop = [0, -5, -7, -3][f % 4];
      p.disc(cx, by - 4 + hop, 10, 7, R.green.hi);
      p.rect(cx - 5, by - 8 + hop, 3, 2, '#FFFFFF');
      p.rect(cx - 4, by - 4 + hop, 2, 3, '#0F172A');
      p.rect(cx + 2, by - 4 + hop, 2, 3, '#0F172A');
      p.autoOutline(R.green.outline);
      return p;
    }
    case 'part_station':
      p.isoBox(cx, by, 14, 7, 11, R.steel);
      p.disc(cx, by - 15, 5, 4, f % 2 === 0 ? '#76B900' : '#38BDF8');
      p.glow(cx, by - 15, 8, '#76B900');
      p.autoOutline(R.steel.outline);
      return p;
    case 'crate':
      p.isoBox(cx, by, 11, 6, 12, R.yellow);
      p.rect(cx - 7, by - 6, 6, 3, '#1A1A1A');
      p.rect(cx + 2, by - 6, 6, 3, '#1A1A1A');
      p.autoOutline(R.ebony.outline);
      return p;
    case 'inn_bed':
      p.isoBox(cx, by, 16, 8, 7, R.wood);
      p.isoBox(cx + 2, by - 6, 13, 6, 4, R.crimson);
      p.dither(cx - 6, by - 11, 14, 5, R.crimson.hi, R.gold.mid, 1); // patchwork quilt!
      p.isoBox(cx - 7, by - 10, 6, 4, 4, R.white);
      p.autoOutline(R.ebony.outline);
      return p;
    case 'tavern_bar':
      p.isoBox(cx, by, 22, 10, 15, R.oak);
      for (const ox of [-10, 0, 10]) {
        p.rect(cx + ox - 2, by - 20, 5, 6, '#F59E0B');
        p.rect(cx + ox - 3, by - 22, 7, 2, '#FFFFFF');
      }
      p.autoOutline(R.ebony.outline);
      return p;
    case 'tavern_table':
      p.isoBox(cx, by, 14, 7, 10, R.wood);
      p.rect(cx - 5, by - 15, 4, 5, '#F59E0B'); p.rect(cx - 5, by - 16, 4, 2, '#FFFFFF');
      p.disc(cx + 4, by - 13, 3, 2, '#FFE45C');
      p.autoOutline(R.ebony.outline);
      return p;
    case 'ale_barrel':
      p.isoBox(cx, by, 8, 4, 15, R.oak);
      p.rect(cx - 7, by - 11, 14, 2, R.steel.lo);
      p.rect(cx - 7, by - 5, 14, 2, R.steel.lo);
      p.autoOutline(R.ebony.outline);
      return p;
    case 'training_dummy': {
      const wb = [0, 2, 0, -2][f % 4];
      p.rect(cx - 2, by - 30, 4, 30, R.wood.lo);
      p.rect(cx - 12 + wb, by - 23, 24, 4, R.wood.mid);
      p.rect(cx - 7 + wb, by - 26, 14, 14, R.yellow.hi);
      p.disc(cx + wb, by - 19, 4, 4, '#EF4444');
      p.disc(cx + wb, by - 19, 2, 2, '#FFFFFF');
      p.disc(cx + wb, by - 32, 6, 6, R.yellow.mid);
      p.autoOutline(R.ebony.outline);
      return p;
    }
    case 'archery_target':
      p.line(cx, by - 20, cx - 8, by, R.wood.mid);
      p.line(cx, by - 20, cx + 8, by, R.wood.mid);
      p.disc(cx, by - 20, 12, 12, '#F8FAFC');
      p.disc(cx, by - 20, 8, 8, '#EF4444');
      p.disc(cx, by - 20, 4, 4, '#FACC15');
      p.autoOutline(R.ebony.outline);
      return p;
    case 'weapon_rack':
      p.isoBox(cx, by, 14, 5, 5, R.wood);
      for (const ox of [-7, 0, 7]) {
        p.rect(cx + ox - 1, by - 26, 3, 18, R.white.hi2);
        p.rect(cx + ox - 4, by - 10, 9, 2, R.gold.hi);
      }
      p.autoOutline(R.ebony.outline);
      return p;
    case 'radar_dish': {
      const sw = [-4, 0, 4, 0][f % 4];
      p.isoBox(cx, by, 8, 4, 12, R.steel);
      p.disc(cx + sw, by - 20, 12, 7, R.white.hi);
      p.disc(cx + sw, by - 20, 8, 4, R.white.mid);
      p.disc(cx + sw * 2, by - 22, 2, 2, '#38BDF8');
      p.autoOutline(R.steel.outline);
      return p;
    }
    case 'whiteboard':
      p.rect(cx - 12, by - 28, 3, 28, R.steel.mid);
      p.rect(cx + 9, by - 28, 3, 28, R.steel.mid);
      p.rect(cx - 14, by - 32, 28, 18, '#F8FAFC');
      p.rect(cx - 11, by - 29, 5, 4, '#FACC15');
      p.rect(cx - 4, by - 29, 5, 4, '#38BDF8');
      p.rect(cx + 4, by - 24, 5, 4, '#4ADE80');
      p.line(cx - 10, by - 19, cx + 8, by - 19, '#EF4444');
      p.autoOutline(R.steel.outline);
      return p;
    case 'wood_fence':
      p.isoBox(cx, by, 4, 2, 14, R.oak);
      p.autoOutline(R.ebony.outline);
      return p;
    case 'lifebuoy': {
      const bob = [0, -2, 0, 2][f % 4];
      p.disc(cx, by - 4 + bob, 10, 6, '#EF4444');
      p.rect(cx - 10, by - 6 + bob, 4, 4, '#FFFFFF');
      p.rect(cx + 6, by - 6 + bob, 4, 4, '#FFFFFF');
      p.disc(cx, by - 4 + bob, 5, 3, 'rgba(14,165,233,0.4)');
      p.autoOutline('#7F1D1D');
      return p;
    }
    // ── 12 SIGNATURE IDENTITY PROPS (Opus SECTION_IDENTITY_SPEC §1, height <= 60% of hero!) ──
    case 'sig_neon_board': {
      // z1 NEON DEV: 72x72 REBUILD ✓ progress whiteboard
      p.rect(cx - 14, by - 26, 3, 26, R.steel.mid);
      p.rect(cx + 11, by - 26, 3, 26, R.steel.mid);
      p.rect(cx - 17, by - 34, 34, 20, '#0F172A');
      p.rect(cx - 16, by - 33, 32, 18, '#F8FAFC');
      p.rect(cx - 14, by - 31, 18, 3, '#3B82F6'); // "72x72" header bar
      p.rect(cx + 6, by - 31, 6, 3, '#22C55E');  // "✓" check chip
      p.rect(cx - 14, by - 25, 28, 4, '#CBD5E1');
      p.rect(cx - 14, by - 25, 20 + (f % 4) * 2, 4, '#22C55E'); // live green build bar!
      p.rect(cx - 14, by - 19, 12, 2, '#64748B');
      p.rect(cx + 2, by - 19, 10, 2, '#4F9EFF');
      p.autoOutline(R.steel.outline);
      return p;
    }
    case 'sig_delegate_board': {
      // z2 COMMAND DECK: Multi-agent delegation arrow board
      p.rect(cx - 14, by - 26, 3, 26, R.gold.lo);
      p.rect(cx + 11, by - 26, 3, 26, R.gold.lo);
      p.rect(cx - 17, by - 36, 34, 22, '#0B1410');
      p.rect(cx - 16, by - 35, 32, 20, '#111F18');
      p.rect(cx - 14, by - 33, 28, 3, '#76B900'); // NVIDIA header
      // Colored agent nodes -> thread arrows!
      p.rect(cx - 14, by - 27, 5, 4, '#4F9EFF'); p.line(cx - 8, by - 25, cx + 4, by - 25, '#4F9EFF'); p.rect(cx + 6, by - 27, 8, 4, '#1E3A5F');
      p.rect(cx - 14, by - 21, 5, 4, '#E07850'); p.line(cx - 8, by - 19, cx + 4, by - 19, '#E07850'); p.rect(cx + 6, by - 21, 8, 4, '#432018');
      if (f % 2 === 0) p.px(cx + 2, by - 25, '#FFFFFF');
      else p.px(cx + 2, by - 19, '#FFFFFF');
      p.autoOutline(R.gold.outline);
      return p;
    }
    case 'sig_opus_stamp': {
      // z3 OPUS CORE: Floating Holographic APPROVED/PASS Stamp Pedestal
      const bob = [0, -2, -3, -2][f % 4];
      p.isoBox(cx, by, 12, 6, 12, R.marble);
      p.glow(cx, by - 22 + bob, 12, '#38BDF8');
      p.rect(cx - 14, by - 28 + bob, 28, 12, '#082F49');
      p.rect(cx - 13, by - 27 + bob, 26, 10, f % 4 === 3 ? '#14532D' : '#0369A1');
      p.rect(cx - 10, by - 24 + bob, 20, 4, f % 4 === 3 ? '#4ADE80' : '#7DD3FC');
      p.line(cx - 4, by - 22 + bob, cx - 1, by - 19 + bob, '#FFFFFF');
      p.line(cx - 1, by - 19 + bob, cx + 6, by - 25 + bob, '#FFFFFF');
      p.autoOutline('#0C4A6E');
      return p;
    }
    case 'sig_ctx_gauge': {
      // z4 COOLDOWN GARDEN: Red/Amber Context Overheat Thermometer Gauge
      p.isoBox(cx, by, 8, 4, 8, R.steel);
      p.rect(cx - 4, by - 36, 8, 28, '#1E293B');
      p.rect(cx - 2, by - 34, 4, 24, '#0F172A');
      const lvl = 16 + (f % 3) * 3;
      p.rect(cx - 2, by - 10 - lvl, 4, lvl, lvl >= 20 ? '#EF4444' : '#F59E0B');
      p.disc(cx, by - 10, 5, 5, '#EF4444');
      p.glow(cx, by - 30, 8, '#EF4444');
      p.autoOutline(R.steel.outline);
      return p;
    }
    case 'sig_morning_menu': {
      // z5 MORNING BRIEF CAFE: Wooden A-frame chalkboard menu stand
      p.line(cx - 10, by, cx - 8, by - 26, R.wood.lo);
      p.line(cx + 10, by, cx + 8, by - 26, R.wood.lo);
      p.rect(cx - 11, by - 28, 22, 20, R.wood.mid);
      p.rect(cx - 9, by - 26, 18, 16, '#1E293B');
      p.rect(cx - 7, by - 24, 14, 2, '#FDE047'); // MORNING
      p.rect(cx - 7, by - 20, 10, 2, '#F472B6'); // BRIEF ☕
      p.rect(cx - 7, by - 16, 12, 1, '#94A3B8');
      p.rect(cx - 7, by - 13, 9, 1, '#38BDF8');
      p.autoOutline(R.ebony.outline);
      return p;
    }
    case 'sig_cooldown_sign': {
      // z6 TOKEN RESET ROOM: Glowing 429 ⏳ Cooldown Countdown Sign
      p.isoBox(cx, by, 8, 4, 14, R.steel);
      p.rect(cx - 12, by - 30, 24, 15, '#1C1917');
      p.rect(cx - 11, by - 29, 22, 13, '#451A03');
      p.glow(cx, by - 22, 9, '#F59E0B');
      // Hourglass pixels (top sand -> bottom sand anim)
      p.rect(cx - 8, by - 27, 6, 2, '#FDE047');
      p.rect(cx - 6, by - 25, 2, 4, '#F59E0B');
      p.rect(cx - 8, by - 21, 6, 2, '#FDE047');
      // Countdown bar
      const rem = 10 - (f % 4) * 2;
      p.rect(cx + 1, by - 25, 8, 3, '#78350F');
      p.rect(cx + 1, by - 25, Math.max(2, rem - 2), 3, '#FACC15');
      p.autoOutline(R.steel.outline);
      return p;
    }
    case 'sig_bug_bounty': {
      // z7 BUG DUNGEON: Wooden Wanted Bounty Board w/ Bug Skull & Red Error Counter
      p.rect(cx - 11, by - 28, 3, 28, R.wood.lo);
      p.rect(cx + 8, by - 28, 3, 28, R.wood.lo);
      p.rect(cx - 14, by - 32, 28, 19, R.wood.mid);
      p.rect(cx - 11, by - 29, 11, 13, '#FEF3C7'); // wanted poster
      p.disc(cx - 6, by - 24, 3, 3, '#EF4444');     // bug head
      p.rect(cx - 8, by - 19, 5, 2, '#1E293B');
      p.rect(cx + 2, by - 29, 10, 12, '#450A0A');   // red counter
      p.rect(cx + 4, by - 25, 6, 4, f % 2 === 0 ? '#EF4444' : '#FACC15');
      p.autoOutline(R.ebony.outline);
      return p;
    }
    case 'sig_spec_tags': {
      // z8 RTX FORGE: Hardware Lab Spec Board (M4 · HDMI · 990 PRO)
      p.isoBox(cx, by, 11, 5, 10, R.steel);
      p.rect(cx - 14, by - 32, 28, 20, '#0F172A');
      p.rect(cx - 13, by - 31, 26, 4, '#F59E0B'); // hazard yellow header
      p.rect(cx - 11, by - 25, 7, 4, '#38BDF8');  // M4 chip
      p.rect(cx - 2, by - 25, 8, 4, '#76B900');   // RTX/HDMI
      p.rect(cx - 11, by - 19, 18, 4, '#94A3B8'); // 990 PRO NVMe stick!
      p.px(cx + 5, by - 17, f % 2 === 0 ? '#76B900' : '#FACC15');
      p.autoOutline(R.steel.outline);
      return p;
    }
    case 'sig_thread_ledger': {
      // z9 THREAD INN: Wooden Check-in Reception Desk w/ Open Ledger & Gold Room Keys
      p.isoBox(cx, by, 16, 8, 13, R.wood);
      p.rect(cx - 8, by - 18, 16, 7, '#FEF9C3'); // open guest book
      p.line(cx, by - 18, cx, by - 11, R.wood.lo);
      p.rect(cx - 6, by - 16, 4, 1, '#64748B');
      p.rect(cx + 2, by - 16, 4, 1, '#64748B');
      // Brass reception bell + room key rack
      p.disc(cx + 11, by - 15, 3, 2, R.gold.hi2);
      p.rect(cx - 14, by - 28, 6, 12, R.wood.lo);
      p.px(cx - 12, by - 25, '#FACC15'); p.px(cx - 10, by - 21, '#FACC15');
      p.autoOutline(R.ebony.outline);
      return p;
    }
    case 'sig_shoe_check': {
      // z10 PRECISION TRAINING: Fable Sneaker Pixel-Check Inspection Easel (2px ✓)
      p.line(cx - 10, by, cx - 4, by - 28, R.wood.lo);
      p.line(cx + 10, by, cx + 4, by - 28, R.wood.lo);
      p.rect(cx - 13, by - 32, 26, 20, '#0F172A');
      p.rect(cx - 12, by - 31, 24, 18, '#F8FAFC');
      // Tiny pixel sneaker silhouette + green/red 2px crosshair!
      p.rect(cx - 9, by - 21, 14, 4, '#334155');
      p.rect(cx - 7, by - 25, 8, 4, '#EAB308');
      p.rect(cx - 9, by - 17, 15, 2, '#FFFFFF');
      p.px(cx + 2, by - 23, f % 2 === 0 ? '#EF4444' : '#22C55E');
      p.rect(cx + 7, by - 29, 4, 4, '#22C55E');
      p.autoOutline(R.ebony.outline);
      return p;
    }
    case 'sig_micro166_counter': {
      // z11 3D LAUNCHPAD: Red/Gold Digital "166" Scene Launch Counter Board
      p.isoBox(cx, by, 10, 5, 10, R.steel);
      p.rect(cx - 15, by - 32, 30, 18, '#111827');
      p.rect(cx - 14, by - 31, 28, 4, '#10B981'); // "166 SCENES" emerald header
      p.rect(cx - 12, by - 25, 24, 9, '#05080F');
      // 3 glowing 7-seg amber digit blocks ("1 6 6")
      p.rect(cx - 9, by - 23, 3, 6, '#FACC15');
      p.rect(cx - 3, by - 23, 5, 6, '#FACC15'); p.px(cx, by - 21, '#05080F');
      p.rect(cx + 4, by - 23, 5, 6, '#FACC15'); p.px(cx + 7, by - 21, '#05080F');
      if (f % 2 === 0) p.glow(cx, by - 20, 10, '#10B981');
      p.autoOutline(R.steel.outline);
      return p;
    }
    case 'sig_shohei_marquee': {
      // z12 SHOHEI SCREEN: Illuminated Gold Cinema Marquee Stand ("NOW SHOWING")
      p.isoBox(cx, by, 12, 5, 8, R.ebony);
      p.rect(cx - 16, by - 32, 32, 18, R.gold.mid);
      p.rect(cx - 14, by - 30, 28, 14, '#1E1B4B');
      p.rect(cx - 12, by - 28, 24, 3, '#F472B6'); // NOW SHOWING
      p.rect(cx - 11, by - 22, 22, 4, '#FDE047'); // SCENE 10
      // Chasing marquee bulbs along top & bottom!
      for (let i = 0; i < 6; i++) {
        const lit = (i + f) % 2 === 0;
        p.px(cx - 13 + i * 5, by - 31, lit ? '#FFFFFF' : '#B45309');
        p.px(cx - 13 + i * 5, by - 15, !lit ? '#FFFFFF' : '#B45309');
      }
      p.glow(cx, by - 23, 10, '#C084FC');
      p.autoOutline(R.ebony.outline);
      return p;
    }
    default:
      p.isoBox(cx, by, 10, 5, 10, R.stone);
      p.autoOutline(R.stone.outline);
      return p;
  }
}

// Prop frame-counts, FPS & optional ambient floor lightpools
const PROP_META = {
  boss_dragon:    { frames: 8, fps: 4, light: { r: 36, col: '#EF4444' } },
  giant_mecha:    { frames: 6, fps: 4, light: { r: 34, col: '#76B900' } },
  welder_arm:     { frames: 6, fps: 6, light: { r: 20, col: '#38BDF8' } },
  jensen_desk:    { frames: 4, fps: 3, light: { r: 26, col: '#76B900' } },
  rtx_display:    { frames: 4, fps: 8, light: { r: 18, col: '#76B900' } },
  space_rocket:   { frames: 8, fps: 8, light: { r: 40, col: '#F97316' } },
  cybertruck:     { frames: 2, fps: 2, light: { r: 22, col: '#38BDF8' } },
  cinema_screen:  { frames: 12, fps: 5, light: { r: 44, col: '#F472B6' } },
  cafe_bar:       { frames: 4, fps: 3, light: { r: 28, col: '#FBBF24' } },
  fireplace:      { frames: 6, fps: 6, light: { r: 40, col: '#FF8A1F' } },
  smoking_booth:  { frames: 6, fps: 4, light: { r: 22, col: '#7DD3FC' } },
  dev_desk:       { frames: 4, fps: 3, light: { r: 18, col: '#38BDF8' } },
  bookshelf:      { frames: 1, fps: 1 },
  plaza_fountain: { frames: 4, fps: 4, light: { r: 26, col: '#38BDF8' } },
  server_rack:    { frames: 6, fps: 3, light: { r: 16, col: '#76B900' } },
  chandelier:     { frames: 2, fps: 5, light: { r: 30, col: '#FBBF24' } },
  marine_armor:   { frames: 2, fps: 2 },
  crystal_core:   { frames: 4, fps: 3, light: { r: 38, col: '#38BDF8' } },
  fire_brazier:   { frames: 2, fps: 7, light: { r: 24, col: '#F97316' } },
  slime:          { frames: 4, fps: 5 },
  arcade:         { frames: 4, fps: 4, light: { r: 18, col: '#EC4899' } },
  part_station:   { frames: 2, fps: 3, light: { r: 18, col: '#76B900' } },
  training_dummy: { frames: 4, fps: 4 },
  radar_dish:     { frames: 4, fps: 2 },
  ashtray:        { frames: 4, fps: 3 },
  lifebuoy:       { frames: 4, fps: 3 },
  sig_neon_board:       { frames: 4, fps: 2, light: { r: 16, col: '#4F9EFF' } },
  sig_delegate_board:   { frames: 2, fps: 3, light: { r: 16, col: '#76B900' } },
  sig_opus_stamp:       { frames: 4, fps: 3, light: { r: 22, col: '#38BDF8' } },
  sig_ctx_gauge:        { frames: 3, fps: 3, light: { r: 18, col: '#EF4444' } },
  sig_morning_menu:     { frames: 1, fps: 1 },
  sig_cooldown_sign:    { frames: 4, fps: 2, light: { r: 18, col: '#F59E0B' } },
  sig_bug_bounty:       { frames: 2, fps: 3, light: { r: 16, col: '#EF4444' } },
  sig_spec_tags:        { frames: 2, fps: 2, light: { r: 16, col: '#F59E0B' } },
  sig_thread_ledger:    { frames: 1, fps: 1 },
  sig_shoe_check:       { frames: 2, fps: 3 },
  sig_micro166_counter: { frames: 2, fps: 2, light: { r: 18, col: '#10B981' } },
  sig_shohei_marquee:   { frames: 2, fps: 4, light: { r: 20, col: '#C084FC' } }
};

function buildPropPainter(propId, frame, accent = '#E07850') {
  switch (propId) {
    case 'boss_dragon':    return buildBossDragon(frame);
    case 'giant_mecha':    return buildGiantMecha(frame);
    case 'welder_arm':     return buildWelderArm(frame);
    case 'jensen_desk':    return buildJensenDesk(frame);
    case 'rtx_display':    return buildRtxDisplay(frame);
    case 'space_rocket':   return buildSpaceRocket(frame);
    case 'cybertruck':     return buildCybertruck(frame);
    case 'cinema_screen':  return buildCinemaScreen(frame);
    case 'cafe_bar':       return buildCafeBar(frame);
    case 'fireplace':      return buildFireplace(frame);
    case 'smoking_booth':  return buildSmokingBooth(frame);
    case 'dev_desk':       return buildDevDesk(frame, accent);
    case 'bookshelf':      return buildBookshelf();
    case 'plaza_fountain': return buildPlazaFountain(frame);
    default:               return buildSimpleBuilder(propId, frame);
  }
}

// ── UNIFIED PROP RENDERER (CACHED INTEGER PIXEL BLIT + OPTIONAL FLOOR LIGHTPOOL!) ──
export function drawBakedProp(ctx, propId, screenX, screenY, hwPx, t, accent = '#E07850') {
  const meta = PROP_META[propId] || { frames: 1, fps: 1 };
  const frame = meta.frames > 1 ? Math.floor(t * meta.fps) % meta.frames : 0;
  const cacheKey = propId === 'dev_desk' ? `${propId}_${accent}` : propId;
  const baked = getBakedSprite(cacheKey, hwPx, frame, (f) => buildPropPainter(propId, f, accent));
  drawBakedSprite(ctx, baked, screenX, screenY, hwPx);
}

export function drawPropLightPool(ctx, propId, screenX, screenY, hwPx, t) {
  const meta = PROP_META[propId];
  if (!meta?.light) return;
  const flick = propId === 'fireplace' || propId === 'fire_brazier' ? (0.92 + 0.08 * Math.sin(t * 7.5)) : 1.0;
  drawPixelLightPool(ctx, screenX, screenY, meta.light.r, meta.light.col, hwPx, flick);
}

// Pixel-baked multi-step staircase with dark step risers, hi2 tread edges & twin side stringers!
export function drawBakedStairs(ctx, screenX, screenY, hwPx, steps = 5, style = 'stone') {
  const ramp = style === 'wood' ? R.oak : style === 'marble' ? R.marble : style === 'crystal' ? R.cyan : R.stone;
  const key = `stairs2_${style}_${steps}`;
  const baked = getBakedSprite(key, hwPx, 0, () => {
    const p = new PixelPainter(76, 68, 38, 56);
    // Draw from highest rear step down to lowest front step so each tread & riser is crisp
    for (let i = steps - 1; i >= 0; i--) {
      const sx = 38 + (i - (steps - 1) * 0.5) * 5;
      const sy = 56 - i * 3;
      const sh = (i + 1) * 5;
      p.isoBox(Math.round(sx), Math.round(sy), 15, 7, sh, ramp);
      // Crisp dark riser divider line + hi2 front-edge tread lip
      p.line(Math.round(sx - 14), Math.round(sy - sh), Math.round(sx), Math.round(sy - sh + 7), ramp.hi2);
      p.line(Math.round(sx), Math.round(sy - sh + 7), Math.round(sx + 14), Math.round(sy - sh), ramp.outline);
    }
    // Low architectural side balustrade posts at top & bottom
    p.rect(24, 34, 3, 8, ramp.lo2);
    p.rect(48, 46, 3, 8, ramp.lo2);
    p.autoOutline(ramp.outline);
    return p;
  });
  drawBakedSprite(ctx, baked, screenX, screenY, hwPx);
}
