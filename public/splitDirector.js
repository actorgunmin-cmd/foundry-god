// FOUNDRY GOD — Living AI Work Visualizer Director (1-Pane / 2-Split / 3-Split + Micro-Cuts + Clear Exit FX)
// Automatically adapts to live Claude / Codex / Gemini sessions:
//   - 0 active sessions (>6s idle): Peaceful 104x104 Sky-Archipelago overview
//   - 1 active session: Full-screen live World <-> 166 Micro-Scene Detail Cuts alternating every 5.5s or on tool change!
//   - 2 active sessions: Claude Fable's 5 bespoke 2-Split Designs (slash_clash, twin_mirrors, coop_link, tactical_radar, filmstrip)
//   - 3+ active sessions: Dynamic 3-Split Triple-Panel Cinema (50% Hero Left + 50% Top-Right + 50% Bottom-Right)
//   - Session completes: 1.8s celebratory "✨ MISSION CLEAR! · 퇴장" exit transition before smooth reflow!

import { BRAND_THEMES } from './sprites.js';
import { MISSION_META, renderMissionScene } from './missions.js';
import { pickMicroScene, renderMicroSceneStage } from './microScenes.js';

export const SPLIT_STYLES = [
  { id: 'slash_clash',    num: 1, icon: '⚔️', name: '사선 격돌 컷',     desc: '전투·에러 발생 시 12° 사선 번개 격돌' },
  { id: 'twin_mirrors',   num: 2, icon: '✦',  name: '쌍둥이 마법 거울', desc: '창작·3D·VFX·4DGS 쌍성 마법 포털' },
  { id: 'coop_link',      num: 3, icon: '🔗', name: '협동 에너지 링크', desc: '부모-서브에이전트 7:3 육각 에너지 빔' },
  { id: 'tactical_radar', num: 4, icon: '📡', name: '전술 상하 레이더', desc: '배포·깃·터미널 상하 스캔라인 HUD' },
  { id: 'filmstrip',      num: 5, icon: '🎞️', name: '시네마 필름스트립', desc: '조용한 분석·문서·스케치 35mm 필름컷' },
  { id: 'triple_split',   num: 6, icon: '⚡', name: '3분할 트리플 싱크', desc: '3개 동시 세션 3분할 실시간 라이브' }
];

const PROVIDER_COLORS = {
  claude: '#E07A5F',
  gemini: '#38BDF8',
  codex:  '#22C55E',
  hermes: '#4F46E5'
};

const CREATIVE_MISSIONS = new Set([
  'skill_3d', 'vfx_roto', 'four_dgs', 'seaside_hill', 'pencil_village',
  'tone_grading', 'paper_hill', 'higgs_cinema', 'magic_academy', 'audio_studio'
]);
const DEPLOY_MISSIONS = new Set(['github', 'tesla', 'tool_armory', 'space', 'python_forge']);

function getProvColor(agent) {
  return PROVIDER_COLORS[agent?.provider] || '#38BDF8';
}

function getAgentDisplayName(agent) {
  if (!agent) return '에이전트';
  const theme = BRAND_THEMES[agent.provider] || BRAND_THEMES.gemini;
  const base = agent.provider === 'hermes' ? '헤르메스 마린' : theme.koName;
  const lv = agent.level ? ` Lv.${agent.level}` : '';
  return `${base}${lv}${agent.isSubagent ? '·SUB' : ''}`;
}

export function resolveMissionForAgent(agent) {
  if (!agent) return 'python_forge';
  if (agent.mission && agent.mission !== 'hq' && MISSION_META[agent.mission]) return agent.mission;
  if (agent.phase === 'debug_combat' || agent.state === 'error') return 'bug_arena';
  if (agent.phase === 'ship_deploy') return 'github';
  if (agent.phase === 'search') return 'space';
  if (agent.phase === 'tool_call') return 'python_forge';
  if (agent.phase === 'coding') return 'python_forge';
  return 'tone_grading';
}

// Fable Priority Rule for 2-Split (coop_link ONLY when A & B are actually parent-child of each other!)
export function selectSplitStyle(a, b) {
  const isCombat = (x) =>
    x?.state === 'error' || x?.phase === 'debug_combat' || x?.mission === 'bug_arena' || x?.provider === 'hermes';
  if (isCombat(a) || isCombat(b)) return 'slash_clash';

  const isDirectParentChild =
    (a?.parentThreadId && a.parentThreadId === b?.id) ||
    (b?.parentThreadId && b.parentThreadId === a?.id);
  if (isDirectParentChild) return 'coop_link';

  const isDeploy = (x) =>
    DEPLOY_MISSIONS.has(x?.mission) || x?.phase === 'ship_deploy' || x?.activity?.action === 'terminal';
  if (isDeploy(a) && isDeploy(b)) return 'tactical_radar';

  const isCreative = (x) => CREATIVE_MISSIONS.has(x?.mission);
  if (isCreative(a) && isCreative(b)) return 'twin_mirrors';
  if (isCreative(a) || isCreative(b)) return 'twin_mirrors';

  return 'filmstrip';
}

const STYLE_SHOWCASE_PAIRS = {
  slash_clash: [
    { id: 'demo-slash-a', provider: 'hermes', level: 26, state: 'working', phase: 'debug_combat', mission: 'bug_arena', title: '버그 보스전 · 가우스 화력 지원', contextPct: 82, activity: { label: '버그 보스 교전 중', detail: 'pytest 47건 검증' }, eta: { finishAt: '15:24', label: '⏳ 약 2분 남음' } },
    { id: 'demo-slash-b', provider: 'claude', level: 28, state: 'error',   phase: 'debug_combat', mission: 'vfx_roto',  title: '로토 긴급 패치 · 키잉 재검증', contextPct: 91, activity: { label: '긴급 복구 중', detail: 'Opus 신발 수정 R1' }, eta: { finishAt: '15:22', label: '⏳ 약 1분 남음' } }
  ],
  twin_mirrors: [
    { id: 'demo-mir-a', provider: 'gemini', level: 20, state: 'working', phase: 'coding',   mission: 'four_dgs',     title: '4DGS 홀로그램 스플랫 생성', contextPct: 74, activity: { label: '4D 가우시안 렌더링', detail: '1.42M splats' }, eta: { finishAt: '15:23', label: '⏳ 약 1분 30초' } },
    { id: 'demo-mir-b', provider: 'claude', level: 28, state: 'working', phase: 'thinking', mission: 'tone_grading', title: 'G·H 톤 그레이딩 & 레이어 눈 OFF', contextPct: 68, activity: { label: 'Fable 검수 반영 중', detail: 'G01·H01 톤 매칭' }, eta: { finishAt: '15:25', label: '⏳ 약 3분 남음' } }
  ],
  coop_link: [
    { id: 'demo-coop-a', provider: 'claude', level: 28, state: 'delegating', phase: 'tool_call', mission: 'seaside_hill',   title: '바다가 보이는 꼭대기 마을 (Scene G)', contextPct: 78, activity: { label: '서브에이전트 협업 지시', detail: 'G01 색온도 측정' }, eta: { finishAt: '15:24', label: '⏳ 약 2분 남음' } },
    { id: 'demo-coop-b', provider: 'codex',  level: 17, state: 'working',    phase: 'coding',    mission: 'pencil_village', title: '연필 마을 (Scene H) 톤 동기화', contextPct: 64, isSubagent: true, activity: { label: 'H01 해칭 보정 중', detail: '연필 질감 보존' }, eta: { finishAt: '15:22', label: '⏳ 약 50초 남음' } }
  ],
  tactical_radar: [
    { id: 'demo-rad-a', provider: 'codex',  level: 17, state: 'working', phase: 'coding',    mission: 'python_forge', title: 'Python 톤 매칭 파이프라인 실행', contextPct: 58, activity: { label: '파이썬 스크립트 실행', detail: 'python tone_match.py' }, eta: { finishAt: '15:21', label: '⏳ 약 40초 남음' } },
    { id: 'demo-rad-b', provider: 'gemini', level: 20, state: 'working', phase: 'tool_call', mission: 'github',       title: 'GitHub PR 푸시 & CI/CD 올그린', contextPct: 71, activity: { label: '터미널 배포 실행 중', detail: 'git push origin main' }, eta: { finishAt: '15:23', label: '⏳ 약 1분 20초' } }
  ],
  filmstrip: [
    { id: 'demo-flm-a', provider: 'claude', level: 28, state: 'working', phase: 'thinking', mission: 'pencil_village', title: '연필 마을 (H) 컷별 색온도 기록', contextPct: 52, activity: { label: '깊이 추론 중', detail: 'H01 기준 분석' }, eta: { finishAt: '15:24', label: '⏳ 약 2분 남음' } },
    { id: 'demo-flm-b', provider: 'gemini', level: 20, state: 'working', phase: 'search',   mission: 'seaside_hill',   title: '꼭대기 마을 (G01) 기준 프레임 분석', contextPct: 47, activity: { label: '레퍼런스 대조 중', detail: 'G·H 인물 톤 비교' }, eta: { finishAt: '15:22', label: '⏳ 약 1분 남음' } }
  ],
  triple_split: [
    { id: 'demo-tri-a', provider: 'claude', level: 28, state: 'delegating', phase: 'coding',    mission: 'vfx_roto',     title: '로토 세 지역 확인 & 신발 패치', contextPct: 86, activity: { label: '서브에이전트 협업', detail: 'Opus 신발 수정 R1' }, eta: { finishAt: '15:24', label: '⏳ 약 2분 남음' } },
    { id: 'demo-tri-b', provider: 'codex',  level: 17, state: 'working',    phase: 'tool_call', mission: 'python_forge', title: 'Python 컬러 그레이딩 자동화', contextPct: 64, activity: { label: '파이썬 실행 중', detail: 'python match_gh.py --gpu' }, eta: { finishAt: '15:22', label: '⏳ 약 50초 남음' } },
    { id: 'demo-tri-c', provider: 'gemini', level: 20, state: 'working',    phase: 'coding',    mission: 'four_dgs',     title: '4DGS 홀로그램 실시간 스플랫', contextPct: 72, activity: { label: '4D 스플랫 연산', detail: 'PSNR 34.8 dB 수렴 중' }, eta: { finishAt: '15:23', label: '⏳ 약 1분 20초' } }
  ]
};

export class SplitDirector {
  constructor() {
    this.autoCutEnabled = true; // Pure AI Visualizer default: automatically adapts 0 -> Archipelago, 1 -> Single+DetailCuts, 2 -> 2-Split, 3+ -> 3-Split!
    this.manualSplitStyle = null; // null | 'slash_clash' | 'twin_mirrors' | 'coop_link' | 'tactical_radar' | 'filmstrip' | 'triple_split'
    this.styleOverride = null; // user-selected style override in LIVE auto mode (keeps real live sessions, no demo overwrite!)
    this.pinnedIds = []; // user-swapped priority session IDs from queue chips
    this.active = false;
    this.mode = 'idle'; // 'idle' | 'single' | 'double' | 'triple'
    this.styleId = 'twin_mirrors';
    this.panes = []; // 1, 2, or 3 active/exiting pane objects: { agent, exiting: bool, exitT: 0..1 }
    this.queue = []; // 4th+ busy sessions
    this.transitionT = 1;
    this.shakeTimer = 0;
    this.idleGraceTimer = 0;
    this.lastAutoKey = '';
    this.userPinnedWorld = false;
    this.autoStyleTimer = 0;
    this.autoStyleOffset = 0;
    this.autoStyleBaseKey = '';

    // Track previous busy sessions to trigger glorious "✨ MISSION CLEAR! · 퇴장" exit animations!
    this.prevBusyMap = new Map();
    this.exitingMap = new Map(); // id -> { agent, elapsed, duration: 1.8 }

    // Per-agent dynamic sub-scene cycle state (World <-> 166 Micro-Scene Detail Cut!)
    this.paneCycleMap = new Map(); // agentId -> { lastSig, timer, showMicro, cutIndex, flash }

    // Async image cache for real-time inspected image speech-bubbles!
    this.liveImgCache = new Map(); // url -> { img, loaded, failed }

    // Three 448x272 offscreen canvases for zero-allocation simultaneous 1/2/3-split rendering!
    this.bufs = [this._makeOffscreen(448, 272), this._makeOffscreen(448, 272), this._makeOffscreen(448, 272)];

    this.hitReturnBtn = null;
    this.hitStyleBtn = null;
    this.hitQueueChips = [];
    this.hitPanes = [];
  }

  _makeOffscreen(w, h) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  setAutoCut(enabled) {
    this.autoCutEnabled = Boolean(enabled);
    if (!this.autoCutEnabled && !this.manualSplitStyle) {
      this.active = false;
    } else if (this.autoCutEnabled) {
      this.userPinnedWorld = false;
    }
  }

  setManualSplit(styleOrNull, allAgents = [], demoExit = false) {
    if (!styleOrNull) {
      this.manualSplitStyle = null;
      this.active = false;
      return;
    }
    const styleObj = typeof styleOrNull === 'number'
      ? SPLIT_STYLES[(styleOrNull - 1) % SPLIT_STYLES.length]
      : SPLIT_STYLES.find((s) => s.id === styleOrNull) || SPLIT_STYLES[0];
    this.manualSplitStyle = styleObj.id;
    this.styleId = styleObj.id;
    this.active = true;
    this.transitionT = 0;
    this.shakeTimer = styleObj.id === 'slash_clash' ? 0.35 : 0;
    this._assignManualPanes(styleObj.id, allAgents, demoExit);
  }

  cycleManualSplit(allAgents = []) {
    if (!this.manualSplitStyle) {
      this.setManualSplit(1, allAgents);
    } else {
      const idx = SPLIT_STYLES.findIndex((s) => s.id === this.manualSplitStyle);
      if (idx >= SPLIT_STYLES.length - 1) {
        this.setManualSplit(null, allAgents);
      } else {
        this.setManualSplit(idx + 2, allAgents);
      }
    }
    return this.manualSplitStyle;
  }

  _assignManualPanes(styleId, allAgents, demoExit = false) {
    const defaults = STYLE_SHOWCASE_PAIRS[styleId] || STYLE_SHOWCASE_PAIRS.twin_mirrors;
    const provLv = {};
    for (const a of allAgents || []) if (a?.provider && a?.level) provLv[a.provider] = a.level;
    this.panes = defaults.map((d, idx) => ({
      agent: { ...d, level: provLv[d.provider] || d.level },
      exiting: demoExit && idx === defaults.length - 1,
      exitT: demoExit && idx === defaults.length - 1 ? 0.48 : 0
    }));
    this.mode = this.panes.length >= 3 ? 'triple' : 'double';
    this.queue = (allAgents || []).filter((a) => a.isBusy).slice(this.panes.length, this.panes.length + 3);
  }

  // Continuously evaluates live sessions -> 0 (Archipelago), 1 (Single + Detail Cuts), 2 (Fable 2-Split), 3+ (Triple Split) + Glorious Exit FX!
  evaluateLiveSessions(allAgents, currentScene, dt = 0.016) {
    if (this.transitionT < 1) this.transitionT = Math.min(1, this.transitionT + dt / 0.35);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    // ZERO fake timer-based scene flipping! Scenes ONLY transition when the real live work changes in SQLite!
    for (const st of this.paneCycleMap.values()) {
      if (st.flash > 0) st.flash = Math.max(0, st.flash - dt * 2.5);
    }

    // Advance glorious exit animations
    for (const [id, ex] of this.exitingMap.entries()) {
      ex.elapsed += dt;
      if (ex.elapsed >= ex.duration) this.exitingMap.delete(id);
    }

    if (this.manualSplitStyle) {
      this.active = true;
      this.prevBusyMap.clear();
      this.exitingMap.clear();
      if (allAgents && allAgents.length) {
        const provLv = {};
        for (const a of allAgents) if (a?.provider && a?.level) provLv[a.provider] = a.level;
        for (const p of this.panes) if (p.agent && provLv[p.agent.provider]) p.agent.level = provLv[p.agent.provider];
      }
      return { action: 'director', mode: this.mode, styleId: this.styleId };
    }

    if (!this.autoCutEnabled || this.userPinnedWorld) {
      this.active = false;
      this.prevBusyMap.clear();
      this.exitingMap.clear();
      return { action: 'none' };
    }

    const allBusy = (allAgents || []).filter((a) => a.isBusy || a.state === 'error' || a.state === 'waiting_user');
    // Match subagents STRICTLY by exact parentThreadId (Fable P1 #5: never attach to unrelated parents or drop orphans!)
    const parents = allBusy.filter((a) => !a.isSubagent).map((p) => ({ ...p, mission: resolveMissionForAgent(p), subagents: [] }));
    const orphanSubs = [];
    for (const sub of allBusy.filter((a) => a.isSubagent)) {
      const host = sub.parentThreadId ? parents.find((p) => p.id === sub.parentThreadId) : null;
      if (host) {
        host.subagents.push(sub);
        if (!host.inspectedImage && sub.inspectedImage) host.inspectedImage = sub.inspectedImage;
      } else {
        orphanSubs.push({ ...sub, mission: resolveMissionForAgent(sub), subagents: [] });
      }
    }
    const busy = [...parents, ...orphanSubs];
    // Respect queue-chip pinned priority order (Fable P1 #7)
    if (this.pinnedIds.length > 0) {
      busy.sort((a, b) => {
        const ia = this.pinnedIds.indexOf(a.id), ib = this.pinnedIds.indexOf(b.id);
        if (ia === -1 && ib === -1) return 0;
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      });
    }
    const busyIds = new Set(busy.map((a) => a.id));

    // Prevent duplicate pane if a session bounced idle->working within 1.8s (Fable P1 #6)
    for (const id of busyIds) this.exitingMap.delete(id);

    // Prune stale paneCycleMap entries (Fable P2 leak fix)
    if (this.paneCycleMap.size > 32) {
      for (const k of this.paneCycleMap.keys()) {
        if (!busyIds.has(k) && !this.exitingMap.has(k)) this.paneCycleMap.delete(k);
      }
    }

    // Detect any previously active session that JUST finished -> launch 1.8s glorious exit celebration!
    for (const [prevId, prevAgent] of this.prevBusyMap.entries()) {
      if (!busyIds.has(prevId) && !this.exitingMap.has(prevId)) {
        this.exitingMap.set(prevId, { agent: prevAgent, elapsed: 0, duration: 1.8 });
      }
    }
    this.prevBusyMap.clear();
    for (const a of busy) {
      this.prevBusyMap.set(a.id, a);
    }

    // Build visible pane list: live parent sessions (with nested subagents!) + currently exiting sessions (max 3!)
    const visible = [];
    for (const a of busy) {
      visible.push({ agent: a, exiting: false, exitT: 0 });
    }
    for (const ex of this.exitingMap.values()) {
      if (visible.length < 3) {
        visible.push({ agent: ex.agent, exiting: true, exitT: Math.min(1, ex.elapsed / ex.duration) });
      }
    }

    if (visible.length >= 3) {
      this.idleGraceTimer = 0;
      const top3 = visible.slice(0, 3);
      const key = `triple:${top3.map((p) => p.agent.id).join(':')}`;
      if (!this.active || key !== this.lastAutoKey) {
        this.transitionT = 0;
        this.lastAutoKey = key;
      }
      this.active = true;
      this.mode = 'triple';
      this.styleId = 'triple_split';
      this.panes = top3;
      this.queue = busy.slice(3, 7);
      return { action: 'director', mode: 'triple', styleId: 'triple_split' };
    }

    if (visible.length === 2) {
      this.idleGraceTimer = 0;
      const twoSplitOrder = ['slash_clash', 'twin_mirrors', 'coop_link', 'tactical_radar', 'filmstrip'];
      let nextStyle;
      if (this.styleOverride && this.styleOverride !== 'triple_split') {
        nextStyle = this.styleOverride;
      } else {
        const baseStyle = selectSplitStyle(visible[0].agent, visible[1].agent);
        const baseKey = `${visible[0].agent.id}:${visible[1].agent.id}:${baseStyle}`;
        if (baseKey !== this.autoStyleBaseKey) {
          this.autoStyleBaseKey = baseKey;
          this.autoStyleOffset = 0;
          this.autoStyleTimer = 0;
        } else {
          // Automatically rotate through all 5 bespoke 2-split styles every 14s!
          this.autoStyleTimer += dt;
          if (this.autoStyleTimer >= 14.0) {
            this.autoStyleTimer = 0;
            this.autoStyleOffset = (this.autoStyleOffset + 1) % twoSplitOrder.length;
          }
        }
        const baseIdx = Math.max(0, twoSplitOrder.indexOf(baseStyle));
        nextStyle = twoSplitOrder[(baseIdx + this.autoStyleOffset) % twoSplitOrder.length];
      }
      const key = `double:${visible[0].agent.id}:${visible[1].agent.id}:${nextStyle}`;
      if (!this.active || key !== this.lastAutoKey) {
        this.transitionT = 0;
        this.shakeTimer = nextStyle === 'slash_clash' ? 0.32 : 0;
        this.lastAutoKey = key;
      }
      this.active = true;
      this.mode = 'double';
      this.styleId = nextStyle;
      this.panes = visible;
      this.queue = [];
      return { action: 'director', mode: 'double', styleId: nextStyle };
    }

    if (visible.length === 1) {
      this.idleGraceTimer = 0;
      const key = `single:${visible[0].agent.id}`;
      if (!this.active || key !== this.lastAutoKey) {
        this.transitionT = 0;
        this.lastAutoKey = key;
      }
      this.active = true;
      this.mode = 'single';
      this.styleId = 'single_focus';
      this.panes = visible;
      this.queue = [];
      return { action: 'director', mode: 'single', styleId: 'single_focus' };
    }

    // 0 active & 0 exiting -> peacefully return to 104x104 Sky Archipelago after 6s grace!
    this.active = false;
    this.mode = 'idle';
    if (currentScene !== 'iso_campus') {
      this.idleGraceTimer += dt;
      if (this.idleGraceTimer >= 6.0) {
        this.idleGraceTimer = 0;
        this.lastAutoKey = 'idle:iso_campus';
        return { action: 'return_archipelago' };
      }
    }
    return { action: 'none' };
  }

  handleClick(px, py) {
    if (!this.active) return null;
    const hit = (r) => r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
    if (hit(this.hitReturnBtn)) {
      this.manualSplitStyle = null;
      this.active = false;
      this.userPinnedWorld = true;
      return { type: 'return_archipelago' };
    }
    if (hit(this.hitStyleBtn)) {
      if (this.manualSplitStyle) {
        const idx = SPLIT_STYLES.findIndex((s) => s.id === this.styleId);
        const next = SPLIT_STYLES[(idx + 1) % SPLIT_STYLES.length];
        this.setManualSplit(next.id, this.panes.map((p) => p.agent));
        return { type: 'cycle_style', styleId: next.id };
      }
      // In LIVE auto mode: cycle 2-split style override WITHOUT replacing real sessions with demo data (Fable P1 #7)!
      const twoStyles = SPLIT_STYLES.filter((s) => s.id !== 'triple_split');
      const idx = twoStyles.findIndex((s) => s.id === (this.styleOverride || this.styleId));
      const next = twoStyles[(idx + 1) % twoStyles.length];
      this.styleOverride = next.id;
      this.styleId = next.id;
      this.transitionT = 0;
      return { type: 'cycle_style', styleId: next.id };
    }
    for (const chip of this.hitQueueChips) {
      if (hit(chip.rect)) {
        const lastIdx = this.panes.length - 1;
        const swapped = this.panes[lastIdx]?.agent;
        this.panes[lastIdx] = { agent: { ...chip.agent, mission: resolveMissionForAgent(chip.agent) }, exiting: false, exitT: 0 };
        this.queue = [swapped, ...this.queue.filter((q) => q.id !== chip.agent.id)].filter(Boolean);
        // Persist swapped priority in pinnedIds so next frame keeps it (Fable P1 #7)!
        this.pinnedIds = this.panes.map((p) => p.agent?.id).filter(Boolean);
        this.transitionT = 0;
        return { type: 'swap_queue', agent: chip.agent };
      }
    }
    for (const hp of this.hitPanes) {
      if (hit(hp.rect) && hp.agent) {
        // Clicking a pane selects/inspects that agent cleanly — NEVER jumps to random scenes!
        return { type: 'select_agent', agent: hp.agent };
      }
    }
    return null;
  }

  _hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }

  _shouldShowMicroForLiveAction(agent) {
    // 100% driven by real live action: thinking/search/writing show phase-matched detail micro-scenes;
    // concrete domain tools/coding/terminal/delegating show the exact dedicated Mission World!
    const act = agent?.activity?.action || '';
    const mKey = resolveMissionForAgent(agent);
    if (act === 'thinking' || act === 'search' || act === 'writing') return true;
    if (!mKey || mKey === 'hq') return true;
    return false;
  }

  _getCycleState(agent, slotIdx = 0) {
    const id = agent?.id || 'default';
    // Keyed directly to the REAL live T3 turn_item_id + mission + tool action!
    const sig = `${agent?.liveStepId || ''}|${agent?.mission || ''}|${agent?.phase || ''}|${agent?.activity?.action || ''}|${agent?.activity?.detail || ''}`;
    const detIdx = this._hashStr(sig) % 50;
    const wantMicro = this._shouldShowMicroForLiveAction(agent);
    let st = this.paneCycleMap.get(id);
    if (!st) {
      st = { lastSig: sig, showMicro: wantMicro, cutIndex: detIdx, flash: 0 };
      this.paneCycleMap.set(id, st);
    } else if (st.lastSig !== sig) {
      // ONLY transition when a REAL new turn item / tool / step occurs in T3's SQLite DB!
      st.lastSig = sig;
      st.cutIndex = detIdx;
      st.showMicro = wantMicro;
      st.flash = 0.75;
    }
    return st;
  }

  _renderPaneBuffer(buf, pane, time, assets, slotIdx) {
    if (!buf || !pane?.agent) return { detailLabel: '' };
    const a = pane.agent;
    const mKey = resolveMissionForAgent(a);
    const st = this._getCycleState(a, slotIdx);
    const ctx = buf.getContext('2d');
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    let detailLabel = '';
    if (st.showMicro) {
      const micro = pickMicroScene(a.phase || 'thinking', st.cutIndex + slotIdx, `${a.microSceneHint || ''} ${a.title || ''} ${a.activity?.detail || ''}`);
      renderMicroSceneStage(ctx, 448, 272, time + slotIdx * 0.35, micro, a, assets);
      detailLabel = `🔍 세부 컷 · ${micro.icon} ${micro.title}`;
    } else {
      renderMissionScene(ctx, 448, 272, mKey, time + slotIdx * 0.35, assets, a, false);
      const meta = MISSION_META[mKey] || { icon: '🎬', label: mKey };
      detailLabel = `${meta.icon} ${meta.label}`;
    }

    // In-Space Animated Subagent Buddy! When this parent has active subagents, render them working right inside the SAME world!
    if (a.subagents && a.subagents.length > 0 && !pane.exiting) {
      this._drawInSpaceSubagent(ctx, a, a.subagents[0], time, assets);
    }

    // Crisp transition flash when switching World <-> Micro-Scene Detail Cut
    if (st.flash > 0.02) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(st.flash * 0.38).toFixed(2)})`;
      ctx.fillRect(0, 0, 448, 272);
    }

    // Glorious "✨ MISSION CLEAR! · 퇴장" celebration overlay when a session finishes!
    if (pane.exiting) {
      const t = pane.exitT;
      ctx.fillStyle = `rgba(12, 10, 4, ${(0.35 + t * 0.45).toFixed(2)})`;
      ctx.fillRect(0, 0, 448, 272);
      // Golden sweep beam
      const sweepX = -80 + t * 620;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.fillRect(sweepX, 0, 72, 272);
      // Celebratory CLEAR badge
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.fillRect(94, 102, 260, 62);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.strokeRect(94, 102, 260, 62);
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 16px "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✨ MISSION CLEAR! ✨', 224, 128);
      ctx.fillStyle = '#86EFAC';
      ctx.font = 'bold 10px "Pretendard", sans-serif';
      ctx.fillText('작업 완료 · 멋지게 퇴장하는 중...', 224, 150);
    }
    ctx.restore();
    return { detailLabel, isMicro: st.showMicro, progressPct: (a.eta?.progressPct ?? a.contextPct ?? 45) / 100 };
  }

  render(ctx, cw, ch, time, assets, dpr = 1) {
    if (!this.active || !this.panes.length) return false;
    const infos = this.panes.slice(0, 3).map((p, idx) => this._renderPaneBuffer(this.bufs[idx], p, time, assets, idx));

    const ease = 1 - Math.pow(1 - this.transitionT, 3);
    const shX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 8 * dpr : 0;
    const shY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 8 * dpr : 0;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(shX, shY);
    this.hitPanes = [];

    if (this.mode === 'single' || this.panes.length === 1) {
      this._drawSingleDynamic(ctx, cw, ch, dpr, this.panes[0], infos[0]);
    } else if (this.mode === 'triple' || this.panes.length >= 3) {
      this._drawTripleSplit(ctx, cw, ch, time, dpr, ease, this.panes.slice(0, 3), infos);
    } else {
      const a = this.panes[0].agent, b = this.panes[1].agent;
      const colA = getProvColor(a), colB = getProvColor(b);
      switch (this.styleId) {
        case 'slash_clash':
          this._drawSlashClash(ctx, cw, ch, time, dpr, ease, a, b, infos[0], infos[1], colA, colB);
          break;
        case 'twin_mirrors':
          this._drawTwinMirrors(ctx, cw, ch, time, dpr, ease, a, b, infos[0], infos[1], colA, colB);
          break;
        case 'coop_link':
          this._drawCoopLink(ctx, cw, ch, time, dpr, ease, a, b, infos[0], infos[1], colA, colB);
          break;
        case 'tactical_radar':
          this._drawTacticalRadar(ctx, cw, ch, time, dpr, ease, a, b, infos[0], infos[1], colA, colB);
          break;
        default:
          this._drawFilmstrip(ctx, cw, ch, time, dpr, ease, a, b, infos[0], infos[1], colA, colB);
          break;
      }
    }

    const colA = getProvColor(this.panes[0]?.agent);
    const colB = getProvColor(this.panes[1]?.agent || this.panes[0]?.agent);
    // Draw crisp native-DPR Inspected-Image Speech-Bubbles clamped cleanly inside viewport (Fable TOP 3 #1: ZERO clipping, ZERO blur!)
    this._drawAllLiveImageBubbles(ctx, cw, ch, time, dpr);
    this._drawTopControlsAndQueue(ctx, cw, ch, dpr, colA, colB);
    ctx.restore();
    return true;
  }

  _drawCover(ctx, buf, x, y, w, h) {
    if (!buf) return;
    const srcRatio = buf.width / buf.height;
    const dstRatio = w / Math.max(1, h);
    let sx = 0, sy = 0, sw = buf.width, sh = buf.height;
    if (dstRatio > srcRatio) {
      sh = buf.width / dstRatio;
      sy = (buf.height - sh) * 0.5;
    } else {
      sw = buf.height * dstRatio;
      sx = (buf.width - sw) * 0.5;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buf, sx, sy, sw, sh, x, y, w, h);
  }

  _drawNameplate(ctx, x, y, w, h, agent, info, color, dpr, alignRight = false) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 10, 18, 0.90)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, 2 * dpr);
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(alignRight ? x + w - 4 * dpr : x, y, 4 * dpr, h);

    // Real live task progress bar (driven by actual ETA progress, NEVER a fake slideshow timer!)
    if (typeof info?.progressPct === 'number') {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 4 * dpr, y + h - 3 * dpr, w - 8 * dpr, 2 * dpr);
      ctx.fillStyle = color;
      ctx.fillRect(x + 4 * dpr, y + h - 3 * dpr, (w - 8 * dpr) * Math.max(0.08, Math.min(1, info.progressPct)), 2 * dpr);
    }

    const pad = 9 * dpr;
    const maxTxtW = Math.max(40 * dpr, w - pad * 2 - 4 * dpr);
    ctx.textAlign = alignRight ? 'right' : 'left';
    const tx = alignRight ? x + w - pad : x + pad;
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 ${Math.round(11.5 * dpr)}px "Pretendard", "Malgun Gothic", sans-serif`;
    ctx.fillText(`${getAgentDisplayName(agent)}  ·  ${info?.detailLabel || ''}`, tx, y + 16 * dpr, maxTxtW);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 ${Math.round(9.8 * dpr)}px "Pretendard", "Malgun Gothic", sans-serif`;
    const etaBit = agent.eta?.finishAt ? ` · ⏳ ${agent.eta.finishAt} 예정` : '';
    const subCount = agent.subagents?.length || 0;
    const subBit = subCount > 0 ? ` · 🤝서브×${subCount}` : '';
    const detail = agent.activity?.detail ? `${agent.activity.label} (${agent.activity.detail})` : (agent.activity?.label || '실시간 작업 중');
    ctx.fillText(`${detail}${subBit}${etaBit}`, tx, y + 32 * dpr, maxTxtW);
    ctx.restore();
  }

  _getLiveImage(url) {
    if (!url || typeof Image === 'undefined') return null;
    let entry = this.liveImgCache.get(url);
    if (!entry) {
      const img = new Image();
      entry = { img, loaded: false, failed: false };
      img.onload = () => { entry.loaded = true; };
      img.onerror = () => { entry.failed = true; };
      img.src = url;
      this.liveImgCache.set(url, entry);
      if (this.liveImgCache.size > 40) {
        this.liveImgCache.delete(this.liveImgCache.keys().next().value);
      }
    }
    return entry.loaded ? entry.img : null;
  }

  // Draw an animated pixel Subagent Buddy working inside the Parent's space with glowing energy link!
  _drawInSpaceSubagent(ctx, parent, sub, time, assets) {
    const colP = getProvColor(parent);
    const colS = getProvColor(sub);
    const sx = 356 + Math.sin(time * 2.2) * 10;
    const sy = 188 + Math.cos(time * 3.4) * 5;
    const px = 210, py = 180;

    // Flowing photon collaboration arc from Parent -> Subagent Buddy
    ctx.save();
    const g = ctx.createLinearGradient(px, py, sx, sy);
    g.addColorStop(0, colP); g.addColorStop(1, colS);
    ctx.strokeStyle = g;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo((px + sx) / 2, py - 34, sx, sy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Floating photon orbs along arc
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.9 + i / 3) % 1, mt = 1 - t;
      const ox = mt * mt * px + 2 * mt * t * ((px + sx) / 2) + t * t * sx;
      const oy = mt * mt * py + 2 * mt * t * (py - 34) + t * t * sy;
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath(); ctx.arc(ox, oy, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    // Glowing holographic hover ring beneath Subagent
    ctx.strokeStyle = colS;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(sx, sy + 18, 16, 5, 0, 0, Math.PI * 2); ctx.stroke();

    // Draw real pixel character sprite for Subagent!
    const sheets = assets?.characters?.[sub.provider || parent.provider];
    const sprite = sheets?.length ? sheets[sheets.length - 1] : null;
    if (sprite?.sheet) {
      const f = Math.floor(time * 5) % 2;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite.sheet, (1 + f) * 16, 0, 16, 32, Math.round(sx - 12), Math.round(sy - 22), 24, 42);
    } else {
      ctx.fillStyle = colS;
      ctx.fillRect(Math.round(sx - 7), Math.round(sy - 14), 14, 24);
    }

    // Crisp Subagent Floating Callout Pill right above Buddy
    const tag = `🤝 SUB · ${(sub.title || sub.activity?.detail || '협업 중').slice(0, 16)}`;
    ctx.font = 'bold 6.5px "Pretendard", sans-serif';
    const tw = Math.min(132, Math.ceil(ctx.measureText(tag).width) + 12);
    const tx = Math.min(448 - tw - 6, Math.max(8, Math.round(sx - tw / 2)));
    const ty = Math.round(sy - 38);
    ctx.fillStyle = 'rgba(7, 11, 20, 0.92)';
    ctx.fillRect(tx, ty, tw, 14);
    ctx.strokeStyle = colS;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(tx, ty, tw, 14);
    ctx.fillStyle = '#FEF08A';
    ctx.fillText(tag, tx + 6, ty + 9.5);
    ctx.restore();
  }

  // Draw Native-DPR Crisp Floating Inspected-Image Speech-Bubbles clamped safely inside viewport (Fable TOP 3 #1!)
  _drawAllLiveImageBubbles(ctx, cw, ch, time, dpr) {
    const seen = new Set();
    let drawn = 0;
    for (let i = 0; i < this.panes.length && drawn < 2; i++) {
      const pane = this.panes[i];
      if (!pane?.agent || pane.exiting) continue;
      const imgMeta = pane.agent.inspectedImage || pane.agent.subagents?.[0]?.inspectedImage || null;
      if (!imgMeta?.url || seen.has(imgMeta.url)) continue;
      const img = this._getLiveImage(imgMeta.url);
      if (!img) continue;
      seen.add(imgMeta.url);

      const margin = Math.round(16 * dpr);
      // Responsive width clamp so two bubbles never collide on narrower screens (Fable P1 #8!)
      const bw = Math.min(Math.round(204 * dpr), Math.max(120 * dpr, Math.floor((cw - margin * 3) / 2)));
      const bh = Math.round(bw * (134 / 204));
      // Anchor each bubble to ITS OWN PANE side: single -> upper-right; split -> pane 0 on LEFT, pane 1+ on RIGHT!
      const onLeft = this.mode !== 'single' && i === 0;
      const bx = onLeft ? margin : Math.max(margin, cw - bw - margin);
      const by = Math.round((56 + Math.sin(time * 2.2 + i) * 3) * dpr);
      const color = getProvColor(pane.agent);

      ctx.save();
      ctx.fillStyle = 'rgba(6, 10, 20, 0.94)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2 * dpr;
      ctx.strokeRect(bx, by, bw, bh);

      // Clean comic speech-bubble pointer tail pointing down-left toward the working agent
      ctx.fillStyle = 'rgba(6, 10, 20, 0.94)';
      ctx.beginPath();
      ctx.moveTo(bx + 22 * dpr, by + bh);
      ctx.lineTo(bx + 8 * dpr, by + bh + 14 * dpr);
      ctx.lineTo(bx + 42 * dpr, by + bh);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8 * dpr;
      ctx.beginPath();
      ctx.moveTo(bx + 22 * dpr, by + bh); ctx.lineTo(bx + 8 * dpr, by + bh + 14 * dpr); ctx.lineTo(bx + 42 * dpr, by + bh);
      ctx.stroke();

      // Razor-sharp native-DPR 11.5px filename header (ZERO blur!)
      const headH = Math.round(22 * dpr);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.98)';
      ctx.fillRect(bx + dpr, by + dpr, bw - 2 * dpr, headH);
      ctx.fillStyle = '#7DD3FC';
      ctx.font = `800 ${Math.round(11 * dpr)}px "JetBrains Mono", "Pretendard", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(`👁️ ${(imgMeta.name || 'image').slice(0, 22)}`, bx + 8 * dpr, by + 15 * dpr, bw - 16 * dpr);

      // Crisp aspect-preserving live image thumbnail
      const pad = Math.round(5 * dpr);
      const innerW = bw - pad * 2, innerH = bh - headH - pad * 2;
      const ir = img.width / Math.max(1, img.height);
      const br = innerW / Math.max(1, innerH);
      let dw = innerW, dh = innerH;
      if (ir > br) { dh = innerW / ir; } else { dw = innerH * ir; }
      const dx = bx + pad + (innerW - dw) / 2;
      const dy = by + headH + pad + (innerH - dh) / 2;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
      drawn++;
    }
  }

  // ── 0) SINGLE ACTIVE SESSION: Full-Screen Dynamic World <-> 166 Micro-Scene Cinema! ──
  _drawSingleDynamic(ctx, cw, ch, dpr, pane, info) {
    const a = pane.agent;
    const col = getProvColor(a);
    this._drawCover(ctx, this.bufs[0], 0, 0, cw, ch);
    ctx.strokeStyle = col;
    ctx.lineWidth = 4 * dpr;
    ctx.strokeRect(2 * dpr, 2 * dpr, cw - 4 * dpr, ch - 4 * dpr);
    this.hitPanes.push({ agent: a, rect: { x: 0, y: 48 * dpr, w: cw, h: ch - 108 * dpr } });

    const npW = Math.min(390 * dpr, cw * 0.6);
    this._drawNameplate(ctx, 16 * dpr, ch - 58 * dpr, npW, 44 * dpr, a, info, col, dpr, false);
  }

  // ── 6) 3-SPLIT TRIPLE-PANEL LIVE CINEMA (50% Hero Left + 50% Top-Right + 50% Bottom-Right!) ──
  _drawTripleSplit(ctx, cw, ch, time, dpr, ease, panes, infos) {
    const midX = Math.round(cw * 0.5);
    const midY = Math.round(ch * 0.5);
    const gap = Math.round(6 * dpr);

    const rA = { x: 0, y: 0, w: midX - gap / 2, h: ch };
    const rB = { x: midX + gap / 2, y: 0, w: cw - midX - gap / 2, h: midY - gap / 2 };
    const rC = { x: midX + gap / 2, y: midY + gap / 2, w: cw - midX - gap / 2, h: ch - midY - gap / 2 };
    const rects = [rA, rB, rC];

    ctx.fillStyle = '#050810';
    ctx.fillRect(0, 0, cw, ch);

    for (let i = 0; i < 3; i++) {
      const r = rects[i];
      const pane = panes[i];
      const col = getProvColor(pane.agent);
      const shrink = pane.exiting ? (1 - pane.exitT * 0.14) : (0.94 + ease * 0.06);
      const dw = r.w * shrink, dh = r.h * shrink;
      const dx = r.x + (r.w - dw) / 2, dy = r.y + (r.h - dh) / 2;

      ctx.save();
      ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip();
      this._drawCover(ctx, this.bufs[i], dx, dy, dw, dh);
      ctx.restore();

      ctx.strokeStyle = pane.exiting ? '#FACC15' : col;
      ctx.lineWidth = (pane.exiting ? 3.5 : 2.5) * dpr;
      ctx.strokeRect(dx + dpr, dy + dpr, dw - 2 * dpr, dh - 2 * dpr);

      const npW = Math.min(dw - 20 * dpr, 300 * dpr);
      // Right-align Top-Right pane nameplate so it NEVER touches the center "LIVE ×3 TRIPLE" junction badge!
      const alignRight = (i === 1);
      const npX = alignRight ? (dx + dw - npW - 10 * dpr) : (dx + 10 * dpr);
      this._drawNameplate(ctx, npX, dy + dh - 50 * dpr, npW, 42 * dpr, pane.agent, infos[i], pane.exiting ? '#FACC15' : col, dpr, alignRight);
      this.hitPanes.push({ agent: pane.agent, rect: r });
    }

    // Glowing Tri-Color T-Junction Emblem right at (midX, midY)!
    const bw = 136 * dpr, bh = 26 * dpr;
    ctx.save();
    ctx.fillStyle = '#070B14';
    ctx.fillRect(midX - bw / 2, midY - bh / 2, bw, bh);
    const tg = ctx.createLinearGradient(midX - bw / 2, midY, midX + bw / 2, midY);
    tg.addColorStop(0, getProvColor(panes[0].agent));
    tg.addColorStop(0.5, getProvColor(panes[1].agent));
    tg.addColorStop(1, getProvColor(panes[2].agent));
    ctx.strokeStyle = tg;
    ctx.lineWidth = 2.2 * dpr;
    ctx.strokeRect(midX - bw / 2, midY - bh / 2, bw, bh);
    ctx.fillStyle = '#FEF08A';
    ctx.font = `900 ${Math.round(10.5 * dpr)}px "JetBrains Mono", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('⚡ LIVE ×3 TRIPLE', midX, midY + 4 * dpr);
    ctx.restore();
  }

  // ── 1) 사선 격돌 컷 (slash_clash) ──
  _drawSlashClash(ctx, cw, ch, time, dpr, ease, a, b, infoA, infoB, colA, colB) {
    const xTop = cw * 0.58;
    const xBot = cw * 0.42;
    const slide = (1 - ease) * cw * 0.14;

    ctx.save();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(xTop, 0); ctx.lineTo(xBot, ch); ctx.lineTo(0, ch); ctx.closePath(); ctx.clip();
    this._drawCover(ctx, this.bufs[0], -slide, 0, cw * 0.66, ch);
    ctx.restore();

    ctx.save();
    ctx.beginPath(); ctx.moveTo(xTop, 0); ctx.lineTo(cw, 0); ctx.lineTo(cw, ch); ctx.lineTo(xBot, ch); ctx.closePath(); ctx.clip();
    this._drawCover(ctx, this.bufs[1], cw * 0.34 + slide, 0, cw * 0.66, ch);
    ctx.restore();

    this.hitPanes.push(
      { agent: a, rect: { x: 0, y: 48 * dpr, w: cw * 0.48, h: ch - 104 * dpr } },
      { agent: b, rect: { x: cw * 0.52, y: 48 * dpr, w: cw * 0.48, h: ch - 104 * dpr } }
    );

    ctx.strokeStyle = '#070709';
    ctx.lineWidth = 6 * dpr;
    ctx.strokeRect(3 * dpr, 3 * dpr, cw - 6 * dpr, ch - 6 * dpr);

    const steps = 14, pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const bx = xTop + (xBot - xTop) * t, by = ch * t;
      const jit = (i === 0 || i === steps) ? 0 : Math.sin(time * 26 + i * 2.7) * 9 * dpr;
      pts.push([bx + jit, by]);
    }
    const grad = ctx.createLinearGradient(xTop, 0, xBot, ch);
    grad.addColorStop(0, colA); grad.addColorStop(1, colB);

    ctx.save();
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = '#070709'; ctx.lineWidth = 11 * dpr;
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.strokeStyle = grad; ctx.lineWidth = 6.5 * dpr; ctx.shadowColor = colA; ctx.shadowBlur = 16 * dpr; ctx.stroke();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.4 * dpr; ctx.shadowBlur = 0; ctx.stroke();
    ctx.restore();

    const vx = cw * 0.5, vy = ch * 0.5;
    ctx.save();
    ctx.translate(vx, vy); ctx.rotate(-0.18);
    const vr = 30 * dpr;
    ctx.fillStyle = '#09090B';
    ctx.beginPath(); ctx.moveTo(0, -vr); ctx.lineTo(vr * 1.15, 0); ctx.lineTo(0, vr); ctx.lineTo(-vr * 1.15, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = grad; ctx.lineWidth = 3 * dpr; ctx.stroke();
    ctx.fillStyle = '#FACC15'; ctx.font = `900 ${Math.round(20 * dpr)}px "JetBrains Mono", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('VS', 0, 1 * dpr);
    ctx.restore();

    const npW = Math.min(310 * dpr, cw * 0.42);
    this._drawNameplate(ctx, 16 * dpr, ch - 56 * dpr, npW, 44 * dpr, a, infoA, colA, dpr, false);
    this._drawNameplate(ctx, cw - npW - 16 * dpr, ch - 56 * dpr, npW, 44 * dpr, b, infoB, colB, dpr, true);
  }

  // ── 2) 쌍둥이 마법 거울 (twin_mirrors) ──
  _drawTwinMirrors(ctx, cw, ch, time, dpr, ease, a, b, infoA, infoB, colA, colB) {
    const bg = ctx.createLinearGradient(0, 0, 0, ch);
    bg.addColorStop(0, '#0D1230'); bg.addColorStop(0.55, '#1B2559'); bg.addColorStop(1, '#12183A');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);

    for (let i = 0; i < 42; i++) {
      const sx = ((i * 97.3) % 1) * cw, sy = ((i * 53.7) % 1) * ch;
      ctx.fillStyle = `rgba(255, 226, 154, ${(0.35 + Math.sin(time * 3 + i) * 0.35).toFixed(2)})`;
      const sz = (i % 3 === 0 ? 3 : 2) * dpr; ctx.fillRect(sx, sy, sz, sz);
    }

    const rx = cw * 0.225 * (0.85 + ease * 0.15), ry = ch * 0.355 * (0.85 + ease * 0.15);
    const cy = ch * 0.53, cxA = cw * 0.27, cxB = cw * 0.73;

    const drawPortal = (cx, buf, col, agent, info) => {
      const aura = ctx.createRadialGradient(cx, cy, rx * 0.4, cx, cy, rx * 1.25);
      aura.addColorStop(0, col + '55'); aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 1.25, ry * 1.2, 0, 0, Math.PI * 2); ctx.fill();

      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
      this._drawCover(ctx, buf, cx - rx, cy - ry, rx * 2, ry * 2); ctx.restore();

      ctx.strokeStyle = '#EAB308'; ctx.lineWidth = 4.5 * dpr;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx + 2 * dpr, ry + 2 * dpr, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2 * dpr;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx - 3 * dpr, ry - 3 * dpr, 0, 0, Math.PI * 2); ctx.stroke();

      const runes = ['✦', '◈', '⟡', '✧', '❖', '✶', '☉', '☽'];
      ctx.fillStyle = '#FDE68A'; ctx.font = `bold ${Math.round(11 * dpr)}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let r = 0; r < runes.length; r++) {
        const ang = time * 0.45 + (r * Math.PI * 2) / runes.length;
        ctx.fillText(runes[r], cx + Math.cos(ang) * (rx + 12 * dpr), cy + Math.sin(ang) * (ry + 10 * dpr));
      }

      const npW = Math.min(rx * 1.9, 280 * dpr);
      this._drawNameplate(ctx, cx - npW / 2, cy + ry - 18 * dpr, npW, 42 * dpr, agent, info, col, dpr, false);
      this.hitPanes.push({ agent, rect: { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 } });
    };

    drawPortal(cxA, this.bufs[0], colA, a, infoA);
    drawPortal(cxB, this.bufs[1], colB, b, infoB);

    const topX = cw * 0.5, topY = 58 * dpr, gemR = 15 * dpr;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(topX, topY - gemR); ctx.lineTo(topX, topY + gemR); ctx.lineTo(topX - gemR * 0.9, topY); ctx.closePath();
    ctx.fillStyle = colA; ctx.fill();
    ctx.beginPath(); ctx.moveTo(topX, topY - gemR); ctx.lineTo(topX + gemR * 0.9, topY); ctx.lineTo(topX, topY + gemR); ctx.closePath();
    ctx.fillStyle = colB; ctx.fill();
    ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 2.2 * dpr;
    ctx.beginPath(); ctx.moveTo(topX, topY - gemR); ctx.lineTo(topX + gemR * 0.9, topY); ctx.lineTo(topX, topY + gemR); ctx.lineTo(topX - gemR * 0.9, topY); ctx.closePath(); ctx.stroke();

    const ribW = 154 * dpr, ribH = 22 * dpr;
    ctx.fillStyle = 'rgba(20, 14, 38, 0.92)'; ctx.fillRect(topX - ribW / 2, topY + gemR + 5 * dpr, ribW, ribH);
    ctx.strokeStyle = '#EAB308'; ctx.lineWidth = 1.6 * dpr; ctx.strokeRect(topX - ribW / 2, topY + gemR + 5 * dpr, ribW, ribH);
    ctx.fillStyle = '#FEF08A'; ctx.font = `800 ${Math.round(11 * dpr)}px "Pretendard", sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('✦ 쌍성 소환 ✦', topX, topY + gemR + 20 * dpr);
    ctx.restore();
  }

  // ── 3) 협동 에너지 링크 (coop_link) ──
  _drawCoopLink(ctx, cw, ch, time, dpr, ease, a, b, infoA, infoB, colA, colB) {
    this._drawCover(ctx, this.bufs[0], 0, 0, cw, ch);
    ctx.strokeStyle = colA; ctx.lineWidth = 4 * dpr; ctx.strokeRect(2 * dpr, 2 * dpr, cw - 4 * dpr, ch - 4 * dpr);

    const hexR = Math.min(cw, ch) * 0.27 * (0.75 + ease * 0.25);
    const hx = cw - hexR - 28 * dpr, hy = ch - hexR - 46 * dpr;
    const hexPath = () => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        const px = hx + Math.cos(ang) * hexR, py = hy + Math.sin(ang) * hexR;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    const startX = cw * 0.34, startY = ch * 0.48, ctrlX = cw * 0.56, ctrlY = ch * 0.26;
    const beamGrad = ctx.createLinearGradient(startX, startY, hx, hy);
    beamGrad.addColorStop(0, colA); beamGrad.addColorStop(1, colB);

    ctx.save();
    ctx.strokeStyle = beamGrad; ctx.lineWidth = (4 + Math.sin(time * 8) * 1.5) * dpr;
    ctx.shadowColor = colB; ctx.shadowBlur = 14 * dpr;
    ctx.beginPath(); ctx.moveTo(startX, startY); ctx.quadraticCurveTo(ctrlX, ctrlY, hx, hy); ctx.stroke();
    ctx.shadowBlur = 0;
    for (let i = 0; i < 7; i++) {
      const t = ((time * 0.85 + i / 7) % 1), mt = 1 - t;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(mt * mt * startX + 2 * mt * t * ctrlX + t * t * hx, mt * mt * startY + 2 * mt * t * ctrlY + t * t * hy, 3.8 * dpr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save(); hexPath(); ctx.clip();
    this._drawCover(ctx, this.bufs[1], hx - hexR, hy - hexR, hexR * 2, hexR * 2); ctx.restore();
    ctx.save(); hexPath();
    ctx.strokeStyle = '#090D16'; ctx.lineWidth = 8 * dpr; ctx.stroke();
    ctx.strokeStyle = beamGrad; ctx.lineWidth = 3.5 * dpr; ctx.stroke();
    ctx.restore();

    this.hitPanes.push(
      { agent: a, rect: { x: 0, y: 48 * dpr, w: cw * 0.62, h: ch - 104 * dpr } },
      { agent: b, rect: { x: hx - hexR, y: hy - hexR, w: hexR * 2, h: hexR * 2 } }
    );

    const bw = 156 * dpr, bh = 26 * dpr;
    ctx.fillStyle = 'rgba(9, 13, 24, 0.92)'; ctx.fillRect(cw * 0.5 - bw / 2, 48 * dpr, bw, bh);
    ctx.strokeStyle = beamGrad; ctx.lineWidth = 2 * dpr; ctx.strokeRect(cw * 0.5 - bw / 2, 48 * dpr, bw, bh);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `800 ${Math.round(11.5 * dpr)}px "JetBrains Mono", sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('🔗 LINK ×2 · 협동 지시', cw * 0.5, 65 * dpr);

    const npW = Math.min(295 * dpr, cw * 0.44);
    this._drawNameplate(ctx, 16 * dpr, ch - 56 * dpr, npW, 42 * dpr, a, infoA, colA, dpr, false);
    this._drawNameplate(ctx, hx - Math.min(hexR * 1.05, 145 * dpr), hy + hexR - 14 * dpr, Math.min(hexR * 2.1, 290 * dpr), 40 * dpr, b, infoB, colB, dpr, false);
  }

  // ── 4) 전술 상하 레이더 (tactical_radar) ──
  _drawTacticalRadar(ctx, cw, ch, time, dpr, ease, a, b, infoA, infoB, colA, colB) {
    const midY = Math.round(ch * 0.5), divH = 22 * dpr;
    const topH = midY - divH / 2, botY = midY + divH / 2, botH = ch - botY;

    this._drawCover(ctx, this.bufs[0], 0, 0, cw, topH);
    this._drawCover(ctx, this.bufs[1], 0, botY, cw, botH);
    this.hitPanes.push(
      { agent: a, rect: { x: 0, y: 46 * dpr, w: cw, h: topH - 46 * dpr } },
      { agent: b, rect: { x: 0, y: botY, w: cw, h: botH - 46 * dpr } }
    );

    const scanY = (time * 85 * dpr) % ch;
    ctx.fillStyle = 'rgba(34, 211, 238, 0.14)'; ctx.fillRect(0, scanY, cw, 3 * dpr);

    ctx.fillStyle = '#07111A'; ctx.fillRect(0, topH, cw, divH);
    const dGrad = ctx.createLinearGradient(0, midY, cw, midY);
    dGrad.addColorStop(0, colA); dGrad.addColorStop(0.5, '#22D3EE'); dGrad.addColorStop(1, colB);
    ctx.fillStyle = dGrad; ctx.fillRect(0, topH, cw, 2 * dpr); ctx.fillRect(0, botY - 2 * dpr, cw, 2 * dpr);

    const ctxA = Math.min(100, a.contextPct || 55) / 100, ctxB = Math.min(100, b.contextPct || 65) / 100;
    const halfGauge = cw * 0.32;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(cw * 0.5 - halfGauge - 68 * dpr, midY - 4 * dpr, halfGauge, 8 * dpr);
    ctx.fillRect(cw * 0.5 + 68 * dpr, midY - 4 * dpr, halfGauge, 8 * dpr);
    ctx.fillStyle = colA; ctx.fillRect(cw * 0.5 - 68 * dpr - halfGauge * ctxA, midY - 4 * dpr, halfGauge * ctxA, 8 * dpr);
    ctx.fillStyle = colB; ctx.fillRect(cw * 0.5 + 68 * dpr, midY - 4 * dpr, halfGauge * ctxB, 8 * dpr);
    ctx.fillStyle = '#67E8F9'; ctx.font = `800 ${Math.round(10.5 * dpr)}px "JetBrains Mono", monospace`; ctx.textAlign = 'center';
    ctx.fillText('RADAR DUAL-SYNC', cw * 0.5, midY + 3.5 * dpr);

    const npW = Math.min(310 * dpr, cw * 0.45);
    this._drawNameplate(ctx, 18 * dpr, topH - 50 * dpr, npW, 42 * dpr, a, infoA, colA, dpr, false);
    this._drawNameplate(ctx, cw - npW - 18 * dpr, botY + 8 * dpr, npW, 42 * dpr, b, infoB, colB, dpr, true);
  }

  // ── 5) 시네마 필름스트립 (filmstrip) ──
  _drawFilmstrip(ctx, cw, ch, time, dpr, ease, a, b, infoA, infoB, colA, colB) {
    ctx.fillStyle = '#0D0B0A'; ctx.fillRect(0, 0, cw, ch);
    const barH = Math.round(ch * 0.095), stripW = Math.round(30 * dpr);
    const frameW = Math.round((cw - stripW - 40 * dpr) / 2), frameH = Math.round(ch - barH * 2 - 20 * dpr);
    const fY = barH + 10 * dpr, fAX = 16 * dpr, fBX = cw - 16 * dpr - frameW;

    const drawTilted = (fx, buf, tilt, col) => {
      ctx.save(); ctx.translate(fx + frameW / 2, fY + frameH / 2); ctx.rotate(tilt);
      ctx.beginPath(); ctx.rect(-frameW / 2, -frameH / 2, frameW, frameH); ctx.clip();
      this._drawCover(ctx, buf, -frameW / 2, -frameH / 2, frameW, frameH);
      ctx.restore();
      ctx.save(); ctx.translate(fx + frameW / 2, fY + frameH / 2); ctx.rotate(tilt);
      ctx.strokeStyle = col; ctx.lineWidth = 2.4 * dpr; ctx.strokeRect(-frameW / 2, -frameH / 2, frameW, frameH);
      ctx.restore();
    };
    drawTilted(fAX, this.bufs[0], -0.02, colA);
    drawTilted(fBX, this.bufs[1], 0.02, colB);
    this.hitPanes.push(
      { agent: a, rect: { x: fAX, y: fY, w: frameW, h: frameH } },
      { agent: b, rect: { x: fBX, y: fY, w: frameW, h: frameH } }
    );

    const sx = Math.round(cw * 0.5 - stripW / 2);
    ctx.fillStyle = '#070606'; ctx.fillRect(sx, 0, stripW, ch);
    const holeStep = 24 * dpr, scrollOff = (time * 36 * dpr) % holeStep;
    ctx.fillStyle = '#E7E5E4';
    for (let y = -holeStep + scrollOff; y < ch + holeStep; y += holeStep) ctx.fillRect(sx + 7 * dpr, y, stripW - 14 * dpr, 11 * dpr);

    ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, cw, barH); ctx.fillRect(0, ch - barH, cw, barH);
    const secs = Math.floor(time) % 60, mins = Math.floor(time / 60) % 60;
    ctx.fillStyle = '#FDE68A'; ctx.font = `800 ${Math.round(11 * dpr)}px "JetBrains Mono", monospace`; ctx.textAlign = 'left';
    ctx.fillText(`🎬 SCENE 07 · TAKE 2 · 00:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} · 35MM DUAL`, 18 * dpr, ch - barH * 0.35);

    const npW = Math.min(frameW - 16 * dpr, 285 * dpr);
    this._drawNameplate(ctx, fAX + 8 * dpr, ch - barH - 48 * dpr, npW, 42 * dpr, a, infoA, colA, dpr, false);
    this._drawNameplate(ctx, fBX + frameW - npW - 8 * dpr, ch - barH - 48 * dpr, npW, 42 * dpr, b, infoB, colB, dpr, true);
  }

  _drawTopControlsAndQueue(ctx, cw, ch, dpr, colA, colB) {
    const meta = this.mode === 'single'
      ? { num: 1, icon: '🎬', name: '단독 라이브 · 세부 컷 자동전환' }
      : (SPLIT_STYLES.find((s) => s.id === this.styleId) || SPLIT_STYLES[0]);

    const pillW = 224 * dpr, pillH = 26 * dpr, pillX = 14 * dpr, pillY = 12 * dpr;
    ctx.fillStyle = 'rgba(9, 13, 24, 0.90)'; ctx.fillRect(pillX, pillY, pillW, pillH);
    const g = ctx.createLinearGradient(pillX, pillY, pillX + pillW, pillY);
    g.addColorStop(0, colA); g.addColorStop(1, colB);
    ctx.strokeStyle = g; ctx.lineWidth = 1.8 * dpr; ctx.strokeRect(pillX, pillY, pillW, pillH);
    ctx.fillStyle = '#F8FAFC'; ctx.font = `800 ${Math.round(10.2 * dpr)}px "Pretendard", sans-serif`; ctx.textAlign = 'left';
    ctx.fillText(`🔴 ${meta.icon} ${meta.name}`, pillX + 9 * dpr, pillY + 17 * dpr);
    this.hitStyleBtn = { x: pillX, y: pillY, w: pillW, h: pillH };

    const retW = 104 * dpr, retH = 26 * dpr, retX = pillX + pillW + 8 * dpr, retY = 12 * dpr;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)'; ctx.fillRect(retX, retY, retW, retH);
    ctx.strokeStyle = '#76B900'; ctx.lineWidth = 1.6 * dpr; ctx.strokeRect(retX, retY, retW, retH);
    ctx.fillStyle = '#BEF264'; ctx.font = `800 ${Math.round(10.2 * dpr)}px "Pretendard", sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('🏝️ 군도 복귀', retX + retW / 2, retY + 17 * dpr);
    this.hitReturnBtn = { x: retX, y: retY, w: retW, h: retH };

    this.hitQueueChips = [];
    if (this.queue && this.queue.length > 0) {
      const chipW = 136 * dpr, chipH = 24 * dpr, gap = 8 * dpr;
      const totalW = this.queue.length * chipW + (this.queue.length - 1) * gap;
      let cx = Math.round((cw - totalW) / 2);
      const cy = ch - chipH - 10 * dpr;
      for (const q of this.queue) {
        ctx.fillStyle = 'rgba(9, 13, 24, 0.92)'; ctx.fillRect(cx, cy, chipW, chipH);
        ctx.strokeStyle = getProvColor(q); ctx.lineWidth = 1.5 * dpr; ctx.strokeRect(cx, cy, chipW, chipH);
        ctx.fillStyle = '#E2E8F0'; ctx.font = `700 ${Math.round(9.5 * dpr)}px "Pretendard", sans-serif`; ctx.textAlign = 'left';
        ctx.fillText(`+${getAgentDisplayName(q)}`.slice(0, 18), cx + 8 * dpr, cy + 15.5 * dpr);
        this.hitQueueChips.push({ agent: q, rect: { x: cx, y: cy, w: chipW, h: chipH } });
        cx += chipW + gap;
      }
    }
  }
}
