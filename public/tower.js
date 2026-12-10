// FOUNDRY GOD — 3-Story Cutaway AI Tower Engine
// 3F: CLAUDE (3층 클로드)  |  2F: CODEX (2층 코덱스)  |  1F: GPT (1층 지피티)
// Every floor features clearly divided zones:
//   작업실 (Work Studio) | 휴게실 (Lounge) | 유리 엘리베이터 (Elevator) | 화장실 (Restroom 🚻) | 흡연장 (Smoking Balcony 🚬)
// Characters autonomously ride the glass elevator, work, take smoke breaks with rising pixel smoke rings,
// visit the restroom, chill on sofas, and react to live weather/events!

import { BRAND_THEMES } from './sprites.js';
import { drawHudPlaque, drawHudChip } from './hud9slice.js';

const W = 448;
const H = 272;

// Floor vertical geometry (3 crisp stories fitted cleanly above the dedicated bottom HUD rail!)
const FLOORS = [
  {
    num: 3, key: 'claude', name: '3F 클로드', sub: 'CLAUDE FLOOR',
    yTop: 42, yBot: 108, floorY: 102,
    wall1: '#422820', wall2: '#2e1b15', accent: '#E07850', light: '#FDE0C8'
  },
  {
    num: 2, key: 'codex', name: '2F 코덱스', sub: 'CODEX FLOOR',
    yTop: 110, yBot: 176, floorY: 170,
    wall1: '#1a3b30', wall2: '#112921', accent: '#10B981', light: '#A7F3D0'
  },
  {
    num: 1, key: 'gpt', name: '1F 지피티', sub: 'GPT · GEMINI FLOOR',
    yTop: 178, yBot: 244, floorY: 238,
    wall1: '#1d3254', wall2: '#13223b', accent: '#4F9EFF', light: '#BFDBFE'
  }
];

// Horizontal zone dividers inside the building (x: 16..432)
const ZONES = {
  work:     { x: 18,  w: 158, label: '💻 작업실' },
  lounge:   { x: 180, w: 78,  label: '🛋️ 휴게실' },
  elevator: { x: 262, w: 30,  label: '🛗' },
  restroom: { x: 296, w: 66,  label: '🚻 화장실' },
  smoking:  { x: 366, w: 66,  label: '🚬 흡연장' }
};

const ZONE_QUIPS = {
  work: [
    '집중 코딩 중... ⌨️', '컨텍스트 풀가동! ⚡', '3D 셰이더 깎는 중 🧊', '테스트 올그린 가자! ✓'
  ],
  lounge: [
    '커피 한 잔의 여유 ☕', '소파 개꿀... 🛋️', '잠깐 5분만 쉴게요 😴', '아케이드 한 판? 🕹️'
  ],
  restroom: [
    '화장실 급해!! 🏃', '손 씻는 중 🧼', '잠시 볼일 중... 🚻', '물 내렸다! 💧'
  ],
  smoking: [
    '에러 잡다 빡쳐서 한 대... 🚬💨', '빌드 또 터졌네 휴... 💨', '신님 안 보시겠지... 🚬', '담배 타임 최고다 😶‍🌫️'
  ]
};

// Persistent autonomous state for tower residents, elevator, smoke puffs & click feedback
const towerState = {
  initialized: false,
  lastTime: 0,
  elevatorY: 176,
  elevatorTargetY: 106,
  elevatorTimer: 3.0,
  residents: [],
  smokePuffs: [],
  toastText: '',
  toastTimer: 0
};

function initResidents() {
  if (towerState.initialized) return;
  towerState.initialized = true;
  const specs = [
    // 3F Claude residents
    { id: 't-cl-1', provider: 'claude', name: '클로드 1호', floor: 3, zone: 'work',     x: 64,  homeX: 64 },
    { id: 't-cl-2', provider: 'claude', name: '클로드 2호', floor: 3, zone: 'work',     x: 128, homeX: 128 },
    { id: 't-cl-3', provider: 'claude', name: '클로드 치비', floor: 3, zone: 'smoking',  x: 396, homeX: 102 },
    // 2F Codex + Hermes Marine residents
    { id: 't-cx-1', provider: 'codex',  name: '코덱스 1호', floor: 2, zone: 'work',     x: 68,  homeX: 68 },
    { id: 't-cx-2', provider: 'codex',  name: '코덱스 2호', floor: 2, zone: 'restroom', x: 326, homeX: 132 },
    { id: 't-hm-1', provider: 'hermes', name: '헤르메스 마린', floor: 2, zone: 'lounge',  x: 214, homeX: 112 },
    // 1F GPT / Gemini residents
    { id: 't-gp-1', provider: 'gemini', name: '지피티 1호', floor: 1, zone: 'work',     x: 68,  homeX: 68 },
    { id: 't-gp-2', provider: 'gemini', name: '지피티 2호', floor: 1, zone: 'smoking',  x: 394, homeX: 134 },
    { id: 't-gp-3', provider: 'gemini', name: '제미나이',   floor: 1, zone: 'lounge',   x: 212, homeX: 98 },
    // CEO Jensen patrolling ALL 3 floors!
    { id: 't-jn-0', provider: 'jensen', name: '파운드리 치프', floor: 2, zone: 'elevator', x: 277, homeX: 205 }
  ];
  towerState.residents = specs.map((s, idx) => ({
    ...s,
    targetX: s.x,
    dir: 1,
    timer: 2.5 + idx * 1.1,
    quip: ZONE_QUIPS[s.zone]?.[idx % 4] || '순찰 중! 💚',
    quipTimer: 4.5 + (idx % 3) * 1.5,
    inStall: s.zone === 'restroom'
  }));
}

export function interactTowerScene(wx, wy) {
  initResidents();
  // Determine which floor & zone user clicked!
  const fl = FLOORS.find((f) => wy >= f.yTop && wy <= f.yBot);
  if (!fl) {
    towerState.toastText = '🏢 옥상 RTX 냉각팬 터보 가동!!';
    towerState.toastTimer = 2.4;
    return { sound: 'magic', gp: 15 };
  }
  let zoneName = '작업실';
  let zoneKey = 'work';
  if (wx >= ZONES.smoking.x) { zoneName = '흡연장 🚬'; zoneKey = 'smoking'; }
  else if (wx >= ZONES.restroom.x) { zoneName = '화장실 🚻'; zoneKey = 'restroom'; }
  else if (wx >= ZONES.elevator.x) { zoneName = '유리 엘리베이터 🛗'; zoneKey = 'elevator'; towerState.elevatorTargetY = fl.floorY; }
  else if (wx >= ZONES.lounge.x) { zoneName = '휴게실 🛋️'; zoneKey = 'lounge'; }

  // Send one resident on that floor straight to the clicked zone!
  const floorRes = towerState.residents.filter((r) => r.floor === fl.num);
  const pick = floorRes[Math.floor(Math.random() * floorRes.length)];
  if (pick && zoneKey !== 'elevator') {
    const zObj = ZONES[zoneKey];
    pick.zone = zoneKey;
    pick.targetX = zObj.x + 18 + Math.random() * Math.max(12, zObj.w - 36);
    pick.inStall = zoneKey === 'restroom';
    const qPool = ZONE_QUIPS[zoneKey] || ZONE_QUIPS.work;
    pick.quip = qPool[Math.floor(Math.random() * qPool.length)];
    pick.quipTimer = 4.2;
    if (zoneKey === 'smoking') {
      for (let k = 0; k < 5; k++) {
        towerState.smokePuffs.push({ x: pick.targetX, y: fl.floorY - 18, vx: 6 + Math.random() * 8, vy: -12 - Math.random() * 10, life: 2.2 });
      }
    }
  }

  towerState.toastText = `${fl.name} [${zoneName}] 호출! (${pick ? pick.name : '엘리베이터'} 이동 중)`;
  towerState.toastTimer = 2.6;
  return { sound: zoneKey === 'smoking' ? 'coffee' : zoneKey === 'restroom' ? 'splash' : 'bless', gp: 15 };
}

function updateTower(time) {
  initResidents();
  const dt = Math.min(0.05, Math.max(0.001, time - (towerState.lastTime || time)));
  towerState.lastTime = time;

  // Elevator smooth motion between 1F, 2F, 3F
  towerState.elevatorTimer -= dt;
  if (towerState.elevatorTimer <= 0) {
    towerState.elevatorTimer = 4.5 + Math.random() * 3.5;
    const targetFloor = FLOORS[Math.floor(Math.random() * FLOORS.length)];
    towerState.elevatorTargetY = targetFloor.floorY;
  }
  towerState.elevatorY += (towerState.elevatorTargetY - towerState.elevatorY) * Math.min(1, dt * 2.4);

  // Move residents across 작업실 / 휴게실 / 화장실 / 흡연장!
  for (const r of towerState.residents) {
    if (r.quipTimer > 0) r.quipTimer -= dt;
    r.timer -= dt;

    // Jensen rides the elevator between all 3 floors!
    if (r.provider === 'jensen') {
      const closestFloor = FLOORS.reduce((best, f) => Math.abs(f.floorY - towerState.elevatorY) < Math.abs(best.floorY - towerState.elevatorY) ? f : best, FLOORS[1]);
      r.floor = closestFloor.num;
      if (Math.abs(towerState.elevatorY - towerState.elevatorTargetY) < 4) {
        r.x += (210 - r.x) * dt * 1.4;
      } else {
        r.x += (277 - r.x) * dt * 3.2;
      }
      if (r.timer <= 0) {
        r.timer = 5.5;
        const jLines = [
          '3층 클로드 잘하고 있나? 🕶️',
          '2층 코덱스·마린 화력 체크! 💚',
          '1층 지피티 3D 렌더 대박이네! ✨',
          '흡연장 너무 오래 있지 마라 애들아! 🚬'
        ];
        r.quip = jLines[Math.floor(Math.random() * jLines.length)];
        r.quipTimer = 4.0;
      }
      continue;
    }

    const dx = r.targetX - r.x;
    if (Math.abs(dx) > 2) {
      const spd = 28;
      r.dir = dx >= 0 ? 1 : -1;
      r.x += Math.sign(dx) * Math.min(Math.abs(dx), spd * dt);
    } else if (r.timer <= 0) {
      r.timer = 4.5 + Math.random() * 6.5;
      const roll = Math.random();
      const nextZone = roll < 0.42 ? 'work' : roll < 0.64 ? 'lounge' : roll < 0.82 ? 'smoking' : 'restroom';
      r.zone = nextZone;
      const zObj = ZONES[nextZone];
      r.targetX = zObj.x + 14 + Math.random() * Math.max(10, zObj.w - 28);
      r.inStall = nextZone === 'restroom';
      const qPool = ZONE_QUIPS[nextZone] || ZONE_QUIPS.work;
      r.quip = qPool[Math.floor(Math.random() * qPool.length)];
      r.quipTimer = 4.2;
    }

    // Emit rising pixel cigarette smoke rings in 흡연장!
    if (r.zone === 'smoking' && Math.abs(r.targetX - r.x) < 4 && Math.random() < dt * 3.2) {
      const fl = FLOORS.find((f) => f.num === r.floor);
      if (fl) {
        towerState.smokePuffs.push({
          x: r.x + (r.dir > 0 ? 5 : -5),
          y: fl.floorY - 17,
          vx: 4 + Math.random() * 6,
          vy: -9 - Math.random() * 7,
          life: 2.2
        });
      }
    }
  }

  for (let i = towerState.smokePuffs.length - 1; i >= 0; i--) {
    const p = towerState.smokePuffs[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) towerState.smokePuffs.splice(i, 1);
  }
  if (towerState.toastTimer > 0) towerState.toastTimer = Math.max(0, towerState.toastTimer - dt);
}

function drawResidentSprite(ctx, assets, r, x, floorY, time) {
  const sheets = assets?.characters?.[r.provider];
  const sprite = sheets?.length ? sheets[0] : null;
  const moving = Math.abs(r.targetX - r.x) > 2;
  const col = moving ? [0, 1, 2, 1][(((Math.floor(time * 7) || 0) % 4) + 4) % 4] : (r.zone === 'work' ? 3 + ((((Math.floor(time * 5) || 0) % 2) + 2) % 2) : 1);
  const drawX = Math.round(x - 8);
  const drawY = Math.round(floorY - 26);

  if (sprite) {
    if (r.dir < 0 && sprite.leftRow) {
      ctx.drawImage(sprite.leftRow, col * 16, 0, 16, 32, drawX, drawY, 16, 28);
    } else {
      const row = moving ? 2 : (r.zone === 'work' ? 1 : 0);
      ctx.drawImage(sprite.sheet, col * 16, row * 32, 16, 32, drawX, drawY, 16, 28);
    }
  } else {
    const theme = BRAND_THEMES[r.provider] || BRAND_THEMES.gemini;
    ctx.fillStyle = theme.primary;
    ctx.fillRect(drawX + 4, drawY + 10, 8, 16);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(drawX + 5, drawY + 4, 6, 6);
  }

  // Glowing pixel cigarette ember in 흡연장!
  if (r.zone === 'smoking' && !moving) {
    const cx = Math.round(x + (r.dir > 0 ? 5 : -6));
    const cy = Math.round(floorY - 16);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(cx, cy, 4, 1);
    ctx.fillStyle = Math.floor(time * 6) % 2 === 0 ? '#F97316' : '#EF4444';
    ctx.fillRect(r.dir > 0 ? cx + 3 : cx, cy, 1.5, 1.5);
  }
}

export function renderTowerCutaway(ctx, w, h, time, assets, agent, showHud = true) {
  updateTower(time);
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // ── 1. Warm Twilight City Sky Backdrop (brighter indigo-amber horizon, zero flat black!) ──
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0f1b36');
  sky.addColorStop(0.45, '#1d2d4e');
  sky.addColorStop(1, '#121928');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Twinkling twilight stars
  for (let i = 0; i < 36; i++) {
    const sx = (i * 41.7) % w;
    const sy = 3 + ((i * 17.3) % 34);
    ctx.fillStyle = `rgba(254, 243, 199, ${0.28 + 0.58 * Math.abs(Math.sin(time * 2 + i))})`;
    ctx.fillRect(sx, sy, 1.5, 1.5);
  }

  // ── 2. Rooftop Cornice + Sleek Twin Radio Spires & Illuminated Brass Marquee (removed 3 meaningless grey boxes!) ──
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(14, 34, w - 28, 7);
  ctx.fillStyle = '#d4a853';
  ctx.fillRect(14, 34, w - 28, 2);

  // Sleek illuminated rooftop radio spires with blinking warm beacons
  for (const ax of [62, w - 62]) {
    ctx.fillStyle = '#475569';
    ctx.fillRect(ax - 4, 26, 8, 8);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ax - 1, 10, 2, 16);
    ctx.fillRect(ax - 5, 16, 10, 1.5);
    ctx.fillStyle = Math.floor(time * 2.5) % 2 === 0 ? '#facc15' : '#f97316';
    ctx.fillRect(ax - 1.5, 8, 3, 3);
  }

  drawHudChip(ctx, 152, 10, 144, 21, '✦ FOUNDRY 3F TOWER ✦', {
    corner: 6, align: 'center', color: '#fde68a', font: 'bold 6.5px "Press Start 2P", monospace'
  });
  drawHudPlaque(ctx, 12, 39, w - 24, 209, { corner: 8 });

  // ── 4. Render All 3 Distinct Floors (3F 클로드 / 2F 코덱스 / 1F 지피티) ──
  for (const fl of FLOORS) {
    const fh = fl.yBot - fl.yTop;

    // Floor Wall Gradient
    const wg = ctx.createLinearGradient(0, fl.yTop, 0, fl.yBot);
    wg.addColorStop(0, fl.wall1);
    wg.addColorStop(1, fl.wall2);
    ctx.fillStyle = wg;
    ctx.fillRect(16, fl.yTop, w - 32, fh);

    // Concrete Floor Slab + Brand Neon Trim!
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(16, fl.floorY, w - 32, 6);
    ctx.fillStyle = fl.accent;
    ctx.fillRect(16, fl.floorY, w - 32, 1.5);

    // Zone Divider Walls (between 작업실 / 휴게실 / 엘리베이터 / 화장실 / 흡연장)
    ctx.fillStyle = '#273545';
    for (const dx of [176, 258, 292, 362]) {
      ctx.fillRect(dx, fl.yTop, 3, fh);
    }
    // Doorway openings along bottom of divider walls so characters walk smoothly!
    ctx.fillStyle = fl.wall2;
    for (const dx of [176, 258, 292, 362]) {
      ctx.fillRect(dx, fl.floorY - 22, 3, 22);
    }

    // ── ZONE A: 작업실 (Work Studio — Left x: 18..176) ──
    // Floor Name Signboard on Left Wall!
    drawHudChip(ctx, 20, fl.yTop + 3, 76, 13, fl.name, {
      corner: 3, accent: fl.accent, color: fl.light, font: 'bold 6.5px Pretendard, sans-serif', shadow: false
    });

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 5.5px "Pretendard", sans-serif';
    ctx.fillText('💻 작업실', 102, fl.yTop + 11);

    // Warm recessed ceiling light pools across Work Studio & Lounge!
    for (const lx of [58, 128, 216]) {
      const lg = ctx.createRadialGradient(lx, fl.yTop + 6, 2, lx, fl.yTop + 26, 46);
      lg.addColorStop(0, 'rgba(254, 243, 199, 0.22)');
      lg.addColorStop(1, 'rgba(254, 243, 199, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(lx - 46, fl.yTop, 92, fh - 4);
    }

    // 3 Textured Oak-and-Steel Dual-Monitor Workstations on each floor!
    for (let d = 0; d < 3; d++) {
      const dx = 28 + d * 48;
      const dy = fl.floorY - 14;
      // Desk shadow + steel legs + warm oak tabletop
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(dx - 1, fl.floorY - 2, 36, 2);
      ctx.fillStyle = '#1e293b'; ctx.fillRect(dx + 2, dy + 6, 3, 8); ctx.fillRect(dx + 29, dy + 6, 3, 8);
      ctx.fillStyle = '#785032'; ctx.fillRect(dx, dy + 4, 34, 4);
      ctx.fillStyle = '#a06f48'; ctx.fillRect(dx, dy + 4, 34, 1.5);
      // Keyboard + warm coffee mug
      ctx.fillStyle = '#0f172a'; ctx.fillRect(dx + 9, dy + 4, 12, 2);
      ctx.fillStyle = '#fef3c7'; ctx.fillRect(dx + 26, dy + 2, 3, 3);
      // Glowing monitor
      drawHudPlaque(ctx, dx + 6, dy - 7, 22, 11, { corner: 3, shadow: false });
      const barShift = Math.floor(time * 5 + d) % 3;
      ctx.fillStyle = fl.light;
      ctx.fillRect(dx + 9, dy - 4, 10 + barShift * 2, 1.5);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(dx + 9, dy - 1, 14 - barShift * 2, 1.5);
    }

    // ── ZONE B: 휴게실 (Lounge — x: 180..258) ──
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 5.5px "Pretendard", sans-serif';
    ctx.fillText('🛋️ 휴게실', 184, fl.yTop + 11);
    // Cozy Tufted Pixel Sofa (backrest, armrests, cushions) + Espresso Bar!
    ctx.fillStyle = fl.num === 3 ? '#9a3412' : fl.num === 2 ? '#047857' : '#1d4ed8';
    ctx.fillRect(184, fl.floorY - 15, 38, 15);
    ctx.fillStyle = fl.accent;
    ctx.fillRect(187, fl.floorY - 12, 15, 6);
    ctx.fillRect(204, fl.floorY - 12, 15, 6);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(184, fl.floorY - 3, 38, 3);
    // Illuminated Espresso & Vending Machine
    ctx.fillStyle = '#243044'; ctx.fillRect(230, fl.floorY - 26, 22, 26);
    ctx.fillStyle = '#475569'; ctx.fillRect(230, fl.floorY - 26, 22, 2);
    ctx.fillStyle = '#38BDF8'; ctx.fillRect(233, fl.floorY - 22, 16, 10);
    ctx.fillStyle = '#E0F2FE'; ctx.fillRect(235, fl.floorY - 20, 4, 6);
    ctx.fillStyle = '#FACC15'; ctx.fillRect(235, fl.floorY - 9, 5, 4);

    // ── ZONE D: 화장실 (Restroom 🚻 — x: 296..362) ──
    // Bright Spa-Tile Restroom Backsplash!
    ctx.fillStyle = '#20384e';
    ctx.fillRect(296, fl.yTop + 14, 65, fh - 20);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.18)';
    for (let tx = 296; tx < 361; tx += 8) {
      ctx.beginPath(); ctx.moveTo(tx, fl.yTop + 14); ctx.lineTo(tx, fl.floorY); ctx.stroke();
    }
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 5.5px "Pretendard", sans-serif';
    ctx.fillText('🚻 화장실', 300, fl.yTop + 11);

    // 2 Panelled Wood Restroom Stalls + Glowing Vanity Mirror & Porcelain Sink!
    for (let st = 0; st < 2; st++) {
      const sx = 300 + st * 20;
      ctx.fillStyle = '#334155'; ctx.fillRect(sx, fl.floorY - 26, 16, 26);
      ctx.fillStyle = '#6b5340'; ctx.fillRect(sx + 2, fl.floorY - 24, 12, 22);
      ctx.fillStyle = '#856952'; ctx.fillRect(sx + 3, fl.floorY - 22, 10, 9);
      const occupied = towerState.residents.some((r) => r.floor === fl.num && r.zone === 'restroom');
      ctx.fillStyle = occupied && st === 0 ? '#EF4444' : '#38BDF8';
      ctx.fillRect(sx + 11, fl.floorY - 15, 2, 2);
    }
    // Illuminated mirror + porcelain basin
    ctx.fillStyle = '#FDE68A'; ctx.fillRect(344, fl.floorY - 26, 12, 2);
    ctx.fillStyle = '#BAE6FD'; ctx.fillRect(343, fl.floorY - 24, 14, 11);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(345, fl.floorY - 22, 3, 6);
    ctx.fillStyle = '#F1F5F9'; ctx.fillRect(344, fl.floorY - 11, 12, 4);

    // ── ZONE E: 흡연장 (Smoking Balcony 🚬 — x: 366..432) ──
    ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
    ctx.fillRect(366, fl.yTop, 65, fh - 6);
    const lamp = ctx.createRadialGradient(398, fl.yTop + 14, 2, 398, fl.yTop + 26, 36);
    lamp.addColorStop(0, 'rgba(253, 224, 138, 0.36)');
    lamp.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(366, fl.yTop, 65, fh - 6);

    ctx.fillStyle = '#FDE68A';
    ctx.font = '600 5.5px "Pretendard", sans-serif';
    ctx.fillText('🚬 흡연장', 371, fl.yTop + 11);

    // Brass-trimmed glass railing + standing ashtray pillar!
    ctx.fillStyle = '#d4a853';
    ctx.fillRect(368, fl.floorY - 14, 60, 2);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
    ctx.fillRect(368, fl.floorY - 12, 60, 10);
    ctx.fillStyle = '#94a3b8';
    for (const postX of [369, 387, 405, 425]) ctx.fillRect(postX, fl.floorY - 12, 2, 12);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(414, fl.floorY - 15, 7, 15);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(416, fl.floorY - 16, 3, 2);
  }

  // ── 5. ZONE C: Central Glass Elevator Shaft (x: 262..292, spanning all 3 floors!) ──
  ctx.fillStyle = '#0c1626';
  ctx.fillRect(262, 42, 29, 200);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(271, 42); ctx.lineTo(271, towerState.elevatorY - 30);
  ctx.moveTo(282, 42); ctx.lineTo(282, towerState.elevatorY - 30);
  ctx.stroke();

  // Animated Glass Elevator Car!
  const ey = Math.round(towerState.elevatorY - 30);
  drawHudPlaque(ctx, 264, ey, 25, 30, { corner: 4, shadow: false });
  ctx.fillStyle = 'rgba(103, 190, 208, 0.48)';
  ctx.fillRect(268, ey + 6, 17, 19);

  // ── 6. Render All Autonomous Residents & Speech Bubbles! ──
  for (const r of towerState.residents) {
    const fl = FLOORS.find((f) => f.num === r.floor) || FLOORS[1];
    const drawY = r.provider === 'jensen' && Math.abs(r.x - 277) < 12 ? towerState.elevatorY : fl.floorY;
    drawResidentSprite(ctx, assets, r, r.x, drawY, time);

    if (r.quipTimer > 0 && r.quip) {
      const theme = BRAND_THEMES[r.provider] || BRAND_THEMES.gemini;
      ctx.font = '600 5.5px "Pretendard", sans-serif';
      const tw = Math.ceil(ctx.measureText(r.quip).width);
      const bx = Math.max(18, Math.min(w - tw - 26, Math.round(r.x - tw / 2 - 4)));
      const by = Math.max(46, Math.round(drawY - 38));
      drawHudChip(ctx, bx, by, tw + 8, 10, r.quip, {
        corner: 3, accent: theme.primary, font: '600 5.5px Pretendard, sans-serif', shadow: false
      });
    }
  }

  // ── 7. Drifting Pixel Cigarette Smoke Puffs in 흡연장! ──
  for (const p of towerState.smokePuffs) {
    ctx.fillStyle = `rgba(226, 232, 240, ${(p.life * 0.38).toFixed(2)})`;
    const sz = 2 + (2.2 - p.life) * 2.2;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
  }

  // ── 8. Dedicated Bottom HUD Rail (100% OUTSIDE building frame — ZERO overlap with 1F smoking room!) ──
  ctx.fillStyle = '#0e1626';
  ctx.fillRect(0, 249, w, 23);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 249, w, 1.5);

  if (showHud) {
    drawHudChip(ctx, 10, 253, 354, 15,
      '🏢 3F 클로드 · 2F 코덱스 · 1F 지피티 │ 💻작업실 · 🛋️휴게실 · 🚻화장실 · 🚬흡연장', {
        corner: 4, color: '#e2e8f0', font: 'bold 6px Pretendard, sans-serif'
      });
    drawHudChip(ctx, w - 72, 253, 62, 15, '🌍 군도 복귀', {
      corner: 5, align: 'center', color: '#fef3c7', font: 'bold 6px Pretendard, sans-serif'
    });
    if (towerState.toastTimer > 0) {
      drawHudChip(ctx, w / 2 - 105, 4, 210, 14, towerState.toastText, {
        corner: 4, align: 'center', color: '#fef08a', font: 'bold 6.5px Pretendard, sans-serif'
      });
    }
  }

  ctx.restore();
}
