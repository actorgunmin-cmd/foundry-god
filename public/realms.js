// FOUNDRY GOD — Two Full-Scale Playable World Universes with World-Exclusive Events!
// 1) FANTASY ADVENTURER REALM (`fantasy_realm`):
//    - Monster Dungeon (Slimes, Skeleton Bugs, Boss Dragon Raid!)
//    - Cozy Adventurer Tavern & Inn (Innkeeper Jensen, Sleeping Beds, Beer Recovery, Quest Board!)
//    - Hero Training Grounds (Target Dummies, Spell Circles, Level-Up Sparks!)
// 2) MECHA ROBOT ASSEMBLY FACTORY (`robot_factory`):
//    - Part-by-Part Conveyor Lines assigned to staff:
//        HEAD/AI CORE (Claude) | ARMS/WEAPONS (Gemini) | LEGS/REACTOR (Codex & Hermes)
//    - Live Giant Pixel Mecha Assembly Progress (0% -> 100% Launch Ignition!)
//    - Factory-Exclusive Events: 100% Mech Launch, Conveyor Malfunction Sparks, Overclock Rush, Breakroom Smoke!

import { BRAND_THEMES } from './sprites.js';

// ════════════════════════════════════════════════════════════════
// WORLD A: FANTASY ADVENTURER REALM (던전 · 여관 · 훈련장)
// ════════════════════════════════════════════════════════════════
const fantasyState = {
  lastTime: 0,
  dragonRaid: false,
  raidTimer: 12,
  monsters: [
    { id: 'm1', kind: 'slime',    x: 42,  y: 162, hp: 30, maxHp: 30, flash: 0, phase: 0 },
    { id: 'm2', kind: 'skeleton', x: 88,  y: 204, hp: 45, maxHp: 45, flash: 0, phase: 2.1 },
    { id: 'm3', kind: 'goblin',   x: 128, y: 158, hp: 35, maxHp: 35, flash: 0, phase: 4.0 }
  ],
  dragon: { x: 84, y: 108, hp: 100, maxHp: 100, flash: 0 },
  bolts: [],
  floating: [],
  toast: '',
  toastTimer: 0,
  kills: 0
};

export function interactFantasyRealm(wx, wy) {
  if (wx < 176) {
    // Clicked DUNGEON -> Cast Divine Smite / Fireball on monsters & Dragon!
    fantasyState.bolts.push({ x1: wx, y1: 42, x2: wx, y2: wy, color: '#FACC15', life: 0.35 });
    for (const m of fantasyState.monsters) {
      if (Math.hypot(m.x - wx, m.y - wy) < 48) {
        m.hp -= 18;
        m.flash = 0.25;
        if (m.hp <= 0) {
          m.hp = m.maxHp;
          fantasyState.kills++;
          fantasyState.floating.push({ x: m.x, y: m.y - 12, text: '+50 XP 🪙', color: '#FEF08A', life: 1.4 });
        }
      }
    }
    if (fantasyState.dragonRaid) {
      fantasyState.dragon.hp = Math.max(0, fantasyState.dragon.hp - 25);
      fantasyState.dragon.flash = 0.3;
      if (fantasyState.dragon.hp <= 0) {
        fantasyState.dragonRaid = false;
        fantasyState.dragon.hp = 100;
        fantasyState.raidTimer = 14;
        fantasyState.toast = '🐉 던전 보스 드래곤 토벌 완료!! 여관 축배 파티! (+200 GP)';
        fantasyState.toastTimer = 3.2;
        return { sound: 'jackpot', gp: 200 };
      }
    }
    fantasyState.toast = `⚔️ 던전 신성 타격! (처치 수: ${fantasyState.kills})`;
    fantasyState.toastTimer = 2.0;
    return { sound: 'smite', gp: 20 };
  } else if (wx < 322) {
    // Clicked TAVERN / INN -> Innkeeper Jensen pours golden ale & heals party!
    fantasyState.floating.push({ x: 248, y: 152, text: '🍺 전원 HP/MP 100% 회복!', color: '#BEF264', life: 1.8 });
    fantasyState.toast = '🍺 여관 주인 젠슨 황이 황금 맥주를 돌렸습니다!';
    fantasyState.toastTimer = 2.4;
    return { sound: 'bless', gp: 20 };
  } else {
    // Clicked TRAINING GROUNDS -> Instant Training Level Up!
    fantasyState.floating.push({ x: 382, y: 148, text: '🎯 훈련 대성공! ATK +5', color: '#7DD3FC', life: 1.8 });
    fantasyState.toast = '🎯 훈련장 특훈 완료! 사도들 전투력 상승!';
    fantasyState.toastTimer = 2.4;
    return { sound: 'gauss', gp: 20 };
  }
}

function updateFantasy(time) {
  const dt = Math.min(0.05, Math.max(0.001, time - (fantasyState.lastTime || time)));
  fantasyState.lastTime = time;

  fantasyState.raidTimer -= dt;
  if (fantasyState.raidTimer <= 0) {
    fantasyState.dragonRaid = !fantasyState.dragonRaid;
    fantasyState.raidTimer = fantasyState.dragonRaid ? 12 : 11;
    if (fantasyState.dragonRaid) {
      fantasyState.dragon.hp = 100;
      fantasyState.toast = '🚨 [판타지 이벤트] 던전 심연 보스 드래곤 각성!!';
      fantasyState.toastTimer = 3.2;
    }
  }

  for (const m of fantasyState.monsters) {
    if (m.flash > 0) m.flash -= dt;
    m.phase += dt * 3;
    // Party auto-fires magic/arrows at monsters!
    if (Math.random() < dt * 1.4) {
      const cols = ['#FB923C', '#60A5FA', '#34D399', '#FACC15'];
      fantasyState.bolts.push({
        x1: 142, y1: 186 + (Math.random() - 0.5) * 32,
        x2: m.x, y2: m.y,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 0.24
      });
      m.hp -= 6;
      m.flash = 0.12;
      if (m.hp <= 0) {
        m.hp = m.maxHp;
        fantasyState.kills++;
        fantasyState.floating.push({ x: m.x, y: m.y - 10, text: '+30 XP', color: '#BEF264', life: 1.1 });
      }
    }
  }
  if (fantasyState.dragon.flash > 0) fantasyState.dragon.flash -= dt;

  for (let i = fantasyState.bolts.length - 1; i >= 0; i--) {
    fantasyState.bolts[i].life -= dt;
    if (fantasyState.bolts[i].life <= 0) fantasyState.bolts.splice(i, 1);
  }
  for (let i = fantasyState.floating.length - 1; i >= 0; i--) {
    const fl = fantasyState.floating[i];
    fl.y -= dt * 16;
    fl.life -= dt;
    if (fl.life <= 0) fantasyState.floating.splice(i, 1);
  }
  if (fantasyState.toastTimer > 0) fantasyState.toastTimer -= dt;
}

function drawMiniSprite(ctx, assets, provider, cx, cy, time, frameCol = 1, row = 0) {
  const sheet = assets?.characters?.[provider]?.[0]?.sheet;
  if (sheet) {
    ctx.drawImage(sheet, frameCol * 16, row * 32, 16, 32, Math.round(cx - 10), Math.round(cy - 28), 20, 34);
  } else {
    const th = BRAND_THEMES[provider] || BRAND_THEMES.gemini;
    ctx.fillStyle = th.primary;
    ctx.fillRect(cx - 5, cy - 18, 10, 18);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(cx - 4, cy - 24, 8, 6);
  }
}

export function renderFantasyRealm(ctx, w, h, time, assets, agent, showHud = true) {
  updateFantasy(time);
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // ── 1. LEFT ZONE: MONSTER DUNGEON (x: 0..176) ──
  ctx.fillStyle = '#14111D';
  ctx.fillRect(0, 0, 176, h);
  // Dungeon brick pattern
  ctx.fillStyle = '#1E1A2C';
  for (let y = 36; y < h - 24; y += 16) {
    for (let x = (y % 32 === 0 ? 4 : 12); x < 168; x += 24) {
      ctx.fillRect(x, y, 18, 12);
    }
  }
  // Flickering Dungeon Wall Torches!
  for (const tx of [28, 92, 152]) {
    ctx.fillStyle = '#78350F'; ctx.fillRect(tx, 66, 3, 12);
    const fl = Math.sin(time * 16 + tx) * 2;
    ctx.fillStyle = '#F97316'; ctx.fillRect(tx - 2, 58 + fl * 0.4, 7, 9);
    ctx.fillStyle = '#FEF08A'; ctx.fillRect(tx, 60, 3, 5);
    const glow = ctx.createRadialGradient(tx + 1, 62, 2, tx + 1, 62, 28);
    glow.addColorStop(0, 'rgba(251, 146, 60, 0.25)');
    glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = glow; ctx.fillRect(tx - 28, 34, 58, 58);
  }
  // Dungeon Stone Floor
  ctx.fillStyle = '#262135';
  ctx.fillRect(0, 144, 176, h - 144);

  // Monsters (Slime, Skeleton Bug, Goblin!)
  for (const m of fantasyState.monsters) {
    const mx = Math.round(m.x + Math.sin(m.phase) * 5);
    const my = Math.round(m.y + Math.abs(Math.cos(m.phase * 1.4)) * -4);
    if (m.kind === 'slime') {
      ctx.fillStyle = m.flash > 0 ? '#FFFFFF' : '#22C55E';
      ctx.fillRect(mx - 8, my - 6, 16, 10);
      ctx.fillRect(mx - 6, my - 9, 12, 3);
      ctx.fillStyle = '#0F172A'; ctx.fillRect(mx - 4, my - 4, 2, 2); ctx.fillRect(mx + 2, my - 4, 2, 2);
    } else if (m.kind === 'skeleton') {
      ctx.fillStyle = m.flash > 0 ? '#FFFFFF' : '#E2E8F0';
      ctx.fillRect(mx - 5, my - 14, 10, 8); // skull
      ctx.fillRect(mx - 4, my - 6, 8, 10);  // ribs
      ctx.fillStyle = '#EF4444'; ctx.fillRect(mx - 3, my - 11, 2, 2); ctx.fillRect(mx + 1, my - 11, 2, 2);
    } else {
      ctx.fillStyle = m.flash > 0 ? '#FFFFFF' : '#65A30D';
      ctx.fillRect(mx - 6, my - 12, 12, 12);
      ctx.fillStyle = '#FACC15'; ctx.fillRect(mx - 3, my - 9, 2, 2); ctx.fillRect(mx + 1, my - 9, 2, 2);
    }
    // Monster HP bar
    ctx.fillStyle = '#090D16'; ctx.fillRect(mx - 9, my - 19, 18, 3);
    ctx.fillStyle = '#EF4444'; ctx.fillRect(mx - 9, my - 19, Math.max(1, Math.round((m.hp / m.maxHp) * 18)), 3);
  }

  // World-Exclusive Event: BOSS DRAGON RAID inside Dungeon!
  if (fantasyState.dragonRaid) {
    const dx = Math.round(fantasyState.dragon.x + Math.sin(time * 2.5) * 14);
    const dy = Math.round(fantasyState.dragon.y + Math.cos(time * 3.2) * 6);
    const wing = Math.sin(time * 12) * 10;
    ctx.fillStyle = fantasyState.dragon.flash > 0 ? '#FFFFFF' : '#B91C1C';
    ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx - 28, dy - 18 + wing); ctx.lineTo(dx - 8, dy + 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + 28, dy - 18 + wing); ctx.lineTo(dx + 8, dy + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#DC2626'; ctx.fillRect(dx - 14, dy - 8, 28, 16);
    ctx.fillStyle = '#FACC15'; ctx.fillRect(dx - 6, dy - 5, 3, 3); ctx.fillRect(dx + 3, dy - 5, 3, 3);
    // Dragon HP
    ctx.fillStyle = '#090D16'; ctx.fillRect(dx - 24, dy - 18, 48, 5);
    ctx.fillStyle = '#F97316'; ctx.fillRect(dx - 23, dy - 17, Math.round((fantasyState.dragon.hp / 100) * 46), 3);
  }

  // Hero Party fighting at Dungeon Entrance (Claude Mage + Hermes Marine Paladin!)
  drawMiniSprite(ctx, assets, 'claude', 148, 178, time, 3 + (Math.floor(time * 5) % 2), 0);
  drawMiniSprite(ctx, assets, 'hermes', 150, 218, time, 3 + (Math.floor(time * 7) % 2), 0);

  // Magic & Arrow Bolts
  for (const b of fantasyState.bolts) {
    ctx.strokeStyle = b.color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
  }

  // ── 2. CENTER ZONE: COZY ADVENTURER TAVERN & INN (x: 176..322) ──
  ctx.fillStyle = '#2D1B12';
  ctx.fillRect(176, 0, 146, h);
  // Warm Wooden 2F Inn Bedroom (y: 44..128) & 1F Tavern Bar (y: 132..246)
  ctx.fillStyle = '#3E2518'; ctx.fillRect(180, 44, 138, 82);
  ctx.fillStyle = '#4A2C1D'; ctx.fillRect(180, 132, 138, 114);
  ctx.fillStyle = '#1E110A'; ctx.fillRect(176, 126, 146, 6); // 2F floor beam

  // 2F Cozy Inn Beds (for resting/idle AIs!)
  for (let b = 0; b < 2; b++) {
    const bx = 192 + b * 60;
    ctx.fillStyle = '#78350F'; ctx.fillRect(bx, 98, 44, 18);
    ctx.fillStyle = b === 0 ? '#DC2626' : '#2563EB'; ctx.fillRect(bx + 12, 100, 30, 14);
    ctx.fillStyle = '#FEF3C7'; ctx.fillRect(bx + 2, 101, 10, 10); // Pillow
    // Floating Zzz above sleeping bed!
    ctx.fillStyle = '#93C5FD'; ctx.font = 'bold 7px "JetBrains Mono", monospace';
    ctx.fillText('Zzz', bx + 16, 94 - Math.sin(time * 3 + b) * 3);
  }

  // 1F Tavern Hearth Fireplace + Beer Bar + Innkeeper Jensen Huang!
  ctx.fillStyle = '#57534E'; ctx.fillRect(190, 152, 28, 30);
  ctx.fillStyle = '#F97316'; ctx.fillRect(196, 164, 16, 16);
  ctx.fillStyle = '#FACC15'; ctx.fillRect(200, 168, 8, 10);
  // Wooden Bar Counter + Golden Beer Mugs
  ctx.fillStyle = '#78350F'; ctx.fillRect(228, 174, 80, 16);
  ctx.fillStyle = '#92400E'; ctx.fillRect(228, 174, 80, 4);
  for (let m = 0; m < 3; m++) {
    ctx.fillStyle = '#FACC15'; ctx.fillRect(238 + m * 22, 168, 5, 6);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(238 + m * 22, 166, 5, 2);
  }
  // Innkeeper Jensen behind bar + Gemini chilling with a pint!
  drawMiniSprite(ctx, assets, 'jensen', 268, 174, time, 1, 0);
  drawMiniSprite(ctx, assets, 'gemini', 248, 214, time, 1, 1);

  // ── 3. RIGHT ZONE: HERO TRAINING GROUNDS (x: 322..448) ──
  const gSky = ctx.createLinearGradient(322, 0, 322, 150);
  gSky.addColorStop(0, '#0F253E');
  gSky.addColorStop(1, '#1E3A5F');
  ctx.fillStyle = gSky; ctx.fillRect(322, 0, w - 322, 152);
  ctx.fillStyle = '#2E4C28'; ctx.fillRect(322, 152, w - 322, h - 152); // Grassy training yard!
  ctx.fillStyle = '#4B3A26'; ctx.fillRect(334, 172, 102, 58); // Dirt sparring ring

  // Training Straw Dummies & Archery Bullseye Target!
  for (const dx of [356, 408]) {
    ctx.fillStyle = '#78350F'; ctx.fillRect(dx, 164, 3, 22);
    ctx.fillStyle = '#D97706'; ctx.fillRect(dx - 7, 168, 17, 4);
    ctx.fillStyle = '#F59E0B'; ctx.fillRect(dx - 4, 160, 11, 14);
    // Shake dummy when hit!
    if (Math.floor(time * 4 + dx) % 3 === 0) {
      ctx.fillStyle = '#FEF08A'; ctx.fillRect(dx - 6, 156, 3, 3);
    }
  }
  // Glowing Arcane Practice Circle on grass
  ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(384, 214, 22, 8, 0, 0, Math.PI * 2); ctx.stroke();
  drawMiniSprite(ctx, assets, 'codex', 384, 212, time, 3 + (Math.floor(time * 6) % 2), 2);

  // Zone Divider Pillars + Crisp Zone Headers!
  ctx.fillStyle = '#090D16';
  ctx.fillRect(174, 0, 4, h);
  ctx.fillRect(320, 0, 4, h);

  const drawZoneBadge = (x, label, col) => {
    ctx.fillStyle = 'rgba(6, 10, 14, 0.9)';
    ctx.fillRect(x, 42, 114, 14);
    ctx.strokeStyle = col; ctx.strokeRect(x + 0.5, 42.5, 113, 13);
    ctx.fillStyle = col; ctx.font = 'bold 6.5px "Pretendard", sans-serif';
    ctx.fillText(label, x + 6, 52);
  };
  drawZoneBadge(10,  fantasyState.dragonRaid ? '🐉 던전 (보스 각성!)' : '🗡️ 몬스터 던전 (클릭 공격)', '#EF4444');
  drawZoneBadge(188, '🍺 모험가 여관 · 2F 침대', '#FACC15');
  drawZoneBadge(330, '🎯 용사 훈련장 (스탯업)', '#38BDF8');

  // Floating XP/Buff Popups
  for (const fl of fantasyState.floating) {
    ctx.fillStyle = fl.color;
    ctx.font = 'bold 7px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.textAlign = 'left';

  if (showHud) {
    drawSharedRealmHud(ctx, w, h, '🏰 판타지 세계관: 던전 사냥(작업) · 여관 회복(휴식) · 훈련장(추론) — 구역 클릭 시 전용 이벤트!', fantasyState.toast, fantasyState.toastTimer);
  }
  ctx.restore();
}

// ════════════════════════════════════════════════════════════════
// WORLD B: MECHA ROBOT ASSEMBLY FACTORY (부품별 직원 세팅 · 로봇 완성 발사!)
// ════════════════════════════════════════════════════════════════
const factoryState = {
  lastTime: 0,
  progress: 42,        // 0..100% Giant Mecha assembly!
  robotsBuilt: 3,
  launching: false,
  launchY: 0,
  malfunction: false,
  malTimer: 15,
  toast: '',
  toastTimer: 0
};

export function interactRobotFactory(wx, wy) {
  if (factoryState.malfunction) {
    factoryState.malfunction = false;
    factoryState.toast = '🔧 컨베이어 부품 불량 긴급 수리 완료! (+80 GP)';
    factoryState.toastTimer = 2.6;
    return { sound: 'bless', gp: 80 };
  }
  if (wx >= 176 && wx <= 284) {
    factoryState.progress = Math.min(100, factoryState.progress + 25);
    factoryState.toast = `🤖 중앙 메카 로봇 터보 도킹! 조립도 ${Math.round(factoryState.progress)}%`;
    factoryState.toastTimer = 2.2;
    return { sound: 'gauss', gp: 30 };
  }
  factoryState.progress = Math.min(100, factoryState.progress + 15);
  const part = wy < 116 ? '🧠 HEAD 코어(클로드)' : wy < 182 ? '🦾 ARMS 무기(제미나이)' : '🦿 LEGS 원자로(코덱스·마린)';
  factoryState.toast = `⚡ ${part} 고속 생산 가속!! (+15%)`;
  factoryState.toastTimer = 2.2;
  return { sound: 'crane', gp: 20 };
}

function updateFactory(time) {
  const dt = Math.min(0.05, Math.max(0.001, time - (factoryState.lastTime || time)));
  factoryState.lastTime = time;

  if (factoryState.launching) {
    factoryState.launchY += dt * 115;
    if (factoryState.launchY > 210) {
      factoryState.launching = false;
      factoryState.launchY = 0;
      factoryState.progress = 12;
      factoryState.robotsBuilt++;
      factoryState.toast = `🚀 RTX 메카 #${factoryState.robotsBuilt} 출격 완료! 다음 기체 조립 개시!`;
      factoryState.toastTimer = 3.0;
    }
  } else {
    factoryState.malTimer -= dt;
    if (factoryState.malTimer <= 0) {
      factoryState.malfunction = !factoryState.malfunction;
      factoryState.malTimer = factoryState.malfunction ? 5.5 : 14;
      if (factoryState.malfunction) {
        factoryState.toast = '⚠️ [공장 이벤트] 팔 부품 컨베이어 스파크! 클릭해 수리!';
        factoryState.toastTimer = 3.0;
      }
    }
    if (!factoryState.malfunction) {
      factoryState.progress += dt * 6.5;
      if (factoryState.progress >= 100) {
        factoryState.progress = 100;
        factoryState.launching = true;
        factoryState.launchY = 0;
        factoryState.toast = '🔥 [공장 이벤트] RTX-9090 거대 메카 100% 완성 — 격납고 발사!!';
        factoryState.toastTimer = 3.5;
      }
    }
  }
  if (factoryState.toastTimer > 0) factoryState.toastTimer -= dt;
}

export function renderRobotFactory(ctx, w, h, time, assets, agent, showHud = true) {
  updateFactory(time);
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Industrial Steel Factory Background
  ctx.fillStyle = '#0D131A';
  ctx.fillRect(0, 0, w, h);
  // Diagonal hazard stripes at top & bottom walls
  for (let x = 0; x < w; x += 18) {
    ctx.fillStyle = (x / 18) % 2 === 0 ? '#FACC15' : '#1E293B';
    ctx.fillRect(x, 38, 9, 4);
  }

  // ── LEFT & RIGHT PART-BY-PART ASSEMBLY CONVEYOR BAYS! ──
  const lines = [
    { y: 58,  title: '🧠 HEAD · AI 코어반',    staff: 'claude',  staffName: '클로드',  col: '#E07850', part: 'head' },
    { y: 120, title: '🦾 ARMS · 플라즈마 팔반',  staff: 'gemini',  staffName: '제미나이', col: '#4F9EFF', part: 'arms' },
    { y: 182, title: '🦿 LEGS · 원자로 다리반',  staff: 'codex',   staffName: '코덱스',  col: '#10B981', part: 'legs' }
  ];

  for (let idx = 0; idx < lines.length; idx++) {
    const ln = lines[idx];
    // Left Assembly Station (x: 10..168)
    ctx.fillStyle = '#141E28';
    ctx.fillRect(10, ln.y, 158, 54);
    ctx.strokeStyle = ln.col;
    ctx.strokeRect(10.5, ln.y + 0.5, 157, 53);

    ctx.fillStyle = ln.col;
    ctx.font = 'bold 6px "Pretendard", sans-serif';
    ctx.fillText(`${ln.title} (${ln.staffName})`, 16, ln.y + 10);

    // Moving Conveyor Belt heading RIGHT toward the Central Mech Dock!
    const beltY = ln.y + 34;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(14, beltY, 154, 14);
    const speed = factoryState.malfunction ? -18 : 34;
    for (let s = 0; s < 10; s++) {
      const sx = 14 + (((s * 18 + time * speed) % 154) + 154) % 154;
      ctx.fillStyle = factoryState.malfunction ? '#EF4444' : '#475569';
      ctx.fillRect(sx, beltY + 2, 7, 10);
    }

    // Moving Robot Parts on Conveyor!
    const partX = 24 + (((time * (factoryState.malfunction ? 0 : 28) + idx * 45) % 120));
    ctx.fillStyle = ln.col;
    if (ln.part === 'head') {
      ctx.fillRect(partX, beltY - 12, 12, 12);
      ctx.fillStyle = '#FEF08A'; ctx.fillRect(partX + 2, beltY - 8, 8, 3); // Glowing robot visor!
    } else if (ln.part === 'arms') {
      ctx.fillRect(partX, beltY - 10, 16, 6);
      ctx.fillStyle = '#94A3B8'; ctx.fillRect(partX + 12, beltY - 12, 6, 10); // Mecha claw
    } else {
      ctx.fillRect(partX, beltY - 14, 7, 14);
      ctx.fillRect(partX + 9, beltY - 14, 7, 14); // Twin legs
    }

    // Assigned Staff Character operating the part station!
    drawMiniSprite(ctx, assets, ln.staff, 44, ln.y + 42, time, 3 + (Math.floor(time * 6) % 2), 2);
    // Welding sparks!
    if (Math.floor(time * 10 + idx) % 2 === 0) {
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(partX + 6, beltY - 14, 3, 3);
      ctx.fillRect(partX + 10, beltY - 18, 2, 2);
    }
  }

  // ── CENTER BAY: GIANT PIXEL RTX MECHA ROBOT ASSEMBLY DOCK (x: 174..304) ──
  ctx.fillStyle = '#090E14';
  ctx.fillRect(174, 44, 130, 198);
  ctx.strokeStyle = factoryState.launching ? '#FACC15' : '#76B900';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(174.5, 44.5, 129, 197);

  // Yellow Gantry Scaffolding Arms
  ctx.fillStyle = '#854D0E';
  ctx.fillRect(182, 54, 6, 178);
  ctx.fillRect(290, 54, 6, 178);

  // Draw Giant Mecha Robot progressively assembled from 0% -> 100%!
  const cx = 239;
  const baseY = 224 - factoryState.launchY;
  const pct = factoryState.progress;

  // Rocket Booster Flames when launching!
  if (factoryState.launching) {
    ctx.fillStyle = '#F97316';
    ctx.fillRect(cx - 20, baseY, 14, 24 + Math.sin(time * 30) * 8);
    ctx.fillRect(cx + 6,  baseY, 14, 24 + Math.cos(time * 30) * 8);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(cx - 17, baseY, 8, 14);
    ctx.fillRect(cx + 9,  baseY, 8, 14);
  }
  // Stage 1 (>= 20%): Giant Titanium Legs
  if (pct >= 20) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 22, baseY - 46, 16, 46);
    ctx.fillRect(cx + 6,  baseY - 46, 16, 46);
    ctx.fillStyle = '#10B981'; // Codex emerald knee joints
    ctx.fillRect(cx - 20, baseY - 26, 12, 6);
    ctx.fillRect(cx + 8,  baseY - 26, 12, 6);
  }
  // Stage 2 (>= 45%): Armored Torso + Glowing Blackwell Green Core Reactor!
  if (pct >= 45) {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(cx - 26, baseY - 96, 52, 52);
    ctx.strokeStyle = '#76B900';
    ctx.strokeRect(cx - 25.5, baseY - 95.5, 51, 51);
    ctx.fillStyle = '#76B900';
    ctx.beginPath(); ctx.arc(cx, baseY - 72, 10 + Math.sin(time * 8) * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ECFCCB';
    ctx.beginPath(); ctx.arc(cx, baseY - 72, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Stage 3 (>= 70%): Twin Heavy Plasma Cannon Arms!
  if (pct >= 70) {
    ctx.fillStyle = '#2563EB'; // Gemini blue armor arms
    ctx.fillRect(cx - 42, baseY - 92, 16, 44);
    ctx.fillRect(cx + 26, baseY - 92, 16, 44);
    ctx.fillStyle = '#60A5FA';
    ctx.fillRect(cx - 40, baseY - 54, 12, 12);
    ctx.fillRect(cx + 28, baseY - 54, 12, 12);
  }
  // Stage 4 (>= 90%): Claude Mecha Head + Glowing Golden Visor & Antenna!
  if (pct >= 90) {
    ctx.fillStyle = '#E07850';
    ctx.fillRect(cx - 14, baseY - 120, 28, 24);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(cx - 10, baseY - 110, 20, 5); // Glowing visor!
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cx - 1, baseY - 130, 2, 10);  // V-fin antenna
  }

  // Assembly Progress Bar at top of dock
  ctx.fillStyle = '#0F172A'; ctx.fillRect(184, 50, 110, 10);
  ctx.fillStyle = factoryState.malfunction ? '#EF4444' : '#76B900';
  ctx.fillRect(185, 51, Math.round((pct / 100) * 108), 8);
  ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 6px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`RTX-MECH #${factoryState.robotsBuilt + 1} · ${Math.round(pct)}%`, 239, 57.5);
  ctx.textAlign = 'left';

  // ── RIGHT BAY: QUALITY CONTROL + HERMES MARINE GUARD + FACTORY BREAKROOM & SMOKING BOOTH (x: 310..438) ──
  // Top Right: Supervisor Jensen & Hermes Marine Quality Inspection Deck
  ctx.fillStyle = '#141E28'; ctx.fillRect(310, 58, 128, 86);
  ctx.strokeStyle = '#76B900'; ctx.strokeRect(310.5, 58.5, 127, 85);
  ctx.fillStyle = '#BEF264'; ctx.font = 'bold 6px "Pretendard", sans-serif';
  ctx.fillText('🛡️ 품질 검수 · 젠슨 & 마린', 316, 68);
  drawMiniSprite(ctx, assets, 'jensen', 348, 128, time, 1, 0);
  drawMiniSprite(ctx, assets, 'hermes', 396, 128, time, 3 + (Math.floor(time * 6) % 2), 0);

  // Bottom Right: Factory Restroom + Outdoor Smoking Booth!
  ctx.fillStyle = '#111824'; ctx.fillRect(310, 152, 128, 84);
  ctx.strokeStyle = '#FDBA74'; ctx.strokeRect(310.5, 152.5, 127, 83);
  ctx.fillStyle = '#FDBA74'; ctx.font = 'bold 6px "Pretendard", sans-serif';
  ctx.fillText('☕ 공장 휴게실 & 🚬 흡연 부스', 316, 162);
  // Vending machine + glowing cigarette smoke
  ctx.fillStyle = '#1E293B'; ctx.fillRect(318, 182, 24, 44);
  ctx.fillStyle = '#38BDF8'; ctx.fillRect(321, 186, 18, 14);
  ctx.fillStyle = '#64748B'; ctx.fillRect(416, 206, 8, 20);
  ctx.fillStyle = '#EF4444'; ctx.fillRect(418, 204, 4, 2);
  // Smoke rings
  const smY = 192 - ((time * 14) % 22);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.5)';
  ctx.fillRect(398 + Math.sin(time * 4) * 3, smY, 4, 4);
  drawMiniSprite(ctx, assets, 'codex', 386, 226, time, 1, 2);

  if (showHud) {
    drawSharedRealmHud(ctx, w, h, '🤖 메카 로봇 공장: 클로드(머리) · 제미나이(팔) · 코덱스(다리) 조립 → 100% 완성 시 로켓 발사!', factoryState.toast, factoryState.toastTimer);
  }
  ctx.restore();
}

function drawSharedRealmHud(ctx, w, h, footerText, toast, toastTimer) {
  // Bottom-left info strip
  ctx.fillStyle = 'rgba(6, 10, 14, 0.9)';
  ctx.fillRect(8, h - 18, 356, 14);
  ctx.strokeStyle = '#76B900';
  ctx.strokeRect(8.5, h - 17.5, 355, 13);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 6px "Pretendard", sans-serif';
  ctx.fillText(footerText.slice(0, 62), 13, h - 8.5);

  // Dedicated HQ Return Button
  const bx = w - 66, by = h - 46, bw = 56, bh = 16;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#76B900';
  ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
  ctx.fillStyle = '#BEF264';
  ctx.font = 'bold 7px "JetBrains Mono", monospace';
  ctx.fillText('🏢 HQ 복귀', bx + 7, by + 11);

  if (toastTimer > 0 && toast) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(w / 2 - 125, 6, 250, 15);
    ctx.strokeStyle = '#FACC15';
    ctx.strokeRect(w / 2 - 125, 6, 250, 15);
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 6.5px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(toast, w / 2, 16);
    ctx.textAlign = 'left';
  }
}
