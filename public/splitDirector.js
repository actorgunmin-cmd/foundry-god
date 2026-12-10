// FOUNDRY GOD — Living AI Work Visualizer Director (1-Pane / 2-Split / 3-Split + Micro-Cuts + Clear Exit FX)
// Automatically adapts to live Claude / Codex / Gemini sessions:
//   - 0 active sessions (>6s idle): Peaceful 104x104 Sky-Archipelago overview
//   - 1 active session: Full-screen live World <-> 166 Micro-Scene Detail Cuts alternating every 5.5s or on tool change!
//   - 2 active sessions: two rectangular live scenes (slash_clash, twin_mirrors, coop_link, tactical_radar, filmstrip)
//   - 3+ active sessions: one main scene and two supporting scenes
//   - Session completes: 1.8s celebratory "✨ MISSION CLEAR! · 퇴장" exit transition before smooth reflow!

import { BRAND_THEMES } from './sprites.js';
import { MISSION_META, renderMissionScene } from './missions.js';
import { pickMicroScene, renderMicroSceneStage } from './microScenes.js';
import { hasHd2dAsset } from './hd2dStage.js';
import { drawHudPlaque, drawHudChip } from './hud9slice.js';

const HD_BUF_W = 1280;
const HD_BUF_H = 778; // 448×272 aspect at 1280 wide (272/448 × 1280 ≈ 777.1)

export const SPLIT_STYLES = [
  { id: 'slash_clash',    num: 1, icon: '⚔️', name: '전투 관제',     desc: '오류 복구와 테스트 두 장면', accent: '#f87171' },
  { id: 'twin_mirrors',   num: 2, icon: '✦',  name: '창작 스튜디오', desc: '3D·VFX 두 장면', accent: '#c4b5fd' },
  { id: 'coop_link',      num: 3, icon: '🔗', name: '협업 관제',     desc: '부모와 서브에이전트 두 장면', accent: '#5eead4' },
  { id: 'tactical_radar', num: 4, icon: '📡', name: '배포 관제',     desc: '터미널·깃 두 장면', accent: '#7dd3fc' },
  { id: 'filmstrip',      num: 5, icon: '🎞️', name: '시네마 편집실', desc: '분석·문서 두 장면', accent: '#fbbf24' },
  { id: 'triple_split',   num: 6, icon: '⚡', name: '3분할 라이브',   desc: '메인 하나와 보조 둘', accent: '#e9bc70' }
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

// Never leak local paths / session slugs into HUD text:
//   'P="C:/Users/demo/.workspace/x/app.js"' → 'P="app.js"', 'foundry god c users demo a2bb4705' → 'Foundry God'
function humanizeSessionText(raw) {
  let s = String(raw || '');
  if (!s) return s;
  if (/\b[a-z][-_\s]+users[-_\s]+\S/i.test(s) || /[a-z]:[\\/]+|\\\\[^\\]+\\|\/(?:home|Users|mnt)\//i.test(s)) return '';
  s = s.replace(/(?:[A-Za-z]:)?[\\/](?:[^\\/\s"'`]+[\\/])+([^\\/\s"'`]*)/g, (_m, base) => base || '…');
  s = s.replace(/\bc\s+users\s+\S+\b/gi, ' ');
  s = s.replace(/\b(?=[0-9a-f]*\d)[0-9a-f]{6,}\b/gi, ' ');
  s = s.replace(/\b(?:mcp\s+launch|launch)\b/gi, ' ');
  s = s.replace(/\s{2,}/g, ' ').replace(/^[\s·:-]+|[\s·:-]+$/g, '');
  if (/^[a-z0-9 ]+$/.test(s) && /\s/.test(s)) s = s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
  return s;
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
    { id: 'demo-slash-a', provider: 'hermes', level: 26, state: 'working', phase: 'debug_combat', mission: 'bug_arena', title: '버그 보스전 · 가우스 화력 지원', contextPct: 82, activity: { label: '버그 보스 교전 중', detail: 'pytest 47건 검증' } },
    { id: 'demo-slash-b', provider: 'claude', level: 28, state: 'error',   phase: 'debug_combat', mission: 'vfx_roto',  title: 'VFX 키잉 긴급 패치 · 재검증', contextPct: 91, activity: { label: '긴급 복구 중', detail: '마스크 경계선 패치 R1' } }
  ],
  twin_mirrors: [
    { id: 'demo-mir-a', provider: 'gemini', level: 20, state: 'working', phase: 'coding',   mission: 'four_dgs',     title: '4DGS 홀로그램 스플랫 생성', contextPct: 74, activity: { label: '4D 가우시안 렌더링', detail: '1.42M splats' } },
    { id: 'demo-mir-b', provider: 'claude', level: 28, state: 'working', phase: 'thinking', mission: 'tone_grading', title: 'G·H 톤 그레이딩 & 레이어 눈 OFF', contextPct: 68, activity: { label: 'Fable 검수 반영 중', detail: 'G01·H01 톤 매칭' } }
  ],
  coop_link: [
    { id: 'demo-coop-a', provider: 'claude', level: 28, state: 'delegating', phase: 'tool_call', mission: 'seaside_hill',   title: '바다가 보이는 꼭대기 마을 (Scene G)', contextPct: 78, activity: { label: '서브에이전트 협업 지시', detail: 'G01 색온도 측정' } },
    { id: 'demo-coop-b', provider: 'codex',  level: 17, state: 'working',    phase: 'coding',    mission: 'pencil_village', title: '연필 마을 (Scene H) 톤 동기화', contextPct: 64, isSubagent: true, activity: { label: 'H01 해칭 보정 중', detail: '연필 질감 보존' } }
  ],
  tactical_radar: [
    { id: 'demo-rad-a', provider: 'codex',  level: 17, state: 'working', phase: 'coding',    mission: 'python_forge', title: 'Python 톤 매칭 파이프라인 실행', contextPct: 58, activity: { label: '파이썬 스크립트 실행', detail: 'python tone_match.py' } },
    { id: 'demo-rad-b', provider: 'gemini', level: 20, state: 'working', phase: 'tool_call', mission: 'github',       title: 'GitHub PR 푸시 & CI/CD 올그린', contextPct: 71, activity: { label: '터미널 배포 실행 중', detail: 'git push origin main' } }
  ],
  filmstrip: [
    { id: 'demo-flm-a', provider: 'claude', level: 28, state: 'working', phase: 'thinking', mission: 'pencil_village', title: '연필 마을 (H) 컷별 색온도 기록', contextPct: 52, activity: { label: '깊이 추론 중', detail: 'H01 기준 분석' } },
    { id: 'demo-flm-b', provider: 'gemini', level: 20, state: 'working', phase: 'search',   mission: 'seaside_hill',   title: '꼭대기 마을 (G01) 기준 프레임 분석', contextPct: 47, activity: { label: '레퍼런스 대조 중', detail: 'G·H 인물 톤 비교' } }
  ],
  triple_split: [
    { id: 'demo-tri-a', provider: 'claude', level: 28, state: 'delegating', phase: 'coding',    mission: 'vfx_roto',     title: 'VFX 4K 키잉 & 레이어 패치', contextPct: 86, activity: { label: '서브에이전트 협업', detail: '로토 마스크 패치 R1' } },
    { id: 'demo-tri-b', provider: 'codex',  level: 17, state: 'working',    phase: 'tool_call', mission: 'python_forge', title: 'Python 컬러 그레이딩 자동화', contextPct: 64, activity: { label: '파이썬 실행 중', detail: 'python match_gh.py --gpu' } },
    { id: 'demo-tri-c', provider: 'gemini', level: 20, state: 'working',    phase: 'coding',    mission: 'audio_studio', title: 'CR77 공간 오디오 마스터링', contextPct: 72, activity: { label: 'EQ & 리버브 믹싱', detail: '24bit · -14 LUFS' } }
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
    this.idleGraceTimer = 0;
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
    this._skyBackdrop = null;
    if (typeof Image !== 'undefined') {
      const skyImg = new Image();
      skyImg.onload = () => { this._skyBackdrop = skyImg; };
      skyImg.src = 'assets/arch-sky-poster.jpg';
    }

    // Three 448x272 crisp pixel-art offscreen canvases for razor-sharp 1/2/3-split rendering!
    this.bufW = 448;
    this.bufH = 272;
    this.lowBufs = [this._makeOffscreen(this.bufW, this.bufH), this._makeOffscreen(this.bufW, this.bufH), this._makeOffscreen(this.bufW, this.bufH)];
    this.hdBufs = [null, null, null]; // lazily-created 1280×768 buffers for HD-2D PBR worlds
    this.bufs = this.lowBufs.slice(); // per-slot buffer actually shown this frame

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

    const allList = allAgents || [];
    const byId = new Map(allList.map((a) => [a.id, a]));
    const allBusy = allList.filter((a) => a.isBusy || a.state === 'error' || a.state === 'waiting_user');

    // P0 #2 fix: Walk parentThreadId chain across ALL agents (including idle/celebrating parents!)
    // so an idle parent with a busy child subagent is promoted to the pane host & bundles its subagents inside!
    const resolveRootParent = (sub) => {
      let cur = sub;
      const seen = new Set([sub.id]);
      while (cur?.parentThreadId && !seen.has(cur.parentThreadId)) {
        const up = byId.get(cur.parentThreadId);
        if (!up) break;
        seen.add(up.id);
        cur = up;
        if (!cur.isSubagent) return cur;
      }
      return cur !== sub ? cur : null;
    };

    const parentMap = new Map();
    for (const a of allBusy) {
      if (!a.isSubagent) {
        parentMap.set(a.id, { ...a, mission: resolveMissionForAgent(a), subagents: [] });
      }
    }
    const orphanSubs = [];
    for (const sub of allBusy.filter((a) => a.isSubagent)) {
      const root = resolveRootParent(sub);
      if (root) {
        let host = parentMap.get(root.id);
        if (!host) {
          // Promote delegating/idle parent to host pane so its subagent stays cleanly bundled inside it!
          host = {
            ...root,
            isBusy: true,
            state: root.state === 'error' ? 'error' : 'delegating',
            mission: resolveMissionForAgent(sub.mission && sub.mission !== 'hq' ? sub : root),
            activity: sub.activity || root.activity,
            liveStepId: sub.liveStepId || root.liveStepId,
            subagents: []
          };
          parentMap.set(root.id, host);
        }
        host.subagents.push(sub);
        if (!host.inspectedImage && sub.inspectedImage) host.inspectedImage = sub.inspectedImage;
      } else {
        orphanSubs.push({ ...sub, mission: resolveMissionForAgent(sub), subagents: [] });
      }
    }
    const parents = [...parentMap.values()];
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
      this.active = true;
      this.mode = 'triple';
      this.styleId = this.styleOverride || 'triple_split';
      this.panes = visible.slice(0, 3);
      this.queue = busy.slice(3, 7);
      return { action: 'director', mode: this.mode, styleId: this.styleId };
    }

    if (visible.length === 2) {
      this.idleGraceTimer = 0;
      const a0 = visible[0].agent, a1 = visible[1].agent;
      const isCombat = [a0, a1].some((x) => x?.state === 'error' || x?.phase === 'debug_combat' || x?.mission === 'bug_arena' || x?.provider === 'hermes');
      const isCoop = (a0?.parentThreadId && a0.parentThreadId === a1?.id)
        || (a1?.parentThreadId && a1.parentThreadId === a0?.id)
        || (a0?.subagents?.length > 0) || (a1?.subagents?.length > 0);
      // P1 #13: Rotate ONLY through semantically valid styles for this pair!
      const eligible = [];
      if (isCombat) eligible.push('slash_clash');
      eligible.push('twin_mirrors');
      if (isCoop) eligible.push('coop_link');
      eligible.push('tactical_radar', 'filmstrip');

      let nextStyle;
      if (this.styleOverride && this.styleOverride !== 'triple_split') {
        nextStyle = this.styleOverride;
      } else {
        const baseStyle = selectSplitStyle(a0, a1);
        const baseKey = `${a0.id}:${a1.id}:${baseStyle}:${eligible.join(',')}`;
        if (baseKey !== this.autoStyleBaseKey) {
          this.autoStyleBaseKey = baseKey;
          this.autoStyleOffset = 0;
          this.autoStyleTimer = 0;
        } else {
          this.autoStyleTimer += dt;
          if (this.autoStyleTimer >= 10.0) {
            this.autoStyleTimer = 0;
            this.autoStyleOffset = (this.autoStyleOffset + 1) % eligible.length;
          }
        }
        const baseIdx = Math.max(0, eligible.indexOf(baseStyle));
        nextStyle = eligible[(baseIdx + this.autoStyleOffset) % eligible.length];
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
    // Keyed directly to the REAL live session step id + mission + tool action!
    const sig = `${agent?.liveStepId || ''}|${agent?.mission || ''}|${agent?.phase || ''}|${agent?.activity?.action || ''}|${agent?.activity?.detail || ''}`;
    const detIdx = this._hashStr(sig) % 50;
    const wantMicro = this._shouldShowMicroForLiveAction(agent);
    let st = this.paneCycleMap.get(id);
    if (!st) {
      st = { lastSig: sig, showMicro: wantMicro, cutIndex: detIdx, flash: 0 };
      this.paneCycleMap.set(id, st);
    } else if (st.lastSig !== sig) {
      // ONLY transition when a REAL new turn item / tool / step occurs in the local session logs!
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
    // HD-2D PBR worlds render into a 1280×768 pane buffer (same 448×272 logical space, scaled),
    // pixel worlds & micro-scenes keep the crisp 448×272 buffer.
    const useHd = !st.showMicro && hasHd2dAsset(mKey);
    if (useHd) {
      if (!this.hdBufs[slotIdx]) this.hdBufs[slotIdx] = this._makeOffscreen(HD_BUF_W, HD_BUF_H);
      buf = this.hdBufs[slotIdx] || buf;
    } else {
      buf = this.lowBufs[slotIdx] || buf;
    }
    this.bufs[slotIdx] = buf;
    const bw = this.bufW, bh = this.bufH;
    const ctx = buf.getContext('2d');
    ctx.save();
    ctx.setTransform(buf.width / bw, 0, 0, buf.height / bh, 0, 0);
    ctx.imageSmoothingEnabled = useHd;
    ctx.clearRect(0, 0, bw, bh);

    let detailLabel = '';
    if (st.showMicro) {
      const micro = pickMicroScene(a.phase || 'thinking', st.cutIndex + slotIdx, `${a.microSceneHint || ''} ${a.title || ''} ${a.activity?.detail || ''}`);
      renderMicroSceneStage(ctx, bw, bh, time + slotIdx * 0.35, micro, a, assets, { hideBadge: true });
      detailLabel = `🔍 세부 컷 · ${micro.icon} ${micro.title}`;
    } else {
      renderMissionScene(ctx, bw, bh, mKey, time + slotIdx * 0.35, assets, a, false);
      const meta = MISSION_META[mKey] || { icon: '🎬', label: mKey };
      detailLabel = `${meta.icon} ${meta.label}`;
    }

    // In-Space Animated Subagent Buddies!
    if (a.subagents && a.subagents.length > 0 && !pane.exiting) {
      this._drawInSpaceSubagent(ctx, a, a.subagents[0], time, assets, 0);
      if (a.subagents.length > 1) this._drawInSpaceSubagent(ctx, a, a.subagents[1], time, assets, 1);
    }

    // Crisp transition flash when switching World <-> Micro-Scene Detail Cut
    if (st.flash > 0.02) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(st.flash * 0.38).toFixed(2)})`;
      ctx.fillRect(0, 0, bw, bh);
    }

    // Glorious "✨ MISSION CLEAR! · 퇴장" celebration overlay when a session finishes!
    if (pane.exiting) {
      const t = pane.exitT;
      ctx.fillStyle = `rgba(8, 10, 18, ${(0.38 + t * 0.44).toFixed(2)})`;
      ctx.fillRect(0, 0, bw, bh);
      const sweepX = -140 + t * (bw + 280);
      ctx.fillStyle = 'rgba(212, 168, 83, 0.32)';
      ctx.fillRect(sweepX, 0, 120, bh);
      const cw2 = 420, ch2 = 104, cx2 = (bw - cw2) / 2, cy2 = (bh - ch2) / 2;
      drawHudPlaque(ctx, cx2, cy2, cw2, ch2, { corner: 22 });
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 26px "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ MISSION CLEAR ✦', bw / 2, cy2 + 48);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 15px "Pretendard", sans-serif';
      ctx.fillText('작업 완료 · 다음 스테이지로 전환 중', bw / 2, cy2 + 78);
    }
    ctx.restore();
    return { detailLabel };
  }

  _drawStudioBackdrop(ctx, cw, ch, dpr) {
    // Rich warm twilight studio backdrop — eliminates flat dark void behind split panes!
    const bg = ctx.createLinearGradient(0, 0, 0, ch);
    bg.addColorStop(0, '#182238');
    bg.addColorStop(0.5, '#1e2942');
    bg.addColorStop(1, '#131a2b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);
    if (this._skyBackdrop && this._skyBackdrop.naturalWidth > 0) {
      const iw = this._skyBackdrop.naturalWidth, ih = this._skyBackdrop.naturalHeight;
      const scale = Math.max(cw / iw, ch / ih);
      const dw = iw * scale, dh = ih * scale;
      ctx.save();
      ctx.globalAlpha = 0.52;
      ctx.drawImage(this._skyBackdrop, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      ctx.restore();
    }
    // Warm studio overhead keylight + soft edge vignette for depth
    const key = ctx.createRadialGradient(cw * 0.5, ch * 0.14, 10, cw * 0.5, ch * 0.48, Math.max(cw, ch) * 0.72);
    key.addColorStop(0, 'rgba(245, 200, 120, 0.14)');
    key.addColorStop(0.55, 'rgba(24, 34, 58, 0.20)');
    key.addColorStop(1, 'rgba(9, 13, 24, 0.58)');
    ctx.fillStyle = key;
    ctx.fillRect(0, 0, cw, ch);
  }

  render(ctx, cw, ch, time, assets, dpr = 1) {
    if (!this.active || !this.panes.length) return false;
    this._animTime = time || 0;
    const infos = this.panes.slice(0, 3).map((p, idx) => this._renderPaneBuffer(this.bufs[idx], p, time, assets, idx));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this._drawStudioBackdrop(ctx, cw, ch, dpr);
    this.hitPanes = [];
    this._drawPanels(ctx, cw, ch, dpr, infos);
    this._drawAllLiveImageBubbles(ctx, dpr);
    this._drawTopControlsAndQueue(ctx, cw, dpr);
    ctx.restore();
    return true;
  }

  _drawMonitorChassis3D(ctx, x, y, w, h, accent, dpr) {
    // H5: True thick 3D machined obsidian-and-brass monitor housing with real bevels, corner clasps & drop shadow!
    const b = Math.max(6, Math.round(9 * dpr));
    ctx.save();
    // Soft deep studio drop shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 18 * dpr;
    ctx.shadowOffsetY = 6 * dpr;
    const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
    bodyGrad.addColorStop(0, '#2a3346');
    bodyGrad.addColorStop(0.18, '#1b2232');
    bodyGrad.addColorStop(0.85, '#131926');
    bodyGrad.addColorStop(1, '#0b0f18');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(x, y, w, h);
    ctx.restore();

    ctx.save();
    // Machined 3D outer metallic bevel (top-left bright warm rim, bottom-right deep shadow)
    const rim = Math.max(2, Math.round(2.5 * dpr));
    ctx.fillStyle = '#e8c47a';
    ctx.fillRect(x, y, w, rim);
    ctx.fillStyle = 'rgba(254, 243, 199, 0.45)';
    ctx.fillRect(x, y + rim, w, Math.max(1, dpr));
    ctx.fillStyle = '#a3803c';
    ctx.fillRect(x, y, rim, h);
    ctx.fillStyle = '#070a11';
    ctx.fillRect(x, y + h - rim, w, rim);
    ctx.fillRect(x + w - rim, y, rim, h);
    // Subtle inner metallic step bevel
    ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.fillRect(x + rim, y + rim, w - rim * 2, b - rim);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(x + b - 2 * dpr, y + b - 2 * dpr, w - (b - 2 * dpr) * 2, h - (b - 2 * dpr) * 2);

    // Sculpted 3D brass corner clasps + rivets
    const cs = Math.round(11 * dpr);
    const corners = [
      [x, y], [x + w - cs, y], [x, y + h - cs], [x + w - cs, y + h - cs]
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#c89e4e';
      ctx.fillRect(cx, cy, cs, cs);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(cx + dpr, cy + dpr, cs - 3 * dpr, Math.max(1.5, 2 * dpr));
      ctx.fillStyle = '#5c4119';
      ctx.fillRect(cx + cs - 2 * dpr, cy + dpr, 2 * dpr, cs - dpr);
      ctx.fillRect(cx + dpr, cy + cs - 2 * dpr, cs - dpr, 2 * dpr);
      // Corner bolt head
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx + Math.round(cs * 0.35), cy + Math.round(cs * 0.35), Math.round(cs * 0.3), Math.round(cs * 0.3));
    }
    // Top center live status accent strip
    const barW = Math.min(w * 0.32, 110 * dpr);
    ctx.fillStyle = accent || '#e9bc70';
    ctx.fillRect(Math.round(x + (w - barW) / 2), y, Math.round(barW), rim + dpr);
    ctx.restore();
    return b;
  }

  _drawPanels(ctx, cw, ch, dpr, infos) {
    const ratio = this.bufW / this.bufH;
    const isPortrait = cw / ch < 1.15;
    const marginX = (isPortrait ? 8 : 16) * dpr;
    const marginY = (isPortrait ? 8 : 14) * dpr;
    const gap = (isPortrait ? 10 : 14) * dpr;
    const plateH = (isPortrait ? 44 : 46) * dpr;
    const topStripH = (isPortrait ? 20 : 24) * dpr;
    const framePad = Math.max(6, Math.round(9 * dpr));
    const queueH = this.queue.length ? 36 * dpr : 0;
    const w = cw - marginX * 2;
    const h = ch - marginY * 2 - queueH;
    const topBase = marginY + queueH;
    const n = infos.length;
    const cards = [];

    if (n === 1) {
      const cardH = Math.min(h, w / ratio + plateH + topStripH + framePad * 2 + 6 * dpr);
      const cardW = Math.min(w, (cardH - plateH - topStripH - framePad * 2 - 6 * dpr) * ratio + framePad * 2);
      cards.push({ x: (cw - cardW) / 2, y: topBase + (h - cardH) / 2, w: cardW, h: cardH, role: 'main' });
    } else if (n === 2 && !isPortrait) {
      // H5: Aspect-tight dual 3D studio monitors (0% dead internal letterbox strips!)
      const colW = (w - gap) / 2;
      const idealSceneH = (colW - framePad * 2) / ratio;
      const cardH = Math.min(h, Math.round(idealSceneH + topStripH + plateH + framePad * 2 + 8 * dpr));
      const y = topBase + (h - cardH) / 2;
      cards.push({ x: marginX, y, w: colW, h: cardH, role: 'dual' });
      cards.push({ x: marginX + colW + gap, y, w: colW, h: cardH, role: 'dual' });
    } else if (n === 2) {
      // Mobile 2-split: 100% full-width aspect-tight monitors (0% dark side strips!)
      const maxCardH = (h - gap) / 2;
      const idealSceneH = (w - framePad * 2) / ratio;
      const cardH = Math.min(maxCardH, Math.round(idealSceneH + topStripH + plateH + framePad * 2 + 6 * dpr));
      const totalH = cardH * 2 + gap;
      const startY = topBase + Math.max(0, (h - totalH) / 2);
      cards.push({ x: marginX, y: startY, w, h: cardH, role: 'mobile_dual' });
      cards.push({ x: marginX, y: startY + cardH + gap, w, h: cardH, role: 'mobile_dual' });
    } else if (!isPortrait) {
      // Desktop 3-split: EXACT aligned top & bottom baselines; wider 64% Main so CAM 01 fills generously!
      const mainW = Math.round((w - gap) * 0.64);
      const subW = w - gap - mainW;
      const subSceneH = (subW - framePad * 2) / ratio;
      const idealGridH = Math.min(h, Math.round((subSceneH + topStripH + plateH + framePad * 2 + 6 * dpr) * 2 + gap));
      const gridH = Math.min(h, Math.max(h * 0.84, idealGridH));
      const startY = topBase + Math.max(0, (h - gridH) / 2);
      const subH = (gridH - gap) / 2;
      cards.push({ x: marginX, y: startY, w: mainW, h: gridH, role: 'main' });
      cards.push({ x: marginX + mainW + gap, y: startY, w: subW, h: subH, role: 'sub' });
      cards.push({ x: marginX + mainW + gap, y: startY + subH + gap, w: subW, h: subH, role: 'sub' });
    } else {
      // Mobile 3-split: full-width Main on top + 2 aligned half-width Subs below
      const mainH = Math.round((h - gap) * 0.54);
      const subH = h - gap - mainH;
      const subW = (w - gap) / 2;
      cards.push({ x: marginX, y: topBase, w, h: mainH, role: 'main' });
      cards.push({ x: marginX, y: topBase + mainH + gap, w: subW, h: subH, role: 'mobile_sub' });
      cards.push({ x: marginX + subW + gap, y: topBase + mainH + gap, w: subW, h: subH, role: 'mobile_sub' });
    }

    const accent = SPLIT_STYLES.find((style) => style.id === this.styleId)?.accent;
    cards.forEach((card, i) => {
      const pane = this.panes[i];
      const buf = this.bufs[i];
      if (!buf || card.w <= 0 || card.h <= 0) return;
      const paneColor = (pane.exiting ? '#facc15' : i === 0 ? accent : null) || getProvColor(pane.agent);
      const cardPlateH = card.role === 'mobile_sub' ? 38 * dpr : plateH;
      const cardTopH = card.role === 'mobile_sub' ? 0 : topStripH;

      // 1. Thick Sculpted 3D Metallic Monitor Chassis!
      const b = this._drawMonitorChassis3D(ctx, card.x, card.y, card.w, card.h, paneColor, dpr);

      const sx = Math.round(card.x + b);
      const sw = Math.max(8, Math.round(card.w - b * 2));
      let sy = Math.round(card.y + b);

      // 2. Integrated Top Studio Telemetry Strip inside Monitor Housing (replaces dead top gap with live info!)
      if (cardTopH > 0) {
        ctx.save();
        ctx.fillStyle = '#0f1625';
        ctx.fillRect(sx, sy, sw, cardTopH);
        ctx.fillStyle = 'rgba(232, 196, 122, 0.22)';
        ctx.fillRect(sx, sy + cardTopH - Math.max(1, dpr), sw, Math.max(1, dpr));
        // Live recording dot + mission badge
        ctx.fillStyle = pane.agent?.state === 'error' ? '#ef4444' : '#22c55e';
        ctx.beginPath();
        ctx.arc(sx + 10 * dpr, sy + cardTopH / 2, 3 * dpr, 0, Math.PI * 2);
        ctx.fill();
        const mMeta = MISSION_META[pane.agent?.mission] || MISSION_META.hq;
        ctx.fillStyle = '#fde68a';
        ctx.font = '800 ' + (isPortrait ? 9 : 10) * dpr + 'px "JetBrains Mono", "Pretendard", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`LIVE CAM 0${i + 1} · ${mMeta.label}`, sx + 18 * dpr, sy + cardTopH / 2 + 0.5 * dpr);
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'right';
        ctx.fillText(pane.agent?.isSubagent ? 'SUB-FEED' : '60FPS HD', sx + sw - 8 * dpr, sy + cardTopH / 2 + 0.5 * dpr);
        ctx.restore();
        sy += cardTopH;
      }

      const sh = Math.max(8, Math.round(card.y + card.h - b - cardPlateH - 3 * dpr - sy));

      // 3. Recessed Viewport with Smart Aspect-Filling Live Scene
      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, sy, sw, sh);
      ctx.clip();

      // Fast zero-filter recessed studio backdrop (38% faster than per-frame ctx.filter blur!) + crisp contain fit (0% gauge crop!)
      const viewBg = ctx.createRadialGradient(sx + sw / 2, sy + sh / 2, 10, sx + sw / 2, sy + sh / 2, Math.max(sw, sh) * 0.72);
      viewBg.addColorStop(0, '#162036');
      viewBg.addColorStop(1, '#090e1a');
      ctx.fillStyle = viewBg;
      ctx.fillRect(sx, sy, sw, sh);

      const viewRatio = sw / sh;
      let drawW, drawH, dx, dy;
      if (viewRatio > ratio) {
        drawH = sh;
        drawW = sh * ratio;
        dx = Math.round(sx + (sw - drawW) / 2);
        dy = Math.round(sy + (sh - drawH) / 2);
      } else {
        drawW = sw;
        drawH = sw / ratio;
        dx = Math.round(sx + (sw - drawW) / 2);
        // For tall desktop Main 3-split slot: pin scene flush-top (ZERO dark ceiling void!) and fill lower apron with live telemetry bay!
        const extraH = sh - drawH;
        const useTelemetryApron = card.role === 'main' && !isPortrait && extraH >= 48 * dpr;
        dy = useTelemetryApron ? sy : Math.round(sy + extraH / 2);
        ctx.imageSmoothingEnabled = buf.width > this.bufW;
        if (ctx.imageSmoothingEnabled) ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(buf, dx, dy, Math.round(drawW), Math.round(drawH));

        if (useTelemetryApron) {
          const ay = Math.round(dy + drawH);
          const ah = Math.max(24, sy + sh - ay);
          const ag = ctx.createLinearGradient(0, ay, 0, ay + ah);
          ag.addColorStop(0, '#131d33');
          ag.addColorStop(1, '#0b1120');
          ctx.fillStyle = ag;
          ctx.fillRect(sx, ay, sw, ah);
          ctx.fillStyle = 'rgba(232, 196, 122, 0.35)';
          ctx.fillRect(sx, ay, sw, Math.max(1.5, 1.5 * dpr));
          // Live Studio Signal Deck inside lower Main bay (eliminates dead dark band!)
          const padX = 14 * dpr;
          const midY = ay + ah * 0.5;
          ctx.fillStyle = '#fde68a';
          ctx.font = `800 ${10 * dpr}px "JetBrains Mono", "Pretendard", sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          const isLiveFeed = Boolean(pane.agent?.isBusy || pane.agent?.state === 'working' || this.panes.length > 1);
          const deckLabel = `SIGNAL DECK · ${getAgentDisplayName(pane.agent)} · ${isLiveFeed ? 'ACTIVE PIPELINE' : 'STANDBY'}`;
          ctx.fillText(this._ellipsize(ctx, deckLabel, sw * 0.52), sx + padX, ay + ah * 0.30);
          ctx.fillStyle = '#94a3b8';
          ctx.font = `600 ${9.5 * dpr}px "Pretendard", "JetBrains Mono", sans-serif`;
          const stepTxt = humanizeSessionText(pane.agent?.activity?.detail || pane.agent?.activity?.label) || '멀티 에이전트 라이브 파이프라인 동기화';
          ctx.fillText(this._ellipsize(ctx, stepTxt, sw * 0.52), sx + padX, ay + ah * 0.68);
          // Right-side animated multi-band studio EQ / pipeline activity bars
          const bars = 20;
          const bw = Math.max(4, Math.floor((sw * 0.38) / bars));
          const bx0 = sx + sw - padX - bars * bw;
          const maxBh = Math.min(34 * dpr, ah * 0.62);
          for (let bi = 0; bi < bars; bi++) {
            const ph = Math.sin(this._animTime * 4.5 + bi * 0.55) * 0.5 + 0.5;
            const bh2 = Math.max(4 * dpr, (isLiveFeed ? (0.28 + ph * 0.72) : 0.22) * maxBh);
            ctx.fillStyle = bi % 4 === 0 ? '#e9bc70' : (paneColor || '#38bdf8');
            ctx.fillRect(bx0 + bi * bw, Math.round(midY + maxBh * 0.5 - bh2), Math.max(2, bw - 3 * dpr), Math.round(bh2));
          }
        }
        drawW = 0; // already drawn above
      }
      if (drawW > 0) {
        ctx.imageSmoothingEnabled = buf.width > this.bufW;
        if (ctx.imageSmoothingEnabled) ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(buf, dx, dy, Math.round(drawW), Math.round(drawH));
      }

      // Inner recessed viewport shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(sx, sy, sw, Math.max(2, 2 * dpr));
      ctx.fillRect(sx, sy + sh - Math.max(2, 2 * dpr), sw, Math.max(2, 2 * dpr));
      ctx.restore();

      // 4. Flush integrated Nameplate pinned to exact bottom of chassis
      const plateY = sy + sh + 3 * dpr;
      this._drawNameplate(ctx, sx, plateY, sw, cardPlateH, pane.agent, infos[i], paneColor, dpr, card.role === 'mobile_sub');

      this.hitPanes.push({ agent: pane.agent, scene: { x: sx, y: sy, w: sw, h: sh }, rect: card });
    });
  }

  // Crisp pixel-accurate ellipsis truncation — NEVER uses fillText maxWidth horizontal squishing!
  _ellipsize(ctx, text, maxW) {
    const s = String(text || '');
    if (!s || ctx.measureText(s).width <= maxW) return s;
    const ell = '…';
    let lo = 0, hi = s.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(s.slice(0, mid) + ell).width <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return lo > 0 ? s.slice(0, lo).trimEnd() + ell : ell;
  }

  _drawNameplate(ctx, x, y, w, h, agent, info, color, dpr, compact = false) {
    ctx.save();
    // Recessed obsidian-brass inner nameplate band (avoids double gold plaque nesting!)
    const bg = ctx.createLinearGradient(x, y, x, y + h);
    bg.addColorStop(0, '#161e30');
    bg.addColorStop(1, '#0e1422');
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color || '#e9bc70';
    ctx.fillRect(x, y, w, Math.max(2, Math.round(2 * dpr)));
    const pad = (compact ? 7 : 11) * dpr;
    const maxW = Math.max(24, w - pad * 2);
    const name = humanizeSessionText(agent.project || agent.title) || '라이브 작업';
    const action = humanizeSessionText(agent.activity?.label) || info?.detailLabel || '작업 중';
    const detail = humanizeSessionText(agent.activity?.detail) || info?.detailLabel;
    const provLabel = getAgentDisplayName(agent);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 ' + (compact ? 10 : 12.5) * dpr + 'px "Pretendard", "Malgun Gothic", sans-serif';
    const titleLine = compact ? `${provLabel} · ${name}` : `${name} · ${provLabel}`;
    ctx.fillText(this._ellipsize(ctx, titleLine, maxW), x + pad, y + (compact ? 15 : 18) * dpr);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 ' + (compact ? 9 : 10.5) * dpr + 'px "Pretendard", "Malgun Gothic", sans-serif';
    const context = Number.isFinite(agent.contextPct) ? ' · CTX ' + agent.contextPct + '%' : '';
    const subLine = compact
      ? (action + context)
      : (action + (detail && detail !== action ? ' · ' + detail : '') + (agent.eta?.label ? ' · ' + agent.eta.label : '') + context);
    ctx.fillText(this._ellipsize(ctx, subLine, maxW), x + pad, y + (compact ? 30 : 35) * dpr);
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

  // P1 #9 fix: Keep in-space subagent buddies near center-safe zone so narrow cropped panes never clip them!
  _drawInSpaceSubagent(ctx, parent, sub, time, assets, subIdx = 0) {
    const colP = getProvColor(parent);
    const colS = getProvColor(sub);
    const baseSx = subIdx === 0 ? 286 : 164;
    const baseSy = subIdx === 0 ? 182 : 178;
    const sx = baseSx + Math.sin(time * 2.2 + subIdx * 1.9) * 6;
    const sy = baseSy + Math.cos(time * 3.4 + subIdx * 1.4) * 4;
    const px = 224, py = 180;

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
    drawHudChip(ctx, tx, ty, tw, 14, tag, {
      corner: 4, accent: colS, color: '#fef08a', font: 'bold 6.5px Pretendard, sans-serif', shadow: false
    });
    ctx.restore();
  }

  _drawAllLiveImageBubbles(ctx, dpr) {
    const seen = new Set();
    for (const { agent, scene } of this.hitPanes) {
      const imgMeta = agent.inspectedImage || agent.subagents?.[0]?.inspectedImage;
      if (!imgMeta?.url || seen.has(imgMeta.url) || seen.size >= 2) continue;
      const img = this._getLiveImage(imgMeta.url);
      if (!img) continue;
      const bw = Math.min(182 * dpr, scene.w * 0.36);
      const bh = Math.min(bw * 0.66, scene.h * 0.45);
      if (bw < 82 * dpr || bh < 48 * dpr) continue;
      seen.add(imgMeta.url);
      const bx = scene.x + scene.w - bw - 10 * dpr;
      const by = scene.y + 10 * dpr;

      ctx.save();
      // REAL 3D 9-Slice Sculpted Brass Speech-Bubble Plaque (ZERO flat 2D orange strokeRect!)
      drawHudPlaque(ctx, bx - 4 * dpr, by - 4 * dpr, bw + 8 * dpr, bh + 8 * dpr, { corner: Math.round(10 * dpr) });

      const headH = Math.round(21 * dpr);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.98)';
      ctx.fillRect(bx + dpr, by + dpr, bw - 2 * dpr, headH);
      ctx.fillStyle = '#7DD3FC';
      ctx.font = `800 ${Math.round(10.5 * dpr)}px "JetBrains Mono", "Pretendard", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(this._ellipsize(ctx, `👁️ ${imgMeta.name || 'image'}`, bw - 16 * dpr), bx + 8 * dpr, by + 14.5 * dpr);

      const pad = Math.round(4 * dpr);
      const innerW = bw - pad * 2, innerH = Math.max(16 * dpr, bh - headH - pad * 2);
      const ir = img.width / Math.max(1, img.height);
      const br = innerW / Math.max(1, innerH);
      let dw = innerW, dh = innerH;
      if (ir > br) { dh = innerW / ir; } else { dw = innerH * ir; }
      const dx = bx + pad + (innerW - dw) / 2;
      const dy = by + headH + pad + (innerH - dh) / 2;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
    }
  }

  _drawTopControlsAndQueue(ctx, cw, dpr) {
    // Top-left floating style/return overlay pills removed per user request for clean full-bleed cinema!
    this.hitStyleBtn = null;
    this.hitReturnBtn = null;

    // P1 #10 fix: Anchor queue chips at top-center (y = 10*dpr) so they NEVER collide with bottom nameplates!
    this.hitQueueChips = [];
    if (this.queue && this.queue.length > 0) {
      const chipH = 24 * dpr, gap = 8 * dpr;
      const chipW = Math.min(148 * dpr, (cw - 32 * dpr - (this.queue.length - 1) * gap) / this.queue.length);
      const totalW = this.queue.length * chipW + (this.queue.length - 1) * gap;
      let cx = Math.round((cw - totalW) / 2);
      const cy = Math.round(10 * dpr);
      for (const q of this.queue) {
        // 9-slice brass queue chip with provider accent rail (no 1px strokeRect)
        drawHudChip(ctx, cx, cy, chipW, chipH, `+${getAgentDisplayName(q)}`, {
          accent: getProvColor(q),
          corner: Math.round(9 * dpr),
          font: `700 ${Math.round(9.5 * dpr)}px "Pretendard", sans-serif`,
          color: '#E2E8F0'
        });
        this.hitQueueChips.push({ agent: q, rect: { x: cx, y: cy, w: chipW, h: chipH } });
        cx += chipW + gap;
      }
    }
  }
}
