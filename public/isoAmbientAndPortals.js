// FOUNDRY GOD — P2 Ambient Life, Warm Lighting & Interactive 3D Dimension Portals
// Zero-dependency ES module. All drawing is stateless & deterministic from `t`, so it can be
// called every frame without allocating particle pools. Designed to be layered UNDER and OVER
// the depth-sorted prop pass in isoWorld.js without hiding any concept-zone silhouette.

const TAU = Math.PI * 2;

// Cheap deterministic hash → [0, 1)
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. CITADEL SKY BACKDROP — deep night sky, twinkling pixel stars, meteors, satellite
// ─────────────────────────────────────────────────────────────────────────────
export function drawCitadelSkyBackdrop(ctx, w, h, t) {
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#07061A');
  bg.addColorStop(0.45, '#110E24');
  bg.addColorStop(0.8, '#15122A');
  bg.addColorStop(1, '#08070F');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Faint nebula band
  const neb = ctx.createRadialGradient(w * 0.72, h * 0.18, 0, w * 0.72, h * 0.18, Math.max(w, h) * 0.55);
  neb.addColorStop(0, 'rgba(124, 58, 237, 0.10)');
  neb.addColorStop(0.5, 'rgba(56, 189, 248, 0.04)');
  neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, w, h);

  // Pixel star field (deterministic positions, individual twinkle phases)
  const starCount = Math.round(Math.min(220, (w * h) / 2600));
  for (let i = 0; i < starCount; i++) {
    const sx = Math.floor(hash(i * 3.1) * w);
    const sy = Math.floor(Math.pow(hash(i * 7.7 + 1), 1.35) * h * 0.92);
    const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.2 + hash(i) * 2.6) + i));
    const big = hash(i * 13.3) > 0.93;
    const tint = hash(i * 5.9);
    const col = tint > 0.85 ? '254, 240, 138' : tint > 0.7 ? '165, 243, 252' : '226, 232, 240';
    ctx.fillStyle = `rgba(${col}, ${(tw * (big ? 0.95 : 0.6)).toFixed(2)})`;
    ctx.fillRect(sx, sy, 1, 1);
    if (big && tw > 0.75) {
      ctx.fillStyle = `rgba(${col}, ${((tw - 0.6) * 0.9).toFixed(2)})`;
      ctx.fillRect(sx - 1, sy, 1, 1); ctx.fillRect(sx + 1, sy, 1, 1);
      ctx.fillRect(sx, sy - 1, 1, 1); ctx.fillRect(sx, sy + 1, 1, 1);
    }
  }

  // Intermittent shooting stars (one every ~6.5s, 0.9s streak)
  const period = 6.5;
  const cyc = Math.floor(t / period);
  const local = t - cyc * period;
  if (local < 0.9) {
    const k = local / 0.9;
    const x0 = w * (0.15 + hash(cyc * 2.3) * 0.7);
    const y0 = h * (0.04 + hash(cyc * 4.1) * 0.22);
    const len = 70 + hash(cyc) * 50;
    const dirX = hash(cyc * 9.1) > 0.5 ? 1 : -1;
    const hx = x0 + dirX * k * len * 1.6;
    const hy = y0 + k * len * 0.7;
    const alpha = Math.sin(k * Math.PI);
    const grad = ctx.createLinearGradient(hx, hy, hx - dirX * len * 0.6, hy - len * 0.26);
    grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(2)})`);
    grad.addColorStop(1, 'rgba(165, 243, 252, 0)');
    ctx.strokeStyle = grad; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - dirX * len * 0.6, hy - len * 0.26); ctx.stroke();
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 2, 2);
  }

  // Orbiting satellite (slow elliptical orbit across upper sky, blinking beacon)
  const oa = t * 0.07;
  const satX = w * 0.5 + Math.cos(oa) * w * 0.44;
  const satY = h * 0.13 + Math.sin(oa) * h * 0.07;
  if (Math.sin(oa) > -0.95) {
    const sxr = Math.round(satX), syr = Math.round(satY);
    ctx.fillStyle = '#334155'; ctx.fillRect(sxr - 6, syr - 1, 4, 3); ctx.fillRect(sxr + 3, syr - 1, 4, 3);
    ctx.fillStyle = '#38BDF8'; ctx.fillRect(sxr - 5, syr, 2, 1); ctx.fillRect(sxr + 4, syr, 2, 1);
    ctx.fillStyle = '#CBD5E1'; ctx.fillRect(sxr - 2, syr - 2, 5, 5);
    ctx.fillStyle = '#64748B'; ctx.fillRect(sxr - 1, syr - 1, 3, 3);
    if (Math.sin(t * 5) > 0.4) { ctx.fillStyle = '#F87171'; ctx.fillRect(sxr, syr - 4, 1, 2); }
  }
  ctx.restore();
}

// ─────────────────────────────────────────────────────────────────────────────
// Light sources, conveyor & portals (grid coordinates match isoWorld.js prop placement)
// ─────────────────────────────────────────────────────────────────────────────
const LIGHTS = [
  // Inn hearth
  { gx: 16.8, gy: 24.4, h: 10, r: 46, c: '251, 146, 60', a: 0.26, flick: 1.0 },
  // Dungeon braziers (4)
  { gx: 31.4, gy: 16.4, h: 16, r: 34, c: '239, 88, 34', a: 0.30, flick: 1.3 },
  { gx: 37.4, gy: 16.4, h: 16, r: 34, c: '239, 88, 34', a: 0.30, flick: 1.3 },
  { gx: 31.4, gy: 23.4, h: 16, r: 34, c: '239, 88, 34', a: 0.30, flick: 1.3 },
  { gx: 37.4, gy: 23.4, h: 16, r: 34, c: '239, 88, 34', a: 0.30, flick: 1.3 },
  // CEO chandeliers (gold)
  { gx: 15.4, gy: 5.4, h: 26, r: 40, c: '250, 204, 21', a: 0.20, flick: 0.25 },
  { gx: 21.8, gy: 8.4, h: 26, r: 40, c: '250, 204, 21', a: 0.20, flick: 0.25 },
  // Crystal core (cyan pulse)
  { gx: 28.0, gy: 6.8, h: 22, r: 52, c: '34, 211, 238', a: 0.26, flick: 0.0, pulse: 1.6 },
  // Cinema screen (pink) + projector (gold)
  { gx: 36.4, gy: 3.8, h: 18, r: 50, c: '244, 114, 182', a: 0.20, flick: 0.0, pulse: 0.9 },
  { gx: 36.2, gy: 11.8, h: 12, r: 26, c: '253, 224, 71', a: 0.22, flick: 0.4 }
];

const BRAZIERS = [[31.4, 16.4], [37.4, 16.4], [31.4, 23.4], [37.4, 23.4]];

const CONVEYOR = { gx: 6, gy0: 25, gy1: 35 };

export const PORTALS_3D = [
  { id: 'launch', world: 'space',        label: '발사대 포털',     icon: '🚀', gx: 36.8, gy: 30.2, floorZ: 8,  hover: 30, color: '56, 189, 248',  accent: '#F97316' },
  { id: 'cinema', world: 'higgs_cinema', label: '극장 포털',       icon: '🎬', gx: 36.4, gy: 5.5,  floorZ: 20, hover: 22, color: '244, 114, 182', accent: '#FACC15' },
  { id: 'core',   world: 'skill_3d',     label: '3D 코어 포털',    icon: '🧊', gx: 28.0, gy: 6.8,  floorZ: 20, hover: 46, color: '34, 211, 238',  accent: '#A5F3FC' },
  { id: 'tesla',  world: 'tesla',        label: '사이버트럭 포털', icon: '🚗', gx: 34.8, gy: 37.2, floorZ: 8,  hover: 30, color: '226, 232, 240', accent: '#EF4444' }
];

const PORTAL_RADIUS = 1.9;
const TILE_HALF_H = 6.5; // TILE_H * 0.5 in isoWorld.js

/**
 * Hit-test an isometric click against the 4 dimension portals.
 * `gx, gy` are the raw ground-plane coords from screenToIso (gz = 0). Because portals sit on
 * raised platforms, we also test the elevation-corrected point (floor & floating ring height),
 * so clicking the visible ring always works. Returns { id, world, label, icon } or null.
 */
export function hitTestPortal3D(gx, gy) {
  if (!Number.isFinite(gx) || !Number.isFinite(gy)) return null;
  let best = null;
  let bestD = Infinity;
  for (const p of PORTALS_3D) {
    for (const gz of [0, p.floorZ, p.floorZ + p.hover]) {
      const shift = gz / (TILE_HALF_H * 2);
      const d = Math.hypot(gx + shift - p.gx, gy + shift - p.gy);
      if (d <= PORTAL_RADIUS && d < bestD) { bestD = d; best = p; }
    }
  }
  return best ? { id: best.id, world: best.world, label: best.label, icon: best.icon } : null;
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. ZONE LIGHTING & LIFE
//    layer: 'floor' → drawn before depth-sorted props (floor light pools, conveyor + parts, portal pads)
//           'air'   → drawn after props (source glows, fireflies, embers, portal rings)
//           'all'   → both (default)
//    isoToScreen(gx, gy, gz, w, h) → { x, y }; getFloorZ(gx, gy) → number
// ─────────────────────────────────────────────────────────────────────────────
export function drawZoneLightingAndLife(ctx, isoToScreen, getFloorZ, z, w, h, t, layer = 'all') {
  const P = (gx, gy, gz) => isoToScreen(gx, gy, gz, w, h);
  const doFloor = layer === 'all' || layer === 'floor';
  const doAir = layer === 'all' || layer === 'air';
  ctx.save();
  if (doFloor) {
    drawFloorLightPools(ctx, P, getFloorZ, z, t);
    drawConveyorBelt(ctx, P, getFloorZ, z, t);
    for (const p of PORTALS_3D) drawPortalPad(ctx, P, p, z, t);
  }
  if (doAir) {
    drawSourceGlows(ctx, P, getFloorZ, z, t);
    drawProjectorBeam(ctx, P, z, t);
    drawFireflies(ctx, P, getFloorZ, z, t);
    drawEmbers(ctx, P, getFloorZ, z, t);
    for (const p of PORTALS_3D) drawPortalRing(ctx, P, p, z, t);
  }
  ctx.restore();
}

function lightAlpha(L, t, i) {
  let a = L.a;
  if (L.flick) a *= 1 - L.flick * 0.18 * (0.5 + 0.5 * Math.sin(t * 9 + i * 2.1)) * (0.6 + 0.4 * Math.sin(t * 23 + i));
  if (L.pulse) a *= 0.75 + 0.25 * Math.sin(t * L.pulse * 2 + i);
  return Math.max(0, a);
}

function drawFloorLightPools(ctx, P, getFloorZ, z, t) {
  ctx.globalCompositeOperation = 'lighter';
  LIGHTS.forEach((L, i) => {
    const fz = getFloorZ(L.gx, L.gy);
    const p = P(L.gx, L.gy, fz);
    const r = L.r * z;
    const a = lightAlpha(L, t, i);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, 0.5); // flatten onto iso floor plane
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(${L.c}, ${a.toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${L.c}, ${(a * 0.35).toFixed(3)})`);
    g.addColorStop(1, `rgba(${L.c}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.restore();
  });
  ctx.globalCompositeOperation = 'source-over';
}

function drawSourceGlows(ctx, P, getFloorZ, z, t) {
  ctx.globalCompositeOperation = 'lighter';
  LIGHTS.forEach((L, i) => {
    const p = P(L.gx, L.gy, getFloorZ(L.gx, L.gy) + L.h);
    const r = L.r * 0.42 * z;
    const a = lightAlpha(L, t, i) * 0.7;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `rgba(${L.c}, ${a.toFixed(3)})`);
    g.addColorStop(1, `rgba(${L.c}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
  });
  ctx.globalCompositeOperation = 'source-over';
}

function drawProjectorBeam(ctx, P, z, t) {
  // Soft dusty cone from projector (36.2, 11.8) toward screen (36.4, 3.8), both on floorZ 20
  const a = P(36.2, 11.8, 20 + 12);
  const b = P(36.4, 3.8, 20 + 22);
  const spread = 14 * z;
  const flick = 0.06 + 0.025 * Math.sin(t * 13);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  g.addColorStop(0, `rgba(253, 224, 71, ${(flick * 1.6).toFixed(3)})`);
  g.addColorStop(1, `rgba(244, 114, 182, ${(flick * 0.6).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y - 1); ctx.lineTo(b.x - spread, b.y - spread * 0.4);
  ctx.lineTo(b.x + spread, b.y + spread * 0.4); ctx.lineTo(a.x, a.y + 1);
  ctx.closePath(); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

function drawFireflies(ctx, P, getFloorZ, z, t) {
  // Outdoor garden & smoking terrace: gx 0..10, gy 13..21, floorZ 0
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {
    const bx = 0.8 + hash(i * 2.7) * 9.4;
    const by = 13.4 + hash(i * 5.3) * 7.4;
    const gx = bx + Math.sin(t * (0.35 + hash(i) * 0.4) + i * 1.7) * 0.9;
    const gy = by + Math.cos(t * (0.3 + hash(i * 3) * 0.35) + i) * 0.7;
    const gz = getFloorZ(gx, gy) + 6 + hash(i * 9) * 14 + Math.sin(t * 1.4 + i) * 3;
    const blink = 0.5 + 0.5 * Math.sin(t * (1.8 + hash(i * 4) * 1.6) + i * 3.3);
    if (blink < 0.15) continue;
    const p = P(gx, gy, gz);
    const r = 3.2 * z;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `rgba(217, 249, 157, ${(blink * 0.75).toFixed(2)})`);
    g.addColorStop(1, 'rgba(163, 230, 53, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(254, 249, 195, ${blink.toFixed(2)})`;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawEmbers(ctx, P, getFloorZ, z, t) {
  // Rising sparks from the 4 dungeon braziers
  ctx.globalCompositeOperation = 'lighter';
  BRAZIERS.forEach(([bx, by], bi) => {
    const fz = getFloorZ(bx, by);
    for (let k = 0; k < 6; k++) {
      const seed = bi * 31 + k * 7;
      const life = 1.6 + hash(seed) * 0.9;
      const ph = ((t + hash(seed * 3) * life) % life) / life; // 0..1
      const gx = bx + Math.sin(ph * 6 + seed) * 0.25 * ph;
      const gy = by + Math.cos(ph * 5 + seed) * 0.2 * ph;
      const gz = fz + 16 + ph * 26;
      const p = P(gx, gy, gz);
      const a = (1 - ph) * 0.95;
      ctx.fillStyle = ph < 0.4 ? `rgba(254, 240, 138, ${a.toFixed(2)})` : `rgba(249, 115, 22, ${a.toFixed(2)})`;
      const s = Math.max(1, Math.round(1.6 * z * (1 - ph * 0.5)));
      ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s);
    }
  });
  ctx.globalCompositeOperation = 'source-over';
}

// ── Mecha factory conveyor at gx=6, gy=25..35 with moving pixel robot parts ──
function drawConveyorBelt(ctx, P, getFloorZ, z, t) {
  const { gx, gy0, gy1 } = CONVEYOR;
  const fz = getFloorZ(gx, (gy0 + gy1) / 2);
  const beltZ = fz + 3;
  const halfW = 0.42;
  // Belt deck
  const a = P(gx - halfW, gy0, beltZ), b = P(gx + halfW, gy0, beltZ);
  const c = P(gx + halfW, gy1, beltZ), d = P(gx - halfW, gy1, beltZ);
  // Side skirt (gives a little 3D thickness)
  const sk = 3 * z;
  ctx.fillStyle = '#1E2633';
  ctx.beginPath();
  ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(c.x, c.y + sk); ctx.lineTo(b.x, b.y + sk);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#273244';
  ctx.beginPath();
  ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.lineTo(d.x, d.y + sk); ctx.lineTo(c.x, c.y + sk);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2B2F38';
  ctx.strokeStyle = '#0D0B14'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Moving tread slats
  const speed = 1.1; // tiles / sec
  const off = (t * speed) % 0.5;
  ctx.strokeStyle = '#475569'; ctx.lineWidth = Math.max(0.6, 0.7 * z);
  for (let y = gy0 + off; y < gy1; y += 0.5) {
    const l = P(gx - halfW, y, beltZ), r = P(gx + halfW, y, beltZ);
    ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.stroke();
  }
  // Yellow hazard rails
  ctx.strokeStyle = '#EAB308'; ctx.lineWidth = Math.max(0.8, 0.9 * z);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.stroke();

  // Robot parts riding the belt (HEAD → ARM → RTX CHIP, repeating)
  const span = gy1 - gy0;
  const kinds = ['head', 'arm', 'chip', 'head', 'arm', 'chip'];
  for (let i = 0; i < kinds.length; i++) {
    const y = gy0 + ((t * speed + i * (span / kinds.length)) % span);
    const p = P(gx, y, beltZ);
    const edgeFade = Math.min(1, (y - gy0) / 0.8, (gy1 - y) / 0.8);
    ctx.globalAlpha = Math.max(0, edgeFade);
    drawRobotPart(ctx, p.x, p.y, z, kinds[i], t + i);
    ctx.globalAlpha = 1;
  }
}

function drawRobotPart(ctx, x, y, z, kind, t) {
  const s = Math.max(1, z * 1.15);
  const px = (dx, dy, ww, hh, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x + dx * s), Math.round(y + dy * s), Math.max(1, Math.round(ww * s)), Math.max(1, Math.round(hh * s)));
  };
  // contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath(); ctx.ellipse(x, y, 4 * s, 1.8 * s, 0, 0, TAU); ctx.fill();
  if (kind === 'head') {
    px(-3.5, -8, 7, 6, '#0D0B14');
    px(-3, -7.5, 6, 5, '#94A3B8');
    px(-2.5, -6, 5, 1.6, Math.sin(t * 6) > 0 ? '#76B900' : '#4D7C0F'); // visor
    px(-0.5, -9.5, 1, 2, '#CBD5E1'); // antenna
    px(-0.7, -10.5, 1.4, 1.2, '#F87171');
  } else if (kind === 'arm') {
    px(-4.5, -5, 9, 4, '#0D0B14');
    px(-4, -4.5, 5, 3, '#64748B');
    px(1, -4.5, 3, 3, '#F97316'); // joint
    px(3.5, -5.5, 1.5, 5, '#CBD5E1'); // claw
  } else {
    px(-4, -4, 8, 4, '#0D0B14');
    px(-3.5, -3.5, 7, 3, '#166534');
    px(-1.5, -3, 3, 2, '#76B900'); // die
    for (let k = -3; k <= 3; k += 2) px(k, -0.5, 0.8, 1, '#FACC15'); // pins
  }
}

// ── Dimension portals ──
function drawPortalPad(ctx, P, p, z, t) {
  const c = P(p.gx, p.gy, p.floorZ + 0.5);
  const r = 11 * z;
  const pulse = 0.55 + 0.45 * Math.sin(t * 2.4 + p.gx);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(1, 0.5);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.5);
  g.addColorStop(0, `rgba(${p.color}, ${(0.22 * pulse).toFixed(3)})`);
  g.addColorStop(1, `rgba(${p.color}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = `rgba(${p.color}, ${(0.45 + 0.3 * pulse).toFixed(2)})`;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 3]);
  ctx.lineDashOffset = -t * 8;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawPortalRing(ctx, P, p, z, t) {
  const bob = Math.sin(t * 1.8 + p.gy) * 2;
  const c = P(p.gx, p.gy, p.floorZ + p.hover + bob);
  const base = P(p.gx, p.gy, p.floorZ + 0.5);
  const R = 9 * z;
  const spin = t * 1.6 + p.gx;
  const squash = 0.25 + 0.75 * Math.abs(Math.cos(spin)); // spinning coin look

  // Thin light tether from pad up to ring
  ctx.globalCompositeOperation = 'lighter';
  const tg = ctx.createLinearGradient(base.x, base.y, c.x, c.y);
  tg.addColorStop(0, `rgba(${p.color}, 0.28)`);
  tg.addColorStop(1, `rgba(${p.color}, 0)`);
  ctx.fillStyle = tg;
  ctx.fillRect(Math.round(c.x - 1.5 * z), c.y, Math.max(2, Math.round(3 * z)), base.y - c.y);

  // Outer glow
  const g = ctx.createRadialGradient(c.x, c.y, R * 0.3, c.x, c.y, R * 2);
  g.addColorStop(0, `rgba(${p.color}, 0.30)`);
  g.addColorStop(1, `rgba(${p.color}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(c.x, c.y, R * 2, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  // Swirl core
  ctx.fillStyle = `rgba(15, 10, 35, 0.55)`;
  ctx.beginPath(); ctx.ellipse(c.x, c.y, R * squash * 0.82, R * 0.82, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(${p.color}, 0.55)`; ctx.lineWidth = 1;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, R * squash * (0.35 + k * 0.22), R * (0.35 + k * 0.22), 0, spin * 2 + k * 2, spin * 2 + k * 2 + Math.PI * 1.2);
    ctx.stroke();
  }

  // Ring (dark outline + bright band + accent sparks)
  ctx.lineWidth = Math.max(2, 2.6 * z);
  ctx.strokeStyle = '#0D0B14';
  ctx.beginPath(); ctx.ellipse(c.x, c.y, R * squash + 1, R + 1, 0, 0, TAU); ctx.stroke();
  ctx.lineWidth = Math.max(1.4, 1.8 * z);
  ctx.strokeStyle = `rgb(${p.color})`;
  ctx.beginPath(); ctx.ellipse(c.x, c.y, R * squash, R, 0, 0, TAU); ctx.stroke();
  for (let k = 0; k < 3; k++) {
    const ang = t * 3 + k * (TAU / 3);
    ctx.fillStyle = p.accent;
    ctx.fillRect(Math.round(c.x + Math.cos(ang) * R * squash) - 1, Math.round(c.y + Math.sin(ang) * R) - 1, 2, 2);
  }

  // Icon
  ctx.font = `${Math.max(7, Math.round(8 * z))}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(p.icon, c.x, c.y + 0.5);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. AGENT ACTIVITY ICON — tiny floating badge next to an agent's head
// ─────────────────────────────────────────────────────────────────────────────
const ROOM_ACTIVITY = {
  8: '🔨', 7: '⚔️', 9: '💤', 5: '☕', 4: '🚬', 10: '🎯', 11: '🚀',
  1: '💻', 3: '🔮', 12: '📚', 6: '🚻'
};

export function drawAgentActivityIcon(ctx, x, y, z, t, room, isBusy) {
  let icon = ROOM_ACTIVITY[room];
  if (!icon) return;
  if (room === 9 && isBusy) icon = '🍺';
  const s = Math.max(0.85, Math.min(1.6, z));
  const bob = Math.round(Math.sin(t * 3 + x * 0.05) * 1.5);
  const bw = Math.round(10 * s), bh = Math.round(10 * s);
  const bx = Math.round(x), by = Math.round(y - bh + bob);
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 16, 0.82)';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = isBusy ? '#FACC15' : 'rgba(148, 163, 184, 0.7)';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
  // little speech-tail pixel toward the head
  ctx.fillStyle = 'rgba(8, 12, 16, 0.82)';
  ctx.fillRect(bx - 1, by + bh - 3, 2, 2);
  ctx.font = `${Math.round(7 * s)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(icon, bx + bw / 2, by + bh / 2 + 0.5);
  ctx.restore();
}
