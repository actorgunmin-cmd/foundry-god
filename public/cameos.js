// ============================================================================
//  FOUNDRY GOD — 15 Wild Surprise Encounters + Hermes Space Marine Drop-Pod
//  Combat Director (CameoDirector)
//
//  Pure browser ES module, zero imports. Runs inside the 640×384 HQ campus canvas.
//
//  Engine contract:
//    director.update(dt, { time, weather, actors, jensen, pets, vfx, triggerShake, onEvent })
//    director.drawUnder(ctx, time)   // before characters (shadows, craters, floor rings)
//    director.drawOver(ctx, time)    // after characters (sprites, beams, bubbles)
//    director.handleClick(wx, wy, ctxInfo) -> { hit, cameoId, rewardGp, message }
//    director.setPointer(wx, wy)     // optional: lets the Mimic chase the live cursor
//
//  onEvent is called with ONE object: { type: 'cameo_spawn' | 'cameo_end' |
//  'cameo_click', cameoId, icon, name, rewardGp?, message? }
// ============================================================================

// Expanded HQ campus: 40 × 24 tiles of 16px.
const WORLD_W = 640;
const WORLD_H = 384;
const TILE = 16;
const REACTOR = { x: 200, y: 176 };                         // Central Blackwell Reactor Plaza (cols 11..13, rows 10..11)
const PLAZA = { x0: 160, x1: 320, y0: 160, y1: 240 };       // open plaza floor around the reactor
const FOUNDRY = { x0: 16, x1: 396, y0: 32, y1: 368 };       // GPU floor (west + centre)
const DOOR = { x: 400, y: 168, upper: [128, 208], lower: [272, 320] }; // main corridor doorways (col 25)
const LOUNGE = { x0: 416, x1: 616, y0: 32, y1: 200 };       // East Lounge & Cafe / Arcade
const RESTROOM = { x0: 416, x1: 528, y0: 224, y1: 368 };    // 화장실
const TERRACE = { x0: 544, x1: 616, y0: 224, y1: 368 };     // 흡연장 (outdoor smoking terrace / garden)
const WINDOW = { x0: 72, x1: 340, y0: 8, y1: 29 };          // top panoramic window
const ZONES = { REACTOR, PLAZA, FOUNDRY, DOOR, LOUNGE, RESTROOM, TERRACE, WINDOW };
// keep floor props off the reactor block itself
const offReactor = (x, y, pad = 34) => (Math.abs(x - REACTOR.x) < pad + 16 && Math.abs(y - REACTOR.y) < pad ? x + (x < REACTOR.x ? -1 : 1) * (pad + 40) : x);
const FONT_KR = '"Pretendard", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

// ----------------------------------------------------------------------------
//  Catalog
// ----------------------------------------------------------------------------
export const CAMEO_CATALOG = [
  { id: 'hermes_marine', icon: '🔫', name: '헤르메스 스페이스 마린', tagline: '궤도 강하 포드 착륙! 스팀팩 ON — 에러 저글링 박멸 작전!', color: '#60A5FA', duration: 14 },
  { id: 'dragon', icon: '🐉', name: '고대 파이어 드래곤', tagline: '원자로 위를 선회하며 불꽃 브레스를 뿜는다!', color: '#F97316', duration: 12 },
  { id: 'gollum', icon: '💍', name: '골롬', tagline: '"마이 프레셔스 토큰..." 100K 토큰 반지를 노린다!', color: '#FDE047', duration: 13 },
  { id: 'harry_potter', icon: '⚡', name: '해리포터 마법사 & 골든 스니치', tagline: '빗자루를 타고 ⚡ CACHE HIT 스니치를 추격!', color: '#FBBF24', duration: 12 },
  { id: 'gandalf', icon: '🧙', name: '간달프', tagline: '"YOU SHALL NOT PASS!" StackOverflow 버그 떼 증발!', color: '#E5E7EB', duration: 11 },
  { id: 'ufo', icon: '🛸', name: 'UFO 외계인 납치 광선', tagline: '"지구인 코드 너무 얽혀있어..." 트랙터 빔 가동!', color: '#4ADE80', duration: 11 },
  { id: 'kaiju', icon: '🦖', name: '거대 픽셀 괴수 창밖 출몰', tagline: '파노라마 창밖에 괴수가! 아토믹 블루 브레스 충전 중!', color: '#22D3EE', duration: 10.5 },
  { id: 'totoro', icon: '☔', name: '비 오는 날 숲의 정령', tagline: '나뭇잎 우산을 쓴 숲의 정령과 마쿠로쿠로스케 4형제', color: '#86EFAC', duration: 14 },
  { id: 'warp_pipe', icon: '🍄', name: '초록 워프 파이프', tagline: '바닥에서 솟은 파이프! 황금 코인 분수 + 냠냠 버그', color: '#22C55E', duration: 12 },
  { id: 'ninja', icon: '🥷', name: '그림자 분신 닌자 3인방', tagline: '연막 펑! Z자 대시 + 시안 카타나 참격!', color: '#22D3EE', duration: 10 },
  { id: 'matrix', icon: '🕶️', name: '매트릭스 불릿타임', tagline: '초록 코드 비 + 슬로모션 429 RATE LIMIT 탄환!', color: '#22C55E', duration: 10 },
  { id: 'lightsaber', icon: '⚔️', name: '광선검 버그 결투', tagline: '"내가 네 리포지토리다..." 블루 vs 크림슨!', color: '#60A5FA', duration: 10 },
  { id: 'akira', icon: '🏍️', name: '네온 사이버 바이크 드리프트', tagline: '붉은 네온 테일라이트 리본을 남기는 파워 슬라이드!', color: '#EF4444', duration: 8 },
  { id: 'mimic', icon: '🎁', name: '황금 보물상자 미믹', tagline: '"클릭해봐!" 보물일까... 미믹일까?', color: '#F59E0B', duration: 15 },
  { id: 'keynote', icon: '🎤', name: '젠슨 황 9초 즉흥 키노트', tagline: '스포트라이트 + 황금 블랙웰 웨이퍼 "THE MORE YOU BUY!"', color: '#76B900', duration: 9 },
];

const CATALOG_BY_ID = Object.fromEntries(CAMEO_CATALOG.map((d) => [d.id, d]));

// ----------------------------------------------------------------------------
//  Math helpers
// ----------------------------------------------------------------------------
const R = Math.round;
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const easeOutBack = (t) => { t = clamp(t, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const crossed = (c, at) => c.prevT < at && c.t >= at;
const inBox = (wx, wy, x, y, w, h) => wx >= x && wx <= x + w && wy >= y && wy <= y + h;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const moveToward = (v, target, step) => (Math.abs(target - v) <= step ? target : v + Math.sign(target - v) * step);

const _rgb = new Map();
function hexA(hex, a) {
  let rgb = _rgb.get(hex);
  if (!rgb) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
    const n = parseInt(h, 16) || 0;
    rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    _rgb.set(hex, rgb);
  }
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
}

// ----------------------------------------------------------------------------
//  Pixel drawing helpers (all crisp, integer-aligned fillRects)
// ----------------------------------------------------------------------------
function px(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(R(x), R(y), w, h);
}

function disc(g, cx, cy, r, color) {
  g.fillStyle = color;
  const ir = Math.floor(r);
  const rr = r * r;
  const X = R(cx), Y = R(cy);
  for (let dy = -ir; dy <= ir; dy++) {
    const w = Math.round(Math.sqrt(Math.max(0, rr - dy * dy)));
    g.fillRect(X - w, Y + dy, w * 2 + 1, 1);
  }
}

function oval(g, cx, cy, rx, ry, color) {
  if (rx <= 0 || ry <= 0) return;
  g.fillStyle = color;
  const iry = Math.max(0, Math.floor(ry));
  const X = R(cx), Y = R(cy);
  for (let dy = -iry; dy <= iry; dy++) {
    const k = 1 - (dy * dy) / (ry * ry);
    if (k < 0) continue;
    const w = Math.round(rx * Math.sqrt(k));
    g.fillRect(X - w, Y + dy, w * 2 + 1, 1);
  }
}

function ring(g, cx, cy, rx, ry, color, thick = 1) {
  g.fillStyle = color;
  const steps = Math.max(16, Math.ceil((rx + ry) * 2.2));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * TAU;
    g.fillRect(R(cx + Math.cos(a) * rx), R(cy + Math.sin(a) * ry), thick, thick);
  }
}

function line(g, x0, y0, x1, y1, color, w = 1) {
  g.fillStyle = color;
  const dx = x1 - x0, dy = y1 - y0;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  const o = (w - 1) / 2;
  for (let i = 0; i <= n; i++) g.fillRect(R(x0 + (dx * i) / n - o), R(y0 + (dy * i) / n - o), w, w);
}

function sprite(g, rows, pal, x, y, flip = false) {
  let w = 0;
  for (const r of rows) if (r.length > w) w = r.length;
  const X = R(x), Y = R(y);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.' || ch === ' ') continue;
      const col = pal[ch];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(X + (flip ? w - 1 - c : c), Y + r, 1, 1);
    }
  }
}

function glow(g, x, y, r, color, alpha = 1, additive = true) {
  if (!(r > 0) || alpha <= 0) return;
  g.save();
  g.globalAlpha *= clamp(alpha, 0, 1);
  if (additive) g.globalCompositeOperation = 'lighter';
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, hexA(color, 0.9));
  gr.addColorStop(0.45, hexA(color, 0.35));
  gr.addColorStop(1, hexA(color, 0));
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
}

function tinyText(g, text, x, y, color, size = 4, align = 'center', outline = '#0B0F19') {
  g.save();
  g.font = `bold ${size}px "Press Start 2P", ${FONT_KR}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  const X = R(x), Y = R(y);
  if (outline) {
    g.fillStyle = outline;
    g.fillText(text, X - 1, Y); g.fillText(text, X + 1, Y);
    g.fillText(text, X, Y - 1); g.fillText(text, X, Y + 1);
  }
  g.fillStyle = color;
  g.fillText(text, X, Y);
  g.restore();
}

function sparkleStar(g, x, y, s, color, core = '#FFFFFF') {
  const X = R(x), Y = R(y);
  g.fillStyle = color;
  g.fillRect(X - s, Y, s * 2 + 1, 1);
  g.fillRect(X, Y - s, 1, s * 2 + 1);
  g.fillStyle = core;
  g.fillRect(X, Y, 1, 1);
}

// Crisp Korean pixel speech bubble with cameo-colored accent stripe + tail.
function speechBubble(g, x, y, text, opt = {}) {
  g.save();
  const size = opt.size || 6;
  g.font = `bold ${size}px ${FONT_KR}`;
  const tw = Math.ceil(g.measureText(text).width);
  const w = tw + 8;
  const h = size + 5;
  const ax = R(clamp(x, 6, WORLD_W - 6));
  let bx = R(clamp(x - w / 2, 2, WORLD_W - w - 2));
  let by = R(clamp(y - h - 4, 2, WORLD_H - h - 6));
  const border = opt.border || '#0F172A';
  const bg = opt.bg || '#FFFFFF';
  const accent = opt.accent || '#76B900';
  const alpha = opt.alpha ?? 1;
  g.globalAlpha *= alpha;
  // drop shadow
  g.fillStyle = 'rgba(2,6,23,0.35)';
  g.fillRect(bx + 2, by + 2, w, h);
  // outline (rounded-corner pixel box)
  g.fillStyle = border;
  g.fillRect(bx + 1, by - 1, w - 2, h + 2);
  g.fillRect(bx - 1, by + 1, w + 2, h - 2);
  g.fillRect(bx, by, w, h);
  // fill
  g.fillStyle = bg;
  g.fillRect(bx + 1, by, w - 2, h);
  g.fillRect(bx, by + 1, w, h - 2);
  // accent stripe + gloss
  g.fillStyle = accent;
  g.fillRect(bx + 1, by, w - 2, 1);
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.fillRect(bx + 2, by + 1, Math.max(2, w - 4), 1);
  // tail
  const tx = clamp(ax, bx + 4, bx + w - 5);
  g.fillStyle = border;
  g.fillRect(tx - 2, by + h, 5, 1);
  g.fillRect(tx - 1, by + h + 1, 3, 1);
  g.fillRect(tx, by + h + 2, 1, 1);
  g.fillStyle = bg;
  g.fillRect(tx - 1, by + h - 1, 3, 1);
  g.fillRect(tx, by + h, 1, 1);
  // text
  g.fillStyle = opt.color || '#0F172A';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, bx + w / 2, by + h / 2 + 0.5);
  g.restore();
}

// ----------------------------------------------------------------------------
//  Local per-cameo particle system (casings, embers, smoke, coins, glyphs...)
// ----------------------------------------------------------------------------
function addFx(c, p) {
  const f = {
    x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, life: 1, size: 1, grow: 0,
    color: '#FFFFFF', kind: 'sq', floor: null, bounce: 0.4, rot: 0, vr: 0,
    add: false, layer: 'over', text: '',
  };
  Object.assign(f, p);
  f.max = f.max ?? f.life;
  c.fx.push(f);
  if (c.fx.length > 700) c.fx.splice(0, c.fx.length - 700);
  return f;
}

function updateFx(c, dt) {
  const list = c.fx;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) { list.splice(i, 1); continue; }
    p.vy += p.g * dt;
    if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    if (p.floor != null && p.y > p.floor) {
      p.y = p.floor;
      if (Math.abs(p.vy) > 14) { p.vy = -p.vy * p.bounce; p.vx *= 0.65; }
      else { p.vy = 0; p.vx *= 0.8; p.g = 0; }
    }
  }
}

const EMBER_RAMP = ['#57534E', '#B91C1C', '#EA580C', '#FB923C', '#FDE047', '#FFFBEB'];

function drawFx(g, c, layer) {
  for (const p of c.fx) {
    if (p.layer !== layer) continue;
    const f = clamp(p.life / p.max, 0, 1);
    g.save();
    if (p.add) g.globalCompositeOperation = 'lighter';
    switch (p.kind) {
      case 'smoke': {
        g.globalAlpha = f * 0.55;
        disc(g, p.x, p.y, p.size + (1 - f) * p.grow, p.color);
        break;
      }
      case 'ember': {
        const idx = clamp(Math.floor(f * EMBER_RAMP.length), 0, EMBER_RAMP.length - 1);
        const col = EMBER_RAMP[idx];
        const s = Math.max(1, R(p.size + (1 - f) * p.grow));
        g.globalAlpha = idx === 0 ? f * 2.2 : 1;
        g.fillStyle = col;
        g.fillRect(R(p.x - s / 2), R(p.y - s / 2), s, s);
        break;
      }
      case 'casing': {
        g.globalAlpha = Math.min(1, f * 3);
        const flip = Math.floor(p.rot) % 2 === 0;
        g.fillStyle = '#7C5A0B';
        g.fillRect(R(p.x), R(p.y), flip ? 3 : 1, flip ? 1 : 3);
        g.fillStyle = '#FCD34D';
        g.fillRect(R(p.x), R(p.y), flip ? 2 : 1, flip ? 1 : 2);
        break;
      }
      case 'spark': {
        g.globalAlpha = f;
        line(g, p.x, p.y, p.x - p.vx * 0.025, p.y - p.vy * 0.025, p.color);
        g.fillStyle = '#FFFFFF';
        g.fillRect(R(p.x), R(p.y), 1, 1);
        break;
      }
      case 'coin': {
        g.globalAlpha = Math.min(1, f * 3);
        drawCoin(g, p.x, p.y, p.rot);
        break;
      }
      case 'star': {
        g.globalAlpha = f;
        sparkleStar(g, p.x, p.y, Math.max(1, R(p.size * f + 0.4)), p.color);
        break;
      }
      case 'text': {
        g.globalAlpha = Math.min(1, f * 2);
        tinyText(g, p.text, p.x, p.y, p.color, p.size || 5);
        break;
      }
      case 'drop': {
        g.globalAlpha = 0.8;
        g.fillStyle = p.color;
        g.fillRect(R(p.x), R(p.y), 1, 3);
        break;
      }
      case 'leaf': {
        g.globalAlpha = Math.min(1, f * 2);
        g.fillStyle = p.color;
        const s = Math.sin(p.rot) > 0;
        g.fillRect(R(p.x), R(p.y), s ? 3 : 1, s ? 1 : 2);
        break;
      }
      case 'acorn': {
        g.globalAlpha = Math.min(1, f * 3);
        px(g, p.x - 1, p.y - 2, 3, 1, '#78350F');
        px(g, p.x - 1, p.y - 1, 3, 2, '#B45309');
        px(g, p.x, p.y + 1, 1, 1, '#92400E');
        break;
      }
      case 'gem': {
        g.globalAlpha = Math.min(1, f * 3);
        px(g, p.x - 1, p.y, 3, 1, p.color);
        px(g, p.x, p.y - 1, 1, 3, p.color);
        px(g, p.x, p.y, 1, 1, '#FFFFFF');
        break;
      }
      case 'ring': {
        g.globalAlpha = f * 0.9;
        const r = p.size + (1 - f) * p.grow;
        ring(g, p.x, p.y, r * (p.sx ?? 1), r * (p.sy ?? 1), p.color);
        break;
      }
      default: {
        g.globalAlpha = f;
        const s = Math.max(1, R(p.size + (1 - f) * p.grow));
        g.fillStyle = p.color;
        g.fillRect(R(p.x - s / 2), R(p.y - s / 2), s, s);
      }
    }
    g.restore();
  }
}

function drawCoin(g, x, y, spin) {
  const w = Math.max(0, Math.round(Math.abs(Math.cos(spin)) * 2.5));
  const X = R(x), Y = R(y);
  g.fillStyle = '#92400E';
  g.fillRect(X - w - 1, Y - 3, w * 2 + 3, 7);
  g.fillStyle = '#F59E0B';
  g.fillRect(X - w, Y - 3, w * 2 + 1, 7);
  g.fillRect(X - w - 1, Y - 2, w * 2 + 3, 5);
  g.fillStyle = '#FDE68A';
  g.fillRect(X - w, Y - 2, Math.max(1, w), 3);
  if (w >= 2) { g.fillStyle = '#B45309'; g.fillRect(X, Y - 1, 1, 3); }
}

// ----------------------------------------------------------------------------
//  Actor helpers
// ----------------------------------------------------------------------------
function actorList(ctx) {
  const a = ctx?.actors;
  if (!a) return [];
  let arr;
  try {
    if (Array.isArray(a)) arr = a;
    else if (a instanceof Map) arr = [...a.values()];
    else if (typeof a[Symbol.iterator] === 'function') arr = Array.from(a);
    else if (typeof a === 'object') arr = Object.values(a);
    else return [];
  } catch { return []; }
  return arr
    .map((e) => (Array.isArray(e) ? e[1] : e))
    .filter((e) => e && typeof e.x === 'number' && typeof e.y === 'number');
}

function emote(ent, text, ttl = 2.2, hop = 0) {
  if (!ent) return;
  try {
    ent.emote = text;
    ent.emoteTimer = ttl;
    if (hop && !(ent.z > 0)) ent.vz = hop;
  } catch { /* frozen actor objects are fine */ }
}

function reactNear(ctx, x, y, r, text, hop = 0, seen = null) {
  for (const a of actorList(ctx)) {
    if (dist(a.x + 8, a.y + 4, x, y) > r) continue;
    if (seen) { if (seen.has(a)) continue; seen.add(a); }
    emote(a, text, 2.2, hop);
  }
}

const shake = (ctx, mag, dur) => { try { ctx?.triggerShake?.(mag, dur); } catch { /* noop */ } };

// ----------------------------------------------------------------------------
//  Shared sprite: Error Zergling / Bug
// ----------------------------------------------------------------------------
const BUG_PAL = { K: '#1A0505', R: '#DC2626', r: '#7F1D1D', L: '#F87171', E: '#FEF08A', W: '#FFE4E6', C: '#FCA5A5' };
const BUG_A = [
  '...KK.KK..',
  '..KRRKRRK.',
  '.KRLLRRRRK',
  'KCKRLRREEK',
  '.KRRRRRRK.',
  '..KrKrKrK.',
  '.K.K..K.K.',
];
const BUG_B = [
  '...KK.KK..',
  '..KRRKRRK.',
  '.KRLLRRRRK',
  'KCKRLRREEK',
  '.KRRRRRRK.',
  '..KrKrKrK.',
  '..K.KK.K..',
];

function drawBug(g, x, y, t, face = 1, label = '', hitFlash = 0) {
  const bob = Math.sin(t * 9) * 1.2;
  glow(g, x, y + 1, 9, '#EF4444', 0.45);
  // shadow-free hover wings
  const wingUp = Math.sin(t * 40) > 0;
  g.save();
  g.globalAlpha *= 0.7;
  px(g, x - 3, y - 6 + bob - (wingUp ? 1 : 0), 3, wingUp ? 3 : 2, '#FECACA');
  px(g, x + 1, y - 6 + bob - (wingUp ? 1 : 0), 3, wingUp ? 3 : 2, '#FECACA');
  g.restore();
  sprite(g, Math.sin(t * 16) > 0 ? BUG_A : BUG_B, hitFlash > 0 ? { K: '#FFFFFF', R: '#FFFFFF', r: '#FFFFFF', L: '#FFFFFF', E: '#FFFFFF', W: '#FFFFFF', C: '#FFFFFF' } : BUG_PAL, x - 5, y - 4 + bob, face < 0);
  if (label) tinyText(g, label, x, y - 9 + bob, '#FCA5A5', 4);
}

// ============================================================================
//  1. HERMES SPACE MARINE — drop pod + stimpack + gauss rifle
// ============================================================================
const MARINE_PAL = { K: '#0B1220', D: '#1E3A6E', A: '#2F62B0', L: '#6FA0E0', W: '#D6E7FF', V: '#F59E0B', v: '#FEF3C7', H: '#FBBF24', R: '#EF4444' };
const MARINE_BODY = [
  '......KKKKK.....',
  '.....KLLWLAK....',
  '....KLWLLAADK...',
  '....KAAVVVVvK...',
  '....KDAVvvVVK...',
  '..KKKKDAAAADKK..',
  '.KLWLLKDDDKLWLK.',
  'KLWLLAAKAAKLLLAK',
  'KAAAAADKHHKAAADK',
  'KDDDDDKAHHAKDDDK',
  '.KKKKKAAAAAAKKK.',
  '....KDAAAAAADK..',
  '....KDRRRRRRDK..',
  '....KDDKHKDDDK..',
  '....KAAK.KAAK...',
  '....KDDK.KDDK...',
];
const MARINE_STIM_PAL = { ...MARINE_PAL, L: '#93B8EE', W: '#FFFFFF', V: '#F87171', v: '#FFE4E6' };

function drawMarine(g, x, y, face, t, opts) {
  const { walking = false, firing = false, stim = 0 } = opts;
  g.save();
  g.translate(R(x), R(y));
  if (face < 0) g.scale(-1, 1);
  // stimpack aura
  if (stim > 0) {
    const pulse = 0.55 + Math.sin(t * 22) * 0.25;
    glow(g, 0, -10, 18, '#EF4444', pulse);
    g.save();
    g.globalAlpha *= 0.35;
    sprite(g, MARINE_BODY, { K: '#EF4444', D: '#EF4444', A: '#EF4444', L: '#EF4444', W: '#EF4444', V: '#EF4444', v: '#EF4444', H: '#EF4444', R: '#EF4444' }, -8 - 3, -21);
    g.restore();
  }
  // legs (walk cycle)
  for (const i of [-1, 1]) {
    const phase = walking ? Math.sin(t * (stim > 0 ? 22 : 14) + (i > 0 ? Math.PI : 0)) : -1;
    const lift = Math.max(0, phase) * 1.5;
    const stride = walking ? R(Math.cos(t * (stim > 0 ? 22 : 14) + (i > 0 ? Math.PI : 0)) * 1) : 0;
    const lx = (i < 0 ? -4 : 1) + stride;
    const col = i < 0 ? '#1E3A6E' : '#2F62B0';
    px(g, lx - 1, -6 - lift, 5, 5, '#0B1220');
    px(g, lx, -6 - lift, 3, 4, col);
    px(g, lx, -6 - lift, 1, 3, i < 0 ? '#2F62B0' : '#6FA0E0');
    px(g, lx - 1, -2 - lift, 6, 2, '#0B1220');
    px(g, lx, -2 - lift, 4, 1, '#475569');
  }
  sprite(g, MARINE_BODY, stim > 0 ? MARINE_STIM_PAL : MARINE_PAL, -8, -21);
  // visor glint
  const glint = (Math.sin(t * 3) + 1) * 0.5;
  glow(g, 2, -16, 5, stim > 0 ? '#F87171' : '#F59E0B', 0.5 + glint * 0.4);
  // Gauss rifle
  const rc = firing ? 1 : 0;
  px(g, -1 - rc, -12, 4, 3, '#0B1220');
  px(g, 0 - rc, -11, 2, 1, '#4B5563');
  px(g, 2 - rc, -13, 9, 4, '#0B1220');
  px(g, 3 - rc, -12, 7, 2, '#4B5563');
  px(g, 3 - rc, -12, 7, 1, '#9CA3AF');
  px(g, 10 - rc, -12, 6, 2, '#0B1220');
  px(g, 10 - rc, -12, 5, 1, '#6B7280');
  px(g, 6 - rc, -10, 2, 3, '#1F2937');
  const coil = stim > 0 ? '#FCA5A5' : '#67E8F9';
  px(g, 11 - rc, -12, 1, 1, coil);
  px(g, 13 - rc, -12, 1, 1, coil);
  // gauntlet over the rifle
  px(g, 3 - rc, -11, 4, 3, '#0B1220');
  px(g, 4 - rc, -11, 2, 2, '#6FA0E0');
  if (firing) {
    const mx = 16 - rc, my = -11.5;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = 'rgba(253,224,71,0.55)';
    g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + 10, my - 4); g.lineTo(mx + 10, my + 4); g.closePath(); g.fill();
    g.restore();
    const flick = Math.random() > 0.5;
    px(g, mx, my - 1, flick ? 6 : 4, 3, '#FDE047');
    px(g, mx + 1, my - 3, 2, 7, '#FDE047');
    px(g, mx + (flick ? 4 : 3), my - 2, 1, 1, '#FEF3C7');
    px(g, mx, my, 4, 1, '#FFFFFF');
    glow(g, mx + 2, my, 8, '#FDE047', 0.8);
  }
  g.restore();
}

function drawDropPod(g, x, by, open, heat) {
  const top = by - 26;
  // fins
  px(g, x - 15, by - 9, 5, 9, '#0B1220'); px(g, x - 14, by - 8, 3, 7, '#475569');
  px(g, x + 10, by - 9, 5, 9, '#0B1220'); px(g, x + 11, by - 8, 3, 7, '#94A3B8');
  for (let i = 0; i < 26; i++) {
    const half = i < 6 ? 4 + i * 1.2 : 11;
    const yy = top + i;
    const hw = R(half);
    px(g, x - hw - 1, yy, hw * 2 + 2, 1, '#0B1220');
    px(g, x - hw, yy, hw * 2, 1, '#64748B');
    px(g, x - hw, yy, Math.max(1, R(hw * 0.55)), 1, '#334155');
    px(g, x + hw - 3, yy, 2, 1, '#CBD5E1');
  }
  px(g, x - 5, top, 10, 1, '#0B1220');
  // Hermes winged-H emblem
  const ey = top + 3;
  px(g, x - 2, ey, 1, 4, '#FBBF24'); px(g, x + 1, ey, 1, 4, '#FBBF24'); px(g, x - 1, ey + 2, 2, 1, '#FBBF24');
  px(g, x - 5, ey, 2, 1, '#FDE68A'); px(g, x - 4, ey + 1, 2, 1, '#FDE68A');
  px(g, x + 3, ey, 2, 1, '#FDE68A'); px(g, x + 2, ey + 1, 2, 1, '#FDE68A');
  // hazard band
  for (let k = 0; k < 11; k++) px(g, x - 11 + k * 2, top + 19, 2, 3, k % 2 ? '#111827' : '#F59E0B');
  // hatch
  px(g, x - 7, top + 8, 14, 11, '#0B1220');
  px(g, x - 6, top + 9, 12, 9, '#020617');
  glow(g, x, top + 13, 6, '#EF4444', 0.35 + open * 0.4);
  const ph = R(9 * (1 - open));
  if (ph > 0) {
    px(g, x - 6, top + 9, 12, ph, '#94A3B8');
    px(g, x - 6, top + 9, 12, 1, '#E2E8F0');
    px(g, x - 1, top + 9, 2, ph, '#64748B');
  }
  if (open > 0.5) {
    // ramp
    px(g, x - 7, by - 1, 14, 2, '#0B1220');
    px(g, x - 6, by - 1, 12, 1, '#94A3B8');
  }
  // portholes / indicator lights
  px(g, x - 9, top + 12, 1, 1, open > 0 ? '#4ADE80' : '#EF4444');
  px(g, x + 8, top + 12, 1, 1, open > 0 ? '#4ADE80' : '#EF4444');
  if (heat > 0) {
    glow(g, x, by, 24 * heat, '#FB923C', heat);
    g.save(); g.globalAlpha *= heat;
    px(g, x - 11, by - 2, 22, 2, '#FDE047');
    px(g, x - 9, by, 18, 1, '#FFFFFF');
    g.restore();
  }
}

const BUG_LABELS = ['ERR', 'NaN', '404', 'null', 'SEGV', '500', 'OOM'];

function spawnMarineBug(c) {
  const side = Math.random() < 0.5 ? -1 : 1;
  c.bugs.push({
    x: side < 0 ? rnd(FOUNDRY.x0 - 8, FOUNDRY.x0 + 16) : rnd(FOUNDRY.x1 - 20, FOUNDRY.x1 + 4),
    y: rnd(FOUNDRY.y0 + 24, FOUNDRY.y1 - 12),
    vx: 0, vy: 0, hp: 3, t: rnd(0, 5), hit: 0, alive: true,
    speed: rnd(20, 32), label: pick(BUG_LABELS), biteCd: 0,
  });
}

const BEH = {};

BEH.hermes_marine = {
  init(c) {
    c.face = Math.random() < 0.5 ? 1 : -1;
    // land on the open Central Plaza, clear of the reactor core itself
    c.podX = rnd(PLAZA.x0, PLAZA.x1);
    c.podY = rnd(PLAZA.y0 + 8, PLAZA.y1);
    if (Math.abs(c.podX - REACTOR.x) < 40 && c.podY < REACTOR.y + 32) c.podY = rnd(REACTOR.y + 40, PLAZA.y1);
    c.podDrawY = -40;
    c.mx = c.podX; c.my = c.podY;
    c.stim = 0; c.fireCd = 0; c.flashT = 0; c.walk = false; c.visible = false;
    c.bugs = []; c.bullets = []; c.kills = 0;
    c.strafeX = c.podX; c.strafeY = c.podY; c.strafeT = 0;
    c.hatch = 0; c.crater = 0; c.biteSay = 0; c.overdrives = 0;
  },
  update(c, dt, ctx) {
    const t = c.t;
    const vfx = ctx.vfx;
    // --- orbital fall
    if (t < 0.9) {
      const k = t / 0.9;
      c.podDrawY = lerp(-40, c.podY, k * k);
      for (let i = 0; i < 3; i++) {
        addFx(c, { kind: 'ember', x: c.podX + rnd(-9, 9), y: c.podDrawY - rnd(0, 6), vx: rnd(-10, 10), vy: rnd(-90, -50), life: rnd(0.3, 0.55), size: 2, grow: 2, add: true });
      }
      addFx(c, { kind: 'smoke', x: c.podX + rnd(-5, 5), y: c.podDrawY - 26, vx: rnd(-6, 6), vy: -12, life: 1.1, size: 2, grow: 5, color: '#94A3B8' });
    } else if (t < 12.6) {
      c.podDrawY = c.podY;
    }
    if (crossed(c, 0.9)) {
      shake(ctx, 5.5, 0.55);
      c.flash = 0.55; c.flashColor = '#FFF7ED';
      c.crater = 1;
      vfx?.burst?.(c.podX, c.podY, '#A8A29E', 26, { speed: 90, gravity: 120, life: 1.0, floorY: c.podY + 6 });
      vfx?.burst?.(c.podX, c.podY - 4, '#FDE047', 18, { speed: 120, gravity: 200, life: 0.6, size: 1 });
      vfx?.ripple?.(c.podX, c.podY, 46, '#FDBA74', 2, 0.6);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        addFx(c, { kind: 'smoke', x: c.podX, y: c.podY, vx: Math.cos(a) * 75, vy: Math.sin(a) * 26, drag: 3, life: 1.1, size: 3, grow: 6, color: '#9CA3AF' });
      }
      for (let i = 0; i < 16; i++) {
        addFx(c, { kind: 'spark', x: c.podX + rnd(-6, 6), y: c.podY - 2, vx: rnd(-110, 110), vy: -rnd(40, 130), g: 280, floor: c.podY + 4, life: rnd(0.4, 0.8), color: '#FDE047', add: true });
      }
      reactNear(ctx, c.podX, c.podY, 95, '😱 궤도 낙하?!', 75);
      c.say('쿠과광!! 💥', 1.0, 'pod');
    }
    // steam vents
    if (t > 0.9 && t < 3 && Math.random() < dt * 14) {
      addFx(c, { kind: 'smoke', x: c.podX + pick([-12, 12]), y: c.podY - 10, vx: rnd(-8, 8), vy: -rnd(14, 26), life: 1.0, size: 1, grow: 4, color: '#E2E8F0' });
    }
    // hatch
    if (t < 12.2) c.hatch = seg(t, 1.3, 1.8);
    else c.hatch = 1 - seg(t, 12.2, 12.5);
    // step out
    if (t >= 1.85 && t < 12.25) c.visible = true;
    if (t >= 1.85 && t < 2.4) {
      c.mx = lerp(c.podX, c.podX + 20 * c.face, seg(t, 1.85, 2.35));
      c.walk = true;
    }
    if (crossed(c, 2.4)) {
      c.stim = 3.2;
      c.say('스팀팩 ON! 헤르메스 마린 출동!', 2.4);
      vfx?.burst?.(c.mx, c.my - 12, '#EF4444', 16, { speed: 50 });
      vfx?.popup?.(c.mx, c.my - 30, '💉 STIMPACK!', '#F87171', 1.05);
      shake(ctx, 1.5, 0.2);
    }
    if (crossed(c, 2.6)) for (let i = 0; i < 6; i++) spawnMarineBug(c);
    if (crossed(c, 6.2)) c.say('가우스 라이플 풀 오토! 🔫', 1.8);
    if (crossed(c, 9.0)) c.say(`에러 ${c.kills}마리 박멸 중... 😎`, 1.8);

    // --- combat
    const alive = c.bugs.filter((b) => b.alive);
    if (t >= 2.6 && t < 11.5) {
      c.strafeT -= dt;
      if (c.strafeT <= 0) {
        c.strafeX = clamp(c.mx + rnd(-110, 110), FOUNDRY.x0 + 16, FOUNDRY.x1 - 16);
        c.strafeY = clamp(c.podY + rnd(-60, 60), FOUNDRY.y0 + 30, FOUNDRY.y1 - 14);
        c.strafeT = rnd(0.9, 1.6);
      }
      const sp = (c.stim > 0 ? 78 : 42) * dt;
      const ox = c.mx, oy = c.my;
      c.mx = moveToward(c.mx, c.strafeX, sp);
      c.my = moveToward(c.my, c.strafeY, sp * 0.6);
      c.walk = Math.abs(c.mx - ox) + Math.abs(c.my - oy) > 0.01;
      let target = null, best = 1e9;
      for (const b of alive) {
        const d = dist(b.x, b.y, c.mx, c.my - 10);
        if (d < best) { best = d; target = b; }
      }
      if (target) c.face = target.x >= c.mx ? 1 : -1;
      c.fireCd -= dt;
      if (target && best < 300 && c.fireCd <= 0) {
        c.fireCd = c.stim > 0 ? 0.065 : 0.12;
        c.flashT = 0.05;
        const mx = c.mx + c.face * 15, my = c.my - 11.5;
        const a = Math.atan2(target.y - my, target.x - mx) + rnd(-0.06, 0.06);
        c.bullets.push({ x: mx, y: my, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, life: 0.8 });
        addFx(c, { kind: 'casing', x: c.mx + c.face * 6, y: c.my - 12, vx: -c.face * rnd(25, 55), vy: -rnd(50, 85), g: 320, floor: c.my + rnd(0, 3), bounce: 0.5, life: 1.3, vr: rnd(12, 24) });
      }
      if (alive.length < 3 && t < 10.4 && Math.random() < dt * 3) spawnMarineBug(c);
    } else if (t >= 11.5 && t < 12.25) {
      c.face = c.podX >= c.mx ? 1 : -1;
      const ox = c.mx;
      c.mx = moveToward(c.mx, c.podX, 70 * dt);
      c.my = moveToward(c.my, c.podY, 50 * dt);
      c.walk = Math.abs(c.mx - ox) > 0.01;
    } else if (t >= 12.25) {
      c.visible = false;
    }
    if (crossed(c, 11.5)) {
      for (const b of c.bugs) {
        if (!b.alive) continue;
        b.alive = false;
        vfx?.burst?.(b.x, b.y, '#EF4444', 8, { speed: 40 });
      }
      c.say('임무 완료! 다음 배포에서 보자! 🫡', 2.2);
      vfx?.popup?.(c.mx, c.my - 34, `☠ ${c.kills} BUGS`, '#FDE047', 1.0);
    }
    // --- pod launch
    if (t >= 12.6) {
      const k = t - 12.6;
      c.podDrawY = c.podY - k * k * 160;
      for (let i = 0; i < 4; i++) {
        addFx(c, { kind: 'ember', x: c.podX + rnd(-7, 7), y: c.podDrawY + 1, vx: rnd(-14, 14), vy: rnd(60, 120), life: rnd(0.25, 0.45), size: 2, grow: 3, add: true });
      }
      addFx(c, { kind: 'smoke', x: c.podX + rnd(-8, 8), y: c.podY, vx: rnd(-30, 30), vy: -rnd(4, 12), life: 1.0, size: 2, grow: 6, color: '#9CA3AF' });
    }
    if (crossed(c, 12.6)) { shake(ctx, 3, 0.35); vfx?.burst?.(c.podX, c.podY, '#FB923C', 14, { speed: 60 }); }

    // --- bugs
    for (const b of c.bugs) {
      b.hit = Math.max(0, b.hit - dt);
      if (!b.alive) continue;
      b.t += dt;
      b.biteCd = Math.max(0, b.biteCd - dt);
      const tx = c.visible ? c.mx : c.podX, ty = (c.visible ? c.my : c.podY) - 12;
      const a = Math.atan2(ty - b.y, tx - b.x) + Math.sin(b.t * 2.3) * 0.9;
      b.vx = lerp(b.vx, Math.cos(a) * b.speed, dt * 3);
      b.vy = lerp(b.vy, Math.sin(a) * b.speed, dt * 3);
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (dist(b.x, b.y, tx, ty) < 9 && b.biteCd <= 0) {
        b.biteCd = 0.8;
        b.vx = -b.vx * 3; b.vy = -b.vy * 3;
        if (c.biteSay <= 0) { c.say('윽! 물렸다! 저글링 녀석들!', 1.2); c.biteSay = 3; }
      }
    }
    c.biteSay -= dt;
    // --- bullets
    for (let i = c.bullets.length - 1; i >= 0; i--) {
      const bl = c.bullets[i];
      bl.life -= dt;
      bl.x += bl.vx * dt; bl.y += bl.vy * dt;
      let gone = bl.life <= 0 || bl.x < -10 || bl.x > WORLD_W + 10 || bl.y < -10 || bl.y > WORLD_H + 10;
      if (!gone) {
        for (const b of c.bugs) {
          if (!b.alive || dist(bl.x, bl.y, b.x, b.y) > 6) continue;
          gone = true;
          b.hp -= 1; b.hit = 0.08;
          addFx(c, { kind: 'spark', x: b.x, y: b.y, vx: rnd(-60, 60), vy: rnd(-60, 20), g: 200, life: 0.25, color: '#FDE047', add: true });
          if (b.hp <= 0) {
            b.alive = false;
            c.kills++;
            vfx?.burst?.(b.x, b.y, '#EF4444', 10, { speed: 45 });
            vfx?.burst?.(b.x, b.y, '#4ADE80', 4, { speed: 30 });
            addFx(c, { kind: 'text', text: '+10', x: b.x, y: b.y - 6, vy: -22, life: 0.7, color: '#FDE047', size: 5 });
          }
          break;
        }
      }
      if (gone) c.bullets.splice(i, 1);
    }
    c.bugs = c.bugs.filter((b) => b.alive || b.hit > 0);
    c.stim = Math.max(0, c.stim - dt);
    c.flashT = Math.max(0, c.flashT - dt);
    c.crater = t > c.dur - 1 ? Math.max(0, c.dur - t) : c.crater;
    c.anchor.main = { x: c.mx, y: c.my - 24 };
    c.anchor.pod = { x: c.podX, y: c.podY - 28 };
  },
  under(c, g) {
    if (c.crater > 0) {
      g.save();
      g.globalAlpha *= c.crater;
      oval(g, c.podX, c.podY + 1, 22, 7, 'rgba(15,23,42,0.55)');
      oval(g, c.podX, c.podY + 1, 17, 5, '#1C1917');
      oval(g, c.podX, c.podY, 13, 3, '#292524');
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3;
        line(g, c.podX + Math.cos(a) * 15, c.podY + Math.sin(a) * 4.5, c.podX + Math.cos(a) * 26, c.podY + Math.sin(a) * 8, '#0C0A09');
      }
      glow(g, c.podX, c.podY, 20, '#F97316', 0.25 * c.crater);
      g.restore();
    }
    if (c.visible) oval(g, c.mx, c.my + 1, 7, 2, 'rgba(2,6,23,0.4)');
    for (const b of c.bugs) if (b.alive) oval(g, b.x, b.y + 10, 4, 1, 'rgba(127,29,29,0.35)');
  },
  over(c, g) {
    // pod drawn behind the marine; falling heat glow
    const heat = c.t < 0.9 ? 1 : c.t >= 12.6 ? 0.8 : Math.max(0, 1 - (c.t - 0.9) * 0.7) * 0.6;
    if (c.podDrawY > -60) drawDropPod(g, c.podX, c.podDrawY, c.hatch, heat);
    for (const b of c.bugs) if (b.alive || b.hit > 0) drawBug(g, b.x, b.y, b.t, b.vx >= 0 ? 1 : -1, b.label, b.hit);
    if (c.visible) drawMarine(g, c.mx, c.my, c.face, c.t, { walking: c.walk, firing: c.flashT > 0, stim: c.stim });
    // gauss tracers
    for (const bl of c.bullets) {
      line(g, bl.x - bl.vx * 0.016, bl.y - bl.vy * 0.016, bl.x, bl.y, '#F59E0B');
      line(g, bl.x - bl.vx * 0.008, bl.y - bl.vy * 0.008, bl.x, bl.y, '#FDE047');
      px(g, bl.x, bl.y, 1, 1, '#FFFFFF');
    }
  },
  click(c, wx, wy, ctx) {
    for (const b of c.bugs) {
      if (b.alive && dist(wx, wy, b.x, b.y) < 7) {
        b.alive = false; b.hit = 0.1; c.kills++;
        ctx.vfx?.burst?.(b.x, b.y, '#EF4444', 12, { speed: 50 });
        return { rewardGp: 15, message: '🪲 에러 저글링 직접 처치! +15 GP' };
      }
    }
    if (c.visible && inBox(wx, wy, c.mx - 10, c.my - 24, 20, 26)) {
      c.stim = 4;
      c.fireCd = 0;
      c.say('스팀팩 오버드라이브!! 💉💉', 1.8);
      ctx.vfx?.burst?.(c.mx, c.my - 12, '#EF4444', 22, { speed: 70 });
      shake(ctx, 2, 0.25);
      c.overdrives++;
      return { rewardGp: c.overdrives <= 3 ? 50 : 5, message: '💉 스팀팩 오버드라이브! 마린 연사력 폭주!' };
    }
    if (inBox(wx, wy, c.podX - 12, c.podDrawY - 26, 24, 26)) {
      return { rewardGp: 5, message: '🛰️ 헤르메스 강하 포드: 외장 아직 뜨거움!' };
    }
    return null;
  },
};

// ============================================================================
//  2. ANCIENT FIRE DRAGON
// ============================================================================
const DRAGON_HEAD_PAL = { H: '#FEF3C7', h: '#D6B370', K: '#3B0A0A', M: '#B91C1C', L: '#EF4444', D: '#7F1D1D', E: '#FDE047', e: '#111827', N: '#1C0303', G: '#F59E0B', T: '#FFFFFF' };
const DRAGON_HEAD = [
  '.hH...........',
  '..hH..........',
  '..KHHKKK......',
  '.KMMMMMLKK....',
  'KDMMMEeMMLKK..',
  'KDMMMMMMMMMLK.',
  'KDDMMMMMMMMMNK',
  '.KDDGGGGGGGGK.',
  '..KKTKTKTKTK..',
];
const DRAGON_JAW = [
  '...KTKTKTKK...',
  '..KDDDDDDDK...',
  '...KGGGGGK....',
];

function drawDragonWing(g, rx, ry, flap, back) {
  const mem = back ? '#7C2D12' : '#C2410C';
  const memL = back ? '#9A3412' : '#F97316';
  const bone = back ? '#450A0A' : '#7F1D1D';
  const elbow = { x: rx - 7, y: ry - 6 - 14 * flap };
  const tip = { x: rx - 26, y: ry - 4 - 30 * flap };
  const f2 = { x: rx - 32, y: ry + 2 - 14 * flap };
  const f3 = { x: rx - 22, y: ry + 8 - 3 * flap };
  g.fillStyle = mem;
  g.beginPath();
  g.moveTo(rx, ry); g.lineTo(elbow.x, elbow.y); g.lineTo(tip.x, tip.y);
  g.lineTo((tip.x + f2.x) / 2 + 2, (tip.y + f2.y) / 2 + 2); g.lineTo(f2.x, f2.y);
  g.lineTo((f2.x + f3.x) / 2 + 3, (f2.y + f3.y) / 2 + 1); g.lineTo(f3.x, f3.y);
  g.lineTo(rx - 8, ry + 4); g.closePath(); g.fill();
  g.fillStyle = memL;
  g.beginPath();
  g.moveTo(elbow.x, elbow.y); g.lineTo(tip.x, tip.y); g.lineTo((tip.x + f2.x) / 2 + 2, (tip.y + f2.y) / 2 + 2); g.closePath(); g.fill();
  line(g, rx, ry, elbow.x, elbow.y, bone, 2);
  line(g, elbow.x, elbow.y, tip.x, tip.y, bone);
  line(g, elbow.x, elbow.y, f2.x, f2.y, bone);
  line(g, elbow.x, elbow.y, f3.x, f3.y, bone);
  px(g, elbow.x - 1, elbow.y - 2, 2, 2, '#F59E0B');
}

function drawDragon(g, x, y, dir, t, jaw, flinch) {
  g.save();
  g.translate(R(x), R(y));
  if (dir < 0) g.scale(-1, 1);
  if (flinch > 0) g.translate(R(Math.sin(t * 60) * 2), 0);
  const flap = Math.sin(t * 6.5);
  // back wing
  drawDragonWing(g, 2, -5, flap * 0.9, true);
  // tail
  const segs = 13;
  for (let i = segs; i >= 1; i--) {
    const tx = -12 - i * 3.4;
    const ty = 2 + i * 0.6 + Math.sin(t * 4 - i * 0.55) * i * 0.45;
    const r = Math.max(1.3, 5 - i * 0.3);
    disc(g, tx, ty, r + 1, '#3B0A0A');
    disc(g, tx, ty, r, '#B91C1C');
    disc(g, tx, ty - r * 0.4, Math.max(0.8, r * 0.5), '#7F1D1D');
    px(g, tx - 1, ty + r - 1, 2, 1, '#F59E0B');
    if (i % 2 === 0) px(g, tx, ty - r - 2, 1, 2, '#FBBF24');
    if (i === segs) {
      g.fillStyle = '#F59E0B';
      g.beginPath(); g.moveTo(tx - 2, ty); g.lineTo(tx - 8, ty - 4); g.lineTo(tx - 6, ty); g.lineTo(tx - 8, ty + 4); g.closePath(); g.fill();
    }
  }
  // back legs
  px(g, -9, 5, 5, 5, '#3B0A0A'); px(g, -8, 5, 3, 4, '#7F1D1D'); px(g, -9, 9, 2, 2, '#FEF3C7'); px(g, -6, 9, 1, 2, '#FEF3C7');
  // body
  oval(g, 0, 0, 15, 9, '#3B0A0A');
  oval(g, 0, 0, 14, 8, '#B91C1C');
  oval(g, -1, -3, 12, 4, '#7F1D1D');
  oval(g, 1, -5, 8, 1.5, '#EF4444');
  for (let k = -10; k <= 10; k += 3) {
    px(g, k, 4, 2, 3, '#F59E0B');
    px(g, k, 4, 2, 1, '#FDE68A');
  }
  for (let k = -12; k <= 9; k += 4) {
    g.fillStyle = '#FBBF24';
    g.beginPath(); g.moveTo(k, -7); g.lineTo(k + 1.5, -11); g.lineTo(k + 3, -7); g.closePath(); g.fill();
  }
  // neck
  const neck = [[12, -4, 5.5], [17, -8, 5], [21, -11, 4.5]];
  for (const [nx, ny, nr] of neck) disc(g, nx, ny, nr + 1, '#3B0A0A');
  for (const [nx, ny, nr] of neck) {
    disc(g, nx, ny, nr, '#B91C1C');
    px(g, nx - 1, ny + nr - 2, 3, 2, '#F59E0B');
    px(g, nx - 1, ny - nr - 1, 2, 2, '#FBBF24');
  }
  // head
  const hx = 19, hy = -20;
  const jo = R(jaw * 4);
  if (jo > 0) {
    px(g, hx + 4, hy + 8, 9, jo + 1, '#450A0A');
    glow(g, hx + 10, hy + 9, 6 + jo * 2, '#FB923C', 0.9);
    px(g, hx + 5, hy + 9, 6, Math.max(1, jo - 1), '#FDBA74');
  }
  sprite(g, DRAGON_JAW, DRAGON_HEAD_PAL, hx, hy + 8 + jo);
  sprite(g, DRAGON_HEAD, DRAGON_HEAD_PAL, hx, hy);
  glow(g, hx + 5.5, hy + 4.5, 5, '#FDE047', 0.8 + Math.sin(t * 8) * 0.2);
  // front legs + claws
  px(g, 7, 5, 5, 6, '#3B0A0A'); px(g, 8, 5, 3, 5, '#B91C1C'); px(g, 7, 10, 2, 2, '#FEF3C7'); px(g, 10, 10, 2, 2, '#FEF3C7');
  // front wing
  drawDragonWing(g, 4, -6, flap, false);
  g.restore();
}

// Swoops in from one edge of the 640px campus, hovers just off the Central
// Blackwell Plaza (so the breath sweep rakes across the reactor), then exits
// past the opposite edge.
const DRAGON_HOVER_Y = 92;
function dragonPos(c, t) {
  let x, y;
  const cx = REACTOR.x - c.dir * 70;
  const hoverX = (tt) => cx + Math.sin((tt - 3.5) * 1.4) * 14;
  const hoverY = (tt) => DRAGON_HOVER_Y + Math.sin((tt - 3.5) * 2.2) * 5;
  const startX = c.dir > 0 ? -150 : WORLD_W + 150;
  const endX = c.dir > 0 ? WORLD_W + 170 : -170;
  if (t < 3.5) {
    const k = smooth(t / 3.5);
    x = lerp(startX, hoverX(3.5), k);
    y = lerp(-30, DRAGON_HOVER_Y, k);
  } else if (t < 8) {
    x = hoverX(t); y = hoverY(t);
  } else {
    const k = (t - 8) / 4;
    x = lerp(hoverX(8), endX, k * k);
    y = lerp(hoverY(8), -70, k * k * 0.9);
  }
  return { x, y };
}

BEH.dragon = {
  init(c) {
    c.dir = Math.random() < 0.5 ? 1 : -1;
    c.x = -200; c.y = -50; c.jaw = 0; c.flinch = 0; c.emitAcc = 0; c.scorchAcc = 0;
    c.burned = new Set(); c.hits = 0;
    c.fireTarget = { x: 0, y: 0 };
  },
  update(c, dt, ctx) {
    const t = c.t;
    const p = dragonPos(c, t);
    c.x = p.x; c.y = p.y;
    const breathing = (t > 4.2 && t < 5.9) || (t > 6.4 && t < 7.9);
    const roaring = t > 3.5 && t < 4.2;
    c.jaw = lerp(c.jaw, breathing ? 1 : roaring ? 0.8 : 0.05, dt * 10);
    c.flinch = Math.max(0, c.flinch - dt);
    if (crossed(c, 3.55)) {
      c.say('크아아아앙!!! 🔥', 1.6);
      shake(ctx, 4, 0.7);
      reactNear(ctx, REACTOR.x, REACTOR.y, 240, '😱 드래곤?!', 70);
    }
    if (crossed(c, 6.0)) c.say('파운드리를 불태워주마!', 1.2);
    if (crossed(c, 8.3)) c.say('…GPU가 따뜻하군. 🐉', 1.6);
    const mx = c.x + c.dir * 31, my = c.y - 10 + c.jaw * 2;
    if (breathing) {
      const sweep = t < 5.9 ? seg(t, 4.2, 5.9) : 1 - seg(t, 6.4, 7.9);
      const tx = mx + c.dir * lerp(20, 135, sweep);
      const ty = REACTOR.y + 4 + Math.sin(t * 3) * 18;
      c.fireTarget = { x: tx, y: ty };
      c.emitAcc += dt * 110;
      while (c.emitAcc >= 1) {
        c.emitAcc -= 1;
        const a = Math.atan2(ty - my, tx - mx) + rnd(-0.12, 0.12);
        const sp = rnd(150, 200);
        addFx(c, { kind: 'ember', x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.7, life: rnd(0.55, 0.8), size: 1.5, grow: 4.5, add: true });
      }
      c.scorchAcc += dt;
      if (c.scorchAcc > 0.12) {
        c.scorchAcc = 0;
        ctx.vfx?.burst?.(tx + rnd(-8, 8), ty + rnd(-4, 4), pick(['#F97316', '#FDE047', '#DC2626']), 4, { speed: 40, gravity: -20, life: 0.6 });
        addFx(c, { kind: 'smoke', x: tx + rnd(-10, 10), y: ty, vx: rnd(-6, 6), vy: -rnd(10, 22), life: 1.2, size: 2, grow: 6, color: '#57534E' });
        addFx(c, { kind: 'ember', layer: 'under', x: tx + rnd(-12, 12), y: ty + rnd(-3, 3), life: 1.6, size: 2, grow: 0, add: true });
      }
      reactNear(ctx, tx, ty, 32, '🔥 앗 뜨거!!', 85, c.burned);
      if (Math.random() < dt * 3) shake(ctx, 1.2, 0.15);
    }
    c.anchor.main = { x: c.x + c.dir * 24, y: c.y - 26 };
    c.hitbox = { x: c.x - 26, y: c.y - 24, w: 52, h: 36 };
  },
  under(c, g) {
    // giant dark floor shadow
    const alt = clamp((c.y + 30) / (DRAGON_HOVER_Y + 30), 0, 1);
    const sx = c.x, sy = REACTOR.y + 52;
    const s = 0.55 + alt * 0.45;
    const flap = Math.sin(c.t * 6.5);
    g.save();
    g.globalAlpha *= 0.28 * alt;
    oval(g, sx, sy, 34 * s, 7 * s, '#020617');
    oval(g, sx - c.dir * 10, sy - 2, (26 + flap * 6) * s, 4 * s, '#020617');
    oval(g, sx - c.dir * 40 * s, sy + 2, 14 * s, 2.5 * s, '#020617');
    g.restore();
  },
  over(c, g) {
    if (c.x < -140 || c.x > WORLD_W + 140) return;
    drawDragon(g, c.x, c.y, c.dir, c.t, c.jaw, c.flinch);
  },
  click(c, wx, wy, ctx) {
    const h = c.hitbox;
    if (!h || !inBox(wx, wy, h.x, h.y, h.w, h.h)) return null;
    c.hits++;
    c.flinch = 0.4;
    c.say(pick(['크릉?! 누가 감히!', '비늘에 흠집이...!', '으르릉... 🐉']), 1.2);
    ctx.vfx?.burst?.(wx, wy, '#F59E0B', 12, { speed: 50 });
    return { rewardGp: c.hits <= 3 ? 100 : 10, message: '🐉 드래곤 비늘 획득! +GP' };
  },
};

// ============================================================================
//  3. GOLLUM — "my precious token..."
// ============================================================================
const GOLLUM_PAL = { K: '#1C1917', S: '#CFCBB0', s: '#9C9878', l: '#ECE9D6', E: '#C9FBFF', e: '#0C4A6E', h: '#57534E', c: '#6B4F2E', m: '#3F3A2E' };
const GOLLUM_TOP = [
  '....h.h.h.....',
  '...KKKKKKK....',
  '..KlSSSSSSK...',
  '.KlSSSSSSSSK..',
  '.KSEEEsSEEEK..',
  '.KSEeEsSEeEK..',
  '.KSsSSSSSSsK..',
  '..KSmmmmmSK...',
  '...KKSSSKK....',
  '...KsSSSsK....',
  '..KSsSSSsSK...',
  '.KS.KccsK.SK..',
  'KSK.KcccK.KSK.',
];
const GOLLUM_LEG_A = [
  '...KsK.KsK....',
  '..KSK...KSK...',
  '.KKK.....KKK..',
];
const GOLLUM_LEG_B = [
  '....KsKsK.....',
  '...KSK.KSK....',
  '..KKK...KKK...',
];

function drawTokenRing(g, x, y, t, scale = 1) {
  glow(g, x, y, 14 * scale, '#FDE047', 0.55 + Math.sin(t * 5) * 0.2);
  const rx = Math.max(1, Math.abs(Math.cos(t * 2.2)) * 5 * scale);
  ring(g, x, y, rx + 1, 5 * scale + 1, '#92400E');
  ring(g, x, y, rx, 5 * scale, '#FBBF24', 1);
  ring(g, x, y - 0.5, Math.max(0.5, rx - 1), 4 * scale, '#FDE68A');
  if (Math.sin(t * 7) > 0.6) sparkleStar(g, x + rx, y - 4 * scale, 2, '#FEF9C3');
}

BEH.gollum = {
  init(c) {
    c.gx = FOUNDRY.x0 + 8; c.gy = rnd(FOUNDRY.y0 + 90, FOUNDRY.y1 - 40);
    // the glowing 100K TOK ring sits on the plaza floor just in front of the Central Reactor
    c.ringX = REACTOR.x + rnd(-40, 40); c.ringY = REACTOR.y + rnd(26, 46);
    // escape route: east doorway → Smoking Terrace (lower door) or Lounge (upper door) → off-screen east
    c.route = Math.random() < 0.5
      ? [{ x: DOOR.x, y: rnd(DOOR.lower[0] + 10, DOOR.lower[1] - 6) }, { x: (TERRACE.x0 + TERRACE.x1) / 2, y: rnd(TERRACE.y0 + 40, TERRACE.y1 - 30) }, { x: WORLD_W + 40, y: null }]
      : [{ x: DOOR.x, y: rnd(DOOR.upper[0] + 12, DOOR.upper[1] - 8) }, { x: rnd(LOUNGE.x0 + 70, LOUNGE.x1 - 50), y: rnd(LOUNGE.y0 + 60, LOUNGE.y1 - 30) }, { x: WORLD_W + 40, y: null }];
    c.routeIdx = 0;
    c.state = 'peek'; c.face = 1; c.hasRing = false; c.ringAlive = true; c.ringRise = 0;
    c.bonk = 0; c.alpha = 0; c.stateT = 0; c.ringClaimed = false;
  },
  update(c, dt, ctx) {
    const t = c.t;
    c.stateT += dt;
    const vfx = ctx.vfx;
    if (c.state === 'peek') {
      c.alpha = seg(t, 0, 1.2);
      if (crossed(c, 0.3)) c.say('...히히... 쉿...', 1.3);
      if (t > 1.4) { c.state = 'sneak'; c.stateT = 0; }
    } else if (c.state === 'sneak') {
      c.alpha = 1;
      const go = Math.sin(t * 3) > -0.3 ? 1 : 0.08;
      const a = Math.atan2(c.ringY - c.gy, c.ringX - c.gx);
      c.gx += Math.cos(a) * 34 * go * dt;
      c.gy += Math.sin(a) * 34 * go * dt;
      c.face = c.ringX >= c.gx ? 1 : -1;
      if (crossed(c, 2.0)) c.say('내 보물... 마이 프레셔스 토큰...', 3.2);
      if (dist(c.gx, c.gy, c.ringX, c.ringY) < 6 || c.stateT > 8) {
        c.state = 'flee'; c.stateT = 0; c.hasRing = true;
        c.say('히익! 내 거야!! 💍', 1.6);
        vfx?.burst?.(c.ringX, c.ringY - 8, '#FDE047', 14, { speed: 40 });
        reactNear(ctx, c.gx, c.gy, 80, '😨 반지 도둑이다!', 60);
      }
    } else if (c.state === 'flee') {
      const wp = c.route[Math.min(c.routeIdx, c.route.length - 1)];
      const wy = wp.y == null ? c.gy : wp.y;
      const step = 150 * dt;
      const d = dist(c.gx, c.gy, wp.x, wy);
      if (d <= step) { c.gx = wp.x; c.gy = wy; c.routeIdx++; }
      else { c.gx += ((wp.x - c.gx) / d) * step; c.gy += ((wy - c.gy) / d) * step; }
      c.face = wp.x >= c.gx ? 1 : -1;
      c.gy += Math.sin(t * 14) * 20 * dt;
      if (Math.random() < dt * 20) addFx(c, { kind: 'smoke', layer: 'under', x: c.gx - 4, y: c.gy, vx: -20, vy: -4, life: 0.5, size: 1, grow: 2, color: '#A8A29E' });
      if (c.gx > WORLD_W + 20 || c.routeIdx >= c.route.length) c.done = true;
    } else if (c.state === 'bonked') {
      c.bonk = Math.max(0, c.bonk - dt);
      if (c.bonk <= 0) {
        c.state = 'sad'; c.stateT = 0;
        c.say('내 보물!! 도둑놈!! 미워!! 🥲', 1.8);
      }
    } else if (c.state === 'sad') {
      c.face = -1;
      c.gx -= 80 * dt;
      if (c.gx < -24) c.done = true;
    }
    if (c.ringClaimed) {
      c.ringRise += dt;
      if (Math.random() < dt * 25) addFx(c, { kind: 'star', x: c.ringX + rnd(-6, 6), y: c.ringY - 8 - c.ringRise * 18 + rnd(-4, 4), vy: -10, life: 0.6, size: 2, color: '#FDE047' });
      if (c.ringRise > 1.4) c.ringAlive = false;
    }
    c.anchor.main = { x: c.gx, y: c.gy - 18 };
  },
  under(c, g) {
    g.save(); g.globalAlpha *= c.alpha;
    oval(g, c.gx, c.gy + 1, 6, 1.5, 'rgba(2,6,23,0.4)');
    g.restore();
    if (c.ringAlive && !c.hasRing) oval(g, c.ringX, c.ringY + 1, 4, 1, 'rgba(250,204,21,0.25)');
  },
  over(c, g) {
    const t = c.t;
    // ring on the floor
    if (c.ringAlive && !c.hasRing) {
      const ry = c.ringY - 9 + Math.sin(t * 2.5) * 1.5 - c.ringRise * 18;
      g.save(); g.globalAlpha *= 1 - clamp(c.ringRise / 1.4, 0, 1);
      drawTokenRing(g, c.ringX, ry, t);
      tinyText(g, '100K TOK', c.ringX, ry + 9, '#FDE68A', 4);
      g.restore();
    }
    // gollum
    g.save();
    g.globalAlpha *= c.alpha;
    const crouch = c.state === 'sneak' ? R(Math.abs(Math.sin(t * 6)) * 1) : 0;
    const moving = c.state === 'sneak' || c.state === 'flee' || c.state === 'sad';
    const x0 = c.gx - 7, y0 = c.gy - 16 + crouch;
    sprite(g, GOLLUM_TOP, GOLLUM_PAL, x0, y0, c.face < 0);
    sprite(g, moving && Math.sin(t * (c.state === 'flee' ? 26 : 12)) > 0 ? GOLLUM_LEG_A : GOLLUM_LEG_B, GOLLUM_PAL, x0, y0 + 13, c.face < 0);
    // huge glowing eyes
    const eyeGlow = 0.6 + Math.sin(t * 4) * 0.25;
    glow(g, x0 + (c.face < 0 ? 10 : 3.5), y0 + 5, 4, '#67E8F9', eyeGlow);
    glow(g, x0 + (c.face < 0 ? 4 : 9.5), y0 + 5, 4, '#67E8F9', eyeGlow);
    if (c.hasRing) {
      drawTokenRing(g, c.gx + c.face * 2, c.gy - 22, t, 0.8);
    }
    if (c.state === 'bonked') {
      for (let i = 0; i < 3; i++) {
        const a = t * 6 + (i * TAU) / 3;
        sparkleStar(g, c.gx + Math.cos(a) * 7, c.gy - 18 + Math.sin(a) * 2, 1, '#FDE047');
      }
      px(g, c.gx - 2, c.gy - 18, 5, 2, '#FCA5A5');
    }
    g.restore();
  },
  click(c, wx, wy, ctx) {
    if (c.ringAlive && !c.hasRing && !c.ringClaimed && dist(wx, wy, c.ringX, c.ringY - 9) < 8) {
      c.ringClaimed = true;
      c.state = 'sad'; c.stateT = 0;
      c.say('아아악! 내 보물을 뺏어갔어!! 😭', 1.8);
      ctx.vfx?.burst?.(c.ringX, c.ringY - 9, '#FDE047', 18, { speed: 50 });
      return { rewardGp: 100, message: '💍 100K 토큰 반지 선점! +100 GP' };
    }
    if ((c.state === 'sneak' || c.state === 'flee' || c.state === 'peek') && inBox(wx, wy, c.gx - 9, c.gy - 18, 18, 20)) {
      const hadRing = c.hasRing;
      c.state = 'bonked'; c.bonk = 1.1; c.stateT = 0;
      c.say('꾸에엑?! 🤕', 1.0);
      shake(ctx, 1.8, 0.2);
      ctx.vfx?.burst?.(c.gx, c.gy - 14, '#FDE047', 20, { speed: 55 });
      ctx.vfx?.popup?.(c.gx, c.gy - 30, '+150 GP 봉크!', '#FDE047', 1.0);
      if (hadRing || !c.ringClaimed) {
        c.hasRing = false;
        c.ringX = c.gx; c.ringY = c.gy;
        c.ringClaimed = true; c.ringAlive = true; c.ringRise = 0;
      }
      return { rewardGp: 150, message: '💍 골롬 봉크! 프레셔스 토큰 탈환 +150 GP' };
    }
    return null;
  },
};

// ============================================================================
//  4. HARRY POTTER & GOLDEN SNITCH
// ============================================================================
const HARRY_PAL = { K: '#0B0B12', h: '#1C1917', S: '#F2C9A0', s: '#D9A67A', r: '#B91C1C', m: '#9F4A3C' };
const HARRY_HEAD = [
  '.hhhhhh.',
  'hhhhhhhh',
  'hhSSrSSh',
  'hSSSSSSS',
  'hSSSSSSS',
  '.sSSSmS.',
  '..sSSS..',
];

function drawSnitch(g, x, y, t, label = true) {
  glow(g, x, y, 8, '#FDE047', 0.7);
  const up = Math.sin(t * 50) > 0;
  // wings
  px(g, x - 7, y - (up ? 3 : 0), 5, 2, '#E5E7EB');
  px(g, x - 6, y - (up ? 2 : -1), 4, 1, '#F9FAFB');
  px(g, x + 3, y - (up ? 3 : 0), 5, 2, '#E5E7EB');
  px(g, x + 3, y - (up ? 2 : -1), 4, 1, '#F9FAFB');
  disc(g, x, y, 2.5, '#B45309');
  disc(g, x, y, 2, '#FBBF24');
  px(g, x - 1, y - 2, 2, 1, '#FEF9C3');
  if (label) tinyText(g, '⚡ CACHE HIT', x, y - 9, '#FDE047', 4);
}

function drawHarry(g, x, y, face, t, casting) {
  g.save();
  g.translate(R(x), R(y));
  if (face < 0) g.scale(-1, 1);
  // scarf trailing (red/gold stripes, waving)
  for (let i = 0; i < 9; i++) {
    const sx = -3 - i * 2;
    const sy = -10 + Math.sin(t * 12 - i * 0.8) * (i * 0.35) + i * 0.3;
    px(g, sx, sy, 2, 2, Math.floor(i / 1.5) % 2 ? '#FBBF24' : '#B91C1C');
  }
  // robe flowing back
  g.fillStyle = '#111827';
  g.beginPath();
  g.moveTo(-1, -9); g.lineTo(-12, -4 + Math.sin(t * 10) * 2); g.lineTo(-9, 0); g.lineTo(-2, 0); g.closePath(); g.fill();
  // broom: stick + bristles
  line(g, -9, 2, 13, 0, '#78350F', 1);
  line(g, -9, 1, 13, -1, '#A16207', 1);
  g.fillStyle = '#D6B370';
  g.beginPath(); g.moveTo(-9, 0); g.lineTo(-18, -3); g.lineTo(-19, 2); g.lineTo(-18, 6); g.lineTo(-9, 3); g.closePath(); g.fill();
  line(g, -10, 1, -18, -1, '#A16207'); line(g, -10, 2, -18, 3, '#A16207');
  px(g, -10, 0, 2, 3, '#7C2D12');
  // legs (dark trousers) + shoe
  px(g, -1, -2, 5, 3, '#1F2937'); px(g, 3, 0, 3, 2, '#111827'); px(g, 5, 1, 2, 2, '#0B0B12');
  // torso (black robe, red/gold tie)
  px(g, -3, -9, 7, 8, '#0B0B12');
  px(g, -2, -9, 5, 7, '#1F2937');
  px(g, 0, -8, 1, 4, '#B91C1C'); px(g, 0, -7, 1, 1, '#FBBF24');
  px(g, -3, -9, 7, 1, '#7F1D1D');
  // head with messy hair, glasses, scar
  sprite(g, HARRY_HEAD, HARRY_PAL, -3, -16);
  px(g, -4, -16, 1, 1, '#1C1917'); px(g, 3, -17, 2, 1, '#1C1917'); px(g, -2, -17, 1, 1, '#1C1917');
  // round glasses
  g.fillStyle = '#111827';
  g.fillRect(0, -13, 3, 1); g.fillRect(0, -11, 3, 1); g.fillRect(0, -12, 1, 1); g.fillRect(2, -12, 1, 1);
  g.fillRect(3, -13, 2, 1); g.fillRect(3, -11, 2, 1); g.fillRect(4, -12, 1, 1);
  g.fillRect(-1, -12, 1, 1);
  px(g, 1, -12, 1, 1, '#E0F2FE'); px(g, 3, -12, 1, 1, '#E0F2FE');
  // lightning scar glint
  px(g, 1, -14, 1, 1, '#DC2626'); px(g, 2, -15, 1, 1, '#DC2626');
  // wand arm
  px(g, 3, -7, 4, 2, '#1F2937'); px(g, 7, -8, 1, 2, '#F2C9A0');
  line(g, 8, -9, 12, -11, '#78350F');
  if (casting) {
    glow(g, 12, -11, 7, '#34D399', 0.9);
    sparkleStar(g, 12, -11, 2, '#A7F3D0');
  }
  g.restore();
}

BEH.harry_potter = {
  init(c) {
    c.hx = -30; c.hy = 130; c.face = 1; c.sx = 60; c.sy = 130; c.caught = false; c.casting = 0;
    c.bolts = []; c.castCd = 1.6; c.lastX = -30; c.trailAcc = 0; c.harryClicked = false;
    c.phase = rnd(0, 6);
  },
  update(c, dt, ctx) {
    const t = c.t;
    const vfx = ctx.vfx;
    if (!c.caught) {
      const k = t + c.phase;
      // the snitch zig-zags across the whole 640px campus
      c.sx = clamp(WORLD_W / 2 + Math.sin(k * 1.1) * 270 + Math.sin(k * 3.7) * 24, 24, WORLD_W - 24);
      c.sy = clamp(150 + Math.sin(k * 1.9) * 80 + Math.cos(k * 5.3) * 12, 44, WORLD_H - 60);
      if (Math.random() < dt * 12) addFx(c, { kind: 'star', x: c.sx + rnd(-3, 3), y: c.sy + rnd(-3, 3), life: 0.4, size: 1, color: '#FDE047' });
    }
    // Harry chases with lag
    let tx = c.sx - 14 * Math.sign(c.sx - c.hx || 1), ty = c.sy + 4;
    if (t < 1.2) { tx = lerp(-30, tx, smooth(t / 1.2)); }
    if (t > c.dur - 1.6) {
      c.hx += c.face * 170 * dt;
      c.hy -= 80 * dt;
    } else {
      const follow = c.caught ? 1.5 : 2.4;
      c.hx = lerp(c.hx, tx, clamp(dt * follow, 0, 1));
      c.hy = lerp(c.hy, ty, clamp(dt * follow, 0, 1));
    }
    const vx = c.hx - c.lastX;
    if (Math.abs(vx) > 0.05) c.face = vx > 0 ? 1 : -1;
    c.lastX = c.hx;
    if (c.caught) { c.sx = c.hx + c.face * 13; c.sy = c.hy - 10; }
    // broom sparkle trail
    c.trailAcc += dt;
    if (c.trailAcc > 0.03) {
      c.trailAcc = 0;
      addFx(c, { kind: 'star', x: c.hx - c.face * 18, y: c.hy + 1 + rnd(-2, 2), vx: -c.face * 10, life: 0.5, size: 1, color: pick(['#FDE047', '#FBBF24', '#FCA5A5']) });
    }
    // spells
    c.casting = Math.max(0, c.casting - dt);
    c.castCd -= dt;
    if (!c.caught && t > 1.5 && t < c.dur - 2.5 && c.castCd <= 0) {
      c.castCd = rnd(1.2, 1.8);
      c.casting = 0.35;
      const wx = c.hx + c.face * 12, wy = c.hy - 11;
      const a = Math.atan2(c.sy - wy, c.sx - wx);
      c.bolts.push({ x: wx, y: wy, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, life: 0.85, col: Math.random() < 0.5 ? '#34D399' : '#FDE047' });
      if (!c.saidSpell || Math.random() < 0.35) { c.say('윙가르디움 리팩토로사! ✨', 1.5); c.saidSpell = true; }
    }
    for (let i = c.bolts.length - 1; i >= 0; i--) {
      const b = c.bolts[i];
      b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
      addFx(c, { kind: 'star', x: b.x, y: b.y, life: 0.35, size: 1, color: b.col, add: true });
      if (b.life <= 0 || dist(b.x, b.y, c.sx, c.sy) < 6) {
        for (let k = 0; k < 8; k++) addFx(c, { kind: 'spark', x: b.x, y: b.y, vx: rnd(-50, 50), vy: rnd(-50, 50), life: 0.4, color: b.col, add: true });
        c.bolts.splice(i, 1);
      }
    }
    if (!c.caught && crossed(c, c.dur - 2.4)) this.catchSnitch(c, ctx);
    if (crossed(c, c.dur - 1.6)) c.say('그리핀도르 10점! 🦁', 1.4);
    c.anchor.main = { x: c.hx, y: c.hy - 18 };
    void vfx;
  },
  catchSnitch(c, ctx) {
    c.caught = true;
    c.say('잡았다! ⚡ CACHE HIT 100%!', 1.8);
    ctx.vfx?.spawnConfetti?.(c.hx, c.hy - 10);
    ctx.vfx?.popup?.(c.hx, c.hy - 28, '⚡ CACHE HIT!', '#FDE047', 1.1);
  },
  under(c, g) {
    g.save(); g.globalAlpha *= 0.25;
    oval(g, c.hx, clamp(c.hy + 56, FOUNDRY.y0 + 40, WORLD_H - 12), 10, 2, '#020617');
    g.restore();
  },
  over(c, g) {
    for (const b of c.bolts) { glow(g, b.x, b.y, 5, b.col, 0.9); px(g, b.x - 1, b.y - 1, 2, 2, '#FFFFFF'); }
    drawHarry(g, c.hx, c.hy, c.face, c.t, c.casting > 0);
    drawSnitch(g, c.sx, c.sy, c.t, !c.caught);
  },
  click(c, wx, wy, ctx) {
    if (!c.caught && dist(wx, wy, c.sx, c.sy) < 8) {
      this.catchSnitch(c, ctx);
      return { rewardGp: 150, message: '⚡ 골든 스니치 직접 포획! CACHE HIT +150 GP' };
    }
    if (inBox(wx, wy, c.hx - 18, c.hy - 18, 34, 22)) {
      const first = !c.harryClicked;
      c.harryClicked = true;
      c.say('익스펠리아르무스 버그! 🪄', 1.2);
      ctx.vfx?.burst?.(c.hx, c.hy - 8, '#34D399', 12, { speed: 40 });
      return { rewardGp: first ? 80 : 5, message: '🦁 그리핀도르 10점! 마법사 응원 완료' };
    }
    return null;
  },
};

// ============================================================================
//  5. GANDALF — "YOU SHALL NOT PASS!"
// ============================================================================
const GANDALF_PAL = { K: '#111827', H: '#9CA3AF', h: '#6B7280', B: '#F9FAFB', S: '#E8B996', e: '#1F2937', W: '#F3F4F6', w: '#D1D5DB', r: '#9CA3AF', R: '#6B7280', b: '#57534E' };
const GANDALF = [
  '.......K......',
  '......KHK.....',
  '......KHhK....',
  '.....KHHhK....',
  '.....KHHHhK...',
  '....KHHHHhK...',
  '...KKHHHHHhKK.',
  '.KHHHHHHHHHHhK',
  '..KKKKKKKKKKK.',
  '....KBBSBBK...',
  '....KSSeSSK...',
  '....KWWSWWK...',
  '...KWWWWWWWK..',
  '..KrWWWWWwWrK.',
  '..KrrWWWwWrrK.',
  '.KrRrWWWWWrRrK',
  '.KrRrrWWwrrRrK',
  '.KrRrrWWWrrRrK',
  '.KrrrrrWrrrrrK',
  '.KrRrrbbbrrRrK',
  '.KrRrrrrrrrRrK',
  '.KrRrrrrrrrRrK',
  '.KrrRrrrrrRrrK',
  '.KrrRrrrrrRrrK',
  '..KKKKKKKKKKK.',
];

BEH.gandalf = {
  init(c) {
    // stands in the main east doorway (Foundry ↔ East Wing), facing the charging bugs
    c.gx = DOOR.x; c.gy = DOOR.y; c.face = -1; c.alpha = 0;
    c.bugs = []; c.wave = -1; c.staffLift = 0; c.slammed = false;
  },
  update(c, dt, ctx) {
    const t = c.t;
    const vfx = ctx.vfx;
    c.alpha = t < 1 ? seg(t, 0.2, 1) : t > c.dur - 1.4 ? seg(c.dur - t, 0, 1.2) : 1;
    if (crossed(c, 0.4)) vfx?.spawnBlessing?.(c.gx, c.gy);
    if (crossed(c, 1.2)) {
      c.say('......', 1.0);
      for (let i = 0; i < 11; i++) {
        c.bugs.push({ x: rnd(FOUNDRY.x0 + 110, FOUNDRY.x0 + 250), y: rnd(FOUNDRY.y0 + 40, FOUNDRY.y1 - 24), t: rnd(0, 5), speed: rnd(38, 54), alive: true, label: i < 3 ? 'StackOverflow' : '' });
      }
    }
    if (crossed(c, 2.5)) { c.say('YOU SHALL NOT PASS!!!', 2.0, 'main', { size: 7, accent: '#E5E7EB', bg: '#F8FAFC' }); reactNear(ctx, c.gx, c.gy, 640, '😮 마법사다!', 0); }
    c.staffLift = t < 3.6 ? 0 : t < 4.3 ? smooth(seg(t, 3.6, 4.25)) : Math.max(0, 1 - (t - 4.3) * 8);
    if (crossed(c, 4.4)) {
      c.slammed = true; c.wave = 0;
      shake(ctx, 6.5, 0.8);
      c.flash = 0.7; c.flashColor = '#FFFFFF';
      vfx?.spawnLightning?.(c.gx + c.face * 6, c.gy);
      vfx?.ripple?.(c.gx, c.gy, 120, '#E0F2FE', 2.5, 1.0);
      vfx?.burst?.(c.gx, c.gy, '#FFFFFF', 24, { speed: 90 });
    }
    if (c.wave >= 0) {
      c.wave += dt;
      const r = easeOutBack(c.wave / 1.1) * 260;
      c.waveR = r;
      for (const b of c.bugs) {
        if (!b.alive) continue;
        if (dist(b.x, b.y * 1, c.gx, c.gy) < r) {
          b.alive = false;
          vfx?.burst?.(b.x, b.y, '#F87171', 9, { speed: 45 });
          addFx(c, { kind: 'smoke', x: b.x, y: b.y, vy: -14, life: 0.8, size: 2, grow: 5, color: '#FECACA' });
          if (Math.random() < 0.35) addFx(c, { kind: 'text', text: '증발!', x: b.x, y: b.y - 8, vy: -18, life: 0.9, color: '#FFFFFF', size: 5 });
        }
      }
      if (c.wave > 1.6) c.wave = -2;
    }
    if (crossed(c, 6.0)) c.say('버그는... 지나갈 수 없다.', 2.0);
    if (crossed(c, 8.4)) c.say('마법사는 늦지 않는다. 배포가 늦을 뿐.', 2.0);
    for (const b of c.bugs) {
      if (!b.alive) continue;
      b.t += dt;
      const a = Math.atan2(c.gy - 8 - b.y, c.gx - b.x) + Math.sin(b.t * 3) * 0.5;
      const sp = c.slammed ? 0 : b.speed;
      b.x += Math.cos(a) * sp * dt;
      b.y += Math.sin(a) * sp * dt;
      if (b.x > c.gx - 30) b.x = c.gx - 30;
    }
    c.anchor.main = { x: c.gx, y: c.gy - 30 };
  },
  under(c, g) {
    g.save(); g.globalAlpha *= c.alpha;
    oval(g, c.gx, c.gy + 1, 8, 2, 'rgba(2,6,23,0.4)');
    glow(g, c.gx, c.gy, 18, '#E0F2FE', 0.3);
    g.restore();
    if (c.wave >= 0 && c.waveR) {
      const f = 1 - clamp(c.wave / 1.6, 0, 1);
      g.save();
      g.globalAlpha *= f;
      ring(g, c.gx, c.gy, c.waveR, c.waveR * 0.35, '#FFFFFF', 2);
      ring(g, c.gx, c.gy, c.waveR * 0.9, c.waveR * 0.32, '#93C5FD', 1);
      ring(g, c.gx, c.gy, c.waveR * 0.75, c.waveR * 0.27, '#E0F2FE', 1);
      g.restore();
    }
  },
  over(c, g) {
    const t = c.t;
    // light pillar entrance/exit
    const pillar = t < 1.3 ? 1 - seg(t, 0.8, 1.3) : t > c.dur - 1.4 ? seg(t, c.dur - 1.4, c.dur - 0.6) : 0;
    if (pillar > 0) {
      g.save();
      g.globalAlpha *= pillar * 0.6;
      g.globalCompositeOperation = 'lighter';
      const gr = g.createLinearGradient(c.gx - 12, 0, c.gx + 12, 0);
      gr.addColorStop(0, 'rgba(224,242,254,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(224,242,254,0)');
      g.fillStyle = gr;
      g.fillRect(c.gx - 12, 0, 24, c.gy + 2);
      g.restore();
    }
    for (const b of c.bugs) if (b.alive) drawBug(g, b.x, b.y, b.t, 1, b.label);
    g.save();
    g.globalAlpha *= c.alpha;
    sprite(g, GANDALF, GANDALF_PAL, c.gx - 7, c.gy - 25, c.face < 0);
    // staff in front hand
    const sx = c.gx + c.face * 7;
    const lift = R(c.staffLift * 8);
    line(g, sx, c.gy - 26 - lift, sx, c.gy - lift, '#A8A29E');
    line(g, sx + c.face, c.gy - 25 - lift, sx + c.face, c.gy - 2 - lift, '#E7E5E4');
    const orbY = c.gy - 28 - lift;
    glow(g, sx, orbY, 10 + Math.sin(t * 6) * 2 + (c.staffLift > 0.5 ? 8 : 0), '#E0F2FE', 1);
    disc(g, sx, orbY, 2, '#FFFFFF');
    px(g, c.gx + c.face * 5 - 1, c.gy - 12 - lift, 3, 2, '#E8B996');
    g.restore();
  },
  click(c, wx, wy, ctx) {
    if (!inBox(wx, wy, c.gx - 9, c.gy - 32, 18, 34)) return null;
    if (c.clicked) return { rewardGp: 5, message: '🧙 "지팡이를 함부로 만지지 말게."' };
    c.clicked = true;
    c.say('작은 자여, 고맙구나. 🧙', 1.4);
    ctx.vfx?.spawnBlessing?.(c.gx, c.gy - 10);
    return { rewardGp: 120, message: '🧙 간달프의 축복! 버그 면역 +120 GP' };
  },
};

// ============================================================================
//  6. UFO TRACTOR BEAM ABDUCTION
// ============================================================================
function drawUfo(g, x, y, t) {
  glow(g, x, y + 2, 22, '#4ADE80', 0.35);
  // glass dome + alien pilot
  oval(g, x, y - 4, 8, 6, '#0B1220');
  oval(g, x, y - 4, 7, 5, 'rgba(125,211,252,0.55)');
  disc(g, x, y - 4, 2.5, '#4ADE80');
  px(g, x - 2, y - 5, 2, 2, '#020617'); px(g, x + 1, y - 5, 2, 2, '#020617');
  px(g, x - 1, y - 8, 1, 2, '#4ADE80'); px(g, x - 2, y - 9, 1, 1, '#BBF7D0');
  px(g, x - 4, y - 8, 3, 1, 'rgba(255,255,255,0.75)');
  // hull
  oval(g, x, y + 1, 17, 4.5, '#0B1220');
  oval(g, x, y + 1, 16, 3.5, '#94A3B8');
  oval(g, x, y, 15, 2, '#CBD5E1');
  px(g, x - 15, y + 2, 30, 1, '#475569');
  oval(g, x, y + 4, 8, 1.5, '#334155');
  // spinning rim lights
  const cols = ['#F87171', '#FDE047', '#4ADE80', '#60A5FA', '#E879F9', '#FB923C'];
  for (let i = 0; i < 7; i++) {
    const a = t * 4 + (i / 7) * TAU;
    const cx = Math.cos(a);
    if (Math.sin(a) < -0.2) continue;
    px(g, x + cx * 14, y + 1 + Math.sin(a) * 1.5, 2, 1, cols[i % cols.length]);
  }
  glow(g, x, y + 5, 7, '#BBF7D0', 0.8);
}

const MINI_DEV = [
  '..KKKK..',
  '.KhhhhK.',
  '.KSSSSK.',
  '.KSeSeK.',
  '..KSSK..',
  '.KGGGGK.',
  'KSGGGGSK',
  '.KBBBBK.',
  '.KB..BK.',
  '.KK..KK.',
];
const MINI_DEV_PAL = { K: '#111827', h: '#7C2D12', S: '#F2C9A0', e: '#111827', G: '#76B900', B: '#1E3A8A' };

BEH.ufo = {
  init(c, ctx) {
    const list = actorList(ctx);
    c.target = list.length ? pick(list) : null;
    c.dummy = c.target ? null : { x: rnd(48, WORLD_W - 64), y: rnd(110, WORLD_H - 48), z: 0 };
    c.ux = -30; c.uy = 20; c.beam = 0; c.lift = 0; c.released = false;
  },
  tgt(c) { return c.target || c.dummy; },
  update(c, dt, ctx) {
    const t = c.t;
    const tg = this.tgt(c);
    const fx = tg.x + 8, fy = tg.y + 4;
    const hoverY = Math.max(22, fy - 58);
    if (t < 2.2) {
      const k = smooth(t / 2.2);
      c.ux = lerp(-30, fx, k); c.uy = lerp(20, hoverY, k) + Math.sin(t * 3) * 2;
    } else if (t < 8.2) {
      c.ux = lerp(c.ux, fx, dt * 4); c.uy = hoverY + Math.sin(t * 2.5) * 2;
    } else {
      const k = (t - 8.2) / 2.8;
      c.ux += (60 + k * 260) * dt; c.uy -= (20 + k * 140) * dt;
    }
    c.beam = t < 2.4 ? 0 : t < 2.9 ? seg(t, 2.4, 2.9) : t < 7.8 ? 1 : 1 - seg(t, 7.8, 8.3);
    if (crossed(c, 2.4)) { reactNear(ctx, fx, fy, 70, '👽 뭐, 뭐야?!', 0); }
    if (crossed(c, 3.0) && c.target) { emote(c.target, '으아아 납치당한다!! 👽', 3.0); }
    if (t >= 3.0 && t < 7.6) {
      c.lift = Math.min(22, c.lift + dt * 9) + Math.sin(t * 4) * 0.05;
      try {
        if (c.target) { c.target.z = c.lift + Math.sin(t * 4) * 1.5; c.target.vz = 0; if (Array.isArray(c.target.path)) c.target.path = []; }
        else c.dummy.z = c.lift + Math.sin(t * 4) * 1.5;
      } catch { /* ignore */ }
      if (Math.random() < dt * 10) addFx(c, { kind: 'star', x: fx + rnd(-8, 8), y: fy - c.lift - rnd(0, 20), vy: -16, life: 0.6, size: 1, color: '#BBF7D0' });
    } else if (t >= 7.6 && !c.released) {
      this.release(c);
    }
    if (crossed(c, 4.4)) c.say('지구인 코드 너무 얽혀있어...', 2.4);
    if (crossed(c, 7.0)) c.say('샘플 채취 완료. 반납합니다 👽', 1.8);
    if (t > 2.9 && t < 7.8 && Math.random() < dt * 6) {
      addFx(c, { kind: 'ring', x: fx, y: fy, vy: -rnd(26, 40), life: 1.2, size: 6, grow: -3, sx: 1, sy: 0.3, color: '#86EFAC', add: true });
    }
    c.anchor.main = { x: c.ux, y: c.uy - 10 };
    c.fx0 = fx; c.fy0 = fy;
  },
  release(c) {
    c.released = true;
    try {
      if (c.target) { c.target.vz = 0; if (!(c.target.z > 0)) c.target.z = 0.1; emote(c.target, '휴... 살았다 😮‍💨', 2.0); }
      if (c.dummy) c.dummy.z = 0;
    } catch { /* ignore */ }
  },
  end(c) { if (!c.released) this.release(c); },
  under(c, g) {
    if (c.beam <= 0) return;
    const pulse = 0.65 + Math.sin(c.t * 8) * 0.2;
    g.save();
    g.globalAlpha *= c.beam * pulse;
    oval(g, c.fx0, c.fy0 + 1, 15, 4, 'rgba(74,222,128,0.35)');
    ring(g, c.fx0, c.fy0 + 1, 15, 4, '#86EFAC');
    ring(g, c.fx0, c.fy0 + 1, 10 + Math.sin(c.t * 6) * 2, 2.8, '#BBF7D0');
    g.restore();
  },
  over(c, g) {
    const t = c.t;
    if (c.dummy) {
      const d = c.dummy;
      oval(g, d.x + 8, d.y + 5, 5, 1.5, 'rgba(2,6,23,0.35)');
      sprite(g, MINI_DEV, MINI_DEV_PAL, d.x + 4, d.y - 5 - d.z);
    }
    if (c.beam > 0) {
      const x0 = c.ux, y0 = c.uy + 4;
      g.save();
      g.globalAlpha *= c.beam * (0.55 + Math.sin(t * 9) * 0.12);
      g.globalCompositeOperation = 'lighter';
      const gr = g.createLinearGradient(0, y0, 0, c.fy0);
      gr.addColorStop(0, 'rgba(187,247,208,0.75)');
      gr.addColorStop(1, 'rgba(74,222,128,0.12)');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x0 - 6, y0); g.lineTo(x0 + 6, y0); g.lineTo(c.fx0 + 16, c.fy0); g.lineTo(c.fx0 - 16, c.fy0); g.closePath(); g.fill();
      // scrolling rings inside the cone
      for (let i = 0; i < 4; i++) {
        const k = ((t * 0.6 + i / 4) % 1);
        const yy = lerp(c.fy0, y0, k);
        const w = lerp(16, 6, k);
        ring(g, lerp(c.fx0, x0, k), yy, w, w * 0.25, '#DCFCE7');
      }
      g.restore();
    }
    if (c.ux > -60 && c.ux < WORLD_W + 60 && c.uy > -40) drawUfo(g, c.ux, c.uy, t);
  },
  click(c, wx, wy, ctx) {
    if (!inBox(wx, wy, c.ux - 18, c.uy - 11, 36, 18)) return null;
    if (c.clicked) return { rewardGp: 5, message: '🛸 이미 외계 기술을 획득했다!' };
    c.clicked = true;
    if (!c.released && c.t > 3) this.release(c);
    c.say('삐빅! 지구인 공격 감지! 철수! 🛸', 1.4);
    ctx.vfx?.burst?.(c.ux, c.uy, '#4ADE80', 18, { speed: 50 });
    if (c.t < 8.2) { c.prevT = c.t; c.t = 8.2; }
    return { rewardGp: 90, message: '🛸 UFO 격퇴! 외계 기술 획득 +90 GP' };
  },
};

// ============================================================================
//  7. KAIJU OUTSIDE THE PANORAMIC WINDOW
// ============================================================================
function drawKaiju(g, kx, headTop, face, t, charge, beamOn, eyeOpen) {
  // body is drawn facing right, mirrored if face<0, origin at head top-center
  g.save();
  g.translate(R(kx), R(headTop));
  if (face < 0) g.scale(-1, 1);
  const body = '#0F2A24', shade = '#081A16', rim = '#2D6A5A';
  // shoulders + torso (extends far below the window — gets clipped)
  g.fillStyle = shade;
  g.beginPath(); g.moveTo(-30, 60); g.lineTo(-24, 14); g.lineTo(-8, 8); g.lineTo(10, 10); g.lineTo(24, 22); g.lineTo(30, 60); g.closePath(); g.fill();
  g.fillStyle = body;
  g.beginPath(); g.moveTo(-26, 60); g.lineTo(-20, 15); g.lineTo(-6, 9); g.lineTo(8, 11); g.lineTo(20, 22); g.lineTo(24, 60); g.closePath(); g.fill();
  // dorsal fins along the back (left side), glowing when charging
  const fins = [[-22, 10, 9], [-27, 17, 11], [-31, 25, 9], [-33, 33, 7]];
  fins.forEach(([fx, fy, fh], i) => {
    const lit = clamp(charge * 4 - i, 0, 1);
    g.fillStyle = lit > 0 ? (Math.random() > 0.15 ? '#7DD3FC' : '#E0F2FE') : '#13332C';
    g.beginPath(); g.moveTo(fx + 5, fy + 3); g.lineTo(fx - fh * 0.6, fy - fh * 0.6); g.lineTo(fx - 1, fy + 2); g.lineTo(fx - fh * 0.3, fy - fh * 0.15); g.lineTo(fx + 3, fy + 7); g.closePath(); g.fill();
    if (lit > 0) glow(g, fx - 2, fy, 8 + lit * 4, '#38BDF8', lit * 0.9);
  });
  // head
  g.fillStyle = shade;
  g.beginPath(); g.moveTo(-10, 12); g.lineTo(-9, 2); g.lineTo(-3, -1); g.lineTo(6, 0); g.lineTo(16, 5); g.lineTo(18, 9); g.lineTo(9, 13); g.closePath(); g.fill();
  g.fillStyle = body;
  g.beginPath(); g.moveTo(-8, 11); g.lineTo(-7, 3); g.lineTo(-2, 1); g.lineTo(6, 2); g.lineTo(15, 6); g.lineTo(16, 8); g.lineTo(8, 11); g.closePath(); g.fill();
  // rim light on the head top
  line(g, -6, 2, 5, 1, rim);
  line(g, 6, 2, 14, 5, rim);
  // jaw opens for the beam
  const jaw = beamOn ? 3 : charge > 0.6 ? 1 : 0;
  g.fillStyle = shade;
  g.beginPath(); g.moveTo(2, 11 + jaw); g.lineTo(15, 9 + jaw * 1.5); g.lineTo(8, 15 + jaw); g.closePath(); g.fill();
  if (jaw > 0) { px(g, 9, 9, 7, jaw + 1, '#0C4A6E'); glow(g, 14, 10, 6 + jaw * 2, '#38BDF8', 1); }
  // glowing cyan eye
  if (eyeOpen) {
    px(g, 6, 4, 3, 1, '#A5F3FC');
    px(g, 7, 4, 1, 1, '#FFFFFF');
    glow(g, 7.5, 4.5, 6, '#22D3EE', 0.95);
  }
  // raised claw
  g.fillStyle = shade;
  g.beginPath(); g.moveTo(16, 24); g.lineTo(26, 16 + Math.sin(t * 3) * 2); g.lineTo(28, 20); g.lineTo(20, 30); g.closePath(); g.fill();
  px(g, 26, 14 + Math.sin(t * 3) * 2, 1, 2, '#E5E7EB'); px(g, 28, 16 + Math.sin(t * 3) * 2, 1, 2, '#E5E7EB');
  g.restore();
}

BEH.kaiju = {
  init(c) {
    c.face = Math.random() < 0.5 ? -1 : 1;
    // peeks through the wide top panoramic window (x 72..340), drifting slowly while it charges
    const ww = WINDOW.x1 - WINDOW.x0;
    c.kx = c.face < 0 ? rnd(WINDOW.x0 + ww * 0.55, WINDOW.x1 - 24) : rnd(WINDOW.x0 + 24, WINDOW.x0 + ww * 0.45);
    c.rise = 0; c.charge = 0; c.beam = 0;
  },
  update(c, dt, ctx) {
    const t = c.t;
    c.rise = t < 2.4 ? smooth(t / 2.4) : t > c.dur - 1.6 ? smooth((c.dur - t) / 1.6) : 1;
    c.kx += c.face * 4 * dt;
    for (const s of [0.8, 1.7, 2.6, 3.5]) if (crossed(c, s)) { shake(ctx, 2.6, 0.3); addFx(c, { kind: 'text', text: '쿵!', x: c.kx + rnd(-20, 20), y: WINDOW.y1 + 9, vy: -10, life: 0.7, color: '#A5F3FC', size: 6 }); }
    if (crossed(c, 2.0)) { reactNear(ctx, (WINDOW.x0 + WINDOW.x1) / 2, WINDOW.y1 + 60, 720, '😱 창밖에 괴수가!!', 60); }
    if (crossed(c, 3.2)) c.say('끼야오오오옹!!! 🦖', 1.8);
    c.charge = t < 4.6 ? 0 : t < 6.9 ? seg(t, 4.6, 6.9) : t < 8.6 ? 1 : Math.max(0, 1 - (t - 8.6) * 2);
    if (t > 4.6 && t < 6.9 && Math.random() < dt * 4) shake(ctx, 0.8, 0.12);
    c.beam = t > 6.9 && t < 8.6 ? 1 : 0;
    if (crossed(c, 6.9)) { shake(ctx, 4.5, 1.6); c.flash = 0.6; c.flashColor = '#7DD3FC'; ctx.vfx?.popup?.(clamp(c.kx, WINDOW.x0 + 36, WINDOW.x1 - 36), WINDOW.y1 + 13, '☢ ATOMIC BEAM!!', '#7DD3FC', 1.1); }
    if (crossed(c, 8.9)) c.say('...(그냥 지나가던 괴수였음)', 1.6);
    c.anchor.main = { x: clamp(c.kx, WINDOW.x0 + 16, WINDOW.x1 - 16), y: WINDOW.y1 + 16 };
  },
  under(c, g) {
    const t = c.t;
    g.save();
    g.beginPath(); g.rect(WINDOW.x0, WINDOW.y0, WINDOW.x1 - WINDOW.x0, WINDOW.y1 - WINDOW.y0); g.clip();
    const headTop = lerp(WINDOW.y1 + 4, WINDOW.y0 + 2, c.rise);
    const bob = Math.sin(t * 2.2) * 0.8;
    // ominous red sky flash
    if (c.rise > 0.3) { g.fillStyle = `rgba(239,68,68,${0.07 * c.rise * (0.6 + Math.sin(t * 5) * 0.4)})`; g.fillRect(WINDOW.x0, WINDOW.y0, WINDOW.x1 - WINDOW.x0, WINDOW.y1 - WINDOW.y0); }
    drawKaiju(g, c.kx, headTop + bob, c.face, t, c.charge, c.beam > 0, Math.sin(t * 1.3) > -0.95);
    if (c.beam > 0) {
      const mouthX = c.kx + c.face * 14, mouthY = headTop + bob + 10;
      const endX = c.face > 0 ? WINDOW.x1 : WINDOW.x0;
      const x0 = Math.min(mouthX, endX), w = Math.abs(endX - mouthX);
      const fl = Math.random();
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = `rgba(56,189,248,${0.45 + fl * 0.2})`; g.fillRect(x0, mouthY - 3, w, 7);
      g.fillStyle = 'rgba(165,243,252,0.9)'; g.fillRect(x0, mouthY - 1, w, 3);
      g.fillStyle = '#FFFFFF'; g.fillRect(x0, mouthY, w, 1);
      g.restore();
      glow(g, endX, mouthY, 20 + fl * 8, '#7DD3FC', 1);
      glow(g, mouthX, mouthY, 10, '#E0F2FE', 1);
    }
    // glass reflection streaks (sells "behind the window")
    g.fillStyle = 'rgba(186,230,253,0.10)';
    for (let i = 0; i < 4; i++) {
      const sx = WINDOW.x0 + ((i * 71 + t * 6) % (WINDOW.x1 - WINDOW.x0));
      g.beginPath(); g.moveTo(sx, WINDOW.y0); g.lineTo(sx + 6, WINDOW.y0); g.lineTo(sx - 4, WINDOW.y1); g.lineTo(sx - 10, WINDOW.y1); g.closePath(); g.fill();
    }
    g.restore();
  },
  over() { /* sprite lives behind the glass (drawUnder) */ },
  click(c, wx, wy, ctx) {
    if (!(wy >= WINDOW.y0 - 2 && wy <= WINDOW.y1 + 4 && Math.abs(wx - c.kx) < 40 && c.rise > 0.3)) return null;
    if (c.clicked) return { rewardGp: 5, message: '📸 괴수는 이미 찍었다!' };
    c.clicked = true;
    c.flash = 0.8; c.flashColor = '#FFFFFF';
    c.say('📸 찰칵! 특종이다!', 1.4);
    return { rewardGp: 120, message: '🦖 괴수 사진 특종! 언론 보도 +120 GP' };
  },
};

// ============================================================================
//  8. RAINY-DAY FOREST SPIRIT + 4 SOOT SPRITES
// ============================================================================
function drawSoot(g, x, y, t, i) {
  // fuzzy black ball with jittered spikes, white eyes
  disc(g, x, y, 2.5, '#0A0A0A');
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + Math.sin(t * 9 + i + k) * 0.2;
    px(g, x + Math.cos(a) * 3.5, y + Math.sin(a) * 3.5, 1, 1, '#171717');
  }
  px(g, x - 2, y - 1, 2, 2, '#FFFFFF'); px(g, x + 1, y - 1, 2, 2, '#FFFFFF');
  px(g, x - 1, y, 1, 1, '#000000'); px(g, x + 1, y, 1, 1, '#000000');
}

function drawSpirit(g, x, y, t, grin, blink) {
  // origin at feet center
  const body = '#8D9399', dark = '#4B5258', out = '#2A2F35', belly = '#EDE7D9';
  // ears
  for (const s of [-1, 1]) {
    g.fillStyle = out;
    g.beginPath(); g.moveTo(x + s * 4, y - 31); g.lineTo(x + s * 8, y - 42); g.lineTo(x + s * 11, y - 30); g.closePath(); g.fill();
    g.fillStyle = body;
    g.beginPath(); g.moveTo(x + s * 5, y - 31); g.lineTo(x + s * 8, y - 40); g.lineTo(x + s * 10, y - 31); g.closePath(); g.fill();
  }
  oval(g, x, y - 16, 16, 17, out);
  oval(g, x, y - 16, 15, 16, body);
  oval(g, x - 4, y - 25, 7, 4, '#A3A9AE');
  oval(g, x, y - 11, 11, 10, belly);
  // chevron marks on the belly
  const chev = [[-5, -16], [0, -16], [5, -16], [-3, -12], [3, -12]];
  for (const [cx, cy] of chev) {
    px(g, x + cx - 1, y + cy, 1, 1, dark); px(g, x + cx, y + cy - 1, 1, 1, dark); px(g, x + cx + 1, y + cy, 1, 1, dark);
  }
  // arms
  oval(g, x - 14, y - 14, 3, 5, out); oval(g, x - 14, y - 14, 2, 4, body);
  oval(g, x + 14, y - 16, 3, 5, out); oval(g, x + 14, y - 16, 2, 4, body);
  // feet + claws
  oval(g, x - 7, y - 1, 5, 2, out); oval(g, x + 7, y - 1, 5, 2, out);
  for (const fx of [-9, -7, -5, 5, 7, 9]) px(g, x + fx, y, 1, 1, '#F5F5F4');
  // eyes
  if (blink) { px(g, x - 8, y - 26, 4, 1, out); px(g, x + 5, y - 26, 4, 1, out); }
  else {
    disc(g, x - 6, y - 26, 2.2, '#FFFFFF'); disc(g, x + 6, y - 26, 2.2, '#FFFFFF');
    disc(g, x - 6, y - 26, 0.8, '#111111'); disc(g, x + 6, y - 26, 0.8, '#111111');
    ring(g, x - 6, y - 26, 2.6, 2.6, out); ring(g, x + 6, y - 26, 2.6, 2.6, out);
  }
  // nose
  px(g, x - 1, y - 28, 3, 1, out); px(g, x, y - 27, 1, 1, out);
  // whiskers
  for (const s of [-1, 1]) {
    line(g, x + s * 9, y - 23, x + s * 15, y - 25, out);
    line(g, x + s * 9, y - 22, x + s * 16, y - 22, out);
  }
  // mouth
  if (grin > 0) {
    oval(g, x, y - 21, 8 * grin + 2, 2.5 * grin + 0.5, '#3F1D1D');
    px(g, x - 7 * grin, y - 22, R(14 * grin), 1, '#F5F5F4');
  } else {
    px(g, x - 3, y - 22, 7, 1, out);
  }
}

function drawLeafUmbrella(g, x, y, t) {
  // stem to the raised right hand
  line(g, x + 14, y - 18, x + 4, y - 47, '#3F6212');
  const cx = x + 3, cy = y - 49 + Math.sin(t * 1.5) * 0.6;
  oval(g, cx, cy, 20, 6, '#14532D');
  oval(g, cx, cy, 19, 5, '#16A34A');
  oval(g, cx - 4, cy - 2, 12, 2, '#4ADE80');
  line(g, cx - 18, cy, cx + 18, cy, '#166534');
  for (let k = -14; k <= 14; k += 5) line(g, cx + k, cy, cx + k + 3, cy - 3, '#15803D');
  px(g, cx + 19, cy - 1, 2, 1, '#14532D');
}

BEH.totoro = {
  init(c) {
    // cozy spot: the East Lounge sofa corner, or the Smoking Terrace garden
    if (Math.random() < 0.6) { c.zone = 'lounge'; c.x = 496 + rnd(-20, 44); c.y = 148 + rnd(-4, 30); }
    else { c.zone = 'terrace'; c.x = (TERRACE.x0 + TERRACE.x1) / 2 + rnd(-3, 3); c.y = rnd(TERRACE.y0 + 92, TERRACE.y1 - 12); }
    c.grin = 0; c.blinkT = 2; c.scatter = 0;
    c.soots = [0, 1, 2, 3].map((i) => ({ ox: [-22, -12, 13, 23][i], hop: rnd(0, 6), sp: rnd(5, 8), off: 0 }));
  },
  update(c, dt, ctx) {
    const t = c.t;
    const rainy = /rain|storm|비/i.test(String(ctx.weather ?? ''));
    c.blinkT -= dt;
    if (c.blinkT < -0.12) c.blinkT = rnd(1.8, 3.4);
    if (crossed(c, 1.4)) c.say(rainy ? '보오오~ 오늘 비 와서 좋다 ☔' : '보오오~ ☔', 1.8);
    if (crossed(c, 4.5)) c.say('마쿠로쿠로스케들도 왔어요! 🖤', 1.8, 'soot');
    if (crossed(c, 7.0)) {
      c.say('보오오오오오오!!!', 1.6, 'main', { size: 7 });
      shake(ctx, 2.2, 0.45);
      c.scatter = 1.4;
      reactNear(ctx, c.x, c.y, 90, '😆 숲의 정령이다!', 55);
      for (let i = 0; i < 10; i++) addFx(c, { kind: 'leaf', x: c.x + rnd(-20, 20), y: c.y - 50, vx: rnd(-30, 30), vy: rnd(-20, 5), g: 30, drag: 1, life: 1.8, vr: 8, color: pick(['#4ADE80', '#22C55E', '#86EFAC']) });
    }
    if (crossed(c, 11.6)) c.say('다음 비 오는 날에 또 봐요 🍃', 1.8);
    const grinTarget = (t > 6.8 && t < 8.6) || c.happy > 0 ? 1 : 0;
    c.happy = Math.max(0, (c.happy || 0) - dt);
    c.grin = lerp(c.grin, grinTarget, dt * 8);
    c.scatter = Math.max(0, c.scatter - dt);
    for (const s of c.soots) s.off = lerp(s.off, c.scatter > 0 ? Math.sign(s.ox) * 14 : 0, dt * 5);
    // personal rain cloud
    if (Math.random() < dt * 26) {
      addFx(c, { kind: 'drop', x: c.x + rnd(-30, 32), y: c.y - 82, vy: 150, life: 0.6, color: '#93C5FD', floor: null });
    }
    for (const p of c.fx) {
      if (p.kind !== 'drop' || p.life <= 0) continue;
      const leafY = c.y - 52, inLeaf = Math.abs(p.x - (c.x + 3)) < 19;
      if ((inLeaf && p.y > leafY - 2) || p.y > c.y + 2) {
        p.life = 0;
        for (let k = 0; k < 2; k++) addFx(c, { kind: 'sq', x: p.x, y: p.y, vx: rnd(-20, 20), vy: -rnd(10, 30), g: 200, life: 0.25, color: '#BFDBFE' });
      }
    }
    c.alpha = t < 0.8 ? seg(t, 0, 0.8) : t > c.dur - 1 ? seg(c.dur - t, 0, 1) : 1;
    c.pop = t < 1.0 ? easeOutBack(t / 1.0) : 1;
    c.anchor.main = { x: c.x, y: c.y - 58 };
    c.anchor.soot = { x: c.x + c.soots[3].ox, y: c.y - 8 };
  },
  under(c, g) {
    g.save(); g.globalAlpha *= c.alpha;
    oval(g, c.x, c.y + 1, 18, 3.5, 'rgba(2,6,23,0.35)');
    oval(g, c.x + 3, c.y + 2, 22, 4, 'rgba(59,130,246,0.12)');
    g.restore();
  },
  over(c, g) {
    const t = c.t;
    g.save();
    g.globalAlpha *= c.alpha;
    if (c.pop < 1) {
      g.translate(c.x, c.y);
      g.scale(1, Math.max(0.05, c.pop));
      g.translate(-c.x, -c.y);
    }
    drawSpirit(g, c.x, c.y, t, c.grin, c.blinkT < 0);
    drawLeafUmbrella(g, c.x, c.y, t);
    g.restore();
    g.save();
    g.globalAlpha *= c.alpha;
    c.soots.forEach((s, i) => {
      const hop = Math.abs(Math.sin(t * s.sp + s.hop)) * (c.scatter > 0 ? 9 : 5);
      const sx = c.x + s.ox + s.off, sy = c.y - 3 - hop;
      oval(g, sx, c.y + 1, 2.5, 0.8, 'rgba(0,0,0,0.3)');
      drawSoot(g, sx, sy, t, i);
    });
    g.restore();
  },
  click(c, wx, wy, ctx) {
    for (const s of c.soots) {
      if (dist(wx, wy, c.x + s.ox + s.off, c.y - 5) < 5) {
        c.scatter = 1;
        ctx.vfx?.burst?.(wx, wy, '#111827', 10, { speed: 30 });
        return { rewardGp: 25, message: '🖤 마쿠로쿠로스케 쓰다듬기! +25 GP' };
      }
    }
    if (!inBox(wx, wy, c.x - 18, c.y - 44, 36, 46)) return null;
    c.happy = 1.4;
    c.say('보오! 🌰', 1.2);
    for (let i = 0; i < 8; i++) addFx(c, { kind: 'acorn', x: c.x + rnd(-6, 6), y: c.y - 20, vx: rnd(-50, 50), vy: -rnd(50, 90), g: 260, floor: c.y + rnd(-2, 4), bounce: 0.4, life: 2.2 });
    const first = !c.clicked;
    c.clicked = true;
    return { rewardGp: first ? 60 : 5, message: '🌰 숲의 정령이 도토리를 선물했다! +GP' };
  },
};

// ============================================================================
//  9. GREEN WARP PIPE — coin fountain + chomper bug
// ============================================================================
function drawPipe(g, x, base, h) {
  if (h <= 0) return;
  g.save();
  g.beginPath(); g.rect(x - 14, base - 40, 28, 40); g.clip();
  const top = base - h;
  // body
  px(g, x - 9, top + 6, 18, h, '#052E16');
  px(g, x - 8, top + 6, 16, h, '#16A34A');
  px(g, x - 8, top + 6, 3, h, '#14532D');
  px(g, x - 3, top + 6, 2, h, '#4ADE80');
  px(g, x - 1, top + 6, 1, h, '#BBF7D0');
  px(g, x + 5, top + 6, 2, h, '#15803D');
  // lip
  px(g, x - 12, top, 24, 7, '#052E16');
  px(g, x - 11, top + 1, 22, 5, '#22C55E');
  px(g, x - 11, top + 1, 3, 5, '#166534');
  px(g, x - 5, top + 1, 3, 5, '#86EFAC');
  px(g, x - 2, top + 1, 1, 5, '#F0FDF4');
  px(g, x + 7, top + 1, 2, 5, '#15803D');
  // mouth opening
  px(g, x - 10, top - 1, 20, 2, '#052E16');
  px(g, x - 9, top - 1, 18, 1, '#020617');
  g.restore();
}

function drawChomper(g, x, y, t, open) {
  // purple beetle-bug with big chomping mandibles
  const o = R(open * 3);
  oval(g, x, y, 7, 6, '#1E1B4B');
  oval(g, x, y, 6, 5, '#7C3AED');
  oval(g, x - 2, y - 2, 3, 2, '#A78BFA');
  px(g, x - 4, y - 7, 1, 3, '#1E1B4B'); px(g, x + 3, y - 7, 1, 3, '#1E1B4B');
  px(g, x - 5, y - 8, 1, 1, '#FDE047'); px(g, x + 4, y - 8, 1, 1, '#FDE047');
  px(g, x - 3, y - 2, 2, 2, '#FFFFFF'); px(g, x + 2, y - 2, 2, 2, '#FFFFFF');
  px(g, x - 2, y - 1, 1, 1, '#000000'); px(g, x + 2, y - 1, 1, 1, '#000000');
  // mandibles
  px(g, x - 5, y + 2, 4, 2, '#F5F5F4'); px(g, x + 2, y + 2, 4, 2, '#F5F5F4');
  px(g, x - 3, y + 3, 7, o, '#3B0764');
  px(g, x - 4, y + 3 + o, 3, 1, '#F5F5F4'); px(g, x + 2, y + 3 + o, 3, 1, '#F5F5F4');
}

BEH.warp_pipe = {
  init(c) {
    c.base = rnd(FOUNDRY.y0 + 80, FOUNDRY.y1 - 24);
    c.x = clamp(offReactor(rnd(FOUNDRY.x0 + 40, FOUNDRY.x1 - 30), c.base - 12), FOUNDRY.x0 + 24, FOUNDRY.x1 - 20);
    c.h = 0; c.coinAcc = 0; c.chomp = 0; c.collected = 0;
  },
  update(c, dt, ctx) {
    const t = c.t;
    c.h = t < 1 ? 26 * easeOutBack(t / 1) : t > c.dur - 1 ? 26 * smooth((c.dur - t) / 1) : 26;
    if (crossed(c, 0.05)) { shake(ctx, 2, 0.3); ctx.vfx?.burst?.(c.x, c.base, '#78716C', 14, { speed: 50 }); }
    if (crossed(c, 1.1)) c.say('뿅! 띠링띠링~ 🪙', 1.4);
    if (t > 1.4 && t < 7) {
      c.coinAcc += dt;
      while (c.coinAcc > 0.24) {
        c.coinAcc -= 0.24;
        addFx(c, { kind: 'coin', x: c.x + rnd(-3, 3), y: c.base - c.h - 2, vx: rnd(-55, 55), vy: -rnd(110, 150), g: 300, floor: c.base + rnd(-8, 22), bounce: 0.45, life: 4.2, vr: rnd(8, 14), coin: true });
      }
    }
    c.chompOut = t < 7.2 ? 0 : t < 7.8 ? seg(t, 7.2, 7.8) : t < 10.2 ? 1 : 1 - seg(t, 10.2, 10.8);
    c.chomp = (Math.sin(t * 14) + 1) / 2;
    if (crossed(c, 7.6)) c.say('냠냠! 버그 출현 🪲', 1.6, 'chomper');
    c.anchor.main = { x: c.x, y: c.base - c.h - 6 };
    c.anchor.chomper = { x: c.x, y: c.base - c.h - 14 };
  },
  under(c, g) {
    oval(g, c.x, c.base + 1, 14, 3.5, 'rgba(2,6,23,0.5)');
    oval(g, c.x, c.base, 11, 2.5, '#0C0A09');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.5;
      line(g, c.x + Math.cos(a) * 12, c.base + Math.sin(a) * 3, c.x + Math.cos(a) * 18, c.base + Math.sin(a) * 5, '#1C1917');
    }
    for (const p of c.fx) if (p.coin && p.vy === 0) oval(g, p.x, p.y + 4, 2, 0.6, 'rgba(0,0,0,0.3)');
  },
  over(c, g) {
    if (c.chompOut > 0) {
      g.save();
      g.beginPath(); g.rect(c.x - 12, 0, 24, c.base - c.h); g.clip();
      drawChomper(g, c.x, c.base - c.h - 8 * c.chompOut + 8 - 6, c.t, c.chomp);
      g.restore();
    }
    drawPipe(g, c.x, c.base, c.h);
  },
  click(c, wx, wy, ctx) {
    for (let i = c.fx.length - 1; i >= 0; i--) {
      const p = c.fx[i];
      if (p.coin && dist(wx, wy, p.x, p.y) < 7) {
        c.fx.splice(i, 1);
        c.collected++;
        addFx(c, { kind: 'text', text: '+10', x: p.x, y: p.y - 6, vy: -24, life: 0.7, color: '#FDE047', size: 5 });
        ctx.vfx?.burst?.(p.x, p.y, '#FDE047', 6, { speed: 30 });
        return { rewardGp: 10, message: '🪙 코인 획득! +10 GP' };
      }
    }
    if (c.chompOut > 0.5 && dist(wx, wy, c.x, c.base - c.h - 6) < 9) {
      c.chompOut = 0; c.prevT = c.t; c.t = Math.max(c.t, 10.8);
      ctx.vfx?.burst?.(c.x, c.base - c.h - 6, '#A78BFA', 14, { speed: 45 });
      return { rewardGp: 40, message: '🪲 냠냠 버그 퇴치! +40 GP' };
    }
    if (inBox(wx, wy, c.x - 12, c.base - c.h - 2, 24, c.h + 3)) {
      const coins = c.fx.filter((p) => p.coin);
      const n = coins.length;
      for (const p of coins) { p.life = 0; ctx.vfx?.burst?.(p.x, p.y, '#FDE047', 3, { speed: 20 }); }
      c.collected += n;
      c.say(n ? `코인 ${n}개 싹쓸이! 🪙` : '파이프 안은 텅 비었다...', 1.2);
      return { rewardGp: Math.max(20, n * 10), message: `🍄 워프 파이프 코인 일괄 수집 (${n}개)!` };
    }
    return null;
  },
};

// ============================================================================
//  10. SHADOW-CLONE NINJA TRIO
// ============================================================================
const NINJA_PAL = { K: '#020617', N: '#1E293B', n: '#0F172A', c: '#22D3EE', s: '#F2C9A0', e: '#020617', g: '#94A3B8' };
const NINJA = [
  '..KKKK...',
  '.KNNNNK..',
  'KccccccK.',
  'KNssesNK.',
  '.KNNNNK..',
  'KNNNNNNK.',
  'KNnNNnNK.',
  '.KNNNNK..',
  '.KN..NK..',
  '.KK..KK..',
];

function drawNinja(g, x, y, face, t, alpha = 1, tint = null) {
  g.save();
  g.globalAlpha *= alpha;
  g.translate(R(x), R(y));
  if (face < 0) g.scale(-1, 1);
  // katana on back
  line(g, -4, -11, 3, -4, '#94A3B8');
  px(g, -5, -12, 2, 2, '#7F1D1D');
  sprite(g, NINJA, tint ? Object.fromEntries(Object.keys(NINJA_PAL).map((k) => [k, tint])) : NINJA_PAL, -4, -10);
  // headband tails fluttering behind
  const w = Math.sin(t * 18);
  px(g, -5, -8 + R(w), 2, 1, tint || '#22D3EE');
  px(g, -7, -8 + R(w * 1.5), 2, 1, tint || '#67E8F9');
  px(g, -6, -7 - R(w), 2, 1, tint || '#22D3EE');
  g.restore();
}

function drawLog(g, x, y) {
  oval(g, x, y - 3, 6, 3, '#78350F');
  oval(g, x, y - 3, 5, 2, '#A16207');
  oval(g, x + 5, y - 3, 2, 3, '#FDE68A');
  px(g, x + 5, y - 3, 1, 1, '#A16207');
}

BEH.ninja = {
  init(c) {
    // Z-dash zone: mostly the wide Foundry floor, sometimes the East Lounge
    const box = Math.random() < 0.75
      ? { x0: FOUNDRY.x0 + 12, x1: FOUNDRY.x1 - 8, y0: FOUNDRY.y0 + 40, y1: FOUNDRY.y1 - 10 }
      : { x0: LOUNGE.x0 + 10, x1: LOUNGE.x1 - 10, y0: LOUNGE.y0 + 40, y1: LOUNGE.y1 - 4 };
    c.box = box;
    c.cx = rnd(box.x0 + 60, box.x1 - 60); c.cy = rnd(box.y0 + 40, box.y1 - 40);
    const ySpan = Math.min(140, box.y1 - box.y0 - 16);
    c.ninjas = [0, 1, 2].map((i) => {
      const pts = [];
      for (let k = 0; k < 7; k++) {
        const left = k % 2 === 0;
        pts.push({ x: clamp(c.cx + (left ? -1 : 1) * rnd(45, 110), box.x0, box.x1), y: clamp(c.cy - ySpan / 2 + k * (ySpan / 6) + (i - 1) * 10, box.y0, box.y1) });
      }
      return { x: c.cx, y: c.cy, face: 1, pts, idx: 0, mode: 'pause', timer: 0.4 + i * 0.25, trail: [], slash: 0, sx: 0, sy: 0, log: false, gone: false };
    });
  },
  update(c, dt, ctx) {
    const t = c.t;
    if (crossed(c, 0.01)) this.poof(c, c.cx, c.cy, 26, ctx);
    if (crossed(c, 0.6)) c.say('닌닌! 그림자 분신술! 🥷', 1.6, 'n0');
    if (crossed(c, 3.2)) c.say('버그를 베어라!', 1.4, 'n1');
    if (crossed(c, 5.6)) c.say('커밋은 그림자처럼... 🌑', 1.6, 'n2');
    const ending = t > c.dur - 1;
    c.ninjas.forEach((n, i) => {
      if (n.gone) return;
      n.slash = Math.max(0, n.slash - dt);
      if (ending && !n.vanished) { n.vanished = true; n.gone = true; this.poof(c, n.x, n.y - 5, 12, ctx); return; }
      if (n.log) return;
      n.timer -= dt;
      if (n.mode === 'pause' && n.timer <= 0) {
        n.mode = 'dash'; n.timer = 0.2;
        n.from = { x: n.x, y: n.y }; n.to = n.pts[n.idx % n.pts.length]; n.idx++;
        n.face = n.to.x >= n.x ? 1 : -1;
      } else if (n.mode === 'dash') {
        const k = 1 - clamp(n.timer / 0.2, 0, 1);
        n.x = lerp(n.from.x, n.to.x, k); n.y = lerp(n.from.y, n.to.y, k);
        n.trail.push({ x: n.x, y: n.y, life: 0.25, face: n.face });
        if (n.timer <= 0) {
          n.mode = 'pause'; n.timer = rnd(0.35, 0.6);
          n.slash = 0.28; n.sx = n.x + n.face * 6; n.sy = n.y - 6;
          for (let k2 = 0; k2 < 5; k2++) addFx(c, { kind: 'spark', x: n.sx, y: n.sy, vx: n.face * rnd(30, 90), vy: rnd(-50, 30), life: 0.3, color: '#67E8F9', add: true });
          reactNear(ctx, n.x, n.y, 22, '😳 슝?!', 50);
        }
      }
      for (const tr of n.trail) tr.life -= dt;
      n.trail = n.trail.filter((tr) => tr.life > 0);
      c.anchor['n' + i] = { x: n.x, y: n.y - 14 };
    });
  },
  poof(c, x, y, n, ctx) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU);
      addFx(c, { kind: 'smoke', x, y, vx: Math.cos(a) * rnd(15, 45), vy: Math.sin(a) * rnd(10, 30) - 8, drag: 2.5, life: rnd(0.6, 1.0), size: 2, grow: 5, color: pick(['#CBD5E1', '#94A3B8', '#E2E8F0']) });
    }
    ctx?.vfx?.burst?.(x, y, '#E2E8F0', 8, { speed: 30 });
  },
  under(c, g) {
    for (const n of c.ninjas) if (!n.gone) oval(g, n.x, n.y + 1, 4, 1, 'rgba(2,6,23,0.4)');
  },
  over(c, g) {
    for (const n of c.ninjas) {
      if (n.gone) continue;
      if (n.log) { drawLog(g, n.x, n.y); continue; }
      for (const tr of n.trail) drawNinja(g, tr.x, tr.y, tr.face, c.t, (tr.life / 0.25) * 0.4, '#22D3EE');
      drawNinja(g, n.x, n.y, n.face, c.t);
      if (n.slash > 0) {
        const f = n.slash / 0.28;
        g.save();
        g.globalAlpha *= f;
        g.globalCompositeOperation = 'lighter';
        g.lineCap = 'round';
        g.strokeStyle = '#22D3EE'; g.lineWidth = 2.5;
        const start = n.face > 0 ? -1.3 : Math.PI + 1.3;
        g.beginPath(); g.arc(n.sx - n.face * 4, n.sy + 2, 9, start, start + n.face * 2.4, n.face < 0); g.stroke();
        g.strokeStyle = '#F0FDFF'; g.lineWidth = 1;
        g.beginPath(); g.arc(n.sx - n.face * 4, n.sy + 2, 9, start + n.face * 0.3, start + n.face * 2.2, n.face < 0); g.stroke();
        g.restore();
      }
    }
  },
  click(c, wx, wy, ctx) {
    for (const n of c.ninjas) {
      if (n.gone || n.log) continue;
      if (inBox(wx, wy, n.x - 6, n.y - 12, 12, 14)) {
        n.log = true;
        this.poof(c, n.x, n.y - 5, 14, ctx);
        addFx(c, { kind: 'text', text: '통나무 분신술!', x: n.x, y: n.y - 16, vy: -14, life: 1.1, color: '#FDE68A', size: 5 });
        return { rewardGp: 70, message: '🥷 닌자 포착! ...통나무였다! +70 GP' };
      }
    }
    return null;
  },
};

// ============================================================================
//  11. MATRIX BULLET-TIME
// ============================================================================
const MATRIX_GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ01010110'.split('');
// code-rain curtain spans the whole Foundry floor
const MX0 = FOUNDRY.x0 + 24, MX1 = FOUNDRY.x1 - 4;
const MY0 = FOUNDRY.y0 + 24, MY1 = FOUNDRY.y1;

function drawCoatAgent(g, x, y, lean, t) {
  // long black coat, leaning back in bullet-time (rotation about the feet)
  g.save();
  g.translate(R(x), R(y));
  g.rotate(-lean);
  const flap = Math.sin(t * 3) * 2;
  g.fillStyle = '#020617';
  g.beginPath(); g.moveTo(-4, -16); g.lineTo(4, -16); g.lineTo(7 + flap, 0); g.lineTo(-8 - flap, 0); g.closePath(); g.fill();
  g.fillStyle = '#111827';
  g.beginPath(); g.moveTo(-3, -15); g.lineTo(3, -15); g.lineTo(5 + flap, -1); g.lineTo(-6 - flap, -1); g.closePath(); g.fill();
  px(g, -1, -15, 2, 8, '#0B0F19');
  px(g, -3, 0, 2, 2, '#000000'); px(g, 1, 0, 2, 2, '#000000');
  // head
  px(g, -3, -23, 6, 7, '#020617');
  px(g, -2, -22, 4, 6, '#E8B996');
  px(g, -2, -23, 4, 2, '#0B0F19');
  // sunglasses
  px(g, -3, -20, 6, 1, '#000000');
  px(g, -2, -20, 1, 1, '#22C55E');
  px(g, 2, -20, 1, 1, '#22C55E');
  // arms flung back
  line(g, -3, -14, -9, -19, '#111827', 2);
  line(g, 3, -14, 9, -19, '#111827', 2);
  g.restore();
}

BEH.matrix = {
  init(c) {
    c.cols = [];
    for (let x = MX0; x < MX1; x += 7) {
      c.cols.push({ x, y: rnd(-120, 0), sp: rnd(40, 95), len: Math.floor(rnd(7, 16)), chars: Array.from({ length: 18 }, () => pick(MATRIX_GLYPHS)), swap: 0 });
    }
    c.bullets = [];
    c.ay = rnd(REACTOR.y + 44, FOUNDRY.y1 - 24);
    c.ax = rnd(MX0 + 150, MX1 - 30); c.lean = 0;
    c.stopAll = false;
  },
  update(c, dt, ctx) {
    const t = c.t;
    c.intensity = t < 1 ? seg(t, 0, 1) : t > c.dur - 1.2 ? seg(c.dur - t, 0, 1.2) : 1;
    for (const col of c.cols) {
      col.y += col.sp * dt;
      if (col.y - col.len * 7 > MY1) { col.y = rnd(-60, 0); col.sp = rnd(55, 125); }
      col.swap -= dt;
      if (col.swap <= 0) { col.swap = rnd(0.08, 0.2); col.chars[Math.floor(rnd(0, col.chars.length))] = pick(MATRIX_GLYPHS); }
    }
    for (const at of [1.4, 2.4, 3.4, 4.6, 5.8]) {
      if (crossed(c, at) && !c.stopAll) c.bullets.push({ x: Math.max(MX0 + 2, c.ax - 100), y: clamp(c.ay - 14 + rnd(-30, 18), MY0 + 20, MY1 - 16), vx: rnd(16, 24), ringAcc: 0, stopped: false, vy: 0, life: 6 });
    }
    for (const b of c.bullets) {
      b.life -= dt;
      if (b.stopped || c.stopAll) {
        b.vy += 240 * dt; b.y += b.vy * dt;
        if (b.y > b.floorY) { b.y = b.floorY; b.vy = 0; }
        continue;
      }
      b.x += b.vx * dt;
      b.ringAcc += dt;
      if (b.ringAcc > 0.35) {
        b.ringAcc = 0;
        addFx(c, { kind: 'ring', x: b.x - 2, y: b.y, life: 1.1, size: 1, grow: 9, sx: 0.45, sy: 1, color: '#FCA5A5' });
      }
    }
    c.bullets = c.bullets.filter((b) => b.life > 0 && b.x < MX1 + 4);
    // agent leans back as bullets near
    let near = 0;
    for (const b of c.bullets) if (!b.stopped && !c.stopAll) near = Math.max(near, 1 - clamp(Math.abs(b.x - c.ax) / 60, 0, 1));
    c.lean = lerp(c.lean, near * 1.05, dt * 2.5);
    if (crossed(c, 2.0)) c.say('레이트 리밋(429)... 피할 수 있어.', 2.0);
    if (crossed(c, 6.2)) c.say('숟가락은 없다. 레이트 리밋도. 🕶️', 2.0);
    c.anchor.main = { x: c.ax, y: c.ay - 30 };
  },
  under(c, g) {
    g.save();
    g.globalAlpha *= c.intensity;
    const gr = g.createLinearGradient(0, MY0, 0, MY1);
    gr.addColorStop(0, 'rgba(34,197,94,0)');
    gr.addColorStop(1, 'rgba(34,197,94,0.22)');
    g.fillStyle = gr;
    g.fillRect(MX0, MY0, MX1 - MX0, MY1 - MY0);
    g.fillStyle = 'rgba(74,222,128,0.18)';
    const gridY0 = MY0 + R((MY1 - MY0) * 0.4);
    for (let x = MX0; x <= MX1; x += 16) g.fillRect(x, gridY0, 1, MY1 - gridY0);
    for (let y = gridY0; y <= MY1; y += 10) g.fillRect(MX0, y, MX1 - MX0, 1);
    g.restore();
    oval(g, c.ax, c.ay + 1, 6, 1.5, 'rgba(2,6,23,0.45)');
  },
  over(c, g) {
    const t = c.t;
    g.save();
    g.globalAlpha *= c.intensity;
    g.font = 'bold 6px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const col of c.cols) {
      for (let k = 0; k < col.len; k++) {
        const y = col.y - k * 7;
        if (y < MY0 || y > MY1) continue;
        const f = 1 - k / col.len;
        g.fillStyle = k === 0 ? '#ECFDF5' : k < 2 ? '#86EFAC' : `rgba(34,197,94,${(f * 0.75).toFixed(2)})`;
        g.fillText(col.chars[(k + Math.floor(col.y / 7)) % col.chars.length], col.x, R(y));
      }
    }
    g.restore();
    drawCoatAgent(g, c.ax, c.ay, c.lean, t);
    for (const b of c.bullets) {
      glow(g, b.x, b.y, 6, '#EF4444', 0.7);
      px(g, b.x - 5, b.y - 1, 5, 3, '#7F1D1D');
      px(g, b.x - 4, b.y - 1, 4, 2, '#DC2626');
      px(g, b.x, b.y - 1, 2, 3, '#FCA5A5');
      px(g, b.x - 4, b.y - 1, 4, 1, '#FCA5A5');
      // motion streak
      g.save(); g.globalAlpha *= 0.35; px(g, b.x - 16, b.y, 11, 1, '#FCA5A5'); g.restore();
      if (!b.stopped && !c.stopAll) tinyText(g, '429 RATE LIMIT', b.x - 2, b.y - 7, '#FCA5A5', 4);
    }
  },
  click(c, wx, wy, ctx) {
    for (const b of c.bullets) {
      if (!b.stopped && !c.stopAll && dist(wx, wy, b.x - 2, b.y) < 7) {
        b.stopped = true; b.floorY = b.y + 12; b.vy = -20;
        ctx.vfx?.burst?.(b.x, b.y, '#FCA5A5', 8, { speed: 30 });
        return { rewardGp: 50, message: '🕶️ 429 탄환 정지! 레이트 리밋 회피 +50 GP' };
      }
    }
    if (inBox(wx, wy, c.ax - 8, c.ay - 25, 16, 27)) {
      if (c.stopAll) return { rewardGp: 5, message: '🕶️ "이미 다 멈췄어."' };
      c.stopAll = true;
      for (const b of c.bullets) { b.floorY = b.y + 12; b.vy = -15; }
      c.say('...블록. ✋', 1.4);
      return { rewardGp: 90, message: '🕶️ 불릿타임 완벽 블록! 모든 429 탄환 정지 +90 GP' };
    }
    return null;
  },
};

// ============================================================================
//  12. LIGHTSABER DUEL
// ============================================================================
function drawSaber(g, hx, hy, ang, len, color) {
  const ex = hx + Math.cos(ang) * len, ey = hy + Math.sin(ang) * len;
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';
  g.strokeStyle = hexA(color, 0.28); g.lineWidth = 5;
  g.beginPath(); g.moveTo(hx, hy); g.lineTo(ex, ey); g.stroke();
  g.strokeStyle = hexA(color, 0.85); g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(hx, hy); g.lineTo(ex, ey); g.stroke();
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 0.9;
  g.beginPath(); g.moveTo(hx, hy); g.lineTo(ex, ey); g.stroke();
  g.restore();
  // hilt
  const bx = hx - Math.cos(ang) * 3, by = hy - Math.sin(ang) * 3;
  line(g, bx, by, hx, hy, '#9CA3AF', 2);
  px(g, bx, by, 1, 1, '#1F2937');
  return { ex, ey };
}

function drawDuelist(g, x, y, face, dark, t) {
  g.save();
  g.translate(R(x), R(y));
  if (face < 0) g.scale(-1, 1);
  if (dark) {
    // black armor, cape, helmet
    g.fillStyle = '#020617';
    g.beginPath(); g.moveTo(-3, -14); g.lineTo(-9 + Math.sin(t * 4), 0); g.lineTo(3, 0); g.closePath(); g.fill();
    px(g, -3, -14, 7, 12, '#0B0F19');
    px(g, -2, -11, 4, 3, '#374151');
    px(g, -1, -11, 1, 1, '#EF4444'); px(g, 1, -10, 1, 1, '#22C55E');
    px(g, -3, -2, 3, 2, '#000000'); px(g, 1, -2, 3, 2, '#000000');
    px(g, -3, -21, 7, 7, '#000000');
    px(g, -2, -22, 5, 2, '#111827');
    px(g, 0, -19, 3, 2, '#1F2937');
    px(g, 1, -16, 2, 2, '#374151');
    px(g, -2, -20, 2, 1, '#4B5563');
  } else {
    // light robe hero
    px(g, -3, -14, 7, 12, '#7C5A3A');
    px(g, -2, -14, 5, 11, '#E7D8B8');
    px(g, -1, -14, 1, 6, '#C8B48F');
    px(g, -3, -8, 7, 1, '#5B3A1E');
    px(g, -3, -2, 3, 2, '#3F2A17'); px(g, 1, -2, 3, 2, '#3F2A17');
    px(g, -2, -20, 6, 6, '#F2C9A0');
    px(g, -3, -21, 6, 3, '#B7791F');
    px(g, -3, -18, 1, 3, '#B7791F');
    px(g, 2, -18, 1, 1, '#111827');
  }
  g.restore();
}

BEH.lightsaber = {
  init(c) {
    // duel on the Foundry floor (clear of the reactor) or in the East Lounge arcade
    if (Math.random() < 0.7) {
      c.cy = rnd(FOUNDRY.y0 + 70, FOUNDRY.y1 - 16);
      c.cx = clamp(offReactor(rnd(FOUNDRY.x0 + 40, FOUNDRY.x1 - 40), c.cy - 12), FOUNDRY.x0 + 34, FOUNDRY.x1 - 34);
    } else {
      c.cx = rnd(LOUNGE.x0 + 40, LOUNGE.x1 - 40); c.cy = rnd(LOUNGE.y0 + 70, LOUNGE.y1 - 8);
    }
    c.clashT = 0; c.clashes = 0; c.lastK = 0;
    c.hx = c.cx - 13; c.dx = c.cx + 13; c.hz = 0; c.dz = 0; c.k = 0;
  },
  update(c, dt, ctx) {
    const t = c.t;
    const period = 0.85;
    const k = (t % period) / period;
    c.k = k;
    const approach = Math.sin(t * 1.3) * 6;
    c.hx = c.cx - 13 + approach;
    c.dx = c.cx + 13 + approach;
    c.hz = Math.max(0, Math.sin(t * 2.7)) * 7;
    c.dz = Math.max(0, Math.sin(t * 2.7 + 1.5)) * 7;
    if (t > 0.8 && t < c.dur - 0.8 && c.lastK < 0.5 && k >= 0.5) {
      c.clashes++;
      c.clashT = 0.2;
      const px0 = (c.hx + c.dx) / 2, py0 = c.cy - 16 - (c.hz + c.dz) / 2;
      c.clashX = px0; c.clashY = py0;
      for (let i = 0; i < 12; i++) addFx(c, { kind: 'spark', x: px0, y: py0, vx: rnd(-90, 90), vy: rnd(-90, 20), g: 200, life: rnd(0.25, 0.5), color: pick(['#FFFFFF', '#FDE047', '#BFDBFE', '#FECACA']), add: true });
      if (c.clashes % 3 === 0) { shake(ctx, 1.2, 0.12); ctx.vfx?.burst?.(px0, py0, '#FFFFFF', 6, { speed: 40 }); }
    }
    c.lastK = k;
    c.clashT = Math.max(0, c.clashT - dt);
    if (crossed(c, 2.0)) c.say('내가 네 리포지토리다...', 2.0, 'dark', { bg: '#1F2937', color: '#FCA5A5', accent: '#EF4444', border: '#000000' });
    if (crossed(c, 4.1)) c.say('아니야아아아!! 😱', 1.6, 'hero', { accent: '#60A5FA' });
    if (crossed(c, 6.4)) c.say('포크의 어두운 면으로 오라...', 1.8, 'dark', { bg: '#1F2937', color: '#FCA5A5', accent: '#EF4444', border: '#000000' });
    if (crossed(c, 8.1)) c.say('절대 force push는 안 해! ⚔️', 1.6, 'hero', { accent: '#60A5FA' });
    c.anchor.dark = { x: c.dx, y: c.cy - 24 - c.dz };
    c.anchor.hero = { x: c.hx, y: c.cy - 24 - c.hz };
  },
  under(c, g) {
    oval(g, c.hx, c.cy + 1, 4, 1, 'rgba(2,6,23,0.4)');
    oval(g, c.dx, c.cy + 1, 4, 1, 'rgba(2,6,23,0.4)');
    glow(g, (c.hx + c.dx) / 2, c.cy, 26, '#A78BFA', 0.25, true);
  },
  over(c, g) {
    const t = c.t;
    const k = c.k ?? 0;
    // swing: blades rise apart, then meet at k=0.5
    const swing = Math.cos(k * TAU);
    const heroAng = -Math.PI / 2 + 0.9 - swing * 0.9 * 0.5 - 0.45;
    const darkAng = -Math.PI / 2 - 0.9 + swing * 0.9 * 0.5 + 0.45;
    const hy = c.cy - c.hz, dy = c.cy - c.dz;
    drawDuelist(g, c.hx, hy, 1, false, t);
    drawDuelist(g, c.dx, dy, -1, true, t);
    drawSaber(g, c.hx + 4, hy - 9, heroAng, 15, '#60A5FA');
    drawSaber(g, c.dx - 4, dy - 9, darkAng, 15, '#EF4444');
    if (c.clashT > 0) {
      glow(g, c.clashX, c.clashY, 16, '#FFFFFF', c.clashT / 0.2);
      sparkleStar(g, c.clashX, c.clashY, 4, '#FEF9C3');
    }
  },
  click(c, wx, wy, ctx) {
    if (!inBox(wx, wy, c.hx - 10, c.cy - 34, c.dx - c.hx + 20, 36)) return null;
    c.clashT = 0.3; c.clashX = (c.hx + c.dx) / 2; c.clashY = c.cy - 16;
    ctx.vfx?.burst?.(c.clashX, c.clashY, '#FFFFFF', 18, { speed: 70 });
    shake(ctx, 2, 0.2);
    const first = !c.clicked;
    c.clicked = true;
    return { rewardGp: first ? 100 : 5, message: '⚔️ 포스와 함께하길! 결투 관전 +GP' };
  },
};

// ============================================================================
//  13. NEON CYBER BIKE DRIFT
// ============================================================================
function drawBike(g, x, y, face, lean, t, wheelSpin) {
  g.save();
  g.translate(R(x), R(y));
  if (face < 0) g.scale(-1, 1);
  g.rotate(-lean);
  // wheels
  for (const wx of [-11, 11]) {
    disc(g, wx, -4, 4.5, '#020617');
    disc(g, wx, -4, 3, '#1F2937');
    ring(g, wx, -4, 3.5, 3.5, '#EF4444');
    const a = wheelSpin;
    px(g, wx + Math.cos(a) * 2, -4 + Math.sin(a) * 2, 1, 1, '#FCA5A5');
    px(g, wx - Math.cos(a) * 2, -4 - Math.sin(a) * 2, 1, 1, '#FCA5A5');
    px(g, wx, -4, 1, 1, '#9CA3AF');
  }
  // fairing body
  g.fillStyle = '#450A0A';
  g.beginPath(); g.moveTo(-15, -6); g.lineTo(-12, -12); g.lineTo(4, -13); g.lineTo(13, -10); g.lineTo(16, -6); g.lineTo(9, -3); g.lineTo(-8, -3); g.closePath(); g.fill();
  g.fillStyle = '#DC2626';
  g.beginPath(); g.moveTo(-14, -7); g.lineTo(-11, -11); g.lineTo(4, -12); g.lineTo(12, -9.5); g.lineTo(15, -6.5); g.lineTo(8, -4); g.lineTo(-7, -4); g.closePath(); g.fill();
  px(g, -10, -11, 14, 1, '#FCA5A5');
  px(g, -6, -8, 9, 1, '#F8FAFC');
  px(g, -4, -7, 5, 1, '#FDE047');
  // windscreen + headlight + tail-light
  px(g, 9, -12, 4, 2, '#67E8F9'); px(g, 10, -12, 2, 1, '#ECFEFF');
  px(g, 15, -8, 2, 2, '#FEF08A');
  px(g, -15, -9, 2, 2, '#FF1F1F');
  // rider: red jacket lying low
  px(g, -6, -18, 11, 5, '#7F1D1D');
  px(g, -5, -18, 9, 4, '#DC2626');
  px(g, -4, -18, 6, 1, '#FCA5A5');
  px(g, 4, -20, 5, 5, '#111827');
  px(g, 6, -19, 3, 2, '#38BDF8');
  px(g, -3, -14, 4, 2, '#1F2937');
  // exhaust flicker
  if (Math.sin(t * 40) > 0) { px(g, -18, -5, 3, 1, '#FB923C'); px(g, -19, -5, 1, 1, '#FDE047'); }
  g.restore();
}

BEH.akira = {
  init(c) {
    c.face = Math.random() < 0.5 ? 1 : -1;
    // central east–west boulevard: runs through the main east doorway (y 128..208)
    // and the hallway between the Lounge and the Restroom, so it never clips a wall
    c.y = rnd(DOOR.upper[1] - 8, DOOR.upper[1] - 2);
    c.x = c.face > 0 ? -40 : WORLD_W + 40;
    c.vx = 340 * c.face; c.lean = 0; c.spin = 0;
    c.ribbon = [];
    // the power-slide carries ~130px past stopX, so both directions settle mid-Foundry near x≈320
    c.stopX = c.face > 0 ? rnd(160, 240) : rnd(400, 480);
    c.phase = 'in';
  },
  update(c, dt, ctx) {
    const t = c.t;
    if (c.phase === 'in') {
      const remaining = (c.stopX - c.x) * c.face;
      if (remaining < 120) c.phase = 'slide';
    }
    if (c.phase === 'slide') {
      c.vx = moveToward(c.vx, 0, 230 * dt);
      c.lean = lerp(c.lean, 0.32, dt * 8);
      for (let i = 0; i < 2; i++) addFx(c, { kind: 'smoke', x: c.x - c.face * 11, y: c.y - 2, vx: -c.face * rnd(10, 40) + c.vx * 0.2, vy: -rnd(6, 20), drag: 1.5, life: rnd(0.7, 1.2), size: 2, grow: 6, color: pick(['#D6D3D1', '#A8A29E', '#E7E5E4']) });
      if (Math.random() < dt * 30) addFx(c, { kind: 'spark', x: c.x, y: c.y, vx: -c.face * rnd(30, 90), vy: -rnd(10, 50), g: 200, life: 0.3, color: '#FDE047', add: true });
      if (Math.abs(c.vx) < 4) { c.phase = 'rev'; c.revT = 0; c.say('네온 드리프트!! 🏍️💨', 1.6); reactNear(ctx, c.x, c.y, 80, '🤩 우와 드리프트!', 50); }
    } else if (c.phase === 'rev') {
      c.revT += dt;
      c.lean = lerp(c.lean, 0, dt * 6);
      if (Math.random() < dt * 20) addFx(c, { kind: 'smoke', x: c.x - c.face * 18, y: c.y - 5, vx: -c.face * 25, vy: -10, life: 0.6, size: 1, grow: 4, color: '#78716C' });
      if (c.revT > 1.3 || t > c.dur - 2.2) { c.phase = 'out'; shake(ctx, 1.5, 0.25); }
    } else if (c.phase === 'out') {
      c.vx += c.face * 520 * dt;
      c.lean = lerp(c.lean, -0.12, dt * 6);
      if (Math.random() < dt * 25) addFx(c, { kind: 'smoke', x: c.x - c.face * 12, y: c.y - 2, vx: -c.face * 30, vy: -8, life: 0.6, size: 2, grow: 4, color: '#A8A29E' });
      if ((c.face > 0 && c.x > WORLD_W + 60) || (c.face < 0 && c.x < -60)) c.done = true;
    }
    c.x += c.vx * dt;
    c.spin += (Math.abs(c.vx) * dt) / 4 + (c.phase === 'rev' ? dt * 30 : 0);
    // tail-light ribbon
    const tlx = c.x - c.face * 15 * Math.cos(c.lean), tly = c.y - 8 - 1 * Math.sin(c.lean) * 15;
    c.ribbon.push({ x: tlx, y: tly, life: 1.6 });
    for (const r of c.ribbon) r.life -= dt;
    c.ribbon = c.ribbon.filter((r) => r.life > 0).slice(-90);
    c.anchor.main = { x: clamp(c.x, 20, WORLD_W - 20), y: c.y - 24 };
  },
  under(c, g) {
    oval(g, c.x, c.y + 1, 15, 2, 'rgba(2,6,23,0.4)');
    // skid marks
    g.save();
    g.globalAlpha *= 0.5;
    for (const r of c.ribbon) if (c.phase !== 'in' && r.life > 0.8) px(g, r.x, c.y, 2, 1, '#1C1917');
    g.restore();
  },
  over(c, g) {
    // twin neon tail-light ribbons
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (const off of [-1.5, 1.5]) {
      for (let i = 1; i < c.ribbon.length; i++) {
        const a = c.ribbon[i - 1], b = c.ribbon[i];
        const f = clamp(b.life / 1.6, 0, 1);
        g.strokeStyle = `rgba(239,68,68,${(f * 0.35).toFixed(3)})`; g.lineWidth = 3;
        g.beginPath(); g.moveTo(a.x, a.y + off); g.lineTo(b.x, b.y + off); g.stroke();
        g.strokeStyle = `rgba(254,202,202,${(f * 0.9).toFixed(3)})`; g.lineWidth = 0.8;
        g.beginPath(); g.moveTo(a.x, a.y + off); g.lineTo(b.x, b.y + off); g.stroke();
      }
    }
    g.restore();
    if (c.x > -60 && c.x < WORLD_W + 60) {
      glow(g, c.x - c.face * 15, c.y - 8, 7, '#EF4444', 0.9);
      glow(g, c.x + c.face * 16, c.y - 7, 9, '#FEF08A', 0.6);
      drawBike(g, c.x, c.y, c.face, c.lean, c.t, c.spin);
    }
  },
  click(c, wx, wy, ctx) {
    if (!inBox(wx, wy, c.x - 18, c.y - 22, 36, 24)) return null;
    if (c.phase === 'rev' || c.phase === 'slide') { c.phase = 'out'; c.vx = c.face * 120; }
    ctx.vfx?.burst?.(c.x, c.y - 8, '#EF4444', 14, { speed: 60 });
    const first = !c.clicked; c.clicked = true;
    c.say('부릉부릉!! 풀 스로틀! 🔥', 1.2);
    return { rewardGp: first ? 80 : 5, message: '🏍️ 네온 라이더 부스트! +GP' };
  },
};

// ============================================================================
//  14. GOLDEN TREASURE CHEST MIMIC
// ============================================================================
function drawChest(g, x, y, lid, mimic, t, chomp) {
  // origin bottom-center, 18w x 13h
  const bx = x - 9;
  // base
  px(g, bx, y - 8, 18, 8, '#451A03');
  px(g, bx + 1, y - 7, 16, 6, '#B45309');
  px(g, bx + 1, y - 7, 16, 2, '#F59E0B');
  px(g, bx + 3, y - 8, 2, 8, '#78350F'); px(g, bx + 13, y - 8, 2, 8, '#78350F');
  px(g, bx + 1, y - 7, 1, 6, '#FDE68A');
  // mimic mouth / tongue / teeth
  const open = R(lid * (mimic ? 7 : 5));
  if (open > 0) {
    px(g, bx + 1, y - 8 - open, 16, open, mimic ? '#450A0A' : '#1C1917');
    if (mimic) {
      glow(g, x, y - 8 - open / 2, 6, '#DC2626', 0.7);
      px(g, bx + 5, y - 9 - open + 2, 2, 1, '#FDE047'); px(g, bx + 11, y - 9 - open + 2, 2, 1, '#FDE047');
      for (let k = 0; k < 8; k++) {
        px(g, bx + 1 + k * 2, y - 8 - open, 2, 2, '#F5F5F4');
        px(g, bx + 2 + k * 2, y - 8 - open + 2, 1, 1, '#F5F5F4');
        px(g, bx + 1 + k * 2, y - 10, 2, 2, '#F5F5F4');
      }
      // tongue lolling
      const tw = Math.sin(t * 9) * 2;
      px(g, x - 2 + tw, y - 9, 5, 2, '#F472B6');
      px(g, x - 1 + tw, y - 7, 4, 3, '#EC4899');
      px(g, x + tw, y - 4, 3, 2, '#F472B6');
    } else {
      glow(g, x, y - 8 - open, 10, '#FDE047', 1);
      px(g, bx + 3, y - 9, 12, 2, '#FDE047');
    }
  }
  // lid (rises with the opening)
  const ly = y - 13 - open;
  px(g, bx, ly, 18, 6, '#451A03');
  px(g, bx + 1, ly + 1, 16, 4, '#D97706');
  px(g, bx + 1, ly + 1, 16, 1, '#FDE68A');
  px(g, bx + 3, ly, 2, 6, '#78350F'); px(g, bx + 13, ly, 2, 6, '#78350F');
  // lock
  if (open === 0) {
    px(g, x - 2, ly + 3, 4, 4, '#451A03');
    px(g, x - 1, ly + 4, 2, 2, '#FEF3C7');
  }
  if (mimic && open > 0) {
    // lid teeth
    for (let k = 0; k < 8; k++) px(g, bx + 1 + k * 2, ly + 5, 1, 2, '#F5F5F4');
  }
  void chomp;
}

BEH.mimic = {
  init(c) {
    c.y = rnd(FOUNDRY.y0 + 70, FOUNDRY.y1 - 16);
    c.x = clamp(offReactor(rnd(FOUNDRY.x0 + 30, FOUNDRY.x1 - 24), c.y - 8), FOUNDRY.x0 + 20, FOUNDRY.x1 - 16);
    c.state = 'idle'; c.lid = 0; c.isMimic = Math.random() < 0.45; c.hopT = 0; c.z = 0; c.bites = 0;
    c.sayCd = 0.3; c.stateT = 0;
  },
  update(c, dt, ctx, dir) {
    const t = c.t;
    c.stateT += dt;
    if (c.state === 'idle') {
      c.sayCd -= dt;
      if (c.sayCd <= 0) { c.sayCd = 3.2; c.say(pick(['클릭해봐! ✨', '반짝반짝... 열어볼래? 🎁', '안에 뭐가 있을까~?']), 1.8); }
      if (Math.random() < dt * 8) addFx(c, { kind: 'star', x: c.x + rnd(-11, 11), y: c.y - rnd(4, 18), vy: -8, life: 0.6, size: 2, color: '#FEF08A' });
      c.wiggle = Math.sin(t * 20) * (Math.sin(t * 1.7) > 0.85 ? 1 : 0);
      if (t > c.dur - 1.4) { c.state = 'sink'; c.stateT = 0; c.say('...다음에 또 봐요 👋', 1.2); }
    } else if (c.state === 'treasure') {
      c.lid = lerp(c.lid, 1, dt * 10);
      if (c.stateT < 0.8 && Math.random() < dt * 30) {
        addFx(c, { kind: Math.random() < 0.7 ? 'coin' : 'gem', x: c.x + rnd(-4, 4), y: c.y - 12, vx: rnd(-50, 50), vy: -rnd(90, 140), g: 280, floor: c.y + rnd(-4, 8), bounce: 0.4, life: 1.8, vr: 10, color: pick(['#F472B6', '#60A5FA', '#4ADE80', '#E879F9']) });
      }
      if (c.stateT > 2.6) c.done = true;
    } else if (c.state === 'mimic') {
      c.lid = 0.6 + Math.abs(Math.sin(t * 10)) * 0.4;
      // chase pointer (live) or last click, else nearest actor
      let tx = null, ty = null, targetActor = null;
      const ptr = dir?.pointer;
      if (ptr && dir.clock - ptr.t < 6) { tx = ptr.x; ty = ptr.y + 4; }
      else {
        let best = 1e9;
        for (const a of actorList(ctx)) { const d = dist(a.x + 8, a.y + 4, c.x, c.y); if (d < best) { best = d; targetActor = a; tx = a.x + 8; ty = a.y + 6; } }
      }
      c.hopT += dt;
      const hop = Math.abs(Math.sin(c.hopT * 7));
      c.z = hop * 6;
      if (tx != null) {
        const a = Math.atan2(ty - c.y, tx - c.x);
        const d = dist(tx, ty, c.x, c.y);
        if (d > 4) { c.x += Math.cos(a) * 58 * dt; c.y += Math.sin(a) * 58 * dt; c.face = tx >= c.x ? 1 : -1; }
        c.biteCd = Math.max(0, (c.biteCd || 0) - dt);
        if (d < 8 && c.biteCd <= 0) {
          c.biteCd = 1.2; c.bites++;
          c.say(pick(['덥석!! 🦷', '냠! 커서 맛있다!', '와구와구!!']), 0.9);
          shake(ctx, 1.4, 0.15);
          if (targetActor) emote(targetActor, '으악! 미믹이다!! 😱', 2, 70);
        }
      }
      c.x = clamp(c.x, 20, WORLD_W - 20); c.y = clamp(c.y, FOUNDRY.y0 + 28, WORLD_H - 16);
      if (c.stateT > 7 || t > c.dur - 0.6) { c.state = 'sink'; c.stateT = 0; c.say('흥... 재미없어. 🙄', 1.2); }
    } else if (c.state === 'sink') {
      c.lid = lerp(c.lid, 0, dt * 8);
      c.z = 0;
      c.sinkK = seg(c.stateT, 0, 1);
      if (c.stateT > 1.1) c.done = true;
    } else if (c.state === 'dead') {
      if (c.stateT > 0.8) c.done = true;
    }
    c.anchor.main = { x: c.x, y: c.y - 18 - c.z };
  },
  under(c, g) {
    const k = 1 - (c.sinkK || 0);
    oval(g, c.x, c.y + 1, 10 * k, 2, 'rgba(2,6,23,0.45)');
    if (c.state === 'idle') glow(g, c.x, c.y - 4, 18, '#FDE047', 0.25 + Math.sin(c.t * 4) * 0.1);
  },
  over(c, g) {
    if (c.state === 'dead') return;
    g.save();
    const k = c.sinkK || 0;
    if (k > 0) { g.beginPath(); g.rect(c.x - 15, 0, 30, c.y + 1); g.clip(); }
    drawChest(g, c.x + R(c.wiggle || 0), c.y - c.z + k * 14, c.lid, c.state === 'mimic' || (c.state === 'sink' && c.isMimic && c.opened), c.t, 0);
    g.restore();
    if (c.state === 'idle') sparkleStar(g, c.x + 7, c.y - 13, 2 + (Math.sin(c.t * 6) > 0 ? 1 : 0), '#FEF08A');
  },
  click(c, wx, wy, ctx) {
    if (!inBox(wx, wy, c.x - 11, c.y - 16 - c.z, 22, 18)) return null;
    if (c.state === 'idle') {
      c.opened = true;
      c.stateT = 0;
      if (!c.isMimic) {
        c.state = 'treasure';
        c.say('와아! 진짜 보물이다!! 💰', 1.8);
        ctx.vfx?.spawnConfetti?.(c.x, c.y - 12);
        ctx.vfx?.burst?.(c.x, c.y - 10, '#FDE047', 24, { speed: 70 });
        ctx.vfx?.popup?.(c.x, c.y - 30, '+250 GP!!', '#FDE047', 1.2);
        return { rewardGp: 250, message: '🎁 황금 보물상자 개봉! +250 GP 대박!' };
      }
      c.state = 'mimic';
      c.say('크아아악!! 속았지?! 🦷', 1.6);
      shake(ctx, 2.8, 0.35);
      ctx.vfx?.burst?.(c.x, c.y - 10, '#DC2626', 16, { speed: 50 });
      return { rewardGp: 0, message: '🦷 으악! 미믹이다!! 다시 클릭해서 퇴치하자!' };
    }
    if (c.state === 'mimic') {
      c.state = 'dead'; c.stateT = 0;
      ctx.vfx?.burst?.(c.x, c.y - 8, '#F59E0B', 22, { speed: 70 });
      ctx.vfx?.burst?.(c.x, c.y - 8, '#DC2626', 12, { speed: 40 });
      ctx.vfx?.popup?.(c.x, c.y - 26, '미믹 퇴치! +120 GP', '#FDE047', 1.0);
      for (let i = 0; i < 10; i++) addFx(c, { kind: 'coin', x: c.x, y: c.y - 8, vx: rnd(-60, 60), vy: -rnd(70, 120), g: 280, floor: c.y + rnd(-4, 6), life: 1.6, vr: 10 });
      return { rewardGp: 120, message: '⚔️ 미믹 퇴치 성공! +120 GP' };
    }
    return null;
  },
};

// ============================================================================
//  15. JENSEN'S 9-SECOND IMPROMPTU KEYNOTE
// ============================================================================
function drawWafer(g, x, y, r, t) {
  glow(g, x, y, r * 2.4, '#FDE047', 0.75 + Math.sin(t * 5) * 0.15);
  disc(g, x, y, r + 1, '#78350F');
  disc(g, x, y, r, '#F59E0B');
  disc(g, x - 1, y - 1, r - 1, '#FBBF24');
  // die grid (iridescent)
  const step = 3;
  for (let gy = -r + 2; gy <= r - 2; gy += step) {
    for (let gx = -r + 2; gx <= r - 2; gx += step) {
      if (gx * gx + gy * gy > (r - 2) * (r - 2)) continue;
      const hue = (gx + gy + t * 40) % 60;
      g.fillStyle = hue < 20 ? '#FDE68A' : hue < 40 ? '#FCD34D' : '#A3E635';
      g.fillRect(R(x + gx), R(y + gy), 2, 2);
    }
  }
  // moving specular sweep
  const sx = x + Math.sin(t * 2) * r * 0.7;
  line(g, sx - 2, y - r + 2, sx + 2, y + r - 2, 'rgba(255,255,255,0.75)');
  px(g, x - 1, y + r - 1, 3, 1, '#78350F');
}

BEH.keynote = {
  init(c, ctx) {
    c.fallback = !ctx?.jensen;
    // fallback stage: front of the Central Blackwell Reactor
    c.fx0 = REACTOR.x + 24; c.fy0 = REACTOR.y + 34;
    c.waferClicked = false;
  },
  pos(c, ctx) {
    const j = ctx?.jensen;
    if (j && typeof j.x === 'number') return { x: j.x + 8, y: j.y + 4 };
    return { x: c.fx0, y: c.fy0 };
  },
  update(c, dt, ctx) {
    const t = c.t;
    c.fallback = !(ctx?.jensen && typeof ctx.jensen.x === 'number');
    const p = this.pos(c, ctx);
    c.jx = lerp(c.jx ?? p.x, p.x, clamp(dt * 8, 0, 1));
    c.jy = lerp(c.jy ?? p.y, p.y, clamp(dt * 8, 0, 1));
    c.spot = t < 0.8 ? smooth(t / 0.8) : t > c.dur - 0.8 ? smooth((c.dur - t) / 0.8) : 1;
    c.waferK = t < 1.0 ? 0 : t < 1.6 ? easeOutBack(seg(t, 1.0, 1.6)) : t > c.dur - 1.0 ? smooth((c.dur - t) / 1.0) : 1;
    c.banner = seg(t, 1.6, 2.3) * (t > c.dur - 0.9 ? smooth((c.dur - t) / 0.9) : 1);
    const j = ctx?.jensen;
    if (crossed(c, 0.05)) {
      shake(ctx, 1.5, 0.3);
      try { if (j) { if (Array.isArray(j.path)) j.path = []; j.patrolTimer = Math.max(j.patrolTimer || 0, c.dur); } } catch { /* ignore */ }
    }
    if (crossed(c, 1.1)) {
      try { if (j) { j.quote = 'THE MORE YOU BUY, THE MORE YOU SAVE! 💚'; j.quoteTimer = 3.6; } } catch { /* ignore */ }
      if (!j) c.say('THE MORE YOU BUY, THE MORE YOU SAVE! 💚', 3.0);
      ctx.vfx?.spawnBlessing?.(c.jx, c.jy - 10);
    }
    if (crossed(c, 5.0)) {
      try { if (j) { j.quote = '블랙웰은... 정말 아름답습니다. 🥹'; j.quoteTimer = 2.6; } } catch { /* ignore */ }
      if (!j) c.say('블랙웰은... 정말 아름답습니다. 🥹', 2.4);
    }
    for (const at of [2.0, 3.9, 5.8, 7.4]) if (crossed(c, at)) ctx.vfx?.spawnConfetti?.(c.jx + rnd(-30, 30), c.jy - 50);
    if (crossed(c, 2.5)) {
      for (const a of actorList(ctx)) emote(a, pick(['👏👏👏', '💚 THE MORE YOU BUY!', '🙌 젠슨!!', '🔥 블랙웰!']), 2.6, 55);
    }
    c.anchor.main = { x: c.jx, y: c.jy - 62 };
  },
  under(c, g) {
    if (!(c.spot > 0)) return;
    g.save();
    g.globalAlpha *= c.spot;
    oval(g, c.jx, c.jy + 1, 22, 6, 'rgba(118,185,0,0.28)');
    ring(g, c.jx, c.jy + 1, 22, 6, '#A3E635');
    oval(g, c.jx, c.jy + 1, 14, 4, 'rgba(217,249,157,0.35)');
    g.restore();
  },
  over(c, g) {
    const t = c.t;
    if (!(c.spot > 0)) return;
    // vignette: darken the room outside the spotlight
    g.save();
    g.globalAlpha *= c.spot * 0.42;
    const vg = g.createRadialGradient(c.jx, c.jy - 14, 18, c.jx, c.jy - 14, Math.hypot(WORLD_W, WORLD_H) * 0.45);
    vg.addColorStop(0, 'rgba(2,6,23,0)');
    vg.addColorStop(0.25, 'rgba(2,6,23,0.55)');
    vg.addColorStop(1, 'rgba(2,6,23,1)');
    g.fillStyle = vg;
    g.fillRect(0, 0, WORLD_W, WORLD_H);
    g.restore();
    // volumetric spotlight cone
    g.save();
    g.globalAlpha *= c.spot * (0.5 + Math.sin(t * 7) * 0.05);
    g.globalCompositeOperation = 'lighter';
    const cg = g.createLinearGradient(0, 0, 0, c.jy);
    cg.addColorStop(0, 'rgba(217,249,157,0.65)');
    cg.addColorStop(1, 'rgba(118,185,0,0.12)');
    g.fillStyle = cg;
    g.beginPath(); g.moveTo(c.jx - 5, 0); g.lineTo(c.jx + 5, 0); g.lineTo(c.jx + 22, c.jy + 2); g.lineTo(c.jx - 22, c.jy + 2); g.closePath(); g.fill();
    // dust motes
    for (let i = 0; i < 10; i++) {
      const k = (t * 0.15 + i * 0.1) % 1;
      const mx = c.jx + Math.sin(i * 7.3 + t) * 12 * k;
      px(g, mx, k * c.jy, 1, 1, 'rgba(236,252,203,0.8)');
    }
    g.restore();
    // ceiling fixture
    px(g, c.jx - 6, 0, 12, 3, '#111827'); px(g, c.jx - 4, 3, 8, 1, '#D9F99D');
    if (c.fallback) {
      // stand-in presenter in a black leather jacket
      sprite(g, MINI_DEV, { ...MINI_DEV_PAL, G: '#111827', h: '#E5E7EB', B: '#1F2937' }, c.jx - 4, c.jy - 8);
    }
    // giant golden Blackwell wafer
    if (c.waferK > 0) {
      const wy = c.jy - 38 + Math.sin(t * 2.5) * 1.5;
      drawWafer(g, c.jx, wy, Math.max(1, R(11 * c.waferK)), t);
      if (c.waferK > 0.6) tinyText(g, 'BLACKWELL', c.jx, wy + 15, '#FEF08A', 4);
    }
    // waving "THE MORE YOU BUY!" pixel banner
    if (c.banner > 0) {
      const text = 'THE MORE YOU BUY!';
      g.save();
      g.font = 'bold 6px "Press Start 2P", monospace';
      const tw = Math.ceil(g.measureText(text).width);
      g.restore();
      const w = R((tw + 12) * c.banner);
      const bx = R(clamp(c.jx - w / 2, 2, WORLD_W - w - 2));
      const by = R(Math.max(4, c.jy - 72));
      for (let i = 0; i < w; i += 2) {
        const wave = R(Math.sin(t * 5 + i * 0.15) * 1.5);
        px(g, bx + i, by + wave, 2, 11, '#14532D');
        px(g, bx + i, by + 1 + wave, 2, 9, '#76B900');
        px(g, bx + i, by + 1 + wave, 2, 1, '#BEF264');
      }
      // ribbon tails
      px(g, bx - 4, by + 3, 4, 7, '#14532D'); px(g, bx + w, by + 3, 4, 7, '#14532D');
      if (c.banner > 0.95) tinyText(g, text, bx + w / 2, by + 6 + R(Math.sin(t * 5 + w * 0.075) * 1), '#FFFFFF', 6, 'center', '#14532D');
    }
  },
  click(c, wx, wy, ctx) {
    if (c.waferK > 0.3 && dist(wx, wy, c.jx, c.jy - 38) < 13) {
      if (c.waferClicked) return { rewardGp: 5, message: '💚 웨이퍼는 이미 축복받았다!' };
      c.waferClicked = true;
      ctx.vfx?.spawnConfetti?.(c.jx, c.jy - 38);
      ctx.vfx?.burst?.(c.jx, c.jy - 38, '#FDE047', 26, { speed: 70 });
      return { rewardGp: 200, message: '💿 황금 블랙웰 웨이퍼 축복! +200 GP' };
    }
    return null;
  },
};

// ============================================================================
//  Cameo instance factory
// ============================================================================
function makeCameo(def, uid) {
  const c = {
    uid, id: def.id, def, t: 0, prevT: -0.001, dur: def.duration, fx: [],
    bubbles: {}, anchor: {}, done: false, flash: 0, flashColor: '#FFFFFF',
  };
  c.say = (text, ttl = 2.2, who = 'main', opt = null) => {
    c.bubbles[who] = { text, ttl, max: ttl, opt };
  };
  return c;
}

// ============================================================================
//  Director
// ============================================================================
export class CameoDirector {
  constructor() {
    this.active = [];
    this.cooldown = 18;
    this.autoEnabled = true;
    this.history = [];
    this.recentIds = [];
    this.maxActive = 2;
    this.clock = 0;
    this.pointer = null;
    this._ctx = {};
    this._uid = 0;
    this._warned = new Set();
  }

  setAutoEnabled(on) { this.autoEnabled = !!on; }

  setPointer(wx, wy) {
    if (typeof wx === 'number' && typeof wy === 'number') this.pointer = { x: wx, y: wy, t: this.clock };
  }

  clear() {
    for (const c of [...this.active]) this._finish(c, this._ctx, 'cleared');
  }

  _ctxOf(ctxInfo) {
    if (ctxInfo && typeof ctxInfo === 'object' && Object.keys(ctxInfo).length) return ctxInfo;
    return this._ctx || {};
  }

  _emit(ctx, type, c, extra = {}) {
    try {
      ctx?.onEvent?.({ type, cameoId: c.id, icon: c.def.icon, name: c.def.name, tagline: c.def.tagline, ...extra });
    } catch { /* host callbacks must never break the cameo loop */ }
  }

  _pickFresh() {
    const activeIds = new Set(this.active.map((c) => c.id));
    let pool = CAMEO_CATALOG.filter((d) => !activeIds.has(d.id) && !this.recentIds.includes(d.id));
    if (!pool.length) pool = CAMEO_CATALOG.filter((d) => !activeIds.has(d.id));
    if (!pool.length) pool = CAMEO_CATALOG;
    return pick(pool);
  }

  spawn(id = null, ctxInfo = {}) {
    const ctx = this._ctxOf(ctxInfo);
    const def = id ? CATALOG_BY_ID[id] : this._pickFresh();
    if (!def) return null;
    const same = this.active.find((c) => c.id === def.id);
    if (same) this._finish(same, ctx, 'replaced');
    while (this.active.length >= this.maxActive) this._finish(this.active[0], ctx, 'replaced');
    const c = makeCameo(def, ++this._uid);
    try {
      BEH[def.id].init(c, ctx, this);
      // prime positions/anchors so a cameo spawned mid-frame can be drawn immediately
      BEH[def.id].update(c, 0, ctx, this);
      c.prevT = c.t;
    } catch (err) {
      this._warn(def.id, err);
      return null;
    }
    this.active.push(c);
    this.recentIds.push(def.id);
    if (this.recentIds.length > 6) this.recentIds.shift();
    this.history.push({ id: def.id, icon: def.icon, name: def.name, at: Date.now() });
    if (this.history.length > 40) this.history.shift();
    this._emit(ctx, 'cameo_spawn', c);
    return { id: def.id, icon: def.icon, name: def.name, tagline: def.tagline };
  }

  spawnMarineSquad(ctxInfo = {}) {
    return this.spawn('hermes_marine', ctxInfo);
  }

  _finish(c, ctx, reason = 'complete') {
    const i = this.active.indexOf(c);
    if (i < 0) return;
    this.active.splice(i, 1);
    try { BEH[c.id].end?.(c, ctx, this); } catch (err) { this._warn(c.id, err); }
    this._emit(ctx, 'cameo_end', c, { reason });
  }

  _warn(id, err) {
    if (this._warned.has(id)) return;
    this._warned.add(id);
    try { console.warn(`[CameoDirector] cameo "${id}" error:`, err); } catch { /* noop */ }
  }

  update(dt, ctxInfo = {}) {
    if (!(dt > 0)) return;
    dt = Math.min(dt, 0.1);
    const ctx = this._ctxOf(ctxInfo);
    this._ctx = ctx;
    this.clock += dt;
    for (const c of [...this.active]) {
      c.prevT = c.t;
      c.t += dt;
      try {
        BEH[c.id].update(c, dt, ctx, this);
      } catch (err) {
        this._warn(c.id, err);
        c.done = true;
      }
      updateFx(c, dt);
      for (const k of Object.keys(c.bubbles)) {
        const b = c.bubbles[k];
        b.ttl -= dt;
        if (b.ttl <= 0) delete c.bubbles[k];
      }
      c.flash = Math.max(0, c.flash - dt * 1.8);
      if (c.done || c.t >= c.dur) this._finish(c, ctx, c.done ? 'done' : 'complete');
    }
    if (this.autoEnabled) {
      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        if (this.active.length < this.maxActive) {
          this.spawn(null, ctx);
          this.cooldown = rnd(22, 35);
        } else {
          this.cooldown = 4;
        }
      }
    }
  }

  drawUnder(ctx, time) {
    if (!ctx || !this.active.length) return;
    for (const c of this.active) {
      ctx.save();
      try {
        BEH[c.id].under?.(c, ctx, time);
        drawFx(ctx, c, 'under');
      } catch (err) {
        this._warn(c.id, err);
      }
      ctx.restore();
    }
  }

  drawOver(ctx, time) {
    if (!ctx || !this.active.length) return;
    for (const c of this.active) {
      ctx.save();
      try {
        BEH[c.id].over?.(c, ctx, time);
        drawFx(ctx, c, 'over');
      } catch (err) {
        this._warn(c.id, err);
      }
      ctx.restore();
    }
    // speech bubbles on top of everything
    for (const c of this.active) {
      for (const who of Object.keys(c.bubbles)) {
        const b = c.bubbles[who];
        const a = c.anchor[who] || c.anchor.main;
        if (!a) continue;
        const fadeIn = clamp((b.max - b.ttl) / 0.12, 0, 1);
        const fadeOut = clamp(b.ttl / 0.25, 0, 1);
        ctx.save();
        try {
          speechBubble(ctx, a.x, a.y - (1 - fadeIn) * 3, b.text, { accent: c.def.color, alpha: Math.min(fadeIn, fadeOut), ...(b.opt || {}) });
        } catch (err) { this._warn(c.id, err); }
        ctx.restore();
      }
    }
    // full-room impact flashes
    for (const c of this.active) {
      if (c.flash > 0) {
        ctx.save();
        ctx.globalAlpha = clamp(c.flash, 0, 1) * 0.45;
        ctx.fillStyle = c.flashColor || '#FFFFFF';
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        ctx.restore();
      }
    }
  }

  handleClick(wx, wy, ctxInfo = {}) {
    const ctx = this._ctxOf(ctxInfo);
    this.setPointer(wx, wy);
    for (let i = this.active.length - 1; i >= 0; i--) {
      const c = this.active[i];
      let res = null;
      try {
        res = BEH[c.id].click?.(c, wx, wy, ctx, this) || null;
      } catch (err) {
        this._warn(c.id, err);
        res = null;
      }
      if (!res) continue;
      const rewardGp = Math.max(0, Math.round(res.rewardGp || 0));
      const message = res.message || `${c.def.icon} ${c.def.name}`;
      if (rewardGp > 0) {
        try { ctx.vfx?.popup?.(wx, wy - 10, `+${rewardGp} GP`, '#FDE047', 1.0); } catch { /* noop */ }
      }
      this._emit(ctx, 'cameo_click', c, { rewardGp, message });
      return { hit: true, cameoId: c.id, rewardGp, message };
    }
    return { hit: false };
  }

  getActiveSummary() {
    return this.active.map((c) => ({
      id: c.id,
      icon: c.def.icon,
      name: c.def.name,
      tagline: c.def.tagline,
      progress: clamp(c.t / c.dur, 0, 1),
    }));
  }
}

export default CameoDirector;
export { WORLD_W as CAMEO_WORLD_W, WORLD_H as CAMEO_WORLD_H, TILE as CAMEO_TILE, FOUNDRY as CAMEO_FOUNDRY, LOUNGE as CAMEO_LOUNGE, ZONES as CAMEO_ZONES };
