// Archipelago layout validator + iso preview renderer (reference for ARCHIPELAGO_WORLD_SPEC.md)
import fs from 'fs';
import zlib from 'zlib';

export const W = 104, H = 104;
const OUT = process.argv[2] || '.';
// usage: node tools/archipelago-layout-check.mjs <outDir>  → writes archipelago_preview.png + report.txt, exits 1 on layout errors

// ---------- deterministic hash ----------
const hash2 = (x, y, s = 1337) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) ^ s;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// ---------- shape primitives (tile index → bool, evaluated at tile center) ----------
const C = (t) => t + 0.5;
const circle = (cx, cy, r) => (tx, ty) => (C(tx) - cx) ** 2 + (C(ty) - cy) ** 2 <= r * r;
const rect = (x0, y0, x1, y1) => (tx, ty) => tx >= x0 && tx <= x1 && ty >= y0 && ty <= y1; // inclusive tiles
const octagon = (cx, cy, r, cut) => (tx, ty) => {
  const dx = Math.abs(C(tx) - cx), dy = Math.abs(C(ty) - cy);
  return dx <= r && dy <= r && dx + dy <= 2 * r - cut;
};
const hexagon = (cx, cy, r) => (tx, ty) => { // vertices on ±x axis
  const dx = Math.abs(C(tx) - cx), dy = Math.abs(C(ty) - cy);
  return dy <= r * 0.8660254 && 1.7320508 * dx + dy <= 1.7320508 * r;
};
const polar = (cx, cy, rFn) => (tx, ty) => {
  const dx = C(tx) - cx, dy = C(ty) - cy;
  return Math.hypot(dx, dy) <= rFn(Math.atan2(dy, dx));
};
const blob = (cx, cy, R, harm) => polar(cx, cy, (a) => R * (1 + harm.reduce((s, [k, amp, ph]) => s + amp * Math.sin(k * a + ph), 0)));
const sector = (cx, cy, r, angDeg, halfDeg, rIn = 0) => (tx, ty) => {
  const dx = C(tx) - cx, dy = C(ty) - cy, d = Math.hypot(dx, dy);
  if (d > r || d < rIn) return false;
  let a = Math.atan2(dy, dx) * 180 / Math.PI - angDeg;
  a = ((a + 540) % 360) - 180;
  return Math.abs(a) <= halfDeg;
};
// gear / jagged crown: n teeth, irregular widths via hash
const gear = (cx, cy, R, A, n, seed) => polar(cx, cy, (a) => {
  const u = ((a + Math.PI) / (2 * Math.PI)) * n;
  const k = Math.floor(u), f = u - k;
  const w = 0.38 + 0.24 * hash2(k, seed, 7);            // tooth width fraction
  const amp = A * (0.55 + 0.45 * hash2(k, seed, 11));   // tooth height
  return R + (f < w ? amp : 0) + 0.6 * (hash2(k, seed, 3) - 0.5);
});
// ship hull: stern point (sx,sy), unit dir (dx,dy), length L, half-beam B
const hull = (sx, sy, dx, dy, L, B, bowLen, sternR) => (tx, ty) => {
  const px = C(tx) - sx, py = C(ty) - sy;
  const u = px * dx + py * dy, v = -px * dy + py * dx;
  if (u < 0 || u > L) return false;
  let hw = B;
  if (u > L - bowLen) hw = B * Math.pow((L - u) / bowLen, 0.75);
  else if (u < sternR) hw = B * Math.sqrt(Math.max(0, 1 - ((sternR - u) / sternR) ** 2)) * 0.35 + B * 0.65;
  return Math.abs(v) <= hw;
};
const diamondL1 = (cx, cy, r) => (tx, ty) => Math.abs(C(tx) - cx) + Math.abs(C(ty) - cy) <= r;
const union = (...fs) => (x, y) => fs.some((f) => f(x, y));
const minus = (a, b) => (x, y) => a(x, y) && !b(x, y);

// ---------- ISLANDS ----------
// z = floorZ in ap (zoom 1: tile 32x16 ap). under = underside type. wall = outer-wall style
export const ISLANDS = [
  { id: 'z3', code: 3, name: 'OPUS CORE', z: 56, under: 'U4_MARBLE_CRYSTAL', wall: 'MARBLE_COLONNADE', col: [70, 196, 210],
    shape: union(circle(16, 15, 8.2), rect(14, 4, 17, 6), rect(14, 23, 17, 25), rect(5, 13, 7, 16), rect(24, 13, 26, 16)) },
  { id: 'z1', code: 1, name: 'NEON DEV', z: 40, under: 'U3_STEEL_VERNIER', wall: 'GLASS_CURTAIN_NEON', col: [60, 120, 240],
    shape: union(hexagon(45, 13, 8.6), rect(53, 11, 55, 14), circle(58.5, 12.5, 3.6)) },
  { id: 'z12', code: 12, name: 'SHOHEI SCREEN', z: 36, under: 'U4_MARBLE_CRYSTAL', wall: 'ARTDECO_GOLD', col: [214, 170, 60],
    shape: sector(83, 26, 14.8, 225, 62, 0) },
  { id: 'z6', code: 6, name: 'TOKEN RESET POD', z: 52, under: 'U7_COPPER_POD', wall: 'COPPER_PORTHOLE', col: [90, 200, 200],
    shape: union(circle(97, 9.5, 4.0), circle(97, 16.5, 4.4), rect(96, 11, 97, 14)) },
  { id: 'z2', code: 2, name: 'COMMAND DECK', z: 64, under: 'U5_AIRSHIP_HULL', wall: 'AIRSHIP_WOOD_BRASS', col: [176, 112, 64],
    shape: hull(18, 30, 0, 1, 33, 6.4, 11, 3) },
  { id: 'hub', code: 99, name: 'ZERO NEXUS', z: 24, under: 'U8_GYRO_ANCHOR', wall: 'FORTRESS_BATTLEMENT', col: [150, 140, 170],
    shape: union(rect(37, 37, 47, 47), diamondL1(37, 37, 3.6), diamondL1(48, 37, 3.6), diamondL1(37, 48, 3.6), diamondL1(48, 48, 3.6)) },
  { id: 'z5', code: 5, name: 'MORNING CAFE', z: 28, under: 'U1_MOSS_ROOT_FALLS', wall: 'CAFE_STUCCO_AWNING', col: [236, 150, 170],
    shape: minus(circle(70, 44, 9.8), circle(74.5, 48.5, 6.6)) },
  { id: 'z11', code: 11, name: 'LAUNCH CARRIER', z: 36, under: 'U5_AIRSHIP_HULL', wall: 'SF_ARMOR_LED', col: [150, 160, 180],
    shape: minus(hull(94, 38, 0, 1, 32, 7.2, 9, 4), rect(92, 57, 95, 70)) },
  { id: 'z9', code: 9, name: 'THREAD INN', z: 36, under: 'U6_SPIRE_ROCK', wall: 'TIMBER_GABLE', col: [150, 96, 50],
    shape: union(blob(12, 76, 6.4, [[2, 0.12, 0.4], [3, 0.1, 1.7], [5, 0.05, 0.3]]), rect(17, 71, 22, 74)) },
  { id: 'z4', code: 4, name: 'COOLDOWN GARDEN', z: 32, under: 'U1_MOSS_ROOT_FALLS', wall: 'IRON_FENCE_HEDGE', col: [96, 176, 80],
    shape: union(blob(35, 61, 6.0, [[2, 0.1, 0.2], [3, 0.08, 1.1]]), blob(38, 68, 6.6, [[2, 0.12, 2.2], [4, 0.06, 0.6]]), blob(44, 74, 5.2, [[3, 0.12, 0.9]])),
    tiers: [[circle(35, 61, 6.4), 32], [circle(38, 68, 7.0), 20], [() => true, 8]] },
  { id: 'z8', code: 8, name: 'RTX FORGE', z: 20, under: 'U3_STEEL_VERNIER', wall: 'STEEL_FANS_PIPES', col: [118, 185, 0],
    shape: union(rect(63, 59, 69, 77), rect(70, 65, 81, 71)) },
  { id: 'z10', code: 10, name: 'PRECISION ARENA', z: 12, under: 'U4S_SANDSTONE_AQUEDUCT', wall: 'COLOSSEUM_ARCADE', col: [226, 196, 138],
    shape: null },
  { id: 'z7', code: 7, name: 'BUG DUNGEON', z: -24, under: 'U2_OBSIDIAN_LAVA', wall: 'OBSIDIAN_SAWTOOTH', col: [200, 60, 50],
    shape: gear(76, 92, 6.4, 3.6, 9, 77) },
];
{
  const z10 = ISLANDS.find((i) => i.id === 'z10');
  const cx = 50, cy = 93;
  z10.shape = union(minus(circle(cx, cy, 9.3), circle(cx, cy, 6.4)), circle(cx, cy, 3.6),
    rect(49, 86, 50, 89), rect(49, 96, 50, 99), rect(43, 92, 46, 93), rect(53, 92, 56, 93));
}

export const DECOR = [
  { id: 'rune_a', shape: circle(4.5, 27.5, 1.3), z: 70, col: [120, 220, 230] },
  { id: 'rune_b', shape: circle(30.5, 3.5, 1.3), z: 74, col: [120, 220, 230] },
  { id: 'cafe_float', shape: circle(75.5, 49.5, 2.2), z: 38, col: [255, 236, 200] },
  { id: 'debris_1', shape: circle(56.5, 53.5, 1.0), z: 8, col: [110, 100, 120] },
  { id: 'debris_2', shape: circle(94.5, 92.5, 1.4), z: -50, col: [60, 30, 30] },
  { id: 'debris_3', shape: circle(4.5, 56.5, 1.0), z: 50, col: [110, 100, 120] },
  { id: 'ruin_stub_a', shape: rect(60, 92, 61, 93), z: 6, col: [150, 130, 110] },
  { id: 'ruin_stub_b', shape: rect(64, 92, 65, 93), z: -16, col: [80, 60, 60] },
];

export const BRIDGES = [
  { id: 'B1', type: 'DOCK_GANGWAY', from: 'z2', to: 'hub', pts: [[18, 41], [40, 41]], w: 2 },
  { id: 'B2', type: 'ENERGY', from: 'hub', to: 'z1', pts: [[42, 42], [42, 12]], w: 2 },
  { id: 'B3', type: 'STONE_ARCH', from: 'z3', to: 'z1', pts: [[16, 13], [44, 13]], w: 2 },
  { id: 'B4', type: 'STONE_ARCH', from: 'z1', to: 'z12', pts: [[58, 12], [73, 12], [73, 20]], w: 2 },
  { id: 'B5', type: 'ROPE', from: 'hub', to: 'z5', pts: [[42, 41], [70, 41]], w: 1 },
  { id: 'B6', type: 'ENERGY', from: 'hub', to: 'z4', pts: [[40, 42], [40, 62]], w: 2 },
  { id: 'B7', type: 'ROPE', from: 'z9', to: 'z4', pts: [[20, 72], [38, 72]], w: 1 },
  { id: 'B8', type: 'STONE_ARCH', from: 'z4', to: 'z10', pts: [[45, 73], [45, 85]], w: 2 },
  { id: 'B9', type: 'GANTRY', from: 'z5', to: 'z8', pts: [[65, 48], [65, 66]], w: 2 },
  { id: 'B10', type: 'DOCK_GANGWAY', from: 'z8', to: 'z11', pts: [[76, 66], [92, 66]], w: 2 },
  // conditional: exists only while CI error-free streak >= 10 min (see D7). Excluded from walk graph by default.
  { id: 'B11', type: 'STONE_ARCH', from: 'z10', to: 'z7', pts: [[50, 92], [76, 92]], w: 2, conditional: 'errorFreeStreak' },
];

export const TRANSIT = [
  { id: 'T1', type: 'TELEPORT_BEAM', a: 'hub', b: 'z7', aTile: [45, 45], bTile: [73, 89] },
  { id: 'T2', type: 'CABLE_GONDOLA', a: 'z12', b: 'z6', aTile: [84, 12], bTile: [93, 14] },
  { id: 'S3', type: 'SKY_SHUTTLE', loop: ['hub', 'z9', 'z10', 'z7', 'z11', 'z6', 'z3'] },
  { id: 'T4', type: 'DRONE_LIFT', a: 'z3', b: 'z2', aTile: [12, 20], bTile: [16, 33] },
];

// ---------- build maps ----------
const idx = (x, y) => y * W + x;
const zoneMap = new Uint8Array(W * H);         // 0 void, 1..12 zones, 99 hub, 100+i bridge, 200 decor
const owner = new Array(W * H).fill(null);
const errors = [], notes = [];
const codeOf = (isl) => isl.code;

for (const isl of ISLANDS) {
  isl.tiles = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!isl.shape(x, y)) continue;
    if (owner[idx(x, y)]) errors.push(`overlap ${isl.id} & ${owner[idx(x, y)].id} @${x},${y}`);
    owner[idx(x, y)] = isl; zoneMap[idx(x, y)] = codeOf(isl); isl.tiles.push([x, y]);
  }
}
for (const d of DECOR) {
  d.tiles = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d.shape(x, y)) {
    if (owner[idx(x, y)]) errors.push(`decor ${d.id} overlaps ${owner[idx(x, y)].id}`);
    d.tiles.push([x, y]);
  }
}
const byId = Object.fromEntries(ISLANDS.map((i) => [i.id, i]));

// edge distance (BFS from outside) per island
for (const isl of ISLANDS) {
  isl.edge = new Map();
  const q = [];
  for (const [x, y] of isl.tiles) {
    const n4 = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => owner[idx(x + dx, y + dy)] !== isl || x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H);
    if (n4) { isl.edge.set(`${x},${y}`, 0); q.push([x, y]); }
  }
  while (q.length) {
    const [x, y] = q.shift(); const d = isl.edge.get(`${x},${y}`);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${x + dx},${y + dy}`;
      if (owner[idx(x + dx, y + dy)] === isl && !isl.edge.has(k)) { isl.edge.set(k, d + 1); q.push([x + dx, y + dy]); }
    }
  }
  const xs = isl.tiles.map((t) => t[0]), ys = isl.tiles.map((t) => t[1]);
  isl.bbox = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  isl.cx = xs.reduce((a, b) => a + b, 0) / xs.length + 0.5; isl.cy = ys.reduce((a, b) => a + b, 0) / ys.length + 0.5;
  if (isl.bbox[0] < 1 || isl.bbox[1] < 1 || isl.bbox[2] > W - 2 || isl.bbox[3] > H - 2) errors.push(`${isl.id} touches map margin bbox=${isl.bbox}`);
  if (isl.tiles.length < 100) notes.push(`${isl.id} area ${isl.tiles.length} (<100)`);
}
for (const isl of ISLANDS) {
  const set = new Set(isl.tiles.map((t) => t.join(','))); const seen = new Set([isl.tiles[0].join(',')]); const q = [isl.tiles[0]];
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + dx},${y + dy}`; if (set.has(k) && !seen.has(k)) { seen.add(k); q.push([x + dx, y + dy]); } } }
  if (seen.size !== set.size) errors.push(`${isl.id} not 4-connected (${seen.size}/${set.size})`);
}
const tierZ = (isl, x, y) => { if (!isl.tiers) return isl.z; for (const [f, z] of isl.tiers) if (f(x, y)) return z; return isl.z; };

// pairwise min gap (Chebyshev, tiles of void between = dist-1)
const gaps = [];
for (let i = 0; i < ISLANDS.length; i++) for (let j = i + 1; j < ISLANDS.length; j++) {
  const A = ISLANDS[i], B = ISLANDS[j];
  let best = 1e9;
  for (const [ax, ay] of A.tiles) for (const [bx, by] of B.tiles) {
    const d = Math.max(Math.abs(ax - bx), Math.abs(ay - by)); if (d < best) best = d;
  }
  gaps.push([A.id, B.id, best - 1]);
  if (best - 1 < 4) errors.push(`gap ${A.id}-${B.id} = ${best - 1} void tiles (<4)`);
}

// bridges rasterize
const bridgeTiles = new Map();
for (const [bi, b] of BRIDGES.entries()) {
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
  b.tiles = []; b.touch = new Set();
  const seen = new Set();
  for (const [x, y] of raw) {
    const k = `${x},${y}`; if (seen.has(k)) continue; seen.add(k);
    const o = owner[idx(x, y)];
    if (o) { b.touch.add(o.id); continue; }
    if (bridgeTiles.has(k)) errors.push(`bridge ${b.id} crosses ${bridgeTiles.get(k)} @${k}`);
    b.tiles.push([x, y]); bridgeTiles.set(k, b.id); zoneMap[idx(x, y)] = 100 + bi;
  }
  // adjacency check: each end must touch from/to via 4-neighbour
  const adj = (isl) => b.tiles.some(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ddx, ddy]) => owner[idx(x + ddx, y + ddy)] === byId[isl]));
  if (!adj(b.from)) errors.push(`bridge ${b.id} not attached to ${b.from}`);
  if (!adj(b.to)) errors.push(`bridge ${b.id} not attached to ${b.to}`);
  const others = [...b.touch].filter((t) => t !== b.from && t !== b.to);
  if (others.length) errors.push(`bridge ${b.id} passes through ${others}`);
  // first/last void tile along path order
  b.start = b.tiles[0]; b.end = b.tiles[b.tiles.length - 1];
  b.len = new Set(b.tiles.map(([x, y]) => (b.pts[0][0] === b.pts[1][0] ? y : x))).size;
  const za = byId[b.from].z, zb = byId[b.to].z;
  b.slope = Math.abs(zb - za) / Math.max(1, b.len);
  if (b.slope > 4.01 && b.type !== 'DOCK_GANGWAY') notes.push(`bridge ${b.id} slope ${b.slope.toFixed(2)} ap/tile`);
}

// bridge must not run adjacent (touching) to other islands except endpoints
for (const b of BRIDGES) for (const [x, y] of b.tiles) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
  const o = owner[idx(x + dx, y + dy)];
  if (o && o.id !== b.from && o.id !== b.to) errors.push(`bridge ${b.id} grazes ${o.id} @${x},${y}`);
}

// connectivity (walk + transit)
const adjG = {};
const addE = (a, b, t) => { (adjG[a] ||= []).push([b, t]); (adjG[b] ||= []).push([a, t]); };
for (const b of BRIDGES) if (!b.conditional) addE(b.from, b.to, b.type);
for (const t of TRANSIT) if (t.a) addE(t.a, t.b, t.type); else for (let i = 0; i < t.loop.length; i++) addE(t.loop[i], t.loop[(i + 1) % t.loop.length], t.type);
const walkOnly = {}; for (const b of BRIDGES.filter((q) => !q.conditional)) { (walkOnly[b.from] ||= []).push(b.to); (walkOnly[b.to] ||= []).push(b.from); }
const reach = (G, s) => { const v = new Set([s]), q = [s]; while (q.length) { const c = q.shift(); for (const e of G[c] || []) { const n = Array.isArray(e) ? e[0] : e; if (!v.has(n)) { v.add(n); q.push(n); } } } return v; };
const allR = reach(adjG, 'hub'), walkR = reach(walkOnly, 'hub');
for (const isl of ISLANDS) if (!allR.has(isl.id)) errors.push(`${isl.id} unreachable`);
notes.push(`walk-reachable from hub: ${[...walkR].sort().join(',')}`);
notes.push(`transit-only: ${ISLANDS.map((i) => i.id).filter((i) => !walkR.has(i)).join(',') || '-'}`);

// ---------- screen-space top overlap check (zoom 1, 2ap cells) ----------
const proj = (gx, gy, z) => [(gx - gy) * 16, (gx + gy) * 8 - z];
{
  const cell = new Map(); let conflicts = 0; const conflictPairs = new Set();
  for (const isl of ISLANDS) for (const [x, y] of isl.tiles) {
    const z = tierZ(isl, x, y);
    const [sx, sy] = proj(x + 0.5, y + 0.5, z);
    for (let py = -7; py <= 7; py += 2) for (let px = -15; px <= 15; px += 2) {
      if (Math.abs(px) / 16 + Math.abs(py) / 8 > 1) continue;
      const k = `${Math.round((sx + px) / 2)},${Math.round((sy + py) / 2)}`;
      const o = cell.get(k);
      if (o && o !== isl.id) { conflicts++; conflictPairs.add([o, isl.id].sort().join('/')); }
      else cell.set(k, isl.id);
    }
  }
  if (conflicts) errors.push(`screen top-surface overlaps: ${[...conflictPairs].join(', ')} (${conflicts} cells)`);
  else notes.push('screen top-surface overlaps: none');
}

// render order key
for (const isl of ISLANDS) isl.sortKey = +(isl.cx + isl.cy + isl.z / 8).toFixed(2);

// ---------- ASCII map ----------
const CH = { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: 'A', 11: 'B', 12: 'C', 99: 'H' };
let ascii = '';
for (let y = 0; y < H; y += 2) {
  let row = '';
  for (let x = 0; x < W; x++) {
    const v1 = zoneMap[idx(x, y)], v2 = zoneMap[idx(x, y + 1)];
    const v = v1 || v2;
    if (!v) { row += (DECOR.some((d) => d.tiles.some(([a, b]) => a === x && (b === y || b === y + 1))) ? '*' : '.'); continue; }
    if (v >= 100 && v < 200) { const b = BRIDGES[v - 100]; row += { DOCK_GANGWAY: '=', ENERGY: '~', STONE_ARCH: '#', ROPE: ':', GANTRY: '+' }[b.type]; continue; }
    row += CH[v];
  }
  ascii += row.replace(/\.+$/, '') + '\n';
}

// ---------- PNG preview (iso) ----------
const HW = 7, HH = 3.5, ZS = HW / 16; // preview zoom
const PADT = 70, PADB = 260;
const IW = Math.ceil((W + H) * HW) + 40, IH = Math.ceil((W + H) * HH) + PADT + PADB;
const img = new Uint8ClampedArray(IW * IH * 4);
const OX = H * HW + 20, OY = PADT;
const S = (gx, gy, z) => [OX + (gx - gy) * HW, OY + (gx + gy) * HH - z * ZS];
const put = (x, y, c, a = 1) => {
  x |= 0; y |= 0; if (x < 0 || y < 0 || x >= IW || y >= IH) return;
  const i = (y * IW + x) * 4;
  img[i] = img[i] * (1 - a) + c[0] * a; img[i + 1] = img[i + 1] * (1 - a) + c[1] * a; img[i + 2] = img[i + 2] * (1 - a) + c[2] * a; img[i + 3] = 255;
};
const fillRect = (x, y, w, h, c, a = 1) => { for (let j = Math.floor(y); j < y + h; j++) for (let i = Math.floor(x); i < x + w; i++) put(i, j, c, a); };
const shade = (c, f) => c.map((v) => Math.max(0, Math.min(255, v * f)));
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
// sky
for (let y = 0; y < IH; y++) {
  const t = y / IH;
  const c = mix(mix([10, 8, 30], [36, 22, 70], Math.min(1, t * 1.4)), [255, 170, 120], Math.max(0, (t - 0.82) * 2.2));
  for (let x = 0; x < IW; x++) put(x, y, c);
}
for (let i = 0; i < 900; i++) { const x = hash2(i, 1) * IW, y = hash2(i, 2) * IH * 0.8; put(x, y, [255, 255, 255], 0.25 + 0.6 * hash2(i, 3)); }
// cloud sea bands (parallax layers)
for (let L = 0; L < 3; L++) {
  const base = IH - 150 + L * 45, col = [[90, 70, 140], [150, 110, 170], [240, 200, 210]][L];
  for (let x = 0; x < IW; x++) {
    const h = 18 + 12 * Math.sin(x * 0.018 + L * 2) + 8 * Math.sin(x * 0.051 + L) + 5 * Math.sin(x * 0.13 + L * 3);
    for (let y = Math.floor(base - h); y < IH; y++) put(x, y, col, 0.55 + L * 0.15);
  }
}
// background far islands (parallax silhouettes)
for (let i = 0; i < 7; i++) {
  const bx = hash2(i, 9) * IW, by = IH * (0.18 + 0.5 * hash2(i, 10)), r = 14 + 26 * hash2(i, 11);
  for (let y = -r * 0.35; y < r * 1.3; y++) for (let x = -r; x < r; x++) {
    const top = y < 0 ? (x * x) / (r * r) + (y * y) / ((r * 0.35) ** 2) <= 1 : Math.abs(x) <= r * (1 - y / (r * 1.3));
    if (top) put(bx + x, by + y, [50, 40, 90], 0.55);
  }
}

const UCOL = {
  U1_MOSS_ROOT_FALLS: [[96, 82, 70], [56, 44, 40]], U2_OBSIDIAN_LAVA: [[40, 30, 46], [16, 10, 22]],
  U3_STEEL_VERNIER: [[90, 100, 118], [40, 46, 60]], U4_MARBLE_CRYSTAL: [[210, 204, 226], [120, 110, 150]],
  U4S_SANDSTONE_AQUEDUCT: [[196, 160, 110], [120, 90, 60]], U5_AIRSHIP_HULL: [[120, 74, 40], [60, 34, 20]],
  U6_SPIRE_ROCK: [[110, 96, 86], [52, 44, 44]], U7_COPPER_POD: [[200, 120, 70], [100, 50, 30]], U8_GYRO_ANCHOR: [[120, 112, 140], [60, 54, 76]],
};
const undersideDepth = (isl, x, y) => {
  const e = isl.edge.get(`${x},${y}`) || 0, n = hash2(x, y, 5);
  switch (isl.under) {
    case 'U1_MOSS_ROOT_FALLS': return 20 + Math.min(e, 8) * 34 + n * 16;
    case 'U2_OBSIDIAN_LAVA': return 24 + Math.min(e, 7) * 34 + (n > 0.62 ? 60 * n : 0);
    case 'U3_STEEL_VERNIER': return 14 + (e >= 2 ? 10 : 0);
    case 'U4_MARBLE_CRYSTAL': return 24 + Math.min(e, 7) * 26 + n * 8;
    case 'U4S_SANDSTONE_AQUEDUCT': return 20 + Math.min(e, 3) * 26;
    case 'U5_AIRSHIP_HULL': return 16 + Math.min(e, 5) * 16;
    case 'U6_SPIRE_ROCK': return 28 + Math.min(e, 6) * 58 + n * 20;
    case 'U7_COPPER_POD': return 12 + Math.min(e, 5) * 22;
    case 'U8_GYRO_ANCHOR': return 20 + Math.min(e, 6) * 24;
  }
  return 20;
};
const WALLH = { GLASS_CURTAIN_NEON: 30, AIRSHIP_WOOD_BRASS: 10, MARBLE_COLONNADE: 18, IRON_FENCE_HEDGE: 8, CAFE_STUCCO_AWNING: 12,
  COPPER_PORTHOLE: 22, OBSIDIAN_SAWTOOTH: 26, STEEL_FANS_PIPES: 28, TIMBER_GABLE: 24, COLOSSEUM_ARCADE: 20, SF_ARMOR_LED: 12, ARTDECO_GOLD: 26, FORTRESS_BATTLEMENT: 22 };
const WALLC = { GLASS_CURTAIN_NEON: [120, 220, 255], AIRSHIP_WOOD_BRASS: [200, 160, 80], MARBLE_COLONNADE: [236, 232, 245], IRON_FENCE_HEDGE: [50, 110, 50],
  CAFE_STUCCO_AWNING: [250, 236, 220], COPPER_PORTHOLE: [210, 130, 70], OBSIDIAN_SAWTOOTH: [40, 24, 40], STEEL_FANS_PIPES: [100, 110, 126], TIMBER_GABLE: [120, 76, 40],
  COLOSSEUM_ARCADE: [220, 190, 140], SF_ARMOR_LED: [170, 180, 196], ARTDECO_GOLD: [120, 20, 40], FORTRESS_BATTLEMENT: [128, 120, 146] };

// draw list: all tiles (islands, bridges, decor) sorted by depth
const draws = [];
for (const isl of ISLANDS) for (const [x, y] of isl.tiles) draws.push({ k: x + y, x, y, isl });
for (const b of BRIDGES) for (const [x, y] of b.tiles) draws.push({ k: x + y, x, y, br: b });
for (const d of DECOR) for (const [x, y] of d.tiles) draws.push({ k: x + y, x, y, de: d });

const LM = [];
const lm = (id, x, y, fn) => LM.push({ id, x, y, fn });
const vline = (x, y0, y1, c, w = 1, a = 1) => fillRect(x - (w >> 1), Math.min(y0, y1), w, Math.abs(y1 - y0), c, a);
const disc = (cx, cy, rx, ry, c, a = 1) => { for (let j = -ry; j <= ry; j++) { const w = rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))); fillRect(cx - w, cy + j, 2 * w + 1, 1, c, a); } };
const ringE = (cx, cy, rx, ry, c, a = 1, th = 1.2) => { for (let t = 0; t < 720; t++) { const an = t / 720 * Math.PI * 2; for (let k = 0; k < th; k += 0.6) put(cx + Math.cos(an) * (rx - k), cy + Math.sin(an) * (ry - k / 2), c, a); } };
const tri = (cx, by, w, h, c, a = 1) => { for (let j = 0; j < h; j++) { const ww = w * (j / h); fillRect(cx - ww / 2, by - h + j, ww + 1, 1, c, a); } };
const zOf = (id) => byId[id].z;
// z2 flagship masts + sails + outrigger propellers
for (const [y, h] of [[41, 70], [52, 58]]) lm('z2', 18, y, () => { const [cx, cy] = S(18.5, y + 0.5, zOf('z2')); vline(cx, cy, cy - h, [90, 56, 30], 2); fillRect(cx - 11, cy - h + 8, 22, h * 0.45, [244, 236, 214]); fillRect(cx - 11, cy - h + 8 + h * 0.45, 22, 2, [200, 60, 50]); fillRect(cx - 2, cy - h - 6, 5, 6, [200, 60, 50]); });
for (const [x, y] of [[10, 40], [25, 40], [10, 54], [25, 54]]) lm('z2', x, y, () => { const [cx, cy] = S(x + 0.5, y + 0.5, zOf('z2') - 10); fillRect(cx - 1, cy - 2, 3, 8, [120, 100, 70]); ringE(cx, cy - 6, 9, 3, [210, 200, 170], 0.9, 2); disc(cx, cy - 6, 2, 2, [200, 160, 80]); });
lm('z2', 18, 60, () => { const [cx, cy] = S(18.5, 62.5, zOf('z2')); fillRect(cx - 2, cy - 10, 5, 10, [220, 180, 70]); });
// z11 rocket + flame trench + tower
lm('z11', 94, 56, () => { const [cx, cy] = S(94, 56.5, zOf('z11')); fillRect(cx + 8, cy - 78, 4, 78, [90, 96, 110]); fillRect(cx - 4, cy - 70, 9, 66, [236, 240, 246]); fillRect(cx - 4, cy - 54, 9, 6, [30, 30, 36]); tri(cx, cy - 70, 9, 12, [220, 60, 60]); fillRect(cx - 7, cy - 12, 15, 8, [200, 206, 216]); disc(cx, cy + 10, 6, 3, [255, 160, 60], 0.7); });
// z3 crystal spire + halo
lm('z3', 15, 14, () => { const [cx, cy] = S(16, 15, zOf('z3')); tri(cx, cy - 6, 14, 46, [140, 250, 255]); tri(cx + 2, cy - 6, 6, 40, [230, 255, 255], 0.8); ringE(cx, cy - 64, 40, 12, [140, 250, 255], 0.75, 2.5); });
// z1 glass tower block + holo antenna + pad ring
lm('z1', 44, 12, () => { const [cx, cy] = S(45, 13, zOf('z1')); fillRect(cx - 14, cy - 50, 28, 46, [40, 70, 140]); for (let j = 0; j < 46; j += 6) fillRect(cx - 14, cy - 50 + j, 28, 1, [120, 220, 255]); for (let i = -14; i < 14; i += 7) fillRect(cx + i, cy - 50, 1, 46, [255, 80, 220]); vline(cx, cy - 50, cy - 86, [200, 200, 220]); disc(cx, cy - 88, 3, 3, [255, 80, 220]); });
lm('z1', 58, 12, () => { const [cx, cy] = S(58.5, 12.5, zOf('z1')); ringE(cx, cy, 20, 10, [120, 240, 255], 0.9, 2); });
// z8 smokestacks + giant fans
lm('z8', 64, 60, () => { const [cx, cy] = S(64.5, 60.5, zOf('z8')); for (const dx of [-6, 6]) { fillRect(cx + dx - 3, cy - 56, 7, 52, [70, 76, 90]); fillRect(cx + dx - 3, cy - 56, 7, 4, [240, 200, 40]); for (let k = 0; k < 5; k++) disc(cx + dx + k * 3, cy - 62 - k * 8, 5 + k, 3 + k / 2, [170, 170, 180], 0.35); } });
lm('z8', 70, 66, () => { const [cx, cy] = S(70.5, 65, zOf('z8')); for (const o of [0, 20]) { disc(cx + o + 6, cy - 16 + o / 2, 9, 9, [40, 44, 56]); ringE(cx + o + 6, cy - 16 + o / 2, 9, 9, [118, 185, 0], 1, 2); fillRect(cx + o + 6 - 7, cy - 16 + o / 2, 15, 1, [150, 160, 170]); fillRect(cx + o + 6, cy - 23 + o / 2, 1, 15, [150, 160, 170]); } });
// z9 windmill + lodge roof
lm('z9', 9, 71, () => { const [cx, cy] = S(9, 71, zOf('z9')); fillRect(cx - 3, cy - 40, 7, 38, [150, 110, 70]); tri(cx, cy - 40, 12, 8, [120, 60, 40]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { for (let k = 0; k < 18; k++) fillRect(cx + dx * k, cy - 38 + dy * k, 2, 2, [236, 226, 200]); } });
lm('z9', 12, 77, () => { const [cx, cy] = S(12.5, 77, zOf('z9')); fillRect(cx - 18, cy - 22, 36, 18, [130, 80, 44]); tri(cx, cy - 22, 44, 16, [90, 50, 36]); fillRect(cx - 4, cy - 14, 8, 6, [255, 200, 90]); });
// z7 volcano cone + lava + smoke
lm('z7', 76, 92, () => { const [cx, cy] = S(76.5, 92.5, zOf('z7')); tri(cx, cy - 2, 48, 40, [34, 22, 36]); tri(cx, cy - 30, 14, 10, [255, 120, 30]); for (let k = 0; k < 6; k++) disc(cx + k * 2, cy - 48 - k * 10, 7 + k * 2, 4 + k, [90, 70, 80], 0.4); });
// z12 dome ribs + screen on back arc + marquee
lm('z12', 72, 15, () => { const [cx, cy] = S(73, 15, zOf('z12')); fillRect(cx - 34, cy - 40, 68, 30, [30, 30, 50]); fillRect(cx - 31, cy - 37, 62, 24, [120, 200, 255]); fillRect(cx - 31, cy - 37, 62, 8, [255, 190, 120]); fillRect(cx - 36, cy - 48, 72, 7, [214, 170, 60]); ringE(cx, cy - 12, 44, 42, [255, 230, 180], 0.35, 1.5); });
// z5 giant parasol on the floating islet + steam cup sign
lm('z5', 75, 49, () => { const [cx, cy] = S(75.5, 49.5, 38); vline(cx, cy, cy - 30, [240, 240, 240], 2); disc(cx, cy - 32, 18, 6, [240, 120, 150]); disc(cx, cy - 33, 8, 3, [255, 236, 240]); });
lm('z5', 66, 37, () => { const [cx, cy] = S(66, 37, zOf('z5')); fillRect(cx - 10, cy - 26, 20, 14, [255, 246, 236]); fillRect(cx + 10, cy - 22, 4, 6, [255, 246, 236]); for (let k = 0; k < 3; k++) vline(cx - 5 + k * 5, cy - 30, cy - 40 - k * 2, [255, 255, 255], 1, 0.6); });
// z4 cooldown tree + waterfall off tier3
lm('z4', 35, 60, () => { const [cx, cy] = S(35.5, 60.5, 32); fillRect(cx - 3, cy - 24, 7, 24, [100, 70, 40]); disc(cx, cy - 34, 22, 14, [60, 140, 60]); disc(cx - 6, cy - 38, 12, 8, [110, 190, 90]); });
lm('z4', 47, 76, () => { const [cx, cy] = S(48, 77, 8); fillRect(cx - 2, cy, 5, 300, [150, 210, 255], 0.55); fillRect(cx - 1, cy, 2, 300, [230, 250, 255], 0.5); });
// lava falls from z7 edge
for (const [x, y] of [[82, 96], [79, 99], [84, 91]]) lm('z7', x, y, () => { const [cx, cy] = S(x + 1, y + 1, zOf('z7')); fillRect(cx - 2, cy, 4, 160 + 40 * hash2(x, y), [255, 110, 30], 0.75); fillRect(cx - 1, cy, 2, 120, [255, 220, 120], 0.6); });
// z10 banners + floating targets
for (const [x, y] of [[41, 92], [50, 84], [58, 93]]) lm('z10', x, y, () => { const [cx, cy] = S(x + 0.5, y + 0.5, zOf('z10')); vline(cx, cy, cy - 26, [120, 90, 60], 2); fillRect(cx + 1, cy - 26, 8, 10, [200, 40, 40]); });
// z6 hourglass
lm('z6', 96, 11, () => { const [cx, cy] = S(97, 12, zOf('z6')); tri(cx, cy - 18, 14, 12, [240, 220, 160]); fillRect(cx - 7, cy - 32, 15, 2, [200, 130, 70]); for (let j = 0; j < 12; j++) { const w = 14 * (1 - j / 12); fillRect(cx - w / 2, cy - 30 + j, w + 1, 1, [240, 220, 160], 0.9); } fillRect(cx - 7, cy - 18, 15, 2, [200, 130, 70]); });
// hub: gyro anchor rings under + beacon
lm('hub', 42, 42, () => { const [cx, cy] = S(42.5, 42.5, zOf('hub')); fillRect(cx - 2, cy - 44, 5, 40, [200, 190, 230]); disc(cx, cy - 46, 5, 5, [160, 255, 255]); });
lm('hub', 48, 48, () => { const [cx, cy] = S(42.5, 42.5, zOf('hub') - 150); ringE(cx, cy, 34, 12, [255, 210, 120], 0.8, 2.5); ringE(cx, cy, 24, 22, [255, 210, 120], 0.6, 2); disc(cx, cy, 6, 6, [160, 255, 255]); });
// z1 vernier engines glow
for (const [x, y] of [[40, 12], [48, 15], [44, 8]]) lm('z1', x, y, () => { const [cx, cy] = S(x + 0.5, y + 0.5, zOf('z1') - 34); disc(cx, cy, 5, 3, [70, 80, 100]); fillRect(cx - 2, cy + 3, 5, 12, [90, 210, 255], 0.8); });
for (const [x, y] of [[65, 70], [76, 69], [66, 62]]) lm('z8', x, y, () => { const [cx, cy] = S(x + 0.5, y + 0.5, zOf('z8') - 34); disc(cx, cy, 5, 3, [70, 80, 100]); fillRect(cx - 2, cy + 3, 5, 12, [90, 210, 255], 0.8); });
for (const L of LM) draws.push({ k: L.x + L.y + 0.75, x: L.x, y: L.y, lmf: L.fn });
draws.sort((a, b) => a.k - b.k || a.x - b.x);

const diamond = (cx, cy, c, a = 1) => {
  for (let j = -HH; j <= HH; j++) { const w = HW * (1 - Math.abs(j) / HH); fillRect(cx - w, cy + j, 2 * w + 1, 1, c, a); }
};
const column = (cx, cy, depthPx, cL, cR) => {
  fillRect(cx - HW, cy, HW, depthPx + HH, cL); fillRect(cx, cy, HW + 1, depthPx + HH, cR);
};
const own = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : owner[idx(x, y)]);
const t0 = 0;
for (const d of draws) {
  const { x, y } = d;
  if (d.isl) {
    const isl = d.isl, z = tierZ(isl, x, y);
    const [cx, cy] = S(x + 0.5, y + 0.5, z);
    const [cTop, cBot] = UCOL[isl.under];
    const dep = undersideDepth(isl, x, y) * ZS;
    // terrace drop faces
    column(cx, cy, dep, shade(cTop, 0.75), cTop);
    // gradient to dark at bottom (dither)
    for (let j = 0; j < dep; j++) { const t = j / Math.max(1, dep); if (t > 0.45) { fillRect(cx - HW, cy + HH + j, 2 * HW + 1, 1, cBot, (t - 0.45) * 1.4); } }
    // underside accents
    if (isl.under === 'U2_OBSIDIAN_LAVA' && hash2(x, y, 21) > 0.86) fillRect(cx - 1, cy + dep * 0.3, 2, dep * 0.7 + 30 * hash2(x, y, 4), [255, 120, 30]);
    if (isl.under === 'U1_MOSS_ROOT_FALLS' && hash2(x, y, 22) > 0.8) fillRect(cx, cy + HH, 1, dep + 10 * hash2(x, y, 8), [70, 120, 50]);
    if (isl.under === 'U4_MARBLE_CRYSTAL' && hash2(x, y, 23) > 0.8) fillRect(cx - 1, cy + dep, 3, 6 + 10 * hash2(x, y, 9), isl.id === 'z3' ? [120, 255, 255] : [255, 120, 220]);
    if (isl.under === 'U3_STEEL_VERNIER' && (isl.edge.get(`${x},${y}`) || 0) === 2 && (x + y) % 5 === 0) { fillRect(cx - 2, cy + dep + 4, 5, 5, [60, 70, 90]); fillRect(cx - 1, cy + dep + 9, 3, 6, [90, 200, 255]); }
    if (isl.under === 'U5_AIRSHIP_HULL' && (isl.edge.get(`${x},${y}`) || 0) === 1 && (x + y) % 3 === 0) fillRect(cx - 1, cy + HH + 3, 2, 2, [255, 220, 140]);
    // top
    const checker = (x + y) % 2 ? 1 : 0.92;
    let top = shade(isl.col, checker);
    if (isl.id === 'z10') { const r = Math.hypot(x + 0.5 - 22, y + 0.5 - 93); top = r < 4 ? [236, 206, 150] : shade([170, 150, 120], checker); }
    if (isl.id === 'z5' && Math.hypot(x + 0.5 - 64.2, y + 0.5 - 42.6) < 2.4) top = [255, 240, 200];
    diamond(cx, cy, top);
    // back walls (top-left edge faces -x, top-right edge faces -y)
    const wh = WALLH[isl.wall] * ZS, wc = WALLC[isl.wall];
    const backX = own(x - 1, y) !== isl, backY = own(x, y - 1) !== isl;
    const notch = isl.wall === 'FORTRESS_BATTLEMENT' || isl.wall === 'OBSIDIAN_SAWTOOTH' ? ((x + y) % 2 ? 0 : wh * 0.3) : 0;
    if (backX) for (let i = 0; i <= HW; i++) fillRect(cx - HW + i, cy - i * 0.5 - wh + notch, 1, wh - notch, shade(wc, 0.8));
    if (backY) for (let i = 0; i <= HW; i++) fillRect(cx + i, cy - HH + i * 0.5 - wh + notch, 1, wh - notch, wc);
    // front rail
    if (own(x + 1, y) !== isl) for (let i = 0; i <= HW; i++) put(cx + HW - i, cy + i * 0.5 - 2, shade(wc, 1.1));
    if (own(x, y + 1) !== isl) for (let i = 0; i <= HW; i++) put(cx - HW + i, cy + i * 0.5 - 2, shade(wc, 1.1));
    // terrace riser
    if (isl.tiers) { const zf = tierZ(isl, x + 1, y), zs = tierZ(isl, x, y + 1); if (own(x + 1, y) === isl && zf < z) fillRect(cx, cy, HW, (z - zf) * ZS, shade(isl.col, 0.6)); if (own(x, y + 1) === isl && zs < z) fillRect(cx - HW, cy, HW, (z - zs) * ZS, shade(isl.col, 0.5)); }
  } else if (d.br) {
    const b = d.br, A = byId[b.from], B = byId[b.to];
    const p0 = b.start, p1 = b.end;
    const span = Math.max(1, Math.abs(p1[0] - p0[0]) + Math.abs(p1[1] - p0[1]));
    const t = (Math.abs(x - p0[0]) + Math.abs(y - p0[1])) / span;
    let z = A.z + (B.z - A.z) * t;
    if (b.type === 'ROPE') z -= 14 * 4 * t * (1 - t);
    if (b.type === 'STONE_ARCH') z += 6 * 4 * t * (1 - t);
    const [cx, cy] = S(x + 0.5, y + 0.5, z);
    const c = { DOCK_GANGWAY: [200, 150, 70], ENERGY: [80, 240, 255], STONE_ARCH: [170, 160, 150], ROPE: [150, 100, 60], GANTRY: [120, 130, 145] }[b.type];
    if (b.type === 'STONE_ARCH') column(cx, cy, 6 * ZS + (x + y) % 4 === 0 ? 10 : 3, shade(c, 0.7), shade(c, 0.85));
    else column(cx, cy, 3 * ZS + 1, shade(c, 0.6), shade(c, 0.8));
    diamond(cx, cy, c, b.type === 'ENERGY' ? 0.75 : 1);
    if (b.type === 'ENERGY') diamond(cx, cy - 1, [200, 255, 255], 0.25);
  } else if (d.lmf) {
    d.lmf();
  } else if (d.de) {
    const [cx, cy] = S(x + 0.5, y + 0.5, d.de.z);
    column(cx, cy, 14 * ZS, shade(d.de.col, 0.5), shade(d.de.col, 0.7));
    diamond(cx, cy, d.de.col);
  }
}
// transit overlays
const line = (x0, y0, x1, y1, c, a = 1, dash = 0) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { if (dash && Math.floor(i / dash) % 2) continue; put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c, a); } };
for (const t of TRANSIT) {
  if (t.type === 'TELEPORT_BEAM' || t.type === 'CABLE_GONDOLA' || t.type === 'DRONE_LIFT') {
    const A = byId[t.a], B = byId[t.b];
    const [ax, ay] = S(t.aTile[0] + 0.5, t.aTile[1] + 0.5, A.z), [bx, by] = S(t.bTile[0] + 0.5, t.bTile[1] + 0.5, B.z);
    if (t.type === 'TELEPORT_BEAM') { fillRect(ax - 2, ay - 120, 5, 120, [120, 255, 255], 0.5); fillRect(bx - 2, by - 120, 5, 120, [255, 120, 80], 0.5); line(ax, ay - 120, bx, by - 120, [160, 255, 255], 0.6, 4); }
    if (t.type === 'CABLE_GONDOLA') { line(ax, ay - 30, bx, by - 30, [40, 40, 50], 1); const mx = (ax + bx) / 2, my = (ay + by) / 2 - 30; fillRect(mx - 4, my + 1, 9, 7, [230, 80, 80]); }
    if (t.type === 'DRONE_LIFT') line(ax, ay - 20, bx, by - 20, [255, 230, 120], 0.8, 2);
  } else if (t.type === 'SKY_SHUTTLE') {
    const pts = t.loop.map((id) => { const I = byId[id]; return S(I.cx, I.cy, I.z + 90); });
    for (let i = 0; i < pts.length; i++) { const [a, b] = [pts[i], pts[(i + 1) % pts.length]]; line(a[0], a[1], b[0], b[1], [255, 255, 255], 0.35, 3); }
  }
}
// labels (3x5 font)
const FONT = { '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001001001001', '8': '111101111101111', '9': '111101111001111', 'H': '101101111101101', 'Z': '111001010100111' };
const text = (s, x, y, sc, c) => { let ox = 0; for (const ch of s) { const g = FONT[ch]; if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') fillRect(x + ox + (i % 3) * sc, y + Math.floor(i / 3) * sc, sc, sc, c); ox += 4 * sc; } };
for (const isl of ISLANDS) {
  const [lx, ly] = S(isl.cx, isl.cy, isl.z + 70);
  const label = isl.id === 'hub' ? 'H' : String(isl.code);
  const w = label.length * 12 + 6;
  fillRect(lx - w / 2, ly - 3, w, 21, [12, 10, 24], 0.8);
  text(label, lx - w / 2 + 4, ly, 3, [255, 236, 140]);
}

// PNG encode
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (buf) => { let c = -1; for (const b of buf) c = crcT[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
const raw = Buffer.alloc((IW * 4 + 1) * IH);
for (let y = 0; y < IH; y++) { raw[y * (IW * 4 + 1)] = 0; Buffer.from(img.buffer, y * IW * 4, IW * 4).copy(raw, y * (IW * 4 + 1) + 1); }
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(IW, 0); ihdr.writeUInt32BE(IH, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(`${OUT}/archipelago_preview.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));

// ---------- report ----------
const rep = [];
rep.push('ERRORS:', ...(errors.length ? errors : ['none']));
rep.push('NOTES:', ...notes);
rep.push('ISLANDS:');
for (const i of ISLANDS) rep.push(`${i.id.padEnd(4)} area=${String(i.tiles.length).padStart(4)} bbox=${i.bbox.join(',').padEnd(14)} centroid=(${i.cx.toFixed(1)},${i.cy.toFixed(1)}) z=${i.z} key=${i.sortKey} maxEdge=${Math.max(...i.edge.values())}`);
rep.push('GAPS (<=8):', ...gaps.filter((g) => g[2] <= 8).map((g) => `${g[0]}-${g[1]}: ${g[2]}`));
rep.push('BRIDGES:');
for (const b of BRIDGES) rep.push(`${b.id} ${b.type.padEnd(13)} ${b.from}->${b.to} start=${b.start} end=${b.end} len=${b.len} w=${b.w} tiles=${b.tiles.length} dz=${byId[b.to].z - byId[b.from].z} slope=${b.slope.toFixed(2)}`);
for (const b of BRIDGES) { const xs=b.tiles.map(t=>t[0]), ys=b.tiles.map(t=>t[1]); const segs=[]; for(let i=0;i<b.pts.length-1;i++){ const [x0,y0]=b.pts[i],[x1,y1]=b.pts[i+1]; const own=b.tiles.filter(([x,y])=> x0===x1 ? (x>=x0&&x<x0+b.w&&y>=Math.min(y0,y1)&&y<=Math.max(y0,y1)) : (y>=y0&&y<y0+b.w&&x>=Math.min(x0,x1)&&x<=Math.max(x0,x1))); if(!own.length) continue; const ox=own.map(t=>t[0]), oy=own.map(t=>t[1]); segs.push(`x${Math.min(...ox)}-${Math.max(...ox)} y${Math.min(...oy)}-${Math.max(...oy)}`);} rep.push(`  ${b.id} void-span: ${segs.join(' | ')}`); }
rep.push(`total island tiles=${ISLANDS.reduce((s, i) => s + i.tiles.length, 0)} bridge tiles=${BRIDGES.reduce((s, b) => s + b.tiles.length, 0)} of ${W * H}`);
rep.push(`preview ${IW}x${IH}`);
fs.writeFileSync(`${OUT}/report.txt`, rep.join('\n') + '\n\nASCII (y step 2):\n' + ascii);
console.log(rep.join('\n'));
console.log(ascii);
if (errors.length) process.exitCode = 1;
