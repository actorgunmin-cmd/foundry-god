// FOUNDRY GOD — Archipelago M0 Contract: Runtime Maps, Elevation, Sorting & Self-Test (public/archipelago/archMap.js)
import {
  GRID_W, GRID_H, hash2, ISLANDS, DECOR, BRIDGES, TRANSIT, BOB, ANCHORS
} from './archLayout.js';

let cached = null;

export function tierZAt(isl, gx, gy) {
  if (!isl.tiers) return isl.z;
  for (const [fn, z] of isl.tiers) {
    if (fn(gx, gy)) return z;
  }
  return isl.z;
}

export function unitBobPx(unit, tSec = 0, zoom = 1, reduceMotion = false) {
  if (!unit || reduceMotion) return 0;
  const spec = BOB[unit.id] || { A: 2.0, T: 7.0 };
  const amp = zoom >= 2.0 ? spec.A * 0.5 : spec.A;
  const ph = hash2(unit.code || 1, 99, 4242) * Math.PI * 2;
  return Math.round(amp * zoom * Math.sin((2 * Math.PI * tSec) / spec.T + ph));
}

export function sortKey(unit) {
  return (unit.cx + unit.cy) + (unit.z || 0) / 8;
}

export function buildMaps() {
  if (cached) return cached;

  const size = GRID_W * GRID_H;
  const roomMap = new Uint8Array(size);
  const unitMap = new Uint8Array(size);
  unitMap.fill(255);
  const altMap = new Int16Array(size);
  const edgeMap = new Uint8Array(size);
  const blockedMap = new Uint8Array(size);
  const bridgeT = new Float32Array(size);
  const owner = new Array(size).fill(null);
  const idx = (x, y) => y * GRID_W + x;

  const units = [];
  const islandById = new Map();
  const islandByCode = new Map();
  const bridgeById = new Map();

  // 1. Rasterize 13 Islands
  for (let i = 0; i < ISLANDS.length; i++) {
    const src = ISLANDS[i];
    const uIdx = units.length;
    const tiles = [];
    let sumX = 0, sumY = 0;
    let minX = GRID_W, minY = GRID_H, maxX = -1, maxY = -1;

    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (!src.shape(x, y)) continue;
        const k = idx(x, y);
        owner[k] = src;
        roomMap[k] = src.code;
        unitMap[k] = uIdx;
        altMap[k] = tierZAt(src, x, y);
        tiles.push([x, y]);
        sumX += x; sumY += y;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }

    // BFS edge distance per island
    const q = [];
    const seen = new Uint8Array(size);
    for (const [x, y] of tiles) {
      const k = idx(x, y);
      const isEdge = x === 0 || y === 0 || x === GRID_W - 1 || y === GRID_H - 1
        || owner[idx(x + 1, y)] !== src || owner[idx(x - 1, y)] !== src
        || owner[idx(x, y + 1)] !== src || owner[idx(x, y - 1)] !== src;
      if (isEdge) {
        edgeMap[k] = 0;
        seen[k] = 1;
        q.push([x, y]);
      }
    }
    let head = 0;
    while (head < q.length) {
      const [x, y] = q[head++];
      const d = edgeMap[idx(x, y)];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
        const nk = idx(nx, ny);
        if (owner[nk] === src && !seen[nk]) {
          seen[nk] = 1;
          edgeMap[nk] = Math.min(255, d + 1);
          q.push([nx, ny]);
        }
      }
    }

    const unit = {
      ...src,
      kind: 'island',
      unitIdx: uIdx,
      tiles,
      area: tiles.length,
      bbox: [minX, minY, maxX, maxY],
      cx: sumX / Math.max(1, tiles.length) + 0.5,
      cy: sumY / Math.max(1, tiles.length) + 0.5
    };
    unit.sortKey = sortKey(unit);
    units.push(unit);
    islandById.set(unit.id, unit);
    islandByCode.set(unit.code, unit);

    // Stamp prop footprints into blockedMap
    const anc = ANCHORS[unit.id];
    if (anc?.props) {
      for (const pr of anc.props) {
        const hw = Math.max(0.5, (pr.fw || 1) * 0.4);
        const hd = Math.max(0.5, (pr.fd || 1) * 0.4);
        for (let py = Math.floor(pr.gy - hd); py <= Math.ceil(pr.gy + hd); py++) {
          for (let px = Math.floor(pr.gx - hw); px <= Math.ceil(pr.gx + hw); px++) {
            if (px >= 0 && py >= 0 && px < GRID_W && py < GRID_H && unitMap[idx(px, py)] === uIdx) {
              blockedMap[idx(px, py)] = 1;
            }
          }
        }
      }
    }
  }

  // 2. Rasterize 11 Bridges (void tiles only)
  for (let bi = 0; bi < BRIDGES.length; bi++) {
    const b = BRIDGES[bi];
    const uIdx = units.length;
    const raw = [];
    for (let s = 0; s < b.pts.length - 1; s++) {
      const [x0, y0] = b.pts[s], [x1, y1] = b.pts[s + 1];
      const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let k = 0; k <= n; k++) {
        const x = x0 + dx * k, y = y0 + dy * k;
        for (let w = 0; w < b.w; w++) raw.push(dx !== 0 ? [x, y + w] : [x + w, y]);
      }
    }
    const seen = new Set();
    const tiles = [];
    let minX = GRID_W, minY = GRID_H, maxX = -1, maxY = -1;
    let sumX = 0, sumY = 0;

    for (const [x, y] of raw) {
      const key = `${x},${y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (x < 0 || y < 0 || x >= GRID_W || y >= GRID_H) continue;
      const k = idx(x, y);
      if (owner[k]) continue; // skip island tiles
      tiles.push([x, y]);
      roomMap[k] = 100 + bi;
      unitMap[k] = uIdx;
      sumX += x; sumY += y;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }

    const fromIsl = islandById.get(b.from);
    const toIsl = islandById.get(b.to);
    // Find actual landing tier Z on from/to islands adjacent to start/end
    const firstTile = tiles[0] || [0, 0];
    const lastTile = tiles[tiles.length - 1] || [0, 0];
    const findAdjZ = (tile, targetIsl) => {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = tile[0] + dx, ny = tile[1] + dy;
        if (nx >= 0 && ny >= 0 && nx < GRID_W && ny < GRID_H && roomMap[idx(nx, ny)] === targetIsl.code) {
          return altMap[idx(nx, ny)];
        }
      }
      return targetIsl.z;
    };
    const zA = findAdjZ(firstTile, fromIsl);
    const zB = findAdjZ(lastTile, toIsl);
    const spanLen = Math.max(1, Math.ceil(tiles.length / Math.max(1, b.w)));
    const slope = Math.abs(zB - zA) / spanLen;
    const isStairs = slope > 2.5;

    for (let ti = 0; ti < tiles.length; ti++) {
      const [x, y] = tiles[ti];
      const tNorm = tiles.length <= 1 ? 0.5 : ti / (tiles.length - 1);
      const k = idx(x, y);
      bridgeT[k] = tNorm;
      let zVal = zA + (zB - zA) * tNorm;
      if (b.type === 'STONE_ARCH') zVal += 6 * 4 * tNorm * (1 - tNorm);
      else if (b.type === 'ROPE') zVal -= (1.2 * spanLen) * 4 * tNorm * (1 - tNorm);
      altMap[k] = Math.round(zVal);
    }

    const unit = {
      ...b,
      kind: 'bridge',
      code: 100 + bi,
      unitIdx: uIdx,
      tiles,
      area: tiles.length,
      spanLen,
      zA, zB,
      z: Math.round((zA + zB) * 0.5),
      slope,
      isStairs,
      bbox: [minX, minY, maxX, maxY],
      cx: sumX / Math.max(1, tiles.length) + 0.5,
      cy: sumY / Math.max(1, tiles.length) + 0.5
    };
    const rawKey = sortKey(unit);
    const minEnd = Math.min(fromIsl.sortKey, toIsl.sortKey);
    const maxEnd = Math.max(fromIsl.sortKey, toIsl.sortKey);
    // Keep every bridge cleanly tucked between its two endpoint islands so it never overlaps the front wall of the nearer island!
    unit.sortKey = Math.max(minEnd + 0.1, Math.min(maxEnd - 0.1, rawKey));
    units.push(unit);
    bridgeById.set(unit.id, unit);
  }

  // 3. Rasterize 8 Decor Mini-Islands (roomMap 200, non-walkable)
  const decorList = [];
  for (const d of DECOR) {
    const tiles = [];
    let sumX = 0, sumY = 0;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (!d.shape(x, y)) continue;
        const k = idx(x, y);
        if (roomMap[k] === 0) {
          roomMap[k] = 200;
          altMap[k] = d.z;
        }
        tiles.push([x, y]);
        sumX += x; sumY += y;
      }
    }
    decorList.push({
      ...d,
      kind: 'decor',
      tiles,
      cx: sumX / Math.max(1, tiles.length) + 0.5,
      cy: sumY / Math.max(1, tiles.length) + 0.5,
      sortKey: (sumX / Math.max(1, tiles.length) + 0.5) + (sumY / Math.max(1, tiles.length) + 0.5) + d.z / 8
    });
  }

  cached = {
    gridW: GRID_W,
    gridH: GRID_H,
    roomMap,
    unitMap,
    altMap,
    edgeMap,
    blockedMap,
    bridgeT,
    units,
    islands: units.filter((u) => u.kind === 'island'),
    bridges: units.filter((u) => u.kind === 'bridge'),
    decorList,
    islandById,
    islandByCode,
    bridgeById
  };
  return cached;
}

export function floorZAt(gx, gy) {
  const m = buildMaps();
  const ix = Math.round(gx), iy = Math.round(gy);
  if (ix < 0 || iy < 0 || ix >= GRID_W || iy >= GRID_H) return 0;
  return m.altMap[iy * GRID_W + ix];
}

export function unitAt(gx, gy) {
  const m = buildMaps();
  const ix = Math.round(gx), iy = Math.round(gy);
  if (ix < 0 || iy < 0 || ix >= GRID_W || iy >= GRID_H) return null;
  const uIdx = m.unitMap[iy * GRID_W + ix];
  return uIdx === 255 ? null : m.units[uIdx];
}

export function isWalkable(gx, gy, opts = {}) {
  const m = buildMaps();
  const ix = Math.round(gx), iy = Math.round(gy);
  if (ix < 0 || iy < 0 || ix >= GRID_W || iy >= GRID_H) return false;
  const k = iy * GRID_W + ix;
  const r = m.roomMap[k];
  if (r === 0 || r === 200) return false;
  if (r === 110 && !opts.b11) return false; // B11 conditional bridge
  if (m.blockedMap[k]) return false;
  return true;
}

export function selftest() {
  const m = buildMaps();
  const islandTiles = m.islands.reduce((s, u) => s + u.area, 0);
  const bridgeTilesAll = m.bridges.reduce((s, u) => s + u.area, 0);
  const bridgeTilesBase = m.bridges.filter((b) => !b.conditional).reduce((s, u) => s + u.area, 0);

  // Walkability graph from hub
  const adj = new Map();
  for (const b of m.bridges) {
    if (b.conditional) continue;
    if (!adj.has(b.from)) adj.set(b.from, []);
    if (!adj.has(b.to)) adj.set(b.to, []);
    adj.get(b.from).push(b.to);
    adj.get(b.to).push(b.from);
  }
  const seen = new Set(['hub']);
  const q = ['hub'];
  while (q.length) {
    const cur = q.shift();
    for (const nxt of adj.get(cur) || []) {
      if (!seen.has(nxt)) { seen.add(nxt); q.push(nxt); }
    }
  }
  const transitOnly = m.islands.map((u) => u.id).filter((id) => !seen.has(id)).sort();

  const errs = [];
  if (islandTiles !== 2966) errs.push(`islandTiles=${islandTiles} (expected 2966)`);
  if (bridgeTilesAll !== 220) errs.push(`bridgeTilesAll=${bridgeTilesAll} (expected 220)`);
  if (bridgeTilesBase !== 198) errs.push(`bridgeTilesBase=${bridgeTilesBase} (expected 198)`);
  if (seen.size !== 11) errs.push(`walkReachable=${seen.size} (expected 11)`);
  if (transitOnly.join(',') !== 'z6,z7') errs.push(`transitOnly=${transitOnly.join(',')} (expected z6,z7)`);

  return {
    ok: errs.length === 0,
    islandTiles,
    bridgeTilesAll,
    bridgeTilesBase,
    walkReachable: seen.size,
    transitOnly,
    errors: errs
  };
}
