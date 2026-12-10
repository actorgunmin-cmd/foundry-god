// High-craft Steam Indie Game pixel-art sprite & tile synthesizer
// Pre-renders rich multi-shaded pixel sprites (bevels, AO shadows, speculars, dithering) onto offscreen canvases.

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

// 1. Brushed dark silicon PCB floor tile (32x32 repeating texture with micro-bevels & recesses)
function buildPcbFloorTile() {
  const { c, ctx } = makeCanvas(32, 32);
  // Base dark obsidian-slate silicon
  ctx.fillStyle = '#0D1312';
  ctx.fillRect(0, 0, 32, 32);

  // Subtle 16x16 raised modular tech-floor panels with 1px highlight & 1px shadow bevel
  const panels = [[0, 0], [16, 0], [0, 16], [16, 16]];
  for (let i = 0; i < panels.length; i++) {
    const [px, py] = panels[i];
    const alt = (px + py) % 32 === 0;
    ctx.fillStyle = alt ? '#121B18' : '#101815';
    ctx.fillRect(px + 1, py + 1, 14, 14);
    // Top-left subtle specular rim
    ctx.fillStyle = '#1B2823';
    ctx.fillRect(px + 1, py + 1, 14, 1);
    ctx.fillRect(px + 1, py + 1, 1, 14);
    // Bottom-right recessed shadow
    ctx.fillStyle = '#080C0B';
    ctx.fillRect(px, py + 15, 16, 1);
    ctx.fillRect(px + 15, py, 1, 16);
    // Corner micro-screws / vias
    ctx.fillStyle = '#23352D';
    ctx.fillRect(px + 2, py + 2, 1, 1);
    ctx.fillRect(px + 13, py + 2, 1, 1);
    ctx.fillRect(px + 2, py + 13, 1, 1);
    ctx.fillRect(px + 13, py + 13, 1, 1);
  }
  // Faint emerald etched circuit micro-trace inside tile
  ctx.fillStyle = 'rgba(118, 185, 0, 0.08)';
  ctx.fillRect(4, 8, 8, 1);
  ctx.fillRect(20, 24, 8, 1);
  ctx.fillRect(8, 20, 1, 6);
  return c;
}

// 2. Warm executive wood-slate lounge floor (32x32 repeating cozy planks for RTX Lounge contrast!)
function buildLoungeFloorTile() {
  const { c, ctx } = makeCanvas(32, 32);
  ctx.fillStyle = '#19222C';
  ctx.fillRect(0, 0, 32, 32);
  // Staggered architectural slate planks
  const rows = [
    { y: 0, off: 0, col: '#1D2834', hi: '#253342' },
    { y: 8, off: 12, col: '#1A2430', hi: '#222F3D' },
    { y: 16, off: 4, col: '#1E2A36', hi: '#263544' },
    { y: 24, off: 18, col: '#1B2531', hi: '#23313F' }
  ];
  for (const r of rows) {
    ctx.fillStyle = r.col;
    ctx.fillRect(0, r.y, 32, 7);
    ctx.fillStyle = r.hi;
    ctx.fillRect(0, r.y, 32, 1);
    ctx.fillStyle = '#111820';
    ctx.fillRect(0, r.y + 7, 32, 1);
    ctx.fillRect(r.off, r.y, 1, 8);
  }
  return c;
}

// 3. Detailed DGX Blackwell Liquid-Cooled Server Tower (28x38, 2.5D perspective!)
function buildDgxServerSprite(frame) {
  const { c, ctx } = makeCanvas(28, 38);
  // Ground contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(2, 34, 24, 4);

  // Outer titanium chassis
  ctx.fillStyle = '#0A0E0D';
  ctx.fillRect(2, 2, 24, 34);
  // 2.5D top beveled lid
  ctx.fillStyle = '#2B3A35';
  ctx.fillRect(3, 2, 22, 5);
  ctx.fillStyle = '#40564E';
  ctx.fillRect(4, 3, 20, 2);
  // Gold NVIDIA trim bar on top edge
  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(3, 7, 22, 1);

  // Front glass-encased GPU rack cavity
  ctx.fillStyle = '#0D1412';
  ctx.fillRect(4, 9, 20, 25);

  // 6 stacked Blackwell blades with cascading LEDs + liquid cooling manifold
  for (let i = 0; i < 6; i++) {
    const by = 10 + i * 4;
    ctx.fillStyle = '#1B2623';
    ctx.fillRect(5, by, 18, 3);
    ctx.fillStyle = '#2A3B35';
    ctx.fillRect(5, by, 18, 1);

    // Animated CUDA activity LEDs
    for (let k = 0; k < 4; k++) {
      const active = ((frame + i * 2 + k) % 5) < 3;
      ctx.fillStyle = active ? (k === 3 ? '#38BDF8' : '#76B900') : '#183314';
      ctx.fillRect(7 + k * 3, by + 1, 2, 1);
    }
    // Gold heatpipe connector
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(20, by + 1, 2, 1);
  }

  // Vertical glowing liquid coolant tube on left side with rising bubble!
  ctx.fillStyle = '#14532D';
  ctx.fillRect(2, 9, 2, 24);
  ctx.fillStyle = '#76B900';
  ctx.fillRect(2, 9, 1, 24);
  const bubbleY = 31 - ((frame * 3) % 21);
  ctx.fillStyle = '#ECFCCB';
  ctx.fillRect(2, bubbleY, 2, 2);

  // Diagonal glass reflection streak
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.fillRect(6, 10, 3, 2);
  ctx.fillRect(8, 12, 3, 2);
  ctx.fillRect(10, 14, 3, 2);
  return c;
}

// 4. Giant Blackwell RTX Hologram Reactor Core (48x36) — Centerpiece of the Foundry!
function buildGpuReactorSprite(frame) {
  const { c, ctx } = makeCanvas(48, 36);
  // Heavy pedestal shadow
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(3, 30, 42, 6);

  // Octagonal obsidian silicon pedestal
  ctx.fillStyle = '#0A0F0D';
  ctx.fillRect(4, 14, 40, 18);
  ctx.fillStyle = '#1E2B26';
  ctx.fillRect(5, 14, 38, 6);
  ctx.fillStyle = '#2E4039';
  ctx.fillRect(6, 15, 36, 2);

  // Gold PCIe / NVLink teeth on pedestal front
  for (let x = 8; x <= 38; x += 4) {
    ctx.fillStyle = '#CA8A04';
    ctx.fillRect(x, 28, 2, 3);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(x, 28, 2, 1);
  }

  // Glowing antique-gold & amber core energy ring around pedestal top
  ctx.fillStyle = '#D4A853';
  ctx.fillRect(7, 19, 34, 2);
  ctx.fillStyle = '#FEF08A';
  const scanX = 8 + ((frame * 4) % 28);
  ctx.fillRect(scanX, 19, 6, 2);

  // Floating 3D Pixel-Art Quantum Core Hologram hovering above!
  const bob = Math.round(Math.sin(frame * 0.7) * 2);
  const hy = 3 + bob;
  // Warm amber-gold hologram projection cone beams
  ctx.fillStyle = 'rgba(212, 168, 83, 0.20)';
  ctx.beginPath();
  ctx.moveTo(11, 19);
  ctx.lineTo(14, hy + 11);
  ctx.lineTo(34, hy + 11);
  ctx.lineTo(37, 19);
  ctx.closePath();
  ctx.fill();

  // Machined Obsidian & Brass Holographic GPU Core (ZERO neon green strokeRect!)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(11, hy, 26, 12);
  ctx.fillStyle = '#d4a853';
  ctx.fillRect(11, hy, 26, 1);
  ctx.fillRect(11, hy + 11, 26, 1);
  ctx.fillRect(11, hy, 1, 12);
  ctx.fillRect(36, hy, 1, 12);
  // Dual mini holographic fans inside card
  const fanGlow = frame % 2 === 0 ? '#38BDF8' : '#FACC15';
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(14, hy + 2, 7, 7);
  ctx.fillRect(27, hy + 2, 7, 7);
  ctx.fillStyle = fanGlow;
  ctx.fillRect(16, hy + 4, 3, 3);
  ctx.fillRect(29, hy + 4, 3, 3);
  // Center X-bridge highlight
  ctx.fillStyle = '#ECFCCB';
  ctx.fillRect(22, hy + 3, 4, 5);
  ctx.fillStyle = '#76B900';
  ctx.fillRect(23, hy + 4, 2, 3);

  return c;
}

// 5. "Jensen's GPU Oven" Easter Egg Sprite (24x32) — Pulls glowing Blackwell GPUs out of the oven!
function buildGpuOvenSprite(frame) {
  const { c, ctx } = makeCanvas(24, 32);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(2, 28, 20, 4);
  // Brushed stainless steel body
  ctx.fillStyle = '#334155';
  ctx.fillRect(2, 4, 20, 26);
  ctx.fillStyle = '#64748B';
  ctx.fillRect(3, 5, 18, 5);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(3, 5, 18, 2);
  // Oven knobs
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(5, 7, 2, 2);
  ctx.fillRect(9, 7, 2, 2);
  ctx.fillRect(13, 7, 2, 2);
  ctx.fillStyle = '#76B900';
  ctx.fillRect(17, 7, 2, 2);
  // Oven glass window with warm glowing golden-green GPU baking inside!
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(4, 12, 16, 13);
  const pulse = frame % 4;
  ctx.fillStyle = pulse < 2 ? '#92400E' : '#B45309';
  ctx.fillRect(5, 13, 14, 11);
  // Glowing GPU tray inside
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(7, 18, 10, 3);
  ctx.fillStyle = '#76B900';
  ctx.fillRect(8, 19, 8, 1);
  // Handle bar
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(6, 11, 12, 1);
  return c;
}

// 6. Retro Pixel Arcade Cabinet ("CUDA INVADERS") for the Break Lounge (22x36)
function buildArcadeSprite(frame) {
  const { c, ctx } = makeCanvas(22, 36);
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.fillRect(2, 32, 18, 4);
  // Cabinet silhouette
  ctx.fillStyle = '#1E1B4B';
  ctx.fillRect(3, 2, 16, 31);
  ctx.fillStyle = '#312E81';
  ctx.fillRect(4, 3, 14, 29);
  // Marquee header (glowing neon green/cyan)
  ctx.fillStyle = '#090D0B';
  ctx.fillRect(4, 3, 14, 5);
  ctx.fillStyle = frame % 2 === 0 ? '#76B900' : '#38BDF8';
  ctx.fillRect(5, 4, 12, 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(7, 5, 8, 1);
  // CRT Screen with animated Space Invaders pixel game!
  ctx.fillStyle = '#030712';
  ctx.fillRect(5, 9, 12, 10);
  const invX = 6 + (frame % 4);
  ctx.fillStyle = '#4ADE80';
  ctx.fillRect(invX, 11, 2, 1);
  ctx.fillRect(invX + 4, 11, 2, 1);
  ctx.fillStyle = '#F472B6';
  ctx.fillRect(10 - (frame % 3), 13, 2, 1);
  // Player ship + laser
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(10, 17, 3, 1);
  if (frame % 2 === 0) {
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(11, 14, 1, 3);
  }
  // Control deck with joystick & buttons
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(3, 19, 16, 4);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(6, 20, 2, 2);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(12, 20, 2, 1);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(15, 20, 2, 1);
  // Coin door
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(7, 25, 8, 6);
  ctx.fillStyle = '#F97316';
  ctx.fillRect(9, 27, 1, 2);
  ctx.fillRect(12, 27, 1, 2);
  return c;
}

// 7. Espresso Coffee Machine for the RTX Café Bar (18x22)
function buildEspressoSprite() {
  const { c, ctx } = makeCanvas(18, 22);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(2, 4, 14, 16);
  ctx.fillStyle = '#475569';
  ctx.fillRect(3, 5, 12, 4);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(4, 6, 10, 2);
  // Red & Green status LEDs
  ctx.fillStyle = '#76B900';
  ctx.fillRect(4, 10, 2, 1);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(7, 10, 2, 1);
  // Pour recess + coffee cup
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(4, 12, 10, 7);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(7, 15, 4, 4);
  ctx.fillStyle = '#78350F';
  ctx.fillRect(8, 15, 2, 1);
  return c;
}

// 8. Branded Ultrawide Dual-Monitor Battlestation PC (34x26) — replaces tiny generic CRT!
function buildBattlestationPc(providerColor, lightColor, active, frame) {
  const { c, ctx } = makeCanvas(34, 24);
  // Monitor stand base
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(12, 19, 10, 3);
  ctx.fillRect(15, 15, 4, 5);

  // Curved ultrawide aluminum bezel
  ctx.fillStyle = '#090D0F';
  ctx.fillRect(2, 3, 30, 14);
  ctx.fillStyle = '#27323F';
  ctx.fillRect(2, 3, 30, 1);
  ctx.fillRect(2, 16, 30, 1);

  // Screen interior
  ctx.fillStyle = active ? '#0B1220' : '#0E1319';
  ctx.fillRect(3, 4, 28, 11);

  if (active) {
    // Glowing animated syntax-highlighted pixel code lines!
    const lineColors = [providerColor, lightColor, '#E2E8F0', '#FDE047', '#A78BFA'];
    for (let row = 0; row < 4; row++) {
      const ly = 5 + row * 2 + (row > 1 ? 1 : 0);
      const len1 = 5 + ((frame * 3 + row * 7) % 9);
      const len2 = 4 + ((frame * 5 + row * 3) % 8);
      ctx.fillStyle = lineColors[(row + frame) % lineColors.length];
      ctx.fillRect(5, ly, len1, 1);
      ctx.fillStyle = lineColors[(row + 2) % lineColors.length];
      ctx.fillRect(16, ly, len2, 1);
    }
    // Blinking cursor
    if (frame % 2 === 0) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(25, 12, 2, 2);
    }
    // Brand RGB ambilight bar along top of monitor
    ctx.fillStyle = providerColor;
    ctx.fillRect(4, 2, 26, 1);
  } else {
    // Dim standby screen reflection
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(5, 6, 4, 2);
    ctx.fillRect(7, 8, 4, 2);
  }

  // Mechanical RGB keyboard + mouse sitting in front
  ctx.fillStyle = '#111827';
  ctx.fillRect(7, 20, 15, 4);
  ctx.fillStyle = active ? providerColor : '#334155';
  ctx.fillRect(8, 21, 13, 2);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(24, 21, 3, 3);
  if (active) {
    ctx.fillStyle = lightColor;
    ctx.fillRect(25, 21, 1, 1);
  }

  return c;
}

export function buildSteamArtPack() {
  const dgxFrames = [0, 1, 2, 3, 4].map((f) => buildDgxServerSprite(f));
  const reactorFrames = [0, 1, 2, 3, 4, 5, 6, 7].map((f) => buildGpuReactorSprite(f));
  const ovenFrames = [0, 1, 2, 3].map((f) => buildGpuOvenSprite(f));
  const arcadeFrames = [0, 1, 2, 3].map((f) => buildArcadeSprite(f));

  const monitors = {};
  const palettes = {
    gemini: ['#4F9EFF', '#A78BFA'],
    claude: ['#E07850', '#FDE68A'],
    codex: ['#10B981', '#6EE7B7']
  };
  for (const [k, [p, l]] of Object.entries(palettes)) {
    monitors[k] = {
      off: buildBattlestationPc(p, l, false, 0),
      on: [0, 1, 2, 3].map((f) => buildBattlestationPc(p, l, true, f))
    };
  }

  return {
    pcbTile: buildPcbFloorTile(),
    loungeTile: buildLoungeFloorTile(),
    dgxFrames,
    reactorFrames,
    ovenFrames,
    arcadeFrames,
    espresso: buildEspressoSprite(),
    monitors
  };
}
