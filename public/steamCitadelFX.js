// FOUNDRY GOD — Steam-Game-Grade 3D Spectacle Engine (public/steamCitadelFX.js)
// Adds 5 bold, non-intrusive Steam RPG visual & living-world systems right inside the 3D Citadel:
//  1. Colossal Live 3D World Boss Raids (Ancient Bug Dragon / 429 Kraken / Infinite-Loop Lich)
//     where working agents fire live magic bolts & Gauss tracers from their rooms until BOSS DEFEATED!
//  2. Multi-Agent Cooperation 3D Data-Arc Beams (parabolic plasma/mana links when 2+ agents work together!)
//  3. Autonomous Flying Delivery Drones zipping glowing code/GPU crates between Office, Factory & Launchpad!
//  4. Dynamic Volumetric Atmosphere (Aurora Borealis ribbons, drifting cherry blossoms, floating embers, orbiting runes)
//  5. Sleek Persona/Steam-RPG Diagonal Action Cut-In Stripe for major real-world milestones!

const WORLD_BOSSES = [
  { id: 'bug_dragon',   name: '🔥 고대 버그 드래곤 Lv.99',      col: '#EF4444', accent: '#FACC15', gx: 34.5, gy: 19.5, maxHp: 1000 },
  { id: 'rate_kraken',  name: '👾 429 레이트 리밋 크라켄 Lv.88', col: '#A855F7', accent: '#38BDF8', gx: 28.0, gy: 12.5, maxHp: 900  },
  { id: 'loop_lich',    name: '💀 무한 루프 리치 킹 Lv.95',      col: '#10B981', accent: '#FEF08A', gx: 18.0, gy: 11.5, maxHp: 1100 }
];

const DRONE_ROUTES = [
  { from: [7, 6],   to: [7, 30],  col: '#E07850', label: 'CODE' },
  { from: [7, 30],  to: [35, 32], col: '#76B900', label: 'MECH' },
  { from: [18, 6],  to: [28, 6],  col: '#38BDF8', label: 'RTX'  },
  { from: [35, 7],  to: [17, 17], col: '#F472B6', label: 'VFX'  }
];

export class SteamCitadelFX {
  constructor() {
    this.time = 0;
    this.boss = null;        // { ...def, hp, hitFlash, timer, defeatedTimer }
    this.bossCooldown = 26;
    this.projectiles = [];   // Live magic bolts & Gauss tracers fired by working agents at the Boss!
    this.dmgNumbers = [];    // Crisp RPG floating damage numbers ('-142 CRIT!')
    this.petals = Array.from({ length: 24 }, (_, i) => ({
      x: (i * 53) % 1000, y: (i * 37) % 600,
      vx: 14 + (i % 5) * 4, vy: 8 + (i % 4) * 3,
      phase: i * 0.7, col: i % 3 === 0 ? '#F9A8D4' : i % 3 === 1 ? '#FDE68A' : '#86EFAC'
    }));
    this.drones = DRONE_ROUTES.map((r, i) => ({ ...r, prog: (i * 0.27) % 1, dir: 1 }));
    this.cutIn = null;       // { kicker, title, color, timer, maxTimer }
    this.fireTimer = 0;
  }

  triggerCutIn(kicker, title, color = '#76B900') {
    this.cutIn = { kicker, title, color, timer: 2.8, maxTimer: 2.8 };
  }

  spawnBoss(idx = null) {
    const def = WORLD_BOSSES[idx != null ? (idx % WORLD_BOSSES.length) : Math.floor(Math.random() * WORLD_BOSSES.length)];
    this.boss = { ...def, hp: def.maxHp, hitFlash: 0, timer: 0 };
    this.triggerCutIn('⚠️ WORLD BOSS RAID', `${def.name} 강림!! 전원 화력 집중!`, def.col);
    return this.boss;
  }

  update(dt, actorsMap, onBossDefeated = null) {
    this.time += dt;

    // Update drifting garden petals / embers
    for (const p of this.petals) {
      p.x += (p.vx + Math.sin(this.time * 1.6 + p.phase) * 9) * dt;
      p.y += (p.vy + Math.cos(this.time * 1.3 + p.phase) * 4) * dt;
      if (p.x > 1100) p.x = -20;
      if (p.y > 660) p.y = -20;
    }

    // Update autonomous flying delivery drones zipping crates between wings!
    for (const d of this.drones) {
      d.prog += dt * 0.11 * d.dir;
      if (d.prog >= 1) { d.prog = 1; d.dir = -1; }
      else if (d.prog <= 0) { d.prog = 0; d.dir = 1; }
    }

    if (this.cutIn) {
      this.cutIn.timer -= dt;
      if (this.cutIn.timer <= 0) this.cutIn = null;
    }

    // World Boss Raid lifecycle (auto-spawns when agents are busy so 5-hour sessions have epic raid arcs!)
    const actors = actorsMap ? [...actorsMap.values()] : [];
    const busyActors = actors.filter((e) => e.data?.isBusy);

    if (!this.boss) {
      this.bossCooldown -= dt;
      if (this.bossCooldown <= 0 && (busyActors.length > 0 || actors.length > 0)) {
        this.spawnBoss();
        this.bossCooldown = 55 + Math.random() * 25;
      }
    } else {
      this.boss.timer += dt;
      if (this.boss.hitFlash > 0) this.boss.hitFlash = Math.max(0, this.boss.hitFlash - dt * 5);

      // Working agents automatically fire colored magic bolts / Gauss rounds at the World Boss!
      this.fireTimer -= dt;
      if (this.fireTimer <= 0 && actors.length > 0) {
        this.fireTimer = busyActors.length > 0 ? 0.55 : 1.1;
        const shooter = (busyActors.length > 0 ? busyActors : actors)[Math.floor(Math.random() * (busyActors.length || actors.length))];
        const prov = shooter.data?.provider || 'gemini';
        const col = prov === 'claude' ? '#FB923C' : prov === 'codex' ? '#34D399' : prov === 'hermes' ? '#FDE047' : '#38BDF8';
        this.projectiles.push({
          sx: shooter.gx, sy: shooter.gy,
          tx: this.boss.gx, ty: this.boss.gy,
          prog: 0, col,
          dmg: (prov === 'hermes' ? 88 : 52) + Math.floor(Math.random() * 45),
          crit: Math.random() < 0.28
        });
      }
    }

    // Update live 3D projectiles arcing toward the Boss
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.prog += dt * 2.1;
      if (pr.prog >= 1) {
        if (this.boss) {
          const finalDmg = pr.crit ? Math.round(pr.dmg * 1.7) : pr.dmg;
          this.boss.hp = Math.max(0, this.boss.hp - finalDmg);
          this.boss.hitFlash = 1;
          this.dmgNumbers.push({
            gx: this.boss.gx + (Math.random() - 0.5) * 2.5,
            gy: this.boss.gy + (Math.random() - 0.5) * 2.5,
            gz: 28,
            text: pr.crit ? `💥 ${finalDmg} CRIT!` : `-${finalDmg}`,
            col: pr.crit ? '#FEF08A' : '#FCA5A5',
            life: 1.2
          });
          if (this.boss.hp <= 0) {
            const defeated = this.boss;
            this.boss = null;
            this.triggerCutIn('🏆 RAID BOSS CLEARED!', `${defeated.name} 토벌 완료!! 전 에이전트 +500 GP!`, '#FACC15');
            onBossDefeated?.(defeated);
          }
        }
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.dmgNumbers.length - 1; i >= 0; i--) {
      const d = this.dmgNumbers[i];
      d.gz += 18 * dt; d.life -= dt;
      if (d.life <= 0) this.dmgNumbers.splice(i, 1);
    }
  }

  // ── 1. AURORA BOREALIS & VOLUMETRIC CITADEL SKY RAYS (drawn behind tiles) ──
  drawAtmosphereBack(ctx, w, h, actId = 'act1') {
    ctx.save();
    // Subtle shimmering Aurora Borealis waves across the upper cosmic sky!
    const auroraCols = actId === 'act4'
      ? ['rgba(244, 63, 94, 0.10)', 'rgba(251, 146, 60, 0.06)']
      : actId === 'act2'
        ? ['rgba(251, 191, 36, 0.09)', 'rgba(244, 114, 182, 0.06)']
        : ['rgba(52, 211, 153, 0.09)', 'rgba(56, 189, 248, 0.08)'];
    for (let b = 0; b < 2; b++) {
      ctx.fillStyle = auroraCols[b];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let x = 0; x <= w; x += 48) {
        const y = 38 + b * 24 + Math.sin(x * 0.008 + this.time * (0.45 + b * 0.25) + b * 2) * 26;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Orbiting Ancient Citadel Runestones floating gently outside the floating cliff edges!
    const stones = [
      { x: w * 0.08, y: h * 0.24, col: '#38BDF8', ph: 0 },
      { x: w * 0.92, y: h * 0.26, col: '#F472B6', ph: 2.1 },
      { x: w * 0.11, y: h * 0.78, col: '#76B900', ph: 4.2 },
      { x: w * 0.89, y: h * 0.76, col: '#FACC15', ph: 1.3 }
    ];
    for (const st of stones) {
      const bob = Math.sin(this.time * 1.8 + st.ph) * 6;
      const g = ctx.createRadialGradient(st.x, st.y + bob, 1, st.x, st.y + bob, 18);
      g.addColorStop(0, `${st.col}44`);
      g.addColorStop(1, `${st.col}00`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(st.x, st.y + bob, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = st.col; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y + bob - 8); ctx.lineTo(st.x + 5, st.y + bob);
      ctx.lineTo(st.x, st.y + bob + 8); ctx.lineTo(st.x - 5, st.y + bob);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // ── 2. SYNERGY BEAMS, FLYING DRONES, WORLD BOSS RAID, PROJECTILES & CUT-IN (drawn over 3D world) ──
  drawForegroundFX(ctx, isoToScreen, getFloorZ, z, w, h, actorsMap) {
    ctx.save();
    const actors = actorsMap ? [...actorsMap.values()] : [];
    const busy = actors.filter((e) => e.data?.isBusy);

    // A. Multi-Agent Parabolic Cooperation Plasma Arcs (when 2+ agents work simultaneously!)
    if (busy.length >= 2) {
      const a = busy[0], b = busy[1];
      const pa = isoToScreen(a.gx, a.gy, getFloorZ(a.gx, a.gy) + 18, w, h);
      const pb = isoToScreen(b.gx, b.gy, getFloorZ(b.gx, b.gy) + 18, w, h);
      const mx = (pa.x + pb.x) * 0.5;
      const my = Math.min(pa.y, pb.y) - 42 * z;
      ctx.strokeStyle = 'rgba(118, 185, 0, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -this.time * 28;
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.quadraticCurveTo(mx, my, pb.x, pb.y); ctx.stroke();
      ctx.setLineDash([]);
      // Glowing data packet pulsing along the cooperation arc!
      const u = (this.time * 0.7) % 1;
      const px = (1 - u) * (1 - u) * pa.x + 2 * (1 - u) * u * mx + u * u * pb.x;
      const py = (1 - u) * (1 - u) * pa.y + 2 * (1 - u) * u * my + u * u * pb.y;
      ctx.fillStyle = '#ECFCCB';
      ctx.beginPath(); ctx.arc(px, py, 2.8 * z, 0, Math.PI * 2); ctx.fill();
    }

    // B. Autonomous Flying Delivery Drones zipping glowing crates between wings!
    for (const d of this.drones) {
      const gx = d.from[0] + (d.to[0] - d.from[0]) * d.prog;
      const gy = d.from[1] + (d.to[1] - d.from[1]) * d.prog;
      const hover = 30 + Math.sin(this.time * 6 + gx) * 3;
      const dp = isoToScreen(gx, gy, getFloorZ(gx, gy) + hover, w, h);
      // Tiny quadcopter + glowing cargo crate underneath
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(Math.round(dp.x - 4 * z), Math.round(dp.y - 1.5 * z), 8 * z, 2.5 * z);
      ctx.fillStyle = d.col;
      ctx.fillRect(Math.round(dp.x - 2.2 * z), Math.round(dp.y + 1.5 * z), 4.4 * z, 3.6 * z);
      // Spinning rotor blur
      ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
      ctx.fillRect(Math.round(dp.x - 6 * z), Math.round(dp.y - 3 * z), 4 * z, 1 * z);
      ctx.fillRect(Math.round(dp.x + 2 * z), Math.round(dp.y - 3 * z), 4 * z, 1 * z);
    }

    // C. Active World Boss Silhouette + Top-Center Steam RPG Boss HP Bar!
    if (this.boss) {
      const b = this.boss;
      const bob = Math.sin(this.time * 3.2) * 5;
      const bp = isoToScreen(b.gx, b.gy, getFloorZ(b.gx, b.gy) + 26 + bob, w, h);
      const r = 17 * z;
      // Boss dark-energy aura
      const aura = ctx.createRadialGradient(bp.x, bp.y, 2, bp.x, bp.y, r * 1.9);
      aura.addColorStop(0, `${b.col}66`);
      aura.addColorStop(1, `${b.col}00`);
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(bp.x, bp.y, r * 1.9, 0, Math.PI * 2); ctx.fill();

      // Boss body (flashes white on hit!)
      ctx.fillStyle = b.hitFlash > 0.2 ? '#FFFFFF' : b.col;
      ctx.strokeStyle = '#090910'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(bp.x, bp.y, r * 0.75, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Crown/Horns + glowing eyes
      ctx.fillStyle = b.accent;
      ctx.beginPath(); ctx.moveTo(bp.x - r * 0.6, bp.y - r * 0.5); ctx.lineTo(bp.x - r * 0.9, bp.y - r * 1.25); ctx.lineTo(bp.x - r * 0.15, bp.y - r * 0.7); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(bp.x + r * 0.6, bp.y - r * 0.5); ctx.lineTo(bp.x + r * 0.9, bp.y - r * 1.25); ctx.lineTo(bp.x + r * 0.15, bp.y - r * 0.7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(Math.round(bp.x - 5 * z), Math.round(bp.y - 3 * z), 3.5 * z, 2.5 * z);
      ctx.fillRect(Math.round(bp.x + 1.5 * z), Math.round(bp.y - 3 * z), 3.5 * z, 2.5 * z);

      // Compact Boss HP Bar right above Boss!
      const bw = 54 * z, bh = 5 * z;
      const pct = Math.max(0, b.hp / b.maxHp);
      ctx.fillStyle = 'rgba(9, 11, 18, 0.9)';
      ctx.fillRect(bp.x - bw / 2, bp.y - r * 1.55, bw, bh);
      ctx.fillStyle = b.col;
      ctx.fillRect(bp.x - bw / 2 + 1, bp.y - r * 1.55 + 1, (bw - 2) * pct, bh - 2);
      ctx.strokeStyle = b.accent; ctx.lineWidth = 0.8;
      ctx.strokeRect(bp.x - bw / 2, bp.y - r * 1.55, bw, bh);
    }

    // D. Live Magic Bolts & Gauss Tracer Rounds arcing into the World Boss!
    for (const pr of this.projectiles) {
      const p1 = isoToScreen(pr.sx, pr.sy, getFloorZ(pr.sx, pr.sy) + 14, w, h);
      const p2 = isoToScreen(pr.tx, pr.ty, getFloorZ(pr.tx, pr.ty) + 28, w, h);
      const mx = (p1.x + p2.x) * 0.5;
      const my = Math.min(p1.y, p2.y) - 36 * z;
      const u = pr.prog;
      const x = (1 - u) * (1 - u) * p1.x + 2 * (1 - u) * u * mx + u * u * p2.x;
      const y = (1 - u) * (1 - u) * p1.y + 2 * (1 - u) * u * my + u * u * p2.y;
      ctx.fillStyle = pr.col;
      ctx.beginPath(); ctx.arc(x, y, (pr.crit ? 4 : 2.8) * z, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(x, y, 1.4 * z, 0, Math.PI * 2); ctx.fill();
    }

    // E. Crisp Floating RPG Damage Numbers
    ctx.textAlign = 'center';
    for (const d of this.dmgNumbers) {
      const dp = isoToScreen(d.gx, d.gy, getFloorZ(d.gx, d.gy) + d.gz, w, h);
      ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
      ctx.strokeStyle = '#090910'; ctx.lineWidth = 2.8;
      ctx.strokeText(d.text, dp.x, dp.y);
      ctx.fillStyle = d.col;
      ctx.fillText(d.text, dp.x, dp.y);
    }
    ctx.textAlign = 'left';

    // F. Soft Drifting Petals & Atmospheric Sparkles
    for (const p of this.petals) {
      ctx.fillStyle = p.col;
      ctx.globalAlpha = 0.52;
      ctx.fillRect(Math.round(p.x % w), Math.round(p.y % h), 2.2, 2.2);
    }
    ctx.globalAlpha = 1;

    // G. Sleek Persona/Steam-RPG Diagonal Action Cut-In Stripe!
    if (this.cutIn) {
      const c = this.cutIn;
      const alpha = Math.min(1, c.timer * 2, (c.maxTimer - c.timer) * 5 + 0.15);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      const ch = 26;
      const cy = h - 54;
      ctx.fillStyle = 'rgba(7, 10, 18, 0.90)';
      ctx.fillRect(0, cy, w, ch);
      ctx.fillStyle = c.color;
      ctx.fillRect(0, cy, w, 2);
      ctx.fillRect(0, cy + ch - 2, w, 2);
      ctx.font = 'bold 8px "Press Start 2P", "Pretendard", monospace';
      ctx.fillStyle = c.color;
      ctx.fillText(c.kicker, 14, cy + 11);
      ctx.font = 'bold 9.5px "Pretendard", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(c.title, 14, cy + 21.5);
    }

    ctx.restore();
  }
}
