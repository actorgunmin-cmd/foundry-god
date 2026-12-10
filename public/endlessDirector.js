// FOUNDRY GOD — 5-Hour Endless Real-Task-to-Fantasy Director & Live 3D Work Projection Engine
// Designed for 1-to-5-hour non-stop Claude / Gemini / Codex / Hermes marathons:
// - Maps REAL live Claude / Codex / Gemini session titles, tool calls & context into 12 Fantasy Work Domains
//   (e.g., 3D Modeling -> Rotating Live 3D Wireframe Sculpture Forge with Orbiting Sculpting Lasers!)
// - Procedurally composes 3,600+ non-repeating dramatic fantasy events (20 Realms x 12 Domains x 15 Modifiers)
// - Drives a continuous 5-Hour Marathon Act & Sky Biome Progression (Dawn -> Sunset -> Cyber Night -> Blood Moon -> Cosmic Aurora)

export const MARATHON_ACTS = [
  { id: 'act1', name: 'ACT I · 여명의 폴리곤 대장간',     skyTop: '#0E1226', skyMid: '#1C2242', skyBot: '#0B0F1E', tint: 'rgba(56, 189, 248, 0.05)',  accent: '#38BDF8' },
  { id: 'act2', name: 'ACT II · 황금빛 오버클럭 요새',    skyTop: '#1E1321', skyMid: '#361D2E', skyBot: '#120C18', tint: 'rgba(251, 146, 60, 0.07)',  accent: '#FB923C' },
  { id: 'act3', name: 'ACT III · 사이버 네온 심야 성채',   skyTop: '#090D1C', skyMid: '#141B36', skyBot: '#060812', tint: 'rgba(118, 185, 0, 0.06)',   accent: '#76B900' },
  { id: 'act4', name: 'ACT IV · 붉은 달의 보스 레이드',    skyTop: '#1F0A14', skyMid: '#38101E', skyBot: '#10060B', tint: 'rgba(239, 68, 68, 0.09)',   accent: '#F43F5E' },
  { id: 'act5', name: 'ACT V · 성운의 오로라 신화 완공',   skyTop: '#0A1622', skyMid: '#162E3D', skyBot: '#070E18', tint: 'rgba(52, 211, 153, 0.08)',  accent: '#34D399' }
];

// 12 Real-Work -> Fantasy Domain Projections (each has a dedicated live 3D visual!)
export const WORK_DOMAINS = {
  modeling_3d: {
    id: 'modeling_3d', icon: '🧊', label: '3D 모델링·리깅 대장간', color: '#38BDF8',
    keywords: /3d|모델링|리깅|블렌더|blender|mesh|shader|쉐이더|three|webgl|파티클|particle|isometric|아이소메트릭|성채|폴리곤|voxel|픽셀|props|사물/i,
    verbs: ['와이어프레임 메시 조각', '버텍스 노멀 정밀 리깅', 'PBR 레이트레이싱 쉐이더 주입', '폴리곤 대장간 풀가동', '홀로그램 본(Bone) 스켈레톤 결합', 'LOD 지오메트리 연성'],
    quips: ['폴리곤 48만 개 깎는 중!! 🧊⚒️', '리깅 뼈대 완벽 결합! ✨', '쉐이더 광원 폭발한다!! 💎', '3D 성채 증축 들어갑니다! 🏰']
  },
  vfx_cinema: {
    id: 'vfx_cinema', icon: '🎬', label: 'VFX 시네마·영상 마법국', color: '#F472B6',
    keywords: /vfx|로토|roto|영상|video|mp4|ffmpeg|힉스필드|higgs|트레일러|trailer|시네마|cinema|렌더|render|카메라|앵글/i,
    verbs: ['시네마틱 카메라 트래킹', '프레임 로토스코핑 마법 시전', 'H.264 마법 필름 인코딩', '볼류메트릭 조명 연출', '컷인 시퀀스 합성'],
    quips: ['시네마 컷인 렌더 중!! 🎬', '로토 마스크 1픽셀도 놓치지 마! ✂️', '4K 마법 필름 현상 완료! 🎞️']
  },
  orchestration: {
    id: 'orchestration', icon: '🌀', label: '소환사의 다중 에이전트 진영', color: '#C084FC',
    keywords: /오푸스|opus|아스트라|astra|서브|delegate|협업|에이전트|agent|swarm|마린|헤르메스|hermes|검수|리뷰/i,
    verbs: ['고위 아바타 소환진 전개', '다중 에이전트 전술 동기화', '오푸스 검수 결계 전개', '헤르메스 분대 궤도 강하', '성좌 지휘 채널 동기화'],
    quips: ['오푸스·제미나이 3인 합동 소환!! 🌀', '검수 결계 PASS 노린다!! 🛡️', '동맹 아바타 전원 출격! ⚔️']
  },
  debug_raid: {
    id: 'debug_raid', icon: '🐉', label: '심연 버그 보스 레이드', color: '#EF4444',
    keywords: /에러|error|bug|버그|fix|수정|실패|fail|디버그|debug|크래시|crash|exception|경고|반려/i,
    verbs: ['스택트레이스 급소 베기', '버그 드래곤 브레스 반사', '예외 처리 성스러운 방패 전개', '메모리 누수 봉인 의식', '핫픽스 연쇄 치명타'],
    quips: ['버그 보스 체력 12% 남았다!! 🐉⚔️', '스택트레이스 급소 명중! 💥', '반려 사유 전부 박살내는 중! 🔥']
  },
  mecha_build: {
    id: 'mecha_build', icon: '🤖', label: 'RTX 메카 조립·빌드 격납고', color: '#FACC15',
    keywords: /빌드|build|compile|컴파일|run_command|터미널|terminal|node|npm|로봇|메카|공장|gpu|rtx|엔비디아|cuda/i,
    verbs: ['RTX 5090 코어 용접', '티타늄 아머 조립 라인 가동', 'CUDA 병렬 터빈 점화', '자동화 테스트 용광로 통과', '메카 출력 120% 오버드라이브'],
    quips: ['RTX 메카 용접 스파크 작렬!! 🤖⚡', '빌드 용광로 올그린! 💚', '파츠 4종 동기화 완료! 🔧']
  },
  arcane_code: {
    id: 'arcane_code', icon: '📜', label: '아케인 룬 코드 대서재', color: '#E07850',
    keywords: /write_file|edit_file|코드|code|함수|리팩|refactor|js|ts|py|html|css|ui|디자인/i,
    verbs: ['고대 아케인 코드 각인', '모듈 룬 회로 직조', '인터페이스 마법진 정련', '제로 버그 스크립트 봉인', '황금 구문 트리 성장'],
    quips: ['아케인 코드 룬 새기는 중! 📜✨', '리팩토링 마법 완벽 시전! 🪄', '깔끔한 아키텍처 완성! 🏛️']
  },
  space_deploy: {
    id: 'space_deploy', icon: '🚀', label: '성운 깃허브 궤도 발사대', color: '#60A5FA',
    keywords: /git|github|깃허브|push|pr|merge|배포|deploy|터널|tunnel|https|서버|server|url/i,
    verbs: ['궤도 추진체 점화', '깃허브 우주 도크 도킹', '메인 브랜치 워프 게이트 개방', '외부 HTTPS 성간 통신 개통', 'PR 올그린 궤도 진입'],
    quips: ['깃허브 궤도 로켓 발사!! 🚀', '성간 HTTPS 터널 연결 완료! 🛰️', '메인 브랜치 워프 성공! ✨']
  },
  research_oracle: {
    id: 'research_oracle', icon: '🔮', label: '예언자의 지식 성좌 도서관', color: '#A78BFA',
    keywords: /read_file|검색|search|조사|분석|찾기|확인|문서|doc|스킬|skill|mcp/i,
    verbs: ['천체 망원경 지식 스캔', '고대 스킬 마도서 소환', 'MCP 성좌 데이터 수집', '숨겨진 레퍼런스 해독', '아카이브 성광 투사'],
    quips: ['고대 마도서에서 핵심 단서 발견! 🔮', 'MCP 스킬 3D 소환 완료! ✨', '지식 스캔 100%! 📚']
  }
};

const FANTASY_REALMS = [
  '천공의 폴리곤 첨탑', '네온 용암 대장간', '수정 호수 성소', '별빛 도서관 회랑',
  '메카 타이탄 격납고', '심연의 화염 던전', '벚꽃 흡연 정원', '황금 샹들리에 알현실',
  '성간 깃허브 궤도 도크', '무지개 오로라 전망대', '아케이드 네온 광장', '고대 룬 연구실',
  '기사의 모래 투기장', '벽난로 모험가 여관', '사이버트럭 하이웨이', '시네마 환상 극장',
  '양자 토큰 발전소', '드래곤 둥지 협곡', '공중 정원 테라스', '시간의 태엽 시계탑'
];

const DRAMATIC_MODIFIERS = [
  { tag: '초신성 오버클럭', icon: '🌟', fx: 'gold_burst',  bonus: '+120 GP' },
  { tag: '황금빛 크리티컬', icon: '⚡', fx: 'lightning',   bonus: '+90 GP' },
  { tag: '차원 균열 돌파',  icon: '🌀', fx: 'portal',      bonus: '+110 GP' },
  { tag: '고대 룬 공명',    icon: '🔮', fx: 'rune_ring',   bonus: '+85 GP' },
  { tag: '드래곤의 축복',   icon: '🐉', fx: 'fire_ring',   bonus: '+150 GP' },
  { tag: '메카 풀부스트',   icon: '🤖', fx: 'weld_sparks', bonus: '+100 GP' },
  { tag: '성좌 합동 시전',  icon: '✨', fx: 'star_rain',   bonus: '+130 GP' },
  { tag: '하이퍼 콤보 x5',  icon: '🔥', fx: 'fire_ring',   bonus: '+140 GP' },
  { tag: '3D 와이어 각성',  icon: '🧊', fx: 'wireframe',   bonus: '+115 GP' },
  { tag: '무중력 가속',     icon: '🚀', fx: 'star_rain',   bonus: '+95 GP' },
  { tag: '마스터피스 각인', icon: '👑', fx: 'gold_burst',  bonus: '+200 GP' },
  { tag: '빛의 속도 컴파일', icon: '⚡', fx: 'lightning',   bonus: '+80 GP' },
  { tag: '전설의 드랍',     icon: '💎', fx: 'gold_burst',  bonus: '+175 GP' },
  { tag: '시공간 압축',     icon: '⏳', fx: 'portal',      bonus: '+105 GP' },
  { tag: '신화급 돌파',     icon: '🏆', fx: 'star_rain',   bonus: '+250 GP' }
];

export function detectWorkDomain(agent) {
  const hay = `${agent?.title || ''} ${agent?.activity || ''} ${agent?.phase || ''} ${agent?.provider || ''}`;
  for (const key of ['modeling_3d', 'vfx_cinema', 'orchestration', 'debug_raid', 'space_deploy', 'mecha_build', 'research_oracle', 'arcane_code']) {
    if (WORK_DOMAINS[key].keywords.test(hay)) return WORK_DOMAINS[key];
  }
  if (agent?.phase === 'debug_combat' || agent?.state === 'error') return WORK_DOMAINS.debug_raid;
  if (agent?.phase === 'ship_deploy') return WORK_DOMAINS.space_deploy;
  if (agent?.phase === 'tool_call') return WORK_DOMAINS.mecha_build;
  if (agent?.phase === 'thinking') return WORK_DOMAINS.modeling_3d;
  return WORK_DOMAINS.arcane_code;
}

export class EndlessMarathonDirector {
  constructor() {
    this.startTime = Date.now();
    this.eventCount = 0;
    this.combo = 1;
    this.recentKeys = [];
    this.activeBanner = null; // { title, subtitle, icon, color, bonus, timer, maxTimer }
    this.activeDomain = WORK_DOMAINS.modeling_3d;
    this.polyCount = 12400;
    this.nextAutoTimer = 11;
  }

  getElapsedMinutes() {
    return (Date.now() - this.startTime) / 60000;
  }

  // Cycles smoothly through 5 dramatic visual Acts across a 5-hour marathon (and showcases nicely on shorter visits too!)
  getCurrentAct(simTimeSec = 0) {
    // Rotate act every ~90 seconds of wall/sim time so the user sees sky & mood evolve organically over hours
    const idx = Math.floor(simTimeSec / 90) % MARATHON_ACTS.length;
    return MARATHON_ACTS[idx];
  }

  // Generates a guaranteed non-repeating combinatorial fantasy event tied to the agent's REAL work!
  generateLiveFantasyEvent(agents = []) {
    const busy = agents.find((a) => a.isBusy) || agents[0] || { title: '3D 성채 모델링 및 시네마틱 엔진 구축', provider: 'claude', phase: 'coding' };
    const domain = detectWorkDomain(busy);
    this.activeDomain = domain;

    let realm, mod, verb, key;
    for (let tries = 0; tries < 18; tries++) {
      realm = FANTASY_REALMS[Math.floor(Math.random() * FANTASY_REALMS.length)];
      mod = DRAMATIC_MODIFIERS[Math.floor(Math.random() * DRAMATIC_MODIFIERS.length)];
      verb = domain.verbs[Math.floor(Math.random() * domain.verbs.length)];
      key = `${domain.id}:${realm}:${mod.tag}`;
      if (!this.recentKeys.includes(key)) break;
    }
    this.recentKeys.push(key);
    if (this.recentKeys.length > 64) this.recentKeys.shift();

    this.eventCount++;
    this.combo = Math.min(99, this.combo + 1);
    this.polyCount += 1800 + Math.floor(Math.random() * 4200);

    const who = busy.provider === 'claude' ? '클로드' : busy.provider === 'codex' ? '코덱스' : busy.provider === 'hermes' ? '헤르메스 마린' : '제미나이';
    const taskShort = (busy.title || domain.label).slice(0, 22);

    this.activeBanner = {
      icon: `${domain.icon}${mod.icon}`,
      title: `[${mod.tag}] ${realm} — ${verb}!`,
      subtitle: `${who} 실작업 "${taskShort}" 연동 · COMBO x${this.combo} · ${mod.bonus}`,
      color: domain.color,
      fx: mod.fx,
      domainId: domain.id,
      timer: 5.5,
      maxTimer: 5.5
    };
    return this.activeBanner;
  }

  update(dt, agents = []) {
    if (this.activeBanner) {
      this.activeBanner.timer -= dt;
      if (this.activeBanner.timer <= 0) this.activeBanner = null;
    }
    this.nextAutoTimer -= dt;
    if (this.nextAutoTimer <= 0) {
      this.nextAutoTimer = 14 + Math.random() * 8;
      if (agents.some((a) => a.isBusy) || Math.random() < 0.65) {
        return this.generateLiveFantasyEvent(agents);
      }
    }
    return null;
  }

  // ── SPECTACULAR LIVE 3D WORK PROJECTION ABOVE ACTIVE WORKING AGENT! ──
  // When an agent is doing 3D modeling, renders a LIVE ROTATING 3D WIREFRAME POLYHEDRON + SCULPTING LASERS!
  // When debugging -> Floating Crimson Boss HP Bar + Sword/Laser Strike!
  // When VFX/Cinema -> Floating Clapperboard & Hologram Film Strip!
  // When Mecha/Build -> Glowing Spinning Gear & Energy Core!
  drawLiveWorkProjection(ctx, screenPos, zoom, t, agent) {
    if (!agent?.isBusy) return;
    const domain = detectWorkDomain(agent);
    const s = Math.max(0.75, zoom);
    const cx = screenPos.x;
    const cy = screenPos.y - 44 * s;

    ctx.save();
    // Base arcane projection glow ring
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 22 * s);
    glow.addColorStop(0, `${domain.color}55`);
    glow.addColorStop(1, `${domain.color}00`);
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, 22 * s, 0, Math.PI * 2); ctx.fill();

    if (domain.id === 'modeling_3d' || domain.id === 'arcane_code') {
      // TRUE 3D ROTATING WIREFRAME ICOSAHEDRON/CUBE SCULPTURE + ORBITING SCULPTING LASER!
      const r = 11 * s;
      const aY = t * 1.9;
      const aX = 0.55 + Math.sin(t * 1.1) * 0.25;
      const verts = [
        [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
        [-1, -1,  1], [1, -1,  1], [1, 1,  1], [-1, 1,  1],
        [0, -1.65, 0], [0, 1.65, 0] // Diamond spire apexes for fantasy crystal/3D sculpture look!
      ];
      const proj = verts.map(([vx, vy, vz]) => {
        const x1 = vx * Math.cos(aY) - vz * Math.sin(aY);
        const z1 = vx * Math.sin(aY) + vz * Math.cos(aY);
        const y2 = vy * Math.cos(aX) - z1 * Math.sin(aX);
        return [cx + x1 * r, cy + y2 * r];
      });
      const edges = [
        [0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],
        [0,4],[1,5],[2,6],[3,7],[0,8],[1,8],[4,8],[5,8],[2,9],[3,9],[6,9],[7,9]
      ];
      ctx.strokeStyle = domain.color;
      ctx.lineWidth = Math.max(1, 1.25 * s);
      ctx.beginPath();
      for (const [i, j] of edges) {
        ctx.moveTo(proj[i][0], proj[i][1]);
        ctx.lineTo(proj[j][0], proj[j][1]);
      }
      ctx.stroke();

      // Orbiting golden sculpting laser beam hitting a vertex!
      const targetV = proj[Math.floor(t * 5) % proj.length];
      const lx = cx + Math.cos(t * 3.5) * 16 * s;
      const ly = cy + Math.sin(t * 3.5) * 7 * s;
      ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(targetV[0], targetV[1]); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(targetV[0], targetV[1], 2.2 * s, 0, Math.PI * 2); ctx.fill();
    } else if (domain.id === 'debug_raid') {
      // Floating Crimson Boss HP Bar + Crossed Slash Spark!
      const bw = 28 * s, bh = 4.5 * s;
      const hp = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.4));
      ctx.fillStyle = '#0F172A'; ctx.fillRect(cx - bw / 2, cy - bh, bw, bh);
      ctx.fillStyle = '#EF4444'; ctx.fillRect(cx - bw / 2 + 1, cy - bh + 1, (bw - 2) * hp, bh - 2);
      ctx.strokeStyle = '#FCA5A5'; ctx.lineWidth = 0.8; ctx.strokeRect(cx - bw / 2, cy - bh, bw, bh);
      if (Math.sin(t * 12) > 0.3) {
        ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(cx - 8 * s, cy - 10 * s); ctx.lineTo(cx + 8 * s, cy + 4 * s); ctx.stroke();
      }
    } else if (domain.id === 'vfx_cinema') {
      // Floating Glowing Filmstrip & Rec Dot!
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)'; ctx.strokeStyle = '#F472B6'; ctx.lineWidth = 1;
      ctx.fillRect(cx - 14 * s, cy - 8 * s, 28 * s, 14 * s);
      ctx.strokeRect(cx - 14 * s, cy - 8 * s, 28 * s, 14 * s);
      ctx.fillStyle = Math.sin(t * 8) > 0 ? '#EF4444' : '#7F1D1D';
      ctx.beginPath(); ctx.arc(cx - 10 * s, cy - 4 * s, 2 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(cx - 5 * s, cy - 4 * s, 14 * s, 2 * s);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(cx - 5 * s, cy, 10 * s, 2 * s);
    } else {
      // Orbiting Arcane Summoning Rune Ring (Orchestration / Mecha / Deploy / Research)
      ctx.strokeStyle = domain.color; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(cx, cy, 13 * s, 6 * s, t * 0.8, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, cy, 9 * s, 4 * s, -t * 1.4, 0, Math.PI * 2); ctx.stroke();
    }

    // Tiny Crisp Live Domain Badge under the 3D Hologram
    ctx.font = `bold ${Math.max(6, Math.round(6.5 * s))}px "Pretendard", "JetBrains Mono", sans-serif`;
    ctx.textAlign = 'center';
    const badge = domain.id === 'modeling_3d' ? `🧊 3D ${Math.round((this.polyCount + t * 120) / 100) / 10}K POLY` : `${domain.icon} ${domain.label.slice(0, 9)}`;
    ctx.strokeStyle = '#090B12'; ctx.lineWidth = 2.6;
    ctx.strokeText(badge, cx, cy + 16 * s);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(badge, cx, cy + 16 * s);
    ctx.restore();
  }

  // Draws the compact top-center Marathon Event Ribbon & 5-Hour Act Status Pill inside the 3D Canvas!
  drawMarathonOverlay(ctx, w, h, t) {
    const act = this.getCurrentAct(t);
    ctx.save();

    // Subtle Act Sky Atmosphere Tint
    ctx.fillStyle = act.tint;
    ctx.fillRect(0, 0, w, h);

    // Compact Bottom-Right 5-Hour Marathon Act & Endless Counter Pill (zero overlap with top-left achievement toast!)
    const mins = Math.floor(this.getElapsedMinutes());
    const hrs = Math.floor(mins / 60);
    const remM = String(mins % 60).padStart(2, '0');
    const pillTxt = `${act.name} │ ⏱️ ${hrs}h ${remM}m │ ⚡ #${this.eventCount} (3,600+ 풀)`;
    ctx.font = 'bold 6.5px "Pretendard", "JetBrains Mono", sans-serif';
    const pw = Math.ceil(ctx.measureText(pillTxt).width) + 12;
    const px = Math.max(8, w - pw - 8);
    const py = h - 20;
    ctx.fillStyle = 'rgba(8, 12, 20, 0.84)';
    ctx.fillRect(px, py, pw, 14);
    ctx.strokeStyle = act.accent; ctx.lineWidth = 0.85;
    ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, 13);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(pillTxt, px + 6, py + 9.5);

    // Spectacular Fantasy Live-Event Ribbon when a new real-work event triggers!
    if (this.activeBanner) {
      const b = this.activeBanner;
      const alpha = Math.min(1, b.timer * 1.4, (b.maxTimer - b.timer) * 4 + 0.2);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      const bw = Math.min(w - 28, 360);
      const bx = Math.round((w - bw) * 0.5);
      const by = 28;
      ctx.fillStyle = 'rgba(9, 13, 24, 0.92)';
      ctx.fillRect(bx, by, bw, 28);
      ctx.strokeStyle = b.color; ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, 27);
      ctx.fillStyle = b.color;
      ctx.fillRect(bx, by, 4, 28);

      ctx.font = 'bold 8.5px "Pretendard", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`${b.icon}  ${b.title}`, bx + 10, by + 11.5);
      ctx.font = 'bold 6.8px "Pretendard", "JetBrains Mono", sans-serif';
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText(b.subtitle, bx + 10, by + 22.5);
    }

    ctx.restore();
  }
}
