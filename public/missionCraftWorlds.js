// ════════════════════════════════════════════════════════════════
// missionCraftWorlds.js — hand-pixel rebuilds of the weakest missions.js worlds
//   magic_academy · higgs_cinema · memory_vault · tool_armory · skill_3d · audio_studio · tesla
//
// Every world paints into ONE native 448×272 pixel buffer (static plates baked once), then the
// buffer is upscaled with smoothing OFF → identical pixel grain to the archipelago / micro-scenes
// at any stage size. Text + 9-slice plaques are drawn afterwards at full device resolution so
// Hangul stays razor sharp (Pretendard → Malgun Gothic fallback, zero tofu).
// Zero strokeRect / stroke() outlines anywhere in this file.
// ════════════════════════════════════════════════════════════════

import {
  KO, font, hash, h2, shade, rgba, mix, cachedLayer, scratch, px, ditherGradient, bevelBox,
  ringFrame, glow, pixLine, pixRing, bitmap, shadowText, plaqueLabel, stoneBricks, woodPlanks,
  steelPlates, rivet, gothicRow, fillGothic, crate, drawPolyhedron, SKILL_ICONS, drawHudPlaque
} from './missionPixelKit.js';

export const W = 448, H = 272;
/** Finite, non-negative clock (callers may pass offset / negative / NaN time). */
const T = (t) => (Number.isFinite(t) ? Math.abs(t) : 0);
/** NaN-safe, always-positive frame index. */
const fi = (v, m) => { const n = Math.floor(v) || 0; return ((n % m) + m) % m; };

/** Paint `pixel(g)` into the shared native buffer, upscale it, then run `hi(ctx)` in 448×272 space. */
function stage(ctx, w, h, pixel, hi) {
  const s = scratch('craft-world', W, H);
  if (!s) { // no canvas factory (SSR) → paint direct
    ctx.save(); ctx.scale(w / W, h / H); pixel(ctx); if (hi) hi(ctx); ctx.restore();
    return;
  }
  pixel(s.g);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s.c, 0, 0, w, h);
  ctx.scale(w / W, h / H);
  if (hi) hi(ctx);
  ctx.restore();
}
const layer = (g, key, paint) => {
  const l = cachedLayer(key, W, H, paint);
  if (l) g.drawImage(l, 0, 0); else paint(g, W, H);
};
/** Darkening band overlay in N hard steps (pixel-art vignette). */
function bandShade(g, x, y, w, h, hex, a0, a1, steps = 6) {
  const bh = h / steps;
  for (let i = 0; i < steps; i++) {
    g.fillStyle = rgba(hex, a0 + ((a1 - a0) * i) / (steps - 1));
    g.fillRect(x, Math.round(y + i * bh), w, Math.ceil(bh));
  }
}

// ════════════════════════════════════════════════════════════════
// 🪄 MAGIC ACADEMY — stone great hall, gilded portraits, gothic moon windows
// ════════════════════════════════════════════════════════════════
const MA_FLOOR = 198;
const MA_WIN = [
  { x: 12, y: 50, w: 38, h: 106, moon: false },
  { x: 190, y: 42, w: 68, h: 122, moon: true },
  { x: 398, y: 50, w: 38, h: 106, moon: false }
];
const MA_PORTRAITS = [
  { x: 64, y: 66, w: 52, h: 66, kind: 'wizard' },
  { x: 124, y: 66, w: 52, h: 66, kind: 'stars' },
  { x: 272, y: 66, w: 52, h: 66, kind: 'flame' },
  { x: 332, y: 66, w: 52, h: 66, kind: 'castle' }
];

function paintGothicWindow(g, win) {
  const { x, y, w, h } = win;
  fillGothic(g, x - 5, y - 5, w + 10, h + 8, '#6E6690');
  fillGothic(g, x - 4, y - 4, w + 8, h + 6, '#57507A');
  fillGothic(g, x - 2, y - 2, w + 4, h + 3, '#221C33');
  // night glass
  for (let yy = y; yy < y + h; yy++) {
    const r = gothicRow(x, y, w, h, yy);
    if (!r) continue;
    const t = (yy - y) / h;
    g.fillStyle = mix('#22357E', '#0C1338', t);
    g.fillRect(Math.round(r[0]), yy, Math.round(r[1]) - Math.round(r[0]), 1);
  }
  // stars
  for (let i = 0; i < w * h * 0.012; i++) {
    const sx = x + Math.floor(h2(i, x, 3) * w), sy = y + Math.floor(h2(x, i, 5) * h * 0.7);
    const r = gothicRow(x, y, w, h, sy);
    if (r && sx > r[0] && sx < r[1]) px(g, sx, sy, 1, 1, h2(i, 1, 9) > 0.7 ? '#FFFFFF' : '#9FB4FF');
  }
  if (win.moon) {
    const mx = x + Math.round(w * 0.66), my = y + Math.round(h * 0.3), mr = 9;
    for (let r2 = mr + 6; r2 > mr; r2 -= 2) {
      g.fillStyle = rgba('#C8D6FF', 0.07);
      g.beginPath(); g.arc(mx, my, r2, 0, Math.PI * 2); g.fill();
    }
    for (let dy = -mr; dy <= mr; dy++) {
      const s = Math.round(Math.sqrt(mr * mr - dy * dy));
      px(g, mx - s, my + dy, s * 2, 1, '#F2EFDC');
      px(g, mx + s - 3, my + dy, 3, 1, '#D7D1B6');
    }
    bitmap(g, mx - 5, my - 4, ['..cc......', '.cc...c...', '......cc..', '...c......', '..ccc...c.', '...c...cc.'], { c: '#CFC8AA' });
  }
  // leaded diamond cames + jewel panes in the lower third
  for (let yy = y; yy < y + h; yy++) {
    const r = gothicRow(x, y, w, h, yy);
    if (!r) continue;
    for (let xx = Math.ceil(r[0]); xx < r[1]; xx++) {
      const a = (xx - x) + (yy - y), b = (xx - x) - (yy - y) + 400;
      if (a % 9 === 0 || b % 9 === 0) px(g, xx, yy, 1, 1, 'rgba(6,8,20,0.78)');
      else if (yy > y + h * 0.7) {
        const cell = Math.floor(a / 9) * 31 + Math.floor(b / 9);
        const n = hash(cell + x);
        if (n > 0.55) px(g, xx, yy, 1, 1, rgba(['#B91C1C', '#1D4ED8', '#CA8A04', '#15803D'][Math.floor(n * 40) % 4], 0.55));
      }
    }
  }
  // mullion + transom
  const mx = x + Math.floor(w / 2) - 1;
  px(g, mx, y + 6, 3, h - 6, '#4A4368'); px(g, mx, y + 6, 1, h - 6, '#7A72A0');
  const ty = Math.round(y + w * 0.866);
  px(g, x, ty, w, 2, '#4A4368'); px(g, x, ty, w, 1, '#7A72A0');
  // sill
  bevelBox(g, x - 7, y + h, w + 14, 6, '#6E6690');
  px(g, x - 7, y + h + 6, w + 14, 2, 'rgba(0,0,0,0.45)');
}

function paintPortraitContent(g, x, y, w, h, kind) {
  if (kind === 'wizard') {
    ditherGradient(g, x, y, w, h, [[0, '#24463A'], [1, '#0D1C16']]);
    const cx = x + Math.floor(w / 2);
    // robe shoulders
    for (let i = 0; i < 16; i++) px(g, cx - 6 - i, y + h - 16 + i, 12 + i * 2, 1, i < 2 ? '#7C4DD8' : '#5B2FB0');
    px(g, cx - 1, y + h - 16, 2, 16, '#E8C25A');
    // face
    px(g, cx - 5, y + 17, 10, 11, '#E9B98F'); px(g, cx + 3, y + 17, 2, 11, '#C98F68');
    px(g, cx - 3, y + 20, 2, 1, '#1B1B1B'); px(g, cx + 1, y + 20, 2, 1, '#1B1B1B');
    px(g, cx - 4, y + 19, 3, 1, '#F1F1F1'); px(g, cx + 1, y + 19, 3, 1, '#F1F1F1');
    px(g, cx, y + 22, 1, 2, '#C98F68');
    // beard
    for (let i = 0; i < 14; i++) px(g, cx - 6 + Math.floor(i / 3), y + 24 + i, 12 - Math.floor(i / 3) * 2, 1, i % 4 === 0 ? '#D8D8E0' : '#F4F4F8');
    // hat
    for (let i = 0; i < 16; i++) px(g, cx - 1 - Math.floor(i / 2) + (i < 4 ? 2 : 0), y + 1 + i, 2 + i, 1, '#3B1E8A');
    px(g, cx - 10, y + 16, 20, 2, '#2A1466'); px(g, cx - 10, y + 16, 20, 1, '#5B3DBA');
    px(g, cx + 1, y + 8, 2, 2, '#FACC15'); px(g, cx + 2, y + 7, 1, 1, '#FFF7C2');
  } else if (kind === 'stars') {
    ditherGradient(g, x, y, w, h, [[0, '#0A1030'], [0.6, '#1A1450'], [1, '#2B1450']]);
    for (let i = 0; i < 40; i++) px(g, x + h2(i, 2, 4) * w, y + h2(4, i, 2) * h, 1, 1, h2(i, i, 1) > 0.6 ? '#C7D2FE' : '#6366F1');
    for (let i = 0; i < 90; i++) { // nebula dither
      const a = h2(i, 7, 7) * Math.PI * 2, r = h2(7, i, 3) * 12;
      px(g, x + w * 0.55 + Math.cos(a) * r * 1.4, y + h * 0.62 + Math.sin(a) * r * 0.8, 1, 1, rgba('#C084FC', 0.45));
    }
    const pts = [[0.2, 0.2], [0.38, 0.3], [0.52, 0.22], [0.7, 0.36], [0.62, 0.55], [0.8, 0.7], [0.36, 0.62]];
    const P = pts.map(([u, v]) => [x + u * w, y + v * h]);
    for (let i = 0; i < P.length - 1; i++) pixLine(g, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], rgba('#93C5FD', 0.55));
    for (const [sx, sy] of P) { px(g, sx - 1, sy - 1, 3, 3, '#FDE68A'); px(g, sx, sy, 1, 1, '#FFFFFF'); }
  } else if (kind === 'flame') {
    ditherGradient(g, x, y, w, h, [[0, '#3A0A10'], [1, '#160407']]);
    const cx = x + Math.floor(w / 2);
    for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (i - 5.5) * 0.24; pixLine(g, cx, y + 26, cx + Math.cos(a) * 22, y + 26 + Math.sin(a) * 22, rgba('#FBBF24', 0.22)); }
    bitmap(g, cx - 8, y + h - 22, [
      'kkkkkkkkkkkkkkkk',
      '.kgggggGGGGggggk',
      '.kgGGGGGGGGGGggk',
      '..kgGGGGGGGGgk..',
      '...kggGGGGggk...',
      '....kkgGGgkk....',
      '......kGgk......',
      '......kGgk......',
      '.....kgGGgk.....',
      '...kkgGGGGgkk...',
      '..kgggggggggggk.',
      '..kkkkkkkkkkkkk.'
    ], { k: '#4A2C06', g: '#B7791F', G: '#F6D365' });
    const fl = [
      '.....y.....', '....yy.....', '....yoy....', '...yooy....', '...yoooy...', '..yoowooy..',
      '..yowwwoy..', '.yoowwwooy.', '.yowwwwwoy.', '..yowwwoy..', '...yoooy...'
    ];
    bitmap(g, cx - 5, y + h - 34, fl, { y: '#F97316', o: '#FBBF24', w: '#FFF7D6' });
  } else { // castle
    ditherGradient(g, x, y, w, h, [[0, '#13224F'], [0.7, '#2E2F6B'], [1, '#432B5C']]);
    px(g, x + w - 12, y + 6, 6, 6, '#F4F0D6'); px(g, x + w - 10, y + 7, 2, 2, '#D6CFAF');
    for (let xx = 0; xx < w; xx++) { // hills
      const hh = 8 + Math.round(Math.sin(xx * 0.18) * 3 + Math.sin(xx * 0.07) * 4);
      px(g, x + xx, y + h - hh, 1, hh, '#121A2E');
    }
    const cx = x + 8;
    px(g, cx, y + 26, 22, 22, '#0B1020');
    for (const [tx, th] of [[0, 30], [9, 36], [18, 28]]) {
      px(g, cx + tx - 1, y + h - th - 4, 6, th, '#0B1020');
      for (let k = 0; k < 6; k++) px(g, cx + tx - 2 + k, y + h - th - 4 - (k < 3 ? k : 5 - k) * 2, 1, (k < 3 ? k : 5 - k) * 2, '#0B1020');
    }
    for (const [wx, wy] of [[3, 32], [11, 26], [12, 36], [20, 33], [6, 40]]) px(g, cx + wx, y + wy, 1, 2, '#FCD34D');
  }
}

function paintPortrait(g, p, idx) {
  const { x, y, w, h } = p;
  // drop shadow on stone
  px(g, x + 3, y + 4, w, h, 'rgba(8,4,16,0.5)');
  px(g, x + 2, y + 2, w, h, 'rgba(8,4,16,0.35)');
  ringFrame(g, x, y, w, h, ['#24160A', '#5E400E', '#A9781E', '#F1CF6A', '#D9A53A', '#A9781E', '#6D4A12', '#2E1E08']);
  // gilding beads along the 4th ring
  for (let k = 3; k < w - 3; k += 3) { px(g, x + k, y + 3, 1, 1, '#FFF1B8'); px(g, x + k, y + h - 4, 1, 1, '#B98A2A'); }
  for (let k = 3; k < h - 3; k += 3) { px(g, x + 3, y + k, 1, 1, '#FFF1B8'); px(g, x + w - 4, y + k, 1, 1, '#B98A2A'); }
  // corner rosettes
  const ros = ['.g.', 'gwg', '.g.'];
  for (const [cx, cy] of [[1, 1], [w - 4, 1], [1, h - 4], [w - 4, h - 4]]) bitmap(g, x + cx, y + cy, ros, { g: '#F1CF6A', w: '#FFFBEA' });
  // crest cartouche
  bitmap(g, x + w / 2 - 6, y - 5, [
    '....kkkk....', '..kkggggkk..', '.kggwwwwggk.', 'kggwg..gwggk', '.kggwwwwggk.', '..kkggggkk..'
  ], { k: '#3A2608', g: '#D9A53A', w: '#FFF1B8' });
  const ix = x + 8, iy = y + 8, iw = w - 16, ih = h - 16;
  paintPortraitContent(g, ix, iy, iw, ih, p.kind);
  // inner shadow lip
  px(g, ix, iy, iw, 1, 'rgba(0,0,0,0.55)'); px(g, ix, iy, 1, ih, 'rgba(0,0,0,0.4)');
  // glass reflection streaks
  for (let k = 0; k < ih; k++) {
    const sx = ix + Math.round(k * 0.55) + 4;
    if (sx + 3 < ix + iw) px(g, sx, iy + k, 3, 1, 'rgba(255,255,255,0.09)');
    const sx2 = sx + 8;
    if (sx2 < ix + iw && k > 6) px(g, sx2, iy + k, 1, 1, 'rgba(255,255,255,0.14)');
  }
  // brass nameplate
  bevelBox(g, x + w / 2 - 9, y + h + 3, 18, 5, '#B8892E');
  px(g, x + w / 2 - 6, y + h + 5, 12, 1, '#5E400E');
  void idx;
}

function paintAcademyStatic(g) {
  // vaulted ceiling + stone wall
  stoneBricks(g, 0, 0, W, MA_FLOOR - 26, { base: '#4A4366', mortar: '#1D1829', bw: 20, bh: 10, seed: 11, moss: '#3D5A3C' });
  bandShade(g, 0, 0, W, 64, '#07040F', 0.72, 0.05, 8);
  // cornice with dentils
  bevelBox(g, 0, 34, W, 6, '#6A6290');
  for (let x = 2; x < W; x += 6) px(g, x, 40, 3, 3, '#4E4770');
  px(g, 0, 43, W, 1, 'rgba(0,0,0,0.5)');
  // ceiling beams
  for (let x = 6; x < W; x += 56) { bevelBox(g, x, 0, 10, 34, '#3A2416'); px(g, x + 2, 26, 6, 8, '#2A190F'); }
  for (const win of MA_WIN) paintGothicWindow(g, win);
  MA_PORTRAITS.forEach((p, i) => paintPortrait(g, p, i));
  // iron candle sconces between portraits
  for (const sx of [58, 120, 182, 266, 328, 390]) {
    bitmap(g, sx - 3, 112, ['.kkkkk.', 'kgggggk', '.kgggk.', '..kgk..', '..kgk..', '.kkgkk.', 'kk...kk'], { k: '#1A1410', g: '#8A6A2E' });
    px(g, sx - 1, 106, 3, 6, '#EFE6CC'); px(g, sx + 1, 106, 1, 6, '#C9BC98');
  }
  // oak wainscot
  const wy = MA_FLOOR - 26;
  px(g, 0, wy, W, 26, '#3A2416');
  bevelBox(g, 0, wy, W, 4, '#6B4426');
  for (let x = 4; x < W; x += 44) {
    bevelBox(g, x, wy + 6, 40, 16, '#47301E', { light: '#5E4029', dark: '#24160C' });
    px(g, x + 3, wy + 9, 34, 10, '#3E2918');
    for (let k = 0; k < 4; k++) px(g, x + 5 + Math.floor(h2(x, k, 3) * 28), wy + 10 + k * 2, 6, 1, '#352214');
  }
  bevelBox(g, 0, MA_FLOOR - 4, W, 4, '#2A190F');
  // floor planks
  woodPlanks(g, 0, MA_FLOOR, W, H - MA_FLOOR, { base: '#6B4426', plankH: 4, grow: 7, plankL: 70, seed: 17 });
  // polished gloss — moon window reflection on floorboards
  for (let yy = MA_FLOOR + 3; yy < H; yy++) {
    const t = (yy - MA_FLOOR) / (H - MA_FLOOR);
    const x0 = 186 - t * 30, x1 = 262 + t * 30;
    for (let xx = Math.round(x0); xx < x1; xx++) if (BAYERISH(xx, yy) < 0.38 - t * 0.3) px(g, xx, yy, 1, 1, 'rgba(190,205,255,0.16)');
  }
  // crimson carpet runner (perspective)
  for (let yy = MA_FLOOR; yy < H; yy++) {
    const t = (yy - MA_FLOOR) / (H - MA_FLOOR);
    const x0 = Math.round(200 - t * 40), x1 = Math.round(248 + t * 40);
    const wdt = x1 - x0;
    const bw = Math.max(2, Math.round(2 + t * 3));
    px(g, x0, yy, wdt, 1, shade('#7E1630', -0.35 + t * 0.35));
    px(g, x0, yy, bw, 1, '#C8922A'); px(g, x1 - bw, yy, bw, 1, '#C8922A');
    px(g, x0 + bw, yy, 1, 1, '#5A0E20'); px(g, x1 - bw - 1, yy, 1, 1, '#5A0E20');
    // diamond motifs
    const rowPhase = Math.floor((yy - MA_FLOOR) / (5 + t * 8));
    const local = ((yy - MA_FLOOR) % Math.round(5 + t * 8)) / (5 + t * 8);
    const dw = Math.round((0.5 - Math.abs(local - 0.5)) * (6 + t * 12));
    if (rowPhase % 2 === 0 && dw > 0) px(g, 224 - dw, yy, dw * 2, 1, rgba('#E8B84A', 0.85));
    // pile texture
    for (let xx = x0 + bw + 2; xx < x1 - bw - 2; xx += 3) if (h2(xx, yy, 2) > 0.8) px(g, xx, yy, 1, 1, '#9A2440');
  }
  // lectern with grimoire (left), cauldron (right)
  bitmap(g, 92, MA_FLOOR - 4, [
    '..kkkkkkkkkkkkkk..', '.kppppppwwwwwwwwk.', 'kpppppppwwwwwwwwwk', '.kkkkkkkkkkkkkkkk.',
    '.......kbbk.......', '.......kbbk.......', '.......kbbk.......', '.......kbbk.......',
    '.......kbbk.......', '......kbbbbk......', '....kkbbbbbbkk....', '...kbbbbbbbbbbk...'
  ], { k: '#1A0F08', p: '#E9DFC4', w: '#F7F0DC', b: '#5A3820' }, 2);
  bitmap(g, 326, MA_FLOOR + 2, [
    '..kkkkkkkkkkkkkk..', '.kggggggggggggggk.', 'kccccccccccccccccck'.slice(0, 18), 'kccccccccccccccccc',
    'kcccccccccccccccck', '.kccccccccccccccck.'.slice(0, 18), '..kccccccccccccck..'.slice(0, 18), '...kkkkkkkkkkkk...',
    '...k..........k...', '..kk..........kk..'
  ], { k: '#08080A', g: '#3FB950', c: '#1E1E24' }, 2);
}
const BAYERISH = (x, y) => ([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y % 4) * 4 + (x % 4)]) / 16;

const WIZ_F = [
  ['....hhh.........', '...hhhhh........', '..hhhhhhh.......', '.....fff........', '....ffgff.ss....', '..rrcccccsss....',
   '..yrcccccc......', '....cccccc......', '..bbbbbbbbbbbbbb', 'tttt..cc........', 'tttt..k.k.......'],
  ['....hhh.........', '...hhhhh........', '..hhhhhhh.......', '.....fff........', '....ffgff.......', 'rrrrcccccsss....',
   '.yy.cccccc.ss...', '....cccccc......', '..bbbbbbbbbbbbbb', 'tttt..cc........', 'ttt...k.k.......']
];
const WIZ_PAL = { h: '#2A1466', f: '#F0C69A', g: '#111827', s: '#F0C69A', r: '#B91C1C', y: '#FACC15', c: '#1E1B4B', b: '#8B5A2B', t: '#E0B455', k: '#0F0F14' };

export function craftMagicAcademy(ctx, w, h, time, assets, agent, st, drawAgent) {
  time = T(time);
  stage(ctx, w, h, (g) => {
    layer(g, 'academy-v1', paintAcademyStatic);
    // moonlight shafts + dust
    g.save();
    g.globalCompositeOperation = 'lighter';
    const shim = 0.055 + 0.015 * Math.sin(time * 0.9);
    for (const win of MA_WIN) {
      const cx = win.x + win.w / 2;
      g.fillStyle = `rgba(150,175,255,${shim})`;
      g.beginPath();
      g.moveTo(win.x + 2, win.y + win.h * 0.4); g.lineTo(win.x + win.w - 2, win.y + win.h * 0.4);
      g.lineTo(cx + win.w * 0.9 + 26, MA_FLOOR + 30); g.lineTo(cx - win.w * 0.2 + 18, MA_FLOOR + 30);
      g.closePath(); g.fill();
    }
    for (let i = 0; i < 26; i++) {
      const win = MA_WIN[i % 3];
      const t = (time * 0.05 + hash(i)) % 1;
      const xx = win.x + hash(i * 3) * win.w + t * (win.w * 0.7 + 22) + Math.sin(time + i) * 2;
      const yy = win.y + win.h * 0.45 + t * (MA_FLOOR - win.y - win.h * 0.4);
      g.fillStyle = `rgba(220,230,255,${0.5 * Math.sin(t * Math.PI)})`;
      g.fillRect(Math.round(xx), Math.round(yy), 1, 1);
    }
    g.restore();
    // sconce flames
    for (const [i, sx] of [58, 120, 182, 266, 328, 390].entries()) {
      const f = fi(time * 9 + i * 1.7, 3);
      bitmap(g, sx - 1, 101, [['.y.', 'yoy', 'owo', '.o.'], ['y..', 'yoy', 'owo', '.o.'], ['..y', 'yoy', 'owo', '.o.']][f], { y: '#F97316', o: '#FBBF24', w: '#FFF7D6' });
      glow(g, sx, 104, 22, '#FFAA44', 0.3);
    }
    // floating candles with warm glow pools
    for (let i = 0; i < 11; i++) {
      const cx = Math.round(26 + i * 40 + Math.sin(i * 2.1) * 6);
      const cy = Math.round(50 + (i % 3) * 7 + Math.sin(time * 1.8 + i) * 4);
      glow(g, cx + 1, cy - 2, 16, '#FFB347', 0.32);
      px(g, cx - 1, cy, 4, 11, '#F4ECD5'); px(g, cx + 2, cy, 1, 11, '#CDBF98'); px(g, cx - 1, cy, 1, 11, '#FFFDF3');
      px(g, cx, cy - 1, 2, 1, '#FFF8E6'); px(g, cx - 1, cy + 2, 1, 3, '#FFF8E6');
      px(g, cx + 1, cy - 2, 1, 1, '#2A1E10');
      const f = fi(time * 11 + i * 1.3, 3);
      bitmap(g, cx, cy - 6, [['.y.', 'yoy', 'owo', '.w.'], ['y..', 'yo.', 'owo', '.w.'], ['..y', '.oy', 'owo', '.w.']][f], { y: '#F97316', o: '#FBBF24', w: '#FFF7D6' });
    }
    // warm floor pool from candles
    glow(g, 224, MA_FLOOR + 10, 150, '#FF9F43', 0.12, 0.22);
    // cauldron bubbles + green glow
    glow(g, 344, MA_FLOOR + 3, 26, '#4ADE80', 0.22, 0.5);
    for (let i = 0; i < 6; i++) {
      const t = (time * 0.8 + i / 6) % 1;
      const bx = 334 + hash(i + 4) * 20, by = MA_FLOOR + 3 - t * 18;
      px(g, bx, by, t < 0.7 ? 2 : 1, t < 0.7 ? 2 : 1, rgba('#86EFAC', 1 - t));
    }
    // grimoire glow + floating rune letters
    glow(g, 110, MA_FLOOR - 2, 20, '#FDE68A', 0.25);
    for (let i = 0; i < 4; i++) {
      const t = (time * 0.4 + i / 4) % 1;
      px(g, 104 + i * 4 + Math.sin(time * 2 + i) * 2, MA_FLOOR - 6 - t * 26, 1, 2, rgba('#FDE68A', 1 - t));
    }
    // wizard on broom chasing the snitch
    const wizX = Math.round(((time * 70) % (W + 120)) - 60);
    const wizY = Math.round(92 + Math.sin(time * 2.6) * 14);
    for (let k = 1; k < 7; k++) px(g, wizX - k * 6, wizY + 9 + Math.sin(time * 6 + k) * 1, 2, 1, rgba('#FDE68A', 0.5 - k * 0.07));
    bitmap(g, wizX - 8, wizY - 2, WIZ_F[fi(time * 8, 2)], WIZ_PAL);
    const snX = Math.round(wizX + 30 + Math.sin(time * 7) * 8), snY = Math.round(wizY - 4 + Math.cos(time * 9) * 6);
    glow(g, snX, snY, 9, '#FACC15', 0.45);
    bitmap(g, snX - 6, snY - 3, fi(time * 24, 2)
      ? ['ww.......ww', '.www...www.', '...wgGgw...', '....gGg....', '.....g.....']
      : ['...........', 'www.....www', '.wwwgGgwww.', '....gGg....', '.....g.....'], { w: '#F8FAFC', g: '#D4A017', G: '#FDE047' });
    // agent on the runner
    drawAgent(g, assets, agent, 224, MA_FLOOR + 10, 2, 3 + fi(time * 5, 2), 0);
    // spell sparks (pixel star bursts)
    for (let i = st.magicSparks.length - 1; i >= 0; i--) {
      const sp = st.magicSparks[i];
      sp.t -= 0.025;
      if (sp.t <= 0) { st.magicSparks.splice(i, 1); continue; }
      const sx = (sp.x / w) * W, sy = (sp.y / h) * H;
      const r = (1 - sp.t) * 30;
      glow(g, sx, sy, 10 + r * 0.6, '#FACC15', 0.4 * sp.t);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + sp.t;
        const qx = Math.round(sx + Math.cos(a) * r), qy = Math.round(sy + Math.sin(a) * r);
        px(g, qx - 1, qy, 3, 1, rgba(k % 2 ? '#FDE68A' : '#FFFFFF', sp.t));
        px(g, qx, qy - 1, 1, 3, rgba(k % 2 ? '#FDE68A' : '#FFFFFF', sp.t));
      }
    }
  });
}

// ════════════════════════════════════════════════════════════════
// 🎥 HIGGSFIELD CINEMA — velvet curtains, gilded proscenium, real pixel film reels
// ════════════════════════════════════════════════════════════════
const CN = { sx: 92, sy: 50, sw: 264, sh: 118, stage: 186 };
const CN_FW = 132, CN_FH = 59; // half-res film gate
const SEAT_ROWS = [
  { y: 196, h: 15, w: 24, n: 14, x0: 18, gap: 4 },
  { y: 212, h: 20, w: 30, n: 11, x0: 16, gap: 8 },
  { y: 236, h: 30, w: 40, n: 9, x0: 6, gap: 9 }
];

const VEL = ['#33050E', '#560A18', '#7E1226', '#A81E36', '#CF3A52', '#E8667A'];
function velvetTone(x, y, phaseScale = 0.55) {
  const f = 0.5 + 0.5 * Math.sin(x * phaseScale + Math.sin(y * 0.03) * 0.6) * 0.75 + 0.25 * Math.sin(x * phaseScale * 2.3 + 1.7);
  return VEL[Math.max(0, Math.min(VEL.length - 1, Math.floor(f * (VEL.length - 0.01))))];
}

function paintSeat(g, x, y, w, h) {
  // velvet back with rounded top, tuft buttons, seam, brass number plate
  const r = Math.max(2, Math.round(w * 0.12));
  for (let yy = 0; yy < h; yy++) {
    const inset = yy < r ? r - Math.round(Math.sqrt(r * r - (r - yy) * (r - yy))) : 0;
    const t = yy / h;
    const col = t < 0.12 ? '#D94458' : t < 0.5 ? '#A31D35' : t < 0.8 ? '#83162A' : '#5C0E1E';
    px(g, x + inset, y + yy, w - inset * 2, 1, col);
    px(g, x + inset, y + yy, 1, 1, '#3A0710'); px(g, x + w - inset - 1, y + yy, 1, 1, '#3A0710');
  }
  px(g, x + r, y, w - r * 2, 1, '#F07A8C');
  px(g, x + Math.floor(w / 2), y + 3, 1, h - 5, '#5C0E1E');
  const by = y + Math.round(h * 0.42);
  for (const bx of [x + Math.round(w * 0.28), x + Math.round(w * 0.72)]) { px(g, bx, by, 2, 2, '#4A0814'); px(g, bx, by, 1, 1, '#F07A8C'); }
  px(g, x + 2, y + Math.round(h * 0.2), w - 4, 1, 'rgba(60,6,16,0.6)');
  bevelBox(g, x + w / 2 - 3, y + 2, 6, 3, '#C8922A');
}
function paintSeatRow(g, row) {
  for (let i = 0; i < row.n; i++) {
    const sx = row.x0 + i * (row.w + row.gap);
    paintSeat(g, sx, row.y, row.w, row.h);
    // walnut armrest + brass cap between seats
    const ax = sx + row.w + Math.floor(row.gap / 2) - 1;
    if (i < row.n - 1) {
      bevelBox(g, ax - 1, row.y + Math.round(row.h * 0.4), 4, Math.round(row.h * 0.6) + 2, '#4A2E1A');
      px(g, ax - 1, row.y + Math.round(row.h * 0.4), 4, 1, '#E8C25A');
    }
  }
  px(g, 0, row.y + row.h, W, 2, 'rgba(0,0,0,0.55)');
}

function paintCinemaStatic(g) {
  // damask wall
  px(g, 0, 0, W, CN.stage, '#1A0B14');
  const dam = ['....d....', '...ddd...', '..d.d.d..', '.d..d..d.', 'ddddddddd', '.d..d..d.', '..d.d.d..', '...ddd...', '....d....'];
  for (let y = 4; y < CN.stage; y += 16) for (let x = (y / 16 % 2) * 8; x < W; x += 16) bitmap(g, x, y, dam, { d: '#25111D' });
  // proscenium: arched gilt frame (per-pixel inset bands)
  const fx0 = 74, fx1 = 374, fy1 = CN.stage, ftop = 26;
  const ramp = ['#2A1A06', '#6D4A12', '#B8862A', '#F1CF6A', '#FFF1B8', '#D9A53A', '#9A6E1E', '#6D4A12', '#E8C25A', '#B8862A', '#7A5416', '#4A3008', '#2A1A06', '#140C03'];
  const archTop = (x) => ftop + 16 * (1 - Math.sqrt(Math.max(0, 1 - ((x - 224) / 150) ** 2)));
  for (let y = ftop - 2; y < fy1; y++) {
    for (let x = fx0; x < fx1; x++) {
      const at = archTop(x);
      if (y < at) continue;
      if (x >= CN.sx - 2 && x < CN.sx + CN.sw + 2 && y >= CN.sy - 2 && y < CN.sy + CN.sh + 2) continue;
      const inset = Math.min(x - fx0, fx1 - 1 - x, Math.round(y - at), fy1 - 1 - y);
      const toOpen = Math.min(Math.abs(x - (CN.sx - 2)), Math.abs(x - (CN.sx + CN.sw + 1)), Math.abs(y - (CN.sy - 2)), Math.abs(y - (CN.sy + CN.sh + 1)));
      const k = Math.min(inset, toOpen + 4);
      let col = ramp[Math.min(ramp.length - 1, k)];
      if (k >= 5 && k <= 7) { // egg-and-dart band
        const along = (x + y) % 7;
        col = along < 3 ? '#F1CF6A' : along < 5 ? '#9A6E1E' : '#5E400E';
      }
      if (k > 12) col = (x * 7 + y * 3) % 11 === 0 ? '#3A2608' : '#24160A';
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
  }
  // fluted pilasters
  for (const px0 of [fx0 + 2, fx1 - 12]) {
    for (let k = 0; k < 10; k += 3) { px(g, px0 + k, ftop + 26, 1, fy1 - ftop - 30, '#F1CF6A'); px(g, px0 + k + 1, ftop + 26, 1, fy1 - ftop - 30, '#7A5416'); }
  }
  // comedy/tragedy crest
  bitmap(g, 224 - 12, ftop - 6, [
    '...kkkkkk....kkkkkk...', '..kggggggk..kssssssk..', '.kgwwggwwgkkssbbssbbsk', '.kggkggkggkksskssksssk',
    '.kggggggggkkssssssssk.', '.kgkggggkgkkssskkksssk', '..kgkkkkgk..kssssssk..', '...kggggk....kssssk...', '....kkkk......kkkk....'
  ].map((r) => r.slice(0, 22)), { k: '#2A1A06', g: '#F1CF6A', w: '#FFF7D6', s: '#C0C7D2', b: '#5B6472' });
  // screen black masking
  px(g, CN.sx - 2, CN.sy - 2, CN.sw + 4, CN.sh + 4, '#020203');
  // stage apron + footlight housings
  px(g, 0, CN.stage - 2, W, 10, '#2A190F');
  woodPlanks(g, 60, CN.stage - 2, W - 120, 8, { base: '#5B3A24', plankH: 2, plankL: 40, seed: 31 });
  px(g, 0, CN.stage + 6, W, 2, '#C8922A'); px(g, 0, CN.stage + 7, W, 1, '#7A5416');
  for (let x = 96; x < 360; x += 24) bevelBox(g, x, CN.stage + 1, 10, 4, '#3A3A40');
  // house carpet
  for (let y = CN.stage + 8; y < H; y++) {
    px(g, 0, y, W, 1, shade('#3A0B16', ((y - CN.stage) / (H - CN.stage)) * 0.2 - 0.25));
    for (let x = (y % 6) * 2; x < W; x += 12) if ((y % 6) === 0) px(g, x, y, 1, 1, '#7A5416');
  }
  // valance swags
  for (let x = 0; x < W; x++) {
    const sw = 448 / 6, u = (x % sw) / sw;
    const bot = 16 + Math.round(Math.sin(u * Math.PI) * 9);
    for (let y = 0; y < bot; y++) {
      const f = 0.5 + 0.5 * Math.sin(y * 0.9 - Math.sin(u * Math.PI) * 4);
      g.fillStyle = VEL[1 + Math.floor(f * 3.99)]; g.fillRect(x, y, 1, 1);
    }
    g.fillStyle = (x % 3) ? '#E8C25A' : '#8A6418'; g.fillRect(x, bot, 1, 2);
    if (x % 2 === 0) { g.fillStyle = '#C8922A'; g.fillRect(x, bot + 2, 1, 2 + (x % 4 === 0 ? 1 : 0)); }
  }
  for (let k = 0; k <= 6; k++) {
    const tx = Math.round(k * (448 / 6));
    bitmap(g, tx - 3, 14, ['.kgk.', 'kgwgk', '.kgk.', '.ggg.', 'ggggg', 'g.g.g', 'g.g.g'], { k: '#5E400E', g: '#E8C25A', w: '#FFF7D6' });
  }
  // side curtains drawn back with tiebacks
  const tieY = 132;
  const edge = (y) => (y < tieY ? 86 - (y / tieY) * 36 : 50 + ((y - tieY) / (CN.stage - tieY)) * 22);
  for (let y = 22; y < CN.stage + 6; y++) {
    const e = Math.round(edge(y));
    for (let x = 0; x < e; x++) {
      const u = x / e;
      let col = velvetTone(u * 46, y, 0.62);
      if (e - x <= 2) col = '#E8667A';
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
      g.fillStyle = col; g.fillRect(W - 1 - x, y, 1, 1);
    }
  }
  for (const side of [0, 1]) {
    const ex = Math.round(edge(tieY));
    const x0 = side ? W - ex - 2 : 0;
    px(g, x0, tieY - 2, ex + 2, 4, '#B8862A'); px(g, x0, tieY - 2, ex + 2, 1, '#F1CF6A');
    const tx = side ? W - ex - 6 : ex - 2;
    bitmap(g, tx, tieY, ['..kk..', '.kggk.', '.kwgk.', '..kk..', '.gggg.', 'gggggg', 'gggggg', 'g.g.gg', 'g.g.g.', 'g..g..'], { k: '#5E400E', g: '#E8C25A', w: '#FFF7D6' });
  }
  // brass sconces on pilasters
  for (const sx of [79, 369]) {
    bitmap(g, sx - 4, 92, ['.kkkkkkk.', 'kgggggggk', '.kwwwwwk.', '..wwwww..', '..kgggk..', '...kgk...', '...kgk...', '..kgggk..'], { k: '#3A2608', g: '#C8922A', w: '#FFF1D0' });
  }
  paintSeatRow(g, SEAT_ROWS[0]);
}
function paintCinemaFront(g) {
  paintSeatRow(g, SEAT_ROWS[1]);
  paintSeatRow(g, SEAT_ROWS[2]);
}

function filmReel(f, reel, t) {
  const FW = CN_FW, FH = CN_FH;
  if (reel === 0) { // premiere night: skyline, klieg lights, rocket launch
    ditherGradient(f, 0, 0, FW, FH, [[0, '#050A1E'], [0.7, '#132A5A'], [1, '#2A3F7A']]);
    for (let i = 0; i < 30; i++) px(f, h2(i, 1) * FW, h2(1, i) * FH * 0.6, 1, 1, hash(i + Math.floor(t * 3)) > 0.3 ? '#E0E7FF' : '#5B6BA8');
    f.save(); f.globalCompositeOperation = 'lighter';
    for (const [bx, ph] of [[30, 0], [102, 1.7]]) {
      const a = -Math.PI / 2 + Math.sin(t * 0.9 + ph) * 0.5;
      f.fillStyle = 'rgba(180,210,255,0.16)';
      f.beginPath(); f.moveTo(bx, FH - 8);
      f.lineTo(bx + Math.cos(a - 0.07) * 90, FH - 8 + Math.sin(a - 0.07) * 90);
      f.lineTo(bx + Math.cos(a + 0.07) * 90, FH - 8 + Math.sin(a + 0.07) * 90); f.closePath(); f.fill();
    }
    f.restore();
    const lt = (t * 0.35) % 1;
    const rx = 74, ry = Math.round(FH - 14 - lt * 70);
    for (let k = 0; k < 10; k++) px(f, rx + Math.sin(k + t * 20) * 1.5, ry + 8 + k, 2, 1, k < 3 ? '#FFF7D6' : k < 6 ? '#FBBF24' : 'rgba(249,115,22,0.6)');
    bitmap(f, rx - 2, ry, ['..w..', '.www.', '.wbw.', '.www.', '.www.', 'rwwwr', 'r.r.r'], { w: '#E5E7EB', b: '#38BDF8', r: '#EF4444' });
    for (let x = 0; x < FW; x += 7) {
      const bh = 8 + Math.floor(h2(x, 3) * 14);
      px(f, x, FH - bh, 6, bh, '#0A1024');
      for (let wy = FH - bh + 2; wy < FH - 2; wy += 3) if (h2(x, wy) > 0.45) px(f, x + 1 + (wy % 2) * 2, wy, 1, 1, '#FCD34D');
    }
  } else if (reel === 1) { // neon cyberpunk rain street
    ditherGradient(f, 0, 0, FW, FH, [[0, '#14061F'], [1, '#2D0B3A']]);
    const scroll = (t * 14) % 24;
    for (let x = -24; x < FW + 24; x += 12) {
      const xx = Math.round(x - scroll), bh = 22 + Math.floor(hash(Math.floor((x + Math.floor(t * 14 / 24) * 24) / 12)) * 26);
      px(f, xx, FH - 10 - bh, 11, bh, '#1A0F2A');
      const nc = ['#F472B6', '#22D3EE', '#A78BFA'][Math.abs(Math.floor(x / 12)) % 3];
      if (Math.sin(t * 9 + x) > -0.6) px(f, xx + 2, FH - 10 - bh + 4, 6, 2, nc);
      for (let wy = FH - bh - 2; wy < FH - 12; wy += 4) px(f, xx + 2 + (wy % 3), wy, 1, 1, rgba(nc, 0.6));
    }
    px(f, 0, FH - 10, FW, 10, '#0E0816');
    for (let x = 0; x < FW; x += 4) px(f, x, FH - 9 + (x % 3), 2, 1, rgba('#F472B6', 0.25));
    const cx = Math.round(((t * 40) % (FW + 30)) - 15);
    px(f, cx, FH - 13, 16, 4, '#2B2B3A'); px(f, cx + 3, FH - 16, 9, 3, '#1E1B2E'); px(f, cx + 16, FH - 12, 2, 1, '#FEF3C7');
    for (let i = 0; i < 40; i++) {
      const rx = (h2(i, 5) * FW + t * 30) % FW, ry = (h2(5, i) * FH + t * 70) % FH;
      px(f, rx, ry, 1, 2, 'rgba(200,220,255,0.35)');
    }
  } else if (reel === 2) { // GPU render: bucket-rendered shaded cube
    px(f, 0, 0, FW, FH, '#0A0F0C');
    const prog = (t * 0.25) % 1;
    const a = t * 0.8, b = 0.5;
    const V = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(([x, y, z]) => {
      let X = x * Math.cos(a) - z * Math.sin(a), Z = x * Math.sin(a) + z * Math.cos(a);
      const Y = y * Math.cos(b) - Z * Math.sin(b); Z = y * Math.sin(b) + Z * Math.cos(b);
      return [X, Y, Z];
    });
    const P = V.map(([x, y]) => ({ x: FW / 2 + x * 13, y: FH / 2 - 2 + y * 13 }));
    for (let y = FH - 14; y < FH; y++) for (let x = 0; x < FW; x += 1) if (((x >> 3) + (y >> 2)) % 2 === 0) px(f, x, y, 1, 1, '#14231B');
    drawPolyhedron(f, P, V, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [0, 3, 7, 4], [1, 2, 6, 5]], '#76B900', { ridge: '#E6FFB0' });
    // bucket tiles still rendering
    const tiles = 8 * 4, done = Math.floor(prog * tiles);
    for (let i = done; i < tiles; i++) {
      const tx = (i % 8) * (FW / 8), ty = Math.floor(i / 8) * (FH / 4);
      px(f, tx, ty, FW / 8, FH / 4, i === done ? 'rgba(10,15,12,0.55)' : '#0A0F0C');
      if (i === done) { px(f, tx, ty, FW / 8, 1, '#FDE047'); px(f, tx, ty, 1, FH / 4, '#FDE047'); px(f, tx + FW / 8 - 1, ty, 1, FH / 4, '#FDE047'); px(f, tx, ty + FH / 4 - 1, FW / 8, 1, '#FDE047'); }
    }
  } else { // dragon over sunset mountains
    ditherGradient(f, 0, 0, FW, FH, [[0, '#3B1A4A'], [0.5, '#C2410C'], [1, '#FBBF24']]);
    px(f, 92, 30, 14, 14, '#FDE68A');
    for (let x = 0; x < FW; x++) {
      const m1 = 18 + Math.round(Math.abs(Math.sin(x * 0.07)) * 14 + Math.sin(x * 0.23) * 3);
      px(f, x, FH - m1, 1, m1, '#4A1D2E');
      const m2 = 8 + Math.round(Math.abs(Math.sin(x * 0.11 + 2)) * 9);
      px(f, x, FH - m2, 1, m2, '#24101C');
    }
    const dx = Math.round(((t * 26) % (FW + 40)) - 20), dy = Math.round(18 + Math.sin(t * 2) * 4);
    const up = fi(t * 6, 2);
    bitmap(f, dx - 10, dy - 4, up
      ? ['...kk.......kk.....', '..kkkk.....kkkk....', '.kkkkkk...kkkkkk...', '....kkkkkkkkk.kkkk.', '...kkkkkkkkkkkkkkkk', 'kkkk.....k..k...kk.']
      : ['...................', '...................', '....kkkkkkkkk......', 'kkkkkkkkkkkkk.kkkk.', '.kkkkkkkkkkkkkkkkkk', '..kk.....k..k...kk.'], { k: '#12060C' });
    for (let k = 0; k < 9; k++) {
      const fx = dx + 9 + k * 2, fy = dy + 1 + Math.sin(t * 20 + k) * (k * 0.3);
      px(f, fx, fy, 2, 1 + (k >> 2), k < 3 ? '#FFF7D6' : k < 6 ? '#FBBF24' : '#F97316');
    }
  }
}

export function craftHiggsCinema(ctx, w, h, time, assets, agent, st, drawAgent, reelColors) {
  time = T(time);
  const reelIdx = st.cinemaReel % 4;
  stage(ctx, w, h, (g) => {
    layer(g, 'cinema-v1', paintCinemaStatic);
    // film gate (half-res → 2× pixels)
    const fb = scratch('cinema-film', CN_FW, CN_FH);
    if (fb) {
      const f = fb.g;
      const leader = st.popcornTimer > 1.3;
      if (leader) { // countdown leader
        const lt = (2.5 - st.popcornTimer) / 1.2;
        px(f, 0, 0, CN_FW, CN_FH, '#C9C2AE');
        const cx = CN_FW / 2, cy = CN_FH / 2;
        f.fillStyle = '#8F8873';
        f.beginPath(); f.moveTo(cx, cy); f.arc(cx, cy, 40, -Math.PI / 2, -Math.PI / 2 + ((lt * 3) % 1) * Math.PI * 2); f.closePath(); f.fill();
        pixRing(f, cx, cy, 22, 22, '#2B2820', 1, 1); pixRing(f, cx, cy, 18, 18, '#2B2820', 1, 1);
        px(f, 0, cy, CN_FW, 1, '#2B2820'); px(f, cx, 0, 1, CN_FH, '#2B2820');
      } else {
        filmReel(f, reelIdx, time);
      }
      // grain, scratches, flicker, vignette
      for (let i = 0; i < 26; i++) px(f, hash(i + time * 61) * CN_FW, hash(i * 7 + time * 37) * CN_FH, 1, 1, hash(i + time) > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.3)');
      if (hash(Math.floor(time * 12)) > 0.6) px(f, Math.floor(hash(Math.floor(time * 12) + 1) * CN_FW), 0, 1, CN_FH, 'rgba(255,255,240,0.22)');
      px(f, 0, 0, CN_FW, CN_FH, `rgba(0,0,0,${(0.06 + 0.06 * hash(Math.floor(time * 24))).toFixed(3)})`);
      for (let k = 0; k < 4; k++) { const a = 0.18 - k * 0.04; px(f, 0, k, CN_FW, 1, `rgba(0,0,0,${a})`); px(f, 0, CN_FH - 1 - k, CN_FW, 1, `rgba(0,0,0,${a})`); px(f, k, 0, 1, CN_FH, `rgba(0,0,0,${a})`); px(f, CN_FW - 1 - k, 0, 1, CN_FH, `rgba(0,0,0,${a})`); }
      const weave = hash(Math.floor(time * 8)) > 0.85 ? 1 : 0;
      g.drawImage(fb.c, CN.sx, CN.sy + weave, CN.sw, CN.sh);
    }
    // screen light spill on frame + room
    const sc = reelColors[reelIdx][1];
    glow(g, 224, CN.sy + CN.sh / 2, 190, sc, 0.07, 0.6);
    // projector beam + dust motes
    g.save();
    g.globalCompositeOperation = 'lighter';
    const fl = 0.05 + 0.015 * hash(Math.floor(time * 24));
    g.fillStyle = `rgba(255,244,200,${fl.toFixed(3)})`;
    g.beginPath(); g.moveTo(216, H); g.lineTo(232, H); g.lineTo(CN.sx + CN.sw - 10, CN.sy + 6); g.lineTo(CN.sx + 10, CN.sy + 6); g.closePath(); g.fill();
    g.fillStyle = `rgba(255,244,200,${(fl * 0.8).toFixed(3)})`;
    g.beginPath(); g.moveTo(220, H); g.lineTo(228, H); g.lineTo(CN.sx + CN.sw * 0.7, CN.sy + 30); g.lineTo(CN.sx + CN.sw * 0.3, CN.sy + 30); g.closePath(); g.fill();
    for (let i = 0; i < 34; i++) {
      const u = (hash(i) + time * 0.02 * (0.5 + hash(i + 9))) % 1;
      const yy = H - u * (H - CN.sy - 10);
      const half = 8 + (1 - (yy - CN.sy) / (H - CN.sy)) * (CN.sw / 2 - 18);
      const xx = 224 + (hash(i * 3) * 2 - 1) * half * 0.9 + Math.sin(time * 0.7 + i) * 2;
      g.fillStyle = `rgba(255,250,225,${(0.35 + 0.35 * Math.sin(time * 2 + i)).toFixed(2)})`;
      g.fillRect(Math.round(xx), Math.round(yy), 1, 1);
    }
    g.restore();
    // sconce + footlight glows
    for (const sx of [79, 369]) glow(g, sx, 96, 26, '#FFC56B', 0.42);
    for (let x = 101; x < 360; x += 24) glow(g, x, CN.stage + 2, 12, '#FFD58A', 0.35 + 0.05 * Math.sin(time * 3 + x));
    // audience: agent seated in the middle row
    const ax = SEAT_ROWS[1].x0 + 3 * (SEAT_ROWS[1].w + SEAT_ROWS[1].gap) + SEAT_ROWS[1].w / 2;
    drawAgent(g, assets, agent, ax, SEAT_ROWS[1].y - 4, 2, 1, 1);
    layer(g, 'cinema-front-v1', paintCinemaFront);
    // popcorn bucket on the armrest + popping kernels
    const bx = ax + 20, by = SEAT_ROWS[1].y - 2;
    bitmap(g, bx, by, ['.yyyyyyy.', 'ywywywywy', 'kwrwrwrwk', '.wrwrwrw.', '.wrwrwrw.', '.wrwrwrw.', '..kkkkk..'], { y: '#FEF3C7', w: '#F8FAFC', r: '#DC2626', k: '#7F1D1D' });
    if (st.popcornTimer > 0) {
      st.popcornTimer = Math.max(0, st.popcornTimer - 0.016);
      const life = 2.5 - st.popcornTimer;
      for (let p = 0; p < 16; p++) {
        const tt = life * 1.4 - hash(p) * 0.8;
        if (tt < 0 || tt > 1.6) continue;
        const vx = (hash(p * 3) - 0.5) * 70, vy = -60 - hash(p * 5) * 50;
        const qx = bx + 4 + vx * tt, qy = by + vy * tt + 90 * tt * tt;
        bitmap(g, qx, qy, p % 2 ? ['.w.', 'wyw', '.w.'] : ['ww.', 'wyw', '.ww'], { w: '#FFFBEB', y: '#FDE68A' });
      }
    }
  }, (hi) => {
    // reel caption as a real letterboxed subtitle — no "click here" instructions on screen
    const cap = st.popcornTimer > 1.3 ? '' : ['힉스필드 MCP 프리미어 · 제1릴', '네온 사이버펑크 · 제2릴', '블랙웰 GPU 렌더 · 제3릴', '드래곤 VFX 샷 · 제4릴'][reelIdx];
    if (cap) {
      hi.font = font(700, 7.5);
      hi.textAlign = 'center';
      shadowText(hi, cap, 224, CN.sy + CN.sh - 7, '#FFFFFF', 'rgba(0,0,0,0.9)');
      hi.textAlign = 'left';
    }
    plaqueLabel(hi, 300, CN.stage + 3, `🎞️ ${reelColors[reelIdx][2]}`, { fontPx: 5.6, accent: reelColors[reelIdx][1] });
  });
}


// ════════════════════════════════════════════════════════════════
// 💎 MEMORY VAULT — faceted crystal monoliths, hex obsidian temple, mirror pool
// ════════════════════════════════════════════════════════════════
const MV = { floorY: 150, poolY: 178, cryTop: 24, cryH: 120 };
const MV_CRY = [
  { x: 108, col: '#38BDF8', label: 'SESSION #1' },
  { x: 224, col: '#C084FC', label: 'COMPACT CORE' },
  { x: 340, col: '#34D399', label: 'SKILL ARCHIVE' }
];
const RUNES = [
  ['k.k', 'kkk', '.k.', '.k.', '.k.'], ['kk.', 'k.k', 'kk.', 'k.k', 'kk.'], ['k..', 'k.k', 'kkk', '..k', '..k'],
  ['.k.', 'k.k', '.k.', 'k.k', '.k.'], ['kkk', '..k', '.k.', 'k..', 'kkk'], ['k.k', '.k.', 'k.k', '.k.', 'k.k']
];
// hexagonal bipyramid monolith
const BIPY_V = (() => {
  const v = [[0, -1.55, 0]];
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; v.push([Math.cos(a) * 0.62, -0.12, Math.sin(a) * 0.62]); }
  v.push([0, 1.05, 0]);
  return v;
})();
const BIPY_F = (() => {
  const f = [];
  for (let k = 0; k < 6; k++) { const a = 1 + k, b = 1 + ((k + 1) % 6); f.push([0, a, b]); f.push([7, b, a]); }
  return f;
})();

function paintVaultStatic(g) {
  ditherGradient(g, 0, 0, W, MV.floorY, [[0, '#04030D'], [0.55, '#120A2C'], [1, '#26124E']]);
  for (let y = 30; y < MV.floorY; y++) {
    for (let x = 0; x < W; x++) {
      const n = (Math.sin(x * 0.031 + Math.sin(y * 0.05) * 2) + Math.sin(y * 0.047 + x * 0.013) + Math.sin((x + y) * 0.021 + 1.3)) / 3;
      if (n > 0.3 && BAYERISH(x, y) < (n - 0.3) * 2.4) px(g, x, y, 1, 1, x < 224 ? 'rgba(129,140,248,0.22)' : 'rgba(192,132,252,0.22)');
    }
  }
  for (let i = 0; i < 140; i++) px(g, h2(i, 3, 3) * W, h2(3, i, 3) * (MV.floorY - 50), 1, 1, h2(i, 9) > 0.8 ? '#F5F3FF' : '#7C6FB0');
  // distant colonnade
  px(g, 30, 102, W - 60, 6, '#1A1232'); px(g, 30, 102, W - 60, 1, '#3B2F66');
  for (let x = 40; x < W - 40; x += 22) { px(g, x, 108, 7, MV.floorY - 108, '#150F2A'); px(g, x, 108, 1, MV.floorY - 108, '#2E2452'); }
  // foreground obsidian pillars with carved runes
  for (const x0 of [0, W - 28]) {
    px(g, x0, 0, 28, MV.poolY, '#110C20');
    px(g, x0 + (x0 ? 0 : 26), 0, 2, MV.poolY, x0 ? '#2A2048' : '#0A0714');
    for (let k = 0; k < 28; k += 4) px(g, x0 + k, 0, 1, MV.poolY, '#1A1430');
    for (let r = 0; r < 5; r++) bitmap(g, x0 + 11, 46 + r * 20, RUNES[(r + (x0 ? 3 : 0)) % 6], { k: '#2A1F4A' }, 2);
    bevelBox(g, x0 - 2, MV.poolY - 10, 32, 10, '#2A2244');
  }
  // hex obsidian temple floor
  const s = 9, S3 = Math.sqrt(3);
  for (let y = MV.floorY; y < MV.poolY; y++) {
    const Y = (y - MV.floorY) * 2.3 + 4, depth = (y - MV.floorY) / (MV.poolY - MV.floorY);
    for (let x = 0; x < W; x++) {
      const X = (x - 224) * (0.75 + depth * 0.4) + 224;
      const cq = ((S3 / 3) * X - Y / 3) / s, cz = ((2 / 3) * Y) / s, cy = -cq - cz;
      let rx = Math.round(cq), ry = Math.round(cy), rz = Math.round(cz);
      const dx = Math.abs(rx - cq), dy = Math.abs(ry - cy), dz = Math.abs(rz - cz);
      if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
      const hx = s * S3 * (rx + rz / 2), hy = s * 1.5 * rz;
      const lx = Math.abs(X - hx), ly = Y - hy;
      const m = Math.max(lx / ((S3 / 2) * s), (Math.abs(ly) + lx / S3) / s);
      const n = hash(rx * 17.3 + rz * 5.1);
      let col;
      if (m > 0.88) col = n > 0.94 ? '#5E4A22' : '#07050F';
      else if (ly < -s * 0.55 && m > 0.66) col = shade('#2A2248', 0.2);
      else col = shade(n > 0.5 ? '#1D1734' : '#181229', -0.25 + depth * 0.35);
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
  }
  // pool lip + water body
  bevelBox(g, 0, MV.poolY - 2, W, 4, '#3A3060');
  ditherGradient(g, 0, MV.poolY + 2, W, H - MV.poolY - 2, [[0, '#120C2A'], [1, '#04030C']]);
  // crystal plinths
  for (const c of MV_CRY) {
    bevelBox(g, c.x - 19, 132, 38, 5, '#3B3166');
    bevelBox(g, c.x - 16, 137, 32, 16, '#231C3E');
    for (let k = 0; k < 4; k++) bitmap(g, c.x - 12 + k * 7, 141, RUNES[(k + c.x) % 6], { k: '#0E0A1C' });
  }
}
function paintVaultDais(g) {
  const cx = 224, cy = 230;
  for (let r = 0; r < 12; r++) {
    const hw = 30 - Math.abs(r - 5) * 1.3;
    px(g, cx - hw, cy - 8 + r, hw * 2, 1, r < 4 ? shade('#4A3F78', -r * 0.08) : '#231C3E');
  }
  px(g, cx - 28, cy - 4, 56, 1, '#7C6FB0');
  for (let k = -3; k <= 3; k++) px(g, cx + k * 8, cy, 1, 3, '#0E0A1C');
}

export function craftMemoryVault(ctx, w, h, time, assets, agent, st, drawAgent) {
  time = T(time);
  stage(ctx, w, h, (g) => {
    layer(g, 'vault-v1', paintVaultStatic);
    for (let i = 0; i < 26; i++) {
      const a = Math.abs(Math.sin(time * 2 + i * 1.7));
      if (a > 0.6) px(g, hash(i * 13) * W, 30 + hash(i * 7) * 70, 1, 1, rgba('#FFFFFF', a));
    }
    for (const x0 of [0, W - 28]) for (let r = 0; r < 5; r++) {
      g.save(); g.globalAlpha = 0.35 + 0.35 * Math.sin(time * 1.6 + r + x0);
      bitmap(g, x0 + 11, 46 + r * 20, RUNES[(r + (x0 ? 3 : 0)) % 6], { k: '#A78BFA' }, 2);
      g.restore();
    }
    // crystals → half-res buffer (chunky facets)
    const cb = scratch('vault-cry', W / 2, MV.cryH / 2);
    if (cb) {
      const f = cb.g;
      MV_CRY.forEach((c, i) => {
        const ang = time * (0.7 + i * 0.22) + st.vaultAngle;
        const bob = Math.sin(time * 1.9 + i * 2) * 2.2;
        const tilt = 0.18;
        const P3 = BIPY_V.map(([x, y, z]) => {
          const X = x * Math.cos(ang) - z * Math.sin(ang), Z = x * Math.sin(ang) + z * Math.cos(ang);
          return [X, y * Math.cos(tilt) - Z * Math.sin(tilt), y * Math.sin(tilt) + Z * Math.cos(tilt)];
        });
        const R = 15, ox = c.x / 2, oy = 34 + bob;
        const P2 = P3.map(([x, y]) => ({ x: ox + x * R, y: oy + y * R }));
        glow(f, ox, oy, 26, c.col, 0.22);
        drawPolyhedron(f, P2, P3, BIPY_F, c.col, { ridge: shade(c.col, 0.75), alpha: 0.94 });
        const pulse = 0.55 + 0.45 * Math.sin(time * 3 + i);
        glow(f, ox, oy - 2, 7 + pulse * 3, '#FFFFFF', 0.35 * pulse + 0.2);
        px(f, ox - 1, oy - 3, 2, 2, '#FFFFFF');
        const tip = P2[0];
        if (Math.sin(time * 2.4 + i * 2) > 0.7) { px(f, tip.x - 2, tip.y, 5, 1, '#FFFFFF'); px(f, tip.x, tip.y - 2, 1, 5, '#FFFFFF'); }
      });
      g.drawImage(cb.c, 0, MV.cryTop, W, MV.cryH);
    }
    for (const c of MV_CRY) glow(g, c.x, 134, 40, c.col, 0.2, 0.3);
    // mirror pool reflection with ripple displacement
    const rb = scratch('vault-refl', W, MV.poolY);
    if (rb && g.canvas) {
      rb.g.drawImage(g.canvas, 0, 0, W, MV.poolY, 0, 0, W, MV.poolY);
      for (let yy = MV.poolY + 2; yy < H; yy++) {
        const d = yy - MV.poolY;
        const sy = Math.round(MV.poolY - 3 - d * 1.35);
        if (sy < 0) break;
        const off = Math.round(Math.sin(yy * 0.5 + time * 2.4) * (0.6 + d * 0.035));
        g.globalAlpha = Math.max(0, 0.5 - d / 180);
        g.drawImage(rb.c, 0, sy, W, 1, off, yy, W, 1);
      }
      g.globalAlpha = 1;
      px(g, 0, MV.poolY + 2, W, H - MV.poolY, 'rgba(14,8,40,0.28)');
    }
    for (let i = 0; i < 9; i++) {
      const gx = (hash(i * 5) * W + time * (8 + i * 2)) % W, gy = MV.poolY + 6 + hash(i * 3) * (H - MV.poolY - 10);
      px(g, gx, gy, 3 + (i % 3) * 2, 1, 'rgba(220,210,255,0.28)');
    }
    for (let k = 0; k < 3; k++) {
      const t = (time * 0.45 + k / 3) % 1;
      pixRing(g, 224, 234, 34 + t * 70, (34 + t * 70) * 0.22, rgba('#C4B5FD', 0.4 * (1 - t)), 1, 2);
    }
    const dk = Math.floor(time * 0.7), dt = (time * 0.7) % 1;
    pixRing(g, 40 + hash(dk) * 368, 200 + hash(dk + 3) * 60, 4 + dt * 26, (4 + dt * 26) * 0.25, rgba('#A5B4FC', 0.5 * (1 - dt)), 1, 2);
    for (let i = 0; i < 18; i++) {
      const t = (time * 0.08 + hash(i)) % 1;
      const c = MV_CRY[i % 3];
      const rx = c.x + (hash(i * 7) - 0.5) * 90 + Math.sin(time + i) * 4;
      const ry = 236 - t * 200;
      g.save(); g.globalAlpha = Math.sin(t * Math.PI) * 0.8;
      bitmap(g, Math.round(rx), Math.round(ry), RUNES[i % 6], { k: shade(c.col, 0.4) });
      g.restore();
    }
    layer(g, 'vault-dais-v1', paintVaultDais);
    drawAgent(g, assets, agent, 224, 204, 2, 1, 1);
  }, (hi) => {
    for (const c of MV_CRY) plaqueLabel(hi, c.x, 162, c.label, { fontPx: 5.2, accent: c.col, mono: true });
  });
}

// ════════════════════════════════════════════════════════════════
// 📦 MCP · SKILL ARMORY — riveted steel cabinets, glass display bays, roller conveyor
// ════════════════════════════════════════════════════════════════
const TA = { floorY: 172, beltY: 226 };
const TA_ITEMS = ['SKILL.md', 'MCP:3D', 'HIGGS', 'SQLITE', 'THREE.JS', 'GIT', 'BASH', 'VISION'];
const taCell = (r, c) => ({ x: 22 + c * 51, y: 54 + r * 48, w: 48, h: 44 });
const CRANE = ['....w......', '...wpw.....', 'w.wpppw...w', 'wwpppppw.ww', '.wwppppwww.', '...wwww....'];

function paintArmoryStatic(g) {
  steelPlates(g, 0, 0, W, TA.floorY, { base: '#2C3644', pw: 64, ph: 36, seed: 5 });
  bandShade(g, 0, 0, W, 50, '#05070B', 0.7, 0.05, 6);
  for (let y = TA.floorY - 6; y < TA.floorY; y++) for (let x = 0; x < W; x++) px(g, x, y, 1, 1, ((x + y) >> 2) % 2 ? '#D9A400' : '#17191E');
  px(g, 0, TA.floorY - 7, W, 1, '#5B6676');
  px(g, 0, TA.floorY, W, H - TA.floorY, '#262C35');
  for (let y = TA.floorY + 2, r = 0; y < H; y += 6, r++) {
    for (let x = (r % 2) * 5; x < W; x += 10) {
      const up = ((x / 10) + r) % 2;
      if (up) { px(g, x, y, 4, 1, '#4A5361'); px(g, x + 1, y + 1, 4, 1, '#14181E'); }
      else { px(g, x + 1, y, 1, 3, '#4A5361'); px(g, x + 2, y + 1, 1, 3, '#14181E'); }
    }
  }
  bandShade(g, 0, TA.floorY, W, 30, '#000000', 0.45, 0, 5);
  // cabinet housing
  bevelBox(g, 14, 40, 420, 110, '#3A4656');
  bevelBox(g, 16, 42, 416, 9, '#2A3340');
  for (let x = 22; x < 430; x += 26) rivet(g, x, 45, '#3A4656');
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
    const { x, y, w, h } = taCell(r, c);
    const icon = SKILL_ICONS[TA_ITEMS[(c + r * 3) % 8]];
    bevelBox(g, x, y, w, h, '#4D5A6B');
    ditherGradient(g, x + 3, y + 3, w - 6, h - 10, [[0, '#2A3C55'], [1, '#0B111A']]);
    for (let yy = y + 6; yy < y + h - 10; yy += 5) for (let xx = x + 6; xx < x + w - 5; xx += 5) px(g, xx, yy, 1, 1, '#0A0F17');
    px(g, x + 14, y + 31, 20, 2, 'rgba(0,0,0,0.5)');
    bitmap(g, x + 12, y + 6, icon.rows, icon.pal, 2);
    bevelBox(g, x + 2, y + h - 8, w - 4, 6, '#6B7788');
    // glass pane: tint, top glint, diagonal streaks, hinges
    px(g, x + 3, y + 3, w - 6, h - 10, 'rgba(170,210,255,0.05)');
    px(g, x + 3, y + 3, w - 6, 1, 'rgba(255,255,255,0.28)');
    for (let k = 0; k < 30; k++) {
      const sx = x + 6 + k, sy = y + h - 12 - k;
      if (sy > y + 3 && sx < x + w - 4) { px(g, sx, sy, 2, 1, 'rgba(255,255,255,0.12)'); if (k % 2 === 0 && sx + 7 < x + w - 4) px(g, sx + 7, sy, 1, 1, 'rgba(255,255,255,0.1)'); }
    }
    px(g, x + 1, y + 8, 2, 4, '#9AA6B4'); px(g, x + 1, y + h - 18, 2, 4, '#9AA6B4');
    bevelBox(g, x + w - 10, y + 4, 6, 6, '#1A1E24');
  }
  // conveyor frame, motor housing, legs, hazard skirt
  bevelBox(g, 0, TA.beltY - 16, 30, 46, '#455263');
  for (let k = 0; k < 6; k++) px(g, 6, TA.beltY - 10 + k * 3, 18, 1, '#1A1E24');
  px(g, 28, TA.beltY + 5, W - 28, 10, '#3E4A5A');
  px(g, 28, TA.beltY + 5, W - 28, 1, '#7A8798');
  for (let x = 28; x < W; x++) px(g, x, TA.beltY + 13, 1, 3, ((x >> 2) % 2) ? '#D9A400' : '#17191E');
  for (let x = 60; x < W; x += 72) {
    bevelBox(g, x, TA.beltY + 16, 6, 22, '#3A4656');
    px(g, x - 3, TA.beltY + 37, 12, 2, '#1A1E24');
  }
  // scanner gate
  bevelBox(g, 300, TA.beltY - 34, 5, 50, '#5B6676');
  bevelBox(g, 330, TA.beltY - 34, 5, 50, '#5B6676');
  bevelBox(g, 298, TA.beltY - 38, 39, 6, '#455263');
}

export function craftToolArmory(ctx, w, h, time, assets, agent, st, drawAgent) {
  time = T(time);
  stage(ctx, w, h, (g) => {
    layer(g, 'armory-v1', paintArmoryStatic);
    for (const lx of [80, 224, 368]) {
      px(g, lx, 0, 1, 26, '#0B0E12');
      bitmap(g, lx - 6, 26, ['....kkkk....', '..kkggggkk..', '.kggggggggk.', 'kggggggggggk', 'kkkkkkkkkkkk', '...yyyyyy...'], { k: '#1A1E24', g: '#4A5563', y: '#FFF2C4' });
      glow(g, lx, 34, 80, '#FFE3A6', 0.13, 0.9);
    }
    for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
      const { x, y, w: cw } = taCell(r, c);
      const ph = hash(r * 8 + c);
      const col = ph > 0.75 ? '#FBBF24' : ph > 0.2 ? '#4ADE80' : '#38BDF8';
      const on = Math.sin(time * (2 + ph * 3) + ph * 9) > (ph > 0.75 ? 0 : -0.7);
      px(g, x + cw - 9, y + 5, 4, 4, on ? col : shade(col, -0.7));
      if (on) { px(g, x + cw - 9, y + 5, 1, 1, '#FFFFFF'); glow(g, x + cw - 7, y + 7, 6, col, 0.5); }
    }
    drawAgent(g, assets, agent, 224, TA.beltY - 42, 2, 1, 0);
    const off = (time * 46) % 8;
    px(g, 28, TA.beltY, W - 28, 5, '#1B1F26');
    for (let x = 20 + off; x < W; x += 8) if (x >= 28) px(g, Math.round(x), TA.beltY + 1, 2, 3, '#323844');
    for (let x = 36; x < W; x += 16) {
      bevelBox(g, x - 3, TA.beltY + 6, 7, 7, '#8C97A6');
      const a = time * 6 + x;
      px(g, x + Math.round(Math.cos(a) * 2), TA.beltY + 9 + Math.round(Math.sin(a) * 2), 1, 1, '#1A1E24');
    }
    const fa = fi(time * 20, 2);
    bitmap(g, 9, TA.beltY - 8, fa ? ['k...k', '.k.k.', '..k..', '.k.k.', 'k...k'] : ['..k..', '..k..', 'kkkkk', '..k..', '..k..'], { k: '#9AA6B4' }, 2);
    px(g, 22, TA.beltY - 14, 3, 3, Math.sin(time * 4) > 0 ? '#4ADE80' : '#14532D');
    const crates = [];
    for (let p = 0; p < 5; p++) {
      const cx = ((p * 92 + time * 46) % (W + 60)) - 30;
      crates.push(cx);
      if (cx < 24) continue;
      crate(g, cx, TA.beltY - 18 - 5, 18, ['#F59E0B', '#38BDF8', '#4ADE80', '#A855F7', '#F43F5E'][p]);
      if (p % 2 === 0) bitmap(g, cx + 5, TA.beltY - 30, CRANE, { w: '#F8FAFC', p: '#FBCFE8' });
    }
    const hit = crates.some((cx) => cx > 292 && cx < 330);
    px(g, 305, TA.beltY - 30, 25, 1, hit ? '#FF4D4D' : 'rgba(255,77,77,0.35)');
    if (hit) { glow(g, 318, TA.beltY - 30, 18, '#FF3B3B', 0.5, 0.4); px(g, 305, TA.beltY - 31, 25, 1, 'rgba(255,180,180,0.6)'); }
    glow(g, 224, TA.floorY + 4, 200, '#9CC7FF', 0.08, 0.12);
    
  }, (hi) => {
    for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
      const { x, y, w: cw, h: ch } = taCell(r, c);
      plaqueLabel(hi, x + cw / 2, y + ch - 5, TA_ITEMS[(c + r * 3) % 8], { fontPx: 4.4, mono: true, h: 9, corner: 3.4 });
    }
  });
}

// ════════════════════════════════════════════════════════════════
// 🧊 3D SKILL FORGE — reactor ring, shaded mesh forging, perspective tile floor
// ════════════════════════════════════════════════════════════════
const SF = { floorY: 150, cx: 224, ringY: 96, ped: 8 };
const CUBE_V = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
const CUBE_F = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [0, 3, 7, 4], [1, 2, 6, 5]];
const GEM = ['...l...', '..lLl..', '.lLLml.', 'lLLmmmd', '.mmmdd.', '..mdd..', '...d...'];

function paintForgeStatic(g) {
  steelPlates(g, 0, 0, W, SF.floorY, { base: '#1C2333', pw: 52, ph: 30, seed: 9 });
  bandShade(g, 0, 0, W, 60, '#020308', 0.75, 0.1, 6);
  for (let y = SF.ringY - 66; y < SF.ringY + 66; y++) for (let x = SF.cx - 66; x < SF.cx + 66; x++) {
    const d = Math.hypot(x - SF.cx, y - SF.ringY);
    if (d > 42 && d < 54) {
      const t = d - 42;
      const ang = Math.atan2(y - SF.ringY, x - SF.cx);
      let col = t < 2 ? '#0B0F18' : t < 4 ? '#5A6678' : t < 9 ? (Math.floor((ang + Math.PI) * 6) % 2 ? '#3A4556' : '#323C4C') : t < 11 ? '#6B788C' : '#0B0F18';
      if (t > 3 && t < 5 && Math.sin(ang) < -0.3) col = '#8A97AA';
      px(g, x, y, 1, 1, col);
    } else if (d <= 42) px(g, x, y, 1, 1, d > 40 ? '#05070C' : 'rgba(4,8,18,0.55)');
  }
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; rivet(g, SF.cx + Math.cos(a) * 48, SF.ringY + Math.sin(a) * 48, '#5A6678'); }
  // textured hex steel grating in perspective (rims lit from top-left, glowing sub-floor in the holes)
  const S3 = Math.sqrt(3), hs = 0.45;
  for (let y = SF.floorY; y < H; y++) {
    const d = y - SF.floorY + 10;
    const v = 300 / d;
    const dist = Math.min(1, (y - SF.floorY) / (H - SF.floorY));
    for (let x = 0; x < W; x++) {
      if (d < 16) { px(g, x, y, 1, 1, shade('#141A26', -0.5 + (d - 10) * 0.05)); continue; }
      const X = ((x - SF.cx) * v) / 60, Y = v;
      const cq = ((S3 / 3) * X - Y / 3) / hs, cz = ((2 / 3) * Y) / hs, cy = -cq - cz;
      let rx = Math.round(cq), ry = Math.round(cy), rz = Math.round(cz);
      const ex = Math.abs(rx - cq), ey = Math.abs(ry - cy), ez = Math.abs(rz - cz);
      if (ex > ey && ex > ez) rx = -ry - rz; else if (ey > ez) ry = -rx - rz; else rz = -rx - ry;
      const hx = hs * S3 * (rx + rz / 2), hy = hs * 1.5 * rz;
      const lx = X - hx, ly = Y - hy;
      const m = Math.max(Math.abs(lx) / ((S3 / 2) * hs), (Math.abs(ly) + Math.abs(lx) / S3) / hs);
      let col;
      if (m > 0.74) col = ly > 0 || lx < -hs * 0.3 ? '#4E5A6E' : '#2E3848';
      else if (m > 0.62) col = ly > 0 ? '#121722' : '#222A38';
      else col = m < 0.34 ? '#0B1522' : '#080C14';
      col = shade(col, -0.7 + dist * 0.62 + (h2(x, y) - 0.5) * 0.06);
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
  }
  // forge pedestal
  bevelBox(g, SF.cx - 44, 194, 88, 22, '#3A4556');
  for (let k = 0; k < 8; k++) px(g, SF.cx - 38 + k * 10, 202, 6, 2, '#141A24');
  bevelBox(g, SF.cx - 32, 184, 64, 11, '#4A5668');
  bevelBox(g, SF.cx - 24, 179, 48, 6, '#6B788C');
  for (let k = 0; k < 6; k++) px(g, SF.cx - 20 + k * 8, 181, 4, 2, '#1A2130');
  // side workstations with dithered shaded-mesh monitors
  for (const [x0, flip] of [[18, 0], [W - 98, 1]]) {
    bevelBox(g, x0, 164, 80, 8, '#4A5668');
    bevelBox(g, x0 + 6, 172, 6, 30, '#2A3340'); bevelBox(g, x0 + 68, 172, 6, 30, '#2A3340');
    bevelBox(g, x0 + 8, 112, 64, 46, '#2B313B');
    const sx = x0 + 12, sy = 116, sw = 56, sh = 36;
    px(g, sx, sy, sw, sh, '#06121A');
    for (let yy = 0; yy < sh; yy++) for (let xx = 0; xx < sw; xx++) {
      const dx = (xx - sw / 2) / 13, dy = (yy - sh / 2) / 13;
      const r2 = dx * dx + dy * dy;
      if (r2 <= 1) {
        const nz = Math.sqrt(1 - r2);
        const l = Math.max(0, -0.5 * dx * (flip ? -1 : 1) - 0.6 * dy + 0.62 * nz);
        const q = l * 4 + BAYERISH(xx, yy) * 0.9;
        px(g, sx + xx, sy + yy, 1, 1, ['#0B2A3A', '#145A6E', '#1E8CA6', '#5CC8DE', '#D4F6FF'][Math.min(4, Math.floor(q))]);
      } else if ((xx + yy) % 6 === 0) px(g, sx + xx, sy + yy, 1, 1, '#0B1E28');
    }
    px(g, x0 + 34, 158, 12, 6, '#2A3340');
    bevelBox(g, x0 + 10, 166, 40, 4, '#1A1E24');
  }
}

export function craftSkillForge(ctx, w, h, time, assets, agent, theme, speed, drawAgent) {
  time = T(time);
  const skills = ['SKILL.md', 'MCP TOOL', 'AST 3D', 'CUDA AI', 'SHADER', 'PATCH'];
  const gems = [];
  stage(ctx, w, h, (g) => {
    layer(g, 'forge-v1', paintForgeStatic);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 - Math.PI / 2;
      const step = fi(time * 8 * speed, 16);
      const lit = step === k || (step + 8) % 16 === k;
      const lx = SF.cx + Math.cos(a) * 48, ly = SF.ringY + Math.sin(a) * 48;
      px(g, lx - 1, ly - 1, 3, 3, lit ? '#FFFFFF' : shade(theme.primary, -0.4));
      if (lit) glow(g, lx, ly, 10, theme.primary, 0.6);
    }
    glow(g, SF.cx, SF.ringY, 52, theme.primary, 0.16);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 6; k++) px(g, SF.cx - 20 + k * 2, 60, 40 - k * 4, 112, rgba(theme.light, 0.018));
    g.restore();
    // hologram mesh (half-res, flat-shaded)
    const hb = scratch('forge-holo', 112, 70);
    if (hb) {
      const f = hb.g;
      const ay = time * 0.65 * speed, ax = Math.sin(time * 0.4) * 0.35 + 0.45;
      const rot = (v, s) => {
        const [x, y, z] = v.map((q) => q * s);
        const X = x * Math.cos(ay) - z * Math.sin(ay); let Z = x * Math.sin(ay) + z * Math.cos(ay);
        const Y = y * Math.cos(ax) - Z * Math.sin(ax); Z = y * Math.sin(ax) + Z * Math.cos(ax);
        return [X, Y, Z];
      };
      const prj = (P, ox, oy, k) => P.map(([x, y]) => ({ x: ox + x * k, y: oy + y * k }));
      const shell = CUBE_V.map((v) => rot(v, 1.45));
      drawPolyhedron(f, prj(shell, 56, 33, 8), shell, CUBE_F, theme.light, { alpha: 0.18, backfaces: true });
      const core = CUBE_V.map((v) => rot(v, 1));
      drawPolyhedron(f, prj(core, 56, 33, 8), core, CUBE_F, theme.primary, { ridge: shade(theme.light, 0.6) });
      glow(f, 56, 33, 14, theme.light, 0.25);
      g.drawImage(hb.c, SF.cx - 112, 24, 224, 140);
    }
    for (let i = 0; i < skills.length; i++) {
      const ang = time * 1.1 * speed + (i * Math.PI * 2) / skills.length;
      const gx = SF.cx + Math.cos(ang) * 150, gy = 88 + Math.sin(ang * 2) * 5 + Math.sin(ang) * 14;
      const front = Math.sin(ang) > 0;
      const col = i % 2 ? '#FBBF24' : theme.primary;
      for (let k = 1; k < 12; k++) {
        const t = k / 12;
        if ((k + Math.floor(time * 10)) % 3 === 0) px(g, gx + (SF.cx - gx) * t, gy + (88 - gy) * t, 1, 1, rgba(theme.light, 0.5));
      }
      glow(g, gx, gy, 12, col, 0.4);
      const sc = front ? 2 : 1;
      bitmap(g, Math.round(gx - 3.5 * sc), Math.round(gy - 3.5 * sc), GEM, { l: '#FFFFFF', L: shade(col, 0.45), m: col, d: shade(col, -0.45) }, sc);
      gems.push({ x: gx, y: gy - 6 * sc, label: skills[i], front });
    }
    for (let k = 0; k < 3; k++) {
      const t = (time * 0.6 * speed + k / 3) % 1;
      pixRing(g, SF.cx, 180 - t * 40, 26 + k * 2, 6, rgba(theme.light, 0.7 * (1 - t)), 1, 2);
    }
    glow(g, SF.cx, 180, 46, theme.primary, 0.3, 0.3);
    for (let i = 0; i < 14; i++) {
      const t = (time * 0.3 + hash(i)) % 1;
      px(g, SF.cx + (hash(i * 3) - 0.5) * 70 + Math.sin(time * 2 + i) * 3, 184 - t * 120, 1, 1, rgba(i % 2 ? '#FDE68A' : theme.light, 1 - t));
    }
    const bob = Math.round(Math.sin(time * 3.5) * 3);
    drawAgent(g, assets, agent, SF.cx, 148 + bob, 2, 3 + fi(time * 6, 2), 0);
  }, (hi) => {
    for (const gm of gems) if (gm.front && Math.abs(gm.x - SF.cx) > 74) plaqueLabel(hi, gm.x, gm.y - 4, gm.label, { fontPx: 4.6, mono: true, h: 9, corner: 3.4 });
  });
}

// ════════════════════════════════════════════════════════════════
// 🎧 CR77 SOUND BOOTH — walnut slats, analog VU needles, rack spectrum, console
// ════════════════════════════════════════════════════════════════
const AS = { deskY: 178 };
const VU = [{ x: 98, y: 76 }, { x: 302, y: 76 }];
const SPK = [{ x: 58 }, { x: 356 }];

function paintStudioBack(g) {
  px(g, 0, 0, W, AS.deskY, '#0E0907');
  for (let x = 0; x < W; x += 8) {
    const base = shade('#6A4229', (hash(x) - 0.5) * 0.22);
    for (let y = 16; y < AS.deskY; y++) {
      let col = base;
      if (((x * 3 + Math.floor(y / (6 + (x % 5)))) % 7) === 0) col = shade(base, -0.18);
      g.fillStyle = col; g.fillRect(x, y, 6, 1);
    }
    px(g, x, 16, 1, AS.deskY - 16, shade(base, 0.25));
    px(g, x + 5, 16, 1, AS.deskY - 16, shade(base, -0.4));
    for (let k = 0; k < 8; k++) px(g, x + 1 + (k % 4), 20 + Math.floor(h2(x, k) * (AS.deskY - 30)), 1, 6 + (k % 3) * 3, shade(base, -0.22));
  }
  px(g, 0, 0, W, 16, '#151110'); px(g, 0, 15, W, 1, '#2A211C');
  for (let x = 30; x < W; x += 64) px(g, x, 12, 18, 2, '#FFE7B8');
  // acoustic foam wings (4-tone pyramids)
  for (const x0 of [0, 392]) for (let y = 30; y < AS.deskY; y += 12) for (let x = x0; x < x0 + 56; x += 12) {
    for (let yy = 0; yy < 12; yy++) for (let xx = 0; xx < 12; xx++) {
      const a = yy < xx, b = yy < 11 - xx;
      g.fillStyle = a && b ? '#3A3A44' : !a && !b ? '#141418' : a ? '#22222A' : '#2C2C35';
      g.fillRect(x + xx, y + yy, 1, 1);
    }
  }
  bevelBox(g, 186, 40, 76, 20, '#26262C');
  // rack spectrum monitor
  bevelBox(g, 148, 64, 152, 54, '#2B2F36');
  for (const rx of [150, 290]) { px(g, rx, 66, 8, 50, '#1E2228'); rivet(g, rx + 3, 70, '#8A93A0'); rivet(g, rx + 3, 110, '#8A93A0'); }
  px(g, 160, 70, 128, 42, '#04070A');
  for (let y = 72; y < 112; y += 5) for (let x = 162; x < 288; x += 8) px(g, x, y, 1, 1, '#0D1A16');
  // analog VU meter faces
  for (const v of VU) {
    bevelBox(g, v.x, v.y, 48, 40, '#5A3A26');
    ditherGradient(g, v.x + 4, v.y + 4, 40, 28, [[0, '#F8EED2'], [1, '#DCCB98']]);
    const cx = v.x + 24, cy = v.y + 32;
    for (let k = 0; k <= 10; k++) {
      const a = -Math.PI / 2 + (-0.95 + k * 0.19);
      const red = k >= 7;
      for (let r = red ? 15 : 17; r <= 20; r++) px(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, 1, red ? '#B91C1C' : '#2A2118');
    }
    for (let k = 0; k < 20; k++) { const a = -Math.PI / 2 + (0.38 + k * 0.03); px(g, cx + Math.cos(a) * 21, cy + Math.sin(a) * 21, 1, 1, '#B91C1C'); }
    bitmap(g, v.x + 20, v.y + 22, ['k.k.k.k', 'k.k.k.k', 'k.k.k.k', '.k..kk.'], { k: '#3A2A1A' });
    bevelBox(g, v.x + 16, v.y + 34, 16, 4, '#B8892E');
  }
  // walnut studio monitors
  for (const s of SPK) {
    const x = s.x, cx = x + 17;
    bevelBox(g, x, 70, 34, 84, '#4E3220');
    for (let k = 0; k < 6; k++) px(g, x + 3, 74 + k * 13, 28, 1, '#3E2718');
    for (let yy = -7; yy <= 7; yy++) for (let xx = -7; xx <= 7; xx++) {
      const d = Math.hypot(xx, yy);
      if (d <= 7) px(g, cx + xx, 92 + yy, 1, 1, d > 6 ? '#0A0A0C' : d > 4 ? '#2A2A30' : shade('#9AA3AE', -d * 0.12 - (xx + yy) * 0.03));
    }
    for (let yy = -14; yy <= 14; yy++) for (let xx = -14; xx <= 14; xx++) {
      const d = Math.hypot(xx, yy);
      if (d > 14) continue;
      const col = d > 12.5 ? '#0A0A0C' : d > 11 ? '#2C2C32' : d > 4.5 ? shade('#26262C', 0.25 - d * 0.03 + (BAYERISH(xx + 20, yy + 20) < 0.3 ? 0.06 : 0)) : shade('#3A3A42', 0.3 - (xx + yy) * 0.04);
      px(g, cx + xx, 128 + yy, 1, 1, col);
    }
    px(g, cx - 2, 126, 2, 1, '#C0C6CF');
  }
}
function paintStudioFront(g) {
  bevelBox(g, 0, AS.deskY, W, 8, '#7A4E30');
  woodPlanks(g, 0, AS.deskY + 8, W, H - AS.deskY - 8, { base: '#4E3120', plankH: 7, plankL: 110, seed: 41 });
  bevelBox(g, 56, AS.deskY + 6, 336, 52, '#8A93A0');
  for (let y = AS.deskY + 8; y < AS.deskY + 56; y += 2) px(g, 58, y, 332, 1, 'rgba(255,255,255,0.05)');
  const caps = ['#DC2626', '#2563EB', '#9CA3AF'];
  for (let i = 0; i < 12; i++) {
    const x = 64 + i * 27;
    px(g, x + 25, AS.deskY + 8, 1, 48, '#5A6370');
    for (let k = 0; k < 3; k++) bitmap(g, x + 2, AS.deskY + 10 + k * 8, ['.kkk.', 'kccck', 'kcwck', 'kccck', '.kkk.'], { k: '#1A1E24', c: caps[k], w: '#FFFFFF' });
    px(g, x + 12, AS.deskY + 12, 2, 40, '#0A0C10');
    bevelBox(g, x + 2, AS.deskY + 44, 7, 6, (i % 4 === 0) ? '#F59E0B' : '#4B5563');
  }
}

export function craftAudioStudio(ctx, w, h, time, assets, agent, drawAgent) {
  time = T(time);
  const lvl = (k) => 0.5 + 0.45 * Math.sin(time * (2.6 + k) + Math.sin(time * 7.3 + k) * 0.8);
  stage(ctx, w, h, (g) => {
    layer(g, 'studio-back-v1', paintStudioBack);
    const on = 0.75 + 0.25 * Math.sin(time * 5);
    px(g, 189, 43, 70, 14, shade('#B91C1C', -0.6 + on * 0.5));
    glow(g, 224, 50, 50, '#FF3030', 0.25 * on, 0.5);
    for (let i = 0; i < 16; i++) {
      const v = 0.25 + 0.72 * Math.abs(Math.sin(time * (3.2 + (i % 4) * 0.9) + i * 0.7));
      const blocks = Math.round(v * 9);
      for (let b = 0; b < blocks; b++) px(g, 164 + i * 8, 106 - b * 4, 6, 3, b >= 7 ? '#EF4444' : b >= 5 ? '#FACC15' : '#22C55E');
      const peak = Math.min(9, Math.max(blocks, Math.round((0.3 + 0.7 * Math.abs(Math.sin(time * 1.1 + i))) * 9)));
      px(g, 164 + i * 8, 106 - peak * 4 + 2, 6, 1, '#E5E7EB');
    }
    glow(g, 224, 90, 70, '#22C55E', 0.05);
    VU.forEach((v, k) => {
      const cx = v.x + 24, cy = v.y + 32;
      const a = -Math.PI / 2 - 0.95 + lvl(k) * 1.9;
      glow(g, cx, v.y + 18, 22, '#FFD58A', 0.18);
      pixLine(g, cx + 1, cy + 1, cx + 1 + Math.cos(a) * 19, cy + 1 + Math.sin(a) * 19, 'rgba(60,40,20,0.35)');
      pixLine(g, cx, cy, cx + Math.cos(a) * 19, cy + Math.sin(a) * 19, '#141414');
      px(g, cx - 2, cy - 1, 5, 3, '#2A2118');
    });
    if (Math.sin(time * 14) > 0.4) for (const s of SPK) pixRing(g, s.x + 17, 128, 10, 10, 'rgba(255,255,255,0.12)', 1, 1);
    // agent (with headphones) sits behind the console
    drawAgent(g, assets, agent, 224, 152, 2, 3 + fi(time * 5, 2), 0);
    layer(g, 'studio-front-v1', paintStudioFront);
    for (let i = 0; i < 12; i++) {
      const x = 64 + i * 27;
      const fy = AS.deskY + 14 + Math.round((0.5 + 0.5 * Math.sin(time * 1.4 + i)) * 26);
      bevelBox(g, x + 9, fy, 8, 5, '#E5E7EB');
      px(g, x + 9, fy + 2, 8, 1, '#111827');
      const m = Math.round(lvl(i * 0.37) * 10);
      for (let b = 0; b < 10; b++) px(g, x + 19, AS.deskY + 50 - b * 4, 3, 3, b < m ? (b >= 8 ? '#EF4444' : b >= 6 ? '#FACC15' : '#22C55E') : '#1F2933');
    }
    // CR77 ribbon mic on a boom arm
    bevelBox(g, 290, 120, 4, AS.deskY - 120, '#3A3E46');
    bevelBox(g, 276, 118, 18, 4, '#3A3E46');
    bevelBox(g, 286, AS.deskY - 3, 12, 4, '#2A2E36');
    const mx = 262, my = 120;
    bitmap(g, mx - 2, my + 4, ['kk..............kk', 'k................k', 'k................k', 'k................k', '.k..............k.', '..kkkkkkkkkkkkkk..'], { k: '#30343B' });
    const chrome = ['#4A525E', '#7A838F', '#B7C0CA', '#E9EEF2', '#C4CCD5', '#8A939F', '#5C6470'];
    for (let yy = 0; yy < 30; yy++) {
      const cap = yy < 3 ? 3 - yy : yy > 26 ? yy - 26 : 0;
      for (let xx = cap; xx < 14 - cap; xx++) px(g, mx + xx, my + yy, 1, 1, chrome[Math.min(6, Math.floor((xx / 14) * 7))]);
      if (yy > 4 && yy < 24 && yy % 2 === 0) px(g, mx + 2, my + yy, 10, 1, 'rgba(20,24,30,0.55)');
    }
    px(g, mx + 4, my + 25, 6, 2, '#B91C1C');
  }, (hi) => {
    hi.font = font(900, 8, true);
    hi.textAlign = 'center';
    shadowText(hi, 'ON AIR', 224, 53, '#FFE4E4', 'rgba(80,0,0,0.9)');
    hi.textAlign = 'left';
    plaqueLabel(hi, 316, 164, 'CR77 MIC', { fontPx: 4.8, mono: true, h: 9, corner: 3.4 });
    plaqueLabel(hi, 224, AS.deskY + 63, '🎚️ CR77 마스터 버스', { fontPx: 5, h: 10, corner: 3.6 });
  });
}

// ════════════════════════════════════════════════════════════════
// 🚗 TESLA HIGHWAY — dithered dusk, textured asphalt, filled lane paint, pixel dash HUD
// ════════════════════════════════════════════════════════════════
const TS = { horizon: 150 };
const roadHalf = (y) => 20 + ((y - TS.horizon) / (H - TS.horizon)) * (W * 0.44);

function paintTeslaStatic(g) {
  ditherGradient(g, 0, 0, W, TS.horizon, [[0, '#06081A'], [0.55, '#211546'], [0.85, '#5A2357'], [1, '#8A3358']]);
  for (let i = 0; i < 90; i++) px(g, h2(i, 1, 1) * W, h2(1, i, 1) * 90, 1, 1, h2(i, 4) > 0.75 ? '#FFFFFF' : '#8B86C8');
  const sx = 224, sy = 118, sr = 34;
  for (let dy = -sr; dy <= sr; dy++) {
    const s = Math.round(Math.sqrt(sr * sr - dy * dy));
    const t = (dy + sr) / (sr * 2);
    if (dy > 2 && ((dy - 2) % 6) < (1 + Math.floor(t * 3))) continue;
    px(g, sx - s, sy + dy, s * 2, 1, t < 0.5 ? mix('#FDE047', '#F97316', t * 2) : mix('#F97316', '#EC4899', (t - 0.5) * 2));
  }
  for (let x = 0; x < W; x++) {
    const m1 = 16 + Math.round(Math.abs(Math.sin(x * 0.021)) * 18 + Math.sin(x * 0.11) * 3);
    px(g, x, TS.horizon - m1, 1, m1, '#2A1A44');
    px(g, x, TS.horizon - m1, 1, 1, '#4A2E6A');
  }
  const bld = [[8, 30, 22], [34, 44, 26], [64, 24, 22], [92, 52, 28], [124, 32, 24], [292, 36, 26], [322, 56, 30], [356, 30, 24], [384, 46, 32], [420, 28, 24]];
  for (const [bx, bh, bw] of bld) {
    px(g, bx, TS.horizon - bh, bw, bh, '#120F26');
    px(g, bx, TS.horizon - bh, 1, bh, '#2A2350');
    for (let wy = TS.horizon - bh + 4; wy < TS.horizon - 3; wy += 4) for (let wx = bx + 3; wx < bx + bw - 3; wx += 4) {
      if (h2(wx, wy) > 0.55) px(g, wx, wy, 2, 2, h2(wy, wx) > 0.6 ? '#FCD34D' : '#7DD3FC');
    }
    px(g, bx + bw / 2, TS.horizon - bh - 4, 1, 4, '#3A3060');
  }
  for (let y = TS.horizon; y < H; y++) {
    const half = roadHalf(y), t = (y - TS.horizon) / (H - TS.horizon);
    for (let x = 0; x < W; x++) {
      const dx = Math.abs(x - 224);
      let col;
      if (dx > half + 6) col = shade('#0C0E18', (h2(x, y) - 0.5) * 0.3 - (1 - t) * 0.2);
      else if (dx > half) col = ((y + Math.floor(dx)) % 4 < 2) ? '#B91C1C' : '#E5E7EB';
      else if (dx > half * 0.93) col = '#D9DEE6';
      else if (dx < Math.max(1, half * 0.02) + 1) col = '#F5C542';
      else {
        const n = h2(x, y, 5);
        col = shade('#1E2330', (n - 0.5) * 0.25 - (1 - t) * 0.35 + (Math.abs(dx - half * 0.5) < half * 0.08 ? -0.08 : 0));
        if (n > 0.97) col = '#3A4050';
      }
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
  }
}

export function craftTeslaHighway(ctx, w, h, time, assets, agent, theme, mph, drawAgent) {
  time = T(time);
  const carX = Math.round(224 + Math.sin(time * 1.8) * 26);
  const carY0 = Math.round(H * 0.74);
  stage(ctx, w, h, (g) => {
    layer(g, 'tesla-v1', paintTeslaStatic);
    const scroll = (time * 3.8) % 1;
    for (let i = 0; i < 10; i++) {
      const t1 = (i + scroll) / 10, t2 = Math.min(1, t1 + 0.045);
      const y1 = TS.horizon + t1 * t1 * (H - TS.horizon), y2 = TS.horizon + t2 * t2 * (H - TS.horizon);
      for (let y = Math.round(y1); y < y2; y++) {
        const half = roadHalf(y), wd = Math.max(1, Math.round(1 + ((y - TS.horizon) / (H - TS.horizon)) * 4));
        for (const sgn of [-1, 1]) px(g, 224 + sgn * half * 0.5 - wd / 2, y, wd, 1, '#E5E7EB');
      }
      const y = Math.round(y1);
      const half = roadHalf(y);
      const poleH = Math.round(4 + t1 * t1 * 46);
      for (const sgn of [-1, 1]) {
        const lx = Math.round(224 + sgn * (half + 10 + t1 * 14));
        px(g, lx, y - poleH, Math.max(1, Math.round(t1 * 3)), poleH, '#3A4252');
        const arm = Math.round(2 + t1 * 12);
        px(g, sgn < 0 ? lx : lx - arm, y - poleH, arm, Math.max(1, Math.round(t1 * 2)), '#3A4252');
        const hx = sgn < 0 ? lx + arm : lx - arm;
        px(g, hx - 1, y - poleH, Math.max(2, Math.round(t1 * 5)), Math.max(1, Math.round(t1 * 2)), '#FFF1C2');
        glow(g, hx, y - poleH + 2, 6 + t1 * 26, '#FFD27A', 0.25 + t1 * 0.2);
        glow(g, hx, y - 1, 6 + t1 * 30, '#FFD27A', 0.08 + t1 * 0.1, 0.35);
        px(g, 224 + sgn * (half + 3), y - Math.round(t1 * 6), Math.max(1, Math.round(t1 * 2)), Math.round(1 + t1 * 6), '#8A93A0');
      }
    }
    for (let y = TS.horizon + 2; y < H; y++) {
      const half = roadHalf(y), t = (y - TS.horizon) / (H - TS.horizon);
      const rh = Math.round(t * 6);
      for (const sgn of [-1, 1]) px(g, 224 + sgn * (half + 3) - (sgn < 0 ? 1 : 0), y - rh, 1 + Math.round(t), 1, '#B7C0CA');
    }
    // Cybertruck — crisp pixel polygons, panel seams, rolling tyre treads
    const carY = carY0 + (Math.sin(time * 28) > 0 ? 1 : 0);
    glow(g, carX, carY + 18, 56, theme.primary, 0.45, 0.22);
    for (const sx of [-42, 29]) {
      px(g, carX + sx, carY + 6, 13, 14, '#09090B');
      for (let k = 0; k < 4; k++) px(g, carX + sx + 1, carY + 7 + fi(k * 4 + time * 40, 13), 11, 1, '#1F1F24');
      px(g, carX + sx, carY + 6, 13, 1, '#27272A');
    }
    const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(carX + x, carY + y) : g.moveTo(carX + x, carY + y))); g.closePath(); g.fill(); };
    poly([[-38, 12], [-42, -6], [-24, -24], [24, -24], [42, -6], [38, 12]], '#8D99A8');
    poly([[-40, -6], [-24, -24], [24, -24], [40, -6]], '#C9D1DB');
    poly([[-24, -24], [24, -24], [20, -21], [-20, -21]], '#EEF2F6');
    pixLine(g, carX - 38, carY + 4, carX + 38, carY + 4, '#6B7684');
    pixLine(g, carX - 12, carY - 4, carX - 12, carY + 11, '#6B7684');
    pixLine(g, carX + 12, carY - 4, carX + 12, carY + 11, '#6B7684');
    px(g, carX - 22, carY - 20, 44, 12, '#0B1220');
    g.save(); g.beginPath(); g.rect(carX - 21, carY - 19, 42, 11); g.clip();
    drawAgent(g, assets, agent, carX, carY - 7, 1, 1, 1);
    g.restore();
    px(g, carX - 21, carY - 19, 10, 1, 'rgba(255,255,255,0.35)');
    px(g, carX - 38, carY - 5, 76, 3, '#EF4444'); px(g, carX - 34, carY - 4, 68, 1, '#FECACA');
    glow(g, carX, carY - 4, 46, '#FF3B3B', 0.35, 0.25);
    bevelBox(g, carX - 14, carY + 1, 28, 8, '#0E1210', { edge: '#2E3A30', light: '#3A463C', dark: '#060806' });
    for (let i = 0; i < 10; i++) {
      const t = (time * 2 + hash(i)) % 1;
      px(g, carX + (hash(i * 3) - 0.5) * 80, carY + 18 + t * 20, 1, 1, rgba('#9AA3AE', 0.5 * (1 - t)));
    }
  }, (hi) => {
    hi.font = font(800, 4.8, true);
    hi.fillStyle = '#E2F0D9';
    hi.textAlign = 'center';
    hi.fillText('RTX·AI', carX, carY0 + 7);
    hi.textAlign = 'left';
    // pixel cyber dash HUD on a 9-slice plaque
    const bx = W - 116, by = H - 76, bw = 110, bh = 44;
    const { ix, iy, iw } = drawHudPlaque(hi, bx, by, bw, bh, { corner: 9, accent: theme.primary });
    const segs = 18, frac = Math.min(1, Math.max(0, (mph - 60) / 140));
    for (let k = 0; k < segs; k++) {
      const a = Math.PI * (1.05 + (k / (segs - 1)) * 0.9);
      const cx = ix + iw - 22, cy = iy + 28;
      hi.fillStyle = k / segs < frac ? (k > segs * 0.78 ? '#EF4444' : k > segs * 0.55 ? '#FACC15' : theme.light) : 'rgba(255,255,255,0.12)';
      hi.fillRect(Math.round(cx + Math.cos(a) * 17) - 1, Math.round(cy + Math.sin(a) * 17) - 1, 3, 3);
    }
    hi.font = font(900, 13, true);
    shadowText(hi, String(mph), ix + 4, iy + 18, '#FFFFFF');
    hi.font = font(800, 5, true);
    hi.fillStyle = '#CFE8B8';
    hi.fillText('MPH · FSD ON', ix + 4, iy + 27);
  });
}
