const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT || 3377);
const HOST = process.env.HOST || '0.0.0.0';
// Single-EXE (Node SEA) support: public/ is embedded as assets, writable files live next to the exe
let sea = null;
try { sea = require('node:sea'); } catch {}
const IS_SEA = Boolean(sea && sea.isSea && sea.isSea());
const BASE_DIR = IS_SEA ? path.dirname(process.execPath) : __dirname;
const PUBLIC_DIR = path.join(__dirname, 'public');
const TOKEN_FILE = path.join(BASE_DIR, '.access-token');

function getOrCreateToken() {
  if (process.env.ACCESS_TOKEN) return process.env.ACCESS_TOKEN.trim();
  if (fs.existsSync(TOKEN_FILE)) {
    const existing = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
    if (existing.length >= 12) return existing;
  }
  const fresh = crypto.randomBytes(12).toString('hex');
  fs.writeFileSync(TOKEN_FILE, fresh, 'utf8');
  return fresh;
}
const ACCESS_TOKEN = getOrCreateToken();
const liveImageRegistry = new Map(); // id -> absolute path (whitelisted strictly from local CLI session logs)
const liveImagePathToId = new Map();
const missingImageCache = new Map(); // absPath -> checkedMs (TTL 30s to avoid repeated sync fs probes)

function registerLiveImage(absPath) {
  if (!absPath) return null;
  const now = Date.now();
  const missAt = missingImageCache.get(absPath);
  if (missAt && now - missAt < 30000) return null;
  let st;
  try { st = fs.statSync(absPath); } catch { st = null; }
  if (!st || !st.isFile()) {
    missingImageCache.set(absPath, now);
    if (missingImageCache.size > 400) missingImageCache.delete(missingImageCache.keys().next().value);
    return null;
  }
  missingImageCache.delete(absPath);
  let id = liveImagePathToId.get(absPath);
  if (!id) {
    id = crypto.createHash('sha1').update(absPath).digest('hex').slice(0, 14);
    liveImagePathToId.set(absPath, id);
    liveImageRegistry.set(id, absPath);
    if (liveImageRegistry.size > 160) {
      const oldestKey = liveImageRegistry.keys().next().value;
      const oldestPath = liveImageRegistry.get(oldestKey);
      liveImageRegistry.delete(oldestKey);
      if (oldestPath) liveImagePathToId.delete(oldestPath);
    }
  }
  return { id, url: `/api/live-image?id=${id}&v=${Math.floor(st.mtimeMs)}`, name: path.basename(absPath) };
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function isLocalRequest(req) {
  // Requests coming through Cloudflare/localhost.run tunnel carry cf-connecting-ip / x-forwarded-for
  if (req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for']) return false;
  const remote = String(req.socket?.remoteAddress || '').replace(/^::ffff:/, '');
  const isLocalSocket = remote === '127.0.0.1' || remote === '::1' || remote.startsWith('192.168.') || remote.startsWith('10.') || /^172\.(1[6-9]|2\d|3[01])\./.test(remote);
  if (!isLocalSocket) return false;
  const host = String(req.headers.host || '');
  return host.startsWith('127.0.0.1') || host.startsWith('localhost') || host.startsWith('192.168.') || host.startsWith('10.');
}

function getNetworkUrls() {
  const nets = os.networkInterfaces();
  const urls = [];
  for (const [name, list] of Object.entries(nets)) {
    for (const info of list || []) {
      if (info.family === 'IPv4' && !info.internal) {
        const isTailscale = info.address.startsWith('100.');
        const isLan = info.address.startsWith('192.168.') || info.address.startsWith('10.') || /^172\.(1[6-9]|2\d|3[01])\./.test(info.address);
        urls.push({
          name,
          ip: info.address,
          url: `http://${info.address}:${PORT}`,
          kind: isTailscale ? 'tailscale' : isLan ? 'lan' : 'other'
        });
      }
    }
  }
  urls.sort((a, b) => {
    const rank = (k) => (k === 'lan' ? 0 : k === 'tailscale' ? 1 : 2);
    return rank(a.kind) - rank(b.kind);
  });
  return urls;
}

function safeJson(str, fallback = {}) {
  if (!str) return fallback;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function normalizeProvider(raw) {
  const s = String(raw || '').toLowerCase();
  if (s.includes('hermes') || s.includes('nous')) return 'hermes';
  if (s.includes('claude')) return 'claude';
  if (s.includes('codex') || s.includes('openai') || s.includes('gpt')) return 'codex';
  if (s.includes('antigravity') || s.includes('gemini') || s.includes('google')) return 'gemini';
  return 'gemini';
}

// ============================================================================
// LOCAL SOURCES — Claude Code / Codex CLI / Gemini CLI, each connectable on its own
// Toggle in the UI (profile panel) or via FOUNDRY_SOURCES=claude,codex,gemini
// ============================================================================
const SOURCE_KEYS = ['claude', 'codex', 'gemini'];
const SOURCES_FILE = path.join(BASE_DIR, '.foundry-sources.json');
const SOURCE_ROOTS = {
  claude: process.env.CLAUDE_PROJECTS_DIR || path.join(os.homedir(), '.claude', 'projects'),
  codex: process.env.CODEX_SESSIONS_DIR || path.join(os.homedir(), '.codex', 'sessions'),
  gemini: process.env.GEMINI_TMP_DIR || path.join(os.homedir(), '.gemini', 'tmp')
};
const SOURCE_LABELS = { claude: 'Claude Code', codex: 'Codex CLI', gemini: 'Gemini CLI' };

function loadSourceToggles() {
  const toggles = { claude: true, codex: true, gemini: true };
  if (process.env.FOUNDRY_SOURCES) {
    const want = new Set(process.env.FOUNDRY_SOURCES.toLowerCase().split(/[\s,]+/).filter(Boolean));
    for (const k of SOURCE_KEYS) toggles[k] = want.has(k);
    return toggles;
  }
  try {
    const saved = JSON.parse(fs.readFileSync(SOURCES_FILE, 'utf8'));
    for (const k of SOURCE_KEYS) if (typeof saved[k] === 'boolean') toggles[k] = saved[k];
  } catch {}
  return toggles;
}
const sourceToggles = loadSourceToggles();

function setSourceToggle(key, enabled) {
  if (!SOURCE_KEYS.includes(key)) return false;
  sourceToggles[key] = Boolean(enabled);
  try { fs.writeFileSync(SOURCES_FILE, JSON.stringify(sourceToggles, null, 2), 'utf8'); } catch {}
  cachedLocalEnvScan = null;
  return true;
}

function describeSources() {
  const out = {};
  for (const k of SOURCE_KEYS) {
    out[k] = { label: SOURCE_LABELS[k], enabled: sourceToggles[k], detected: fs.existsSync(SOURCE_ROOTS[k]) };
  }
  return out;
}

let cachedLocalEnvScan = null;
let lastLocalEnvScanMs = 0;

function scanLocalAiEnvironments() {
  const now = Date.now();
  if (cachedLocalEnvScan && now - lastLocalEnvScanMs < 60000) return cachedLocalEnvScan;
  const home = os.homedir();
  const countDir = (p) => {
    try { return fs.existsSync(p) ? fs.readdirSync(p).length : 0; } catch { return 0; }
  };
  const claudeDir = path.join(home, '.claude');
  const codexDir = path.join(home, '.codex');
  const geminiDir = path.join(home, '.gemini');
  cachedLocalEnvScan = {
    claude: { enabled: sourceToggles.claude, connected: sourceToggles.claude && fs.existsSync(claudeDir), projects: countDir(path.join(claudeDir, 'projects')), skills: countDir(path.join(claudeDir, 'skills')) },
    codex:  { enabled: sourceToggles.codex, connected: sourceToggles.codex && fs.existsSync(codexDir),  sessions: countDir(path.join(codexDir, 'sessions')),  skills: countDir(path.join(codexDir, 'skills')) },
    gemini: { enabled: sourceToggles.gemini, connected: sourceToggles.gemini && fs.existsSync(geminiDir), items: countDir(path.join(geminiDir, 'tmp')), skills: countDir(path.join(geminiDir, 'skills')) }
  };
  lastLocalEnvScanMs = now;
  return cachedLocalEnvScan;
}

function computeDomainProfile(threads, projects, providerTotals) {
  const localEnv = scanLocalAiEnvironments();
  const scores = { vfx: 12, threeD: 12, code: 15, research: 14, devops: 10 };
  const provScores = {
    claude: { vfx: 0, threeD: 0, code: 0, research: 0, devops: 0, count: 0 },
    gemini: { vfx: 0, threeD: 0, code: 0, research: 0, devops: 0, count: 0 },
    codex:  { vfx: 0, threeD: 0, code: 0, research: 0, devops: 0, count: 0 },
    hermes: { vfx: 0, threeD: 0, code: 0, research: 0, devops: 0, count: 0 }
  };

  for (const t of threads || []) {
    const p = projects.get(t.project_id);
    const txt = `${p?.title || ''} ${t.title || ''}`.toLowerCase();
    const prov = normalizeProvider(t.default_provider || t.model_provider || t.provider || 'gemini');
    const bucket = provScores[prov] || provScores.gemini;
    bucket.count++;

    if (/로토|키잉|에펙|after effects|vfx|톤\s*맞추|색감|그레이딩|꼭대기|연필|종이꽃|신발|쇼헤이|뷰티|플레어|마스크|higgsfield|힉스필드/.test(txt)) {
      scores.vfx += 7; bucket.vfx += 10;
    }
    if (/3d|4dgs|가우시안|splat|blender|three\.js|shader|메쉬|모델링|리깅|픽셀|성채|군도|비행선|카메라/.test(txt)) {
      scores.threeD += 7; bucket.threeD += 10;
    }
    if (/code|js|ts|node|react|canvas|게임|엔진|server|db|api|ui|리팩토|구현|버그|수정/.test(txt)) {
      scores.code += 5; bucket.code += 8;
    }
    if (/리서치|research|분석|기획|검수|review|spec|설계|fable|opus|비교|확인|추리/.test(txt)) {
      scores.research += 5; bucket.research += 8;
    }
    if (/git|github|deploy|pr|mcp|skill|ssd|터미널|설치|모니터|하드웨어|에어컨/.test(txt)) {
      scores.devops += 6; bucket.devops += 9;
    }
  }

  // Add local environment maturity bonus so returning users never start at Lv.0!
  const envBonus =
    (localEnv.claude.connected ? 6 + Math.min(18, localEnv.claude.projects * 2 + localEnv.claude.skills * 3) : 0) +
    (localEnv.codex.connected ? 5 + Math.min(14, localEnv.codex.sessions + localEnv.codex.skills * 2) : 0) +
    (localEnv.gemini.connected ? 5 + Math.min(14, localEnv.gemini.items) : 0);

  const clamp99 = (v) => Math.max(15, Math.min(99, Math.round(v)));
  const domains = {
    vfx:      clamp99(scores.vfx + envBonus * 0.35),
    threeD:   clamp99(scores.threeD + envBonus * 0.35),
    code:     clamp99(scores.code + envBonus * 0.45),
    research: clamp99(scores.research + envBonus * 0.35),
    devops:   clamp99(scores.devops + envBonus * 0.30)
  };

  const primaryDomain = Object.entries(domains).sort((a, b) => b[1] - a[1])[0]?.[0] || 'vfx';
  const CLASS_TITLES = {
    vfx:      '🎬 VFX · 색채 마스터',
    threeD:   '🧊 3D · 4DGS 아키텍트',
    code:     '💻 풀스택 엔진 장인',
    research: '🔍 전략 · 검수 현자',
    devops:   '🚀 오비탈 배포 사령관'
  };

  const makeProvCalibration = (key) => {
    const b = provScores[key] || { count: 0, vfx: 0, threeD: 0, code: 0, research: 0, devops: 0 };
    const topDom = Object.entries({ vfx: b.vfx, threeD: b.threeD, code: b.code, research: b.research, devops: b.devops })
      .sort((x, y) => y[1] - x[1])[0]?.[0] || primaryDomain;
    const totalPts = b.vfx + b.threeD + b.code + b.research + b.devops;
    const histCount = (providerTotals?.[key] || b.count || 0);
    // Calibrated starting level: seasoned VFX/3D/dev environments start at Lv.12~Lv.28 instead of Lv.0!
    const baseLevel = Math.max(5, Math.min(28, Math.round(6 + Math.sqrt(totalPts + histCount * 8 + envBonus * 2) * 0.72)));
    return {
      baseLevel,
      specialty: topDom,
      classTitle: CLASS_TITLES[topDom] || CLASS_TITLES.vfx,
      connected: Boolean(localEnv[key]?.connected || histCount > 0)
    };
  };

  return {
    autoDetected: true,
    primaryDomain,
    primaryTitle: CLASS_TITLES[primaryDomain],
    domains,
    localEnv,
    providers: {
      claude: makeProvCalibration('claude'),
      gemini: makeProvCalibration('gemini'),
      codex:  makeProvCalibration('codex'),
      hermes: { baseLevel: Math.max(8, makeProvCalibration('claude').baseLevel - 2), specialty: 'devops', classTitle: '🔫 헤르메스 버그 헌터', connected: true }
    }
  };
}

// ============================================================================
// LOCAL CLI ADAPTER (Zero-Config Auto-Discovery for Claude Code, Codex CLI & Gemini CLI)
// Read-only tail scan of local session logs (<5ms) — no account, API key or extra app needed
// ============================================================================
function readFileTailUtf8(filePath, maxBytes = 28000) {
  let fd;
  try {
    const st = fs.statSync(filePath);
    if (!st.isFile() || st.size === 0) return '';
    const len = Math.min(st.size, maxBytes);
    const buf = Buffer.allocUnsafe(len);
    fd = fs.openSync(filePath, 'r');
    fs.readSync(fd, buf, 0, len, st.size - len);
    return buf.toString('utf8');
  } catch {
    return '';
  } finally {
    if (fd !== undefined) { try { fs.closeSync(fd); } catch {} }
  }
}

function collectRecentJsonl(rootDir, maxDepth = 3, maxFiles = 10) {
  const found = [];
  if (!fs.existsSync(rootDir)) return found;
  const walk = (dir, depth) => {
    if (depth > maxDepth) return;
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name.startsWith('.git') || e.name === 'subagents') continue;
        walk(full, depth + 1);
      } else if (e.isFile() && e.name.endsWith('.jsonl')) {
        try {
          const st = fs.statSync(full);
          found.push({ path: full, mtimeMs: st.mtimeMs, size: st.size, parent: path.basename(dir) });
        } catch {}
      }
    }
  };
  walk(rootDir, 0);
  found.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return found.slice(0, maxFiles);
}

function classifyStandaloneMission(txt, action) {
  const low = String(txt || '').toLowerCase();
  if (/python|\.py\b|pip\b|torch|numpy|opencv|cv2|파이썬|스크립트/.test(low)) return 'python_forge';
  if (/4dgs|가우시안|gaussian|splat/.test(low)) return 'four_dgs';
  if (/톤\s*맞추|그레이딩|색온도|콘트라스트|tone|grading/.test(low)) return 'tone_grading';
  if (/꼭대기\s*마을|g01/.test(low)) return 'seaside_hill';
  if (/연필\s*마을|h01/.test(low)) return 'pencil_village';
  if (/\bgit\b|github|commit|push|pull request|\bpr\b/.test(low)) return 'github';
  if (/error|bug|fix|fail|test|pytest|버그/.test(low)) return 'bug_arena';
  if (/\.png|\.jpe?g|\.webp|로토|vfx|키잉|에펙/.test(low)) return 'vfx_roto';
  if (/3d|three\.js|shader|canvas|pixel/.test(low)) return 'skill_3d';
  if (/skill|mcp|plugin|npm/.test(low)) return 'tool_armory';
  if (action === 'search') return 'space';
  if (action === 'terminal') return 'tesla';
  if (action === 'coding') return 'robot_factory';
  return 'first_person';
}

function parseStandaloneSession(fileInfo, provider) {
  const tail = readFileTailUtf8(fileInfo.path, 28000);
  const lines = tail.split(/\r?\n/).filter((l) => l.trim().startsWith('{')).slice(-40);
  const nowMs = Date.now();
  const ageSec = Math.max(0, Math.floor((nowMs - fileInfo.mtimeMs) / 1000));
  const imgPathRe = /[A-Za-z]:[\\\/][^"'<>|\r\n]+?\.(?:png|jpe?g|webp)/gi;

  let title = fileInfo.parent.replace(/^--?/, '').replace(/[-_]+/g, ' ').slice(-32) || `${provider.toUpperCase()} 세션`;
  let action = 'thinking';
  let icon = '💭';
  let label = ageSec <= 25 ? '작업 중' : '최근 완료';
  let detail = '';
  let phase = 'thinking';
  let inspectedImage = null;
  let stepId = `${fileInfo.mtimeMs}`;

  for (let i = lines.length - 1; i >= 0; i--) {
    const obj = safeJson(lines[i], null);
    if (!obj) continue;
    const rawStr = lines[i];
    if (!inspectedImage) {
      const m = rawStr.match(imgPathRe);
      if (m) {
        for (const p of m) {
          const reg = registerLiveImage(p.replace(/\\\\/g, '\\'));
          if (reg) { inspectedImage = reg; break; }
        }
      }
    }
    // Extract Claude Code / Codex structured tool_use or message entries
    const content = obj.message?.content || obj.payload?.content || obj.content;
    if (Array.isArray(content)) {
      for (let j = content.length - 1; j >= 0; j--) {
        const blk = content[j];
        if (!blk || typeof blk !== 'object') continue;
        if (blk.type === 'tool_use' && !detail) {
          const tn = String(blk.name || 'tool');
          const inp = blk.input || {};
          stepId = String(blk.id || stepId);
          if (/bash|command|shell|exec/i.test(tn)) {
            action = 'terminal'; icon = '💻'; phase = 'tool_call';
            label = ageSec <= 25 ? '터미널 실행 중' : '터미널 완료';
            detail = String(inp.command || inp.cmd || tn).slice(0, 60);
          } else if (/edit|write|patch/i.test(tn)) {
            action = 'coding'; icon = '✏️'; phase = 'coding';
            label = ageSec <= 25 ? '코드 편집 중' : '코드 수정함';
            detail = path.basename(String(inp.file_path || inp.path || tn));
          } else if (/read|view|grep|glob|search|web/i.test(tn)) {
            action = 'search'; icon = '🔍'; phase = 'search';
            label = ageSec <= 25 ? '파일·코드 탐색 중' : '탐색 완료';
            detail = path.basename(String(inp.file_path || inp.pattern || inp.query || tn)).slice(0, 50);
          } else {
            action = 'tool'; icon = '🔧'; phase = 'tool_call';
            label = ageSec <= 25 ? `${tn} 실행 중` : `${tn} 완료`;
            detail = String(inp.description || inp.prompt || tn).slice(0, 50);
          }
        } else if (blk.type === 'thinking' && !detail) {
          action = 'thinking'; icon = '💭'; phase = 'thinking';
          label = ageSec <= 25 ? '깊이 추론 중' : '추론 완료';
        } else if (blk.type === 'text' && obj.type === 'user' && blk.text) {
          const clean = String(blk.text).replace(/\s+/g, ' ').trim();
          if (clean.length >= 4 && clean.length < 140) title = clean.slice(0, 42);
        }
      }
    } else if (typeof obj.payload?.name === 'string' && !detail) {
      // Codex function_call format
      const tn = obj.payload.name;
      action = /shell|exec|cmd/i.test(tn) ? 'terminal' : 'tool';
      icon = action === 'terminal' ? '💻' : '🔧';
      phase = 'tool_call';
      label = ageSec <= 25 ? `${tn} 실행 중` : `${tn} 완료`;
      detail = String(obj.payload.arguments || tn).slice(0, 56);
    }
  }

  return buildStandaloneAgent(fileInfo, provider, { title, action, icon, label, detail, phase, inspectedImage, stepId });
}

function buildStandaloneAgent(fileInfo, provider, info) {
  const { title, action, icon, label, detail, phase, inspectedImage, stepId } = info;
  const nowMs = Date.now();
  const ageSec = Math.max(0, Math.floor((nowMs - fileInfo.mtimeMs) / 1000));
  const isBusy = ageSec <= 25;
  const state = isBusy ? 'working' : (ageSec <= 300 ? 'celebrating' : (ageSec <= 3600 ? 'ready' : 'idle'));
  const contextPct = Math.min(96, Math.max(14, Math.round(14 + Math.log2((fileInfo.size / 2048) + 2) * 11)));
  const mission = classifyStandaloneMission(`${title} ${label} ${detail}`, action);
  const eta = isBusy ? {
    remainingSec: 75,
    elapsedSec: Math.max(10, ageSec),
    finishAt: new Date(nowMs + 75000).toTimeString().slice(0, 5),
    progressPct: Math.min(88, 25 + ageSec * 2),
    label: `⏳ 약 1분 20초 남음 · ${new Date(nowMs + 75000).toTimeString().slice(0, 5)} 예정`
  } : null;

  return {
    id: `cli:${provider}:${crypto.createHash('sha1').update(fileInfo.path).digest('hex').slice(0, 12)}`,
    title,
    project: fileInfo.parent.slice(-24) || 'Local CLI',
    provider,
    model: provider === 'claude' ? 'Claude Code CLI' : (provider === 'codex' ? 'Codex CLI' : 'Gemini CLI'),
    state,
    phase,
    microSceneHint: `${title} ${detail} ${action}`.slice(0, 90),
    isBusy,
    sessionStatus: isBusy ? 'running' : 'ready',
    runStatus: isBusy ? 'running' : 'completed',
    branch: null,
    isSubagent: false,
    parentThreadId: null,
    activeSubagentCount: 0,
    contextPct,
    contextStage: contextPct >= 80 ? 'overclock' : contextPct >= 55 ? 'heavy' : contextPct >= 30 ? 'warm' : 'fresh',
    mission,
    activity: { action, icon, label, detail },
    eta,
    liveStepId: stepId,
    inspectedImage,
    updatedAt: new Date(fileInfo.mtimeMs).toISOString(),
    ageSec
  };
}


function collectRecentGeminiSessions(rootDir, maxFiles = 5) {
  const found = [];
  let projects;
  try { projects = fs.readdirSync(rootDir, { withFileTypes: true }); } catch { return found; }
  for (const p of projects) {
    if (!p.isDirectory()) continue;
    const chatsDir = path.join(rootDir, p.name, 'chats');
    let files;
    try { files = fs.readdirSync(chatsDir); } catch { continue; }
    for (const f of files) {
      if (!/\.json$/i.test(f)) continue;
      const full = path.join(chatsDir, f);
      try {
        const st = fs.statSync(full);
        found.push({ path: full, mtimeMs: st.mtimeMs, size: st.size, parent: p.name.slice(0, 8) });
      } catch {}
    }
  }
  found.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return found.slice(0, maxFiles);
}

function geminiText(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((c) => (typeof c === 'string' ? c : c?.text || '')).join(' ');
  return '';
}

function parseGeminiSession(fileInfo) {
  const ageSec = Math.max(0, Math.floor((Date.now() - fileInfo.mtimeMs) / 1000));
  const busy = ageSec <= 25;
  const info = {
    title: 'Gemini 세션', action: 'thinking', icon: '💭', label: busy ? '깊이 추론 중' : '최근 완료',
    detail: '', phase: 'thinking', inspectedImage: null, stepId: String(fileInfo.mtimeMs)
  };
  let session = null;
  if (fileInfo.size <= 8 * 1024 * 1024) {
    try { session = JSON.parse(fs.readFileSync(fileInfo.path, 'utf8')); } catch {}
  }
  const messages = Array.isArray(session?.messages) ? session.messages : [];
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m?.type === 'user') {
      const clean = geminiText(m.content).replace(/\s+/g, ' ').trim();
      if (clean.length >= 4 && clean.length < 140) { info.title = clean.slice(0, 42); break; }
    }
  }
  for (let i = messages.length - 1; i >= 0 && !info.detail; i--) {
    const calls = Array.isArray(messages[i]?.toolCalls) ? messages[i].toolCalls : [];
    const tc = calls[calls.length - 1];
    if (!tc) continue;
    const tn = String(tc.name || tc.displayName || 'tool');
    const args = tc.args || {};
    info.stepId = String(tc.id || messages[i].id || info.stepId);
    if (/shell|command|exec/i.test(tn)) {
      Object.assign(info, { action: 'terminal', icon: '💻', phase: 'tool_call', label: busy ? '터미널 실행 중' : '터미널 완료', detail: String(args.command || tn).slice(0, 60) });
    } else if (/edit|write|replace/i.test(tn)) {
      Object.assign(info, { action: 'coding', icon: '✏️', phase: 'coding', label: busy ? '코드 편집 중' : '코드 수정함', detail: path.basename(String(args.file_path || args.path || tn)) });
    } else if (/read|glob|grep|search|ls|web/i.test(tn)) {
      Object.assign(info, { action: 'search', icon: '🔍', phase: 'search', label: busy ? '파일·코드 탐색 중' : '탐색 완료', detail: path.basename(String(args.file_path || args.absolute_path || args.pattern || args.query || tn)).slice(0, 50) });
    } else {
      Object.assign(info, { action: 'tool', icon: '🔧', phase: 'tool_call', label: busy ? `${tn} 실행 중` : `${tn} 완료`, detail: String(args.description || tn).slice(0, 50) });
    }
    const imgMatch = JSON.stringify(args).match(/[A-Za-z]:[\\\/][^"'<>|\r\n]+?\.(?:png|jpe?g|webp)/i);
    if (imgMatch) info.inspectedImage = registerLiveImage(imgMatch[0].replace(/\\\\/g, '\\'));
  }
  return buildStandaloneAgent(fileInfo, 'gemini', info);
}

function queryStandaloneLocalCliState() {
  const claudeFiles = sourceToggles.claude ? collectRecentJsonl(SOURCE_ROOTS.claude, 3, 6) : [];
  const codexFiles = sourceToggles.codex ? collectRecentJsonl(SOURCE_ROOTS.codex, 4, 5) : [];
  const geminiFiles = sourceToggles.gemini ? collectRecentGeminiSessions(SOURCE_ROOTS.gemini, 5) : [];
  const agents = [];
  for (const f of claudeFiles) agents.push(parseStandaloneSession(f, 'claude'));
  for (const f of codexFiles) agents.push(parseStandaloneSession(f, 'codex'));
  for (const f of geminiFiles) agents.push(parseGeminiSession(f));

  // Sort busy first, then most recently updated
  agents.sort((a, b) => (Number(b.isBusy) - Number(a.isBusy)) || (a.ageSec - b.ageSec));
  const officeAgents = agents.slice(0, 10);
  const workingCount = officeAgents.filter((a) => a.isBusy).length;
  const readyCount = officeAgents.filter((a) => !a.isBusy).length;
  const maxCtx = officeAgents.reduce((m, a) => Math.max(m, a.contextPct || 15), 20);
  const feed = officeAgents.slice(0, 12).map((a) => ({
    id: `${a.id}:${a.liveStepId}`,
    threadId: a.id,
    threadTitle: a.title,
    provider: a.provider,
    project: a.project,
    icon: a.activity.icon,
    label: a.activity.label,
    detail: a.activity.detail,
    status: a.isBusy ? 'running' : 'completed',
    updatedAt: a.updatedAt
  }));

  const providerTotals = {
    claude: claudeFiles.length,
    codex: codexFiles.length,
    gemini: geminiFiles.length
  };
  const fakeThreads = officeAgents.map((a) => ({ project_id: a.project, title: `${a.title} ${a.activity.detail}`, default_provider: a.provider }));
  const fakeProjects = new Map(officeAgents.map((a) => [a.project, { title: a.project }]));

  return {
    ok: true,
    mode: 'standalone_cli',
    sources: describeSources(),
    timestamp: new Date().toISOString(),
    agents: officeAgents,
    subagents: [],
    feed,
    worldStatus: {
      weather: workingCount > 0 ? 'rebuilding' : 'sunny',
      weatherLabel: workingCount > 0
        ? `단독 CLI 실시간 연동 (${workingCount}개 가동)`
        : (officeAgents.length ? '맑음 · 로컬 CLI 대기 중' : (SOURCE_KEYS.some((k) => sourceToggles[k]) ? '준비 완료 · Claude Code / Codex / Gemini 실행 시 자동 연동' : '연결된 소스 없음 · 프로필에서 Claude / Codex / Gemini 연결')),
      roofIntegrity: 100,
      tokenBurnRate: Math.min(80, workingCount * 22 + 12),
      floodTarget: 0,
      alertReason: null,
      recentErrors: 0,
      loopHits: 0,
      recentCompletions: readyCount,
      recentEdits: officeAgents.filter((a) => a.phase === 'coding').length,
      maxCtx
    },
    summary: {
      totalThreads: officeAgents.length,
      todayRuns: officeAgents.length,
      working: workingCount,
      waiting: 0,
      ready: readyCount,
      activeSubagents: 0,
      byProvider: providerTotals,
      workingByProvider: {
        claude: officeAgents.filter((a) => a.provider === 'claude' && a.isBusy).length,
        codex: officeAgents.filter((a) => a.provider === 'codex' && a.isBusy).length,
        gemini: officeAgents.filter((a) => a.provider === 'gemini' && a.isBusy).length
      }
    },
    domainProfile: computeDomainProfile(fakeThreads, fakeProjects, providerTotals)
  };
}

function queryState() {
  return queryStandaloneLocalCliState();
}

// SSE client registry
const clients = new Set();
let lastPayloadStr = '';
let lastGoodState = queryState();

function broadcastIfChanged(force = false) {
  const next = queryState();
  if (!next.ok) return;
  lastGoodState = next;
  // Compare without volatile ageSec/timestamp to avoid noisy repaints, OR broadcast every 1s for smooth timers
  const str = JSON.stringify(next);
  if (force || str !== lastPayloadStr) {
    lastPayloadStr = str;
    const msg = `data: ${str}\n\n`;
    for (const res of clients) {
      try {
        res.write(msg);
      } catch {
        clients.delete(res);
      }
    }
  }
}

// Poll local session logs every 1 second
setInterval(() => broadcastIfChanged(false), 1000);
setInterval(() => {
  for (const res of clients) {
    try { res.write(': heartbeat\n\n'); } catch { clients.delete(res); }
  }
}, 10000);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm'
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  // External tunnel privacy guard: require ?k=<ACCESS_TOKEN> once, then store in cookie
  if (!isLocalRequest(req)) {
    const cookies = parseCookies(req.headers.cookie);
    const qKey = url.searchParams.get('k');
    if (qKey && qKey === ACCESS_TOKEN) {
      url.searchParams.delete('k');
      const cleanDest = url.pathname + (url.search || '');
      res.writeHead(302, {
        'Set-Cookie': `fg_key=${ACCESS_TOKEN}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`,
        'Location': cleanDest || '/'
      });
      res.end();
      return;
    }
    if (cookies.fg_key !== ACCESS_TOKEN) {
      res.writeHead(401, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Access denied. Please open with your private FOUNDRY GOD link.');
      return;
    }
  }

  if (url.pathname === '/api/save-trailer' && req.method === 'POST' && isLocalRequest(req)) {
    const ext = url.searchParams.get('ext') === 'webm' ? 'webm' : 'mp4';
    const rawName = String(url.searchParams.get('name') || 'foundry-god-trailer-4x3').replace(/[^a-zA-Z0-9_-]/g, '');
    const outPath = path.join(BASE_DIR,`${rawName || 'foundry-god-trailer-4x3'}.${ext}`);
    const ws = fs.createWriteStream(outPath);
    req.pipe(ws);
    ws.on('finish', () => {
      const size = fs.statSync(outPath).size;
      console.log(`Saved trailer (${size} bytes) -> ${outPath}`);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, path: outPath, size }));
    });
    ws.on('error', (err) => {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    });
    return;
  }

  if (url.pathname === '/api/sources') {
    if (req.method === 'POST') {
      if (!isLocalRequest(req)) { res.writeHead(403); res.end('Local only'); return; }
      const key = String(url.searchParams.get('key') || '').toLowerCase();
      const enabled = url.searchParams.get('enabled') !== '0';
      if (!setSourceToggle(key, enabled)) { res.writeHead(400); res.end('Unknown source'); return; }
      broadcastIfChanged(true);
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ sources: describeSources() }));
    return;
  }

  if (url.pathname === '/api/network') {
    const urls = getNetworkUrls();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ port: PORT, local: `http://127.0.0.1:${PORT}`, urls }));
    return;
  }

  if (url.pathname === '/api/live-image') {
    const id = url.searchParams.get('id') || '';
    const filePath = liveImageRegistry.get(id);
    let st;
    try { st = filePath ? fs.statSync(filePath) : null; } catch { st = null; }
    if (!st || !st.isFile()) {
      res.writeHead(404); res.end('Not found'); return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';
    const rs = fs.createReadStream(filePath);
    rs.on('error', () => {
      if (!res.headersSent) res.writeHead(404);
      try { res.end(); } catch {}
    });
    rs.once('open', () => {
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'public, max-age=30' });
    });
    rs.pipe(res);
    return;
  }

  if (url.pathname === '/api/state') {
    const data = queryState();
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify(data.ok ? data : lastGoodState));
    return;
  }

  if (url.pathname === '/api/stream') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write(`data: ${JSON.stringify(lastGoodState)}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  let filePath = url.pathname === '/' ? '/index.html' : url.pathname;
  filePath = path.normalize(filePath).replace(/^(\.\.[/\\])+/, '');
  if (IS_SEA) {
    const key = filePath.split(path.sep).join('/').replace(/^\/+/, '');
    let buf = null;
    try { buf = Buffer.from(sea.getRawAsset(key)); } catch {}
    if (!buf) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(key).toLowerCase()] || 'application/octet-stream' });
    res.end(buf);
    return;
  }
  const abs = path.join(PUBLIC_DIR, filePath);
  if (!abs.startsWith(PUBLIC_DIR) || !fs.existsSync(abs) || fs.statSync(abs).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(abs).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';
  if (ext === '.mp4' || ext === '.webm') {
    const stat = fs.statSync(abs);
    const total = stat.size;
    const range = req.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
      if (!m || (!m[1] && !m[2])) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        res.end();
        return;
      }
      let start, end;
      if (!m[1]) {
        const suffix = parseInt(m[2], 10);
        start = Math.max(0, total - suffix);
        end = total - 1;
      } else {
        start = parseInt(m[1], 10);
        end = m[2] ? Math.min(total - 1, parseInt(m[2], 10)) : total - 1;
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= total || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': (end - start) + 1,
        'Content-Type': mime,
        'Cache-Control': 'public, max-age=3600'
      });
      const rs = fs.createReadStream(abs, { start, end });
      rs.on('error', () => { try { res.end(); } catch {} });
      rs.pipe(res);
      return;
    }
    res.writeHead(200, {
      'Content-Length': total,
      'Accept-Ranges': 'bytes',
      'Content-Type': mime,
      'Cache-Control': 'public, max-age=3600'
    });
    const rs = fs.createReadStream(abs);
    rs.on('error', () => { try { res.end(); } catch {} });
    rs.pipe(res);
    return;
  }
  const rs = fs.createReadStream(abs);
  rs.on('error', () => { if (!res.headersSent) res.writeHead(404); try { res.end(); } catch {} });
  res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache' });
  rs.pipe(res);
});

function openBrowser() {
  if (process.platform !== 'win32' || process.env.NO_OPEN) return;
  try {
    require('node:child_process').spawn('cmd', ['/c', 'start', '', `http://127.0.0.1:${PORT}`], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  } catch {}
}
server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.log(`이미 실행 중입니다 → http://127.0.0.1:${PORT} 를 엽니다.`);
    if (IS_SEA) openBrowser();
    setTimeout(() => process.exit(0), 1500);
    return;
  }
  console.error(err);
  if (IS_SEA) setTimeout(() => process.exit(1), 8000);
});

server.listen(PORT, HOST, () => {
  if (IS_SEA) openBrowser();
  const netUrls = getNetworkUrls();
  console.log(`FOUNDRY GOD running:`);
  console.log(`  PC:     http://127.0.0.1:${PORT}`);
  for (const u of netUrls) {
    console.log(`  Mobile: ${u.url} (${u.name})`);
  }
  for (const [k, v] of Object.entries(describeSources())) {
    console.log(`  ${v.enabled ? (v.detected ? '[ON] ' : '[--] ') : '[OFF]'} ${v.label.padEnd(12)} ${SOURCE_ROOTS[k]}`);
  }
});
