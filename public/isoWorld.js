// FOUNDRY GOD — 72x72 Native-Pixel 3D Architectural Citadel Engine (public/isoWorld.js)
// Implements Claude Opus Master Spec (§1-§6):
//  - Direct 1:1 device-pixel rendering with integer-snapped IsoCamera (ZOOM_STEPS, even hwPx, zero double-scaling!)
//  - Spacious 72x72 non-grid layout (Uint8Array roomMap + blockedMap, 3-tile corridors, central grand plaza w/ fountain, 6 staircases)
//  - 16x16 offscreen pixel-baked floor chunks + animated caustics/lava/conveyor overlays (isoTextures.js)
//  - Pure integer art-pixel baked 3D hero models + footprint diamond shadows + floor lightpools (isoSprites.js + isoProps.js)
//  - Interactive 200x200 corner minimap (isoMinimap.js) + 3D Flood + 3D Cameos + 5-Hour Endless Director + World Boss Raids!

import { BRAND_THEMES } from './sprites.js';
import { pickMicroScene } from './microScenes.js';
import { IsoChunkCache, getAnimatedFloorTile, getWallSprite } from './isoTextures.js';
import { drawFootprintShadow, drawPixelLightPool } from './isoSprites.js';
import { drawBakedProp, drawPropLightPool, drawBakedStairs } from './isoProps.js';
import { IsoMinimap } from './isoMinimap.js';
import { drawCitadelSkyBackdrop, drawAgentActivityIcon } from './isoAmbientAndPortals.js';
import { EndlessMarathonDirector } from './endlessDirector.js';
import { SteamCitadelFX } from './steamCitadelFX.js';
import { SECTION_IDENTITY, routeAgentToZone } from './sectionIdentity.js';
import { ARCH_ZOOM_STEPS, GRID_W as ARCH_W, GRID_H as ARCH_H } from './archipelago/archLayout.js';
import { buildMaps as buildArchMaps } from './archipelago/archMap.js';
import { ArchipelagoRenderer } from './archipelago/archRender.js';
import { ArchipelagoSim, pickIslandTile } from './archipelago/archNav.js';

export const GRID_W = 72;
export const GRID_H = 72;
const ZOOM_STEPS = ARCH_ZOOM_STEPS;

// ── OPUS §2.1 + SECTION_IDENTITY_SPEC: 12 SPACIOUS CONCEPT ZONES ON 72x72 MAP ──
export const ZONE_CATALOG = {
  1:  { name: SECTION_IDENTITY[1].name,  phase: 'coding',       count: 24, mat: 'wood_office',   floorZ: 48,  wall: 'HQ_STONE',   wallH: 24, x0: 1,  y0: 1,  x1: 16, y1: 15, cx: 8.5,  cy: 8.0  },
  2:  { name: SECTION_IDENTITY[2].name,  phase: 'tool_call',    count: 32, mat: 'exec_parquet',  floorZ: 48,  wall: 'HQ_STONE',   wallH: 28, x0: 20, y0: 0,  x1: 37, y1: 16, cx: 28.5, cy: 8.5  },
  3:  { name: SECTION_IDENTITY[3].name,  phase: 'thinking',     count: 52, mat: 'crystal_lab',   floorZ: 28,  wall: 'CRYSTAL',    wallH: 22, x0: 41, y0: 2,  x1: 54, y1: 15, cx: 47.5, cy: 8.5  },
  12: { name: SECTION_IDENTITY[12].name, phase: 'search',       count: 20, mat: 'library_stone', floorZ: 28,  wall: 'HQ_STONE',   wallH: 26, x0: 57, y0: 1,  x1: 71, y1: 17, cx: 64.0, cy: 9.0  },
  4:  { name: SECTION_IDENTITY[4].name,  phase: 'thinking',     count: 12, mat: 'outdoor_grass', floorZ: 0,   wall: null,         wallH: 0,  x0: 0,  y0: 21, x1: 16, y1: 37, cx: 8.0,  cy: 29.0 },
  5:  { name: SECTION_IDENTITY[5].name,  phase: 'thinking',     count: 10, mat: 'cafe_wood',     floorZ: 6,   wall: 'HQ_STONE',   wallH: 18, x0: 20, y0: 21, x1: 35, y1: 34, cx: 27.5, cy: 27.5 },
  6:  { name: SECTION_IDENTITY[6].name,  phase: 'thinking',     count: 6,  mat: 'wc_tile',       floorZ: 6,   wall: 'HQ_STONE',   wallH: 18, x0: 39, y0: 21, x1: 48, y1: 30, cx: 43.5, cy: 25.5 },
  7:  { name: SECTION_IDENTITY[7].name,  phase: 'debug_combat', count: 22, mat: 'dungeon_stone', floorZ: -28, wall: 'DUNGEON',    wallH: 30, x0: 51, y0: 21, x1: 71, y1: 40, cx: 61.0, cy: 30.5 },
  8:  { name: SECTION_IDENTITY[8].name,  phase: 'tool_call',    count: 18, mat: 'factory_steel', floorZ: 0,   wall: 'STEEL_BAY',  wallH: 26, x0: 1,  y0: 42, x1: 18, y1: 61, cx: 9.5,  cy: 51.5 },
  9:  { name: SECTION_IDENTITY[9].name,  phase: 'thinking',     count: 10, mat: 'tavern_plank',  floorZ: 16,  wall: 'TIMBER_INN', wallH: 22, x0: 22, y0: 43, x1: 37, y1: 57, cx: 29.5, cy: 50.0 },
  10: { name: SECTION_IDENTITY[10].name, phase: 'debug_combat', count: 12, mat: 'arena_sand',    floorZ: 0,   wall: null,         wallH: 0,  x0: 41, y0: 45, x1: 55, y1: 59, cx: 48.0, cy: 52.0 },
  11: { name: SECTION_IDENTITY[11].name, phase: 'ship_deploy',  count: 16, mat: 'tarmac_pad',    floorZ: 10,  wall: 'STEEL_BAY',  wallH: 10, x0: 58, y0: 45, x1: 71, y1: 71, cx: 64.5, cy: 58.0 },
  99: { name: '중앙 대광장·회랑',         phase: 'thinking',     count: 0,  mat: 'corridor',      floorZ: 6,   wall: null,         wallH: 0,  x0: 19, y0: 37, x1: 50, y1: 41, cx: 34.5, cy: 39.0 }
};

// Precomputed 72x72 roomMap (zones painted first, 3-tile corridors painted ONLY into empty 0 cells!)
const ROOM_MAP = new Uint8Array(GRID_W * GRID_H);
(function buildRoomMap() {
  for (const id of [1, 2, 3, 12, 4, 5, 6, 7, 8, 9, 10, 11]) {
    const z = ZONE_CATALOG[id];
    for (let y = z.y0; y <= z.y1; y++) {
      for (let x = z.x0; x <= z.x1; x++) ROOM_MAP[y * GRID_W + x] = id;
    }
  }
  const corridors = [
    [0, 17, 71, 19],   // North gallery (3-tile wide)
    [19, 37, 50, 41],  // Central Grand Plaza (w/ 3x3 fountain!)
    [17, 3, 19, 60],   // West vertical corridor
    [38, 3, 40, 58],   // Center vertical corridor
    [55, 3, 57, 44],   // East vertical corridor
    [19, 41, 21, 60],  // South-west link
    [38, 41, 40, 60],  // South-center link
    [51, 42, 57, 44]   // South-east launchpad bridge
  ];
  for (const [x0, y0, x1, y1] of corridors) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const idx = y * GRID_W + x;
        if (ROOM_MAP[idx] === 0) ROOM_MAP[idx] = 99;
      }
    }
  }
})();

function getRoomAt(gx, gy) {
  const ix = Math.round(gx), iy = Math.round(gy);
  if (ix < 0 || iy < 0 || ix >= GRID_W || iy >= GRID_H) return 0;
  return ROOM_MAP[iy * GRID_W + ix];
}

function getFloorZ(gx, gy) {
  const r = getRoomAt(gx, gy);
  return ZONE_CATALOG[r]?.floorZ ?? 0;
}

// ── SPACIOUS 72x72 ZONE PROP LAYOUTS (Opus §2.3: 2-tile clear walkways, wall props along north/west walls!) ──
const WORLD_PROPS = [
  // Central Grand Plaza (99): Iconic 3x3 Fountain + Park Benches
  { prop: 'plaza_fountain', gx: 34.5, gy: 39.0, fw: 3, fd: 3 },
  { prop: 'park_bench',     gx: 28.0, gy: 38.5, fw: 2, fd: 1 },
  { prop: 'park_bench',     gx: 41.0, gy: 38.5, fw: 2, fd: 1 },
  { prop: 'plant',          gx: 24.0, gy: 38.0, fw: 1, fd: 1 },
  { prop: 'plant',          gx: 45.0, gy: 38.0, fw: 1, fd: 1 },

  // Zone 1: 3F 클로드 사무실 (1-16 x 1-15, floorZ +48) — 8 Dual-Monitor Desks (4x2), Bookshelf Wall, Whiteboard, Servers!
  { prop: 'bookshelf',   gx: 3.5,  gy: 2.2, fw: 2, fd: 1 },
  { prop: 'bookshelf',   gx: 6.8,  gy: 2.2, fw: 2, fd: 1 },
  { prop: 'bookshelf',   gx: 10.1, gy: 2.2, fw: 2, fd: 1 },
  { prop: 'whiteboard',  gx: 13.8, gy: 2.2, fw: 2, fd: 1 },
  { prop: 'server_rack', gx: 15.2, gy: 5.0, fw: 1, fd: 1 },
  { prop: 'server_rack', gx: 15.2, gy: 8.0, fw: 1, fd: 1 },
  { prop: 'dev_desk',    gx: 4.0,  gy: 6.0, fw: 2, fd: 1, accent: '#E07850' },
  { prop: 'dev_desk',    gx: 7.5,  gy: 6.0, fw: 2, fd: 1, accent: '#E07850' },
  { prop: 'dev_desk',    gx: 11.0, gy: 6.0, fw: 2, fd: 1, accent: '#E07850' },
  { prop: 'dev_desk',    gx: 4.0,  gy: 10.5, fw: 2, fd: 1, accent: '#E07850' },
  { prop: 'dev_desk',    gx: 7.5,  gy: 10.5, fw: 2, fd: 1, accent: '#E07850' },
  { prop: 'dev_desk',    gx: 11.0, gy: 10.5, fw: 2, fd: 1, accent: '#E07850' },
  { prop: 'plant',       gx: 2.2,  gy: 13.8, fw: 1, fd: 1 },
  { prop: 'plant',       gx: 14.8, gy: 13.8, fw: 1, fd: 1 },

  // Zone 2: 2F CEO 젠슨·마린실 (20-37 x 0-16, floorZ +48) — Grand L-Desk, 2x RTX 5090 Glass Displays, Chandeliers, Marine Armor!
  { prop: 'jensen_desk',  gx: 28.5, gy: 6.5,  fw: 3, fd: 2 },
  { prop: 'rtx_display',  gx: 24.0, gy: 5.5,  fw: 1, fd: 1 },
  { prop: 'rtx_display',  gx: 33.0, gy: 5.5,  fw: 1, fd: 1 },
  { prop: 'chandelier',   gx: 23.0, gy: 10.5, fw: 1, fd: 1 },
  { prop: 'chandelier',   gx: 34.0, gy: 10.5, fw: 1, fd: 1 },
  { prop: 'marine_armor', gx: 35.5, gy: 3.0,  fw: 1, fd: 1 },
  { prop: 'marine_armor', gx: 35.5, gy: 7.0,  fw: 1, fd: 1 },
  { prop: 'server_rack',  gx: 21.5, gy: 2.0,  fw: 1, fd: 1 },
  { prop: 'server_rack',  gx: 23.5, gy: 2.0,  fw: 1, fd: 1 },
  { prop: 'whiteboard',   gx: 28.5, gy: 1.5,  fw: 2, fd: 1 },
  { prop: 'dev_desk',     gx: 24.5, gy: 13.5, fw: 2, fd: 1, accent: '#10B981' },
  { prop: 'dev_desk',     gx: 32.0, gy: 13.5, fw: 2, fd: 1, accent: '#10B981' },

  // Zone 3: 1F 3D 크리스탈 코어 (41-54 x 2-15, floorZ +28) — 6x6 Circular Caustic Pool, Floating Crystal Core, 4 Pillars!
  { prop: 'crystal_core', gx: 47.5, gy: 8.5,  fw: 2, fd: 2 },
  { prop: 'stone_pillar', gx: 43.2, gy: 4.2,  fw: 1, fd: 1 },
  { prop: 'stone_pillar', gx: 51.8, gy: 4.2,  fw: 1, fd: 1 },
  { prop: 'stone_pillar', gx: 43.2, gy: 12.8, fw: 1, fd: 1 },
  { prop: 'stone_pillar', gx: 51.8, gy: 12.8, fw: 1, fd: 1 },
  { prop: 'ice_block',    gx: 43.0, gy: 8.5,  fw: 1, fd: 1 },
  { prop: 'ice_block',    gx: 52.0, gy: 8.5,  fw: 1, fd: 1 },
  { prop: 'dev_desk',     gx: 47.5, gy: 14.0, fw: 2, fd: 1, accent: '#4F9EFF' },

  // Zone 12: 마법 도서관·극장 (57-71 x 1-17, floorZ +28) — 6-Tile Higgsfield Widescreen, 3x4 Velvet Seats, Bookshelf Gallery!
  { prop: 'cinema_screen', gx: 64.5, gy: 3.0,  fw: 6, fd: 1 },
  { prop: 'velvet_seat',   gx: 61.0, gy: 8.0,  fw: 1, fd: 1 },
  { prop: 'velvet_seat',   gx: 63.0, gy: 8.0,  fw: 1, fd: 1 },
  { prop: 'velvet_seat',   gx: 66.0, gy: 8.0,  fw: 1, fd: 1 },
  { prop: 'velvet_seat',   gx: 68.0, gy: 8.0,  fw: 1, fd: 1 },
  { prop: 'velvet_seat',   gx: 61.0, gy: 10.5, fw: 1, fd: 1 },
  { prop: 'velvet_seat',   gx: 63.0, gy: 10.5, fw: 1, fd: 1 },
  { prop: 'velvet_seat',   gx: 66.0, gy: 10.5, fw: 1, fd: 1 },
  { prop: 'velvet_seat',   gx: 68.0, gy: 10.5, fw: 1, fd: 1 },
  { prop: 'projector',     gx: 64.5, gy: 14.0, fw: 1, fd: 1 },
  { prop: 'bookshelf',     gx: 58.2, gy: 5.5,  fw: 2, fd: 1 },
  { prop: 'bookshelf',     gx: 58.2, gy: 10.0, fw: 2, fd: 1 },
  { prop: 'bookshelf',     gx: 58.2, gy: 14.5, fw: 2, fd: 1 },
  { prop: 'treasure_chest',gx: 69.5, gy: 15.0, fw: 1, fd: 1 },

  // Zone 4: 야외 정원·흡연장 (0-16 x 21-37, floorZ 0) — Glass Smoking Booth, 6 Lush Pixel Trees, Flower Hedges, Benches!
  { prop: 'smoking_booth', gx: 7.5,  gy: 29.0, fw: 3, fd: 2 },
  { prop: 'garden_tree',   gx: 2.0,  gy: 23.0, fw: 2, fd: 2 },
  { prop: 'garden_tree',   gx: 14.0, gy: 23.0, fw: 2, fd: 2 },
  { prop: 'garden_tree',   gx: 2.0,  gy: 31.0, fw: 2, fd: 2 },
  { prop: 'garden_tree',   gx: 2.5,  gy: 35.5, fw: 2, fd: 2 },
  { prop: 'garden_tree',   gx: 14.5, gy: 34.5, fw: 2, fd: 2 },
  { prop: 'flower_hedge',  gx: 5.0,  gy: 22.0, fw: 2, fd: 1 },
  { prop: 'flower_hedge',  gx: 11.0, gy: 22.0, fw: 2, fd: 1 },
  { prop: 'flower_hedge',  gx: 5.5,  gy: 36.2, fw: 2, fd: 1 },
  { prop: 'flower_hedge',  gx: 11.0, gy: 36.2, fw: 2, fd: 1 },
  { prop: 'park_bench',    gx: 12.5, gy: 26.5, fw: 2, fd: 1 },
  { prop: 'ashtray',       gx: 4.5,  gy: 30.5, fw: 1, fd: 1 },
  { prop: 'ashtray',       gx: 11.0, gy: 31.0, fw: 1, fd: 1 },

  // Zone 5: 사내 카페·오락실 (20-35 x 21-34, floorZ +6) — West Espresso Bar, East 5 Arcades, Center Pizza Lounge!
  { prop: 'cafe_bar',    gx: 23.5, gy: 23.5, fw: 4, fd: 1 },
  { prop: 'arcade',      gx: 30.0, gy: 22.5, fw: 1, fd: 1 },
  { prop: 'arcade',      gx: 32.0, gy: 22.5, fw: 1, fd: 1 },
  { prop: 'arcade',      gx: 34.0, gy: 22.5, fw: 1, fd: 1 },
  { prop: 'arcade',      gx: 34.0, gy: 25.5, fw: 1, fd: 1 },
  { prop: 'arcade',      gx: 34.0, gy: 28.5, fw: 1, fd: 1 },
  { prop: 'sofa',        gx: 24.0, gy: 30.0, fw: 2, fd: 1 },
  { prop: 'pizza_table', gx: 27.5, gy: 30.0, fw: 2, fd: 1 },
  { prop: 'sofa',        gx: 31.0, gy: 30.0, fw: 2, fd: 1 },
  { prop: 'plant',       gx: 21.0, gy: 32.5, fw: 1, fd: 1 },

  // Zone 6: 화장실 WC (39-48 x 21-30, floorZ +6) — 4 Stalls, 3 Mirror Vanity Sinks
  { prop: 'wc_stall',    gx: 40.5, gy: 22.2, fw: 1, fd: 1 },
  { prop: 'wc_stall',    gx: 42.5, gy: 22.2, fw: 1, fd: 1 },
  { prop: 'wc_stall',    gx: 44.5, gy: 22.2, fw: 1, fd: 1 },
  { prop: 'wc_stall',    gx: 46.5, gy: 22.2, fw: 1, fd: 1 },
  { prop: 'sink_vanity', gx: 41.0, gy: 28.5, fw: 1, fd: 1 },
  { prop: 'sink_vanity', gx: 43.8, gy: 28.5, fw: 1, fd: 1 },
  { prop: 'sink_vanity', gx: 46.5, gy: 28.5, fw: 1, fd: 1 },

  // Zone 7: 몬스터 던전·보스방 (51-71 x 21-40, floorZ -28) — 4x4 Boss Dragon Altar, 6 Fire Braziers, Slimes, Chests!
  { prop: 'boss_dragon',    gx: 61.0, gy: 30.5, fw: 4, fd: 4 },
  { prop: 'fire_brazier',   gx: 53.0, gy: 23.0, fw: 1, fd: 1 },
  { prop: 'fire_brazier',   gx: 69.0, gy: 23.0, fw: 1, fd: 1 },
  { prop: 'fire_brazier',   gx: 53.0, gy: 31.0, fw: 1, fd: 1 },
  { prop: 'fire_brazier',   gx: 69.0, gy: 31.0, fw: 1, fd: 1 },
  { prop: 'fire_brazier',   gx: 53.0, gy: 38.5, fw: 1, fd: 1 },
  { prop: 'fire_brazier',   gx: 69.0, gy: 38.5, fw: 1, fd: 1 },
  { prop: 'slime',          gx: 56.5, gy: 35.0, fw: 1, fd: 1 },
  { prop: 'slime',          gx: 64.5, gy: 36.0, fw: 1, fd: 1 },
  { prop: 'slime',          gx: 59.0, gy: 38.0, fw: 1, fd: 1 },
  { prop: 'treasure_chest', gx: 68.5, gy: 26.5, fw: 1, fd: 1 },
  { prop: 'treasure_chest', gx: 68.5, gy: 35.5, fw: 1, fd: 1 },

  // Zone 8: 메카 로봇 조립공장 (1-18 x 42-61, floorZ 0) — 5x4 Gantry + Giant RTX Mecha, 2 Welder Arms, 4 Part Stations!
  { prop: 'giant_mecha',  gx: 10.5, gy: 50.5, fw: 5, fd: 4 },
  { prop: 'welder_arm',   gx: 6.5,  gy: 50.0, fw: 2, fd: 1 },
  { prop: 'welder_arm',   gx: 14.8, gy: 50.5, fw: 2, fd: 1 },
  { prop: 'part_station', gx: 6.5,  gy: 45.5, fw: 2, fd: 1 }, // HEAD
  { prop: 'part_station', gx: 14.5, gy: 45.5, fw: 2, fd: 1 }, // ARM
  { prop: 'part_station', gx: 6.5,  gy: 55.5, fw: 2, fd: 1 }, // LEG
  { prop: 'part_station', gx: 14.5, gy: 55.5, fw: 2, fd: 1 }, // CORE
  { prop: 'crate',        gx: 3.0,  gy: 44.5, fw: 1, fd: 1 },
  { prop: 'crate',        gx: 3.0,  gy: 59.0, fw: 1, fd: 1 },
  { prop: 'crate',        gx: 16.5, gy: 59.0, fw: 1, fd: 1 },
  { prop: 'server_rack',  gx: 16.5, gy: 44.5, fw: 1, fd: 1 },

  // Zone 9: 모험가 여관·주점 (22-37 x 43-57, floorZ +16) — Hearth Fireplace, 4 Quilt Beds, Tavern Bar, 3 Dining Tables!
  { prop: 'fireplace',    gx: 24.5, gy: 44.5, fw: 2, fd: 1 },
  { prop: 'inn_bed',      gx: 28.5, gy: 45.0, fw: 1, fd: 2 },
  { prop: 'inn_bed',      gx: 31.0, gy: 45.0, fw: 1, fd: 2 },
  { prop: 'inn_bed',      gx: 33.5, gy: 45.0, fw: 1, fd: 2 },
  { prop: 'inn_bed',      gx: 35.8, gy: 45.0, fw: 1, fd: 2 },
  { prop: 'tavern_table', gx: 25.5, gy: 50.5, fw: 2, fd: 1 },
  { prop: 'tavern_table', gx: 30.0, gy: 50.5, fw: 2, fd: 1 },
  { prop: 'tavern_table', gx: 34.5, gy: 50.5, fw: 2, fd: 1 },
  { prop: 'tavern_bar',   gx: 29.5, gy: 55.0, fw: 3, fd: 1 },
  { prop: 'ale_barrel',   gx: 24.0, gy: 54.5, fw: 1, fd: 1 },
  { prop: 'ale_barrel',   gx: 25.5, gy: 55.8, fw: 1, fd: 1 },
  { prop: 'ale_barrel',   gx: 35.2, gy: 54.8, fw: 1, fd: 1 },

  // Zone 10: 용사 훈련장 (41-55 x 45-59, floorZ 0) — 9x9 Circular Sand Arena, 3 Archery Targets, 4 Straw Dummies, Fence!
  { prop: 'archery_target', gx: 52.5, gy: 48.0, fw: 1, fd: 1 },
  { prop: 'archery_target', gx: 52.5, gy: 52.0, fw: 1, fd: 1 },
  { prop: 'archery_target', gx: 52.5, gy: 56.0, fw: 1, fd: 1 },
  { prop: 'training_dummy', gx: 45.0, gy: 49.0, fw: 1, fd: 1 },
  { prop: 'training_dummy', gx: 49.0, gy: 49.0, fw: 1, fd: 1 },
  { prop: 'training_dummy', gx: 45.0, gy: 54.5, fw: 1, fd: 1 },
  { prop: 'training_dummy', gx: 49.0, gy: 54.5, fw: 1, fd: 1 },
  { prop: 'weapon_rack',    gx: 42.5, gy: 56.5, fw: 2, fd: 1 },
  { prop: 'marine_armor',   gx: 42.5, gy: 46.8, fw: 1, fd: 1 },
  { prop: 'wood_fence',     gx: 42.0, gy: 45.5, fw: 1, fd: 1 },
  { prop: 'wood_fence',     gx: 46.0, gy: 45.5, fw: 1, fd: 1 },
  { prop: 'wood_fence',     gx: 50.0, gy: 45.5, fw: 1, fd: 1 },
  { prop: 'wood_fence',     gx: 54.0, gy: 45.5, fw: 1, fd: 1 },

  // Zone 11: 우주·깃허브 발사대 (58-71 x 45-71, floorZ +10) — Rocket + Launch Tower, Runway 11, Cybertruck Garage, Twin Radars!
  { prop: 'space_rocket', gx: 64.5, gy: 51.0, fw: 3, fd: 3 },
  { prop: 'radar_dish',   gx: 60.0, gy: 47.0, fw: 2, fd: 2 },
  { prop: 'radar_dish',   gx: 69.5, gy: 47.5, fw: 2, fd: 2 },
  { prop: 'cybertruck',   gx: 61.5, gy: 61.5, fw: 3, fd: 2 },
  { prop: 'server_rack',  gx: 69.5, gy: 58.0, fw: 1, fd: 1 },
  { prop: 'crate',        gx: 69.0, gy: 63.0, fw: 1, fd: 1 },

  // ── 12 SIGNATURE IDENTITY PROPS (Opus SECTION_IDENTITY_SPEC §1, 1 per zone!) ──
  { prop: 'sig_neon_board',       gx: 13.8, gy: 3.6,  fw: 2, fd: 1 }, // z1 NEON DEV
  { prop: 'sig_delegate_board',   gx: 31.8, gy: 2.0,  fw: 2, fd: 1 }, // z2 COMMAND DECK
  { prop: 'sig_opus_stamp',       gx: 51.5, gy: 11.2, fw: 1, fd: 1 }, // z3 OPUS CORE
  { prop: 'sig_ctx_gauge',        gx: 12.2, gy: 28.8, fw: 1, fd: 1 }, // z4 COOLDOWN GARDEN
  { prop: 'sig_morning_menu',     gx: 26.8, gy: 24.5, fw: 1, fd: 1 }, // z5 MORNING CAFE
  { prop: 'sig_cooldown_sign',    gx: 40.8, gy: 28.5, fw: 1, fd: 1 }, // z6 TOKEN RESET
  { prop: 'sig_bug_bounty',       gx: 54.5, gy: 25.0, fw: 2, fd: 1 }, // z7 BUG DUNGEON
  { prop: 'sig_spec_tags',        gx: 15.2, gy: 45.5, fw: 1, fd: 1 }, // z8 RTX FORGE
  { prop: 'sig_thread_ledger',    gx: 24.5, gy: 46.0, fw: 2, fd: 1 }, // z9 THREAD INN
  { prop: 'sig_shoe_check',       gx: 43.5, gy: 48.0, fw: 1, fd: 1 }, // z10 PRECISION ARENA
  { prop: 'sig_micro166_counter', gx: 68.2, gy: 51.5, fw: 1, fd: 1 }, // z11 3D LAUNCHPAD
  { prop: 'sig_shohei_marquee',   gx: 68.5, gy: 6.2,  fw: 2, fd: 1 }  // z12 SHOHEI SCREEN
];

// 6 Multi-Material Connecting Staircases (Opus §2.2)
const STAIRCASES = [
  { gx: 9.0,  gy: 16.5, steps: 6, style: 'stone'   }, // 3F Office -> Gallery
  { gx: 28.0, gy: 17.0, steps: 6, style: 'marble'  }, // 2F CEO Hall -> Gallery
  { gx: 47.0, gy: 16.5, steps: 4, style: 'crystal' }, // 1F Crystal Core -> Gallery
  { gx: 63.0, gy: 18.0, steps: 4, style: 'crystal' }, // Library/Cinema -> Gallery
  { gx: 61.0, gy: 20.5, steps: 6, style: 'stone'   }, // Gallery -> Sunken Dungeon
  { gx: 29.0, gy: 42.0, steps: 3, style: 'wood'    }  // Plaza -> Elevated Tavern
];

// 4 Interactive 3D Dimension Portals (updated for 72x72 landmark positions!)
const PORTALS_72 = [
  { id: 'space',   gx: 64.5, gy: 55.5, world: 'space',        label: '우주·깃허브 발사', icon: '🚀', col: '#60A5FA' },
  { id: 'cinema',  gx: 64.5, gy: 6.0,  world: 'higgs_cinema', label: '시네마 극장',      icon: '🎬', col: '#F472B6' },
  { id: 'core3d',  gx: 47.5, gy: 11.5, world: 'skill_3d',     label: '3D 스킬·1인칭',    icon: '🧊', col: '#38BDF8' },
  { id: 'tesla',   gx: 61.5, gy: 64.5, world: 'tesla',        label: '테슬라 출격',      icon: '🚗', col: '#76B900' }
];

// Factory Part Assembly Stations (Opus §2.1 & P1)
const FACTORY_STATIONS = [
  { id: 'HEAD', label: '헤드·바이저 조립', gx: 6.5,  gy: 47.5 },
  { id: 'ARM',  label: '어깨·팔 캐논 용접', gx: 14.5, gy: 47.5 },
  { id: 'LEG',  label: '아머 다리 조립',   gx: 6.5,  gy: 53.5 },
  { id: 'CORE', label: 'RTX 코어 장착',    gx: 14.5, gy: 53.5 }
];

// Blocked map so agents NEVER walk into solid props!
const BLOCKED_MAP = new Uint8Array(GRID_W * GRID_H);
for (const pr of WORLD_PROPS) {
  const x0 = Math.floor(pr.gx - pr.fw * 0.5), x1 = Math.ceil(pr.gx + pr.fw * 0.5);
  const y0 = Math.floor(pr.gy - pr.fd * 0.5), y1 = Math.ceil(pr.gy + pr.fd * 0.5);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (x >= 0 && y >= 0 && x < GRID_W && y < GRID_H) BLOCKED_MAP[y * GRID_W + x] = 1;
    }
  }
}

// ── INTEGER-SNAPPED ISO CAMERA (Opus §1.3 + Archipelago 104x104 support!) ──
class IsoCamera {
  constructor(gridW = GRID_W, gridH = GRID_H, startGX = 34.5, startGY = 32.0, startZoomIdx = 4) {
    this.gridW = gridW;
    this.gridH = gridH;
    this.camGX = startGX;
    this.camGY = startGY;
    this.zoomIdx = startZoomIdx;
    this.zoomLevel = ZOOM_STEPS[this.zoomIdx];
    this.targetZoom = this.zoomLevel;
    this.velGX = 0;
    this.velGY = 0;
    this.fly = null; // { sx, sy, sz, tx, ty, tz, t, dur }
    this.overrideFn = null;
    this.cw = 1280;
    this.ch = 720;
    this.dpr = 1;
    this.hwPx = 16;
    this.hhPx = 8;
    this.zoom = 1.0;
    this.originX = 640;
    this.originY = 360;
  }

  setOverride(fn) {
    this.overrideFn = typeof fn === 'function' ? fn : null;
  }

  syncViewport(cw, ch, dpr = 1) {
    this.cw = cw; this.ch = ch; this.dpr = dpr;
    this.hwPx = Math.max(4, Math.round(16 * this.zoomLevel * dpr / 2) * 2); // ALWAYS even integer!
    this.hhPx = this.hwPx / 2;                                              // Exact 2:1!
    this.zoom = this.hwPx / 16;
    this.originX = Math.round(cw * 0.5 - (this.camGX - this.camGY) * this.hwPx);
    this.originY = Math.round(ch * 0.5 - (this.camGX + this.camGY) * this.hhPx);
  }

  isoToScreen(gx, gy, gz = 0) {
    return {
      x: Math.round(this.originX + (gx - gy) * this.hwPx),
      y: Math.round(this.originY + (gx + gy) * this.hhPx - Math.round(gz * this.zoom))
    };
  }

  screenToIso(sx, sy) {
    const dx = (sx - this.originX) / this.hwPx;
    const dy = (sy - this.originY) / this.hhPx;
    return { gx: (dx + dy) * 0.5, gy: (dy - dx) * 0.5 };
  }

  clamp() {
    this.camGX = Math.max(-8, Math.min(this.gridW + 8, this.camGX));
    this.camGY = Math.max(-8, Math.min(this.gridH + 8, this.camGY));
  }

  jumpTo(gx, gy) {
    this.fly = null;
    this.velGX = 0; this.velGY = 0;
    this.camGX = gx; this.camGY = gy;
    this.clamp();
  }

  // Smooth 650ms easeInOutCubic camera glide (Opus §1.3 & §5!)
  flyTo(tx, ty, targetZoom = 1.5, dur = 0.65) {
    this.velGX = 0; this.velGY = 0;
    const closestIdx = ZOOM_STEPS.reduce((best, val, i) => Math.abs(val - targetZoom) < Math.abs(ZOOM_STEPS[best] - targetZoom) ? i : best, 3);
    this.zoomIdx = closestIdx;
    this.targetZoom = ZOOM_STEPS[closestIdx];
    this.fly = { sx: this.camGX, sy: this.camGY, sz: this.zoomLevel, tx, ty, tz: this.targetZoom, t: 0, dur };
  }

  focusZone(id, zm) {
    if (!zm) return;
    this.flyTo(zm.cx, zm.cy, 1.5, 0.65);
  }

  panByDevicePx(dxPx, dyPx) {
    this.fly = null;
    const dGX = (-dxPx / this.hwPx - dyPx / this.hhPx) * 0.5;
    const dGY = (dxPx / this.hwPx - dyPx / this.hhPx) * 0.5;
    this.camGX += dGX;
    this.camGY += dGY;
    this.velGX = dGX * 0.75;
    this.velGY = dGY * 0.75;
    this.clamp();
  }

  // Cursor-anchored discrete wheel zoom (Opus §1.3!)
  stepZoom(dir, cursorX, cursorY, cw, ch, dpr) {
    this.fly = null;
    this.syncViewport(cw, ch, dpr);
    const before = this.screenToIso(cursorX, cursorY);
    this.zoomIdx = Math.max(0, Math.min(ZOOM_STEPS.length - 1, this.zoomIdx + (dir > 0 ? 1 : -1)));
    this.zoomLevel = ZOOM_STEPS[this.zoomIdx];
    this.targetZoom = this.zoomLevel;
    this.syncViewport(cw, ch, dpr);
    const after = this.screenToIso(cursorX, cursorY);
    this.camGX += (before.gx - after.gx);
    this.camGY += (before.gy - after.gy);
    this.clamp();
  }

  update(dt, tSec = 0) {
    if (this.overrideFn) {
      const ov = this.overrideFn(tSec);
      if (ov) {
        this.camGX = ov.gx;
        this.camGY = ov.gy;
        if (Number.isFinite(ov.zoom)) this.zoomLevel = ov.zoom;
        return;
      }
    }
    if (this.fly) {
      this.fly.t += dt;
      const u = Math.min(1, this.fly.t / this.fly.dur);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      this.camGX = this.fly.sx + (this.fly.tx - this.fly.sx) * ease;
      this.camGY = this.fly.sy + (this.fly.ty - this.fly.sy) * ease;
      this.zoomLevel = this.fly.sz + (this.fly.tz - this.fly.sz) * ease;
      if (u >= 1) {
        this.zoomLevel = this.fly.tz;
        this.fly = null;
      }
      this.clamp();
      return;
    }
    if (Math.abs(this.velGX) > 0.005 || Math.abs(this.velGY) > 0.005) {
      this.camGX += this.velGX;
      this.camGY += this.velGY;
      this.velGX *= 0.88;
      this.velGY *= 0.88;
      this.clamp();
    }
  }
}

const ISO_QUIPS = {
  overloaded: ['주인이 말도 안 되는 걸 시킨다.. 하.. 😮‍💨', '컨텍스트 90% 돌파... 살려줘 🥵', '아 버겁다... 흡연장 가야지 🚬'],
  heavy:      ['오 꽤 빡센데... 풀집중 모드! 🔥', '야근 확정이다 땀 뻘뻘 💦', '서브에이전트야 빨리 도와줘!! 🤝'],
  easy:       ['에이 이건 1초 컷이지~ 😎', '껌이네 껌! 눈 감고도 짠다 ✨', '이 정도는 너무 쉬운데요? 😏'],
  error:      ['아 또 터졌다!! 던전 보스 잡으러 가자 ⚔️', '버그 잡으러 던전 투입! 🔥'],
  smoking:    ['주인이 무리수 시켜서 한 대... 🚬💨', '빌드 터졌다 휴... 한 모금 💨', '유리 흡연부스 최고다... 🚬'],
  restroom:   ['토큰 많이 마셔서 급해! 🚻', '화장실에서 잠시 도피 중... 🏃'],
  lounge:     ['사내 카페 라떼 + 피자 개꿀 ☕🍕', '오락실 한 판만 하고 간다! 🕹️'],
  dungeon:    ['보스 드래곤 잡는 중!! ⚔️', '가우스 소총 화력 지원!! 🔫'],
  factory:    ['RTX 메카 팔·다리 용접 중!! 🤖', '부품 조립 98%! 출격 준비!! 🚀'],
  inn:        ['여관 벽난로 따뜻하다... Zzz 🍺', '맥주 한 잔에 HP 100% 회복!'],
  training:   ['허수아비 특훈! 스탯 UP! 🎯', '레벨업 가즈아!! 💪'],
  launch:     ['git push 로켓 발사 카운트다운!! 🚀', '사이버트럭 충전 완료!! ⚡']
};

function pickZoneQuip(room, d) {
  const sec = SECTION_IDENTITY[room];
  if (sec?.quips?.length) {
    return sec.quips[Math.floor(Math.random() * sec.quips.length)];
  }
  const ctx = d?.contextPct || 30;
  if (d?.state === 'error' || d?.state === 'waiting_user') return ISO_QUIPS.error[Math.floor(Math.random() * ISO_QUIPS.error.length)];
  if (ctx >= 85 && room !== 4) return ISO_QUIPS.overloaded[Math.floor(Math.random() * ISO_QUIPS.overloaded.length)];
  const map = { 4: 'smoking', 6: 'restroom', 5: 'lounge', 7: 'dungeon', 8: 'factory', 9: 'inn', 10: 'training', 11: 'launch' };
  const pool = ISO_QUIPS[map[room]] || (ctx >= 55 ? ISO_QUIPS.heavy : ISO_QUIPS.easy);
  return pool[Math.floor(Math.random() * pool.length)];
}

function phaseToRoom(phase, provider, state) {
  if (state === 'error' || phase === 'debug_combat') return 7;
  if (phase === 'thinking') return 3;
  if (phase === 'tool_call') return 8;
  if (phase === 'coding') return 1;
  if (phase === 'search') return 12;
  if (phase === 'ship_deploy') return 11;
  return provider === 'claude' ? 1 : provider === 'codex' || provider === 'hermes' ? 2 : 3;
}

export class IsoWorldEngine {
  constructor() {
    this.time = 0;
    const qp = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
    this.worldMode = qp?.get('world') === 'citadel72' ? 'citadel72' : 'archipelago';
    this.isArch = this.worldMode === 'archipelago';

    if (this.isArch) {
      this.archMaps = buildArchMaps();
      this.archRenderer = new ArchipelagoRenderer();
      this.archSim = new ArchipelagoSim();
      this.archCatalog = {};
      for (const isl of this.archMaps.islands) {
        this.archCatalog[isl.code] = {
          name: SECTION_IDENTITY[isl.code]?.name || isl.name,
          phase: isl.phase || 'thinking',
          cx: isl.cx, cy: isl.cy, floorZ: isl.z, area: isl.area, id: isl.id
        };
      }
      const startZIdx = (typeof window !== 'undefined' && window.innerWidth < 1600) ? 0 : 1; // 0.375 on <1600px per Opus §1, 0.5 on 1080p+!
      this.cam = new IsoCamera(ARCH_W, ARCH_H, 55.0, 50.5, startZIdx);
      this.minimap = new IsoMinimap(ARCH_W, ARCH_H, this.archMaps.roomMap, this.archCatalog);
    } else {
      this.cam = new IsoCamera(GRID_W, GRID_H, 34.5, 32.0, 4); // Default 1.25x Citadel72
      this.minimap = new IsoMinimap(GRID_W, GRID_H, ROOM_MAP, ZONE_CATALOG);
    }
    this.chunks = new IsoChunkCache();
    this.marathon = new EndlessMarathonDirector();
    this.steamFX = new SteamCitadelFX();

    // Parse optional query params (?labels=0, ?zoom=0.5|1.25|1.5, ?focus=1..12)
    this.showLabels = qp ? qp.get('labels') !== '0' : true;
    const activeCat = this.isArch ? this.archCatalog : ZONE_CATALOG;
    if (qp?.get('zoom')) {
      const zVal = parseFloat(qp.get('zoom'));
      if (Number.isFinite(zVal)) {
        const idx = ZOOM_STEPS.reduce((b, v, i) => Math.abs(v - zVal) < Math.abs(ZOOM_STEPS[b] - zVal) ? i : b, 1);
        this.cam.zoomIdx = idx;
        this.cam.zoomLevel = ZOOM_STEPS[idx];
        this.cam.targetZoom = this.cam.zoomLevel;
      }
    }
    if (qp?.get('focus')) {
      const fId = parseInt(qp.get('focus'), 10);
      if (activeCat[fId]) {
        this.cam.camGX = activeCat[fId].cx;
        this.cam.camGY = activeCat[fId].cy;
      }
    }

    this.actors = new Map();
    this.selectedRoom = 0; // Active zone highlighted when Section Inspector Card is open (Opus §3-3.4!)
    this.smokePuffs = [];
    this.popups = [];
    this.sparks = [];
    this.goldCoins = [];
    this.godBeams = [];
    this.activeCameos = [];
    this.celebrationTimer = 0;
    this.celebrationTitle = '';
    this.factoryProgress = 0.68;
    this.jensen = this.isArch
      ? { gx: 18.0, gy: 37.0, tx: 18.0, ty: 37.0, z: 0, moveTimer: 4, quip: '기함 출항! 오푸스는 검수, 네온은 구현! 👑', quipTimer: 5.5 }
      : { gx: 28.5, gy: 10.5, tx: 28.5, ty: 10.5, z: 0, moveTimer: 4, quip: '오푸스는 검수, 네온은 구현! 👑', quipTimer: 5.5 };
  }

  setSelectedRoom(roomId = 0) {
    this.selectedRoom = ZONE_CATALOG[roomId] && roomId !== 99 ? roomId : 0;
  }

  getActorRoomMap() {
    const m = new Map();
    for (const [id, ent] of this.actors.entries()) m.set(id, ent.room);
    return m;
  }

  getActorsSnapshot() {
    const out = [];
    for (const ent of this.actors.values()) {
      if (ent.data) out.push({ ...ent.data, _room: ent.room });
    }
    return out;
  }

  // ── CAMERA, MINIMAP & KEYBOARD HANDLERS (Native Device Px!) ──
  focusZone(roomId) {
    const zm = this.isArch ? this.archCatalog[roomId] : ZONE_CATALOG[roomId];
    if (zm) this.cam.flyTo(zm.cx, zm.cy, (zm.area && zm.area < 160) ? 1.75 : 1.5, 0.65);
  }

  adjustZoom(dir, cx = this.cam.cw * 0.5, cy = this.cam.ch * 0.5, cw = this.cam.cw, ch = this.cam.ch, dpr = this.cam.dpr) {
    this.cam.stepZoom(dir, cx, cy, cw, ch, dpr);
  }

  adjustPan(dxPx, dyPx) {
    this.cam.panByDevicePx(dxPx, dyPx);
  }

  handlePointerDown(x, y, cw, ch, dpr) {
    return this.minimap.handlePointerDown(x, y, cw, ch, dpr, this.cam);
  }

  handlePointerMove(x, y, cw, ch, dpr) {
    return this.minimap.handlePointerMove(x, y, cw, ch, dpr, this.cam);
  }

  handlePointerUp() {
    return this.minimap.handlePointerUp();
  }

  getCursor(x, y, cw, ch, dpr) {
    if (this.minimap.hitTest(x, y, cw, ch, dpr)) return 'pointer';
    return 'grab';
  }

  handleKeyDown(key, cw, ch, dpr) {
    const panStep = 64 * dpr;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') { this.cam.panByDevicePx(panStep, 0); return true; }
    if (key === 'ArrowRight' || key === 'd' || key === 'D') { this.cam.panByDevicePx(-panStep, 0); return true; }
    if (key === 'ArrowUp' || key === 'w' || key === 'W') { this.cam.panByDevicePx(0, panStep); return true; }
    if (key === 'ArrowDown' || key === 's' || key === 'S') { this.cam.panByDevicePx(0, -panStep); return true; }
    if (key === '+' || key === '=') { this.cam.stepZoom(1, cw * 0.5, ch * 0.5, cw, ch, dpr); return true; }
    if (key === '-' || key === '_') { this.cam.stepZoom(-1, cw * 0.5, ch * 0.5, cw, ch, dpr); return true; }
    if (key === 'Home') { this.cam.flyTo(this.isArch ? 55 : 36, this.isArch ? 50.5 : 36, this.isArch ? 0.375 : 0.75); return true; }
    if (this.isArch && (key === 't' || key === 'T')) { this.archSim.toggleGrandTour(this.cam); return true; }
    if (this.isArch && (key === 'l' || key === 'L')) { this.archSim.triggerLaunch(); return true; }
    const zoneKeyMap = { '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '0': 10 };
    if (zoneKeyMap[key]) { this.focusZone(zoneKeyMap[key]); return true; }
    return false;
  }

  triggerCelebration(title = 'QUEST CLEAR!! 🏆 (+80G · +50XP)') {
    this.celebrationTitle = title;
    this.celebrationTimer = 5.0;
    for (let i = 0; i < 34; i++) {
      this.goldCoins.push({
        gx: this.cam.camGX + (Math.random() - 0.5) * 14,
        gy: this.cam.camGY + (Math.random() - 0.5) * 14,
        gz: 8, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6,
        vz: 42 + Math.random() * 44, life: 3.2 + Math.random() * 1.4
      });
    }
    this.popups.push({ gx: this.cam.camGX, gy: this.cam.camGY, gz: 32, text: '🏆 QUEST CLEAR!! +80G', color: '#FDE047', life: 2.8 });
  }

  triggerGodEffect(kind, gx = this.cam.camGX, gy = this.cam.camGY) {
    if (kind === 'smite' || kind === 'lightning') {
      this.godBeams.push({ type: 'lightning', gx, gy, life: 0.9, maxLife: 0.9, color: '#FEF08A' });
      this.popups.push({ gx, gy, gz: 26, text: '⚡ 신의 천벌!!', color: '#FDE047', life: 1.8 });
      for (let i = 0; i < 16; i++) {
        this.sparks.push({ gx, gy, gz: 6, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, vz: 26 + Math.random() * 36, color: i % 2 ? '#FEF08A' : '#38BDF8', life: 0.9 });
      }
    } else if (kind === 'meteor') {
      this.godBeams.push({ type: 'meteor', gx, gy, life: 1.2, maxLife: 1.2, color: '#F97316' });
      this.popups.push({ gx, gy, gz: 28, text: '☄️ 메테오 강타!!', color: '#FB923C', life: 2.0 });
      for (let i = 0; i < 24; i++) {
        this.sparks.push({ gx, gy, gz: 6, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 10, vz: 32 + Math.random() * 45, color: i % 2 ? '#EF4444' : '#FACC15', life: 1.1 });
      }
    } else {
      this.godBeams.push({ type: 'bless', gx, gy, life: 1.8, maxLife: 1.8, color: '#76B900' });
      this.popups.push({ gx, gy, gz: 24, text: '✨ 신의 축복! +50% 버프', color: '#A3E635', life: 2.0 });
    }
  }

  triggerCameo(id = 'random') {
    const pool = ['hermes_marine', 'dragon', 'gollum', 'harry_potter', 'ufo', 'gandalf'];
    const pick = id === 'random' || !pool.includes(id) ? pool[Math.floor(Math.random() * pool.length)] : id;
    if (this.activeCameos.length >= 2) this.activeCameos.shift();

    const cx = this.cam.camGX, cy = this.cam.camGY;
    if (pick === 'hermes_marine') {
      this.activeCameos.push({ type: 'hermes_marine', gx: 59, gy: 32, gz: 150, t: 0, dur: 11, landed: false });
      this.popups.push({ gx: 59, gy: 32, gz: 38, text: '🔫 헤르메스 마린 낙하포드 투하!!', color: '#60A5FA', life: 2.5 });
    } else if (pick === 'dragon') {
      this.activeCameos.push({ type: 'dragon', gx: Math.max(4, cx - 18), gy: Math.min(68, cy + 14), gz: 52, t: 0, dur: 10 });
      this.popups.push({ gx: cx, gy: cy, gz: 42, text: '🐉 파이어 드래곤 상공 난입!!', color: '#FB7185', life: 2.5 });
    } else if (pick === 'gollum') {
      this.activeCameos.push({ type: 'gollum', gx: 36, gy: 39, gz: 0, t: 0, dur: 10 });
      this.popups.push({ gx: 36, gy: 39, gz: 24, text: '💍 골롬: 마이 프레셔스 100K 토큰!!', color: '#FDE047', life: 2.5 });
    } else if (pick === 'harry_potter') {
      this.activeCameos.push({ type: 'harry_potter', gx: Math.max(2, cx - 16), gy: cy, gz: 40, t: 0, dur: 9 });
      this.popups.push({ gx: cx, gy: cy, gz: 40, text: '🧹 해리포터: ⚡ CACHE HIT 스니치 추격!', color: '#FACC15', life: 2.5 });
    } else if (pick === 'ufo') {
      this.activeCameos.push({ type: 'ufo', gx: cx, gy: cy, gz: 76, t: 0, dur: 9 });
      this.popups.push({ gx: cx, gy: cy, gz: 52, text: '🛸 UFO 에이전트 납치 빔 발사!!', color: '#4ADE80', life: 2.5 });
    } else {
      this.activeCameos.push({ type: 'gandalf', gx: 34, gy: 39, gz: 0, t: 0, dur: 9 });
      this.godBeams.push({ type: 'bless', gx: 34, gy: 39, life: 2.2, maxLife: 2.2, color: '#E0F2FE' });
      this.popups.push({ gx: 34, gy: 39, gz: 30, text: '🧙 간달프: YOU SHALL NOT PASS!!', color: '#E0F2FE', life: 2.8 });
    }
    return pick;
  }

  pickRandomTileInRoom(targetRoom) {
    if (this.isArch) {
      const isl = this.archMaps.islandByCode.get(targetRoom) || this.archMaps.islandByCode.get(99);
      const pt = pickIslandTile(isl.id);
      const px = pt ? (pt.x ?? pt.gx) : NaN;
      const py = pt ? (pt.y ?? pt.gy) : NaN;
      return (Number.isFinite(px) && Number.isFinite(py)) ? { x: px, y: py } : { x: isl.cx, y: isl.cy };
    }
    const z = ZONE_CATALOG[targetRoom];
    if (z) {
      for (let i = 0; i < 24; i++) {
        const rx = z.x0 + 1 + Math.floor(Math.random() * Math.max(1, z.x1 - z.x0 - 2));
        const ry = z.y0 + 1 + Math.floor(Math.random() * Math.max(1, z.y1 - z.y0 - 2));
        if (ROOM_MAP[ry * GRID_W + rx] === targetRoom && !BLOCKED_MAP[ry * GRID_W + rx]) return { x: rx, y: ry };
      }
      return { x: z.cx, y: z.cy };
    }
    return { x: 34, y: 39 };
  }

  syncAgents(incomingAgents = []) {
    const keep = new Set();
    const list = incomingAgents.slice(0, 14);
    const hasHermes = list.some((a) => a.provider === 'hermes');
    // Surface canonical resident personas if not already present in live threads
    const enriched = hasHermes ? list : [
      ...list,
      { id: 'iso-hermes-1', provider: 'hermes', model: 'Hermes Marine', title: '버그 토벌 & 에러 진단 (Hermes)', state: 'working', phase: 'debug_combat', isBusy: true, level: 6, contextPct: 68 },
      { id: 'iso-fable-1',  provider: 'claude', model: 'Claude Opus', title: '시네마 셰이더 정밀 검수', state: 'working', phase: 'tool_call', isBusy: true, level: 5, contextPct: 54 },
      { id: 'iso-astra-1',  provider: 'codex',  model: 'GPT-6.2 Astra', title: 'Astra 166종 마이크로 씬 & blender-walk-review', state: 'working', phase: 'ship_deploy', isBusy: true, level: 5, contextPct: 61 }
    ];

    const roomCounts = new Map();
    let factoryIdx = 0;

    for (let i = 0; i < enriched.length; i++) {
      const a = enriched[i];
      keep.add(a.id);
      let ent = this.actors.get(a.id);

      // Opus §2: Exact 15-rule priority routing + 6-agent overflow spill to plaza (99)
      const route = routeAgentToZone(a);
      let desiredRoom = route.roomId;
      if ((roomCounts.get(desiredRoom) || 0) >= 6) desiredRoom = 99;
      roomCounts.set(desiredRoom, (roomCounts.get(desiredRoom) || 0) + 1);

      let station = null;
      if (!this.isArch && desiredRoom === 8) {
        station = FACTORY_STATIONS[factoryIdx % FACTORY_STATIONS.length];
        factoryIdx++;
      }

      if (!ent) {
        const pt = station ? { x: station.gx, y: station.gy } : this.pickRandomTileInRoom(desiredRoom);
        ent = {
          id: a.id, data: a, room: desiredRoom, pendingRoom: desiredRoom, pendingSec: 0,
          routeReason: route.reason, station,
          gx: pt.x, gy: pt.y, tx: pt.x, ty: pt.y, z: 0, vz: 0,
          moveTimer: 2.5 + Math.random() * 4,
          quip: pickZoneQuip(desiredRoom, a),
          quipTimer: 5.5 + Math.random() * 2,
          expTimer: 2 + Math.random() * 4
        };
        this.actors.set(a.id, ent);
      } else {
        ent.data = a;
        ent.station = station;
        ent.routeReason = route.reason;
        if (ent.room !== desiredRoom) {
          if (route.immediate) {
            // Priority 1 (Error) & Priority 2 (CTX >= 90%) move IMMEDIATELY!
            ent.room = desiredRoom;
            ent.pendingRoom = desiredRoom;
            ent.pendingSec = 0;
            const pTile = station ? { x: station.gx, y: station.gy } : this.pickRandomTileInRoom(desiredRoom);
            ent.tx = pTile.x; ent.ty = pTile.y;
            ent.quip = pickZoneQuip(desiredRoom, a);
            ent.quipTimer = 6.0;
          } else {
            // 3-second hysteresis handled smoothly in update(dt)
            if (ent.pendingRoom !== desiredRoom) {
              ent.pendingRoom = desiredRoom;
              ent.pendingSec = 0;
            }
          }
        } else {
          ent.pendingRoom = desiredRoom;
          ent.pendingSec = 0;
        }
      }
    }
    for (const id of [...this.actors.keys()]) {
      if (!keep.has(id)) this.actors.delete(id);
    }
  }

  handleClick(sx, sy, cw, ch, tool = 'hand', dpr = 1) {
    if (this.minimap.hitTest(sx, sy, cw, ch, dpr)) return { handledByMinimap: true };
    this.cam.syncViewport(cw, ch, dpr);
    let gx, gy, room, zMeta;
    if (this.isArch) {
      const hit = this.archRenderer.hitTest(sx, sy, this.cam, this.time);
      gx = hit.gx; gy = hit.gy; room = hit.room;
      zMeta = this.archCatalog[room];
    } else {
      const iso = this.cam.screenToIso(sx, sy);
      gx = iso.gx; gy = iso.gy;
      room = getRoomAt(gx, gy);
      zMeta = ZONE_CATALOG[room];
    }

    // Check 4 Interactive 3D Dimension Portals (hand tool only!)
    if (tool === 'hand') {
      for (const po of PORTALS_72) {
        if (Math.hypot(gx - po.gx, gy - po.gy) <= 2.4) {
          this.popups.push({ gx: po.gx, gy: po.gy, gz: 26, text: `${po.icon} ${po.label} 포털 진입!`, color: po.col, life: 2.0 });
          return { room, zoneMeta: zMeta, portal: po, hitAgent: null, microScene: null };
        }
      }
    }

    if (tool === 'smite' || tool === 'meteor' || tool === 'coffee' || tool === 'treat') {
      this.triggerGodEffect(tool === 'smite' ? 'lightning' : tool === 'meteor' ? 'meteor' : 'bless', gx, gy);
    } else {
      this.popups.push({ gx, gy, gz: 18, text: 'EXP +25', color: '#FDE047', life: 1.5 });
      for (let i = 0; i < 8; i++) {
        this.sparks.push({ gx, gy, gz: 8, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, vz: 20 + Math.random() * 24, color: '#76B900', life: 0.7 });
      }
    }

    let hitAgent = null;
    for (const ent of this.actors.values()) {
      if (Math.hypot(ent.gx - gx, ent.gy - gy) < 2.2) {
        ent.vz = tool === 'smite' || tool === 'meteor' ? 48 : 30;
        hitAgent = ent.data;
        ent.quip = tool === 'smite' ? '으아악 죄송합니다 주인님!! ⚡' : '열심히 할게요!! ✨';
        ent.quipTimer = 3.8;
      }
    }

    let triggeredMicro = null;
    if (zMeta && room !== 99) {
      const seed = Math.floor(this.time * 100 + room * 17);
      triggeredMicro = pickMicroScene(zMeta.phase, seed, zMeta.name);
    }
    return { room, zoneMeta: zMeta, portal: null, hitAgent, microScene: triggeredMicro };
  }

  update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    this.time += dt;
    this.cam.update(dt, this.time);
    this.factoryProgress = (this.factoryProgress + dt * 0.03) % 1;
    if (this.celebrationTimer > 0) this.celebrationTimer = Math.max(0, this.celebrationTimer - dt);

    const agentList = [...this.actors.values()].map((e) => e.data);
    if (this.isArch) {
      this.archSim.update(dt, agentList, this.actors, this.time);
    }
    const liveEv = this.marathon.update(dt, agentList);
    if (liveEv) this.steamFX.triggerCutIn(`${liveEv.icon} LIVE FANTASY EVENT`, liveEv.title, liveEv.color);
    this.steamFX.update(dt, this.actors, (defeated) => this.triggerCelebration(`🏆 ${defeated.name} 토벌 완료!! (+500G)`));

    // Update 3D God Beams, Gold Coins & Cameos
    for (let i = this.godBeams.length - 1; i >= 0; i--) {
      this.godBeams[i].life -= dt;
      if (this.godBeams[i].life <= 0) this.godBeams.splice(i, 1);
    }
    for (let i = this.goldCoins.length - 1; i >= 0; i--) {
      const c = this.goldCoins[i];
      c.gx += c.vx * dt; c.gy += c.vy * dt; c.gz += c.vz * dt; c.vz -= 95 * dt;
      if (c.gz < 0) { c.gz = 0; c.vz = Math.abs(c.vz) * 0.45; c.vx *= 0.6; c.vy *= 0.6; }
      c.life -= dt;
      if (c.life <= 0) this.goldCoins.splice(i, 1);
    }
    for (let i = this.activeCameos.length - 1; i >= 0; i--) {
      const c = this.activeCameos[i];
      c.t += dt;
      if (c.type === 'dragon') { c.gx += dt * 4.5; c.gy -= dt * 2.2; }
      else if (c.type === 'hermes_marine') {
        if (!c.landed) { c.gz = Math.max(0, c.gz - dt * 170); if (c.gz <= 0) c.landed = true; }
        else c.gx = 59 + Math.sin(c.t * 2.8) * 2.4;
      } else if (c.type === 'gollum') { c.gx -= dt * 2.6; c.gy += dt * 1.1; }
      else if (c.type === 'harry_potter') { c.gx += dt * 5.0; c.gy += Math.sin(c.t * 4) * dt * 5; }
      else if (c.type === 'ufo') { c.gx = 34 + Math.sin(c.t * 1.3) * 8; c.gy = 39 + Math.cos(c.t * 1.3) * 6; }
      if (c.t >= c.dur) this.activeCameos.splice(i, 1);
    }

    // Jensen commands from z2 COMMAND DECK Airship (archipelago) or patrols CEO hall (citadel72)
    this.updateEntityMove(this.jensen, dt, 1.8, () => this.pickRandomTileInRoom(this.isArch ? 2 : [2, 2, 2, 1, 3, 8][Math.floor(Math.random() * 6)]));
    if (this.jensen.quipTimer > 0) this.jensen.quipTimer -= dt;
    else if (Math.random() < dt * 0.14) {
      const q = SECTION_IDENTITY[2].quips;
      this.jensen.quip = q[Math.floor(Math.random() * q.length)];
      this.jensen.quipTimer = 6.0;
    }

    for (const ent of this.actors.values()) {
      const d = ent.data;
      // Opus §2: 3-second hysteresis before switching to pending routed zone
      if (ent.pendingRoom && ent.pendingRoom !== ent.room) {
        ent.pendingSec = (ent.pendingSec || 0) + dt;
        if (ent.pendingSec >= 3.0) {
          ent.room = ent.pendingRoom;
          ent.pendingSec = 0;
          const pTile = ent.station && ent.room === 8 ? { x: ent.station.gx, y: ent.station.gy } : this.pickRandomTileInRoom(ent.room);
          ent.tx = pTile.x; ent.ty = pTile.y;
          ent.quip = pickZoneQuip(ent.room, d);
          ent.quipTimer = 6.0;
        }
      }

      const speed = d.isBusy ? 2.8 : 1.5;
      this.updateEntityMove(ent, dt, speed, () => {
        if (ent.station && ent.room === 8) return { x: ent.station.gx + (Math.random() - 0.5) * 0.8, y: ent.station.gy + (Math.random() - 0.5) * 0.8 };
        return this.pickRandomTileInRoom(ent.room);
      }, () => {
        ent.quip = pickZoneQuip(ent.room, d);
        ent.quipTimer = 6.0;
      });

      if (ent.z > 0 || ent.vz !== 0) {
        ent.z += ent.vz * dt; ent.vz -= 95 * dt;
        if (ent.z <= 0) { ent.z = 0; ent.vz = 0; }
      }
      if (ent.quipTimer > 0) ent.quipTimer -= dt;
      ent.expTimer -= dt;
      if (ent.expTimer <= 0) {
        ent.expTimer = 4.5 + Math.random() * 5.0;
        if (d.isBusy || ent.room === 7 || ent.room === 10 || ent.room === 8) {
          this.popups.push({ gx: ent.gx, gy: ent.gy, gz: 24, text: `EXP +${14 + Math.floor(Math.random() * 20)}`, color: '#FDE047', life: 1.5 });
        }
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].gz += 16 * dt; this.popups[i].life -= dt;
      if (this.popups[i].life <= 0) this.popups.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.gx += s.vx * dt; s.gy += s.vy * dt; s.gz += s.vz * dt; s.vz -= 65 * dt; s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  updateEntityMove(ent, dt, speed, pickNext, onArrive = null) {
    const dx = ent.tx - ent.gx, dy = ent.ty - ent.gy;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.15) {
      ent.gx += (dx / dist) * Math.min(dist, speed * dt);
      ent.gy += (dy / dist) * Math.min(dist, speed * dt);
    } else {
      ent.moveTimer -= dt;
      if (ent.moveTimer <= 0) {
        ent.moveTimer = 4.5 + Math.random() * 5.0;
        const next = pickNext();
        if (next) { ent.tx = next.x; ent.ty = next.y; }
        onArrive?.();
      }
    }
  }

  // ── NATIVE 1:1 DEVICE-PIXEL RENDER PIPELINE (Opus §1-§6) ──
  render(ctx, cw, ch, assets, waterLevel = 0, dpr = 1) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    this.cam.syncViewport(cw, ch, dpr);
    const hwPx = this.cam.hwPx;
    const hhPx = this.cam.hhPx;
    const z = this.cam.zoom;
    const t = Number.isFinite(this.time) ? this.time : 0;

    // ── 104x104 FLOATING SKY-ARCHIPELAGO RENDER PIPELINE (Default World!) ──
    if (this.isArch) {
      this.archRenderer.render(ctx, cw, ch, dpr, this.cam, t, assets, this.actors, this.jensen, this.archSim, {
        selectedRoom: this.selectedRoom,
        showLabels: this.showLabels
      });
      this.minimap.render(ctx, cw, ch, dpr, this.cam, this.actors, this.jensen, t);
      if (this.celebrationTimer > 0) {
        const cy = Math.round(ch * 0.42), bh = Math.round(44 * dpr);
        const bw = Math.min(cw - Math.round(40 * dpr), Math.round(520 * dpr)), bx = Math.round((cw - bw) / 2);
        ctx.fillStyle = 'rgba(9, 13, 21, 0.94)'; ctx.fillRect(bx, cy - bh / 2, bw, bh);
        ctx.fillStyle = '#d4a853'; ctx.fillRect(bx, cy - bh / 2, bw, Math.round(2.5 * dpr)); ctx.fillRect(bx, cy + bh / 2 - Math.round(2.5 * dpr), bw, Math.round(2.5 * dpr));
        ctx.fillRect(bx, cy - bh / 2, Math.round(3 * dpr), bh); ctx.fillRect(bx + bw - Math.round(3 * dpr), cy - bh / 2, Math.round(3 * dpr), bh);
        ctx.font = `800 ${Math.round(16 * dpr)}px "Pretendard", sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#fef3c7';
        ctx.fillText(`✦  ${this.celebrationTitle}  ✦`, cw / 2, cy + Math.round(5.5 * dpr)); ctx.textAlign = 'left';
      }
      if (cw >= 520 * dpr) {
        const barH = Math.round(20 * dpr), barY = ch - barH - Math.round(6 * dpr);
        const hintTxt = `🏝️ 104×104 천공 군도 (${Math.round(this.cam.zoomLevel * 100)}%) │ 휠: 줌 · 드래그/WASD: 이동 · T: 그랜드 투어 · 1~0/미니맵: 섬 점프 · Home: 전체`;
        ctx.font = `bold ${Math.round(10 * dpr)}px "Pretendard", "JetBrains Mono", sans-serif`;
        const hwHint = Math.ceil(ctx.measureText(hintTxt).width) + Math.round(14 * dpr);
        ctx.fillStyle = 'rgba(8, 12, 20, 0.84)'; ctx.fillRect(Math.round(8 * dpr), barY, Math.min(cw - Math.round(16 * dpr), hwHint), barH);
        ctx.fillStyle = '#94A3B8'; ctx.fillText(hintTxt, Math.round(14 * dpr), barY + Math.round(14 * dpr));
      }
      ctx.restore();
      return;
    }

    // 1. Cosmic Citadel Night Sky + Aurora Borealis & Floating Runestones
    drawCitadelSkyBackdrop(ctx, cw, ch, t);
    this.steamFX.drawAtmosphereBack(ctx, cw, ch, this.marathon.getCurrentAct(t)?.id || 'act1');

    // 2. 16x16 Offscreen Pixel-Baked World-Continuous Floor Chunks (ZERO tile seams, 60fps!)
    this.chunks.renderVisibleChunks(ctx, GRID_W, GRID_H, ROOM_MAP, ZONE_CATALOG, this.cam, cw, ch);

    // 3. Animated Floor Tile Overlays (8f Crystal Water Caustics, 6f Dungeon Lava, 4f Factory Conveyor)
    const waterFrame = Math.floor(t * 6) % 8;
    const lavaFrame = Math.floor(t * 5) % 6;
    const convFrame = Math.floor(t * 6) % 4;
    const inView = (p, pad = hwPx * 5) => p.x >= -pad && p.x <= cw + pad && p.y >= -pad && p.y <= ch + pad;

    // Crystal Pool animated water caustics (centered 47.5, 8.5, r=3.5)
    for (let gy = 5; gy <= 12; gy++) {
      for (let gx = 44; gx <= 51; gx++) {
        if (Math.hypot(gx - 47.5, gy - 8.5) > 3.6) continue;
        const p = this.cam.isoToScreen(gx, gy, 28);
        if (!inView(p, hwPx * 2)) continue;
        const tile = getAnimatedFloorTile('crystal_lab', gx, gy, hwPx, waterFrame);
        ctx.drawImage(tile, p.x - hwPx, p.y - hhPx);
      }
    }
    // Dungeon Lava channels
    for (let gy = 24; gy <= 37; gy++) {
      for (let gx = 54; gx <= 67; gx++) {
        const isLava = ((gx === 54 || gx === 67) && gy >= 25 && gy <= 36) || ((gy === 24 || gy === 37) && gx >= 55 && gx <= 66);
        if (!isLava) continue;
        const p = this.cam.isoToScreen(gx, gy, -28);
        if (!inView(p, hwPx * 2)) continue;
        const tile = getAnimatedFloorTile('dungeon_stone', gx, gy, hwPx, lavaFrame);
        ctx.drawImage(tile, p.x - hwPx, p.y - hhPx);
      }
    }
    // Factory L-shaped Conveyor Belt
    for (let gy = 45; gy <= 57; gy++) {
      const p = this.cam.isoToScreen(4, gy, 0);
      if (inView(p, hwPx * 2)) ctx.drawImage(getAnimatedFloorTile('factory_steel', 4, gy, hwPx, convFrame), p.x - hwPx, p.y - hhPx);
    }
    for (let gx = 5; gx <= 13; gx++) {
      const p = this.cam.isoToScreen(gx, 57, 0);
      if (inView(p, hwPx * 2)) ctx.drawImage(getAnimatedFloorTile('factory_steel', gx, 57, hwPx, convFrame), p.x - hwPx, p.y - hhPx);
    }

    // 4. Translucent 3D Flood Water Layer (only draws visible tiles, alpha <= 0.30!)
    if (waterLevel > 0.05) {
      const floodZ = -30 + waterLevel * 58; // Fills -28 dungeon first, then 0 ground, keeping +48 2F dry!
      for (let gy = 0; gy < GRID_H; gy++) {
        for (let gx = 0; gx < GRID_W; gx++) {
          const room = ROOM_MAP[gy * GRID_W + gx];
          if (room === 0) continue;
          const fz = ZONE_CATALOG[room]?.floorZ ?? 0;
          if (floodZ <= fz) continue;
          const p = this.cam.isoToScreen(gx, gy, floodZ);
          if (!inView(p, hwPx * 2)) continue;
          const depth = Math.min(1, (floodZ - fz) / 24);
          ctx.fillStyle = `rgba(14, 165, 233, ${(0.14 + depth * 0.16).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - hhPx); ctx.lineTo(p.x + hwPx, p.y);
          ctx.lineTo(p.x, p.y + hhPx); ctx.lineTo(p.x - hwPx, p.y);
          ctx.closePath(); ctx.fill();
        }
      }
    }

    // 5. Shadow & Floor Lightpool Pass (drawn underneath all props & characters!)
    for (const pr of WORLD_PROPS) {
      const p = this.cam.isoToScreen(pr.gx, pr.gy, getFloorZ(pr.gx, pr.gy));
      if (!inView(p, hwPx * 7)) continue;
      drawFootprintShadow(ctx, p.x, p.y, pr.fw, pr.fd, hwPx, hhPx);
      drawPropLightPool(ctx, pr.prop, p.x, p.y, hwPx, t);
    }

    // 6. Depth-Sorted Architectural Walls, Staircases, Pixel-Baked Props & Live Agents (with strict Viewport Culling!)
    const drawables = [];
    const pt = (gx, gy, extraZ = 0) => this.cam.isoToScreen(gx, gy, getFloorZ(gx, gy) + extraZ);

    // Precompute agent positions for wall transparency check (Opus §4.4: alpha 0.35 if agent behind wall!)
    const actorCoords = [...this.actors.values()].map((e) => ({ gx: e.gx, gy: e.gy }));
    actorCoords.push({ gx: this.jensen.gx, gy: this.jensen.gy });

    // Pixel-Baked Architectural Back/Side Walls (North & West walls only, doorways kept wide open!)
    for (let gy = 0; gy < GRID_H; gy++) {
      for (let gx = 0; gx < GRID_W; gx++) {
        const room = ROOM_MAP[gy * GRID_W + gx];
        const zm = ZONE_CATALOG[room];
        if (!zm || !zm.wall || zm.wallH <= 0) continue;
        const nTop = getRoomAt(gx, gy - 1);
        const nLeft = getRoomAt(gx - 1, gy);
        if (nTop !== room || nLeft !== room) {
          // Wide 3-tile doorway openings wherever a room wall touches a corridor!
          const isDoor = (nTop === 99 && ((gx - zm.x0) % 7 >= 2 && (gx - zm.x0) % 7 <= 4))
                      || (nLeft === 99 && ((gy - zm.y0) % 7 >= 2 && (gy - zm.y0) % 7 <= 4));
          if (isDoor) continue;
          const sp = this.cam.isoToScreen(gx, gy, zm.floorZ);
          if (!inView(sp, hwPx * 4)) continue;
          const hasWin = (zm.wall === 'HQ_STONE' || zm.wall === 'TIMBER_INN') && ((gx + gy) % 8 === 2);
          const hasTorch = zm.wall === 'DUNGEON' && ((gx + gy) % 6 === 2);
          const behind = actorCoords.some((a) => Math.abs(a.gx - gx) < 2.2 && Math.abs(a.gy - gy) < 2.2 && (a.gx + a.gy) < (gx + gy));
          drawables.push({
            depth: gx + gy - 0.45,
            draw: () => {
              const ws = getWallSprite(zm.wall, zm.wallH, hwPx, hasWin, hasTorch);
              if (behind) ctx.globalAlpha = 0.35;
              ctx.drawImage(ws.canvas, Math.round(sp.x - ws.anchorX), Math.round(sp.y - ws.anchorY));
              if (behind) ctx.globalAlpha = 1;
            }
          });
        }
      }
    }

    // 6 Staircases
    for (const st of STAIRCASES) {
      const p = pt(st.gx, st.gy);
      if (!inView(p, hwPx * 5)) continue;
      drawables.push({ depth: st.gx + st.gy, draw: () => drawBakedStairs(ctx, p.x, p.y, hwPx, st.steps, st.style) });
    }

    // All Pixel-Baked World Props (culled to screen rect!)
    for (const pr of WORLD_PROPS) {
      const p = pt(pr.gx, pr.gy);
      if (!inView(p, hwPx * 8)) continue;
      drawables.push({
        depth: pr.gx + pr.fw * 0.45 + pr.gy + pr.fd * 0.45,
        draw: () => drawBakedProp(ctx, pr.prop, p.x, p.y, hwPx, t, pr.accent || '#E07850')
      });
    }

    // Floating Lifebuoys when Flood is active
    if (waterLevel > 0.25) {
      const floodZ = -30 + waterLevel * 58;
      for (const [lx, ly] of [[32, 39], [58, 32], [11, 51], [48, 52]]) {
        const p = this.cam.isoToScreen(lx, ly, Math.max(getFloorZ(lx, ly), floodZ));
        if (!inView(p, hwPx * 3)) continue;
        drawables.push({ depth: lx + ly, draw: () => drawBakedProp(ctx, 'lifebuoy', p.x, p.y, hwPx, t) });
      }
    }

    // Collision-avoidance nameplate tracker (zero overlapping labels!)
    const placedTags = [];
    // Reserve bottom-right minimap, top-right quick-action bar, and open Zone Inspector panel so tags/bubbles never clip!
    if (cw >= 520 * dpr) {
      const mSize = Math.round(200 * dpr);
      placedTags.push({ x: cw - mSize - Math.round(14 * dpr), y: ch - mSize - Math.round(38 * dpr), w: mSize + Math.round(14 * dpr), h: mSize + Math.round(38 * dpr) });
      placedTags.push({ x: cw - Math.round(340 * dpr), y: 0, w: Math.round(340 * dpr), h: Math.round(52 * dpr) });
      if (this.selectedRoom) {
        placedTags.push({ x: cw - Math.round(338 * dpr), y: Math.round(40 * dpr), w: Math.round(338 * dpr), h: ch - Math.round(74 * dpr) });
      }
    }
    const placeTag = (rawX, rawY, tagW, tagH) => {
      let tx = Math.max(8 * dpr, Math.min(cw - tagW - 8 * dpr, rawX));
      let ty = Math.max(12 * dpr, Math.min(ch - 36 * dpr, rawY));
      for (let tries = 0; tries < 6; tries++) {
        const hit = placedTags.some((r) => !(tx + tagW + 4 < r.x || tx - 4 > r.x + r.w || ty + tagH + 4 < r.y || ty - 4 > r.y + r.h));
        if (!hit) break;
        ty = Math.max(12 * dpr, ty - (tagH + Math.round(4 * dpr)));
      }
      placedTags.push({ x: tx, y: ty, w: tagW, h: tagH });
      return { tx, ty };
    };

    // Live Characters (40ap character height per Opus §3.3, crisp pixel sprite + provider foot ring!)
    const pushChar = (gx, gy, gz, provider, name, lv, quip, quipTimer, isMoving, isSmoking, room = 0, isBusy = false) => {
      const baseZ = getFloorZ(gx, gy);
      const floodZ = waterLevel > 0.05 ? (-30 + waterLevel * 58) : -99;
      const inWater = floodZ > baseZ + 2;
      const swimBob = inWater ? (floodZ - baseZ - 3 + Math.sin(t * 5 + gx) * 2) : 0;
      const p = this.cam.isoToScreen(gx, gy, baseZ + gz + swimBob);
      if (!inView(p, hwPx * 5)) return;

      drawables.push({
        depth: gx + gy + 0.25,
        draw: () => {
          const th = BRAND_THEMES[provider] || BRAND_THEMES.gemini;
          const sh = this.cam.isoToScreen(gx, gy, baseZ);
          if (!inWater) {
            drawFootprintShadow(ctx, sh.x, sh.y, 0.7, 0.7, hwPx, hhPx);
            // Crisp provider aura pixel bar under feet
            const rw = Math.round(8 * z);
            ctx.fillStyle = th.primary;
            ctx.globalAlpha = isBusy ? 0.8 : 0.45;
            ctx.fillRect(sh.x - rw, sh.y + Math.round(1 * z), rw * 2, Math.max(2, Math.round(2 * z)));
            ctx.globalAlpha = 1;
          }

          const sheet = assets?.characters?.[provider]?.[0]?.sheet;
          const col = isMoving ? [0, 1, 2, 1][Math.floor(t * 7) % 4] : 1;
          // Exact 40ap height per Opus §3.3 (16x32 sprite -> 20x40ap scaled by z!)
          const sw = Math.max(12, Math.round(20 * z));
          const shh = Math.max(24, Math.round(40 * z));
          if (sheet) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(sheet, col * 16, 0, 16, 32, Math.round(p.x - sw / 2), Math.round(p.y - shh + Math.round(4 * z)), sw, shh);
          }

          if (isSmoking) {
            ctx.fillStyle = '#FFFFFF'; ctx.fillRect(Math.round(p.x + 4 * z), Math.round(p.y - 16 * z), Math.max(3, Math.round(4 * z)), Math.max(1, Math.round(1.5 * z)));
            ctx.fillStyle = '#F97316'; ctx.fillRect(Math.round(p.x + 8 * z), Math.round(p.y - 16.5 * z), Math.max(2, Math.round(2 * z)), Math.max(2, Math.round(2 * z)));
          }

          // DPR-scaled crisp nameplate (hidden for non-CEO agents at <=60% overview zoom to avoid clutter!)
          let pos = { tx: Math.round(p.x), ty: Math.round(p.y - shh - 10 * dpr) };
          if (z > 0.6 || provider === 'jensen') {
            const fontPx = Math.round(10 * dpr);
            const tag = `${name} Lv.${lv}`;
            ctx.font = `bold ${fontPx}px "Pretendard", "JetBrains Mono", sans-serif`;
            const tw = Math.ceil(ctx.measureText(tag).width);
            const tagH = Math.round(15 * dpr);
            pos = placeTag(Math.round(p.x - tw / 2 - 5 * dpr), Math.round(p.y - shh - 10 * dpr), tw + Math.round(10 * dpr), tagH);
            ctx.fillStyle = 'rgba(7, 10, 16, 0.86)';
            ctx.fillRect(pos.tx, pos.ty, tw + Math.round(10 * dpr), tagH);
            ctx.strokeStyle = th.primary; ctx.lineWidth = Math.max(1, dpr);
            ctx.strokeRect(pos.tx + 0.5, pos.ty + 0.5, tw + Math.round(10 * dpr) - 1, tagH - 1);
            ctx.fillStyle = th.light || '#FFFFFF';
            ctx.fillText(tag, pos.tx + Math.round(5 * dpr), pos.ty + Math.round(11.5 * dpr));
          }

          if (!inWater && !isMoving) drawAgentActivityIcon(ctx, p.x + sw * 0.48, p.y - shh * 0.65, z * 0.8, t, room, isBusy);

          const floodQuips = ['물이 차오른다!! 구명조끼 줘!! 🌊', '어푸어푸 토큰 홍수 살려줘!! 🏊', '2층 CEO실로 대피해!! 💦'];
          const finalQuip = inWater ? floodQuips[Math.abs(Math.floor(gx + gy)) % floodQuips.length] : quip;
          if (quipTimer > 0 && finalQuip) {
            const qFont = Math.round(10.5 * dpr);
            ctx.font = `bold ${qFont}px "Pretendard", sans-serif`;
            const qw = Math.ceil(ctx.measureText(finalQuip).width);
            const qW = qw + Math.round(14 * dpr);
            const qh = Math.round(18 * dpr);
            const qPos = placeTag(Math.round(p.x - qW / 2), pos.ty - qh - Math.round(4 * dpr), qW, qh);
            ctx.fillStyle = 'rgba(255, 252, 242, 0.96)';
            ctx.fillRect(qPos.tx, qPos.ty, qW, qh);
            ctx.strokeStyle = '#5C4026'; ctx.lineWidth = Math.max(1, dpr);
            ctx.strokeRect(qPos.tx + 0.5, qPos.ty + 0.5, qW - 1, qh - 1);
            ctx.fillStyle = '#1E140B';
            ctx.fillText(finalQuip, qPos.tx + Math.round(7 * dpr), qPos.ty + Math.round(13 * dpr));
          }
        }
      });
    };

    let shownBubbles = 0;
    const maxBubbles = z <= 0.55 ? 0 : 4; // Opus §3-3.3: max 4 simultaneous speech bubbles, 0 in 50% overview!
    const jShow = this.jensen.quipTimer > 0 && this.jensen.quip && (++shownBubbles <= maxBubbles);
    pushChar(this.jensen.gx, this.jensen.gy, this.jensen.z, 'jensen', '파운드리 치프', 99, this.jensen.quip, jShow ? this.jensen.quipTimer : 0, Math.hypot(this.jensen.tx - this.jensen.gx, this.jensen.ty - this.jensen.gy) > 0.2, false, 2, false);
    for (const ent of this.actors.values()) {
      const prov = ent.data?.provider || 'gemini';
      const mdl = String(ent.data?.model || '');
      let label = BRAND_THEMES[prov]?.koName || prov;
      if (prov === 'hermes') label = '헤르메스 마린';
      else if (prov === 'claude') label = /fable/i.test(mdl) ? '클로드 페이블' : '클로드 오푸스';
      else if (prov === 'codex') label = /astra/i.test(mdl) ? '코덱스 아스트라' : '코덱스 솔';
      else if (prov === 'gemini') label = '제미나이 네온';
      const lv = ent.data?.level || 2;
      const moving = Math.hypot(ent.tx - ent.gx, ent.ty - ent.gy) > 0.2;
      const showQ = ent.quipTimer > 0 && ent.quip && (++shownBubbles <= maxBubbles);
      pushChar(ent.gx, ent.gy, ent.z, prov, label, lv, ent.quip, showQ ? ent.quipTimer : 0, moving, ent.room === 4 && !moving, getRoomAt(ent.gx, ent.gy), !!ent.data?.isBusy);
    }

    // 6a. Opus §3-1: 3-Tier Zoom-Adaptive Zone Nameplates (rendered BELOW characters & speech bubbles!)
    const drawZoneNameplates = () => {
      if (!this.showLabels) return;
      const isMobile = cw < 520 * dpr;
      // Count active/total agents per room
      const roomActive = new Map();
      const roomTotal = new Map();
      for (const ent of this.actors.values()) {
        roomTotal.set(ent.room, (roomTotal.get(ent.room) || 0) + 1);
        if (ent.data?.isBusy) roomActive.set(ent.room, (roomActive.get(ent.room) || 0) + 1);
      }
      roomTotal.set(2, (roomTotal.get(2) || 0) + 1);
      roomActive.set(2, (roomActive.get(2) || 0) + 1);

      for (const rId of [1, 2, 3, 12, 4, 5, 6, 7, 8, 9, 10, 11]) {
        if (this.selectedRoom === rId && z > 0.55) continue; // Hide selected room's map plaque while Inspector Card displays its full header!
        const zm = ZONE_CATALOG[rId];
        const sec = SECTION_IDENTITY[rId];
        if (!zm || !sec) continue;
        const lx = rId === 12 ? zm.x0 + 4.5 : zm.cx;
        const lp = this.cam.isoToScreen(lx, zm.y0 + 1.5, zm.floorZ + zm.wallH + (rId === 12 ? 18 : 10));
        if (!inView(lp, hwPx * 3)) continue;
        const actCnt = roomActive.get(rId) || 0;
        const isSel = this.selectedRoom === rId;

        if (z <= 0.55) {
          // Tier 1 (<=50% Overview): Compact Number + Emoji Badge ONLY (Opus §3-1 & §3-3.1!)
          const badgeTxt = `${sec.num}${sec.icon}`;
          ctx.font = `bold ${Math.round(12 * dpr)}px "Pretendard", sans-serif`;
          const tw = Math.ceil(ctx.measureText(badgeTxt).width);
          const bw = tw + Math.round((actCnt > 0 ? 18 : 10) * dpr);
          const bh = Math.round(20 * dpr);
          const bx = Math.round(lp.x - bw / 2);
          const by = Math.round(lp.y - bh / 2);
          ctx.fillStyle = isSel ? 'rgba(14, 24, 18, 0.96)' : 'rgba(8, 12, 20, 0.88)';
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = isSel ? '#FFFFFF' : sec.accent;
          ctx.lineWidth = Math.max(1.5, (isSel ? 2.2 : 1.5) * dpr);
          ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
          ctx.fillStyle = '#F8FAFC';
          ctx.fillText(badgeTxt, bx + Math.round(5 * dpr), by + Math.round(14 * dpr));
          if (actCnt > 0) {
            const pulseR = Math.round((2.6 + 0.9 * Math.sin(t * 6 + rId)) * dpr);
            ctx.fillStyle = '#76B900';
            ctx.fillRect(bx + bw - Math.round(9 * dpr), by + Math.round(bh / 2 - pulseR), pulseR * 2, pulseR * 2);
          }
        } else if (z < 1.0) {
          // Tier 2 (50%..100%): Zone Name + Resident Agent Chips (max 2)
          const titleFont = Math.round(11 * dpr);
          ctx.font = `bold ${titleFont}px "Pretendard", sans-serif`;
          const titleTxt = `${sec.num} ${sec.shortName}`;
          const tw = Math.ceil(ctx.measureText(titleTxt).width);
          const chips = sec.residents.slice(0, 2);
          const chipW = chips.reduce((acc, c) => acc + (isMobile ? Math.round(14 * dpr) : Math.ceil(ctx.measureText(c.short).width) + Math.round(12 * dpr)), 0);
          const bw = tw + chipW + Math.round(16 * dpr);
          const bh = Math.round(20 * dpr);
          const pos = placeTag(Math.round(lp.x - bw / 2), Math.round(lp.y - bh / 2), bw, bh);
          ctx.fillStyle = 'rgba(7, 11, 18, 0.88)';
          ctx.fillRect(pos.tx, pos.ty, bw, bh);
          ctx.strokeStyle = isSel ? '#FFFFFF' : sec.accent;
          ctx.lineWidth = Math.max(1.2, (isSel ? 2 : 1.2) * dpr);
          ctx.strokeRect(pos.tx + 0.5, pos.ty + 0.5, bw - 1, bh - 1);
          ctx.fillStyle = '#F8FAFC';
          ctx.fillText(titleTxt, pos.tx + Math.round(6 * dpr), pos.ty + Math.round(14 * dpr));
          let cxPos = pos.tx + tw + Math.round(10 * dpr);
          for (const c of chips) {
            const cwChip = isMobile ? Math.round(10 * dpr) : Math.ceil(ctx.measureText(c.short).width) + Math.round(8 * dpr);
            ctx.fillStyle = c.col;
            ctx.fillRect(cxPos, pos.ty + Math.round(4 * dpr), cwChip, Math.round(12 * dpr));
            if (!isMobile) {
              ctx.font = `bold ${Math.round(9 * dpr)}px "Pretendard", sans-serif`;
              ctx.fillStyle = '#05080F';
              ctx.fillText(c.short, cxPos + Math.round(4 * dpr), pos.ty + Math.round(13 * dpr));
              ctx.font = `bold ${titleFont}px "Pretendard", sans-serif`;
            }
            cxPos += cwChip + Math.round(4 * dpr);
          }
        } else {
          // Tier 3 (>=100%): Zone Name + Resident Agent Chips + 1-Line Core Skill/MCP + Active Job Count!
          const titleFont = Math.round(11 * dpr);
          const subFont = Math.round(9.5 * dpr);
          ctx.font = `bold ${titleFont}px "Pretendard", sans-serif`;
          const titleTxt = `${sec.num} ${isMobile ? sec.shortName : sec.name}`;
          const tw = Math.ceil(ctx.measureText(titleTxt).width);
          const chips = sec.residents.slice(0, 2);
          ctx.font = `bold ${Math.round(9 * dpr)}px "Pretendard", sans-serif`;
          const chipW = chips.reduce((acc, c) => acc + (isMobile ? Math.round(12 * dpr) : Math.ceil(ctx.measureText(c.short).width) + Math.round(12 * dpr)), 0);
          const actTxt = actCnt > 0 ? `●${actCnt}` : '';
          const actW = actTxt ? Math.ceil(ctx.measureText(actTxt).width) + Math.round(8 * dpr) : 0;
          ctx.font = `bold ${subFont}px "JetBrains Mono", "Pretendard", sans-serif`;
          const subTxt = `⚡ ${sec.skillLine}`;
          const subW = Math.ceil(ctx.measureText(subTxt).width);

          const row1W = tw + chipW + actW + Math.round(18 * dpr);
          const bw = Math.max(row1W, subW + Math.round(16 * dpr));
          const bh = Math.round(33 * dpr);
          const pos = placeTag(Math.round(lp.x - bw / 2), Math.round(lp.y - bh / 2), bw, bh);

          ctx.fillStyle = isSel ? 'rgba(12, 22, 18, 0.95)' : 'rgba(7, 11, 18, 0.88)';
          ctx.fillRect(pos.tx, pos.ty, bw, bh);
          // Left accent bar
          ctx.fillStyle = sec.accent;
          ctx.fillRect(pos.tx, pos.ty, Math.round(3 * dpr), bh);
          ctx.strokeStyle = isSel ? '#FFFFFF' : sec.accent;
          ctx.lineWidth = Math.max(1.2, (isSel ? 2.2 : 1.2) * dpr);
          ctx.strokeRect(pos.tx + 0.5, pos.ty + 0.5, bw - 1, bh - 1);

          // Row 1: Zone Name + Resident Chips + Active Count
          ctx.font = `bold ${titleFont}px "Pretendard", sans-serif`;
          ctx.fillStyle = '#F8FAFC';
          ctx.fillText(titleTxt, pos.tx + Math.round(8 * dpr), pos.ty + Math.round(14 * dpr));
          let cxPos = pos.tx + tw + Math.round(12 * dpr);
          ctx.font = `bold ${Math.round(9 * dpr)}px "Pretendard", sans-serif`;
          for (const c of chips) {
            const cwChip = isMobile ? Math.round(9 * dpr) : Math.ceil(ctx.measureText(c.short).width) + Math.round(8 * dpr);
            ctx.fillStyle = c.col;
            ctx.fillRect(cxPos, pos.ty + Math.round(4 * dpr), cwChip, Math.round(12 * dpr));
            if (!isMobile) {
              ctx.fillStyle = '#05080F';
              ctx.fillText(c.short, cxPos + Math.round(4 * dpr), pos.ty + Math.round(13 * dpr));
            }
            cxPos += cwChip + Math.round(4 * dpr);
          }
          if (actTxt) {
            ctx.fillStyle = '#76B900';
            ctx.fillText(actTxt, cxPos + Math.round(2 * dpr), pos.ty + Math.round(13 * dpr));
          }
          // Row 2: Core Skills/MCP line
          ctx.font = `bold ${subFont}px "JetBrains Mono", "Pretendard", sans-serif`;
          ctx.fillStyle = sec.accent;
          ctx.fillText(subTxt, pos.tx + Math.round(8 * dpr), pos.ty + Math.round(28 * dpr));
        }
      }
    };

    // Draw props/walls first, then zone nameplates (BELOW chars/bubbles per Opus §3-1!), then chars/bubbles on top!
    drawables.sort((a, b) => a.depth - b.depth);
    for (const d of drawables) d.draw();

    // 6b. Opus §3-3.4: When Section Inspector is open, dim everything outside selectedRoom by 30% & highlight its perimeter!
    if (this.selectedRoom && ZONE_CATALOG[this.selectedRoom]) {
      const zm = ZONE_CATALOG[this.selectedRoom];
      const sec = SECTION_IDENTITY[this.selectedRoom];
      const fz = zm.floorZ;
      const pTop = this.cam.isoToScreen(zm.x0, zm.y0, fz + zm.wallH + 16);
      const pRight = this.cam.isoToScreen(zm.x1 + 1, zm.y0, fz);
      const pBottom = this.cam.isoToScreen(zm.x1 + 1, zm.y1 + 1, fz);
      const pLeft = this.cam.isoToScreen(zm.x0, zm.y1 + 1, fz);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, cw, ch);
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pRight.x, pRight.y);
      ctx.lineTo(pBottom.x, pBottom.y);
      ctx.lineTo(pLeft.x, pLeft.y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(4, 7, 14, 0.48)';
      ctx.fill('evenodd');

      // Glowing isometric selection frame around the active section!
      const cTop = this.cam.isoToScreen(zm.x0, zm.y0, fz);
      ctx.beginPath();
      ctx.moveTo(cTop.x, cTop.y);
      ctx.lineTo(pRight.x, pRight.y);
      ctx.lineTo(pBottom.x, pBottom.y);
      ctx.lineTo(pLeft.x, pLeft.y);
      ctx.closePath();
      ctx.strokeStyle = sec?.accent || '#76B900';
      ctx.lineWidth = Math.max(2, 2.5 * dpr);
      ctx.stroke();
      ctx.restore();
    }

    drawZoneNameplates();

    // 7. 4 Glowing Interactive 3D Dimension Portals!
    for (const po of PORTALS_72) {
      const p = pt(po.gx, po.gy, 6);
      if (!inView(p, hwPx * 3)) continue;
      drawPixelLightPool(ctx, p.x, p.y + Math.round(4 * z), 18, po.col, hwPx, 0.9);
      const pulse = 1 + 0.12 * Math.sin(t * 4 + po.gx);
      ctx.strokeStyle = po.col; ctx.lineWidth = Math.max(1.5, 2 * dpr);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, Math.round(14 * z * pulse), Math.round(7 * z * pulse), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = `bold ${Math.round(11 * dpr)}px "Pretendard", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(po.icon, p.x, p.y + Math.round(3 * dpr));
      ctx.textAlign = 'left';
    }

    // 8. Live 3D Work Projection above Busy Agents (hidden at <=0.65 overview for clarity)
    const isoFn = (gx, gy, gz) => this.cam.isoToScreen(gx, gy, gz);
    let projCount = 0;
    if (z > 0.65) {
      for (const ent of this.actors.values()) {
        if (ent.data?.isBusy && projCount < 2) {
          const sp = pt(ent.gx, ent.gy, ent.z);
          if (inView(sp, hwPx * 4)) {
            this.marathon.drawLiveWorkProjection(ctx, sp, z * 0.85, t, ent.data);
            projCount++;
          }
        }
      }
    }
    this.steamFX.drawForegroundFX(ctx, isoFn, getFloorZ, z * 0.8, cw, ch, this.actors);

    // 9. Active 3D Cameos, God Beams, Gold Coins & Popups
    for (const c of this.activeCameos) {
      const cp = this.cam.isoToScreen(c.gx, c.gy, getFloorZ(c.gx, c.gy) + c.gz);
      if (!inView(cp, hwPx * 6)) continue;
      if (c.type === 'dragon') drawBakedProp(ctx, 'boss_dragon', cp.x, cp.y, hwPx, t);
      else if (c.type === 'hermes_marine') drawBakedProp(ctx, 'marine_armor', cp.x, cp.y, hwPx, t);
      else if (c.type === 'ufo') {
        drawPixelLightPool(ctx, cp.x, cp.y + Math.round(40 * z), 26, '#4ADE80', hwPx, 1);
        ctx.fillStyle = '#94A3B8'; ctx.fillRect(cp.x - Math.round(16 * z), cp.y - Math.round(4 * z), Math.round(32 * z), Math.round(8 * z));
        ctx.fillStyle = '#4ADE80'; ctx.fillRect(cp.x - Math.round(8 * z), cp.y - Math.round(9 * z), Math.round(16 * z), Math.round(6 * z));
      } else {
        ctx.fillStyle = '#FACC15'; ctx.fillRect(cp.x - Math.round(6 * z), cp.y - Math.round(12 * z), Math.round(12 * z), Math.round(12 * z));
      }
    }
    for (const b of this.godBeams) {
      const bp = pt(b.gx, b.gy);
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.fillStyle = b.type === 'lightning' ? `rgba(254,240,138,${alpha.toFixed(2)})` : `rgba(118,185,0,${(alpha * 0.35).toFixed(2)})`;
      ctx.fillRect(bp.x - Math.round(8 * dpr), 0, Math.round(16 * dpr), bp.y);
    }
    for (const gc of this.goldCoins) {
      const gp = pt(gc.gx, gc.gy, gc.gz);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(gp.x - Math.round(3 * dpr), gp.y - Math.round(3 * dpr), Math.round(6 * dpr), Math.round(6 * dpr));
    }
    for (const sk of this.sparks) {
      const sp = pt(sk.gx, sk.gy, sk.gz);
      ctx.fillStyle = sk.color;
      ctx.fillRect(sp.x - Math.round(2 * dpr), sp.y - Math.round(2 * dpr), Math.round(4 * dpr), Math.round(4 * dpr));
    }
    ctx.textAlign = 'center';
    for (const pop of this.popups) {
      const pp = pt(pop.gx, pop.gy, pop.gz);
      ctx.font = `bold ${Math.round(12 * dpr)}px "JetBrains Mono", monospace`;
      ctx.strokeStyle = '#1E130A'; ctx.lineWidth = Math.round(3 * dpr);
      ctx.strokeText(pop.text, pp.x, pp.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pp.x, pp.y);
    }
    ctx.textAlign = 'left';

    // 10. (3-Tier Zone Nameplates already rendered cleanly in Step 6a right above dimming layer!)

    // 11. Interactive 200x200 Isometric Corner Minimap (Opus §5!)
    this.minimap.render(ctx, cw, ch, dpr, this.cam, this.actors, this.jensen, t);

    // 12. Studio Obsidian-Brass QUEST CLEAR Celebration Plaque
    if (this.celebrationTimer > 0) {
      const cy = Math.round(ch * 0.42);
      const bh = Math.round(44 * dpr);
      const bw = Math.min(cw - Math.round(40 * dpr), Math.round(520 * dpr));
      const bx = Math.round((cw - bw) / 2);
      ctx.fillStyle = 'rgba(9, 13, 21, 0.94)';
      ctx.fillRect(bx, cy - bh / 2, bw, bh);
      ctx.fillStyle = '#d4a853';
      ctx.fillRect(bx, cy - bh / 2, bw, Math.round(2.5 * dpr));
      ctx.fillRect(bx, cy + bh / 2 - Math.round(2.5 * dpr), bw, Math.round(2.5 * dpr));
      ctx.fillRect(bx, cy - bh / 2, Math.round(3 * dpr), bh);
      ctx.fillRect(bx + bw - Math.round(3 * dpr), cy - bh / 2, Math.round(3 * dpr), bh);
      ctx.font = `800 ${Math.round(16 * dpr)}px "Pretendard", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef3c7';
      ctx.fillText(`✦  ${this.celebrationTitle}  ✦`, cw / 2, cy + Math.round(5.5 * dpr));
      ctx.textAlign = 'left';
    }

    // 13. Crisp Bottom-Left Controls Hint & Bottom-Right 5-Hour Marathon Act Pill (hidden on mobile <520px!)
    if (cw >= 520 * dpr) {
      const barH = Math.round(20 * dpr);
      const barY = ch - barH - Math.round(6 * dpr);
      const hintTxt = `🧊 72×72 픽셀 성채 (${Math.round(this.cam.zoomLevel * 100)}%) │ 휠: 커서 줌 · 드래그/WASD: 이동 · 1~0/미니맵: 구역 점프 · Home: 전체`;
      ctx.font = `bold ${Math.round(10 * dpr)}px "Pretendard", "JetBrains Mono", sans-serif`;
      const hwHint = Math.ceil(ctx.measureText(hintTxt).width) + Math.round(14 * dpr);
      ctx.fillStyle = 'rgba(8, 12, 18, 0.84)';
      ctx.fillRect(Math.round(8 * dpr), barY, Math.min(cw - Math.round(16 * dpr), hwHint), barH);
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(hintTxt, Math.round(14 * dpr), barY + Math.round(14 * dpr));

      const act = this.marathon.getCurrentAct(t);
      const mins = Math.floor(this.marathon.getElapsedMinutes());
      const pillTxt = `${act.name} │ ⏱️ ${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m │ ⚡ #${this.marathon.eventCount}`;
      const pw = Math.ceil(ctx.measureText(pillTxt).width) + Math.round(14 * dpr);
      if (cw > hwHint + pw + 32 * dpr) {
        const px = cw - pw - Math.round(8 * dpr);
        ctx.fillStyle = 'rgba(8, 12, 20, 0.86)';
        ctx.fillRect(px, barY, pw, barH);
        ctx.strokeStyle = act.accent; ctx.lineWidth = Math.max(1, dpr);
        ctx.strokeRect(px + 0.5, barY + 0.5, pw - 1, barH - 1);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(pillTxt, px + Math.round(7 * dpr), barY + Math.round(14 * dpr));
      }
    }

    ctx.restore();
  }
}
