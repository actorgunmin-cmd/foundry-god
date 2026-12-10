// FOUNDRY GOD — Persistent Steam RPG Progression, Mood/Caffeine/Sanity, Inter-AI Banter & 30+ Achievement Engine

const STORAGE_KEY = 'foundry_god_save_v2';

export const LEVEL_TITLES = [
  { lv: 1,  xp: 0,     title: '견습 사도',        badge: '🌱' },
  { lv: 2,  xp: 200,   title: '토큰 수습생',      badge: '⚡' },
  { lv: 3,  xp: 500,   title: 'CUDA 엔지니어',    badge: '🔧' },
  { lv: 4,  xp: 1000,  title: '3D 셰이더 장인',   badge: '🧊' },
  { lv: 5,  xp: 1700,  title: '블랙웰 아키텍트',  badge: '💚' },
  { lv: 6,  xp: 2600,  title: '멀티버스 감독',    badge: '🎬' },
  { lv: 7,  xp: 3800,  title: '하이퍼스케일 현자', badge: '🔮' },
  { lv: 8,  xp: 5400,  title: '신의 오른팔',      badge: '👑' }
];

export const ACHIEVEMENTS = [
  { id: 'first-boot',     icon: '🚀', title: '파운드리 개장!',       desc: '신의 장난감 상자가 가동되었습니다' },
  { id: 'jensen-jacket',  icon: '🕶️', title: '가죽자켓의 축복',     desc: '젠슨 황 CEO를 클릭해 축복받았습니다' },
  { id: 'pet-lover',      icon: '🐾', title: '파운드리 집사',        desc: 'Claudio 또는 GitCat을 쓰다듬었습니다' },
  { id: 'god-grab',       icon: '🖐️', title: '신의 손길',           desc: '에이전트를 공중으로 번쩍 들어올렸습니다' },
  { id: 'tool-smite',     icon: '⚡', title: '제우스의 천벌',        desc: '하늘에서 번개를 내려 기강을 잡았습니다' },
  { id: 'tool-meteor',    icon: '☄️', title: '대멸종 카운트다운',    desc: '파운드리에 운석을 떨어뜨렸습니다' },
  { id: 'tool-bless',     icon: '✨', title: '기적의 은총',          desc: '에이전트에게 신의 축복을 내렸습니다' },
  { id: 'tool-coffee',    icon: '☕', title: '카페인 폭우',          desc: '에스프레소 비를 내려 전원 각성시켰습니다' },
  { id: 'tool-portal',    icon: '🌀', title: '차원문 개방',          desc: '파운드리에 텔레포트 포털을 열었습니다' },
  { id: 'tool-blackhole', icon: '🕳️', title: '컨텍스트 압축기',      desc: '블랙홀로 모든 컨텍스트를 압축했습니다' },
  { id: 'tool-disco',     icon: '🪩', title: 'RTX 나이트클럽',       desc: '파운드리 디스코 파티 모드를 켰습니다' },
  { id: 'tool-freeze',    icon: '❄️', title: '더 월드! 시간 정지',   desc: '시간을 멈춰 에이전트들을 얼렸습니다' },
  { id: 'ev-flood',       icon: '🌊', title: '노아의 토큰 대홍수',   desc: '냉각수 파이프가 터져 스튜디오가 침수됨!' },
  { id: 'ev-collapse',    icon: '🚨', title: '지붕 와장창!',         desc: '헛돌기 감지로 지붕이 무너졌습니다' },
  { id: 'ev-rebuild',     icon: '🔨', title: '황금 드론 공병대',     desc: '건설 드론이 무너진 지붕을 복구했습니다' },
  { id: 'ev-blackout',    icon: '🔦', title: '레이트 리밋 정전',     desc: '비상 발전기가 가동되며 정전을 버텼습니다' },
  { id: 'ev-ghost',       icon: '👻', title: '할루시네이션 퇴마사',  desc: '환각 유령 침공을 목격했습니다' },
  { id: 'ev-boss',        icon: '👾', title: '머지 컨플릭트 보스전', desc: '거대 버그 보스와 맞서 싸웠습니다' },
  { id: 'ev-jackpot',     icon: '🎰', title: '캐시 히트 잭팟!',      desc: '프롬프트 캐시 적중으로 황금 코인이 쏟아짐!' },
  { id: 'ev-lava',        icon: '🌋', title: '서멀 쓰로틀링 용암',   desc: 'GPU 온도 95°C 돌파로 바닥이 달아올랐습니다' },
  { id: 'ev-keynote',     icon: '🎤', title: 'GTC 키노트 스포트라이트', desc: '젠슨 황의 즉흥 키노트가 시작되었습니다' },
  { id: 'banter-1',       icon: '💬', title: 'AI들의 수다',          desc: '클로드·제미나이·코덱스의 티키타카 목격' },
  { id: 'desk-lv3',       icon: '🖥️', title: '커스텀 수랭 데스크',   desc: '에이전트 책상을 Lv.3 이상으로 업그레이드!' },
  { id: 'desk-lv5',       icon: '👑', title: '신화급 블랙웰 성소',   desc: '책상 최대 레벨(Lv.5) 달성!' },
  { id: 'first-clear',    icon: '🏆', title: '첫 미션 클리어',       desc: '에이전트가 작업을 깔끔하게 완료했습니다' },
  { id: 'worlds-5',       icon: '🌍', title: '멀티버스 여행자',      desc: '5개 이상의 전용 세계관을 방문했습니다' },
  { id: 'worlds-all',     icon: '🌌', title: '전 우주 지배자',       desc: '모든 세계관을 정복했습니다!' },
  { id: 'demo-on',        icon: '🎮', title: '신의 쇼케이스',        desc: '데모 모드로 모든 기믹을 실행했습니다' },
  { id: 'cameo-marine',   icon: '🔫', title: '스팀팩 ON! 마린 출동', desc: '헤르메스 스페이스 마린 드롭포드를 소환했습니다' },
  { id: 'cameo-dragon',   icon: '🐉', title: '드래곤 슬레이어',      desc: '고대 파이어 드래곤의 난입을 목격했습니다' },
  { id: 'cameo-gollum',   icon: '💍', title: '마이 프레셔스 토큰',   desc: '토큰 반지를 훔치려는 골롬을 저지했습니다' },
  { id: 'cameo-harry',    icon: '⚡', title: '골든 스니치 추격자',   desc: '해리포터 마법사의 빗자루 비행을 목격했습니다' },
  { id: 'micro-stage',    icon: '🎬', title: '166 멀티버스 감독',    desc: '다각도 166종 마이크로 씬 스테이지에 입장했습니다' }
];

// Hilarious personality-driven live Korean banter between Claude, Gemini, Codex & Jensen!
export const BANTER_PAIRS = [
  {
    a: 'claude', b: 'codex',
    lines: [
      { who: 'a', text: '코덱스, 들여쓰기 스페이스 2칸 맞지? 🤨' },
      { who: 'b', text: '빌드만 빠르면 장땡이지 뭘 따져 😎' }
    ]
  },
  {
    a: 'gemini', b: 'claude',
    lines: [
      { who: 'a', text: '클로드! 내 1M 컨텍스트 창 좀 봐 ✨' },
      { who: 'b', text: '그래서 물 터진 거 아니야?! 🌊😅' }
    ]
  },
  {
    a: 'codex', b: 'gemini',
    lines: [
      { who: 'a', text: '야 제미나이, 테스트 47개 1초 컷 냈다 🔥' },
      { who: 'b', text: '난 그사이에 3D 셰이더랑 우주까지 다녀옴 🚀' }
    ]
  },
  {
    a: 'claude', b: 'gemini',
    lines: [
      { who: 'a', text: '종이꽃 언덕 색감 좀 봐줘, 너무 따뜻하지 않아? 🌸' },
      { who: 'b', text: '오 지브리 감성 미쳤다! 3D 조명 얹어줄게 🧊' }
    ]
  },
  {
    a: 'codex', b: 'claude',
    lines: [
      { who: 'a', text: '방금 git push 충돌 날 뻔한 거 내가 막음 🐙' },
      { who: 'b', text: '고마워! 에스프레소 한 잔 뽑아줄게 ☕' }
    ]
  },
  {
    a: 'gemini', b: 'codex',
    lines: [
      { who: 'a', text: '잠깐, 정전 풀기 전에 봐! 풍뎅이 그림자가 용처럼 보여 🐉' },
      { who: 'b', text: '비상등 복구 완료. 그림자 극장 쪽은 한 줄 남겼어 😎' }
    ]
  },
  {
    a: 'claude', b: 'codex',
    lines: [
      { who: 'a', text: '손 든 치비 넷, 불빛 셋... 코덱스 모니터 뒤도 봐줄래? 🔦' },
      { who: 'b', text: '도시락 안전줄 묶어뒀어. 블랙홀 와도 끄떡없음 🍱' }
    ]
  },
  {
    a: 'hermes', b: 'claude',
    lines: [
      { who: 'a', text: '스팀팩 ON! 헤르메스 마린 출동, 버그 좌표 찍어! 🔫⚡' },
      { who: 'b', text: '잠깐만! 가우스 소총으로 종이꽃 언덕은 쏘지 마!! 🌸😱' }
    ]
  }
];

export const SOLO_QUIPS = {
  claude: [
    '이 로토 마스크 1픽셀만 더 다듬자... 🎬',
    '종이꽃 언덕 색감이 살아나고 있어 🌸',
    '서브에이전트 치비들 인원 체크 완료! 🤝',
    '신께서 보고 계신다, 깔끔하게 짜자 ✨'
  ],
  gemini: [
    'Three.js 셰이더 60fps 완벽 방어 중 🧊',
    'Higgsfield MCP 스킬 풀로드 완료! ⚡',
    '우주 위성에서 데이터 땡겨오는 중 🚀',
    '손전등 두 개로 벽에 드래곤 그림자 만드는 중 🐉'
  ],
  codex: [
    '터미널 빌드 0.4초 컷, 테슬라보다 빠름 🚗',
    '깃허브 PR 체크 올그린 가자! 🐙✓',
    'GPU 오븐에 CUDA 토스트 굽는 중 🍞',
    'CR77 EQ 밸런스 딱 떨어졌다 🎧'
  ],
  hermes: [
    '스팀팩 ON! 가우스 소총 탄창 풀충전!! 🔫⚡',
    '헤르메스 마린, 헛도는 버그 전부 소탕한다! 🛡️',
    '드롭포드 착륙 완료! 보스 어디 있냐!! 💥',
    '아스트라 설계안대로 화력 지원 개시! 🚀'
  ]
};

export class FoundryRpgSystem {
  constructor() {
    this.state = this.load();
    this.listeners = new Set();
  }

  defaultState() {
    return {
      godPoints: 500,        // Spendable Divine Currency earned by completions & events!
      totalXp: 120,
      achievements: [],      // array of unlocked achievement ids
      visitedWorlds: ['hq'], // array of visited world keys
      deskLevels: { gemini: 1, claude: 1, codex: 1, hermes: 1 }, // Lv.1 .. Lv.5 studio upgrades!
      stats: {
        smites: 0,
        blessings: 0,
        grabs: 0,
        meteors: 0,
        floodsSurvived: 0,
        bossesDefeated: 0,
        coffeesPoured: 0
      },
      // Per-provider RPG mood/caffeine/sanity/xp
      roster: {
        claude: { xp: 180, mood: 85, caffeine: 72, sanity: 88 },
        gemini: { xp: 210, mood: 90, caffeine: 80, sanity: 92 },
        codex:  { xp: 160, mood: 82, caffeine: 68, sanity: 86 },
        hermes: { xp: 240, mood: 95, caffeine: 95, sanity: 78 }
      }
    };
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return this.defaultState();
      const parsed = JSON.parse(raw);
      return {
        ...this.defaultState(),
        ...parsed,
        deskLevels: { ...this.defaultState().deskLevels, ...(parsed.deskLevels || {}) },
        stats: { ...this.defaultState().stats, ...(parsed.stats || {}) },
        roster: { ...this.defaultState().roster, ...(parsed.roster || {}) }
      };
    } catch {
      return this.defaultState();
    }
  }

  save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state)); } catch {}
    for (const fn of this.listeners) fn(this.state);
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getLevelInfo(xp) {
    let cur = LEVEL_TITLES[0];
    let next = LEVEL_TITLES[1];
    for (let i = 0; i < LEVEL_TITLES.length; i++) {
      if (xp >= LEVEL_TITLES[i].xp) {
        cur = LEVEL_TITLES[i];
        next = LEVEL_TITLES[i + 1] || null;
      }
    }
    const pct = next ? Math.min(100, Math.round(((xp - cur.xp) / (next.xp - cur.xp)) * 100)) : 100;
    return { ...cur, xp, nextXp: next ? next.xp : cur.xp, pct };
  }

  addXp(provider, amount, godPts = Math.round(amount * 0.5)) {
    this.state.totalXp += amount;
    this.state.godPoints += godPts;
    if (this.state.roster[provider]) {
      this.state.roster[provider].xp += amount;
      this.state.roster[provider].mood = Math.min(100, this.state.roster[provider].mood + 4);
    }
    this.save();
  }

  adjustMeters(provider, { mood = 0, caffeine = 0, sanity = 0 }) {
    const r = this.state.roster[provider];
    if (!r) return;
    r.mood = Math.max(0, Math.min(100, r.mood + mood));
    r.caffeine = Math.max(0, Math.min(100, r.caffeine + caffeine));
    r.sanity = Math.max(0, Math.min(100, r.sanity + sanity));
    this.save();
  }

  upgradeDesk(provider) {
    const cur = this.state.deskLevels[provider] || 1;
    if (cur >= 5) return { ok: false, reason: '이미 최고 레벨(Lv.5)입니다!' };
    const cost = cur * 200;
    if (this.state.godPoints < cost) return { ok: false, reason: `신력(GP) ${cost} 필요 (보유 ${this.state.godPoints})` };
    this.state.godPoints -= cost;
    this.state.deskLevels[provider] = cur + 1;
    this.save();
    return { ok: true, newLevel: cur + 1, cost };
  }

  recordWorldVisit(worldKey) {
    if (!this.state.visitedWorlds.includes(worldKey)) {
      this.state.visitedWorlds.push(worldKey);
      this.state.godPoints += 50;
      this.save();
    }
    return this.state.visitedWorlds.length;
  }

  unlock(id) {
    if (this.state.achievements.includes(id)) return null;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return null;
    this.state.achievements.push(id);
    this.state.godPoints += 100;
    this.save();
    return def;
  }

  getUnlockedCount() {
    return this.state.achievements.length;
  }
}
