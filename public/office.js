import { BRAND_THEMES, drawBrandEmblem } from './sprites.js';
import { buildSteamArtPack } from './steamArt.js';
import { renderMissionScene, interactMissionScene, MISSION_META } from './missions.js';
import { ParticleEngine } from './particles.js';
import { FoundryEventsEngine, EXTRA_WEATHER_META } from './events.js';
import { CameoDirector } from './cameos.js';
import { pickMicroScene, getRandomMicroScene, renderMicroSceneStage, PHASE_META, CAMERA_ANGLES } from './microScenes.js';
import { BANTER_PAIRS, SOLO_QUIPS } from './rpgSystem.js';
import { IsoWorldEngine } from './isoWorld.js';
import { SplitDirector } from './splitDirector.js';

const TILE = 16;
const COLS = 40;
const ROWS = 24;
export const WORLD_W = COLS * TILE; // 640 (2.1x bigger playable floor!)
export const WORLD_H = ROWS * TILE; // 384

const DESKS = [
  // NW: Gemini & GPT Studio (spacious!)
  { id: 'gemini-1', provider: 'gemini', deskCol: 3,  deskRow: 3,  seatCol: 4,  seatRow: 5,  dir: 'up' },
  { id: 'gemini-2', provider: 'gemini', deskCol: 8,  deskRow: 3,  seatCol: 9,  seatRow: 5,  dir: 'up' },
  // NC: Codex & Hermes Studio (spacious!)
  { id: 'codex-1',  provider: 'codex',  deskCol: 14, deskRow: 3,  seatCol: 15, seatRow: 5,  dir: 'up' },
  { id: 'codex-2',  provider: 'codex',  deskCol: 19, deskRow: 3,  seatCol: 20, seatRow: 5,  dir: 'up' },
  // SW/SC: Claude Studio (4 wide-spaced desks with big walking corridor above & below!)
  { id: 'claude-1', provider: 'claude', deskCol: 3,  deskRow: 17, seatCol: 4,  seatRow: 19, dir: 'up' },
  { id: 'claude-2', provider: 'claude', deskCol: 8,  deskRow: 17, seatCol: 9,  seatRow: 19, dir: 'up' },
  { id: 'claude-3', provider: 'claude', deskCol: 14, deskRow: 17, seatCol: 15, seatRow: 19, dir: 'up' },
  { id: 'claude-4', provider: 'claude', deskCol: 19, deskRow: 17, seatCol: 20, seatRow: 19, dir: 'up' }
];

const LOUNGE_SPOTS = [
  // Spacious East Lounge & Arcade
  { col: 31, row: 5,  dir: 'down',  seated: true,  tag: 'sofa' },
  { col: 32, row: 5,  dir: 'down',  seated: true,  tag: 'sofa' },
  { col: 31, row: 9,  dir: 'up',    seated: true,  tag: 'sofa' },
  { col: 32, row: 9,  dir: 'up',    seated: true,  tag: 'sofa' },
  { col: 28, row: 10, dir: 'up',    seated: false, tag: 'arcade' },
  { col: 35, row: 9,  dir: 'right', seated: false, tag: 'cafe' },
  { col: 29, row: 7,  dir: 'right', seated: false, tag: 'chat' },
  { col: 36, row: 6,  dir: 'left',  seated: false, tag: 'chat' },
  // Huge Central Blackwell Plaza walking & hangout spots!
  { col: 8,  row: 11, dir: 'down',  seated: false, tag: 'plaza' },
  { col: 17, row: 11, dir: 'down',  seated: false, tag: 'reactor' },
  { col: 22, row: 12, dir: 'left',  seated: false, tag: 'plaza' },
  { col: 12, row: 14, dir: 'up',    seated: false, tag: 'plaza' },
  // 🚻 Restroom Suite (화장실)
  { col: 28, row: 18, dir: 'up',    seated: false, tag: 'restroom' },
  { col: 30, row: 18, dir: 'up',    seated: false, tag: 'restroom' },
  { col: 31, row: 21, dir: 'right', seated: false, tag: 'restroom' },
  // 🚬 Outdoor Smoking Terrace (흡연장)
  { col: 35, row: 17, dir: 'right', seated: false, tag: 'smoking' },
  { col: 36, row: 20, dir: 'left',  seated: false, tag: 'smoking' },
  { col: 37, row: 18, dir: 'down',  seated: false, tag: 'smoking' }
];

const CHAT_EMOTES = ['☕', '🎮', '💚', '✨', '⚡', 'NICE!'];

const JENSEN_QUOTES = {
  sunny: [
    '신이시여! 오늘 파운드리 완벽합니다! ☀️',
    'The more you buy, the more you save!',
    '오븐에서 갓 구운 블랙웰 GPU! 🔥',
    '가죽자켓 핏 어때요 신이시여? 😎'
  ],
  rebuilding: [
    '신의 축복이다!! 지붕 다시 짓자!! 🔨✨',
    '드론들아 용접 풀가동!! 완벽 복구! 🏆',
    '나이스!! 신께서 기뻐하십니다!! 💚'
  ],
  rain: [
    '하늘이 흐려집니다... 컨텍스트 조심! 🌧️',
    '우산 챙겨라 애들아... ☔',
    '쿨링팬 더 돌려!! 🌀'
  ],
  storm: [
    '⚠️ 야!! 누가 신 앞에서 헛짓거리야!!',
    '천벌 내리기 전에 빨리 고쳐!! 🚨',
    '헛돌지 말고 집중해!! ⚡'
  ],
  collapse: [
    '🚨 신의 진노!! 지붕 무너졌어!!',
    '으악 잔해 피해!! 완전 헛도는 중!! 💥',
    '내 가죽자켓에 먼지 묻었잖아!! 😱'
  ],
  flood: [
    '🌊 토큰 대홍수!! 파이프 다 터졌다!!',
    '다들 구명튜브 잡아!! 물 찬다!! 🛟💦',
    '오리 인형까지 떠다니네!! 🦆'
  ]
};

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildGrid() {
  const g = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
  for (let c = 0; c < COLS; c++) { g[0][c] = 1; g[1][c] = 1; g[ROWS - 1][c] = 1; }
  for (let r = 0; r < ROWS; r++) { g[r][0] = 1; g[r][COLS - 1] = 1; }
  // Main vertical partition between Foundry (cols 1..24) and East Wing (cols 26..38), with TWO wide doorways!
  for (let r = 2; r < ROWS - 1; r++) {
    if ((r >= 8 && r <= 12) || (r >= 17 && r <= 19)) continue;
    g[r][25] = 1;
  }
  // Horizontal partition in East Wing separating Lounge (rows 2..12) from Restroom & Smoking Terrace (rows 14..22)!
  for (let c = 26; c < COLS - 1; c++) {
    if (c === 29 || c === 30 || c === 35 || c === 36) continue; // Wide doorways into Restroom & Smoking Terrace
    g[13][c] = 1;
  }
  // Partition between Restroom (cols 26..32) and Smoking Terrace (cols 34..38)
  for (let r = 14; r < ROWS - 1; r++) {
    if (r >= 18 && r <= 20) continue;
    g[r][33] = 1;
  }
  for (const d of DESKS) {
    for (let dc = 0; dc < 3; dc++) {
      for (let dr = 0; dr < 2; dr++) g[d.deskRow + dr][d.deskCol + dc] = 1;
    }
  }
  // Central Blackwell Reactor (cols 11..13, rows 10..11)
  g[10][11] = 1; g[10][12] = 1; g[10][13] = 1;
  g[11][11] = 1; g[11][12] = 1; g[11][13] = 1;
  // East Lounge coffee table, espresso bar & arcade
  g[6][31] = 1; g[6][32] = 1; g[7][31] = 1; g[7][32] = 1;
  g[9][36] = 1; g[9][37] = 1; g[10][36] = 1; g[10][37] = 1;
  g[8][28] = 1; g[9][28] = 1;
  // Restroom stalls along row 15..16
  g[15][27] = 1; g[15][29] = 1; g[15][31] = 1;
  // Corner plants
  g[2][1] = 1; g[2][24] = 1; g[2][26] = 1; g[2][38] = 1;
  g[22][1] = 1; g[22][24] = 1;
  return g;
}

function findPath(grid, startCol, startRow, goalCol, goalRow) {
  const sc = Math.max(1, Math.min(COLS - 2, Math.round(startCol)));
  const sr = Math.max(2, Math.min(ROWS - 2, Math.round(startRow)));
  const gc = Math.max(1, Math.min(COLS - 2, Math.round(goalCol)));
  const gr = Math.max(2, Math.min(ROWS - 2, Math.round(goalRow)));
  if (sc === gc && sr === gr) return [];

  const q = [[sc, sr]];
  const visited = new Uint8Array(ROWS * COLS);
  const parent = new Int16Array(ROWS * COLS).fill(-1);
  const idx = (c, r) => r * COLS + c;
  visited[idx(sc, sr)] = 1;

  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let found = false;
  while (q.length) {
    const [c, r] = q.shift();
    if (c === gc && r === gr) { found = true; break; }
    for (const [dc, dr] of dirs) {
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      const ni = idx(nc, nr);
      if (visited[ni]) continue;
      if (grid[nr][nc] === 1 && !(nc === gc && nr === gr)) continue;
      visited[ni] = 1;
      parent[ni] = idx(c, r);
      q.push([nc, nr]);
    }
  }
  if (!found) return [{ col: gc, row: gr }];
  const path = [];
  let cur = idx(gc, gr);
  const startIdx = idx(sc, sr);
  while (cur !== startIdx && cur !== -1) {
    path.push({ col: cur % COLS, row: Math.floor(cur / COLS) });
    cur = parent[cur];
  }
  path.reverse();
  return path;
}

export class PixelOfficeEngine {
  constructor(canvas, assets = null, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.assets = assets || { furniture: {}, floors: {}, pets: {}, characters: {} };
    this.steamArt = buildSteamArtPack();
    this.vfx = new ParticleEngine();
    this.events = new FoundryEventsEngine();
    this.cameos = new CameoDirector();
    this.isoWorld = new IsoWorldEngine();
    this.splitDirector = new SplitDirector();
    this.deskLevels = { gemini: 1, claude: 1, codex: 1, hermes: 1 };
    this.currentMicroScene = pickMicroScene('thinking', 0, 'gollum');
    this.microSceneAutoTimer = 0;
    this.banterTimer = 9;
    this.liveAlertReason = null;
    this.callbacks = callbacks;
    this.grid = buildGrid();

    this.actors = new Map();
    this.deskAssignments = new Map();
    this.rubble = [];
    this.ducks = [
      { x: 64, y: 120, vx: 11, phase: 0 },
      { x: 196, y: 158, vx: -9, phase: 2.1 },
      { x: 342, y: 140, vx: 8, phase: 4.2 }
    ];
    this.butterflies = Array.from({ length: 7 }, (_, i) => ({
      x: 40 + i * 58, y: 55 + (i % 3) * 48, phase: i * 1.4,
      color: ['#FEF08A', '#F9A8D4', '#93C5FD', '#A7F3D0'][i % 4]
    }));
    this.builderDrones = [
      { x: 80, y: 42, targetX: 140, phase: 0 },
      { x: 220, y: 46, targetX: 180, phase: 2.1 },
      { x: 310, y: 44, targetX: 250, phase: 4.3 }
    ];

    this.selectedId = null;
    this.hoveredId = null;
    this.lightingMode = 'auto';
    this.crtEnabled = false;
    this.cameraMode = 'hq';
    this.activeScene = 'hq';
    this.autoTimer = 0;
    this.sceneFlash = 0;

    // ── GOD POWERS & INTERACTIVE RIGGING ──
    this.godTool = 'hand'; // 'hand' (grab/drag/inspect) | 'smite' (⚡) | 'meteor' (☄️) | 'bless' (✨)
    this.pointer = { x: WORLD_W / 2, y: WORLD_H / 2, down: false, inside: false };
    this.grabbed = null; // { type, entity, startX, startY, moved }

    // ── Living Weather, Flood & Roof Integrity ──
    this.weatherOverride = null;
    this.liveWeather = 'sunny';
    this.liveRoofIntegrity = 100;
    this.liveFloodTarget = 0;

    this.weather = 'sunny';
    this.waterLevel = 0;
    this.roofDamage = 0;
    this.stormLevel = 0;
    this.rebuildProgress = 0;
    this.lightningAlpha = 0;
    this.shakeTime = 0;
    this.shakeMag = 0;

    this.time = 0;
    this.fanAngle = 0;
    this.busyLoad = 0;
    this.maxContextPct = 20;
    this.rafId = null;
    this.lastTs = 0;

    this.extTeslaX = -60;
    this.extRocketY = 24;
    this.extRocketLaunching = false;
    this.view = { scale: 2, offsetX: 0, offsetY: 0 };
    this.pipRect = null;

    this.jensen = {
      id: 'boss-jensen', name: '젠슨 황',
      x: 15 * TILE, y: 12 * TILE, z: 0, vz: 0,
      squashX: 1, squashY: 1, shockTimer: 0, blessTimer: 0,
      dir: 'down', path: [], animTime: 0, patrolTimer: 2.2,
      quote: '신이시여! 확장된 대형 파운드리 캠퍼스 가동! 💚', quoteTimer: 5.5, jumpTimer: 0
    };

    this.pets = [
      { id: 'pet-claudio', kind: 'claudio', name: 'Claudio', x: 8 * TILE, y: 12 * TILE, z: 0, vz: 0, squashX: 1, squashY: 1, dir: 'down', path: [], waitTimer: 2.2, frameTimer: 0, heartTimer: 0 },
      { id: 'pet-gitcat',  kind: 'gitcat',  name: 'GitCat',  x: 30 * TILE, y: 10 * TILE, z: 0, vz: 0, squashX: 1, squashY: 1, dir: 'down', path: [], waitTimer: 3.5, frameTimer: 0, heartTimer: 0 }
    ];

    this.bindEvents();
  }

  setAssets(assets) { if (assets) this.assets = assets; }
  setGodTool(tool) { this.godTool = tool; }
  setDeskLevels(levels) { if (levels) this.deskLevels = { ...this.deskLevels, ...levels }; }

  setMicroScene(sceneObj) {
    if (sceneObj) {
      this.currentMicroScene = sceneObj;
      this.microSceneAutoTimer = 0;
      this.setCameraMode('micro_stage');
    }
  }

  cycleRandomMicroScene(phase = null) {
    this.currentMicroScene = getRandomMicroScene(phase);
    this.microSceneAutoTimer = 0;
    this.sceneFlash = 0.25;
    return this.currentMicroScene;
  }

  spawnCameo(id = null, reason = null) {
    const res = this.cameos.spawn(id, this.getEventCtx());
    if (res && reason) res.reason = reason;
    this.isoWorld?.triggerCameo(id || res?.id || 'random');
    return res;
  }

  spawnMarine(reason = null) {
    const res = this.cameos.spawnMarineSquad(this.getEventCtx());
    if (res && reason) res.reason = reason;
    this.isoWorld?.triggerCameo('hermes_marine');
    return res;
  }

  getEventCtx() {
    return {
      time: this.time,
      weather: this.weather,
      actors: [...this.actors.values()],
      jensen: this.jensen,
      pets: this.pets,
      vfx: this.vfx,
      triggerShake: (m, d) => this.triggerShake(m, d),
      onEvent: (ev) => {
        if (!ev) return;
        if (ev.type === 'cameo_spawn') {
          this.callbacks.onCameo?.({
            id: ev.cameoId,
            icon: ev.icon,
            name: ev.name,
            tagline: ev.tagline,
            reason: ev.tagline
          });
        }
      }
    };
  }

  triggerShake(mag = 3.5, dur = 0.45) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTime = Math.max(this.shakeTime, dur);
  }

  setWeatherOverride(mode) {
    const prev = this.getEffectiveWeather();
    this.weatherOverride = mode;
    const next = this.getEffectiveWeather();
    this.onWeatherTransition(prev, next);
  }

  getEffectiveWeather() {
    return this.weatherOverride || this.liveWeather || 'sunny';
  }

  onWeatherTransition(prev, next) {
    if (prev === next) return;
    const pool = JENSEN_QUOTES[next] || JENSEN_QUOTES.sunny;
    this.jensen.quote = pool[Math.floor(Math.random() * pool.length)];
    this.jensen.quoteTimer = 5.5;

    if (next === 'collapse') {
      this.triggerShake(6.0, 0.9);
      this.spawnRoofCollapseDebris();
      this.vfx.spawnMeteor(130, 88, () => this.triggerShake(5, 0.4));
      this.vfx.spawnMeteor(235, 118, () => this.triggerShake(4, 0.35));
      this.vfx.popup(WORLD_W * 0.38, 92, '🚨 지붕 붕괴!!', '#FCA5A5', 1.15);
      this.callbacks.onDisaster?.('collapse');
    } else if (next === 'flood') {
      this.triggerShake(3.4, 0.5);
      this.vfx.spawnSplash(2.5 * TILE, 54, 1.4);
      this.vfx.spawnSplash(15 * TILE, 54, 1.4);
      this.vfx.popup(WORLD_W * 0.38, 92, '🌊 토큰 홍수!!', '#7DD3FC', 1.15);
      this.callbacks.onDisaster?.('flood');
    } else if (next === 'storm') {
      this.lightningAlpha = 0.9;
      this.vfx.spawnLightning(180, 120);
      this.triggerShake(3.2, 0.4);
      this.vfx.popup(WORLD_W * 0.38, 92, '⚠ WARNING!', '#FDE047', 1.1);
      this.callbacks.onDisaster?.('storm');
    } else if (next === 'rebuilding') {
      this.vfx.spawnBlessing(WORLD_W * 0.38, 86);
      this.vfx.spawnConfetti(WORLD_W * 0.38, 70);
      this.vfx.popup(WORLD_W * 0.38, 92, '🔨 지붕 재건!', '#BEF264', 1.15);
      this.callbacks.onDisaster?.('rebuilding');
    } else if (next === 'sunny') {
      this.vfx.spawnBlessing(WORLD_W * 0.38, 86);
      this.vfx.popup(WORLD_W * 0.38, 92, '☀️ 평온 회복!', '#FEF08A', 1.1);
    } else if (EXTRA_WEATHER_META[next]) {
      this.events.onEventEnter(next, this.getEventCtx());
      this.callbacks.onDisaster?.(next);
    }
    if (!EXTRA_WEATHER_META[next]) {
      this.events.onEventEnter('clear', this.getEventCtx());
    }
  }

  spawnRoofCollapseDebris() {
    this.rubble = [];
    for (let i = 0; i < 16; i++) {
      this.rubble.push({
        x: 34 + Math.random() * (16 * TILE),
        y: 10 + Math.random() * 18,
        targetY: 56 + Math.random() * 145,
        vy: 65 + Math.random() * 95,
        w: 5 + Math.floor(Math.random() * 7),
        h: 4 + Math.floor(Math.random() * 5),
        kind: i % 3 === 0 ? 'girder' : 'concrete',
        landed: false
      });
    }
  }

  // ── DIVINE GOD POWER CASTING AT (wx, wy) ──
  castDivinePowerAt(wx, wy, hit) {
    if (this.godTool === 'smite') {
      this.vfx.spawnLightning(wx, wy);
      this.lightningAlpha = 0.78;
      this.triggerShake(4.2, 0.38);
      this.callbacks.onGodPower?.('smite');

      // Shock nearby entities!
      const applySmite = (ent, label) => {
        ent.shockTimer = 2.2;
        ent.squashX = 0.72;
        ent.squashY = 1.38;
        ent.vz = 75;
        this.vfx.popup(ent.x + 8, ent.y - 26, label, '#FEF08A', 1.0);
      };
      if (hit?.type === 'actor') {
        applySmite(hit.entity, '⚡ 천벌!!');
        hit.entity.emote = '죄송합니다 신이시여!! ⚡😱';
        hit.entity.emoteTimer = 3.2;
      } else if (hit?.type === 'jensen') {
        applySmite(this.jensen, '⚡ CEO 감전!');
        this.jensen.quote = '으악 가죽자켓 탔잖아!! ⚡😱';
        this.jensen.quoteTimer = 4.0;
      } else {
        this.vfx.popup(wx, wy - 14, '⚡ SMITE!', '#FEF08A', 1.0);
      }
      return true;
    }

    if (this.godTool === 'meteor') {
      this.vfx.spawnMeteor(wx, wy, (ix, iy) => {
        this.triggerShake(5.8, 0.55);
        this.rubble.push({ x: ix - 4, y: iy - 2, targetY: iy, vy: 0, w: 8, h: 5, kind: 'girder', landed: true });
        this.vfx.popup(ix, iy - 16, '☄️ 천벌 메테오!!', '#FB923C', 1.05);
        if (this.waterLevel > 0.25) this.vfx.spawnSplash(ix, iy, 1.8);
      });
      this.callbacks.onGodPower?.('meteor');
      return true;
    }

    if (this.godTool === 'bless') {
      this.vfx.spawnBlessing(wx, wy);
      this.vfx.spawnConfetti(wx, wy - 10);
      this.callbacks.onGodPower?.('bless');
      if (hit?.type === 'actor') {
        hit.entity.blessTimer = 4.5;
        hit.entity.squashX = 1.25;
        hit.entity.squashY = 0.8;
        hit.entity.vz = 65;
        hit.entity.emote = '신의 축복 감사합니다! ✨🙏';
        hit.entity.emoteTimer = 3.5;
        this.vfx.popup(hit.entity.x + 8, hit.entity.y - 26, '✨ +500 XP!', '#FEF08A', 1.05);
      } else if (hit?.type === 'jensen') {
        this.jensen.blessTimer = 4.5;
        this.jensen.quote = '신의 축복으로 RTX 6090 완성!! ✨🏆';
        this.jensen.quoteTimer = 4.5;
        this.vfx.popup(this.jensen.x + 8, this.jensen.y - 26, '✨ BLESSED!', '#FEF08A', 1.05);
      } else {
        this.vfx.popup(wx, wy - 14, '✨ DIVINE BLESS!', '#BEF264', 1.0);
      }
      return true;
    }

    // Cast new Astra/Expansion God Powers (coffee, portal, freeze, treat, lifebuoy, vacuum)!
    const res = this.events.castPower(this.godTool, wx, wy, this.getEventCtx());
    if (res.ok) {
      this.callbacks.onGodPower?.(this.godTool, res);
      return true;
    }
    return false;
  }

  bindEvents() {
    this.canvas.style.touchAction = 'none';

    this.canvas.addEventListener('pointerdown', (e) => {
      const pt = this.clientToWorld(e.clientX, e.clientY);
      this.pointer = { x: pt.x, y: pt.y, down: true, inside: true };

      // PiP jump or interactive mission stage
      if (this.activeScene === 'hq' && this.hitPip(pt.x, pt.y)) {
        const focus = this.getFeaturedMissionAgent();
        if (focus && focus.mission && focus.mission !== 'hq') {
          this.setCameraMode(focus.mission);
          this.callbacks.onCameraChange?.(focus.mission);
        } else {
          this.setCameraMode('micro_stage');
          this.callbacks.onCameraChange?.('micro_stage');
        }
        return;
      }
      if (this.splitDirector.active) {
        const dp = this.clientToDevicePx(e.clientX, e.clientY);
        const res = this.splitDirector.handleClick(dp.x, dp.y);
        if (res?.type === 'return_archipelago') {
          this.setCameraMode('iso_campus');
          this.callbacks.onCameraChange?.('iso_campus');
          // Pin AFTER setCameraMode/onCameraChange so iso_campus stays open until user re-enables auto-director (Fable P1 #2)!
          this.splitDirector.userPinnedWorld = true;
        } else if (res?.type === 'focus_mission' && res.mission) {
          this.setCameraMode(res.mission);
          this.callbacks.onCameraChange?.(res.mission);
        } else if (res?.type === 'select_agent' && res.agent) {
          this.selectedId = res.agent.id;
          this.callbacks.onSelect?.(res.agent);
        } else if (res?.type === 'cycle_style') {
          this.callbacks.onSplitChange?.(res.styleId);
        }
        return;
      }
      if (this.activeScene === 'iso_campus') {
        const dp = this.clientToDevicePx(e.clientX, e.clientY);
        if (this.isoWorld.handlePointerDown?.(dp.x, dp.y, dp.cw, dp.ch, dp.dpr)) {
          this.canvas.setPointerCapture?.(e.pointerId);
          return;
        }
        this.isoDrag = { startX: dp.x, startY: dp.y, lastX: dp.x, lastY: dp.y, moved: false };
        this.canvas.setPointerCapture?.(e.pointerId);
        return;
      }
      if (this.activeScene !== 'hq') {
        // Map 640x384 canvas click back into 448x272 mission logical coordinates!
        const mx = pt.x * (448 / WORLD_W);
        const my = pt.y * (272 / WORLD_H);
        // Dedicated Archipelago Return Button: micro_stage/tower/fantasy_realm/robot_factory draw bottom-right (382..442, 224..246),
        // standard mission worlds draw top-left (6..74, 42..68) — check exact hitbox per scene (Fable P1 #3)!
        const usesBottomRightReturn = this.activeScene === 'micro_stage' || this.activeScene === 'tower' || this.activeScene === 'fantasy_realm' || this.activeScene === 'robot_factory';
        const hitReturn = usesBottomRightReturn
          ? (mx >= 376 && mx <= 444 && my >= 220 && my <= 248)
          : (mx >= 6 && mx <= 74 && my >= 42 && my <= 68);
        if (hitReturn) {
          this.setCameraMode('iso_campus');
          this.callbacks.onCameraChange?.('iso_campus');
          this.splitDirector.userPinnedWorld = true;
          return;
        }
        // Micro-Stage: clicking "다음 씬" or anywhere else cycles through all 166 scenes!
        if (this.activeScene === 'micro_stage') {
          const next = this.cycleRandomMicroScene();
          this.callbacks.onMicroSceneChange?.(next);
          this.callbacks.onWorldInteract?.({ sound: 'magic', gp: 10 });
          return;
        }
        // Interactive World Playground! (clicking boss/vault/cinema/camp/magic/tower/fantasy/factory interacts!)
        const inter = interactMissionScene(this.activeScene, mx, my);
        this.callbacks.onWorldInteract?.(inter);
        return;
      }

      const hit = this.hitTest(pt.x, pt.y);

      // If a Divine Power tool is equipped, CAST IT!
      if (this.godTool !== 'hand') {
        this.castDivinePowerAt(pt.x, pt.y, hit);
        return;
      }

      // Check clicks on Active Cameos (Gollum, Dragon, Mimic, Hermes Marine, Warp Pipe) or Active Events (Lunchbox, Boss, Ghosts, Blackout Bike)!
      const cameoHit = this.cameos.handleClick(pt.x, pt.y, this.getEventCtx());
      if (cameoHit.hit) {
        this.callbacks.onSpecialClick?.(cameoHit);
        return;
      }
      const eventHit = this.events.handleClick(pt.x, pt.y, this.getEventCtx());
      if (eventHit.hit) {
        this.callbacks.onSpecialClick?.(eventHit);
        return;
      }

      // God-Hand grab! Pick up Claude, Gemini, Codex, Jensen, or Pets!
      if (hit) {
        this.canvas.setPointerCapture?.(e.pointerId);
        this.grabbed = {
          type: hit.type,
          entity: hit.entity,
          startX: pt.x,
          startY: pt.y,
          moved: false
        };
      } else {
        this.selectedId = null;
        this.callbacks.onSelect?.(null);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pt = this.clientToWorld(e.clientX, e.clientY);
      this.pointer.x = pt.x;
      this.pointer.y = pt.y;
      this.pointer.inside = true;
      this.cameos.setPointer?.(pt.x, pt.y);

      if (this.splitDirector.active) {
        this.canvas.style.cursor = 'pointer';
        return;
      }
      if (this.activeScene === 'iso_campus') {
        const dp = this.clientToDevicePx(e.clientX, e.clientY);
        if (this.isoWorld.handlePointerMove?.(dp.x, dp.y, dp.cw, dp.ch, dp.dpr)) return;
        if (this.isoDrag) {
          const dx = dp.x - this.isoDrag.lastX;
          const dy = dp.y - this.isoDrag.lastY;
          if (Math.hypot(dp.x - this.isoDrag.startX, dp.y - this.isoDrag.startY) > 6 * dp.dpr) {
            this.isoDrag.moved = true;
            this.isoWorld.adjustPan(dx, dy);
          }
          this.isoDrag.lastX = dp.x;
          this.isoDrag.lastY = dp.y;
          return;
        }
        this.canvas.style.cursor = this.isoWorld.getCursor?.(dp.x, dp.y, dp.cw, dp.ch, dp.dpr) || (this.godTool !== 'hand' ? 'crosshair' : 'grab');
        return;
      }

      if (this.grabbed) {
        if (!this.grabbed.moved && Math.hypot(pt.x - this.grabbed.startX, pt.y - this.grabbed.startY) > 5) {
          this.grabbed.moved = true;
          this.callbacks.onGodPower?.('grab');
          const ent = this.grabbed.entity;
          ent.path = [];
          if (this.grabbed.type === 'actor') {
            ent.emote = '으악 내려주세요!! 😱';
            ent.emoteTimer = 2.5;
          } else if (this.grabbed.type === 'jensen') {
            this.jensen.quote = '신이시여 가죽자켓 구겨져요!! 😱';
            this.jensen.quoteTimer = 3.0;
          }
        }
        if (this.grabbed.moved) {
          const ent = this.grabbed.entity;
          ent.x = Math.max(TILE + 2, Math.min(WORLD_W - TILE * 2 - 2, pt.x - 8));
          ent.y = Math.max(TILE * 2 + 2, Math.min(WORLD_H - TILE * 2 - 2, pt.y));
          ent.z = 18; // Dangling high in mid-air!
          ent.vz = 0;
        }
        return;
      }

      if (this.activeScene === 'hq') {
        const hit = this.hitTest(pt.x, pt.y);
        this.hoveredId = hit ? hit.id : null;
        this.canvas.style.cursor = this.godTool !== 'hand' ? 'crosshair' : (hit || this.hitPip(pt.x, pt.y) ? 'grab' : 'default');
      }
    });

    const releaseGrab = () => {
      this.pointer.down = false;
      if (this.activeScene === 'iso_campus') {
        if (this.isoWorld.handlePointerUp?.()) {
          this.isoDrag = null;
          return;
        }
        if (this.isoDrag) {
          const wasMoved = this.isoDrag.moved;
          const cx = this.isoDrag.lastX, cy = this.isoDrag.lastY;
          this.isoDrag = null;
          if (!wasMoved) {
            const dpr = window.devicePixelRatio || 1;
            const res = this.isoWorld.handleClick(cx, cy, this.canvas.width, this.canvas.height, this.godTool, dpr);
            if (res?.hitAgent) {
              this.selectedId = res.hitAgent.id;
              this.callbacks.onSelect?.(res.hitAgent);
            }
            if (res && !res.handledByMinimap) this.callbacks.onWorldInteract?.(res);
          }
        }
        return;
      }
      if (!this.grabbed) return;
      const g = this.grabbed;
      this.grabbed = null;

      if (g.moved) {
        // Dropped from the God Hand! Gravity + squash-and-stretch landing!
        g.entity.vz = -15;
        this.callbacks.onGodPower?.('drop');
        if (this.waterLevel > 0.35) {
          this.vfx.spawnSplash(g.entity.x + 8, g.entity.y + 8, 1.3);
          this.vfx.popup(g.entity.x + 8, g.entity.y - 18, '💦 SPLASH!', '#7DD3FC');
        } else {
          this.vfx.burst(g.entity.x + 8, g.entity.y + 12, '#94A3B8', 8, { speed: 26, gravity: 60 });
        }
        return;
      }

      // It was a clean tap/click (not a drag)
      if (g.type === 'jensen') {
        const pool = JENSEN_QUOTES[this.weather] || JENSEN_QUOTES.sunny;
        this.jensen.quote = pool[Math.floor(Math.random() * pool.length)];
        this.jensen.quoteTimer = 5.5;
        this.jensen.vz = 72;
        this.jensen.squashX = 0.8;
        this.jensen.squashY = 1.25;
        this.vfx.burst(this.jensen.x + 8, this.jensen.y - 12, '#76B900', 14);
        this.vfx.popup(this.jensen.x + 8, this.jensen.y - 26, 'RTX ON! +999', '#BEF264');
        this.callbacks.onJensenClick?.(this.jensen);
      } else if (g.type === 'pet') {
        g.entity.heartTimer = 2.6;
        g.entity.vz = 58;
        this.vfx.burst(g.entity.x + 8, g.entity.y - 6, '#F472B6', 8);
        this.vfx.popup(g.entity.x + 8, g.entity.y - 18, '♥ +10 MOOD', '#F9A8D4');
        this.callbacks.onPetClick?.(g.entity);
      } else if (g.type === 'actor') {
        this.selectedId = g.entity.id;
        this.callbacks.onSelect?.(g.entity.data);
      }
    };

    this.canvas.addEventListener('pointerup', releaseGrab);
    this.canvas.addEventListener('pointercancel', releaseGrab);
    this.canvas.addEventListener('pointerleave', () => { this.pointer.inside = false; this.isoDrag = null; });
    this.canvas.addEventListener('wheel', (e) => {
      if (this.activeScene === 'iso_campus') {
        e.preventDefault();
        const dp = this.clientToDevicePx(e.clientX, e.clientY);
        this.isoWorld.adjustZoom(e.deltaY < 0 ? 1 : -1, dp.x, dp.y, dp.cw, dp.ch, dp.dpr);
      }
    }, { passive: false });

    // Keyboard shortcuts for 72x72 ISO Citadel navigation (WASD/Arrows, +/-, 1..0/-/=, Home)
    window.addEventListener('keydown', (e) => {
      if (this.activeScene !== 'iso_campus') return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (this.isoWorld.handleKeyDown?.(e.key, this.canvas.width, this.canvas.height, window.devicePixelRatio || 1)) {
        e.preventDefault();
      }
    });
  }

  clientToDevicePx(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    return {
      x: Math.round((clientX - rect.left) * dpr),
      y: Math.round((clientY - rect.top) * dpr),
      cw: this.canvas.width || Math.max(1, Math.floor(rect.width * dpr)),
      ch: this.canvas.height || Math.max(1, Math.floor(rect.height * dpr)),
      dpr
    };
  }

  hitPip(wx, wy) {
    if (!this.pipRect) return false;
    const p = this.pipRect;
    return wx >= p.x && wx <= p.x + p.w && wy >= p.y && wy <= p.y + p.h;
  }

  clientToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const cx = (clientX - rect.left) * dpr;
    const cy = (clientY - rect.top) * dpr;
    return {
      x: (cx - this.view.offsetX) / this.view.scale,
      y: (cy - this.view.offsetY) / this.view.scale
    };
  }

  hitTest(wx, wy) {
    if (wx >= this.jensen.x - 4 && wx <= this.jensen.x + 20 && wy >= this.jensen.y - 28 && wy <= this.jensen.y + 8) {
      return { type: 'jensen', id: this.jensen.id, entity: this.jensen };
    }
    const sortedActors = [...this.actors.values()].sort((a, b) => b.y - a.y);
    for (const a of sortedActors) {
      if (wx >= a.x - 4 && wx <= a.x + 20 && wy >= a.y - 28 && wy <= a.y + 8) {
        return { type: 'actor', id: a.id, entity: a };
      }
    }
    for (const p of this.pets) {
      if (wx >= p.x - 4 && wx <= p.x + 24 && wy >= p.y - 20 && wy <= p.y + 8) {
        return { type: 'pet', id: p.id, entity: p };
      }
    }
    return null;
  }

  selectActor(id) { this.selectedId = id; }
  setLightingMode(mode) { this.lightingMode = mode; }
  setCrtEnabled(on) { this.crtEnabled = on; }

  setCameraMode(mode, fromAutoCut = false) {
    if (!fromAutoCut) {
      this.splitDirector.manualSplitStyle = null;
      this.splitDirector.active = false;
      this.splitDirector.userPinnedWorld = (mode !== 'auto' && mode !== 'iso_campus');
    }
    if (this.cameraMode !== mode || (mode !== 'auto' && this.activeScene !== mode)) {
      this.cameraMode = mode;
      this.autoTimer = 0;
      this.sceneFlash = 0.32;
      if (mode !== 'auto') this.activeScene = mode;
    }
  }

  setAutoCut(enabled) {
    this.splitDirector.userPinnedWorld = false;
    this.splitDirector.setAutoCut(enabled);
  }

  setManualSplit(styleOrNull, demoExit = false) {
    const all = [...this.actors.values()].map((a) => a.data);
    this.splitDirector.setManualSplit(styleOrNull, all, demoExit);
    this.callbacks.onSplitChange?.(this.splitDirector.manualSplitStyle);
  }

  cycleSplitStyle() {
    const all = [...this.actors.values()].map((a) => a.data);
    const next = this.splitDirector.cycleManualSplit(all);
    this.callbacks.onSplitChange?.(next);
    return next;
  }

  getFeaturedMissionAgent() {
    if (this.selectedId) {
      const sel = this.actors.get(this.selectedId)?.data;
      if (sel) return sel;
    }
    const all = [...this.actors.values()].map((a) => a.data);
    return all.find((a) => a.isBusy && a.mission && a.mission !== 'hq')
      || all.find((a) => a.isBusy)
      || all.find((a) => a.mission && a.mission !== 'hq')
      || all[0] || null;
  }

  syncState(state) {
    if (!state) return;

    if (state.worldStatus) {
      const prev = this.getEffectiveWeather();
      this.liveWeather = state.worldStatus.weather || 'sunny';
      this.liveRoofIntegrity = state.worldStatus.roofIntegrity ?? 100;
      this.liveFloodTarget = state.worldStatus.floodTarget ?? 0;
      this.liveAlertReason = state.worldStatus.alertReason || null;
      const next = this.getEffectiveWeather();
      if (!this.weatherOverride && prev !== next) this.onWeatherTransition(prev, next);
    }

    const incoming = [
      ...(state.agents || []).slice(0, 10),
      ...(state.subagents || []).slice(0, 6)
    ];
    this.isoWorld.syncAgents(incoming);

    const keepIds = new Set(incoming.map((a) => a.id));
    for (const [id, actor] of this.actors.entries()) {
      if (!keepIds.has(id)) {
        if (actor.deskId) this.deskAssignments.delete(actor.deskId);
        this.actors.delete(id);
      }
    }

    let triggerAttention = false, triggerDone = false, busyCount = 0, maxCtx = 15;

    for (const data of incoming) {
      if (data.isBusy) busyCount++;
      if ((data.contextPct || 0) > maxCtx) maxCtx = data.contextPct;

      let actor = this.actors.get(data.id);
      const variantCount = this.assets.characters[data.provider]?.length || 3;
      const variant = hashString(data.id) % variantCount;

      if (!actor) {
        const wantsDeskNow = data.isBusy || data.state === 'celebrating' || data.state === 'error';
        const initialDesk = wantsDeskNow ? this.pickFreeDesk(data.provider) : null;
        const spawnSpot = LOUNGE_SPOTS[this.actors.size % LOUNGE_SPOTS.length];
        const spawnX = initialDesk ? initialDesk.seatCol * TILE : spawnSpot.col * TILE;
        const spawnY = initialDesk ? initialDesk.seatRow * TILE : spawnSpot.row * TILE;
        actor = {
          id: data.id, data, variant,
          x: spawnX, y: spawnY, z: 0, vz: 0,
          squashX: 1, squashY: 1, shockTimer: 0, blessTimer: 0,
          dir: initialDesk ? 'up' : spawnSpot.dir, path: [],
          deskId: initialDesk ? initialDesk.id : null,
          loungeSpot: spawnSpot,
          wanderTimer: 2 + Math.random() * 4, emote: null, emoteTimer: 0,
          animTime: Math.random() * 5, celebrateTimer: 0
        };
        if (initialDesk) this.deskAssignments.set(initialDesk.id, actor.id);
        this.actors.set(data.id, actor);
      } else {
        const prevState = actor.data.state;
        const prevAct = actor.data.activity?.label;
        if (prevState !== 'waiting_user' && data.state === 'waiting_user') {
          triggerAttention = true;
          this.vfx.popup(actor.x + 8, actor.y - 24, '! 확인 필요', '#FCA5A5');
        }
        if ((prevState === 'working' || prevState === 'delegating') && data.state === 'celebrating') {
          triggerDone = true;
          actor.celebrateTimer = 3.5;
          actor.vz = 75;
          this.vfx.spawnConfetti(actor.x + 8, actor.y - 14);
          this.vfx.popup(actor.x + 8, actor.y - 26, 'NICE! +250 XP', '#FDE047');
        } else if (data.isBusy && prevAct !== data.activity?.label) {
          const theme = BRAND_THEMES[data.provider] || BRAND_THEMES.gemini;
          this.vfx.popup(actor.x + 8, actor.y - 22, `+${data.activity?.action?.toUpperCase() || 'RUN'}`, theme.light);
          // Spawn a SKILL.md origami crane when loading tools/skills!
          if (/skill|mcp|3d|three/i.test(`${data.activity?.detail || ''} ${data.title}`)) {
            this.events.spawnOrigamiCrane(actor.x + 8, actor.y - 16, 'SKILL.md');
          }
          // Keep live micro-scene synced to active agent's exact granular phase!
          if (data.phase) {
            this.currentMicroScene = pickMicroScene(data.phase, Math.floor(this.time * 7), data.microSceneHint || data.title);
          }
        }
        actor.data = data;
      }

      if (this.grabbed?.entity === actor) continue;

      const wantsDesk = data.isBusy || data.state === 'celebrating' || data.state === 'error';
      if (wantsDesk) {
        if (!actor.deskId) {
          const desk = this.pickFreeDesk(data.provider);
          if (desk) { actor.deskId = desk.id; this.deskAssignments.set(desk.id, actor.id); }
        }
        if (actor.deskId) {
          const desk = DESKS.find((d) => d.id === actor.deskId);
          const tx = desk.seatCol * TILE, ty = desk.seatRow * TILE;
          if (Math.hypot(actor.x - tx, actor.y - ty) > 4 && actor.path.length === 0) {
            actor.path = findPath(this.grid, actor.x / TILE, actor.y / TILE, desk.seatCol, desk.seatRow);
          }
        }
      } else if (actor.deskId) {
        this.deskAssignments.delete(actor.deskId);
        actor.deskId = null;
        const spot = this.pickLoungeSpot(actor.id);
        actor.loungeSpot = spot;
        actor.path = findPath(this.grid, actor.x / TILE, actor.y / TILE, spot.col, spot.row);
      }
    }

    this.busyLoad = Math.min(1, busyCount / 4);
    this.maxContextPct = maxCtx;
    if (triggerAttention) this.callbacks.onAttention?.();
    if (triggerDone) this.callbacks.onDone?.();
  }

  pickFreeDesk(provider) {
    const preferred = DESKS.filter((d) => d.provider === provider && !this.deskAssignments.has(d.id));
    if (preferred.length) return preferred[0];
    return DESKS.filter((d) => !this.deskAssignments.has(d.id))[0] || null;
  }

  pickLoungeSpot(seedId) {
    const used = new Set();
    for (const a of this.actors.values()) {
      if (!a.deskId && a.loungeSpot) used.add(`${a.loungeSpot.col},${a.loungeSpot.row}`);
    }
    const free = LOUNGE_SPOTS.filter((s) => !used.has(`${s.col},${s.row}`));
    if (free.length) return free[hashString(seedId + Math.floor(this.time)) % free.length];
    return LOUNGE_SPOTS[hashString(seedId) % LOUNGE_SPOTS.length];
  }

  start() {
    if (this.rafId) return;
    this.lastTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() { if (this.rafId) cancelAnimationFrame(this.rafId); this.rafId = null; }

  updateRigPhysics(ent, dt, isGrabbed) {
    // Spring squash & stretch smoothly back toward 1.0!
    ent.squashX += (1 - ent.squashX) * Math.min(1, dt * 12);
    ent.squashY += (1 - ent.squashY) * Math.min(1, dt * 12);
    if (ent.shockTimer > 0) ent.shockTimer = Math.max(0, ent.shockTimer - dt);
    if (ent.blessTimer > 0) ent.blessTimer = Math.max(0, ent.blessTimer - dt);

    if (isGrabbed) return;
    if (ent.z > 0 || ent.vz !== 0) {
      ent.z += ent.vz * dt;
      ent.vz -= 260 * dt;
      if (ent.z <= 0) {
        ent.z = 0;
        ent.vz = 0;
        // Juicy landing squash!
        ent.squashX = 1.32;
        ent.squashY = 0.72;
      }
    }
  }

  update(rawDt) {
    this.time += rawDt;
    this.weather = this.getEffectiveWeather();
    const evtCtx = this.getEventCtx();
    this.events.update(rawDt, evtCtx);

    // Pocket watch time freeze/hyper scaling for world physics!
    const dt = this.events.getSimDt(rawDt);
    this.vfx.update(dt);

    // Live Auto-Cut & Dynamic 2-Split Session Director!
    const allAgents = [...this.actors.values()].map((a) => a.data);
    const splitRes = this.splitDirector.evaluateLiveSessions(allAgents, this.activeScene, rawDt);
    if (splitRes.action === 'cut_single' && splitRes.mission) {
      this.setCameraMode(splitRes.mission, true);
      this.callbacks.onCameraChange?.(splitRes.mission);
    } else if (splitRes.action === 'return_archipelago') {
      this.setCameraMode('iso_campus', true);
      this.callbacks.onCameraChange?.('iso_campus');
    }

    // P1 #4 fix: Continuously advance Archipelago island development even while SplitDirector is active!
    if (this.isoWorld?.archRenderer?.evolution && this.isoWorld?.archMaps?.islands) {
      this.isoWorld.archRenderer.evolution.update(rawDt, this.isoWorld.archMaps.islands, this.isoWorld.actors);
    }

    if (this.activeScene === 'iso_campus') {
      this.isoWorld.update(dt);
    } else if (this.activeScene === 'hq') {
      this.cameos.update(dt, evtCtx);
    } else if (this.activeScene === 'micro_stage') {
      this.microSceneAutoTimer += rawDt;
      if (this.microSceneAutoTimer >= 7.0) {
        this.microSceneAutoTimer = 0;
        const featured = this.getFeaturedMissionAgent();
        const phase = featured?.phase || null;
        this.currentMicroScene = getRandomMicroScene(Math.random() < 0.65 ? phase : null);
        this.sceneFlash = 0.18;
      }
    }

    // Periodic Inter-AI Korean Banter Bubbles right on the HQ floor!
    this.banterTimer -= rawDt;
    if (this.banterTimer <= 0 && this.activeScene === 'hq') {
      this.banterTimer = 11 + Math.random() * 8;
      const list = [...this.actors.values()];
      if (list.length >= 2) {
        const pair = BANTER_PAIRS[Math.floor(Math.random() * BANTER_PAIRS.length)];
        const aActor = list.find((x) => x.data.provider === pair.a) || list[0];
        const bActor = list.find((x) => x.data.provider === pair.b && x !== aActor) || list[1];
        if (aActor && bActor && pair.lines.length >= 2) {
          aActor.emote = pair.lines[0].text;
          aActor.emoteTimer = 4.6;
          setTimeout(() => {
            if (bActor) {
              bActor.emote = pair.lines[1].text;
              bActor.emoteTimer = 4.6;
            }
          }, 1600);
          this.callbacks.onBanter?.();
        }
      } else if (list.length === 1) {
        const a = list[0];
        const quips = SOLO_QUIPS[a.data.provider] || SOLO_QUIPS.gemini;
        a.emote = quips[Math.floor(Math.random() * quips.length)];
        a.emoteTimer = 4.2;
      }
    }

    const targetWater = this.weather === 'flood' ? 0.88 : (this.weatherOverride ? 0 : this.liveFloodTarget * 0.75);
    const waterRate = targetWater > this.waterLevel ? 0.34 : 0.25;
    this.waterLevel += (targetWater - this.waterLevel) * Math.min(1, dt * waterRate * 3.5);
    if (Math.abs(this.waterLevel - targetWater) < 0.005) this.waterLevel = targetWater;

    const targetDamage = this.weather === 'collapse' ? 1.0 : this.weather === 'rebuilding' ? 0.38 : this.weather === 'storm' ? 0.22 : 0.0;
    this.roofDamage += (targetDamage - this.roofDamage) * Math.min(1, dt * 1.6);

    const targetStorm = (this.weather === 'storm' || this.weather === 'collapse') ? 1.0 : this.weather === 'rain' ? 0.55 : 0.0;
    this.stormLevel += (targetStorm - this.stormLevel) * Math.min(1, dt * 1.8);

    const targetRebuild = this.weather === 'rebuilding' ? 1.0 : 0.0;
    this.rebuildProgress += (targetRebuild - this.rebuildProgress) * Math.min(1, dt * 2.2);

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeMag = 0;
    }
    if (this.lightningAlpha > 0) this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 2.8);
    if (this.sceneFlash > 0) this.sceneFlash = Math.max(0, this.sceneFlash - dt * 1.4);

    // Periodic dramatic thunderbolts in storm/collapse!
    if ((this.weather === 'storm' || this.weather === 'collapse') && Math.random() < dt * 0.45) {
      this.vfx.spawnLightning(48 + Math.random() * (WORLD_W - 96), 80 + Math.random() * 110);
      this.lightningAlpha = 0.75;
      this.triggerShake(2.8, 0.26);
    }

    // Bursting pipe spray during flood!
    if (this.weather === 'flood' && Math.random() < dt * 24) {
      const px = Math.random() < 0.5 ? 2.5 * TILE : 15 * TILE;
      this.vfx.burst(px, 26, '#7DD3FC', 2, { speed: 44, gravity: 110, size: 2, upBias: -10 });
    }

    // Dangling wire sparks during roof damage
    if (this.roofDamage > 0.45 && Math.random() < dt * 10) {
      const sx = (4 + Math.floor(Math.random() * 12)) * TILE;
      this.vfx.burst(sx, 36, '#FEF08A', 2, { speed: 32, gravity: 90, size: 1.5 });
    }

    // Builder drones welding sparks during roof rebuild!
    if (this.rebuildProgress > 0.2) {
      for (const d of this.builderDrones) {
        d.x += (d.targetX - d.x) * dt * 1.6;
        if (Math.abs(d.x - d.targetX) < 6) d.targetX = 42 + Math.random() * 240;
        if (Math.random() < dt * 12) {
          this.vfx.burst(d.x, d.y + 2, '#FDE047', 2, { speed: 24, gravity: 80, size: 1.5 });
        }
      }
    }

    for (const r of this.rubble) {
      if (!r.landed) {
        r.y += r.vy * dt;
        r.vy += 180 * dt;
        if (r.y >= r.targetY) {
          r.y = r.targetY; r.landed = true;
          this.vfx.burst(r.x, r.y, '#94A3B8', 6, { speed: 26, gravity: 75 });
        }
      }
    }
    if (this.roofDamage < 0.15 && this.rubble.length) this.rubble = [];

    if (this.waterLevel > 0.12) {
      for (const dk of this.ducks) {
        dk.x += dk.vx * dt;
        if (dk.x < 26 || dk.x > WORLD_W - 36) dk.vx *= -1;
      }
    }
    for (const bf of this.butterflies) {
      bf.x = (bf.x + Math.cos(this.time + bf.phase) * 16 * dt + WORLD_W) % WORLD_W;
      bf.y = 40 + ((bf.y - 40 + Math.sin(this.time * 1.7 + bf.phase) * 12 * dt + 190) % 190);
    }

    this.fanAngle += dt * (2.8 + this.busyLoad * 10 + (this.weather === 'storm' || this.weather === 'collapse' ? 10 : 0));

    if (this.cameraMode === 'auto') {
      this.autoTimer += dt;
      if (this.autoTimer >= 7.5) {
        this.autoTimer = 0;
        const featured = this.getFeaturedMissionAgent();
        const nextScene = this.activeScene === 'hq' && featured?.mission && featured.mission !== 'hq'
          ? featured.mission : 'hq';
        if (nextScene !== this.activeScene) {
          this.activeScene = nextScene;
          this.sceneFlash = 0.32;
          this.callbacks.onAutoScene?.(nextScene);
        }
      }
    } else {
      this.activeScene = this.cameraMode;
    }

    this.extTeslaX += dt * (44 + this.busyLoad * 52);
    if (this.extTeslaX > WORLD_W + 70) this.extTeslaX = -70;
    if (this.busyLoad > 0 && !this.extRocketLaunching && Math.random() < dt * 0.25) {
      this.extRocketLaunching = true;
      this.extRocketY = 24;
    }
    if (this.extRocketLaunching) {
      this.extRocketY -= dt * 28;
      if (this.extRocketY < -14) { this.extRocketLaunching = false; this.extRocketY = 24; }
    }

    this.updateJensen(dt);

    for (const actor of this.actors.values()) {
      const isGrabbed = this.grabbed?.entity === actor;
      this.updateRigPhysics(actor, dt, isGrabbed);
      actor.animTime += dt * (actor.blessTimer > 0 ? 1.6 : 1.0);
      if (actor.celebrateTimer > 0) actor.celebrateTimer -= dt;
      if (actor.emoteTimer > 0) actor.emoteTimer -= dt;
      if (isGrabbed) continue;

      if (actor.path.length > 0) {
        const next = actor.path[0];
        const tx = next.col * TILE, ty = next.row * TILE;
        const dx = tx - actor.x, dy = ty - actor.y;
        const dist = Math.hypot(dx, dy);
        const boost = actor.caffeineBoost > 0 ? 1.85 : 1.0;
        if (actor.caffeineBoost > 0) actor.caffeineBoost = Math.max(0, actor.caffeineBoost - dt);
        const speedMult = (this.waterLevel > 0.35 ? 0.55 : 1.0) * (actor.shockTimer > 0 || actor.blessTimer > 0 ? 1.6 : 1.0) * boost;
        const speed = (actor.data.isBusy ? 64 : 36) * speedMult;
        if (dist <= speed * dt) { actor.x = tx; actor.y = ty; actor.path.shift(); }
        else {
          actor.x += (dx / dist) * speed * dt;
          actor.y += (dy / dist) * speed * dt;
          if (Math.abs(dx) > Math.abs(dy)) actor.dir = dx > 0 ? 'right' : 'left';
          else actor.dir = dy > 0 ? 'down' : 'up';
        }
      } else if (actor.deskId) {
        actor.dir = 'up';
        if ((this.weather === 'collapse' || actor.data.state === 'error') && Math.random() < dt * 6) {
          this.vfx.spawnErrorGlitch(actor.x + 8, actor.y - 18);
        } else if (actor.data.isBusy && Math.random() < dt * 2.5) {
          const theme = BRAND_THEMES[actor.data.provider] || BRAND_THEMES.gemini;
          this.vfx.burst(actor.x + 8, actor.y - 16, theme.light, 1, { speed: 14, gravity: -8, size: 1.5, life: 0.7 });
        }
      } else {
        if (actor.loungeSpot) actor.dir = actor.loungeSpot.dir;
        actor.wanderTimer -= dt;
        if (actor.wanderTimer <= 0) {
          actor.wanderTimer = 5 + Math.random() * 7;
          if (Math.random() < 0.55) {
            const nextSpot = this.pickLoungeSpot(actor.id + Math.random());
            actor.loungeSpot = nextSpot;
            actor.path = findPath(this.grid, actor.x / TILE, actor.y / TILE, nextSpot.col, nextSpot.row);
          } else {
            const tag = actor.loungeSpot?.tag;
            actor.emote = this.waterLevel > 0.35
              ? '🛟'
              : tag === 'smoking'
                ? '에러 잡다 빡쳐서 한 대... 🚬💨'
                : tag === 'restroom'
                  ? '화장실 급해!! 🚻🏃'
                  : tag === 'arcade'
                    ? '🎮 아케이드 한 판!'
                    : tag === 'cafe'
                      ? '☕ 에스프레소 충전!'
                      : CHAT_EMOTES[Math.floor(Math.random() * CHAT_EMOTES.length)];
            actor.emoteTimer = 3.2;
          }
        }
        // Emit rising pixel smoke puffs when an agent is chilling in the Smoking Terrace!
        if (actor.loungeSpot?.tag === 'smoking' && Math.random() < dt * 3.5) {
          this.vfx.burst(actor.x + 12, actor.y - 12, '#CBD5E1', 1, { speed: 10, gravity: -16, size: 2.2, life: 1.1 });
        }
      }
    }

    for (const pet of this.pets) {
      const isGrabbed = this.grabbed?.entity === pet;
      this.updateRigPhysics(pet, dt, isGrabbed);
      pet.frameTimer += dt;
      if (pet.heartTimer > 0) pet.heartTimer -= dt;
      if (isGrabbed) continue;
      if (pet.path.length > 0) {
        const next = pet.path[0];
        const tx = next.col * TILE, ty = next.row * TILE;
        const dx = tx - pet.x, dy = ty - pet.y;
        const dist = Math.hypot(dx, dy);
        const speed = this.waterLevel > 0.35 ? 16 : 26;
        if (dist <= speed * dt) { pet.x = tx; pet.y = ty; pet.path.shift(); }
        else {
          pet.x += (dx / dist) * speed * dt; pet.y += (dy / dist) * speed * dt;
          if (Math.abs(dx) > Math.abs(dy)) pet.dir = dx > 0 ? 'right' : 'left';
          else pet.dir = dy > 0 ? 'down' : 'up';
        }
      } else {
        pet.waitTimer -= dt;
        if (pet.waitTimer <= 0) {
          pet.waitTimer = 3.5 + Math.random() * 5.5;
          for (let tries = 0; tries < 10; tries++) {
            const rc = 2 + Math.floor(Math.random() * (COLS - 4));
            const rr = 3 + Math.floor(Math.random() * (ROWS - 5));
            if (this.grid[rr][rc] === 0) { pet.path = findPath(this.grid, pet.x / TILE, pet.y / TILE, rc, rr); break; }
          }
        }
      }
    }
  }

  updateJensen(dt) {
    const j = this.jensen;
    const isGrabbed = this.grabbed?.entity === j;
    this.updateRigPhysics(j, dt, isGrabbed);
    j.animTime += dt;
    if (j.quoteTimer > 0) j.quoteTimer -= dt;
    if (isGrabbed) return;

    if (j.path.length > 0) {
      const next = j.path[0];
      const tx = next.col * TILE, ty = next.row * TILE;
      const dx = tx - j.x, dy = ty - j.y;
      const dist = Math.hypot(dx, dy);
      const speed = this.waterLevel > 0.35 ? 24 : 40;
      if (dist <= speed * dt) {
        j.x = tx; j.y = ty; j.path.shift();
        if (j.path.length === 0) {
          j.dir = j.y <= 8 * TILE ? 'up' : 'down';
          const pool = JENSEN_QUOTES[this.weather] || JENSEN_QUOTES.sunny;
          j.quote = pool[Math.floor(Math.random() * pool.length)];
          j.quoteTimer = 4.8;
        }
      } else {
        j.x += (dx / dist) * speed * dt; j.y += (dy / dist) * speed * dt;
        if (Math.abs(dx) > Math.abs(dy)) j.dir = dx > 0 ? 'right' : 'left';
        else j.dir = dy > 0 ? 'down' : 'up';
      }
    } else {
      j.patrolTimer -= dt;
      if (j.patrolTimer <= 0) {
        j.patrolTimer = 6.0 + Math.random() * 5.0;
        const busyActors = [...this.actors.values()].filter((a) => a.data.isBusy && a.deskId);
        let tc = 11, tr = 8;
        if (busyActors.length > 0 && Math.random() < 0.72) {
          const target = busyActors[Math.floor(Math.random() * busyActors.length)];
          const desk = DESKS.find((d) => d.id === target.deskId);
          if (desk) {
            tc = Math.max(2, Math.min(16, desk.seatCol + (Math.random() < 0.5 ? 1 : -1)));
            tr = desk.seatRow + 1 <= 14 ? desk.seatRow + 1 : desk.seatRow - 1;
          }
        } else {
          const waypoints = [[21, 11], [15, 11], [9, 11], [18, 14], [28, 8], [32, 11], [35, 18], [29, 19], [6, 13]];
          [tc, tr] = waypoints[Math.floor(Math.random() * waypoints.length)];
        }
        j.path = findPath(this.grid, j.x / TILE, j.y / TILE, tc, tr);
      }
    }
  }

  isNightTime() {
    if (this.lightingMode === 'night') return true;
    if (this.lightingMode === 'day') return false;
    const h = new Date().getHours();
    return h >= 19 || h < 6;
  }

  render() {
    const ctx = this.ctx;
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    const cw = Math.max(1, Math.floor(rect.width * dpr));
    const ch = Math.max(1, Math.floor(rect.height * dpr));
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#040706';
    ctx.fillRect(0, 0, cw, ch);

    const rawScale = Math.min(cw / WORLD_W, ch / WORLD_H);
    const scale = rawScale >= 2 ? Math.floor(rawScale * 4) / 4 : Math.max(0.75, rawScale);
    const ox = Math.floor((cw - WORLD_W * scale) / 2);
    const oy = Math.floor((ch - WORLD_H * scale) / 2);
    this.view = { scale, offsetX: ox, offsetY: oy };

    const sx = this.shakeTime > 0 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
    const sy = this.shakeTime > 0 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;

    if (this.splitDirector.active) {
      this.pipRect = null;
      this.splitDirector.render(ctx, cw, ch, this.time, this.assets, dpr);
      return;
    }

    if (this.activeScene === 'iso_campus') {
      this.pipRect = null;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.isoWorld.render(ctx, cw, ch, this.assets, this.waterLevel, dpr);
      return;
    }

    ctx.save();
    ctx.translate(ox + sx * scale, oy + sy * scale);
    ctx.scale(scale, scale);

    if (this.activeScene === 'micro_stage') {
      this.pipRect = null;
      const featured = this.getFeaturedMissionAgent();
      const scene = this.currentMicroScene || pickMicroScene(featured?.phase || 'thinking', 0, featured?.title || '');
      ctx.save();
      ctx.scale(WORLD_W / 448, WORLD_H / 272);
      renderMicroSceneStage(ctx, 448, 272, this.time, scene, featured, this.assets);

      // Crystal-clear "WHAT'S RUNNING + WHY THIS MICRO-SCENE?" Cause-and-Effect Strip!
      const pMeta = PHASE_META[scene.phase] || { icon: '💭', label: scene.phase, color: '#38BDF8' };
      const aMeta = CAMERA_ANGLES[scene.angle] || { label: scene.angle };
      ctx.fillStyle = 'rgba(5, 9, 14, 0.9)';
      ctx.fillRect(8, 8, 448 - 16, 22);
      ctx.strokeStyle = pMeta.color || '#76B900';
      ctx.lineWidth = 1;
      ctx.strokeRect(8.5, 8.5, 448 - 17, 21);
      ctx.fillStyle = pMeta.color || '#BEF264';
      ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
      const who = featured ? `[${(BRAND_THEMES[featured.provider]?.koName || featured.provider)}] ${featured.title.slice(0, 22)}` : '[AI 멀티버스 시네마]';
      ctx.fillText(`${pMeta.icon} ${pMeta.label} · ${aMeta.label || scene.angle} │ ${who}`, 14, 17);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 6px "Pretendard", sans-serif';
      const why = featured
        ? `원인: ${featured.activity?.label || '실시간 활동'} (${featured.activity?.detail || scene.title}) → 166종 중 "${scene.title}" 재생`
        : `166종 세부 씬 중 "${scene.title}" — 화면 클릭 시 다음 랜덤 씬 전환!`;
      ctx.fillText(why.slice(0, 74), 14, 26);

      // Dedicated HQ Return Button in bottom-right + Next Scene chip
      const bx = 448 - 66, by = 272 - 46, bw = 56, bh = 16;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#76B900';
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
      ctx.fillStyle = '#BEF264';
      ctx.font = 'bold 7px "JetBrains Mono", monospace';
      ctx.fillText('🏢 HQ 복귀', bx + 7, by + 11);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(bx - 64, by, 58, bh);
      ctx.strokeStyle = '#FACC15';
      ctx.strokeRect(bx - 63.5, by + 0.5, 57, bh - 1);
      ctx.fillStyle = '#FEF08A';
      ctx.fillText('🎲 다음 씬', bx - 57, by + 11);
      ctx.restore();
    } else if (this.activeScene !== 'hq') {
      this.pipRect = null;
      const featured = this.getFeaturedMissionAgent();
      ctx.save();
      ctx.scale(WORLD_W / 448, WORLD_H / 272);
      renderMissionScene(ctx, 448, 272, this.activeScene, this.time, this.assets, featured, true);
      ctx.restore();
    } else {
      this.drawGpuPcbFloor(ctx);
      this.drawNvidiaWalls(ctx);
      this.drawZoneLabels(ctx);
      this.events.drawUnder(ctx);
      this.cameos.drawUnder(ctx, this.time);
      this.drawSubagentTethers(ctx);

      if (this.waterLevel > 0.05 && this.weather !== 'flood') this.drawDrainWhirlpools(ctx);

      const renderList = [];
      this.collectFurniture(renderList);
      this.collectJensen(renderList);
      this.collectActors(renderList);
      this.collectPets(renderList);
      renderList.sort((a, b) => a.sortY - b.sortY);
      for (const item of renderList) item.draw(ctx);

      this.drawRoofRubble(ctx);
      if (this.waterLevel > 0.01) this.drawFloodWater(ctx);

      // High-Craft Particle, Lightning, Meteor & Shockwave Engine!
      this.vfx.render(ctx);

      this.drawWeatherAndEvents(ctx);
      this.events.drawOver(ctx, this.getEventCtx());
      this.drawLighting(ctx);
      this.drawOverlays(ctx);
      this.cameos.drawOver(ctx, this.time);
      this.drawCauseBriefingStrip(ctx);
      this.drawLivePipCam(ctx);

      // Glowing Golden God-Hand Cursor when grabbing or hovering with a Divine Power!
      this.drawGodCursor(ctx);
    }

    if (this.crtEnabled) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      for (let y = 0; y < WORLD_H; y += 2) ctx.fillRect(0, y, WORLD_W, 1);
    }
    if (this.lightningAlpha > 0) {
      ctx.fillStyle = `rgba(254, 249, 195, ${(this.lightningAlpha * 0.42).toFixed(2)})`;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
    if (this.sceneFlash > 0) {
      ctx.fillStyle = `rgba(190, 242, 100, ${(this.sceneFlash * 0.42).toFixed(2)})`;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
    ctx.restore();
  }

  drawGodCursor(ctx) {
    if (!this.grabbed?.moved && (!this.pointer.inside || this.godTool === 'hand')) return;
    const x = Math.round(this.pointer.x);
    const y = Math.round(this.pointer.y);
    ctx.save();
    if (this.grabbed?.moved) {
      // Glowing Golden Pixel God Hand pinching the dangling character!
      const g = ctx.createRadialGradient(x, y - 14, 2, x, y - 14, 16);
      g.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
      g.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 16, y - 30, 32, 32);
      ctx.font = '12px sans-serif';
      ctx.fillText('🖐️', x - 6, y - 12);
    } else if (this.godTool !== 'hand') {
      const toolMeta = {
        smite: ['#FEF08A', '⚡'], meteor: ['#FB923C', '☄️'], bless: ['#BEF264', '✨'],
        coffee: ['#FDE68A', '☕'], portal: ['#38BDF8', '🌀'], freeze: ['#7DD3FC', '❄️'],
        treat: ['#F9A8D4', '🦴'], lifebuoy: ['#FB923C', '🛟'], vacuum: ['#C084FC', '💎']
      };
      const [col, icon] = toolMeta[this.godTool] || ['#BEF264', '✨'];
      ctx.strokeStyle = col;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x, y, 10 + Math.sin(this.time * 8) * 2, 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '9px sans-serif';
      ctx.fillText(icon, x - 4, y - 6);
    }
    ctx.restore();
  }

  // ── CRYSTAL-CLEAR "WHAT'S RUNNING & WHY THIS GRAPHIC?" LIVE BRIEFING BAR ──
  drawCauseBriefingStrip(ctx) {
    const featured = this.getFeaturedMissionAgent();
    const activeCameo = this.cameos.getActiveSummary?.()[0] || null;
    let line1 = '';
    let line2 = '';
    let border = '#76B900';

    if (activeCameo) {
      border = '#FACC15';
      line1 = `${activeCameo.icon} ${activeCameo.name} 난입 중!`;
      line2 = `발동 이유: ${activeCameo.tagline || '랜덤 이벤트 발동! 클릭해서 상호작용!'}`;
    } else if (this.weather === 'flood') {
      border = '#38BDF8';
      line1 = '🌊 토큰 대홍수 (냉각수 파이프 파열!)';
      line2 = this.liveAlertReason || '원인: 단시간 토큰 급속 소모 → 안정화되면 배수구 소용돌이로 배수';
    } else if (this.weather === 'collapse') {
      border = '#EF4444';
      line1 = '🚨 지붕 붕괴 경보 (에이전트 헛도는 중!)';
      line2 = this.liveAlertReason || '원인: 연속 오류 또는 같은 도구 반복 루프 감지 → 지붕 내구도 하락';
    } else if (this.weather === 'blackhole') {
      border = '#A855F7';
      line1 = '🕳️ 컴팩션 블랙홀 발동!';
      line2 = '원인: 컨텍스트 압축 진행 → 메모 결정화 중 (도시락 클릭 구출 가능!)';
    } else if (this.weather === 'boss_battle') {
      border = '#EF4444';
      line1 = '👾 머지 충돌 쌍두풍뎅이 보스전!';
      line2 = '원인: 코드 충돌/복합 오류 감지 → 사도들 레이저 협공 (클릭 공격!)';
    } else if (this.weather === 'blackout') {
      border = '#FACC15';
      line1 = '🔦 429 레이트 리밋 정전!';
      line2 = '원인: API 호출 한도 도달 → 젠슨 비상 자전거 3번 클릭해 복구!';
    } else if (this.weather === 'ghosts') {
      border = '#C084FC';
      line1 = '👻 할루시네이션 유령 침공!';
      line2 = '원인: 반복 실패/경고 패턴 감지 → 유령을 클릭해 퇴마!';
    } else if (this.weather === 'lava') {
      border = '#F97316';
      line1 = '🌋 GPU 95°C 열폭주 용암!';
      line2 = '원인: 다중 에이전트 병렬 풀로드 → GPU 오븐 CUDA 토스트 가동!';
    } else if (this.weather === 'jackpot') {
      border = '#FACC15';
      line1 = '🎰 프롬프트 캐시 히트 잭팟!';
      line2 = '원인: 캐시 적중 + 고속 완료 → 황금 코인 보너스 지급!';
    } else if (featured) {
      const theme = BRAND_THEMES[featured.provider] || BRAND_THEMES.gemini;
      const pMeta = PHASE_META[featured.phase] || { icon: '⚡', label: '작업' };
      border = theme.primary;
      line1 = `${theme.glyph} ${theme.koName} [${pMeta.icon} ${pMeta.label}] · ${featured.title.slice(0, 22)}`;
      line2 = `현재: ${featured.activity?.label || '대기 중'}${featured.activity?.detail ? ' — ' + featured.activity.detail.slice(0, 26) : ''} (CTX ${featured.contextPct || 20}%)`;
    } else {
      return;
    }

    const bx = 8, by = WORLD_H - 36, bw = 276, bh = 23;
    // Shift up slightly when red/blue hazard ticker is running at bottom
    const adjY = (this.weather === 'storm' || this.weather === 'collapse' || this.weather === 'flood') ? by - 11 : by;
    ctx.save();
    ctx.fillStyle = 'rgba(5, 9, 12, 0.88)';
    ctx.fillRect(bx, adjY, bw, bh);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, adjY + 0.5, bw - 1, bh - 1);
    ctx.fillStyle = border;
    ctx.fillRect(bx, adjY, 3, bh);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 6.5px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(line1.slice(0, 44), bx + 7, adjY + 9);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 5.8px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(line2.slice(0, 52), bx + 7, adjY + 19);
    ctx.restore();
  }

  drawFloodWater(ctx) {
    const wl = this.waterLevel;
    const waterTopY = Math.round(WORLD_H - 16 - wl * (WORLD_H - 68));
    ctx.save();
    const wGrad = ctx.createLinearGradient(0, waterTopY, 0, WORLD_H);
    wGrad.addColorStop(0, `rgba(14, 165, 233, ${(0.34 + wl * 0.22).toFixed(2)})`);
    wGrad.addColorStop(0.5, `rgba(2, 132, 199, ${(0.42 + wl * 0.22).toFixed(2)})`);
    wGrad.addColorStop(1, `rgba(7, 89, 133, ${(0.55 + wl * 0.2).toFixed(2)})`);
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.moveTo(TILE, WORLD_H - TILE);
    ctx.lineTo(TILE, waterTopY);
    for (let x = TILE; x <= WORLD_W - TILE; x += 8) {
      ctx.lineTo(x, waterTopY + Math.sin(this.time * 4.5 + x * 0.08) * 2.5);
    }
    ctx.lineTo(WORLD_W - TILE, WORLD_H - TILE);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = TILE; x <= WORLD_W - TILE; x += 8) {
      const wy = waterTopY + Math.sin(this.time * 4.5 + x * 0.08) * 2.5;
      if (x === TILE) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
    for (let i = 0; i < 16; i++) {
      const rx = 24 + ((i * 53 + this.time * 18) % (WORLD_W - 60));
      const ry = waterTopY + 10 + ((i * 29) % Math.max(12, WORLD_H - waterTopY - 26));
      ctx.fillRect(Math.round(rx), Math.round(ry), 10, 1.5);
    }

    if (wl > 0.22) {
      for (const dk of this.ducks) {
        const dy = Math.max(waterTopY + 4, Math.min(WORLD_H - 28, dk.y + Math.sin(this.time * 4 + dk.phase) * 3));
        const dx = Math.round(dk.x);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(dx, Math.round(dy), 7, 4);
        ctx.fillRect(dx + (dk.vx >= 0 ? 4 : 0), Math.round(dy - 3), 4, 4);
        ctx.fillStyle = '#F97316';
        ctx.fillRect(dx + (dk.vx >= 0 ? 8 : -2), Math.round(dy - 1), 2, 1.5);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(dx + (dk.vx >= 0 ? 6 : 1), Math.round(dy - 2), 1, 1);
      }
    }

    if (this.weather === 'flood') {
      for (const px of [2.5 * TILE, 15 * TILE]) {
        ctx.fillStyle = '#7DD3FC';
        ctx.fillRect(px - 2, 22, 4, Math.max(8, waterTopY - 22));
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px - 1, 22, 2, Math.max(8, waterTopY - 22));
      }
    }
    ctx.restore();
  }

  drawDrainWhirlpools(ctx) {
    ctx.save();
    for (const [wx, wy] of [[5 * TILE, 8 * TILE], [14 * TILE, 8 * TILE], [22 * TILE, 11 * TILE]]) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.78)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(wx, wy, 5 + Math.sin(this.time * 8) * 1.5, this.time * 7, this.time * 7 + Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawRoofRubble(ctx) {
    for (const r of this.rubble) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(Math.round(r.x + 1), Math.round(r.y + r.h), r.w, 2);
      ctx.fillStyle = r.kind === 'girder' ? '#7F1D1D' : '#475569';
      ctx.fillRect(Math.round(r.x), Math.round(r.y), r.w, r.h);
      ctx.fillStyle = r.kind === 'girder' ? '#EF4444' : '#94A3B8';
      ctx.fillRect(Math.round(r.x), Math.round(r.y), r.w, 1.5);
    }
  }

  drawWeatherAndEvents(ctx) {
    const w = this.weather;

    if (w === 'sunny' || w === 'rebuilding') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = w === 'rebuilding' ? 'rgba(254, 240, 138, 0.13)' : 'rgba(254, 240, 138, 0.07)';
      for (let i = 0; i < 3; i++) {
        const bx = 55 + i * 118 + Math.sin(this.time * 0.4 + i) * 10;
        ctx.beginPath();
        ctx.moveTo(bx, 10); ctx.lineTo(bx + 36, 10);
        ctx.lineTo(bx + 92, WORLD_H - 18); ctx.lineTo(bx + 42, WORLD_H - 18);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      for (const bf of this.butterflies) {
        const flap = Math.sin(this.time * 16 + bf.phase) > 0 ? 2 : 1;
        ctx.fillStyle = bf.color;
        ctx.fillRect(Math.round(bf.x - flap), Math.round(bf.y), flap, 2);
        ctx.fillRect(Math.round(bf.x + 1), Math.round(bf.y), flap, 2);
      }
    }

    if (this.stormLevel > 0.1) {
      ctx.save();
      const drops = Math.round(this.stormLevel * 58);
      ctx.strokeStyle = `rgba(148, 197, 255, ${(0.38 * this.stormLevel).toFixed(2)})`;
      ctx.lineWidth = 1;
      for (let i = 0; i < drops; i++) {
        const rx = ((i * 29.3 - this.time * 95) % WORLD_W + WORLD_W) % WORLD_W;
        const ry = ((i * 19.7 + this.time * 220) % WORLD_H);
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 8); ctx.stroke();
      }
      ctx.restore();
    }

    if (this.roofDamage > 0.25) {
      ctx.save();
      const breachW = Math.round(this.roofDamage * 150);
      const bx = Math.round(145 - breachW / 2);
      ctx.fillStyle = '#03060E';
      ctx.fillRect(bx, 0, breachW, 24);
      ctx.fillStyle = '#991B1B';
      ctx.fillRect(bx - 4, 18, 22, 4);
      ctx.fillRect(bx + breachW - 18, 18, 22, 4);
      for (let i = 0; i < 3; i++) {
        const wx = bx + 18 + i * Math.max(18, breachW / 3);
        const sway = Math.sin(this.time * 6 + i * 2) * 3;
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(wx, 18); ctx.quadraticCurveTo(wx + sway, 30, wx - sway, 40); ctx.stroke();
        if (Math.floor(this.time * 12 + i) % 3 === 0) {
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(Math.round(wx - sway - 1), 39, 3, 3);
        }
      }
      ctx.restore();
    }

    if (this.rebuildProgress > 0.15) {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(56, 8, 200, 18);
      ctx.setLineDash([]);
      for (const d of this.builderDrones) {
        const dy = Math.round(d.y + Math.sin(this.time * 6 + d.phase) * 3);
        const dx = Math.round(d.x);
        ctx.fillStyle = '#FACC15'; ctx.fillRect(dx - 5, dy - 3, 10, 6);
        ctx.fillStyle = '#0F172A'; ctx.fillRect(dx - 3, dy - 1, 6, 2);
        ctx.fillStyle = '#76B900'; ctx.fillRect(dx - 1, dy - 1, 2, 2);
        ctx.fillStyle = '#E2E8F0'; ctx.fillRect(dx - 7, dy - 5, 14, 1);
        ctx.strokeStyle = '#FEF08A';
        ctx.beginPath(); ctx.moveTo(dx, dy - 3); ctx.lineTo(dx + Math.sin(this.time * 24) * 3, 16); ctx.stroke();
      }
      ctx.restore();
    }

    if (w === 'storm' || w === 'collapse' || w === 'flood') {
      ctx.save();
      const isFlood = w === 'flood';
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 9);
      ctx.fillStyle = isFlood ? 'rgba(56, 189, 248, 0.22)' : 'rgba(239, 68, 68, 0.24)';
      ctx.globalAlpha = pulse;
      ctx.fillRect(0, 0, WORLD_W, 10);
      ctx.globalAlpha = 1;

      const stripY = WORLD_H - 11;
      ctx.fillStyle = isFlood ? '#0369A1' : '#991B1B';
      ctx.fillRect(0, stripY, WORLD_W, 11);
      const scroll = Math.floor((this.time * 36) % 16);
      ctx.fillStyle = isFlood ? '#38BDF8' : '#FACC15';
      for (let x = -16; x < WORLD_W + 16; x += 16) {
        ctx.fillRect(x + scroll, stripY, 6, 2);
        ctx.fillRect(x + scroll, stripY + 9, 6, 2);
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 6px "Press Start 2P", monospace';
      const bannerText = w === 'collapse'
        ? '  WARNING! ROOF COLLAPSE! 헛도는 중!  '
        : w === 'flood'
          ? '  ALERT! TOKEN FLOOD! 냉각수 범람!  '
          : '  WARNING! 헛짓거리 감지 · 확인 필요!  ';
      const tx = -Math.floor((this.time * 42) % 240);
      ctx.fillText(bannerText + bannerText + bannerText, tx, stripY + 8);
      ctx.restore();
    }
  }

  drawLivePipCam(ctx) {
    const featured = this.getFeaturedMissionAgent();
    if (!featured) { this.pipRect = null; return; }
    const pw = 108, ph = 66;
    const px = WORLD_W - pw - 10, py = WORLD_H - ph - 14;
    this.pipRect = { x: px, y: py, w: pw, h: ph };
    // Alternate between Dedicated Project World and 166-Scene Multi-Angle Micro-Scene every 8s!
    const showMicro = !featured.mission || featured.mission === 'hq' || (Math.floor(this.time / 8) % 2 === 1);
    const micro = this.currentMicroScene || pickMicroScene(featured.phase || 'thinking', 0, featured.microSceneHint || featured.title);

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    ctx.fillRect(px + 2, py + 2, pw, ph);
    ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    ctx.translate(px, py);
    if (showMicro) {
      ctx.scale(pw / 146, ph / 90);
      renderMicroSceneStage(ctx, 146, 90, this.time, micro, featured, this.assets);
    } else {
      ctx.scale(pw / WORLD_W, ph / WORLD_H);
      renderMissionScene(ctx, WORLD_W, WORLD_H, featured.mission, this.time, this.assets, featured, false);
    }
    ctx.restore();

    const meta = MISSION_META[featured.mission] || MISSION_META.vfx_roto;
    ctx.save();
    ctx.strokeStyle = showMicro ? '#FACC15' : '#76B900'; ctx.lineWidth = 1.2;
    ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
    ctx.fillStyle = 'rgba(6, 10, 12, 0.9)';
    ctx.fillRect(px + 1, py + 1, pw - 2, 11);
    if (Math.floor(this.time * 2.5) % 2 === 0) {
      ctx.fillStyle = '#EF4444'; ctx.fillRect(px + 4, py + 4, 3, 3);
    }
    ctx.fillStyle = showMicro ? '#FEF08A' : '#BEF264';
    ctx.font = 'bold 5.5px "Pretendard", sans-serif';
    const pipLabel = showMicro ? `${micro.icon} ${micro.title}`.slice(0, 15) : `${meta.icon} ${meta.label}`;
    ctx.fillText(pipLabel, px + 10, py + 9);
    ctx.restore();
  }

  drawGpuPcbFloor(ctx) {
    const { pcbTile, loungeTile } = this.steamArt;
    // Spacious Left/Center GPU Foundry PCB Floor (cols 1..25, rows 2..23)
    for (let y = 2 * TILE; y < (ROWS - 1) * TILE; y += 32) {
      for (let x = TILE; x < 25 * TILE; x += 32) ctx.drawImage(pcbTile, x, y);
    }
    const over = this.weather === 'collapse' || this.weather === 'storm' || this.maxContextPct >= 75;
    ctx.save();
    ctx.strokeStyle = over ? 'rgba(245, 158, 11, 0.36)' : 'rgba(118, 185, 0, 0.34)';
    ctx.lineWidth = 1;
    // Glowing horizontal GPU data highways across the HUGE Central Plaza!
    const busYs = [10 * TILE + 4, 11 * TILE + 2, 12 * TILE + 4, 13 * TILE + 6];
    for (const y of busYs) { ctx.beginPath(); ctx.moveTo(TILE + 4, y + 0.5); ctx.lineTo(25 * TILE + 12, y + 0.5); ctx.stroke(); }
    const busXs = [4.5 * TILE, 9.5 * TILE, 15.5 * TILE, 20.5 * TILE];
    for (const x of busXs) { ctx.beginPath(); ctx.moveTo(x + 0.5, 2.5 * TILE); ctx.lineTo(x + 0.5, (ROWS - 1.5) * TILE); ctx.stroke(); }
    ctx.fillStyle = '#EAB308';
    for (const x of busXs) { for (const y of [10 * TILE + 4, 13 * TILE + 6]) ctx.fillRect(Math.round(x - 1), Math.round(y - 1), 3, 3); }
    const pulseSpeed = 62 + this.busyLoad * 120 + (over ? 55 : 0);
    for (let i = 0; i < busYs.length; i++) {
      const y = busYs[i];
      const px = TILE + ((this.time * pulseSpeed + i * 97) % (24 * TILE));
      ctx.fillStyle = over ? '#FBBF24' : '#A3E635';
      ctx.fillRect(Math.round(px), y, 10, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(px + 8), y, 2, 2);
    }
    ctx.restore();

    // Giant Dual Cooling Fans flanking the Central Blackwell Plaza!
    this.drawCoolingFan(ctx, 2.2 * TILE, 11.5 * TILE, 16);
    this.drawCoolingFan(ctx, 23.2 * TILE, 11.5 * TILE, 16);

    // Wide Illuminated Doorways between Foundry & East Wing (col 25)
    for (const r of [8, 9, 10, 11, 12, 17, 18, 19]) {
      ctx.fillStyle = '#182A22'; ctx.fillRect(25 * TILE, r * TILE, TILE, TILE);
      ctx.fillStyle = over ? '#F59E0B' : '#76B900';
      ctx.fillRect(25 * TILE, r * TILE, 1, TILE); ctx.fillRect(26 * TILE - 1, r * TILE, 1, TILE);
    }

    // East Wing Upper: Spacious Lounge & Arcade Hall (cols 26..39, rows 2..13)
    for (let y = 2 * TILE; y < 13 * TILE; y += 32) {
      for (let x = 26 * TILE; x < (COLS - 1) * TILE; x += 32) ctx.drawImage(loungeTile, x, y);
    }
    // Checkered Cafe Bar corner in East Lounge
    for (let r = 8; r <= 12; r++) {
      for (let c = 34; c <= 38; c++) {
        ctx.fillStyle = (c + r) % 2 === 0 ? '#27313C' : '#131920';
        ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
      }
    }

    // East Wing Bottom-Left: 🚻 RESTROOM SUITE (cols 26..33, rows 14..23) — Crisp Blue-White Tile Floor!
    for (let r = 14; r < ROWS - 1; r++) {
      for (let c = 26; c < 33; c++) {
        ctx.fillStyle = (c + r) % 2 === 0 ? '#182B3A' : '#132330';
        ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
      }
    }

    // East Wing Bottom-Right: 🚬 OUTDOOR SMOKING TERRACE (cols 34..39, rows 14..23) — Dark Wood Deck + Warm Lamp!
    for (let r = 14; r < ROWS - 1; r++) {
      ctx.fillStyle = r % 2 === 0 ? '#261B14' : '#1E150F';
      ctx.fillRect(34 * TILE, r * TILE, 5 * TILE, TILE);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(34 * TILE, r * TILE + TILE - 1, 5 * TILE, 1);
    }
    // Warm outdoor streetlamp glow over Smoking Terrace
    const sGlow = ctx.createRadialGradient(36.5 * TILE, 18 * TILE, 4, 36.5 * TILE, 18 * TILE, 56);
    sGlow.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    sGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = sGlow;
    ctx.fillRect(33 * TILE, 14 * TILE, 6 * TILE, 9 * TILE);

    // Spacious Color-Coded Zone Rugs!
    this.drawStudioRug(ctx, 2.2 * TILE, 2.6 * TILE, 9.8 * TILE, 4.4 * TILE, '#4F9EFF', '#0F224A');   // GEMINI · GPT
    this.drawStudioRug(ctx, 13.2 * TILE, 2.6 * TILE, 10.6 * TILE, 4.4 * TILE, '#10B981', '#052E22'); // CODEX · HERMES
    this.drawStudioRug(ctx, 2.2 * TILE, 16.4 * TILE, 21.6 * TILE, 4.8 * TILE, '#E07850', '#3E1A0E'); // CLAUDE
    this.drawStudioRug(ctx, 29.2 * TILE, 4.2 * TILE, 5.4 * TILE, 6.2 * TILE, '#76B900', '#162A12');  // LOUNGE
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(TILE, 2 * TILE, WORLD_W - TILE * 2, 4);
  }

  drawCoolingFan(ctx, cx, cy, r) {
    const over = this.weather === 'collapse' || this.weather === 'storm' || this.maxContextPct >= 75;
    ctx.save();
    ctx.fillStyle = '#070B09';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = over ? '#EF4444' : this.busyLoad > 0 ? '#76B900' : '#334155';
    ctx.lineWidth = 1.4; ctx.stroke();
    ctx.translate(cx, cy); ctx.rotate(this.fanAngle);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.fillStyle = '#25332C'; ctx.fillRect(-1.5, -r + 2, 3.5, r - 3);
      ctx.fillStyle = '#475E52'; ctx.fillRect(-0.5, -r + 2, 1.5, r - 4);
    }
    ctx.fillStyle = '#0F172A'; ctx.beginPath(); ctx.arc(0, 0, 3.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = over ? '#FBBF24' : '#76B900'; ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
    ctx.restore();
  }

  drawStudioRug(ctx, x, y, w, h, accent, dark) {
    ctx.save();
    ctx.fillStyle = dark; ctx.globalAlpha = 0.5; ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 0.82; ctx.strokeStyle = accent; ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.fillStyle = accent;
    ctx.fillRect(x, y, 5, 2); ctx.fillRect(x, y, 2, 5);
    ctx.fillRect(x + w - 5, y, 5, 2); ctx.fillRect(x + w - 2, y, 2, 5);
    ctx.fillRect(x, y + h - 2, 5, 2); ctx.fillRect(x, y + h - 5, 2, 5);
    ctx.fillRect(x + w - 5, y + h - 2, 5, 2); ctx.fillRect(x + w - 2, y + h - 5, 2, 5);
    ctx.restore();
  }

  drawNvidiaWalls(ctx) {
    const over = this.weather === 'collapse' || this.weather === 'storm';
    ctx.fillStyle = '#070B09';
    ctx.fillRect(0, 0, WORLD_W, TILE); ctx.fillRect(0, 0, TILE, WORLD_H);
    ctx.fillRect(WORLD_W - TILE, 0, TILE, WORLD_H); ctx.fillRect(0, WORLD_H - TILE, WORLD_W, TILE);

    ctx.fillStyle = '#141B17';
    ctx.fillRect(TILE * 2, WORLD_H - 12, TILE * 15, 10);
    for (let x = TILE * 2 + 4; x < TILE * 17 - 4; x += 5) {
      if (x > TILE * 5.2 && x < TILE * 6.0) continue;
      ctx.fillStyle = '#D97706'; ctx.fillRect(x, WORLD_H - 11, 3, 8);
      ctx.fillStyle = '#FDE047'; ctx.fillRect(x, WORLD_H - 11, 2, 6);
    }
    for (let y = TILE * 2; y < WORLD_H - TILE * 2; y += 6) {
      ctx.fillStyle = '#1E293B'; ctx.fillRect(2, y, 11, 3);
      ctx.fillStyle = '#475569'; ctx.fillRect(2, y, 11, 1);
    }

    ctx.fillStyle = '#16201D';
    ctx.fillRect(TILE, 5, WORLD_W - TILE * 2, 27);
    ctx.fillStyle = over ? '#EF4444' : this.weather === 'flood' ? '#38BDF8' : '#76B900';
    ctx.fillRect(TILE, 5, WORLD_W - TILE * 2, 2);
    ctx.fillStyle = '#2B3E36';
    ctx.fillRect(TILE, 30, WORLD_W - TILE * 2, 2);

    // Wide Panoramic Top Window spanning the expanded Foundry!
    const winX = 4.5 * TILE, winY = 8, winW = 16.5 * TILE, winH = 21;
    ctx.save();
    ctx.beginPath(); ctx.rect(winX, winY, winW, winH); ctx.clip();
    const isStormy = this.weather === 'storm' || this.weather === 'collapse' || this.weather === 'rain';
    const isSunny = this.weather === 'sunny' || this.weather === 'rebuilding';
    ctx.fillStyle = isStormy ? '#111827' : isSunny ? '#38BDF8' : (this.isNightTime() ? '#070E24' : '#38BDF8');
    ctx.fillRect(winX, winY, winW, winH);
    if (isSunny) {
      ctx.fillStyle = '#FEF08A'; ctx.fillRect(winX + 18, winY + 2, 5, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      const cd = Math.floor((this.time * 4) % winW);
      ctx.fillRect(winX + ((10 + cd) % winW), winY + 5, 14, 3);
      ctx.fillRect(winX + ((70 + cd) % winW), winY + 3, 18, 3);
    } else if (isStormy) {
      ctx.fillStyle = '#334155'; ctx.fillRect(winX, winY, winW, 7);
    } else {
      ctx.fillStyle = '#FEF08A'; ctx.fillRect(winX + 18, winY + 3, 4, 4);
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(winX + 8 + i * 12, winY + 2 + (i % 3) * 4, 1, 1);
      }
    }
    const rx = winX + winW - 22, ry = winY + this.extRocketY - 8;
    ctx.fillStyle = '#F8FAFC'; ctx.fillRect(rx, ry, 4, 8);
    ctx.fillStyle = '#EF4444'; ctx.fillRect(rx + 1, ry - 2, 2, 2);
    if (this.extRocketLaunching) { ctx.fillStyle = '#FACC15'; ctx.fillRect(rx, ry + 8, 4, 5 + Math.sin(this.time * 30) * 2); }
    ctx.fillStyle = '#1E293B'; ctx.fillRect(winX, winY + 15, winW, 6);
    const tx = winX + ((this.extTeslaX) % (winW + 40)) - 20;
    ctx.fillStyle = 'rgba(190, 242, 100, 0.38)'; ctx.fillRect(tx + 12, winY + 15, 16, 4);
    ctx.fillStyle = '#CBD5E1'; ctx.fillRect(tx, winY + 14, 12, 4);
    ctx.fillStyle = '#EF4444'; ctx.fillRect(tx, winY + 15, 2, 1);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(tx + 10, winY + 15, 2, 1);
    ctx.restore();
    ctx.strokeStyle = '#334155'; ctx.strokeRect(winX + 0.5, winY + 0.5, winW - 1, winH - 1);

    ctx.fillStyle = '#090E0C';
    ctx.fillRect(29.5 * TILE, 9, 5.4 * TILE, 18);
    ctx.strokeStyle = '#76B900'; ctx.strokeRect(29.5 * TILE + 0.5, 9.5, 5.4 * TILE - 1, 17);
    ctx.fillStyle = '#76B900'; ctx.font = 'bold 6px "Press Start 2P", monospace';
    ctx.fillText('CAFE BAR', 30.2 * TILE, 21);

    // Main Vertical Partition Wall (col 25) with 2 Wide Doorways!
    ctx.fillStyle = '#0A100D';
    ctx.fillRect(25 * TILE, 0, TILE, 8 * TILE);
    ctx.fillRect(25 * TILE, 13 * TILE, TILE, 4 * TILE);
    ctx.fillRect(25 * TILE, 20 * TILE, TILE, 4 * TILE);
    ctx.fillStyle = over ? '#EF4444' : '#76B900';
    ctx.fillRect(25 * TILE + 7, 1 * TILE, 2, 6.5 * TILE);
    ctx.fillRect(25 * TILE + 7, 13.5 * TILE, 2, 3 * TILE);

    // Horizontal East Wing Wall separating Lounge from Restroom & Smoking Terrace (row 13)!
    ctx.fillStyle = '#121C18';
    ctx.fillRect(26 * TILE, 13 * TILE, 3 * TILE, TILE);
    ctx.fillRect(31 * TILE, 13 * TILE, 4 * TILE, TILE);
    ctx.fillRect(37 * TILE, 13 * TILE, 2 * TILE, TILE);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(26 * TILE, 13 * TILE + 13, 3 * TILE, 2);
    ctx.fillStyle = '#FDBA74';
    ctx.fillRect(34 * TILE, 13 * TILE + 13, 5 * TILE, 2);

    // Divider Wall between 🚻 Restroom and 🚬 Smoking Terrace (col 33)
    ctx.fillStyle = '#121C18';
    ctx.fillRect(33 * TILE, 14 * TILE, TILE, 4 * TILE);
    ctx.fillRect(33 * TILE, 21 * TILE, TILE, 2 * TILE);

    const F = this.assets.furniture || {};
    if (F.HANGING_PLANT) { ctx.drawImage(F.HANGING_PLANT, 1 * TILE, 4); ctx.drawImage(F.HANGING_PLANT, 24 * TILE, 4); }
    if (F.SMALL_PAINTING) ctx.drawImage(F.SMALL_PAINTING, 27.3 * TILE, 4);
    if (F.SMALL_PAINTING_2) ctx.drawImage(F.SMALL_PAINTING_2, 36.2 * TILE, 4);
  }

  drawZoneLabels(ctx) {
    const drawTag = (x, y, text, color) => {
      ctx.save();
      ctx.font = 'bold 6px "Pretendard", "JetBrains Mono", sans-serif';
      const tw = ctx.measureText(text).width;
      ctx.fillStyle = 'rgba(6, 10, 8, 0.92)';
      ctx.fillRect(x - 3, y - 7, tw + 7, 10);
      ctx.fillStyle = color; ctx.fillRect(x - 3, y - 7, 2, 10);
      ctx.fillText(text, x + 2, y + 1);
      ctx.restore();
    };
    drawTag(2.4 * TILE,  2.5 * TILE,  '✦ 1F 지피티 · GEMINI 작업실', '#7DD3FC');
    drawTag(13.4 * TILE, 2.5 * TILE,  '>_ 2F 코덱스 · 마린 연구실',  '#6EE7B7');
    drawTag(2.4 * TILE,  16.3 * TILE, '✳ 3F 클로드 스튜디오',        '#F9B896');
    drawTag(9.2 * TILE,  9.2 * TILE,  '💚 BLACKWELL 중앙 광장',      '#BEF264');
    drawTag(26.6 * TILE, 2.5 * TILE,  '🛋️ 휴게실 & 아케이드 카페',   '#BEF264');
    drawTag(26.6 * TILE, 14.5 * TILE, '🚻 화장실 (RESTROOM)',        '#7DD3FC');
    drawTag(34.3 * TILE, 14.5 * TILE, '🚬 야외 흡연장',              '#FDBA74');
  }

  drawSubagentTethers(ctx) {
    for (const actor of this.actors.values()) {
      if (!actor.data.isSubagent || !actor.data.parentThreadId) continue;
      const parent = this.actors.get(actor.data.parentThreadId);
      if (!parent) continue;
      const theme = BRAND_THEMES[actor.data.provider] || BRAND_THEMES.claude;
      ctx.save();
      ctx.strokeStyle = theme.primary; ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]); ctx.lineDashOffset = -this.time * 22; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.moveTo(parent.x + 8, parent.y - 6); ctx.lineTo(actor.x + 8, actor.y - 6); ctx.stroke();
      ctx.restore();
    }
  }

  collectFurniture(list) {
    const F = this.assets.furniture || {};
    const S = this.steamArt;
    const addSprite = (img, x, y, sortY, extraDraw = null) => {
      list.push({ sortY, draw: (ctx) => { if (img) ctx.drawImage(img, Math.round(x), Math.round(y)); if (extraDraw) extraDraw(ctx); } });
    };
    const dgxF = Math.floor(this.time * 4) % S.dgxFrames.length;
    addSprite(S.dgxFrames[dgxF], 2.2 * TILE, 2, 2.4 * TILE);
    addSprite(S.dgxFrames[(dgxF + 2) % S.dgxFrames.length], 22.0 * TILE, 2, 2.4 * TILE);
    // Central Blackwell Reactor & Jensen GPU Oven in the HUGE Central Plaza!
    addSprite(S.reactorFrames[Math.floor(this.time * 6) % S.reactorFrames.length], 11 * TILE, 9.7 * TILE, 11.9 * TILE);
    addSprite(S.ovenFrames[Math.floor(this.time * 3) % S.ovenFrames.length], 22.2 * TILE, 8.8 * TILE, 10.8 * TILE);

    const monF = Math.floor(this.time * 5) % 4;
    for (const d of DESKS) {
      const occupantId = this.deskAssignments.get(d.id);
      const occupant = occupantId ? this.actors.get(occupantId) : null;
      const isActive = Boolean(occupant && occupant.path.length === 0 && (occupant.data.isBusy || occupant.data.state === 'celebrating'));
      const dx = d.deskCol * TILE, dy = d.deskRow * TILE;
      const theme = BRAND_THEMES[d.provider];
      const monSet = S.monitors[d.provider] || S.monitors.gemini;

      const deskLv = this.deskLevels[d.provider] || 1;
      addSprite(F.DESK_FRONT, dx, dy, dy + 28, (ctx) => {
        if (!F.DESK_FRONT) { ctx.fillStyle = '#3B2F2F'; ctx.fillRect(dx, dy + 6, 48, 22); }
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(dx + 2, dy + 31, 44, 3);
        ctx.fillStyle = deskLv >= 5 ? '#FACC15' : theme.primary;
        ctx.globalAlpha = isActive || deskLv >= 3 ? 0.95 : 0.35;
        ctx.fillRect(dx + 7, dy + 20, 34, deskLv >= 3 ? 3 : 2); ctx.globalAlpha = 1;
        ctx.drawImage(isActive ? monSet.on[monF] : monSet.off, dx + 7, dy - 7);
        // Visual Desk Upgrade Perks Lv.2 .. Lv.5!
        if (deskLv >= 2) {
          // Lv.2: Golden completion trophy star on desk corner
          ctx.fillStyle = '#FACC15'; ctx.fillRect(dx + 4, dy + 11, 3, 3);
        }
        if (deskLv >= 3) {
          // Lv.3: Side auxiliary vertical RGB monitor + coolant tube!
          ctx.fillStyle = '#0F172A'; ctx.fillRect(dx + 38, dy - 2, 8, 12);
          ctx.fillStyle = theme.light; ctx.fillRect(dx + 39, dy, 6, 8);
        }
        if (deskLv >= 4) {
          // Lv.4: Floating mini hologram crystal hovering above desk!
          const hb = Math.sin(this.time * 4 + dx) * 2;
          ctx.strokeStyle = theme.light; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(dx + 24, dy - 12 + hb, 8, 2.5, 0, 0, Math.PI * 2); ctx.stroke();
        }
        if (deskLv >= 5) {
          // Lv.5: Mythic Golden Blackwell Shrine Crown + golden sparkles!
          const hb = Math.sin(this.time * 5 + dx) * 1.5;
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(dx + 20, dy - 18 + hb, 8, 3);
          ctx.fillRect(dx + 20, dy - 20 + hb, 2, 2);
          ctx.fillRect(dx + 23, dy - 21 + hb, 2, 3);
          ctx.fillRect(dx + 26, dy - 20 + hb, 2, 2);
        }
      });
      if (F.CHAIR_BACK) addSprite(F.CHAIR_BACK, d.seatCol * TILE, d.seatRow * TILE + 2, d.seatRow * TILE + 12);
    }

    if (F.SOFA_FRONT) addSprite(F.SOFA_FRONT, 31 * TILE, 5 * TILE, 5 * TILE + 10);
    if (F.COFFEE_TABLE) addSprite(F.COFFEE_TABLE, 31 * TILE, 6 * TILE + 4, 8 * TILE + 2, (ctx) => { if (F.COFFEE) ctx.drawImage(F.COFFEE, 31 * TILE + 8, 6 * TILE + 4); });
    if (F.SOFA_BACK) addSprite(F.SOFA_BACK, 31 * TILE, 9 * TILE, 9 * TILE + 16);
    if (F.SOFA_SIDE) {
      addSprite(F.SOFA_SIDE, 30 * TILE - 2, 6 * TILE + 4, 8 * TILE + 4);
      list.push({ sortY: 8 * TILE + 4, draw: (ctx) => { ctx.save(); ctx.translate(34 * TILE + 2, 6 * TILE + 4); ctx.scale(-1, 1); ctx.drawImage(F.SOFA_SIDE, 0, 0); ctx.restore(); } });
    }
    addSprite(S.arcadeFrames[Math.floor(this.time * 4) % S.arcadeFrames.length], 27.6 * TILE, 7.6 * TILE, 9.8 * TILE);
    addSprite(F.SMALL_TABLE_FRONT, 36 * TILE, 9 * TILE, 11 * TILE, (ctx) => ctx.drawImage(S.espresso, 36 * TILE + 6, 9 * TILE - 8));

    // 🚻 Restroom Stalls + Sinks (cols 27..32, row 15..16)
    list.push({
      sortY: 16 * TILE,
      draw: (ctx) => {
        for (let i = 0; i < 3; i++) {
          const sx = (27 + i * 2) * TILE;
          const sy = 15 * TILE;
          ctx.fillStyle = '#334155'; ctx.fillRect(sx, sy, 22, 24);
          ctx.fillStyle = '#475569'; ctx.fillRect(sx + 2, sy + 2, 18, 20);
          const occ = [...this.actors.values()].some((a) => a.loungeSpot?.tag === 'restroom');
          ctx.fillStyle = (occ && i === 0) ? '#EF4444' : '#4ADE80';
          ctx.fillRect(sx + 15, sy + 11, 3, 3);
        }
        // Restroom Washbasin + Glowing Mirror on right wall
        ctx.fillStyle = '#93C5FD'; ctx.fillRect(32 * TILE + 2, 19 * TILE, 10, 22);
        ctx.fillStyle = '#E2E8F0'; ctx.fillRect(32 * TILE + 4, 19 * TILE + 4, 6, 14);
      }
    });

    // 🚬 Smoking Terrace Standing Ashtray + Outdoor Bench + Glowing Streetlamp (cols 34..38, rows 15..22)
    list.push({
      sortY: 19 * TILE,
      draw: (ctx) => {
        // Outdoor wooden bench
        ctx.fillStyle = '#78350F'; ctx.fillRect(34.8 * TILE, 16.5 * TILE, 26, 9);
        ctx.fillStyle = '#92400E'; ctx.fillRect(34.8 * TILE, 16.5 * TILE, 26, 3);
        // Standing stainless ashtray pillar with glowing orange ember!
        const ax = 37.5 * TILE, ay = 18.8 * TILE;
        ctx.fillStyle = '#64748B'; ctx.fillRect(ax, ay, 8, 16);
        ctx.fillStyle = '#94A3B8'; ctx.fillRect(ax - 1, ay, 10, 3);
        ctx.fillStyle = Math.floor(this.time * 5) % 2 === 0 ? '#F97316' : '#EF4444';
        ctx.fillRect(ax + 3, ay - 1, 2, 2);
      }
    });

    if (F.PLANT) addSprite(F.PLANT, 1 * TILE, 2 * TILE - 8, 3 * TILE);
    if (F.CACTUS) addSprite(F.CACTUS, 24 * TILE, 2 * TILE - 8, 3 * TILE);
    if (F.PLANT_2) addSprite(F.PLANT_2, 26 * TILE, 2 * TILE - 8, 3 * TILE);
    if (F.PLANT) addSprite(F.PLANT, 38 * TILE, 2 * TILE - 8, 3 * TILE);
    if (F.PLANT_2) addSprite(F.PLANT_2, 1 * TILE, 21 * TILE - 4, 22 * TILE + 8);
    if (F.BIN) addSprite(F.BIN, 24 * TILE, 21 * TILE + 4, 22 * TILE + 8);
    if (F.PLANT) addSprite(F.PLANT, 37.5 * TILE, 21 * TILE, 22 * TILE + 8);
  }

  drawSwimTube(ctx, cx, cy) {
    ctx.save();
    ctx.strokeStyle = '#F97316'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy, 8, 3.2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]); ctx.stroke();
    ctx.restore();
  }

  drawFallbackPixelChar(ctx, x, y, color) {
    ctx.fillStyle = '#0F172A'; ctx.fillRect(x + 3, y + 8, 10, 22);
    ctx.fillStyle = color; ctx.fillRect(x + 4, y + 9, 8, 18);
    ctx.fillStyle = '#FDE68A'; ctx.fillRect(x + 5, y + 10, 6, 6);
  }

  drawRiggedSprite(ctx, sprite, fallbackColor, col, dir, x, y, z, scale, ent, isGrabbed) {
    const w = 16 * scale, h = 32 * scale;
    const shockJitter = ent.shockTimer > 0 ? (Math.random() - 0.5) * 3.5 : 0;
    const dangleSwing = isGrabbed ? Math.sin(this.time * 18) * 0.16 : 0;

    ctx.save();
    // Anchor at character feet for clean squash-and-stretch rigging!
    const anchorX = Math.round(x + w / 2 + shockJitter);
    const anchorY = Math.round(y + h - z);
    ctx.translate(anchorX, anchorY);
    if (dangleSwing) ctx.rotate(dangleSwing);
    ctx.scale(ent.squashX || 1, ent.squashY || 1);

    // Golden blessing halo above blessed characters!
    if (ent.blessTimer > 0) {
      ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(0, -h + 3, 6, 2.2, 0, 0, Math.PI * 2); ctx.stroke();
    }

    if (!sprite) {
      this.drawFallbackPixelChar(ctx, -w / 2, -h, fallbackColor);
    } else if (dir === 'left') {
      ctx.drawImage(sprite.leftRow, col * 16, 0, 16, 32, -w / 2, -h, w, h);
    } else {
      const row = dir === 'up' ? 1 : dir === 'right' ? 2 : 0;
      ctx.drawImage(sprite.sheet, col * 16, row * 32, 16, 32, -w / 2, -h, w, h);
    }

    // Electric shock white flicker & spinning dizzy stars!
    if (ent.shockTimer > 0) {
      if (Math.floor(this.time * 24) % 2 === 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
        ctx.fillRect(-w / 2 + 2, -h + 6, w - 4, h - 8);
      }
      ctx.fillStyle = '#FEF08A';
      for (let i = 0; i < 3; i++) {
        const ang = this.time * 8 + (i * Math.PI * 2) / 3;
        ctx.fillRect(Math.round(Math.cos(ang) * 7), Math.round(-h + 4 + Math.sin(ang) * 2.5), 2, 2);
      }
    }
    ctx.restore();
  }

  collectJensen(list) {
    const j = this.jensen;
    const isGrabbed = this.grabbed?.entity === j && this.grabbed.moved;
    list.push({
      sortY: isGrabbed ? 9999 : j.y + 15.2,
      draw: (ctx) => {
        const sprite = this.assets.characters?.jensen?.[0];
        const isMoving = j.path.length > 0 || isGrabbed;
        const col = isMoving ? [0, 1, 2, 1][Math.floor(j.animTime * (isGrabbed ? 14 : 6.5)) % 4] : 1;
        const bobFloat = !isGrabbed && this.waterLevel > 0.35 ? Math.sin(this.time * 4.2) * 2.5 : 0;
        const drawX = Math.round(j.x);
        const drawY = Math.round(j.y - 16 + bobFloat);

        // Ground shadow shrinks when lifted by God Hand!
        const shScale = Math.max(0.4, 1 - j.z / 45);
        ctx.save();
        ctx.fillStyle = '#76B900';
        ctx.globalAlpha = 0.55 + 0.25 * Math.sin(this.time * 4);
        ctx.beginPath(); ctx.ellipse(j.x + 8, j.y + 13, 9.5 * shScale, 4 * shScale, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        this.drawRiggedSprite(ctx, sprite, '#76B900', col, j.dir, drawX, drawY, j.z, 1.0, j, isGrabbed);

        const py = drawY - j.z;
        if (!isGrabbed && this.waterLevel > 0.35) this.drawSwimTube(ctx, drawX + 8, py + 24);
        else if (this.weather === 'rebuilding') {
          ctx.fillStyle = '#FACC15'; ctx.fillRect(drawX + 13, py + 14, 5, 3);
          ctx.fillStyle = '#78350F'; ctx.fillRect(drawX + 15, py + 17, 2, 5);
        } else if (this.weather === 'storm' || this.weather === 'collapse') {
          ctx.fillStyle = '#EF4444'; ctx.fillRect(drawX + 13, py + 15, 5, 4);
          ctx.fillStyle = '#FFFFFF'; ctx.fillRect(drawX + 17, py + 14, 2, 6);
        } else {
          ctx.fillStyle = '#FACC15'; ctx.fillRect(drawX + 13, py + 17, 4, 4);
          ctx.fillStyle = '#76B900'; ctx.fillRect(drawX + 14, py + 18, 2, 2);
        }
      }
    });
  }

  collectActors(list) {
    for (const actor of this.actors.values()) {
      const isGrabbed = this.grabbed?.entity === actor && this.grabbed.moved;
      list.push({ sortY: isGrabbed ? 9998 : actor.y + 15, draw: (ctx) => this.drawActor(ctx, actor, isGrabbed) });
    }
  }

  drawActor(ctx, actor, isGrabbed) {
    const provider = actor.data.provider;
    const theme = BRAND_THEMES[provider] || BRAND_THEMES.gemini;
    const sheets = this.assets.characters?.[provider];
    const sprite = sheets?.length ? sheets[actor.variant % sheets.length] : null;

    const isMoving = actor.path.length > 0 || isGrabbed;
    const isSeatedAtDesk = !isMoving && Boolean(actor.deskId);
    const isSeatedLounge = !isMoving && !actor.deskId && Boolean(actor.loungeSpot?.seated);
    const isSelected = this.selectedId === actor.id;
    const isHovered = this.hoveredId === actor.id;
    const scale = actor.data.isSubagent ? 0.84 : 1.0;

    let col = 1;
    if (isMoving) col = [0, 1, 2, 1][Math.floor(actor.animTime * (isGrabbed ? 15 : actor.data.isBusy ? 9 : 6)) % 4];
    else if (isSeatedAtDesk) {
      const act = actor.data.activity?.action;
      if (act === 'thinking' || act === 'search') col = 5 + (Math.floor(actor.animTime * 2.5) % 2);
      else if (actor.data.isBusy) col = 3 + (Math.floor(actor.animTime * 7) % 2);
      else col = 7;
    } else if (isSeatedLounge) col = 7;

    const bobFloat = !isGrabbed && this.waterLevel > 0.35 ? Math.sin(this.time * 4.5 + actor.x * 0.1) * 2.4 : 0;
    const drawX = Math.round(actor.x + (16 * (1 - scale)) / 2);
    const drawY = Math.round(actor.y - 16 * scale + bobFloat + (isSeatedAtDesk ? 1 : 0));

    const shScale = Math.max(0.4, 1 - actor.z / 45);
    const ctxPct = actor.data.contextPct || 20;
    ctx.save();
    if (actor.data.isBusy || isSelected || isHovered) {
      ctx.fillStyle = ctxPct >= 75 ? '#F59E0B' : theme.primary;
      ctx.globalAlpha = isSelected ? 0.9 : (0.45 + 0.35 * Math.sin(this.time * 5.5));
      ctx.beginPath(); ctx.ellipse(actor.x + 8, actor.y + 13, 8.5 * scale * shScale, 3.6 * scale * shScale, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(actor.x + 8, actor.y + 13, 6 * scale * shScale, 2.5 * scale * shScale, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    this.drawRiggedSprite(ctx, sprite, theme.primary, col, actor.dir, drawX, drawY, actor.z, scale, actor, isGrabbed);

    if (!isGrabbed && this.waterLevel > 0.38) {
      this.drawSwimTube(ctx, drawX + (16 * scale) / 2, drawY - actor.z + 32 * scale * 0.74);
    }
    if (isSelected) {
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1;
      ctx.strokeRect(drawX - 1, drawY - actor.z + 2, Math.round(16 * scale) + 2, Math.round(32 * scale) - 2);
    }
  }

  collectPets(list) {
    for (const pet of this.pets) {
      const pAsset = this.assets.pets?.[pet.kind];
      if (!pAsset) continue;
      const isGrabbed = this.grabbed?.entity === pet && this.grabbed.moved;
      list.push({
        sortY: isGrabbed ? 9997 : pet.y + 14,
        draw: (ctx) => {
          const moving = pet.path.length > 0 || isGrabbed;
          const f = Math.floor(pet.frameTimer * (moving ? 8 : 2.5)) % 3;
          const bob = !isGrabbed && this.waterLevel > 0.35 ? Math.sin(this.time * 5 + pet.x) * 2.5 : 0;
          const py = Math.round(pet.y - 16 + bob - pet.z);
          ctx.fillStyle = 'rgba(0,0,0,0.38)';
          ctx.beginPath(); ctx.ellipse(pet.x + 8, pet.y + 13, 6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
          if (moving && pet.dir === 'right') ctx.drawImage(pAsset.img, f * 32, 64, 32, 32, Math.round(pet.x - 8), py, 32, 32);
          else if (moving && pet.dir === 'left') ctx.drawImage(pAsset.leftRow, f * 32, 0, 32, 32, Math.round(pet.x - 8), py, 32, 32);
          else if (pet.dir === 'up') ctx.drawImage(pAsset.img, (moving ? f : 3 + f) * 16, 32, 16, 32, Math.round(pet.x), py, 16, 32);
          else ctx.drawImage(pAsset.img, (moving ? f : 3 + f) * 16, 0, 16, 32, Math.round(pet.x), py, 16, 32);
          if (!isGrabbed && this.waterLevel > 0.35) this.drawSwimTube(ctx, pet.x + 8, py + 24);
          if (pet.heartTimer > 0) { ctx.font = '8px sans-serif'; ctx.fillText('💚', Math.round(pet.x + 4), Math.round(py + 2 - (2.6 - pet.heartTimer) * 4)); }
        }
      });
    }
  }

  drawLighting(ctx) {
    ctx.save();
    if (this.weather === 'storm' || this.weather === 'collapse') {
      ctx.fillStyle = 'rgba(10, 8, 16, 0.30)';
      ctx.fillRect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
    } else if (this.isNightTime() && this.weather !== 'sunny' && this.weather !== 'rebuilding') {
      ctx.fillStyle = 'rgba(4, 10, 9, 0.22)';
      ctx.fillRect(TILE, TILE, WORLD_W - TILE * 2, WORLD_H - TILE * 2);
    }
    ctx.globalCompositeOperation = 'lighter';
    const rGrad = ctx.createRadialGradient(12.5 * TILE, 10.6 * TILE, 6, 12.5 * TILE, 10.6 * TILE, 72);
    rGrad.addColorStop(0, this.weather === 'collapse' ? 'rgba(239, 68, 68, 0.38)' : this.weather === 'flood' ? 'rgba(56, 189, 248, 0.38)' : 'rgba(118, 185, 0, 0.32)');
    rGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rGrad;
    ctx.fillRect(12.5 * TILE - 72, 10.6 * TILE - 72, 144, 144);

    for (const d of DESKS) {
      const occId = this.deskAssignments.get(d.id);
      const occ = occId ? this.actors.get(occId) : null;
      if (!occ || !occ.data.isBusy) continue;
      const theme = BRAND_THEMES[d.provider];
      const cx = (d.deskCol + 1.5) * TILE, cy = (d.deskRow + 0.8) * TILE;
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 38);
      grad.addColorStop(0, theme.glow);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 38, cy - 38, 76, 76);
    }
    ctx.restore();
  }

  drawOverlays(ctx) {
    const sorted = [...this.actors.values()].sort((a, b) => a.y - b.y);
    for (const actor of sorted) {
      const d = actor.data;
      const theme = BRAND_THEMES[d.provider] || BRAND_THEMES.gemini;
      const cx = Math.round(actor.x + 8);
      const headY = Math.round(actor.y - (d.isSubagent ? 15 : 18) - actor.z);

      const lv = Math.max(1, Math.min(99, d.level || (1 + Math.floor((d.contextPct || 20) / 18))));
      const koLabel = d.provider === 'hermes' ? '헤르메스 에이전트' : (theme.koName || theme.name);
      const badgeLabel = d.isSubagent ? `${koLabel}·SUB Lv.${lv}` : `${koLabel} Lv.${lv}`;
      ctx.save();
      ctx.font = 'bold 5.5px "Pretendard", "JetBrains Mono", sans-serif';
      const pillW = ctx.measureText(badgeLabel).width + 13, pillH = 11;
      const px = Math.round(cx - pillW / 2), py = headY - 11;

      ctx.fillStyle = 'rgba(7, 11, 10, 0.92)';
      ctx.fillRect(px, py, pillW, pillH);
      ctx.strokeStyle = theme.primary; ctx.lineWidth = 0.8;
      ctx.strokeRect(px + 0.4, py + 0.4, pillW - 0.8, pillH - 0.8);
      drawBrandEmblem(ctx, d.provider, px + 5, py + 4.5, 0.65);
      ctx.fillStyle = theme.light; ctx.fillText(badgeLabel, px + 10, py + 6.6);

      const ctxPct = d.contextPct || 15;
      const barW = pillW - 4;
      ctx.fillStyle = '#1E293B'; ctx.fillRect(px + 2, py + 8.5, barW, 1.5);
      ctx.fillStyle = ctxPct >= 75 ? '#EF4444' : ctxPct >= 50 ? '#FACC15' : '#76B900';
      ctx.fillRect(px + 2, py + 8.5, Math.round((barW * ctxPct) / 100), 1.5);

      if (actor.emoteTimer > 0 && actor.emote && (actor.shockTimer > 0 || actor.blessTimer > 0 || this.grabbed?.entity === actor)) {
        this.drawSpeechBubble(ctx, cx, py - 3, actor.emote, '#FACC15', '#FFFFFF');
      } else if (d.state === 'waiting_user') {
        this.drawSpeechBubble(ctx, cx, py - 3 + Math.sin(this.time * 8) * 1.5, '❗ 확인 필요!', '#EF4444', '#FEE2E2');
      } else if (this.waterLevel > 0.48 && d.isBusy) {
        this.drawSpeechBubble(ctx, cx, py - 3, '🌊 어푸어푸! 토큰 폭주!', '#38BDF8', '#E0F2FE');
      } else if (this.weather === 'collapse' && d.isBusy) {
        this.drawSpeechBubble(ctx, cx, py - 3, '💥 헛돌고 있음!!', '#EF4444', '#FEE2E2');
      } else if (d.isBusy) {
        const mIcon = MISSION_META[d.mission]?.icon || d.activity?.icon || '⚡';
        this.drawSpeechBubble(ctx, cx, py - 3, `${mIcon} ${d.activity?.label || '작업 중'}`, theme.primary, '#F8FAFC');
      } else if (d.state === 'celebrating' || actor.celebrateTimer > 0) {
        this.drawSpeechBubble(ctx, cx, py - 3, '✨ 나이스 완료!', '#FBBF24', '#FEF3C7');
      } else if (d.state === 'error') {
        this.drawSpeechBubble(ctx, cx, py - 3, '⚠️ 오류 발생!', '#F87171', '#FEE2E2');
      } else if (actor.emoteTimer > 0 && actor.emote) {
        this.drawSpeechBubble(ctx, cx, py - 3, actor.emote, '#76B900', '#ECFCCB');
      }
      ctx.restore();
    }

    const j = this.jensen;
    const jcx = Math.round(j.x + 8), jpy = Math.round(j.y - 28 - j.z);
    ctx.save();
    ctx.font = 'bold 5.5px "JetBrains Mono", monospace';
    const jLabel = 'CEO 젠슨황';
    const jpw = ctx.measureText(jLabel).width + 14;
    const jpx = Math.round(jcx - jpw / 2);
    ctx.fillStyle = 'rgba(10, 18, 8, 0.94)';
    ctx.fillRect(jpx, jpy, jpw, 9.5);
    ctx.strokeStyle = '#76B900'; ctx.lineWidth = 0.9;
    ctx.strokeRect(jpx + 0.4, jpy + 0.4, jpw - 0.8, 8.7);
    drawBrandEmblem(ctx, 'jensen', jpx + 5, jpy + 4.8, 0.65);
    ctx.fillStyle = '#BEF264'; ctx.fillText(jLabel, jpx + 10.5, jpy + 7);
    if (j.quoteTimer > 0 && j.quote) {
      const qCol = this.weather === 'collapse' || this.weather === 'storm' ? '#EF4444' : this.weather === 'flood' ? '#38BDF8' : '#76B900';
      this.drawSpeechBubble(ctx, jcx, jpy - 3, j.quote, qCol, '#FFFFFF');
    }
    ctx.restore();
  }

  drawSpeechBubble(ctx, cx, bottomY, text, borderColor, textColor) {
    ctx.save();
    ctx.font = 'bold 6.5px "Pretendard", "Malgun Gothic", sans-serif';
    let label = text;
    if (ctx.measureText(label).width > 100) {
      while (label.length > 4 && ctx.measureText(label + '…').width > 100) label = label.slice(0, -1);
      label += '…';
    }
    const bw = Math.ceil(ctx.measureText(label).width + 10), bh = 12;
    const bx = Math.max(4, Math.min(WORLD_W - bw - 4, Math.round(cx - bw / 2)));
    const by = Math.max(2, Math.round(bottomY - bh - 2));
    // Authentic Kairosoft Cream/White Rounded Pill Speech Bubble!
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 5) : ctx.rect(bx, by, bw, bh);
    ctx.fill();
    ctx.strokeStyle = borderColor === '#EF4444' ? '#DC2626' : '#5E4630';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // Little pointer triangle
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(Math.round(cx - 1.5), by + bh - 1, 3, 2.5);
    ctx.fillStyle = borderColor === '#EF4444' ? '#B91C1C' : '#2C1B0E';
    ctx.fillText(label, bx + 5, by + 8.5);
    ctx.restore();
  }
}
