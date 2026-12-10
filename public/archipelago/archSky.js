// FOUNDRY GOD — Feature-Film Blender 5.2 Cinema Video Sky-Sea Backdrop (public/archipelago/archSky.js)
// Plays our RTX 5070 Ti Blender 5.2 rendered 1920x1080 seamless-looping 3D volumetric sky-sea MP4
// (/assets/arch-sky-cinema.mp4) w/ instant high-res matte poster fallback (/assets/arch-sky-poster.jpg),
// subtle 3D camera-pan parallax, mood tinting, and bioluminescent Aether Whale!
// Pure Canvas2D drawImage + fillRect (ZERO forbidden vector primitives: arc/ellipse/gradient/stroke!).

import { ARCH_STATE } from './archBus.js';
import { PixelPainter, makeRamp, getBakedSprite, drawBakedSprite } from '../isoSprites.js';

const VIDEO_SRC = '/assets/arch-sky-cinema.mp4';
const POSTER_SRC = '/assets/arch-sky-poster.jpg';

const MOOD_TINTS = {
  DAY:   null,
  DAWN:  'rgba(244, 154, 168, 0.12)',
  DUSK:  'rgba(186, 86, 118, 0.22)',
  NIGHT: 'rgba(14, 24, 68, 0.34)'
};

let sharedVideo = null;
let sharedVideoReady = false;
let sharedPoster = null;
let sharedPosterReady = false;
let lastDrawBackMs = 0;
let idlePauseTimer = null;

function ensureCinemaMedia() {
  if (typeof document === 'undefined') return;
  if (!sharedPoster) {
    const img = new Image();
    img.onload = () => { sharedPosterReady = true; };
    img.src = POSTER_SRC;
    sharedPoster = img;
  }
  if (!sharedVideo) {
    const v = document.createElement('video');
    v.src = VIDEO_SRC;
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.autoplay = true;
    v.preload = 'metadata';
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    const markReady = () => {
      if (v.videoWidth > 0 && v.videoHeight > 0) sharedVideoReady = true;
      if (!document.hidden && Date.now() - lastDrawBackMs < 2500) v.play?.().catch(() => {});
    };
    v.addEventListener('loadeddata', markReady);
    v.addEventListener('canplay', markReady);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { try { v.pause(); } catch {} }
    });
    idlePauseTimer = setInterval(() => {
      if (sharedVideo && !sharedVideo.paused && (document.hidden || Date.now() - lastDrawBackMs > 2500)) {
        try { sharedVideo.pause(); } catch {}
      }
    }, 2000);
    sharedVideo = v;
  }
}

// Bake 12-frame Bioluminescent Aether Whale sprite (pure PixelPainter!)
function buildAetherWhale(f) {
  const p = new PixelPainter(96, 40, 48, 22);
  const wRamp = makeRamp('#3B4B8A');
  const tailY = Math.round(Math.sin((f / 12) * Math.PI * 2) * 5);
  p.disc(46, 20, 26, 10, wRamp.lo);
  p.disc(44, 18, 24, 8, wRamp.mid);
  p.disc(40, 15, 18, 5, wRamp.hi);
  p.disc(20, 20, 11, 8, wRamp.mid);
  p.disc(22, 23, 14, 4, '#94A3B8');
  p.rect(14, 19, 3, 2, '#E0F2FE');
  p.line(66, 20, 84, 18 + tailY, wRamp.mid);
  p.line(66, 21, 84, 19 + tailY, wRamp.lo);
  p.disc(86, 13 + tailY, 6, 4, wRamp.hi);
  p.disc(86, 24 + tailY, 6, 4, wRamp.lo);
  p.disc(34, 29, 9, 4, wRamp.lo2);
  for (let i = 0; i < 8; i++) {
    const sx = 24 + i * 5;
    const sy = 14 + (i % 2) * 2;
    const lit = ((i + f) % 4) === 0;
    p.rect(sx, sy, 2, 2, lit ? '#E0F2FE' : '#38BDF8');
    if (lit) p.glow(sx + 1, sy + 1, 5, '#38BDF8');
  }
  p.autoOutline('#0F172A');
  return p;
}

function drawCoverWithParallax(ctx, media, mw, mh, cw, ch, panX, panY) {
  // Overscan by 8% so panning the 104x104 archipelago produces smooth 3D aerial parallax with zero black borders!
  const overscan = 1.08;
  const dw = cw * overscan;
  const dh = ch * overscan;
  const srcRatio = mw / Math.max(1, mh);
  const dstRatio = dw / Math.max(1, dh);
  let sx = 0, sy = 0, sw = mw, sh = mh;
  if (dstRatio > srcRatio) {
    sh = mw / dstRatio;
    sy = (mh - sh) * 0.5;
  } else {
    sw = mh * dstRatio;
    sx = (mw - sw) * 0.5;
  }
  const maxShiftX = (dw - cw) * 0.48;
  const maxShiftY = (dh - ch) * 0.48;
  const ox = -((dw - cw) * 0.5) + Math.max(-maxShiftX, Math.min(maxShiftX, panX));
  const oy = -((dh - ch) * 0.5) + Math.max(-maxShiftY, Math.min(maxShiftY, panY));
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(media, sx, sy, sw, sh, Math.round(ox), Math.round(oy), Math.round(dw), Math.round(dh));
  ctx.imageSmoothingEnabled = false;
}

export class ArchipelagoSky {
  constructor() {
    ensureCinemaMedia();
  }

  drawBack(ctx, cam, cw, ch, dpr, t) {
    lastDrawBackMs = Date.now();
    ensureCinemaMedia();
    const sim = ARCH_STATE.sim;
    const mood = sim.tod || 'DAY';
    const camX = Number.isFinite(cam?.camGX) ? cam.camGX : 52;
    const camY = Number.isFinite(cam?.camGY) ? cam.camGY : 52;
    const panX = -((camX - 52) * 0.75 * dpr);
    const panY = -((camY - 52) * 0.42 * dpr);

    // L0: Feature-Film Blender 5.2 Rendered 1080p Seamless Sky-Sea Cinema Video (w/ instant poster fallback!)
    if (sharedVideo && sharedVideoReady && sharedVideo.readyState >= 2) {
      if (sharedVideo.paused && !document.hidden) sharedVideo.play?.().catch(() => {});
      drawCoverWithParallax(ctx, sharedVideo, sharedVideo.videoWidth, sharedVideo.videoHeight, cw, ch, panX, panY);
    } else if (sharedPoster && sharedPosterReady && sharedPoster.naturalWidth > 0) {
      if (sharedVideo && sharedVideo.paused && !document.hidden) sharedVideo.play?.().catch(() => {});
      drawCoverWithParallax(ctx, sharedPoster, sharedPoster.naturalWidth, sharedPoster.naturalHeight, cw, ch, panX, panY);
    } else {
      ctx.fillStyle = '#1B3B78';
      ctx.fillRect(0, 0, cw, ch);
    }

    // L1: Subtle Time-of-Day & Storm Atmospheric Grading Tint
    const moodTint = MOOD_TINTS[mood];
    if (moodTint) {
      ctx.fillStyle = moodTint;
      ctx.fillRect(0, 0, cw, ch);
    }
    if ((sim.stormAlpha || 0) > 0.05) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.42, sim.stormAlpha * 0.42);
      ctx.fillStyle = '#141128';
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }

    // L1b: Conditional Aurora Shimmer (error-free streak!)
    if ((sim.auroraAlpha || 0) > 0.04) {
      ctx.save();
      const stepX = Math.max(4, Math.round(5 * dpr));
      for (let x = 0; x < cw; x += stepX) {
        const y0 = Math.round(ch * 0.09 + Math.sin(x * 0.007 + t * 0.65) * 18 * dpr);
        const hBar = Math.round((22 + Math.sin(x * 0.014 - t) * 10) * dpr);
        ctx.globalAlpha = Math.min(0.24, sim.auroraAlpha * 0.24);
        ctx.fillStyle = (Math.floor(x / (stepX * 5)) & 1) === 0 ? '#4ADE80' : '#C084FC';
        ctx.fillRect(x, y0, stepX, hBar);
      }
      ctx.restore();
    }

    // L2: Bioluminescent Aether Whale gliding across the cinema sky!
    const wh = sim.whale;
    if (wh?.active) {
      const wx = Math.round(wh.xNorm * cw);
      const wy = Math.round(wh.yNorm * ch + Math.sin(t * 0.8) * 6 * dpr);
      const f = Math.floor(t * 5) % 12;
      const spr = getBakedSprite('aether_whale', Math.max(8, Math.round(14 * dpr)), f, buildAetherWhale);
      ctx.save();
      ctx.globalAlpha = 0.82;
      drawBakedSprite(ctx, spr, wx, wy, Math.max(8, Math.round(14 * dpr)));
      ctx.restore();
    }

    // Hoisted constant cloud-sea horizon function (no per-frame closure alloc)
    if (!this._seaFn) this._seaFn = (h) => Math.round(h * 0.64);
    ARCH_STATE.render.cloudSeaLineY = this._seaFn;
  }

  // L8: Crisp clean foreground (no muddy flat bars over cinema sky!)
  drawFront() {}
}
