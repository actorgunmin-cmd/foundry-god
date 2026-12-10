// Crash guard for canvas scene renderers.
// • Counts every ctx.save() the scene makes and, if it throws mid-scene, unwinds
//   exactly that many restores → the caller's save stack, transform, clip, alpha
//   and fillStyle are returned untouched (no per-frame stack growth).
// • Draws the fallback in the CALLER's coordinate space (entry state).
// • Logs the first failure per key with its stack, then re-logs every 10 s so a
//   persistent failure never goes silent, and marks the fallback panel visibly.
import { C } from './tokens.js';

const _lastLog = new Map();

export function guardedRender(ctx, key, w, h, fn) {
  if (!ctx) return;
  const ownSave = Object.prototype.hasOwnProperty.call(ctx, 'save');
  const ownRestore = Object.prototype.hasOwnProperty.call(ctx, 'restore');
  const prevSave = ctx.save, prevRestore = ctx.restore;
  let depth = 0;
  ctx.save = function () { depth++; return prevSave.call(this); };
  ctx.restore = function () { if (depth > 0) { depth--; return prevRestore.call(this); } return undefined; };
  const putBack = () => {
    if (ownSave) ctx.save = prevSave; else delete ctx.save;
    if (ownRestore) ctx.restore = prevRestore; else delete ctx.restore;
  };
  prevSave.call(ctx); // entry snapshot
  try {
    fn();
    while (depth > 0) { prevRestore.call(ctx); depth--; } // scene forgot a restore → still balanced
  } catch (err) {
    while (depth > 0) { prevRestore.call(ctx); depth--; }
    prevRestore.call(ctx); prevSave.call(ctx); // back to the exact entry state
    const tag = String(key || '?');
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (!_lastLog.has(tag) || now - _lastLog.get(tag) > 10000) {
      _lastLog.set(tag, now);
      console.error('[render-guard] scene failed:', tag, err);
    }
    try {
      if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = C.base;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = C.error; // small visible fault marker
        const s = Math.max(4, Math.round(Math.min(w, h) * 0.03));
        ctx.fillRect(s, s, s, s);
      }
    } catch { /* ignore */ }
  } finally {
    prevRestore.call(ctx);
    putBack();
  }
}
