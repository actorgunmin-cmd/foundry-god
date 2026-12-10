import { buildMaps } from './archMap.js';

export function spline(a, b, c, d, u) {
  return b + 0.5 * u * ((c - a) + u * ((2*a - 5*b + 4*c - d) + u * (3*b - a - 3*c + d)));
}

const tour = ['hub','z1','z3','z2','z9','z4','z10','z7','z8','z11','z5','z6','z12'];
export class ArchCinema {
  constructor(camera = null) {
    this.active = false;
    this.camera = camera;
    this.elapsed = 0;
    this.override = () => this.pose();
  }

  pose() {
    const phase = (this.elapsed % 90) / 90;
    const leg = phase * tour.length, i = Math.floor(leg);
    const points = [-1, 0, 1, 2].map(n => buildMaps().islandById.get(tour[(i + n + tour.length) % tour.length]));
    const axis = key => spline(...points.map(p => p[key]), leg - i);
    const zoom = 1 - 0.5 * Math.cos(2 * Math.PI * phase + Math.PI / 3);
    return { gx: Math.round(axis('cx') * 32) / 32, gy: Math.round(axis('cy') * 32) / 32, zoom };
  }

  toggle() {
    this.active = !this.active;
    this.elapsed = 0;
    this.camera?.setOverride?.(this.active ? this.override : null);
    return this.active;
  }

  bind(cam) {
    if (!cam || cam === this.camera) return;
    if (this.active) this.camera?.setOverride?.(null);
    this.camera = cam;
    if (this.active) cam.setOverride?.(this.override);
  }

  update(dt) { if (this.active) this.elapsed += dt; }

  draw(ctx, cw, ch) {
    if (!this.active) return;
    const bar = Math.max(0, Math.round((ch - cw / 2.35) / 2));
    const side = Math.max(0, Math.round((cw - ch * 2.35) / 2));
    ctx.fillStyle = '#080912';
    if (bar) {
      ctx.fillRect(0, 0, cw, bar);
      ctx.fillRect(0, ch - bar, cw, bar);
    }
    if (side) {
      ctx.fillRect(0, 0, side, ch);
      ctx.fillRect(cw - side, 0, side, ch);
    }
  }
}
