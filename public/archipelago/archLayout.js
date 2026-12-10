// FOUNDRY GOD — Archipelago M0 Contract: Layout & Pure Geometry Data (public/archipelago/archLayout.js)
// Exact single source of truth from Claude Opus 5.5 ARCHIPELAGO_WORLD_SPEC.md (§2, §3, §6, §7-D1, Appendix A).

export const GRID_W = 104;
export const GRID_H = 104;
export const TILE_W = 32;
export const TILE_H = 16;
export const ARCH_ZOOM_STEPS = [0.375, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 2.5, 3.0];

// Bit-identical deterministic hash (shared with tools/archipelago-layout-check.mjs)
export const hash2 = (x, y, s = 1337) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) ^ s;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const C = (t) => t + 0.5;
export const circle = (cx, cy, r) => (tx, ty) => (C(tx) - cx) ** 2 + (C(ty) - cy) ** 2 <= r * r;
export const rect = (x0, y0, x1, y1) => (tx, ty) => tx >= x0 && tx <= x1 && ty >= y0 && ty <= y1;
export const diamondL1 = (cx, cy, r) => (tx, ty) => Math.abs(C(tx) - cx) + Math.abs(C(ty) - cy) <= r;
export const hexagon = (cx, cy, r) => (tx, ty) => {
  const dx = Math.abs(C(tx) - cx), dy = Math.abs(C(ty) - cy);
  return dy <= r * 0.8660254 && 1.7320508 * dx + dy <= 1.7320508 * r;
};
export const polar = (cx, cy, rFn) => (tx, ty) => {
  const dx = C(tx) - cx, dy = C(ty) - cy;
  return Math.hypot(dx, dy) <= rFn(Math.atan2(dy, dx));
};
export const blob = (cx, cy, R, harm) => polar(cx, cy, (a) => R * (1 + harm.reduce((s, [k, amp, ph]) => s + amp * Math.sin(k * a + ph), 0)));
export const sector = (cx, cy, r, angDeg, halfDeg, rIn = 0) => (tx, ty) => {
  const dx = C(tx) - cx, dy = C(ty) - cy, d = Math.hypot(dx, dy);
  if (d > r || d < rIn) return false;
  let a = Math.atan2(dy, dx) * 180 / Math.PI - angDeg;
  a = ((a + 540) % 360) - 180;
  return Math.abs(a) <= halfDeg;
};
export const gear = (cx, cy, R, A, n, seed) => polar(cx, cy, (a) => {
  const u = ((a + Math.PI) / (2 * Math.PI)) * n;
  const k = Math.floor(u), f = u - k;
  const w = 0.38 + 0.24 * hash2(k, seed, 7);
  const amp = A * (0.55 + 0.45 * hash2(k, seed, 11));
  return R + (f < w ? amp : 0) + 0.6 * (hash2(k, seed, 3) - 0.5);
});
export const hull = (sx, sy, dx, dy, L, B, bowLen, sternR) => (tx, ty) => {
  const px = C(tx) - sx, py = C(ty) - sy;
  const u = px * dx + py * dy, v = -px * dy + py * dx;
  if (u < 0 || u > L) return false;
  let hw = B;
  if (u > L - bowLen) hw = B * Math.pow((L - u) / bowLen, 0.75);
  else if (u < sternR) hw = B * Math.sqrt(Math.max(0, 1 - ((sternR - u) / sternR) ** 2)) * 0.35 + B * 0.65;
  return Math.abs(v) <= hw;
};
export const union = (...fs) => (x, y) => fs.some((f) => f(x, y));
export const minus = (a, b) => (x, y) => a(x, y) && !b(x, y);

export const ISLAND_PALETTE = {
  hub: { key: '#968CAA', sub: '#3D384B', glow: '#A0FFFF' },
  z1:  { key: '#3C78F0', sub: '#0E1630', glow: '#22D3EE' },
  z2:  { key: '#B07040', sub: '#4D2F18', glow: '#FFE08A' },
  z3:  { key: '#46C4D2', sub: '#D8D2E4', glow: '#7DD3FC' },
  z4:  { key: '#60B050', sub: '#1F2421', glow: '#FDE68A' },
  z5:  { key: '#EC96AA', sub: '#F4EDE4', glow: '#FFD9A0' },
  z6:  { key: '#5AC8C8', sub: '#C77A45', glow: '#F0DCA0' },
  z7:  { key: '#C83C32', sub: '#1A1220', glow: '#FF6A1A' },
  z8:  { key: '#76B900', sub: '#4E5868', glow: '#76B900' },
  z9:  { key: '#966032', sub: '#4D2F18', glow: '#FFC85A' },
  z10: { key: '#E2C48A', sub: '#B91C1C', glow: '#FFFFFF' },
  z11: { key: '#96A0B4', sub: '#3E4556', glow: '#38BDF8' },
  z12: { key: '#D6AA3C', sub: '#14101C', glow: '#F0ABFC' }
};

export const BOB = {
  hub: { A: 1.0, T: 9.0 },
  z2:  { A: 4.0, T: 5.2 },
  z11: { A: 3.0, T: 6.0 },
  z6:  { A: 3.0, T: 4.5 },
  z9:  { A: 1.5, T: 10.0 },
  z7:  { A: 2.5, T: 8.5 }
};

export const ISLANDS = [
  {
    id: 'z3', code: 3, name: 'OPUS CORE', z: 56, mat: 'crystal_lab', phase: 'thinking',
    under: 'U4_MARBLE_CRYSTAL', underVariant: 'cyan', wall: 'MARBLE_COLONNADE', wallH: 34, railH: 8, col: [70, 196, 210],
    shape: union(circle(16, 15, 8.2), rect(14, 4, 17, 6), rect(14, 23, 17, 25), rect(5, 13, 7, 16), rect(24, 13, 26, 16))
  },
  {
    id: 'z1', code: 1, name: 'NEON DEV', z: 40, mat: 'wood_office', phase: 'coding',
    under: 'U3_STEEL_VERNIER', underVariant: 'neon', wall: 'GLASS_CURTAIN_NEON', wallH: 44, railH: 10, col: [60, 120, 240],
    shape: union(hexagon(45, 13, 8.6), rect(53, 11, 55, 14), circle(58.5, 12.5, 3.6))
  },
  {
    id: 'z12', code: 12, name: 'SHOHEI SCREEN', z: 36, mat: 'library_stone', phase: 'search',
    under: 'U4_MARBLE_CRYSTAL', underVariant: 'gold', wall: 'ARTDECO_GOLD', wallH: 44, railH: 8, col: [214, 170, 60],
    shape: sector(83, 26, 14.8, 225, 62, 0)
  },
  {
    id: 'z6', code: 6, name: 'TOKEN RESET POD', z: 52, mat: 'wc_tile', phase: 'thinking',
    under: 'U7_COPPER_POD', underVariant: 'copper', wall: 'COPPER_PORTHOLE', wallH: 26, railH: 8, col: [90, 200, 200],
    shape: union(circle(97, 9.5, 4.0), circle(97, 16.5, 4.4), rect(96, 11, 97, 14))
  },
  {
    id: 'z2', code: 2, name: 'COMMAND DECK', z: 64, mat: 'exec_parquet', phase: 'tool_call',
    under: 'U5_AIRSHIP_HULL', underVariant: 'wood', wall: 'AIRSHIP_WOOD_BRASS', wallH: 14, railH: 14, col: [176, 112, 64],
    shape: hull(18, 30, 0, 1, 33, 6.4, 11, 3)
  },
  {
    id: 'hub', code: 99, name: 'ZERO NEXUS', z: 24, mat: 'corridor', phase: 'thinking',
    under: 'U8_GYRO_ANCHOR', underVariant: 'fortress', wall: 'FORTRESS_BATTLEMENT', wallH: 30, railH: 8, col: [150, 140, 170],
    shape: union(rect(37, 37, 47, 47), diamondL1(37, 37, 3.6), diamondL1(48, 37, 3.6), diamondL1(37, 48, 3.6), diamondL1(48, 48, 3.6))
  },
  {
    id: 'z5', code: 5, name: 'MORNING CAFE', z: 28, mat: 'cafe_wood', phase: 'thinking',
    under: 'U1_MOSS_ROOT_FALLS', underVariant: 'cafe', wall: 'CAFE_STUCCO_AWNING', wallH: 20, railH: 8, col: [236, 150, 170],
    shape: minus(circle(70, 44, 9.8), circle(74.5, 48.5, 6.6))
  },
  {
    id: 'z11', code: 11, name: 'LAUNCH CARRIER', z: 36, mat: 'tarmac_pad', phase: 'ship_deploy',
    under: 'U5_AIRSHIP_HULL', underVariant: 'steel', wall: 'SF_ARMOR_LED', wallH: 16, railH: 8, col: [150, 160, 180],
    shape: minus(hull(94, 38, 0, 1, 32, 7.2, 9, 4), rect(92, 57, 95, 70))
  },
  {
    id: 'z9', code: 9, name: 'THREAD INN', z: 36, mat: 'tavern_plank', phase: 'thinking',
    under: 'U6_SPIRE_ROCK', underVariant: 'spire', wall: 'TIMBER_GABLE', wallH: 30, railH: 9, col: [150, 96, 50],
    shape: union(blob(12, 76, 6.4, [[2, 0.12, 0.4], [3, 0.1, 1.7], [5, 0.05, 0.3]]), rect(17, 71, 22, 74))
  },
  {
    id: 'z4', code: 4, name: 'COOLDOWN GARDEN', z: 32, mat: 'outdoor_grass', phase: 'thinking',
    under: 'U1_MOSS_ROOT_FALLS', underVariant: 'garden', wall: 'IRON_FENCE_HEDGE', wallH: 14, railH: 8, col: [96, 176, 80],
    shape: union(blob(35, 61, 6.0, [[2, 0.1, 0.2], [3, 0.08, 1.1]]), blob(38, 68, 6.6, [[2, 0.12, 2.2], [4, 0.06, 0.6]]), blob(44, 74, 5.2, [[3, 0.12, 0.9]])),
    tiers: [[circle(35, 61, 6.4), 32], [circle(38, 68, 7.0), 20], [() => true, 8]]
  },
  {
    id: 'z8', code: 8, name: 'RTX FORGE', z: 20, mat: 'factory_steel', phase: 'tool_call',
    under: 'U3_STEEL_VERNIER', underVariant: 'green', wall: 'STEEL_FANS_PIPES', wallH: 36, railH: 8, col: [118, 185, 0],
    shape: union(rect(63, 59, 69, 77), rect(70, 65, 81, 71))
  },
  {
    id: 'z10', code: 10, name: 'PRECISION ARENA', z: 12, mat: 'arena_sand', phase: 'debug_combat',
    under: 'U4S_SANDSTONE_AQUEDUCT', underVariant: 'sand', wall: 'COLOSSEUM_ARCADE', wallH: 38, railH: 10, col: [226, 196, 138],
    shape: union(
      minus(circle(50, 93, 9.3), circle(50, 93, 6.4)),
      circle(50, 93, 3.6),
      rect(49, 86, 50, 89), rect(49, 96, 50, 99), rect(43, 92, 46, 93), rect(53, 92, 56, 93)
    )
  },
  {
    id: 'z7', code: 7, name: 'BUG DUNGEON', z: -24, mat: 'dungeon_stone', phase: 'debug_combat',
    under: 'U2_OBSIDIAN_LAVA', underVariant: 'lava', wall: 'OBSIDIAN_SAWTOOTH', wallH: 28, railH: 10, col: [200, 60, 50],
    shape: gear(76, 92, 6.4, 3.6, 9, 77)
  }
];

export const DECOR = [
  { id: 'rune_a',      shape: circle(4.5, 27.5, 1.3),  z: 70,  col: [120, 220, 230], kind: 'rune' },
  { id: 'rune_b',      shape: circle(30.5, 3.5, 1.3),  z: 74,  col: [120, 220, 230], kind: 'rune' },
  { id: 'cafe_float',  shape: circle(75.5, 49.5, 2.2), z: 38,  col: [255, 236, 200], kind: 'parasol' },
  { id: 'debris_1',    shape: circle(56.5, 53.5, 1.0), z: 8,   col: [110, 100, 120], kind: 'rock' },
  { id: 'debris_2',    shape: circle(94.5, 92.5, 1.4), z: -50, col: [60, 30, 30],    kind: 'obsidian' },
  { id: 'debris_3',    shape: circle(4.5, 56.5, 1.0),  z: 50,  col: [110, 100, 120], kind: 'rock' },
  { id: 'ruin_stub_a', shape: rect(60, 92, 61, 93),    z: 6,   col: [150, 130, 110], kind: 'ruin' },
  { id: 'ruin_stub_b', shape: rect(64, 92, 65, 93),    z: -16, col: [80, 60, 60],    kind: 'ruin' }
];

export const BRIDGES = [
  { id: 'B1',  type: 'DOCK_GANGWAY', from: 'z2',  to: 'hub', pts: [[18, 41], [40, 41]],           w: 2 },
  { id: 'B2',  type: 'ENERGY',       from: 'hub', to: 'z1',  pts: [[42, 42], [42, 12]],           w: 2 },
  { id: 'B3',  type: 'STONE_ARCH',   from: 'z3',  to: 'z1',  pts: [[16, 13], [44, 13]],           w: 2 },
  { id: 'B4',  type: 'STONE_ARCH',   from: 'z1',  to: 'z12', pts: [[58, 12], [73, 12], [73, 20]], w: 2 },
  { id: 'B5',  type: 'ROPE',         from: 'hub', to: 'z5',  pts: [[42, 41], [70, 41]],           w: 1 },
  { id: 'B6',  type: 'ENERGY',       from: 'hub', to: 'z4',  pts: [[40, 42], [40, 62]],           w: 2 },
  { id: 'B7',  type: 'ROPE',         from: 'z9',  to: 'z4',  pts: [[20, 72], [38, 72]],           w: 1 },
  { id: 'B8',  type: 'STONE_ARCH',   from: 'z4',  to: 'z10', pts: [[45, 73], [45, 85]],           w: 2 },
  { id: 'B9',  type: 'GANTRY',       from: 'z5',  to: 'z8',  pts: [[65, 48], [65, 66]],           w: 2 },
  { id: 'B10', type: 'DOCK_GANGWAY', from: 'z8',  to: 'z11', pts: [[76, 66], [92, 66]],           w: 2 },
  { id: 'B11', type: 'STONE_ARCH',   from: 'z10', to: 'z7',  pts: [[50, 92], [76, 92]],           w: 2, conditional: 'errorFreeStreak' }
];

export const TRANSIT = [
  { id: 'T1', type: 'TELEPORT_BEAM', a: 'hub', b: 'z7',  aTile: [45, 45], bTile: [73, 89] },
  { id: 'T2', type: 'CABLE_GONDOLA', a: 'z12', b: 'z6',  aTile: [84, 12], bTile: [93, 14] },
  { id: 'S3', type: 'SKY_SHUTTLE',   loop: ['hub', 'z9', 'z10', 'z7', 'z11', 'z6', 'z3'] },
  { id: 'T4', type: 'DRONE_LIFT',    a: 'z3',  b: 'z2',  aTile: [12, 20], bTile: [16, 33] }
];

export const SHUTTLE_DOCKS = {
  hub: [36, 34], z9: [6, 77], z10: [46, 100], z7: [78, 98], z11: [99, 39], z6: [98, 6], z3: [14, 4]
};

// Verified interior prop & landmark anchors per island (Opus §3)
export const ANCHORS = {
  hub: {
    beacon: [42.5, 42.5], teleportRing: [45, 45], plaque: [39, 39], shuttleDock: [36.5, 34.5],
    props: [
      { prop: 'plaza_fountain', gx: 42.5, gy: 42.5, fw: 3, fd: 3 },
      { prop: 'park_bench',     gx: 39.5, gy: 39.5, fw: 2, fd: 1 },
      { prop: 'park_bench',     gx: 45.5, gy: 39.5, fw: 2, fd: 1 },
      { prop: 'plant',          gx: 38.5, gy: 45.5, fw: 1, fd: 1 },
      { prop: 'plant',          gx: 46.5, gy: 45.5, fw: 1, fd: 1 }
    ]
  },
  z1: {
    dronePort: [58.5, 12.5], antenna: [45, 6.5],
    props: [
      { prop: 'sig_neon_board', gx: 44.0, gy: 7.5,  fw: 2, fd: 1 },
      { prop: 'bookshelf',      gx: 41.0, gy: 7.5,  fw: 2, fd: 1 },
      { prop: 'server_rack',    gx: 48.5, gy: 8.5,  fw: 1, fd: 1 },
      { prop: 'server_rack',    gx: 50.5, gy: 10.0, fw: 1, fd: 1 },
      { prop: 'dev_desk',       gx: 41.5, gy: 11.5, fw: 2, fd: 1, accent: '#4F9EFF' },
      { prop: 'dev_desk',       gx: 45.5, gy: 11.5, fw: 2, fd: 1, accent: '#4F9EFF' },
      { prop: 'dev_desk',       gx: 41.5, gy: 15.5, fw: 2, fd: 1, accent: '#E07850' },
      { prop: 'dev_desk',       gx: 45.5, gy: 15.5, fw: 2, fd: 1, accent: '#10B981' },
      { prop: 'plant',          gx: 39.0, gy: 13.5, fw: 1, fd: 1 }
    ]
  },
  z2: {
    masts: [[18, 41], [18, 53]], figurehead: [18, 61], droneLift: [16.5, 33.5],
    props: [
      { prop: 'jensen_desk',        gx: 18.0, gy: 33.5, fw: 3, fd: 2 },
      { prop: 'rtx_display',        gx: 14.5, gy: 35.0, fw: 1, fd: 1 },
      { prop: 'rtx_display',        gx: 21.5, gy: 35.0, fw: 1, fd: 1 },
      { prop: 'marine_armor',       gx: 14.5, gy: 39.5, fw: 1, fd: 1 },
      { prop: 'marine_armor',       gx: 21.5, gy: 39.5, fw: 1, fd: 1 },
      { prop: 'sig_delegate_board', gx: 18.0, gy: 45.5, fw: 2, fd: 1 },
      { prop: 'chandelier',         gx: 15.0, gy: 49.0, fw: 1, fd: 1 },
      { prop: 'chandelier',         gx: 21.0, gy: 49.0, fw: 1, fd: 1 }
    ]
  },
  z3: {
    haloCenter: [16, 15], shuttleDock: [14.5, 4.5], droneLift: [12.5, 20.5],
    props: [
      { prop: 'crystal_core',   gx: 16.0, gy: 15.0, fw: 2, fd: 2 },
      { prop: 'sig_opus_stamp', gx: 16.0, gy: 11.2, fw: 1, fd: 1 },
      { prop: 'stone_pillar',   gx: 21.5, gy: 15.0, fw: 1, fd: 1 },
      { prop: 'stone_pillar',   gx: 10.5, gy: 15.0, fw: 1, fd: 1 },
      { prop: 'stone_pillar',   gx: 16.0, gy: 9.0,  fw: 1, fd: 1 },
      { prop: 'stone_pillar',   gx: 16.0, gy: 21.0, fw: 1, fd: 1 },
      { prop: 'ice_block',      gx: 19.5, gy: 11.5, fw: 1, fd: 1 },
      { prop: 'ice_block',      gx: 12.5, gy: 18.5, fw: 1, fd: 1 }
    ]
  },
  z4: {
    waterfallLip: [46.5, 77], leafPortal: [34.5, 72.5], greatTree: [35.5, 61.5],
    props: [
      { prop: 'smoking_booth', gx: 33.5, gy: 59.0, fw: 3, fd: 2 },
      { prop: 'sig_ctx_gauge', gx: 37.5, gy: 58.0, fw: 1, fd: 1 },
      { prop: 'garden_tree',   gx: 36.0, gy: 63.0, fw: 2, fd: 2 },
      { prop: 'garden_tree',   gx: 31.5, gy: 66.5, fw: 2, fd: 2 },
      { prop: 'garden_tree',   gx: 41.5, gy: 67.5, fw: 2, fd: 2 },
      { prop: 'park_bench',    gx: 34.5, gy: 68.5, fw: 2, fd: 1 },
      { prop: 'flower_hedge',  gx: 39.5, gy: 72.0, fw: 2, fd: 1 },
      { prop: 'flower_hedge',  gx: 44.0, gy: 74.5, fw: 2, fd: 1 },
      { prop: 'ashtray',       gx: 31.5, gy: 61.5, fw: 1, fd: 1 }
    ]
  },
  z5: {
    shuttleDock: [77.5, 39.5],
    props: [
      { prop: 'cafe_bar',         gx: 65.0, gy: 39.0, fw: 3, fd: 2 },
      { prop: 'sig_morning_menu', gx: 68.5, gy: 37.5, fw: 1, fd: 1 },
      { prop: 'arcade',           gx: 71.5, gy: 36.5, fw: 1, fd: 1 },
      { prop: 'arcade',           gx: 73.5, gy: 37.5, fw: 1, fd: 1 },
      { prop: 'arcade',           gx: 75.5, gy: 39.0, fw: 1, fd: 1 },
      { prop: 'sofa',             gx: 63.5, gy: 44.0, fw: 2, fd: 1 },
      { prop: 'pizza_table',      gx: 66.0, gy: 46.5, fw: 2, fd: 1 },
      { prop: 'plant',            gx: 62.5, gy: 41.5, fw: 1, fd: 1 }
    ]
  },
  z6: {
    hourglass: [96.8, 12.8], gondolaStation: [93.5, 14.5], shuttleDock: [98.5, 6.5],
    props: [
      { prop: 'sig_cooldown_sign', gx: 96.8, gy: 12.8, fw: 1, fd: 1 },
      { prop: 'wc_stall',          gx: 95.5, gy: 8.5,  fw: 1, fd: 1 },
      { prop: 'wc_stall',          gx: 98.5, gy: 9.5,  fw: 1, fd: 1 },
      { prop: 'sink_vanity',       gx: 95.5, gy: 16.5, fw: 1, fd: 1 },
      { prop: 'sink_vanity',       gx: 98.5, gy: 16.5, fw: 1, fd: 1 }
    ]
  },
  z7: {
    volcano: [76, 92], teleportRing: [73, 89], shuttleDock: [78.5, 98.5],
    props: [
      { prop: 'boss_dragon',    gx: 76.5, gy: 92.5, fw: 4, fd: 4 },
      { prop: 'sig_bug_bounty', gx: 79.5, gy: 88.5, fw: 2, fd: 1 },
      { prop: 'fire_brazier',   gx: 71.5, gy: 88.5, fw: 1, fd: 1 },
      { prop: 'fire_brazier',   gx: 80.5, gy: 94.5, fw: 1, fd: 1 },
      { prop: 'fire_brazier',   gx: 72.5, gy: 96.5, fw: 1, fd: 1 },
      { prop: 'slime',          gx: 73.5, gy: 91.5, fw: 1, fd: 1 },
      { prop: 'slime',          gx: 79.0, gy: 91.5, fw: 1, fd: 1 }
    ]
  },
  z8: {
    smokestacks: [[64.5, 60.5], [67.5, 60.5]],
    props: [
      { prop: 'giant_mecha',   gx: 66.5, gy: 64.5, fw: 4, fd: 3 },
      { prop: 'welder_arm',    gx: 64.5, gy: 68.5, fw: 1, fd: 1 },
      { prop: 'welder_arm',    gx: 68.5, gy: 68.5, fw: 1, fd: 1 },
      { prop: 'sig_spec_tags', gx: 64.5, gy: 72.5, fw: 1, fd: 1 },
      { prop: 'part_station',  gx: 73.5, gy: 67.5, fw: 2, fd: 1 },
      { prop: 'part_station',  gx: 77.5, gy: 67.5, fw: 2, fd: 1 },
      { prop: 'server_rack',   gx: 68.5, gy: 75.0, fw: 1, fd: 1 },
      { prop: 'crate',         gx: 65.5, gy: 75.5, fw: 1, fd: 1 }
    ]
  },
  z9: {
    windmill: [8.5, 70.5], shuttleDock: [6.5, 77.5],
    props: [
      { prop: 'fireplace',         gx: 10.5, gy: 72.0, fw: 2, fd: 2 },
      { prop: 'sig_thread_ledger', gx: 15.0, gy: 74.0, fw: 2, fd: 1 },
      { prop: 'inn_bed',           gx: 9.0,  gy: 76.5, fw: 1, fd: 2 },
      { prop: 'inn_bed',           gx: 12.0, gy: 77.5, fw: 1, fd: 2 },
      { prop: 'tavern_table',      gx: 14.5, gy: 77.5, fw: 2, fd: 1 },
      { prop: 'tavern_bar',        gx: 19.5, gy: 72.5, fw: 2, fd: 1 },
      { prop: 'ale_barrel',        gx: 8.5,  gy: 74.0, fw: 1, fd: 1 }
    ]
  },
  z10: {
    centerDisc: [50, 93], shuttleDock: [46.5, 100.5],
    props: [
      { prop: 'training_dummy', gx: 50.0, gy: 92.5, fw: 1, fd: 1 },
      { prop: 'archery_target', gx: 50.0, gy: 85.5, fw: 1, fd: 1 },
      { prop: 'archery_target', gx: 42.5, gy: 92.5, fw: 1, fd: 1 },
      { prop: 'archery_target', gx: 50.0, gy: 100.0, fw: 1, fd: 1 },
      { prop: 'sig_shoe_check', gx: 57.0, gy: 92.5, fw: 1, fd: 1 },
      { prop: 'weapon_rack',    gx: 44.5, gy: 87.5, fw: 2, fd: 1 },
      { prop: 'marine_armor',   gx: 55.5, gy: 87.5, fw: 1, fd: 1 }
    ]
  },
  z11: {
    rocket: [94.0, 54.5], shuttleDock: [99.5, 39.5],
    props: [
      { prop: 'space_rocket',         gx: 94.0, gy: 54.5, fw: 3, fd: 3 },
      { prop: 'sig_micro166_counter', gx: 97.5, gy: 53.5, fw: 1, fd: 1 },
      { prop: 'radar_dish',           gx: 90.5, gy: 43.5, fw: 2, fd: 2 },
      { prop: 'radar_dish',           gx: 97.5, gy: 43.5, fw: 2, fd: 2 },
      { prop: 'cybertruck',           gx: 90.0, gy: 61.5, fw: 3, fd: 2 },
      { prop: 'server_rack',          gx: 97.5, gy: 60.0, fw: 1, fd: 1 },
      { prop: 'crate',                gx: 97.5, gy: 64.0, fw: 1, fd: 1 }
    ]
  },
  z12: {
    gondolaStation: [84.5, 12.5], screenArc: [[69, 22], [73, 16], [79, 12]],
    props: [
      { prop: 'cinema_screen',      gx: 74.5, gy: 16.5, fw: 6, fd: 1 },
      { prop: 'sig_shohei_marquee', gx: 81.5, gy: 15.5, fw: 2, fd: 1 },
      { prop: 'velvet_seat',        gx: 74.0, gy: 21.5, fw: 1, fd: 1 },
      { prop: 'velvet_seat',        gx: 76.5, gy: 20.0, fw: 1, fd: 1 },
      { prop: 'velvet_seat',        gx: 79.0, gy: 18.5, fw: 1, fd: 1 },
      { prop: 'velvet_seat',        gx: 76.5, gy: 23.0, fw: 1, fd: 1 },
      { prop: 'velvet_seat',        gx: 79.0, gy: 21.5, fw: 1, fd: 1 },
      { prop: 'projector',          gx: 81.5, gy: 24.5, fw: 1, fd: 1 },
      { prop: 'bookshelf',          gx: 71.0, gy: 22.5, fw: 2, fd: 1 }
    ]
  }
};
