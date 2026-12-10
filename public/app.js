import { loadAllAssets, BRAND_THEMES } from './sprites.js';
import { PixelOfficeEngine } from './office.js';
import { OfficeAudio } from './audio.js';
import { MISSION_META, renderMissionScene } from './missions.js';
import { EXTRA_WEATHER_META } from './events.js';
import { CAMEO_CATALOG } from './cameos.js';
import { MICRO_SCENES, PHASE_META, CAMERA_ANGLES, pickMicroScene, getRandomMicroScene, renderMicroSceneStage } from './microScenes.js';
import { FoundryRpgSystem, ACHIEVEMENTS } from './rpgSystem.js';
import { SECTION_IDENTITY, buildZoneInspectorData } from './sectionIdentity.js';
import { SPLIT_STYLES } from './splitDirector.js';
import { buildFixtureState, DEMO_SCENARIOS } from './demoFixtures.js';
import { createCommandConsole } from './commandConsole.js'; // DEMO-mode LLM command deck (no real LLM calls)

const LOGO_3D_PROVIDERS = new Set(['claude', 'gemini', 'codex', 'hermes', 'jensen']);
function get3dLogoHtml(provider, cls = 'logo-3d-inline') {
  const key = LOGO_3D_PROVIDERS.has(provider) ? provider : 'gemini';
  return `<img class="${cls}" src="/assets/ui/logo-${key}-3d.png" alt="${key}" />`;
}

const audio = new OfficeAudio();
const rpg = new FoundryRpgSystem();
let engine = null;
let loadedAssets = null;
const portraitCache = new Map();
let liveState = null;
let demoMode = false;
let demoTimer = null;
let demoTick = 0;
let fixtureScenario = null; // `?demo=<scenario>` → ad-safe fixtures (demoFixtures.js)
let selectedId = null;
let weatherOverride = null; // null = LIVE
let toastTimer = null;
let cameoBannerTimer = null;
let activeCodexTab = 'cameos';
let kairoPopupTimer = null;
let kairoAnimRaf = null;
let activeKairoScene = null;
let inspectedZoneRoom = 0;
let inspectedZoneMicro = null;
let commandDeck = null; // DEMO-mode scripted relay console

const el = {
  canvas: document.getElementById('office-canvas'),
  liveDot: document.getElementById('live-dot'),
  weatherPill: document.getElementById('weather-pill'),
  weatherIcon: document.getElementById('weather-icon'),
  weatherText: document.getElementById('weather-text'),
  roofMeter: document.getElementById('roof-meter'),
  telBar: document.getElementById('telemetry-bar'),
  telLoad: document.getElementById('tel-load'),
  telCtx: document.getElementById('tel-ctx'),
  telTok: document.getElementById('tel-tok'),
  telGp: document.getElementById('tel-gp'),
  cameoBanner: document.getElementById('cameo-banner'),
  cameoBannerIcon: document.getElementById('cameo-banner-icon'),
  cameoBannerText: document.getElementById('cameo-banner-text'),
  godDock: document.getElementById('god-dock'),
  worldRibbon: document.getElementById('world-ribbon'),
  statWorking: document.getElementById('stat-working'),
  statSub: document.getElementById('stat-sub'),
  statReady: document.getElementById('stat-ready'),
  statRuns: document.getElementById('stat-runs'),
  agentsCount: document.getElementById('agents-count'),
  clockBox: document.getElementById('clock-box'),
  agentList: document.getElementById('agent-list'),
  feedList: document.getElementById('feed-list'),
  hudPanel: document.getElementById('hud-panel'),
  inspector: document.getElementById('inspector'),
  inspBrand: document.getElementById('insp-brand'),
  inspState: document.getElementById('insp-state'),
  inspTitle: document.getElementById('insp-title'),
  inspMeta: document.getElementById('insp-meta'),
  inspAction: document.getElementById('insp-action'),
  inspJump: document.getElementById('insp-jump'),
  inspMicro: document.getElementById('insp-micro'),
  inspClose: document.getElementById('insp-close'),
  zoneInspector: document.getElementById('zone-inspector'),
  ziDragHandle: document.getElementById('zi-drag-handle'),
  ziBadge: document.getElementById('zi-badge'),
  ziTitle: document.getElementById('zi-title'),
  ziTagline: document.getElementById('zi-tagline'),
  ziResidents: document.getElementById('zi-residents'),
  ziSkills: document.getElementById('zi-skills'),
  ziHistory: document.getElementById('zi-history'),
  ziLive: document.getElementById('zi-live'),
  ziClose: document.getElementById('zi-close'),
  ziFocusBtn: document.getElementById('zi-focus-btn'),
  ziSceneBtn: document.getElementById('zi-scene-btn'),
  steamToast: document.getElementById('steam-toast'),
  toastIcon: document.getElementById('toast-icon'),
  toastTitle: document.getElementById('toast-title'),
  toastDesc: document.getElementById('toast-desc'),
  btnCameo: document.getElementById('btn-cameo'),
  btnMarine: document.getElementById('btn-marine'),
  btnAutocut: document.getElementById('btn-autocut'),
  btnModeAuto: document.getElementById('btn-mode-auto'),
  autoEvolveNote: document.getElementById('auto-evolve-note'),
  telAutoLv: document.getElementById('tel-auto-lv'),
  btnSplit: document.getElementById('btn-split'),
  btnLiveDock: document.getElementById('btn-live-dock'),
  btnProfile: document.getElementById('btn-profile'),
  inspPreviewCanvas: document.getElementById('insp-preview-canvas'),
  inspPreviewTag: document.getElementById('insp-preview-tag'),
  mainLiveDock: document.getElementById('main-live-dock'),
  mldCount: document.getElementById('mld-count'),
  mldCards: document.getElementById('mld-cards'),
  mldModeBtn: document.getElementById('mld-mode-btn'),
  mldSplitBtn: document.getElementById('mld-split-btn'),
  mldMinBtn: document.getElementById('mld-min-btn'),
  profileModal: document.getElementById('profile-modal'),
  profileClose: document.getElementById('profile-close'),
  profileEnvRow: document.getElementById('profile-env-row'),
  profilePresetGrid: document.getElementById('profile-preset-grid'),
  profileTierGrid: document.getElementById('profile-tier-grid'),
  profileStatsWrap: document.getElementById('profile-stats-wrap'),
  btnCodexModal: document.getElementById('btn-codex-modal'),
  btnRpgModal: document.getElementById('btn-rpg-modal'),
  rpgModal: document.getElementById('rpg-modal'),
  rpgClose: document.getElementById('rpg-close'),
  rpgSummaryBar: document.getElementById('rpg-summary-bar'),
  deskUpgradeGrid: document.getElementById('desk-upgrade-grid'),
  achCount: document.getElementById('ach-count'),
  achGrid: document.getElementById('ach-grid'),
  codexModal: document.getElementById('codex-modal'),
  codexClose: document.getElementById('codex-close'),
  codexTabs: document.getElementById('codex-tabs'),
  codexGrid: document.getElementById('codex-grid'),
  btnQr: document.getElementById('btn-qr'),
  qrModal: document.getElementById('qr-modal'),
  qrClose: document.getElementById('qr-close'),
  qrSvgWrap: document.getElementById('qr-svg-wrap'),
  qrUrlText: document.getElementById('qr-url-text'),
  qrCopy: document.getElementById('qr-copy'),
  mobileTabs: document.getElementById('mobile-tabs'),
  secAgents: document.getElementById('sec-agents'),
  secFeed: document.getElementById('sec-feed'),
  btnRadio: document.getElementById('btn-radio'),
  btnCrt: document.getElementById('btn-crt'),
  btnChime: document.getElementById('btn-chime'),
  btnDemo: document.getElementById('btn-demo'),
  btnHud: document.getElementById('btn-hud'),
  btnFull: document.getElementById('btn-full'),
  // Kairosoft UI elements
  kairoTickerText: document.getElementById('kairo-ticker-text'),
  kairoPowerVal: document.getElementById('kairo-power-val'),
  kairoPowerFill: document.getElementById('kairo-power-fill'),
  kairoEventPopup: document.getElementById('kairo-event-popup'),
  kairoEvTitle: document.getElementById('kairo-ev-title'),
  kairoEvCanvas: document.getElementById('kairo-event-canvas'),
  kairoEvSpeech: document.getElementById('kairo-ev-speech'),
  kairoEvBody: document.getElementById('kairo-ev-body'),
  kairoTray: document.getElementById('kairo-tray'),
  kairoTrayTitle: document.getElementById('kairo-tray-title'),
  kairoTrayClose: document.getElementById('kairo-tray-close'),
  projBarsWrap: document.getElementById('proj-bars-wrap'),
  diagGuideBar: document.getElementById('diag-guide-bar'),
  diagBadge: document.getElementById('diag-badge'),
  diagMetric: document.getElementById('diag-metric'),
  diagText: document.getElementById('diag-text')
};

const WEATHER_UI = {
  sunny:      { icon: '☀️', label: '쾌청 · 안정 가동', roof: '100%' },
  rebuilding: { icon: '🔨', label: '나이스 · 지붕 재건 중!', roof: '복구 중' },
  rain:       { icon: '🌧️', label: '소나기 · 과열 주의', roof: '76%' },
  storm:      { icon: '⛈️', label: '경고 · 헛짓거리 감지!', roof: '58%' },
  collapse:   { icon: '🚨', label: '지붕 붕괴 · 헛도는 중!', roof: '22%' },
  flood:      { icon: '🌊', label: '토큰 홍수 · 냉각수 범람!', roof: '침수!' },
  ...EXTRA_WEATHER_META
};

const STATE_LABELS = {
  working: '열일 중',
  delegating: '협업 지시',
  waiting_user: '확인 대기!',
  celebrating: '미션 클리어!',
  ready: '대기 중',
  idle: '휴식 중',
  error: '오류!'
};

const DESK_PERKS = [
  '기본 GPU 워크스테이션',
  'Lv.2 황금 완료 트로피 장착',
  'Lv.3 듀얼 수직 RGB 모니터 + 쿨링',
  'Lv.4 부유 홀로그램 코어 링',
  'Lv.5 신화급 블랙웰 황금 성소 왕관!'
];

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatAge(sec) {
  if (sec < 10) return '방금';
  if (sec < 60) return `${sec}초 전`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}시간 전` : `${Math.floor(h / 24)}일 전`;
}

function formatTimeShort(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('ko-KR', { hour12: false, hour: '2-digit', minute: '2-digit' });
}

function updateClock() {
  if (el.clockBox) el.clockBox.textContent = new Date().toLocaleTimeString('ko-KR', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function showToast(icon, title, desc) {
  el.toastIcon.textContent = icon;
  el.toastTitle.textContent = title;
  el.toastDesc.textContent = desc;
  el.steamToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.steamToast.classList.add('hidden'), 3600);
}

// ── ICONIC KAIROSOFT CENTER EVENT POPUP (Wooden Frame + Live Pixel Diorama + Cream Parchment!) ──
function closeZoneInspector() {
  inspectedZoneRoom = 0;
  inspectedZoneMicro = null;
  el.zoneInspector?.classList.add('hidden');
  engine?.isoWorld?.setSelectedRoom(0);
}

function renderZoneInspector(roomId) {
  if (!roomId || !SECTION_IDENTITY[roomId] || !el.zoneInspector) return;
  const activeState = demoMode ? buildDemoState(demoTick) : liveState;
  const liveList = [...(activeState?.agents || []), ...(activeState?.subagents || [])];
  const worldActors = engine?.isoWorld?.getActorsSnapshot?.() || [];
  const seenIds = new Set(liveList.map((a) => a.id));
  const allAgents = [...liveList, ...worldActors.filter((a) => !seenIds.has(a.id))];
  const actorRoomMap = engine?.isoWorld?.getActorRoomMap?.() || null;
  const data = buildZoneInspectorData(roomId, allAgents, actorRoomMap);
  if (!data) return;

  el.zoneInspector.style.setProperty('--zi-accent', data.accent);
  el.ziBadge.textContent = `${data.num} ${data.icon}`;
  el.ziTitle.textContent = data.name;
  el.ziTagline.textContent = data.tagline;

  el.ziResidents.innerHTML = data.residentChips.map((r) => `
    <span class="zi-agent-chip ${r.busy ? 'busy' : ''}" style="border-color:${r.col}">
      <span class="dot"></span>
      <span>${escapeHtml(r.name)}</span>
      <small>${r.busy ? '작업중' : (r.online ? '상주' : '대기')}</small>
    </span>
  `).join('');

  el.ziSkills.innerHTML = data.skills.map((s) => `<span class="zi-skill-chip">${escapeHtml(s)}</span>`).join('');

  el.ziHistory.innerHTML = data.mergedHistory.map((h) => `
    <div class="zi-hist-item">
      <span class="zi-hist-title">${h.status === 'live' ? '●' : '✓'} ${escapeHtml(h.title)}</span>
      <span class="zi-hist-status ${h.status === 'live' ? 'live' : ''}">
        ${h.status === 'live' ? `진행 ${h.pct}% <span class="zi-pbar"><i style="width:${h.pct}%"></i></span>` : '완료'}
      </span>
    </div>
  `).join('');

  if (data.insideAgents.length > 0) {
    el.ziLive.innerHTML = data.insideAgents.slice(0, 4).map((a) => {
      const act = a.activity?.detail || a.title || a.activity?.label || (a.isBusy ? '작업 실행 중' : '대기 중');
      return `<div class="zi-live-row"><span>${a.isBusy ? '⚡' : '💤'}</span><span><b>${escapeHtml(a.model || a.provider)}</b>: ${escapeHtml(String(act).slice(0, 34))} ${Number.isFinite(a.contextPct) ? ' · CTX ' + a.contextPct + '%' : ''}</span></div>`;
    }).join('');
  } else {
    el.ziLive.innerHTML = `<div class="zi-live-empty">현재 이 구역에 배치된 실시간 스레드가 없습니다. (전담 에이전트 대기 중)</div>`;
  }
}

function openZoneInspector(roomId, microScene = null) {
  if (!roomId || !SECTION_IDENTITY[roomId]) {
    closeZoneInspector();
    return;
  }
  inspectedZoneRoom = roomId;
  inspectedZoneMicro = microScene;
  engine?.isoWorld?.setSelectedRoom(roomId);
  renderZoneInspector(roomId);
  el.zoneInspector?.classList.remove('hidden');
  el.inspector?.classList.add('hidden');
}

function closeKairoEvent() {
  el.kairoEventPopup?.classList.add('hidden');
  if (kairoAnimRaf) { cancelAnimationFrame(kairoAnimRaf); kairoAnimRaf = null; }
  clearTimeout(kairoPopupTimer);
}

function showKairoEvent({ title = '이벤트', speech = '잘 부탁해!', bodyHtml = '', microScene = null, durationMs = 4800, theme = '' }) {
  if (!el.kairoEventPopup) return;
  const card = el.kairoEventPopup.querySelector('.kairo-event-card');
  if (card) {
    card.classList.remove('theme-error', 'theme-success', 'theme-coop');
    if (theme) card.classList.add(`theme-${theme}`);
  }
  el.kairoEvTitle.textContent = title;
  el.kairoEvSpeech.textContent = speech;
  el.kairoEvBody.innerHTML = bodyHtml;
  el.kairoEventPopup.classList.remove('hidden');

  activeKairoScene = microScene || getRandomMicroScene('thinking');
  const c = el.kairoEvCanvas;
  const ctx = c?.getContext('2d');
  if (kairoAnimRaf) cancelAnimationFrame(kairoAnimRaf);
  const start = performance.now();
  const loop = (now) => {
    if (el.kairoEventPopup.classList.contains('hidden')) return;
    if (ctx && activeKairoScene) {
      renderMicroSceneStage(ctx, c.width, c.height, (now - start) / 1000, activeKairoScene, null, loadedAssets);
    }
    kairoAnimRaf = requestAnimationFrame(loop);
  };
  kairoAnimRaf = requestAnimationFrame(loop);

  clearTimeout(kairoPopupTimer);
  kairoPopupTimer = setTimeout(closeKairoEvent, durationMs);
}

const PROFILE_STORAGE_KEY = 'foundry_ai_profile_v1';
let userProfilePref = (() => {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) || 'null') || { preset: 'auto', tier: 'auto' };
  } catch {
    return { preset: 'auto', tier: 'auto' };
  }
})();

function saveUserProfilePref() {
  try { localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(userProfilePref)); } catch {}
}

function getEffectiveDomainProfile(serverProfile) {
  const base = serverProfile || {
    domains: { vfx: 86, threeD: 82, code: 78, research: 74, devops: 68 },
    localEnv: { claude: { connected: true, projects: 6, skills: 8 }, codex: { connected: true, sessions: 5, skills: 4 }, gemini: { connected: true, items: 9 } },
    providers: {
      claude: { baseLevel: 19, specialty: 'vfx', classTitle: '🎬 VFX · 색채 마스터', connected: true },
      gemini: { baseLevel: 16, specialty: 'threeD', classTitle: '🧊 3D · 4DGS 아키텍트', connected: true },
      codex:  { baseLevel: 15, specialty: 'code', classTitle: '💻 풀스택 엔진 장인', connected: true },
      hermes: { baseLevel: 17, specialty: 'devops', classTitle: '🔫 헤르메스 버그 헌터', connected: true }
    }
  };
  const domains = { ...base.domains };
  if (userProfilePref.preset === 'vfx') { domains.vfx = Math.max(domains.vfx, 94); domains.threeD = Math.max(domains.threeD, 80); }
  else if (userProfilePref.preset === 'threeD') { domains.threeD = Math.max(domains.threeD, 95); domains.vfx = Math.max(domains.vfx, 82); }
  else if (userProfilePref.preset === 'code') { domains.code = Math.max(domains.code, 94); domains.devops = Math.max(domains.devops, 84); }
  else if (userProfilePref.preset === 'research') { domains.research = Math.max(domains.research, 94); }

  const tierFloor = userProfilePref.tier === 'god' ? 40 : userProfilePref.tier === 'master' ? 26 : userProfilePref.tier === 'pro' ? 15 : userProfilePref.tier === 'rookie' ? 5 : 0;
  const presetTitles = {
    vfx: '🎬 VFX · 색채 마스터', threeD: '🧊 3D · 4DGS 아키텍트',
    code: '💻 풀스택 엔진 장인', research: '🔍 전략 · 검수 현자'
  };
  const providers = {};
  for (const k of ['claude', 'gemini', 'codex', 'hermes']) {
    const p = base.providers?.[k] || { baseLevel: 12, classTitle: '🎬 VFX · 색채 마스터', connected: true };
    const lv = tierFloor ? Math.max(tierFloor, Math.round(tierFloor + (k === 'claude' ? 3 : k === 'gemini' ? 1 : 0))) : p.baseLevel;
    providers[k] = {
      ...p,
      baseLevel: lv,
      classTitle: userProfilePref.preset !== 'auto' ? (presetTitles[userProfilePref.preset] || p.classTitle) : p.classTitle
    };
  }
  return { ...base, domains, providers };
}

function renderProfileModal() {
  if (!el.profileModal) return;
  const prof = getEffectiveDomainProfile(liveState?.domainProfile);
  const env = prof.localEnv || {};
  if (el.profileEnvRow) {
    const src = liveState?.sources || {};
    const items = [
      ['claude', 'Claude Code', `프로젝트 ${env.claude?.projects || 0} · 스킬 ${env.claude?.skills || 0}`],
      ['codex', 'Codex CLI', `세션 ${env.codex?.sessions || 0} · 스킬 ${env.codex?.skills || 0}`],
      ['gemini', 'Gemini CLI', `세션 폴더 ${env.gemini?.items || 0}`]
    ];
    el.profileEnvRow.innerHTML = items.map(([key, name, sub]) => {
      const s = src[key] || { enabled: env[key]?.enabled !== false, detected: Boolean(env[key]?.connected) };
      const status = !s.enabled ? '⚪ 꺼짐' : (s.detected ? '🟢 연결됨' : '🟡 미설치');
      const cls = !s.enabled ? '' : (s.detected ? 'on' : 'missing');
      return `<button type="button" class="profile-env-pill ${cls}" data-source="${key}" data-enabled="${s.enabled ? 1 : 0}" title="클릭해서 ${name} 연결 ${s.enabled ? '끊기' : '하기'}">${status} · ${name} <small style="opacity:0.78">(${sub})</small></button>`;
    }).join('');
  }
  el.profilePresetGrid?.querySelectorAll('[data-preset]').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-preset') === userProfilePref.preset);
  });
  el.profileTierGrid?.querySelectorAll('[data-tier]').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-tier') === userProfilePref.tier);
  });
  if (el.profileStatsWrap) {
    const domMeta = [
      ['vfx',      '🎬 VFX · 색보정',   '#f43f5e'],
      ['threeD',   '🧊 3D · 4DGS',      '#38bdf8'],
      ['code',     '💻 풀스택 · 엔진',  '#22c55e'],
      ['research', '🔍 리서치 · 검수',  '#c084fc'],
      ['devops',   '🚀 배포 · MCP',     '#f59e0b']
    ];
    const leftHtml = `<div class="profile-box">${domMeta.map(([k, lbl, col]) => {
      const v = prof.domains?.[k] ?? 50;
      return `<div class="profile-stat-row">
        <span class="profile-stat-label">${lbl}</span>
        <div class="profile-stat-track"><div class="profile-stat-fill" style="width:${v}%;background:${col}"></div></div>
        <span class="profile-stat-val">${v}</span>
      </div>`;
    }).join('')}</div>`;
    const provMeta = [
      ['claude', '✴️ 클로드 (Opus·Fable)'],
      ['gemini', '✦ 제미나이 (Antigravity)'],
      ['codex',  '>_ 코덱스 (Astra)'],
      ['hermes', '🔫 헤르메스 마린']
    ];
    const rightHtml = `<div class="profile-box">${provMeta.map(([k, lbl]) => {
      const p = prof.providers?.[k] || { baseLevel: 10, classTitle: 'AI 사도' };
      return `<div class="profile-prov-row">
        <span><b>${lbl}</b><br/><small style="color:#94a3b8">${escapeHtml(p.classTitle)}</small></span>
        <span class="profile-prov-lv">Lv.${p.baseLevel}</span>
      </div>`;
    }).join('')}</div>`;
    el.profileStatsWrap.innerHTML = leftHtml + rightHtml;
  }
}

function setTicker(text) {
  if (el.kairoTickerText && text) el.kairoTickerText.textContent = text;
}

function openTray(groupKey) {
  if (!el.kairoTray) return;
  const titles = {
    powers: '⚡ 신의 권능 (10종)',
    events: '🌪️ 실시간 사건·날씨 (13종)',
    worlds: '🌍 공간 탐색기 · 239종'
  };
  el.kairoTrayTitle.textContent = titles[groupKey] || '메뉴';
  el.kairoTray.querySelectorAll('.tray-group').forEach((g) => {
    g.classList.toggle('hidden', g.getAttribute('data-tray') !== groupKey);
  });
  el.kairoTray.classList.remove('hidden');
}

function unlockAchievement(id, fallbackIcon = null, fallbackTitle = null, fallbackDesc = null) {
  const def = rpg.unlock(id);
  if (def) {
    showToast(def.icon, `${def.title} (+100 GP)`, def.desc);
    syncRpgUI();
  } else if (fallbackTitle && !rpg.state.achievements.includes(id)) {
    showToast(fallbackIcon || '🏆', fallbackTitle, fallbackDesc || '');
  }
}

function showCameoBanner(icon, text) {
  if (!el.cameoBanner) return;
  el.cameoBannerIcon.textContent = icon;
  el.cameoBannerText.textContent = text;
  el.cameoBanner.classList.remove('hidden');
  clearTimeout(cameoBannerTimer);
  cameoBannerTimer = setTimeout(() => el.cameoBanner.classList.add('hidden'), 9500);
}

function syncRpgUI() {
  if (el.rpgModal && !el.rpgModal.classList.contains('hidden')) {
    renderRpgModal();
  }
}

function renderRpgModal() {
  const lvInfo = rpg.getLevelInfo(rpg.state.totalXp);
  el.rpgSummaryBar.innerHTML = `
    <span>${lvInfo.badge} 신 레벨 Lv.${lvInfo.lv} <b>${lvInfo.title}</b> (${lvInfo.xp} XP)</span>
    <span style="color:#facc15;font-family:'JetBrains Mono',monospace;">⚡ 보유 신력: ${rpg.state.godPoints} GP</span>
    <span style="color:#8aa395;">방문 월드: ${rpg.state.visitedWorlds.length}/15</span>
  `;

  const providers = [
    { key: 'gemini', label: '✦ 제미나이 POD', col: '#4F9EFF' },
    { key: 'claude', label: '✳ 클로드 POD', col: '#E07850' },
    { key: 'codex',  label: '>_ 코덱스 POD', col: '#10B981' },
    { key: 'hermes', label: '🔫 헤르메스 마린', col: '#3B82F6' }
  ];
  el.deskUpgradeGrid.innerHTML = providers.map((p) => {
    const lv = rpg.state.deskLevels[p.key] || 1;
    const cost = lv * 200;
    const maxed = lv >= 5;
    const canAfford = !maxed && rpg.state.godPoints >= cost;
    return `
      <div class="desk-card" style="border-top:2px solid ${p.col}">
        <div class="desk-card-head">
          <span>${p.label}</span>
          <span class="desk-lv">Lv.${lv} / 5</span>
        </div>
        <div class="desk-perk">${DESK_PERKS[lv - 1]}</div>
        <button class="desk-up-btn" data-up="${p.key}" ${!canAfford ? 'disabled' : ''}>
          ${maxed ? '👑 MAX 신화급' : `⬆️ 업그레이드 (${cost} GP)`}
        </button>
      </div>
    `;
  }).join('');

  el.deskUpgradeGrid.querySelectorAll('[data-up]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prov = btn.getAttribute('data-up');
      const res = rpg.upgradeDesk(prov);
      if (res.ok) {
        audio.playBlessing();
        showToast('🖥️', `${prov.toUpperCase()} 데스크 Lv.${res.newLevel}!`, DESK_PERKS[res.newLevel - 1]);
        if (res.newLevel >= 3) unlockAchievement('desk-lv3');
        if (res.newLevel >= 5) unlockAchievement('desk-lv5');
        syncRpgUI();
      } else {
        showToast('⚠️', '신력(GP) 부족', res.reason);
      }
    });
  });

  el.achCount.textContent = `${rpg.getUnlockedCount()}/${ACHIEVEMENTS.length}`;
  el.achGrid.innerHTML = ACHIEVEMENTS.map((a) => {
    const ok = rpg.state.achievements.includes(a.id);
    return `
      <div class="ach-item ${ok ? 'unlocked' : ''}">
        <div class="ach-icon">${ok ? a.icon : '🔒'}</div>
        <div>
          <div class="ach-title">${escapeHtml(a.title)}</div>
          <div class="ach-desc">${escapeHtml(a.desc)}</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderCodexModal(tabKey = activeCodexTab) {
  activeCodexTab = tabKey;
  el.codexTabs.querySelectorAll('[data-ctab]').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-ctab') === tabKey);
  });

  if (tabKey === 'cameos') {
    el.codexGrid.innerHTML = CAMEO_CATALOG.map((c) => `
      <div class="codex-card" data-spawn-cameo="${c.id}" style="border-left:3px solid ${c.color}">
        <div class="codex-card-top">
          <span class="codex-title">${c.icon} ${escapeHtml(c.name)}</span>
          <span class="codex-angle">즉시 난입</span>
        </div>
        <div class="codex-quip">${escapeHtml(c.tagline)}</div>
        <div class="codex-quip" style="color:#94a3b8;">발동 이유: ${escapeHtml(c.defaultReason)}</div>
      </div>
    `).join('');

    el.codexGrid.querySelectorAll('[data-spawn-cameo]').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-spawn-cameo');
        el.codexModal.classList.add('hidden');
        setWorldUI('hq');
        engine?.spawnCameo(id, `신이 도감에서 직접 소환!`);
      });
    });
    return;
  }

  const list = MICRO_SCENES[tabKey] || [];
  el.codexGrid.innerHTML = list.map((s) => {
    const aMeta = CAMERA_ANGLES[s.angle] || { label: s.angle };
    return `
      <div class="codex-card" data-play-micro="${escapeHtml(s.id)}" data-phase="${escapeHtml(tabKey)}" style="border-left:3px solid ${s.palette?.[2] || '#76B900'}">
        <div class="codex-card-top">
          <span class="codex-title">${s.icon} ${escapeHtml(s.title)}</span>
          <span class="codex-angle">${escapeHtml(aMeta.label || s.angle)}</span>
        </div>
        <div class="codex-quip">"${escapeHtml(s.quip)}"</div>
      </div>
    `;
  }).join('');

  el.codexGrid.querySelectorAll('[data-play-micro]').forEach((card) => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-play-micro');
      const ph = card.getAttribute('data-phase');
      const found = (MICRO_SCENES[ph] || []).find((x) => x.id === id);
      if (found) {
        el.codexModal.classList.add('hidden');
        const phaseZoneMap = { coding: 1, tool_call: 8, thinking: 3, search: 12, debug_combat: 7, ship_deploy: 11 };
        engine?.isoWorld?.focusZone(phaseZoneMap[ph] || 2);
        engine?.setMicroScene(found);
        setWorldUI('micro_stage');
        audio.playMagicSpell();
        unlockAchievement('micro-stage');
      }
    });
  });
}

function getPortraitUrl(provider, id) {
  const sheets = loadedAssets?.characters?.[provider];
  if (!sheets?.length) return '';
  const variant = hashString(id) % sheets.length;
  const key = `${provider}-${variant}`;
  if (portraitCache.has(key)) return portraitCache.get(key);
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheets[variant].sheet, 16, 4, 16, 18, 0, 0, 32, 36);
  const url = c.toDataURL();
  portraitCache.set(key, url);
  return url;
}

function updateWeatherBadge(ws) {
  const mode = weatherOverride || ws?.weather || 'sunny';
  const info = WEATHER_UI[mode] || WEATHER_UI.sunny;
  el.weatherPill.className = `kairo-wood-plaque ${mode}`;
  el.weatherIcon.textContent = info.icon;
  el.weatherText.textContent = weatherOverride ? info.label : (ws?.weatherLabel || info.label);
  el.roofMeter.textContent = mode === 'flood'
    ? `토큰 ${ws?.tokenBurnRate ?? 88}%`
    : EXTRA_WEATHER_META[mode]
      ? info.roof
      : `지붕 ${weatherOverride ? info.roof : `${ws?.roofIntegrity ?? 100}%`}`;
}

function setWorldUI(worldKey) {
  if (worldKey === 'auto') {
    engine?.setAutoCut(true);
    engine?.setManualSplit(null);
    el.btnAutocut?.classList.add('active');
    el.btnModeAuto?.classList.add('active');
  } else {
    engine?.setCameraMode(worldKey);
    el.btnModeAuto?.classList.remove('active');
  }
  el.worldRibbon?.querySelectorAll('.world-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-world') === worldKey);
  });
  document.querySelectorAll('[data-quick-world]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-quick-world') === worldKey);
  });
  if (liveState) syncMainLiveDock([...(liveState.agents || []), ...(liveState.subagents || [])]);
  el.kairoTray?.classList.add('hidden');
  if (worldKey !== 'hq' && worldKey !== 'auto') {
    if (worldKey === 'micro_stage') {
      unlockAchievement('micro-stage');
    } else {
      const visited = rpg.recordWorldVisit(worldKey);
      if (visited >= 5) unlockAchievement('worlds-5');
      if (visited >= 12) unlockAchievement('worlds-all');
      const meta = MISSION_META[worldKey];
      if (meta) {
        setTicker(`${meta.icon} [${meta.label}] ${meta.sub} — 화면을 클릭해 상호작용하세요!`);
      }
      syncRpgUI();
    }
  }
}

function buildDemoState(tick) {
  if (fixtureScenario) return buildFixtureState(tick, fixtureScenario, (w) => WEATHER_UI[w]?.label || w);
  const phaseIdx = tick % 9;
  const nowIso = new Date().toISOString();
  const weatherCycle = ['rebuilding', 'blackhole', 'flood', 'boss_battle', 'blackout', 'collapse', 'jackpot', 'lava', 'sunny'];
  const demoWeather = weatherCycle[phaseIdx];

  const agents = [
    {
      id: 'demo-hermes-marine', title: '헤르메스 마린 · 버그 소탕 화력 지원', project: 'Hermes Squad',
      provider: 'hermes', model: 'Hermes Marine v2', state: 'working', phase: 'debug_combat',
      microSceneHint: 'hermes marine gauss rifle bug combat',
      isBusy: true, isSubagent: false, contextPct: 76, contextStage: 'overclock', mission: 'bug_arena',
      activity: { action: 'terminal', icon: '🔫', label: '가우스 소총 버그 제압 중', detail: '스팀팩 ON · 테스트 47개 소탕' },
      updatedAt: nowIso, ageSec: 1
    },
    {
      id: 'demo-claude-vfx', title: 'VFX 4K 키잉 & 레이어 패치', project: 'Rooftop_Cinema_4K',
      provider: 'claude', model: 'Claude Opus', state: phaseIdx === 4 ? 'waiting_user' : 'delegating', phase: 'thinking',
      microSceneHint: 'gollum token ring roto mask thinking',
      isBusy: true, isSubagent: false, contextPct: phaseIdx === 5 ? 95 : 82, contextStage: 'overclock', mission: 'vfx_roto',
      activity: phaseIdx === 4
        ? { action: 'waiting_user', icon: '❗', label: '승인 기다리는 중!', detail: 'E컷 마스크 패치 확인' }
        : { action: 'delegating', icon: '🎬', label: 'VFX 로토 패치 협업', detail: 'AI 국소 마스크 패치' },
      updatedAt: nowIso, ageSec: 1
    },
    {
      id: 'demo-gemini-3d', title: 'AI 이미지를 3D로 구현 & Higgsfield MCP', project: '3D 포지',
      provider: 'gemini', model: 'Gemini 4 Neon', state: phaseIdx === 8 ? 'celebrating' : 'working', phase: 'tool_call',
      microSceneHint: 'harry potter spell skill.md three.js higgsfield mcp',
      isBusy: phaseIdx !== 8, isSubagent: false, contextPct: 68, contextStage: 'heavy',
      mission: phaseIdx % 2 === 0 ? 'skill_3d' : 'higgs_cinema',
      activity: phaseIdx % 2 === 0
        ? { action: 'tool', icon: '🧊', label: '3D 메쉬 & SKILL.md 호출', detail: 'Higgsfield MCP + Three.js' }
        : { action: 'search', icon: '🎥', label: '힉스필드 시사회 렌더', detail: '4:3 60fps Commercial' },
      updatedAt: nowIso, ageSec: 2
    },
    {
      id: 'demo-codex-git', title: '아스트라 166종 씬 & 깃허브 업로드', project: '플레어유',
      provider: 'codex', model: 'GPT 6.2 Astra', state: 'working', phase: 'ship_deploy',
      microSceneHint: 'github spacex deploy commit push',
      isBusy: true, isSubagent: false, contextPct: 54, contextStage: 'warm', mission: phaseIdx % 2 === 0 ? 'github' : 'tesla',
      activity: phaseIdx % 2 === 0
        ? { action: 'terminal', icon: '🐙', label: 'GitHub 도크 PR 푸시', detail: 'git push origin main' }
        : { action: 'terminal', icon: '🚗', label: '테슬라 고속 빌드 질주', detail: 'node --check 166 scenes' },
      updatedAt: nowIso, ageSec: 3
    },
    {
      id: 'demo-claude-hill', title: '종이꽃 언덕 · 꼭대기마을 · 연필마을', project: '플레어유',
      provider: 'claude', model: 'Claude Opus 5.5', state: 'working', phase: 'coding',
      microSceneHint: 'paper flower hill color grade coding',
      isBusy: true, isSubagent: false, contextPct: 60, contextStage: 'heavy', mission: 'paper_hill',
      activity: { action: 'coding', icon: '🌸', label: '종이꽃 언덕 LUT 보정', detail: '하늘 & 인물 색감' },
      updatedAt: nowIso, ageSec: 4
    },
    {
      id: 'demo-gemini-magic', title: '마법 학원 & 서울 추리 느와르', project: '멀티버스',
      provider: 'gemini', model: 'Gemini 4 Neon', state: 'ready', phase: 'search',
      microSceneHint: 'harry potter hogwarts library seoul noir',
      isBusy: false, isSubagent: false, contextPct: 32, contextStage: 'warm', mission: 'magic_academy',
      activity: { action: 'search', icon: '🪄', label: '마법 도서관 단서 탐색', detail: '골든 스니치 추적' },
      updatedAt: nowIso, ageSec: 40
    }
  ];

  const subagents = [
    {
      id: 'demo-sub-opus', title: 'AI 국소 마스크 패치 (SUB)', project: 'Rooftop_Cinema_4K',
      provider: 'claude', model: 'Claude Opus', state: 'working', phase: 'coding',
      isBusy: true, isSubagent: true, parentThreadId: 'demo-claude-vfx',
      contextPct: 86, contextStage: 'overclock', mission: 'vfx_roto',
      activity: { action: 'tool', icon: '🎬', label: '마스크 로토 패치', detail: 'Roto Patch' },
      updatedAt: nowIso, ageSec: 1
    }
  ];

  const feed = [
    { id: 'f0', provider: 'hermes', threadTitle: '헤르메스 마린 분대', icon: '🔫', label: '가우스 소총 버그 소탕', detail: '스팀팩 ON · 드롭포드 착륙', updatedAt: nowIso },
    { id: 'f1', provider: 'claude', threadTitle: 'AI 국소 마스크 패치', icon: '🎬', label: 'VFX 로토 스테이지', detail: '로토 국소 패치', updatedAt: nowIso },
    { id: 'f2', provider: 'gemini', threadTitle: 'AI 이미지를 3D로 구현', icon: '🧊', label: 'Higgsfield MCP + 3D', detail: 'SKILL.md 종이학 소환', updatedAt: nowIso },
    { id: 'f3', provider: 'codex',  threadTitle: '아스트라 166종 마이크로 씬', icon: '🎲', label: '6종 카메라 앵글 배포', detail: '생각 52종 + 호출 32종', updatedAt: nowIso }
  ];

  return {
    ok: true, timestamp: nowIso, agents, subagents, feed,
    worldStatus: {
      weather: demoWeather,
      weatherLabel: WEATHER_UI[demoWeather].label,
      alertReason: `데모 시나리오: ${WEATHER_UI[demoWeather].label}`,
      roofIntegrity: demoWeather === 'collapse' ? 22 : demoWeather === 'boss_battle' ? 48 : demoWeather === 'rebuilding' ? 84 : 100,
      tokenBurnRate: demoWeather === 'flood' ? 94 : demoWeather === 'lava' ? 91 : 48,
      floodTarget: demoWeather === 'flood' ? 0.9 : 0,
      maxCtx: 95
    },
    summary: { totalThreads: 72, todayRuns: 64, working: 5, waiting: 0, ready: 2, activeSubagents: 1 }
  };
}

let inspectedAgent = null;
function renderInspector(agent) {
  // Character floating inspector popup is permanently hidden per user request (never pops up as overlay/modal!)
  inspectedAgent = agent || null;
  el.inspector?.classList.add('hidden');
}

// ── MAIN-SCREEN LIVE ACTION MONITOR DOCK (renders live animated detail scenes right inside the Main Map!) ──
let liveDockVisible = true;
let liveDockUseMicro = false;
let liveDockAgents = [];
let liveDockCanvases = [];
let liveDockRaf = null;
let liveDockLastDraw = 0;

function pickDockMission(a) {
  if (!a) return 'four_dgs';
  if (a.mission && a.mission !== 'hq' && MISSION_META[a.mission]) return a.mission;
  if (a.phase === 'debug_combat' || a.state === 'error') return 'bug_arena';
  if (a.phase === 'ship_deploy') return 'github';
  if (a.phase === 'search') return 'space';
  if (a.phase === 'tool_call') return 'skill_3d';
  return 'four_dgs';
}

function syncMainLiveDock(combined) {
  if (!el.mainLiveDock || !el.mldCards) return;
  const onMainMap = !engine || (engine.activeScene === 'iso_campus' && !engine.splitDirector?.active);
  if (!liveDockVisible || !onMainMap) {
    el.mainLiveDock.classList.add('hidden');
    return;
  }
  el.mainLiveDock.classList.remove('hidden');

  const busy = (combined || []).filter((a) => a.isBusy || a.state === 'error' || a.state === 'waiting_user');
  const featured = busy.length ? busy.slice(0, 2) : (combined || []).slice(0, 1);
  if (!featured.length) {
    el.mainLiveDock.classList.add('hidden');
    return;
  }

  const sig = featured.map((a) => `${a.id}:${a.mission}:${a.phase}:${a.activity?.detail || ''}:${liveDockUseMicro}`).join('|');
  if (el.mldCount) {
    const extra = Math.max(0, busy.length - featured.length);
    el.mldCount.textContent = busy.length ? `${busy.length}개 가동${extra > 0 ? ` (+${extra})` : ''}` : '최근 작업';
  }
  if (el.mldCards.dataset.sig === sig) {
    liveDockAgents = featured;
    // Smoothly update ETA text in place without recreating canvas DOM nodes!
    featured.forEach((a, idx) => {
      const card = el.mldCards.querySelector(`[data-mld-idx="${idx}"] .mld-meta span:first-child`);
      if (card) card.textContent = a.eta?.label || (Number.isFinite(a.contextPct) ? 'CTX ' + a.contextPct + '%' : '');
    });
    return;
  }
  el.mldCards.dataset.sig = sig;
  liveDockAgents = featured;

  el.mldCards.innerHTML = featured.map((a, idx) => {
    const theme = BRAND_THEMES[a.provider] || BRAND_THEMES.gemini;
    const mKey = pickDockMission(a);
    const meta = MISSION_META[mKey] || MISSION_META.four_dgs;
    const micro = pickMicroScene(a.phase || 'thinking', idx, a.microSceneHint || a.title || '');
    const tagTxt = liveDockUseMicro ? `${micro.icon} ${micro.title}` : `${meta.icon} ${meta.label}`;
    const who = `${a.provider === 'hermes' ? '헤르메스' : theme.koName} Lv.${a.level || 1}`;
    const detail = `${a.activity?.icon || '⚡'} ${a.activity?.label || '작업 중'}${a.activity?.detail ? ` — ${a.activity.detail}` : ''}`;
    const etaTxt = a.eta?.label || (Number.isFinite(a.contextPct) ? 'CTX ' + a.contextPct + '%' : '');
    return `
      <div class="mld-card" data-mld-idx="${idx}" style="border-color:${theme.primary}88">
        <div class="mld-card-top">
          <span class="mld-who" style="color:${theme.light}">${theme.glyph} ${escapeHtml(who)}</span>
          <span class="mld-scene-tag">${escapeHtml(tagTxt.slice(0, 15))}</span>
        </div>
        <canvas class="mld-canvas" data-mld-canvas="${idx}" width="224" height="112"></canvas>
        <div class="mld-card-foot">
          <div class="mld-detail" title="${escapeHtml(detail)}">${escapeHtml(detail)}</div>
          <div class="mld-meta">
            <span>${escapeHtml(etaTxt)}</span>
            <span style="color:#94a3b8">클릭 확대 ↗</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  liveDockCanvases = [...el.mldCards.querySelectorAll('canvas[data-mld-canvas]')];
  el.mldCards.querySelectorAll('.mld-card').forEach((card) => {
    card.addEventListener('click', () => {
      const idx = parseInt(card.getAttribute('data-mld-idx') || '0', 10);
      const a = liveDockAgents[idx];
      if (!a) return;
      selectedId = a.id;
      if (liveDockUseMicro) {
        engine?.setMicroScene(pickMicroScene(a.phase || 'thinking', idx, a.microSceneHint || a.title || ''));
        setWorldUI('micro_stage');
      } else {
        setWorldUI(pickDockMission(a));
      }
    });
  });
}

function startLiveDockLoop() {
  if (liveDockRaf) return;
  const tick = (now) => {
    liveDockRaf = requestAnimationFrame(tick);
    if (now - liveDockLastDraw < 48) return; // crisp ~20fps mini-monitors (zero perf impact on 60fps main map!)
    liveDockLastDraw = now;
    const t = now / 1000;

    // 1. Render Main-Screen Bottom-Left Live Monitor Dock canvases
    if (liveDockVisible && el.mainLiveDock && !el.mainLiveDock.classList.contains('hidden') && !el.mainLiveDock.classList.contains('collapsed')) {
      for (let i = 0; i < liveDockCanvases.length; i++) {
        const c = liveDockCanvases[i];
        const a = liveDockAgents[i];
        if (!c || !a) continue;
        const ctx = c.getContext('2d');
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        if (liveDockUseMicro) {
          const micro = pickMicroScene(a.phase || 'thinking', i, a.microSceneHint || a.title || '');
          renderMicroSceneStage(ctx, c.width, c.height, t, micro, a, loadedAssets);
        } else {
          ctx.scale(c.width / 448, c.height / 272);
          renderMissionScene(ctx, 448, 272, pickDockMission(a), t + i * 0.4, loadedAssets, a, false);
        }
        ctx.restore();
      }
    }

    // 2. Render Inline Preview inside Character Inspector when open!
    if (inspectedAgent && el.inspector && !el.inspector.classList.contains('hidden') && el.inspPreviewCanvas) {
      const c = el.inspPreviewCanvas;
      const ctx = c.getContext('2d');
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.scale(c.width / 448, c.height / 272);
      renderMissionScene(ctx, 448, 272, pickDockMission(inspectedAgent), t, loadedAssets, inspectedAgent, false);
      ctx.restore();
    }
  };
  liveDockRaf = requestAnimationFrame(tick);
}

function sanitizeDisplayDetail(raw, label) {
  const s = String(raw || '').trim();
  if (!s || /^[\{\[]/.test(s) || /"cell_id"|"yield_time|"\w+"\s*:/.test(s)) return '';
  if (label && s.toLowerCase() === String(label).trim().toLowerCase()) return '';
  if (/^(?:exec|bash|shell|tool)$/i.test(s) && label && /exec|터미널|실행|완료/i.test(label)) return '';
  // Mask raw internal frame/commercial filenames into clean readable work descriptions
  if (/\.(?:png|jpe?g|webp|exr|psd|mp4|mov)$/i.test(s) || /_f\d{3,}|timestrip|shoes|shohei|플레어유|신발컷|로토 세 지역/i.test(s)) {
    return '미디어 시퀀스 검수';
  }
  return s.length > 56 ? s.slice(0, 55).trimEnd() + '…' : s;
}

function applyState(state) {
  if (!state || !state.ok) return;
  // DEMO command-deck agents ride on top of the live/fixture state (never replace it).
  if (commandDeck) state = commandDeck.decorate(state);

  const s = state.summary || {};
  const ws = state.worldStatus || {};
  updateWeatherBadge(ws);

  const combined = [...(state.agents || []), ...(state.subagents || [])];
  const prof = getEffectiveDomainProfile(state.domainProfile);
  // Compute domain-calibrated persistent RPG Level BEFORE building projectCards (fixes E6 Lv.1 vs Lv.16-28 mismatch!)
  const autoDeskLevels = { gemini: 1, claude: 1, codex: 1, hermes: 1 };
  const lvToPod = (lv) => (lv >= 25 ? 5 : lv >= 20 ? 4 : lv >= 15 ? 3 : lv >= 10 ? 2 : 1);
  for (const k of ['claude', 'gemini', 'codex', 'hermes']) {
    const lv = prof.providers?.[k]?.baseLevel || 12;
    autoDeskLevels[k] = lvToPod(lv);
  }
  if (engine) engine.setDeskLevels(autoDeskLevels);
  const topLv = Math.max(
    prof.providers?.claude?.baseLevel || 12,
    prof.providers?.gemini?.baseLevel || 10,
    prof.providers?.codex?.baseLevel || 10
  );
  if (el.telGp) el.telGp.textContent = `Lv.${topLv}`;
  if (el.telAutoLv) el.telAutoLv.textContent = 'AUTO';
  if (el.autoEvolveNote) {
    el.autoEvolveNote.textContent = `✨ 워크스테이션 자동 진화 · 클로드 T${autoDeskLevels.claude} · 제미나이 T${autoDeskLevels.gemini} · 코덱스 T${autoDeskLevels.codex}`;
  }
  for (const a of combined) {
    const baseXp = rpg.state.roster[a.provider]?.xp || 120;
    const xpLv = rpg.getLevelInfo(baseXp).lv;
    const cal = prof.providers?.[a.provider];
    a.level = cal?.baseLevel || xpLv;
    a.classTitle = cal?.classTitle || '🤖 AI 사도';
  }
  if (engine) engine.syncState(state);

  const workingNow = combined.filter((a) => a.isBusy).length;
  const activeSubsNow = (state.subagents || []).filter((a) => a.isBusy).length;
  const readyNow = combined.filter((a) => !a.isBusy).length;
  el.statWorking.textContent = workingNow;
  el.statSub.textContent = activeSubsNow;
  el.statReady.textContent = readyNow;
  el.statRuns.textContent = s.todayRuns ?? combined.length;

  const projects = new Map();
  for (const a of combined) {
    const key = a.projectId || a.project || a.id;
    const group = projects.get(key) || { name: a.project || '새 프로젝트', roots: [], subs: [] };
    (a.isSubagent ? group.subs : group.roots).push(a);
    projects.set(key, group);
  }
  const compareActivity = (a, b) =>
    Number(b.isBusy) - Number(a.isBusy) ||
    Number(b.state === 'error') - Number(a.state === 'error') ||
    (a.ageSec || 0) - (b.ageSec || 0);
  const projectCards = [...projects.values()].map(({ name, roots, subs }) => {
    roots.sort(compareActivity);
    subs.sort(compareActivity);
    const main = roots[0] || subs[0];
    const active = main.isBusy ? main : subs.find((sub) => sub.isBusy) || (main.state === 'error' ? main : subs.find((sub) => sub.state === 'error')) || main;
    const hasErrorSibling = [...roots, ...subs].some((x) => x.state === 'error') && active.state !== 'error';
    return {
      ...main,
      activeWorkerId: active.id,
      project: name,
      isBusy: active.isBusy,
      state: active.state,
      hasErrorSibling,
      activity: active.activity,
      mission: active.mission || main.mission,
      contextPct: Number.isFinite(active.contextPct) ? active.contextPct : main.contextPct,
      contextStage: active.contextStage || main.contextStage,
      party: subs.filter((sub) => sub !== main),
      peers: roots.slice(1),
      openCount: [...roots, ...subs].filter((a) => a.isBusy).length
    };
  }).sort(compareActivity);

  if (el.projBarsWrap) {
    el.projBarsWrap.innerHTML = projectCards.filter((p) => p.openCount).slice(0, 5).map((p) =>
      '<span class="proj-pill"><span class="proj-name">' + escapeHtml(p.project) +
      '</span><span class="proj-count">작업 중 ' + p.openCount + '</span></span>').join('');
    document.getElementById('project-progress-strip').hidden = !el.projBarsWrap.innerHTML;
  }
  el.agentsCount.textContent = `프로젝트 ${projects.size} · 작업 중 ${workingNow} · 서브 ${activeSubsNow} · 대기 ${readyNow}`;

  const contexts = combined.map((a) => a.contextPct).filter(Number.isFinite);
  const maxCtx = contexts.length ? Math.max(...contexts) : null;
  const gpuLoad = Math.min(99, 14 + (s.working || 0) * 24 + Math.round((maxCtx ?? 0) * 0.25));
  if (el.telLoad) el.telLoad.textContent = gpuLoad + '%';
  if (el.telCtx) {
    el.telCtx.parentElement.hidden = maxCtx === null;
    el.telCtx.textContent = maxCtx === null ? '' : maxCtx + '%';
    el.telCtx.classList.toggle('hot', maxCtx >= 75);
  }
  if (el.telTok) {
    const actIdx = ws.activityIndex ?? ws.tokenBurnRate ?? 15;
    el.telTok.textContent = `${actIdx}%`;
    el.telTok.classList.toggle('hot', actIdx >= 75);
  }

  // Render Live Quantitative Telemetry Alert & Actionable Recovery Guide Bar!
  if (el.diagGuideBar) {
    const diags = Array.isArray(ws.diagnostics) ? ws.diagnostics : [];
    if (diags.length > 0) {
      const top = diags[0];
      el.diagGuideBar.classList.remove('hidden', 'level-error', 'level-warn');
      el.diagGuideBar.classList.add(top.level === 'error' ? 'level-error' : 'level-warn');
      if (el.diagBadge) el.diagBadge.textContent = top.level === 'error' ? '🚨 과부하 가이드' : '⚠️ 진단 가이드';
      if (el.diagMetric) el.diagMetric.textContent = top.metric;
      if (el.diagText) el.diagText.textContent = diags.length > 1 ? `${top.guide} (외 ${diags.length - 1}건)` : top.guide;
    } else {
      el.diagGuideBar.classList.add('hidden');
    }
  }

  // Update Kairosoft Power/Context meter ("마력") & Live Cause Ticker (P1 #6: strictly attribute subagents to their parent!)
  const powerScore = (rpg.state.totalXp || 120) * 8 + (maxCtx ?? 0) * 35 + (s.todayRuns || 0) * 12;
  if (el.kairoPowerVal) el.kairoPowerVal.textContent = String(powerScore);
  if (el.kairoPowerFill) el.kairoPowerFill.style.width = `${Math.min(100, maxCtx ?? 0)}%`;

  const trimEllip = (str, n) => {
    const t = String(str || '').trim();
    return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
  };
  const activeAgent = (state.agents || []).find((a) => a.isBusy) || combined.find((a) => a.isBusy) || combined[0];
  const activeSubs = (state.subagents || []).filter((sub) => sub.isBusy);
  const ownedSubs = activeAgent ? activeSubs.filter((sub) => sub.parentThreadId === activeAgent.id) : [];
  const listForTicker = ownedSubs.length > 0 ? ownedSubs : activeSubs;
  const subPrefix = ownedSubs.length > 0 ? `🤝 합류 서브(${ownedSubs.length})` : `🤝 실행 중 서브(${activeSubs.length})`;
  const subSummary = listForTicker.length > 0
    ? ` │ ${subPrefix}: ${listForTicker.slice(0, 3).map((sub) => `${(BRAND_THEMES[sub.provider] || BRAND_THEMES.gemini).glyph}${(BRAND_THEMES[sub.provider] || BRAND_THEMES.gemini).koName}(${trimEllip(sub.title || sub.model, 14)})`).join(', ')}`
    : '';
  if (ws.alertReason) {
    setTicker(`🚨 ${ws.weatherLabel || '경보'} — 원인: ${ws.alertReason}${subSummary}`);
  } else if (activeAgent) {
    const pMeta = PHASE_META[activeAgent.phase] || { icon: '⚡', label: '작업' };
    const ctxText = Number.isFinite(activeAgent.contextPct) ? ' · CTX ' + activeAgent.contextPct + '%' : '';
    const etaTail = activeAgent.eta?.label ? ' · ' + activeAgent.eta.label : '';
    setTicker(`${pMeta.icon} [${BRAND_THEMES[activeAgent.provider]?.koName || activeAgent.provider}] ${activeAgent.title} — ${activeAgent.activity?.label || '실행 중'}${ctxText}${etaTail}${subSummary}`);
  }

  if (selectedId) {
    const found = combined.find((a) => a.id === selectedId);
    if (found) renderInspector(found);
  }

  const nextAgentsHtml = projectCards
    .map((a) => {
      const theme = BRAND_THEMES[a.provider] || BRAND_THEMES.gemini;
      const chipLabel = STATE_LABELS[a.state] || a.state;
      const meta = MISSION_META[a.mission] || MISSION_META.hq;
      const pMeta = PHASE_META[a.phase] || { icon: '💭', label: '대기' };
      const portrait = getPortraitUrl(a.provider, a.id);
      const ctxPct = a.contextPct;
      const ctxStage = a.contextStage || (ctxPct >= 75 ? 'overclock' : ctxPct >= 55 ? 'heavy' : ctxPct >= 30 ? 'warm' : 'fresh');
      const act = a.activity?.label || pMeta.label;
      const portraitSlot = (member) => {
        const pic = getPortraitUrl(member.provider, member.id);
        const brand = BRAND_THEMES[member.provider] || BRAND_THEMES.gemini;
        const label = [brand.koName, member.title, member.activity?.label].filter(Boolean).join(' · ');
        return '<button type="button" class="party-slot' + (member.isBusy ? ' active' : '') +
          '" data-member="' + escapeHtml(member.id) + '" title="' + escapeHtml(label) +
          '" aria-label="' + escapeHtml(label) + '">' +
          (pic ? '<img src="' + pic + '" alt="" />' : escapeHtml(brand.glyph)) + '</button>';
      };
      const overflowPill = (extra, kindLabel) => {
        const txt = extra > 99 ? '+99+' : '+' + extra;
        return '<span class="party-overflow" title="' + kindLabel + ' ' + (extra + 4) + '명">' + txt + '</span>';
      };
      const partyHtml = a.party.length
        ? '<div class="party-row" aria-label="서브에이전트"><span>서브</span>' +
          a.party.slice(0, 4).map(portraitSlot).join('') +
          (a.party.length > 4 ? overflowPill(a.party.length - 4, '서브에이전트') : '') + '</div>'
        : '';
      const peersHtml = a.peers.length
        ? '<div class="party-row" aria-label="같은 프로젝트의 독립 세션"><span>같은 프로젝트</span>' +
          a.peers.slice(0, 4).map(portraitSlot).join('') +
          (a.peers.length > 4 ? overflowPill(a.peers.length - 4, '독립 세션') : '') + '</div>'
        : '';
      const imgThumbHtml = a.inspectedImage?.url
        ? `<div class="agent-img-pill" title="실시간 확인 중인 이미지: ${escapeHtml(a.inspectedImage.name)}">
            <img src="${escapeHtml(a.inspectedImage.url)}" alt="" />
            <span>👁️ ${escapeHtml(a.inspectedImage.name)}</span>
          </div>`
        : '';
      const cardModeCls = a.isBusy ? 'state-working' : (a.state === 'error' ? 'state-error' : (a.state === 'celebrating' ? 'state-clear' : 'state-idle'));
      const statusDisplay = a.isBusy ? `🔥 ${chipLabel}` : (a.state === 'error' ? `🚨 ${chipLabel}` : (a.state === 'celebrating' ? `✨ ${chipLabel}` : `❄️ ${chipLabel}`));
      const cleanDetail = sanitizeDisplayDetail(a.activity?.detail, act);
      return `
        <div class="agent-card ${a.provider} ${cardModeCls} ${a.isBusy ? 'busy' : ''} ${[a, ...a.peers, ...a.party].some((m) => selectedId === m.id) ? 'selected' : ''}" data-id="${escapeHtml(a.id)}">
          <div class="portrait-frame">
            ${portrait ? `<img class="portrait-img" src="${portrait}" alt="" />` : get3dLogoHtml(a.provider, 'logo-3d-portrait')}
          </div>
          <div class="agent-card-body">
            <div class="agent-card-top">
              <span class="agent-badge ${a.provider}">${get3dLogoHtml(a.provider)}${a.provider === 'hermes' ? '헤르메스 에이전트' : theme.koName} Lv.${a.level || 12}${a.isSubagent ? '·SUB' : ''}</span>
              <span class="status-chip ${a.state}">${statusDisplay}</span>${a.hasErrorSibling ? '<span class="status-chip error" title="같은 프로젝트 내 최근 오류">⚠ 오류</span>' : ''}
            </div>
            <div class="agent-title" title="${escapeHtml(a.project)}">${escapeHtml(a.project)}</div>
            <div class="agent-subline">
              <span class="agent-act" title="${escapeHtml(cleanDetail || act)}">${escapeHtml(act)}${cleanDetail ? ' · ' + escapeHtml(cleanDetail) : ''}</span>
              <span>${formatAge(a.ageSec || 0)}</span>
            </div>
            ${a.eta?.label ? `
            <div class="agent-eta-row">
              <span class="agent-eta-pill">${escapeHtml(a.eta.label)}</span>
              <div class="agent-eta-track"><div class="agent-eta-fill" style="width:${a.eta.progressPct ?? 0}%"></div></div>
            </div>` : ''}
            ${imgThumbHtml}
            ${partyHtml}
            ${peersHtml}
            <div class="ctx-bar-row">
              ${Number.isFinite(ctxPct) ? `<div class="ctx-track"><div class="ctx-fill ${ctxStage}" style="width:${ctxPct}%"></div></div><span class="ctx-tag">CTX ${ctxPct}%</span>` : ''}
              <button class="world-jump-mini" data-jump="${escapeHtml(a.mission || 'hq')}" data-worker-id="${escapeHtml(a.activeWorkerId || a.id)}">${meta.icon} ${meta.label}</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  // Skip innerHTML churn when unchanged (Fable P1 #9: eliminates lost clicks & image reload flicker!)
  if (el.agentList.dataset.lastHtml !== nextAgentsHtml) {
    el.agentList.dataset.lastHtml = nextAgentsHtml;
    el.agentList.innerHTML = nextAgentsHtml;
  }

  // Deduplicate consecutive identical event-log rows with crisp "×N" counter + sanitize raw JSON/empty repeats!
  const groupedFeed = [];
  for (const f of (state.feed || []).slice(0, 28)) {
    const cleanDet = sanitizeDisplayDetail(f.detail, f.label);
    const prev = groupedFeed[groupedFeed.length - 1];
    if (prev && prev.threadTitle === f.threadTitle && prev.label === f.label && prev.cleanDet === cleanDet) {
      prev._count = (prev._count || 1) + 1;
    } else {
      groupedFeed.push({ ...f, cleanDet, _count: 1 });
    }
    if (groupedFeed.length >= 16) break;
  }

  const nextFeedHtml = groupedFeed
    .map((f) => {
      const theme = BRAND_THEMES[f.provider] || BRAND_THEMES.gemini;
      const cntBadge = f._count > 1 ? `<span class="feed-dup-badge">×${f._count}</span>` : '';
      return `
        <div class="feed-item">
          <div class="feed-icon">${escapeHtml(f.icon || '⚡')}</div>
          <div class="feed-body">
            <div class="feed-head">
              <span class="feed-who ${f.provider}">${get3dLogoHtml(f.provider)}${escapeHtml(f.threadTitle)} ${cntBadge}</span>
              <span class="feed-time">${formatTimeShort(f.updatedAt)}</span>
            </div>
            <div class="feed-desc">${escapeHtml(f.label)}${f.cleanDet ? ` — ${escapeHtml(f.cleanDet)}` : ''}</div>
          </div>
        </div>
      `;
    })
    .join('');
  if (el.feedList.dataset.lastHtml !== nextFeedHtml) {
    el.feedList.dataset.lastHtml = nextFeedHtml;
    el.feedList.innerHTML = nextFeedHtml;
  }

  if (inspectedZoneRoom) renderZoneInspector(inspectedZoneRoom);
  if (el.profileModal && !el.profileModal.classList.contains('hidden')) renderProfileModal();
  syncMainLiveDock(combined);
}

function connectSSE() {
  const es = new EventSource('/api/stream');
  es.onopen = () => { if (!demoMode) el.liveDot.className = 'live-dot'; };
  es.onmessage = (ev) => {
    try {
      const data = JSON.parse(ev.data);
      liveState = data;
      if (!demoMode) applyState(data);
    } catch (e) {
      console.error('[SSE applyState error]', e);
    }
  };
  es.onerror = () => { if (!demoMode) el.liveDot.className = 'live-dot offline'; };
  const closeEs = () => { try { es.close(); } catch {} };
  window.addEventListener('pagehide', closeEs, { once: true });
  window.addEventListener('beforeunload', closeEs, { once: true });
}

function bindControls() {
  // Single delegated click listener on agentList (Fable P1 #9: never drops clicks during 1s SSE updates!)
  el.agentList?.addEventListener('click', (e) => {
    const card = e.target.closest('.agent-card');
    if (!card) return;
    const jumpBtn = e.target.closest('.world-jump-mini');
    const id = jumpBtn?.dataset.workerId || e.target.closest('[data-member]')?.dataset.member || card.dataset.id;
    selectedId = id;
    engine?.selectActor(id);
    const activeSt = demoMode ? buildDemoState(demoTick) : liveState;
    const all = [...(activeSt?.agents || []), ...(activeSt?.subagents || [])];
    const found = all.find((x) => x.id === id) || null;
    renderInspector(found);
    if (jumpBtn) setWorldUI(jumpBtn.getAttribute('data-jump') || 'hq');
    if (activeSt) applyState(activeSt);
  });
  // ── KAIROSOFT EVENT POPUP & PARCHMENT TRAY CONTROLS ──
  el.kairoEventPopup?.addEventListener('click', closeKairoEvent);
  el.ziClose?.addEventListener('click', closeZoneInspector);
  el.ziFocusBtn?.addEventListener('click', () => {
    if (inspectedZoneRoom) engine?.isoWorld?.focusZone(inspectedZoneRoom);
  });
  el.ziSceneBtn?.addEventListener('click', () => {
    const sec = SECTION_IDENTITY[inspectedZoneRoom];
    if (!sec) return;
    const ms = inspectedZoneMicro || pickMicroScene(engine?.isoWorld ? 'thinking' : 'thinking', Math.floor(Math.random() * 40), sec.name);
    showKairoEvent({
      title: `${sec.num} ${sec.shortName} 이벤트!`,
      speech: `${ms.icon} ${ms.quip}`,
      bodyHtml: `<b>${escapeHtml(sec.name)}</b> 구역에서<br/><b>"${escapeHtml(ms.title)}"</b> 씬이 실행되었습니다!`,
      microScene: ms,
      durationMs: 4200
    });
  });
  // Mobile bottom-sheet swipe-down close gesture
  let ziTouchY = 0;
  el.zoneInspector?.addEventListener('touchstart', (e) => { ziTouchY = e.touches[0]?.clientY || 0; }, { passive: true });
  el.zoneInspector?.addEventListener('touchend', (e) => {
    const dy = (e.changedTouches[0]?.clientY || 0) - ziTouchY;
    if (dy > 55) closeZoneInspector();
  }, { passive: true });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeZoneInspector(); });
  el.kairoTrayClose?.addEventListener('click', () => el.kairoTray?.classList.add('hidden'));
  document.querySelectorAll('[data-open-tray]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.getAttribute('data-open-tray');
      const isSameOpen = !el.kairoTray.classList.contains('hidden') && !el.kairoTray.querySelector(`[data-tray="${k}"]`)?.classList.contains('hidden');
      if (isSameOpen) el.kairoTray.classList.add('hidden');
      else openTray(k);
    });
  });
  document.querySelectorAll('[data-quick-world]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = btn.getAttribute('data-quick-world');
      setWorldUI(w);
    });
  });

  // ── 10 GOD POWERS TOOL SELECTOR ──
  el.godDock.querySelectorAll('.tool-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tool = btn.getAttribute('data-tool');
      el.godDock.querySelectorAll('.tool-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      engine?.setGodTool(tool);
      el.kairoTray?.classList.add('hidden');
      if (tool !== 'hand') setWorldUI('hq');
      if (tool === 'smite') unlockAchievement('tool-smite');
      if (tool === 'meteor') unlockAchievement('tool-meteor');
      if (tool === 'bless') unlockAchievement('tool-bless');
    });
  });

  // ── 13 WEATHER & DISASTER TRIGGER BAR ──
  el.godDock.querySelectorAll('.weather-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = btn.getAttribute('data-weather');
      el.godDock.querySelectorAll('.weather-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      weatherOverride = w === 'live' ? null : w;
      engine?.setWeatherOverride(weatherOverride);
      el.kairoTray?.classList.add('hidden');
      updateWeatherBadge((demoMode ? buildDemoState(demoTick) : liveState)?.worldStatus);
    });
  });

  // ── 15-WORLD + 166-MICRO-SCENE + 300+ SPACE EXPLORER ──
  el.worldRibbon.querySelectorAll('.world-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-world');
      if (target === 'micro_stage') {
        const next = engine?.cycleRandomMicroScene();
        if (next) showToast(next.icon, `166씬: ${next.title}`, `"${next.quip}" — 클릭 시 다음 씬!`);
      }
      setWorldUI(target);
    });
  });

  // Tabbed & Searchable 300+ Space Explorer inside 공간 목록!
  const expTabs = document.getElementById('world-explorer-tabs');
  const expSearch = document.getElementById('world-explorer-search');
  const expSubbar = document.getElementById('world-explorer-subbar');
  const expStatic = document.getElementById('world-explorer-static');
  const expDynamic = document.getElementById('world-explorer-dynamic');
  let activeExpTab = 'worlds';
  let activeMicroPhase = 'all';

  const SIM_LIST = [
    { key: 'live', icon: '📡', label: '실시간 자동' },
    { key: 'sunny', icon: '☀️', label: '쾌청' },
    { key: 'rain', icon: '🌧️', label: '소나기' },
    { key: 'storm', icon: '⛈️', label: '폭풍 경고' },
    { key: 'flood', icon: '🌊', label: '토큰 대홍수' },
    { key: 'collapse', icon: '🚨', label: '지붕 붕괴' },
    { key: 'rebuilding', icon: '🔨', label: '드론 재건' },
    { key: 'blackhole', icon: '🕳️', label: '컴팩션 블랙홀' },
    { key: 'boss_battle', icon: '👾', label: '머지 보스전' },
    { key: 'blackout', icon: '🔦', label: '429 정전' },
    { key: 'ghosts', icon: '👻', label: '환각 유령' },
    { key: 'jackpot', icon: '🎰', label: '캐시 잭팟' },
    { key: 'lava', icon: '🌋', label: '95°C 용암토스트' },
    { key: 'disco', icon: '🪩', label: 'RTX 디스코' }
  ];

  const renderWorldExplorer = () => {
    if (!expStatic || !expDynamic || !expSubbar) return;
    const q = (expSearch?.value || '').trim().toLowerCase();

    if (activeExpTab === 'worlds' && !q) {
      expStatic.classList.remove('hidden');
      expDynamic.classList.add('hidden');
      expSubbar.classList.add('hidden');
      return;
    }
    expStatic.classList.add('hidden');
    expDynamic.classList.remove('hidden');

    if (activeExpTab === 'micro' || (q && activeExpTab === 'worlds')) {
      const phases = Object.keys(MICRO_SCENES);
      if (activeExpTab === 'micro') {
        expSubbar.classList.remove('hidden');
        expSubbar.innerHTML = [
          `<button class="tray-tab ${activeMicroPhase === 'all' ? 'active' : ''}" data-mphase="all">전체 (166)</button>`,
          ...phases.map((p) => {
            const pm = PHASE_META[p] || { icon: '🎲', label: p };
            return `<button class="tray-tab ${activeMicroPhase === p ? 'active' : ''}" data-mphase="${p}">${pm.icon} ${pm.label} (${MICRO_SCENES[p].length})</button>`;
          })
        ].join('');
        expSubbar.querySelectorAll('[data-mphase]').forEach((b) => {
          b.addEventListener('click', () => {
            activeMicroPhase = b.getAttribute('data-mphase');
            renderWorldExplorer();
          });
        });
      } else {
        expSubbar.classList.add('hidden');
      }

      const items = [];
      if (q && activeExpTab === 'worlds') {
        expStatic.querySelectorAll('.world-chip').forEach((btn) => {
          if (btn.textContent.toLowerCase().includes(q)) {
            items.push(`<button class="kairo-chip world-chip" data-exp-world="${btn.getAttribute('data-world')}">${btn.textContent}</button>`);
          }
        });
      }
      for (const p of phases) {
        if (activeExpTab === 'micro' && activeMicroPhase !== 'all' && activeMicroPhase !== p) continue;
        for (const sc of MICRO_SCENES[p]) {
          if (q && !`${sc.title} ${sc.quip || ''} ${sc.id}`.toLowerCase().includes(q)) continue;
          items.push(`<button class="kairo-chip world-chip" data-exp-micro="${escapeHtml(sc.id)}" title="${escapeHtml(sc.quip || '')}">${sc.icon || '🎲'} ${escapeHtml(sc.title)}</button>`);
        }
      }
      expDynamic.innerHTML = items.length ? items.join('') : '<span class="auto-evolve-note">검색 결과가 없습니다.</span>';
      expDynamic.querySelectorAll('[data-exp-world]').forEach((b) => {
        b.addEventListener('click', () => setWorldUI(b.getAttribute('data-exp-world')));
      });
      expDynamic.querySelectorAll('[data-exp-micro]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-exp-micro');
          for (const list of Object.values(MICRO_SCENES)) {
            const found = list.find((x) => x.id === id);
            if (found) {
              engine?.setMicroScene(found);
              setWorldUI('micro_stage');
              showToast(found.icon || '🎲', `166씬: ${found.title}`, found.quip || '실시간 재생');
              break;
            }
          }
        });
      });
      return;
    }

    expSubbar.classList.add('hidden');
    if (activeExpTab === 'sim') {
      expDynamic.innerHTML = SIM_LIST
        .filter((s) => !q || s.label.toLowerCase().includes(q))
        .map((s) => `<button class="kairo-chip world-chip" data-exp-sim="${s.key}">${s.icon} ${s.label}</button>`)
        .join('');
      expDynamic.querySelectorAll('[data-exp-sim]').forEach((b) => {
        b.addEventListener('click', () => {
          const w = b.getAttribute('data-exp-sim');
          weatherOverride = w === 'live' ? null : w;
          engine?.setWeatherOverride(weatherOverride);
          setWorldUI('hq');
          showToast('⛈️', `시뮬레이션 발동: ${b.textContent}`, '실시간 물리·날씨 연출 적용');
        });
      });
    } else if (activeExpTab === 'cameo') {
      expDynamic.innerHTML = CAMEO_CATALOG
        .filter((c) => !q || `${c.name} ${c.id}`.toLowerCase().includes(q))
        .map((c) => `<button class="kairo-chip world-chip" data-exp-cameo="${escapeHtml(c.id)}">${c.icon} ${escapeHtml(c.name)}</button>`)
        .join('');
      expDynamic.querySelectorAll('[data-exp-cameo]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-exp-cameo');
          setWorldUI('hq');
          engine?.spawnCameo(id, '300+ 공간 탐색기에서 직접 소환!');
        });
      });
    } else if (activeExpTab === 'islands') {
      const entries = Object.entries(SECTION_IDENTITY || {});
      const hubBtn = `<button class="kairo-chip world-chip" data-exp-island="0">🏛️ 중앙 천공 광장 (HUB)</button>`;
      expDynamic.innerHTML = [
        hubBtn,
        ...entries
          .filter(([, z]) => !q || `${z.name} ${z.tagline}`.toLowerCase().includes(q))
          .map(([id, z]) => `<button class="kairo-chip world-chip" data-exp-island="${id}">${z.num || ''} ${z.icon || '🏝️'} ${escapeHtml(z.name)}</button>`)
      ].join('');
      expDynamic.querySelectorAll('[data-exp-island]').forEach((b) => {
        b.addEventListener('click', () => {
          const rid = Number(b.getAttribute('data-exp-island'));
          setWorldUI('iso_campus');
          engine?.isoWorld?.focusRoom?.(rid);
          el.kairoTray?.classList.add('hidden');
        });
      });
    } else if (activeExpTab === 'splits') {
      expDynamic.innerHTML = SPLIT_STYLES
        .map((s) => `<button class="kairo-chip world-chip" data-exp-split="${s.id}">${s.icon} ${escapeHtml(s.label)}</button>`)
        .join('');
      expDynamic.querySelectorAll('[data-exp-split]').forEach((b) => {
        b.addEventListener('click', () => {
          const sid = b.getAttribute('data-exp-split');
          const allAgents = [...(liveState?.agents || []), ...(liveState?.subagents || [])];
          engine?.splitDirector?.setManualSplit(sid, allAgents);
          el.kairoTray?.classList.add('hidden');
        });
      });
    }
  };

  expTabs?.querySelectorAll('.tray-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeExpTab = tab.getAttribute('data-wtab') || 'worlds';
      expTabs.querySelectorAll('.tray-tab').forEach((t) => t.classList.toggle('active', t === tab));
      renderWorldExplorer();
    });
  });
  expSearch?.addEventListener('input', renderWorldExplorer);

  // ── INSTANT CAMEO & HERMES MARINE DROP-POD BUTTONS! ──
  el.btnCameo?.addEventListener('click', () => {
    setWorldUI('hq');
    engine?.spawnCameo(null, '신이 깜짝 난입 주사위를 굴렸습니다!');
  });
  el.btnMarine?.addEventListener('click', () => {
    setWorldUI('hq');
    engine?.spawnMarine('신의 긴급 호출 — 헤르메스 스페이스 마린 드롭포드 강하!');
    audio.playDropPod();
    setTimeout(() => audio.playGaussBurst(), 450);
    unlockAchievement('cameo-marine');
  });

  // ── RPG UPGRADES & 166-SCENE CODEX MODALS ──
  el.btnRpgModal?.addEventListener('click', () => {
    renderRpgModal();
    el.rpgModal.classList.remove('hidden');
  });
  el.rpgClose?.addEventListener('click', () => el.rpgModal.classList.add('hidden'));
  el.rpgModal?.addEventListener('click', (e) => { if (e.target === el.rpgModal) el.rpgModal.classList.add('hidden'); });

  el.btnCodexModal?.addEventListener('click', () => {
    renderCodexModal(activeCodexTab);
    el.codexModal.classList.remove('hidden');
  });
  el.codexClose?.addEventListener('click', () => el.codexModal.classList.add('hidden'));
  el.codexModal?.addEventListener('click', (e) => { if (e.target === el.codexModal) el.codexModal.classList.add('hidden'); });
  el.codexTabs?.querySelectorAll('[data-ctab]').forEach((tab) => {
    tab.addEventListener('click', () => renderCodexModal(tab.getAttribute('data-ctab')));
  });

  el.inspJump?.addEventListener('click', () => {
    if (inspectedAgent?.mission) setWorldUI(inspectedAgent.mission);
  });
  el.inspMicro?.addEventListener('click', () => {
    const phase = inspectedAgent?.phase || 'thinking';
    const sc = pickMicroScene(phase, Math.floor(Math.random() * 50), inspectedAgent?.microSceneHint || inspectedAgent?.title || '');
    engine?.setMicroScene(sc);
    setWorldUI('micro_stage');
    audio.playMagicSpell();
  });

  el.btnRadio?.addEventListener('click', () => {
    const on = audio.toggleRadio();
    el.btnRadio?.classList.toggle('active', on);
  });

  let crtOn = false;
  el.btnCrt?.addEventListener('click', () => {
    crtOn = !crtOn;
    engine?.setCrtEnabled(crtOn);
    el.btnCrt?.classList.toggle('active', crtOn);
  });

  el.btnChime?.addEventListener('click', () => {
    el.btnChime?.classList.toggle('active', audio.toggleChime());
  });

  el.btnDemo?.addEventListener('click', () => {
    demoMode = !demoMode;
    el.btnDemo?.classList.toggle('active', demoMode);
    if (demoMode) {
      el.liveDot.className = 'live-dot demo';
      demoTick = 0;
      weatherOverride = null;
      engine?.setWeatherOverride(null);
      applyState(buildDemoState(demoTick));
      unlockAchievement('demo-on');
      // Immediately drop a surprise cameo in demo mode so it starts with a bang!
      engine?.spawnCameo('hermes_marine', '스팀 쇼케이스 개시 — 헤르메스 마린 출동!');
      demoTimer = setInterval(() => {
        demoTick++;
        applyState(buildDemoState(demoTick));
        if (demoTick % 2 === 1) {
          const demoCameos = ['dragon', 'gollum', 'harry_potter', 'gandalf', 'ufo', 'mimic'];
          engine?.spawnCameo(demoCameos[demoTick % demoCameos.length], '쇼케이스 자동 연출 난입!');
        }
      }, 6500);
    } else {
      if (demoTimer) clearInterval(demoTimer);
      demoTimer = null;
      el.liveDot.className = 'live-dot';
      if (liveState) applyState(liveState);
    }
  });

  el.btnHud?.addEventListener('click', () => {
    const collapsed = el.hudPanel.classList.toggle('collapsed');
    el.btnHud.classList.toggle('active', !collapsed);
  });

  el.btnFull?.addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });

  el.inspClose.addEventListener('click', () => {
    selectedId = null;
    engine?.selectActor(null);
    renderInspector(null);
  });

  el.mobileTabs?.querySelectorAll('.mobile-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-tab');
      el.mobileTabs.querySelectorAll('.mobile-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      el.secAgents.classList.toggle('active-mobile', target === 'agents');
      el.secFeed.classList.toggle('active-mobile', target === 'feed');
    });
  });

  let currentMobileUrl = window.location.origin;
  el.btnQr?.addEventListener('click', async () => {
    try {
      const res = await fetch('/api/network');
      const net = await res.json();
      if (net.urls?.length) currentMobileUrl = net.urls[0].url;
    } catch {}
    el.qrUrlText.textContent = currentMobileUrl;
    if (typeof window.qrcode === 'function') {
      const qr = window.qrcode(0, 'M');
      qr.addData(currentMobileUrl);
      qr.make();
      el.qrSvgWrap.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    }
    el.qrModal.classList.remove('hidden');
  });
  el.qrClose?.addEventListener('click', () => el.qrModal.classList.add('hidden'));
  el.qrModal?.addEventListener('click', (e) => { if (e.target === el.qrModal) el.qrModal.classList.add('hidden'); });
  el.qrCopy?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentMobileUrl);
      el.qrCopy.textContent = '복사됨!';
      setTimeout(() => { el.qrCopy.textContent = '복사'; }, 1500);
    } catch {}
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      el.qrModal?.classList.add('hidden');
      el.rpgModal?.classList.add('hidden');
      el.codexModal?.classList.add('hidden');
    }
    if (e.key === 'f' || e.key === 'F') el.btnFull?.click();
    if (e.key === 'h' || e.key === 'H') el.btnHud?.click();
  });
}

async function init() {
  updateClock();
  setInterval(updateClock, 1000);
  bindControls();

  // START ENGINE IMMEDIATELY ON FRAME 1 — NEVER SHOW A BLANK BLACK CANVAS!
  engine = new PixelOfficeEngine(el.canvas, null, {
    onSelect: (agent) => {
      selectedId = agent ? agent.id : null;
      renderInspector(agent);
    },
    onCameraChange: (worldKey) => setWorldUI(worldKey),
    onAutoScene: (sceneKey) => el.telBar?.classList.toggle('hidden', sceneKey !== 'hq'),
    onPetClick: (pet) => {
      audio.playPetPurr();
      rpg.addXp('claude', 15, 20);
      unlockAchievement('pet-lover');
      syncRpgUI();
    },
    onJensenClick: () => {
      audio.playDoneChime();
      rpg.addXp('gemini', 20, 30);
      unlockAchievement('jensen-jacket');
      syncRpgUI();
    },
    onGodPower: (kind, res) => {
      if (res?.sound) audio.playNamed(res.sound);
      else audio.playNamed(kind);
      if (res?.rewardGp) { rpg.state.godPoints += res.rewardGp; rpg.save(); syncRpgUI(); }
      if (res?.achievement) unlockAchievement(res.achievement);
      if (kind === 'grab') unlockAchievement('god-grab');
    },
    onSpecialClick: (hit) => {
      if (hit.sound) audio.playNamed(hit.sound);
      if (hit.rewardGp) { rpg.addXp('gemini', 30, hit.rewardGp); syncRpgUI(); }
      if (hit.achievement) unlockAchievement(hit.achievement);
    },
    onWorldInteract: (inter) => {
      // 3D citadel dimension portal clicked → jump straight into that mission world
      // (🧊 3D 성채 / 🏢 HQ buttons always bring you back).
      if (inter?.portal?.world) {
        const portal = inter.portal;
        audio.playNamed('magic');
        setWorldUI(portal.world);
        setTicker(`${portal.icon} [${portal.label}] 차원 이동! — 🧊 3D 성채 버튼으로 언제든 복귀할 수 있어요.`);
        return;
      }
      if (inter?.sound) audio.playNamed(inter.sound);
      if (inter?.gp) { rpg.state.godPoints += inter.gp; rpg.save(); syncRpgUI(); }
      if (inter?.room && SECTION_IDENTITY[inter.room]) {
        const sec = SECTION_IDENTITY[inter.room];
        setTicker(`${sec.num} ${sec.name} — ${sec.tagline} (스킬: ${sec.skillLine})`);
        openZoneInspector(inter.room, inter.microScene || null);
      } else if (inter?.zoneMeta && inter?.microScene) {
        setTicker(`${inter.zoneMeta.name} — [${inter.microScene.icon} ${inter.microScene.title}] "${inter.microScene.quip}"`);
        showKairoEvent({
          title: `${inter.zoneMeta.name} 이벤트!`,
          speech: `${inter.microScene.icon} ${inter.microScene.quip}`,
          bodyHtml: `<b>${escapeHtml(inter.zoneMeta.name)}</b> 구역에서<br/><b>"${escapeHtml(inter.microScene.title)}"</b> 이벤트가 발동했습니다!`,
          microScene: inter.microScene,
          durationMs: 3800
        });
      } else if (inspectedZoneRoom) {
        closeZoneInspector();
      }
    },
    onCameo: (info) => {
      if (!info) return;
      showCameoBanner(info.icon || '🎲', `${info.name} 난입! — ${info.reason || info.tagline || ''}`);
      setTicker(`${info.icon || '🎲'} [깜짝 난입] ${info.name} — ${info.reason || info.tagline || ''}`);
      showKairoEvent({
        title: `깜짝 난입!`,
        speech: `${info.icon || '✨'} ${info.name}!`,
        bodyHtml: `파운드리에 <b>${escapeHtml(info.name)}</b>(이)가 나타났습니다!<br/>${escapeHtml(info.reason || info.tagline || '')}`,
        microScene: pickMicroScene(info.id === 'hermes_marine' ? 'debug_combat' : 'thinking', 0, info.id === 'gollum' ? 'gollum' : info.id === 'harry_potter' ? '해리포터' : info.id === 'dragon' ? '드래곤' : info.name),
        durationMs: 4200
      });
      if (info.id === 'dragon') { audio.playDragonRoar(); unlockAchievement('cameo-dragon'); }
      else if (info.id === 'hermes_marine') { audio.playDropPod(); unlockAchievement('cameo-marine'); }
      else if (info.id === 'harry_potter') { audio.playMagicSpell(); unlockAchievement('cameo-harry'); }
      else if (info.id === 'gollum') { audio.playGhostZap(); }
      else if (info.id === 'keynote') { audio.playJackpot(); unlockAchievement('ev-keynote'); }
      else audio.playMagicSpell();
    },
    onBanter: () => unlockAchievement('banter-1'),
    onDisaster: (kind) => {
      const popupMap = {
        flood:       { title: '긴급 사건!', speech: '🌊 파이프 파열!!', body: '단시간 <b>토큰 급격 소비</b>로 냉각 파이프가 터져 홍수가 났습니다!', phase: 'thinking', hint: 'flood' },
        collapse:    { title: '긴급 경보!', speech: '🚨 지붕 와장창!!', body: '연속 오류·<b>헛돌기 루프</b>가 감지되어 지붕이 무너졌습니다!', phase: 'debug_combat', hint: 'boss' },
        rebuilding:  { title: '나이스 복구!', speech: '🔨 지붕 재건 중!', body: '오류가 해결되어 <b>황금 건설 드론</b>이 지붕을 다시 짓고 있습니다!', phase: 'ship_deploy', hint: 'rebuild' },
        blackhole:   { title: '컴팩션 발동!', speech: '🍱 도시락 지켜!!', body: '<b>컨텍스트 압축 블랙홀</b>이 열렸습니다! 치비 도시락을 클릭해 구출하세요!', phase: 'thinking', hint: 'blackhole' },
        blackout:    { title: '429 정전!', speech: '🔦 비상 발전기!', body: '<b>429 레이트 리밋</b>으로 정전! 젠슨 자전거를 3번 눌러 불을 켜세요!', phase: 'debug_combat', hint: 'blackout' },
        boss_battle: { title: '보스 출현!', speech: '👾 머지 충돌!!', body: '<b>쌍두풍뎅이 보스</b>가 출현했습니다! 클릭해서 사도들과 함께 공격하세요!', phase: 'debug_combat', hint: 'dragon' },
        ghosts:      { title: '유령 침공!', speech: '👻 없는 API야~', body: '<b>할루시네이션 유령</b>이 침공했습니다! 클릭해서 퇴마하세요!', phase: 'debug_combat', hint: 'ghost' },
        jackpot:     { title: '캐시 잭팟!', speech: '🎰 777 JACKPOT!', body: '<b>프롬프트 캐시 적중</b>으로 황금 코인이 쏟아집니다!', phase: 'ship_deploy', hint: 'chest' },
        lava:        { title: '95°C 열폭주!', speech: '🍞 CUDA 토스트!', body: 'GPU 과열로 바닥에 용암이! 코덱스가 오븐에 <b>CUDA 토스트</b>를 굽는 중!', phase: 'coding', hint: '대장간' },
        disco:       { title: '야근 파티!', speech: '🪩 RTX NIGHT!', body: '<b>RTX 나이트클럽 디스코볼</b>이 내려와 전원 댄스 모드 돌입!', phase: 'ship_deploy', hint: 'party' }
      };
      const p = popupMap[kind];
      if (p && performance.now() > 6500) {
        showKairoEvent({
          title: p.title, speech: p.speech, bodyHtml: p.body,
          microScene: pickMicroScene(p.phase, 0, p.hint), durationMs: 4400,
          theme: (kind === 'collapse' || kind === 'blackout' || kind === 'boss_battle' || kind === 'flood') ? 'error' : (kind === 'jackpot' || kind === 'rebuilding' ? 'success' : '')
        });
      }
      if (kind === 'collapse') { audio.playMeteor(); unlockAchievement('ev-collapse'); }
      else if (kind === 'flood') { audio.playSplash(); unlockAchievement('ev-flood'); }
      else if (kind === 'storm') { audio.playSmite(); }
      else if (kind === 'rebuilding') { audio.playBlessing(); unlockAchievement('ev-rebuild'); }
      else if (kind === 'blackhole') { audio.playBlackhole(); unlockAchievement('tool-blackhole'); }
      else if (kind === 'blackout') { audio.playBlackout(); unlockAchievement('ev-blackout'); }
      else if (kind === 'boss_battle') { audio.playBossLaser(); unlockAchievement('ev-boss'); }
      else if (kind === 'ghosts') { audio.playGhostZap(); unlockAchievement('ev-ghost'); }
      else if (kind === 'jackpot') { audio.playJackpot(); unlockAchievement('ev-jackpot'); }
      else if (kind === 'lava') { audio.playMeteor(); unlockAchievement('ev-lava'); }
      else if (kind === 'disco') { audio.playJackpot(); unlockAchievement('tool-disco'); }
    },
    onAttention: () => audio.playAttentionChime(),
    onDone: () => {
      audio.playDoneChime();
      rpg.addXp('claude', 50, 80);
      unlockAchievement('first-clear');
      engine?.isoWorld?.triggerCelebration('미션 클리어!! 축하합니다! (+80G)');
      showKairoEvent({
        title: 'MISSION CLEAR! 🏆',
        speech: '해냈습니다 주인님!! ✨',
        bodyHtml: '에이전트가 작업을 완벽히 <b>클리어</b>했습니다!<br/>보상: <b>+80 G · +50 XP</b> 획득!',
        microScene: pickMicroScene('ship_deploy', 0, 'chest'),
        durationMs: 4600,
        theme: 'success'
      });
      syncRpgUI();
    }
  });
  engine.setDeskLevels(rpg.state.deskLevels);
  engine.start();
  syncRpgUI();
  unlockAchievement('first-boot');

  // Default to the True 2.5D Isometric 3D Multi-Concept Castle Campus (unobstructed on boot!)
  const qParams = new URLSearchParams(window.location.search);
  const startWorld = qParams.get('world') || 'iso_campus';
  const startWeather = qParams.get('weather');
  const startSplit = parseInt(qParams.get('split') || '0', 10);
  const startProfile = qParams.get('profile') === '1';
  const startPopup = qParams.get('popup');

  // Wire Auto-Cut, 5-Theme 2-Split & AI Domain Level Sync Modal!
  el.btnModeAuto?.addEventListener('click', () => {
    engine?.setAutoCut(true);
    engine?.setManualSplit(null);
    el.btnAutocut?.classList.add('active');
    el.btnModeAuto?.classList.add('active');
    el.btnSplit?.classList.remove('active');
    document.querySelectorAll('[data-quick-world]').forEach((b) => b.classList.remove('active'));
    setTicker('🎬 자동 라이브 연출 ON — 1/2/3분할 · 파이썬/VFX/4DGS 세부 컷 · 완료 퇴장이 자동 진행됩니다!');
  });
  el.btnAutocut?.addEventListener('click', () => {
    const on = !el.btnAutocut.classList.contains('active');
    el.btnAutocut.classList.toggle('active', on);
    el.btnModeAuto?.classList.toggle('active', on);
    engine?.setAutoCut(on);
    setTicker(on ? '📡 자동 라이브 연출 ON — 에이전트 수와 작업에 맞춰 1·2·3분할 & 세부 컷 자동 전환!' : '🏝️ 자동 연출 일시 정지 — 현재 화면 고정');
  });
  el.btnSplit?.addEventListener('click', () => {
    const next = engine?.cycleSplitStyle();
    el.btnSplit.classList.toggle('active', Boolean(next));
    el.btnModeAuto?.classList.toggle('active', !next);
    if (liveState) syncMainLiveDock([...(liveState.agents || []), ...(liveState.subagents || [])]);
    if (next) setTicker(`⚡ 분할 미리보기: [${next}] 활성화! 좌상단 배지 클릭으로 2분할 5종 + 3분할 순환`);
    else setTicker('🏝️ 분할 미리보기 종료 — 자동 연출로 복귀했습니다.');
  });
  el.btnLiveDock?.addEventListener('click', () => {
    liveDockVisible = !liveDockVisible;
    el.btnLiveDock.classList.toggle('active', liveDockVisible);
    if (liveState) syncMainLiveDock([...(liveState.agents || []), ...(liveState.subagents || [])]);
  });
  el.mldModeBtn?.addEventListener('click', () => {
    liveDockUseMicro = !liveDockUseMicro;
    el.mldModeBtn.textContent = liveDockUseMicro ? '🌍 세계관' : '🎲 씬전환';
    if (liveState) syncMainLiveDock([...(liveState.agents || []), ...(liveState.subagents || [])]);
  });
  el.mldSplitBtn?.addEventListener('click', () => {
    engine?.setManualSplit(2);
    el.btnSplit?.classList.add('active');
    if (liveState) syncMainLiveDock([...(liveState.agents || []), ...(liveState.subagents || [])]);
  });
  el.mldMinBtn?.addEventListener('click', () => {
    const collapsed = el.mainLiveDock?.classList.toggle('collapsed');
    el.mldMinBtn.textContent = collapsed ? '▢' : '—';
  });
  startLiveDockLoop();
  el.btnProfile?.addEventListener('click', () => {
    renderProfileModal();
    el.profileModal?.classList.remove('hidden');
  });
  el.profileClose?.addEventListener('click', () => el.profileModal?.classList.add('hidden'));
  // Per-source connect/disconnect (Claude Code · Codex CLI · Gemini CLI, each independent)
  el.profileEnvRow?.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-source]');
    if (!btn || btn.disabled) return;
    const key = btn.getAttribute('data-source');
    const next = btn.getAttribute('data-enabled') === '1' ? 0 : 1;
    btn.disabled = true;
    try {
      const r = await fetch(`/api/sources?key=${encodeURIComponent(key)}&enabled=${next}`, { method: 'POST' });
      if (r.ok) {
        const j = await r.json();
        if (liveState) liveState.sources = j.sources;
      }
    } catch {}
    btn.disabled = false;
    renderProfileModal();
  });
  el.profileModal?.addEventListener('click', (e) => {
    if (e.target === el.profileModal) el.profileModal.classList.add('hidden');
  });
  el.profilePresetGrid?.querySelectorAll('[data-preset]').forEach((b) => {
    b.addEventListener('click', () => {
      userProfilePref.preset = b.getAttribute('data-preset') || 'auto';
      saveUserProfilePref();
      renderProfileModal();
      if (liveState) applyState(demoMode ? buildDemoState(demoTick) : liveState);
    });
  });
  el.profileTierGrid?.querySelectorAll('[data-tier]').forEach((b) => {
    b.addEventListener('click', () => {
      userProfilePref.tier = b.getAttribute('data-tier') || 'auto';
      saveUserProfilePref();
      renderProfileModal();
      if (liveState) applyState(demoMode ? buildDemoState(demoTick) : liveState);
    });
  });

  if (startWeather) {
    weatherOverride = startWeather;
    engine?.setWeatherOverride(startWeather);
  }
  const startSplitRaw = qParams.get('split') || '';
  if (qParams.get('autocut') === '0') {
    engine?.setAutoCut(false);
    el.btnAutocut?.classList.remove('active');
    el.btnModeAuto?.classList.remove('active');
  }
  setWorldUI(startWorld);
  if (startSplitRaw === '3way' || startSplitRaw === '6') {
    engine?.setManualSplit('triple_split', false);
    el.btnSplit?.classList.add('active');
  } else if (startSplitRaw === 'exit') {
    engine?.setManualSplit('triple_split', true);
    el.btnSplit?.classList.add('active');
  } else if (startSplit >= 1 && startSplit <= 5) {
    engine?.setManualSplit(startSplit, false);
    el.btnSplit?.classList.add('active');
  }
  if (startProfile) {
    renderProfileModal();
    el.profileModal?.classList.remove('hidden');
  }
  if (startPopup === 'error') {
    showKairoEvent({
      title: '429 정전 긴급 경보!',
      speech: '🔦 비상 발전기 가동!!',
      bodyHtml: '<b>429 레이트 리밋</b>으로 비상 발전 모드가 발동했습니다!<br/>젠슨 자전거를 3번 클릭해 전력을 복구하세요!',
      microScene: pickMicroScene('debug_combat', 0, 'blackout'),
      durationMs: 9000,
      theme: 'error'
    });
  } else if (startPopup === 'success') {
    showKairoEvent({
      title: 'MISSION CLEAR! 🏆',
      speech: 'G·H 톤 그레이딩 완료!! ✨',
      bodyHtml: '<b>꼭대기 마을(G) · 연필 마을(H)</b> 톤 매칭 및 페이블 검수가 통과되었습니다!<br/>보상: <b>+150 G · +80 XP</b> 획득!',
      microScene: pickMicroScene('ship_deploy', 0, 'chest'),
      durationMs: 9000,
      theme: 'success'
    });
  }

  // Load sprites asynchronously and hot-swap them into the running engine!
  loadAllAssets()
    .then((assets) => {
      loadedAssets = assets;
      engine.setAssets(assets);
      if (demoMode) applyState(buildDemoState(demoTick));
      else if (liveState) applyState(liveState);
    })
    .catch((err) => console.warn('[init] partial asset load:', err));

  commandDeck = createCommandConsole({
    engine, setWorldUI, getPortraitUrl, setTicker, audio,
    reapply: () => {
      const base = demoMode ? buildDemoState(demoTick) : (liveState?.ok ? liveState : { ok: true, agents: [], subagents: [], feed: [], worldStatus: {}, summary: {} });
      applyState(base);
    }
  });
  if (qParams.get('deck') === '1') commandDeck?.setOpen(true);
  window.__foundryDeck = commandDeck; // DEMO deck handle (capture/QA scripts only)

  // Ad-safe fixture mode: ?demo=idle|one|two|three|ramp|contrast|clear (no paths/slugs/real names)
  const demoParam = qParams.get('demo');
  if (demoParam && DEMO_SCENARIOS.includes(demoParam)) {
    fixtureScenario = demoParam;
    demoMode = true;
    demoTick = parseInt(qParams.get('tick') || '0', 10) || 0;
    if (el.liveDot) el.liveDot.className = 'live-dot demo';
    applyState(buildDemoState(demoTick));
    if (qParams.get('freeze') !== '1') {
      demoTimer = setInterval(() => { demoTick++; applyState(buildDemoState(demoTick)); }, 6500);
    }
  }

  const inspectRoom = parseInt(qParams.get('inspect') || '0', 10);
  if (inspectRoom && SECTION_IDENTITY[inspectRoom]) {
    openZoneInspector(inspectRoom);
  }

  // Initial live state + SSE stream
  try {
    const res = await fetch('/api/state');
    liveState = await res.json();
    if (!demoMode) applyState(liveState);
  } catch {}
  connectSSE();
}

init();
