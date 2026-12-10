// ════════════════════════════════════════════════════════════════
// hd2dStage.js — HD-2D PBR diorama runtime
//
// Asset contract (rendered offline in Blender / UE):
//   /assets/hd2d/{missionKey}_bg.jpg    1280×768 lit PBR background (REQUIRED to enable HD-2D)
//   /assets/hd2d/{missionKey}_glow.png  same size, additive emissive layer (optional)
//   /assets/hd2d/{missionKey}_core.png  sprite sheet / overlay (optional)
//   /assets/chars/{provider}_{0..2}.png 256×320 RGBA lit diorama characters (optional)
//   /assets/hd2d/manifest.json          optional: { "scenes": { key: { ...overrides } } }
//                                       — limits probing to listed keys and lets the
//                                       renderer re-anchor FX (char/ring/vu/candles…) without code.
//
// All drawing happens in a 448×272 logical space (scaled to whatever w×h the caller
// passes); with the caller's DPR transform the 1280×768 plate resolves at native
// device resolution, so nothing is ever pixel-upscaled.
// ════════════════════════════════════════════════════════════════

const BASE_W = 448;
const BASE_H = 272;
const HD2D_DIR = '/assets/hd2d/';
const CHAR_DIR = '/assets/chars/';
const CHAR_FRAMES = 3;
const PROVIDERS = ['claude', 'codex', 'gemini', 'hermes'];

const PROVIDER_COLORS = {
  claude: '#e8875f',
  codex: '#34d399',
  gemini: '#60a5fa',
  hermes: '#c084fc'
};

// Per-scene defaults (normalized 0..1 coords over the plate). Manifest entries override these.
const SCENE_DEFAULTS = {
  magic_academy: {
    fx: 'candles',
    light: { x: 0.5, y: 0.18, color: '#ffb35c' },
    glow: { speed: 3.1, amp: 0.22, base: 0.78, flicker: 0.12 },
    char: { x: 0.5, y: 0.87, h: 0.42 },
    // flame tips measured on the Blender plate (hanging candles + wall sconces)
    candles: [[0.033, 0.022], [0.147, 0.088], [0.322, 0.008], [0.441, 0.048], [0.57, 0.008], [0.717, 0.072], [0.838, 0.012], [0.057, 0.3], [0.279, 0.3], [0.5, 0.3], [0.72, 0.3], [0.942, 0.3]]
  },
  skill_3d: {
    fx: 'holoForge',
    light: { x: 0.5, y: 0.3, color: '#5fd4ff' },
    glow: { speed: 1.6, amp: 0.3, base: 0.72, flicker: 0 },
    char: { x: 0.2, y: 0.9, h: 0.42 },
    ring: { x: 0.5, y: 0.56, rx: 0.2, ry: 0.07 }
  },
  audio_studio: {
    fx: 'vuBooth',
    light: { x: 0.5, y: 0.1, color: '#ff6a3d' },
    glow: { speed: 2.4, amp: 0.26, base: 0.74, flicker: 0 },
    char: { x: 0.12, y: 0.93, h: 0.42 },
    vu: { x: 0.23, y: 0.54, w: 0.54, h: 0.15 },
    onAir: { x: 0.405, y: 0.065, w: 0.19, h: 0.095 }
  },
  tower: { fx: 'ambient', light: { x: 0.5, y: 0.1, color: '#ffd59a' }, glow: { speed: 0.9, amp: 0.2, base: 0.8 }, char: { x: 0.5, y: 0.88, h: 0.34 } },
  higgs_cinema: { fx: 'projector', light: { x: 0.5, y: 0.12, color: '#bcd7ff' }, glow: { speed: 7.5, amp: 0.18, base: 0.8, flicker: 0.1 }, char: { x: 0.3, y: 0.9, h: 0.38 }, beam: { x: 0.5, y: 0.08, tx: 0.5, ty: 0.55 } },
  robot_factory: { fx: 'ambient', light: { x: 0.7, y: 0.15, color: '#ffa94d' }, glow: { speed: 1.2, amp: 0.25, base: 0.75 }, char: { x: 0.3, y: 0.88, h: 0.38 } },
  bug_arena: { fx: 'ambient', light: { x: 0.5, y: 0.3, color: '#ff4d6d' }, glow: { speed: 2.8, amp: 0.3, base: 0.7 }, char: { x: 0.25, y: 0.88, h: 0.40 } }
};
const GENERIC_DEFAULT = { fx: 'ambient', light: { x: 0.5, y: 0.2, color: '#ffe2a8' }, glow: { speed: 1.4, amp: 0.22, base: 0.78, flicker: 0 }, char: { x: 0.5, y: 0.88, h: 0.38 } };

// ── Loader state ──
const _scenes = new Map(); // key -> { bg, glow, core, tilt, status:'loading'|'ready'|'missing' }
const _chars = new Map();  // provider -> { frames: [img|null], rim: Map(color -> canvas[]) }
const _fx = new Map();     // key -> transient FX state (particles, ripples, node pulses)
let _manifest = null;      // null = not fetched yet; false = none
let _manifestPromise = null;

function _loadImage(src) {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') { resolve(null); return; }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function _fetchManifest() {
  if (_manifestPromise) return _manifestPromise;
  if (typeof fetch === 'undefined') { _manifest = false; _manifestPromise = Promise.resolve(false); return _manifestPromise; }
  _manifestPromise = fetch(`${HD2D_DIR}manifest.json`, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : false))
    .catch(() => false)
    .then((m) => { _manifest = m && typeof m === 'object' ? m : false; return _manifest; });
  return _manifestPromise;
}

function _sceneConfig(key) {
  const base = SCENE_DEFAULTS[key] || GENERIC_DEFAULT;
  const over = _manifest && _manifest.scenes && _manifest.scenes[key];
  if (!over || typeof over !== 'object') return base;
  const merged = { ...base };
  for (const [k, v] of Object.entries(over)) {
    merged[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])
      ? { ...base[k], ...v }
      : v;
  }
  return merged;
}

// Tilt-shift DOF layer: blurred plate whose alpha fades in toward the top & bottom edges
// (the signature HD-2D miniature look). Built once per scene, then just composited.
function _buildTiltShift(img) {
  if (typeof document === 'undefined') return null;
  try {
    const w = 640, h = 384;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (!('filter' in g)) return null;
    g.filter = 'blur(3px)';
    g.drawImage(img, -8, -8, w + 16, h + 16);
    g.filter = 'none';
    g.globalCompositeOperation = 'destination-in';
    const m = g.createLinearGradient(0, 0, 0, h);
    m.addColorStop(0, 'rgba(0,0,0,0.95)');
    m.addColorStop(0.26, 'rgba(0,0,0,0)');
    m.addColorStop(0.72, 'rgba(0,0,0,0)');
    m.addColorStop(1, 'rgba(0,0,0,0.85)');
    g.fillStyle = m;
    g.fillRect(0, 0, w, h);
    return c;
  } catch {
    return null;
  }
}

function _ensureScene(key) {
  let s = _scenes.get(key);
  if (s) return s;
  s = { bg: null, glow: null, core: null, tilt: null, status: 'loading' };
  _scenes.set(key, s);
  _fetchManifest().then((m) => {
    const listed = m && m.scenes ? Object.prototype.hasOwnProperty.call(m.scenes, key) : true;
    if (m && m.scenes && !listed && m.strict) { s.status = 'missing'; return; }
    // manifest may point a scene at another plate, e.g. { "skill_3d": { "bg": "ue5_forge_env.png" } }
    const over = m && m.scenes && m.scenes[key];
    const bgName = over && typeof over.bg === 'string' ? over.bg : `${key}_bg.jpg`;
    return _loadImage(`${HD2D_DIR}${bgName}`).then((bg) => {
      if (!bg) { s.status = 'missing'; return; }
      s.bg = bg;
      s.tilt = _buildTiltShift(bg);
      s.status = 'ready';
      _loadImage(`${HD2D_DIR}${key}_glow.png`).then((img) => { s.glow = img; });
      _loadImage(`${HD2D_DIR}${key}_core.png`).then((img) => { s.core = img; });
    });
  });
  return s;
}

function _ensureChar(provider) {
  let c = _chars.get(provider);
  if (c) return c;
  c = { frames: new Array(CHAR_FRAMES).fill(null), rim: new Map() };
  _chars.set(provider, c);
  _fetchManifest().then((m) => {
    if (m && m.chars === false) return;
    for (let i = 0; i < CHAR_FRAMES; i++) {
      _loadImage(`${CHAR_DIR}${provider}_${i}.png`).then((img) => { c.frames[i] = img; });
    }
  });
  return c;
}

/** Kick off loading for a list of mission keys (and all diorama characters). */
export function preloadHd2d(keys = Object.keys(SCENE_DEFAULTS)) {
  for (const k of keys) _ensureScene(k);
  for (const p of PROVIDERS) _ensureChar(p);
}

/** True once `{missionKey}_bg.jpg` has decoded. First call starts loading (async). */
export function hasHd2dAsset(missionKey) {
  if (!missionKey || missionKey === 'hq' || missionKey === 'iso_campus' || missionKey === 'micro_stage') return false;
  return _ensureScene(missionKey).status === 'ready';
}

/** Re-probe a scene (e.g. after Blender writes a new plate during a live session). */
export function invalidateHd2d(missionKey) {
  if (missionKey) _scenes.delete(missionKey); else _scenes.clear();
  _manifest = null; _manifestPromise = null;
}

// ── FX state ──
function _fxState(key) {
  let f = _fx.get(key);
  if (!f) {
    f = { motes: [], ripples: [], nodeBurst: new Array(6).fill(0), lastT: null, seed: Math.random() * 1000 };
    for (let i = 0; i < 46; i++) f.motes.push(_newMote(true));
    _fx.set(key, f);
  }
  return f;
}

function _newMote(randomY) {
  return {
    x: Math.random() * BASE_W,
    y: randomY ? Math.random() * BASE_H : BASE_H + 4,
    vx: (Math.random() - 0.5) * 3,
    vy: -(2 + Math.random() * 6),
    r: 0.35 + Math.random() * 0.9,
    ph: Math.random() * Math.PI * 2
  };
}

// cheap smooth 1D noise for candle flicker
function _noise(t) {
  return (Math.sin(t * 1.7) * 0.5 + Math.sin(t * 3.9 + 1.3) * 0.3 + Math.sin(t * 9.1 + 2.1) * 0.2);
}

function _hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function _rgba(hex, a) {
  const [r, g, b] = _hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function _glowBlob(ctx, x, y, r, color, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, _rgba(color, a));
  g.addColorStop(0.4, _rgba(color, a * 0.35));
  g.addColorStop(1, _rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function _drawCover(ctx, img, w, h, zoom = 1, panX = 0, panY = 0) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const s = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * s, dh = ih * s;
  ctx.drawImage(img, (w - dw) / 2 + panX, (h - dh) / 2 + panY, dw, dh);
}

// ── Scene-specific dynamic lighting ──
function _fxCandles(ctx, cfg, f, time) {
  const list = cfg.candles || [];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  list.forEach(([nx, ny], i) => {
    const bob = Math.sin(time * 1.3 + i * 1.7) * 2.2;
    const x = nx * BASE_W, y = ny * BASE_H + bob;
    const fl = 0.75 + 0.25 * _noise(time * 2.3 + i * 7.1);
    _glowBlob(ctx, x, y + 12, 54 * fl, '#ff9a3c', 0.26 * fl); // warm light pool on wall/frames
    _glowBlob(ctx, x, y, 14 * fl, '#ffd27a', 0.9 * fl);       // flame halo
    // flame core
    ctx.fillStyle = `rgba(255, 246, 210, ${0.85 * fl})`;
    ctx.beginPath();
    ctx.ellipse(x + _noise(time * 6 + i) * 0.5, y - 1, 1.1, 2.6 * fl, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function _fxHoloForge(ctx, cfg, f, time) {
  const r = cfg.ring;
  const cx = r.x * BASE_W, cy = r.y * BASE_H, rx = r.rx * BASE_W, ry = r.ry * BASE_H;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  _glowBlob(ctx, cx, cy, rx * 1.4, '#3fc8ff', 0.16 + 0.05 * Math.sin(time * 2));
  // two counter-rotating segmented rings
  for (let ring = 0; ring < 2; ring++) {
    const rr = ring ? 0.72 : 1;
    const segs = ring ? 18 : 28;
    const spin = time * (ring ? -0.9 : 0.6);
    ctx.lineWidth = ring ? 1.1 : 1.6;
    for (let i = 0; i < segs; i++) {
      const a0 = spin + (i / segs) * Math.PI * 2;
      const a1 = a0 + (Math.PI * 2 / segs) * 0.62;
      const front = Math.sin((a0 + a1) / 2) > 0; // lower half = nearer the camera
      ctx.strokeStyle = _rgba(ring ? '#9ae6ff' : '#3fc8ff', front ? 0.85 : 0.32);
      ctx.beginPath();
      ctx.ellipse(cx, cy - ring * ry * 0.9, rx * rr, ry * rr, 0, a0, a1);
      ctx.stroke();
    }
  }
  // six crystal nodes
  for (let i = 0; i < 6; i++) {
    const a = time * 0.35 + (i / 6) * Math.PI * 2;
    const nx = cx + Math.cos(a) * rx * 1.18;
    const ny = cy + Math.sin(a) * ry * 1.18 - 14 - Math.sin(time * 2 + i) * 2;
    const pulse = 0.55 + 0.45 * Math.sin(time * 3.2 + i * 1.05);
    const burst = f.nodeBurst[i];
    const col = i % 2 ? '#c084fc' : '#5fd4ff';
    _glowBlob(ctx, nx, ny, 9 + burst * 16, col, 0.35 * pulse + burst * 0.5);
    ctx.fillStyle = _rgba('#ffffff', 0.6 * pulse + burst * 0.4);
    ctx.beginPath();
    ctx.moveTo(nx, ny - 4); ctx.lineTo(nx + 2.2, ny); ctx.lineTo(nx, ny + 4); ctx.lineTo(nx - 2.2, ny);
    ctx.closePath(); ctx.fill();
    // energy tether to core
    ctx.strokeStyle = _rgba(col, 0.18 + burst * 0.5);
    ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(cx, cy - ry * 2.2); ctx.stroke();
  }
  // vertical scan beam
  const scan = (time * 0.5) % 1;
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(Math.max(0, scan - 0.08), 'rgba(95,212,255,0)');
  g.addColorStop(scan, 'rgba(160,235,255,0.22)');
  g.addColorStop(Math.min(1, scan + 0.08), 'rgba(95,212,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - rx, cy - ry * 6, rx * 2, ry * 7);
  ctx.restore();
}

function _fxVuBooth(ctx, cfg, f, time, agent) {
  const v = cfg.vu;
  const x0 = v.x * BASE_W, y0 = v.y * BASE_H, W = v.w * BASE_W, H = v.h * BASE_H;
  const bands = 16, gap = W * 0.012;
  const tw = (W - gap * (bands - 1)) / bands;
  const busy = agent && agent.phase && agent.phase !== 'idle' ? 1 : 0.55;
  ctx.save();
  for (let i = 0; i < bands; i++) {
    const x = x0 + i * (tw + gap);
    // glass tube body
    const tg = ctx.createLinearGradient(x, 0, x + tw, 0);
    tg.addColorStop(0, 'rgba(20, 26, 40, 0.55)');
    tg.addColorStop(0.5, 'rgba(70, 84, 110, 0.28)');
    tg.addColorStop(1, 'rgba(12, 16, 26, 0.6)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y0, tw, H, tw / 2); else ctx.rect(x, y0, tw, H);
    ctx.fill();
    // level (pseudo-spectrum: low bands heavier, beat on 2.1Hz)
    const beat = Math.pow(Math.max(0, Math.sin(time * Math.PI * 2.1)), 6);
    const lvl = Math.max(0.06, Math.min(1, busy * (
      0.42 + 0.3 * Math.sin(time * (3 + i * 0.7) + i * 1.3) * Math.sin(time * 1.1 + i)
      + beat * (1 - i / bands) * 0.45 + 0.12 * _noise(time * 5 + i * 3)
    )));
    const segN = 14;
    const sh = (H - 4) / segN;
    const lit = Math.round(lvl * segN);
    ctx.globalCompositeOperation = 'lighter';
    for (let s = 0; s < lit; s++) {
      const fr = s / segN;
      const col = fr > 0.82 ? '#ff3b3b' : fr > 0.6 ? '#ffb020' : '#46c8ff';
      const sy = y0 + H - 2 - (s + 1) * sh;
      ctx.fillStyle = _rgba(col, 0.85);
      ctx.fillRect(x + tw * 0.2, sy + sh * 0.15, tw * 0.6, sh * 0.7);
      if (s === lit - 1) _glowBlob(ctx, x + tw / 2, sy + sh / 2, tw * 1.6, col, 0.45);
    }
    ctx.globalCompositeOperation = 'source-over';
    // specular streak
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x + tw * 0.18, y0 + 2, tw * 0.12, H - 4);
  }
  // ON AIR sign glow
  const o = cfg.onAir;
  if (o) {
    const ox = o.x * BASE_W, oy = o.y * BASE_H, ow = o.w * BASE_W, oh = o.h * BASE_H;
    const on = 0.7 + 0.3 * Math.sin(time * 2.6);
    ctx.globalCompositeOperation = 'lighter';
    _glowBlob(ctx, ox + ow / 2, oy + oh / 2, ow * 0.9, '#ff3b3b', 0.35 * on);
    ctx.fillStyle = _rgba('#ff5a4a', 0.28 * on);
    ctx.fillRect(ox, oy, ow, oh);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(255, 236, 226, ${0.9 * on})`;
    ctx.font = `900 ${(oh * 0.62).toFixed(1)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ON AIR', ox + ow / 2, oy + oh / 2 + 0.5);
  }
  ctx.restore();
}

function _fxProjector(ctx, cfg, f, time) {
  const b = cfg.beam;
  if (!b) return;
  const x = b.x * BASE_W, y = b.y * BASE_H, tx = b.tx * BASE_W, ty = b.ty * BASE_H;
  const fl = 0.8 + 0.2 * _noise(time * 14);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(x, y, tx, ty);
  g.addColorStop(0, `rgba(210, 226, 255, ${0.34 * fl})`);
  g.addColorStop(1, 'rgba(210, 226, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 3, y); ctx.lineTo(tx - 120, ty); ctx.lineTo(tx + 120, ty); ctx.lineTo(x + 3, y);
  ctx.closePath(); ctx.fill();
  _glowBlob(ctx, x, y, 14, '#e3edff', 0.8 * fl);
  ctx.restore();
}

function _fxMotes(ctx, cfg, f, dt, time) {
  const lc = cfg.light.color;
  const lx = cfg.light.x * BASE_W, ly = cfg.light.y * BASE_H;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const m of f.motes) {
    m.x += (m.vx + Math.sin(time * 0.7 + m.ph) * 2) * dt;
    m.y += m.vy * dt;
    if (m.y < -4 || m.x < -4 || m.x > BASE_W + 4) Object.assign(m, _newMote(false));
    // motes sparkle more inside the key light's cone
    const d = Math.hypot(m.x - lx, (m.y - ly) * 1.4);
    const lit = Math.max(0.12, 1 - d / 220);
    const tw = 0.55 + 0.45 * Math.sin(time * 3 + m.ph);
    ctx.fillStyle = _rgba(lc, 0.55 * lit * tw);
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function _fxRipples(ctx, f, dt, color) {
  if (!f.ripples.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const r of f.ripples) {
    r.t += dt;
    const p = r.t / 1.1;
    for (let k = 0; k < 3; k++) {
      const pk = p - k * 0.12;
      if (pk <= 0 || pk >= 1) continue;
      ctx.strokeStyle = _rgba(color, (1 - pk) * 0.8);
      ctx.lineWidth = 1.6 * (1 - pk) + 0.3;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, 6 + pk * 70, (6 + pk * 70) * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    _glowBlob(ctx, r.x, r.y, 26 * (1 - p), color, 0.5 * (1 - p));
  }
  f.ripples = f.ripples.filter((r) => r.t < 1.1);
  ctx.restore();
}

// ── Characters ──
const _bounds = new WeakMap();
function _alphaBounds(img) {
  if (_bounds.has(img)) return _bounds.get(img);
  let res = null;
  try {
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let top = c.height, bottom = -1, left = c.width, right = -1;
      for (let y = 0; y < c.height; y++) {
        for (let x = 0; x < c.width; x++) {
          if (d[(y * c.width + x) * 4 + 3] > 24) {
            if (y < top) top = y;
            if (y > bottom) bottom = y;
            if (x < left) left = x;
            if (x > right) right = x;
          }
        }
      }
      if (bottom >= 0) res = { top, bottom, left, right };
    }
  } catch { res = null; }
  _bounds.set(img, res);
  return res;
}

function _rimSilhouettes(entry, color) {
  let set = entry.rim.get(color);
  if (set) return set;
  if (typeof document === 'undefined') return null;
  set = entry.frames.map((img) => {
    if (!img) return null;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  });
  // only cache once every frame resolved
  if (set.every(Boolean)) entry.rim.set(color, set);
  return set;
}

function _drawCharacter(ctx, cfg, agent, time, assets) {
  const provider = PROVIDERS.includes(agent?.provider) ? agent.provider : (agent?.provider || 'claude');
  const ch = cfg.char;
  const footX = ch.x * BASE_W, footY = ch.y * BASE_H;
  const lx = cfg.light.x * BASE_W, ly = cfg.light.y * BASE_H;
  const entry = _ensureChar(provider);
  const seq = [0, 1, 2, 1];
  const fi = seq[(((Math.floor(time * 2.4) || 0) % seq.length) + seq.length) % seq.length];
  const img = entry.frames[fi] || entry.frames[0];

  // contact shadow — stretched away from the key light
  const away = Math.max(-1, Math.min(1, (footX - lx) / 180));
  ctx.save();
  const sh = ctx.createRadialGradient(footX + away * 10, footY, 0, footX + away * 10, footY, 30);
  sh.addColorStop(0, 'rgba(0,0,0,0.55)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(footX + away * 10, footY, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (img) {
    const dh = ch.h * BASE_H;
    const dw = dh * (img.naturalWidth / img.naturalHeight);
    const bob = Math.sin(time * 2.4) * 0.6;
    // plant the lowest opaque row (the feet), not the PNG's padded bottom edge, on footY
    const b = _alphaBounds(img);
    const feetFrac = b ? (b.bottom + 1) / img.naturalHeight : 1;
    const midFrac = b ? (b.left + b.right + 1) / 2 / img.naturalWidth : 0.5;
    const dx = footX - dw * midFrac, dy = footY - dh * feetFrac + bob;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, dx, dy, dw, dh);
    // rim light: tinted silhouette nudged toward the light, additive
    const rim = _rimSilhouettes(entry, cfg.light.color);
    const rimImg = rim && rim[fi];
    if (rimImg) {
      const dirX = Math.sign(lx - footX) || 0;
      const dirY = ly < footY - dh * 0.5 ? -1 : 0;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.22;
      ctx.drawImage(rimImg, dx + dirX * 1.2, dy + dirY * 1.0, dw, dh);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    return;
  }

  // Fallback: legacy pixel sprite (crisp, nearest-neighbour)
  const sheets = assets?.characters?.[provider];
  const sprite = sheets?.length ? sheets[0] : null;
  const scale = 3;
  const dw = 16 * scale, dh = 32 * scale;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (sprite?.sheet) {
    const col = 1 + (Math.floor(time * 4) % 2);
    ctx.drawImage(sprite.sheet, col * 16, 0, 16, 32, Math.round(footX - dw / 2), Math.round(footY - dh), dw, dh);
  } else {
    ctx.fillStyle = PROVIDER_COLORS[provider] || '#e8c47a';
    ctx.fillRect(Math.round(footX - 10), Math.round(footY - 54), 20, 50);
  }
  ctx.restore();
}

/**
 * Render the HD-2D diorama. Returns false (and draws nothing) when the plate is not ready,
 * so callers can fall back to the pixel world.
 */
export function renderHd2dStage(ctx, w, h, missionKey, time, assets, agent) {
  const scene = _ensureScene(missionKey);
  if (scene.status !== 'ready' || !scene.bg) return false;
  const cfg = _sceneConfig(missionKey);
  const f = _fxState(missionKey);
  const dt = f.lastT == null ? 0.016 : Math.max(0, Math.min(0.1, time - f.lastT));
  f.lastT = time;
  for (let i = 0; i < 6; i++) f.nodeBurst[i] = Math.max(0, f.nodeBurst[i] - dt * 1.4);

  ctx.save();
  ctx.scale(w / BASE_W, h / BASE_H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1) plate with a slow "breathing" dolly (HD-2D camera life)
  const zoom = 1.012 + Math.sin(time * 0.21) * 0.006;
  const panX = Math.sin(time * 0.13) * 1.6;
  _drawCover(ctx, scene.bg, BASE_W, BASE_H, zoom, panX, 0);

  // 2) additive emissive layer, breathing on a sine + optional flicker
  if (scene.glow) {
    const gcfg = cfg.glow || GENERIC_DEFAULT.glow;
    const a = Math.max(0, Math.min(1,
      (gcfg.base ?? 0.78) + (gcfg.amp ?? 0.2) * Math.sin(time * (gcfg.speed ?? 1.4)) + (gcfg.flicker ?? 0) * _noise(time * 9)));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    _drawCover(ctx, scene.glow, BASE_W, BASE_H, zoom, panX, 0);
    ctx.restore();
  }

  // 3) scene-specific real-time lights
  switch (cfg.fx) {
    case 'candles': _fxCandles(ctx, cfg, f, time); break;
    case 'holoForge': _fxHoloForge(ctx, cfg, f, time); break;
    case 'vuBooth': _fxVuBooth(ctx, cfg, f, time, agent); break;
    case 'projector': _fxProjector(ctx, cfg, f, time); break;
    default: {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      _glowBlob(ctx, cfg.light.x * BASE_W, cfg.light.y * BASE_H, 120, cfg.light.color, 0.08 + 0.04 * Math.sin(time * 1.3));
      ctx.restore();
    }
  }

  // 4) character, grounded & rim-lit
  if (cfg.char && cfg.char.show !== false) _drawCharacter(ctx, cfg, agent, time, assets);

  // 5) volumetric dust motes + click ripples
  _fxMotes(ctx, cfg, f, dt, time);
  _fxRipples(ctx, f, dt, cfg.light.color);

  // 6) tilt-shift DOF + grade (vignette)
  if (scene.tilt) ctx.drawImage(scene.tilt, -2, -2, BASE_W + 4, BASE_H + 4);
  const vg = ctx.createRadialGradient(BASE_W / 2, BASE_H * 0.52, BASE_H * 0.35, BASE_W / 2, BASE_H * 0.52, BASE_W * 0.66);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(2,4,10,0.5)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, BASE_W, BASE_H);

  ctx.restore();
  return true;
}

/**
 * Click inside an HD-2D world (x, y in 448×272 logical space).
 * Returns { toast, sound, gp } or null when the scene isn't HD-2D.
 */
export function interactHd2d(missionKey, x, y) {
  if (!hasHd2dAsset(missionKey)) return null;
  const f = _fxState(missionKey);
  f.ripples.push({ x, y, t: 0 });
  if (f.ripples.length > 6) f.ripples.shift();
  const cfg = _sceneConfig(missionKey);
  if (cfg.fx === 'holoForge') {
    for (let i = 0; i < 6; i++) f.nodeBurst[i] = 1 - i * 0.08;
    return { toast: '🧊 크리스털 노드 공명! 홀로그램 메쉬 재구성', sound: 'magic', gp: 20 };
  }
  if (cfg.fx === 'candles') return { toast: '🕯️ 촛불이 일렁입니다 — 루모스 리팩토로!', sound: 'magic', gp: 15 };
  if (cfg.fx === 'vuBooth') return { toast: '🎚️ 16밴드 VU 피크 — 마스터링 체크!', sound: 'coffee', gp: 15 };
  if (cfg.fx === 'projector') return { toast: '🎞️ 영사기 릴 교체!', sound: 'jackpot', gp: 15 };
  return { toast: '✨ HD-2D 디오라마 상호작용!', sound: 'magic', gp: 10 };
}
