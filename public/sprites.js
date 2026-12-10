// High-craft Pixel-Agents asset loader & Claude / Gemini / Codex modular character compositor

export const BRAND_THEMES = {
  claude: {
    key: 'claude',
    name: 'CLAUDE',
    koName: '클로드',
    glyph: '✳',
    primary: '#E07850',
    light: '#F9B896',
    dark: '#7A331C',
    bg: 'rgba(224, 120, 80, 0.18)',
    border: '#E07850',
    glow: 'rgba(224, 120, 80, 0.48)'
  },
  gemini: {
    key: 'gemini',
    name: 'GEMINI',
    koName: '제미나이',
    glyph: '✦',
    primary: '#4F9EFF',
    light: '#9ED0FF',
    accent: '#A78BFA',
    dark: '#1D3E78',
    bg: 'rgba(79, 158, 255, 0.18)',
    border: '#5FA8FF',
    glow: 'rgba(99, 168, 255, 0.52)'
  },
  codex: {
    key: 'codex',
    name: 'CODEX',
    koName: '코덱스',
    glyph: '>_',
    primary: '#10B981',
    light: '#6EE7B7',
    dark: '#064E3B',
    bg: 'rgba(16, 185, 129, 0.18)',
    border: '#34D399',
    glow: 'rgba(16, 185, 129, 0.48)'
  },
  hermes: {
    key: 'hermes',
    name: 'HERMES',
    koName: '헤르메스 마린',
    glyph: '🔫',
    primary: '#2563EB',
    light: '#FDE047',
    dark: '#1E3A8A',
    bg: 'rgba(37, 99, 235, 0.24)',
    border: '#60A5FA',
    glow: 'rgba(250, 204, 21, 0.55)'
  },
  jensen: {
    key: 'jensen',
    name: 'JENSEN',
    koName: '젠슨 황',
    glyph: '👑',
    primary: '#76B900',
    light: '#BEF264',
    dark: '#2B4600',
    bg: 'rgba(118, 185, 0, 0.22)',
    border: '#76B900',
    glow: 'rgba(118, 185, 0, 0.55)'
  }
};

// Distinct wardrobe recipes for each provider so you can tell Claude / Gemini / Codex apart at a glance!
// Each provider has 3 stylish variants while keeping unmistakable signature brand colors & accessories.
const PROVIDER_RECIPES = {
  claude: [
    {
      body: 'body/flat.png',
      eyes: 'plain',
      eyeColor: '#D97757',
      hair: 'hair/side_swept.png',
      hairColor: '#C85A32',
      top: 'top/turtleneck.png',
      topColor: '#FFF1E6',
      jacket: 'jacket/blazer.png',
      jacketColor: '#E07850',
      pants: 'pants/jeans.png',
      pantsColor: '#4A3728',
      shoes: 'shoes/boots.png',
      shoesColor: '#3B251A',
      shades: 'shades/glasses.png',
      shadesColor: '#F5C4A1'
    },
    {
      body: 'body/bust.png',
      eyes: 'lashes',
      eyeColor: '#EA8C55',
      hair: 'hair/bob.png',
      hairColor: '#E07850',
      top: 'top/long_sleeved_shirt.png',
      topColor: '#E88358',
      jacket: 'jacket/vest.png',
      jacketColor: '#8C3B22',
      pants: 'pants/skirt.png',
      pantsColor: '#4A2E24',
      shoes: 'shoes/sneakers.png',
      shoesColor: '#F6D3B8',
      shades: 'shades/glasses.png',
      shadesColor: '#FFD6B5'
    },
    {
      body: 'body/flat.png',
      eyes: 'plain',
      eyeColor: '#D97757',
      hair: 'hair/parted.png',
      hairColor: '#9E4325',
      top: 'top/tshirt.png',
      topColor: '#FFEDE0',
      jacket: 'jacket/long_coat.png',
      jacketColor: '#DF7348',
      pants: 'pants/jeans.png',
      pantsColor: '#3D2B24',
      shoes: 'shoes/sneakers.png',
      shoesColor: '#E07850',
      lanyard: 'lanyard/lanyard.png',
      lanyardColor: '#FFB085'
    }
  ],
  gemini: [
    {
      body: 'body/flat.png',
      eyes: 'plain',
      eyeColor: '#38BDF8',
      hair: 'hair/spiky.png',
      hairColor: '#4F9EFF',
      top: 'top/turtleneck.png',
      topColor: '#E0F2FE',
      jacket: 'jacket/bomber.png',
      jacketColor: '#6366F1',
      pants: 'pants/jeans.png',
      pantsColor: '#1E2952',
      shoes: 'shoes/sneakers.png',
      shoesColor: '#38BDF8',
      lanyard: 'lanyard/lanyard.png',
      lanyardColor: '#A78BFA'
    },
    {
      body: 'body/bust.png',
      eyes: 'lashes',
      eyeColor: '#818CF8',
      hair: 'hair/high_ponytail.png',
      hairColor: '#60A5FA',
      top: 'top/long_sleeved_shirt.png',
      topColor: '#8B5CF6',
      jacket: 'jacket/open_shirt.png',
      jacketColor: '#3B82F6',
      pants: 'pants/short_skirt.png',
      pantsColor: '#1E1B4B',
      shoes: 'shoes/boots.png',
      shoesColor: '#93C5FD',
      earrings: 'earrings/earrings.png',
      earringsColor: '#7DD3FC'
    },
    {
      body: 'body/flat.png',
      eyes: 'plain',
      eyeColor: '#60A5FA',
      hair: 'hair/long_bangs.png',
      hairColor: '#7C3AED',
      top: 'top/tshirt.png',
      topColor: '#38BDF8',
      jacket: 'jacket/long_coat.png',
      jacketColor: '#3B82F6',
      pants: 'pants/jeans.png',
      pantsColor: '#172554',
      shoes: 'shoes/sneakers.png',
      shoesColor: '#C4B5FD'
    }
  ],
  codex: [
    {
      body: 'body/flat.png',
      eyes: 'stern',
      eyeColor: '#34D399',
      hair: 'hair/short.png',
      hairColor: '#10B981',
      top: 'top/tshirt.png',
      topColor: '#10B981',
      jacket: 'jacket/bomber.png',
      jacketColor: '#1F2937',
      pants: 'pants/jeans.png',
      pantsColor: '#111827',
      shoes: 'shoes/sneakers.png',
      shoesColor: '#34D399',
      shades: 'shades/shades.png',
      shadesColor: '#059669'
    },
    {
      body: 'body/flat.png',
      eyes: 'plain',
      eyeColor: '#10B981',
      hair: 'hair/slicked_back.png',
      hairColor: '#047857',
      top: 'top/turtleneck.png',
      topColor: '#065F46',
      jacket: 'jacket/blazer.png',
      jacketColor: '#10B981',
      pants: 'pants/jeans.png',
      pantsColor: '#0F172A',
      shoes: 'shoes/boots.png',
      shoesColor: '#1E293B',
      hat: 'hat/badge_cap.png',
      hatColor: '#10B981'
    },
    {
      body: 'body/bust.png',
      eyes: 'lashes',
      eyeColor: '#34D399',
      hair: 'hair/shoulder_length.png',
      hairColor: '#34D399',
      top: 'top/long_sleeved_shirt.png',
      topColor: '#111827',
      jacket: 'jacket/vest.png',
      jacketColor: '#059669',
      pants: 'pants/jeans.png',
      pantsColor: '#064E3B',
      shoes: 'shoes/sneakers.png',
      shoesColor: '#6EE7B7',
      shades: 'shades/glasses.png',
      shadesColor: '#34D399'
    }
  ],
  // Iconic NVIDIA CEO Jensen Huang: silver-white swept hair, signature black leather jacket, black tee, glasses!
  jensen: [
    {
      body: 'body/flat.png',
      eyes: 'plain',
      eyeColor: '#2B2B2B',
      hair: 'hair/slicked_back.png',
      hairColor: '#E5E7EB',
      top: 'top/tshirt.png',
      topColor: '#111827',
      jacket: 'jacket/bomber.png',
      jacketColor: '#18181B',
      pants: 'pants/jeans.png',
      pantsColor: '#1F2937',
      shoes: 'shoes/boots.png',
      shoesColor: '#111827',
      shades: 'shades/glasses.png',
      shadesColor: '#94A3B8',
      lanyard: 'lanyard/lanyard.png',
      lanyardColor: '#76B900'
    }
  ]
};

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      console.warn('[sprites] skipped missing image:', url);
      resolve(null);
    };
    img.src = url;
  });
}

function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
}

// Crisp pixel-art tinting: preserves dark outlines & highlights while applying vibrant brand hues
function tintCanvas(img, hexColor, strength = 1.0) {
  const w = img.width;
  const h = img.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  if (!hexColor) return c;

  const [tr, tg, tb] = hexToRgb(hexColor);
  const [th, ts, tl] = rgbToHsl(tr, tg, tb);
  const id = ctx.getImageData(0, 0, w, h);
  const d = id.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 20) continue;
    const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    // Keep very dark outlines crisp & dark-tinted
    let nl;
    if (lum < 0.18) {
      nl = lum * 0.85;
    } else if (lum > 0.92) {
      nl = Math.min(0.96, 0.55 + tl * 0.42);
    } else {
      // Map midtones around target lightness while retaining pixel-art contrast
      nl = Math.max(0.12, Math.min(0.93, tl + (lum - 0.52) * 0.72));
    }
    const ns = Math.min(1, ts * (lum < 0.18 ? 0.6 : 1.05));
    const [nr, ng, nb] = hslToRgb(th, ns, nl);
    d[i] = Math.round(d[i] * (1 - strength) + nr * strength);
    d[i + 1] = Math.round(d[i + 1] * (1 - strength) + ng * strength);
    d[i + 2] = Math.round(d[i + 2] * (1 - strength) + nb * strength);
  }
  ctx.putImageData(id, 0, 0);
  return c;
}

// Create horizontally flipped copy of a 128x96 sheet (for walking/facing LEFT from row 2 RIGHT)
function buildFlippedRow(sheetCanvas) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 32;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (let col = 0; col < 8; col++) {
    ctx.save();
    ctx.translate((col + 1) * 16, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(sheetCanvas, col * 16, 64, 16, 32, 0, 0, 16, 32);
    ctx.restore();
  }
  return c;
}

function buildFlippedPetRow(petImg) {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 32;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (let col = 0; col < 3; col++) {
    ctx.save();
    ctx.translate((col + 1) * 32, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(petImg, col * 32, 64, 32, 32, 0, 0, 32, 32);
    ctx.restore();
  }
  return c;
}

const FURNITURE_FILES = {
  DESK_FRONT: 'furniture/DESK/DESK_FRONT.png',
  DESK_SIDE: 'furniture/DESK/DESK_SIDE.png',
  PC_OFF: 'furniture/PC/PC_FRONT_OFF.png',
  PC_ON_1: 'furniture/PC/PC_FRONT_ON_1.png',
  PC_ON_2: 'furniture/PC/PC_FRONT_ON_2.png',
  PC_ON_3: 'furniture/PC/PC_FRONT_ON_3.png',
  PC_SIDE: 'furniture/PC/PC_SIDE.png',
  CHAIR_BACK: 'furniture/CUSHIONED_CHAIR/CUSHIONED_CHAIR_BACK.png',
  CHAIR_FRONT: 'furniture/CUSHIONED_CHAIR/CUSHIONED_CHAIR_FRONT.png',
  WCHAIR_BACK: 'furniture/WOODEN_CHAIR/WOODEN_CHAIR_BACK.png',
  WCHAIR_FRONT: 'furniture/WOODEN_CHAIR/WOODEN_CHAIR_FRONT.png',
  SOFA_FRONT: 'furniture/SOFA/SOFA_FRONT.png',
  SOFA_BACK: 'furniture/SOFA/SOFA_BACK.png',
  SOFA_SIDE: 'furniture/SOFA/SOFA_SIDE.png',
  COFFEE_TABLE: 'furniture/COFFEE_TABLE/COFFEE_TABLE.png',
  COFFEE: 'furniture/COFFEE/COFFEE.png',
  SMALL_TABLE_FRONT: 'furniture/SMALL_TABLE/SMALL_TABLE_FRONT.png',
  WHITEBOARD: 'furniture/WHITEBOARD/WHITEBOARD.png',
  BOOKSHELF: 'furniture/BOOKSHELF/BOOKSHELF.png',
  DOUBLE_BOOKSHELF: 'furniture/DOUBLE_BOOKSHELF/DOUBLE_BOOKSHELF.png',
  CLOCK: 'furniture/CLOCK/CLOCK.png',
  LARGE_PAINTING: 'furniture/LARGE_PAINTING/LARGE_PAINTING.png',
  SMALL_PAINTING: 'furniture/SMALL_PAINTING/SMALL_PAINTING.png',
  SMALL_PAINTING_2: 'furniture/SMALL_PAINTING_2/SMALL_PAINTING_2.png',
  PLANT: 'furniture/PLANT/PLANT.png',
  PLANT_2: 'furniture/PLANT_2/PLANT_2.png',
  LARGE_PLANT: 'furniture/LARGE_PLANT/LARGE_PLANT.png',
  HANGING_PLANT: 'furniture/HANGING_PLANT/HANGING_PLANT.png',
  CACTUS: 'furniture/CACTUS/CACTUS.png',
  BIN: 'furniture/BIN/BIN.png',
  BENCH: 'furniture/CUSHIONED_BENCH/CUSHIONED_BENCH.png'
};

export async function loadAllAssets() {
  const furniture = {};
  const floors = {};
  const pets = {};
  const wardrobeCache = new Map();

  const loadWardrobePart = async (rel) => {
    if (!rel) return null;
    if (wardrobeCache.has(rel)) return wardrobeCache.get(rel);
    const img = await loadImage(`/assets/wardrobe/${rel}`);
    wardrobeCache.set(rel, img);
    return img;
  };

  // Load furniture + floors + pets in parallel
  const tasks = [];
  for (const [k, rel] of Object.entries(FURNITURE_FILES)) {
    tasks.push(loadImage(`/assets/${rel}`).then((img) => { furniture[k] = img; }));
  }
  for (let i = 0; i <= 8; i++) {
    tasks.push(loadImage(`/assets/floors/floor_${i}.png`).then((img) => { floors[i] = img; }));
  }
  for (const petId of ['claudio', 'gitcat']) {
    tasks.push(
      loadImage(`/assets/pets/${petId}/pet.png`).then((img) => {
        if (img) pets[petId] = { img, leftRow: buildFlippedPetRow(img) };
      })
    );
  }
  await Promise.all(tasks);

  // Preload paper prop + ALL unique wardrobe PNGs in parallel (10x faster on mobile & tunnels!)
  const wardrobePaths = new Set(['props/paper.png']);
  for (const recipes of Object.values(PROVIDER_RECIPES)) {
    for (const r of recipes) {
      const eyeBase = r.eyes === 'lashes' ? 'lashes' : 'plain';
      wardrobePaths.add(`eyes/${eyeBase}/whites.png`);
      wardrobePaths.add(`eyes/${eyeBase}/iris.both.png`);
      wardrobePaths.add(`eyes/${r.eyes}/lashes.png`);
      for (const k of ['body', 'shoes', 'pants', 'top', 'lanyard', 'jacket', 'hair', 'earrings', 'shades', 'hat']) {
        if (r[k]) wardrobePaths.add(r[k]);
      }
    }
  }
  await Promise.all([...wardrobePaths].map((rel) => loadWardrobePart(rel)));
  const paperProp = wardrobeCache.get('props/paper.png') || null;

  // Composite 3 signature character sheets per provider + Boss Jensen Huang + Hermes Space Marine!
  const characters = { claude: [], gemini: [], codex: [], hermes: [], jensen: [] };

  // Build custom Terran Space Marine 128x96 spritesheet for Hermes Agent!
  const marineSheet = document.createElement('canvas');
  marineSheet.width = 128;
  marineSheet.height = 96;
  const mctx = marineSheet.getContext('2d');
  mctx.imageSmoothingEnabled = false;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      const ox = col * 16;
      const oy = row * 32;
      const stepBob = (col === 0 || col === 2 || col === 3 || col === 4) ? -1 : 0;
      const legSwing = col === 0 ? -1 : col === 2 ? 1 : 0;
      // Heavy Armored Boots
      mctx.fillStyle = '#0F172A';
      mctx.fillRect(ox + 3, oy + 26 + legSwing, 4, 4);
      mctx.fillRect(ox + 9, oy + 26 - legSwing, 4, 4);
      // Blue-Titanium Power Armor Torso & Legs
      mctx.fillStyle = '#1E3A8A';
      mctx.fillRect(ox + 3, oy + 19 + stepBob, 10, 8);
      mctx.fillStyle = '#2563EB';
      mctx.fillRect(ox + 2, oy + 11 + stepBob, 12, 10);
      // Iconic Bulky Terran Marine Shoulder Pauldrons!
      mctx.fillStyle = '#60A5FA';
      mctx.fillRect(ox + 0, oy + 10 + stepBob, 4, 6);
      mctx.fillRect(ox + 12, oy + 10 + stepBob, 4, 6);
      mctx.fillStyle = '#DBEAFE';
      mctx.fillRect(ox + 1, oy + 11 + stepBob, 2, 2);
      mctx.fillRect(ox + 13, oy + 11 + stepBob, 2, 2);
      // Armored Dome Helmet + Glowing Gold Visor!
      mctx.fillStyle = '#1E293B';
      mctx.fillRect(ox + 4, oy + 4 + stepBob, 8, 8);
      mctx.fillStyle = '#3B82F6';
      mctx.fillRect(ox + 5, oy + 3 + stepBob, 6, 3);
      if (row !== 1) {
        mctx.fillStyle = '#FACC15'; // Glowing visor
        mctx.fillRect(ox + (row === 2 ? 7 : 5), oy + 7 + stepBob, row === 2 ? 4 : 6, 2);
        mctx.fillStyle = '#FEF9C3';
        mctx.fillRect(ox + (row === 2 ? 8 : 6), oy + 7 + stepBob, 2, 1);
      }
      // C-14 Impaler Gauss Rifle!
      mctx.fillStyle = '#475569';
      if (row === 2) {
        mctx.fillRect(ox + 8, oy + 16 + stepBob, 8, 3);
        mctx.fillStyle = '#94A3B8';
        mctx.fillRect(ox + 10, oy + 16 + stepBob, 5, 1);
      } else {
        mctx.fillRect(ox + 10, oy + 15 + stepBob, 5, 4);
        mctx.fillStyle = '#94A3B8';
        mctx.fillRect(ox + 11, oy + 14 + stepBob, 3, 2);
      }
      // Muzzle flash on action frames (col 3 & 4)!
      if (col === 3 || col === 4) {
        mctx.fillStyle = '#FEF08A';
        mctx.fillRect(ox + 14, oy + 15 + stepBob, 2, 3);
      }
    }
  }
  characters.hermes.push({ sheet: marineSheet, leftRow: buildFlippedRow(marineSheet) });

  for (const [provider, recipes] of Object.entries(PROVIDER_RECIPES)) {
    for (const r of recipes) {
      const sheet = document.createElement('canvas');
      sheet.width = 128;
      sheet.height = 96;
      const ctx = sheet.getContext('2d');
      ctx.imageSmoothingEnabled = false;

      const drawLayer = (rel, color, strength = 1.0) => {
        if (!rel) return;
        const img = wardrobeCache.get(rel);
        if (!img) return;
        const tinted = color ? tintCanvas(img, color, strength) : img;
        ctx.drawImage(tinted, 0, 0);
      };

      const eyeBase = r.eyes === 'lashes' ? 'lashes' : 'plain';
      drawLayer(r.body, null);
      drawLayer(`eyes/${eyeBase}/whites.png`, null);
      drawLayer(`eyes/${eyeBase}/iris.both.png`, r.eyeColor, 0.95);
      drawLayer(`eyes/${r.eyes}/lashes.png`, '#1E1B24', 0.85);
      drawLayer(r.shoes, r.shoesColor);
      drawLayer(r.pants, r.pantsColor);
      drawLayer(r.top, r.topColor);
      drawLayer(r.lanyard, r.lanyardColor);
      drawLayer(r.jacket, r.jacketColor);
      drawLayer(r.hair, r.hairColor);
      drawLayer(r.earrings, r.earringsColor);
      drawLayer(r.shades, r.shadesColor, 0.85);
      drawLayer(r.hat, r.hatColor);

      if (paperProp) {
        for (let row = 0; row < 3; row++) {
          ctx.drawImage(paperProp, 5 * 16, row * 32, 32, 32, 5 * 16, row * 32, 32, 32);
        }
      }

      characters[provider].push({
        sheet,
        leftRow: buildFlippedRow(sheet)
      });
    }
  }

  return { furniture, floors, pets, characters };
}

// Draw crisp pixel-art brand emblem (Claude starburst, Gemini 4-point star, Codex terminal prompt)
export function drawBrandEmblem(ctx, provider, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  const p = Math.max(1, Math.round(scale));

  if (provider === 'claude') {
    // Iconic Anthropic warm terracotta starburst
    const pixels = [
      [0, -3], [0, 3], [-3, 0], [3, 0],
      [-2, -2], [2, -2], [-2, 2], [2, 2],
      [0, -1], [0, 1], [-1, 0], [1, 0], [0, 0]
    ];
    ctx.fillStyle = '#3B180B';
    for (const [x, y] of pixels) ctx.fillRect(x * p - 1, y * p - 1, p + 2, p + 2);
    ctx.fillStyle = '#FF9C70';
    for (const [x, y] of pixels) ctx.fillRect(x * p, y * p, p, p);
    ctx.fillStyle = '#FFF4EC';
    ctx.fillRect(0, 0, p, p);
  } else if (provider === 'gemini') {
    // Iconic Google Gemini 4-point glowing star
    const outer = [
      [0, -3], [0, -2], [0, 2], [0, 3],
      [-3, 0], [-2, 0], [2, 0], [3, 0],
      [-1, -1], [1, -1], [-1, 1], [1, 1]
    ];
    const core = [[0, -1], [0, 1], [-1, 0], [1, 0], [0, 0]];
    ctx.fillStyle = '#14204A';
    for (const [x, y] of [...outer, ...core]) ctx.fillRect(x * p - 1, y * p - 1, p + 2, p + 2);
    ctx.fillStyle = '#60A5FA';
    for (const [x, y] of outer) ctx.fillRect(x * p, y * p, p, p);
    ctx.fillStyle = '#C4B5FD';
    for (const [x, y] of core) ctx.fillRect(x * p, y * p, p, p);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, p, p);
  } else if (provider === 'hermes') {
    // Iconic Hermes Terran Marine Gold Star / Crosshair Emblem
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(-3 * p - 1, -3 * p - 1, 7 * p + 2, 7 * p + 2);
    ctx.fillStyle = '#3B82F6';
    ctx.fillRect(-3 * p, -3 * p, 7 * p, 7 * p);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-2 * p, 0, 5 * p, p);
    ctx.fillRect(0, -2 * p, p, 5 * p);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, p, p);
  } else if (provider === 'jensen') {
    // Iconic NVIDIA green GPU chip / eye emblem
    ctx.fillStyle = '#1A2E05';
    ctx.fillRect(-3 * p - 1, -3 * p - 1, 7 * p + 2, 7 * p + 2);
    ctx.fillStyle = '#76B900';
    ctx.fillRect(-3 * p, -3 * p, 7 * p, 7 * p);
    ctx.fillStyle = '#ECFCCB';
    ctx.fillRect(-1 * p, -1 * p, 3 * p, 3 * p);
    ctx.fillStyle = '#1A2E05';
    ctx.fillRect(0, 0, p, p);
  } else {
    // Iconic Codex emerald cyber terminal >_
    const pixels = [
      [-3, -2], [-2, -1], [-1, 0], [-2, 1], [-3, 2],
      [1, 2], [2, 2], [3, 2]
    ];
    ctx.fillStyle = '#052E1F';
    for (const [x, y] of pixels) ctx.fillRect(x * p - 1, y * p - 1, p + 2, p + 2);
    ctx.fillStyle = '#34D399';
    for (const [x, y] of pixels) ctx.fillRect(x * p, y * p, p, p);
    ctx.fillStyle = '#D1FAE5';
    ctx.fillRect(-1 * p, 0, p, p);
  }
  ctx.restore();
}
