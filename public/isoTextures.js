// FOUNDRY GOD — Offscreen Pixel-Baked Procedural Texture & Chunk Engine (public/isoTextures.js)
// Implements Claude Opus Master Spec §4:
//  - World-continuous art-pixel (ap) texel shader (ZERO tile-edge seams, ZERO AA blur!)
//  - All 13 distinct floor materials + 8-frame water caustics + 6-frame dungeon lava + 4-frame conveyor
//  - 5 pixel-baked architectural wall styles (HQ_STONE, STEEL_BAY, DUNGEON, TIMBER_INN, CRYSTAL) + cliff skirts
//  - 16x16 tile offscreen chunk cache keyed by (chunkX, chunkY, hwPx) for steady 60fps at 1080p!

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// Fast deterministic integer hash & 2-octave value noise
export function ihash(x, y, seed = 1337) {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0);
}

function hash01(x, y, seed = 1337) {
  return (ihash(x, y, seed) & 0xFFFF) / 65536;
}

function vnoise(x, y, scale, seed = 1337) {
  const sx = x / scale, sy = y / scale;
  const x0 = Math.floor(sx), y0 = Math.floor(sy);
  const fx = sx - x0, fy = sy - y0;
  const a = hash01(x0, y0, seed), b = hash01(x0 + 1, y0, seed);
  const c = hash01(x0, y0 + 1, seed), d = hash01(x0 + 1, y0 + 1, seed);
  return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
}

function fbm(x, y, seed = 1337) {
  return vnoise(x, y, 8, seed) * 0.65 + vnoise(x, y, 4, seed + 71) * 0.35;
}

// Voronoi cell hash (7ap irregular stone blocks / cobblestone)
function voronoiCell(wx, wy, cellSize = 7, seed = 91) {
  const cx = Math.floor(wx / cellSize), cy = Math.floor(wy / cellSize);
  let bestD = 1e9, secondD = 1e9, bestId = 0;
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const nx = cx + ox, ny = cy + oy;
      const h = ihash(nx, ny, seed);
      const px = (nx + 0.15 + ((h & 255) / 255) * 0.7) * cellSize;
      const py = (ny + 0.15 + (((h >>> 8) & 255) / 255) * 0.7) * cellSize;
      const d = (wx - px) * (wx - px) + (wy - py) * (wy - py);
      if (d < bestD) { secondD = bestD; bestD = d; bestId = h; }
      else if (d < secondD) { secondD = d; }
    }
  }
  const edgeDist = Math.sqrt(secondD) - Math.sqrt(bestD);
  return { id: bestId, edge: edgeDist };
}

function hexRGB(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbTint(rgb, mul) {
  return [
    Math.max(0, Math.min(255, Math.round(rgb[0] * mul))),
    Math.max(0, Math.min(255, Math.round(rgb[1] * mul))),
    Math.max(0, Math.min(255, Math.round(rgb[2] * mul)))
  ];
}

// Pre-parsed RGB palettes matching Opus §4.2 exact color specs
const PAL = {
  woodHi: hexRGB('#A9774F'), woodMid: hexRGB('#8A5E3C'), woodLo: hexRGB('#6B452A'), woodLo2: hexRGB('#422918'), nail: hexRGB('#2A1A10'), woodHi2: hexRGB('#C99A72'),
  parqHi: hexRGB('#B58A55'), parqMid: hexRGB('#93683A'), parqLo: hexRGB('#6E4A26'),
  carpBase: hexRGB('#8E1B2E'), carpLo: hexRGB('#6B1222'), carpGold: hexRGB('#D9A441'), carpFringe: hexRGB('#E8C98A'),
  crysHi: hexRGB('#5B6478'), crysMid: hexRGB('#464E61'), crysLo: hexRGB('#343A4A'), crysLo2: hexRGB('#232836'),
  watHi: hexRGB('#4FC3F7'), watMid: hexRGB('#1E88C9'), watLo: hexRGB('#0D5A8C'), watCaus: hexRGB('#BFF3FF'), coping: hexRGB('#E6EEF5'),
  marbHi: hexRGB('#D8D2E4'), marbMid: hexRGB('#B8B0C8'), marbLo: hexRGB('#8E86A3'), marbVein: hexRGB('#7E7494'),
  theaterA: hexRGB('#1E2240'), theaterB: hexRGB('#171A33'),
  grassHi: hexRGB('#6FAE4E'), grassMid: hexRGB('#4F8A3A'), grassLo: hexRGB('#36672B'), grassDark: hexRGB('#264A1E'),
  cobHi: hexRGB('#A39A8C'), cobMid: hexRGB('#857C6F'), cobMoss: hexRGB('#4F7A3A'),
  flPink: hexRGB('#F9A8D4'), flYel: hexRGB('#FDE68A'), flWht: hexRGB('#FFFFFF'), flPurp: hexRGB('#C4B5FD'),
  cafeWht: hexRGB('#EDE6DA'), cafeBlk: hexRGB('#2E2A2A'), cafeGrout: hexRGB('#B8AE9F'),
  wcHi: hexRGB('#DDE7EE'), wcMid: hexRGB('#B9C8D3'), wcLo: hexRGB('#8FA3B2'), wcGrout: hexRGB('#7D8E9B'), wcHi2: hexRGB('#F5FAFD'),
  dunHi: hexRGB('#4A4458'), dunMid: hexRGB('#37324A'), dunLo: hexRGB('#25212F'), dunLo2: hexRGB('#17141F'),
  mossA: hexRGB('#3E5E36'), mossB: hexRGB('#567D44'),
  lavaHi: hexRGB('#FFB347'), lavaMid: hexRGB('#FF6A1A'), lavaLo: hexRGB('#7A1E0A'),
  stHi: hexRGB('#6B7686'), stMid: hexRGB('#4E5868'), stLo: hexRGB('#353D4B'), stLo2: hexRGB('#1F242E'), stHi2: hexRGB('#95A2B4'),
  hazYel: hexRGB('#F5C518'), hazYelWorn: hexRGB('#B89524'), hazBlk: hexRGB('#1A1A1A'),
  tavHi: hexRGB('#8E5E36'), tavMid: hexRGB('#6E4626'), tavLo: hexRGB('#4D2F18'), tavStain: hexRGB('#3A2110'),
  sandHi: hexRGB('#E2C48A'), sandMid: hexRGB('#C9A76A'), sandLo: hexRGB('#A6844E'),
  tarHi: hexRGB('#7C828C'), tarMid: hexRGB('#626872'), tarLo: hexRGB('#474C55'), tarWht: hexRGB('#EEF2F6'), tarYel: hexRGB('#EAB308'),
  corHi: hexRGB('#6A647A'), corMid: hexRGB('#534D63'), corLo: hexRGB('#3D384B'), corLo2: hexRGB('#2B2736')
};

const FLOWERS = [PAL.flPink, PAL.flYel, PAL.flWht, PAL.flPurp];

// Tiny 5x7 bitmap for runway number "11"
const RUNWAY_11 = [
  '0100010',
  '1100110',
  '0100010',
  '0100010',
  '0100010',
  '0100010',
  '1110111'
];

// ── WORLD-CONTINUOUS FLOOR TEXEL SHADER (u,v in [0..31], gx,gy tile coords) ──
export function shadeFloorTexel(mat, u, v, gx, gy, animFrame = 0) {
  const wx = gx * 32 + u;
  const wy = gy * 32 + v;

  if (mat === 'wood_office') {
    const plankId = Math.floor(wx / 8);
    const pu = ((wx % 8) + 8) % 8;
    const jointOff = (ihash(plankId, 11, 7) % 24) + 4;
    const pv = ((wy + jointOff) % 32 + 32) % 32;
    if (pu === 0 || pv === 0) return PAL.woodLo2;
    // Nails beside plank joint
    if ((pv === 2 || pv === 30) && (pu === 2 || pu === 6)) return PAL.nail;
    if ((pv === 3 || pv === 31) && (pu === 3 || pu === 7)) return PAL.woodHi2;
    if (pu === 1) return PAL.woodHi;
    // Wood knot (12% per plank-segment)
    const seg = Math.floor((wy + jointOff) / 32);
    const kh = ihash(plankId, seg, 33);
    if ((kh % 100) < 12) {
      const kx = 3 + (kh % 3), ky = 8 + ((kh >>> 4) % 16);
      const dx = pu - kx, dy = pv - ky;
      if (dx * dx + dy * dy <= 2) return (dx === 0 && dy === -1) ? PAL.woodHi : PAL.woodLo;
    }
    const g = vnoise(wx * 0.25, wy * 2.0, 4, 19);
    if (g > 0.64) return PAL.woodLo;
    return (ihash(plankId, seg, 5) & 1) ? PAL.woodMid : rgbTint(PAL.woodMid, 0.94);
  }

  if (mat === 'exec_parquet') {
    // Crimson & gold executive carpet in center of CEO hall (gx 23..34, gy 4..13)
    const inCarp = gx >= 23 && gx <= 34 && gy >= 4 && gy <= 13;
    if (inCarp) {
      const bx0 = 23 * 32, bx1 = 35 * 32 - 1, by0 = 4 * 32, by1 = 14 * 32 - 1;
      const dEdge = Math.min(wx - bx0, bx1 - wx, wy - by0, by1 - wy);
      // Fringe tassels on outer 2ap edge
      if (dEdge < 2) return ((wx + wy) & 1) === 0 ? PAL.carpFringe : PAL.parqMid;
      // 3ap gold embroidery border
      if (dEdge >= 4 && dEdge <= 6) return PAL.carpGold;
      // Corner gold diamond motif
      if (dEdge >= 9 && dEdge <= 13 && (((wx - bx0) < 22 || (bx1 - wx) < 22) && ((wy - by0) < 22 || (by1 - wy) < 22))) {
        if (((wx + wy) & 3) === 0) return PAL.carpGold;
      }
      return ((wx ^ wy) & 1) ? PAL.carpBase : PAL.carpLo;
    }
    // Herringbone 8x4 parquet
    const cellX = Math.floor(wx / 8), cellY = Math.floor(wy / 4);
    const lx = ((wx % 8) + 8) % 8, ly = ((wy % 4) + 4) % 4;
    if (lx === 0 || ly === 0) return PAL.parqLo;
    const tone = ((cellX + cellY) & 1) === 0;
    return tone ? PAL.parqHi : PAL.parqMid;
  }

  if (mat === 'crystal_lab') {
    // Circular/rounded 6x6 crystal water pool centered at (47.5, 8.5)
    const dxT = (gx + u / 32) - 47.5, dyT = (gy + v / 32) - 8.5;
    const dist = Math.hypot(dxT, dyT);
    if (dist < 3.45) {
      if (dist > 3.22) return PAL.coping; // 2ap white marble pool coping
      if (dist > 3.08) return PAL.watLo;  // inner shadow rim
      const phase = (animFrame / 8) * Math.PI * 2;
      const c = Math.abs(
        Math.sin(wx * 0.22 + phase) +
        Math.sin(wy * 0.19 - phase * 0.85) +
        Math.sin((wx + wy) * 0.14 + phase)
      );
      if (c < 0.34) return PAL.watCaus;
      if (c < 0.72) return PAL.watHi;
      return dist < 1.8 ? PAL.watMid : PAL.watLo;
    }
    // 16x16 stone slab floor
    const sx = wx & 15, sy = wy & 15;
    if (sx === 0 || sy === 0) return PAL.crysLo2;
    if (sx === 1 || sy === 1) return PAL.crysHi;
    return ((Math.floor(wx / 16) + Math.floor(wy / 16)) & 1) ? PAL.crysMid : PAL.crysLo;
  }

  if (mat === 'library_stone') {
    // Crimson/gold center aisle runner (gx 63..65, gy 5..15)
    if (gx >= 63 && gx <= 65 && gy >= 5 && gy <= 15) {
      const bx0 = 63 * 32, bx1 = 66 * 32 - 1;
      const dEdge = Math.min(wx - bx0, bx1 - wx);
      if (dEdge >= 2 && dEdge <= 4) return PAL.carpGold;
      return ((wx + wy) & 1) ? PAL.carpBase : PAL.carpLo;
    }
    // Dark navy cinema seating carpet (gx 60..69, gy 7..14)
    if (gx >= 60 && gx <= 69 && gy >= 7 && gy <= 14) {
      return (((wx & 1) ^ (wy & 1)) === 0) ? PAL.theaterA : PAL.theaterB;
    }
    // 24x24 veined lavender marble slabs
    const mx = ((wx % 24) + 24) % 24, my = ((wy % 24) + 24) % 24;
    if (mx === 0 || my === 0) return PAL.marbLo;
    const n = fbm(wx, wy, 202);
    if (Math.abs(n - 0.5) < 0.032) return PAL.marbVein;
    return n > 0.54 ? PAL.marbHi : PAL.marbMid;
  }

  if (mat === 'outdoor_grass') {
    // Curved 3-tile stone cobblestone path meandering through the garden
    const pathCenterX = 8.5 + Math.sin((gy + v / 32) * 0.28) * 2.8;
    const dPath = Math.abs((gx + u / 32) - pathCenterX);
    const inDeck = gx >= 4 && gx <= 11 && gy >= 26 && gy <= 32; // Wooden smoking patio deck!
    if (inDeck) {
      const pu = wx & 7;
      if (pu === 0 || (wy & 31) === 0) return PAL.woodLo2;
      return pu === 1 ? PAL.woodHi : PAL.woodMid;
    }
    if (dPath < 1.45) {
      const vor = voronoiCell(wx, wy, 6, 44);
      if (vor.edge < 0.85) return PAL.cobMoss;
      return (vor.id & 1) ? PAL.cobHi : PAL.cobMid;
    }
    // 2-octave lush grass patches + blades + pixel flowers
    const n = fbm(wx, wy, 55);
    const h = ihash(wx, wy, 77);
    if ((h % 1000) < 12) return FLOWERS[h & 3];
    if ((ihash(wx, wy - 1, 77) % 1000) < 12) return PAL.grassDark;
    if ((h % 100) < 6) return PAL.grassHi;
    return n > 0.58 ? PAL.grassHi : (n > 0.36 ? PAL.grassMid : PAL.grassLo);
  }

  if (mat === 'cafe_wood') {
    // West espresso bar checkered tile zone (gx 20..26, gy 21..27)
    if (gx >= 20 && gx <= 26 && gy >= 21 && gy <= 27) {
      const cx = wx & 7, cy = wy & 7;
      if (cx === 0 || cy === 0) return PAL.cafeGrout;
      const isWht = ((Math.floor(wx / 8) + Math.floor(wy / 8)) & 1) === 0;
      if (isWht && cx === 1 && cy === 1) return PAL.wcHi2;
      return isWht ? PAL.cafeWht : PAL.cafeBlk;
    }
    // 6ap warm oak planks
    const pIdx = Math.floor(wx / 6);
    const pu = ((wx % 6) + 6) % 6;
    if (pu === 0 || ((wy + (pIdx * 13)) & 31) === 0) return PAL.woodLo2;
    return pu === 1 ? PAL.woodHi : ((pIdx & 1) ? PAL.woodMid : rgbTint(PAL.woodMid, 0.93));
  }

  if (mat === 'wc_tile') {
    const tx = wx & 7, ty = wy & 7;
    if (tx === 0 || ty === 0) return PAL.wcGrout;
    if ((tx === 1 && ty <= 2) || (ty === 1 && tx <= 2)) return PAL.wcHi2;
    const cellH = ihash(wx >> 3, wy >> 3, 99);
    if ((cellH % 50) === 0 && tx === ty) return PAL.wcLo;
    return (cellH & 1) ? PAL.wcHi : PAL.wcMid;
  }

  if (mat === 'dungeon_stone') {
    // Lava crack channels flanking the 4x4 boss altar (gx 53..54 and 67..68, gy 25..36)
    const inLava = ((gx === 54 || gx === 67) && gy >= 25 && gy <= 36) || ((gy === 24 || gy === 37) && gx >= 55 && gx <= 66);
    if (inLava) {
      const flow = (wy + animFrame * 5) * 0.25;
      const n = vnoise(wx, wy + animFrame * 5, 5, 666);
      if (n > 0.68 || Math.sin(flow + wx * 0.2) > 0.72) return PAL.lavaHi;
      return n > 0.35 ? PAL.lavaMid : PAL.lavaLo;
    }
    const vor = voronoiCell(wx, wy, 7, 131);
    if (vor.edge < 0.75) return PAL.dunLo2;
    const mn = fbm(wx, wy, 313);
    if (mn > 0.64 && vor.edge < 2.2) return mn > 0.72 ? PAL.mossB : PAL.mossA;
    if ((vor.id % 7) === 0 && ((wx + wy) & 3) === 0 && vor.edge > 1.8) return PAL.dunLo2; // stone cracks
    const tShift = (vor.id % 3);
    return tShift === 0 ? PAL.dunHi : (tShift === 1 ? PAL.dunMid : PAL.dunLo);
  }

  if (mat === 'factory_steel') {
    // Perimeter 2-tile 45° yellow/black hazard stripes
    const isEdge = gx <= 2 || gx >= 17 || gy <= 43 || gy >= 60;
    if (isEdge) {
      const diag = ((wx + wy) & 7) < 4;
      if (!diag) return PAL.hazBlk;
      return fbm(wx, wy, 81) > 0.68 ? PAL.hazYelWorn : PAL.hazYel;
    }
    // L-shaped conveyor track (gx 4..5, gy 45..58 and gy 57..58, gx 4..13)
    const inConv = (gx === 4 && gy >= 45 && gy <= 57) || (gy === 57 && gx >= 4 && gx <= 13);
    if (inConv) {
      const slat = ((gx === 4 ? wy : wx) + animFrame * 4) & 7;
      if (slat === 0) return PAL.stHi;
      return slat < 3 ? PAL.stLo : PAL.stLo2;
    }
    // 16x16 riveted steel floor plates + grating holes
    const sx = wx & 15, sy = wy & 15;
    if (sx === 0 || sy === 0) return PAL.stLo2;
    // 4 corner rivets (2px inward)
    if ((sx === 2 || sx === 13) && (sy === 2 || sy === 13)) return PAL.stHi2;
    if ((sx === 3 || sx === 14) && (sy === 3 || sy === 14)) return PAL.stLo2;
    // Industrial grating perforations in mid bay
    if (gx >= 8 && gx <= 15 && gy >= 47 && gy <= 54 && (sx & 1) === 0 && (sy & 1) === 0) return PAL.stLo2;
    return ((Math.floor(wx / 16) + Math.floor(wy / 16)) & 1) ? PAL.stMid : PAL.stLo;
  }

  if (mat === 'tavern_plank') {
    const pIdx = Math.floor(wx / 10);
    const pu = ((wx % 10) + 10) % 10;
    const jOff = (ihash(pIdx, 3, 22) % 24) + 4;
    const pv = ((wy + jOff) % 32 + 32) % 32;
    if (pu === 0 || pv === 0) return PAL.woodLo2;
    if ((pv === 2 || pv === 30) && (pu === 2 || pu === 7)) return PAL.nail;
    if (fbm(wx, wy, 404) > 0.78) return PAL.tavStain; // ale stains
    const tone = ihash(pIdx, Math.floor((wy + jOff) / 32), 17) % 3;
    return tone === 0 ? PAL.tavHi : (tone === 1 ? PAL.tavMid : PAL.tavLo);
  }

  if (mat === 'arena_sand') {
    // 9x9 circular packed sand combat arena centered at (48, 52), surrounded by grass verge
    const dx = (gx + u / 32) - 48, dy = (gy + v / 32) - 52;
    const d = Math.hypot(dx, dy);
    if (d > 5.8) {
      const gn = fbm(wx, wy, 55);
      return gn > 0.56 ? PAL.grassHi : (gn > 0.36 ? PAL.grassMid : PAL.grassLo);
    }
    // Concentric rake rings every 2 tiles
    if (Math.abs((d % 2) - 1.0) < 0.045) return PAL.sandLo;
    // Footprints inside central ring
    if (d < 4.5 && (ihash(wx >> 3, wy >> 3, 512) % 20) === 0 && ((wx & 7) >= 2 && (wx & 7) <= 4 && (wy & 7) >= 3 && (wy & 7) <= 4)) {
      return PAL.sandLo;
    }
    const sn = vnoise(wx, wy, 4, 88);
    if ((ihash(wx, wy, 99) & 15) === 0) return PAL.sandHi;
    return sn > 0.56 ? PAL.sandHi : (sn > 0.32 ? PAL.sandMid : PAL.sandLo);
  }

  if (mat === 'tarmac_pad') {
    // Runway centerline (gx 63..64, gy 51..69), piano keys (gy 68..69), "11" marking (gy 65..66), yellow sidelines (gx 61, 66)
    if (gy >= 51 && gy <= 69) {
      if ((gx === 61 && u >= 28) || (gx === 66 && u <= 3)) return PAL.tarYel;
      // Dashed centerline
      if (gx === 64 && u <= 2 && ((wy % 10) < 6)) return PAL.tarWht;
      // Piano-key threshold stripes at south end
      if (gy === 69 && gx >= 62 && gx <= 65 && ((wx & 3) < 2) && v >= 8 && v <= 26) return PAL.tarWht;
      // Runway number "11"
      if (gy === 66 && gx === 64 && u >= 4 && u < 18 && v >= 6 && v < 20) {
        const bx = Math.floor((u - 4) / 2), by = Math.floor((v - 6) / 2);
        if (RUNWAY_11[by]?.[bx] === '1') return PAL.tarWht;
      }
    }
    const sx = wx & 15, sy = wy & 15;
    if (sx === 0 || sy === 0) return PAL.tarLo;
    const n = fbm(wx, wy, 707);
    return n > 0.62 ? PAL.tarHi : (n > 0.34 ? PAL.tarMid : PAL.tarLo);
  }

  // Default: corridor & grand central plaza mosaic
  const dxP = (gx + u / 32) - 34.5, dyP = (gy + v / 32) - 39;
  const dP = Math.hypot(dxP, dyP);
  if (gx >= 19 && gx <= 50 && gy >= 37 && gy <= 41 && dP < 3.6) {
    if (Math.abs((dP % 0.9) - 0.45) < 0.08) return PAL.carpGold;
    return (((Math.floor(dP * 3) + Math.floor(Math.atan2(dyP, dxP) * 4)) & 1) === 0) ? PAL.corHi : PAL.corLo;
  }
  const row = wy >> 3;
  const bx = (wx + (row & 1) * 8) & 15, by = wy & 7;
  if (bx === 0 || by === 0) return PAL.corLo2;
  if (bx === 1 || by === 1) return PAL.corHi;
  return (ihash(wx >> 4, row, 42) & 1) ? PAL.corMid : PAL.corLo;
}

// ── PRE-BAKE ANIMATED SINGLE-TILE OVERLAYS (Water Caustics 8f, Dungeon Lava 6f, Conveyor 4f) ──
const animTileCache = new Map();

export function getAnimatedFloorTile(mat, gx, gy, hwPx, frame) {
  const hhPx = hwPx >> 1;
  // Variant bucket keeps memory small while preserving world-continuous motion
  const vx = gx & 3, vy = gy & 3;
  const key = `${mat}|${vx}|${vy}|${hwPx}|${frame}`;
  const hit = animTileCache.get(key);
  if (hit) return hit;

  const w = hwPx * 2, h = hhPx * 2;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;

  for (let py = 0; py < h; py++) {
    const dy = (py + 0.5 - hhPx) / hhPx;
    for (let px = 0; px < w; px++) {
      const dx = (px + 0.5 - hwPx) / hwPx;
      if (Math.abs(dx) + Math.abs(dy) > 1.005) continue;
      const u = Math.max(0, Math.min(31, Math.floor((dx + dy + 1) * 16)));
      const v = Math.max(0, Math.min(31, Math.floor((dy - dx + 1) * 16)));
      const col = shadeFloorTexel(mat, u, v, gx, gy, frame);
      const idx = (py * w + px) * 4;
      data[idx] = col[0]; data[idx + 1] = col[1]; data[idx + 2] = col[2]; data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  if (animTileCache.size > 420) animTileCache.clear();
  animTileCache.set(key, c);
  return c;
}

// ── PIXEL-BAKED ARCHITECTURAL WALL FACE CACHE (5 Styles, ZERO CSS Gradients!) ──
const wallCache = new Map();

export function getWallSprite(style, hAp, hwPx, hasWindow = false, hasTorch = false) {
  const key = `${style}|${hAp}|${hwPx}|${hasWindow ? 1 : 0}|${hasTorch ? 1 : 0}`;
  const hit = wallCache.get(key);
  if (hit) return hit;

  const hhPx = hwPx >> 1;
  const k = Math.max(1, hwPx / 16);
  const bh = Math.max(4, Math.round(hAp * k));
  const w = hwPx * 2 + 2;
  const h = bh + hhPx * 2 + 4;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const cx = hwPx + 1;
  const baseY = bh + hhPx + 1;

  const STYLES = {
    HQ_STONE:   { top: hexRGB('#8C83A3'), topHi: hexRGB('#B4ABC9'), l: hexRGB('#423B59'), r: hexRGB('#5C537A'), mortar: hexRGB('#221E30'), trim: hexRGB('#2D273D') },
    STEEL_BAY:  { top: hexRGB('#7B899C'), topHi: hexRGB('#A4B2C4'), l: hexRGB('#2B3547'), r: hexRGB('#3E4C63'), mortar: hexRGB('#181E29'), trim: hexRGB('#D9A418') },
    DUNGEON:    { top: hexRGB('#5B546B'), topHi: hexRGB('#78708C'), l: hexRGB('#242030'), r: hexRGB('#363047'), mortar: hexRGB('#12101A'), trim: hexRGB('#3E5E36') },
    TIMBER_INN: { top: hexRGB('#B5855A'), topHi: hexRGB('#D6A97D'), l: hexRGB('#52351F'), r: hexRGB('#754E30'), mortar: hexRGB('#2B1B0F'), trim: hexRGB('#3E2614') },
    CRYSTAL:    { top: hexRGB('#8BA6C9'), topHi: hexRGB('#BCE0FF'), l: hexRGB('#2A3B57'), r: hexRGB('#3F577D'), mortar: hexRGB('#192538'), trim: hexRGB('#7DD3FC') }
  };
  const S = STYLES[style] || STYLES.HQ_STONE;

  const setP = (x, y, rgb) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const i = (y * w + x) * 4;
    d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
  };

  // 1. Top Cap Molded Stone Diamond
  for (let py = 0; py < hhPx * 2; py++) {
    const dy = (py + 0.5 - hhPx) / hhPx;
    for (let px = 0; px < hwPx * 2; px++) {
      const dx = (px + 0.5 - hwPx) / hwPx;
      if (Math.abs(dx) + Math.abs(dy) > 1.005) continue;
      const onRim = Math.abs(dx) + Math.abs(dy) > 0.86 && dy < 0.1;
      setP(px + 1, py + 1, onRim ? S.topHi : S.top);
    }
  }

  // 2. Left & Right Extruded Pixel-Textured Faces
  for (let sx = -hwPx; sx <= hwPx; sx++) {
    const isLeft = sx < 0;
    const frac = Math.abs(sx) / hwPx; // 0 at center corner, 1 at outer corner
    const topEdgeY = Math.round((baseY - bh) + (1 - frac) * hhPx);
    const botEdgeY = topEdgeY + bh;
    const apX = Math.floor(frac * 16);

    for (let py = topEdgeY; py <= botEdgeY; py++) {
      const apY = Math.floor(((py - topEdgeY) / Math.max(1, bh)) * hAp);
      let col = isLeft ? S.l : S.r;

      // Top 3ap cap molding / bottom 3ap baseboard AO
      if (apY < 3) col = isLeft ? rgbTint(S.l, 1.18) : rgbTint(S.r, 1.18);
      else if (apY >= hAp - 3) col = S.mortar;
      else if (style === 'HQ_STONE') {
        const row = apY >> 3;
        const bx = (apX + (row & 1) * 4) & 7;
        if ((apY & 7) === 0 || bx === 0) col = S.mortar;
        else if (((ihash(apX >> 3, row, 12) & 3) === 0)) col = rgbTint(col, 1.08);
      } else if (style === 'STEEL_BAY') {
        if ((apX & 3) === 0) col = rgbTint(col, 1.16);
        else if ((apX & 3) === 2) col = S.mortar;
        if (apY >= hAp - 6 && apY < hAp - 3 && ((apX + apY) & 3) < 2) col = S.trim; // industrial hazard base strip
      } else if (style === 'TIMBER_INN') {
        if ((apY % 6) === 0) col = S.mortar;
        else if ((apY % 6) === 1) col = rgbTint(col, 1.18);
      } else if (style === 'DUNGEON') {
        const mn = fbm(apX * 2, apY * 2, 313);
        if ((apY % 7) === 0 || ((apX + (apY >> 2) * 3) % 7) === 0) col = S.mortar;
        else if (apY < 10 && mn > 0.56) col = S.trim; // dripping dungeon moss
      } else if (style === 'CRYSTAL') {
        if (apY === Math.floor(hAp * 0.5) || apY === Math.floor(hAp * 0.5) + 1) col = S.trim; // glowing cyan rune line!
        else if ((apY & 7) === 0) col = S.mortar;
      }

      // Window inset on right-facing wall (12x16ap scaled to fit hAp)
      if (!isLeft && hasWindow && apX >= 3 && apX <= 12 && apY >= 5 && apY <= Math.min(hAp - 5, 16)) {
        if (apX === 3 || apX === 12 || apY === 5 || apY === Math.min(hAp - 5, 16)) col = S.topHi;
        else col = (apX + apY === 14 || apX + apY === 17) ? PAL.wcHi2 : (style === 'TIMBER_INN' ? PAL.lavaHi : PAL.watHi);
      }

      // Dungeon Wall Torch Bracket on right-facing wall
      if (!isLeft && hasTorch && apX >= 6 && apX <= 9 && apY >= 7 && apY <= 13) {
        if (apY <= 9) col = (apX === 7 || apX === 8) ? PAL.lavaHi : PAL.lavaMid;
        else col = PAL.stLo2;
      }

      setP(cx + sx, py, col);
    }
  }

  ctx.putImageData(img, 0, 0);
  const res = { canvas: c, anchorX: cx, anchorY: baseY };
  if (wallCache.size > 240) wallCache.clear();
  wallCache.set(key, res);
  return res;
}

// ── 16x16 TILE OFFSCREEN CHUNK FLOOR BAKER (Zero Seams + 60fps Performance!) ──
export class IsoChunkCache {
  constructor() {
    this.chunks = new Map(); // key -> { canvas, ox, oy, hwPx }
    this.lastHwPx = 0;
  }

  clear() {
    this.chunks.clear();
  }

  // Draws all visible 16x16 chunks (lazily baking max 4 chunks/frame on zoom change for stutter-free UX!)
  renderVisibleChunks(ctx, gridW, gridH, roomMap, zoneCatalog, cam, cw, ch) {
    const hwPx = cam.hwPx;
    const hhPx = cam.hhPx;
    if (this.lastHwPx !== hwPx) {
      // Keep previous cache cleared when integer hwPx settles
      this.chunks.clear();
      this.lastHwPx = hwPx;
    }

    const CHUNK = 16;
    const numC = Math.ceil(gridW / CHUNK);
    let bakedThisFrame = 0;

    for (let cy = 0; cy < numC; cy++) {
      for (let cx = 0; cx < numC; cx++) {
        const gx0 = cx * CHUNK, gy0 = cy * CHUNK;
        const gx1 = Math.min(gridW - 1, gx0 + CHUNK - 1);
        const gy1 = Math.min(gridH - 1, gy0 + CHUNK - 1);

        // Quick bounding box viewport cull in device px!
        const pTop = cam.isoToScreen(gx0, gy0, 56);
        const pBot = cam.isoToScreen(gx1 + 1, gy1 + 1, -36);
        const pLeft = cam.isoToScreen(gx0, gy1 + 1, 0);
        const pRight = cam.isoToScreen(gx1 + 1, gy0, 0);
        if (pRight.x < -hwPx * 4 || pLeft.x > cw + hwPx * 4 || pBot.y < -hhPx * 6 || pTop.y > ch + hhPx * 6) continue;

        const key = `${cx}|${cy}|${hwPx}`;
        let entry = this.chunks.get(key);
        if (!entry) {
          if (bakedThisFrame >= 6 && this.chunks.size > 0) continue; // cap bake work/frame
          entry = this.bakeChunk(gx0, gy0, gx1, gy1, gridW, gridH, roomMap, zoneCatalog, hwPx, hhPx);
          this.chunks.set(key, entry);
          bakedThisFrame++;
        }
        if (entry && entry.canvas) {
          const anchor = cam.isoToScreen(gx0, gy0, 0);
          ctx.drawImage(entry.canvas, Math.round(anchor.x - entry.anchorX), Math.round(anchor.y - entry.anchorY));
        }
      }
    }
  }

  bakeChunk(gx0, gy0, gx1, gy1, gridW, gridH, roomMap, zoneCatalog, hwPx, hhPx) {
    const zoom = hwPx / 16;
    const tw = gx1 - gx0 + 1;
    const th = gy1 - gy0 + 1;
    const maxLift = Math.ceil(56 * zoom) + 8;
    const maxDrop = Math.ceil(86 * zoom) + 12;
    const width = (tw + th) * hwPx + 6;
    const height = (tw + th) * hhPx + maxLift + maxDrop;
    const anchorX = th * hwPx + 3;
    const anchorY = maxLift;

    const c = makeCanvas(width, height);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(width, height);
    const data = img.data;

    const getR = (gx, gy) => (gx < 0 || gy < 0 || gx >= gridW || gy >= gridH) ? 0 : roomMap[gy * gridW + gx];
    const getZ = (r) => zoneCatalog[r]?.floorZ ?? 0;

    const setPx = (x, y, rgb, alpha = 255) => {
      if (x < 0 || x >= width || y < 0 || y >= height) return;
      const idx = (y * width + x) * 4;
      if (alpha >= 255 || data[idx + 3] === 0) {
        data[idx] = rgb[0]; data[idx + 1] = rgb[1]; data[idx + 2] = rgb[2]; data[idx + 3] = alpha;
      } else {
        const a = alpha / 255, ia = 1 - a;
        data[idx] = Math.round(rgb[0] * a + data[idx] * ia);
        data[idx + 1] = Math.round(rgb[1] * a + data[idx + 1] * ia);
        data[idx + 2] = Math.round(rgb[2] * a + data[idx + 2] * ia);
        data[idx + 3] = 255;
      }
    };

    // Painter's order inside chunk (back to front)
    for (let sum = 0; sum <= (tw - 1) + (th - 1); sum++) {
      for (let lx = 0; lx < tw; lx++) {
        const ly = sum - lx;
        if (ly < 0 || ly >= th) continue;
        const gx = gx0 + lx, gy = gy0 + ly;
        const room = getR(gx, gy);
        if (room === 0) continue;
        const zm = zoneCatalog[room];
        const fz = zm.floorZ ?? 0;
        const mat = zm.mat || 'corridor';

        const cx = anchorX + (lx - ly) * hwPx;
        const cy = anchorY + (lx + ly) * hhPx - Math.round(fz * zoom);

        // 1. Pixel-baked Cliff / Terrace Foundation Skirt (if higher than front-left or front-right neighbor!)
        const nL = getR(gx, gy + 1);
        const nR = getR(gx + 1, gy);
        const fzL = nL ? getZ(nL) : (fz - 28);
        const fzR = nR ? getZ(nR) : (fz - 28);
        const isGrass = mat === 'outdoor_grass' || mat === 'arena_sand';

        const drawSkirtFace = (side, dropAp) => {
          const dropPx = Math.min(Math.round(78 * zoom), Math.round(dropAp * zoom));
          if (dropPx <= 0) return;
          const baseCol = isGrass
            ? (side === 'L' ? [74, 53, 38] : [92, 66, 46])
            : (side === 'L' ? [38, 33, 52] : [52, 46, 70]);
          const mortarCol = isGrass ? [42, 28, 18] : [18, 15, 26];
          for (let sx = 0; sx <= hwPx; sx++) {
            const px = side === 'L' ? (cx - hwPx + sx) : (cx + sx);
            const yTop = side === 'L'
              ? Math.round(cy + (sx / hwPx) * hhPx)
              : Math.round(cy + hhPx - (sx / hwPx) * hhPx);
            for (let dy = 0; dy <= dropPx; dy++) {
              const apY = Math.floor(dy / zoom);
              const ditherDark = dy > dropPx * 0.65 && (((px + dy) & 1) === 0);
              let col = baseCol;
              if (isGrass && apY < 2) col = PAL.grassMid; // grass overhang lip!
              else if (!isGrass && apY < 2) col = [108, 100, 128]; // top cap highlight
              else if ((apY % 8) === 0) col = mortarCol; // stone course seam
              else if (ditherDark) col = mortarCol;
              setPx(px, yTop + dy, col);
            }
          }
        };
        if (fz > fzL) drawSkirtFace('L', fz - fzL);
        if (fz > fzR) drawSkirtFace('R', fz - fzR);

        // 2. Floor Diamond Per-Pixel Texel Shader (world-continuous, zero tile seams!)
        const nN = getR(gx, gy - 1);
        const nW = getR(gx - 1, gy);
        const hasWall = !!zm.wall && (zm.wallH ?? 0) > 0;
        const aoN = (nN !== room && hasWall) || (nN && getZ(nN) > fz + 2);
        const aoW = (nW !== room && hasWall) || (nW && getZ(nW) > fz + 2);

        for (let py = -hhPx; py <= hhPx; py++) {
          const dy = py / hhPx;
          const maxDx = Math.floor((1 - Math.abs(dy)) * hwPx);
          for (let px = -maxDx; px <= maxDx; px++) {
            const dx = px / hwPx;
            const u = Math.max(0, Math.min(31, Math.floor((dx + dy + 1) * 16)));
            const v = Math.max(0, Math.min(31, Math.floor((dy - dx + 1) * 16)));
            let col = shadeFloorTexel(mat, u, v, gx, gy, 0);

            // Soft Ambient Occlusion band along back walls & taller terraces (6ap deep)
            if ((aoN && v < 7) || (aoW && u < 7)) {
              col = rgbTint(col, 0.72);
            }
            // Crisp 1px terrace rim light on exposed south-west / south-east cliffs
            if ((fz > fzL && v >= 30) || (fz > fzR && u >= 30)) {
              col = rgbTint(col, 1.15);
            }
            setPx(cx + px, cy + py, col);
          }
        }
      }
    }

    ctx.putImageData(img, 0, 0);
    return { canvas: c, anchorX, anchorY, hwPx };
  }
}
