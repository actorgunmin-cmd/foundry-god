import { loadAllAssets, BRAND_THEMES } from './sprites.js';
import { PixelOfficeEngine, WORLD_W } from './office.js';
import { pickMicroScene } from './microScenes.js';

const W = 960;
const H = 720; // Exact 4:3 aspect ratio
const DURATION_SEC = 60.0;

const stageCanvas = document.getElementById('stage');
const ctx = stageCanvas.getContext('2d');
const hiddenCanvas = document.getElementById('world-hidden');

// ════════════════════════════════════════════════════════════════
// LUXURY CINEMATIC CYBERPUNK / APPLE-KEYNOTE SYNTH SOUND ENGINE
// (Zero cheesy 8-bit 뽕짝 — deep D-minor sub-bass, filtered pads, crisp percussion & risers!)
// ════════════════════════════════════════════════════════════════
class CinematicAudio {
  constructor() {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.dest = this.ctx.createMediaStreamDestination();

    // Warm master lowpass + gentle bus compressor feel
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.78;
    this.master.connect(this.dest);

    this.beatTimer = null;
    this.step = 0;
  }

  // Deep lush filtered synth chord pad (D-minor cinematic progression: Dm9 -> Bbmaj7 -> C6 -> Am7)
  playPadChord(freqs, dur = 3.9, vol = 0.055) {
    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + dur * 0.55);
    filter.frequency.exponentialRampToValueAtTime(520, now + dur);
    filter.Q.value = 1.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.65);
    g.gain.setValueAtTime(vol * 0.88, now + dur - 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    filter.connect(g);
    g.connect(this.master);

    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 9, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  }

  // Deep punchy cinematic sub-kick
  kick(vol = 0.24) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.14);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // Tight modern electronic hat tick
  hat(vol = 0.03) {
    const now = this.ctx.currentTime;
    const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.04), this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6800;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(hp); hp.connect(g); g.connect(this.master);
    src.start(now);
  }

  // Subtle dark bass pulse (D2 / Bb1 / C2 / A1)
  subBass(freq, dur = 0.22, vol = 0.14) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280, now);
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(lp); lp.connect(g); g.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  // Crisp glass arpeggio pluck (modern tech commercial vibe, NOT 8-bit melody)
  glassPluck(freq, vol = 0.042) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    osc.connect(g); g.connect(this.master);
    osc.start(now); osc.stop(now + 0.34);
  }

  startScore() {
    // 116 BPM (16th note ~ 129ms) dark sleek D-minor tech cinema groove!
    const chords = [
      { bass: 73.42,  pad: [146.83, 220.00, 261.63, 329.63, 349.23], arp: [587.33, 659.25, 880.00, 659.25] }, // Dm9
      { bass: 58.27,  pad: [116.54, 174.61, 220.00, 293.66, 349.23], arp: [587.33, 698.46, 880.00, 698.46] }, // Bbmaj7
      { bass: 65.41,  pad: [130.81, 196.00, 261.63, 293.66, 329.63], arp: [523.25, 659.25, 783.99, 659.25] }, // Cadd9
      { bass: 55.00,  pad: [110.00, 164.81, 220.00, 261.63, 329.63], arp: [523.25, 659.25, 880.00, 783.99] }  // Am7
    ];

    this.beatTimer = setInterval(() => {
      const bar = Math.floor(this.step / 16) % chords.length;
      const pos = this.step % 16;
      const ch = chords[bar];

      if (pos === 0) this.playPadChord(ch.pad, 2.25, 0.042);

      // Keep first 2 bars ambient during T3 chat typing, then drop the sleek pulse!
      if (this.step >= 32) {
        if (pos === 0 || pos === 8 || (pos === 14 && bar % 2 === 1)) this.kick(0.22);
        if (pos % 4 === 2) this.hat(0.028);
        if (pos % 2 === 0) this.subBass(ch.bass, 0.19, pos % 4 === 0 ? 0.13 : 0.08);
        if (pos === 0 || pos === 3 || pos === 6 || pos === 10) {
          this.glassPluck(ch.arp[Math.floor(pos / 3) % ch.arp.length], 0.036);
        }
      } else {
        // Minimal atmospheric sub pulse during opening T3 chat typing
        if (pos === 0) this.subBass(ch.bass, 0.55, 0.09);
      }
      this.step++;
    }, 129);
  }

  stopScore() { if (this.beatTimer) clearInterval(this.beatTimer); }

  // Tactile mechanical keyboard tick
  keyTick() {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400 + Math.random() * 500, now);
    g.gain.setValueAtTime(0.025, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    osc.connect(g); g.connect(this.master);
    osc.start(now); osc.stop(now + 0.022);
  }

  // Sleek Apple-style send chime
  sendChime() {
    this.glassPluck(587.33, 0.07);
    setTimeout(() => this.glassPluck(880.0, 0.07), 75);
  }

  // Deep cinematic BWAAAM impact (for dissolve, flood, meteor collapse!)
  boom(vol = 0.28) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, now);
    lp.frequency.exponentialRampToValueAtTime(55, now + 0.85);
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.85);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
    osc.connect(lp); lp.connect(g); g.connect(this.master);
    osc.start(now); osc.stop(now + 0.95);
  }

  // Filtered water rush noise for Token Flood!
  waterRush() {
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 1.1);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1400, now + 0.5);
    bp.frequency.exponentialRampToValueAtTime(520, now + 1.1);
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    src.connect(bp); bp.connect(g); g.connect(this.master);
    src.start(now);
  }

  // Crisp uplifting harmonic shimmer for roof rebuild / resolution
  resolveShimmer() {
    [587.33, 739.99, 880.0, 1174.66].forEach((f, i) => {
      setTimeout(() => this.glassPluck(f, 0.065), i * 80);
    });
  }
}

function drawRoundedRect(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

function buildTrailerState(phase = 'active') {
  const nowIso = new Date().toISOString();
  const busy = phase !== 'idle';
  const done = phase === 'done';
  return {
    ok: true,
    timestamp: nowIso,
    worldStatus: { weather: 'sunny', roofIntegrity: 100, tokenBurnRate: 25, floodTarget: 0, maxCtx: 42 },
    agents: [
      {
        id: 'tr-claude-1', title: '로토 세 지역 확인 · 손·신발 패치', project: '쇼헤이_공유용_1201',
        provider: 'claude', model: 'Claude Opus 5.5', state: done ? 'celebrating' : busy ? 'delegating' : 'ready',
        isBusy: busy && !done, isSubagent: false, contextPct: 84, mission: 'vfx_roto',
        activity: { action: 'delegating', icon: '🎬', label: 'Higgsfield 로컬 패치', detail: 'mcp__higgsfield__patch' },
        updatedAt: nowIso, ageSec: 1
      },
      {
        id: 'tr-gemini-1', title: 'AI 이미지 3D 구현 (Three.js + Skill)', project: '3D 포지',
        provider: 'gemini', model: 'Gemini 4 Neon', state: done ? 'celebrating' : busy ? 'working' : 'ready',
        isBusy: busy && !done, isSubagent: false, contextPct: 72, mission: 'skill_3d',
        activity: { action: 'tool', icon: '🧊', label: 'Three.js + SKILL.md', detail: 'WebGLRenderer · Shader' },
        updatedAt: nowIso, ageSec: 1
      },
      {
        id: 'tr-codex-1', title: '테슬라 씬 빌드 & 깃허브 PR 푸시', project: '플레어유',
        provider: 'codex', model: 'GPT 6.2 Sol', state: done ? 'celebrating' : busy ? 'working' : 'ready',
        isBusy: busy && !done, isSubagent: false, contextPct: 58, mission: 'github',
        activity: { action: 'terminal', icon: '🐙', label: 'git push origin main', detail: 'CI 4/4 Passed' },
        updatedAt: nowIso, ageSec: 2
      },
      {
        id: 'tr-claude-2', title: '종이꽃 언덕 · 꼭대기마을 색감 LUT', project: '플레어유',
        provider: 'claude', model: 'Claude Opus 5.5', state: done ? 'celebrating' : busy ? 'working' : 'ready',
        isBusy: busy && !done, isSubagent: false, contextPct: 62, mission: 'paper_hill',
        activity: { action: 'coding', icon: '🌸', label: '종이꽃 언덕 LUT 보정', detail: 'Lift/Gamma/Gain' },
        updatedAt: nowIso, ageSec: 3
      },
      {
        id: 'tr-gemini-2', title: '서울 배경 추리소설 시티 느와르', project: '스토리보드',
        provider: 'gemini', model: 'Gemini 4 Neon', state: 'ready', isBusy: false, isSubagent: false,
        contextPct: 34, mission: 'seoul_noir',
        activity: { action: 'thinking', icon: '🕵️', label: '서울 느와르 씬 구상', detail: 'N서울타워' },
        updatedAt: nowIso, ageSec: 40
      },
      {
        id: 'tr-codex-2', title: 'CR77 마이크 · 오디오 EQ 마스터링', project: '오디오',
        provider: 'codex', model: 'GPT 6.2 Sol', state: 'ready', isBusy: false, isSubagent: false,
        contextPct: 28, mission: 'audio_studio',
        activity: { action: 'tool', icon: '🎧', label: 'CR77 16-Band EQ', detail: 'Audio Interface' },
        updatedAt: nowIso, ageSec: 60
      }
    ],
    subagents: busy ? [
      {
        id: 'tr-sub-opus', title: 'Opus AI 국소 패치 (손·신발)', project: '쇼헤이_공유용_1201',
        provider: 'claude', model: 'Claude Opus 5.5', state: done ? 'celebrating' : 'working',
        isBusy: !done, isSubagent: true, parentThreadId: 'tr-claude-1', contextPct: 92, mission: 'vfx_roto',
        activity: { action: 'tool', icon: '🎬', label: 'Higgsfield 손·신발 패치', detail: 'mcp__higgsfield__edit' },
        updatedAt: nowIso, ageSec: 1
      }
    ] : [],
    feed: [],
    summary: { working: busy ? 5 : 0, activeSubagents: busy ? 1 : 0, ready: 2, todayRuns: 72 }
  };
}

// ════════════════════════════════════════════════════════════════
// ACT 1 (0:00 -> 0:09.2): AUTHENTIC T3 CODE REAL CHAT UI -> SMOOTH CROSS-DISSOLVE!
// ════════════════════════════════════════════════════════════════
function drawRealT3ChatDissolve(t, audio, flags) {
  if (t >= 9.4) return;
  // Smooth dissolve out from 7.8s -> 9.4s with gentle zoom-in into the world!
  const dissolve = t > 7.8 ? Math.max(0, 1 - (t - 7.8) / 1.6) : 1;
  const zoom = t > 7.8 ? 1 + (1 - dissolve) * 0.08 : 1;

  ctx.save();
  ctx.globalAlpha = dissolve;
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -H / 2);

  // Authentic T3 Code App Shell (#0E0F12 dark obsidian)
  ctx.fillStyle = '#0E0F13';
  ctx.fillRect(0, 0, W, H);

  // Left T3 Sidebar (216px wide)
  ctx.fillStyle = '#12141A';
  ctx.fillRect(0, 0, 216, H);
  ctx.fillStyle = '#1F232E';
  ctx.fillRect(216, 0, 1, H);

  // Window traffic dots + "T3 Code" header
  const dots = ['#EF4444', '#F59E0B', '#22C55E'];
  dots.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(20 + i * 16, 22, 4.5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText('T3 Code', 72, 26);

  // Sidebar Projects & Real Threads!
  const sidebarItems = [
    { head: true,  label: 'PROJECTS' },
    { active: true,  prov: 'claude', title: '쇼헤이_공유용_1201', sub: '로토 세 지역 확인' },
    { active: false, prov: 'gemini', title: '3D Skill Forge',     sub: 'AI 이미지 3D (Three.js)' },
    { active: false, prov: 'codex',  title: '플레어유',            sub: '깃허브 PR · 테슬라 빌드' },
    { active: false, prov: 'claude', title: '종이꽃 언덕',         sub: '꼭대기마을 · 연필마을 LUT' },
    { active: false, prov: 'codex',  title: 'CR77 사운드 부스',    sub: '마이크 · 16밴드 EQ' },
    { active: false, prov: 'gemini', title: '서울 느와르',         sub: '서울 배경 추리소설' }
  ];

  let sy = 58;
  for (const it of sidebarItems) {
    if (it.head) {
      ctx.fillStyle = '#64748B';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText(it.label, 16, sy);
      sy += 18;
      continue;
    }
    const th = BRAND_THEMES[it.prov];
    if (it.active) {
      drawRoundedRect(ctx, 10, sy - 4, 196, 46, 7);
      ctx.fillStyle = '#1D212C';
      ctx.fill();
      ctx.strokeStyle = '#2E3446';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = th.primary;
    ctx.beginPath(); ctx.arc(24, sy + 12, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F1F5F9';
    ctx.font = '700 12px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(it.title, 34, sy + 16);
    ctx.fillStyle = '#64748B';
    ctx.font = '500 10.5px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(it.sub, 34, sy + 32);
    sy += 54;
  }

  // Main T3 Chat Column (x = 217 .. 960)
  ctx.fillStyle = '#161922';
  ctx.fillRect(217, 0, W - 217, 46);
  ctx.fillStyle = '#1F232E';
  ctx.fillRect(217, 46, W - 217, 1);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 14px "Pretendard", sans-serif';
  ctx.fillText('멀티 에이전트 오케스트레이션 — Higgsfield MCP × Three.js', 240, 28);

  // Live Multi-Agent Message Bubbles Appearing in Real T3 Chat Thread!
  const messages = [
    {
      at: 0.4, role: 'user',
      text: '힉스필드 MCP 스킬 불러오고, Three.js 3D 씬 + 쇼헤이 로토 패치 + 종이꽃 언덕 색감 + 깃허브 PR까지 클로드·제미나이·코덱스 동시에 돌려줘!'
    },
    {
      at: 2.3, role: 'agent', prov: 'claude', model: 'Claude Opus 5.5',
      tools: [
        '▸ read_file   skills/higgsfield-mcp/SKILL.md',
        '▸ mcp_call    mcp__higgsfield__local_patch({ target: "손·신발" })',
        '▸ subagent    Opus AI 국소 패치 (손·신발) spawned'
      ],
      reply: 'Higgsfield MCP 스킬 로드 완료. VFX 로토 스테이지와 종이꽃 언덕 LUT 작업 시작합니다.'
    },
    {
      at: 4.1, role: 'agent', prov: 'gemini', model: 'Gemini 4 Neon',
      tools: [
        '▸ load_lib    three.js (WebGLRenderer · MeshStandardMaterial · Rigging)',
        '▸ mcp_call    mcp__higgsfield__generate_3d({ mode: "3D Skill Game" })'
      ],
      reply: 'Three.js 3D 하이퍼큐브 · 1인칭 뉴럴 바이저 · 우주 시네마틱 씬 렌더링 가동!'
    },
    {
      at: 5.8, role: 'agent', prov: 'codex', model: 'Codex · GPT 6.2',
      tools: [
        '▸ terminal    npm run build && git push origin feat/higgsfield-3d'
      ],
      reply: '테슬라 빌드 파이프라인 & GitHub 오비탈 도크 CI/CD 검증 진입!'
    }
  ];

  let my = 68;
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    if (t < m.at) continue;
    if (!flags[`msg${i}`]) {
      flags[`msg${i}`] = true;
      audio.sendChime();
    }

    if (m.role === 'user') {
      // Typing effect on user prompt bubble
      const chars = Math.min(m.text.length, Math.floor((t - m.at) * 68));
      if (chars > (flags.uChars || 0)) { flags.uChars = chars; if (chars % 3 === 0) audio.keyTick(); }
      const shown = m.text.slice(0, chars);

      drawRoundedRect(ctx, 290, my, 636, 70, 12);
      ctx.fillStyle = '#232838';
      ctx.fill();
      ctx.strokeStyle = '#3B4258';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.fillText('YOU · COMMAND', 308, my + 20);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 13.5px "Pretendard", "Malgun Gothic", sans-serif';
      // Wrap cleanly onto 2 lines
      ctx.fillText(shown.slice(0, 44), 308, my + 42);
      if (shown.length > 44) ctx.fillText(shown.slice(44), 308, my + 60);
      my += 84;
    } else {
      const th = BRAND_THEMES[m.prov];
      const boxH = 54 + m.tools.length * 22;
      drawRoundedRect(ctx, 240, my, 686, boxH, 10);
      ctx.fillStyle = '#141720';
      ctx.fill();
      ctx.strokeStyle = th.primary;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Provider badge
      ctx.fillStyle = th.light;
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText(`${th.glyph} ${m.model}`, 256, my + 20);
      ctx.fillStyle = '#4ADE80';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.fillText('● RUNNING', 435, my + 20);

      // Exact Tool / Skill / Three.js / MCP accordion pills!
      m.tools.forEach((toolLine, ti) => {
        const ty = my + 30 + ti * 22;
        drawRoundedRect(ctx, 256, ty, 654, 18, 4);
        ctx.fillStyle = '#0B0D12';
        ctx.fill();
        ctx.fillStyle = '#A3E635';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillText(toolLine, 264, ty + 13);
      });

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 12px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText(m.reply, 256, my + boxH - 10);
      my += boxH + 12;
    }
  }

  // Bottom T3 Composer Bar
  drawRoundedRect(ctx, 240, H - 64, 686, 46, 10);
  ctx.fillStyle = '#171A24';
  ctx.fill();
  ctx.strokeStyle = '#2D3448';
  ctx.stroke();
  ctx.fillStyle = '#64748B';
  ctx.font = '600 12px "Pretendard", sans-serif';
  ctx.fillText('⚡ 3개 에이전트 동시 실행 중 — 실시간 픽셀 파운드리로 디졸브...', 258, H - 36);

  ctx.restore();
}

// ════════════════════════════════════════════════════════════════
// DIEGETIC PROCESS / CONTEXT / CAUSE-EFFECT TELEMETRY OVERLAY
// Clearly explains WHAT skills/Three.js/MCP are running & WHY flood/collapse/rebuild happen!
// ════════════════════════════════════════════════════════════════
function drawProcessOverlay(t, telemetry) {
  if (!telemetry) return;

  // 1. Sleek Top-Left Process Card (inside game canvas, clean translucent glass)
  ctx.save();
  const px = 18, py = 78, pw = 356, ph = telemetry.cause ? 98 : 74;
  drawRoundedRect(ctx, px, py, pw, ph, 8);
  ctx.fillStyle = 'rgba(7, 11, 14, 0.86)';
  ctx.fill();
  ctx.strokeStyle = telemetry.accent || '#76B900';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Header line: Current Step + Live Context Tokens
  ctx.fillStyle = telemetry.accent || '#BEF264';
  ctx.font = 'bold 11px "JetBrains Mono", monospace';
  ctx.fillText(telemetry.kicker, px + 12, py + 20);

  ctx.textAlign = 'right';
  ctx.fillStyle = telemetry.hot ? '#FCA5A5' : '#94A3B8';
  ctx.fillText(telemetry.tokens, px + pw - 12, py + 20);
  ctx.textAlign = 'left';

  // Exact Technical Steps (SKILL.md, three.js, Higgsfield MCP, etc.)
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 12.5px "JetBrains Mono", "Pretendard", sans-serif';
  ctx.fillText(telemetry.line1, px + 12, py + 43);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 11.5px "JetBrains Mono", "Pretendard", sans-serif';
  ctx.fillText(telemetry.line2, px + 12, py + 62);

  // Explicit Cause -> Effect Badge (e.g. WHY water floods / WHY roof collapses / WHY it rebuilds!)
  if (telemetry.cause) {
    drawRoundedRect(ctx, px + 10, py + 70, pw - 20, 21, 4);
    ctx.fillStyle = telemetry.causeBg || 'rgba(56, 189, 248, 0.22)';
    ctx.fill();
    ctx.fillStyle = telemetry.causeCol || '#E0F2FE';
    ctx.font = '800 11px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(telemetry.cause, px + 18, py + 84);
  }
  ctx.restore();
}

function draw4x3Frame(t, engine, assets, captionTitle, captionSub, statusPill, telemetry, tokenStats) {
  ctx.fillStyle = '#050807';
  ctx.fillRect(0, 0, W, H);

  // Top Minimal Steam Status Strip (64px)
  ctx.fillStyle = '#080E0B';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#1E3126';
  ctx.fillRect(0, 62, W, 2);

  const pillCol = statusPill.color || '#76B900';
  drawRoundedRect(ctx, 18, 14, 346, 36, 8);
  ctx.fillStyle = 'rgba(12, 20, 16, 0.95)';
  ctx.fill();
  ctx.strokeStyle = pillCol;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 14.5px "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText(statusPill.text, 32, 37);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#BEF264';
  ctx.font = 'bold 12px "Press Start 2P", monospace';
  ctx.fillText(captionTitle, W - 20, 31);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 12px "Pretendard", "Malgun Gothic", sans-serif';
  ctx.fillText(captionSub, W - 20, 50);
  ctx.textAlign = 'left';

  // Center Crisp Pixel World Viewport (960 x 548)
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(hiddenCanvas, 0, 0, hiddenCanvas.width, hiddenCanvas.height, 0, 64, W, 548);

  // Diegetic Process / Context / Cause-Effect Overlay!
  if (t >= 8.2 && t < 54.6) {
    drawProcessOverlay(t, telemetry);
  }

  // Bottom Compact 3-Agent Live RPG Party Bar (108px)
  ctx.fillStyle = '#080E0B';
  ctx.fillRect(0, 612, W, 108);
  ctx.fillStyle = '#2B4636';
  ctx.fillRect(0, 612, W, 2);

  const cards = [
    { provider: 'claude', name: 'CLAUDE Opus 5.5', task: tokenStats.claudeTask, ctx: tokenStats.claudeCtx },
    { provider: 'gemini', name: 'GEMINI 4 Neon',   task: tokenStats.geminiTask, ctx: tokenStats.geminiCtx },
    { provider: 'codex',  name: 'CODEX GPT 6.2',   task: tokenStats.codexTask,  ctx: tokenStats.codexCtx  }
  ];

  cards.forEach((c, idx) => {
    const theme = BRAND_THEMES[c.provider];
    const cx = 18 + idx * 314, cy = 624, cw = 296, ch = 82;
    drawRoundedRect(ctx, cx, cy, cw, ch, 8);
    ctx.fillStyle = '#101915';
    ctx.fill();
    ctx.strokeStyle = theme.primary;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    drawRoundedRect(ctx, cx + 10, cy + 12, 56, 56, 6);
    ctx.fillStyle = '#060B09';
    ctx.fill();
    ctx.strokeStyle = theme.primary;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const sheet = assets?.characters?.[c.provider]?.[0]?.sheet;
    if (sheet) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sheet, 16, 4, 16, 18, cx + 13, cy + 14, 50, 54);
    }

    ctx.fillStyle = theme.light;
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText(`${theme.glyph} ${c.name}`, cx + 76, cy + 28);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '700 11.5px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(c.task, cx + 76, cy + 48);

    ctx.fillStyle = '#070C0A';
    ctx.fillRect(cx + 76, cy + 58, 130, 8);
    ctx.fillStyle = c.ctx >= 82 ? '#EF4444' : c.ctx >= 60 ? '#F59E0B' : '#76B900';
    ctx.fillRect(cx + 76, cy + 58, Math.round(130 * (c.ctx / 100)), 8);

    ctx.fillStyle = c.ctx >= 82 ? '#FCA5A5' : '#BEF264';
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.fillText(`CTX ${c.ctx}%`, cx + 214, cy + 66);
  });

  // Grand Higgsfield MCP Commercial End Card (54.6s -> 60s)
  if (t >= 54.6) {
    const a = Math.min(1, (t - 54.6) / 0.9);
    ctx.save();
    ctx.globalAlpha = a * 0.92;
    drawRoundedRect(ctx, 120, 175, W - 240, 300, 14);
    ctx.fillStyle = '#060B09';
    ctx.fill();
    ctx.strokeStyle = '#76B900';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#A3E635';
    ctx.font = 'bold 11px "Press Start 2P", monospace';
    ctx.fillText('AI CREATIVE WORKFLOW · LEVEL UP', W / 2, 224);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 31px "Press Start 2P", monospace';
    ctx.fillText('HIGGSFIELD MCP', W / 2, 286);

    ctx.fillStyle = '#BEF264';
    ctx.font = '800 22px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText('프롬프트 한 줄로, 모든 세계를 만든다.', W / 2, 336);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 13.5px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText('166종 마이크로 씬 · 15종 카메오(드래곤·골롬·해리포터·마린) · 15개 월드', W / 2, 376);

    drawRoundedRect(ctx, W / 2 - 255, 404, 510, 42, 8);
    ctx.fillStyle = 'rgba(118, 185, 0, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 12.5px "JetBrains Mono", monospace';
    ctx.fillText('✳ CLAUDE × ✦ GEMINI × >_ CODEX × 🔫 HERMES · MCP READY', W / 2, 430);
    ctx.textAlign = 'left';
    ctx.restore();
  }
}

async function runTrailer() {
  const assets = await loadAllAssets();
  const audio = new CinematicAudio();

  const engine = new PixelOfficeEngine(hiddenCanvas, assets, {});
  engine.syncState(buildTrailerState('idle'));
  engine.start();

  const videoStream = stageCanvas.captureStream(30);
  const combinedStream = new MediaStream([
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
  console.log('[TRAILER] Recording with:', picked.mime || 'default');

  const chunks = [];
  const recorder = new MediaRecorder(combinedStream, {
    ...(picked.mime ? { mimeType: picked.mime } : {}),
    videoBitsPerSecond: 4_800_000,
    audioBitsPerSecond: 128_000
  });
  recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

  const uploadDone = new Promise((resolve) => {
    recorder.onstop = async () => {
      audio.stopScore();
      const blob = new Blob(chunks, { type: picked.mime || 'video/webm' });
      console.log('[TRAILER] Uploading blob size:', blob.size);
      const res = await fetch(`/api/save-trailer?ext=${picked.ext}`, { method: 'POST', body: blob });
      const json = await res.json();
      console.log('[TRAILER_DONE]', JSON.stringify(json));
      document.title = 'TRAILER_DONE';
      resolve(json);
    };
  });

  await audio.ctx.resume().catch(() => {});
  audio.startScore();
  recorder.start(500);

  const startMs = performance.now();
  const fired = new Set();
  const chatFlags = {};
  const once = (key, fn) => { if (!fired.has(key)) { fired.add(key); fn(); } };

  // World Showcase Montage (35.5s -> 54.5s) — Featuring 166 Multi-Angle Micro-Scenes, Hermes Marine, Dragon, Gollum, Harry Potter & Higgsfield MCP!
  const montage = [
    {
      at: 35.5, world: 'micro_stage', microPick: ['thinking', 'gollum'], title: '166 MICRO-SCENES', sub: '골롬 동굴 (레터박스 컷인) · 생각 52종',
      pill: '💍 골롬의 마이 프레셔스 토큰!', col: '#FACC15',
      tel: {
        kicker: 'THINKING PHASE · 52 UNIQUE SCENES', tokens: '94,200 / 200K tok', accent: '#FACC15',
        line1: 'PHASE: thinking → pickMicroScene("precious-token")',
        line2: 'CAMERA: Letterbox Cut-In · 6 Angles Supported',
        cause: '💍 컨텍스트 토큰 폭증 추론 중 → 골롬 동굴 컷인 발동!'
      }
    },
    {
      at: 38.2, world: 'bug_arena', title: 'HERMES MARINE RAID', sub: '헤르메스 스페이스 마린 · 가우스 소총 보스전',
      pill: '🔫 헤르메스 마린 버그 소탕!', col: '#3B82F6',
      tel: {
        kicker: 'HERMES MARINE · DEBUG COMBAT', tokens: '108,400 / 200K tok', accent: '#3B82F6',
        line1: 'DROP_POD.deploy("Hermes_Marine", stimpack: ON)',
        line2: 'Target: Twin-Headed Merge Conflict Beetle Boss',
        cause: '🔫 디버그·충돌 감지 → 헤르메스 마린 가우스 소총 지원사격!'
      }
    },
    {
      at: 40.9, world: 'magic_academy', title: 'HARRY POTTER MAGIC', sub: '마법 학원 대연회장 · 빗자루 골든 스니치 추격',
      pill: '⚡ 해리포터 & 골든 스니치!', col: '#F59E0B',
      tel: {
        kicker: 'TOOL CALL · 32 SUMMON SCENES', tokens: '116,800 / 200K tok', accent: '#F59E0B',
        line1: 'CAST("Wingardium Refactorosa") → CACHE HIT!',
        line2: 'World: Magic Academy · Floating Candles + Snitch',
        cause: '⚡ 고속 스킬 호출 + 캐시 적중 → 해리포터 마법 빗자루 출현!'
      }
    },
    {
      at: 43.4, world: 'hq', cameo: 'dragon', weather: 'blackhole', title: 'DRAGON & BLACK HOLE', sub: '파이어 드래곤 난입 & 컴팩션 도시락 구출!',
      pill: '🐉 드래곤 + 🕳️ 블랙홀 도시락!', col: '#EF4444',
      tel: {
        kicker: 'COMPACTION + RANDOM ENCOUNTER', tokens: '154,000 / 200K tok', accent: '#EF4444',
        line1: 'EVENT: compaction → BlackHole(lunchbox: rescue)',
        line2: 'CAMEO: Ancient Fire Dragon swoops Blackwell Core',
        cause: '🐉 GPU 고부하 열기에 드래곤 강림 + 컴팩션 블랙홀 동시 발동!'
      }
    },
    {
      at: 46.2, world: 'higgs_cinema', title: 'HIGGSFIELD CINEMA', sub: '심야 영사기 시사회관 · 팝콘 폭죽 상영!',
      pill: '🎥 힉스필드 심야 시사회관', col: '#A855F7',
      tel: {
        kicker: 'HIGGSFIELD MCP · PREMIERE', tokens: '122,100 / 200K tok', accent: '#A855F7',
        line1: 'mcp__higgsfield__render({ ratio: "4:3", fps: 60 })',
        line2: 'Premiere Theater · Popcorn & Live Reel Switcher',
        cause: '🎥 Higgsfield MCP 생성 완료 → 심야 시사회관 상영 시작!'
      }
    },
    {
      at: 48.8, world: 'memory_vault', title: '3D MEMORY VAULT', sub: '기억 압축 수정금고 · Three.js 8면체 결정',
      pill: '💎 3D 기억 수정금고', col: '#38BDF8',
      tel: {
        kicker: 'THREE.JS 3D · MEMORY CRYSTAL', tokens: '91,000 / 200K tok', accent: '#38BDF8',
        line1: 'MemoryVault.crystalize(session) → Octahedron 3D',
        line2: 'Mirror Water Reflection · Persistent RPG Save',
        cause: '💎 압축된 기억을 3D 8면체 수정으로 영구 보존 중!'
      }
    },
    {
      at: 51.2, world: 'vfx_roto', title: 'VFX ROTO & GITHUB', sub: '쇼헤이 로토 패치 · 종이꽃 · CR77 · 깃허브',
      pill: '🎬 15개 전용 프로젝트 월드!', col: '#22C55E',
      tel: {
        kicker: '15 PERSONALIZED WORLDS', tokens: '76,400 / 200K tok', accent: '#22C55E',
        line1: 'Worlds: VFX · 종이꽃 · CR77 · 서울 · 우주 · 테슬라 · 깃허브',
        line2: 'RPG Desk Lv.1→Lv.5 · 33 Steam Achievements',
        cause: '🎬 실제 대화 섹션마다 전용 세계관 + 166종 마이크로 씬 연동!'
      }
    },
    {
      at: 53.0, world: 'hq', cameo: 'hermes_marine', weather: 'rebuilding', title: 'FOUNDRY GOD READY', sub: 'PC 3rd 모니터 · 아이폰 실시간 접속',
      pill: '🏆 신전 완성 · 실시간 가동!', col: '#76B900',
      tel: {
        kicker: 'CLAUDE × GEMINI × CODEX × HERMES', tokens: '48,000 / 200K tok', accent: '#76B900',
        line1: 'Live SQLite SSE · 10 God Powers · 15 Cameos',
        line2: '166 Micro-Scenes · 6 Camera Angles · Zero Lag',
        cause: '🏆 무슨 작업 중이고 왜 이 그래픽인지 실시간 완벽 시각화!'
      }
    }
  ];

  function frame() {
    const t = (performance.now() - startMs) / 1000;

    let captionTitle = 'T3 CODE LIVE';
    let captionSub = '클로드 · 제미나이 · 코덱스 오케스트레이션';
    let statusPill = { text: '⚡ T3 채팅에서 작업 하달 중', color: '#76B900' };
    let telemetry = null;
    const tokenStats = {
      claudeTask: 'SKILL.md → Higgsfield 로토', claudeCtx: 48,
      geminiTask: 'Three.js 3D 메쉬 + 리깅',      geminiCtx: 42,
      codexTask:  '빌드 · 깃허브 PR 준비',         codexCtx: 36
    };

    // ── ACT 1 -> ACT 2: T3 CHAT DISSOLVES INTO THREE.JS / HIGGSFIELD MCP 3D SKILL FORGE (7.6s -> 15.0s) ──
    if (t >= 7.6) {
      once('dissolve-3d', () => {
        engine.syncState(buildTrailerState('active'));
        engine.setCameraMode('skill_3d');
        audio.boom(0.24);
      });
    }

    if (t >= 8.0 && t < 15.0) {
      const tokCount = Math.round(32000 + (t - 8.0) * 6500);
      captionTitle = 'HIGGSFIELD 3D SKILL';
      captionSub = 'SKILL.md + Three.js 3D 엔진 실시간 로딩';
      statusPill = { text: '🧊 SKILL.md · Three.js 3D 변신!', color: '#4F9EFF' };
      telemetry = {
        kicker: 'SKILL & THREE.JS PIPELINE',
        tokens: `${tokCount.toLocaleString()} / 200K tok`,
        accent: '#4F9EFF',
        line1: 'READ skills/higgsfield-3d/SKILL.md → OK',
        line2: 'IMPORT three.js (WebGL · PBR · Skeleton Rig)',
        cause: '🧊 스킬을 불러오며 2D 캐릭터가 3D 게임 엔진으로 변신!',
        causeBg: 'rgba(79, 158, 255, 0.22)',
        causeCol: '#DBEAFE'
      };
      tokenStats.geminiCtx = 64;
    }

    // ── ACT 3: HQ FOUNDRY + GOD HAND GRAB + TOKEN FLOOD WITH EXPLICIT CAUSE! (15.0s -> 23.0s) ──
    else if (t >= 15.0 && t < 23.0) {
      once('enter-hq', () => {
        engine.setCameraMode('hq');
        engine.jensen.quote = '서브에이전트 4명 동시 투입! 토큰 급증 중!!';
        engine.jensen.quoteTimer = 4.0;
      });

      // God Hand grabs Codex briefly (15.6s -> 17.4s)
      if (t >= 15.6 && t < 17.4) {
        const codex = engine.actors.get('tr-codex-1');
        if (codex) {
          once('grab', () => {
            engine.grabbed = { type: 'actor', entity: codex, moved: true };
            codex.emote = '으악 신이시여 내려주세요!! 😱';
            codex.emoteTimer = 2.0;
            audio.sendChime();
          });
          const p = (t - 15.6) / 1.8;
          codex.x = 165 + Math.sin(p * Math.PI * 2) * 42;
          codex.y = 100 + Math.cos(p * Math.PI) * 16;
          codex.z = 22;
          engine.pointer = { x: codex.x + 8, y: codex.y, down: true, inside: true };
        }
      } else if (t >= 17.4) {
        once('drop', () => {
          if (engine.grabbed) {
            const ent = engine.grabbed.entity;
            engine.grabbed = null;
            ent.vz = -15;
            engine.vfx.burst(ent.x + 8, ent.y + 12, '#94A3B8', 10, { speed: 30, gravity: 70 });
          }
        });
      }

      // TOKEN BURST -> COOLING PIPE BURSTS -> FLOOD! (17.8s -> 23.0s)
      if (t >= 17.8) {
        once('flood', () => {
          engine.setWeatherOverride('flood');
          audio.boom(0.22);
          audio.waterRush();
        });
        const tok = Math.min(194800, Math.round(98000 + (t - 17.8) * 24000));
        captionTitle = 'TOKEN BURST FLOOD';
        captionSub = '토큰 급속 소비 → 냉각 파이프 파열 홍수!';
        statusPill = { text: '🌊 토큰 폭주 (+14,200 tok/s) · 침수!', color: '#38BDF8' };
        telemetry = {
          kicker: '⚠ CONTEXT SURGE · SUBAGENTS ×4',
          tokens: `${tok.toLocaleString()} / 200K (97%!)`,
          accent: '#38BDF8',
          hot: true,
          line1: 'BURN RATE: +14,200 tok/s ▲▲▲ (병렬 툴 폭주)',
          line2: 'COOLING PIPE PRESSURE: 198% → PIPE RUPTURE!',
          cause: '🌊 원인: 토큰 급격 소비 → 냉각수 파이프 파열로 홍수 발생!',
          causeBg: 'rgba(14, 165, 233, 0.28)',
          causeCol: '#E0F2FE'
        };
        tokenStats.claudeCtx = 96;
        tokenStats.geminiCtx = 92;
        tokenStats.codexCtx = 88;
        tokenStats.claudeTask = '🌊 토큰 폭주! 어푸어푸!';
      } else {
        captionTitle = 'GOD HAND CONTROL';
        captionSub = '신의 손으로 에이전트 직접 지휘';
        statusPill = { text: '🖐️ 신의 손 · 파운드리 지휘 중', color: '#FACC15' };
        telemetry = {
          kicker: 'LIVE ORCHESTRATION · 4 AGENTS',
          tokens: '84,500 / 200K tok',
          accent: '#FACC15',
          line1: 'PARALLEL: Claude(VFX) + Gemini(3D) + Codex(Git)',
          line2: 'GOD HAND: Drag & Drop 에이전트 직접 배치',
          cause: '🖐️ 신이 직접 에이전트를 들어 작업 위치로 투입!'
        };
      }
    }

    // ── ACT 4: AUTO-COMPACT DRAINS WATER -> 4x ERROR LOOP CAUSES ROOF COLLAPSE! (23.0s -> 30.0s) ──
    else if (t >= 23.0 && t < 30.0) {
      once('collapse', () => {
        engine.setWeatherOverride('collapse');
        audio.boom(0.32);
      });
      if (t >= 25.8) {
        once('smite-loop', () => {
          engine.setGodTool('smite');
          const claude = engine.actors.get('tr-claude-1');
          engine.castDivinePowerAt(claude ? claude.x + 8 : 72, claude ? claude.y + 4 : 185, claude ? { type: 'actor', entity: claude } : null);
          audio.boom(0.28);
        });
      }
      captionTitle = 'LOOP ERROR · COLLAPSE';
      captionSub = '4연속 동일 에러 헛돌기 → 지붕 붕괴!';
      statusPill = { text: '🚨 4연속 에러 루프 · 지붕 붕괴!', color: '#EF4444' };
      telemetry = {
        kicker: '🚨 ERROR LOOP DETECTED (RETRY 4/4)',
        tokens: 'AUTO COMPACT → 배수 완료',
        accent: '#EF4444',
        hot: true,
        line1: 'ERR: Cannot resolve "three/addons/..." (×4)',
        line2: 'STATUS: 동일 명령 4회 헛도는 중 → 신의 천벌!',
        cause: '🚨 원인: 4연속 에러 무한루프 감지 → 지붕 붕괴 & 천벌!',
        causeBg: 'rgba(239, 68, 68, 0.3)',
        causeCol: '#FEE2E2'
      };
      tokenStats.claudeTask = '💥 에러 루프! 지붕 붕괴!';
      tokenStats.claudeCtx = 94;
    }

    // ── ACT 5: SKILL FIXES BUG -> BUILDER DRONES REBUILD ROOF! (30.0s -> 35.5s) ──
    else if (t >= 30.0 && t < 35.5) {
      once('rebuild', () => {
        engine.setGodTool('hand');
        engine.setWeatherOverride('rebuilding');
        audio.resolveShimmer();
      });
      const pct = Math.min(100, Math.round(32 + ((t - 30.0) / 5.0) * 68));
      captionTitle = 'SKILL FIX · REBUILDING';
      captionSub = 'SKILL.md 참조 해결 → 드론 지붕 재건!';
      statusPill = { text: `🔨 정상 해결 · 지붕 복구 ${pct}%!`, color: '#FACC15' };
      telemetry = {
        kicker: '✓ RESOLVED · CONTEXT STABILIZED',
        tokens: '42,100 / 200K tok (안정)',
        accent: '#A3E635',
        line1: 'FIX: SKILL.md 참고 → Three.js import 경로 해결!',
        line2: `BUILD OK (0 errors) · 드론 지붕 재건 ${pct}%`,
        cause: '🔨 원인: 오류 해결 & 토큰 안정화 → 물 빠지고 지붕 재건!',
        causeBg: 'rgba(118, 185, 0, 0.25)',
        causeCol: '#ECFCCB'
      };
      tokenStats.claudeTask = '✓ 패치 정상 해결 · 복구 중!';
      tokenStats.claudeCtx = 42;
      tokenStats.geminiCtx = 48;
      tokenStats.codexCtx = 38;
    }

    // ── ACT 6: ALL NEW MEGA-CONTENT SHOWCASE (35.5s -> 54.6s) ──
    else if (t >= 35.5 && t < 54.6) {
      let cur = montage[0];
      for (const m of montage) { if (t >= m.at) cur = m; }
      once(`montage-${cur.at}`, () => {
        engine.setWeatherOverride(cur.weather || 'sunny');
        if (cur.microPick) {
          const sc = pickMicroScene(cur.microPick[0], 0, cur.microPick[1]);
          engine.setMicroScene(sc);
        } else {
          engine.setCameraMode(cur.world);
        }
        if (cur.cameo) {
          engine.spawnCameo(cur.cameo);
          audio.boom(0.24);
        } else {
          audio.sendChime();
        }
      });
      captionTitle = cur.title;
      captionSub = cur.sub;
      statusPill = { text: cur.pill, color: cur.col };
      telemetry = cur.tel;
      tokenStats.claudeCtx = 56;
      tokenStats.geminiCtx = 61;
      tokenStats.codexCtx = 49;
    }

    // ── FINALE: HIGGSFIELD MCP COMMERCIAL END CARD (54.6s -> 60.0s) ──
    else if (t >= 54.6) {
      once('finale', () => {
        engine.setCameraMode('hq');
        engine.setWeatherOverride('sunny');
        engine.syncState(buildTrailerState('done'));
        engine.vfx.spawnConfetti(WORLD_W * 0.28, 120);
        engine.vfx.spawnConfetti(WORLD_W * 0.52, 120);
        engine.vfx.spawnBlessing(WORLD_W * 0.4, 110);
        audio.resolveShimmer();
      });
      captionTitle = 'HIGGSFIELD MCP';
      captionSub = '프롬프트 한 줄로, 모든 세계를 만든다.';
      statusPill = { text: '🏆 ALL MISSIONS CLEAR · MCP READY', color: '#A3E635' };
      tokenStats.claudeTask = '✓ VFX · 종이꽃 완료!';
      tokenStats.geminiTask = '✓ 3D · 우주 · 서울 완료!';
      tokenStats.codexTask  = '✓ 빌드 · 깃허브 PR 머지!';
    }

    draw4x3Frame(t, engine, assets, captionTitle, captionSub, statusPill, telemetry, tokenStats);
    drawRealT3ChatDissolve(t, audio, chatFlags);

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

runTrailer();
