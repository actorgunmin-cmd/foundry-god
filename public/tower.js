// FOUNDRY GOD — 3-Story Cutaway AI Tower Engine
// 3F: CLAUDE (3층 클로드)  |  2F: CODEX (2층 코덱스)  |  1F: GPT (1층 지피티)
// Every floor features clearly divided zones:
//   작업실 (Work Studio) | 휴게실 (Lounge) | 유리 엘리베이터 (Elevator) | 화장실 (Restroom 🚻) | 흡연장 (Smoking Balcony 🚬)
// Characters autonomously ride the glass elevator, work, take smoke breaks with rising pixel smoke rings,
// visit the restroom, chill on sofas, and react to live weather/events!

import { BRAND_THEMES } from './sprites.js';

const W = 448;
const H = 272;

// Floor vertical geometry (3 crisp stories + rooftop!)
const FLOORS = [
  {
    num: 3, key: 'claude', name: '3F 클로드', sub: 'CLAUDE FLOOR',
    yTop: 46, yBot: 112, floorY: 106,
    wall1: '#231411', wall2: '#1A0F0D', accent: '#E07850', light: '#F9B896'
  },
  {
    num: 2, key: 'codex', name: '2F 코덱스', sub: 'CODEX FLOOR',
    yTop: 116, yBot: 182, floorY: 176,
    wall1: '#0D211B', wall2: '#091813', accent: '#10B981', light: '#6EE7B7'
  },
  {
    num: 1, key: 'gpt', name: '1F 지피티', sub: 'GPT · GEMINI FLOOR',
    yTop: 186, yBot: 252, floorY: 246,
    wall1: '#101B2E', wall2: '#0B1322', accent: '#4F9EFF', light: '#9ED0FF'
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
    { id: 't-jn-0', provider: 'jensen', name: 'CEO 젠슨황', floor: 2, zone: 'elevator', x: 277, homeX: 205 }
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
  const col = moving ? [0, 1, 2, 1][Math.floor(time * 7) % 4] : (r.zone === 'work' ? 3 + (Math.floor(time * 5) % 2) : 1);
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

  // ── 1. Midnight Cyberpunk City Sky Backdrop ──
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#040814');
  sky.addColorStop(0.55, '#0D172A');
  sky.addColorStop(1, '#080C12');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Twinkling stars
  for (let i = 0; i < 32; i++) {
    const sx = (i * 41.7) % w;
    const sy = 4 + ((i * 17.3) % 38);
    ctx.fillStyle = `rgba(226, 232, 240, ${0.25 + 0.55 * Math.abs(Math.sin(time * 2 + i))})`;
    ctx.fillRect(sx, sy, 1.5, 1.5);
  }

  // ── 2. Rooftop: Glowing "FOUNDRY 3F TOWER" Neon Sign + Spinning RTX Cooling Fans! ──
  ctx.fillStyle = '#141E28';
  ctx.fillRect(14, 38, w - 28, 8);
  ctx.fillStyle = '#76B900';
  ctx.fillRect(14, 38, w - 28, 2);

  // Rooftop giant twin cooling units
  for (const fx of [54, 124, 326]) {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(fx, 22, 32, 16);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(fx + 0.5, 22.5, 31, 15);
    // Spinning exhaust bars
    const phase = Math.floor(time * 12) % 4;
    ctx.fillStyle = '#76B900';
    ctx.fillRect(fx + 4 + phase * 6, 26, 5, 8);
  }

  // Rooftop Neon Sign
  ctx.fillStyle = '#07100A';
  ctx.fillRect(172, 14, 134, 20);
  ctx.strokeStyle = '#76B900';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(172.5, 14.5, 133, 19);
  ctx.fillStyle = '#BEF264';
  ctx.font = 'bold 6.5px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('FOUNDRY 3F TOWER', 239, 27);
  ctx.textAlign = 'left';

  // ── 3. Outer Steel Building Shell ──
  ctx.fillStyle = '#0B1117';
  ctx.fillRect(14, 44, w - 28, 212);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 44, w - 28, 212);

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
    ctx.fillStyle = 'rgba(5, 8, 12, 0.9)';
    ctx.fillRect(20, fl.yTop + 3, 76, 13);
    ctx.strokeStyle = fl.accent;
    ctx.lineWidth = 1;
    ctx.strokeRect(20.5, fl.yTop + 3.5, 75, 12);
    ctx.fillStyle = fl.light;
    ctx.font = 'bold 7px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(fl.name, 25, fl.yTop + 12);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 5.5px "Pretendard", sans-serif';
    ctx.fillText('💻 작업실', 102, fl.yTop + 11);

    // 3 Dual-Monitor GPU Workstations on each floor!
    for (let d = 0; d < 3; d++) {
      const dx = 28 + d * 48;
      const dy = fl.floorY - 14;
      // Desk
      ctx.fillStyle = '#334155';
      ctx.fillRect(dx, dy + 4, 34, 10);
      ctx.fillStyle = '#475569';
      ctx.fillRect(dx, dy + 4, 34, 2);
      // Glowing monitor
      ctx.fillStyle = '#090D16';
      ctx.fillRect(dx + 6, dy - 7, 22, 11);
      ctx.strokeStyle = fl.accent;
      ctx.strokeRect(dx + 6.5, dy - 6.5, 21, 10);
      // Animated code bars on screen
      const barShift = Math.floor(time * 5 + d) % 3;
      ctx.fillStyle = fl.light;
      ctx.fillRect(dx + 9, dy - 4, 10 + barShift * 2, 1.5);
      ctx.fillStyle = '#76B900';
      ctx.fillRect(dx + 9, dy - 1, 14 - barShift * 2, 1.5);
    }

    // ── ZONE B: 휴게실 (Lounge — x: 180..258) ──
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 5.5px "Pretendard", sans-serif';
    ctx.fillText('🛋️ 휴게실', 184, fl.yTop + 11);
    // Cozy Pixel Sofa + Coffee Machine / Arcade!
    ctx.fillStyle = fl.num === 3 ? '#7C2D12' : fl.num === 2 ? '#065F46' : '#1E3A8A';
    ctx.fillRect(186, fl.floorY - 13, 36, 13);
    ctx.fillStyle = fl.accent;
    ctx.fillRect(188, fl.floorY - 8, 32, 3);
    // Vending / Espresso Machine
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(230, fl.floorY - 26, 20, 26);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(233, fl.floorY - 23, 14, 10);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(235, fl.floorY - 10, 4, 4);

    // ── ZONE D: 화장실 (Restroom 🚻 — x: 296..362) ──
    // Clean blue-white bathroom tile backsplash!
    ctx.fillStyle = '#132433';
    ctx.fillRect(296, fl.yTop + 14, 65, fh - 20);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    for (let tx = 296; tx < 361; tx += 8) {
      ctx.beginPath(); ctx.moveTo(tx, fl.yTop + 14); ctx.lineTo(tx, fl.floorY); ctx.stroke();
    }
    ctx.fillStyle = '#7DD3FC';
    ctx.font = '600 5.5px "Pretendard", sans-serif';
    ctx.fillText('🚻 화장실', 300, fl.yTop + 11);

    // 2 Pixel Restroom Stalls + Sink & Mirror!
    for (let st = 0; st < 2; st++) {
      const sx = 300 + st * 20;
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx, fl.floorY - 26, 16, 26);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(sx + 2, fl.floorY - 24, 12, 22);
      // Occupied red/green lock dot!
      const occupied = towerState.residents.some((r) => r.floor === fl.num && r.zone === 'restroom');
      ctx.fillStyle = occupied && st === 0 ? '#EF4444' : '#4ADE80';
      ctx.fillRect(sx + 11, fl.floorY - 15, 2, 2);
    }
    // Sink + mirror
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(343, fl.floorY - 24, 14, 10);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(344, fl.floorY - 11, 12, 4);

    // ── ZONE E: 흡연장 (Smoking Balcony 🚬 — x: 366..432) ──
    // Semi-outdoor night balcony tint + glass railing + ashtray bin!
    ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
    ctx.fillRect(366, fl.yTop, 65, fh - 6);
    // Warm streetlamp glow overhead
    const lamp = ctx.createRadialGradient(398, fl.yTop + 14, 2, 398, fl.yTop + 26, 32);
    lamp.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
    lamp.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(366, fl.yTop, 65, fh - 6);

    ctx.fillStyle = '#FDBA74';
    ctx.font = '600 5.5px "Pretendard", sans-serif';
    ctx.fillText('🚬 흡연장', 371, fl.yTop + 11);

    // Outdoor glass railing + standing ashtray pillar!
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
    ctx.strokeRect(368, fl.floorY - 14, 60, 14);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(414, fl.floorY - 15, 7, 15); // Ashtray stand
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(416, fl.floorY - 16, 3, 2);  // Glowing ember in ashtray!
  }

  // ── 5. ZONE C: Central NVIDIA Glass Elevator Shaft (x: 262..292, spanning all 3 floors!) ──
  ctx.fillStyle = '#070E14';
  ctx.fillRect(262, 46, 29, 206);
  // Elevator cables
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(271, 46); ctx.lineTo(271, towerState.elevatorY - 30);
  ctx.moveTo(282, 46); ctx.lineTo(282, towerState.elevatorY - 30);
  ctx.stroke();

  // Animated Glass Elevator Car!
  const ey = Math.round(towerState.elevatorY - 30);
  ctx.fillStyle = 'rgba(118, 185, 0, 0.22)';
  ctx.fillRect(264, ey, 25, 30);
  ctx.strokeStyle = '#76B900';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(264.5, ey + 0.5, 24, 29);
  ctx.fillStyle = '#BEF264';
  ctx.fillRect(266, ey + 2, 21, 2);

  // ── 6. Render All Autonomous Residents & Speech Bubbles! ──
  for (const r of towerState.residents) {
    const fl = FLOORS.find((f) => f.num === r.floor) || FLOORS[1];
    const drawY = r.provider === 'jensen' && Math.abs(r.x - 277) < 12 ? towerState.elevatorY : fl.floorY;
    drawResidentSprite(ctx, assets, r, r.x, drawY, time);

    // Compact name + live speech bubble
    if (r.quipTimer > 0 && r.quip) {
      const theme = BRAND_THEMES[r.provider] || BRAND_THEMES.gemini;
      ctx.font = '600 5.5px "Pretendard", sans-serif';
      const tw = Math.ceil(ctx.measureText(r.quip).width);
      const bx = Math.max(18, Math.min(w - tw - 26, Math.round(r.x - tw / 2 - 4)));
      const by = Math.max(48, Math.round(drawY - 39));
      ctx.fillStyle = 'rgba(5, 9, 13, 0.92)';
      ctx.fillRect(bx, by, tw + 8, 10);
      ctx.strokeStyle = theme.primary;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(bx + 0.5, by + 0.5, tw + 7, 9);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(r.quip, bx + 4, by + 7.5);
    }
  }

  // ── 7. Drifting Pixel Cigarette Smoke Puffs in 흡연장! ──
  for (const p of towerState.smokePuffs) {
    ctx.fillStyle = `rgba(226, 232, 240, ${(p.life * 0.38).toFixed(2)})`;
    const sz = 2 + (2.2 - p.life) * 2.2;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
  }

  // ── 8. Ground Sidewalk & Interactive Toast / HQ Return Button ──
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 256, w, 16);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 256, w, 2);

  if (showHud) {
    // Bottom-left crisp floor & zone legend
    ctx.fillStyle = 'rgba(6, 10, 14, 0.9)';
    ctx.fillRect(10, h - 18, 292, 14);
    ctx.strokeStyle = '#76B900';
    ctx.strokeRect(10.5, h - 17.5, 291, 13);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 6px "Pretendard", sans-serif';
    ctx.fillText('🏢 3F 클로드 · 2F 코덱스 · 1F 지피티 │ 💻작업실 · 🛋️휴게실 · 🚻화장실 · 🚬흡연장 (구역 클릭!)', 15, h - 8.5);

    // Dedicated HQ Return Button (same coordinates as missions.js!)
    const bx = w - 66, by = h - 46, bw = 56, bh = 16;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#76B900';
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    ctx.fillStyle = '#BEF264';
    ctx.font = 'bold 7px "JetBrains Mono", monospace';
    ctx.fillText('🏢 HQ 복귀', bx + 7, by + 11);

    if (towerState.toastTimer > 0) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.fillRect(w / 2 - 105, 4, 210, 14);
      ctx.strokeStyle = '#FACC15';
      ctx.strokeRect(w / 2 - 105, 4, 210, 14);
      ctx.fillStyle = '#FEF08A';
      ctx.font = 'bold 6.5px "Pretendard", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(towerState.toastText, w / 2, 13.5);
      ctx.textAlign = 'left';
    }
  }

  ctx.restore();
}
