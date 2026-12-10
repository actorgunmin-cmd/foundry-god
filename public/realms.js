// FOUNDRY GOD — High-Craft Textured Pixel-Art Playable Realms + 3D 9-Slice Brass HUD
// 1) FANTASY ADVENTURER REALM (`fantasy_realm`): Dungeon (brick masonry, flagstones, real torch pools) · Cozy Timber Inn (quilted beds, stone hearth, oak counter w/ Y-sorting) · Moonlit Training Yard
// 2) MECHA ROBOT ASSEMBLY FACTORY (`robot_factory`): Riveted steel bays, I-beams, roller conveyors, multi-stage shaded Pixel Mecha Titan, volumetric spotlights, ZERO flat 2D neon boxes!

import { BRAND_THEMES } from './sprites.js';
import { drawHudPlaque, drawHudChip } from './hud9slice.js';

const FONT_UI = '"Pretendard", "Malgun Gothic", "JetBrains Mono", sans-serif';

// ── Shared Pixel-Craft Helpers (Textured Masonry, Wood Planks, Riveted Steel, Ground Shadows) ──
function drawStoneWall(ctx, x, y, w, h, base, hi, lo, mortar) {
  ctx.fillStyle = mortar;
  ctx.fillRect(x, y, w, h);
  const bw = 18, bh = 9;
  for (let row = 0; row * bh < h; row++) {
    const ry = y + row * bh;
    const off = (row % 2) * 9;
    for (let cx = x - off; cx < x + w; cx += bw) {
      const bx = Math.max(x, cx + 1);
      const bx2 = Math.min(x + w, cx + bw - 1);
      const rw = bx2 - bx;
      const rh = Math.min(bh - 1, y + h - ry - 1);
      if (rw <= 1 || rh <= 1) continue;
      const tone = ((row * 7 + Math.floor(cx / bw) * 13) % 3);
      ctx.fillStyle = tone === 0 ? base : (tone === 1 ? lo : base);
      ctx.fillRect(bx, ry + 1, rw, rh);
      ctx.fillStyle = hi;
      ctx.fillRect(bx, ry + 1, rw, 1);
      ctx.fillRect(bx, ry + 1, 1, rh);
      ctx.fillStyle = lo;
      ctx.fillRect(bx, ry + rh, rw, 1);
    }
  }
}

function drawWoodPlanks(ctx, x, y, w, h, base, grain, seam) {
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  const ph = 7;
  for (let py = y; py < y + h; py += ph) {
    ctx.fillStyle = seam;
    ctx.fillRect(x, py, w, 1);
    ctx.fillStyle = grain;
    ctx.fillRect(x, py + 2, w, 1);
    const joint = x + ((py * 19) % Math.max(16, w - 16)) + 8;
    ctx.fillStyle = seam;
    ctx.fillRect(joint, py, 1, ph);
    ctx.fillStyle = '#8b5e34';
    ctx.fillRect(joint - 2, py + 3, 1, 1);
    ctx.fillRect(joint + 2, py + 3, 1, 1);
  }
}

function drawSteelBay(ctx, x, y, w, h, accentCol) {
  // Beveled dark titanium bulkhead plate with corner rivets & overhead bay seam (ZERO flat neon strokeRect!)
  ctx.fillStyle = '#0c121b';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#151f2d';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  // Subtle panel highlight & recessed shadow
  ctx.fillStyle = '#253449';
  ctx.fillRect(x + 2, y + 2, w - 4, 1);
  ctx.fillRect(x + 2, y + 2, 1, h - 4);
  ctx.fillStyle = '#070b11';
  ctx.fillRect(x + 2, y + h - 3, w - 4, 1);
  ctx.fillRect(x + w - 3, y + 2, 1, h - 4);
  // Top header metal fascia + subtle LED pip
  ctx.fillStyle = '#0e1622';
  ctx.fillRect(x + 3, y + 3, w - 6, 12);
  ctx.fillStyle = accentCol;
  ctx.fillRect(x + 5, y + 6, 2, 6);
  // 4 machined brass corner rivets
  ctx.fillStyle = '#d4a853';
  ctx.fillRect(x + 3, y + 3, 2, 2);
  ctx.fillRect(x + w - 5, y + 3, 2, 2);
  ctx.fillRect(x + 3, y + h - 5, 2, 2);
  ctx.fillRect(x + w - 5, y + h - 5, 2, 2);
}

function drawGroundShadow(ctx, cx, cy, rx = 9, ry = 3) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(Math.round(cx), Math.round(cy + 3), rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMiniSprite(ctx, assets, provider, cx, cy, time, frameCol = 1, row = 0) {
  drawGroundShadow(ctx, cx, cy, 9, 3);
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

// ════════════════════════════════════════════════════════════════
// WORLD A: FANTASY ADVENTURER REALM (던전 · 여관 · 훈련장)
// ════════════════════════════════════════════════════════════════
const fantasyState = {
  lastTime: 0,
  dragonRaid: false,
  raidTimer: 12,
  monsters: [
    { id: 'm1', kind: 'slime',    x: 42,  y: 168, hp: 30, maxHp: 30, flash: 0, phase: 0 },
    { id: 'm2', kind: 'skeleton', x: 88,  y: 206, hp: 45, maxHp: 45, flash: 0, phase: 2.1 },
    { id: 'm3', kind: 'goblin',   x: 122, y: 162, hp: 35, maxHp: 35, flash: 0, phase: 4.0 }
  ],
  dragon: { x: 84, y: 112, hp: 100, maxHp: 100, flash: 0 },
  bolts: [],
  floating: [],
  toast: '',
  toastTimer: 0,
  kills: 0
};

export function interactFantasyRealm(wx, wy) {
  if (wx < 174) {
    fantasyState.bolts.push({ x1: wx, y1: 42, x2: wx, y2: wy, color: '#FACC15', life: 0.35 });
    for (const m of fantasyState.monsters) {
      if (Math.hypot(m.x - wx, m.y - wy) < 48) {
        m.hp -= 18; m.flash = 0.25;
        if (m.hp <= 0) {
          m.hp = m.maxHp; fantasyState.kills++;
          fantasyState.floating.push({ x: m.x, y: m.y - 12, text: '+50 XP 🪙', color: '#FEF08A', life: 1.4 });
        }
      }
    }
    if (fantasyState.dragonRaid) {
      fantasyState.dragon.hp = Math.max(0, fantasyState.dragon.hp - 25);
      fantasyState.dragon.flash = 0.3;
      if (fantasyState.dragon.hp <= 0) {
        fantasyState.dragonRaid = false; fantasyState.dragon.hp = 100; fantasyState.raidTimer = 14;
        fantasyState.toast = '🐉 던전 보스 드래곤 토벌 완료!! 여관 축배 파티! (+200 GP)';
        fantasyState.toastTimer = 3.2;
        return { sound: 'jackpot', gp: 200 };
      }
    }
    fantasyState.toast = `⚔️ 던전 신성 타격! (처치 수: ${fantasyState.kills})`;
    fantasyState.toastTimer = 2.0;
    return { sound: 'smite', gp: 20 };
  } else if (wx < 322) {
    fantasyState.floating.push({ x: 248, y: 152, text: '🍺 전원 HP/MP 100% 회복!', color: '#fde68a', life: 1.8 });
    fantasyState.toast = '🍺 여관 주인이 황금 맥주를 돌렸습니다!';
    fantasyState.toastTimer = 2.4;
    return { sound: 'bless', gp: 20 };
  } else {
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
    if (Math.random() < dt * 1.4) {
      const cols = ['#FB923C', '#60A5FA', '#34D399', '#FACC15'];
      fantasyState.bolts.push({
        x1: 144, y1: 188 + (Math.random() - 0.5) * 28, x2: m.x, y2: m.y,
        color: cols[Math.floor(Math.random() * cols.length)], life: 0.24
      });
      m.hp -= 6; m.flash = 0.12;
      if (m.hp <= 0) {
        m.hp = m.maxHp; fantasyState.kills++;
        fantasyState.floating.push({ x: m.x, y: m.y - 10, text: '+30 XP', color: '#fde68a', life: 1.1 });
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
    fl.y -= dt * 16; fl.life -= dt;
    if (fl.life <= 0) fantasyState.floating.splice(i, 1);
  }
  if (fantasyState.toastTimer > 0) fantasyState.toastTimer -= dt;
}

export function renderFantasyRealm(ctx, w, h, time, assets, agent, showHud = true) {
  updateFantasy(time);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  ctx.imageSmoothingEnabled = false;

  // ── 1. LEFT ZONE: STONE DUNGEON (x: 0..174) ──
  drawStoneWall(ctx, 0, 0, 174, 146, '#221c33', '#312948', '#151122', '#0d0a16');
  // Recessed gothic stone archways
  for (const ax of [34, 114]) {
    ctx.fillStyle = '#0c0914';
    ctx.fillRect(ax, 76, 26, 70);
    ctx.fillRect(ax + 3, 70, 20, 6);
    ctx.fillStyle = '#3b3158';
    ctx.fillRect(ax - 2, 74, 2, 72);
    ctx.fillRect(ax + 26, 74, 2, 72);
  }
  // Textured Dungeon Flagstone Floor + Wall AO Shadow!
  drawStoneWall(ctx, 0, 146, 174, h - 146, '#2b243d', '#3a3152', '#1d172c', '#120e1c');
  const dAo = ctx.createLinearGradient(0, 146, 0, 162);
  dAo.addColorStop(0, 'rgba(0,0,0,0.55)'); dAo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = dAo; ctx.fillRect(0, 146, 174, 16);

  // Wrought-iron wall torches with real warm radial light spill onto stone bricks!
  for (const tx of [22, 86, 150]) {
    const fl = Math.sin(time * 15 + tx) * 1.6;
    const glow = ctx.createRadialGradient(tx + 1, 76, 2, tx + 1, 76, 44);
    glow.addColorStop(0, 'rgba(251, 146, 60, 0.36)');
    glow.addColorStop(0.5, 'rgba(234, 88, 12, 0.14)');
    glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = glow; ctx.fillRect(tx - 44, 32, 88, 88);
    ctx.fillStyle = '#334155'; ctx.fillRect(tx - 1, 80, 5, 3);
    ctx.fillStyle = '#78350F'; ctx.fillRect(tx, 77, 3, 12);
    ctx.fillStyle = '#ea580c'; ctx.fillRect(tx - 2, 69 + fl * 0.4, 7, 9);
    ctx.fillStyle = '#facc15'; ctx.fillRect(tx - 1, 71 + fl * 0.3, 5, 6);
    ctx.fillStyle = '#fef9c3'; ctx.fillRect(tx, 73, 3, 3);
  }

  // Shaded Pixel Monsters with Ground Contact Shadows!
  for (const m of fantasyState.monsters) {
    const mx = Math.round(m.x + Math.sin(m.phase) * 5);
    const my = Math.round(m.y + Math.abs(Math.cos(m.phase * 1.4)) * -4);
    drawGroundShadow(ctx, mx, m.y + 3, 8, 2.5);
    if (m.kind === 'slime') {
      ctx.fillStyle = m.flash > 0 ? '#FFFFFF' : '#15803d';
      ctx.fillRect(mx - 8, my - 6, 16, 10); ctx.fillRect(mx - 6, my - 9, 12, 3);
      ctx.fillStyle = m.flash > 0 ? '#FFFFFF' : '#22c55e';
      ctx.fillRect(mx - 7, my - 6, 14, 7); ctx.fillRect(mx - 5, my - 8, 10, 3);
      ctx.fillStyle = '#86efac'; ctx.fillRect(mx - 4, my - 7, 4, 2); // glossy highlight
      ctx.fillStyle = '#090d16'; ctx.fillRect(mx - 4, my - 3, 2, 2); ctx.fillRect(mx + 2, my - 3, 2, 2);
    } else if (m.kind === 'skeleton') {
      ctx.fillStyle = m.flash > 0 ? '#FFFFFF' : '#94a3b8';
      ctx.fillRect(mx - 5, my - 15, 10, 8);
      ctx.fillStyle = m.flash > 0 ? '#FFFFFF' : '#f1f5f9';
      ctx.fillRect(mx - 4, my - 14, 8, 6);
      ctx.fillRect(mx - 3, my - 6, 6, 2); ctx.fillRect(mx - 3, my - 3, 6, 2); ctx.fillRect(mx - 1, my - 7, 2, 10);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(mx - 3, my - 12, 2, 2); ctx.fillRect(mx + 1, my - 12, 2, 2);
    } else {
      ctx.fillStyle = m.flash > 0 ? '#FFFFFF' : '#3f6212';
      ctx.fillRect(mx - 6, my - 13, 12, 12);
      ctx.fillStyle = m.flash > 0 ? '#FFFFFF' : '#65a30d';
      ctx.fillRect(mx - 5, my - 12, 10, 8);
      ctx.fillStyle = '#92400e'; ctx.fillRect(mx - 6, my - 5, 12, 4); // leather tunic
      ctx.fillStyle = '#facc15'; ctx.fillRect(mx - 3, my - 10, 2, 2); ctx.fillRect(mx + 1, my - 10, 2, 2);
    }
    ctx.fillStyle = '#090d16'; ctx.fillRect(mx - 9, my - 20, 18, 3);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(mx - 9, my - 20, Math.max(1, Math.round((m.hp / m.maxHp) * 18)), 3);
  }

  if (fantasyState.dragonRaid) {
    const dx = Math.round(fantasyState.dragon.x + Math.sin(time * 2.5) * 14);
    const dy = Math.round(fantasyState.dragon.y + Math.cos(time * 3.2) * 6);
    const wing = Math.sin(time * 12) * 10;
    ctx.fillStyle = fantasyState.dragon.flash > 0 ? '#FFFFFF' : '#991b1b';
    ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx - 28, dy - 18 + wing); ctx.lineTo(dx - 8, dy + 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + 28, dy - 18 + wing); ctx.lineTo(dx + 8, dy + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#dc2626'; ctx.fillRect(dx - 14, dy - 8, 28, 16);
    ctx.fillStyle = '#fca5a5'; ctx.fillRect(dx - 12, dy - 6, 24, 3);
    ctx.fillStyle = '#facc15'; ctx.fillRect(dx - 6, dy - 4, 3, 3); ctx.fillRect(dx + 3, dy - 4, 3, 3);
    ctx.fillStyle = '#090d16'; ctx.fillRect(dx - 24, dy - 18, 48, 5);
    ctx.fillStyle = '#f97316'; ctx.fillRect(dx - 23, dy - 17, Math.round((fantasyState.dragon.hp / 100) * 46), 3);
  }

  drawMiniSprite(ctx, assets, 'claude', 148, 180, time, 3 + (Math.floor(time * 5) % 2), 0);
  drawMiniSprite(ctx, assets, 'hermes', 150, 218, time, 3 + (Math.floor(time * 7) % 2), 0);

  for (const b of fantasyState.bolts) {
    ctx.strokeStyle = b.color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
  }

  // ── 2. CENTER ZONE: TIMBER ADVENTURER INN & TAVERN (x: 174..322) ──
  // 2F Timber Bedroom Wall & Wood Plank Floor
  drawWoodPlanks(ctx, 174, 0, 148, 126, '#3a2215', '#492c1b', '#22130b');
  // Starry Inn Window between beds
  ctx.fillStyle = '#1b110a'; ctx.fillRect(236, 62, 24, 24);
  ctx.fillStyle = '#0f1c38'; ctx.fillRect(238, 64, 20, 20);
  ctx.fillStyle = '#fef08a'; ctx.fillRect(249, 68, 4, 4); ctx.fillRect(241, 71, 1, 1);
  ctx.fillStyle = '#5c3822'; ctx.fillRect(247, 64, 2, 20); ctx.fillRect(238, 73, 20, 2);

  // 2F Floor Strip & Support Beam
  drawWoodPlanks(ctx, 174, 108, 148, 18, '#54341f', '#664026', '#2a180d');
  ctx.fillStyle = '#1a0f08'; ctx.fillRect(174, 124, 148, 6);
  ctx.fillStyle = '#d4a853'; ctx.fillRect(174, 124, 148, 1);

  // 2F Sculpted Wooden Beds w/ Headboards, Quilted Blankets, Pillows & Floor Shadows!
  for (let b = 0; b < 2; b++) {
    const bx = 186 + b * 66;
    drawGroundShadow(ctx, bx + 22, 114, 22, 3);
    ctx.fillStyle = '#4a2511'; ctx.fillRect(bx, 90, 4, 24); ctx.fillRect(bx + 42, 98, 3, 16); // wooden headboard/footboard
    ctx.fillStyle = '#78350f'; ctx.fillRect(bx + 2, 102, 41, 11);
    ctx.fillStyle = '#fef3c7'; ctx.fillRect(bx + 4, 98, 11, 7); ctx.fillStyle = '#e2e8f0'; ctx.fillRect(bx + 5, 103, 9, 2); // pillow
    ctx.fillStyle = b === 0 ? '#b91c1c' : '#1d4ed8'; ctx.fillRect(bx + 14, 98, 29, 13);
    ctx.fillStyle = b === 0 ? '#ef4444' : '#3b82f6'; ctx.fillRect(bx + 14, 98, 29, 4); // quilt fold highlight
    ctx.fillStyle = '#d4a853'; ctx.fillRect(bx + 14, 103, 29, 1); // gold trim
    ctx.fillStyle = '#93c5fd'; ctx.font = `bold 6.5px ${FONT_UI}`;
    ctx.fillText('Zzz', bx + 18, 92 - Math.sin(time * 3 + b) * 3);
  }

  // 1F Cozy Tavern Wall & Hardwood Floor
  drawWoodPlanks(ctx, 174, 130, 148, 56, '#402517', '#4e2f1d', '#24140b');
  drawWoodPlanks(ctx, 174, 186, 148, h - 186, '#5c3923', '#6e452b', '#2e1b0f');
  // Stone Hearth Fireplace w/ Glowing Embers & Warm Light Spill!
  drawStoneWall(ctx, 182, 144, 34, 42, '#52525b', '#71717a', '#3f3f46', '#27272a');
  ctx.fillStyle = '#18181b'; ctx.fillRect(189, 162, 20, 24);
  const fFlicker = Math.sin(time * 14) * 1.5;
  const fGlow = ctx.createRadialGradient(199, 174, 3, 199, 174, 42);
  fGlow.addColorStop(0, 'rgba(251, 146, 60, 0.42)'); fGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = fGlow; ctx.fillRect(157, 132, 84, 84);
  ctx.fillStyle = '#ea580c'; ctx.fillRect(192, 170 + fFlicker * 0.4, 14, 14);
  ctx.fillStyle = '#facc15'; ctx.fillRect(195, 173, 8, 10);
  ctx.fillStyle = '#fef9c3'; ctx.fillRect(197, 177, 4, 5);

  // PROPER Y-DEPTH SORTING: Innkeeper Jensen BEHIND the Oak Bar Counter -> Counter -> Gemini IN FRONT!
  drawMiniSprite(ctx, assets, 'jensen', 268, 176, time, 1, 0);
  // Sculpted Oak Tavern Bar Counter w/ Wood Panels, Brass Footrail & Foaming Ale Mugs!
  drawGroundShadow(ctx, 268, 194, 44, 4);
  ctx.fillStyle = '#451a03'; ctx.fillRect(224, 174, 88, 22);
  ctx.fillStyle = '#78350f'; ctx.fillRect(226, 176, 84, 18);
  ctx.fillStyle = '#b45309'; ctx.fillRect(223, 172, 90, 5); // polished oak bartop
  ctx.fillStyle = '#d4a853'; ctx.fillRect(226, 192, 84, 2); // brass footrail
  for (let m = 0; m < 3; m++) {
    ctx.fillStyle = '#d97706'; ctx.fillRect(236 + m * 24, 167, 5, 6);
    ctx.fillStyle = '#fef08a'; ctx.fillRect(237 + m * 24, 168, 3, 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(236 + m * 24, 165, 5, 2);
  }
  drawMiniSprite(ctx, assets, 'gemini', 250, 222, time, 1, 1);

  // ── 3. RIGHT ZONE: MOONLIT HERO TRAINING GROUNDS (x: 322..448) ──
  const gSky = ctx.createLinearGradient(322, 0, 322, 150);
  gSky.addColorStop(0, '#0a162b'); gSky.addColorStop(1, '#1a3154');
  ctx.fillStyle = gSky; ctx.fillRect(322, 0, w - 322, 150);
  // Crescent moon & pine tree silhouettes
  ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.arc(412, 74, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#122442'; ctx.beginPath(); ctx.arc(416, 71, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#102230';
  for (let tx = 326; tx < 444; tx += 18) {
    ctx.beginPath(); ctx.moveTo(tx, 150); ctx.lineTo(tx + 9, 122 - (tx % 12)); ctx.lineTo(tx + 18, 150); ctx.closePath(); ctx.fill();
  }
  // Textured Grass Yard + Beveled Dirt Sparring Ring
  ctx.fillStyle = '#1e3a24'; ctx.fillRect(322, 150, w - 322, h - 150);
  ctx.fillStyle = '#274c2e';
  for (let gy = 154; gy < h - 8; gy += 8) {
    for (let gx = 326 + (gy % 16); gx < 442; gx += 16) ctx.fillRect(gx, gy, 5, 2);
  }
  ctx.fillStyle = '#3f2e1d'; ctx.fillRect(334, 170, 102, 62);
  ctx.fillStyle = '#523c26'; ctx.fillRect(336, 172, 98, 58);

  // Detailed Wooden Training Dummies w/ Straw Padding & Cast Shadows
  for (const dx of [356, 412]) {
    drawGroundShadow(ctx, dx + 1, 186, 8, 3);
    ctx.fillStyle = '#451a03'; ctx.fillRect(dx, 162, 3, 24);
    ctx.fillStyle = '#92400e'; ctx.fillRect(dx - 8, 168, 19, 3);
    ctx.fillStyle = '#b45309'; ctx.fillRect(dx - 5, 160, 13, 14);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(dx - 4, 161, 10, 11);
    ctx.fillStyle = '#78350f'; ctx.fillRect(dx - 5, 166, 13, 2); // rope belt
    if (Math.floor(time * 4 + dx) % 3 === 0) {
      ctx.fillStyle = '#fef08a'; ctx.fillRect(dx - 6, 155, 3, 3);
    }
  }
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(384, 214, 22, 8, 0, 0, Math.PI * 2); ctx.stroke();
  drawMiniSprite(ctx, assets, 'codex', 384, 212, time, 3 + (Math.floor(time * 6) % 2), 2);

  // Carved Stone Zone Divider Pillars (instead of plain black lines!)
  ctx.fillStyle = '#0c1018'; ctx.fillRect(172, 0, 5, h); ctx.fillRect(320, 0, 5, h);
  ctx.fillStyle = '#d4a853'; ctx.fillRect(174, 0, 1, h); ctx.fillRect(322, 0, 1, h);

  // Sculpted 3D 9-Slice Antique-Brass Zone Headers (ZERO flat colored strokeRect!)
  const drawZonePlaque = (x, bw, label) => {
    drawHudPlaque(ctx, x, 38, bw, 16, { corner: 4 });
    ctx.fillStyle = '#fef3c7'; ctx.font = `700 6px ${FONT_UI}`;
    ctx.fillText(label, x + 7, 48.5);
  };
  drawZonePlaque(8,   158, fantasyState.dragonRaid ? '🐉 던전 · 보스 각성!' : '🗡️ 몬스터 던전 (클릭 공격)');
  drawZonePlaque(182, 132, '🍺 모험가 여관 · 2F 침대');
  drawZonePlaque(330, 110, '🎯 용사 훈련장');

  for (const fl of fantasyState.floating) {
    ctx.fillStyle = fl.color; ctx.font = `bold 7px ${FONT_UI}`; ctx.textAlign = 'center';
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.textAlign = 'left';

  if (showHud) {
    drawSharedRealmHud(ctx, w, h, '🏰 판타지 왕국: 던전 사냥(작업) · 여관 회복(휴식) · 훈련장(추론) — 구역 클릭 인터랙션', fantasyState.toast, fantasyState.toastTimer);
  }
  ctx.restore();
}

// ════════════════════════════════════════════════════════════════
// WORLD B: MECHA ROBOT ASSEMBLY FACTORY (고밀도 강철 격납고 · 메카 조립)
// ════════════════════════════════════════════════════════════════
const factoryState = {
  lastTime: 0, progress: 42, robotsBuilt: 3, launching: false, launchY: 0,
  malfunction: false, malTimer: 15, toast: '', toastTimer: 0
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
      factoryState.launching = false; factoryState.launchY = 0; factoryState.progress = 12; factoryState.robotsBuilt++;
      factoryState.toast = `🚀 MECHA #${factoryState.robotsBuilt} 출격 완료! 다음 기체 조립 개시!`;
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
        factoryState.progress = 100; factoryState.launching = true; factoryState.launchY = 0;
        factoryState.toast = '🔥 [공장 이벤트] TITAN MECHA 100% 완성 — 격납고 발사!!';
        factoryState.toastTimer = 3.5;
      }
    }
  }
  if (factoryState.toastTimer > 0) factoryState.toastTimer -= dt;
}

export function renderRobotFactory(ctx, w, h, time, assets, agent, showHud = true) {
  updateFactory(time);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  ctx.imageSmoothingEnabled = false;

  // Riveted Brushed-Steel Hangar Deck + Industrial Grid Texture!
  ctx.fillStyle = '#090e16';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#0f1724';
  for (let y = 36; y < h; y += 16) {
    for (let x = 0; x < w; x += 24) {
      ctx.fillRect(x + 1, y + 1, 22, 14);
    }
  }
  // Overhead Steel Gantry Beam with Brushed Brass Caution Chevrons
  ctx.fillStyle = '#182232'; ctx.fillRect(0, 34, w, 9);
  for (let x = 0; x < w; x += 16) {
    ctx.fillStyle = (x / 16) % 2 === 0 ? '#d4a853' : '#111827';
    ctx.fillRect(x, 36, 8, 4);
  }

  // ── LEFT ASSEMBLY BAYS (Riveted Steel Bulkheads — Clamped Conveyors, ZERO overflow!) ──
  const lines = [
    { y: 50,  title: '🧠 HEAD · AI 코어반',    staff: 'claude', staffName: '클로드',  col: '#e07850', part: 'head' },
    { y: 112, title: '🦾 ARMS · 플라즈마 팔반', staff: 'gemini', staffName: '제미나이', col: '#4f9eff', part: 'arms' },
    { y: 174, title: '🦿 LEGS · 원자로 다리반', staff: 'codex',  staffName: '코덱스',  col: '#10b981', part: 'legs' }
  ];

  for (let idx = 0; idx < lines.length; idx++) {
    const ln = lines[idx];
    drawSteelBay(ctx, 8, ln.y, 160, 56, ln.col);
    ctx.fillStyle = '#e2e8f0'; ctx.font = `700 6px ${FONT_UI}`;
    ctx.fillText(`${ln.title} (${ln.staffName})`, 19, ln.y + 11);

    // Strictly Clamped Roller Conveyor Track inside bay (x: 14..162)!
    const beltY = ln.y + 36;
    ctx.save();
    ctx.beginPath(); ctx.rect(14, beltY - 18, 148, 32); ctx.clip();
    ctx.fillStyle = '#0b1018'; ctx.fillRect(14, beltY, 148, 12);
    ctx.fillStyle = '#334155'; ctx.fillRect(14, beltY, 148, 1); ctx.fillRect(14, beltY + 11, 148, 1);
    const speed = factoryState.malfunction ? -16 : 30;
    for (let s = 0; s < 10; s++) {
      const sx = 14 + (((s * 16 + time * speed) % 148) + 148) % 148;
      ctx.fillStyle = factoryState.malfunction ? '#ef4444' : '#475569';
      ctx.fillRect(sx, beltY + 2, 6, 8);
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(sx, beltY + 2, 2, 8);
    }
    // Moving Shaded Robot Part strictly to the RIGHT of the operator (x: 64..150, NEVER overlapping character!)
    const partX = 66 + (((time * (factoryState.malfunction ? 0 : 24) + idx * 34) % 82));
    if (ln.part === 'head') {
      ctx.fillStyle = '#9a3412'; ctx.fillRect(partX, beltY - 12, 13, 12);
      ctx.fillStyle = ln.col;    ctx.fillRect(partX + 1, beltY - 11, 11, 9);
      ctx.fillStyle = '#fef08a'; ctx.fillRect(partX + 3, beltY - 8, 7, 3);
    } else if (ln.part === 'arms') {
      ctx.fillStyle = '#1e3a8a'; ctx.fillRect(partX, beltY - 10, 16, 7);
      ctx.fillStyle = ln.col;    ctx.fillRect(partX + 1, beltY - 9, 14, 4);
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(partX + 13, beltY - 12, 5, 10);
    } else {
      ctx.fillStyle = '#065f46'; ctx.fillRect(partX, beltY - 14, 7, 14); ctx.fillRect(partX + 9, beltY - 14, 7, 14);
      ctx.fillStyle = ln.col;    ctx.fillRect(partX + 1, beltY - 12, 5, 5); ctx.fillRect(partX + 10, beltY - 12, 5, 5);
    }
    if (Math.floor(time * 10 + idx) % 2 === 0) {
      ctx.fillStyle = '#fef08a'; ctx.fillRect(partX + 6, beltY - 15, 2, 2); ctx.fillRect(partX + 10, beltY - 18, 2, 2);
    }
    ctx.restore();

    drawMiniSprite(ctx, assets, ln.staff, 38, ln.y + 44, time, 3 + (Math.floor(time * 6) % 2), 2);
  }

  // ── CENTER BAY: SCULPTED PIXEL TITAN MECHA HANGAR DOCK (x: 174..304) ──
  drawSteelBay(ctx, 174, 46, 130, 192, '#d4a853');
  // Volumetric Overhead Hangar Spotlight Cone!
  const spot = ctx.createLinearGradient(239, 54, 239, 230);
  spot.addColorStop(0, 'rgba(212, 168, 83, 0.16)'); spot.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
  ctx.fillStyle = spot;
  ctx.beginPath(); ctx.moveTo(205, 54); ctx.lineTo(273, 54); ctx.lineTo(298, 232); ctx.lineTo(180, 232); ctx.closePath(); ctx.fill();

  // Gantry Truss Scaffolding Columns
  ctx.fillStyle = '#78350f'; ctx.fillRect(181, 64, 5, 168); ctx.fillRect(292, 64, 5, 168);
  ctx.fillStyle = '#d4a853';
  for (let ty = 68; ty < 228; ty += 14) {
    ctx.fillRect(181, ty, 5, 2); ctx.fillRect(292, ty, 5, 2);
  }

  // Multi-Layered Shaded Pixel Mecha Titan (0% -> 100% Assembly!)
  const cx = 239, baseY = 224 - factoryState.launchY, pct = factoryState.progress;
  ctx.save();
  ctx.beginPath(); ctx.rect(177, 62, 124, 172); ctx.clip();
  if (factoryState.launching) {
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(cx - 20, baseY, 14, 24 + Math.sin(time * 30) * 8);
    ctx.fillRect(cx + 6,  baseY, 14, 24 + Math.cos(time * 30) * 8);
    ctx.fillStyle = '#fef08a'; ctx.fillRect(cx - 17, baseY, 8, 14); ctx.fillRect(cx + 9, baseY, 8, 14);
  }
  if (pct >= 20) {
    // Shaded Armored Mecha Legs & Boots
    for (const sgn of [-1, 1]) {
      const lx = sgn < 0 ? cx - 23 : cx + 7;
      ctx.fillStyle = '#1e293b'; ctx.fillRect(lx, baseY - 48, 16, 48);
      ctx.fillStyle = '#475569'; ctx.fillRect(lx + 1, baseY - 46, 12, 42);
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(lx + 2, baseY - 46, 3, 38); // specular metallic edge
      ctx.fillStyle = '#10b981'; ctx.fillRect(lx + 2, baseY - 27, 12, 6); // emerald knee hydraulic
      ctx.fillStyle = '#0f172a'; ctx.fillRect(lx - 2, baseY - 7, 20, 7);  // heavy foot clamp
    }
  }
  if (pct >= 45) {
    // Sculpted Armored Mecha Chest w/ Chamfered Shoulder Plates & Glowing Reactor Core!
    ctx.fillStyle = '#1e293b'; ctx.fillRect(cx - 28, baseY - 98, 56, 52);
    ctx.fillStyle = '#334155'; ctx.fillRect(cx - 25, baseY - 95, 50, 44);
    ctx.fillStyle = '#64748b'; ctx.fillRect(cx - 25, baseY - 95, 50, 4);  // top chest bevel highlight
    ctx.fillStyle = '#d4a853'; ctx.fillRect(cx - 26, baseY - 54, 52, 3);  // waist brass belt
    // Glowing Arc Reactor Core
    const rGlow = ctx.createRadialGradient(cx, baseY - 73, 2, cx, baseY - 73, 18);
    rGlow.addColorStop(0, 'rgba(56, 189, 248, 0.85)'); rGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = rGlow; ctx.fillRect(cx - 18, baseY - 91, 36, 36);
    ctx.fillStyle = '#0c4a6e'; ctx.beginPath(); ctx.arc(cx, baseY - 73, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cx, baseY - 73, 8 + Math.sin(time * 7) * 1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(cx, baseY - 73, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  if (pct >= 70) {
    // Articulated Heavy Pauldrons + Dual Plasma Cannon Arms!
    for (const sgn of [-1, 1]) {
      const ax = sgn < 0 ? cx - 44 : cx + 28;
      ctx.fillStyle = '#1e3a8a'; ctx.fillRect(ax - 2, baseY - 96, 18, 16); // pauldron
      ctx.fillStyle = '#3b82f6'; ctx.fillRect(ax, baseY - 94, 14, 10);
      ctx.fillStyle = '#334155'; ctx.fillRect(ax + 1, baseY - 80, 14, 34); // forearm
      ctx.fillStyle = '#60a5fa'; ctx.fillRect(ax + 2, baseY - 54, 12, 10); // plasma nozzle
      ctx.fillStyle = '#e0f2fe'; ctx.fillRect(ax + 5, baseY - 51, 6, 4);
    }
  }
  if (pct >= 90) {
    // Sculpted Mecha Helm + Glowing Golden V-Fin & Visor!
    ctx.fillStyle = '#9a3412'; ctx.fillRect(cx - 15, baseY - 122, 30, 24);
    ctx.fillStyle = '#e07850'; ctx.fillRect(cx - 13, baseY - 120, 26, 19);
    ctx.fillStyle = '#fdba74'; ctx.fillRect(cx - 12, baseY - 120, 24, 3);
    ctx.fillStyle = '#090d16'; ctx.fillRect(cx - 11, baseY - 112, 22, 7);
    ctx.fillStyle = '#fef08a'; ctx.fillRect(cx - 9, baseY - 110, 18, 3);
    ctx.fillStyle = '#facc15'; ctx.fillRect(cx - 1, baseY - 132, 2, 12);
    ctx.fillRect(cx - 10, baseY - 126, 9, 2); ctx.fillRect(cx + 1, baseY - 126, 9, 2);
  }
  ctx.restore();

  // Machined Brass Progress Bar at Top of Center Dock (ZERO neon green!)
  ctx.fillStyle = '#090d16'; ctx.fillRect(184, 50, 110, 10);
  ctx.fillStyle = factoryState.malfunction ? '#ef4444' : '#d4a853';
  ctx.fillRect(185, 51, Math.round((pct / 100) * 108), 8);
  ctx.fillStyle = '#fef9c3'; ctx.font = `800 5.8px ${FONT_UI}`; ctx.textAlign = 'center';
  ctx.fillText(`TITAN MECHA #${factoryState.robotsBuilt + 1} · ${Math.round(pct)}%`, 239, 57.5);
  ctx.textAlign = 'left';

  // ── RIGHT BAYS: QUALITY INSPECTION & BREAKROOM (Riveted Steel Plates — ZERO button overlap!) ──
  drawSteelBay(ctx, 310, 50, 130, 86, '#d4a853');
  ctx.fillStyle = '#fde68a'; ctx.font = `700 6px ${FONT_UI}`;
  ctx.fillText('🛡️ 품질 검수 · 젠슨 & 마린', 321, 61);
  drawMiniSprite(ctx, assets, 'jensen', 350, 126, time, 1, 0);
  drawMiniSprite(ctx, assets, 'hermes', 400, 126, time, 3 + (Math.floor(time * 6) % 2), 0);

  drawSteelBay(ctx, 310, 144, 130, 94, '#fb923c');
  ctx.fillStyle = '#fed7aa'; ctx.font = `700 6px ${FONT_UI}`;
  ctx.fillText('☕ 공장 휴게실 & 🚬 흡연 부스', 321, 155);
  // Detailed pixel vending machine & smoke pedestal
  ctx.fillStyle = '#1e293b'; ctx.fillRect(318, 176, 26, 48);
  ctx.fillStyle = '#38bdf8'; ctx.fillRect(321, 180, 20, 16);
  ctx.fillStyle = '#e0f2fe'; ctx.fillRect(323, 182, 5, 5); ctx.fillRect(331, 182, 5, 5);
  ctx.fillStyle = '#090d16'; ctx.fillRect(321, 208, 20, 10);
  ctx.fillStyle = '#64748b'; ctx.fillRect(418, 202, 8, 22);
  ctx.fillStyle = '#ef4444'; ctx.fillRect(420, 200, 4, 2);
  const smY = 188 - ((time * 14) % 22);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.5)';
  ctx.fillRect(398 + Math.sin(time * 4) * 3, smY, 4, 4);
  drawMiniSprite(ctx, assets, 'codex', 384, 226, time, 1, 2);

  if (showHud) {
    drawSharedRealmHud(ctx, w, h, '🤖 메카 로봇 공장: 클로드(머리) · 제미나이(팔) · 코덱스(다리) 조립 → 100% 완성 시 출격', factoryState.toast, factoryState.toastTimer);
  }
  ctx.restore();
}

function drawSharedRealmHud(ctx, w, h, footerText, toast, toastTimer) {
  // Sculpted 3D 9-Slice Antique-Brass Footer Bar + Safe-Zone HQ Return Chip (NEVER overlaps characters!)
  drawHudPlaque(ctx, 6, h - 22, w - 76, 17, { corner: 5 });
  ctx.fillStyle = '#e2e8f0'; ctx.font = `600 6px ${FONT_UI}`;
  ctx.fillText(footerText.slice(0, 62), 14, h - 11.5);

  drawHudChip(ctx, w - 66, h - 22, 60, 17, '🏢 HQ 복귀', { corner: 5, textColor: '#fef3c7', fontSize: 6.4 });

  if (toastTimer > 0 && toast) {
    drawHudPlaque(ctx, w / 2 - 128, 6, 256, 17, { corner: 5 });
    ctx.fillStyle = '#fef3c7'; ctx.font = `700 6.5px ${FONT_UI}`; ctx.textAlign = 'center';
    ctx.fillText(toast, w / 2, 17);
    ctx.textAlign = 'left';
  }
}
