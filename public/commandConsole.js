// FOUNDRY GOD — COMMAND DECK (in-world multi-agent LLM console)
//
// ⚠ DEMO MODE ONLY. Nothing in this file calls a real LLM or any network API.
// When the user types an instruction, a scripted relay (Claude → Codex → Gemini)
// plays back canned responses and drives the rest of the app: characters react,
// worlds switch, the first-person POV monitor shows the current tool step, a
// subagent is dispatched, and each tool subtype (search / edit / install / build /
// test / image / git) gets its own staging.
//
// The scripted agents are merged on top of whatever state the app is showing
// (live logs or fixtures) via decorate(); they are tagged `isConsoleDemo` and the
// project is labelled "DEMO", so the real live data is never altered or hidden.

const LOGO = {
  claude: '/assets/ui/logo-claude-3d.png',
  codex: '/assets/ui/logo-codex-3d.png',
  gemini: '/assets/ui/logo-gemini-3d.png'
};
const KO = { claude: '클로드', codex: '코덱스', gemini: '제미나이' };
// In-game crew names (the HQ already labels them this way) — no product/model names on screen.
const MODEL = { claude: '클로드', codex: '코덱스', gemini: '제미나이' };

// Tool subtypes → icon, label, world staging, engine phase/action.
export const STEP_KINDS = {
  search:  { icon: '🔍', label: '검색',      world: 'first_person', phase: 'search',       action: 'search' },
  edit:    { icon: '✏️', label: '편집',      world: 'first_person', phase: 'coding',       action: 'coding' },
  install: { icon: '📦', label: '설치',      world: 'tool_armory',  phase: 'tool_call',    action: 'tool' },
  build:   { icon: '🛠️', label: '빌드',      world: 'robot_factory', phase: 'tool_call',   action: 'terminal' },
  test:    { icon: '🧪', label: '테스트',    world: 'bug_arena',    phase: 'debug_combat', action: 'terminal' },
  image:   { icon: '🖼️', label: '이미지 보기', world: 'first_person', phase: 'search',      action: 'read' },
  git:     { icon: '🐙', label: 'git',       world: 'github',       phase: 'ship_deploy',  action: 'terminal' },
  dispatch:{ icon: '🛰️', label: '서브 파견', world: 'hq', phase: 'thinking',     action: 'delegating' }
};

const DEMO_IMAGE = '/assets/arch-sky-poster.jpg';
const STEP_MS = 2600;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function clock(ts = Date.now()) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function short(s, n) {
  const t = String(s || '').trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

// Scripted relay — the canned "responses". Topic text is woven into the lines.
function buildScript(prompt) {
  const topic = short(prompt, 22);
  return [
    { who: 'claude', say: `좋아요. "${topic}" 작업을 계획하고 관련 코드를 먼저 찾겠습니다.` },
    { who: 'claude', kind: 'search', label: '관련 코드 검색', detail: 'rg "applyState|syncState"', out: '일치 14건 · 파일 4개' },
    { who: 'claude', kind: 'edit', label: '렌더 로직 편집', detail: '렌더 모듈  +38 −6', out: '변경 2곳 적용' },
    { who: 'claude', kind: 'dispatch', label: '테스트 1명', detail: '테스트 픽스처 작성 담당', out: '서브 1명 합류', sub: { title: '테스트 픽스처 작성', detail: '테스트 픽스처 1개 · 시나리오 4종' } },
    { who: 'claude', say: '설계와 편집은 끝났습니다. 빌드·테스트는 코덱스에게 넘깁니다.', handoff: 'codex' },
    { who: 'codex', kind: 'install', label: '의존성 설치', detail: 'npm install --no-audit', out: '패키지 3개 추가 · 1.9s' },
    { who: 'codex', kind: 'build', label: '프로덕션 빌드', detail: 'npm run build', out: '번들 412 KB · 2.4s' },
    { who: 'codex', kind: 'test', label: '테스트 실행', detail: 'npm test -- --reporter dot', out: '48개 통과 · 0개 실패' },
    { who: 'codex', say: '빌드와 테스트 모두 통과했어요. 화면 검수와 배포는 제미나이 차례입니다.', handoff: 'gemini' },
    { who: 'gemini', kind: 'image', label: '캡처 이미지 검수', detail: '광고 컷 1080×1440', out: '겹침 0 · 잘림 0' },
    { who: 'gemini', kind: 'git', label: '커밋 & 푸시', detail: 'git push origin main', out: 'main ← 3 commits' },
    { who: 'gemini', say: `"${topic}" 완료. 세 에이전트 릴레이로 검색→편집→빌드→테스트→검수→배포까지 마쳤습니다.`, done: true }
  ];
}

const SEED_THREADS = [
  {
    id: 'seed-light', title: '본사 조명 리라이팅', who: 'claude', status: 'done', ago: '12분 전',
    log: [
      { role: 'user', text: '본사 조명을 작업 중인 방 중심으로 더 밝게 해줘' },
      { role: 'agent', who: 'claude', text: '작업 중인 방에 스포트라이트를 넣고 유휴 방은 45% 낮췄습니다.', steps: [['search', '조명 코드 검색', '일치 6건'], ['edit', 'drawLighting 편집', '+22 −4']] }
    ]
  },
  {
    id: 'seed-tray', title: '모바일 트레이 정렬', who: 'codex', status: 'done', ago: '38분 전',
    log: [
      { role: 'user', text: '390px에서 월드 칩이 두 줄로 깔끔하게 나오게 해줘' },
      { role: 'agent', who: 'codex', text: '2열 그리드로 바꾸고 터치 영역을 46px로 맞췄어요.', steps: [['edit', 'styles.css 편집', '+14 −9'], ['test', '터치 타깃 측정', '10/10 통과']] }
    ]
  },
  {
    id: 'seed-ad', title: '3:4 광고 컷 렌더', who: 'gemini', status: 'done', ago: '1시간 전',
    log: [
      { role: 'user', text: '1080×1440 광고 컷을 렌더하고 검수해줘' },
      { role: 'agent', who: 'gemini', text: '12컷을 렌더해 검수했고 잘림 없이 통과했습니다.', steps: [['build', '프레임 렌더', '12컷'], ['image', '컷 검수', '잘림 0']] }
    ]
  }
];

const SUGGESTIONS = [
  '본사 대시보드에 실시간 GPU 그래프 추가해줘',
  '버그 투기장 충돌 판정 고쳐줘',
  '3:4 광고용 하이라이트 컷 만들어줘'
];

export function createCommandConsole({ engine, setWorldUI, getPortraitUrl, reapply, setTicker, audio }) {
  const root = document.getElementById('cmd-deck');
  const openBtn = document.getElementById('btn-open-command');
  if (!root) return null;

  const st = {
    open: false,
    threads: SEED_THREADS.map((t) => ({ ...t })),
    activeThread: 'seed-light',
    run: null // { id, prompt, script, idx, timer, msgs, agents:{}, sub, prevCamera }
  };

  root.innerHTML = `
    <div class="cdeck-shell" role="dialog" aria-label="LLM 지휘실 (데모)">
      <header class="cdeck-head">
        <div class="cdeck-title">
          <span class="cdeck-title-main">LLM 지휘실</span>
          <span class="cdeck-demo" title="실제 LLM을 호출하지 않는 스크립트 연출입니다">DEMO · 스크립트 연출</span>
        </div>
        <button type="button" class="cdeck-close" id="cdeck-close" aria-label="지휘실 닫기">✕</button>
      </header>
      <div class="cdeck-relay" id="cdeck-relay"></div>
      <div class="cdeck-body">
        <nav class="cdeck-threads" id="cdeck-threads" aria-label="스레드"></nav>
        <section class="cdeck-chat">
          <div class="cdeck-feed" id="cdeck-feed"></div>
          <div class="cdeck-suggest" id="cdeck-suggest"></div>
          <form class="cdeck-composer" id="cdeck-form" autocomplete="off">
            <div class="cdeck-route" aria-label="릴레이 순서">
              <img src="${LOGO.claude}" alt="Claude" /><span>›</span><img src="${LOGO.codex}" alt="Codex" /><span>›</span><img src="${LOGO.gemini}" alt="Gemini" />
            </div>
            <input class="cdeck-input" id="cdeck-input" type="text" maxlength="120" placeholder="세 에이전트에게 지시를 입력하세요" />
            <button class="cdeck-send" id="cdeck-send" type="submit">지시</button>
          </form>
        </section>
      </div>
    </div>`;

  const $ = (id) => root.querySelector('#' + id);
  const els = {
    relay: $('cdeck-relay'), threads: $('cdeck-threads'), feed: $('cdeck-feed'),
    suggest: $('cdeck-suggest'), form: $('cdeck-form'), input: $('cdeck-input'), send: $('cdeck-send'), close: $('cdeck-close')
  };

  // Pixel portraits come from the character sheets; until they load we show the 3D logo and re-render once.
  let portraitRetry = null, portraitTries = 0;
  const portrait = (who, id) => {
    let url = '';
    try { url = getPortraitUrl?.(who, id) || ''; } catch { url = ''; }
    if (!url && !portraitRetry && portraitTries++ < 40) portraitRetry = setTimeout(() => { portraitRetry = null; renderAll(); }, 750);
    return url || LOGO[who];
  };

  // ── Rendering ────────────────────────────────────────────────────────────
  function renderRelay() {
    const run = st.run;
    const cur = run ? run.script[Math.min(run.idx, run.script.length - 1)] : null;
    const order = ['claude', 'codex', 'gemini'];
    const doneSet = new Set();
    if (run) {
      for (let i = 0; i < Math.min(run.idx, run.script.length); i++) if (run.script[i].handoff || run.script[i].done) doneSet.add(run.script[i].who);
      if (run.finished) order.forEach((w) => doneSet.add(w));
    }
    const html = order.map((who, i) => {
      const active = run && !run.finished && cur?.who === who;
      const done = doneSet.has(who);
      const kindMeta = active && cur.kind ? STEP_KINDS[cur.kind] : null;
      const status = active ? (kindMeta ? `${kindMeta.icon} ${kindMeta.label}` : '💬 응답 중') : done ? '✓ 완료' : run ? '대기' : '준비';
      return `
        <div class="relay-node ${who} ${active ? 'active' : ''} ${done ? 'done' : ''}">
          <div class="relay-token"><img class="relay-face" src="${portrait(who, 'deck-' + who)}" alt="" /><img class="relay-logo" src="${LOGO[who]}" alt="" /></div>
          <div class="relay-meta"><b>${KO[who]}</b><span>${status}</span></div>
        </div>${i < 2 ? `<div class="relay-baton ${done ? 'lit' : ''} ${active ? 'charging' : ''}"><i></i></div>` : ''}`;
    }).join('');
    const prog = run ? Math.round((Math.min(run.idx, run.script.length) / run.script.length) * 100) : 0;
    els.relay.innerHTML = `<div class="relay-track">${html}</div><div class="relay-progress"><i style="width:${prog}%"></i></div>`;
  }

  function renderThreads() {
    els.threads.innerHTML = `
      <button type="button" class="thread-new" data-thread="new">＋ 새 지시</button>
      ${st.threads.map((t) => `
        <button type="button" class="thread-item ${t.id === st.activeThread ? 'active' : ''} ${t.status}" data-thread="${esc(t.id)}">
          <img src="${LOGO[t.who]}" alt="" />
          <span class="thread-text"><b>${esc(t.title)}</b><small>${t.status === 'running' ? '● 진행 중' : esc(t.ago || '방금')}</small></span>
        </button>`).join('')}`;
  }

  function stepRow(kind, label, out, state = 'done') {
    const k = STEP_KINDS[kind] || STEP_KINDS.edit;
    return `<div class="step-row k-${kind} ${state}">
      <span class="step-ic">${k.icon}</span>
      <span class="step-label"><b>${esc(k.label)}</b> ${esc(label)}</span>
      <span class="step-out">${state === 'running' ? '<i class="step-spin"></i>' : esc(out || '')}</span>
    </div>`;
  }

  function renderFeed() {
    const t = st.threads.find((x) => x.id === st.activeThread);
    let html = '';
    if (st.run && st.activeThread === st.run.threadId) {
      html = st.run.msgs.map(renderMsg).join('');
    } else if (t) {
      html = t.log.map((m) => renderMsg({
        role: m.role, who: m.who, from: m.from, to: m.to, text: m.text, time: m.time || '',
        steps: (m.steps || []).map((x) => (Array.isArray(x) ? { kind: x[0], label: x[1], out: x[2], state: 'done' } : x))
      })).join('');
    }
    els.feed.innerHTML = html || '<div class="cdeck-empty">아래에 지시를 입력하면 클로드 → 코덱스 → 제미나이 순서로 이어서 작업하는 데모가 재생됩니다.</div>';
    els.feed.scrollTop = els.feed.scrollHeight;
    els.suggest.innerHTML = st.run && !st.run.finished ? '' : SUGGESTIONS.map((s) => `<button type="button" class="sug-chip" data-sug="${esc(s)}">${esc(s)}</button>`).join('');
    els.send.disabled = Boolean(st.run && !st.run.finished);
    els.input.disabled = Boolean(st.run && !st.run.finished);
  }

  function renderMsg(m) {
    if (m.role === 'user') {
      return `<div class="msg user"><div class="msg-bubble">${esc(m.text)}</div>${m.time ? `<span class="msg-time">${m.time}</span>` : ''}</div>`;
    }
    if (m.role === 'baton') {
      return `<div class="msg baton"><img src="${LOGO[m.from]}" alt="" /><span>${KO[m.from]}</span><i class="baton-arrow"></i><img src="${LOGO[m.to]}" alt="" /><span>${KO[m.to]}</span><em>바통 패스</em></div>`;
    }
    const steps = (m.steps || []).map((s) => {
      let row = stepRow(s.kind, s.label, s.out, s.state);
      if (s.sub) {
        row += `<div class="sub-card ${s.state}"><img src="${portrait('claude', 'deck-sub')}" alt="" /><span><b>서브 · ${esc(s.sub.title)}</b><small>${esc(s.sub.detail)}</small></span><em>${s.state === 'running' ? '파견 중' : '합류'}</em></div>`;
      }
      return row;
    }).join('');
    return `<div class="msg agent ${m.who}">
      <div class="msg-avatar"><img src="${portrait(m.who, 'deck-' + m.who)}" alt="" /></div>
      <div class="msg-main">
        <div class="msg-head"><img src="${LOGO[m.who]}" alt="" /><b>${MODEL[m.who]}</b>${m.time ? `<span class="msg-time">${m.time}</span>` : ''}</div>
        ${m.text ? `<div class="msg-text">${esc(m.text)}</div>` : ''}
        ${steps ? `<div class="step-list">${steps}</div>` : ''}
      </div>
    </div>`;
  }

  function renderAll() { renderRelay(); renderThreads(); renderFeed(); }

  // ── Demo agents merged on top of live/fixture state ──────────────────────
  function demoAgentsFor(run) {
    const nowIso = new Date().toISOString();
    const cur = run.script[Math.min(run.idx, run.script.length - 1)];
    const list = [];
    for (const who of ['claude', 'codex', 'gemini']) {
      const a = run.agents[who];
      const active = !run.finished && cur.who === who;
      const kind = active ? cur.kind : null;
      const meta = kind ? STEP_KINDS[kind] : null;
      const doneEarlier = a.done;
      const celebrating = run.finished && Date.now() - run.finishedAt < 6000;
      list.push({
        id: `demo-deck-${who}`,
        title: `[DEMO] ${short(run.prompt, 24)}`,
        project: 'DEMO · LLM 지휘실',
        projectId: 'demo-command-deck',
        provider: who,
        model: MODEL[who],
        isConsoleDemo: true,
        isSubagent: false,
        isBusy: active,
        state: celebrating ? 'celebrating' : active ? (kind === 'dispatch' ? 'delegating' : 'working') : 'ready',
        phase: meta ? meta.phase : active ? 'thinking' : 'idle',
        mission: meta ? (meta.world === 'first_person' || meta.world === 'hq' ? 'first_person' : meta.world) : 'hq',
        contextPct: Math.min(88, 22 + run.idx * 5),
        contextStage: run.idx > 7 ? 'heavy' : 'warm',
        activity: active
          ? { action: meta ? meta.action : 'thinking', kind: kind || null, icon: meta ? meta.icon : '💬', label: meta ? `${meta.label} · ${cur.label}` : '응답 작성 중', detail: cur.detail || short(run.prompt, 40) }
          : { action: 'idle', icon: doneEarlier ? '✓' : '⏳', label: doneEarlier ? '내 차례 완료' : '바통 대기', detail: '' },
        inspectedImage: active && kind === 'image' ? { url: DEMO_IMAGE, name: 'commercial-3x4.png' } : undefined,
        updatedAt: nowIso,
        ageSec: active ? 1 : 20
      });
    }
    const subs = [];
    if (run.sub && !run.finished) {
      subs.push({
        id: 'demo-deck-sub', title: `[DEMO] ${run.sub.title}`, project: 'DEMO · LLM 지휘실', projectId: 'demo-command-deck',
        provider: 'claude', model: '클로드 서브', isConsoleDemo: true, isSubagent: true, parentThreadId: 'demo-deck-claude',
        isBusy: true, state: 'working', phase: 'coding', mission: 'first_person', contextPct: 31, contextStage: 'warm',
        activity: { action: 'coding', kind: 'edit', icon: '✏️', label: '편집 · 픽스처 작성', detail: run.sub.detail },
        updatedAt: nowIso, ageSec: 1
      });
    }
    return { list, subs };
  }

  function decorate(state) {
    if (!state || !st.run) return state;
    const { list, subs } = demoAgentsFor(st.run);
    const cur = st.run.script[Math.min(st.run.idx, st.run.script.length - 1)];
    const meta = cur.kind ? STEP_KINDS[cur.kind] : null;
    const feedItem = !st.run.finished && meta ? [{
      id: `demo-feed-${st.run.idx}`, provider: cur.who, threadTitle: '[DEMO] LLM 지휘실', icon: meta.icon,
      label: `${meta.label} · ${cur.label}`, detail: cur.detail, updatedAt: new Date().toISOString()
    }] : [];
    return {
      ...state,
      agents: [...list, ...(state.agents || [])],
      subagents: [...subs, ...(state.subagents || [])],
      feed: [...feedItem, ...(state.feed || [])]
    };
  }

  // ── Stage reactions ──────────────────────────────────────────────────────
  function actorPos(id) {
    const a = engine?.actors?.get?.(id);
    return a ? { x: a.x + 8, y: a.y - 24 } : null;
  }
  function popup(id, text, color) {
    const p = actorPos(id);
    if (p && engine?.vfx?.popup) engine.vfx.popup(p.x, p.y, text, color, 1, id);
  }
  function cueWorld(world) {
    if (!world) return;
    try { setWorldUI(world); } catch (e) { console.warn('[command deck] world cue failed', e); }
  }

  function playStep() {
    const run = st.run;
    if (!run) return;
    const step = run.script[run.idx];
    const time = clock();
    const last = run.msgs[run.msgs.length - 1];
    const agentMsg = last && last.role === 'agent' && last.who === step.who ? last : null;

    if (step.kind) {
      const meta = STEP_KINDS[step.kind];
      const target = agentMsg || (run.msgs.push({ role: 'agent', who: step.who, text: '', time, steps: [] }), run.msgs[run.msgs.length - 1]);
      target.steps.forEach((s) => { s.state = 'done'; });
      target.steps.push({ kind: step.kind, label: step.label, out: step.out, state: 'running', sub: step.sub || null });
      if (step.sub) run.sub = step.sub;
      engine?.selectActor?.(`demo-deck-${step.who}`);
      cueWorld(meta.world);
      setTicker?.(`🎬 [DEMO] ${KO[step.who]} · ${meta.icon} ${meta.label} — ${step.detail}`);
    } else {
      if (agentMsg) agentMsg.steps.forEach((s) => { s.state = 'done'; });
      run.msgs.push({ role: 'agent', who: step.who, text: step.say, time, steps: [] });
      engine?.selectActor?.(`demo-deck-${step.who}`);
      if (!step.handoff && !step.done) cueWorld('hq');
    }

    reapply?.();

    // Character reactions need the actors to exist → run after the state was applied.
    requestAnimationFrame(() => {
      if (step.kind === 'dispatch') {
        popup('demo-deck-claude', '🛰️ 서브 파견!', '#FDBA74');
        audio?.playNamed?.('magic');
      } else if (step.kind) {
        popup(`demo-deck-${step.who}`, `${STEP_KINDS[step.kind].icon} ${STEP_KINDS[step.kind].label}`, '#FDE68A');
      }
      if (step.handoff) {
        run.agents[step.who].done = true;
        run.msgs.push({ role: 'baton', from: step.who, to: step.handoff });
        cueWorld('hq');
        engine?.triggerBatonPass?.(step.who, step.handoff, `demo-deck-${step.who}`, `demo-deck-${step.handoff}`);
        audio?.playNamed?.('portal');
        renderAll();
      }
    });

    renderAll();
    run.idx++;
    if (run.idx >= run.script.length) {
      run.timer = setTimeout(finishRun, STEP_MS);
    } else {
      run.timer = setTimeout(playStep, step.handoff ? STEP_MS + 600 : STEP_MS);
    }
  }

  function finishRun() {
    const run = st.run;
    if (!run) return;
    run.msgs.forEach((m) => (m.steps || []).forEach((s) => { s.state = 'done'; }));
    run.finished = true;
    run.finishedAt = Date.now();
    run.sub = null;
    Object.values(run.agents).forEach((a) => { a.done = true; });
    const th = st.threads.find((t) => t.id === run.threadId);
    if (th) { th.status = 'done'; th.ago = '방금'; th.log = run.msgs.map((m) => m); }
    cueWorld('hq');
    audio?.playNamed?.('jackpot');
    setTicker?.(`✨ [DEMO] 릴레이 완료 — ${short(run.prompt, 30)}`);
    reapply?.();
    renderAll();
    // Let the celebration play, then hand the stage back to whatever was running before.
    run.timer = setTimeout(() => {
      if (st.run !== run) return;
      engine?.selectActor?.(null);
      const prev = run.prevCamera;
      st.run = null;
      cueWorld(prev === 'auto' ? 'auto' : prev || 'hq');
      reapply?.();
      renderAll();
    }, 7000);
  }

  function startRun(promptText) {
    const prompt = String(promptText || '').trim().slice(0, 120);
    if (!prompt) return;
    if (st.run && !st.run.finished) return;
    if (st.run) clearTimeout(st.run.timer);
    const threadId = `run-${Date.now()}`;
    st.threads.unshift({ id: threadId, title: short(prompt, 18), who: 'claude', status: 'running', ago: '방금', log: [] });
    st.threads = st.threads.slice(0, 6);
    st.activeThread = threadId;
    st.run = {
      id: threadId, threadId, prompt, script: buildScript(prompt), idx: 0, timer: null, finished: false,
      msgs: [{ role: 'user', text: prompt, time: clock() }],
      agents: { claude: { done: false }, codex: { done: false }, gemini: { done: false } },
      sub: null,
      prevCamera: engine?.cameraMode || 'auto'
    };
    els.input.value = '';
    audio?.playNamed?.('coffee');
    renderAll();
    reapply?.();
    st.run.timer = setTimeout(playStep, 700);
  }

  function setOpen(open) {
    st.open = open;
    root.classList.toggle('hidden', !open);
    document.body.classList.toggle('cdeck-open', open);
    openBtn?.classList.toggle('active', open);
    // The deck docks into the right rail, so a collapsed rail must come back while it is open.
    if (open) document.getElementById('hud-panel')?.classList.remove('collapsed');
    if (open) renderAll();
  }

  // ── Events ───────────────────────────────────────────────────────────────
  openBtn?.addEventListener('click', () => setOpen(!st.open));
  els.close.addEventListener('click', () => setOpen(false));
  els.form.addEventListener('submit', (e) => { e.preventDefault(); startRun(els.input.value); });
  els.suggest.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sug]');
    if (b) startRun(b.dataset.sug);
  });
  els.threads.addEventListener('click', (e) => {
    const b = e.target.closest('[data-thread]');
    if (!b) return;
    if (b.dataset.thread === 'new') {
      st.activeThread = st.run && !st.run.finished ? st.run.threadId : '__new';
      renderAll();
      els.input.focus();
      return;
    }
    st.activeThread = b.dataset.thread;
    renderAll();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && st.open) setOpen(false);
  });

  renderAll();
  return {
    decorate, setOpen, startRun,
    isRunning: () => Boolean(st.run && !st.run.finished),
    // read-only snapshot for capture scripts (DEMO relay progress)
    progress: () => (st.run ? { idx: st.run.idx, total: st.run.script.length, finished: Boolean(st.run.finished), who: st.run.script[Math.max(0, st.run.idx - 1)]?.who, kind: st.run.script[Math.max(0, st.run.idx - 1)]?.kind || null } : null)
  };
}
