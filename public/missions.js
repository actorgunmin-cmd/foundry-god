import { guardedRender } from './renderGuard.js';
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
import { hasHd2dAsset, renderHd2dStage, interactHd2d } from './hd2dStage.js';
import { drawHudMissionBanner, drawHudToast, drawHudPlaque } from './hud9slice.js';
import { bevelFrame } from './missionPixelKit.js';
import { craftMagicAcademy, craftHiggsCinema, craftMemoryVault, craftToolArmory, craftSkillForge, craftAudioStudio, craftTeslaHighway } from './missionCraftWorlds.js';

export const MISSION_META = {
  hq:            { key: 'hq',            icon: '🏢', label: 'FOUNDRY HQ',      sub: 'GPU 파운드리 & 메인 스튜디오' },
  tower:         { key: 'tower',         icon: '🏬', label: '3층 AI 타워',     sub: '3F클로드·2F코덱스·1F지피티 / 작업실·휴게실·화장실·흡연장' },
  fantasy_realm: { key: 'fantasy_realm', icon: '🏰', label: '판타지 왕국',     sub: '몬스터 던전 · 모험가 여관 · 용사 훈련장' },
  robot_factory: { key: 'robot_factory', icon: '🤖', label: '메카 로봇 공장',  sub: '클로드(머리)·제미나이(팔)·코덱스(다리) 조립 발사!' },
  vfx_roto:     { key: 'vfx_roto',     icon: '🎬', label: 'VFX 로토 스테이지', sub: '시네마 키잉 & VFX 로토스코핑' },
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
  higgs_cinema:  { key: 'higgs_cinema',  icon: '🎥', label: '시네마 극장',      sub: '심야 영사기 시사회관 & 팝콘 폭죽' },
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
  // HD-2D PBR diorama worlds get their own click FX (ripples, crystal-node bursts…) + 9-slice toast
  const hd = interactHd2d(missionKey, wx, wy);
  if (hd) {
    missionInteract.lastToast = hd.toast;
    missionInteract.lastToastTimer = TOAST_DURATION;
    return { sound: hd.sound, gp: hd.gp };
  }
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

// Filled bevelled pixel frame in the current strokeStyle — replaces every legacy 1px strokeRect outline.
function pixelFrame(ctx, x, y, w, h) {
  const col = typeof ctx.strokeStyle === 'string' ? ctx.strokeStyle : '#94A3B8';
  if (/^#[0-9a-f]{6}$/i.test(col)) { bevelFrame(ctx, x, y, w, h, col, 2); return; }
  ctx.save();
  ctx.fillStyle = col;
  const X = Math.round(x), Y = Math.round(y), Wd = Math.round(w), Hd = Math.round(h);
  ctx.fillRect(X, Y, Wd, 2); ctx.fillRect(X, Y + Hd - 2, Wd, 2); ctx.fillRect(X, Y, 2, Hd); ctx.fillRect(X + Wd - 2, Y, 2, Hd);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(X + 2, Y + Hd - 3, Wd - 4, 1); ctx.fillRect(X + Wd - 3, Y + 2, 1, Hd - 4);
  ctx.restore();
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

function _clipMissionText(ctx, text, maxW) {
  const s = String(text || '');
  if (!s || ctx.measureText(s).width <= maxW) return s;
  let lo = 0, hi = s.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (ctx.measureText(s.slice(0, mid) + '…').width <= maxW) lo = mid;
    else hi = mid - 1;
  }
  return lo > 0 ? s.slice(0, lo) + '…' : '…';
}

function drawMissionBanner(ctx, w, h, missionKey, agent, time) {
  const meta = MISSION_META[missionKey] || MISSION_META.hq;
  const provider = agent?.provider || 'claude';
  const theme = BRAND_THEMES[provider] || BRAND_THEMES.claude;
  const actionTxt = agent
    ? `${agent.activity?.icon || '⚡'} ${agent.activity?.label || '작업 진행 중'}${agent.activity?.detail ? ' — ' + agent.activity.detail : ''}`
    : `${meta.icon} ${meta.sub}`;
  // Sculpted-brass 9-slice HUD (assets/ui/hud-plaque-9slice.png) — zero 1px strokeRect outlines.
  drawHudMissionBanner(ctx, w, h, {
    title: meta.label,
    sub: agent ? `${theme.koName} · ${agent.title}` : meta.sub,
    accent: theme.primary,
    ctxPct: agent?.contextPct,
    ticker: actionTxt,
    time,
    emblem: (c, x, y) => drawBrandEmblem(c, provider, x, y, 1.15)
  });
}

const TOAST_DURATION = 2.2;
function drawMissionToast(ctx, w) {
  if (missionInteract.lastToastTimer <= 0) return;
  missionInteract.lastToastTimer = Math.max(0, missionInteract.lastToastTimer - 0.016);
  drawHudToast(ctx, w / 2, 44, missionInteract.lastToast, missionInteract.lastToastTimer / TOAST_DURATION, { fontPx: 7, maxW: w * 0.6 });
}

// ════════════════════════════════════════════════════════════════
// 1. 3D SKILL FORGE (Rotating 3D Wireframe Cube, Crystals & Hologram Grid)
// ════════════════════════════════════════════════════════════════
function renderSkill3D(ctx, w, h, time, assets, agent) {
  const provider = agent?.provider || 'claude';
  const theme = BRAND_THEMES[provider] || BRAND_THEMES.claude;
  const ctxPct = agent?.contextPct ?? 50;
  const speed = 1 + (ctxPct / 100) * 1.4;
  // Solid flat-shaded forge core + shell, reactor ring, faceted skill gems, textured hex grating — no wireframes.
  craftSkillForge(ctx, w, h, time, assets, agent, theme, speed, drawAgentSprite);
}

const _povImgCache = new Map();
function getPovImage(url) {
  if (!url || typeof Image === 'undefined') return null;
  let entry = _povImgCache.get(url);
  if (!entry) {
    const img = new Image();
    entry = { img, loaded: false };
    img.onload = () => { entry.loaded = true; };
    img.src = url;
    _povImgCache.set(url, entry);
  }
  return entry.loaded ? entry.img : null;
}

// ════════════════════════════════════════════════════════════════
// 2. 1ST-PERSON WORKSTATION POV (3D Sculpted Studio Monitors + Stand + Rich Visual Gaze)
// ════════════════════════════════════════════════════════════════
function _draw3DMonitorBody(ctx, x, y, w, h, accent, isBusy) {
  ctx.save();
  // Monitor Stand Neck & Weighted Brushed-Steel Base resting on desk!
  const standW = Math.round(w * 0.16), standX = Math.round(x + (w - standW) / 2);
  const neckH = 18;
  ctx.fillStyle = '#0b101b';
  ctx.fillRect(standX - 1, y + h, standW + 2, neckH);
  const neckG = ctx.createLinearGradient(standX, y + h, standX + standW, y + h);
  neckG.addColorStop(0, '#334155'); neckG.addColorStop(0.5, '#64748b'); neckG.addColorStop(1, '#1e293b');
  ctx.fillStyle = neckG;
  ctx.fillRect(standX, y + h, standW, neckH - 2);
  // Weighted metallic footplate + contact shadow on desk
  const baseW = Math.round(w * 0.44), baseX = Math.round(x + (w - baseW) / 2);
  const baseY = y + h + neckH - 4;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.fillRect(baseX - 3, baseY + 4, baseW + 6, 4);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(baseX, baseY, baseW, 6);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(baseX + 2, baseY, baseW - 4, 1.5);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(baseX, baseY + 4.5, baseW, 1.5);

  // Rear 3D chassis depth extrude + cast drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
  ctx.fillRect(x + 4, y + 6, w, h);
  ctx.fillStyle = '#0d1320';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 8);
  // Brushed gunmetal outer bezel with warm chamfered top-left highlight & deep bottom chin
  const bezelG = ctx.createLinearGradient(x, y, x, y + h + 6);
  bezelG.addColorStop(0, '#36435a');
  bezelG.addColorStop(0.12, '#1e2738');
  bezelG.addColorStop(0.88, '#141b29');
  bezelG.addColorStop(1, '#0c111b');
  ctx.fillStyle = bezelG;
  ctx.fillRect(x - 2, y - 2, w + 4, h + 6);
  // Crisp brass-titanium top bevel & corner rivets (ZERO floating side diamond dots!)
  ctx.fillStyle = '#d4a853';
  ctx.fillRect(x - 2, y - 2, w + 4, 1.5);
  ctx.fillStyle = 'rgba(254, 243, 199, 0.45)';
  ctx.fillRect(x, y - 1, w, 1);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(x - 2, y + h + 3, w + 4, 1.5);
  // Recessed inner display well
  ctx.fillStyle = '#050912';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 5);
  // Bottom chin logo pill + active power LED
  ctx.fillStyle = '#475569';
  ctx.fillRect(Math.round(x + w / 2 - 12), y + h - 0.5, 24, 2);
  ctx.fillStyle = isBusy ? '#22c55e' : '#f59e0b';
  ctx.fillRect(x + w - 12, y + h - 0.5, 4, 2);
  // Subtle accent glow strip tucked along top inner bezel
  ctx.fillStyle = accent || '#e9bc70';
  ctx.globalAlpha = 0.72;
  ctx.fillRect(Math.round(x + w * 0.34), y - 2, Math.round(w * 0.32), 1.5);
  ctx.restore();
}

// ── POV monitor work panes, one per tool subtype (driven by agent.activity.kind) ──
// Used by the command deck DEMO relay and by any agent that reports activity.kind.
function _paneBase(ctx, x, y, w, h, title, accent) {
  ctx.fillStyle = '#0b1324';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.fillRect(x, y, w, 11);
  ctx.fillStyle = accent;
  ctx.fillRect(x + 5, y + 4, 4, 4);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 6.4px "JetBrains Mono", monospace';
  ctx.fillText(title, x + 13, y + 8.2);
}
function _bar(ctx, x, y, w, h, pct, col) {
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = col;
  ctx.fillRect(x, y, Math.max(1, Math.round(w * Math.min(1, pct))), h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(x, y, Math.max(1, Math.round(w * Math.min(1, pct))), 1);
}
const POV_WORK_PANES = {
  install(ctx, x, y, w, h, t) {
    _paneBase(ctx, x, y, w, h, 'PACKAGES · npm install', '#38BDF8');
    const pk = ['three@0.170.0', 'zod@3.23.8', 'esbuild@0.24.0'];
    pk.forEach((p, i) => {
      const ry = y + 18 + i * 11;
      const pct = Math.min(1, ((t * 0.55 + i * 0.27) % 1.3));
      ctx.fillStyle = pct >= 1 ? '#4ADE80' : '#7DD3FC';
      ctx.font = 'bold 6.6px "JetBrains Mono", monospace';
      ctx.fillText(`${pct >= 1 ? '✓' : '↓'} ${p}`, x + 6, ry + 5);
      _bar(ctx, x + w * 0.5, ry, w * 0.46, 5, pct, pct >= 1 ? '#22C55E' : '#38BDF8');
    });
  },
  build(ctx, x, y, w, h, t) {
    _paneBase(ctx, x, y, w, h, 'BUILD · npm run build', '#F59E0B');
    const st = ['compile', 'bundle', 'minify', 'emit'];
    const cur = Math.floor(t * 1.2) % 5;
    const bw = (w - 12 - 3 * 6) / 4;
    st.forEach((name, i) => {
      const bx = x + 6 + i * (bw + 6), by = y + 18;
      const done = i < cur;
      ctx.fillStyle = done ? '#B45309' : i === cur ? '#78350F' : '#1e293b';
      ctx.fillRect(bx, by, bw, 14);
      if (i === cur) _bar(ctx, bx, by + 12, bw, 2, (t * 1.2) % 1, '#FDE68A');
      ctx.fillStyle = done ? '#FEF3C7' : '#94A3B8';
      ctx.font = 'bold 6.2px "JetBrains Mono", monospace';
      ctx.fillText(`${done ? '✓ ' : ''}${name}`, bx + 4, by + 9);
    });
    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 6.6px "JetBrains Mono", monospace';
    ctx.fillText(cur >= 4 ? '✓ 번들 412 KB  · 2.4s' : `▸ ${st[cur]} …`, x + 6, y + h - 6);
  },
  test(ctx, x, y, w, h, t) {
    _paneBase(ctx, x, y, w, h, 'TESTS · --reporter dot', '#4ADE80');
    const total = 48, shown = Math.min(total, Math.floor((t * 14) % 70));
    for (let i = 0; i < total; i++) {
      const cx = x + 8 + (i % 16) * ((w - 16) / 16), cy = y + 18 + Math.floor(i / 16) * 8;
      ctx.fillStyle = i < shown ? '#22C55E' : '#1e293b';
      ctx.fillRect(Math.round(cx), cy, 5, 5);
    }
    ctx.fillStyle = shown >= total ? '#4ADE80' : '#E2E8F0';
    ctx.font = 'bold 6.8px "JetBrains Mono", monospace';
    ctx.fillText(`PASS ${shown}/${total}  ·  FAIL 0`, x + 6, y + h - 6);
  },
  git(ctx, x, y, w, h, t) {
    _paneBase(ctx, x, y, w, h, 'GIT · main', '#F472B6');
    const ly = y + 24;
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 10, ly - 1, w - 20, 2);
    ctx.fillStyle = '#9D174D';
    ctx.fillRect(x + w * 0.45, ly + 9, w * 0.4, 2);
    const nodes = 6, lit = Math.floor(t * 1.5) % (nodes + 2);
    for (let i = 0; i < nodes; i++) {
      const nx = x + 14 + i * ((w - 28) / (nodes - 1));
      ctx.fillStyle = i < lit ? '#F472B6' : '#475569';
      ctx.beginPath(); ctx.arc(nx, ly, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#FBCFE8';
    ctx.font = 'bold 6.6px "JetBrains Mono", monospace';
    ctx.fillText(lit > nodes ? '✓ pushed  main → origin/main' : '▸ git push origin main …', x + 6, y + h - 6);
  },
  search(ctx, x, y, w, h, t, theme, detail) {
    _paneBase(ctx, x, y, w, h, 'SEARCH · ripgrep', '#A78BFA');
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(x + 6, y + 14, w - 12, 10);
    ctx.fillStyle = '#DDD6FE';
    ctx.font = 'bold 6.4px "JetBrains Mono", monospace';
    const q = String(detail || 'rg "applyState"').slice(0, 44);
    ctx.fillText(q + (Math.floor(t * 2) % 2 ? '▌' : ''), x + 9, y + 21);
    const hits = ['상태 반영 모듈 · 일치 6건', '월드 동기화 모듈 · 일치 5건', 'POV 렌더 모듈 · 일치 3건'];
    hits.forEach((line, i) => {
      if (i > Math.floor(t * 2) % 4) return;
      ctx.fillStyle = i === 0 ? '#FDE68A' : '#A5B4FC';
      ctx.fillText(line, x + 9, y + 33 + i * 8);
    });
  },
  edit(ctx, x, y, w, h, t) {
    _paneBase(ctx, x, y, w, h, 'DIFF · 렌더 모듈', '#FB923C');
    const lines = [
      ['-', '  const drops = 58;', '#FCA5A5', 'rgba(239,68,68,0.16)'],
      ['+', '  const drops = level * 48;', '#86EFAC', 'rgba(34,197,94,0.16)'],
      ['+', '  drawSplash(ctx, sx, sy);', '#86EFAC', 'rgba(34,197,94,0.16)'],
      [' ', '  ctx.restore();', '#94A3B8', null]
    ];
    const n = 1 + Math.floor(t * 1.6) % (lines.length + 1);
    lines.slice(0, n).forEach(([sig, code, col, bg], i) => {
      const ry = y + 14 + i * 8;
      if (bg) { ctx.fillStyle = bg; ctx.fillRect(x + 4, ry, w - 8, 8); }
      ctx.fillStyle = col;
      ctx.font = 'bold 6.4px "JetBrains Mono", monospace';
      ctx.fillText(`${sig} ${code}`, x + 8, ry + 6);
    });
  },
  image(ctx, x, y, w, h, t) {
    _paneBase(ctx, x, y, w, h, 'IMAGE REVIEW · 1080×1440', '#22D3EE');
    const checks = ['겹침 없음', '잘림 없음', '대비 4.5:1 이상'];
    checks.forEach((c, i) => {
      const ok = i <= Math.floor(t * 1.4) % 4 - 1;
      ctx.fillStyle = ok ? '#67E8F9' : '#64748B';
      ctx.font = 'bold 6.8px "Pretendard", "JetBrains Mono", sans-serif';
      ctx.fillText(`${ok ? '✓' : '○'} ${c}`, x + 8, y + 21 + i * 9);
    });
  },
  dispatch(ctx, x, y, w, h, t) {
    _paneBase(ctx, x, y, w, h, 'SUBAGENT · dispatch', '#FDBA74');
    const p = (t * 0.6) % 1;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 12, y + 24, w - 24, 3);
    ctx.fillStyle = '#FDBA74';
    ctx.beginPath(); ctx.arc(x + 12 + (w - 24) * p, y + 25.5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FED7AA';
    ctx.font = 'bold 6.6px "Pretendard", "JetBrains Mono", sans-serif';
    ctx.fillText('부모 → 서브 · 테스트 픽스처 작성', x + 8, y + h - 6);
  }
};

function renderFirstPerson(ctx, w, h, time, assets, agent) {
  const provider = agent?.provider || 'gemini';
  const theme = BRAND_THEMES[provider] || BRAND_THEMES.gemini;
  const isBusy = Boolean(agent?.isBusy);
  const actionLabel = String(agent?.activity?.label || (isBusy ? '작업 실행 중' : '대기 중'));
  const actionDetail = String(agent?.activity?.detail || '');
  const project = String(agent?.project || 'FOUNDRY STUDIO');
  const phase = String(agent?.phase || 'coding');

  // Warm Acoustic Walnut Wood Slat Studio Wall for genuine tactile depth!
  const bg = ctx.createLinearGradient(0, 0, 0, h - 58);
  bg.addColorStop(0, '#1e1612');
  bg.addColorStop(0.55, '#2b1f18');
  bg.addColorStop(1, '#1c1410');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Warm walnut wood acoustic slats with dark felt grooves between them
  for (let sx = 6; sx < w; sx += 12) {
    ctx.fillStyle = '#3a291e';
    ctx.fillRect(sx, 24, 7, h - 82);
    ctx.fillStyle = 'rgba(245, 208, 135, 0.08)';
    ctx.fillRect(sx, 24, 1.5, h - 82);
    ctx.fillStyle = '#120d0a';
    ctx.fillRect(sx + 7, 24, 5, h - 82);
  }
  // Overhead warm studio bias light behind monitors
  const lamp = ctx.createRadialGradient(w * 0.46, 86, 16, w * 0.46, 118, 220);
  lamp.addColorStop(0, 'rgba(254, 230, 168, 0.16)');
  lamp.addColorStop(0.55, 'rgba(56, 189, 248, 0.08)');
  lamp.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, w, h);

  // Foreground Oak Workstation Desk Surface with plank grain, bevel edge & rich studio props!
  const deskY = h - 62;
  const deskG = ctx.createLinearGradient(0, deskY, 0, h);
  deskG.addColorStop(0, '#5a3f2d');
  deskG.addColorStop(0.12, '#473123');
  deskG.addColorStop(0.85, '#35241a');
  deskG.addColorStop(1, '#241811');
  ctx.fillStyle = deskG;
  ctx.fillRect(0, deskY, w, h - deskY);
  // Subtle oak wood grain lines + front bevel rim
  ctx.fillStyle = '#75533c';
  ctx.fillRect(0, deskY, w, 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let gy = deskY + 10; gy < h; gy += 11) ctx.fillRect(0, gy, w, 1);

  // Stitched Obsidian Desk Mat spanning under keyboard & mouse
  ctx.fillStyle = '#141a26';
  ctx.fillRect(36, deskY + 14, 238, 34);
  ctx.fillStyle = '#253147';
  ctx.fillRect(38, deskY + 15, 234, 1);
  ctx.fillStyle = '#0a0e16';
  ctx.fillRect(38, deskY + 46, 234, 1.5);

  // Sculpted Tilted Mechanical Keyboard + Braided Coiled Cable + Backlit Keycaps
  ctx.fillStyle = '#0b101b';
  ctx.fillRect(50, deskY + 20, 152, 22);
  ctx.fillStyle = '#283548';
  ctx.fillRect(51, deskY + 20, 150, 2);
  // Coiled USB cable leading back toward monitor
  ctx.fillStyle = '#94a3b8';
  for (let c = 0; c < 8; c++) ctx.fillRect(114 + c * 3, deskY + 15, 2, 4);
  ctx.fillStyle = '#475569';
  ctx.fillRect(126, deskY + 10, 2, 6);
  // Keycaps (3 crisp staggered rows!)
  for (let r = 0; r < 3; r++) {
    const cnt = r === 2 ? 10 : 14;
    for (let k = 0; k < cnt; k++) {
      const kw = (r === 2 && k === 4) ? 26 : 8;
      const kx = 54 + k * 10 + (r === 2 && k > 4 ? 18 : 0);
      const ky = deskY + 23 + r * 5.5;
      ctx.fillStyle = '#1e293b'; ctx.fillRect(kx, ky, kw, 4.5);
      ctx.fillStyle = '#475569'; ctx.fillRect(kx + 0.5, ky, kw - 1, 1.5);
    }
  }
  if (isBusy) {
    const activeK = Math.floor(time * 10) % 14;
    ctx.fillStyle = theme.light;
    ctx.fillRect(54 + activeK * 10, deskY + 23, 8, 4.5);
  }

  // Ergonomic Wireless Studio Mouse on right of desk mat
  ctx.fillStyle = '#0f172a'; ctx.fillRect(222, deskY + 23, 18, 16);
  ctx.fillStyle = '#334155'; ctx.fillRect(223, deskY + 23, 16, 7);
  ctx.fillStyle = '#64748b'; ctx.fillRect(230, deskY + 25, 2, 4); // scroll wheel
  ctx.fillStyle = theme.primary; ctx.fillRect(225, deskY + 37, 12, 1.5);

  // Ceramic Coffee Mug with animated rising pixel steam on right desk edge!
  const mugX = 398, mugY = deskY + 14;
  ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.fillRect(mugX + 2, mugY + 18, 16, 4);
  ctx.fillStyle = '#e2e8f0'; ctx.fillRect(mugX, mugY, 16, 18);
  ctx.fillStyle = '#cbd5e1'; ctx.fillRect(mugX + 12, mugY, 4, 18);
  ctx.fillStyle = '#78350f'; ctx.fillRect(mugX + 2, mugY + 2, 12, 3); // espresso top
  ctx.fillStyle = '#e2e8f0'; ctx.fillRect(mugX + 16, mugY + 4, 4, 9);
  ctx.fillStyle = '#35241a'; ctx.fillRect(mugX + 16, mugY + 6, 2, 5);
  // Rising steam wisps
  for (let s = 0; s < 2; s++) {
    const sy = mugY - 4 - ((time * 10 + s * 6) % 12);
    const sx = mugX + 5 + s * 5 + Math.sin(time * 4 + s) * 1.5;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.36)';
    ctx.fillRect(Math.round(sx), Math.round(sy), 2, 3);
  }

  // Dual Compact Studio Monitor Speakers flanking desk edges (left & right!)
  for (const spX of [6, w - 26]) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(spX, deskY - 4, 20, 28);
    ctx.fillStyle = '#334155'; ctx.fillRect(spX + 1, deskY - 3, 18, 2);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(spX + 3, deskY + 1, 14, 10);
    ctx.fillStyle = '#d4a853'; ctx.fillRect(spX + 7, deskY + 4, 6, 4); // brass woofer cone
    ctx.fillStyle = '#1e293b'; ctx.fillRect(spX + 5, deskY + 14, 10, 7);
    ctx.fillStyle = '#64748b'; ctx.fillRect(spX + 8, deskY + 16, 4, 3);
  }

  // LEFT MAIN 3D STUDIO MONITOR (with real stand neck, weighted base, recessed screen & glass sheen!)
  const mx = 22, my = 40, mw = 258, mh = 152;
  _draw3DMonitorBody(ctx, mx, my, mw, mh, theme.primary, isBusy);
  // Tiny yellow sticky note tucked onto bottom-left monitor chin
  ctx.fillStyle = '#fde047'; ctx.fillRect(mx + 12, my + mh - 5, 16, 12);
  ctx.fillStyle = '#ca8a04'; ctx.fillRect(mx + 14, my + mh - 2, 10, 1.2); ctx.fillRect(mx + 14, my + mh + 1, 8, 1.2);

  ctx.save();
  ctx.beginPath(); ctx.rect(mx + 3, my + 3, mw - 6, mh - 7); ctx.clip();
  ctx.fillStyle = '#080e1b';
  ctx.fillRect(mx + 3, my + 3, mw - 6, mh - 7);

  // Monitor Top Telemetry Strip
  ctx.fillStyle = '#131f36';
  ctx.fillRect(mx + 3, my + 3, mw - 6, 18);
  ctx.fillStyle = isBusy ? '#22C55E' : '#94A3B8';
  ctx.fillRect(mx + 9, my + 9.5, 5, 5);
  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 8px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText(_clipMissionText(ctx, `WORKSTATION · ${theme.koName} · ${project}`, mw - 28), mx + 18, my + 14.5);

  // Crisp Readable Live Terminal / Work Stream Rows
  const modeIcon = phase === 'coding' ? '✏️' : phase === 'search' ? '🔍' : phase === 'ship_deploy' ? '🚀' : phase === 'debug_combat' ? '⚔️' : '💻';
  const isError = agent?.state === 'error';
  const statTxt = isError ? '⚠ ERROR' : isBusy ? '● ACTIVE' : '○ READY';
  const statCol = isError ? '#F87171' : isBusy ? '#4ADE80' : '#94A3B8';
  const rows = [
    { prefix: 'PROJ', text: project, col: '#7DD3FC' },
    { prefix: 'TASK', text: `${modeIcon} ${actionLabel}`, col: '#FEF08A' },
    { prefix: 'STEP', text: actionDetail || (isError ? '실행 중 오류 발생 · 복구 대기' : isBusy ? '실시간 연산 스트림 처리 중...' : '다음 작업 명령 대기 중'), col: '#E2E8F0' },
    { prefix: 'STAT', text: `${statTxt}${Number.isFinite(agent?.contextPct) ? `  ·  CTX ${agent.contextPct}%` : ''}`, col: statCol }
  ];
  const workKind = isBusy && POV_WORK_PANES[agent?.activity?.kind] ? agent.activity.kind : null;
  if (workKind) rows.length = 3; // make room for the subtype work pane
  rows.forEach((r, idx) => {
    const ry = my + 35 + idx * (workKind ? 20 : 24);
    if (idx === 1 && isBusy) {
      ctx.fillStyle = 'rgba(212, 168, 83, 0.14)';
      ctx.fillRect(mx + 6, ry - 11, mw - 12, 18);
    }
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 7.2px "JetBrains Mono", monospace';
    ctx.fillText(r.prefix, mx + 10, ry);
    ctx.fillStyle = r.col;
    ctx.font = 'bold 8px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(_clipMissionText(ctx, r.text, mw - 54), mx + 40, ry);
  });

  // Subtype work pane (install/build/test/git/search/edit/image) or the idle activity bar
  const barY = my + mh - 24;
  if (workKind) POV_WORK_PANES[workKind](ctx, mx + 8, my + 80, mw - 16, mh - 90, time, theme, actionDetail);
  else ctx.fillStyle = '#0f172a';
  if (!workKind) ctx.fillRect(mx + 8, barY, mw - 16, 14);
  for (let i = 0; i < (workKind ? 0 : 22); i++) {
    const bh = isBusy ? (3 + Math.round((Math.sin(time * 7 + i * 0.65) * 0.5 + 0.5) * 9)) : 2;
    ctx.fillStyle = i % 3 === 0 ? '#E9BC70' : theme.primary;
    ctx.fillRect(mx + 12 + i * 10.5, barY + 12 - bh, 6.5, bh);
  }
  // Crisp glass diagonal reflection sheen across display surface
  ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.beginPath();
  ctx.moveTo(mx + 3, my + 3); ctx.lineTo(mx + 96, my + 3); ctx.lineTo(mx + 32, my + mh - 4); ctx.lineTo(mx + 3, my + mh - 4);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // RIGHT 3D VISUAL GAZE MONITOR (Sculpted bezel + stand + rich live diorama/code-diff viewport!)
  const rx = 290, ry = 40, rw = 136, rh = 152;
  _draw3DMonitorBody(ctx, rx, ry, rw, rh, '#e9bc70', isBusy);
  ctx.save();
  ctx.beginPath(); ctx.rect(rx + 3, ry + 3, rw - 6, rh - 7); ctx.clip();
  ctx.fillStyle = '#0a1120';
  ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 7);

  // Header
  ctx.fillStyle = '#131f36';
  ctx.fillRect(rx + 3, ry + 3, rw - 6, 17);
  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 7.2px "JetBrains Mono", "Pretendard", sans-serif';
  ctx.fillText('👁️ VISUAL GAZE', rx + 8, ry + 13.5);

  // Upper Inspection Frame (Real inspected image if available, else detailed miniature pixel diorama/IDE preview!)
  const vx = rx + 8, vy = ry + 24, vw = rw - 16, vh = 68;
  ctx.fillStyle = '#0e172a';
  ctx.fillRect(vx, vy, vw, vh);
  const liveImg = getPovImage(agent?.inspectedImage?.url);
  if (liveImg) {
    const sc = Math.min(vw / liveImg.naturalWidth, vh / liveImg.naturalHeight);
    const dw = liveImg.naturalWidth * sc, dh = liveImg.naturalHeight * sc;
    ctx.drawImage(liveImg, vx + (vw - dw) / 2, vy + (vh - dh) / 2, dw, dh);
  } else {
    // Rich detailed miniature Foundry Scene + Live Code Diff Preview (ZERO flat orange/grey placeholder boxes!)
    const miniSky = ctx.createLinearGradient(0, vy, 0, vy + 36);
    miniSky.addColorStop(0, '#0c2340'); miniSky.addColorStop(1, '#1e3a5f');
    ctx.fillStyle = miniSky; ctx.fillRect(vx + 2, vy + 2, vw - 4, 34);
    // Miniature glowing horizon + island spires + pixel stars
    ctx.fillStyle = '#fef08a';
    for (let st = 0; st < 6; st++) ctx.fillRect(vx + 8 + st * 18, vy + 5 + (st % 2) * 5, 1.5, 1.5);
    ctx.fillStyle = '#2a3d5a';
    ctx.fillRect(vx + 10, vy + 20, 14, 16); ctx.fillRect(vx + 28, vy + 14, 18, 22);
    ctx.fillRect(vx + 52, vy + 18, 16, 18); ctx.fillRect(vx + 74, vy + 12, 22, 24);
    ctx.fillStyle = '#fde047';
    for (let wy = 0; wy < 3; wy++) {
      ctx.fillRect(vx + 31, vy + 17 + wy * 5, 3, 2); ctx.fillRect(vx + 38, vy + 17 + wy * 5, 3, 2);
      ctx.fillRect(vx + 78, vy + 15 + wy * 5, 4, 2); ctx.fillRect(vx + 86, vy + 15 + wy * 5, 4, 2);
    }
    // Lower half: crisp miniature syntax-highlighted shader/code diff rows!
    ctx.fillStyle = '#090f1d'; ctx.fillRect(vx + 2, vy + 37, vw - 4, vh - 39);
    const syn = [
      ['#38bdf8', 22, '#f8fafc', 46],
      ['#4ade80', 14, '#fde68a', 60],
      ['#c084fc', 28, '#93c5fd', 38],
      ['#fb923c', 18, '#e2e8f0', 52]
    ];
    syn.forEach(([c1, w1, c2, w2], si) => {
      const sy = vy + 41 + si * 6;
      ctx.fillStyle = '#334155'; ctx.fillRect(vx + 6, sy, 6, 3);
      ctx.fillStyle = c1; ctx.fillRect(vx + 15, sy, w1, 3);
      ctx.fillStyle = c2; ctx.fillRect(vx + 18 + w1, sy, Math.min(w2, vw - 24 - w1), 3);
    });
  }
  // Emit active eye gaze beam ONLY when inspecting an image or actively searching/reading!
  const gazeActive = Boolean(liveImg) || agent?.activity?.action === 'read' || agent?.activity?.action === 'search' || phase === 'search';
  const gx = vx + vw * (0.5 + (gazeActive ? Math.sin(time * 1.9) * 0.28 : 0));
  const gy = vy + vh * (0.5 + (gazeActive ? Math.cos(time * 1.4) * 0.24 : 0.12));
  ctx.strokeStyle = gazeActive ? '#FACC15' : 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(gx, gy, gazeActive ? 7 : 5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = gazeActive ? '#FEF08A' : '#94A3B8';
  ctx.fillRect(Math.round(gx - 1), Math.round(gy - 1), 2, 2);

  if (gazeActive) {
    const eyeX = rx + rw / 2, eyeY = ry + rh - 32;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beamGrad = ctx.createLinearGradient(eyeX, eyeY, gx, gy);
    beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0.52)');
    beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0.14)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(eyeX - 3, eyeY);
    ctx.lineTo(gx - 11, gy);
    ctx.lineTo(gx + 11, gy);
    ctx.lineTo(eyeX + 3, eyeY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Agent sprite cleanly inside lower scanner bay + glass diagonal reflection
  drawAgentSprite(ctx, assets, agent, rx + rw / 2, ry + rh - 22, 1.35, 1, 1);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.beginPath();
  ctx.moveTo(rx + 3, ry + 3); ctx.lineTo(rx + 56, ry + 3); ctx.lineTo(rx + 18, ry + rh - 4); ctx.lineTo(rx + 3, ry + rh - 4);
  ctx.closePath(); ctx.fill();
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
  pixelFrame(ctx, satX - 24, satY - 4, 16, 8);
  pixelFrame(ctx, satX + 10, satY - 4, 16, 8);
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
  pixelFrame(ctx, shipX - 4, shipY - 14, 24, 20);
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
  ctx.font = 'bold 5.5px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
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
  // Dithered dusk, textured asphalt with filled lane paint, moving lamps/guardrails, 9-slice pixel dash HUD.
  craftTeslaHighway(ctx, w, h, time, assets, agent, theme, mph, drawAgentSprite);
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
    pixelFrame(ctx, cx + 0.5, cy + 0.5, 73, 12);
    ctx.fillStyle = ok ? '#7EE787' : '#8B949E';
    ctx.font = 'bold 6px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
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
  pixelFrame(ctx, 24, beltY, 220, 14);

  const beltOff = (time * 42) % 55;
  for (let i = 0; i < 4; i++) {
    const crateX = Math.round(28 + i * 55 + beltOff);
    if (crateX > 224) continue;
    ctx.fillStyle = '#238636';
    ctx.fillRect(crateX, beltY - 12, 22, 14);
    ctx.strokeStyle = '#7EE787';
    pixelFrame(ctx, crateX + 0.5, beltY - 11.5, 21, 13);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 5px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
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
  ctx.font = 'bold 6px "Press Start 2P", "Pretendard", "Malgun Gothic", monospace';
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

  // Rich Soundstage Ceiling Rigging Truss, Cross-Bracing & Overhead Lighting Grid (zero empty dark ceiling!)
  const sgBg = ctx.createLinearGradient(0, 0, 0, h);
  sgBg.addColorStop(0, '#111827');
  sgBg.addColorStop(0.28, '#0c121e');
  sgBg.addColorStop(1, '#0a0d12');
  ctx.fillStyle = sgBg;
  ctx.fillRect(0, 0, w, h);
  // Upper steel studio ceiling catwalk & diagonal steel trusses (y=4..42)
  ctx.fillStyle = '#1b2436';
  ctx.fillRect(0, 8, w, 4);
  ctx.fillRect(0, 38, w, 6);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 8, w, 1.5);
  ctx.fillRect(0, 38, w, 1.5);
  ctx.strokeStyle = '#243147';
  ctx.lineWidth = 1.6;
  for (let tx = 0; tx < w; tx += 28) {
    ctx.beginPath();
    ctx.moveTo(tx, 12); ctx.lineTo(tx + 14, 38); ctx.lineTo(tx + 28, 12);
    ctx.stroke();
  }
  // Studio ON-AIR & stage number rigging placards tucked cleanly into upper catwalk
  ctx.fillStyle = '#0f172a'; ctx.fillRect(16, 15, 76, 16);
  ctx.fillStyle = '#ef4444'; ctx.fillRect(21, 20, 6, 6);
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 6.5px "JetBrains Mono", sans-serif';
  ctx.fillText('STAGE 04 · REC', 31, 25.5);
  ctx.fillStyle = '#0f172a'; ctx.fillRect(w - 94, 15, 78, 16);
  ctx.fillStyle = '#fde68a'; ctx.fillText('4K KEY · 60FPS', w - 88, 25.5);
  for (let x = 16; x < w; x += 44) {
    // Overhead studio spotlight softboxes
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, 44, 22, 10);
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(x + 2, 52, 18, 3);
    // Volumetric light cone beams
    ctx.fillStyle = 'rgba(254, 249, 195, 0.06)';
    ctx.beginPath();
    ctx.moveTo(x + 2, 55);
    ctx.lineTo(x - 16, h - 55);
    ctx.lineTo(x + 38, h - 55);
    ctx.lineTo(x + 20, 55);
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
  pixelFrame(ctx, gsX, gsY, gsW, gsH);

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
  pixelFrame(ctx, subX - 20, subY - 34, 40, 66);
  // Hand & Shoe local patch focus boxes!
  ctx.setLineDash([]);
  ctx.strokeStyle = '#38BDF8';
  const pulse = 0.5 + 0.5 * Math.sin(time * 8);
  ctx.globalAlpha = 0.65 + pulse * 0.35;
  pixelFrame(ctx, subX - 18, subY - 4, 12, 12); // hand patch
  pixelFrame(ctx, subX - 14, subY + 18, 28, 12); // shoe patch
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 5px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText('PATCH: HAND', subX - 66, subY + 2);
  ctx.fillText('PATCH: SHOE', subX + 22, subY + 26);
  ctx.restore();

  // Horizontal laser roto-scan sweep bar
  const scanY = gsY + ((time * 48) % gsH);
  ctx.fillStyle = 'rgba(244, 114, 182, 0.38)';
  ctx.fillRect(gsX, scanY, gsW, 3);

  // Textured Soundstage Floor + Overhead Studio Spotlight Cones + Detailed Cinema Camera on Dolly Track!
  const floorTop = gsY + gsH;
  const floorGrad = ctx.createLinearGradient(0, floorTop, 0, h);
  floorGrad.addColorStop(0, '#202636');
  floorGrad.addColorStop(1, '#121622');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorTop, w, h - floorTop);
  // Subtle perspective soundstage floor tiles
  ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
  for (let gx = 0; gx < w; gx += 28) ctx.fillRect(gx, floorTop, 1, h - floorTop);
  ctx.fillRect(0, floorTop + 14, w, 1);
  ctx.fillRect(0, floorTop + 30, w, 1);
  // Soft spotlight cone on subject
  ctx.save();
  ctx.fillStyle = 'rgba(253, 224, 71, 0.06)';
  ctx.beginPath();
  ctx.moveTo(subX - 36, gsY); ctx.lineTo(subX + 36, gsY);
  ctx.lineTo(subX + 76, floorTop + 26); ctx.lineTo(subX - 76, floorTop + 26);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Machined aluminum dolly rail tracks with sleepers
  ctx.fillStyle = '#334155';
  for (let sl = 32; sl < 168; sl += 14) ctx.fillRect(sl, h - 59, 4, 14);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(26, h - 58, 146, 2);
  ctx.fillRect(26, h - 47, 146, 2);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(26, h - 58, 146, 1);
  // Detailed Cinema Camera on rolling dolly cart!
  const camX = Math.round(52 + Math.sin(time * 1.1) * 24);
  const camY = h - 80;
  ctx.fillStyle = '#1E293B'; ctx.fillRect(camX - 2, camY + 18, 30, 10); // dolly deck
  ctx.fillStyle = '#475569'; ctx.fillRect(camX, camY + 18, 26, 2);
  ctx.fillStyle = '#0F172A'; ctx.fillRect(camX + 2, camY + 26, 6, 5); ctx.fillRect(camX + 20, camY + 26, 6, 5); // wheels
  ctx.fillStyle = '#64748B'; ctx.fillRect(camX + 12, camY + 12, 4, 7); // tripod pedestal
  ctx.fillStyle = '#111827'; ctx.fillRect(camX + 3, camY + 1, 22, 13); // camera chassis
  ctx.fillStyle = '#334155'; ctx.fillRect(camX + 5, camY - 2, 14, 3); // top handle
  ctx.fillStyle = '#475569'; ctx.fillRect(camX + 25, camY + 3, 9, 9); // cinema prime lens
  ctx.fillStyle = '#0F172A'; ctx.fillRect(camX + 33, camY + 1, 5, 13); // matte box hood
  ctx.fillStyle = '#38BDF8'; ctx.fillRect(camX + 28, camY + 5, 4, 3); // lens glass glint
  ctx.fillStyle = '#EF4444';
  if (Math.floor(time * 3) % 2 === 0) ctx.fillRect(camX + 6, camY + 4, 3, 3); // REC tally light

  // Sculpted 3D 9-Slice After Effects Multi-Track Keyframe Timeline Console!
  const tlY = h - 42;
  drawHudPlaque(ctx, 12, tlY - 2, w - 24, 24, { corner: 6 });
  // Track 1 (Roto Mask) & Track 2 (AI Local Patch)
  ctx.fillStyle = '#1E293B'; ctx.fillRect(20, tlY + 3, w - 40, 5);
  ctx.fillStyle = '#6366F1'; ctx.fillRect(26, tlY + 4, w - 58, 3);
  ctx.fillStyle = '#1E293B'; ctx.fillRect(20, tlY + 11, w - 40, 5);
  ctx.fillStyle = '#14B8A6'; ctx.fillRect(54, tlY + 12, w - 120, 3);
  // Gold Keyframe diamonds (◆)
  ctx.fillStyle = '#FDE047';
  for (let k = 0; k < 7; k++) {
    const kx = 42 + k * 54;
    ctx.fillRect(kx, tlY + 4, 3, 3);
    if (k % 2 === 1) ctx.fillRect(kx + 18, tlY + 12, 3, 3);
  }
  // Glowing playhead needle + top cap
  const playX = Math.round(22 + ((time * 52) % (w - 44)));
  ctx.fillStyle = '#F472B6'; ctx.fillRect(playX - 2, tlY + 1, 5, 3);
  ctx.fillStyle = '#38BDF8'; ctx.fillRect(playX, tlY + 3, 2, 16);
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
    ctx.font = 'bold 5px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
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
  // Walnut acoustic slats, analog VU needles, rack spectrum, aluminium console, CR77 ribbon mic.
  craftAudioStudio(ctx, w, h, time, assets, agent, drawAgentSprite);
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
    pixelFrame(ctx, b.x, b.y, b.w, b.h);
    // Glowing Neon Vertical Korean Signboard!
    const flicker = (i === 1 && Math.sin(time * 19) > 0.85) ? 0.3 : 1;
    ctx.save();
    ctx.globalAlpha = flicker;
    ctx.fillStyle = '#090D18';
    ctx.fillRect(b.x + 12, b.y + 14, 24, 34);
    ctx.strokeStyle = b.col;
    ctx.lineWidth = 1.3;
    pixelFrame(ctx, b.x + 12, b.y + 14, 24, 34);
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
  const walkCol = [0, 1, 2, 1][(((Math.floor(time * 5) || 0) % 4) + 4) % 4];
  const dirRow = Math.cos(time * 0.7) >= 0 ? 2 : 0;
  drawAgentSprite(ctx, assets, agent, walkX, stY + 14, 1.9, walkCol, dirRow);

  // Floating clue badge
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(walkX + 16, stY - 26, 56, 13);
  ctx.strokeStyle = '#FACC15';
  pixelFrame(ctx, walkX + 16, stY - 26, 56, 13);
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
  ctx.font = 'bold 6px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillStyle = '#FEF08A';
  ctx.textAlign = 'center';
  ctx.fillText('OURS ⚔ THEIRS BOSS (클릭 공격!)', bossX, bossY - 46);
  ctx.textAlign = 'left';
}

// ════════════════════════════════════════════════════════════════
// 11. MEMORY COMPACTION CRYSTAL VAULT (기억 압축 수정금고 · 3D 8면체)
// ════════════════════════════════════════════════════════════════
function renderMemoryVault(ctx, w, h, time, assets, agent) {
  // Faceted hexagonal-bipyramid crystal monoliths (flat-shaded, glowing cores), hex obsidian floor, mirror pool.
  craftMemoryVault(ctx, w, h, time, assets, agent, missionInteract, drawAgentSprite);
}

// ════════════════════════════════════════════════════════════════
// 12. HIGGSFIELD MIDNIGHT CINEMA (힉스필드 심야 시사회관 · 팝콘 폭죽)
// ════════════════════════════════════════════════════════════════
function renderHiggsCinema(ctx, w, h, time, assets, agent) {
  // Velvet curtains, gilt proscenium, real half-res pixel film reels (click = next reel + popcorn).
  const reelColors = [
    ['#0F172A', '#38BDF8', 'HIGGSFIELD MCP PREMIERE'],
    ['#1A0B2E', '#F472B6', 'NEON CYBERPUNK REEL #2'],
    ['#071A12', '#76B900', 'BLACKWELL GPU RENDER'],
    ['#1C1208', '#FACC15', 'DRAGON VFX SHOT #4']
  ];
  craftHiggsCinema(ctx, w, h, time, assets, agent, missionInteract, drawAgentSprite, reelColors);
}

// ════════════════════════════════════════════════════════════════
// 13. MCP & SKILL TOOL ARMORY (패키지·MCP 대여소 & 컨베이어 공방)
// ════════════════════════════════════════════════════════════════
function renderToolArmory(ctx, w, h, time, assets, agent) {
  // Riveted steel cabinet with glass display bays + pixel skill icons + LED status, roller conveyor of 3D crates.
  craftToolArmory(ctx, w, h, time, assets, agent, missionInteract, drawAgentSprite);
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
  // Hand-pixel great hall: stone bricks, gilded portraits, gothic moon windows, candle glow pools.
  craftMagicAcademy(ctx, w, h, time, assets, agent, missionInteract, drawAgentSprite);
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
    pixelFrame(ctx, camX - 5, camY - 3, 10, 6);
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

  // Right-side 4DGS Volumetric Telemetry HUD Panel (Sculpted 3D 9-slice brass housing!)
  const px = w - 134, py = 46, pw = 124, ph = 148;
  drawHudPlaque(ctx, px - 2, py - 2, pw + 4, ph + 4, { corner: 8, accent: '#38BDF8' });

  ctx.fillStyle = '#7DD3FC';
  ctx.font = 'bold 7px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText('✨ 4DGS ENGINE v2.4', px + 7, py + 13);
  ctx.fillStyle = '#FACC15';
  ctx.font = 'bold 6.5px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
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
    ctx.font = 'bold 5.8px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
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
  ctx.font = '5.5px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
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
  pixelFrame(ctx, gx + 0.5, gy + 0.5, gw - 1, gh - 1);
  ctx.fillStyle = '#7DD3FC';
  ctx.font = 'bold 6.8px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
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
  ctx.font = 'bold 5.8px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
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
    pixelFrame(ctx, c.x, c.y, c.bw, c.bh);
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
    pixelFrame(ctx, c.x + 12, c.y + 14, 12, 12);
    pixelFrame(ctx, c.x + c.bw - 20, c.y + c.bh - 18, 12, 18);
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
  pixelFrame(ctx, hx + 0.5, hy + 0.5, hw - 1, hh - 1);
  ctx.fillStyle = '#FEF08A';
  ctx.font = 'bold 6.8px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText('✏️ SCENE H · H01 연필 톤', hx + 7, hy + 13);
  ctx.fillStyle = '#E7E5E4';
  ctx.font = '6px "Pretendard", sans-serif';
  ctx.fillText('• 흑연 해칭 질감 100% 보존', hx + 7, hy + 28);
  ctx.fillText('• 종이 밝기: 242 / 255 (웜톤)', hx + 7, hy + 41);
  ctx.fillText('• 컷 간 채도 편차: Δ 1.4% OK', hx + 7, hy + 54);
  ctx.fillText('• H01 기준 인물·배경 매칭 중', hx + 7, hy + 67);
  ctx.fillStyle = '#4ADE80';
  ctx.font = 'bold 6px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText('✔ FABLE 검수 대기 · 클릭: 스케치', hx + 7, hy + 94);
}

// ============================================================================
// 19) 🎨 G·H TONE GRADING & LAYER EYE-TOGGLE LAB (tone_grading)
// ============================================================================
function renderToneGradingLab(ctx, w, h, time, assets, agent) {
  // Warm Pro Colorist Grading Suite (brighter studio slate instead of flat black!)
  const suiteBg = ctx.createLinearGradient(0, 0, 0, h);
  suiteBg.addColorStop(0, '#121a2d');
  suiteBg.addColorStop(1, '#0b101d');
  ctx.fillStyle = suiteBg;
  ctx.fillRect(0, 0, w, h);

  // Monitor Frame (Left 2/3): Real-Time BEFORE / AFTER Tone-Grading Wipe wrapped in 3D 9-slice bezel!
  const mx = 14, my = 44, mw = 264, mh = 136;
  drawHudPlaque(ctx, mx - 4, my - 4, mw + 8, mh + 8, { corner: 8, accent: '#e9bc70' });

  const wipePct = missionInteract.gradingOldEye
    ? 0.88
    : (0.5 + Math.sin(time * 0.9) * 0.24);
  const splitX = mx + Math.round(mw * wipePct);

  // Shared detailed pixel coastal village scenery painter (zero flat grey placeholder rectangles!)
  const drawVillageStill = (graded) => {
    // Sky gradient
    const sky = ctx.createLinearGradient(0, my, 0, my + mh * 0.58);
    sky.addColorStop(0, graded ? '#0369A1' : '#475569');
    sky.addColorStop(0.65, graded ? '#38BDF8' : '#64748B');
    sky.addColorStop(1, graded ? '#FEF3C7' : '#94A3B8');
    ctx.fillStyle = sky;
    ctx.fillRect(mx, my, mw, mh * 0.58);
    // Soft clouds & sun glow
    ctx.fillStyle = graded ? 'rgba(255, 251, 235, 0.85)' : 'rgba(203, 213, 225, 0.45)';
    ctx.fillRect(mx + 22, my + 18, 36, 7); ctx.fillRect(mx + 30, my + 13, 20, 6);
    ctx.fillRect(mx + 184, my + 14, 42, 7); ctx.fillRect(mx + 194, my + 9, 22, 6);
    // Distant hills
    ctx.fillStyle = graded ? '#15803D' : '#475569';
    ctx.fillRect(mx, my + 56, mw, 22);
    ctx.fillStyle = graded ? '#16A34A' : '#525E70';
    ctx.fillRect(mx + 14, my + 48, 86, 16);
    ctx.fillRect(mx + 150, my + 44, 102, 20);
    // Shimmering ocean & stone promenade foreground
    const sea = ctx.createLinearGradient(0, my + 74, 0, my + mh);
    sea.addColorStop(0, graded ? '#0284C7' : '#334155');
    sea.addColorStop(0.55, graded ? '#0EA5E9' : '#3F4B5C');
    sea.addColorStop(1, graded ? '#334155' : '#26303E');
    ctx.fillStyle = sea;
    ctx.fillRect(mx, my + 74, mw, mh - 74);
    ctx.fillStyle = graded ? 'rgba(186, 230, 253, 0.55)' : 'rgba(148, 163, 184, 0.25)';
    for (let r = 0; r < 5; r++) {
      const wx = mx + 12 + ((r * 54 + Math.floor(time * 8)) % (mw - 36));
      ctx.fillRect(wx, my + 82 + (r % 3) * 8, 22, 2);
    }
    // Stone terrace deck at bottom
    ctx.fillStyle = graded ? '#78716C' : '#3B4454';
    ctx.fillRect(mx, my + 104, mw, mh - 104);
    ctx.fillStyle = graded ? '#A8A29E' : '#4B5563';
    ctx.fillRect(mx, my + 104, mw, 3);
    // Cottage 1 (Left — terracotta gabled roof, arched windows, warm interior glow)
    ctx.fillStyle = graded ? '#FEF3C7' : '#7C8797';
    ctx.fillRect(mx + 26, my + 54, 58, 50);
    ctx.fillStyle = graded ? '#E7D5A8' : '#647081';
    ctx.fillRect(mx + 74, my + 54, 10, 50); // right wall shadow
    ctx.fillStyle = graded ? '#C2410C' : '#475569';
    ctx.fillRect(mx + 20, my + 46, 70, 10);
    ctx.fillStyle = graded ? '#EA580C' : '#586475';
    ctx.fillRect(mx + 28, my + 39, 54, 8);
    ctx.fillStyle = graded ? '#FDE047' : '#94A3B8';
    ctx.fillRect(mx + 34, my + 66, 12, 14);
    ctx.fillRect(mx + 54, my + 66, 12, 14);
    ctx.fillStyle = graded ? '#78350F' : '#334155';
    ctx.fillRect(mx + 44, my + 86, 12, 18); // timber door
    // Cottage 2 (Right — sunlit stucco villa with chimney & balcony)
    ctx.fillStyle = graded ? '#FFFBEB' : '#8591A1';
    ctx.fillRect(mx + 158, my + 48, 72, 56);
    ctx.fillStyle = graded ? '#E2E8F0' : '#6C7888';
    ctx.fillRect(mx + 218, my + 48, 12, 56);
    ctx.fillStyle = graded ? '#B91C1C' : '#475569';
    ctx.fillRect(mx + 152, my + 40, 84, 10);
    ctx.fillStyle = graded ? '#DC2626' : '#5B6778';
    ctx.fillRect(mx + 162, my + 33, 64, 8);
    ctx.fillStyle = graded ? '#38BDF8' : '#94A3B8';
    ctx.fillRect(mx + 170, my + 60, 14, 14);
    ctx.fillRect(mx + 194, my + 60, 14, 14);
    ctx.fillStyle = graded ? '#15803D' : '#475569';
    ctx.fillRect(mx + 144, my + 68, 10, 36); // cypress tree
    drawAgentSprite(ctx, assets, agent, mx + 122, my + 98, 1.5, 1, 0);
  };

  // BEFORE side (ungraded washed-out cool flat tone)
  ctx.save();
  ctx.beginPath(); ctx.rect(mx, my, splitX - mx, mh); ctx.clip();
  drawVillageStill(false);
  ctx.restore();

  // AFTER side (rich warm golden-hour G·H graded tone!)
  ctx.save();
  ctx.beginPath(); ctx.rect(splitX, my, mx + mw - splitX, mh); ctx.clip();
  drawVillageStill(true);
  ctx.restore();

  // Glowing Wipe Handle Divider
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(splitX - 1, my, 2, mh);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(mx + 4, my + 4, 66, 12);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 5.8px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText('BEFORE 원본', mx + 8, my + 12);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(mx + mw - 74, my + 4, 70, 12);
  ctx.fillStyle = '#FDE68A';
  ctx.fillText('AFTER G·H보정', mx + mw - 70, my + 12);

  // Right Panel: 3D 9-Slice Colorist Layer Stack (Crisp larger readable text!)
  const lx = 286, ly = 44, lw = 150, lh = 136;
  drawHudPlaque(ctx, lx - 2, ly - 2, lw + 4, lh + 4, { corner: 8, accent: '#a78bfa' });
  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 8px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText('📚 LAYERS', lx + 8, ly + 15);

  const layers = [
    { eye: true,  name: 'GH_ToneMatch_v2', col: '#38BDF8' },
    { eye: true,  name: 'Skin_LUT_Match',  col: '#E9BC70' },
    { eye: missionInteract.gradingOldEye, name: 'OLD_Base (OFF)', col: '#64748B' }
  ];
  layers.forEach((lr, idx) => {
    const ry = ly + 23 + idx * 24;
    ctx.fillStyle = lr.eye ? 'rgba(30, 41, 59, 0.94)' : 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(lx + 6, ry, lw - 12, 20);
    ctx.fillStyle = lr.eye ? '#FACC15' : '#475569';
    ctx.font = 'bold 8.5px sans-serif';
    ctx.fillText(lr.eye ? '👁' : '✕', lx + 10, ry + 13.5);
    ctx.fillStyle = lr.eye ? '#F8FAFC' : '#64748B';
    ctx.font = 'bold 7.5px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(lr.name, lx + 25, ry + 13);
  });

  // Verification Stamp (Obsidian + Antique Gold, crisp readable!)
  ctx.fillStyle = 'rgba(212, 168, 83, 0.16)';
  ctx.fillRect(lx + 6, ly + 99, lw - 12, 29);
  ctx.fillStyle = '#E9BC70';
  ctx.fillRect(lx + 6, ly + 99, lw - 12, 1.5);
  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 7.5px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText('✔ 톤 매칭 완료', lx + 12, ly + 112);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 6.8px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText('SceneGH_v2.psd', lx + 12, ly + 123);

  // Bottom RGB Parade Waveform Scopes wrapped in 9-slice bezel!
  const wy = 190, wh = 40;
  drawHudPlaque(ctx, 12, wy - 2, w - 24, wh + 4, { corner: 6 });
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
  // Warm Slate-Indigo Studio IDE Backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0f182e');
  bg.addColorStop(1, '#09101f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle circuit grid
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.09)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

  // Left: Live Scrolling Python Code IDE Monitor wrapped in 3D 9-slice housing!
  const ix = 14, iy = 42, iw = 252, ih = 142;
  drawHudPlaque(ctx, ix - 2, iy - 2, iw + 4, ih + 4, { corner: 8, accent: '#38BDF8' });

  const liveCmd = String(agent?.activity?.detail || 'pipeline_exec.py').slice(0, 26);
  const liveProj = String(agent?.project || 'foundry').replace(/\s+/g, '_').slice(0, 16);
  const hasRealProg = Number.isFinite(agent?.eta?.progressPct);
  const metricTag = hasRealProg
    ? `PROGRESS ${Math.round(agent.eta.progressPct)}%`
    : (Number.isFinite(agent?.contextPct) ? `CTX ${Math.round(agent.contextPct)}%` : 'LIVE');

  // IDE tab header bound to real live task!
  ctx.fillStyle = '#172554';
  ctx.fillRect(ix + 1, iy + 1, iw - 2, 16);
  ctx.fillStyle = '#FACC15';
  ctx.font = 'bold 7.8px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText(`🐍 ${liveCmd.slice(0, 22)} ● RUN`, ix + 7, iy + 12);

  const codeLines = [
    ['proj',  ` = "${liveProj}"`, '#C084FC', '#7DD3FC'],
    ['task',  ` = "${String(agent?.title || 'live_task').slice(0, 18)}"`, '#38BDF8', '#FEF08A'],
    ['step',  ` = "${String(agent?.activity?.label || '실행 중').slice(0, 16)}"`, '#93C5FD', '#86EFAC'],
    ['exec',  `("${liveCmd.slice(0, 20)}")`, '#F59E0B', '#E2E8F0'],
    ['>>>',   ` ${metricTag} · ACTIVE`, '#4ADE80', '#A7F3D0']
  ];
  const activeLine = Math.floor(time * 2.0) % codeLines.length;
  codeLines.forEach(([kw, rest, c1, c2], idx) => {
    const ly = iy + 36 + idx * 21;
    if (idx === activeLine) {
      ctx.fillStyle = 'rgba(59, 130, 246, 0.24)';
      ctx.fillRect(ix + 3, ly - 13, iw - 6, 17);
    }
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 7.2px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(String(idx + 1).padStart(2, '0'), ix + 6, ly);
    ctx.fillStyle = c1;
    ctx.font = 'bold 8.4px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(kw, ix + 22, ly);
    ctx.fillStyle = c2;
    ctx.fillText(rest, ix + 22 + ctx.measureText(kw).width, ly, iw - 30 - ctx.measureText(kw).width);
  });
  if (Math.floor(time * 4) % 2 === 0) {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(ix + iw - 14, iy + 26 + activeLine * 21, 5, 11);
  }

  // Right: Glowing Dual-Serpent Python Emblem + Animated Data-Flow Tensor Nodes (3D 9-slice!)
  const rx = 274, ry = 42, rw = 160, rh = 142;
  drawHudPlaque(ctx, rx - 2, ry - 2, rw + 4, rh + 4, { corner: 8, accent: '#FACC15' });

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
    pixelFrame(ctx, rx + 10.5, sy + 0.5, rw - 21, 17);
    ctx.fillStyle = on ? st.col : '#64748B';
    ctx.fillRect(rx + 14, sy + 5, 8, 8);
    ctx.fillStyle = on ? '#F8FAFC' : '#64748B';
    ctx.font = 'bold 6px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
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
  pixelFrame(ctx, 126.5, h - 53.5, w - 141, 25);
  ctx.fillStyle = '#4ADE80';
  ctx.font = 'bold 6.5px "JetBrains Mono", "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText(`$ ${liveCmd.slice(0, 28)}  [${metricTag}]`, 132, h - 42);
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(`task: ${String(agent?.activity?.label || 'executing live task').slice(0, 38)}`, 132, h - 32);
}

// Unified Mission Stage Dispatcher (works both Full-Screen AND as a PiP Action Cam!)

// Crash guard: one broken scene must never kill the office tick / PiP / popup rAF loops.
export function renderMissionScene(ctx, w, h, missionKey, time, assets, agent, showBanner = true) {
  guardedRender(ctx, 'mission:' + missionKey, w, h, () => _renderMissionSceneImpl(ctx, w, h, missionKey, time, assets, agent, showBanner));
}

function _renderMissionSceneImpl(ctx, w, h, missionKey, time, assets, agent, showBanner = true) {
  // HD-2D PBR diorama: when {missionKey}_bg.jpg exists, render the lit plate at full resolution;
  // otherwise fall through to the crisp pixel world below.
  if (hasHd2dAsset(missionKey) && renderHd2dStage(ctx, w, h, missionKey, time, assets, agent)) {
    if (showBanner) {
      ctx.save();
      ctx.scale(w / 448, h / 272); // HUD layout is authored in 448×272 mission space
      drawMissionBanner(ctx, 448, 272, missionKey, agent, time);
      drawMissionToast(ctx, 448);
      ctx.restore();
    }
    return;
  }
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
    drawMissionToast(ctx, w); // 9-slice brass toast (interactive feedback)
  }
  ctx.restore();
}
