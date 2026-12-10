// FOUNDRY GOD — Archipelago 13 Bespoke Architectural Outer Wall Styles + Front Rails (public/archipelago/archWalls.js)
// Implements Claude Opus 5.5 ARCHIPELAGO_WORLD_SPEC.md §4 (ZERO vector curves/gradients/stroke!):
//  - All 13 distinct architectural back-wall styles (merlons, glass curtain walls, teak brass bulwarks,
//    open marble colonnades, art-deco sunburst gold, striped stucco cafe awnings, copper portholes,
//    jagged obsidian sawtooth, spinning RTX green cooling fans, timber log gables, 2-tier sandstone colosseum,
//    wrought-iron garden hedges, SF armor with cyan LED chase!)
//  - Low front railings (<= 10ap) so cliff silhouettes stay visible without obscuring agents.

import { hash2 } from './archLayout.js';

const wallCache = new Map();

function hexRGB(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function tint(rgb, m) {
  return [
    Math.max(0, Math.min(255, Math.round(rgb[0] * m))),
    Math.max(0, Math.min(255, Math.round(rgb[1] * m))),
    Math.max(0, Math.min(255, Math.round(rgb[2] * m)))
  ];
}

const WALL_PAL = {
  FORTRESS_BATTLEMENT: { top: hexRGB('#968CAA'), hi: hexRGB('#BFB6D4'), l: hexRGB('#49425D'), r: hexRGB('#645B7F'), line: hexRGB('#241F32'), acc: hexRGB('#76B900') },
  GLASS_CURTAIN_NEON:  { top: hexRGB('#22D3EE'), hi: hexRGB('#E0F2FE'), l: hexRGB('#162B54'), r: hexRGB('#264A8A'), line: hexRGB('#0B1228'), acc: hexRGB('#F472B6') },
  AIRSHIP_WOOD_BRASS:  { top: hexRGB('#D9A441'), hi: hexRGB('#FFE08A'), l: hexRGB('#5B391E'), r: hexRGB('#8A5A32'), line: hexRGB('#2B180B'), acc: hexRGB('#FFE08A') },
  MARBLE_COLONNADE:    { top: hexRGB('#E2DCEB'), hi: hexRGB('#FFFFFF'), l: hexRGB('#9C94B2'), r: hexRGB('#C4BBD6'), line: hexRGB('#5B5470'), acc: hexRGB('#7DD3FC') },
  ARTDECO_GOLD:        { top: hexRGB('#D9A441'), hi: hexRGB('#FEF08A'), l: hexRGB('#1C1628'), r: hexRGB('#2B223C'), line: hexRGB('#0D0A14'), acc: hexRGB('#FDE047') },
  CAFE_STUCCO_AWNING:  { top: hexRGB('#E87D9C'), hi: hexRGB('#FFF5F7'), l: hexRGB('#C7B7A3'), r: hexRGB('#E8DDD0'), line: hexRGB('#8C7662'), acc: hexRGB('#EC4899') },
  COPPER_PORTHOLE:     { top: hexRGB('#D48952'), hi: hexRGB('#F5B885'), l: hexRGB('#753E1E'), r: hexRGB('#A85E32'), line: hexRGB('#3D1E0C'), acc: hexRGB('#4FA38A') },
  OBSIDIAN_SAWTOOTH:   { top: hexRGB('#4C3466'), hi: hexRGB('#7E5AA6'), l: hexRGB('#18111F'), r: hexRGB('#2A1E36'), line: hexRGB('#0B070F'), acc: hexRGB('#FF6A1A') },
  STEEL_FANS_PIPES:    { top: hexRGB('#7D8B9E'), hi: hexRGB('#B3C0D1'), l: hexRGB('#2B3547'), r: hexRGB('#415069'), line: hexRGB('#171D28'), acc: hexRGB('#76B900') },
  TIMBER_GABLE:        { top: hexRGB('#B57B48'), hi: hexRGB('#E2A874'), l: hexRGB('#52321A'), r: hexRGB('#784A28'), line: hexRGB('#2A170B'), acc: hexRGB('#FBBF24') },
  COLOSSEUM_ARCADE:    { top: hexRGB('#E2C48A'), hi: hexRGB('#F8E4B8'), l: hexRGB('#9A7B4A'), r: hexRGB('#C4A166'), line: hexRGB('#544022'), acc: hexRGB('#B91C1C') },
  IRON_FENCE_HEDGE:    { top: hexRGB('#5DA642'), hi: hexRGB('#87CF68'), l: hexRGB('#284D20'), r: hexRGB('#3E7330'), line: hexRGB('#18211B'), acc: hexRGB('#FACC15') },
  SF_ARMOR_LED:        { top: hexRGB('#9AA3B5'), hi: hexRGB('#DCE3EC'), l: hexRGB('#3E4556'), r: hexRGB('#5D677D'), line: hexRGB('#1B202C'), acc: hexRGB('#38BDF8') }
};

export function getArchWallSprite(style, hAp, hwPx, variant = 0, animFrame = 0, isFrontRail = false) {
  const actualH = isFrontRail ? Math.min(10, Math.max(6, hAp)) : hAp;
  const f = (style === 'STEEL_FANS_PIPES' || style === 'GLASS_CURTAIN_NEON' || style === 'ARTDECO_GOLD' || style === 'SF_ARMOR_LED' || style === 'OBSIDIAN_SAWTOOTH')
    ? (animFrame & 3)
    : 0;
  const v = variant & 3;
  const key = `${style}|${actualH}|${hwPx}|${v}|${f}|${isFrontRail ? 1 : 0}`;
  const hit = wallCache.get(key);
  if (hit) return hit;

  const hhPx = hwPx >> 1;
  const k = Math.max(0.5, hwPx / 16);
  const bh = Math.max(4, Math.round(actualH * k));
  const w = hwPx * 2 + 2;
  const h = bh + hhPx * 2 + 4;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;
  const cx = hwPx + 1;
  const baseY = bh + hhPx + 1;
  const S = WALL_PAL[style] || WALL_PAL.FORTRESS_BATTLEMENT;

  const setP = (x, y, rgb, a = 255) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const i = (y * w + x) * 4;
    data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; data[i + 3] = a;
  };

  // Optional jagged sawtooth / battlement height modulation across tile width
  const topCutAt = (apX) => {
    if (isFrontRail) return 0;
    if (style === 'FORTRESS_BATTLEMENT') return (apX >= 5 && apX <= 10) ? 5 : 0; // crenellated merlon gap!
    if (style === 'OBSIDIAN_SAWTOOTH') {
      const tooth = Math.abs((apX % 8) - 4) * 2 + ((v & 1) ? 2 : 0);
      return tooth;
    }
    if (style === 'IRON_FENCE_HEDGE' && (v & 1) === 0) return (apX % 4 === 0) ? 0 : 4;
    return 0;
  };

  // 1. Top Cap Diamond (skipped for open gaps)
  for (let py = 0; py < hhPx * 2; py++) {
    const dy = (py + 0.5 - hhPx) / hhPx;
    for (let px = 0; px < hwPx * 2; px++) {
      const dx = (px + 0.5 - hwPx) / hwPx;
      if (Math.abs(dx) + Math.abs(dy) > 1.005) continue;
      const apX = Math.floor(((dx + 1) * 0.5) * 16);
      if (topCutAt(apX) > 2) continue;
      const onRim = Math.abs(dx) + Math.abs(dy) > 0.84 && dy < 0.15;
      setP(px + 1, py + 1 + Math.round(topCutAt(apX) * k), onRim ? S.hi : S.top);
    }
  }

  // 2. Left & Right Pixel-Textured Architectural Faces
  for (let sx = -hwPx; sx <= hwPx; sx++) {
    const isLeft = sx < 0;
    const frac = Math.abs(sx) / hwPx;
    const apX = Math.floor(frac * 16);
    const cutAp = topCutAt(apX);
    const topEdgeY = Math.round((baseY - bh) + (1 - frac) * hhPx + cutAp * k);
    const botEdgeY = Math.round(baseY + (1 - frac) * hhPx);

    for (let py = topEdgeY; py <= botEdgeY; py++) {
      const apY = Math.floor(((py - (baseY - bh) - (1 - frac) * hhPx) / Math.max(1, bh)) * actualH);
      let col = isLeft ? S.l : S.r;
      let alpha = 255;

      // Bespoke architectural style rules (13 styles!)
      if (isFrontRail) {
        if (apY < 2) col = S.hi;
        else if (style === 'IRON_FENCE_HEDGE' || style === 'COLOSSEUM_ARCADE' || style === 'MARBLE_COLONNADE') {
          if ((apX % 4) !== 0 && apY > 2 && apY < actualH - 2) { alpha = 0; }
        } else if (style === 'GLASS_CURTAIN_NEON') {
          if (apY > 1 && apY < actualH - 1) { col = S.r; alpha = 155; }
        } else if (style === 'STEEL_FANS_PIPES' && apY >= 2 && apY <= 4) {
          col = ((apX + apY) & 3) < 2 ? [245, 197, 24] : [26, 26, 26]; // hazard yellow/black rail!
        }
      } else if (style === 'FORTRESS_BATTLEMENT') {
        const row = apY >> 3;
        const bx = (apX + (row & 1) * 4) & 7;
        if ((apY & 7) === 0 || bx === 0) col = S.line;
        if (apX === 8 && apY >= 9 && apY <= 15) col = S.line; // arrow slit!
      } else if (style === 'GLASS_CURTAIN_NEON') {
        if (apX === 0 || apX === 8 || apY === 0 || apY === actualH - 1) col = S.line;
        else if (apX === 1 || apX === 15) col = f % 2 === 0 ? S.top : S.acc; // neon corner edge!
        else if (((apY + f * 6) % 24) < 3) col = tint(S.r, 1.45); // rising hologram scan band!
        else if ((apX + apY) % 11 === 0) col = S.hi; // diagonal glass glint
      } else if (style === 'AIRSHIP_WOOD_BRASS') {
        if (apY < 2) col = S.hi; // brass caprail
        else if (apY % 4 === 0) col = S.line;
        if (!isLeft && v === 0 && apX >= 6 && apX <= 10 && apY >= 5 && apY <= 9) {
          const d2 = (apX - 8) ** 2 + (apY - 7) ** 2;
          if (d2 <= 4) col = d2 <= 2 ? [255, 224, 138] : S.top; // glowing brass porthole!
        }
      } else if (style === 'MARBLE_COLONNADE') {
        // Open colonnade: pillars at edges, SKY visible between!
        if (apY < 5) col = apY === 2 ? S.acc : S.top; // entablature + glowing cyan rune strip!
        else if (apY >= actualH - 4) col = S.l;
        else if (apX >= 4 && apX <= 11) { alpha = 0; } // OPEN AIR between columns!
        else if (apX === 2 || apX === 13) col = S.hi; // fluted column highlight
      } else if (style === 'ARTDECO_GOLD') {
        if (apY < 4) col = ((apX + f) % 3 === 0) ? S.hi : S.top; // chasing gold marquee bulbs!
        else if (apX === 4 || apX === 8 || apX === 12) col = S.top; // gold Art-Deco sunburst fins!
        else if (apY >= actualH - 3) col = S.top;
      } else if (style === 'CAFE_STUCCO_AWNING') {
        if (apY < 7) col = ((apX >> 2) & 1) === 0 ? S.acc : [255, 245, 247]; // pink/white striped awning!
        else if (apY === 7) col = S.line;
        else if (hash2(apX, apY, 91) > 0.85) col = tint(col, 0.92);
      } else if (style === 'COPPER_PORTHOLE') {
        if (apY % 8 === 0) col = S.line;
        if (hash2(apX >> 1, apY >> 1, 77) > 0.78) col = S.acc; // verdigris patina patches!
        if (!isLeft && apX >= 5 && apX <= 11 && apY >= 8 && apY <= 15) {
          const d2 = (apX - 8) ** 2 + (apY - 11.5) ** 2;
          if (d2 <= 9) col = d2 <= 4 ? [125, 211, 252] : S.hi; // cyan submarine porthole!
        }
      } else if (style === 'OBSIDIAN_SAWTOOTH') {
        if (apX === 1 || apX === 2) col = S.hi; // purple obsidian glint!
        if (((apX * 3 + apY) % 13 === 0) && apY > 8) {
          col = (f % 2 === 0) ? [255, 179, 71] : [255, 106, 26]; // pulsing lava cracks!
        }
      } else if (style === 'STEEL_FANS_PIPES') {
        if ((apX & 3) === 0) col = tint(col, 1.15);
        if (apY >= actualH - 5 && apY < actualH - 2) col = ((apX + apY) & 3) < 2 ? [245, 197, 24] : [20, 20, 20];
        // Exposed Spinning RTX Green Cooling Fan on every 2nd wall tile!
        if (!isLeft && (v & 1) === 0 && apX >= 3 && apX <= 13 && apY >= 6 && apY <= 22) {
          const dx = apX - 8, dy = (apY - 14) * 0.7;
          const r2 = dx * dx + dy * dy;
          if (r2 <= 25) {
            if (r2 <= 4) col = S.acc; // glowing NVIDIA green hub!
            else {
              const ang = Math.atan2(dy, dx) + f * 0.78;
              col = (Math.sin(ang * 4) > 0) ? [90, 104, 122] : [18, 24, 34];
            }
          }
        }
      } else if (style === 'TIMBER_GABLE') {
        if (apY < 5) col = tint(S.top, 0.85); // overhanging eave roof!
        else if (apY % 5 === 0) col = S.line;
        else if (apY % 5 === 1) col = tint(col, 1.2);
        if (!isLeft && v === 0 && apX >= 6 && apX <= 10 && apY >= 10 && apY <= 16) col = [253, 224, 71]; // warm glowing cabin window!
      } else if (style === 'COLOSSEUM_ARCADE') {
        // 2-tier sandstone Roman arches!
        const inLowerArch = apX >= 5 && apX <= 11 && apY >= actualH - 14 && apY < actualH - 2;
        const inUpperArch = apX >= 5 && apX <= 11 && apY >= 6 && apY <= 16;
        if (inLowerArch || inUpperArch) col = S.line;
        else if (v === 0 && apX >= 6 && apX <= 10 && apY >= 17 && apY <= 24) col = S.acc; // crimson banner!
        else if (apY % 7 === 0) col = tint(col, 0.85);
      } else if (style === 'IRON_FENCE_HEDGE') {
        if ((v & 1) === 0) {
          if (apX % 4 === 0) col = apY < 2 ? S.acc : S.line; // black iron picket w/ gold finial
          else if (apY === 5 || apY === actualH - 2) col = S.line;
          else alpha = 0;
        } else {
          col = ((apX + apY) & 1) === 0 ? S.top : S.r;
          if (hash2(apX, apY, 55) > 0.88) col = [244, 114, 182]; // climbing roses!
        }
      } else if (style === 'SF_ARMOR_LED') {
        if (apX === 0 || apY === 0 || apY === actualH - 1) col = S.line;
        if (apY === Math.floor(actualH * 0.5)) {
          col = ((apX + f * 3) % 8 < 4) ? S.acc : tint(S.acc, 0.45); // chasing cyan LED strip!
        }
      }

      if (alpha > 0) setP(cx + sx, py, col, alpha);
    }
  }

  ctx.putImageData(img, 0, 0);
  const res = { canvas: c, anchorX: cx, anchorY: baseY };
  if (wallCache.size > 360) wallCache.clear();
  wallCache.set(key, res);
  return res;
}
