// FOUNDRY GOD — Pure Integer Art-Pixel Sprite Engine & LRU Baker (public/isoSprites.js)
// Implements Claude Opus Master Spec §3:
//  - ZERO arc(), ellipse(), quadraticCurveTo(), stroke(), createLinearGradient()!
//  - Every prop is painted in integer art-pixels (ap) onto an offscreen pixel buffer,
//    auto-silhouetted with hue-matched dark outlines, and baked at exact device scale k = hwPx / 16.
//  - 5-tone hue-shifted makeRamp(baseHex): hi2, hi, mid, lo, lo2, outline.

function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toH = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

const rampMemo = new Map();
export function makeRamp(baseHex) {
  const hit = rampMemo.get(baseHex);
  if (hit) return hit;
  const [h, s, l] = hexToHsl(baseHex);
  const ramp = {
    hi2:     hslToHex(h + 8,  s - 8, l + 22),
    hi:      hslToHex(h + 4,  s - 3, l + 12),
    mid:     baseHex,
    lo:      hslToHex(h - 6,  s + 5, l - 14),
    lo2:     hslToHex(h - 12, s + 8, l - 26),
    outline: hslToHex(h - 14, Math.min(55, s + 10), Math.max(8, Math.min(14, l * 0.24)))
  };
  rampMemo.set(baseHex, ramp);
  return ramp;
}

function parseColorRGBA(col) {
  if (!col) return [0, 0, 0, 0];
  if (col[0] === '#') {
    const n = parseInt(col.slice(1), 16);
    if (col.length === 9) return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
  }
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(col);
  if (m) return [+m[1], +m[2], +m[3], m[4] !== undefined ? Math.round(parseFloat(m[4]) * 255) : 255];
  return [255, 255, 255, 255];
}

// 2x2 Bayer matrix for crisp pixel-art dithering
const BAYER2 = [[0, 2], [3, 1]];

// ── ART-PIXEL BUFFER (draws everything on an integer ap grid, then bakes crisp k-scaled ImageData!) ──
export class PixelPainter {
  constructor(w, h, anchorX = Math.floor(w / 2), anchorY = h - 4) {
    this.w = Math.max(1, Math.round(w));
    this.h = Math.max(1, Math.round(h));
    this.anchorX = Math.round(anchorX);
    this.anchorY = Math.round(anchorY);
    this.buf = new Uint8ClampedArray(this.w * this.h * 4);
  }

  plot(x, y, rgba, additive = false) {
    const ix = Math.round(x), iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    const idx = (iy * this.w + ix) * 4;
    const a = rgba[3] / 255;
    if (a <= 0) return;
    if (additive) {
      this.buf[idx]     = Math.min(255, this.buf[idx]     + Math.round(rgba[0] * a));
      this.buf[idx + 1] = Math.min(255, this.buf[idx + 1] + Math.round(rgba[1] * a));
      this.buf[idx + 2] = Math.min(255, this.buf[idx + 2] + Math.round(rgba[2] * a));
      this.buf[idx + 3] = Math.min(255, Math.max(this.buf[idx + 3], rgba[3]));
      return;
    }
    if (a >= 0.999 || this.buf[idx + 3] === 0) {
      this.buf[idx] = rgba[0]; this.buf[idx + 1] = rgba[1]; this.buf[idx + 2] = rgba[2]; this.buf[idx + 3] = rgba[3];
    } else {
      const ia = 1 - a;
      this.buf[idx]     = Math.round(rgba[0] * a + this.buf[idx] * ia);
      this.buf[idx + 1] = Math.round(rgba[1] * a + this.buf[idx + 1] * ia);
      this.buf[idx + 2] = Math.round(rgba[2] * a + this.buf[idx + 2] * ia);
      this.buf[idx + 3] = Math.min(255, Math.round(rgba[3] + this.buf[idx + 3] * ia));
    }
  }

  px(x, y, col) {
    this.plot(x, y, parseColorRGBA(col));
  }

  rect(x, y, w, h, col) {
    const rgba = parseColorRGBA(col);
    const x0 = Math.round(x), y0 = Math.round(y);
    const x1 = x0 + Math.round(w), y1 = y0 + Math.round(h);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) this.plot(px, py, rgba);
    }
  }

  dither(x, y, w, h, colA, colB, threshold = 2) {
    const a = parseColorRGBA(colA), b = parseColorRGBA(colB);
    const x0 = Math.round(x), y0 = Math.round(y);
    const x1 = x0 + Math.round(w), y1 = y0 + Math.round(h);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.plot(px, py, BAYER2[py & 1][px & 1] < threshold ? a : b);
      }
    }
  }

  // Bresenham integer pixel line (zero AA!)
  line(x0, y0, x1, y1, col) {
    const rgba = parseColorRGBA(col);
    let ix0 = Math.round(x0), iy0 = Math.round(y0);
    const ix1 = Math.round(x1), iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0), dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1, sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    for (let guard = 0; guard < 1000; guard++) {
      this.plot(ix0, iy0, rgba);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = err * 2;
      if (e2 > -dy) { err -= dy; ix0 += sx; }
      if (e2 < dx)  { err += dx; iy0 += sy; }
    }
  }

  // Integer scanline filled disc / ellipse (ZERO canvas arc/ellipse!)
  disc(cx, cy, rx, ry, col, additive = false) {
    const rgba = parseColorRGBA(col);
    const icx = Math.round(cx), icy = Math.round(cy);
    const irx = Math.max(1, Math.round(rx)), iry = Math.max(1, Math.round(ry));
    for (let dy = -iry; dy <= iry; dy++) {
      const ny = dy / iry;
      const span = Math.floor(Math.sqrt(Math.max(0, 1 - ny * ny)) * irx + 0.35);
      for (let dx = -span; dx <= span; dx++) this.plot(icx + dx, icy + dy, rgba, additive);
    }
  }

  // 3-step concentric additive pixel glow (Opus §3.1 — zero CSS blur!)
  glow(cx, cy, r, hexCol) {
    const [cr, cg, cb] = parseColorRGBA(hexCol);
    this.disc(cx, cy, r, Math.max(1, Math.round(r * 0.72)), `rgba(${cr},${cg},${cb},0.10)`, true);
    this.disc(cx, cy, Math.round(r * 0.65), Math.max(1, Math.round(r * 0.48)), `rgba(${cr},${cg},${cb},0.20)`, true);
    this.disc(cx, cy, Math.round(r * 0.36), Math.max(1, Math.round(r * 0.28)), `rgba(${cr},${cg},${cb},0.36)`, true);
  }

  // Pure art-pixel 2:1 isometric shaded box with hi2 edge highlight, lo2 ground AO & bounce tint!
  isoBox(cx, baseY, hwAp, hhAp, hAp, ramp, drawTop = true) {
    const r = typeof ramp === 'string' ? makeRamp(ramp) : ramp;
    const icx = Math.round(cx), iby = Math.round(baseY);
    const hw = Math.max(2, Math.round(hwAp));
    const hh = Math.max(1, Math.round(hhAp));
    const bh = Math.max(1, Math.round(hAp));

    const cTop = parseColorRGBA(r.hi);
    const cHi2 = parseColorRGBA(r.hi2);
    const cMid = parseColorRGBA(r.mid);
    const cLo  = parseColorRGBA(r.lo);
    const cLo2 = parseColorRGBA(r.lo2);

    // 1. Left & Right vertical extruded faces
    for (let sx = -hw; sx <= hw; sx++) {
      const isLeft = sx < 0;
      const frac = Math.abs(sx) / hw;
      const yTop = Math.round((iby - bh) + (1 - frac) * hh);
      const yBot = yTop + bh;
      for (let py = yTop; py <= yBot; py++) {
        let col = isLeft ? cLo : cMid;
        if (py >= yBot - 1) col = isLeft ? cLo2 : cLo; // Ground contact AO
        else if (sx === 0) col = cLo; // Center vertical crease (sel-out, not pure black)
        this.plot(icx + sx, py, col);
      }
    }

    // 2. Top diamond face + crisp hi2 front-edge highlight!
    if (drawTop) {
      const topCenterY = iby - bh;
      for (let dy = -hh; dy <= hh; dy++) {
        const ny = Math.abs(dy) / hh;
        const span = Math.floor((1 - ny) * hw + 0.3);
        for (let dx = -span; dx <= span; dx++) {
          const isFrontEdge = dy >= 0 && Math.abs(dx) >= span - 1;
          this.plot(icx + dx, topCenterY + dy, isFrontEdge ? cHi2 : cTop);
        }
      }
    }
  }

  // Crisp silhouette-only 1ap outline (preserves internal shading cleanly, Opus §3.2!)
  autoOutline(outlineHex = '#120E1D') {
    const out = parseColorRGBA(outlineHex);
    const src = new Uint8ClampedArray(this.buf);
    const w = this.w, h = this.h;
    const isOpaque = (x, y) => x >= 0 && x < w && y >= 0 && y < h && src[(y * w + x) * 4 + 3] > 200;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (isOpaque(x, y)) continue;
        if (isOpaque(x - 1, y) || isOpaque(x + 1, y) || isOpaque(x, y - 1) || isOpaque(x, y + 1)) {
          this.plot(x, y, out);
        }
      }
    }
  }

  // Bake integer art-pixel buffer to exact canvas block size k = Math.max(1, Math.round(hwPx / 16))
  bake(hwPx) {
    const rawK = hwPx / 16;
    const k = rawK >= 1 ? Math.round(rawK) : 1;
    const outW = this.w * k;
    const outH = this.h * k;
    const c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(outW, outH);
    const dst = img.data;
    const src = this.buf;

    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const si = (y * this.w + x) * 4;
        const a = src[si + 3];
        if (a === 0) continue;
        const r = src[si], g = src[si + 1], b = src[si + 2];
        for (let oy = 0; oy < k; oy++) {
          const dy = y * k + oy;
          for (let ox = 0; ox < k; ox++) {
            const di = (dy * outW + (x * k + ox)) * 4;
            dst[di] = r; dst[di + 1] = g; dst[di + 2] = b; dst[di + 3] = a;
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return { canvas: c, anchorX: this.anchorX * k, anchorY: this.anchorY * k, bakedK: k, apW: this.w, apH: this.h };
  }
}

// ── PRE-BAKED FOOTPRINT DIAMOND GROUND SHADOW (Offset (-3ap, +2ap), 2-tone!) ──
const shadowCache = new Map();
export function drawFootprintShadow(ctx, screenX, screenY, fw, fd, hwPx, hhPx) {
  const key = `${fw}|${fd}|${hwPx}`;
  let s = shadowCache.get(key);
  if (!s) {
    const spanW = Math.ceil((fw + fd) * hwPx) + 8;
    const spanH = Math.ceil((fw + fd) * hhPx) + 8;
    const c = document.createElement('canvas');
    c.width = spanW; c.height = spanH;
    const sctx = c.getContext('2d');
    const img = sctx.createImageData(spanW, spanH);
    const d = img.data;
    const cx = Math.floor(spanW / 2), cy = Math.floor(spanH / 2);
    const rx = (fw + fd) * hwPx * 0.48;
    const ry = (fw + fd) * hhPx * 0.48;
    for (let y = 0; y < spanH; y++) {
      for (let x = 0; x < spanW; x++) {
        const m = Math.abs(x - cx) / rx + Math.abs(y - cy) / ry;
        if (m <= 1.0) {
          const idx = (y * spanW + x) * 4;
          d[idx] = 8; d[idx + 1] = 6; d[idx + 2] = 16;
          d[idx + 3] = m < 0.72 ? 115 : 72;
        }
      }
    }
    sctx.putImageData(img, 0, 0);
    s = { canvas: c, cx, cy };
    if (shadowCache.size > 120) shadowCache.clear();
    shadowCache.set(key, s);
  }
  const zoom = hwPx / 16;
  ctx.drawImage(s.canvas, Math.round(screenX - s.cx - 3 * zoom), Math.round(screenY - s.cy + 2 * zoom));
}

// ── GLOBAL LRU SPRITE CACHE (Max 450 baked sprites, crisp drawImage!) ──
const spriteCache = new Map();

export function getBakedSprite(propId, hwPx, frame, builderFn) {
  const k = hwPx >= 16 ? Math.round(hwPx / 16) : 1;
  const key = `${propId}|${k}|${frame}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;

  const painter = builderFn(frame);
  const baked = painter.bake(hwPx);
  if (spriteCache.size > 450) {
    const firstKey = spriteCache.keys().next().value;
    spriteCache.delete(firstKey);
  }
  spriteCache.set(key, baked);
  return baked;
}

export function drawBakedSprite(ctx, baked, screenX, screenY, hwPx) {
  const rawK = hwPx / 16;
  if (rawK >= 1) {
    // Crisp 1:1 integer pixel blit!
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(baked.canvas, Math.round(screenX - baked.anchorX), Math.round(screenY - baked.anchorY));
  } else {
    // Overview zoom (<1.0): high-quality downscale prevents moire!
    const dw = Math.max(1, Math.round(baked.apW * rawK));
    const dh = Math.max(1, Math.round(baked.apH * rawK));
    const ax = Math.round(baked.anchorX * rawK);
    const ay = Math.round(baked.anchorY * rawK);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(baked.canvas, Math.round(screenX - ax), Math.round(screenY - ay), dw, dh);
    ctx.imageSmoothingEnabled = false;
  }
}

// ── 3-STEP PIXEL FLOOR LIGHTPOOL (Zero CSS blur/gradient!) ──
const lightCache = new Map();
export function drawPixelLightPool(ctx, screenX, screenY, rAp, hexCol, hwPx, intensity = 1.0) {
  const k = Math.max(1, Math.round(hwPx / 16));
  const key = `${rAp}|${hexCol}|${k}`;
  let lp = lightCache.get(key);
  if (!lp) {
    const p = new PixelPainter(rAp * 2 + 4, Math.ceil(rAp * 1.2) + 4, rAp + 2, Math.ceil(rAp * 0.6) + 2);
    const [cr, cg, cb] = parseColorRGBA(hexCol);
    p.disc(p.anchorX, p.anchorY, rAp, Math.round(rAp * 0.5), `rgba(${cr},${cg},${cb},0.06)`, true);
    p.disc(p.anchorX, p.anchorY, Math.round(rAp * 0.66), Math.round(rAp * 0.33), `rgba(${cr},${cg},${cb},0.11)`, true);
    p.disc(p.anchorX, p.anchorY, Math.round(rAp * 0.36), Math.round(rAp * 0.18), `rgba(${cr},${cg},${cb},0.18)`, true);
    lp = p.bake(hwPx);
    if (lightCache.size > 90) lightCache.clear();
    lightCache.set(key, lp);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = intensity;
  drawBakedSprite(ctx, lp, screenX, screenY, hwPx);
  ctx.restore();
}
