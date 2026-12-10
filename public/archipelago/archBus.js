// FOUNDRY GOD — Archipelago M0 Contract: Shared Namespace & Micro Event Bus (public/archipelago/archBus.js)
// Ownership rule (Opus §9.0):
//  - ARCH_STATE.render.* : written ONLY by Neon
//  - ARCH_STATE.sim.*    : written ONLY by Codex

export const ARCH_STATE = {
  render: {
    cloudSeaLineY: (ch = 720) => Math.round(ch * 0.84),
    reduceMotion: false,
    activeHwPx: 8
  },
  sim: {
    load: {
      activeAgents: 3,
      toolCallsPerMin: 12,
      errorRate5m: 0,
      contextPeakPct: 68,
      rateLimitedCount: 0,
      tokensPerMin: 1500,
      testsGreenStreakMin: 6
    },
    wind: {
      dirRad: 0.4,
      speed: 0.38,
      gust: 0.15
    },
    b11: 'RUINED', // 'RUINED' | 'REBUILDING' | 'COMPLETE' | 'COLLAPSING'
    b11Progress: 0,
    tod: 'NIGHT',  // 'DAWN' | 'DAY' | 'DUSK' | 'NIGHT'
    stormAlpha: 0,
    auroraAlpha: 0,
    flashAlpha: 0,
    shakePx: 0,
    whale: { active: false, xNorm: -0.2, yNorm: 0.28, frame: 0 },
    rocket: { state: 'IDLE', yOff: 0, layer: 'L5' },
    hourglassFlip: 0
  }
};

const listeners = new Map();

export function on(evt, fn) {
  if (!listeners.has(evt)) listeners.set(evt, new Set());
  listeners.get(evt).add(fn);
  return () => off(evt, fn);
}

export function off(evt, fn) {
  listeners.get(evt)?.delete(fn);
}

export function emit(evt, payload) {
  const set = listeners.get(evt);
  if (!set) return;
  for (const fn of set) {
    try { fn(payload); } catch {}
  }
}
