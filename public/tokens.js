// ════════════════════════════════════════════════════════════════════════
// FOUNDRY GOD — Design Tokens (SINGLE SOURCE OF TRUTH)
//
//   • CSS:    `node tools/build-tokens.mjs` regenerates public/tokens.css
//             (custom properties `--fg-*`). Never hand-edit tokens.css.
//   • Canvas: `import { TOKENS, tok } from './tokens.js'` — same values.
//   • Guide:  docs/design-tokens.md (tables, swatches, component examples).
//
// Rules: no hard-coded hex anywhere in new UI code — reference a token.
// Motion is authored in FRAMES @ 60 fps so ad edits land on frame boundaries.
// ════════════════════════════════════════════════════════════════════════

export const FPS = 60;
const f = (frames) => Math.round((frames / FPS) * 1000); // frames → ms

export const TOKENS = {
  color: {
    // ── Base & surfaces (warm-lit midnight indigo; lifted from the old murky navy) ──
    base:       '#0E1324',
    surface1:   '#161E36',
    surface2:   '#1F2A4A',
    surface3:   '#2A3862',
    scrim:      'rgba(8, 11, 24, 0.72)',

    // ── Brass metal gradient stops (top-lit, 5 stops + edge) ──
    brassHi:    '#FFF3C4',
    brass1:     '#F6D27A',
    brass2:     '#D9A441',
    brass3:     '#A8722A',
    brassLo:    '#6B4515',
    brassEdge:  '#2E1C07',

    // ── Enamel (button face) & jewel ──
    enamelHi:   '#3B4C86',
    enamel:     '#253262',
    enamelLo:   '#151C3E',
    jewelCore:  '#FFFFFF',

    // ── Agents (high saturation key colours) ──
    claude:     '#FF7A3D',
    claudeDeep: '#C2410C',
    codex:      '#14E3A4',
    codexDeep:  '#047857',
    gemini:     '#7B6CFF',
    geminiDeep: '#4338CA',
    geminiAlt:  '#4F9BFF', // blue end of the Gemini blue→violet gradient
    hermes:     '#3B82F6',

    // ── Status (🔥 working / ✨ clear / ❄️ idle / ⚠️ error) ──
    working:    '#FF6A2B',
    workingHot: '#FFC14D',
    clear:      '#FFD54A',
    clearHi:    '#FFF6C9',
    idle:       '#7FD8FF',
    idleDeep:   '#2B7FB8',
    error:      '#FF3B5C',
    errorDeep:  '#9F1239',

    // ── Text ──
    textHi:     '#FFF8E7',
    text:       '#E9EDF7',
    textMuted:  '#A3AECB',
    textDim:    '#6D7899',
    textOnBrass:'#2A1A05',

    // ── Light ──
    keyLight:   '#FFE9C2',
    rimCool:    '#9ED8FF',
    rimWarm:    '#FFC98A',
    shadowInk:  'rgba(4, 6, 16, 0.55)'
  },

  // Day is the DEFAULT preset (bright / lively); night is opt-in.
  lighting: {
    day:   { skyTop: '#6FC3FF', skyMid: '#B9E4FF', skyLow: '#FFE2B0', key: '#FFF1D2', ambient: '#9DB6E6', keyIntensity: 1.0, fog: 'rgba(255, 236, 205, 0.16)', godRay: 'rgba(255, 238, 190, 0.22)' },
    dusk:  { skyTop: '#3C4FA8', skyMid: '#B46FB0', skyLow: '#FFB77A', key: '#FFC98A', ambient: '#6E6FAE', keyIntensity: 0.85, fog: 'rgba(255, 190, 150, 0.14)', godRay: 'rgba(255, 200, 150, 0.18)' },
    night: { skyTop: '#0B1030', skyMid: '#1A2356', skyLow: '#3A2E6E', key: '#BFD4FF', ambient: '#3A4680', keyIntensity: 0.6, fog: 'rgba(140, 160, 255, 0.10)', godRay: 'rgba(160, 190, 255, 0.12)' }
  },

  // Elevation 0..4 — drop shadow, top highlight, bottom bevel, extrude (px of "thickness").
  elevation: {
    0: { shadow: 'none',                                                         highlight: 'rgba(255,255,255,0.00)', bevel: 'rgba(0,0,0,0.00)', extrude: 0 },
    1: { shadow: '0 1px 0 rgba(4,6,16,0.55), 0 2px 4px rgba(4,6,16,0.35)',      highlight: 'rgba(255,255,255,0.18)', bevel: 'rgba(0,0,0,0.30)', extrude: 1 },
    2: { shadow: '0 2px 0 rgba(4,6,16,0.60), 0 4px 10px rgba(4,6,16,0.42)',     highlight: 'rgba(255,255,255,0.26)', bevel: 'rgba(0,0,0,0.36)', extrude: 2 },
    3: { shadow: '0 3px 0 rgba(4,6,16,0.62), 0 8px 18px rgba(4,6,16,0.48)',     highlight: 'rgba(255,255,255,0.32)', bevel: 'rgba(0,0,0,0.42)', extrude: 3 },
    4: { shadow: '0 4px 0 rgba(4,6,16,0.65), 0 16px 36px rgba(4,6,16,0.55)',    highlight: 'rgba(255,255,255,0.38)', bevel: 'rgba(0,0,0,0.48)', extrude: 4 }
  },
  glow: { 0: 0, 1: 6, 2: 12, 3: 22, 4: 36 }, // blur radius px (alpha 0.55)

  // All faces are self-hosted (public/assets/fonts) under SIL OFL 1.1 — license texts in public/assets/fonts/OFL-*.txt.
  // Galmuri11 and Pretendard both cover all 11,172 modern Hangul syllables (zero tofu).
  font: {
    display: '"Press Start 2P", "Galmuri11", "Pretendard", monospace',
    pixel:   '"Galmuri11", "Pretendard", monospace',
    mono:    '"JetBrains Mono", "Pretendard", monospace',
    body:    '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
  },
  // Display (pixel) sizes are multiples of 8 → integer glyph scale. Body is a 1.2-ish ramp.
  fontSize: { px8: 8, px16: 16, px24: 24, xs: 10, sm: 11, md: 12, lg: 14, xl: 16, xxl: 20, h2: 24, h1: 32 },
  fontWeight: { regular: 500, bold: 700, heavy: 800, black: 900 },
  // Type roles: size(px) / leading(unitless) / tracking(em) / weight / face. Pixel roles stay on Galmuri's 12px grid.
  type: {
    hero:    { size: 24, leading: 1.2,  tracking: 0,      weight: 700, face: 'pixel' },
    display: { size: 12, leading: 1.34, tracking: 0.02,   weight: 700, face: 'pixel' },
    title:   { size: 14, leading: 1.3,  tracking: -0.015, weight: 800, face: 'body' },
    body:    { size: 13, leading: 1.5,  tracking: -0.01,  weight: 500, face: 'body' },
    label:   { size: 11, leading: 1.35, tracking: -0.005, weight: 700, face: 'body' },
    caption: { size: 10, leading: 1.4,  tracking: 0.01,   weight: 600, face: 'body' },
    numeric: { size: 12, leading: 1.2,  tracking: 0,      weight: 700, face: 'mono' }
  },

  space: { 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48 },
  radius: { 0: 0, 1: 4, 2: 6, 3: 10, 4: 14, pill: 999 },

  // Button sizes (desktop). Coarse pointers lift S/M to the 44px touch minimum (see tokens.css).
  button: {
    s: { h: 32, padX: 10, font: 11, icon: 16, gap: 6, radius: 6 },
    m: { h: 40, padX: 14, font: 12, icon: 16, gap: 8, radius: 8 },
    l: { h: 48, padX: 20, font: 14, icon: 32, gap: 10, radius: 10 },
    touchMin: 44,
    rim: 3   // brass rim thickness (never 1px)
  },
  icon: { grid: 16, s: 16, l: 32 }, // pixel icons are 16×16 bitmaps, shown only at 1× or 2×

  // 9-slice source insets (px in the source PNG) and destination corners (CSS px).
  nineSlice: {
    'hud-plaque-9slice': { slice: 28, dst: 10 },
    'btn-9slice-idle':   { slice: 28, dst: 7 },
    'btn-9slice-active': { slice: 28, dst: 7 },
    'stat-tile-9slice':  { slice: 24, dst: 6 },
    'card-chassis':      { slice: 32, dst: 10 },
    'tray-frame':        { slice: 36, dst: 14 }
  },

  // Motion — frames @60fps (ms derived). Ad edits cut on these boundaries.
  motion: {
    frames: { instant: 2, press: 4, fast: 6, hover: 9, base: 12, slow: 24, wipe: 30, cinematic: 48, exit: 108 },
    ms:     { instant: f(2), press: f(4), fast: f(6), hover: f(9), base: f(12), slow: f(24), wipe: f(30), cinematic: f(48), exit: f(108) },
    ease: {
      out:     'cubic-bezier(0.22, 1, 0.36, 1)',
      inOut:   'cubic-bezier(0.65, 0, 0.35, 1)',
      spring:  'cubic-bezier(0.34, 1.56, 0.64, 1)', // overshoot ~10%
      press:   'cubic-bezier(0.3, 0, 0.6, 1)'
    }
  },

  z: { stage: 1, hud: 20, dock: 40, tray: 65, modal: 80, toast: 90 }
};

/** Canvas helpers — same names as CSS vars without the prefix. */
export const C = TOKENS.color;
export const PROVIDER_TOKENS = {
  claude: { key: C.claude, deep: C.claudeDeep },
  codex:  { key: C.codex,  deep: C.codexDeep },
  gemini: { key: C.gemini, deep: C.geminiDeep, alt: C.geminiAlt },
  hermes: { key: C.hermes, deep: C.geminiDeep }
};
export const providerColor = (p) => (PROVIDER_TOKENS[p] || PROVIDER_TOKENS.gemini).key;

/** Cubic-bezier easing usable on canvas (matches the CSS curves). */
export function bezier(p1x, p1y, p2x, p2y) {
  const cx = 3 * p1x, bx = 3 * (p2x - p1x) - cx, ax = 1 - cx - bx;
  const cy = 3 * p1y, by = 3 * (p2y - p1y) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  return (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) { const d = sx(t) - x; const dx = (3 * ax * t + 2 * bx) * t + cx; if (Math.abs(d) < 1e-5 || !dx) break; t -= d / dx; }
    return sy(Math.min(1, Math.max(0, t)));
  };
}
export const EASE = {
  out: bezier(0.22, 1, 0.36, 1),
  inOut: bezier(0.65, 0, 0.35, 1),
  spring: bezier(0.34, 1.56, 0.64, 1)
};

// ── CSS generation (used by tools/build-tokens.mjs) ──
const kebab = (s) => String(s).replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
export function tokensToCss(T = TOKENS) {
  const L = [];
  const v = (name, val) => L.push(`  --fg-${name}: ${val};`);
  for (const [k, val] of Object.entries(T.color)) v(`c-${kebab(k)}`, val);
  for (const [preset, o] of Object.entries(T.lighting)) for (const [k, val] of Object.entries(o)) v(`light-${preset}-${kebab(k)}`, val);
  for (const [k, o] of Object.entries(T.elevation)) { v(`elev-${k}-shadow`, o.shadow); v(`elev-${k}-highlight`, o.highlight); v(`elev-${k}-bevel`, o.bevel); v(`elev-${k}-extrude`, `${o.extrude}px`); }
  for (const [k, val] of Object.entries(T.glow)) v(`glow-${k}`, `${val}px`);
  for (const [k, val] of Object.entries(T.font)) v(`font-${k}`, val);
  for (const [k, val] of Object.entries(T.fontSize)) v(`fs-${kebab(k)}`, `${val}px`);
  for (const [k, val] of Object.entries(T.fontWeight)) v(`fw-${k}`, val);
  for (const [k, t] of Object.entries(T.type || {})) {
    v(`type-${k}-size`, `${t.size}px`); v(`type-${k}-leading`, t.leading); v(`type-${k}-tracking`, `${t.tracking}em`);
    v(`type-${k}-weight`, t.weight); v(`type-${k}-face`, `var(--fg-font-${t.face})`);
  }
  for (const [k, val] of Object.entries(T.space)) v(`space-${k}`, `${val}px`);
  for (const [k, val] of Object.entries(T.radius)) v(`radius-${k}`, `${val}px`);
  for (const sz of ['s', 'm', 'l']) for (const [k, val] of Object.entries(T.button[sz])) v(`btn-${sz}-${kebab(k)}`, `${val}px`);
  v('btn-touch-min', `${T.button.touchMin}px`); v('btn-rim', `${T.button.rim}px`);
  v('icon-s', `${T.icon.s}px`); v('icon-l', `${T.icon.l}px`);
  for (const [k, val] of Object.entries(T.motion.ms)) v(`dur-${k}`, `${val}ms`);
  for (const [k, val] of Object.entries(T.motion.ease)) v(`ease-${kebab(k)}`, val);
  for (const [k, val] of Object.entries(T.z)) v(`z-${k}`, val);
  // Composite brass gradients (top-lit) — referenced by every metal surface.
  L.push('  --fg-brass-grad: linear-gradient(180deg, var(--fg-c-brass-hi) 0%, var(--fg-c-brass1) 22%, var(--fg-c-brass2) 52%, var(--fg-c-brass3) 80%, var(--fg-c-brass-lo) 100%);');
  L.push('  --fg-brass-grad-pressed: linear-gradient(180deg, var(--fg-c-brass-lo) 0%, var(--fg-c-brass3) 24%, var(--fg-c-brass2) 60%, var(--fg-c-brass1) 100%);');
  L.push('  --fg-enamel-grad: linear-gradient(180deg, var(--fg-c-enamel-hi) 0%, var(--fg-c-enamel) 46%, var(--fg-c-enamel-lo) 100%);');
  L.push('  --fg-enamel-grad-pressed: linear-gradient(180deg, var(--fg-c-enamel-lo) 0%, var(--fg-c-enamel) 60%, var(--fg-c-enamel-hi) 100%);');
  return `/* AUTO-GENERATED by tools/build-tokens.mjs from public/tokens.js — DO NOT EDIT BY HAND. */\n:root {\n${L.join('\n')}\n}\n@media (pointer: coarse) {\n  :root {\n    --fg-btn-s-h: ${T.button.touchMin}px;\n    --fg-btn-m-h: ${T.button.touchMin}px;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  :root {\n${Object.keys(T.motion.ms).map((k) => `    --fg-dur-${k}: 0ms;`).join('\n')}\n  }\n}\n`;
}
