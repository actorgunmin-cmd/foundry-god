// FOUNDRY GOD — 12-Section Agent · Skill · Work-History Identity Master (public/sectionIdentity.js)
// Implements Claude Opus 5.5's SECTION_IDENTITY_SPEC.md:
//  - Distinct identity, resident agents, real skills/MCPs, real work history & bespoke quips for z1..z12
//  - 15-rule priority waterfall automatic agent routing (instant on Error/CTX>=90%, 3s hysteresis otherwise)
//  - Live + canonical work-history aggregator for the Section Inspector Card

export const SECTION_IDENTITY = {
  1: {
    id: 'z1', num: '①', icon: '💻',
    name: '풀스택 개발실 "NEON DEV"',
    shortName: 'NEON DEV',
    tagline: '코드가 실제로 쓰이는 곳. 가장 빠르게 돌아간다',
    accent: '#4F9EFF',
    residents: [
      { key: 'gemini', name: '제미나이 네온', short: '네온', role: '풀스택 빌더', col: '#4F9EFF' }
    ],
    skills: ['claude-code', 'built-in-browser', 'chrome-browser'],
    skillLine: 'claude-code · chrome-browser',
    workHistory: [
      { title: '72×72 초고해상도 리빌드', status: 'done', pct: 100 },
      { title: 'FOUNDRY GOD 실시간 엔진', status: 'live', pct: 92 },
      { title: 'Claude · Codex · Gemini 동시 연동', status: 'done', pct: 100 }
    ],
    quips: [
      '빌드 통과! 다음 PR 올립니다 💻',
      '72×72 픽셀 셰이더 60fps 유지 중! ⚡',
      'node --check 올그린! 에러 0건 ✨'
    ],
    sigProp: { id: 'sig_neon_board', gx: 14, gy: 7 }
  },
  2: {
    id: 'z2', num: '②', icon: '👑',
    name: '총사령부 "COMMAND DECK"',
    shortName: 'COMMAND DECK',
    tagline: '작업을 나누고 위임하는 지휘소',
    accent: '#76B900',
    residents: [
      { key: 'jensen', name: 'CEO 젠슨황', short: '젠슨황', role: '총사령관', col: '#76B900' },
      { key: 'hermes', name: '헤르메스 마린', short: '마린', role: '근위 호위', col: '#3B82F6' }
    ],
    skills: ['delegate_task', 'orchestrator_capabilities'],
    skillLine: 'delegate_task · orchestrator',
    workHistory: [
      { title: 'AI로 해볼 만한 일 찾기', status: 'live', pct: 88 },
      { title: '멀티에이전트 스웜 작업 배분', status: 'live', pct: 95 },
      { title: 'RTX 5090 파운드리 총괄 지휘', status: 'done', pct: 100 }
    ],
    quips: [
      '오푸스는 검수, 네온은 구현! 👑',
      'delegate_task 전군 출격 개시! 💚',
      'RTX 5090 풀가동 & 12구역 지휘 중!'
    ],
    sigProp: { id: 'sig_delegate_board', gx: 36, gy: 7 }
  },
  3: {
    id: 'z3', num: '③', icon: '💎',
    name: '설계·최종검수 코어 "OPUS CORE"',
    shortName: 'OPUS CORE',
    tagline: '모든 산출물이 마지막으로 거치는 판정소',
    accent: '#38BDF8',
    residents: [
      { key: 'claude', name: '클로드 오푸스', short: '오푸스', role: '수석 설계·QA', col: '#E07850' }
    ],
    skills: ['skill-creator', 'Claude Docs', 'docs/pdf'],
    skillLine: 'skill-creator · Claude Docs',
    workHistory: [
      { title: 'SECTION_IDENTITY_SPEC 설계', status: 'done', pct: 100 },
      { title: 'Opus G씬 구름 애니메이션', status: 'done', pct: 100 },
      { title: '72×72 초고해상도 최종 QA PASS', status: 'done', pct: 100 }
    ],
    quips: [
      '설계 확정. 결함 0건. PASS 💎',
      '크리스탈 스캔 중... 픽셀 뭉개짐 0!',
      'NEON_ISO_REBUILD_SPEC 검수 완료 ✓'
    ],
    sigProp: { id: 'sig_opus_stamp', gx: 56, gy: 12 }
  },
  4: {
    id: 'z4', num: '④', icon: '🌿',
    name: '컨텍스트 쿨다운 가든',
    shortName: '쿨다운 가든',
    tagline: '컨텍스트 90%+ 에이전트가 대피해 /compact 하는 곳',
    accent: '#4ADE80',
    residents: [
      { key: 'gemini', name: '과부하 에이전트', short: '과부하', role: 'CTX 90%+ 대피', col: '#4ADE80' }
    ],
    skills: ['import-memory', '/compact', '메모리 정리'],
    skillLine: 'import-memory · /compact',
    workHistory: [
      { title: '긴 VFX 스레드 컨텍스트 요약', status: 'live', pct: 93 },
      { title: '메모리 Export & 캐시 정리', status: 'done', pct: 100 }
    ],
    quips: [
      '컨텍스트 93%... 잠깐 요약 좀 🌿',
      '흡연부스 환풍기 풀가동 /compact! 💨',
      'import-memory로 기억 정리 완료 ✨'
    ],
    sigProp: { id: 'sig_ctx_gauge', gx: 16, gy: 24 }
  },
  5: {
    id: 'z5', num: '⑤', icon: '☕',
    name: '모닝 브리핑 카페',
    shortName: '브리핑 카페',
    tagline: '하루 시작 브리핑과 잡학 Q&A 라운지',
    accent: '#F472B6',
    residents: [
      { key: 'gemini', name: '네온 바리스타', short: '네온', role: '모닝 브리핑', col: '#F472B6' }
    ],
    skills: ['morning', 'deep-research'],
    skillLine: 'morning · deep-research',
    workHistory: [
      { title: '990 PRO SSD 가격이 싼 이유', status: 'done', pct: 100 },
      { title: 'Assess X Post Credibility', status: 'done', pct: 100 },
      { title: '레거시 Claude 로컬 실행 여부', status: 'done', pct: 100 }
    ],
    quips: [
      '오늘의 모닝 브리핑 나왔습니다 ☕',
      '990 PRO SSD 낸드 시황 정리 끝! 📊',
      'deep-research 팩트체크 완료! 🔍'
    ],
    sigProp: { id: 'sig_morning_menu', gx: 26, gy: 24 }
  },
  6: {
    id: 'z6', num: '⑥', icon: '⏳',
    name: '토큰 리셋 룸',
    shortName: '토큰 리셋',
    tagline: 'rate limit · 쿨다운 대기 중 짧은 휴식',
    accent: '#94A3B8',
    residents: [
      { key: 'codex', name: '대기 에이전트', short: '쿨다운', role: '429 재시도 대기', col: '#94A3B8' }
    ],
    skills: ['429 retry', 'agent queue'],
    skillLine: '429 retry · queue cooldown',
    workHistory: [
      { title: 'Rate Limit 60초 백오프 대기', status: 'done', pct: 100 },
      { title: 'SSE 세션 자동 재연결', status: 'live', pct: 100 }
    ],
    quips: [
      '429... 60초만 세수하고 옵니다 ⏳',
      '토큰 버킷 리필 중... 💧',
      '세션 재연결 완료! 바로 복귀!'
    ],
    sigProp: { id: 'sig_cooldown_sign', gx: 51, gy: 26 }
  },
  7: {
    id: 'z7', num: '⑦', icon: '🐉',
    name: '버그 토벌 던전',
    shortName: '버그 던전',
    tagline: '에러 · 실패한 툴콜을 사냥하는 전장',
    accent: '#EF4444',
    residents: [
      { key: 'hermes', name: '헤르메스 마린', short: '마린', role: '에러 소탕 특수부대', col: '#3B82F6' }
    ],
    skills: ['code-review', 'ci_logs', 'computer-use'],
    skillLine: 'code-review · ci_logs',
    workHistory: [
      { title: '런타임 ReferenceError 토벌', status: 'done', pct: 100 },
      { title: 'Identify Both Monitors 진단', status: 'done', pct: 100 },
      { title: '실패 툴콜·스택트레이스 소탕', status: 'live', pct: 78 }
    ],
    quips: [
      '버그 포착! 가우스 소총 사격 개시! 🔫',
      '에러 0건까지 던전 소탕한다! 🐉',
      'ci_logs 분석 완료, 스팀팩 ON! ⚡'
    ],
    sigProp: { id: 'sig_bug_bounty', gx: 56, gy: 42 }
  },
  8: {
    id: 'z8', num: '⑧', icon: '🤖',
    name: '하드웨어 랩 "RTX FORGE"',
    shortName: 'RTX FORGE',
    tagline: '실물 기기 · PC 부품을 해부하는 곳',
    accent: '#F59E0B',
    residents: [
      { key: 'gemini', name: '제미나이 네온', short: '네온(HW)', role: '하드웨어 엔지니어', col: '#F59E0B' }
    ],
    skills: ['deep-research', 'chrome-browser'],
    skillLine: 'deep-research · HW Specs',
    workHistory: [
      { title: '모니터 후면 나사 사이즈 (VESA M4)', status: 'done', pct: 100 },
      { title: '휴대용 모니터 HDMI 케이블 확인', status: 'done', pct: 100 },
      { title: '더뉴모하비 에어컨 고장 수리비용', status: 'done', pct: 100 }
    ],
    quips: [
      'VESA M4×10mm 나사, 규격 확인 완료! 🔧',
      '더뉴모하비 에바포레이터 견적 산출 중 🚙',
      'RTX 5090 메카 부품 용접 진행 중! 🤖'
    ],
    sigProp: { id: 'sig_spec_tags', gx: 15, gy: 41 }
  },
  9: {
    id: 'z9', num: '⑨', icon: '🛏️',
    name: '스레드 여관 (세션 숙소)',
    shortName: '스레드 여관',
    tagline: 'idle 스레드가 잠들고 체크인/아웃하는 곳',
    accent: '#FB923C',
    residents: [
      { key: 'claude', name: '휴식 스레드', short: 'IDLE', role: '세션 체크인 숙소', col: '#FB923C' }
    ],
    skills: ['session_list', 'thread_organize', 'Google Drive'],
    skillLine: 'thread_organize · Drive',
    workHistory: [
      { title: '플레어유 프로젝트 보관', status: 'done', pct: 100 },
      { title: 'workflows 자동화 아카이브', status: 'done', pct: 100 },
      { title: '완료 스레드 체크아웃 정리', status: 'done', pct: 100 }
    ],
    quips: [
      'Zzz... 다음 지시 체크인 대기 🛏️',
      '벽난로 앞에서 플레어유 로그 보관 중 🔥',
      '기지개 쭉~ 새 작업 깨워주세요!'
    ],
    sigProp: { id: 'sig_thread_ledger', gx: 31, gy: 41 }
  },
  10: {
    id: 'z10', num: '⑩', icon: '🎯',
    name: '정밀검수 훈련장',
    shortName: '정밀검수장',
    tagline: '프레임 단위로 노려보는 정밀 사격장',
    accent: '#EAB308',
    residents: [
      { key: 'claude', name: '클로드 페이블', short: '페이블', role: '정밀 픽셀 검수관', col: '#EAB308' }
    ],
    skills: ['TapNow', 'computer-use', '이미지 비교'],
    skillLine: 'TapNow · 2px 픽셀 검수',
    workHistory: [
      { title: 'Fable 신발 정밀 검수 (피드백)', status: 'done', pct: 100 },
      { title: 'Opus AI 국소 패치 (손·신발)', status: 'done', pct: 100 },
      { title: 'Fable 검수: AI 패치 테스트 3컷', status: 'done', pct: 100 }
    ],
    quips: [
      '2px 어긋남 포착! E컷 재패치 요망 🎯',
      '손·신발 경계선 픽셀 단위 조준 중 👟',
      'TapNow 3컷 비교 검수 올클리어! ✓'
    ],
    sigProp: { id: 'sig_shoe_check', gx: 34, gy: 51 }
  },
  11: {
    id: 'z11', num: '⑪', icon: '🚀',
    name: '3D·블렌더 발사장',
    shortName: '3D 발사장',
    tagline: '3D 씬을 빌드해 쏘아 올리는 곳',
    accent: '#10B981',
    residents: [
      { key: 'codex', name: '코덱스 아스트라/솔', short: '아스트라', role: '3D·마이크로씬 설계', col: '#10B981' }
    ],
    skills: ['blender-walk-review', 'Higgsfield MCP', 'GitHub'],
    skillLine: 'blender-walk · 166씬 발사',
    workHistory: [
      { title: 'Astra 166종 마이크로 씬 엔진', status: 'done', pct: 100 },
      { title: 'Scene 11 Bridge Jump Artist', status: 'done', pct: 100 },
      { title: 'blender-walk-review 3D 리깅', status: 'live', pct: 84 }
    ],
    quips: [
      '166종 마이크로 씬 렌더 발사 T-10! 🚀',
      'blender-walk-review 워크사이클 체크 중 🧊',
      'Scene 11 브릿지 점프 궤도 업로드! 🐙'
    ],
    sigProp: { id: 'sig_micro166_counter', gx: 40, gy: 58 }
  },
  12: {
    id: 'z12', num: '⑫', icon: '🎬',
    name: 'VFX 시사실 "SHOHEI SCREEN"',
    shortName: 'SHOHEI SCREEN',
    tagline: '영상 결과물을 상영하고 리뷰하는 극장',
    accent: '#C084FC',
    residents: [
      { key: 'claude', name: '클로드 오푸스', short: '오푸스', role: 'VFX 감독', col: '#E07850' },
      { key: 'claude', name: '클로드 페이블', short: '페이블', role: '컷 리뷰어', col: '#EAB308' }
    ],
    skills: ['Higgsfield MCP', 'pptx', 'Google Drive'],
    skillLine: 'Higgsfield MCP · VFX 시사',
    workHistory: [
      { title: '로토 세 지역 확인 (쇼헤이_1201)', status: 'live', pct: 76 },
      { title: 'Scene 10 Sky Battle Artist', status: 'done', pct: 100 },
      { title: 'Opus G씬 구름 애니메이션', status: 'done', pct: 100 }
    ],
    quips: [
      '로토 3지역 OK! 시사실 영사기 가동 🎬',
      'NOW SHOWING: Scene 10 Sky Battle! 🍿',
      'Higgsfield MCP 광고 컷 렌더링 완료 ✨'
    ],
    sigProp: { id: 'sig_shohei_marquee', gx: 62, gy: 24 }
  }
};

// ── Opus §2: 15-Rule Priority Waterfall Automatic Routing Engine ──
// Returns { roomId, priority, immediate, reason }
export function routeAgentToZone(agent) {
  if (!agent) return { roomId: 1, priority: 15, immediate: false, reason: '기본 구역' };

  const state = String(agent.state || 'idle').toLowerCase();
  const title = String(agent.title || '');
  const project = String(agent.project || '');
  const model = String(agent.model || '');
  const provider = String(agent.provider || 'gemini').toLowerCase();
  const toolName = String(agent.activity?.toolName || agent.activity?.detail || '');
  const action = String(agent.activity?.action || '');
  const ctx = Number(agent.contextPct || 0);
  const ageSec = Number(agent.ageSec || 0);
  const combined = `${title} ${project} ${toolName}`;

  // Priority 1 (IMMEDIATE): Error / Failed / Bug
  if (state === 'error' || state === 'failed' || agent.activity?.isError || /error|failed|exception|crash/i.test(action)) {
    return { roomId: 7, priority: 1, immediate: true, reason: '에러 발생 → 버그 던전 긴급 출동' };
  }
  // Priority 2 (IMMEDIATE): Context >= 90% overload -> Cooldown Garden (unless actively delegating/VFX live!)
  if (ctx >= 90 && !agent.isBusy) {
    return { roomId: 4, priority: 2, immediate: true, reason: `컨텍스트 ${ctx}% 과부하 → 쿨다운 가든` };
  }
  // Priority 3: Rate limit / retry wait
  if (state === 'rate_limited' || state === 'waiting_retry' || /429|rate.?limit|retry/i.test(combined)) {
    return { roomId: 6, priority: 3, immediate: false, reason: '429 쿨다운 대기 → 토큰 리셋 룸' };
  }
  // Priority 4: Delegation / Orchestrator
  if (state === 'delegating' || /delegate_task|orchestrator_capabilities|spawn_agent|create_threads|협업/i.test(combined)) {
    return { roomId: 2, priority: 4, immediate: false, reason: '멀티에이전트 위임 → 총사령부' };
  }
  // Priority 5: Morning Briefing
  if (/브리핑|morning/i.test(combined)) {
    return { roomId: 5, priority: 5, immediate: false, reason: 'morning 스킬 → 모닝 브리핑 카페' };
  }
  // Priority 6: Context / Memory / Compact (or CTX >= 90 while busy-pausing)
  if (/import-memory|memory|compact|메모리|압축/i.test(combined)) {
    return { roomId: 4, priority: 6, immediate: false, reason: 'import-memory → 컨텍스트 쿨다운 가든' };
  }
  // Priority 7: 3D / Blender / Astra 166 Micro-scenes / Codex
  if (/blender-walk-review|blender|astra|마이크로\s*씬|bridge jump|3d/i.test(combined)) {
    return { roomId: 11, priority: 7, immediate: false, reason: '3D·블렌더/마이크로씬 → 3D 발사장' };
  }
  // Priority 8: Precision Review / Fable / Hand-Shoe Patch / TapNow
  if (/검수|패치|신발|손|fable|tapnow|screenshot/i.test(combined)) {
    return { roomId: 10, priority: 8, immediate: false, reason: '정밀 검수·패치 → 정밀검수 훈련장' };
  }
  // Priority 9: VFX / Roto / Shohei / Scene / Cloud / Higgsfield
  if (/scene|로토|vfx|쇼헤이|구름|higgsfield|힉스필드/i.test(combined)) {
    return { roomId: 12, priority: 9, immediate: false, reason: 'VFX·Higgsfield → SHOHEI SCREEN' };
  }
  // Priority 10: Hardware / Monitor / SSD / Screw / HDMI / Mohave AC / RTX
  if (/모니터|monitor|ssd|나사|hdmi|에어컨|모하비|gpu|rtx/i.test(combined)) {
    return { roomId: 8, priority: 10, immediate: false, reason: '하드웨어 분석 → RTX FORGE' };
  }
  // Priority 11: Deep Research / Q&A / Credibility / Local Run
  if (/deep-research|이유|credibility|여부|지원|\?$/i.test(combined)) {
    return { roomId: 5, priority: 11, immediate: false, reason: 'deep-research Q&A → 모닝 브리핑 카페' };
  }
  // Priority 12: Opus Core / Spec / Skill-Creator / Docs / PDF
  if (/skill-creator|claude docs|spec|설계|docs|pdf/i.test(combined) || (/opus/i.test(model) && agent.isBusy)) {
    return { roomId: 3, priority: 12, immediate: false, reason: '설계·최종검수 → OPUS CORE' };
  }
  // Priority 13: Idle > 10 minutes -> Thread Inn
  if (state === 'idle' && ageSec > 600) {
    return { roomId: 9, priority: 13, immediate: false, reason: '장기 idle 스레드 → 스레드 여관' };
  }
  // Priority 14: Coding / Terminal / File Edit / Read
  if (action === 'coding' || action === 'terminal' || /edit|write|bash|powershell|read|grep|코드|터미널/i.test(`${action} ${toolName}`)) {
    return { roomId: 1, priority: 14, immediate: false, reason: '코드·터미널 구현 → NEON DEV' };
  }
  // Priority 15: Agent Home Zone Fallback
  if (provider === 'hermes') return { roomId: 7, priority: 15, immediate: false, reason: '홈 구역 (버그 던전)' };
  if (provider === 'codex') return { roomId: 11, priority: 15, immediate: false, reason: '홈 구역 (3D 발사장)' };
  if (provider === 'claude') return { roomId: /fable/i.test(model) ? 10 : 3, priority: 15, immediate: false, reason: '홈 구역 (OPUS CORE)' };
  return { roomId: 1, priority: 15, immediate: false, reason: '홈 구역 (NEON DEV)' };
}

// Merge live agent sessions assigned to this zone with its canonical real work history
export function buildZoneInspectorData(roomId, allAgents = [], actorRoomMap = null) {
  const sec = SECTION_IDENTITY[roomId];
  if (!sec) return null;

  const insideAgents = [];
  for (const a of allAgents) {
    const assignedRoom = actorRoomMap?.get(a.id) ?? routeAgentToZone(a).roomId;
    if (assignedRoom === roomId) {
      insideAgents.push(a);
    }
  }

  // Merge live routed threads (top 5) + canonical history (deduped by title)
  const seen = new Set();
  const mergedHistory = [];
  for (const a of insideAgents.slice(0, 5)) {
    const key = String(a.title || '').trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    mergedHistory.push({
      title: key,
      status: a.isBusy ? 'live' : 'done',
      pct: a.isBusy ? Math.min(96, Math.max(24, a.contextPct || 65)) : 100,
      liveAgent: a
    });
  }
  for (const item of sec.workHistory) {
    if (seen.has(item.title)) continue;
    seen.add(item.title);
    mergedHistory.push({ ...item, liveAgent: null });
  }

  // Determine live status per resident role
  const residentChips = sec.residents.map((res) => {
    const match = insideAgents.find((a) => a.provider === res.key && a.isBusy)
      || insideAgents.find((a) => a.provider === res.key)
      || (res.key === 'jensen' && roomId === 2 ? { isBusy: true } : null);
    return {
      ...res,
      online: Boolean(match),
      busy: Boolean(match?.isBusy)
    };
  });

  return {
    roomId,
    ...sec,
    residentChips,
    insideAgents,
    activeCount: insideAgents.filter((a) => a.isBusy).length,
    mergedHistory: mergedHistory.slice(0, 6)
  };
}
