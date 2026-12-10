// FOUNDRY GOD — Archipelago 5 Signature Bridge Types + Isometric Diamond Deck Alignment (public/archipelago/archBridges.js)
// Pure integer pixel rendering (ZERO arcs/gradients/stroke!)

import { ARCH_STATE } from './archBus.js';
import { unitBobPx } from './archMap.js';

// Crisp 2:1 isometric diamond tile fill (exact match to island floor tiles!)
function fillIsoDiamond(ctx, cx, cy, hw, hh, color, thickness = 0, sideL = null, sideR = null) {
  const hhi = Math.max(1, hh);
  if (thickness > 0 && (sideL || sideR)) {
    for (let sx = -hw; sx <= hw; sx++) {
      const frac = Math.abs(sx) / Math.max(1, hw);
      const yBot = Math.round(cy + hhi * (1 - frac));
      ctx.fillStyle = sx < 0 ? (sideL || color) : (sideR || sideL || color);
      ctx.fillRect(cx + sx, yBot, 1, thickness);
    }
  }
  ctx.fillStyle = color;
  for (let py = -hhi; py <= hhi; py++) {
    const rw = Math.max(1, Math.round((1 - Math.abs(py) / hhi) * hw));
    ctx.fillRect(cx - rw, cy + py, rw * 2, 1);
  }
}

export function drawArchBridge(ctx, bridge, maps, cam, hwPx, t, occupants = []) {
  const hhPx = hwPx >> 1;
  const zoom = hwPx / 16;
  const px = Math.max(1, Math.round(zoom));
  const sim = ARCH_STATE.sim;

  // Conditional B11 state machine (RUINED / REBUILDING / COMPLETE / COLLAPSING)
  let visibleRatio = 1.0;
  let b11CollapseT = 0;
  if (bridge.conditional) {
    if (sim.b11 === 'RUINED') return;
    if (sim.b11 === 'REBUILDING') visibleRatio = Math.max(0.05, Math.min(1, sim.b11Progress || 0));
    else if (sim.b11 === 'COLLAPSING') b11CollapseT = Math.max(0.05, Math.min(1, sim.b11Progress || 0.5));
  }

  const fromIsl = maps.islandById.get(bridge.from);
  const toIsl = maps.islandById.get(bridge.to);
  const bobA = unitBobPx(fromIsl, t, zoom, ARCH_STATE.render.reduceMotion);
  const bobB = unitBobPx(toIsl, t, zoom, ARCH_STATE.render.reduceMotion);
  const windSway = bridge.type === 'ROPE' ? Math.round(Math.sin(t * 2.8 + bridge.code) * (1 + (sim.wind?.speed || 0.3))) : 0;

  const tiles = bridge.tiles;
  const maxVisible = Math.max(1, Math.ceil(tiles.length * visibleRatio));
  const f = Math.floor(t * 8) & 7;

  // Draw back-to-front along bridge tiles
  const sorted = tiles.slice(0, maxVisible).map((xy, i) => ({
    gx: xy[0], gy: xy[1],
    tNorm: tiles.length <= 1 ? 0.5 : i / (tiles.length - 1)
  })).sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));

  for (let i = 0; i < sorted.length; i++) {
    const { gx, gy, tNorm } = sorted[i];
    const k = gy * maps.gridW + gx;
    let z = maps.altMap[k];

    if (bridge.type === 'ROPE' && occupants.length) {
      for (const occ of occupants) {
        const d = (tNorm - occ.t) / 0.15;
        z -= 3.5 * Math.exp(-d * d);
      }
    }
    if (b11CollapseT > 0) {
      z -= Math.round(b11CollapseT * (18 + tNorm * 34));
    }

    const p = cam.isoToScreen(gx, gy, z);
    const bob = Math.round(bobA + (bobB - bobA) * tNorm);
    const sx = p.x + (bridge.type === 'ROPE' ? Math.round(windSway * 3 * tNorm * (1 - tNorm)) : 0);
    const sy = p.y + bob;

    if (bridge.type === 'ROPE') {
      const plankCol = (i & 1) === 0 ? '#916038' : '#784C29';
      fillIsoDiamond(ctx, sx, sy, Math.max(2, hwPx - px), Math.max(1, hhPx - Math.max(1, px >> 1)), plankCol, Math.max(2, Math.round(3 * zoom)), '#3B2312', '#4D2F18');
      const railH = Math.max(4, Math.round(9 * zoom));
      ctx.fillStyle = '#D6B07A';
      ctx.fillRect(sx - hwPx + px, sy - railH, px, railH);
      ctx.fillRect(sx + hwPx - px * 2, sy - railH, px, railH);
      ctx.fillRect(sx - hwPx + px, sy - railH, (hwPx - px) * 2, px);
    } else if (bridge.type === 'ENERGY') {
      const pulse = ((i + f) & 3) === 0;
      fillIsoDiamond(ctx, sx, sy, hwPx, hhPx, pulse ? 'rgba(125, 211, 252, 0.78)' : 'rgba(56, 189, 248, 0.52)', Math.max(2, Math.round(2 * zoom)), 'rgba(14, 165, 233, 0.45)', 'rgba(56, 189, 248, 0.45)');
      ctx.fillStyle = '#E0FFFF';
      ctx.fillRect(sx - Math.round(hwPx * 0.6), sy - px, Math.round(hwPx * 1.2), px);
      if (i === 0 || i === sorted.length - 1) {
        const ph = Math.round(18 * zoom);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(sx - px * 2, sy - ph, px * 4, ph);
        ctx.fillStyle = '#7DD3FC';
        ctx.fillRect(sx - px, sy - ph - px * 2, px * 2, px * 3);
      }
    } else if (bridge.type === 'GANTRY') {
      const topCol = (i & 1) === 0 ? '#55637A' : '#3E4A5E';
      fillIsoDiamond(ctx, sx, sy, hwPx, hhPx, topCol, Math.max(3, Math.round(5 * zoom)), '#1E2633', '#2D3748');
      ctx.fillStyle = (i & 1) === 0 ? '#F5C518' : '#1A1A1A';
      ctx.fillRect(sx - Math.round(hwPx * 0.8), sy - Math.round(5 * zoom), Math.round(hwPx * 1.6), Math.max(2, Math.round(2 * zoom)));
      ctx.fillStyle = '#1B222E';
      ctx.fillRect(sx - Math.round(hwPx * 0.35), sy + hhPx, Math.round(hwPx * 0.7), Math.round(6 * zoom));
    } else if (bridge.type === 'STONE_ARCH') {
      if ((i % 4) === 2) {
        const pierH = Math.round(34 * zoom);
        ctx.fillStyle = '#4A435C';
        ctx.fillRect(sx - Math.round(hwPx * 0.36), sy + hhPx, Math.round(hwPx * 0.72), pierH);
        ctx.fillStyle = '#2D283B';
        ctx.fillRect(sx - Math.round(hwPx * 0.36), sy + hhPx, Math.round(hwPx * 0.3), pierH);
      }
      const deckH = Math.max(3, Math.round((bridge.isStairs ? 7 : 5) * zoom));
      const topCol = (i & 1) === 0 ? '#9B92B0' : '#857C9C';
      fillIsoDiamond(ctx, sx, sy, hwPx, hhPx, topCol, deckH, '#484159', '#615975');
      ctx.fillStyle = '#C4BCE0';
      ctx.fillRect(sx - Math.round(hwPx * 0.7), sy - Math.round(4 * zoom), Math.round(hwPx * 1.4), Math.max(1, Math.round(1.5 * zoom)));
    } else if (bridge.type === 'DOCK_GANGWAY') {
      const isWood = bridge.id === 'B1';
      const topCol = isWood ? ((i & 1) === 0 ? '#A87444' : '#946235') : ((i & 1) === 0 ? '#64748B' : '#4E5D73');
      const sideL = isWood ? '#4D2F18' : '#1E293B';
      const sideR = isWood ? '#6B4223' : '#334155';
      fillIsoDiamond(ctx, sx, sy, hwPx, hhPx, topCol, Math.max(3, Math.round(5 * zoom)), sideL, sideR);
      // Clean inline trim rail (fits strictly inside iso deck width!)
      ctx.fillStyle = isWood ? '#FFE08A' : ((i + f) % 3 === 0 ? '#38BDF8' : '#0284C7');
      ctx.fillRect(sx - Math.round(hwPx * 0.65), sy - Math.round(4 * zoom), Math.round(hwPx * 1.3), Math.max(2, Math.round(2 * zoom)));
      if (isWood && (i % 3 === 1)) {
        ctx.fillStyle = '#C82A3B';
        ctx.fillRect(sx - Math.round(hwPx * 0.75), sy - Math.round(11 * zoom), Math.round(hwPx * 1.5), Math.max(3, Math.round(3 * zoom)));
      }
    }
  }
}
