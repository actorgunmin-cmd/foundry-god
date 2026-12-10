// ════════════════════════════════════════════════════════════════
// hud9slice.js — True 9-Slice HUD renderer for Canvas 2D
//
// • drawNineSlice(): snaps every slice edge to INTEGER DEVICE PIXELS (reads the
//   live ctx transform), so corners are never stretched, squashed or seamed —
//   at any DPR, any world scale, any plaque width.
// • Brass plaque / mission banner / LED CTX gauge / scrolling ticker / toast / chip
//   renderers built on top of `assets/ui/hud-plaque-9slice.png` (128×128, corner 28).
// • If the PNG is not (yet) on disk, a procedural bevelled-brass fallback is drawn —
//   still ZERO 1px strokeRect outlines.
// ════════════════════════════════════════════════════════════════

const UI_BASE = '/assets/ui/';

/** Nominal source corner sizes (px in the source PNG) of the Blender UI kit. */
export const HUD_SLICES = {
  'hud-plaque-9slice': 28,
  'btn-9slice-idle': 28,
  'btn-9slice-active': 28,
  'stat-tile-9slice': 24,
  'card-chassis': 32,
  'tray-frame': 36
};

const _imgCache = new Map(); // name -> { img, ok, failed }

/** Lazily load `/assets/ui/{name}.png`; returns the HTMLImageElement once decoded, else null. */
export function getHudImage(name) {
  if (typeof Image === 'undefined') return null;
  let e = _imgCache.get(name);
  if (!e) {
    const img = new Image();
    e = { img, ok: false, failed: false };
    img.onload = () => { e.ok = img.naturalWidth > 0; };
    img.onerror = () => { e.failed = true; };
    img.src = `${UI_BASE}${name}.png`;
    _imgCache.set(name, e);
  }
  return e.ok ? e.img : null;
}

// Warm the cache immediately so the first banner frame already has the plaque.
if (typeof Image !== 'undefined') {
  getHudImage('hud-plaque-9slice');
}

function _isAxisAligned(m) {
  return Math.abs(m.b) < 1e-6 && Math.abs(m.c) < 1e-6 && m.a > 0 && m.d > 0;
}

/**
 * Pixel-exact 9-slice blit.
 * @param ctx        CanvasRenderingContext2D (any current transform)
 * @param img        source image (square kit PNG)
 * @param x,y,w,h    destination rect in CURRENT user space
 * @param slicePx    source corner size in image pixels (e.g. 28)
 * @param dstCorner  destination corner size in user-space units (defaults to slicePx)
 */
export function drawNineSlice(ctx, img, x, y, w, h, slicePx = 28, dstCorner = slicePx) {
  if (!img || w <= 0 || h <= 0) return;
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const s = Math.max(1, Math.min(slicePx, Math.floor(iw / 2) - 1, Math.floor(ih / 2) - 1));
  const m = ctx.getTransform();

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  let X0, Y0, X3, Y3, C;
  if (_isAxisAligned(m)) {
    // Resolve in device space → integer edges → zero seams, zero corner distortion.
    X0 = Math.round(m.a * x + m.e);
    Y0 = Math.round(m.d * y + m.f);
    X3 = Math.round(m.a * (x + w) + m.e);
    Y3 = Math.round(m.d * (y + h) + m.f);
    C = Math.round(dstCorner * Math.min(m.a, m.d));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  } else {
    X0 = x; Y0 = y; X3 = x + w; Y3 = y + h; C = dstCorner;
  }
  const W = X3 - X0, H = Y3 - Y0;
  if (W <= 0 || H <= 0) { ctx.restore(); return; }
  // One uniform corner size for both axes → corners keep their exact aspect.
  C = Math.max(1, Math.min(C, Math.floor(W / 2), Math.floor(H / 2)));
  const X1 = X0 + C, X2 = X3 - C, Y1 = Y0 + C, Y2 = Y3 - C;
  const sx1 = s, sx2 = iw - s, sy1 = s, sy2 = ih - s;
  const smw = sx2 - sx1, smh = sy2 - sy1;

  // corners
  ctx.drawImage(img, 0, 0, s, s, X0, Y0, C, C);
  ctx.drawImage(img, sx2, 0, s, s, X2, Y0, C, C);
  ctx.drawImage(img, 0, sy2, s, s, X0, Y2, C, C);
  ctx.drawImage(img, sx2, sy2, s, s, X2, Y2, C, C);
  // edges
  if (X2 > X1) {
    ctx.drawImage(img, sx1, 0, smw, s, X1, Y0, X2 - X1, C);
    ctx.drawImage(img, sx1, sy2, smw, s, X1, Y2, X2 - X1, C);
  }
  if (Y2 > Y1) {
    ctx.drawImage(img, 0, sy1, s, smh, X0, Y1, C, Y2 - Y1);
    ctx.drawImage(img, sx2, sy1, s, smh, X2, Y1, C, Y2 - Y1);
  }
  // centre fill
  if (X2 > X1 && Y2 > Y1) ctx.drawImage(img, sx1, sy1, smw, smh, X1, Y1, X2 - X1, Y2 - Y1);
  ctx.restore();
}

// ── Procedural bevelled-brass fallback (used only until the PNG kit exists) ──
function _brassFallback(ctx, x, y, w, h, bevel, accent) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f3d58f');
  g.addColorStop(0.45, '#b8873a');
  g.addColorStop(1, '#5c3d14');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  const b = Math.max(1, Math.min(bevel, w / 3, h / 3));
  const ig = ctx.createLinearGradient(x, y + b, x, y + h - b);
  ig.addColorStop(0, 'rgba(14, 18, 28, 0.97)');
  ig.addColorStop(1, 'rgba(6, 9, 16, 0.97)');
  ctx.fillStyle = ig;
  ctx.fillRect(x + b, y + b, w - 2 * b, h - 2 * b);
  // inner top highlight / bottom shade (filled bands, not strokes)
  ctx.fillStyle = 'rgba(255, 236, 180, 0.16)';
  ctx.fillRect(x + b, y + b, w - 2 * b, Math.max(0.6, b * 0.35));
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(x + b, y + h - b - Math.max(0.6, b * 0.35), w - 2 * b, Math.max(0.6, b * 0.35));
  // corner rivets
  const r = Math.max(0.6, b * 0.42);
  ctx.fillStyle = '#fff1c2';
  for (const [px, py] of [[x + b * 0.5, y + b * 0.5], [x + w - b * 0.5, y + b * 0.5], [x + b * 0.5, y + h - b * 0.5], [x + w - b * 0.5, y + h - b * 0.5]]) {
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
  if (accent) _accentJewel(ctx, x + b * 0.5, y + h / 2, Math.max(1.4, b * 0.9), accent);
}

// Provider accent = a faceted jewel set into the brass frame's left edge (no vertical card rail).
function _accentJewel(ctx, cx, cy, r, col) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 12, 4, 0.85)';
  ctx.beginPath(); ctx.moveTo(cx, cy - r * 1.35); ctx.lineTo(cx + r * 1.05, cy); ctx.lineTo(cx, cy + r * 1.35); ctx.lineTo(cx - r * 1.05, cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.75, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r * 0.75, cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx - r * 0.75, cy); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath(); ctx.moveTo(cx, cy + r); ctx.lineTo(cx + r * 0.75, cy); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/**
 * Sculpted-brass HUD plaque (9-slice). Optional provider accent jewel (set into the frame — no vertical rail) + soft drop shadow.
 * opts: { corner, accent, shadow, alpha, image }
 */
export function drawHudPlaque(ctx, x, y, w, h, opts = {}) {
  const corner = opts.corner ?? Math.max(4, Math.min(10, h * 0.36));
  const name = opts.image || 'hud-plaque-9slice';
  const img = getHudImage(name);
  ctx.save();
  if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
  if (opts.shadow !== false) {
    const m = ctx.getTransform();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 6 * Math.abs(m.a || 1);
    ctx.shadowOffsetY = 2 * Math.abs(m.d || 1);
    // shadow caster: a dark body under the plaque
    ctx.fillStyle = 'rgba(6, 9, 16, 0.85)';
    ctx.fillRect(x + corner * 0.3, y + corner * 0.3, w - corner * 0.6, h - corner * 0.6);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }
  if (img) {
    drawNineSlice(ctx, img, x, y, w, h, HUD_SLICES[name] ?? 28, corner);
    if (opts.accent) _accentJewel(ctx, x + corner * 0.56, y + h / 2, Math.max(1.2, Math.min(corner * 0.24, h * 0.13)), opts.accent);
  } else {
    _brassFallback(ctx, x, y, w, h, corner * 0.42, opts.accent);
  }
  ctx.restore();
  return { ix: x + corner * 0.7, iy: y + corner * 0.55, iw: w - corner * 1.4, ih: h - corner * 1.1 };
}

export function clipHudText(ctx, text, maxW) {
  const s = String(text ?? '');
  if (!s || ctx.measureText(s).width <= maxW) return s;
  let lo = 0, hi = s.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (ctx.measureText(s.slice(0, mid) + '…').width <= maxW) lo = mid;
    else hi = mid - 1;
  }
  return lo > 0 ? s.slice(0, lo).trimEnd() + '…' : '…';
}

/** Glowing LED segment (rounded capsule) with glass highlight. */
function _led(ctx, x, y, w, h, color, lit, glowPx) {
  const r = Math.min(w, h) * 0.35;
  ctx.save();
  if (lit) {
    ctx.shadowColor = color;
    ctx.shadowBlur = glowPx;
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#fffbe8');
    g.addColorStop(0.35, color);
    g.addColorStop(1, color);
    ctx.fillStyle = g;
  } else {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#2a3346');
    g.addColorStop(1, '#0c111c');
    ctx.fillStyle = g;
  }
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = lit ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.08)';
  ctx.fillRect(x + w * 0.18, y + h * 0.12, w * 0.64, Math.max(0.4, h * 0.18));
  ctx.restore();
}

function _ledColor(i, segs) {
  const f = i / Math.max(1, segs - 1);
  return f >= 0.84 ? '#ff4d4d' : f >= 0.6 ? '#ffb020' : '#e8c060';
}

/** Brass-framed context gauge with real lit LED segments + glow. */
export function drawCtxGauge(ctx, x, y, w, h, pct, time = 0, opts = {}) {
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  const hot = p >= 82;
  const { ix, iy, iw, ih } = drawHudPlaque(ctx, x, y, w, h, { corner: opts.corner ?? Math.min(9, h * 0.36) });
  const scale = Math.abs(ctx.getTransform().a || 1);
  ctx.save();
  ctx.fillStyle = hot ? '#fca5a5' : '#f1d58f';
  ctx.font = `bold ${Math.max(4.5, ih * 0.36).toFixed(1)}px "JetBrains Mono", monospace`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`CTX ${p}% ${hot ? 'HIGH' : 'SYNC'}`, ix + 1, iy + ih * 0.38);
  const segs = opts.segments ?? 12;
  const filled = Math.round((p / 100) * segs);
  const gap = iw * 0.018;
  const sw = (iw - gap * (segs - 1)) / segs;
  const sh = ih * 0.36;
  const sy = iy + ih * 0.52;
  for (let i = 0; i < segs; i++) {
    const lit = i < filled;
    // the leading LED breathes, high-load LEDs strobe gently
    let col = _ledColor(i, segs);
    if (lit && i === filled - 1) {
      const a = 0.65 + 0.35 * Math.sin(time * 6.5);
      col = a > 0.8 ? '#fff3c4' : col;
    }
    _led(ctx, ix + i * (sw + gap), sy, sw, sh, col, lit, (hot && lit ? 7 : 4.5) * scale);
  }
  ctx.restore();
}

/**
 * Bottom live ticker: brass plaque + clipped scrolling text + blinking LIVE LED.
 */
export function drawHudTicker(ctx, x, y, w, h, text, time = 0, opts = {}) {
  const { ix, iy, iw, ih } = drawHudPlaque(ctx, x, y, w, h, { corner: opts.corner ?? Math.min(8, h * 0.45), accent: opts.accent });
  const scale = Math.abs(ctx.getTransform().a || 1);
  const liveW = Math.max(22, ih * 3.2);
  ctx.save();
  ctx.font = opts.font || `600 ${Math.max(4.5, ih * 0.62).toFixed(1)}px "JetBrains Mono", "Pretendard", sans-serif`;
  const tx = ix + (opts.accent ? 3 : 1);
  const avail = iw - liveW - (tx - ix) - 2;
  const baseY = iy + ih * 0.5;
  ctx.textBaseline = 'middle';
  ctx.beginPath();
  ctx.rect(tx, iy - 1, avail, ih + 2);
  ctx.clip();
  ctx.fillStyle = opts.color || '#e9eef7';
  const s = String(text ?? '');
  const tw = ctx.measureText(s).width;
  if (tw <= avail) {
    ctx.fillText(s, tx, baseY);
  } else {
    const span = tw + 40;
    const off = (time * (opts.speed ?? 22)) % span;
    ctx.fillText(s, tx - off, baseY);
    ctx.fillText(s, tx - off + span, baseY);
  }
  ctx.restore();
  // LIVE LED (smooth pulsing glowing amber dot — never turns into a stray dark rectangle dash!)
  ctx.save();
  const pulse = 0.65 + 0.35 * Math.sin(time * 5.2);
  const lx = ix + iw - liveW + 3, r = Math.max(1.8, ih * 0.2);
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = (3 + pulse * 4) * scale;
  ctx.fillStyle = pulse > 0.8 ? '#fef08a' : '#f59e0b';
  ctx.beginPath();
  ctx.arc(lx + r, baseY, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f1d58f';
  ctx.font = `bold ${Math.max(4, ih * 0.5).toFixed(1)}px "JetBrains Mono", monospace`;
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVE', lx + r * 2 + 2.5, baseY + 0.3);
  ctx.restore();
}

/**
 * Centre-anchored toast plaque. `life` 0..1 drives fade + pop.
 */
export function drawHudToast(ctx, cx, y, text, life = 1, opts = {}) {
  if (!text) return;
  const a = Math.max(0, Math.min(1, life * 3)); // fast fade-out at the tail
  const pop = 1 + Math.max(0, life - 0.85) * 0.6;
  const fontPx = opts.fontPx ?? 7;
  ctx.save();
  ctx.font = `bold ${fontPx}px "JetBrains Mono", "Pretendard", monospace`;
  const tw = Math.min(opts.maxW ?? 260, ctx.measureText(text).width);
  const h = opts.h ?? fontPx * 2.6;
  const w = tw + h * 1.6;
  ctx.translate(cx, y + h / 2);
  ctx.scale(pop, pop);
  ctx.globalAlpha *= a;
  const { ix, iw } = drawHudPlaque(ctx, -w / 2, -h / 2, w, h, { corner: opts.corner ?? Math.min(9, h * 0.42) });
  ctx.fillStyle = opts.color || '#fef3c7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clipHudText(ctx, text, iw - 2), ix + iw / 2, 0.4);
  ctx.restore();
}

/**
 * Compact chip (split-screen queue chips, roster pills…). Works in any space (pass dpr-scaled sizes).
 */
export function drawHudChip(ctx, x, y, w, h, text, opts = {}) {
  const { ix, iy, iw, ih } = drawHudPlaque(ctx, x, y, w, h, {
    corner: opts.corner ?? Math.min(h * 0.42, 12),
    accent: opts.accent,
    shadow: opts.shadow
  });
  if (text == null) return { ix, iy, iw, ih };
  ctx.save();
  ctx.font = opts.font || `700 ${Math.round(h * 0.4)}px "Pretendard", sans-serif`;
  ctx.fillStyle = opts.color || '#eef2f8';
  ctx.textBaseline = 'middle';
  ctx.textAlign = opts.align || 'left';
  const pad = opts.accent ? h * 0.22 : 0;
  const tx = opts.align === 'center' ? ix + iw / 2 : opts.align === 'right' ? ix + iw : ix + pad;
  ctx.fillText(clipHudText(ctx, text, iw - pad), tx, iy + ih / 2 + 0.5);
  ctx.restore();
  return { ix, iy, iw, ih };
}

/**
 * Full in-world mission HUD: top-left title plaque, top-right CTX gauge, bottom ticker.
 * Coordinates are in the mission's logical space (normally 448×272).
 * cfg: { title, sub, accent, ctxPct, ticker, time, emblem(ctx, x, y) }
 */
export function drawHudMissionBanner(ctx, w, h, cfg) {
  const time = cfg.time || 0;
  ctx.save();
  // Title plaque
  const bx = 6, by = 6, bw = Math.min(228, w * 0.52), bh = 32;
  const { ix, iy, iw, ih } = drawHudPlaque(ctx, bx, by, bw, bh, { corner: 10 });
  const textX = ix + 17;
  if (cfg.emblem) cfg.emblem(ctx, ix + 9, iy + ih / 2);
  ctx.fillStyle = '#fff4cf';
  ctx.font = '800 7.5px "Pretendard", "Malgun Gothic", sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(clipHudText(ctx, cfg.title, ix + iw - textX), textX, iy + ih * 0.46);
  ctx.fillStyle = '#cfd8e6';
  ctx.font = '600 6.6px "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText(clipHudText(ctx, cfg.sub, ix + iw - textX), textX, iy + ih * 0.95);

  // CTX gauge
  if (Number.isFinite(cfg.ctxPct)) drawCtxGauge(ctx, w - 126, 6, 120, 30, cfg.ctxPct, time, { corner: 9 });

  // Ticker
  drawHudTicker(ctx, 6, h - 25, w - 12, 19, cfg.ticker, time, { corner: 8 });
  ctx.restore();
}
