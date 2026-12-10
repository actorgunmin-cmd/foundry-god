const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = Number(process.env.PORT || 3377);
const HOST = process.env.HOST || '0.0.0.0';
const DB_PATH = process.env.T3_DB_PATH || path.join(os.homedir(), '.t3', 'userdata', 'statev2.sqlite');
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
const liveImageRegistry = new Map(); // id -> absolute path (whitelisted strictly from T3 DB turn items)
const liveImagePathToId = new Map();
const missingImageCache = new Map(); // absPath -> checkedMs (TTL 30s to avoid repeated sync fs probes)
const inferredParentCache = new Map(); // thread_id -> parentThreadId | null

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

function formatModelName(rawModel, providerKey) {
  if (!rawModel) {
    if (providerKey === 'claude') return 'Claude';
    if (providerKey === 'codex') return 'Codex';
    return 'Gemini';
  }
  const clean = String(rawModel)
    .replace(/^models\//i, '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return clean;
}

function describeTurnItem(item) {
  if (!item) return { action: 'idle', icon: '💤', label: '대기 중', detail: '' };
  const p = safeJson(item.payload_json, {});
  const type = item.type || '';
  const status = item.status || '';

  switch (type) {
    case 'command_execution': {
      const cmd = p.input?.command || p.command || p.title || '명령 실행';
      return {
        action: 'terminal',
        icon: '💻',
        label: status === 'running' ? '터미널 실행 중' : '터미널 완료',
        detail: String(cmd).slice(0, 72)
      };
    }
    case 'file_change': {
      const file = p.fileName || p.path || p.title || '파일 수정';
      return {
        action: 'coding',
        icon: '✏️',
        label: status === 'running' ? '코드 편집 중' : '코드 수정함',
        detail: path.basename(String(file))
      };
    }
    case 'dynamic_tool': {
      const tool = p.toolName || p.title || '도구 실행';
      const shortTool = String(tool).replace(/^mcp__[^_]+__/, '');
      return {
        action: 'tool',
        toolName: String(tool),
        isError: Boolean(p.isError || status === 'failed' || status === 'error'),
        icon: '🔧',
        label: status === 'running' ? '도구 사용 중' : '도구 완료',
        detail: shortTool.slice(0, 60)
      };
    }
    case 'file_search': {
      return {
        action: 'search',
        icon: '🔍',
        label: status === 'running' ? '코드 탐색 중' : '파일 검색함',
        detail: String(p.pattern || p.title || '').slice(0, 60)
      };
    }
    case 'web_search': {
      return {
        action: 'search',
        icon: '🌐',
        label: status === 'running' ? '웹 리서치 중' : '웹 검색함',
        detail: String(p.title || (Array.isArray(p.patterns) ? p.patterns[0] : '') || '').slice(0, 60)
      };
    }
    case 'reasoning': {
      return {
        action: 'thinking',
        icon: '💭',
        label: status === 'running' || p.streaming ? '깊이 생각 중' : '추론 완료',
        detail: ''
      };
    }
    case 'subagent': {
      return {
        action: 'delegating',
        icon: '🤝',
        label: status === 'running' ? '서브에이전트 협업 중' : '서브에이전트 완료',
        detail: String(p.title || '').slice(0, 60)
      };
    }
    case 'assistant_message': {
      return {
        action: 'writing',
        icon: '💬',
        label: status === 'running' || p.streaming ? '답변 작성 중' : '응답 완료',
        detail: String(p.text || '').replace(/\s+/g, ' ').trim().slice(0, 64)
      };
    }
    case 'user_input_request': {
      return {
        action: 'waiting_user',
        icon: '❗',
        label: '확인 대기 중',
        detail: String(p.title || '사용자 입력 필요').slice(0, 60)
      };
    }
    case 'error': {
      return {
        action: 'error',
        icon: '⚠️',
        label: '오류 발생',
        detail: String(p.title || '실행 오류').slice(0, 60)
      };
    }
    default: {
      return {
        action: 'working',
        icon: '⚡',
        label: p.title ? String(p.title).slice(0, 30) : '작업 중',
        detail: ''
      };
    }
  }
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
  const t3Dir = path.join(home, '.t3');
  cachedLocalEnvScan = {
    claude: { connected: fs.existsSync(claudeDir), projects: countDir(path.join(claudeDir, 'projects')), skills: countDir(path.join(claudeDir, 'skills')) },
    codex:  { connected: fs.existsSync(codexDir),  sessions: countDir(path.join(codexDir, 'sessions')),  skills: countDir(path.join(codexDir, 'skills')) },
    gemini: { connected: fs.existsSync(geminiDir), items: countDir(geminiDir), skills: countDir(path.join(geminiDir, 'skills')) },
    t3:     { connected: fs.existsSync(t3Dir) }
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
// STANDALONE T3-FREE ADAPTER (Zero-Config Auto-Discovery for Claude Code, Codex CLI & Gemini!)
// Works automatically on ANY PC without T3 Code installed — read-only tail scan (<5ms)!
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

function queryStandaloneLocalCliState() {
  const home = os.homedir();
  const claudeFiles = collectRecentJsonl(path.join(home, '.claude', 'projects'), 3, 6);
  const codexFiles = collectRecentJsonl(path.join(home, '.codex', 'sessions'), 4, 5);
  const agents = [];
  for (const f of claudeFiles) agents.push(parseStandaloneSession(f, 'claude'));
  for (const f of codexFiles) agents.push(parseStandaloneSession(f, 'codex'));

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
    gemini: 0
  };
  const fakeThreads = officeAgents.map((a) => ({ project_id: a.project, title: `${a.title} ${a.activity.detail}`, default_provider: a.provider }));
  const fakeProjects = new Map(officeAgents.map((a) => [a.project, { title: a.project }]));

  return {
    ok: true,
    mode: 'standalone_cli',
    timestamp: new Date().toISOString(),
    agents: officeAgents,
    subagents: [],
    feed,
    worldStatus: {
      weather: workingCount > 0 ? 'rebuilding' : 'sunny',
      weatherLabel: workingCount > 0
        ? `단독 CLI 실시간 연동 (${workingCount}개 가동)`
        : (officeAgents.length ? '맑음 · 로컬 CLI 대기 중' : '준비 완료 · Claude Code / Codex / T3 실행 시 자동 연동'),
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
  if (!fs.existsSync(DB_PATH)) {
    return queryStandaloneLocalCliState();
  }

  let db;
  try {
    db = new DatabaseSync(DB_PATH, { readOnly: true, timeout: 1200 });

    // Projects lookup
    const projects = new Map();
    for (const p of db.prepare('SELECT project_id, title, workspace_root FROM projection_projects WHERE deleted_at IS NULL').all()) {
      projects.set(p.project_id, p);
    }

    // Active/recent provider sessions
    const sessionsByThread = new Map();
    for (const s of db.prepare('SELECT thread_id, provider, status, model, updated_at FROM orchestration_v2_projection_provider_sessions ORDER BY updated_at DESC').all()) {
      if (!sessionsByThread.has(s.thread_id)) {
        sessionsByThread.set(s.thread_id, s);
      }
    }

    // Pending runtime requests (approvals / user input)
    const pendingReqByThread = new Map();
    for (const r of db.prepare("SELECT thread_id, kind, status, created_at, payload_json FROM orchestration_v2_projection_runtime_requests WHERE resolved_at IS NULL AND status NOT IN ('resolved', 'cancelled', 'expired', 'completed')").all()) {
      pendingReqByThread.set(r.thread_id, r);
    }

    // Latest run per thread + historical median run duration per provider for Smart ETA (built BEFORE subagents so stale child runs are filtered!)
    const latestRunByThread = new Map();
    const runDursByProvider = { gemini: [], claude: [], codex: [], hermes: [] };
    for (const r of db.prepare(`
      SELECT run_id, thread_id, ordinal, provider, status, requested_at, completed_at, payload_json
      FROM orchestration_v2_projection_runs
      ORDER BY requested_at DESC
      LIMIT 250
    `).all()) {
      if (!latestRunByThread.has(r.thread_id)) {
        latestRunByThread.set(r.thread_id, r);
      }
      if (r.status === 'completed' && r.requested_at && r.completed_at) {
        const dur = Math.round((Date.parse(r.completed_at) - Date.parse(r.requested_at)) / 1000);
        if (dur >= 10 && dur <= 3600) {
          const pk = normalizeProvider(r.provider);
          if (runDursByProvider[pk]) runDursByProvider[pk].push(dur);
        }
      }
    }

    // Subagent map (child_thread_id -> subagent row, and parent -> genuinely active non-stale children!)
    const nowCheckMs = Date.now();
    const TERMINAL_STATUSES = new Set(['completed', 'failed', 'cancelled', 'interrupted']);
    const subagentRows = db.prepare(`
      SELECT subagent_id, thread_id, run_id, child_thread_id, provider, origin, status, started_at, completed_at, updated_at, payload_json
      FROM orchestration_v2_projection_subagents
      ORDER BY updated_at DESC
      LIMIT 40
    `).all();
    const childThreadToSubagent = new Map();
    const runningChildrenByParent = new Map();
    for (const sa of subagentRows) {
      if (sa.child_thread_id && !childThreadToSubagent.has(sa.child_thread_id)) {
        childThreadToSubagent.set(sa.child_thread_id, sa);
      }
      if (sa.status === 'running' || sa.status === 'starting' || sa.status === 'queued') {
        const childRun = sa.child_thread_id ? latestRunByThread.get(sa.child_thread_id) : null;
        const saAgeSec = Math.max(0, Math.floor((nowCheckMs - (Date.parse(sa.updated_at || '') || 0)) / 1000));
        if (!(childRun && TERMINAL_STATUSES.has(childRun.status)) && saAgeSec < 1800) {
          const list = runningChildrenByParent.get(sa.thread_id) || [];
          list.push(sa);
          runningChildrenByParent.set(sa.thread_id, list);
        }
      }
    }
    const medianRunSec = {};
    for (const [k, arr] of Object.entries(runDursByProvider)) {
      if (arr.length) {
        arr.sort((a, b) => a - b);
        medianRunSec[k] = arr[Math.floor(arr.length * 0.6)];
      } else {
        medianRunSec[k] = k === 'claude' ? 180 : 120;
      }
    }

    // Running turn items right now
    const runningItemsByThread = new Map();
    for (const it of db.prepare(`
      SELECT turn_item_id, thread_id, type, status, updated_at, payload_json
      FROM orchestration_v2_projection_turn_items
      WHERE status IN ('running', 'in_progress', 'starting', 'pending')
      ORDER BY updated_at DESC
      LIMIT 60
    `).all()) {
      if (!runningItemsByThread.has(it.thread_id)) {
        runningItemsByThread.set(it.thread_id, it);
      }
    }

    // Latest turn item per thread + Real Inspected Images per thread (for Live Image Speech-Bubble!)
    const latestItemByThread = new Map();
    const inspectedImageByThread = new Map();
    const imgPathRe = /[A-Za-z]:[\\\/][^"'<>|\r\n]+?\.(?:png|jpe?g|webp)/gi;
    const recentItems = db.prepare(`
      SELECT turn_item_id, thread_id, type, status, updated_at, payload_json
      FROM orchestration_v2_projection_turn_items
      WHERE type NOT IN ('checkpoint', 'user_message')
      ORDER BY updated_at DESC
      LIMIT 420
    `).all();
    for (const it of recentItems) {
      if (!latestItemByThread.has(it.thread_id)) {
        latestItemByThread.set(it.thread_id, it);
      }
      if (!inspectedImageByThread.has(it.thread_id)) {
        const matches = String(it.payload_json || '').match(imgPathRe);
        if (matches) {
          for (const rawP of matches) {
            const norm = rawP.replace(/\\\\/g, '\\');
            const reg = registerLiveImage(norm);
            if (reg) {
              inspectedImageByThread.set(it.thread_id, reg);
              break;
            }
          }
        }
      }
    }

    // Count turn items per thread to estimate live context weight (0..100%)
    const itemCountByThread = new Map();
    for (const row of db.prepare('SELECT thread_id, COUNT(*) as c FROM orchestration_v2_projection_turn_items GROUP BY thread_id').all()) {
      itemCountByThread.set(row.thread_id, row.c);
    }

    // Recent compaction events per thread (signals high context pressure!)
    const compactedThreads = new Set();
    for (const row of db.prepare("SELECT DISTINCT thread_id FROM orchestration_v2_projection_turn_items WHERE type = 'compaction' ORDER BY updated_at DESC LIMIT 20").all()) {
      compactedThreads.add(row.thread_id);
    }

    // All non-deleted, non-archived threads (top 40 most recently updated)
    const rawThreads = db.prepare(`
      SELECT thread_id, project_id, title, default_provider, runtime_mode, interaction_mode, created_at, updated_at, payload_json
      FROM orchestration_v2_projection_threads
      WHERE deleted_at IS NULL AND archived_at IS NULL
      ORDER BY updated_at DESC
      LIMIT 40
    `).all();

    // Count totals across all non-deleted threads by provider
    const providerTotals = { gemini: 0, claude: 0, codex: 0 };
    for (const row of db.prepare('SELECT default_provider, COUNT(*) as c FROM orchestration_v2_projection_threads WHERE deleted_at IS NULL GROUP BY default_provider').all()) {
      const k = normalizeProvider(row.default_provider);
      providerTotals[k] = (providerTotals[k] || 0) + row.c;
    }

    // Today's completed/running runs count
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const todayRuns = db.prepare('SELECT COUNT(*) as c FROM orchestration_v2_projection_runs WHERE requested_at >= ?').get(todayPrefix)?.c || 0;

    const nowMs = Date.now();
    const threadTitleMap = new Map();
    const agents = [];
    const subagents = [];

    for (const t of rawThreads) {
      const tp = safeJson(t.payload_json, {});
      const proj = projects.get(t.project_id);
      const sess = sessionsByThread.get(t.thread_id);
      const run = latestRunByThread.get(t.thread_id);
      const runPayload = run ? safeJson(run.payload_json, {}) : {};
      const runItem = runningItemsByThread.get(t.thread_id);
      const lastItem = runItem || latestItemByThread.get(t.thread_id);
      const pendingReq = pendingReqByThread.get(t.thread_id);
      const subRow = childThreadToSubagent.get(t.thread_id);
      const activeChildren = runningChildrenByParent.get(t.thread_id) || [];

      // If this parent is actively delegating to a running child subagent, inspect the child's LIVE turn item
      // so the parent's visualizer updates in real time with every real tool the subagent executes!
      let liveChildItem = null;
      if (activeChildren.length > 0 && activeChildren[0]?.child_thread_id) {
        const cid = activeChildren[0].child_thread_id;
        liveChildItem = runningItemsByThread.get(cid) || latestItemByThread.get(cid) || null;
      }
      const effectiveItem = liveChildItem || lastItem;

      const providerKey = normalizeProvider(run?.provider || t.default_provider || sess?.provider);
      const rawModel = runPayload.modelSelection?.model || tp.modelSelection?.model || sess?.model;
      const modelLabel = formatModelName(rawModel, providerKey);
      const title = t.title || '제목 없는 스레드';
      threadTitleMap.set(t.thread_id, { title, provider: providerKey, project: proj?.title || 'Workspace' });

      const updatedMs = Date.parse(t.updated_at || '') || 0;
      const lastItemMs = Date.parse(lastItem?.updated_at || '') || 0;
      const latestActivityMs = Math.max(updatedMs, lastItemMs);
      const ageSec = Math.max(0, Math.floor((nowMs - latestActivityMs) / 1000));

      // Detect subagents & MCP-launched child threads (cached per thread_id to avoid per-second DB queries!)
      let inferredParentId = subRow?.thread_id || tp.parentThreadId || null;
      const isAgentLaunched = (tp.createdBy === 'agent' && (tp.creationSource === 'mcp' || String(t.thread_id).startsWith('mcp:launch:')))
        || String(t.thread_id).startsWith('thread:delegated-task:');
      if (!inferredParentId && isAgentLaunched) {
        if (inferredParentCache.has(t.thread_id)) {
          inferredParentId = inferredParentCache.get(t.thread_id);
        } else {
          try {
            const firstMsg = db.prepare(`
              SELECT payload_json FROM orchestration_v2_projection_turn_items
              WHERE thread_id = ? AND type = 'user_message'
              ORDER BY updated_at ASC LIMIT 1
            `).get(t.thread_id);
            const mp = safeJson(firstMsg?.payload_json, {});
            const mTxt = String(mp.text || mp.content || firstMsg?.payload_json || '');
            const m = mTxt.match(/T3 thread\\?\s*[\\"]*"([0-9a-f-]{8,}|[^"\\]+)[\\"]*"/i);
            if (m && m[1]) inferredParentId = m[1];
          } catch {}
          inferredParentCache.set(t.thread_id, inferredParentId || null);
        }
      }
      // P0 #2 fix: An agent-launched thread WITHOUT a resolvable parent stays a top-level host (never an orphan SUB!)
      const isSubagent = Boolean(subRow) || String(t.thread_id).startsWith('thread:subagent:') || (isAgentLaunched && Boolean(inferredParentId));
      const runTerminal = run && ['completed', 'failed', 'cancelled', 'interrupted'].includes(run.status);
      const runActive = run && ['running', 'starting', 'preparing', 'queued'].includes(run.status) && ageSec < 1800;
      const subRunning = subRow && ['running', 'starting', 'queued'].includes(subRow.status) && !runTerminal && ageSec < 1800;
      // Never mark an already-completed run as 'working' due to leftover daemon/background turn items!
      const itemRunning = !runTerminal && Boolean(runItem) && ageSec < 180;
      const recentBurst = !runTerminal && ageSec <= 12 && lastItem && lastItem.type !== 'error' && lastItem.type !== 'run_interrupt_result';

      let state = 'idle';
      if (pendingReq && !runTerminal) {
        state = 'waiting_user';
      } else if (activeChildren.length > 0 && !runTerminal) {
        state = 'delegating';
      } else if (runActive || subRunning || itemRunning || recentBurst) {
        state = 'working';
      } else if (run?.status === 'failed' && ageSec < 900) {
        state = 'error';
      } else if (run?.status === 'completed' && ageSec < 300) {
        state = 'celebrating';
      } else if (sess?.status === 'ready') {
        state = 'ready';
      } else {
        state = 'idle';
      }

      const activity = pendingReq
        ? { action: 'waiting_user', icon: '❗', label: pendingReq.kind === 'approval' ? '승인 기다리는 중!' : '답변 기다리는 중!', detail: '사용자 확인 필요' }
        : describeTurnItem(effectiveItem);

      // Compute live context fullness (0..100%) based on turn item volume & compaction
      const itemCount = itemCountByThread.get(t.thread_id) || 1;
      const contextPct = Math.min(98, Math.max(8, Math.round(10 + Math.log2(itemCount + 1) * 14 + (compactedThreads.has(t.thread_id) ? 18 : 0))));
      const contextStage = contextPct >= 80 ? 'overclock' : contextPct >= 55 ? 'heavy' : contextPct >= 30 ? 'warm' : 'fresh';

      // Granular 6-Phase classification from the REAL CURRENT LIVE ITEM (not frozen to static thread title!)
      const rawType = effectiveItem?.type || '';
      const actOnly = `${activity.label || ''} ${activity.detail || ''} ${effectiveItem?.payload_json?.slice(0, 240) || ''}`.toLowerCase();
      const rawDetail = `${proj?.title || ''} ${title} ${activity.detail || ''}`.toLowerCase();
      let phase = 'thinking';
      if (rawType === 'reasoning') phase = 'thinking';
      else if (rawType === 'file_change') phase = 'coding';
      else if (rawType === 'file_search' || rawType === 'web_search') phase = 'search';
      else if (rawType === 'error' || state === 'error' || /error|fail|exception|traceback/.test(actOnly)) phase = 'debug_combat';
      else if (/\bgit\b|github|push|deploy|pr|merge|commit/.test(actOnly) || state === 'celebrating') phase = 'ship_deploy';
      else if (rawType === 'command_execution' || rawType === 'dynamic_tool' || rawType === 'subagent') phase = 'tool_call';
      else if (rawType === 'assistant_message') phase = 'coding';

      // Detect Hermes Space Marine archetype if thread/title mentions hermes/marine!
      const effectiveProvider = /hermes|헤르메스|marine|마린|starcraft/.test(rawDetail) ? 'hermes' : providerKey;

      // Classify live scene from the REAL CURRENT ACTION FIRST, falling back to project/title only when generic!
      const pickMissionFromText = (txt, itemType) => {
        if (/python|\.py\b|pip\b|conda|torch|numpy|opencv|cv2|pil\b|파이썬|스크립트|jupyter/.test(txt)) return 'python_forge';
        if (/4dgs|가우시안|gaussian|splat|볼류메트릭|포인트\s*클라우드/.test(txt)) return 'four_dgs';
        if (/톤\s*맞추|톤\s*매칭|그레이딩|색온도|콘트라스트|채도|레이어.*눈|전후\s*비교|tone|grading|contact|foot|brief|compare/.test(txt)) return 'tone_grading';
        if (/꼭대기\s*마을|바다가\s*보이는|g01|scene\s*g|g씬/.test(txt)) return 'seaside_hill';
        if (/연필\s*마을|h01|scene\s*h|h씬|스케치\s*마을/.test(txt)) return 'pencil_village';
        if (/\bgit\b|github|깃허브|commit|push|pull request|\bpr\b|branch/.test(txt)) return 'github';
        if (/error|bug|fix|fail|test|pytest|conflict|보스|버그|충돌|hermes|마린/.test(txt)) return 'bug_arena';
        if (/compact|압축|memory|메모리|vault/.test(txt) || itemType === 'compaction') return 'memory_vault';
        if (/skill\.md|mcp|plugin|install|npm|패키지/.test(txt)) return 'tool_armory';
        if (/\.png|\.jpe?g|\.webp|로토|키잉|에펙|after effects|마스크|vfx|신발|쇼헤이|국소 패치/.test(txt)) return 'vfx_roto';
        if (/3d|three\.js|shader|arch|iso|canvas|pixel|split/.test(txt)) return 'skill_3d';
        if (/higgsfield|힉스필드|시사회|영화|트레일러|trailer/.test(txt)) return 'higgs_cinema';
        if (/마이크|cr77|오디오|음질|스피커|eq|사운드/.test(txt)) return 'audio_studio';
        if (/서울|추리|소설|noir/.test(txt)) return 'seoul_noir';
        if (/harry|해리포터|마법|wizard|드래곤|dragon|골롬|gollum/.test(txt)) return 'magic_academy';
        if (/판타지|던전|여관|훈련장|rpg|quest|guild|tavern/.test(txt)) return 'fantasy_realm';
        if (/타워|층|오피스|사옥|대시보드|status|overview|monitor/.test(txt)) return 'tower';
        if (/옥상|모닥불|야근|캠프|심야|night|roof|camp/.test(txt)) return 'night_roof';
        if (/종이꽃|fable|동화|색감/.test(txt)) return 'paper_hill';
        if (/우주|search|웹|http|api|유튜브/.test(txt) || itemType === 'web_search') return 'space';
        if (/node|build|deploy|server|powershell|cmd|bash|ran command|명령/.test(txt) || itemType === 'command_execution') {
          return /로토|신발|쇼헤이|그레이딩|톤|vfx|fable|opus/.test(rawDetail) ? 'python_forge' : 'tesla';
        }
        if (itemType === 'file_change') return 'robot_factory';
        if (itemType === 'reasoning' || itemType === 'file_search') return 'first_person';
        return null;
      };

      // Priority 1: Exact live action/command/file right now! Priority 2: Thread/project domain!
      let mission = pickMissionFromText(actOnly, rawType) || pickMissionFromText(rawDetail, rawType) || (contextPct >= 75 ? 'first_person' : 'hq');

      // Compute Smart Real-Time ETA (remaining seconds + expected completion clock HH:MM)
      let eta = null;
      if (state === 'waiting_user') {
        eta = { remainingSec: 0, finishAt: '', progressPct: 85, label: '❗ 사용자 확인 대기 중' };
      } else if (state === 'working' || state === 'delegating') {
        const startMs = (!runTerminal && Date.parse(run?.requested_at || '')) || (latestActivityMs - 25000);
        const elapsedSec = Math.max(5, Math.min(3600, Math.round((nowMs - startMs) / 1000)));
        const baseMed = Math.max(45, Math.min(720, medianRunSec[providerKey] || 150));
        const phaseMult = { thinking: 1.05, search: 0.9, tool_call: 0.85, coding: 0.72, debug_combat: 0.95, ship_deploy: 0.35 }[phase] || 0.85;
        const subMult = activeChildren.length > 0 ? (1 + Math.min(0.8, activeChildren.length * 0.35)) : 1.0;
        let estTotalSec = Math.round(baseMed * phaseMult * subMult);
        if (elapsedSec >= estTotalSec * 0.82) {
          // Smoothly extend estimate for long deep tasks so ETA never freezes at 0s
          estTotalSec = Math.round(elapsedSec * 1.28 + 30);
        }
        const remainingSec = Math.max(15, estTotalSec - elapsedSec);
        const finishDate = new Date(nowMs + remainingSec * 1000);
        const hh = String(finishDate.getHours()).padStart(2, '0');
        const mm = String(finishDate.getMinutes()).padStart(2, '0');
        const finishAt = `${hh}:${mm}`;
        const roundedSec = Math.max(15, Math.round(remainingSec / 10) * 10);
        const remMin = Math.floor(roundedSec / 60);
        const remSec = roundedSec % 60;
        const remTxt = remMin >= 1 ? `약 ${remMin}분${remSec ? ` ${remSec}초` : ''}` : `약 ${roundedSec}초`;
        const progressPct = Math.min(94, Math.max(12, Math.round((elapsedSec / estTotalSec) * 100)));
        eta = { remainingSec, elapsedSec, finishAt, progressPct, label: `⏳ ${remTxt} 남음 · ${finishAt} 예정` };
      }

      const record = {
        id: t.thread_id,
        title,
        project: proj?.title || 'Scratchpad',
        provider: effectiveProvider,
        model: modelLabel,
        state,
        phase,
        microSceneHint: `${title} ${activity.detail || ''} ${rawType}`.slice(0, 90),
        isBusy: state === 'working' || state === 'delegating' || state === 'waiting_user',
        sessionStatus: sess?.status || 'stopped',
        runStatus: run?.status || null,
        branch: tp.branch || null,
        isSubagent,
        parentThreadId: inferredParentId,
        activeSubagentCount: activeChildren.length,
        contextPct,
        contextStage,
        mission,
        activity,
        eta,
        liveStepId: effectiveItem?.turn_item_id || '',
        inspectedImage: inspectedImageByThread.get(t.thread_id) || (activeChildren[0]?.child_thread_id ? inspectedImageByThread.get(activeChildren[0].child_thread_id) : null) || null,
        updatedAt: new Date(latestActivityMs || nowMs).toISOString(),
        ageSec
      };

      if (isSubagent) {
        // Show running or very recently active subagents (last 20 min)
        if (record.isBusy || ageSec < 1200) {
          subagents.push(record);
        }
      } else {
        agents.push(record);
      }
    }

    // Ensure at least one representative of each provider (gemini, claude, codex) is surfaced in top roster
    const priorityScore = (a) => {
      if (a.state === 'waiting_user') return 1000000 - a.ageSec;
      if (a.state === 'working' || a.state === 'delegating') return 900000 - a.ageSec;
      if (a.state === 'celebrating') return 500000 - a.ageSec;
      if (a.state === 'ready') return 300000 - a.ageSec;
      if (a.state === 'error') return 250000 - a.ageSec;
      return Math.max(0, 100000 - a.ageSec);
    };
    agents.sort((a, b) => priorityScore(b) - priorityScore(a));

    // Pick top 12 main agents for the office floor, guaranteeing each of gemini/claude/codex if present
    const pickedIds = new Set();
    const officeAgents = [];
    for (const prov of ['gemini', 'claude', 'codex']) {
      const firstOfProv = agents.find((a) => a.provider === prov);
      if (firstOfProv && !pickedIds.has(firstOfProv.id)) {
        pickedIds.add(firstOfProv.id);
        officeAgents.push(firstOfProv);
      }
    }
    for (const a of agents) {
      if (officeAgents.length >= 12) break;
      if (!pickedIds.has(a.id)) {
        pickedIds.add(a.id);
        officeAgents.push(a);
      }
    }
    officeAgents.sort((a, b) => priorityScore(b) - priorityScore(a));

    // Live activity feed (latest 24 meaningful items)
    const feed = [];
    for (const it of recentItems) {
      if (feed.length >= 24) break;
      if (it.type === 'reasoning' && it.status === 'completed') continue;
      const meta = threadTitleMap.get(it.thread_id) || { title: '스레드', provider: 'gemini', project: 'T3 Code' };
      const desc = describeTurnItem(it);
      feed.push({
        id: it.turn_item_id,
        threadId: it.thread_id,
        threadTitle: meta.title,
        provider: meta.provider,
        project: meta.project,
        icon: desc.icon,
        label: desc.label,
        detail: desc.detail,
        status: it.status,
        updatedAt: it.updated_at
      });
    }

    const workingByProvider = { gemini: 0, claude: 0, codex: 0 };
    let workingCount = 0;
    let waitingCount = 0;
    let readyCount = 0;

    for (const a of [...officeAgents, ...subagents]) {
      if (a.state === 'working' || a.state === 'delegating') {
        workingCount++;
        workingByProvider[a.provider] = (workingByProvider[a.provider] || 0) + 1;
      } else if (a.state === 'waiting_user') {
        waitingCount++;
        workingByProvider[a.provider] = (workingByProvider[a.provider] || 0) + 1;
      } else if (a.state === 'ready' || a.state === 'celebrating') {
        readyCount++;
      }
    }

    // Analyze recent activity for "헛짓거리 / 헛도는 중" (errors, retries, repeated identical tool loops)
    // vs "나이스하게 잘 처리 중" (clean completions, smooth file edits) -> drives Live Weather & Roof Integrity!
    const recentSlice = recentItems.slice(0, 30);
    let recentErrors = 0;
    let recentInterrupts = 0;
    let recentCompletions = 0;
    let recentEdits = 0;
    let loopHits = 0;
    let burstItems60s = 0; // rapid token/action burn in last 60 seconds -> Flood trigger!
    const toolSeqByThread = new Map();

    for (const it of recentSlice) {
      const itAge = Math.max(0, (nowMs - (Date.parse(it.updated_at || '') || 0)) / 1000);
      if (itAge <= 60) burstItems60s++;
      if (itAge > 1800) continue; // last 30 mins window
      if (it.type === 'error' || it.status === 'failed') recentErrors++;
      if (it.type === 'run_interrupt_result' || it.status === 'interrupted') recentInterrupts++;
      if (it.type === 'assistant_message' && it.status === 'completed') recentCompletions++;
      if (it.type === 'file_change' && it.status === 'completed') recentEdits++;

      // Detect same tool/command repeating 3+ times rapidly on one thread (spinning/looping!)
      const p = safeJson(it.payload_json, {});
      const sig = `${it.type}:${p.toolName || p.title || ''}`;
      const list = toolSeqByThread.get(it.thread_id) || [];
      list.push(sig);
      toolSeqByThread.set(it.thread_id, list);
    }

    for (const seq of toolSeqByThread.values()) {
      let streak = 1;
      for (let i = 1; i < seq.length; i++) {
        if (seq[i] === seq[i - 1]) {
          streak++;
          if (streak >= 3) loopHits++;
        } else {
          streak = 1;
        }
      }
    }

    // P0 #3 & P1 #5 fix: Compute maxCtx strictly over currently BUSY sessions, honest Activity Index (not fake tok/s),
    // realistic thresholds so normal coding does NOT scream red error, and strict severity sorting!
    const allLive = [...officeAgents, ...subagents];
    const busyLive = allLive.filter((a) => a.isBusy);
    const maxCtx = busyLive.reduce((m, a) => Math.max(m, a.contextPct || 15), 15);
    const hasWaiting = waitingCount > 0;
    const activeSubCount = subagents.filter((s) => s.isBusy).length;
    const activityIndex = Math.min(100, Math.round(burstItems60s * 3.2 + workingCount * 10 + activeSubCount * 8));
    const tokenBurnRate = activityIndex;
    const floodTarget = (burstItems60s >= 22 && activityIndex >= 82) ? Math.min(1, (activityIndex - 70) / 30) : 0;

    // Quantitative Telemetry Diagnostics & Actionable Guides (severity-sorted: WAITING > ERROR/LOOP > CTX > HIGH_LOAD)
    const diagnostics = [];
    if (hasWaiting) {
      diagnostics.push({
        priority: 1,
        level: 'warn',
        code: 'WAITING_USER',
        metric: `승인 대기 ${waitingCount}건`,
        guide: '사용자 확인이 필요한 세션이 있습니다 — 해당 스레드에서 응답해 주세요'
      });
    }
    if (recentErrors >= 2 || loopHits >= 3) {
      diagnostics.push({
        priority: 2,
        level: 'error',
        code: 'ERROR_OR_LOOP',
        metric: `오류 ${recentErrors}건 · 반복 루프 ${loopHits}회`,
        guide: '연속 오류/동일 도구 반복 감지 — 마지막 실패 원인을 확인하고 접근 방식을 전환하세요'
      });
    }
    if (maxCtx >= 90 && busyLive.length > 0) {
      const hotAgent = busyLive.reduce((best, a) => ((a.contextPct || 0) > (best?.contextPct || 0) ? a : best), null);
      diagnostics.push({
        priority: 3,
        level: maxCtx >= 96 ? 'error' : 'warn',
        code: 'HIGH_CONTEXT',
        metric: `활성 CTX ${maxCtx}% (${hotAgent?.title?.slice(0, 18) || '작업 중'})`,
        guide: '작업 중인 스레드 컨텍스트 한계 근접 — /compact 실행 또는 새 스레드 분리 권장'
      });
    }
    if (burstItems60s >= 24 && activityIndex >= 85) {
      diagnostics.push({
        priority: 4,
        level: 'error',
        code: 'HIGH_ACTIVITY_BURST',
        metric: `활동 지수 ${activityIndex}% (60초 호출 ${burstItems60s}건)`,
        guide: '단시간 툴 호출 급증 — 대용량 파일 반복 읽기·긴 로그 출력을 줄이면 속도와 비용이 개선됩니다'
      });
    }
    diagnostics.sort((a, b) => a.priority - b.priority);

    // Compute Roof / Building Integrity (0..100) and Dynamic Weather
    let roofIntegrity = 100;
    roofIntegrity -= recentErrors * 24;
    roofIntegrity -= recentInterrupts * 16;
    roofIntegrity -= loopHits * 18;
    if (maxCtx >= 85 && workingCount > 0) roofIntegrity -= 14;
    roofIntegrity += Math.min(20, recentCompletions * 4 + recentEdits * 6);
    roofIntegrity = Math.max(12, Math.min(100, Math.round(roofIntegrity)));

    let weather = 'sunny';
    let weatherLabel = '쾌청 · 완벽한 페이스';
    let alertReason = null;

    if (roofIntegrity <= 35 || recentErrors >= 3 || loopHits >= 3) {
      weather = 'collapse';
      weatherLabel = '지붕 붕괴 · 완전 헛도는 중!';
      alertReason = recentErrors >= 2 ? `연속 오류 ${recentErrors}회 발생!` : `같은 작업 반복 루프 감지!`;
    } else if (floodTarget >= 0.45) {
      weather = 'flood';
      weatherLabel = '토큰 폭주 · 파이프 파열 홍수!';
      alertReason = `토큰 급격 소비 (${tokenBurnRate}%) — 냉각수 범람 중!`;
    } else if (roofIntegrity <= 62 || recentErrors >= 1 || loopHits >= 1 || hasWaiting) {
      weather = 'storm';
      weatherLabel = hasWaiting ? '경보 · 확인 대기!' : '폭풍 경고 · 헛짓거리 주의!';
      alertReason = hasWaiting ? '에이전트가 승인을 기다리고 있습니다!' : recentErrors ? '실행 오류 발생 — 점검 중' : '반복 재시도 감지 중';
    } else if (workingCount > 0 && maxCtx >= 75) {
      weather = 'rain';
      weatherLabel = '소나기 · 컨텍스트 과열';
      alertReason = `컨텍스트 ${maxCtx}% 과열 구간`;
    } else if (recentEdits > 0 || recentCompletions >= 2) {
      weather = 'rebuilding';
      weatherLabel = '쾌청 · 지붕 보강 & 순항 중';
    } else {
      weather = 'sunny';
      weatherLabel = '맑음 · 안정 가동';
    }

    return {
      ok: true,
      timestamp: new Date().toISOString(),
      agents: officeAgents,
      subagents: subagents.slice(0, 8),
      feed,
      worldStatus: {
        weather,
        weatherLabel,
        roofIntegrity,
        tokenBurnRate,
        floodTarget,
        alertReason,
        recentErrors,
        loopHits,
        recentCompletions,
        recentEdits,
        maxCtx,
        activityIndex,
        burstItems60s,
        diagnostics
      },
      summary: {
        totalThreads: providerTotals.gemini + providerTotals.claude + providerTotals.codex,
        todayRuns,
        working: workingCount,
        waiting: waitingCount,
        ready: readyCount,
        activeSubagents: subagents.filter((s) => s.isBusy).length,
        byProvider: providerTotals,
        workingByProvider
      },
      domainProfile: computeDomainProfile(rawThreads, projects, providerTotals)
    };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || String(err),
      timestamp: new Date().toISOString()
    };
  } finally {
    if (db) {
      try { db.close(); } catch {}
    }
  }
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

// Poll every 1 second + watch WAL file for instant reactions
setInterval(() => broadcastIfChanged(false), 1000);
setInterval(() => {
  for (const res of clients) {
    try { res.write(': heartbeat\n\n'); } catch { clients.delete(res); }
  }
}, 10000);

const walPath = DB_PATH + '-wal';
let watchTimer = null;
try {
  fs.watch(path.dirname(DB_PATH), (eventType, filename) => {
    if (filename && filename.startsWith(path.basename(DB_PATH))) {
      if (watchTimer) return;
      watchTimer = setTimeout(() => {
        watchTimer = null;
        broadcastIfChanged(false);
      }, 220);
    }
  });
} catch {
  // Polling fallback is already active
}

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
        'Set-Cookie': `t3_pf_key=${ACCESS_TOKEN}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`,
        'Location': cleanDest || '/'
      });
      res.end();
      return;
    }
    if (cookies.t3_pf_key !== ACCESS_TOKEN) {
      res.writeHead(401, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Access denied. Please open with your private T3 Pixel Foundry link.');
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
  console.log(`NVIDIA x T3 Pixel Foundry running:`);
  console.log(`  PC:     http://127.0.0.1:${PORT}`);
  for (const u of netUrls) {
    console.log(`  Mobile: ${u.url} (${u.name})`);
  }
  console.log(`Watching T3 Code DB (read-only): ${DB_PATH}`);
});
