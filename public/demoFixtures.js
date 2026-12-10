// ════════════════════════════════════════════════════════════════════════
// Ad-safe DEMO FIXTURES — `?demo=<scenario>` (see docs/design-tokens.md §Demo)
//
// Guarantees: no local paths, no session slugs, no real people / user names,
// no third-party characters or trademarks in titles. Deterministic per tick,
// so a 60 fps capture of the same scenario is frame-identical run to run.
//
// Scenarios (hero shots for the 1080×1440 ad):
//   idle     — 0 busy agents → archipelago panorama
//   one      — 1 busy agent → full-screen world
//   two      — 2 busy agents → 2-split
//   three    — 3 busy agents → 3-split (1 large + 2 small)
//   ramp     — 0→1→2→3 busy over 4 ticks, then back (split wipe montage)
//   contrast — 🔥 working vs ❄️ idle cards side by side
//   clear    — one agent finishing → MISSION CLEAR
// ════════════════════════════════════════════════════════════════════════

export const DEMO_SCENARIOS = ['idle', 'one', 'two', 'three', 'ramp', 'contrast', 'clear'];

const ROSTER = [
  { id: 'fx-claude-api',  provider: 'claude', model: 'Claude Opus',  title: '결제 API 리팩터링',      project: 'Studio Alpha', mission: 'python_forge', phase: 'coding',
    activity: { action: 'coding',   icon: '⌨️', label: '코드 작성 중',    detail: 'checkout.ts · 3개 함수 분리' } },
  { id: 'fx-codex-build', provider: 'codex',  model: 'Codex',        title: '모바일 빌드 & 배포',     project: 'Studio Alpha', mission: 'github',       phase: 'ship_deploy',
    activity: { action: 'terminal', icon: '🚀', label: '배포 파이프라인',  detail: 'CI 12/12 통과 · 릴리스 태그' } },
  { id: 'fx-gemini-3d',   provider: 'gemini', model: 'Gemini',       title: '랜딩 페이지 3D 히어로',   project: 'Studio Beta',  mission: 'skill_3d',     phase: 'tool_call',
    activity: { action: 'tool',     icon: '🧊', label: '3D 도구 호출',     detail: '메쉬 생성 · 조명 베이크' } },
  { id: 'fx-claude-docs', provider: 'claude', model: 'Claude Sonnet', title: '디자인 토큰 문서화',      project: 'Studio Beta',  mission: 'magic_academy', phase: 'thinking',
    activity: { action: 'thinking', icon: '💭', label: '설계 검토 중',     detail: '토큰 표 · 컴포넌트 예시' } },
  { id: 'fx-codex-test',  provider: 'codex',  model: 'Codex',        title: '결제 테스트 디버깅',      project: 'Studio Alpha', mission: 'bug_arena',    phase: 'debug_combat',
    activity: { action: 'terminal', icon: '🐞', label: '실패 테스트 추적', detail: '47개 중 2개 실패 → 수정' } },
  { id: 'fx-gemini-search', provider: 'gemini', model: 'Gemini',     title: '경쟁 제품 리서치',        project: 'Studio Gamma', mission: 'space',        phase: 'search',
    activity: { action: 'search',   icon: '🔎', label: '웹 검색 중',       detail: '레퍼런스 12건 수집' } }
];

const busyCountFor = (scenario, tick) => {
  switch (scenario) {
    case 'idle': return 0;
    case 'one': case 'clear': return 1;
    case 'two': return 2;
    case 'three': case 'contrast': return 3;
    case 'ramp': return [0, 1, 2, 3, 3, 2, 1, 0][tick % 8];
    default: return 2;
  }
};

export function buildFixtureState(tick = 0, scenario = 'two', weatherLabelOf = () => '쾌청') {
  const nowIso = new Date().toISOString();
  const nBusy = busyCountFor(scenario, tick);
  const agents = ROSTER.map((r, i) => {
    const busy = i < nBusy;
    const finishing = scenario === 'clear' && i === 0 && tick % 3 === 2;
    const busyNow = busy && !finishing;
    return {
      ...r,
      activity: busyNow ? r.activity : { action: 'idle', icon: '☕', label: finishing ? '작업 완료' : '대기 중', detail: finishing ? '모든 테스트 통과' : '다음 지시 대기' },
      state: finishing ? 'celebrating' : busyNow ? (r.phase === 'debug_combat' ? 'error' : 'working') : 'ready',
      phase: busyNow ? r.phase : 'idle',
      isBusy: busyNow,
      isSubagent: false,
      parentThreadId: null,
      contextPct: busyNow ? 42 + ((i * 17) % 40) : 18 + i * 3,
      contextStage: busyNow ? 'heavy' : 'warm',
      liveStepId: busyNow ? `fx-step-${i}-${Math.floor(tick / 2)}` : null,
      microSceneHint: r.title,
      updatedAt: nowIso,
      ageSec: busyNow ? 1 : 60 + i * 30
    };
  });
  const subagents = (scenario === 'three' || scenario === 'contrast') ? [{
    id: 'fx-sub-1', provider: 'claude', model: 'Claude Haiku', title: '테스트 픽스처 생성', project: 'Studio Alpha',
    state: 'working', phase: 'coding', isBusy: true, isSubagent: true, parentThreadId: 'fx-claude-api',
    contextPct: 38, contextStage: 'warm', mission: 'python_forge',
    activity: { action: 'coding', icon: '🧪', label: '픽스처 작성', detail: 'fixtures/checkout.json' },
    updatedAt: nowIso, ageSec: 1
  }] : [];
  if (scenario === 'contrast') {
    const titles = ['결제 오류 재현', '회귀 테스트 검토', '배포 로그 점검', '문서 예제 확인'];
    const providers = ['codex', 'gemini', 'claude', 'codex'];
    subagents.push(...titles.map((title, i) => ({
      ...subagents[0], id: 'fx-sub-' + (i + 2), title, provider: providers[i],
      model: ['Codex', 'Gemini', 'Claude Code', 'Codex'][i],
      isBusy: i < 2, state: i < 2 ? 'working' : 'ready', contextPct: null,
      activity: { label: i < 2 ? '검토 중' : '완료', detail: title }
    })));
  }
  const feed = agents.filter((a) => a.isBusy).map((a, i) => ({
    id: `fx-feed-${i}`, provider: a.provider, threadTitle: a.title, icon: a.activity.icon, label: a.activity.label, detail: a.activity.detail, updatedAt: nowIso
  }));
  const working = [...agents, ...subagents].filter((a) => a.isBusy).length;
  return {
    ok: true, demo: true, timestamp: nowIso, agents, subagents, feed,
    worldStatus: { weather: 'sunny', weatherLabel: weatherLabelOf('sunny'), alertReason: '', roofIntegrity: 100, tokenBurnRate: 40 + working * 8, floodTarget: 0, maxCtx: 70 },
    summary: { totalThreads: 24, todayRuns: 18 + tick, working, waiting: 0, ready: agents.length + subagents.length - working, activeSubagents: subagents.filter((a) => a.isBusy).length }
  };
}
