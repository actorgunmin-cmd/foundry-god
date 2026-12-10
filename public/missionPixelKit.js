// ════════════════════════════════════════════════════════════════
// missionPixelKit.js — hand-pixel texture & prop kit for missions.js worlds
//
// • Everything is FILLED pixel art (fillRect / ImageData) — zero 1px strokeRect outlines.
// • Static plates are baked ONCE into 448×272 offscreen layers (cachedLayer) and blitted,
//   so the dense brick / plank / velvet texturing costs ~nothing per frame.
// • Small dynamic subjects (film reels, crystals) render into half-res buffers and are
//   upscaled with smoothing OFF → chunky, consistent pixel grain at any stage scale.
// ════════════════════════════════════════════════════════════════

import { drawHudChip, drawHudPlaque } from './hud9slice.js';

export const KO = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
export const MONO = '"JetBrains Mono", "Pretendard", "Malgun Gothic", monospace';
export const font = (weight, px, mono = false) => `${weight} ${px}px ${mono ? MONO : KO}`;

// ── deterministic noise ─────────────────────────────────────────
export function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export const h2 = (x, y, seed = 0) => hash(x * 12.9898 + y * 78.233 + seed * 37.719);

// ── colour helpers ──────────────────────────────────────────────
function _rgb(hex) {
  const v = hex.replace('#', '');
  const n = parseInt(v.length === 3 ? v.split('').map((c) => c + c).join('') : v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** amt in [-1, 1]: negative darkens toward black, positive lightens toward white. */
export function shade(hex, amt) {
  const [r, g, b] = _rgb(hex);
  const f = (c) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  return `#${((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1)}`;
}
export function rgba(hex, a) {
  const [r, g, b] = _rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
export function mix(h1, h2c, t) {
  const a = _rgb(h1), b = _rgb(h2c);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `#${((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1)}`;
}

// ── offscreen layers ────────────────────────────────────────────
export function makeCanvas(w, h) {
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  return null;
}
const _layers = new Map();
/** Bake `paint(g, w, h)` once into an offscreen canvas keyed by `key`. */
export function cachedLayer(key, w, h, paint) {
  let c = _layers.get(key);
  if (!c) {
    c = makeCanvas(w, h);
    if (!c) return null;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    paint(g, w, h);
    _layers.set(key, c);
  }
  return c;
}
export function blitLayer(ctx, key, w, h, paint) {
  const l = cachedLayer(key, w, h, paint);
  if (l) ctx.drawImage(l, 0, 0, w, h);
  else paint(ctx, w, h);
}
const _scratch = new Map();
/** Reusable per-frame scratch buffer (cleared each call). */
export function scratch(key, w, h) {
  let c = _scratch.get(key);
  if (!c || c.width !== w || c.height !== h) {
    c = makeCanvas(w, h);
    if (!c) return null;
    _scratch.set(key, c);
  }
  c.width = w; // full context reset: save stack, clip, alpha, composite — even after a mid-scene throw
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return { c, g };
}

// ── primitives ──────────────────────────────────────────────────
export function px(g, x, y, w, h, col) {
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Ordered-dither (4×4 Bayer) vertical gradient between colour stops [[t, hex], …]. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function ditherGradient(g, x, y, w, h, stops, cell = 1) {
  const pick = (t) => {
    for (let i = 0; i < stops.length - 1; i++) {
      if (t <= stops[i + 1][0]) {
        const span = stops[i + 1][0] - stops[i][0] || 1;
        return [stops[i][1], stops[i + 1][1], (t - stops[i][0]) / span];
      }
    }
    const l = stops[stops.length - 1][1];
    return [l, l, 0];
  };
  const rows = Math.ceil(h / cell);
  for (let r = 0; r < rows; r++) {
    const [a, b, f] = pick(r / Math.max(1, rows - 1));
    // band in 4 tone steps, then dither between neighbouring steps
    const q = f * 4, lo = Math.floor(q), fr = q - lo;
    const cA = mix(a, b, Math.min(1, lo / 4)), cB = mix(a, b, Math.min(1, (lo + 1) / 4));
    g.fillStyle = cA;
    g.fillRect(x, y + r * cell, w, cell);
    if (fr > 0.02) {
      g.fillStyle = cB;
      const by = r % 4;
      for (let cx = 0; cx < w; cx += cell) {
        if (BAYER[by * 4 + ((cx / cell) % 4)] / 16 < fr) g.fillRect(x + cx, y + r * cell, cell, cell);
      }
    }
  }
}

/** Filled bevel box: dark outline, light top/left, shadow bottom/right — no strokes. */
export function bevelBox(g, x, y, w, h, fill, opts = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const edge = opts.edge ?? shade(fill, -0.6);
  const light = opts.light ?? shade(fill, 0.28);
  const dark = opts.dark ?? shade(fill, -0.32);
  const t = opts.t ?? 1;
  g.fillStyle = edge; g.fillRect(x, y, w, h);
  g.fillStyle = fill; g.fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle = light; g.fillRect(x + 1, y + 1, w - 2, t); g.fillRect(x + 1, y + 1, t, h - 2);
  g.fillStyle = dark; g.fillRect(x + 1, y + h - 1 - t, w - 2, t); g.fillRect(x + w - 1 - t, y + 1, t, h - 2);
}

/** Concentric filled rings (outer→inner colours) — frames, bezels, gilding. */
export function ringFrame(g, x, y, w, h, cols) {
  x = Math.round(x); y = Math.round(y);
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (!c) continue;
    g.fillStyle = c;
    g.fillRect(x + i, y + i, w - i * 2, 1);
    g.fillRect(x + i, y + h - 1 - i, w - i * 2, 1);
    g.fillRect(x + i, y + i, 1, h - i * 2);
    g.fillRect(x + w - 1 - i, y + i, 1, h - i * 2);
  }
}

/** Bevelled hollow frame of thickness t (light top/left, dark bottom/right) — strokeRect replacement. */
export function bevelFrame(g, x, y, w, h, col, t = 2) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const lt = shade(col, 0.35), dk = shade(col, -0.45), ed = shade(col, -0.7);
  g.fillStyle = ed;
  g.fillRect(x - 1, y - 1, w + 2, 1); g.fillRect(x - 1, y + h, w + 2, 1);
  g.fillRect(x - 1, y, 1, h); g.fillRect(x + w, y, 1, h);
  g.fillStyle = col;
  g.fillRect(x, y, w, t); g.fillRect(x, y + h - t, w, t);
  g.fillRect(x, y, t, h); g.fillRect(x + w - t, y, t, h);
  g.fillStyle = lt; g.fillRect(x, y, w, 1); g.fillRect(x, y, 1, h);
  g.fillStyle = dk; g.fillRect(x, y + h - 1, w, 1); g.fillRect(x + w - 1, y, 1, h);
}

/** Soft additive glow pool. */
export function glow(ctx, x, y, r, hex, a = 0.5, squashY = 1) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x, y);
  ctx.scale(1, squashY);
  const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  gr.addColorStop(0, rgba(hex, a));
  gr.addColorStop(0.45, rgba(hex, a * 0.38));
  gr.addColorStop(1, rgba(hex, 0));
  ctx.fillStyle = gr;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

/** Crisp pixel line (Bresenham-ish stepping) — no anti-aliased strokes. */
export function pixLine(g, x0, y0, x1, y1, col, size = 1) {
  g.fillStyle = col;
  const dx = x1 - x0, dy = y1 - y0;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  for (let i = 0; i <= n; i++) {
    g.fillRect(Math.round(x0 + (dx * i) / n - size / 2), Math.round(y0 + (dy * i) / n - size / 2), size, size);
  }
}

/** Pixel ring (dotted circle/ellipse of square pixels). */
export function pixRing(g, cx, cy, rx, ry, col, size = 1, step = 1) {
  g.fillStyle = col;
  const n = Math.max(12, Math.round((Math.PI * 2 * Math.max(rx, ry)) / step));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    g.fillRect(Math.round(cx + Math.cos(a) * rx - size / 2), Math.round(cy + Math.sin(a) * ry - size / 2), size, size);
  }
}

/** Paint a string bitmap: rows of chars, palette maps char → colour ('.' / ' ' = transparent). */
export function bitmap(g, x, y, rows, pal, s = 1) {
  if (!rows || !pal) return;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const col = pal[row[c]];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(Math.round(x + c * s), Math.round(y + r * s), s, s);
    }
  }
}

/** Text with 1px pixel drop shadow. */
export function shadowText(g, text, x, y, col, sh = 'rgba(0,0,0,0.75)') {
  g.fillStyle = sh;
  g.fillText(text, x + 1, y + 1);
  g.fillStyle = col;
  g.fillText(text, x, y);
}

/** 9-slice brass label plaque (all in-world labels go through here). */
export function plaqueLabel(ctx, cx, cy, text, opts = {}) {
  const fpx = opts.fontPx ?? 6;
  ctx.save();
  ctx.font = font(800, fpx, opts.mono);
  const tw = ctx.measureText(text).width;
  const h = opts.h ?? Math.round(fpx * 2.1);
  const w = Math.round(tw + h * 1.35 + (opts.accent ? h * 0.35 : 0));
  ctx.restore();
  drawHudChip(ctx, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h, text, {
    font: font(800, fpx, opts.mono),
    color: opts.color || '#fff4cf',
    accent: opts.accent,
    align: opts.accent ? 'left' : 'center',
    shadow: opts.shadow ?? true,
    corner: opts.corner
  });
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}
export { drawHudPlaque };

// ── textures ────────────────────────────────────────────────────
/** Running-bond stone bricks with mortar, per-brick tone, chamfer highlight, cracks & moss specks. */
export function stoneBricks(g, x, y, w, h, o = {}) {
  const base = o.base || '#4B4466', mortar = o.mortar || '#1C1828';
  const bw = o.bw || 18, bh = o.bh || 9, seed = o.seed || 1;
  g.fillStyle = mortar;
  g.fillRect(x, y, w, h);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let r = 0, yy = y; yy < y + h; r++, yy += bh) {
    const off = (r % 2) * Math.floor(bw / 2);
    for (let xx = x - off, c = 0; xx < x + w; xx += bw, c++) {
      const n = h2(c, r, seed);
      const col = shade(base, (n - 0.5) * 0.32);
      const bx = xx + 1, by = yy + 1, ww = bw - 1, hh = bh - 1;
      g.fillStyle = col; g.fillRect(bx, by, ww, hh);
      g.fillStyle = shade(col, 0.22); g.fillRect(bx, by, ww, 1); g.fillRect(bx, by, 1, hh);
      g.fillStyle = shade(col, -0.28); g.fillRect(bx, by + hh - 1, ww, 1); g.fillRect(bx + ww - 1, by + 1, 1, hh - 1);
      // grain speckle
      for (let k = 0; k < 4; k++) {
        const sx = bx + 2 + Math.floor(h2(c, r, seed + k + 3) * (ww - 4));
        const sy = by + 1 + Math.floor(h2(r, c, seed + k + 9) * (hh - 2));
        g.fillStyle = shade(col, h2(k, c + r, seed) > 0.5 ? 0.14 : -0.18);
        g.fillRect(sx, sy, 1, 1);
      }
      if (n > 0.86) { // hairline crack
        g.fillStyle = shade(col, -0.45);
        let cx2 = bx + 3 + Math.floor(n * 7), cy2 = by + 1;
        for (let k = 0; k < hh - 2; k++) { g.fillRect(cx2, cy2 + k, 1, 1); if (h2(k, c, seed) > 0.5) cx2++; }
      }
      if (o.moss && n < 0.12) { g.fillStyle = o.moss; g.fillRect(bx + 1, by + hh - 2, 3, 1); g.fillRect(bx + 2, by + hh - 3, 1, 1); }
    }
  }
  g.restore();
}

/** Horizontal floor planks with staggered butt joints, grain streaks, knots and a gloss band. */
export function woodPlanks(g, x, y, w, h, o = {}) {
  const base = o.base || '#5B3A24';
  const seed = o.seed || 7;
  let yy = y, r = 0;
  while (yy < y + h) {
    const ph = Math.round((o.plankH || 5) + (o.grow ? ((yy - y) / h) * o.grow : 0));
    const off = Math.floor(h2(r, 0, seed) * 60);
    const len = o.plankL || 64;
    for (let xx = x - off, c = 0; xx < x + w; xx += len, c++) {
      const col = shade(base, (h2(c, r, seed) - 0.5) * 0.26);
      g.fillStyle = col; g.fillRect(xx, yy, len, ph);
      g.fillStyle = shade(col, 0.16); g.fillRect(xx, yy, len, 1);
      g.fillStyle = shade(col, -0.45); g.fillRect(xx, yy + ph - 1, len, 1); g.fillRect(xx + len - 1, yy, 1, ph);
      // grain streaks
      for (let k = 0; k < 5; k++) {
        const gy = yy + 1 + Math.floor(h2(k, c + r, seed + 2) * Math.max(1, ph - 2));
        const gx = xx + Math.floor(h2(c, k + r, seed + 5) * len);
        const gl = 6 + Math.floor(h2(k, c, seed + 8) * 18);
        g.fillStyle = shade(col, -0.16); g.fillRect(gx, gy, gl, 1);
      }
      if (h2(c, r, seed + 13) > 0.8 && ph > 3) { // knot
        const kx = xx + 8 + Math.floor(h2(r, c, seed + 21) * (len - 16)), ky = yy + Math.floor(ph / 2) - 1;
        g.fillStyle = shade(col, -0.38); g.fillRect(kx, ky, 3, 2);
        g.fillStyle = shade(col, -0.55); g.fillRect(kx + 1, ky, 1, 1);
      }
    }
    yy += ph; r++;
  }
}

/** Riveted steel plate wall. */
export function steelPlates(g, x, y, w, h, o = {}) {
  const base = o.base || '#2A3442', pw = o.pw || 56, ph = o.ph || 34, seed = o.seed || 3;
  g.fillStyle = shade(base, -0.55); g.fillRect(x, y, w, h);
  for (let r = 0, yy = y; yy < y + h; r++, yy += ph) {
    const off = (r % 2) * Math.floor(pw / 2);
    for (let c = 0, xx = x - off; xx < x + w; c++, xx += pw) {
      const col = shade(base, (h2(c, r, seed) - 0.5) * 0.18);
      bevelBox(g, xx + 1, yy + 1, pw - 1, ph - 1, col, { edge: shade(base, -0.62) });
      // brushed streaks
      for (let k = 0; k < 6; k++) {
        const sy = yy + 3 + Math.floor(h2(k, c + r * 3, seed) * (ph - 6));
        g.fillStyle = shade(col, h2(c, k, seed + 1) > 0.5 ? 0.08 : -0.08);
        g.fillRect(xx + 4, sy, pw - 9, 1);
      }
      // scratches
      if (h2(c, r, seed + 4) > 0.6) pixLine(g, xx + 8, yy + 8, xx + 8 + 10 * h2(r, c, 9), yy + 12, shade(col, 0.2));
      // rivets
      for (const [rx, ry] of [[3, 3], [pw - 5, 3], [3, ph - 5], [pw - 5, ph - 5]]) rivet(g, xx + rx, yy + ry, col);
    }
  }
}
export function rivet(g, x, y, col = '#56606E') {
  g.fillStyle = shade(col, -0.5); g.fillRect(x, y, 2, 2);
  g.fillStyle = shade(col, 0.5); g.fillRect(x, y, 1, 1);
}

/** Pointed (equilateral) gothic arch: returns [x0, x1] for row yy, or null if outside. */
export function gothicRow(x, y, w, h, yy) {
  const rise = w * 0.866;
  const spring = y + rise;
  if (yy < y || yy >= y + h) return null;
  if (yy >= spring) return [x, x + w];
  const dy = spring - yy;
  const s = Math.sqrt(Math.max(0, w * w - dy * dy));
  const x0 = x + w - s, x1 = x + s;
  return x1 > x0 ? [x0, x1] : null;
}
export function fillGothic(g, x, y, w, h, col) {
  g.fillStyle = col;
  for (let yy = Math.floor(y); yy < y + h; yy++) {
    const r = gothicRow(x, y, w, h, yy);
    if (r) g.fillRect(Math.round(r[0]), yy, Math.round(r[1]) - Math.round(r[0]), 1);
  }
}

/** Isometric-ish 3D pixel supply crate (front + top + side faces). */
export function crate(g, x, y, s, band = '#F59E0B', opts = {}) {
  x = Math.round(x); y = Math.round(y);
  const wood = opts.wood || '#9A6A3A';
  const d = Math.max(3, Math.round(s * 0.28)); // depth
  // top face (parallelogram)
  for (let i = 0; i < d; i++) {
    g.fillStyle = shade(wood, 0.22 - (i / d) * 0.1);
    g.fillRect(x + d - i, y + i, s, 1);
  }
  // side face
  for (let i = 0; i < d; i++) {
    g.fillStyle = shade(wood, -0.38);
    g.fillRect(x + s + d - i - 1, y + i, 1, s);
  }
  const fx = x, fy = y + d;
  bevelBox(g, fx, fy, s, s, wood, { edge: shade(wood, -0.65) });
  // planks
  g.fillStyle = shade(wood, -0.3);
  for (let k = 1; k < 3; k++) g.fillRect(fx + 1, fy + Math.round((s * k) / 3), s - 2, 1);
  // diagonal brace
  pixLine(g, fx + 2, fy + s - 3, fx + s - 3, fy + 2, shade(wood, -0.22), 2);
  // colour band + stencil dot
  g.fillStyle = band; g.fillRect(fx + Math.round(s * 0.42), fy + 1, Math.max(2, Math.round(s * 0.16)), s - 2);
  g.fillStyle = shade(band, 0.35); g.fillRect(fx + Math.round(s * 0.42), fy + 1, 1, s - 2);
  // steel corner caps
  const cap = '#9AA6B4';
  for (const [cx, cy] of [[0, 0], [s - 3, 0], [0, s - 3], [s - 3, s - 3]]) {
    g.fillStyle = shade(cap, -0.3); g.fillRect(fx + cx, fy + cy, 3, 3);
    g.fillStyle = cap; g.fillRect(fx + cx, fy + cy, 2, 2);
  }
  if (opts.label) {
    g.font = font(800, Math.max(4, Math.round(s * 0.22)), true);
    g.fillStyle = 'rgba(20,12,4,0.7)';
    g.fillText(opts.label, fx + 3, fy + s - 3);
  }
}

/**
 * Flat-shaded convex polyhedron. P3 = rotated object-space verts (centre at origin, +z = away from
 * camera), P2 = their screen positions. Outward normals are self-oriented, back faces culled,
 * Lambert tone quantized to a few pixel-art steps; lit faces get bright ridge pixels.
 */
export function drawPolyhedron(g, P2, P3, faces, baseHex, opts = {}) {
  let L = opts.light || [-0.5, -0.75, -0.45];
  const ll = Math.hypot(...L); L = L.map((q) => q / ll);
  const list = [];
  for (const f of faces) {
    const a = P3[f[0]], b = P3[f[1]], c = P3[f[2]];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const cen = [0, 1, 2].map((k) => f.reduce((s2, i) => s2 + P3[i][k], 0) / f.length);
    if (n[0] * cen[0] + n[1] * cen[1] + n[2] * cen[2] < 0) n = n.map((q) => -q);
    const nl = Math.hypot(...n) || 1; n = n.map((q) => q / nl);
    if (n[2] > -0.02 && !opts.backfaces) continue;
    const d = n[0] * L[0] + n[1] * L[1] + n[2] * L[2];
    list.push({ f, z: cen[2], d });
  }
  list.sort((p, q) => q.z - p.z);
  const tones = opts.tones || [-0.6, -0.38, -0.15, 0.12, 0.4, 0.7];
  g.save();
  g.globalAlpha = opts.alpha ?? 1;
  for (const { f, d } of list) {
    const t = Math.max(0, Math.min(tones.length - 1, Math.floor(((d + 1) / 2) * tones.length)));
    g.fillStyle = shade(baseHex, tones[t]);
    g.beginPath();
    f.forEach((i, k) => (k ? g.lineTo(P2[i].x, P2[i].y) : g.moveTo(P2[i].x, P2[i].y)));
    g.closePath();
    g.fill();
    if (opts.ridge && d > 0.25) {
      for (let k = 0; k < f.length; k++) {
        const p = P2[f[k]], q = P2[f[(k + 1) % f.length]];
        pixLine(g, p.x, p.y, q.x, q.y, opts.ridge);
      }
    }
  }
  g.restore();
}

// ── 12×12 skill icons (2× = 24px) ──────────────────────────────
export const SKILL_ICONS = {
  'SKILL.md': { // spellbook
    pal: { k: '#1B0F2E', p: '#7C3AED', l: '#A78BFA', g: '#FACC15', w: '#F5F0E1', s: '#C9BFA8' },
    rows: [
      '............',
      '..kkkkkkkk..',
      '.kpppppppwk.',
      '.kplllllpwk.',
      '.kpl.gg.pwk.',
      '.kplgllgpsk.',
      '.kpl.gg.pwk.',
      '.kplllllpsk.',
      '.kpppppppwk.',
      '.kgpppppppk.',
      '..kkkkkkkk..',
      '............'
    ]
  },
  'MCP:3D': { // cube
    pal: { k: '#0B1220', t: '#7DD3FC', f: '#0EA5E9', s: '#075985', h: '#E0F2FE' },
    rows: [
      '.....kk.....',
      '...kkttkk...',
      '.kkthttttkk.',
      'kttttttttttk',
      'kfktttttttsk',
      'kffkkttkkssk',
      'kfffffksssk.',
      'kfhfffkssssk',
      'kfffffkssssk',
      '.kkfffkssskk',
      '...kkfksk...',
      '.....kk.....'
    ]
  },
  HIGGS: { // camera
    pal: { k: '#0A0A0F', b: '#3F3F46', d: '#27272A', l: '#A1A1AA', r: '#EF4444', g: '#38BDF8', w: '#F0F9FF' },
    rows: [
      '............',
      '..kkkk......',
      '.kbbbbkkkkk.',
      'kbllbbbbbrbk',
      'kbbbkkkkbbbk',
      'kbbkdgggkbbk',
      'kbbkgwggkbbk',
      'kbbkgggdkbbk',
      'kbbbkkkkbbbk',
      'kbbbbbbbbbbk',
      '.kkkkkkkkkk.',
      '............'
    ]
  },
  SQLITE: { // DB cylinder
    pal: { k: '#0C1424', t: '#93C5FD', b: '#3B82F6', d: '#1D4ED8', h: '#DBEAFE' },
    rows: [
      '..kkkkkkkk..',
      '.kttttttttk.',
      '.kkttttttkk.',
      '.kbkkkkkkdk.',
      '.khbbbbbbdk.',
      '.kkbbbbbdkk.',
      '.kbkkkkkkdk.',
      '.khbbbbbbdk.',
      '.kkbbbbbdkk.',
      '.khbbbbbbdk.',
      '.kkbbbbbbkk.',
      '..kkkkkkkk..'
    ]
  },
  'THREE.JS': { // faceted pyramid
    pal: { k: '#0B0F0A', a: '#D9F99D', b: '#84CC16', c: '#3F6212' },
    rows: [
      '.....kk.....',
      '....kabk....',
      '....kabk....',
      '...kaabbk...',
      '...kaabbk...',
      '..kaaabbbk..',
      '..kaaabbbk..',
      '.kaaaabbbbk.',
      '.kaacccccbk.',
      'kaccccccccbk',
      'kkkkkkkkkkkk',
      '............'
    ]
  },
  GIT: { // octopus
    pal: { k: '#1A0B12', o: '#F97316', l: '#FDBA74', w: '#FFFFFF', e: '#111827' },
    rows: [
      '...kkkkkk...',
      '..kooooook..',
      '.kolooooook.',
      '.kooweoweok.',
      '.kooooooook.',
      '.kooooooook.',
      '..kooooook..',
      '.kokokokok..',
      'kok.kok.kok.',
      'ko..ko..kok.',
      '.k...k...k..',
      '............'
    ]
  },
  BASH: { // terminal
    pal: { k: '#05070A', f: '#475569', h: '#94A3B8', s: '#0B1A12', g: '#4ADE80', w: '#E2E8F0', r: '#F87171', y: '#FACC15' },
    rows: [
      'kkkkkkkkkkkk',
      'khhhhhhhhhhk',
      'kfrfyfgffffk',
      'kssssssssssk',
      'ksgssssssssk',
      'kssgsssssssk',
      'ksgssssssssk',
      'kssssgwwwssk',
      'kssssssssssk',
      'kssssssssssk',
      'kkkkkkkkkkkk',
      '............'
    ]
  },
  VISION: { // lens / eye
    pal: { k: '#0B0618', r: '#C084FC', d: '#6D28D9', i: '#1E1B4B', w: '#FFFFFF', c: '#22D3EE' },
    rows: [
      '............',
      '....kkkk....',
      '..kkrrrrkk..',
      '.krrddddrrk.',
      'krrdcciddrrk',
      'krdcwciiddrk',
      'krdciiiicdrk',
      'krrdciicdrrk',
      '.krrddddrrk.',
      '..kkrrrrkk..',
      '....kkkk....',
      '............'
    ]
  }
};
