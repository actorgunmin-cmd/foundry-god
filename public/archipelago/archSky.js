// FOUNDRY GOD — Studio-Ghibli / Laputa-Grade Multi-Layer Parallax Pixel Sky & Volumetric Cloud Sea
// Pure integer pixel rendering (ZERO CSS gradients, ZERO arc/ellipse/stroke/gradient primitives!)
// Features:
//  - Smooth 4x4 Bayer-dithered atmospheric sky (harmonious sapphire -> cerulean -> mist -> warm horizon)
//  - Radiant celestial sun/moon halo + softly fading diagonal volumetric light shafts
//  - Sculpted distant pixel-art floating sky-citadels (towers, foliage, glowing windows, mist collars)
//  - Lush 4-tone volumetric pixel cumulus cloud banks (mid-sky drifting clouds + 3-layer sculpted cloud sea!)
//  - Twinkling zenith stars, soaring pixel sky-birds & 12-frame bioluminescent Aether Whale!

import { hash2 } from './archLayout.js';
import { ARCH_STATE } from './archBus.js';
import { PixelPainter, makeRamp, getBakedSprite, drawBakedSprite } from '../isoSprites.js';

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

// Harmonious, refined atmospheric sky ramps (gentle luminous horizon — ZERO harsh zebra stripes!)
const MOOD_PALETTES = {
  NIGHT: [
    '#090D24', '#0E1538', '#14204D', '#1B2D64',
    '#233B7C', '#2D4B94', '#395FA9', '#4A74BC',
    '#5F89CB', '#799FD6', '#99B5DF', '#B8C6E2',
    '#D4CEDF', '#E8D5D8', '#F6DFD2', '#FFF0DF'
  ],
  DAWN: [
    '#121436', '#1B1E4C', '#272963', '#36367A',
    '#494591', '#5F56A4', '#786AB4', '#947EC0',
    '#B194C6', '#CCA9C8', '#E2BCC6', '#F2CFC3',
    '#FADCC4', '#FEE8CA', '#FFF2D6', '#FFF8E6'
  ],
  DAY: [
    '#12245C', '#183476', '#204591', '#2958AC',
    '#346CC4', '#4381D8', '#5796E6', '#6FAAF0',
    '#8ABDF5', '#A5CEF8', '#BFDDFA', '#D6E8FB',
    '#E8F0F8', '#F4F1EC', '#FBEEDB', '#FFF5E4'
  ],
  DUSK: [
    '#0E0D2A', '#18143E', '#251C54', '#362568',
    '#4B2F79', '#633B86', '#7D488F', '#985894',
    '#B36A95', '#CB7E92', '#DF958F', '#EEAC8E',
    '#F7C393', '#FCD69E', '#FFE6B3', '#FFF2CE'
  ]
};

const CLOUD_PALETTES = {
  NIGHT: {
    far:  { hi: '#BAC8E8', lit: '#8DA3CF', mid: '#6378AD', sh: '#3E4F82' },
    mid:  { hi: '#DCE4F6', lit: '#B3C2E3', mid: '#7E91BF', sh: '#4E6091' },
    near: { hi: '#FFF5E6', lit: '#E6D9DF', mid: '#AEACC9', sh: '#6F75A1' },
    sun:  '#FFF2CE', halo: '#93C5FD', distA: '#2C3D70', distB: '#445994', distLit: '#8DA3CF'
  },
  DAWN: {
    far:  { hi: '#F5D3D8', lit: '#CFA6C4', mid: '#9774A6', sh: '#5E4678' },
    mid:  { hi: '#FFE8DD', lit: '#E5BFC8', mid: '#B085AB', sh: '#705182' },
    near: { hi: '#FFF7EC', lit: '#F7D7CE', mid: '#CC9EB5', sh: '#87638E' },
    sun:  '#FFE4B5', halo: '#F9A8D4', distA: '#3D3263', distB: '#5B4B85', distLit: '#B396C7'
  },
  DAY: {
    far:  { hi: '#F2F7FF', lit: '#CFE2FA', mid: '#9BBCE8', sh: '#6B91C9' },
    mid:  { hi: '#FFFFFF', lit: '#E4EFFC', mid: '#B4CEEE', sh: '#7FA1D4' },
    near: { hi: '#FFFDF7', lit: '#F3ECE6', mid: '#CCD7EB', sh: '#91A8D0' },
    sun:  '#FFF9DB', halo: '#BAE6FD', distA: '#4368A6', distB: '#648AC4', distLit: '#A8C7EB'
  },
  DUSK: {
    far:  { hi: '#F9C9A5', lit: '#D49297', mid: '#985E84', sh: '#5A3361' },
    mid:  { hi: '#FFE0B8', lit: '#E6A79E', mid: '#AD6B8A', sh: '#6D3D68' },
    near: { hi: '#FFF0CE', lit: '#F5C2AB', mid: '#C27E93', sh: '#7D486D' },
    sun:  '#FFD584', halo: '#FDBA74', distA: '#3E2554', distB: '#5E3870', distLit: '#B57B96'
  }
};

// Precomputed 320 crisp star records
const STARS = Array.from({ length: 320 }, (_, i) => ({
  u: hash2(i, 1, 701),
  v: hash2(i, 2, 709) * 0.62,
  tier: i % 10 === 0 ? 2 : (i % 3 === 0 ? 1 : 0),
  ph: hash2(i, 3, 719) * Math.PI * 2,
  col: i % 11 === 0 ? '#BAE6FD' : (i % 13 === 0 ? '#FEF08A' : (i % 7 === 0 ? '#E9D5FF' : '#F8FAFC'))
}));

// 6 Sculpted Distant Floating Sky-Citadels (Parallax 0.08 — real pixel-art silhouettes, NOT bare triangles!)
const DISTANT_CITADELS = [
  { u: 0.09, v: 0.25, scale: 1.0, seed: 1, towers: 2 },
  { u: 0.25, v: 0.16, scale: 0.78, seed: 2, towers: 1 },
  { u: 0.48, v: 0.19, scale: 0.92, seed: 3, towers: 3 },
  { u: 0.74, v: 0.18, scale: 0.85, seed: 4, towers: 2 },
  { u: 0.90, v: 0.30, scale: 1.05, seed: 5, towers: 2 },
  { u: 0.63, v: 0.56, scale: 0.72, seed: 6, towers: 1 }
];

// Mid-sky drifting fluffy pixel cumulus puffs (behind archipelago islands for rich 3D altitude depth!)
const MID_CLOUDS = [
  { u: 0.07, v: 0.34, r: 34, speed: 3.8, seed: 11 },
  { u: 0.28, v: 0.27, r: 44, speed: 2.9, seed: 17 },
  { u: 0.54, v: 0.42, r: 38, speed: 3.3, seed: 23 },
  { u: 0.78, v: 0.31, r: 46, speed: 2.6, seed: 29 },
  { u: 0.92, v: 0.52, r: 32, speed: 4.1, seed: 37 },
  { u: 0.18, v: 0.61, r: 40, speed: 3.5, seed: 41 }
];

// Soaring distant pixel sky-birds
const SKY_BIRDS = Array.from({ length: 9 }, (_, i) => ({
  u: hash2(i, 4, 811),
  v: 0.18 + hash2(i, 5, 823) * 0.42,
  speed: 8 + hash2(i, 6, 827) * 8,
  ph: hash2(i, 7, 829) * Math.PI * 2
}));

// Bake smooth 4x4 Bayer-dithered sky strip once per (mood, ch)
const skyStripCache = new Map();
function getSkyStrip(mood, ch) {
  const key = `${mood}|${ch}`;
  const hit = skyStripCache.get(key);
  if (hit) return hit;

  const pal = MOOD_PALETTES[mood] || MOOD_PALETTES.NIGHT;
  const w = 4; // 4px wide repeating 4x4 Bayer strip!
  const c = document.createElement('canvas');
  c.width = w; c.height = Math.max(16, ch);
  const ctx = c.getContext('2d');
  const bands = pal.length - 1;

  for (let y = 0; y < c.height; y++) {
    // Non-linear atmospheric curve: deeper rich sky on top 75%, luminous horizon concentrated near cloud sea!
    const yn = y / Math.max(1, c.height - 1);
    const curved = Math.pow(yn, 1.15);
    const f = curved * bands;
    const bi = Math.min(bands - 1, Math.floor(f));
    const frac = f - bi;
    const cA = pal[bi], cB = pal[bi + 1];
    const row = BAYER4[y & 3];
    for (let x = 0; x < w; x++) {
      const thresh = (row[x & 3] + 0.5) / 16;
      ctx.fillStyle = frac > thresh ? cB : cA;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  if (skyStripCache.size > 12) skyStripCache.clear();
  skyStripCache.set(key, c);
  return c;
}

// Bake sculpted pixel-art distant floating sky-citadel silhouette
const citadelCache = new Map();
function getDistantCitadel(mood, seed, towers) {
  const key = `${mood}|${seed}|${towers}`;
  const hit = citadelCache.get(key);
  if (hit) return hit;
  const cp = CLOUD_PALETTES[mood] || CLOUD_PALETTES.NIGHT;
  const w = 54, h = 44;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const cx = 27, deckY = 18;

  // Sculpted jagged craggy floating rock underside (stepped terraced profile, not a flat triangle!)
  for (let dy = 0; dy < 22; dy++) {
    const frac = 1 - dy / 22;
    const jitter = Math.round((hash2(dy, seed, 51) - 0.5) * 4);
    const hw = Math.max(1, Math.round((19 * Math.pow(frac, 0.85)) + jitter * frac));
    ctx.fillStyle = dy < 3 ? cp.distLit : (dy % 4 === 0 ? cp.distB : cp.distA);
    ctx.fillRect(cx - hw, deckY + dy, hw * 2, 1);
    // Sunlit left-top cliff bevel
    ctx.fillStyle = cp.distB;
    ctx.fillRect(cx - hw, deckY + dy, Math.max(1, Math.round(hw * 0.55)), 1);
  }
  // Tiny terraced grassy rim
  ctx.fillStyle = cp.distLit;
  ctx.fillRect(cx - 18, deckY - 1, 36, 2);

  // Architectural castle spires & domes on top
  for (let i = 0; i < towers; i++) {
    const tx = cx + (i - (towers - 1) / 2) * 10;
    const th = 7 + ((seed + i * 3) % 6);
    const tw = 5;
    ctx.fillStyle = cp.distB;
    ctx.fillRect(Math.round(tx - tw / 2), deckY - th, tw, th);
    ctx.fillStyle = cp.distLit;
    ctx.fillRect(Math.round(tx - tw / 2), deckY - th, 2, th);
    // Pointed spire roof
    ctx.fillStyle = cp.distA;
    ctx.fillRect(Math.round(tx - 1), deckY - th - 3, 2, 3);
    // Tiny warm window beacon
    ctx.fillStyle = cp.sun;
    ctx.fillRect(Math.round(tx), deckY - Math.max(3, th - 2), 1, 2);
  }
  // Soft cloud mist collar hugging the base
  ctx.fillStyle = cp.far.hi;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(cx - 14, deckY + 13, 28, 3);
  ctx.fillRect(cx - 10, deckY + 11, 20, 2);
  ctx.globalAlpha = 1;

  if (citadelCache.size > 32) citadelCache.clear();
  citadelCache.set(key, c);
  return c;
}

// Bake a lush 4-tone volumetric pixel cumulus cloud puff (pure integer fillRect discs!)
const puffCache = new Map();
function getVolumetricCloudPuff(mood, layerKey, seed) {
  const key = `${mood}|${layerKey}|${seed}`;
  const hit = puffCache.get(key);
  if (hit) return hit;

  const cp = (CLOUD_PALETTES[mood] || CLOUD_PALETTES.NIGHT)[layerKey] || CLOUD_PALETTES.NIGHT.mid;
  const w = 72, h = 34;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  const fillDisc = (cx, cy, rx, ry, col) => {
    ctx.fillStyle = col;
    const iry = Math.max(1, Math.floor(ry));
    for (let dy = -iry; dy <= iry; dy++) {
      const k = 1 - (dy * dy) / (ry * ry);
      if (k < 0) continue;
      const rw = Math.round(rx * Math.sqrt(k));
      ctx.fillRect(Math.round(cx - rw), Math.round(cy + dy), rw * 2 + 1, 1);
    }
  };

  // Multi-lobe billowing cumulus geometry
  const lobes = [
    [16, 22, 13, 8],
    [28, 17, 16, 12],
    [42, 19, 15, 11],
    [55, 23, 12, 7],
    [35, 24, 24, 8]
  ];
  // 1) Deep shadowed underbelly
  for (const [lx, ly, rx, ry] of lobes) fillDisc(lx, ly + 2, rx, ry, cp.sh);
  // 2) Cool atmospheric midtone volume
  for (const [lx, ly, rx, ry] of lobes) fillDisc(lx, ly, rx - 1, Math.max(2, ry - 1), cp.mid);
  // 3) Sunlit warm upper face (top-left light source)
  for (const [lx, ly, rx, ry] of lobes.slice(0, 4)) fillDisc(lx - 1, ly - 2, Math.max(4, rx - 3), Math.max(2, ry - 3), cp.lit);
  // 4) Crisp sunlit ivory crown rim
  fillDisc(27, 10, 10, 4, cp.hi);
  fillDisc(41, 12, 9, 4, cp.hi);
  fillDisc(15, 16, 7, 3, cp.hi);

  if (puffCache.size > 48) puffCache.clear();
  puffCache.set(key, c);
  return c;
}

// Bake 12-frame Bioluminescent Aether Whale sprite (pure PixelPainter!)
function buildAetherWhale(f) {
  const p = new PixelPainter(96, 40, 48, 22);
  const wRamp = makeRamp('#3B4B8A');
  const tailY = Math.round(Math.sin((f / 12) * Math.PI * 2) * 5);
  p.disc(46, 20, 26, 10, wRamp.lo);
  p.disc(44, 18, 24, 8, wRamp.mid);
  p.disc(40, 15, 18, 5, wRamp.hi);
  p.disc(20, 20, 11, 8, wRamp.mid);
  p.disc(22, 23, 14, 4, '#94A3B8');
  p.rect(14, 19, 3, 2, '#E0F2FE');
  p.line(66, 20, 84, 18 + tailY, wRamp.mid);
  p.line(66, 21, 84, 19 + tailY, wRamp.lo);
  p.disc(86, 13 + tailY, 6, 4, wRamp.hi);
  p.disc(86, 24 + tailY, 6, 4, wRamp.lo);
  p.disc(34, 29, 9, 4, wRamp.lo2);
  for (let i = 0; i < 8; i++) {
    const sx = 24 + i * 5;
    const sy = 14 + (i % 2) * 2;
    const lit = ((i + f) % 4) === 0;
    p.rect(sx, sy, 2, 2, lit ? '#E0F2FE' : '#38BDF8');
    if (lit) p.glow(sx + 1, sy + 1, 5, '#38BDF8');
  }
  p.autoOutline('#0F172A');
  return p;
}

// Sculpted volumetric cumulus cloud-sea horizon bank (built from overlapping rounded pixel domes, ZERO jagged stairs!)
function drawVolumetricCloudBank(ctx, cw, ch, baseY, domeR, scrollPx, pal, dpr) {
  const px = Math.max(2, Math.round(2 * dpr));
  const spacing = Math.round(domeR * 1.15 * dpr);
  const startIdx = Math.floor(scrollPx / Math.max(1, spacing)) - 2;
  const count = Math.ceil(cw / Math.max(1, spacing)) + 5;

  // Solid deep cloud-sea floor beneath domes
  ctx.fillStyle = pal.sh;
  ctx.fillRect(0, baseY + Math.round(domeR * 0.25 * dpr), cw, ch - baseY);

  const drawDome = (cx, cy, rx, ry, col) => {
    ctx.fillStyle = col;
    const iry = Math.max(px, Math.round(ry / px) * px);
    for (let dy = -iry; dy <= iry; dy += px) {
      const k = 1 - (dy * dy) / (ry * ry);
      if (k <= 0) continue;
      const rw = Math.round((rx * Math.sqrt(k)) / px) * px;
      ctx.fillRect(cx - rw, cy + dy, rw * 2 + px, px);
    }
  };

  // Pass 1: Shadowed lower volume
  for (let i = 0; i < count; i++) {
    const idx = startIdx + i;
    const h1 = hash2(idx, Math.round(baseY), 31);
    const h2 = hash2(idx, Math.round(baseY), 73);
    const cx = Math.round(idx * spacing - scrollPx + (h1 - 0.5) * spacing * 0.35);
    const rx = Math.round(domeR * (0.82 + h2 * 0.52) * dpr);
    const ry = Math.round(domeR * (0.48 + h1 * 0.28) * dpr);
    const cy = Math.round(baseY + (h2 - 0.5) * 14 * dpr);
    drawDome(cx, cy + px * 2, rx, ry, pal.sh);
    drawDome(cx, cy, Math.max(px * 2, rx - px), Math.max(px * 2, ry - px), pal.mid);
  }
  // Pass 2: Warm sunlit upper crowns & highlight rims
  for (let i = 0; i < count; i++) {
    const idx = startIdx + i;
    const h1 = hash2(idx, Math.round(baseY), 31);
    const h2 = hash2(idx, Math.round(baseY), 73);
    const cx = Math.round(idx * spacing - scrollPx + (h1 - 0.5) * spacing * 0.35);
    const rx = Math.round(domeR * (0.72 + h2 * 0.44) * dpr);
    const ry = Math.round(domeR * (0.34 + h1 * 0.22) * dpr);
    const cy = Math.round(baseY + (h2 - 0.5) * 14 * dpr - Math.round(domeR * 0.16 * dpr));
    drawDome(cx - px, cy, rx, ry, pal.lit);
    drawDome(cx - px * 2, cy - Math.max(px, Math.round(ry * 0.35)), Math.round(rx * 0.72), Math.max(px, Math.round(ry * 0.48)), pal.hi);
  }
}

export class ArchipelagoSky {
  drawBack(ctx, cam, cw, ch, dpr, t) {
    const sim = ARCH_STATE.sim;
    const mood = sim.tod || 'NIGHT';
    const windSpd = 0.35 + (sim.wind?.speed || 0.3) * 0.85;
    const cPal = CLOUD_PALETTES[mood] || CLOUD_PALETTES.NIGHT;
    const px = Math.max(2, Math.round(2 * dpr));

    // L0: Smooth 4x4 Bayer-Dithered Atmospheric Pixel Sky
    const strip = getSkyStrip(mood, ch);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(strip, 0, 0, strip.width, strip.height, 0, 0, cw, ch);

    // L0b: Celestial Sun / Moon & Stepped Concentric Atmospheric Halo (pure pixel discs!)
    const sunX = Math.round(cw * 0.16 - (cam.camGX - 52) * 0.35 * dpr);
    const sunY = Math.round(ch * 0.17 - (cam.camGY - 52) * 0.15 * dpr);
    const drawPixelDisc = (cx, cy, r, col, alpha) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = col;
      const ir = Math.round(r / px) * px;
      for (let dy = -ir; dy <= ir; dy += px) {
        const k = 1 - (dy * dy) / (r * r);
        if (k <= 0) continue;
        const rw = Math.round((r * Math.sqrt(k)) / px) * px;
        ctx.fillRect(cx - rw, cy + dy, rw * 2 + px, px);
      }
      ctx.restore();
    };
    drawPixelDisc(sunX, sunY, Math.round(78 * dpr), cPal.halo, 0.09);
    drawPixelDisc(sunX, sunY, Math.round(48 * dpr), cPal.sun, 0.14);
    drawPixelDisc(sunX, sunY, Math.round(24 * dpr), cPal.sun, 0.34);
    drawPixelDisc(sunX, sunY, Math.round(13 * dpr), '#FFFFFF', 0.86);

    // L1: Twinkling Zenith Stars (subtle in DAY, luminous in NIGHT/DAWN/DUSK)
    const starLimit = mood === 'DAY' ? 55 : (mood === 'DAWN' ? 170 : STARS.length);
    const pxOffX = Math.round(cam.camGX * 0.5 * dpr);
    const pxOffY = Math.round(cam.camGY * 0.25 * dpr);
    for (let i = 0; i < starLimit; i++) {
      const s = STARS[i];
      const sx = ((Math.round(s.u * cw) - pxOffX) % cw + cw) % cw;
      const sy = ((Math.round(s.v * ch) - pxOffY) % Math.round(ch * 0.65) + Math.round(ch * 0.65)) % Math.round(ch * 0.65);
      const tw = Math.sin(t * 2.2 + s.ph);
      if (tw < -0.5) continue;
      const sz = s.tier === 2 ? Math.max(2, Math.round(2 * dpr)) : Math.max(1, Math.round(dpr));
      ctx.fillStyle = s.col;
      ctx.fillRect(sx, sy, sz, sz);
      if (s.tier === 2 && tw > 0.6) {
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(sx - sz, sy, sz * 3, sz);
        ctx.fillRect(sx, sy - sz, sz, sz * 3);
      }
    }

    // L1b: Conditional Aurora Ribbon (error-free streak!)
    if ((sim.auroraAlpha || 0) > 0.04) {
      ctx.save();
      const stepX = Math.max(3, Math.round(4 * dpr));
      for (let x = 0; x < cw; x += stepX) {
        const y0 = Math.round(ch * 0.12 + Math.sin(x * 0.007 + t * 0.65) * 20 * dpr);
        const hBar = Math.round((24 + Math.sin(x * 0.014 - t) * 12) * dpr);
        ctx.globalAlpha = Math.min(0.32, sim.auroraAlpha * 0.32);
        ctx.fillStyle = (Math.floor(x / (stepX * 5)) & 1) === 0 ? '#4ADE80' : '#C084FC';
        ctx.fillRect(x, y0, stepX, hBar);
      }
      ctx.restore();
    }

    // L1c: Soft Volumetric Diagonal God-Rays radiating from sun (smoothly tapering opacity!)
    ctx.save();
    ctx.fillStyle = cPal.sun;
    const shaftStep = Math.max(6, Math.round(8 * dpr));
    for (let s = 0; s < 4; s++) {
      const originX = sunX + Math.round((-20 + s * 64) * dpr + Math.sin(t * 0.22 + s * 1.9) * 10 * dpr);
      const bw = Math.round((22 + (s % 2) * 14) * dpr);
      const maxH = Math.round(ch * 0.78);
      for (let y = 0; y < maxH; y += shaftStep) {
        const fade = Math.sin((y / maxH) * Math.PI) * (1 - y / maxH * 0.45);
        ctx.globalAlpha = (mood === 'DAY' ? 0.085 : 0.065) * fade;
        ctx.fillRect(originX + Math.round(y * 0.42), Math.max(0, sunY - 40) + y, bw + Math.round(y * 0.05), shaftStep);
      }
    }
    ctx.restore();

    // L2: Distant Sculpted Floating Sky-Citadels (Parallax 0.09 — atmospheric depth silhouettes!)
    const dOffX = Math.round((cam.camGX - 52) * 1.4 * dpr);
    const dOffY = Math.round((cam.camGY - 52) * 0.7 * dpr);
    ctx.save();
    ctx.globalAlpha = mood === 'DAY' ? 0.58 : 0.72;
    for (const dc of DISTANT_CITADELS) {
      const spr = getDistantCitadel(mood, dc.seed, dc.towers);
      const ix = Math.round(dc.u * cw - dOffX);
      const iy = Math.round(dc.v * ch - dOffY + Math.sin(t * 0.42 + dc.seed * 2.1) * 2.2 * dpr);
      const dw = Math.round(spr.width * dc.scale * dpr);
      const dh = Math.round(spr.height * dc.scale * dpr);
      ctx.drawImage(spr, ix - (dw >> 1), iy - (dh >> 1), dw, dh);
    }
    ctx.restore();

    // L2b: Mid-Sky Drifting Fluffy Volumetric Pixel Cumulus Puffs (depth behind archipelago!)
    ctx.save();
    for (const mc of MID_CLOUDS) {
      const puff = getVolumetricCloudPuff(mood, 'far', mc.seed);
      const drift = (t * mc.speed * windSpd) % (cw + 220 * dpr);
      const mx = Math.round(((mc.u * cw + drift - dOffX * 0.6) % (cw + 200 * dpr) + (cw + 200 * dpr)) % (cw + 200 * dpr) - 100 * dpr);
      const my = Math.round(mc.v * ch - dOffY * 0.45);
      const scale = (mc.r / 36) * dpr;
      ctx.globalAlpha = 0.76;
      ctx.drawImage(puff, mx, my, Math.round(puff.width * scale), Math.round(puff.height * scale));
    }
    ctx.restore();

    // L2c: Bioluminescent Aether Whale swimming across distant sky!
    const wh = sim.whale;
    if (wh?.active) {
      const wx = Math.round(wh.xNorm * cw);
      const wy = Math.round(wh.yNorm * ch + Math.sin(t * 0.8) * 6 * dpr);
      const f = Math.floor(t * 5) % 12;
      const spr = getBakedSprite('aether_whale', Math.max(8, Math.round(14 * dpr)), f, buildAetherWhale);
      ctx.save();
      ctx.globalAlpha = mood === 'DAY' ? 0.65 : 0.88;
      drawBakedSprite(ctx, spr, wx, wy, Math.max(8, Math.round(14 * dpr)));
      ctx.restore();
    }

    // L2d: Tiny Soaring Pixel Sky-Birds
    ctx.fillStyle = cPal.distA;
    for (const b of SKY_BIRDS) {
      const bx = Math.round(((b.u * cw + t * b.speed * dpr) % (cw + 40 * dpr)) - 20 * dpr);
      const by = Math.round(b.v * ch + Math.sin(t * 2.2 + b.ph) * 4 * dpr);
      const wing = Math.sin(t * 7 + b.ph) > 0 ? -px : px;
      ctx.fillRect(bx, by, px, px);
      ctx.fillRect(bx - px, by + wing, px, px);
      ctx.fillRect(bx + px, by + wing, px, px);
    }

    // L3: Conditional Storm Front Clouds (high error rate!)
    if ((sim.stormAlpha || 0) > 0.05) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.55, sim.stormAlpha * 0.55);
      drawVolumetricCloudBank(ctx, cw, Math.round(ch * 0.30), Math.round(ch * 0.14), 34, t * 24 * windSpd,
        { hi: '#4C3D7A', lit: '#332854', mid: '#211938', sh: '#120E24' }, dpr);
      ctx.restore();
    }

    // L3b: Lush 3-Layer Sculpted Volumetric Pixel Cumulus Cloud Sea at Bottom Horizon!
    const seaFarY = Math.round(ch * 0.79);
    const seaMidY = Math.round(ch * 0.855);
    const seaNearY = Math.round(ch * 0.925);
    ARCH_STATE.render.cloudSeaLineY = () => seaMidY;

    drawVolumetricCloudBank(ctx, cw, ch, seaFarY, 40, t * 6 * windSpd, cPal.far, dpr);
    drawVolumetricCloudBank(ctx, cw, ch, seaMidY, 46, t * 11 * windSpd, cPal.mid, dpr);
    drawVolumetricCloudBank(ctx, cw, ch, seaNearY, 52, t * 18 * windSpd, cPal.near, dpr);
  }

  // L8: Soft Foreground Wispy Cloud Rim at Bottom Edge
  drawFront(ctx, cw, ch, dpr, t) {
    const sim = ARCH_STATE.sim;
    const mood = sim.tod || 'NIGHT';
    const cPal = CLOUD_PALETTES[mood] || CLOUD_PALETTES.NIGHT;
    const windSpd = 0.35 + (sim.wind?.speed || 0.3) * 0.85;
    ctx.save();
    ctx.globalAlpha = 0.24;
    drawVolumetricCloudBank(ctx, cw, ch, Math.round(ch * 0.975), 36, t * 26 * windSpd, cPal.near, dpr);
    ctx.restore();
  }
}
