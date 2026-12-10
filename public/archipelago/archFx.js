import { ARCH_STATE } from './archBus.js';
import { ANCHORS, hash2 } from './archLayout.js';
import { drawPixelLightPool } from '../isoSprites.js';
import { pixelRect } from './archTransit.js';

// Finite, cliff-lip-anchored waterfalls & lava cascades that dissolve cleanly into mist
// without ever slashing across lower islands or bridges!
const falls = {
  z4: [
    [36.5, 66.2, 30, 3, 12],
    [41.2, 73.0, 18, 3, 12],
    [ANCHORS.z4.waterfallLip[0], ANCHORS.z4.waterfallLip[1], 6, 4, 24]
  ],
  z5: [
    [68.4, 52.6, 24, 3, 22],
    [71.0, 51.8, 24, 2, 18]
  ],
  z7: [
    [72.5, 98.5, -28, 3, 26],
    [76.2, 99.6, -28, 4, 30],
    [80.8, 97.2, -28, 3, 24]
  ]
};
const water = ['#47889e', '#7ac6d1', '#cefbf1'];
const lava = ['#b54236', '#ff832c', '#ffdb59'];

function cascade(id, [gx, gy, z, width, length], t, seed) {
  const hot = id === 'z7', colors = hot ? lava : water;
  const maxLen = length || 26;
  return {
    gx, gy, z, depth: gx + gy - 0.15,
    draw(ctx, sx, sy, hw) {
      const k = hw / 16, ch = ctx.canvas.height;
      const sea = ARCH_STATE.render.cloudSeaLineY(ch);
      const end = Math.min(sea, sy + maxLen * k);
      if (end <= sy || end < 0 || sy >= ch) return;
      const total = (end - sy) / k;
      const first = Math.max(0, Math.floor(-sy / k / 6) * 6);
      const wind = ARCH_STATE.sim.wind;
      const lean = Math.cos(wind.dirRad) * wind.speed / 55;
      const speed = hot ? 22 * (1 + ARCH_STATE.sim.stormAlpha) : 52;
      const scroll = (Math.floor(t * speed) + seed * 5) % 12;
      const alpha = ctx.globalAlpha;
      ctx.save();
      for (let y = first; y < total; y += 4) {
        const h = Math.min(4, total - y);
        const frac = y / Math.max(1, total);
        const x = Math.round(y * lean) - width / 2;
        // Smooth misty taper & fade over the bottom 45% so streams dissolve naturally into sky vapor
        ctx.globalAlpha = alpha * (frac < 0.55 ? 0.92 : Math.max(0.06, (1 - frac) / 0.45 * 0.92));
        if (hot) pixelRect(ctx, sx, sy, k, x - 1, y, width + 2, h, '#ff742333');
        pixelRect(ctx, sx, sy, k, x, y, width, h, colors[0]);
        if (width > 2) pixelRect(ctx, sx, sy, k, x + 1, y, width - 2, h, colors[1]);
        const band = (12 + scroll - (y % 12)) % 12;
        if (band < h) pixelRect(ctx, sx, sy, k, x + Math.floor(width / 2), y + band, 1, Math.min(3, h - band), colors[2]);
      }
      // Subtle lip foam / vapor puffs at bottom of finite cascade
      ctx.globalAlpha = alpha * 0.65;
      const bottomX = Math.round(sx + total * lean * k);
      for (let i = -1; i <= 1; i++) {
        const frame = (Math.floor(t * 4) + i + 3) % 3;
        pixelRect(ctx, bottomX, end, k, i * (width + 1) - 2, -2 - frame, 4 + frame, 2, hot ? '#ffaf4e66' : '#e0f7fa88');
      }
      if (hot) drawPixelLightPool(ctx, bottomX, Math.round(end), 9, '#ff8135', hw, 0.45);
      ctx.restore();
    }
  };
}

// Each emitter owns a fractional spawn accumulator. New particles reuse expired slots.
const sources = [
  ['z3', 16, 15, 72, 'crystal', 0.3], ['z12', 78, 16, 56, 'gold', 0.3],
  ['z6', 96, 16, 67, 'steam', 2], ['z8', 64.5, 60.5, 64, 'smoke', 2], ['z8', 67.5, 60.5, 64, 'smoke', 2],
  ['z11', 94, 57, 34, 'spark', 1.8],
  ...falls.z7.map(([x, y, z]) => ['z7', x, y, z, 'ember', 1.4])
];
const palette = { crystal: '#8de8ff', gold: '#ffdb77', steam: '#def6ef9c', smoke: '#858e9e99', spark: '#ffcf6a', ember: '#ff983e' };
const MAX_PARTICLES = 400;

export class ArchFx {
  constructor() {
    this.pool = [];
    this.free = [];
    this.credit = sources.map(() => 1);
    this.serial = 0;
  }

  update(dt) {
    const wind = ARCH_STATE.sim.wind;
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p) continue;
      p.age += dt;
      if (p.age >= p.life) { this.pool[i] = null; this.free.push(i); continue; }
      p.gx += dt * wind.speed * Math.cos(wind.dirRad) * 0.27;
      p.gy += dt * wind.speed * Math.sin(wind.dirRad) * 0.27;
      p.z += p.vz * dt;
    }
    sources.forEach(([id, gx, gy, z, kind, rate], i) => {
      const firing = kind === 'spark' && ['IGNITION', 'ASCENDING'].includes(ARCH_STATE.sim.rocket.state);
      this.credit[i] += dt * (firing ? 30 : rate);
      const due = Math.min(MAX_PARTICLES, Math.floor(this.credit[i]));
      this.credit[i] %= 1;
      for (let n = 0; n < due; n++) {
        if (!this.free.length && this.pool.length >= MAX_PARTICLES) break;
        const serial = this.serial++, a = hash2(serial, i), b = hash2(serial, i, 619);
        const falling = kind === 'crystal' || kind === 'gold' || firing;
        const slot = this.free.pop() ?? this.pool.length;
        this.pool[slot] = {
          id, kind, gx: gx + (a - 0.5) * 0.7, gy: gy + (b - 0.5) * 0.7, z,
          age: 0, life: 2 + b * 3, vz: (falling ? -1 : 1) * (5 + a * (firing ? 60 : 10)),
          front: firing && serial % 3 === 0
        };
      }
    });
  }

  particle(p) {
    return {
      gx: p.gx, gy: p.gy, z: p.z, depth: p.gx + p.gy + 0.1,
      draw(ctx, x, y, hw) {
        const k = hw / 16, puff = p.kind === 'smoke' || p.kind === 'steam';
        const size = puff ? 2 + Math.floor(p.age * 1.7) : 2;
        ctx.save();
        ctx.globalAlpha *= 1 - p.age / p.life;
        pixelRect(ctx, x, y, k, -size / 2, -size / 2, size, puff ? size : 3, palette[p.kind]);
        if (puff) pixelRect(ctx, x, y, k, -size / 2 + 1, -size / 2 - 1, Math.max(1, size - 2), 1, '#dde8ea77');
        else pixelRect(ctx, x, y, k, 0, -1, 1, 1, '#fff6c8');
        ctx.restore();
      }
    };
  }

  sprites(id, t) {
    const list = (falls[id] || []).map((source, i) => cascade(id, source, t, i));
    for (const p of this.pool) if (p && p.id === id && !p.front) list.push(this.particle(p));
    return list;
  }

  front(ctx, cam, cw, ch) {
    const project = cam?.worldToScreen || cam?.isoToScreen;
    if (project) for (const p of this.pool) {
      if (!p?.front) continue;
      const pt = project.call(cam, p.gx, p.gy, p.z, p.id);
      this.particle(p).draw(ctx, pt.x, pt.y, cam.hwPx ?? ARCH_STATE.render.activeHwPx);
    }
    if (ARCH_STATE.sim.flashAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = ARCH_STATE.sim.flashAlpha;
      ctx.fillStyle = '#dbeaff';
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }
  }
}
