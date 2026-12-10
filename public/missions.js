// Steam-Grade 60fps Multi-World Cinematic Mission Renderer
// Renders 5 rich dedicated mission scenes starring your actual Claude / Gemini / Codex pixel agent:
// 1) skill_3d     — Real 3D wireframe Skill Forge & rotating 3D crystals
// 2) first_person — 1st-Person RTX Visor Neural Tunnel Dive
// 3) space        — Orbital Starship Space Exploration & Satellite Scan
// 4) tesla        — Tesla Cybertruck Silicon Valley Night Highway Run
// 5) github       — GitHub Orbital Commit Dock, CI/CD Gates & Octocat Shuttle (with GitCat!)

import { BRAND_THEMES, drawBrandEmblem } from './sprites.js';
import { renderTowerCutaway, interactTowerScene } from './tower.js';
import { renderFantasyRealm, interactFantasyRealm, renderRobotFactory, interactRobotFactory } from './realms.js';

export const MISSION_META = {
  hq:            { key: 'hq',            icon: '🏢', label: 'NVIDIA HQ',       sub: 'GPU 파운드리 & 젠슨 황' },
  tower:         { key: 'tower',         icon: '🏬', label: '3층 AI 타워',     sub: '3F클로드·2F코덱스·1F지피티 / 작업실·휴게실·화장실·흡연장' },
  fantasy_realm: { key: 'fantasy_realm', icon: '🏰', label: '판타지 왕국',     sub: '몬스터 던전 · 모험가 여관 · 용사 훈련장' },
  robot_factory: { key: 'robot_factory', icon: '🤖', label: '메카 로봇 공장',  sub: '클로드(머리)·제미나이(팔)·코덱스(다리) 조립 발사!' },
  vfx_roto:     { key: 'vfx_roto',     icon: '🎬', label: 'VFX 로토 스테이지', sub: '쇼헤이·에펙 키잉 & 국소 패치' },
  paper_hill:   { key: 'paper_hill',   icon: '🌸', label: '종이꽃 언덕',      sub: '꼭대기마을·연필마을 색감 보정' },
  audio_studio: { key: 'audio_studio', icon: '🎧', label: 'CR77 사운드 부스', sub: '마이크·오디오 EQ 마스터링' },
  seoul_noir:   { key: 'seoul_noir',   icon: '🕵️', label: '서울 느와르',      sub: '비 내리는 서울 추리 거리' },
  skill_3d:     { key: 'skill_3d',     icon: '🧊', label: '3D 스킬 포지',     sub: 'AI→3D 메쉬 & 스킬 홀로그램' },
  first_person: { key: 'first_person', icon: '👁️', label: '1인칭 다이브',     sub: '1인칭 RTX 뉴럴 바이저' },
  space:        { key: 'space',        icon: '🚀', label: '우주 탐사선',      sub: '궤도 웹 리서치 & 스카이 배틀' },
  tesla:         { key: 'tesla',         icon: '🚗', label: '테슬라 출격',      sub: '사이버트럭 고속도로 빌드 질주' },
  github:        { key: 'github',        icon: '🐙', label: '깃허브 도크',      sub: '커밋 화물선 & CI/CD 발사대' },
  bug_arena:     { key: 'bug_arena',     icon: '👾', label: '버그 보스 투기장', sub: '쌍두풍뎅이 보스 & 헤르메스 마린 결전' },
  memory_vault:  { key: 'memory_vault',  icon: '💎', label: '기억 수정금고',    sub: '컴팩션 3D 8면체 메모리 결정 수면' },
  higgs_cinema:  { key: 'higgs_cinema',  icon: '🎥', label: '힉스필드 극장',    sub: '심야 영사기 시사회관 & 팝콘 폭죽' },
  tool_armory:   { key: 'tool_armory',   icon: '📦', label: 'MCP·스킬 무기고',  sub: '컨베이어 도구 대여소 & 종이학 공방' },
  night_roof:    { key: 'night_roof',    icon: '🏕️', label: '옥상 모닥불',      sub: 'GPU 방열판 철야 캠프 & 서울 야경' },
  magic_academy: { key: 'magic_academy', icon: '🪄', label: '마법 학원',        sub: '부유 촛불·빗자루 스니치 추격전' },
  four_dgs:      { key: 'four_dgs',      icon: '✨', label: '4DGS 스플랫 랩',    sub: '4D 가우시안 스플래팅 볼류메트릭 홀로그램' },
  seaside_hill:  { key: 'seaside_hill',  icon: '🌊', label: '꼭대기 마을 (G)',   sub: '바다가 보이는 꼭대기 마을 · G01 색감 측정' },
  pencil_village:{ key: 'pencil_village',icon: '✏️', label: '연필 마을 (H)',     sub: '연필 스케치 마을 · H01 질감·채도 보정' },
  tone_grading:  { key: 'tone_grading',  icon: '🎨', label: 'G·H 톤 그레이딩실', sub: '인물·배경 톤 매칭 · 레이어 눈 OFF & 전후 비교' },
  python_forge:  { key: 'python_forge',  icon: '🐍', label: '파이썬 스크립트 랩', sub: 'Python 실시간 코드 실행 · 텐서 파이프라인 & 디버그' }
};

// Interactive world state (so clicking inside any world produces fun reactions!)
const missionInteract = {
  bossHp: 100,
  bossFlash: 0,
  vaultAngle: 0,
  cinemaReel: 0,
  popcornTimer: 0,
  campMarshmallows: 0,
  magicSparks: [],
  dgsPreset: 0,
  seasideSunset: false,
  pencilStrokes: [],
  gradingWipe: 0.54,
  gradingOldEye: false,
  clickPulse: 0,
  clickX: 224,
  clickY: 136,
  lastToast: '',
  lastToastTimer: 0
};

export function interactMissionScene(missionKey, wx, wy) {
  if (missionKey === 'tower') return interactTowerScene(wx, wy);
  if (missionKey === 'fantasy_realm') return interactFantasyRealm(wx, wy);
  if (missionKey === 'robot_factory') return interactRobotFactory(wx, wy);
  missionInteract.clickX = wx;
  missionInteract.clickY = wy;
  missionInteract.clickPulse = 1.0;

  if (missionKey === 'bug_arena') {
    missionInteract.bossHp = missionInteract.bossHp <= 18 ? 100 : missionInteract.bossHp - 18;
    missionInteract.bossFlash = 0.3;
    missionInteract.lastToast = missionInteract.bossHp === 100 ? '🏆 보스 격파! 웨이브 리셋!' : `⚔️ 보스 치명타! HP ${missionInteract.bossHp}%`;
    missionInteract.lastToastTimer = 2.4;
    return { sound: 'gauss', gp: 25 };
  }
  if (missionKey === 'memory_vault') {
    missionInteract.vaultAngle += 0.9;
    missionInteract.lastToast = '💎 3D 메모리 결정 회전 + 기억 재생!';
    missionInteract.lastToastTimer = 2.2;
    return { sound: 'magic', gp: 15 };
  }
  if (missionKey === 'higgs_cinema') {
    missionInteract.cinemaReel = (missionInteract.cinemaReel + 1) % 4;
    missionInteract.popcornTimer = 2.5;
    missionInteract.lastToast = `🍿 시사회 릴 #${missionInteract.cinemaReel + 1} 전환!`;
    missionInteract.lastToastTimer = 2.2;
    return { sound: 'jackpot', gp: 20 };
  }
  if (missionKey === 'night_roof') {
    missionInteract.campMarshmallows++;
    missionInteract.lastToast = `🔥 마시멜로 ${missionInteract.campMarshmallows}개 구움!`;
    missionInteract.lastToastTimer = 2.2;
    return { sound: 'coffee', gp: 15 };
  }
  if (missionKey === 'magic_academy') {
    missionInteract.magicSparks.push({ x: wx, y: wy, t: 1.0 });
    missionInteract.lastToast = '🪄 윙가르디움 리팩토로사!! ✨';
    missionInteract.lastToastTimer = 2.2;
    return { sound: 'magic', gp: 20 };
  }
  if (missionKey === 'four_dgs') {
    missionInteract.dgsPreset = (missionInteract.dgsPreset + 1) % 3;
    const names = ['🐉 4D 드래곤 스플랫', '🤖 4D RTX 메카 스플랫', '🌊 4D 꼭대기마을 스플랫'];
    missionInteract.lastToast = `✨ 4DGS 홀로그램 전환: ${names[missionInteract.dgsPreset]}`;
    missionInteract.lastToastTimer = 2.4;
    return { sound: 'magic', gp: 25 };
  }
  if (missionKey === 'seaside_hill') {
    missionInteract.seasideSunset = !missionInteract.seasideSunset;
    missionInteract.lastToast = missionInteract.seasideSunset ? '🌅 G01 골든아워 색온도(4200K) 테스트!' : '☀️ G01 주광 기준 색온도(5600K) 복원!';
    missionInteract.lastToastTimer = 2.2;
    return { sound: 'bless', gp: 15 };
  }
  if (missionKey === 'pencil_village') {
    missionInteract.pencilStrokes.push({ x: wx, y: wy, t: 1.0 });
    if (missionInteract.pencilStrokes.length > 14) missionInteract.pencilStrokes.shift();
    missionInteract.lastToast = '✏️ H01 연필 해칭 레이어 추가 스케치!';
    missionInteract.lastToastTimer = 2.0;
    return { sound: 'click', gp: 15 };
  }
  if (missionKey === 'tone_grading') {
    missionInteract.gradingOldEye = !missionInteract.gradingOldEye;
    missionInteract.gradingWipe = Math.max(0.18, Math.min(0.84, (wx - 36) / 236));
    missionInteract.lastToast = missionInteract.gradingOldEye ? '👁️ 기존 레이어 눈 ON (원본 비교)' : '✅ 기존 레이어 눈 OFF · 새 보정 레이어 활성화!';
    missionInteract.lastToastTimer = 2.3;
    return { sound: 'chime', gp: 20 };
  }
  missionInteract.lastToast = '✨ 월드 인터랙션 발동!';
  missionInteract.lastToastTimer = 1.6;
  return { sound: 'bless', gp: 10 };
}

function project3D(x, y, z, w, h, fov = 240) {
  const dz = z + 4.2;
  if (dz <= 0.2) return null;
  const s = fov / dz;
  return { x: w / 2 + x * s, y: h / 2 + y * s, s };
}

function rotY(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c];
}

function rotX(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
}

function drawAgentSprite(ctx, assets, agent, cx, cy, scale = 2, frameCol = 1, row = 0) {
  const provider = agent?.provider || 'gemini';
  const sheets = assets?.characters?.[provider];
  const sprite = sheets?.length ? sheets[0] : null;
  const dw = Math.round(16 * scale);
  const dh = Math.round(32 * scale);
  const dx = Math.round(cx - dw / 2);
  const dy = Math.round(cy - dh / 2);
  if (!sprite) {
    const theme = BRAND_THEMES[provider] || BRAND_THEMES.gemini;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(dx + 3 * scale, dy + 8 * scale, 10 * scale, 22 * scale);
    ctx.fillStyle = theme.primary;
    ctx.fillRect(dx + 4 * scale, dy + 9 * scale, 8 * scale, 18 * scale);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(dx + 5 * scale, dy + 10 * scale, 6 * scale, 6 * scale);
    return;
  }
  ctx.drawImage(sprite.sheet, frameCol * 16, row * 32, 16, 32, dx, dy, dw, dh);
}

function drawMissionBanner(ctx, w, h, missionKey, agent, time) {
  const meta = MISSION_META[missionKey] || MISSION_META.hq;
  const provider = agent?.provider || 'gemini';
  const theme = BRAND_THEMES[provider] || BRAND_THEMES.gemini;
  const ctxPct = agent?.contextPct ?? 42;

  ctx.save();
  // Top-left Steam Game Mission Banner (9-slice pixel look)
  const bx = 10, by = 10, bw = 200, bh = 28;
  ctx.fillStyle = 'rgba(6, 10, 14, 0.88)';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
  // Corner pixels
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(bx, by, 2, 2);
  ctx.fillRect(bx + bw - 2, by, 2, 2);

  drawBrandEmblem(ctx, provider, bx + 12, by + 14, 1.2);
  ctx.fillStyle = theme.light;
  ctx.font = 'bold 7px "Press Start 2P", monospace';
  ctx.fillText(`${meta.label}`, bx + 24, by + 12);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 7px "Pretendard", "Malgun Gothic", sans-serif';
  const sub = agent ? `${theme.koName} · ${agent.title}`.slice(0, 26) : meta.sub;
  ctx.fillText(sub, bx + 24, by + 23);

  // Top-right Context & Overclock Gauge
  const gx = w - 126, gy = 10, gw = 116, gh = 26;
  ctx.fillStyle = 'rgba(6, 10, 14, 0.88)';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = ctxPct >= 75 ? '#EF4444' : '#76B900';
  ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);

  ctx.fillStyle = ctxPct >= 75 ? '#FCA5A5' : '#BEF264';
  ctx.font = 'bold 6px "JetBrains Mono", monospace';
  ctx.fillText(`CTX ${ctxPct}% ${ctxPct >= 75 ? 'OVERCLOCK!' : 'SYNC'}`, gx + 6, gy + 10);

  // Segmented pixel bar
  const segs = 12;
  const filled = Math.round((ctxPct / 100) * segs);
  for (let i = 0; i < segs; i++) {
    ctx.fillStyle = i < filled
      ? (i >= 9 ? '#EF4444' : i >= 6 ? '#F59E0B' : '#76B900')
      : '#1E293B';
    ctx.fillRect(gx + 6 + i * 8.5, gy + 14, 6.5, 6);
  }

  // Bottom ticker bar showing exact live tool/action
  const actionTxt = agent
    ? `${agent.activity?.icon || '⚡'} ${agent.activity?.label || '작업 진행 중'}${agent.activity?.detail ? ' — ' + agent.activity.detail : ''}`
    : `${meta.icon} ${meta.sub}`;
  ctx.fillStyle = 'rgba(6, 10, 14, 0.86)';
  ctx.fillRect(10, h - 24, w - 20, 16);
  ctx.strokeStyle = 'rgba(118, 185, 0, 0.55)';
  ctx.strokeRect(10.5, h - 23.5, w - 21, 15);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 7.5px "JetBrains Mono", "Pretendard", sans-serif';
  ctx.fillText(actionTxt.slice(0, 56), 16, h - 13);

  // Blinking REC live dot
  if (Math.floor(time * 2.5) % 2 === 0) {
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(w - 42, h - 19, 4, 4);
  }
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 6px "JetBrains Mono", monospace';
  ctx.fillText('LIVE', w - 34, h - 14.5);

  ctx.restore();
}

// ════════════════════════════════════════════════════════════════
// 1. 3D SKILL FORGE (Rotating 3D Wireframe Cube, Crystals & Hologram Grid)
// ════════════════════════════════════════════════════════════════
function renderSkill3D(ctx, w, h, time, assets, agent) {
  const provider = agent?.provider || 'claude';
  const theme = BRAND_THEMES[provider] || BRAND_THEMES.claude;
  const ctxPct = agent?.contextPct ?? 50;
  const speed = 1 + (ctxPct / 100) * 1.4;

  // Deep cyber-void gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#040612');
  bg.addColorStop(0.55, '#0C1226');
  bg.addColorStop(1, '#081814');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Receding 3D synth-grid floor
  const horizonY = h * 0.56;
  ctx.save();
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 0.8;
  for (let i = -10; i <= 10; i++) {
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.moveTo(w / 2 + i * 10, horizonY);
    ctx.lineTo(w / 2 + i * 52, h);
    ctx.stroke();
  }
  const scroll = (time * 1.2 * speed) % 1;
  for (let r = 0; r < 10; r++) {
    const t = (r + scroll) / 10;
    const y = horizonY + t * t * (h - horizonY);
    ctx.globalAlpha = 0.15 + t * 0.45;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();

  // Rotating 3D Hypercube around the levitating agent!
  const cubeVerts = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1],  [1, -1, 1],  [1, 1, 1],  [-1, 1, 1]
  ];
  const edges = [
    [0,1],[1,2],[2,3],[3,0], [4,5],[5,6],[6,7],[7,4],
    [0,4],[1,5],[2,6],[3,7]
  ];

  const drawCube = (scale, angleY, angleX, color, alpha) => {
    const pts = cubeVerts.map((v) => {
      let p = [v[0] * scale, v[1] * scale, v[2] * scale];
      p = rotY(p, angleY);
      p = rotX(p, angleX);
      return project3D(p[0], p[1] - 0.12, p[2], w, h, 260);
    });
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.4;
    for (const [a, b] of edges) {
      if (!pts[a] || !pts[b]) continue;
      ctx.beginPath();
      ctx.moveTo(pts[a].x, pts[a].y);
      ctx.lineTo(pts[b].x, pts[b].y);
      ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF';
    for (const p of pts) {
      if (p) ctx.fillRect(Math.round(p.x - 1.5), Math.round(p.y - 1.5), 3, 3);
    }
    ctx.restore();
  };

  // Outer 3D NVIDIA Green Matrix Cube + Inner Brand Cube
  drawCube(1.45, time * 0.65 * speed, Math.sin(time * 0.4) * 0.35, '#76B900', 0.55);
  drawCube(0.95, -time * 1.1 * speed, time * 0.55, theme.primary, 0.85);

  // Orbiting 3D Skill Crystal Nodes downloading into the agent
  const skills = ['SKILL.md', 'MCP TOOL', 'AST 3D', 'CUDA AI', 'SHADER', 'PATCH'];
  for (let i = 0; i < skills.length; i++) {
    const ang = time * 1.25 * speed + (i * Math.PI * 2) / skills.length;
    const px3 = Math.cos(ang) * 2.1;
    const py3 = Math.sin(ang * 2) * 0.35 - 0.15;
    const pz3 = Math.sin(ang) * 1.6;
    const p2 = project3D(px3, py3, pz3, w, h, 250);
    if (!p2) continue;

    // Energy tether beam from skill crystal to agent
    ctx.save();
    ctx.strokeStyle = theme.light;
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(p2.x, p2.y);
    ctx.lineTo(w / 2, h / 2 - 8);
    ctx.stroke();
    ctx.restore();

    // Diamond crystal sprite
    const sz = Math.max(4, Math.round(p2.s * 0.12));
    ctx.fillStyle = i % 2 === 0 ? theme.primary : '#76B900';
    ctx.beginPath();
    ctx.moveTo(p2.x, p2.y - sz);
    ctx.lineTo(p2.x + sz, p2.y);
    ctx.lineTo(p2.x, p2.y + sz);
    ctx.lineTo(p2.x - sz, p2.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(Math.round(p2.x - 1), Math.round(p2.y - 1), 2, 2);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 5.5px "JetBrains Mono", monospace';
    ctx.fillText(skills[i], Math.round(p2.x - 14), Math.round(p2.y - sz - 3));
  }

  // Holographic levitation ring under agent
  const bob = Math.sin(time * 3.5) * 5;
  ctx.save();
  ctx.strokeStyle = theme.light;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2 + 26, 30, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#76B900';
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2 + 26, 42 + Math.sin(time * 5) * 3, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Levitating actual pixel agent (animated typing/casting pose!)
  const fCol = 3 + (Math.floor(time * 6) % 2);
  drawAgentSprite(ctx, assets, agent, w / 2, h / 2 - 6 + bob, 2.3, fCol, 0);
}

// ════════════════════════════════════════════════════════════════
// 2. 1ST-PERSON NEURAL DIVE (RTX Visor POV Flying Through 3D Data Tunnel)
// ════════════════════════════════════════════════════════════════
function renderFirstPerson(ctx, w, h, time, assets, agent) {
  const provider = agent?.provider || 'gemini';
  const theme = BRAND_THEMES[provider] || BRAND_THEMES.gemini;
  const ctxPct = agent?.contextPct ?? 55;
  const warpSpeed = 1.4 + (ctxPct / 100) * 2.2;

  ctx.fillStyle = '#030711';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2 + Math.sin(time * 1.3) * 14;
  const cy = h / 2 + Math.cos(time * 1.1) * 8;

  // 3D Wireframe Tunnel Rings rushing toward viewer (1st-person speed sensation!)
  const rings = 14;
  for (let i = 0; i < rings; i++) {
    const z = ((rings - i) - (time * 3.5 * warpSpeed) % 1) / rings;
    if (z <= 0.04) continue;
    const inv = 1 / z;
    const rw = inv * 28;
    const rh = inv * 18;
    const alpha = Math.min(0.9, (1 - z) * 1.2);
    ctx.strokeStyle = i % 3 === 0 ? '#76B900' : theme.primary;
    ctx.globalAlpha = alpha * 0.75;
    ctx.lineWidth = Math.max(0.8, (1 - z) * 2.4);
    ctx.strokeRect(cx - rw, cy - rh, rw * 2, rh * 2);
  }
  ctx.globalAlpha = 1;

  // Corner vanishing rays
  ctx.strokeStyle = theme.primary;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(cx, cy);
  ctx.moveTo(w, 0); ctx.lineTo(cx, cy);
  ctx.moveTo(0, h); ctx.lineTo(cx, cy);
  ctx.moveTo(w, h); ctx.lineTo(cx, cy);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Streaming warp token particles flying past the visor!
  for (let i = 0; i < 42; i++) {
    const seed = i * 97.31;
    const ang = (seed % 628) / 100;
    const progress = ((time * warpSpeed * 0.8 + (i / 42)) % 1);
    const dist = progress * progress * (w * 0.65);
    const x1 = cx + Math.cos(ang) * dist;
    const y1 = cy + Math.sin(ang) * dist * 0.65;
    const x2 = cx + Math.cos(ang) * (dist + 6 + progress * 14);
    const y2 = cy + Math.sin(ang) * (dist + 6 + progress * 14) * 0.65;
    ctx.strokeStyle = i % 4 === 0 ? '#BEF264' : theme.light;
    ctx.globalAlpha = progress;
    ctx.lineWidth = 1 + progress * 1.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Floating 3D Target Lock-on Nodes inside the neural tunnel
  const targets = [
    { label: 'AST TREE', dx: -68, dy: -22 },
    { label: 'MEMORY',   dx: 64,  dy: -16 },
    { label: 'TOKENS',   dx: 48,  dy: 28  }
  ];
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const tx = Math.round(cx + t.dx + Math.sin(time * 2 + i) * 10);
    const ty = Math.round(cy + t.dy + Math.cos(time * 2.4 + i) * 6);
    ctx.strokeStyle = i === 0 ? '#76B900' : theme.light;
    ctx.lineWidth = 1;
    ctx.strokeRect(tx - 16, ty - 9, 32, 18);
    // Crosshair ticks
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(tx - 1, ty - 1, 2, 2);
    ctx.font = 'bold 5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#E2E8F0';
    ctx.fillText(t.label, tx - 14, ty - 12);
  }

  // Diegetic 1st-Person RTX Helmet Visor Cockpit Frame!
  ctx.save();
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2;
  // Left & right curved HUD arcs
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.34, Math.PI * 0.78, Math.PI * 1.22);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.34, -Math.PI * 0.22, Math.PI * 0.22);
  ctx.stroke();

  // Center targeting crosshair
  ctx.strokeStyle = '#76B900';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 12, h / 2); ctx.lineTo(w / 2 - 4, h / 2);
  ctx.moveTo(w / 2 + 4, h / 2);  ctx.lineTo(w / 2 + 12, h / 2);
  ctx.moveTo(w / 2, h / 2 - 10); ctx.lineTo(w / 2, h / 2 - 4);
  ctx.moveTo(w / 2, h / 2 + 4);  ctx.lineTo(w / 2, h / 2 + 10);
  ctx.stroke();

  // Scrolling 1st-person top compass strip
  const compass = 'N   ·   CUDA   ·   AST   ·   E   ·   CTX   ·   MEM   ·   S   ·   GPU   ·   W   ·   ';
  const offset = Math.floor((time * 24) % 180);
  ctx.fillStyle = 'rgba(6, 12, 18, 0.72)';
  ctx.fillRect(w / 2 - 75, 42, 150, 12);
  ctx.fillStyle = '#BEF264';
  ctx.font = 'bold 6px "JetBrains Mono", monospace';
  ctx.save();
  ctx.beginPath();
  ctx.rect(w / 2 - 73, 42, 146, 12);
  ctx.clip();
  ctx.fillText(compass + compass, w / 2 - 73 - offset, 50);
  ctx.restore();

  // Mini cockpit pilot reflection badge bottom-left
  ctx.fillStyle = 'rgba(8, 14, 22, 0.85)';
  ctx.fillRect(14, h - 72, 42, 42);
  ctx.strokeStyle = theme.primary;
  ctx.strokeRect(14.5, h - 71.5, 41, 41);
  drawAgentSprite(ctx, assets, agent, 35, h - 46, 1.3, 1, 0);
  ctx.fillStyle = theme.light;
  ctx.font = 'bold 5px "JetBrains Mono", monospace';
  ctx.fillText('POV CAM', 18, h - 63);
  ctx.restore();
}

// ════════════════════════════════════════════════════════════════
// 3. ORBITAL SPACE MISSION (Starship Rocket, Earth Horizon & Data Satellites)
// ════════════════════════════════════════════════════════════════
function renderSpaceMission(ctx, w, h, time, assets, agent) {
  const provider = agent?.provider || 'gemini';
  const theme = BRAND_THEMES[provider] || BRAND_THEMES.gemini;

  // Deep space + nebula glow
  ctx.fillStyle = '#030510';
  ctx.fillRect(0, 0, w, h);

  const neb = ctx.createRadialGradient(w * 0.72, h * 0.35, 10, w * 0.72, h * 0.35, 140);
  neb.addColorStop(0, theme.glow);
  neb.addColorStop(0.5, 'rgba(139, 92, 246, 0.16)');
  neb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, w, h);

  // 3-layer parallax scrolling pixel stars
  for (let i = 0; i < 75; i++) {
    const layer = (i % 3) + 1;
    const sx = ((i * 61.7 - time * (16 * layer)) % w + w) % w;
    const sy = (i * 37.3) % (h - 45);
    ctx.fillStyle = layer === 3 ? '#FFFFFF' : layer === 2 ? '#93C5FD' : '#64748B';
    ctx.fillRect(Math.round(sx), Math.round(sy), layer === 3 ? 2 : 1, layer === 3 ? 2 : 1);
  }

  // Luminous Pixel Earth Horizon curving along the bottom!
  ctx.save();
  ctx.fillStyle = '#0C4A6E';
  ctx.beginPath();
  ctx.arc(w * 0.5, h + 150, 200, Math.PI * 1.15, Math.PI * 1.85);
  ctx.fill();
  // Atmospheric blue glow rim
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w * 0.5, h + 150, 201, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  // Pixel cloud bands & green continents on Earth
  ctx.fillStyle = '#15803D';
  ctx.fillRect(w * 0.32, h - 38, 34, 12);
  ctx.fillRect(w * 0.58, h - 34, 42, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(w * 0.28 + ((time * 4) % 40), h - 42, 28, 3);
  ctx.fillRect(w * 0.52 + ((time * 3) % 40), h - 30, 36, 3);
  ctx.restore();

  // Orbiting Pixel Data Satellite on the right (being scanned by laser!)
  const satX = Math.round(w * 0.76 + Math.sin(time * 1.4) * 12);
  const satY = Math.round(h * 0.42 + Math.cos(time * 1.8) * 10);
  // Solar wings
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(satX - 24, satY - 4, 16, 8);
  ctx.fillRect(satX + 10, satY - 4, 16, 8);
  ctx.strokeStyle = '#60A5FA';
  ctx.strokeRect(satX - 24, satY - 4, 16, 8);
  ctx.strokeRect(satX + 10, satY - 4, 16, 8);
  // Satellite gold core
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(satX - 6, satY - 6, 14, 12);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(satX - 3, satY - 3, 8, 6);
  ctx.fillStyle = '#76B900';
  ctx.fillRect(satX, satY - 10, 2, 4);

  // Starship Pixel Rocket flying left-to-right!
  const shipX = Math.round(w * 0.34 + Math.sin(time * 2.2) * 8);
  const shipY = Math.round(h * 0.46 + Math.cos(time * 2.6) * 7);

  // Animated roaring thruster flame exhaust!
  const flameLen = 18 + Math.sin(time * 32) * 8;
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.moveTo(shipX - 28, shipY - 7);
  ctx.lineTo(shipX - 28 - flameLen, shipY);
  ctx.lineTo(shipX - 28, shipY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.moveTo(shipX - 28, shipY - 4);
  ctx.lineTo(shipX - 28 - flameLen * 0.6, shipY);
  ctx.lineTo(shipX - 28, shipY + 4);
  ctx.closePath();
  ctx.fill();

  // Starship fuselage (sleek pixel white/titanium + brand stripe)
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(shipX - 28, shipY - 12, 54, 24);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(shipX - 28, shipY + 4, 54, 8);
  // Nose cone
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(shipX + 26, shipY - 12);
  ctx.lineTo(shipX + 46, shipY);
  ctx.lineTo(shipX + 26, shipY + 12);
  ctx.closePath();
  ctx.fill();
  // Tail fins in brand color!
  ctx.fillStyle = theme.primary;
  ctx.fillRect(shipX - 30, shipY - 20, 14, 8);
  ctx.fillRect(shipX - 30, shipY + 12, 14, 8);
  ctx.fillRect(shipX - 20, shipY + 6, 40, 3);

  // Glass Cockpit Dome starring the actual Claude/Gemini/Codex pixel character!
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(shipX - 4, shipY - 14, 24, 20);
  ctx.save();
  ctx.beginPath();
  ctx.rect(shipX - 3, shipY - 13, 22, 18);
  ctx.clip();
  drawAgentSprite(ctx, assets, agent, shipX + 8, shipY - 1, 1.15, 1, 2); // facing right!
  ctx.restore();
  // Glass dome highlight
  ctx.strokeStyle = '#7DD3FC';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(shipX - 4, shipY - 14, 24, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(shipX - 1, shipY - 12, 8, 2);

  // Scanning Data Laser Beam from Starship nose to Satellite!
  ctx.save();
  ctx.strokeStyle = '#76B900';
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.65 + 0.3 * Math.sin(time * 16);
  ctx.beginPath();
  ctx.moveTo(shipX + 46, shipY);
  ctx.lineTo(satX - 6, satY);
  ctx.stroke();
  ctx.strokeStyle = '#ECFCCB';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();

  // Floating scan tag on satellite
  ctx.fillStyle = '#BEF264';
  ctx.font = 'bold 5.5px "JetBrains Mono", monospace';
  ctx.fillText('SCANNING API...', satX - 22, satY - 14);
}

// ════════════════════════════════════════════════════════════════
// 4. TESLA CYBERTRUCK NIGHT HIGHWAY (Silicon Valley Outrun Run!)
// ════════════════════════════════════════════════════════════════
function renderTeslaHighway(ctx, w, h, time, assets, agent) {
  const provider = agent?.provider || 'codex';
  const theme = BRAND_THEMES[provider] || BRAND_THEMES.codex;
  const ctxPct = agent?.contextPct ?? 50;
  const mph = Math.round(92 + (ctxPct / 100) * 88 + Math.sin(time * 5) * 4);

  // Cyberpunk Twilight Sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
  sky.addColorStop(0, '#07091A');
  sky.addColorStop(0.65, '#191438');
  sky.addColorStop(1, '#2D1B4E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.56);

  // Retrowave Striped Glowing Moon/Sun
  const sunX = w / 2, sunY = h * 0.42;
  const sunGrad = ctx.createLinearGradient(sunX, sunY - 34, sunX, sunY + 34);
  sunGrad.addColorStop(0, '#FDE047');
  sunGrad.addColorStop(0.55, '#F97316');
  sunGrad.addColorStop(1, '#EC4899');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  // Retro horizontal slices across sun
  ctx.fillStyle = '#191438';
  for (let sy = sunY + 4; sy < sunY + 34; sy += 6) {
    ctx.fillRect(sunX - 36, sy, 72, 2);
  }

  // Silicon Valley / NVIDIA Skyline silhouette
  const horizonY = Math.round(h * 0.55);
  ctx.fillStyle = '#0D1021';
  const buildings = [
    [10, 26, 22], [36, 40, 28], [70, 22, 24], [100, 48, 30], [136, 30, 26],
    [290, 34, 28], [324, 52, 32], [362, 28, 26], [394, 42, 34]
  ];
  for (const [bx, bh, bw] of buildings) {
    ctx.fillRect(bx, horizonY - bh, bw, bh);
    // Tiny lit office windows
    ctx.fillStyle = '#76B900';
    for (let wy = horizonY - bh + 4; wy < horizonY - 4; wy += 6) {
      ctx.fillRect(bx + 4, wy, 3, 2);
      ctx.fillRect(bx + bw - 8, wy, 3, 2);
    }
    ctx.fillStyle = '#0D1021';
  }

  // Dark Ground + 3D Perspective Highway Asphalt!
  ctx.fillStyle = '#090D16';
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Highway trapezoid
  ctx.fillStyle = '#181E2B';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 22, horizonY);
  ctx.lineTo(w / 2 + 22, horizonY);
  ctx.lineTo(w * 0.92, h);
  ctx.lineTo(w * 0.08, h);
  ctx.closePath();
  ctx.fill();

  // Glowing neon road borders
  ctx.strokeStyle = '#76B900';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 22, horizonY); ctx.lineTo(w * 0.08, h);
  ctx.moveTo(w / 2 + 22, horizonY); ctx.lineTo(w * 0.92, h);
  ctx.stroke();

  // Rushing perspective center lane dashes & roadside cyber-pylons!
  const roadScroll = (time * 3.8) % 1;
  for (let i = 0; i < 8; i++) {
    const t = (i + roadScroll) / 8;
    const t2 = Math.min(1, t + 0.06);
    const y1 = horizonY + t * t * (h - horizonY);
    const y2 = horizonY + t2 * t2 * (h - horizonY);
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 1 + t * 2.5;
    ctx.beginPath();
    ctx.moveTo(w / 2, y1);
    ctx.lineTo(w / 2, y2);
    ctx.stroke();

    // Roadside glowing streetlamps rushing past!
    const spread = 24 + t * t * (w * 0.48);
    const poleH = 6 + t * t * 38;
    ctx.fillStyle = '#334155';
    ctx.fillRect(Math.round(w / 2 - spread), Math.round(y1 - poleH), 2, poleH);
    ctx.fillRect(Math.round(w / 2 + spread), Math.round(y1 - poleH), 2, poleH);
    ctx.fillStyle = theme.light;
    ctx.fillRect(Math.round(w / 2 - spread - 1), Math.round(y1 - poleH), 4, 2);
    ctx.fillRect(Math.round(w / 2 + spread - 1), Math.round(y1 - poleH), 4, 2);
  }

  // Hand-pixeled TESLA CYBERTRUCK roaring down the highway!
  const carX = Math.round(w / 2 + Math.sin(time * 1.8) * 26);
  const carY = Math.round(h * 0.72 + Math.sin(time * 28) * 1.2); // subtle road vibration

  // Neon underglow beneath Cybertruck!
  ctx.save();
  ctx.fillStyle = theme.primary;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(carX, carY + 18, 48, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rear tires
  ctx.fillStyle = '#09090B';
  ctx.fillRect(carX - 42, carY + 6, 13, 14);
  ctx.fillRect(carX + 29, carY + 6, 13, 14);

  // Iconic Angular Stainless-Steel Cybertruck Wedge Rear/3-4 Body!
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(carX - 38, carY + 12);
  ctx.lineTo(carX - 42, carY - 6);
  ctx.lineTo(carX - 24, carY - 24); // sharp Cybertruck apex!
  ctx.lineTo(carX + 24, carY - 24);
  ctx.lineTo(carX + 42, carY - 6);
  ctx.lineTo(carX + 38, carY + 12);
  ctx.closePath();
  ctx.fill();

  // Brushed metallic upper slope highlight
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.moveTo(carX - 40, carY - 6);
  ctx.lineTo(carX - 24, carY - 24);
  ctx.lineTo(carX + 24, carY - 24);
  ctx.lineTo(carX + 40, carY - 6);
  ctx.closePath();
  ctx.fill();

  // Rear glass window showing the actual Claude/Gemini/Codex pixel driver inside!
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(carX - 22, carY - 20, 44, 12);
  ctx.save();
  ctx.beginPath();
  ctx.rect(carX - 21, carY - 19, 42, 11);
  ctx.clip();
  drawAgentSprite(ctx, assets, agent, carX, carY - 7, 1.05, 1, 1); // facing forward up the highway!
  ctx.restore();

  // Iconic Full-Width Crimson Cybertruck LED Lightbar!
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(carX - 38, carY - 5, 76, 3);
  ctx.fillStyle = '#FCA5A5';
  ctx.fillRect(carX - 34, carY - 4, 68, 1);

  // Custom License Plate ("RTX AI")
  ctx.fillStyle = '#090D0B';
  ctx.fillRect(carX - 14, carY + 1, 28, 8);
  ctx.strokeStyle = '#76B900';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(carX - 14, carY + 1, 28, 8);
  ctx.fillStyle = '#BEF264';
  ctx.font = 'bold 5.5px "JetBrains Mono", monospace';
  ctx.fillText('RTX·AI', carX - 11, carY + 7);

  // Speedometer HUD overlay bottom-right
  ctx.fillStyle = 'rgba(6, 10, 14, 0.85)';
  ctx.fillRect(w - 102, h - 62, 92, 32);
  ctx.strokeStyle = theme.primary;
  ctx.strokeRect(w - 101.5, h - 61.5, 91, 31);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 11px "Press Start 2P", monospace';
  ctx.fillText(`${mph}`, w - 94, h - 44);
  ctx.fillStyle = '#76B900';
  ctx.font = 'bold 5.5px "JetBrains Mono", monospace';
  ctx.fillText('MPH · FSD ON', w - 94, h - 34);
}

// ════════════════════════════════════════════════════════════════
// 5. GITHUB ORBITAL LAUNCH DOCK (Commit Conveyor, CI/CD Gates & GitCat!)
// ════════════════════════════════════════════════════════════════
function renderGitHubDock(ctx, w, h, time, assets, agent) {
  const provider = agent?.provider || 'claude';
  const theme = BRAND_THEMES[provider] || BRAND_THEMES.claude;

  // Deep GitHub Midnight Indigo Spaceport Bay
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0D1117');
  bg.addColorStop(0.6, '#161B22');
  bg.addColorStop(1, '#0B0F17');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Dock metallic bulkhead panels
  ctx.strokeStyle = '#30363D';
  ctx.lineWidth = 1;
  for (let x = 20; x < w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 42);
    ctx.lineTo(x, h - 75);
    ctx.stroke();
  }

  // Giant Neon GitHub Octocat Silhouette Emblem on back wall!
  const ocX = w / 2, ocY = 82;
  ctx.save();
  ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
  ctx.beginPath();
  ctx.arc(ocX, ocY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#A78BFA';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Pixel Octocat head + ears
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(ocX - 12, ocY - 10, 24, 18);
  ctx.fillRect(ocX - 12, ocY - 16, 6, 6);
  ctx.fillRect(ocX + 6, ocY - 16, 6, 6);
  // Cute Octocat face
  ctx.fillStyle = '#1E1B4B';
  ctx.fillRect(ocX - 8, ocY - 4, 16, 9);
  ctx.fillStyle = '#C4B5FD';
  ctx.fillRect(ocX - 5, ocY - 2, 3, 4);
  ctx.fillRect(ocX + 2, ocY - 2, 3, 4);
  ctx.fillStyle = '#F472B6';
  ctx.fillRect(ocX - 1, ocY + 2, 2, 1);
  ctx.restore();

  // Animated Live Git Branch Subway Graph across upper wall (`main` + `feat/ai`)
  const gy = 128;
  ctx.strokeStyle = '#238636';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(30, gy); ctx.lineTo(w - 30, gy);
  ctx.stroke();

  ctx.strokeStyle = '#A855F7';
  ctx.beginPath();
  ctx.moveTo(90, gy);
  ctx.lineTo(114, gy - 16);
  ctx.lineTo(290, gy - 16);
  ctx.lineTo(314, gy);
  ctx.stroke();

  // Animated glowing commit dots traveling along branch!
  const commitNodes = [60, 140, 200, 260, 340];
  for (let i = 0; i < commitNodes.length; i++) {
    const active = Math.floor(time * 2.4) % commitNodes.length >= i;
    const ny = (i >= 1 && i <= 3) ? gy - 16 : gy;
    ctx.fillStyle = active ? '#4ADE80' : '#30363D';
    ctx.beginPath();
    ctx.arc(commitNodes[i], ny, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(commitNodes[i] - 1, ny - 1, 2, 2);
  }

  // CI/CD Launch Check Gates on right wall!
  const checks = ['✓ LINT', '✓ TEST', '✓ BUILD', '🚀 PUSH'];
  const activeStep = Math.floor(time * 1.4) % 5;
  for (let i = 0; i < checks.length; i++) {
    const cx = w - 88;
    const cy = 54 + i * 16;
    const ok = i < activeStep;
    ctx.fillStyle = ok ? 'rgba(35, 134, 54, 0.35)' : 'rgba(22, 27, 34, 0.9)';
    ctx.fillRect(cx, cy, 74, 13);
    ctx.strokeStyle = ok ? '#3FB950' : '#30363D';
    ctx.strokeRect(cx + 0.5, cy + 0.5, 73, 12);
    ctx.fillStyle = ok ? '#7EE787' : '#8B949E';
    ctx.font = 'bold 6px "JetBrains Mono", monospace';
    ctx.fillText(checks[i], cx + 6, cy + 9);
  }

  // Dock Floor + Magnetic Commit Cargo Conveyor Belt!
  const floorY = h - 76;
  ctx.fillStyle = '#161B22';
  ctx.fillRect(0, floorY, w, 76);
  // Caution hazard stripes along dock edge
  for (let x = 0; x < w; x += 16) {
    ctx.fillStyle = (x / 16) % 2 === 0 ? '#EAB308' : '#111827';
    ctx.fillRect(x, floorY, 16, 4);
  }

  // Conveyor belt moving glowing COMMIT crates right into the Freight Shuttle!
  const beltY = floorY + 26;
  ctx.fillStyle = '#0D1117';
  ctx.fillRect(24, beltY, 220, 14);
  ctx.strokeStyle = '#30363D';
  ctx.strokeRect(24, beltY, 220, 14);

  const beltOff = (time * 42) % 55;
  for (let i = 0; i < 4; i++) {
    const crateX = Math.round(28 + i * 55 + beltOff);
    if (crateX > 224) continue;
    ctx.fillStyle = '#238636';
    ctx.fillRect(crateX, beltY - 12, 22, 14);
    ctx.strokeStyle = '#7EE787';
    ctx.strokeRect(crateX + 0.5, beltY - 11.5, 21, 13);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 5px "JetBrains Mono", monospace';
    ctx.fillText('GIT', crateX + 5, beltY - 3);
  }

  // Hovering GitHub Freight Shuttle on the right!
  const shX = Math.round(w - 118);
  const shY = Math.round(floorY + 12 + Math.sin(time * 3.5) * 3);
  // Hover thruster glow
  ctx.fillStyle = 'rgba(168, 85, 247, 0.45)';
  ctx.fillRect(shX + 10, shY + 22, 16, 6);
  ctx.fillRect(shX + 54, shY + 22, 16, 6);
  // Shuttle hull
  ctx.fillStyle = '#30363D';
  ctx.fillRect(shX, shY - 8, 80, 30);
  ctx.fillStyle = '#484F58';
  ctx.fillRect(shX + 4, shY - 14, 62, 8);
  ctx.fillStyle = '#A855F7';
  ctx.fillRect(shX + 4, shY + 4, 72, 4);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 6px "Press Start 2P", monospace';
  ctx.fillText('PR PUSH', shX + 12, shY + 18);

  // Actual Claude/Gemini/Codex pixel agent marshaling the launch!
  const agX = 82, agY = floorY + 10;
  const waveCol = 3 + (Math.floor(time * 5) % 2);
  drawAgentSprite(ctx, assets, agent, agX, agY, 1.85, waveCol, 2);
  // Glowing marshaling baton in hand
  ctx.fillStyle = '#76B900';
  ctx.fillRect(agX + 12, agY - 8 + Math.sin(time * 12) * 4, 3, 12);

  // Real Animated GitCat Pet cheering beside the GitHub dock!
  const gitcat = assets?.pets?.gitcat;
  if (gitcat) {
    const f = Math.floor(time * 4) % 3;
    ctx.drawImage(gitcat.img, (3 + f) * 16, 0, 16, 32, 132, floorY - 4, 24, 48);
  }
}

// ════════════════════════════════════════════════════════════════
// 6. HOLLYWOOD VFX & AFTER EFFECTS ROTO STAGE (쇼헤이 · 로토/키잉 · 국소 패치)
// ════════════════════════════════════════════════════════════════
function renderVfxRoto(ctx, w, h, time, assets, agent) {
  const provider = agent?.provider || 'claude';
  const theme = BRAND_THEMES[provider] || BRAND_THEMES.claude;

  // Dark Film Soundstage ceiling & rigging trusses
  ctx.fillStyle = '#0A0D12';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 40, w, 6);
  for (let x = 16; x < w; x += 44) {
    // Overhead studio spotlight softboxes
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, 46, 22, 10);
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(x + 2, 54, 18, 3);
    // Volumetric light cone beams
    ctx.fillStyle = 'rgba(254, 249, 195, 0.05)';
    ctx.beginPath();
    ctx.moveTo(x + 2, 57);
    ctx.lineTo(x - 16, h - 55);
    ctx.lineTo(x + 38, h - 55);
    ctx.lineTo(x + 20, 57);
    ctx.closePath();
    ctx.fill();
  }

  // Giant Chroma-Key Green Screen Cyclorama Wall!
  const gsX = 64, gsY = 64, gsW = w - 128, gsH = 114;
  const gsGrad = ctx.createLinearGradient(gsX, gsY, gsX, gsY + gsH);
  gsGrad.addColorStop(0, '#16A34A');
  gsGrad.addColorStop(0.75, '#22C55E');
  gsGrad.addColorStop(1, '#15803D');
  ctx.fillStyle = gsGrad;
  ctx.fillRect(gsX, gsY, gsW, gsH);
  ctx.strokeStyle = '#052E16';
  ctx.lineWidth = 2;
  ctx.strokeRect(gsX, gsY, gsW, gsH);

  // Classic VFX Orange/White Tracking Markers (+) across the green screen!
  ctx.fillStyle = '#FDE047';
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      const mx = gsX + 26 + c * 54;
      const my = gsY + 20 + r * 36;
      ctx.fillRect(mx - 3, my, 7, 1);
      ctx.fillRect(mx, my - 3, 1, 7);
    }
  }

  // Animated Glowing Roto Bezier Mask Outline scanning the subject in the middle of the green screen!
  const subX = w / 2 + 12, subY = gsY + gsH - 28;
  // Subject silhouette (receiving AI local patch on hands & shoes!)
  drawAgentSprite(ctx, assets, agent, subX, subY, 1.9, 3 + (Math.floor(time * 4) % 2), 0);

  // Pink/Cyan After Effects Roto Mask Spline + animated control vertices!
  ctx.save();
  ctx.strokeStyle = '#F472B6';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 2]);
  ctx.lineDashOffset = -time * 16;
  ctx.strokeRect(subX - 20, subY - 34, 40, 66);
  // Hand & Shoe local patch focus boxes!
  ctx.setLineDash([]);
  ctx.strokeStyle = '#38BDF8';
  const pulse = 0.5 + 0.5 * Math.sin(time * 8);
  ctx.globalAlpha = 0.65 + pulse * 0.35;
  ctx.strokeRect(subX - 18, subY - 4, 12, 12); // hand patch
  ctx.strokeRect(subX - 14, subY + 18, 28, 12); // shoe patch
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 5px "JetBrains Mono", monospace';
  ctx.fillText('PATCH: HAND', subX - 66, subY + 2);
  ctx.fillText('PATCH: SHOE', subX + 22, subY + 26);
  ctx.restore();

  // Horizontal laser roto-scan sweep bar
  const scanY = gsY + ((time * 48) % gsH);
  ctx.fillStyle = 'rgba(244, 114, 182, 0.38)';
  ctx.fillRect(gsX, scanY, gsW, 3);

  // Soundstage Floor + Cinema Camera on Dolly Track (Left!)
  ctx.fillStyle = '#181C24';
  ctx.fillRect(0, gsY + gsH, w, h - (gsY + gsH));
  // Dolly rail tracks
  ctx.fillStyle = '#475569';
  ctx.fillRect(28, h - 56, 130, 3);
  ctx.fillRect(28, h - 46, 130, 3);
  // Cinema RED/ARRI Camera sliding along dolly!
  const camX = Math.round(52 + Math.sin(time * 1.1) * 24);
  const camY = h - 78;
  ctx.fillStyle = '#334155';
  ctx.fillRect(camX, camY + 16, 24, 14); // dolly cart
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(camX + 4, camY, 22, 16); // camera body
  ctx.fillStyle = '#64748B';
  ctx.fillRect(camX + 26, camY + 3, 10, 10); // cinema lens
  ctx.fillStyle = '#EF4444';
  if (Math.floor(time * 3) % 2 === 0) ctx.fillRect(camX + 7, camY + 3, 3, 3); // REC tally light

  // After Effects Bottom Keyframe Timeline Bar!
  const tlY = h - 42;
  ctx.fillStyle = '#111827';
  ctx.fillRect(14, tlY, w - 28, 14);
  ctx.strokeStyle = '#6366F1';
  ctx.strokeRect(14.5, tlY + 0.5, w - 29, 13);
  ctx.fillStyle = '#818CF8';
  ctx.fillRect(18, tlY + 4, w - 36, 5);
  // Keyframe diamonds (◆)
  ctx.fillStyle = '#FDE047';
  for (let k = 0; k < 7; k++) {
    const kx = 42 + k * 54;
    ctx.fillRect(kx, tlY + 4, 4, 4);
  }
  // Moving playhead!
  const playX = 18 + ((time * 52) % (w - 38));
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(Math.round(playX), tlY - 2, 2, 18);
}

// ════════════════════════════════════════════════════════════════
// 7. PAPER FLOWER HILL & PENCIL VILLAGE (종이꽃 언덕 · 꼭대기마을 · 연필마을)
// ════════════════════════════════════════════════════════════════
function renderPaperHill(ctx, w, h, time, assets, agent) {
  // Dreamy Ghibli Golden-Pastel Sky!
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  sky.addColorStop(0, '#38BDF8');
  sky.addColorStop(0.55, '#BAE6FD');
  sky.addColorStop(1, '#FEF3C7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.68);

  // Soft drifting pixel clouds
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 125 + time * (6 + i * 2)) % (w + 60)) - 30;
    const cy = 48 + (i % 2) * 20;
    ctx.fillRect(Math.round(cx), cy, 34, 8);
    ctx.fillRect(Math.round(cx + 6), cy - 5, 20, 6);
  }

  // Far Hilltop Village ("꼭대기마을") & Giant Stylized Pencil Towers ("연필마을")!
  ctx.fillStyle = '#86EFAC';
  ctx.beginPath();
  ctx.arc(w * 0.25, h + 18, 150, Math.PI, 0);
  ctx.fill();

  // Giant whimsical Pencil Towers on right hillside (연필마을!)
  const pencils = [
    { x: 312, y: 86, h: 64, col: '#FACC15' },
    { x: 342, y: 74, h: 78, col: '#FB7185' },
    { x: 374, y: 92, h: 58, col: '#60A5FA' }
  ];
  for (const p of pencils) {
    // Wooden sharpened cone tip
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + 8, p.y - 16);
    ctx.lineTo(p.x + 16, p.y);
    ctx.closePath();
    ctx.fill();
    // Graphite tip
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(p.x + 6, p.y - 16, 4, 4);
    // Colored hexagonal pencil body
    ctx.fillStyle = p.col;
    ctx.fillRect(p.x, p.y, 16, p.h);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(p.x + 2, p.y, 4, p.h);
    // Cute cottage window inside pencil tower
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(p.x + 6, p.y + 18, 4, 6);
  }

  // Cozy Hilltop Cottages on left crest (꼭대기마을!)
  const houses = [[58, 120, '#F97316'], [92, 112, '#EC4899'], [128, 122, '#6366F1']];
  for (const [hx, hy, roof] of houses) {
    ctx.fillStyle = '#FFFBEB';
    ctx.fillRect(hx, hy, 22, 18);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(hx - 3, hy);
    ctx.lineTo(hx + 11, hy - 12);
    ctx.lineTo(hx + 25, hy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(hx + 8, hy + 6, 5, 5);
  }

  // Foreground Lush Paper-Flower Hill ("종이꽃 언덕")!
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.arc(w * 0.56, h + 60, 240, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#22C55E';
  ctx.fillRect(0, h - 54, w, 54);

  // Swaying Origami Paper Flowers blooming all over the hill!
  const flowerCols = ['#F472B6', '#FDE047', '#FFFFFF', '#FB7185', '#C084FC'];
  for (let i = 0; i < 28; i++) {
    const fx = 18 + (i * 15.5);
    const fy = h - 62 + ((i * 23) % 34);
    const sway = Math.sin(time * 2.5 + i) * 2;
    ctx.fillStyle = '#15803D';
    ctx.fillRect(Math.round(fx), Math.round(fy), 2, 8);
    ctx.fillStyle = flowerCols[i % flowerCols.length];
    ctx.fillRect(Math.round(fx - 2 + sway), Math.round(fy - 4), 6, 5);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(Math.round(fx + sway), Math.round(fy - 2), 2, 2);
  }

  // Agent standing on the sunlit Paper-Flower Hill doing live Color Grading!
  drawAgentSprite(ctx, assets, agent, w * 0.44, h - 72, 1.95, 5 + (Math.floor(time * 2.5) % 2), 0);

  // Floating Color Grading LUT Wheels (Lift / Gamma / Gain) in top-right!
  const wheelY = 82;
  const wheels = [
    { x: w - 110, col: '#F472B6', lbl: 'LIFT' },
    { x: w - 74,  col: '#FBBF24', lbl: 'GAMMA' },
    { x: w - 38,  col: '#38BDF8', lbl: 'GAIN' }
  ];
  for (let i = 0; i < wheels.length; i++) {
    const wh = wheels[i];
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.arc(wh.x, wheelY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = wh.col;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Moving color grade dot inside wheel
    const dx = Math.cos(time * 1.5 + i * 2) * 5;
    const dy = Math.sin(time * 1.8 + i * 2) * 5;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(Math.round(wh.x + dx - 1.5), Math.round(wheelY + dy - 1.5), 3, 3);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 5px "JetBrains Mono", monospace';
    ctx.fillText(wh.lbl, wh.x - 10, wheelY + 20);
  }

  // Drifting origami petals across the breeze!
  for (let i = 0; i < 18; i++) {
    const px = ((i * 39 + time * 26) % (w + 20)) - 10;
    const py = ((i * 29 + time * 14 + Math.sin(time * 2 + i) * 10) % (h - 30));
    ctx.fillStyle = i % 2 === 0 ? '#FBCFE8' : '#FEF08A';
    ctx.fillRect(Math.round(px), Math.round(py), 3, 2);
  }
}

// ════════════════════════════════════════════════════════════════
// 8. CR77 AUDIO & EQ MASTERING STUDIO (마이크 · 오디오인터페이스 · EQ)
// ════════════════════════════════════════════════════════════════
function renderAudioStudio(ctx, w, h, time, assets, agent) {
  // Warm Acoustic Studio Dark Wood & Soundproof Foam Walls
  ctx.fillStyle = '#110E14';
  ctx.fillRect(0, 0, w, h);

  // Acoustic diamond foam tiles along back wall
  for (let y = 44; y < 146; y += 16) {
    for (let x = 16; x < w - 16; x += 16) {
      ctx.fillStyle = ((x + y) / 16) % 2 === 0 ? '#1F1A26' : '#18141E';
      ctx.fillRect(x + 1, y + 1, 14, 14);
      ctx.fillStyle = '#2A2233';
      ctx.fillRect(x + 3, y + 3, 10, 2);
    }
  }

  // Glowing Red "ON AIR" Studio Recording Sign!
  const onAirGlow = 0.7 + 0.3 * Math.sin(time * 5);
  ctx.fillStyle = '#2A0A0A';
  ctx.fillRect(w / 2 - 36, 48, 72, 16);
  ctx.strokeStyle = `rgba(239, 68, 68, ${onAirGlow.toFixed(2)})`;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(w / 2 - 36, 48, 72, 16);
  ctx.fillStyle = '#FCA5A5';
  ctx.font = 'bold 7px "Press Start 2P", monospace';
  ctx.fillText('ON AIR', w / 2 - 24, 59);

  // Giant Animated 16-Band Real-Time Spectrum Equalizer Display!
  const eqX = 86, eqY = 74, eqW = w - 172, eqH = 66;
  ctx.fillStyle = '#07090F';
  ctx.fillRect(eqX, eqY, eqW, eqH);
  ctx.strokeStyle = '#76B900';
  ctx.strokeRect(eqX + 0.5, eqY + 0.5, eqW - 1, eqH - 1);

  const bands = 16;
  const bw = Math.floor((eqW - 12) / bands);
  for (let i = 0; i < bands; i++) {
    const val = 0.25 + 0.72 * Math.abs(Math.sin(time * (3.2 + (i % 4) * 0.9) + i * 0.7));
    const blocks = Math.round(val * 10);
    for (let b = 0; b < blocks; b++) {
      ctx.fillStyle = b >= 8 ? '#EF4444' : b >= 6 ? '#FACC15' : '#4ADE80';
      ctx.fillRect(eqX + 8 + i * bw, eqY + eqH - 7 - b * 5, bw - 3, 3.5);
    }
  }

  // Dual Studio Monitor Speakers flanking the EQ!
  for (const sx of [24, w - 68]) {
    ctx.fillStyle = '#18181B';
    ctx.fillRect(sx, 74, 44, 68);
    ctx.strokeStyle = '#3F3F46';
    ctx.strokeRect(sx, 74, 44, 68);
    // Tweeter + pulsating woofer cone!
    const bump = Math.sin(time * 14) * 1.4;
    ctx.fillStyle = '#27272A';
    ctx.beginPath(); ctx.arc(sx + 22, 92, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath(); ctx.arc(sx + 22, 118, 13 + bump, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.beginPath(); ctx.arc(sx + 22, 118, 5, 0, Math.PI * 2); ctx.fill();
  }

  // Studio Desk + CR77 Vintage Condenser Mic + Mixing Console!
  const deskY = h - 84;
  ctx.fillStyle = '#291D16';
  ctx.fillRect(0, deskY, w, 84);
  ctx.fillStyle = '#3F2D22';
  ctx.fillRect(0, deskY, w, 5);

  // Agent seated behind the mixing console!
  drawAgentSprite(ctx, assets, agent, w / 2 - 26, deskY - 8, 1.9, 3 + (Math.floor(time * 5) % 2), 0);

  // Iconic CR77 Vintage Chrome Microphone on boom stand!
  const micX = w / 2 + 24, micY = deskY - 30;
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(micX, micY, 12, 18); // ribbed chrome capsule
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(micX + 2, micY + 2, 8, 2);
  ctx.fillRect(micX + 2, micY + 6, 8, 2);
  ctx.fillRect(micX + 2, micY + 10, 8, 2);
  ctx.fillStyle = '#475569';
  ctx.fillRect(micX + 5, micY + 18, 2, 18); // mic stand
  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 5px "JetBrains Mono", monospace';
  ctx.fillText('CR77 MIC', micX - 6, micY - 4);

  // Mixing Console Faders along foreground
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(48, deskY + 10, w - 96, 36);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(48, deskY + 10, w - 96, 36);
  for (let i = 0; i < 12; i++) {
    const fx = 64 + i * 28;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(fx, deskY + 15, 3, 24);
    const fy = deskY + 22 + Math.sin(time * 2.2 + i) * 7;
    ctx.fillStyle = i % 3 === 0 ? '#76B900' : '#E2E8F0';
    ctx.fillRect(fx - 3, Math.round(fy), 9, 4);
  }
}

// ════════════════════════════════════════════════════════════════
// 9. RAINY NEON SEOUL NOIR DETECTIVE STREET (서울 배경 추리소설 · 시티 씬)
// ════════════════════════════════════════════════════════════════
function renderSeoulNoir(ctx, w, h, time, assets, agent) {
  // Misty Midnight Indigo Seoul Sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
  sky.addColorStop(0, '#050712');
  sky.addColorStop(0.6, '#11162E');
  sky.addColorStop(1, '#1E1B3A');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Namsan Mountain & Iconic Glowing N Seoul Tower silhouette!
  ctx.fillStyle = '#0B0F22';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.72, 130, Math.PI, 0);
  ctx.fill();
  // N Seoul Tower spire
  const tx = w * 0.5, ty = 52;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(tx - 2, ty + 14, 4, 62);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(tx - 10, ty + 18, 20, 8); // glowing observation deck!
  ctx.fillStyle = '#F472B6';
  ctx.fillRect(tx - 1, ty, 2, 16); // antenna
  if (Math.floor(time * 2) % 2 === 0) {
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(tx - 1, ty - 2, 3, 3);
  }

  // Wet Noir Alleyway Buildings & Korean Neon Signs!
  const bldgs = [
    { x: 10,  y: 62, w: 72, h: 120, sign: '서울', col: '#F472B6' },
    { x: 92,  y: 78, w: 66, h: 104, sign: '탐정', col: '#38BDF8' },
    { x: 290, y: 72, w: 66, h: 110, sign: '단서', col: '#FACC15' },
    { x: 364, y: 58, w: 74, h: 124, sign: '카페', col: '#4ADE80' }
  ];
  for (let i = 0; i < bldgs.length; i++) {
    const b = bldgs[i];
    ctx.fillStyle = '#0D1120';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#1E293B';
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    // Glowing Neon Vertical Korean Signboard!
    const flicker = (i === 1 && Math.sin(time * 19) > 0.85) ? 0.3 : 1;
    ctx.save();
    ctx.globalAlpha = flicker;
    ctx.fillStyle = '#090D18';
    ctx.fillRect(b.x + 12, b.y + 14, 24, 34);
    ctx.strokeStyle = b.col;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(b.x + 12, b.y + 14, 24, 34);
    ctx.fillStyle = b.col;
    ctx.font = 'bold 9px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(b.sign[0], b.x + 19, b.y + 27);
    ctx.fillText(b.sign[1], b.x + 19, b.y + 42);
    ctx.restore();
  }

  // Rain-slicked Asphalt Street with Shimmering Neon Reflections!
  const stY = h - 86;
  ctx.fillStyle = '#090C15';
  ctx.fillRect(0, stY, w, 86);
  // Shimmering neon puddle reflections
  const puddles = [
    [40, '#F472B6'], [110, '#38BDF8'], [218, '#38BDF8'], [310, '#FACC15'], [386, '#4ADE80']
  ];
  for (let i = 0; i < puddles.length; i++) {
    const [px, col] = puddles[i];
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.22 + 0.08 * Math.sin(time * 4 + i);
    ctx.fillRect(px, stY + 12, 30, 4);
    ctx.fillRect(px + 6, stY + 22, 22, 3);
    ctx.fillRect(px - 4, stY + 34, 26, 2);
  }
  ctx.globalAlpha = 1;

  // Detective Agent walking along the rainy Seoul street inspecting glowing clue magnifier!
  const walkX = Math.round(w * 0.42 + Math.sin(time * 0.7) * 42);
  const walkCol = [0, 1, 2, 1][Math.floor(time * 5) % 4];
  const dirRow = Math.cos(time * 0.7) >= 0 ? 2 : 0;
  drawAgentSprite(ctx, assets, agent, walkX, stY + 14, 1.9, walkCol, dirRow);

  // Floating clue badge
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(walkX + 16, stY - 26, 56, 13);
  ctx.strokeStyle = '#FACC15';
  ctx.strokeRect(walkX + 16, stY - 26, 56, 13);
  ctx.fillStyle = '#FEF08A';
  ctx.font = 'bold 6px "Pretendard", sans-serif';
  ctx.fillText('🔍 단서 추적', walkX + 20, stY - 17);

  // Diagonal Pixel Rain Streaks!
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 48; i++) {
    const rx = ((i * 31.7 - time * 85) % w + w) % w;
    const ry = ((i * 23.3 + time * 210) % h);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 3, ry + 9);
    ctx.stroke();
  }
}

// ════════════════════════════════════════════════════════════════
// 10. BUG BOSS COLOSSEUM ARENA (버그 보스 투기장 · 헤르메스 마린 지원사격!)
// ════════════════════════════════════════════════════════════════
function renderBugArena(ctx, w, h, time, assets, agent) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#14081A');
  sky.addColorStop(0.55, '#2A1026');
  sky.addColorStop(1, '#1A0F14');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Colosseum stadium arches & cheering bug-sticker crowd!
  ctx.fillStyle = '#1E1124';
  ctx.fillRect(0, 56, w, 66);
  for (let i = 0; i < 14; i++) {
    const ax = 8 + i * 32;
    ctx.fillStyle = '#0F0816';
    ctx.fillRect(ax, 66, 22, 30);
    // Cheering pixel crowd dots bouncing!
    const bounce = Math.abs(Math.sin(time * 6 + i * 0.9)) * 3;
    ctx.fillStyle = ['#FACC15', '#38BDF8', '#FB923C', '#4ADE80'][i % 4];
    ctx.fillRect(ax + 5, 86 - bounce, 4, 4);
    ctx.fillRect(ax + 13, 88 - bounce * 0.8, 4, 4);
  }

  // Arena sandy floor (side-scroller battle plane!)
  const floorY = h - 76;
  ctx.fillStyle = '#3B231A';
  ctx.fillRect(0, floorY, w, 76);
  ctx.fillStyle = '#5C3828';
  ctx.fillRect(0, floorY, w, 6);

  // Left: Hero Agent + Armored Hermes Space Marine firing Gauss Rifle bursts!
  drawAgentSprite(ctx, assets, agent, 76, floorY - 12, 2.0, 3 + (Math.floor(time * 6) % 2), 2);
  // Hermes Terran Space Marine silhouette!
  const mx = 124, my = floorY - 16;
  ctx.fillStyle = '#1D4ED8'; // Blue power armor
  ctx.fillRect(mx - 7, my - 10, 14, 18);
  ctx.fillStyle = '#60A5FA'; // Shoulder pauldrons
  ctx.fillRect(mx - 10, my - 9, 5, 7);
  ctx.fillRect(mx + 5, my - 9, 5, 7);
  ctx.fillStyle = '#0F172A'; // Helmet
  ctx.fillRect(mx - 4, my - 16, 8, 7);
  ctx.fillStyle = '#FACC15'; // Glowing visor
  ctx.fillRect(mx - 2, my - 14, 5, 2);
  ctx.fillStyle = '#94A3B8'; // Gauss Rifle barrel
  ctx.fillRect(mx + 6, my - 5, 16, 4);

  // Rapid Gauss Rifle Tracer Rounds + Muzzle Flash!
  const firing = Math.sin(time * 26) > 0;
  if (firing) {
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(mx + 22, my - 7, 8, 8);
    ctx.fillStyle = '#F97316';
    ctx.fillRect(mx + 24, my - 5, 5, 4);
  }
  for (let b = 0; b < 5; b++) {
    const bx = mx + 26 + ((time * 240 + b * 36) % 150);
    const by = my - 4 + Math.sin(b * 3 + time * 8) * 4;
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(bx, by, 12, 2);
  }

  // Right: Giant Twin-Headed Merge Conflict Beetle Boss (OURS vs THEIRS!)
  const bossX = 320 + Math.sin(time * 2.2) * 18;
  const bossY = floorY - 34 + Math.cos(time * 3.1) * 8;
  const flash = missionInteract.bossFlash > 0;
  if (missionInteract.bossFlash > 0) missionInteract.bossFlash = Math.max(0, missionInteract.bossFlash - 0.016);

  ctx.fillStyle = flash ? '#FFFFFF' : '#7F1D1D';
  ctx.fillRect(bossX - 30, bossY - 22, 60, 40);
  ctx.fillStyle = flash ? '#FEF08A' : '#DC2626';
  ctx.fillRect(bossX - 24, bossY - 28, 48, 30);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(bossX - 18, bossY - 16, 36, 4);
  ctx.fillRect(bossX - 14, bossY - 6, 28, 4);
  // Twin heads
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(bossX - 42, bossY - 18, 14, 14);
  ctx.fillStyle = '#F97316';
  ctx.fillRect(bossX + 28, bossY - 18, 14, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(bossX - 38, bossY - 14, 4, 4);
  ctx.fillRect(bossX + 34, bossY - 14, 4, 4);

  // Boss HP bar
  ctx.fillStyle = '#090D16';
  ctx.fillRect(bossX - 46, bossY - 42, 92, 9);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(bossX - 44, bossY - 40, Math.round((missionInteract.bossHp / 100) * 88), 5);
  ctx.font = 'bold 6px "JetBrains Mono", monospace';
  ctx.fillStyle = '#FEF08A';
  ctx.textAlign = 'center';
  ctx.fillText('OURS ⚔ THEIRS BOSS (클릭 공격!)', bossX, bossY - 46);
  ctx.textAlign = 'left';
}

// ════════════════════════════════════════════════════════════════
// 11. MEMORY COMPACTION CRYSTAL VAULT (기억 압축 수정금고 · 3D 8면체)
// ════════════════════════════════════════════════════════════════
function renderMemoryVault(ctx, w, h, time, assets, agent) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#040310');
  grad.addColorStop(0.58, '#120A2A');
  grad.addColorStop(0.62, '#070516');
  grad.addColorStop(1, '#020208');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Starfield dome
  for (let i = 0; i < 42; i++) {
    const sx = (i * 59.3) % w;
    const sy = 36 + ((i * 29.7) % (h * 0.45));
    ctx.fillStyle = `rgba(216, 180, 254, ${0.25 + 0.55 * Math.abs(Math.sin(time * 2 + i))})`;
    ctx.fillRect(sx, sy, 2, 2);
  }

  // Mirror water horizon
  const waterY = Math.round(h * 0.62);
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
  ctx.beginPath(); ctx.moveTo(0, waterY); ctx.lineTo(w, waterY); ctx.stroke();

  // 3 Floating Rotating 3D Octahedron Compaction Crystals!
  const verts = [[0, -1.1, 0], [0.85, 0, 0], [0, 0, 0.85], [-0.85, 0, 0], [0, 0, -0.85], [0, 1.1, 0]];
  const edges = [[0,1],[0,2],[0,3],[0,4],[5,1],[5,2],[5,3],[5,4],[1,2],[2,3],[3,4],[4,1]];
  const crystals = [
    { ox: -115, oy: -12, col: '#38BDF8', label: 'SESSION #1' },
    { ox: 0,    oy: -24, col: '#C084FC', label: 'COMPACT CORE' },
    { ox: 115,  oy: -10, col: '#4ADE80', label: 'SKILL ARCHIVE' }
  ];

  for (let c = 0; c < crystals.length; c++) {
    const cr = crystals[c];
    const angY = time * (0.9 + c * 0.25) + missionInteract.vaultAngle;
    const bob = Math.sin(time * 2.2 + c * 2) * 5;
    const pts = verts.map((v) => {
      const r = rotX(rotY(v, angY), 0.32);
      const p = project3D(r[0], r[1], r[2], w, h, 145);
      return p ? { x: p.x + cr.ox, y: p.y + cr.oy + bob } : null;
    });
    // Crystal wireframe + reflection in mirror water!
    for (const mirror of [false, true]) {
      ctx.strokeStyle = cr.col;
      ctx.globalAlpha = mirror ? 0.25 : 0.92;
      ctx.lineWidth = mirror ? 1 : 1.6;
      for (const [a, b] of edges) {
        if (!pts[a] || !pts[b]) continue;
        const y1 = mirror ? waterY + (waterY - pts[a].y) * 0.55 : pts[a].y;
        const y2 = mirror ? waterY + (waterY - pts[b].y) * 0.55 : pts[b].y;
        ctx.beginPath(); ctx.moveTo(pts[a].x, y1); ctx.lineTo(pts[b].x, y2); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 6px "JetBrains Mono", monospace';
    ctx.fillStyle = cr.col;
    ctx.textAlign = 'center';
    ctx.fillText(cr.label, w / 2 + cr.ox, waterY - 8);
  }
  ctx.textAlign = 'left';
  drawAgentSprite(ctx, assets, agent, w / 2, waterY + 26, 1.8, 1, 1);
}

// ════════════════════════════════════════════════════════════════
// 12. HIGGSFIELD MIDNIGHT CINEMA (힉스필드 심야 시사회관 · 팝콘 폭죽)
// ════════════════════════════════════════════════════════════════
function renderHiggsCinema(ctx, w, h, time, assets, agent) {
  ctx.fillStyle = '#09060E';
  ctx.fillRect(0, 0, w, h);

  // Red velvet curtains flanking cinema screen!
  ctx.fillStyle = '#7F1D1D';
  ctx.fillRect(0, 36, 48, h - 90);
  ctx.fillRect(w - 48, 36, 48, h - 90);
  ctx.fillStyle = '#991B1B';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(6 + i * 11, 36, 5, h - 90);
    ctx.fillRect(w - 44 + i * 11, 36, 5, h - 90);
  }

  // Giant Illuminated Cinema Screen
  const sx = 56, sy = 44, sw = w - 112, sh = 128;
  const reelColors = [
    ['#0F172A', '#38BDF8', 'HIGGSFIELD MCP PREMIERE'],
    ['#1A0B2E', '#F472B6', 'NEON CYBERPUNK REEL #2'],
    ['#071A12', '#76B900', 'BLACKWELL GPU RENDER'],
    ['#1C1208', '#FACC15', 'DRAGON VFX SHOT #4']
  ];
  const reel = reelColors[missionInteract.cinemaReel % reelColors.length];
  ctx.fillStyle = reel[0];
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = reel[1];
  ctx.lineWidth = 2;
  ctx.strokeRect(sx, sy, sw, sh);

  // Animated movie content inside screen
  for (let i = 0; i < 12; i++) {
    const px = sx + 16 + ((i * 33 + time * 44) % (sw - 32));
    const py = sy + 24 + Math.sin(time * 3 + i) * 34 + 30;
    ctx.fillStyle = i % 2 === 0 ? reel[1] : '#FEF08A';
    ctx.fillRect(px, py, 8, 5);
  }
  ctx.font = 'bold 9px "Press Start 2P", monospace';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(reel[2], w / 2, sy + 64);
  ctx.font = 'bold 7px "JetBrains Mono", monospace';
  ctx.fillStyle = '#FEF08A';
  ctx.fillText('▶ CLICK SCREEN TO SWITCH REEL & POP POPCORN!', w / 2, sy + 88);
  ctx.textAlign = 'left';

  // Volumetric projector beam cone from top center
  ctx.save();
  ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 8, 0); ctx.lineTo(w / 2 + 8, 0);
  ctx.lineTo(sx + sw, sy + sh); ctx.lineTo(sx, sy + sh);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Theater seats row + silhouettes (Agents + Jensen's huge head in back row!)
  const seatY = h - 76;
  ctx.fillStyle = '#450A0A';
  ctx.fillRect(0, seatY, w, 76);
  for (let r = 0; r < 9; r++) {
    ctx.fillStyle = '#7F1D1D';
    ctx.fillRect(22 + r * 46, seatY + 8, 34, 28);
  }
  drawAgentSprite(ctx, assets, agent, 148, seatY + 10, 1.7, 1, 1);
  // Popcorn particles popping!
  if (missionInteract.popcornTimer > 0) {
    missionInteract.popcornTimer = Math.max(0, missionInteract.popcornTimer - 0.016);
    for (let p = 0; p < 14; p++) {
      const px = 80 + ((p * 37) % (w - 160));
      const py = seatY - Math.abs(Math.sin(time * 9 + p)) * 42;
      ctx.fillStyle = '#FEF9C3';
      ctx.fillRect(px, py, 4, 4);
    }
  }
}

// ════════════════════════════════════════════════════════════════
// 13. MCP & SKILL TOOL ARMORY (패키지·MCP 대여소 & 컨베이어 공방)
// ════════════════════════════════════════════════════════════════
function renderToolArmory(ctx, w, h, time, assets, agent) {
  ctx.fillStyle = '#0B111C';
  ctx.fillRect(0, 0, w, h);

  // Steel wall shelves with glowing MCP cartridges & SKILL.md books
  for (let row = 0; row < 2; row++) {
    const sy = 56 + row * 48;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(24, sy + 24, w - 48, 6);
    const items = ['SKILL.md', 'MCP:3D', 'HIGGS', 'SQLITE', 'THREE.JS', 'GIT', 'BASH', 'VISION'];
    for (let i = 0; i < 8; i++) {
      const ix = 34 + i * 48;
      const col = ['#76B900', '#38BDF8', '#FB923C', '#C084FC'][((i + row) % 4)];
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(ix, sy, 36, 24);
      ctx.strokeStyle = col;
      ctx.strokeRect(ix + 0.5, sy + 0.5, 35, 23);
      ctx.fillStyle = col;
      ctx.font = 'bold 5px "JetBrains Mono", monospace';
      ctx.fillText(items[(i + row * 3) % items.length], ix + 4, sy + 14);
    }
  }

  // Animated Conveyor Belt carrying glowing packages & origami cranes!
  const beltY = h - 84;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, beltY, w, 24);
  ctx.fillStyle = '#334155';
  for (let i = 0; i < 18; i++) {
    const bx = ((i * 28 + time * 46) % (w + 28)) - 28;
    ctx.fillRect(bx, beltY + 3, 14, 18);
  }
  for (let p = 0; p < 5; p++) {
    const px = ((p * 96 + time * 46) % (w + 40)) - 20;
    ctx.fillStyle = ['#F59E0B', '#38BDF8', '#4ADE80', '#A855F7', '#F43F5E'][p];
    ctx.fillRect(px, beltY - 16, 18, 16);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(px + 7, beltY - 16, 4, 16);
  }

  drawAgentSprite(ctx, assets, agent, w / 2, beltY + 34, 1.9, [0,1,2,1][Math.floor(time * 4) % 4], 1);
}

// ════════════════════════════════════════════════════════════════
// 14. LATE-NIGHT GPU ROOFTOP CAMPFIRE (철야 옥상 모닥불 · 서울 야경)
// ════════════════════════════════════════════════════════════════
function renderNightRoof(ctx, w, h, time, assets, agent) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  sky.addColorStop(0, '#020512');
  sky.addColorStop(0.7, '#0D1730');
  sky.addColorStop(1, '#1E2440');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Twinkling night stars + occasional shooting star!
  for (let i = 0; i < 45; i++) {
    const sx = (i * 47.3) % w;
    const sy = 36 + ((i * 19.7) % 105);
    ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.6 * Math.abs(Math.sin(time * 2 + i))})`;
    ctx.fillRect(sx, sy, 1.5, 1.5);
  }
  const shootT = (time * 0.4) % 1;
  if (shootT < 0.25) {
    const sx = 60 + shootT * 620;
    const sy = 44 + shootT * 180;
    ctx.strokeStyle = '#FEF08A';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 18, sy - 6); ctx.stroke();
  }

  // Seoul Skyline Silhouette with glowing night windows
  for (let i = 0; i < 16; i++) {
    const bx = i * 30;
    const bh = 38 + ((i * 23) % 52);
    const by = h - 82 - bh;
    ctx.fillStyle = '#0A1022';
    ctx.fillRect(bx, by, 26, bh);
    for (let wy = by + 6; wy < h - 88; wy += 9) {
      for (let wx = bx + 4; wx < bx + 20; wx += 7) {
        if ((wx + wy + i) % 3 !== 0) {
          ctx.fillStyle = (wx + wy) % 5 === 0 ? '#FDE047' : '#38BDF8';
          ctx.globalAlpha = 0.45;
          ctx.fillRect(wx, wy, 3, 4);
        }
      }
    }
  }
  ctx.globalAlpha = 1;

  // GPU Heatsink Rooftop Floor!
  const roofY = h - 82;
  ctx.fillStyle = '#18212C';
  ctx.fillRect(0, roofY, w, 82);
  ctx.fillStyle = '#334155';
  for (let i = 0; i < 22; i++) ctx.fillRect(i * 22, roofY, 10, 4);

  // Crackling Pixel Campfire in center!
  const fx = w / 2, fy = roofY + 26;
  const glow = ctx.createRadialGradient(fx, fy - 4, 4, fx, fy - 4, 72);
  glow.addColorStop(0, 'rgba(251, 146, 60, 0.36)');
  glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(fx, fy - 4, 72, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#78350F';
  ctx.fillRect(fx - 12, fy + 2, 24, 5);
  const fl = Math.sin(time * 14) * 3;
  ctx.fillStyle = '#F97316';
  ctx.fillRect(fx - 7, fy - 12 + fl * 0.4, 14, 15);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(fx - 4, fy - 16 - fl * 0.5, 8, 12);
  ctx.fillStyle = '#FEF9C3';
  ctx.fillRect(fx - 2, fy - 8, 4, 6);

  drawAgentSprite(ctx, assets, agent, fx - 44, fy + 4, 1.9, 1, 2);
  drawAgentSprite(ctx, assets, { provider: 'claude' }, fx + 44, fy + 4, 1.9, 1, 0);
}

// ════════════════════════════════════════════════════════════════
// 15. WIZARD MAGIC ACADEMY GREAT HALL (마법 학원 · 해리포터 빗자루 & 스니치!)
// ════════════════════════════════════════════════════════════════
function renderMagicAcademy(ctx, w, h, time, assets, agent) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0B0820');
  sky.addColorStop(0.55, '#1D1438');
  sky.addColorStop(1, '#261A18');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Gothic arched starry stained-glass windows
  for (let i = 0; i < 4; i++) {
    const wx = 44 + i * 102;
    ctx.fillStyle = '#12183B';
    ctx.fillRect(wx, 48, 52, 108);
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2;
    ctx.strokeRect(wx, 48, 52, 108);
  }

  // Floating Magical Wax Candles!
  for (let i = 0; i < 14; i++) {
    const cx = 28 + i * 31;
    const cy = 58 + (i % 3) * 18 + Math.sin(time * 2.4 + i) * 6;
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(cx, cy, 4, 12);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cx + 1, cy - 5, 2, 5);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
    ctx.beginPath(); ctx.arc(cx + 2, cy - 3, 9, 0, Math.PI * 2); ctx.fill();
  }

  // Harry Potter Wizard flying across on broomstick chasing Golden Snitch!
  const wizX = ((time * 88) % (w + 90)) - 45;
  const wizY = 98 + Math.sin(time * 3.4) * 18;
  // Broomstick
  ctx.fillStyle = '#92400E';
  ctx.fillRect(wizX - 18, wizY + 6, 36, 3);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(wizX - 24, wizY + 4, 8, 7);
  // Wizard cloak + Gryffindor red-gold scarf + round glasses!
  ctx.fillStyle = '#1E1B4B';
  ctx.fillRect(wizX - 4, wizY - 8, 10, 14);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(wizX - 10, wizY - 4, 12, 3);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(wizX - 7, wizY - 4, 3, 3);
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(wizX - 2, wizY - 14, 7, 6);
  ctx.fillStyle = '#0F172A'; // Round glasses
  ctx.fillRect(wizX + 1, wizY - 12, 3, 2);

  // Winged Golden Snitch ahead of wizard!
  const snX = wizX + 46 + Math.sin(time * 9) * 8;
  const snY = wizY - 8 + Math.cos(time * 11) * 9;
  const wing = Math.sin(time * 30) * 5;
  ctx.fillStyle = '#FACC15';
  ctx.beginPath(); ctx.arc(snX, snY, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(snX - 4, snY); ctx.lineTo(snX - 11, snY - wing);
  ctx.moveTo(snX + 4, snY); ctx.lineTo(snX + 11, snY - wing);
  ctx.stroke();

  // Banquet Floor + Agent casting spells!
  const floorY = h - 68;
  ctx.fillStyle = '#33221A';
  ctx.fillRect(0, floorY, w, 68);
  drawAgentSprite(ctx, assets, agent, w / 2, floorY + 8, 2.0, 3 + (Math.floor(time * 5) % 2), 0);

  // Interactive spell sparks
  for (let i = missionInteract.magicSparks.length - 1; i >= 0; i--) {
    const sp = missionInteract.magicSparks[i];
    sp.t -= 0.025;
    if (sp.t <= 0) { missionInteract.magicSparks.splice(i, 1); continue; }
    ctx.strokeStyle = `rgba(250, 204, 21, ${sp.t})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sp.x, sp.y, (1 - sp.t) * 34, 0, Math.PI * 2); ctx.stroke();
  }
}

// ============================================================================
// 16) ✨ 4DGS VOLUMETRIC GAUSSIAN SPLATTING HOLOGRAM LAB (four_dgs)
// ============================================================================
function renderFourDgsLab(ctx, w, h, time, assets, agent) {
  // Deep quantum volumetric chamber backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#040916');
  bg.addColorStop(0.55, '#09152b');
  bg.addColorStop(1, '#040812');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Perspective floor holographic capture grid
  const floorY = h - 74;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * 24, floorY);
    ctx.lineTo(w * 0.5 + i * 54, h);
    ctx.stroke();
  }
  for (let r = 0; r < 6; r++) {
    const y = floorY + r * 13;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  // Central Volumetric Capture Pedestal + glowing turntable rings
  const cx = w * 0.44, cy = h * 0.54;
  const glow = ctx.createRadialGradient(cx, cy + 48, 6, cx, cy + 48, 108);
  glow.addColorStop(0, 'rgba(34, 211, 238, 0.45)');
  glow.addColorStop(0.55, 'rgba(139, 92, 246, 0.18)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 110, cy - 60, 220, 170);

  for (let ring = 0; ring < 3; ring++) {
    const rx = 56 + ring * 18;
    const ry = 14 + ring * 4;
    ctx.strokeStyle = ring === 0 ? 'rgba(56, 189, 248, 0.72)' : 'rgba(168, 85, 247, 0.35)';
    ctx.lineWidth = ring === 0 ? 1.6 : 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 48, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Orbiting Multi-View Capture Camera Frustums (6 cameras scanning 4D scene)
  for (let c = 0; c < 6; c++) {
    const ang = time * 0.45 + (c * Math.PI * 2) / 6;
    const camX = cx + Math.cos(ang) * 116;
    const camY = cy - 8 + Math.sin(ang) * 32;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(camX, camY);
    ctx.lineTo(cx, cy - 4);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(camX - 5, camY - 3, 10, 6);
    ctx.strokeStyle = '#38BDF8';
    ctx.strokeRect(camX - 5, camY - 3, 10, 6);
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(camX - 2, camY - 1, 3, 2);
  }

  // Generate 135 real-time 4D Gaussian Splats (morphing across 4D time t + preset!)
  const preset = missionInteract.dgsPreset || 0;
  const presetNames = ['🐉 4D DRAGON SPLAT', '🤖 4D RTX MECHA', '🌊 4D SEASIDE TOWN'];
  const t4d = (time * 0.38) % 1;
  const splats = [];
  const N = 135;
  for (let i = 0; i < N; i++) {
    const u = (i / N) * Math.PI * 2;
    const v = ((i * 1.6180339) % 1) * 2 - 1;
    let x = 0, y = 0, z = 0, col = '#38BDF8', rad = 3.2;

    if (preset === 0) {
      // 4D Winged Dragon Gaussian Cloud (flapping wings over time!)
      if (i < 45) {
        // Serpentine body + head
        const k = i / 45;
        x = (k - 0.5) * 2.1;
        y = Math.sin(k * 5 + time * 3.4) * 0.28 - 0.15;
        z = Math.cos(k * 4 + time * 2.2) * 0.35;
        col = k > 0.78 ? '#FACC15' : k > 0.45 ? '#F97316' : '#EF4444';
        rad = k > 0.8 ? 4.4 : 3.6;
      } else {
        // Left & right beating wings
        const side = i % 2 === 0 ? 1 : -1;
        const wk = ((i - 45) / 90);
        const flap = Math.sin(time * 4.6 - wk * 1.6) * 0.55;
        x = (wk - 0.3) * 1.15;
        z = side * (0.32 + wk * 1.35);
        y = -0.35 + flap * wk - Math.abs(wk - 0.5) * 0.25;
        col = wk > 0.65 ? '#38BDF8' : '#A855F7';
        rad = 3.0 + wk * 1.4;
      }
    } else if (preset === 1) {
      // 4D RTX Mecha Silhouette (breathing torso, swinging arms, glowing visor)
      if (i < 55) {
        const phi = Math.acos(v);
        x = Math.sin(phi) * Math.cos(u * 4) * 0.55;
        y = v * 0.85 - 0.1;
        z = Math.sin(phi) * Math.sin(u * 4) * 0.45;
        col = y < -0.5 ? '#22D3EE' : '#76B900';
        rad = 3.8;
      } else {
        const side = i % 2 === 0 ? 1 : -1;
        const ak = (i - 55) / 80;
        x = side * (0.72 + Math.sin(time * 2.6 + ak * 2) * 0.16);
        y = -0.55 + ak * 1.35;
        z = Math.cos(time * 2.6 + side) * 0.25 * ak;
        col = ak < 0.35 ? '#F59E0B' : '#38BDF8';
        rad = 3.2;
      }
    } else {
      // 4D Seaside Hilltop Village (rotating terraced cottages + shimmering ocean wave splats)
      if (i < 75) {
        const ang = u * 3;
        const r = 0.25 + ((i * 7) % 13) * 0.08;
        x = Math.cos(ang) * r;
        z = Math.sin(ang) * r;
        y = -0.55 + r * 0.45 + Math.sin(i * 3) * 0.12;
        col = i % 3 === 0 ? '#FB7185' : i % 3 === 1 ? '#FDE68A' : '#4ADE80';
        rad = 3.5;
      } else {
        const ang = u * 5;
        const r = 0.85 + ((i * 3) % 7) * 0.1;
        x = Math.cos(ang) * r;
        z = Math.sin(ang) * r;
        y = 0.45 + Math.sin(time * 3.8 + ang * 2) * 0.14;
        col = '#38BDF8';
        rad = 3.1;
      }
    }

    let p = rotY([x, y, z], time * 0.72);
    p = rotX(p, 0.28 + Math.sin(time * 0.6) * 0.08);
    const proj = project3D(p[0], p[1], p[2], w * 0.88, h * 0.96, 215);
    if (proj) {
      splats.push({
        sx: proj.x,
        sy: proj.y,
        z: p[2],
        rx: rad * (proj.s / 52) * (1.25 + Math.sin(time * 3 + i) * 0.18),
        ry: rad * (proj.s / 52) * 0.65,
        ang: (i * 0.7 + time * 0.6) % Math.PI,
        col,
        alpha: Math.max(0.28, Math.min(0.95, 0.78 - p[2] * 0.18))
      });
    }
  }
  splats.sort((a, b) => b.z - a.z);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const sp of splats) {
    ctx.save();
    ctx.translate(sp.sx, sp.sy);
    ctx.rotate(sp.ang);
    ctx.globalAlpha = sp.alpha * 0.42;
    ctx.fillStyle = sp.col;
    ctx.beginPath();
    ctx.ellipse(0, 0, sp.rx * 1.9, sp.ry * 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = sp.alpha;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(1.1, sp.rx * 0.55), Math.max(0.8, sp.ry * 0.55), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Right-side 4DGS Volumetric Telemetry HUD Panel
  const px = w - 134, py = 46, pw = 124, ph = 148;
  ctx.fillStyle = 'rgba(7, 13, 28, 0.9)';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);

  ctx.fillStyle = '#7DD3FC';
  ctx.font = 'bold 7px "JetBrains Mono", monospace';
  ctx.fillText('✨ 4DGS ENGINE v2.4', px + 7, py + 13);
  ctx.fillStyle = '#FACC15';
  ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
  ctx.fillText(presetNames[preset], px + 7, py + 26);

  const metrics = [
    ['SPLATS', '1,428,900', '#38BDF8', 0.88],
    ['4D TIME', `t = ${t4d.toFixed(2)}s`, '#C084FC', t4d],
    ['PSNR', '34.8 dB', '#4ADE80', 0.92],
    ['SH DEG', 'L3 · RGB', '#F59E0B', 0.76]
  ];
  metrics.forEach(([k, v, c, pct], idx) => {
    const my = py + 38 + idx * 22;
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 5.8px "JetBrains Mono", monospace';
    ctx.fillText(k, px + 7, my);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(v, px + 56, my);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(px + 7, my + 4, pw - 14, 5);
    ctx.fillStyle = c;
    ctx.fillRect(px + 7, my + 4, Math.round((pw - 14) * pct), 5);
  });

  // 4D Timeline Scrubber inside HUD
  const sy = py + 130;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(px + 7, sy, pw - 14, 6);
  ctx.fillStyle = '#A855F7';
  ctx.fillRect(px + 7, sy, Math.round((pw - 14) * t4d), 6);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(px + 6 + Math.round((pw - 14) * t4d), sy - 2, 3, 10);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '5.5px "JetBrains Mono", monospace';
  ctx.fillText('클릭: 4D 모델 전환', px + 7, py + 144);

  // Agent operating holographic console in foreground-left
  drawAgentSprite(ctx, assets, agent, 56, floorY + 12, 1.85, 1 + (Math.floor(time * 5) % 2), 0);
}

// ============================================================================
// 17) 🌊 SEASIDE HILLTOP VILLAGE — SCENE G (seaside_hill)
// ============================================================================
function renderSeasideHill(ctx, w, h, time, assets, agent) {
  const sunset = !!missionInteract.seasideSunset;
  // Bright Ghibli Mediterranean sky (or golden hour test!)
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
  if (sunset) {
    sky.addColorStop(0, '#4C1D95');
    sky.addColorStop(0.5, '#EA580C');
    sky.addColorStop(1, '#FDE68A');
  } else {
    sky.addColorStop(0, '#0284C7');
    sky.addColorStop(0.58, '#38BDF8');
    sky.addColorStop(1, '#BAE6FD');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.56);

  // Drifting sunlit cumulus clouds
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 112 + time * (7 + i)) % (w + 90)) - 45;
    const cy = 28 + (i % 3) * 20;
    ctx.fillStyle = sunset ? 'rgba(254, 215, 170, 0.88)' : 'rgba(255, 255, 255, 0.92)';
    ctx.fillRect(Math.round(cx), cy, 42, 10);
    ctx.fillRect(Math.round(cx + 8), cy - 7, 24, 9);
    ctx.fillRect(Math.round(cx + 16), cy - 11, 12, 6);
  }

  // Sparkling Turquoise Ocean stretching to horizon
  const seaY = Math.round(h * 0.48);
  const sea = ctx.createLinearGradient(0, seaY, 0, h);
  sea.addColorStop(0, sunset ? '#1D4ED8' : '#0EA5E9');
  sea.addColorStop(0.45, sunset ? '#0F766E' : '#0284C7');
  sea.addColorStop(1, '#0C4A6E');
  ctx.fillStyle = sea;
  ctx.fillRect(0, seaY, w, h - seaY);

  // Shimmering pixel sun-glints & gentle waves on the sea
  for (let i = 0; i < 42; i++) {
    const wx = ((i * 29 + Math.sin(time * 1.4 + i) * 14) % w + w) % w;
    const wy = seaY + 5 + (i % 7) * 10;
    const len = 6 + ((i * 5) % 14);
    ctx.fillStyle = sunset ? 'rgba(253, 186, 116, 0.65)' : 'rgba(224, 242, 254, 0.65)';
    ctx.fillRect(Math.round(wx), wy, len, 2);
  }

  // Tiny sailboat on the sea
  const bx = ((time * 10 + 260) % (w + 40)) - 20;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.moveTo(bx, seaY + 26); ctx.lineTo(bx + 10, seaY + 26); ctx.lineTo(bx + 2, seaY + 12); ctx.fill();
  ctx.fillStyle = '#92400E';
  ctx.fillRect(bx - 2, seaY + 26, 14, 3);

  // Hilltop Cliff & Terraced Mediterranean Village on the Left-Center!
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.44);
  ctx.lineTo(92, h * 0.48);
  ctx.lineTo(220, h * 0.60);
  ctx.lineTo(298, h * 0.78);
  ctx.lineTo(w, h * 0.86);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Warm Limestone Cliff Face
  ctx.fillStyle = '#D6D3D1';
  ctx.fillRect(0, h - 42, 240, 42);
  ctx.fillStyle = '#A8A29E';
  for (let x = 0; x < 240; x += 22) ctx.fillRect(x, h - 42, 2, 42);

  // Terraced White-Plaster & Terracotta-Roof Village Houses
  const houses = [
    { x: 18, y: 108, bw: 44, bh: 34, roof: '#DC2626' },
    { x: 68, y: 120, bw: 52, bh: 38, roof: '#EA580C' },
    { x: 126, y: 136, bw: 46, bh: 34, roof: '#E11D48' },
    { x: 178, y: 154, bw: 44, bh: 32, roof: '#D97706' }
  ];
  for (const hs of houses) {
    ctx.fillStyle = sunset ? '#FEF3C7' : '#F8FAFC';
    ctx.fillRect(hs.x, hs.y, hs.bw, hs.bh);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(hs.x + hs.bw - 8, hs.y, 8, hs.bh);
    // Terracotta pitched roof
    ctx.fillStyle = hs.roof;
    ctx.beginPath();
    ctx.moveTo(hs.x - 4, hs.y);
    ctx.lineTo(hs.x + hs.bw / 2, hs.y - 16);
    ctx.lineTo(hs.x + hs.bw + 4, hs.y);
    ctx.closePath();
    ctx.fill();
    // Warm windows
    ctx.fillStyle = sunset ? '#FACC15' : '#38BDF8';
    ctx.fillRect(hs.x + 8, hs.y + 10, 9, 10);
    ctx.fillRect(hs.x + 24, hs.y + 10, 9, 10);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(hs.x + 17, hs.y + hs.bh - 12, 8, 12);
  }

  // Coastal Lighthouse on upper cliff
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(26, 62, 12, 46);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(26, 72, 12, 7);
  ctx.fillRect(26, 86, 12, 7);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(28, 56, 8, 6);

  // Foreground Stone Overlook Rail + Agent measuring Scene G Color Tone!
  ctx.fillStyle = '#E7E5E4';
  ctx.fillRect(0, h - 52, w, 6);
  drawAgentSprite(ctx, assets, agent, 148, h - 62, 1.85, 1 + (Math.floor(time * 4) % 2), 0);

  // G01 Real-Time Color Measurement HUD Card (Top-Right)
  const gx = w - 144, gy = 44, gw = 134, gh = 114;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = sunset ? '#FB923C' : '#38BDF8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
  ctx.fillStyle = '#7DD3FC';
  ctx.font = 'bold 6.8px "JetBrains Mono", monospace';
  ctx.fillText('🌊 SCENE G · G01 기준 측정', gx + 7, gy + 13);

  const bars = [
    ['콘트라스트', sunset ? 0.82 : 0.68, '#F8FAFC'],
    ['채도 SAT', sunset ? 0.86 : 0.72, '#38BDF8'],
    ['밝기 LUMA', sunset ? 0.64 : 0.79, '#FDE047'],
    ['색온도', sunset ? 0.42 : 0.65, sunset ? '#FB923C' : '#93C5FD']
  ];
  bars.forEach(([label, val, col], idx) => {
    const by = gy + 24 + idx * 19;
    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'bold 5.8px "Pretendard", sans-serif';
    ctx.fillText(label, gx + 7, by + 6);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(gx + 54, by, 72, 7);
    ctx.fillStyle = col;
    ctx.fillRect(gx + 54, by, Math.round(72 * val), 7);
  });
  ctx.fillStyle = '#4ADE80';
  ctx.font = 'bold 5.8px "JetBrains Mono", monospace';
  ctx.fillText(sunset ? '🌅 4200K 골든 테스트 (클릭)' : '✔ 인물·배경 G01 톤 일치', gx + 7, gy + 106);
}

// ============================================================================
// 18) ✏️ PENCIL SKETCH VILLAGE — SCENE H (pencil_village)
// ============================================================================
function renderPencilVillage(ctx, w, h, time, assets, agent) {
  // Warm Sketchbook Ivory Paper Texture
  ctx.fillStyle = '#F5EFE0';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(120, 113, 108, 0.08)';
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 1);
  for (let x = 0; x < w; x += 14) ctx.fillRect(x, 0, 1, h);

  // Soft graphite watercolor sky wash
  const wash = ctx.createLinearGradient(0, 0, 0, h * 0.52);
  wash.addColorStop(0, 'rgba(147, 197, 253, 0.25)');
  wash.addColorStop(1, 'rgba(245, 239, 224, 0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h * 0.52);

  // Cross-hatched pencil rolling hills
  ctx.strokeStyle = '#57534E';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.64);
  for (let x = 0; x <= w; x += 16) {
    ctx.lineTo(x, h * 0.62 - Math.sin(x * 0.014) * 18);
  }
  ctx.stroke();

  // Diagonal graphite hatching strokes across hills
  ctx.strokeStyle = 'rgba(87, 83, 78, 0.34)';
  ctx.lineWidth = 1;
  for (let x = 8; x < w; x += 9) {
    const topY = h * 0.64 - Math.sin(x * 0.014) * 16;
    ctx.beginPath();
    ctx.moveTo(x, topY + 6);
    ctx.lineTo(x - 10, topY + 34);
    ctx.stroke();
  }

  // Hand-sketched Pencil Village Cottages (graphite outlines + colored-pencil accents!)
  const cottages = [
    { x: 42, y: 128, bw: 54, bh: 44, tint: 'rgba(251, 146, 60, 0.28)' },
    { x: 112, y: 114, bw: 62, bh: 54, tint: 'rgba(96, 165, 250, 0.26)' },
    { x: 192, y: 132, bw: 52, bh: 42, tint: 'rgba(74, 222, 128, 0.28)' }
  ];
  for (const c of cottages) {
    ctx.fillStyle = c.tint;
    ctx.fillRect(c.x, c.y, c.bw, c.bh);
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(c.x, c.y, c.bw, c.bh);
    // Double sketchy pencil roof
    ctx.beginPath();
    ctx.moveTo(c.x - 6, c.y + 2);
    ctx.lineTo(c.x + c.bw / 2, c.y - 22);
    ctx.lineTo(c.x + c.bw + 6, c.y + 2);
    ctx.stroke();
    // Cross-hatch roof shading
    for (let rx = c.x + 4; rx < c.x + c.bw - 4; rx += 7) {
      ctx.strokeStyle = 'rgba(41, 37, 36, 0.45)';
      ctx.beginPath(); ctx.moveTo(rx, c.y - 1); ctx.lineTo(rx + 4, c.y - 10); ctx.stroke();
    }
    ctx.strokeStyle = '#292524';
    ctx.strokeRect(c.x + 12, c.y + 14, 12, 12);
    ctx.strokeRect(c.x + c.bw - 20, c.y + c.bh - 18, 12, 18);
  }

  // Giant Animated Pixel Pencil sketching in real time!
  const px = 154 + Math.sin(time * 2.4) * 58;
  const py = 104 + Math.cos(time * 4.8) * 8;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-0.55);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, -5, 48, 10);
  ctx.fillStyle = '#EAB308';
  ctx.fillRect(0, 1, 48, 4);
  ctx.fillStyle = '#FDA4AF';
  ctx.fillRect(48, -5, 9, 10);
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(-14, 0); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1C1917';
  ctx.beginPath(); ctx.moveTo(-9, -2); ctx.lineTo(-14, 0); ctx.lineTo(-9, 2); ctx.closePath(); ctx.fill();
  ctx.restore();

  // Interactive user pencil bird/tree sketches
  for (const st of missionInteract.pencilStrokes) {
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(st.x - 8, st.y);
    ctx.quadraticCurveTo(st.x - 3, st.y - 6, st.x, st.y);
    ctx.quadraticCurveTo(st.x + 3, st.y - 6, st.x + 8, st.y);
    ctx.stroke();
  }

  // Agent walking sketchbook lane
  drawAgentSprite(ctx, assets, agent, 90, h - 66, 1.85, 1 + (Math.floor(time * 4) % 2), 0);

  // H01 Tone-Match HUD Card (Right side)
  const hx = w - 144, hy = 46, hw = 134, hh = 108;
  ctx.fillStyle = 'rgba(28, 25, 23, 0.90)';
  ctx.fillRect(hx, hy, hw, hh);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(hx + 0.5, hy + 0.5, hw - 1, hh - 1);
  ctx.fillStyle = '#FEF08A';
  ctx.font = 'bold 6.8px "JetBrains Mono", monospace';
  ctx.fillText('✏️ SCENE H · H01 연필 톤', hx + 7, hy + 13);
  ctx.fillStyle = '#E7E5E4';
  ctx.font = '6px "Pretendard", sans-serif';
  ctx.fillText('• 흑연 해칭 질감 100% 보존', hx + 7, hy + 28);
  ctx.fillText('• 종이 밝기: 242 / 255 (웜톤)', hx + 7, hy + 41);
  ctx.fillText('• 컷 간 채도 편차: Δ 1.4% OK', hx + 7, hy + 54);
  ctx.fillText('• H01 기준 인물·배경 매칭 중', hx + 7, hy + 67);
  ctx.fillStyle = '#4ADE80';
  ctx.font = 'bold 6px "JetBrains Mono", monospace';
  ctx.fillText('✔ FABLE 검수 대기 · 클릭: 스케치', hx + 7, hy + 94);
}

// ============================================================================
// 19) 🎨 G·H TONE GRADING & LAYER EYE-TOGGLE LAB (tone_grading)
// ============================================================================
function renderToneGradingLab(ctx, w, h, time, assets, agent) {
  // Dark Pro Colorist Grading Suite
  ctx.fillStyle = '#090D16';
  ctx.fillRect(0, 0, w, h);

  // Monitor Frame (Left 2/3): Real-Time BEFORE / AFTER Tone-Grading Wipe!
  const mx = 14, my = 44, mw = 264, mh = 136;
  ctx.fillStyle = '#111827';
  ctx.fillRect(mx - 3, my - 3, mw + 6, mh + 6);
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(mx - 2.5, my - 2.5, mw + 5, mh + 5);

  const wipePct = missionInteract.gradingOldEye
    ? 0.88
    : (0.5 + Math.sin(time * 0.9) * 0.24);
  const splitX = mx + Math.round(mw * wipePct);

  // BEFORE side (ungraded washed-out mismatched tone)
  ctx.save();
  ctx.beginPath(); ctx.rect(mx, my, splitX - mx, mh); ctx.clip();
  ctx.fillStyle = '#64748B';
  ctx.fillRect(mx, my, mw, mh * 0.52);
  ctx.fillStyle = '#475569';
  ctx.fillRect(mx, my + mh * 0.52, mw, mh * 0.48);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(mx + 34, my + 50, 56, 48);
  ctx.fillRect(mx + 148, my + 44, 62, 54);
  drawAgentSprite(ctx, assets, agent, mx + 122, my + 98, 1.5, 1, 0);
  ctx.restore();

  // AFTER side (rich G·H matched warm-sea tone!)
  ctx.save();
  ctx.beginPath(); ctx.rect(splitX, my, mx + mw - splitX, mh); ctx.clip();
  const afterSky = ctx.createLinearGradient(0, my, 0, my + mh * 0.55);
  afterSky.addColorStop(0, '#0284C7');
  afterSky.addColorStop(1, '#BAE6FD');
  ctx.fillStyle = afterSky;
  ctx.fillRect(mx, my, mw, mh * 0.55);
  ctx.fillStyle = '#0EA5E9';
  ctx.fillRect(mx, my + mh * 0.55, mw, mh * 0.45);
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(mx + 34, my + 50, 56, 48);
  ctx.fillStyle = '#EA580C';
  ctx.fillRect(mx + 30, my + 42, 64, 10);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(mx + 148, my + 44, 62, 54);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(mx + 144, my + 36, 70, 10);
  drawAgentSprite(ctx, assets, agent, mx + 122, my + 98, 1.5, 1, 0);
  ctx.restore();

  // Glowing Wipe Handle Divider
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(splitX - 1, my, 2, mh);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(mx + 4, my + 4, 66, 12);
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 5.8px "JetBrains Mono", monospace';
  ctx.fillText('BEFORE 원본', mx + 8, my + 12);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(mx + mw - 74, my + 4, 70, 12);
  ctx.fillStyle = '#4ADE80';
  ctx.fillText('AFTER G·H보정', mx + mw - 70, my + 12);

  // Right Panel: Photoshop/AE Layer Stack ("예전 레이어는 눈만 끕니다 + 새 이름 저장")
  const lx = 290, ly = 44, lw = 146, lh = 136;
  ctx.fillStyle = '#111827';
  ctx.fillRect(lx, ly, lw, lh);
  ctx.strokeStyle = '#6366F1';
  ctx.strokeRect(lx + 0.5, ly + 0.5, lw - 1, lh - 1);
  ctx.fillStyle = '#A5B4FC';
  ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
  ctx.fillText('📚 LAYERS · 새 이름 저장', lx + 6, ly + 13);

  const layers = [
    { eye: true,  name: 'GH_ToneMatch_v2_NEW', col: '#22D3EE', tag: 'ACTIVE' },
    { eye: true,  name: 'Character_Skin_LUT',  col: '#4ADE80', tag: 'MATCH' },
    { eye: missionInteract.gradingOldEye, name: 'OLD_Base_Layer (원본)', col: '#64748B', tag: missionInteract.gradingOldEye ? 'ON' : 'EYE OFF' }
  ];
  layers.forEach((lr, idx) => {
    const ry = ly + 22 + idx * 24;
    ctx.fillStyle = lr.eye ? 'rgba(30, 41, 59, 0.95)' : 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(lx + 5, ry, lw - 10, 20);
    ctx.strokeStyle = lr.eye ? lr.col : '#334155';
    ctx.strokeRect(lx + 5.5, ry + 0.5, lw - 11, 19);
    ctx.fillStyle = lr.eye ? '#FACC15' : '#475569';
    ctx.font = 'bold 7px sans-serif';
    ctx.fillText(lr.eye ? '👁' : '✕', lx + 9, ry + 13);
    ctx.fillStyle = lr.eye ? '#F8FAFC' : '#64748B';
    ctx.font = 'bold 5.5px "JetBrains Mono", monospace';
    ctx.fillText(lr.name, lx + 23, ry + 12);
  });

  // Fable Review -> Opus Fix Pipeline Stamp!
  ctx.fillStyle = 'rgba(34, 197, 94, 0.18)';
  ctx.fillRect(lx + 6, ly + 98, lw - 12, 30);
  ctx.strokeStyle = '#4ADE80';
  ctx.strokeRect(lx + 6.5, ly + 98.5, lw - 13, 29);
  ctx.fillStyle = '#86EFAC';
  ctx.font = 'bold 6px "JetBrains Mono", monospace';
  ctx.fillText('✔ FABLE 검수 → OPUS 수정', lx + 12, ly + 111);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '5.5px "JetBrains Mono", monospace';
  ctx.fillText('💾 SceneGH_v2_graded.psd', lx + 12, ly + 122);

  // Bottom RGB Parade Waveform Scopes
  const wy = 190, wh = 40;
  ctx.fillStyle = '#0B1120';
  ctx.fillRect(14, wy, w - 28, wh);
  ctx.strokeStyle = '#1E293B';
  ctx.strokeRect(14.5, wy + 0.5, w - 29, wh - 1);
  const channels = ['#EF4444', '#22C55E', '#38BDF8'];
  for (let ch = 0; ch < 3; ch++) {
    const bx = 22 + ch * 136;
    ctx.fillStyle = channels[ch];
    for (let i = 0; i < 40; i++) {
      const barH = 6 + Math.round((Math.sin(i * 0.25 + time * 2.2 + ch * 2) * 0.5 + 0.5) * 24);
      ctx.fillRect(bx + i * 3, wy + wh - 4 - barH, 2, barH);
    }
  }
}

// ============================================================================
// 20) 🐍 PYTHON LIVE SCRIPT & TENSOR EXECUTION FORGE (python_forge)
// ============================================================================
function renderPythonForge(ctx, w, h, time, assets, agent) {
  // Deep IDE Midnight Navy Backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#071021');
  bg.addColorStop(1, '#050914');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle circuit grid
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

  // Left: Giant Live Scrolling Python Code IDE Monitor (Fable TOP 3 #3: large crisp 5 lines bound to REAL live task!)
  const ix = 14, iy = 42, iw = 252, ih = 142;
  ctx.fillStyle = '#0B1324';
  ctx.fillRect(ix, iy, iw, ih);
  ctx.strokeStyle = '#3B82F6';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(ix + 0.5, iy + 0.5, iw - 1, ih - 1);

  const liveCmd = String(agent?.activity?.detail || 'pipeline_exec.py').slice(0, 26);
  const liveProj = String(agent?.project || 'foundry').replace(/\s+/g, '_').slice(0, 16);
  const livePct = agent?.eta?.progressPct ?? Math.min(96, Math.max(18, Math.round(agent?.contextPct || 45)));

  // IDE tab header bound to real live task!
  ctx.fillStyle = '#172554';
  ctx.fillRect(ix + 1, iy + 1, iw - 2, 16);
  ctx.fillStyle = '#FACC15';
  ctx.font = 'bold 7.8px "JetBrains Mono", monospace';
  ctx.fillText(`🐍 ${liveCmd.slice(0, 22)} ● RUN`, ix + 7, iy + 12);

  const codeLines = [
    ['proj',  ` = "${liveProj}"`, '#C084FC', '#7DD3FC'],
    ['task',  ` = "${String(agent?.title || 'live_task').slice(0, 18)}"`, '#38BDF8', '#FEF08A'],
    ['step',  ` = "${String(agent?.activity?.label || '실행 중').slice(0, 16)}"`, '#93C5FD', '#86EFAC'],
    ['exec',  `("${liveCmd.slice(0, 20)}")`, '#F59E0B', '#E2E8F0'],
    ['>>>',   ` PROGRESS ${livePct}% · LIVE`, '#4ADE80', '#A7F3D0']
  ];
  const activeLine = Math.floor(time * 2.0) % codeLines.length;
  codeLines.forEach(([kw, rest, c1, c2], idx) => {
    const ly = iy + 36 + idx * 21;
    if (idx === activeLine) {
      ctx.fillStyle = 'rgba(59, 130, 246, 0.24)';
      ctx.fillRect(ix + 3, ly - 13, iw - 6, 17);
    }
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 7.2px "JetBrains Mono", monospace';
    ctx.fillText(String(idx + 1).padStart(2, '0'), ix + 6, ly);
    ctx.fillStyle = c1;
    ctx.font = 'bold 8.4px "JetBrains Mono", monospace';
    ctx.fillText(kw, ix + 22, ly);
    ctx.fillStyle = c2;
    ctx.fillText(rest, ix + 22 + ctx.measureText(kw).width, ly, iw - 30 - ctx.measureText(kw).width);
  });
  if (Math.floor(time * 4) % 2 === 0) {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(ix + iw - 14, iy + 26 + activeLine * 21, 5, 11);
  }

  // Right: Glowing Dual-Serpent Python Emblem + Animated Data-Flow Tensor Nodes!
  const rx = 274, ry = 42, rw = 160, rh = 142;
  ctx.fillStyle = 'rgba(11, 19, 36, 0.92)';
  ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = '#FACC15';
  ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);

  // Stylized Blue & Yellow Interlocking Pixel Python Emblem pulsing at top-right!
  const pcx = rx + rw / 2, pcy = ry + 34;
  const pulse = Math.sin(time * 4) * 2;
  ctx.fillStyle = '#3B82F6';
  ctx.fillRect(pcx - 16, pcy - 14 - pulse * 0.4, 20, 12);
  ctx.fillRect(pcx - 16, pcy - 2, 10, 10);
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(pcx - 12, pcy - 11, 3, 3);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(pcx - 4, pcy + 2 + pulse * 0.4, 20, 12);
  ctx.fillRect(pcx + 6, pcy - 8, 10, 10);
  ctx.fillStyle = '#0F172A'; ctx.fillRect(pcx + 9, pcy + 8, 3, 3);

  // Live Tensor Execution Stages lighting up sequentially!
  const stages = [
    { lbl: '1. LOAD DATA',   col: '#38BDF8' },
    { lbl: '2. GPU KERNEL',  col: '#A855F7' },
    { lbl: '3. VERIFY OUT',  col: '#4ADE80' }
  ];
  const curStage = Math.floor(time * 1.4) % 3;
  stages.forEach((st, idx) => {
    const sy = ry + 64 + idx * 24;
    const on = idx <= curStage;
    ctx.fillStyle = on ? 'rgba(30, 41, 59, 0.96)' : 'rgba(15, 23, 42, 0.5)';
    ctx.fillRect(rx + 10, sy, rw - 20, 18);
    ctx.strokeStyle = on ? st.col : '#334155';
    ctx.strokeRect(rx + 10.5, sy + 0.5, rw - 21, 17);
    ctx.fillStyle = on ? st.col : '#64748B';
    ctx.fillRect(rx + 14, sy + 5, 8, 8);
    ctx.fillStyle = on ? '#F8FAFC' : '#64748B';
    ctx.font = 'bold 6px "JetBrains Mono", monospace';
    ctx.fillText(st.lbl, rx + 28, sy + 11.5);
    if (idx === curStage) {
      ctx.fillStyle = '#FACC15';
      ctx.fillText('RUN', rx + rw - 34, sy + 11.5);
    }
  });

  // Foreground Desk + Agent actively coding Python!
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, h - 62, w, 62);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, h - 62, w, 3);
  drawAgentSprite(ctx, assets, agent, 78, h - 54, 1.85, 3 + (Math.floor(time * 6) % 2), 0);

  // Live stdout console strip bottom-right (synced 1:1 with real progress & command!)
  ctx.fillStyle = '#020617';
  ctx.fillRect(126, h - 54, w - 140, 26);
  ctx.strokeStyle = '#22C55E';
  ctx.strokeRect(126.5, h - 53.5, w - 141, 25);
  ctx.fillStyle = '#4ADE80';
  ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
  ctx.fillText(`$ ${liveCmd.slice(0, 28)}  [${livePct}%]`, 132, h - 42);
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(`stdout: ${String(agent?.activity?.label || 'executing live task').slice(0, 38)}`, 132, h - 32);
}

// Unified Mission Stage Dispatcher (works both Full-Screen AND as a PiP Action Cam!)
export function renderMissionScene(ctx, w, h, missionKey, time, assets, agent, showBanner = true) {
  if (missionKey === 'tower') {
    renderTowerCutaway(ctx, w, h, time, assets, agent, showBanner);
    return;
  }
  if (missionKey === 'fantasy_realm') {
    renderFantasyRealm(ctx, w, h, time, assets, agent, showBanner);
    return;
  }
  if (missionKey === 'robot_factory') {
    renderRobotFactory(ctx, w, h, time, assets, agent, showBanner);
    return;
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  switch (missionKey) {
    case 'vfx_roto':
      renderVfxRoto(ctx, w, h, time, assets, agent);
      break;
    case 'paper_hill':
      renderPaperHill(ctx, w, h, time, assets, agent);
      break;
    case 'audio_studio':
      renderAudioStudio(ctx, w, h, time, assets, agent);
      break;
    case 'seoul_noir':
      renderSeoulNoir(ctx, w, h, time, assets, agent);
      break;
    case 'skill_3d':
      renderSkill3D(ctx, w, h, time, assets, agent);
      break;
    case 'first_person':
      renderFirstPerson(ctx, w, h, time, assets, agent);
      break;
    case 'space':
      renderSpaceMission(ctx, w, h, time, assets, agent);
      break;
    case 'tesla':
      renderTeslaHighway(ctx, w, h, time, assets, agent);
      break;
    case 'github':
      renderGitHubDock(ctx, w, h, time, assets, agent);
      break;
    case 'bug_arena':
      renderBugArena(ctx, w, h, time, assets, agent);
      break;
    case 'memory_vault':
      renderMemoryVault(ctx, w, h, time, assets, agent);
      break;
    case 'higgs_cinema':
      renderHiggsCinema(ctx, w, h, time, assets, agent);
      break;
    case 'tool_armory':
      renderToolArmory(ctx, w, h, time, assets, agent);
      break;
    case 'night_roof':
      renderNightRoof(ctx, w, h, time, assets, agent);
      break;
    case 'magic_academy':
      renderMagicAcademy(ctx, w, h, time, assets, agent);
      break;
    case 'four_dgs':
      renderFourDgsLab(ctx, w, h, time, assets, agent);
      break;
    case 'seaside_hill':
      renderSeasideHill(ctx, w, h, time, assets, agent);
      break;
    case 'pencil_village':
      renderPencilVillage(ctx, w, h, time, assets, agent);
      break;
    case 'tone_grading':
      renderToneGradingLab(ctx, w, h, time, assets, agent);
      break;
    case 'python_forge':
      renderPythonForge(ctx, w, h, time, assets, agent);
      break;
    default:
      renderVfxRoto(ctx, w, h, time, assets, agent);
      break;
  }
  if (showBanner) {
    drawMissionBanner(ctx, w, h, missionKey, agent, time);
    // Dedicated "🏝️ 군도 복귀" button cleanly tucked at top-left below banner (NEVER covers bottom terminal boxes!)
    const bx = 10, by = 46, bw = 58, bh = 16;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#76B900';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    ctx.fillStyle = '#BEF264';
    ctx.font = 'bold 7px "JetBrains Mono", monospace';
    ctx.fillText('🏝️ 군도 복귀', bx + 5, by + 11);

    // Interactive toast feedback
    if (missionInteract.lastToastTimer > 0) {
      missionInteract.lastToastTimer = Math.max(0, missionInteract.lastToastTimer - 0.016);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(w / 2 - 90, 44, 180, 16);
      ctx.strokeStyle = '#FACC15';
      ctx.strokeRect(w / 2 - 90, 44, 180, 16);
      ctx.fillStyle = '#FEF08A';
      ctx.font = 'bold 7px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(missionInteract.lastToast, w / 2, 55);
      ctx.textAlign = 'left';
    }
  }
  ctx.restore();
}
