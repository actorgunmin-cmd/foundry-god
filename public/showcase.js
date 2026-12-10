// FOUNDRY GOD — Complete Uncut 160-Second 4:3 Master Showcase Recorder
// Displays EVERY SINGLE piece of content we created without rushing:
// CH1: 3 New Full Universes (3-Story Claude/Codex/GPT Tower, Fantasy Dungeon/Tavern/Training Realm, Mecha Robot Factory)
// CH2: NVIDIA GPU HQ + All 10 God Powers + Desk Lv.1 -> Lv.5 Evolution
// CH3: All 11 Living Disasters & Miracles with Explicit Cause-and-Effect Briefings
// CH4: All 15 Wild Pop-Culture & Sci-Fi Cameos (Hermes Marine, Dragon, Gollum, Harry Potter, Gandalf, UFO, Kaiju, etc.)
// CH5: Astra's 166 Multi-Angle Micro-Scenes across all 6 Granular Phases & 6 Camera Angles
// CH6: All 15 Dedicated Interactive Project Worlds
// CH7: Grand Finale Summary Card

import { loadAllAssets } from './sprites.js';
import { PixelOfficeEngine, WORLD_W, WORLD_H } from './office.js';
import { interactMissionScene } from './missions.js';
import { pickMicroScene, PHASE_META, CAMERA_ANGLES } from './microScenes.js';

const W = 960;
const H = 720;
const DURATION_SEC = 160.0;

const stageCanvas = document.getElementById('stage');
const ctx = stageCanvas.getContext('2d');
const hiddenCanvas = document.getElementById('world-hidden');

// Sleek Dark Cyberpunk D-minor9 Synth Soundtrack (ZERO ppongjjak!)
class ShowcaseAudio {
  constructor() {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.dest = this.ctx.createMediaStreamDestination();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.72;
    this.master.connect(this.dest);
    this.timer = null;
    this.step = 0;
  }

  pad(freqs, dur = 3.8, vol = 0.04) {
    const now = this.ctx.currentTime;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.exponentialRampToValueAtTime(1050, now + dur * 0.5);
    lp.frequency.exponentialRampToValueAtTime(480, now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    lp.connect(g); g.connect(this.master);
    for (const f of freqs) {
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f, now);
      o.connect(lp); o.start(now); o.stop(now + dur + 0.05);
    }
  }

  kick(vol = 0.2) {
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, now);
    o.frequency.exponentialRampToValueAtTime(36, now + 0.14);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    o.connect(g); g.connect(this.master); o.start(now); o.stop(now + 0.28);
  }

  pluck(freq, vol = 0.032) {
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    o.connect(g); g.connect(this.master); o.start(now); o.stop(now + 0.3);
  }

  boom(vol = 0.26) {
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(92, now);
    o.frequency.exponentialRampToValueAtTime(30, now + 0.45);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    o.connect(g); g.connect(this.master); o.start(now); o.stop(now + 0.58);
  }

  chime() {
    this.pluck(659.25, 0.045);
    setTimeout(() => this.pluck(880, 0.045), 75);
  }

  start() {
    const chords = [
      { pad: [146.83, 220, 261.63, 329.63], arp: [587.33, 659.25, 880, 523.25] },
      { pad: [116.54, 174.61, 220, 293.66], arp: [587.33, 698.46, 880, 440] },
      { pad: [130.81, 196, 261.63, 329.63], arp: [523.25, 659.25, 783.99, 587.33] },
      { pad: [110, 164.81, 220, 293.66],    arp: [440, 523.25, 659.25, 880] }
    ];
    this.timer = setInterval(() => {
      const bar = Math.floor(this.step / 16) % chords.length;
      const pos = this.step % 16;
      const ch = chords[bar];
      if (pos === 0) this.pad(ch.pad, 2.3, 0.036);
      if (pos === 0 || pos === 8) this.kick(0.18);
      if (pos === 0 || pos === 3 || pos === 6 || pos === 10) {
        this.pluck(ch.arp[Math.floor(pos / 3) % ch.arp.length], 0.028);
      }
      this.step++;
    }, 135);
  }

  stop() { if (this.timer) clearInterval(this.timer); }
}

function buildShowcaseState() {
  const nowIso = new Date().toISOString();
  return {
    ok: true,
    timestamp: nowIso,
    agents: [
      { id: 'sc-claude', title: '로토 패치 & 종이꽃 언덕 색감', project: '쇼헤이 VFX', provider: 'claude', model: 'Claude Opus 5.5', state: 'working', phase: 'thinking', isBusy: true, isSubagent: false, contextPct: 82, contextStage: 'overclock', mission: 'vfx_roto', activity: { action: 'coding', icon: '🎬', label: 'VFX 로토 패치', detail: 'SKILL.md' }, updatedAt: nowIso, ageSec: 1 },
      { id: 'sc-gemini', title: 'AI→3D Three.js & Higgsfield MCP', project: '3D 포지', provider: 'gemini', model: 'Gemini 4 Neon', state: 'working', phase: 'tool_call', isBusy: true, isSubagent: false, contextPct: 74, contextStage: 'heavy', mission: 'skill_3d', activity: { action: 'tool', icon: '🧊', label: 'Three.js 3D 조립', detail: 'Higgsfield MCP' }, updatedAt: nowIso, ageSec: 1 },
      { id: 'sc-codex',  title: '아스트라 166씬 & 깃허브 배포', project: '플레어유', provider: 'codex',  model: 'GPT 6.2 Astra', state: 'working', phase: 'ship_deploy', isBusy: true, isSubagent: false, contextPct: 62, contextStage: 'heavy', mission: 'github', activity: { action: 'terminal', icon: '🐙', label: 'GitHub PR 푸시', detail: 'git push main' }, updatedAt: nowIso, ageSec: 1 },
      { id: 'sc-hermes', title: '헤르메스 스페이스 마린 버그 소탕', project: 'Hermes Squad', provider: 'hermes', model: 'Hermes Marine', state: 'working', phase: 'debug_combat', isBusy: true, isSubagent: false, contextPct: 68, contextStage: 'heavy', mission: 'bug_arena', activity: { action: 'terminal', icon: '🔫', label: '가우스 소총 제압', detail: '스팀팩 ON!' }, updatedAt: nowIso, ageSec: 1 }
    ],
    subagents: [
      { id: 'sc-sub1', title: '손·신발 국소 패치 치비', project: '쇼헤이 VFX', provider: 'claude', model: 'Claude Sonnet', state: 'working', phase: 'coding', isBusy: true, isSubagent: true, parentThreadId: 'sc-claude', contextPct: 78, contextStage: 'overclock', mission: 'vfx_roto', activity: { action: 'coding', icon: '🤝', label: '서브에이전트 협업', detail: '치비 투입' }, updatedAt: nowIso, ageSec: 1 }
    ],
    feed: [],
    worldStatus: { weather: 'sunny', weatherLabel: '쾌청 · 안정 가동', roofIntegrity: 100, tokenBurnRate: 35, floodTarget: 0, maxCtx: 82 },
    summary: { working: 5, activeSubagents: 1, ready: 1, todayRuns: 84 }
  };
}

// Complete Uncut 160-Second Timeline covering EVERY SINGLE feature!
const SEGMENTS = [
  // ── CHAPTER 1: 3 BRAND-NEW FULL UNIVERSES (0 -> 24s) ──
  { at: 0,   ch: 'CH 1/6 · 신규 3대 세계관', title: '🏬 3층 AI 사옥 타워 (3F 클로드 · 2F 코덱스 · 1F 지피티)', sub: '작업실 · 휴게실 · 유리 엘리베이터 · 화장실(🚻) · 흡연장(🚬 연기 링) 완비! 구역 클릭으로 직원 호출!', col: '#76B900',
    run: (e) => { e.setWeatherOverride('sunny'); e.setCameraMode('tower'); },
    mid: (e) => { interactMissionScene('tower', 396, 80); interactMissionScene('tower', 320, 150); } },
  { at: 8,   ch: 'CH 1/6 · 신규 3대 세계관', title: '🏰 판타지 모험가 왕국 (던전 · 여관 · 용사 훈련장)', sub: '좌: 몬스터 던전(슬라임·해골·보스 드래곤) │ 중: 젠슨 주인 여관 & 2F 침대 │ 우: 스탯 훈련장!', col: '#F59E0B',
    run: (e) => { e.setCameraMode('fantasy_realm'); },
    mid: (e) => { interactMissionScene('fantasy_realm', 84, 160); interactMissionScene('fantasy_realm', 248, 180); } },
  { at: 16,  ch: 'CH 1/6 · 신규 3대 세계관', title: '🤖 메카 로봇 조립 공장 (부품별 직원 세팅 & 100% 출격!)', sub: '클로드(🧠 머리) · 제미나이(🦾 팔) · 코덱스(🦿 다리) 컨베이어 조립 → 중앙 RTX 거대 로봇 완성 발사!', col: '#38BDF8',
    run: (e) => { e.setCameraMode('robot_factory'); },
    mid: (e) => { interactMissionScene('robot_factory', 239, 140); interactMissionScene('robot_factory', 239, 140); interactMissionScene('robot_factory', 239, 140); } },

  // ── CHAPTER 2: NVIDIA HQ + 10 GOD POWERS + DESK Lv.1->Lv.5 (24 -> 40s) ──
  { at: 24,  ch: 'CH 2/6 · 신의 권능 10종 & 책상 Lv.5', title: '⚡ 신의 권능: 천벌 · 메테오 · 축복 · 카페인 폭우!', sub: '신이 직접 번개·운석을 내리고, 에스프레소 비로 전원 2배속 각성 + Lv.5 황금 성소 왕관 진화!', col: '#FACC15',
    run: (e) => {
      e.setCameraMode('hq'); e.setWeatherOverride('sunny');
      e.setDeskLevels({ gemini: 5, claude: 5, codex: 5, hermes: 5 });
      e.setGodTool('smite'); e.castDivinePowerAt(118, 92, null);
      e.setGodTool('coffee'); e.castDivinePowerAt(160, 140, null);
    },
    mid: (e) => {
      e.setGodTool('meteor'); e.castDivinePowerAt(210, 148, null);
      e.setGodTool('bless'); e.castDivinePowerAt(90, 180, null);
    } },
  { at: 32,  ch: 'CH 2/6 · 신의 권능 10종 & 책상 Lv.5', title: '🌀 쌍둥이 포털 · ❄️ 시간 정지 · 🦴 펫 간식 · 💎 압축 크리스탈!', sub: '파란/주황 포털 워프 + 회중시계 시간 정지(THE WORLD!) + Claudio/GitCat 간식 투척!', col: '#38BDF8',
    run: (e) => {
      e.setGodTool('portal'); e.castDivinePowerAt(110, 130, null); e.castDivinePowerAt(310, 130, null);
      e.setGodTool('treat'); e.castDivinePowerAt(150, 150, null);
      e.setGodTool('vacuum'); e.castDivinePowerAt(200, 165, null);
    },
    mid: (e) => {
      e.setGodTool('freeze'); e.castDivinePowerAt(220, 136, null);
      setTimeout(() => { e.setGodTool('freeze'); e.castDivinePowerAt(220, 136, null); e.setGodTool('freeze'); e.castDivinePowerAt(220, 136, null); e.setGodTool('hand'); }, 2600);
    } },

  // ── CHAPTER 3: ALL 11 LIVING DISASTERS & MIRACLES (40 -> 76s) ──
  { at: 40,  ch: 'CH 3/6 · 실시간 재난 & 기적 11종', title: '🌊 토큰 대홍수 (냉각수 파이프 파열 → 구명튜브 & 오리!)', sub: '원인: 단시간 토큰 급속 소모 감지 → 파이프 파열 침수 → 안정화 시 배수구 소용돌이 배수!', col: '#38BDF8',
    run: (e) => { e.setGodTool('hand'); e.setWeatherOverride('flood'); } },
  { at: 46,  ch: 'CH 3/6 · 실시간 재난 & 기적 11종', title: '🚨 지붕 붕괴 (에러 루프 헛돌기) → 🔨 황금 드론 지붕 재건!', sub: '원인: 연속 오류·반복 루프 감지 시 지붕 와장창! 정상 해결 시 드론이 용접 재건!', col: '#EF4444',
    run: (e) => { e.setWeatherOverride('collapse'); },
    mid: (e) => { e.setWeatherOverride('rebuilding'); } },
  { at: 53,  ch: 'CH 3/6 · 실시간 재난 & 기적 11종', title: '🕳️ 아스트라 시그니처: 컴팩션 블랙홀 & 치비 도시락 구출!', sub: '원인: 컨텍스트 압축(Compaction) 발동 → 포스트잇 12장이 결정화, 도시락 클릭 구출 가능!', col: '#A855F7',
    run: (e) => { e.setWeatherOverride('blackhole'); } },
  { at: 58,  ch: 'CH 3/6 · 실시간 재난 & 기적 11종', title: '🔦 429 레이트 리밋 정전 & 젠슨 황 비상 자전거 발전기!', sub: '원인: API 호출 한도(429) → 손전등 모드 + 젠슨 자전거 페달 3회 클릭 시 비상등 복구!', col: '#FACC15',
    run: (e) => { e.setWeatherOverride('blackout'); } },
  { at: 63,  ch: 'CH 3/6 · 실시간 재난 & 기적 11종', title: '👾 머지 충돌 쌍두풍뎅이 보스전 (OURS vs THEIRS 레이저 협공!)', sub: '원인: Git 머지 충돌/복합 오류 → 클로드·제미나이·코덱스·마린이 레이저 총공격!', col: '#EF4444',
    run: (e) => { e.setWeatherOverride('boss_battle'); } },
  { at: 68,  ch: 'CH 3/6 · 실시간 재난 & 기적 11종', title: '👻 할루시네이션 유령 침공 & 🎰 캐시 히트 777 잭팟!', sub: '유령 클릭 퇴마 + 프롬프트 캐시 적중 시 황금 코인 분수!', col: '#C084FC',
    run: (e) => { e.setWeatherOverride('ghosts'); },
    mid: (e) => { e.setWeatherOverride('jackpot'); } },
  { at: 73,  ch: 'CH 3/6 · 실시간 재난 & 기적 11종', title: '🌋 95°C GPU 용암 CUDA 토스트 & 🪩 RTX 야근 디스코볼!', sub: 'GPU 열폭주 용암 균열 + 오븐 CUDA 토스트 & 무지개 레이저 나이트클럽!', col: '#F472B6',
    run: (e) => { e.setWeatherOverride('lava'); },
    mid: (e) => { e.setWeatherOverride('disco'); } },

  // ── CHAPTER 4: ALL 15 WILD CAMEOS BY CLAUDE OPUS 5.5 (78 -> 114s) ──
  { at: 78,  ch: 'CH 4/6 · 클로드 오퍼스 15종 깜짝 난입', title: '🔫 헤르메스 스페이스 마린 드롭포드 & 가우스 소총 버그 소탕!', sub: '궤도 드롭포드 강하 → 스팀팩 ON → 가우스 소총 탄피·예광탄 연사!', col: '#3B82F6',
    run: (e) => { e.setWeatherOverride('sunny'); e.cameos.clear?.(); e.spawnCameo('hermes_marine'); } },
  { at: 84,  ch: 'CH 4/6 · 클로드 오퍼스 15종 깜짝 난입', title: '🐉 고대 파이어 드래곤 & 💍 골롬 ("마이 프레셔스 토큰...")', sub: '드래곤 화염 브레스 폭격 + 서버 랙 뒤에서 100K 토큰 반지 훔치는 골롬!', col: '#EF4444',
    run: (e) => { e.cameos.clear?.(); e.spawnCameo('dragon'); e.spawnCameo('gollum'); } },
  { at: 90,  ch: 'CH 4/6 · 클로드 오퍼스 15종 깜짝 난입', title: '⚡ 해리포터 빗자루 스니치 추격 & 🧙 간달프 "YOU SHALL NOT PASS!"', sub: '골든 스니치 마법 추격 + 간달프 지팡이 충격파로 스택오버플로우 차단!', col: '#F59E0B',
    run: (e) => { e.cameos.clear?.(); e.spawnCameo('harry_potter'); e.spawnCameo('gandalf'); } },
  { at: 96,  ch: 'CH 4/6 · 클로드 오퍼스 15종 깜짝 난입', title: '🛸 UFO 외계인 납치 광선 & 🦖 창밖 거대 픽셀 괴수!', sub: '트랙터 빔으로 캐릭터 공중 견인 + 파노라마 창밖 거대 괴수 아토믹 빔!', col: '#4ADE80',
    run: (e) => { e.cameos.clear?.(); e.spawnCameo('ufo'); e.spawnCameo('kaiju'); } },
  { at: 102, ch: 'CH 4/6 · 클로드 오퍼스 15종 깜짝 난입', title: '☔ 숲의 정령 · 🍄 워프 파이프 · 🥷 분신 닌자 · 🕶️ 매트릭스!', sub: '비 오는 날 힐링 정령 + 코인 워프 파이프 + 카타나 분신술 + 429 불릿타임!', col: '#06B6D4',
    run: (e) => { e.cameos.clear?.(); e.spawnCameo('totoro'); e.spawnCameo('warp_pipe'); },
    mid: (e) => { e.cameos.clear?.(); e.spawnCameo('ninja'); e.spawnCameo('matrix'); } },
  { at: 108, ch: 'CH 4/6 · 클로드 오퍼스 15종 깜짝 난입', title: '⚔️ 광선검 결투 · 🏍️ 아키라 바이크 · 🎁 황금 미믹 · 🎤 젠슨 키노트!', sub: '15종 깜짝 난입 전부 클릭 인터랙션 + GP 보상 연동!', col: '#F43F5E',
    run: (e) => { e.cameos.clear?.(); e.spawnCameo('lightsaber'); e.spawnCameo('akira'); },
    mid: (e) => { e.cameos.clear?.(); e.spawnCameo('mimic'); e.spawnCameo('keynote'); } },

  // ── CHAPTER 5: ASTRA'S 166 MICRO-SCENES & 6 CAMERA ANGLES (114 -> 132s) ──
  { at: 114, ch: 'CH 5/6 · 아스트라 166종 마이크로 씬 (6종 앵글)', title: '💭 생각(52종) · 레터박스 컷인: 골롬 토큰 동굴 & 해리포터 배정모자', sub: '6단계(생각52·호출32·코딩24·탐색20·디버그22·배포16) × 6개 카메라 앵글!', col: '#FACC15',
    run: (e) => { e.cameos.clear?.(); e.setMicroScene(pickMicroScene('thinking', 0, 'gollum')); },
    mid: (e) => { e.setMicroScene(pickMicroScene('thinking', 1, '해리포터')); } },
  { at: 120, ch: 'CH 5/6 · 아스트라 166종 마이크로 씬 (6종 앵글)', title: '🔧 호출(32종) & ✏️ 코딩(24종) — 로우앵글 드래곤 소환 · 1인칭 포지!', sub: '스킬·도구 호출과 코드 편집마다 완전히 다른 공간과 카메라 앵글로 전환!', col: '#38BDF8',
    run: (e) => { e.setMicroScene(pickMicroScene('tool_call', 2, '드래곤')); },
    mid: (e) => { e.setMicroScene(pickMicroScene('coding', 3, '대장간')); } },
  { at: 126, ch: 'CH 5/6 · 아스트라 166종 마이크로 씬 (6종 앵글)', title: '⚔️ 디버그(22종) & 🚀 배포(16종) — 횡스크롤 보스전 · 버즈아이 우주 발사!', sub: '모든 166종 씬은 상단 🎬 도감에서 언제든 즉시 골라 감상 가능!', col: '#A855F7',
    run: (e) => { e.setMicroScene(pickMicroScene('debug_combat', 4, '마린')); },
    mid: (e) => { e.setMicroScene(pickMicroScene('ship_deploy', 5, '로켓')); } },

  // ── CHAPTER 6: ALL DEDICATED PROJECT WORLDS TOUR (132 -> 153s) ──
  { at: 132, ch: 'CH 6/6 · 15개 전용 인터랙티브 월드', title: '🎬 VFX 로토 스테이지 · 🌸 종이꽃 언덕 · 🎧 CR77 사운드 부스', sub: '실제 대화 프로젝트 섹션별 전용 세계관 (쇼헤이 로토 · 꼭대기마을 · 16밴드 EQ)', col: '#22C55E',
    run: (e) => { e.setCameraMode('vfx_roto'); },
    mid: (e) => { e.setCameraMode('paper_hill'); } },
  { at: 137, ch: 'CH 6/6 · 15개 전용 인터랙티브 월드', title: '🕵️ 서울 느와르 · 🧊 3D 스킬 포지 · 👁️ 1인칭 뉴럴 다이브', sub: 'N서울타워 빗길 추리 · Three.js 3D 홀로그램 · 1인칭 코드 터널', col: '#60A5FA',
    run: (e) => { e.setCameraMode('seoul_noir'); },
    mid: (e) => { e.setCameraMode('skill_3d'); } },
  { at: 142, ch: 'CH 6/6 · 15개 전용 인터랙티브 월드', title: '🚀 우주 탐사선 · 🚗 테슬라 고속도로 · 🐙 깃허브 도크', sub: '궤도 API 스캔 · 사이버트럭 빌드 질주 · 커밋 화물선 발사대', col: '#F97316',
    run: (e) => { e.setCameraMode('space'); },
    mid: (e) => { e.setCameraMode('tesla'); } },
  { at: 147, ch: 'CH 6/6 · 15개 전용 인터랙티브 월드', title: '👾 버그 투기장 · 🪄 마법 학원 · 🎥 힉스필드 극장 · 💎 수정금고 · 🏕️ 옥상캠프', sub: '아스트라 신규 월드 풀세트 — 월드 안 클릭 인터랙션 + 전용 HQ 복귀 버튼!', col: '#C084FC',
    run: (e) => { e.setCameraMode('magic_academy'); },
    mid: (e) => { e.setCameraMode('higgs_cinema'); } },

  // ── FINALE: GRAND SUMMARY END CARD (152 -> 160s) ──
  { at: 152, ch: 'COMPLETE SHOWCASE · FOUNDRY GOD', title: '🏆 3층 타워 · 판타지 왕국 · 로봇 공장 · 166씬 · 15카메오 · 15월드 완성!', sub: 'PC 3rd 모니터 & 외부 아이폰 HTTPS 실시간 연동 — 지금 바로 신이 되어 플레이하세요!', col: '#76B900',
    run: (e) => { e.setCameraMode('tower'); e.setWeatherOverride('sunny'); } }
];

function drawRoundedRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

function formatSec(s) {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

async function runShowcase() {
  const assets = await loadAllAssets();
  const audio = new ShowcaseAudio();
  const engine = new PixelOfficeEngine(hiddenCanvas, assets, {});
  engine.cameos.setAutoEnabled?.(false); // Controlled deterministically by showcase timeline!
  engine.syncState(buildShowcaseState());
  engine.start();

  const videoStream = stageCanvas.captureStream(30);
  const combined = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...audio.dest.stream.getAudioTracks()
  ]);

  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4;codecs=avc1,opus', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' }
  ];
  const picked = candidates.find((c) => MediaRecorder.isTypeSupported(c.mime)) || { mime: '', ext: 'webm' };
  const chunks = [];
  const recorder = new MediaRecorder(combined, {
    ...(picked.mime ? { mimeType: picked.mime } : {}),
    videoBitsPerSecond: 4_000_000,
    audioBitsPerSecond: 128_000
  });
  recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

  const uploadDone = new Promise((resolve) => {
    recorder.onstop = async () => {
      audio.stop();
      const blob = new Blob(chunks, { type: picked.mime || 'video/webm' });
      const res = await fetch(`/api/save-trailer?name=foundry-god-full-showcase&ext=${picked.ext}`, { method: 'POST', body: blob });
      const json = await res.json();
      console.log('[SHOWCASE_DONE]', JSON.stringify(json));
      document.title = 'SHOWCASE_DONE';
      resolve(json);
    };
  });

  await audio.ctx.resume().catch(() => {});
  audio.start();
  recorder.start(500);

  const startMs = performance.now();
  const fired = new Set();

  function frame() {
    const t = (performance.now() - startMs) / 1000;

    // Determine active segment
    let segIdx = 0;
    for (let i = 0; i < SEGMENTS.length; i++) {
      if (t >= SEGMENTS[i].at) segIdx = i;
    }
    const seg = SEGMENTS[segIdx];
    const nextAt = SEGMENTS[segIdx + 1]?.at || DURATION_SEC;
    const midAt = seg.at + (nextAt - seg.at) * 0.52;

    if (!fired.has(`s-${segIdx}`)) {
      fired.add(`s-${segIdx}`);
      seg.run?.(engine);
      if (segIdx > 0) audio.chime();
    }
    if (seg.mid && t >= midAt && !fired.has(`m-${segIdx}`)) {
      fired.add(`m-${segIdx}`);
      seg.mid(engine);
      audio.boom(0.18);
    }

    // ── RENDER 4:3 MASTER FRAME (960x720) ──
    ctx.fillStyle = '#040706';
    ctx.fillRect(0, 0, W, H);

    // Top Crisp Chapter Header Bar (y: 0..56)
    ctx.fillStyle = '#070D0A';
    ctx.fillRect(0, 0, W, 56);
    ctx.fillStyle = seg.col;
    ctx.fillRect(0, 54, W, 2);

    drawRoundedRect(ctx, 18, 12, 310, 32, 6);
    ctx.fillStyle = 'rgba(118, 185, 0, 0.16)';
    ctx.fill();
    ctx.strokeStyle = seg.col;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 13px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(seg.ch, 30, 33);

    // Right live timecode + overall progress bar
    ctx.fillStyle = '#BEF264';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${formatSec(t)} / ${formatSec(DURATION_SEC)}`, W - 20, 34);
    ctx.textAlign = 'left';

    // Game Stage Viewport (centered 896x544 crisp pixel canvas at y: 62..606!)
    const gx = 32, gy = 62, gw = 896, gh = 544;
    ctx.strokeStyle = seg.col;
    ctx.lineWidth = 2;
    ctx.strokeRect(gx - 1, gy - 1, gw + 2, gh + 2);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(hiddenCanvas, 0, 0, hiddenCanvas.width, hiddenCanvas.height, gx, gy, gw, gh);

    // Bottom Crisp Subtitle & Cause-and-Effect Explain Bar (y: 614..712)
    drawRoundedRect(ctx, 24, 616, W - 48, 86, 10);
    ctx.fillStyle = '#09110D';
    ctx.fill();
    ctx.strokeStyle = seg.col;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = seg.col;
    ctx.fillRect(24, 616, 7, 86);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 18px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(seg.title, 44, 648);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 14px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(seg.sub, 44, 678);

    // Slim progress track at bottom edge
    ctx.fillStyle = '#14201A';
    ctx.fillRect(44, 692, W - 88, 5);
    ctx.fillStyle = seg.col;
    ctx.fillRect(44, 692, Math.round((W - 88) * Math.min(1, t / DURATION_SEC)), 5);

    // Grand Summary Overlay on Finale (153s -> 160s)
    if (t >= 153) {
      const a = Math.min(1, (t - 153) / 0.8);
      ctx.save();
      ctx.globalAlpha = a * 0.94;
      drawRoundedRect(ctx, 110, 150, W - 220, 360, 14);
      ctx.fillStyle = '#060C09'; ctx.fill();
      ctx.strokeStyle = '#76B900'; ctx.lineWidth = 3; ctx.stroke();

      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#A3E635';
      ctx.font = 'bold 12px "Press Start 2P", monospace';
      ctx.fillText('ALL-IN-ONE AI PIXEL MULTIVERSE', W / 2, 200);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 30px "Press Start 2P", monospace';
      ctx.fillText('FOUNDRY GOD v3', W / 2, 256);

      ctx.fillStyle = '#FEF08A';
      ctx.font = '800 18px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText('🏬 3층 AI 사옥 타워  ×  🏰 판타지 왕국  ×  🤖 메카 로봇 공장', W / 2, 308);

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 15px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText('166종 마이크로 씬 (6종 앵글) · 15종 깜짝 난입 · 15개 월드 · 13종 재난 · 10종 권능', W / 2, 348);

      drawRoundedRect(ctx, W / 2 - 265, 384, 530, 46, 8);
      ctx.fillStyle = 'rgba(118, 185, 0, 0.18)'; ctx.fill();
      ctx.strokeStyle = '#A3E635'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      ctx.fillText('✳ CLAUDE (3F)  ×  >_ CODEX (2F)  ×  ✦ GPT (1F)  ×  🔫 HERMES', W / 2, 412);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 13px "Pretendard", sans-serif';
      ctx.fillText('HIGGSFIELD MCP READY · PC 3rd MONITOR & MOBILE LIVE', W / 2, 464);
      ctx.textAlign = 'left';
      ctx.restore();
    }

    if (t >= DURATION_SEC) {
      recorder.stop();
      engine.stop();
      return;
    }
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
  await uploadDone;
}

runShowcase();
