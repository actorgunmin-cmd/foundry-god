// High-Craft Steam Indie Game Particle, Lightning, Shockwave & Ripple VFX Engine (60fps Canvas 2D)

export class ParticleEngine {
  constructor() {
    this.particles = [];
    this.ripples = [];     // Expanding circular shockwaves & water rings
    this.bolts = [];       // Recursive jagged Divine Lightning bolts!
    this.meteors = [];     // Flaming sky meteors smashing into the roof!
    this.popups = [];      // Crisp outlined arcade RPG combat/XP text!
  }

  clear() {
    this.particles.length = 0;
    this.ripples.length = 0;
    this.bolts.length = 0;
    this.meteors.length = 0;
    this.popups.length = 0;
  }

  // 1. Outlined Steam RPG Floating Text (+XP, SMITE!, NICE!, 헛돌고 있음!)
  popup(x, y, text, color = '#BEF264', scale = 1, key = null) {
    // One live popup per key (e.g. per agent): a new one replaces the previous instead of stacking.
    if (key) this.popups = this.popups.filter((pp) => pp.key !== key);
    this.popups.push({
      key,
      x, y,
      vy: -16,
      text,
      color,
      scale,
      life: 1.75,
      maxLife: 1.75
    });
  }

  // 2. Expanding Shockwave / Water Ripple Ring
  ripple(x, y, maxR = 24, color = '#7DD3FC', lineWidth = 1.6, dur = 0.65) {
    this.ripples.push({ x, y, r: 2, maxR, color, lineWidth, life: dur, maxLife: dur });
  }

  // 3. Recursive Jagged Divine Thunderbolt from Heaven to (tx, ty)!
  spawnLightning(tx, ty, color = '#FEF08A', coreColor = '#FFFFFF') {
    const segs = [];
    let cx = tx + (Math.random() - 0.5) * 26;
    let cy = 0;
    const steps = 8;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const nx = i === steps ? tx : cx + (tx - cx) * 0.4 + (Math.random() - 0.5) * 22;
      const ny = t * ty;
      segs.push([cx, cy, nx, ny]);
      // Side branches
      if (i > 1 && i < steps && Math.random() < 0.65) {
        const bx = nx + (Math.random() - 0.5) * 28;
        const by = ny + 12 + Math.random() * 16;
        segs.push([nx, ny, bx, by]);
      }
      cx = nx;
      cy = ny;
    }
    this.bolts.push({ segs, color, coreColor, life: 0.42, maxLife: 0.42 });

    // Impact shockwave + electric sparks + charred smoke puff!
    this.ripple(tx, ty, 30, color, 2.2, 0.5);
    this.ripple(tx, ty, 18, '#FFFFFF', 1.5, 0.35);
    this.burst(tx, ty, '#FEF08A', 16, { speed: 58, gravity: 110, bounce: 0.45, size: 2 });
    this.burst(tx, ty, '#38BDF8', 10, { speed: 46, gravity: 90, bounce: 0.3, size: 1.5 });
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x: tx + (Math.random() - 0.5) * 12,
        y: ty + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 16,
        vy: -14 - Math.random() * 18,
        gravity: -4,
        drag: 0.96,
        color: i % 2 === 0 ? '#475569' : '#1E293B',
        size: 3.5,
        kind: 'smoke',
        life: 0.9 + Math.random() * 0.5,
        maxLife: 1.4
      });
    }
  }

  // 4. Flaming Sky Meteor crashing onto (tx, ty) with explosion!
  spawnMeteor(tx, ty, onImpact = null) {
    this.meteors.push({
      x: tx - 90 - Math.random() * 40,
      y: -25,
      tx, ty,
      vx: 165,
      vy: 195,
      onImpact
    });
  }

  // 5. General Physics Burst (sparks, splashes, rubble dust, magic stars)
  burst(x, y, color, count = 10, opts = {}) {
    const speed = opts.speed ?? 32;
    const gravity = opts.gravity ?? 60;
    const bounce = opts.bounce ?? 0;
    const size = opts.size ?? 2;
    const floorY = opts.floorY ?? y + 18;
    const kind = opts.kind ?? 'pixel';
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (opts.upBias ?? 12),
        gravity,
        drag: opts.drag ?? 0.98,
        bounce,
        floorY,
        color,
        size,
        kind,
        life: (opts.life ?? 0.85) * (0.7 + Math.random() * 0.5),
        maxLife: opts.life ?? 1.0
      });
    }
  }

  // 6. Divine Blessing Golden Feathers & Starlight Fountain!
  spawnBlessing(x, y) {
    this.ripple(x, y, 42, '#FEF08A', 2.0, 0.75);
    this.ripple(x, y, 28, '#A3E635', 1.4, 0.55);
    const cols = ['#FEF08A', '#FDE047', '#BEF264', '#FFFFFF', '#7DD3FC'];
    for (let i = 0; i < 24; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 28,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 26,
        vy: -18 - Math.random() * 34,
        gravity: 16,
        drag: 0.97,
        color: cols[i % cols.length],
        size: i % 3 === 0 ? 2.5 : 1.5,
        kind: 'sparkle',
        life: 1.2 + Math.random() * 0.8,
        maxLife: 2.0
      });
    }
  }

  // 7. Celebration Confetti Cannon!
  spawnConfetti(x, y) {
    const cols = ['#76B900', '#E07850', '#4F9EFF', '#A78BFA', '#FACC15', '#F472B6'];
    for (let i = 0; i < 26; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 58,
        vy: -32 - Math.random() * 44,
        gravity: 56,
        drag: 0.97,
        color: cols[i % cols.length],
        size: 2,
        kind: 'confetti',
        spin: Math.random() * 10,
        life: 1.5 + Math.random() * 0.7,
        maxLife: 2.2
      });
    }
  }

  // 8. Water Splash Droplets (on pipe burst or God-Hand dropping someone into the flood!)
  spawnSplash(x, y, power = 1) {
    this.ripple(x, y, 20 * power, '#BAE6FD', 1.5, 0.55);
    for (let i = 0; i < Math.round(12 * power); i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y,
        vx: (Math.random() - 0.5) * 48 * power,
        vy: (-22 - Math.random() * 32) * power,
        gravity: 115,
        drag: 0.99,
        color: i % 2 === 0 ? '#7DD3FC' : '#E0F2FE',
        size: 2,
        kind: 'water',
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9
      });
    }
  }

  // 9. Error Glitch Squares & Smoke
  spawnErrorGlitch(x, y) {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 14,
      vy: -12 - Math.random() * 12,
      gravity: 0,
      drag: 0.96,
      color: Math.random() < 0.5 ? '#EF4444' : '#F472B6',
      size: 2.5,
      kind: 'glitch',
      life: 0.45,
      maxLife: 0.45
    });
  }

  update(dt) {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) p.vy += p.gravity * dt;
      if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; }
      if (p.bounce && p.floorY && p.y > p.floorY) {
        p.y = p.floorY;
        p.vy = -Math.abs(p.vy) * p.bounce;
        p.vx *= 0.72;
      }
      if (p.spin !== undefined) p.spin += dt * 12;
    }

    // Update shockwaves / ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.life -= dt;
      if (r.life <= 0) { this.ripples.splice(i, 1); continue; }
      const prog = 1 - r.life / r.maxLife;
      r.r = 2 + prog * (r.maxR - 2);
    }

    // Update lightning bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
    }

    // Update sky meteors
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      // Trail embers
      this.particles.push({
        x: m.x, y: m.y,
        vx: -20 + (Math.random() - 0.5) * 18,
        vy: -20 + (Math.random() - 0.5) * 18,
        gravity: 0, drag: 0.94,
        color: Math.random() < 0.5 ? '#F97316' : '#FEF08A',
        size: 3, kind: 'pixel', life: 0.35, maxLife: 0.35
      });
      if (m.y >= m.ty) {
        this.ripple(m.tx, m.ty, 36, '#F97316', 2.4, 0.6);
        this.burst(m.tx, m.ty, '#F97316', 18, { speed: 62, gravity: 110, bounce: 0.4, size: 2.5 });
        this.burst(m.tx, m.ty, '#FEF08A', 12, { speed: 46, gravity: 90, size: 2 });
        m.onImpact?.(m.tx, m.ty);
        this.meteors.splice(i, 1);
      }
    }

    // Update RPG popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pp = this.popups[i];
      pp.life -= dt;
      if (pp.life <= 0) { this.popups.splice(i, 1); continue; }
      pp.y += pp.vy * dt;
      pp.vy *= 0.96;
    }
  }

  render(ctx) {
    // 1. Shockwaves & water ripples
    for (const r of this.ripples) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.ellipse(Math.round(r.x), Math.round(r.y), r.r, r.r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = p.kind === 'smoke' ? alpha * 0.65 : alpha;
      ctx.fillStyle = p.color;
      const px = Math.round(p.x), py = Math.round(p.y);
      if (p.kind === 'confetti') {
        const w = Math.max(1, Math.round(Math.abs(Math.cos(p.spin)) * 3));
        ctx.fillRect(px, py, w, 2);
      } else if (p.kind === 'sparkle') {
        ctx.fillRect(px, py - 1, 1, 3);
        ctx.fillRect(px - 1, py, 3, 1);
      } else if (p.kind === 'glitch') {
        ctx.fillRect(px, py, p.size * 2, 1.5);
      } else {
        ctx.fillRect(px, py, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;

    // 3. Flaming Sky Meteors
    for (const m of this.meteors) {
      ctx.fillStyle = '#F97316';
      ctx.fillRect(Math.round(m.x - 4), Math.round(m.y - 4), 8, 8);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(Math.round(m.x - 2), Math.round(m.y - 2), 4, 4);
    }

    // 4. Jagged Divine Lightning Bolts!
    for (const b of this.bolts) {
      const a = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of b.segs) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
      ctx.stroke();

      ctx.strokeStyle = b.coreColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of b.segs) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
      ctx.stroke();
      ctx.restore();
    }

    if (!this.deferPopups) this.renderPopups(ctx);
  }

  // 5. Outlined RPG Popups — callable separately so hosts can draw them above nameplates.
  // avoid: world-space rects (nameplates, room labels, bubbles) the popup must not cover; it is nudged upward.
  renderPopups(ctx, avoid = []) {
    ctx.save();
    const taken = [...avoid];
    const hit = (r) => taken.some((q) => r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y);
    for (const pp of this.popups) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pp.life / (pp.maxLife * 0.45)));
      ctx.font = `bold ${Math.round(6 * pp.scale)}px "Press Start 2P", "Pretendard", monospace`;
      const tw = ctx.measureText(pp.text).width;
      const x = Math.round(pp.x - tw / 2);
      const ph = Math.round(9 * pp.scale);
      let dy = 0;
      for (let k = 0; k < 16 && hit({ x: x - 3, y: Math.round(pp.y) - dy - ph + 2, w: Math.ceil(tw) + 6, h: ph + 1 }); k++) dy += 4;
      pp.dy = pp.dy == null ? dy : pp.dy + (dy - pp.dy) * 0.35; // ease so nudges never jitter
      const y = Math.round(pp.y - pp.dy);
      taken.push({ x: x - 3, y: y - ph + 2, w: Math.ceil(tw) + 6, h: ph + 1 });
      // Dark backing plate so a popup never reads as garbled text over nameplates/bubbles.
      ctx.fillStyle = 'rgba(6, 8, 18, 0.82)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - 3, y - ph + 2, Math.ceil(tw) + 6, ph + 1, 2); else ctx.rect(x - 3, y - ph + 2, Math.ceil(tw) + 6, ph + 1);
      ctx.fill();
      ctx.fillStyle = '#000000';
      ctx.fillText(pp.text, x + 1, y + 1);
      ctx.fillText(pp.text, x - 1, y);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, x, y);
    }
    ctx.restore();
  }
}
