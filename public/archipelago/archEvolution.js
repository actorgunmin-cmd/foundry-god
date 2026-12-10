// FOUNDRY GOD — Continuous Archipelago Island Evolution & Live Construction System
// Pure integer pixel rendering (ZERO arcs/gradients/stroke!)
// Every island continuously builds, upgrades, and expands (Stage 1 -> 2 -> 3 -> 4 -> 5 -> Prestige Lv.6+)
// driven by live agent work and autonomous foundry growth — never frozen!

import { ISLAND_PALETTE, hash2 } from './archLayout.js';

const DEV_STORAGE_KEY = 'foundry_arch_evolution_v1';

export class ArchipelagoEvolution {
  constructor() {
    this.islands = new Map(); // id -> { stage, xp, nextXp, pulse, recentUpgradeTimer }
    this._saveTimer = 0;
    this._load();
  }

  _load() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(DEV_STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        for (const [id, st] of Object.entries(parsed || {})) {
          if (st && Number.isFinite(st.stage) && Number.isFinite(st.xp)) {
            this.islands.set(id, {
              stage: Math.max(1, Math.floor(st.stage)),
              xp: Math.max(0, Number(st.xp)),
              nextXp: this._reqXp(Math.max(1, Math.floor(st.stage))),
              pulse: 0,
              recentUpgradeTimer: 0
            });
          }
        }
      }
    } catch {}
  }

  _save() {
    try {
      if (typeof localStorage === 'undefined') return;
      const out = {};
      for (const [id, st] of this.islands.entries()) {
        out[id] = { stage: st.stage, xp: Math.round(st.xp) };
      }
      localStorage.setItem(DEV_STORAGE_KEY, JSON.stringify(out));
    } catch {}
  }

  _reqXp(stage) {
    return Math.round(100 * Math.pow(1.38, Math.min(stage - 1, 14)));
  }

  getState(islandId) {
    let st = this.islands.get(islandId);
    if (!st) {
      // Seed initial living diversity (stages 1..2 with partial build progress so construction is visible immediately!)
      const h = hash2(islandId.charCodeAt(islandId.length - 1), islandId.length, 911);
      const startStage = h > 0.58 ? 2 : 1;
      const nextXp = this._reqXp(startStage);
      st = { stage: startStage, xp: Math.round(nextXp * (0.28 + h * 0.45)), nextXp, pulse: 0, recentUpgradeTimer: 0 };
      this.islands.set(islandId, st);
    }
    return st;
  }

  update(dt, islands, actorsMap) {
    if (!Number.isFinite(dt) || dt <= 0 || !islands) return;
    const activeByCode = new Map();
    if (actorsMap) {
      for (const ent of actorsMap.values()) {
        if (!ent?.room) continue;
        const rate = ent.data?.isBusy ? 4.8 : 0.8;
        activeByCode.set(ent.room, (activeByCode.get(ent.room) || 0) + rate);
      }
    }

    for (const isl of islands) {
      const st = this.getState(isl.id);
      const liveBoost = activeByCode.get(isl.code) || 0;
      // Continuous organic foundry development (active agents accelerate 8x-15x faster!)
      const gain = (0.55 + liveBoost) * dt;
      st.xp += gain;
      st.pulse = Math.max(0, st.pulse - dt * 1.6);
      if (st.recentUpgradeTimer > 0) st.recentUpgradeTimer = Math.max(0, st.recentUpgradeTimer - dt);

      if (st.xp >= st.nextXp) {
        st.xp -= st.nextXp;
        st.stage += 1;
        st.nextXp = this._reqXp(st.stage);
        st.pulse = 1.0;
        st.recentUpgradeTimer = 4.5;
      }
    }

    this._saveTimer += dt;
    if (this._saveTimer >= 6.0) {
      this._saveTimer = 0;
      this._save();
    }
  }

  // Draw continuous construction drones, rising architectural upgrades & prestige spires on an island!
  drawIslandEvolution(ctx, isl, cam, bobPx, hwPx, t, hasBusyAgent = false) {
    const st = this.getState(isl.id);
    const zoom = hwPx / 16;
    const px = Math.max(1, Math.round(zoom));
    const pal = ISLAND_PALETTE[isl.id] || { key: '#38BDF8', sub: '#1E293B', glow: '#7DD3FC' };
    const [x0, y0, x1, y1] = isl.bbox;
    const pct = Math.min(1, st.xp / Math.max(1, st.nextXp));

    // Pick 5 guaranteed ON-ISLAND interior tiles (never floats in empty air on non-rectangular islands, and keeps build slot separate!)
    const tiles = isl.tiles && isl.tiles.length ? isl.tiles : [[isl.cx, isl.cy]];
    const pickTileNear = (tx, ty) => {
      let best = tiles[0], bestD = 1e9;
      for (let k = 0; k < tiles.length; k += Math.max(1, tiles.length >> 6)) {
        const d = (tiles[k][0] - tx) ** 2 + (tiles[k][1] - ty) ** 2;
        if (d < bestD) { bestD = d; best = tiles[k]; }
      }
      return best;
    };
    const slots = [
      pickTileNear(x0 + (x1 - x0) * 0.25, y0 + (y1 - y0) * 0.28),
      pickTileNear(x0 + (x1 - x0) * 0.75, y0 + (y1 - y0) * 0.28),
      pickTileNear(x0 + (x1 - x0) * 0.26, y0 + (y1 - y0) * 0.72),
      pickTileNear(x0 + (x1 - x0) * 0.74, y0 + (y1 - y0) * 0.72),
      pickTileNear(isl.cx + (x1 - x0) * 0.14, isl.cy - (y1 - y0) * 0.14)
    ];

    // 1. STAGE 2+: Glowing Perimeter Energy Beacons & Island Pennant Flags
    if (st.stage >= 2) {
      for (let i = 0; i < 2; i++) {
        const [gx, gy] = slots[i];
        const p = cam.isoToScreen(gx, gy, isl.z);
        const sx = p.x, sy = p.y + bobPx;
        const postH = Math.max(8, Math.round(14 * zoom));
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(sx - px, sy - postH, px * 2, postH);
        ctx.fillStyle = pal.key;
        ctx.fillRect(sx - px, sy - postH - px * 2, px * 2, px * 2);
        // Fluttering pixel pennant
        const fl = Math.round(Math.sin(t * 6 + i * 2 + isl.code) * px);
        ctx.fillStyle = pal.glow;
        ctx.fillRect(sx + px, sy - postH + px, Math.max(4, Math.round(6 * zoom)), Math.max(2, Math.round(3 * zoom)));
        ctx.fillRect(sx + px + Math.max(3, Math.round(5 * zoom)), sy - postH + px + fl, Math.max(2, Math.round(3 * zoom)), Math.max(2, Math.round(2 * zoom)));
      }
    }

    // 2. STAGE 3+: Rising Multi-Story Architectural Spire Turrets w/ Lit Pixel Windows
    if (st.stage >= 3) {
      const towerH = Math.max(14, Math.round((20 + Math.min(4, st.stage - 3) * 4) * zoom));
      const tw = Math.max(5, Math.round(8 * zoom));
      for (let i = 2; i < 4; i++) {
        const [gx, gy] = slots[i];
        const p = cam.isoToScreen(gx, gy, isl.z);
        const sx = p.x, sy = p.y + bobPx;
        // Left shaded face & right lit face
        ctx.fillStyle = pal.sub;
        ctx.fillRect(sx - tw, sy - towerH, tw, towerH);
        ctx.fillStyle = pal.key;
        ctx.fillRect(sx, sy - towerH, tw, towerH);
        // Glowing pixel spire cap
        ctx.fillStyle = pal.glow;
        ctx.fillRect(sx - Math.max(2, tw >> 1), sy - towerH - Math.max(3, Math.round(4 * zoom)), Math.max(4, tw), Math.max(3, Math.round(4 * zoom)));
        // Lit windows
        ctx.fillStyle = '#FEF08A';
        for (let wy = 4; wy < towerH - 4; wy += Math.max(4, Math.round(5 * zoom))) {
          ctx.fillRect(sx + Math.max(1, Math.round(2 * zoom)), sy - towerH + wy, Math.max(2, Math.round(2 * zoom)), Math.max(2, Math.round(2 * zoom)));
        }
      }
    }

    // 3. STAGE 4+: Orbiting Floating Aether Crystals (grows up to 6 crystals at higher prestige!)
    if (st.stage >= 4) {
      const crystalCount = Math.min(6, 2 + (st.stage - 3));
      const rx = Math.max(18, Math.round(32 * zoom));
      const ry = Math.max(8, Math.round(14 * zoom));
      const cp = cam.isoToScreen(isl.cx, isl.cy, isl.z + 32);
      for (let c = 0; c < crystalCount; c++) {
        const ang = t * 0.85 + (c * Math.PI * 2) / crystalCount + isl.code;
        const cx = Math.round(cp.x + Math.cos(ang) * rx);
        const cy = Math.round(cp.y + bobPx + Math.sin(ang) * ry);
        const sz = Math.max(2, Math.round(3 * zoom));
        ctx.fillStyle = pal.glow;
        ctx.fillRect(cx - sz, cy - sz, sz * 2, sz * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx - (sz >> 1), cy - sz, Math.max(1, sz), Math.max(1, sz));
      }
    }

    // 4. CONTINUOUS LIVE CONSTRUCTION: Dedicated non-overlapping slot (slots[4]) w/ Builder Drone + Scaffolding!
    const buildSlot = slots[4];
    const bp = cam.isoToScreen(buildSlot[0], buildSlot[1], isl.z);
    const bx = bp.x, by = bp.y + bobPx;
    const scafH = Math.max(6, Math.round((8 + pct * 14) * zoom));
    const scafW = Math.max(6, Math.round(10 * zoom));
    // Translucent cyan blueprint wireframe scaffolding rising with buildPct!
    ctx.save();
    ctx.globalAlpha = hasBusyAgent ? 0.82 : 0.42;
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(bx - scafW, by - scafH, px, scafH);
    ctx.fillRect(bx + scafW - px, by - scafH, px, scafH);
    ctx.fillRect(bx - scafW, by - scafH, scafW * 2, px);
    ctx.fillRect(bx - scafW, by - Math.round(scafH * 0.5), scafW * 2, px);
    // Solidifying construction core inside scaffolding
    const coreH = Math.max(2, Math.round(scafH * pct));
    ctx.fillStyle = pal.key;
    ctx.globalAlpha = hasBusyAgent ? 0.55 : 0.3;
    ctx.fillRect(bx - scafW + px * 2, by - coreH, Math.max(2, (scafW - px * 2) * 2), coreH);
    ctx.restore();

    // Animated golden construction drone orbiting & welding!
    const droneX = Math.round(bx + Math.cos(t * (hasBusyAgent ? 3.2 : 1.5) + isl.code) * Math.max(8, Math.round(14 * zoom)));
    const droneY = Math.round(by - scafH - Math.max(4, Math.round(7 * zoom)) + Math.sin(t * 5 + isl.code) * 2 * zoom);
    const dw = Math.max(4, Math.round(5 * zoom));
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(droneX - dw, droneY, dw * 2, Math.max(2, Math.round(3 * zoom)));
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(droneX - (dw >> 1), droneY - px, Math.max(2, dw), px);
    // Welding beam sparks when busy or pulsing
    if (hasBusyAgent || ((Math.floor(t * 4 + isl.code) % 5) === 0)) {
      ctx.fillStyle = '#FEF08A';
      const steps = 5;
      for (let s = 1; s <= steps; s++) {
        const lx = Math.round(droneX + (bx - droneX) * (s / steps));
        const ly = Math.round(droneY + ((by - scafH) - droneY) * (s / steps));
        ctx.fillRect(lx, ly, px, px);
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(bx - px, by - scafH - px, px * 2, px * 2);
    }

    // 5. Upgrade Burst Banner ("▲ Lv.N 확장!") right above the island for 4.5s after leveling up!
    if (st.recentUpgradeTimer > 0) {
      const floatY = Math.round((4.5 - st.recentUpgradeTimer) * 7 * zoom);
      const up = cam.isoToScreen(isl.cx, isl.cy, isl.z + 36);
      const ux = up.x, uy = up.y + bobPx - floatY;
      ctx.save();
      ctx.globalAlpha = Math.min(1, st.recentUpgradeTimer);
      ctx.fillStyle = 'rgba(12, 16, 28, 0.92)';
      const bw = Math.round(86 * Math.max(0.85, zoom));
      const bh = Math.round(16 * Math.max(0.85, zoom));
      ctx.fillRect(ux - (bw >> 1), uy - bh, bw, bh);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(ux - (bw >> 1), uy - bh, bw, Math.max(1, Math.round(zoom)));
      ctx.fillRect(ux - (bw >> 1), uy - Math.max(1, Math.round(zoom)), bw, Math.max(1, Math.round(zoom)));
      ctx.font = `bold ${Math.round(9.5 * Math.max(0.85, zoom))}px "Pretendard", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`🏗️ Lv.${st.stage} 발전!`, ux, uy - Math.round(4 * Math.max(0.85, zoom)));
      ctx.restore();
    }
  }
}
