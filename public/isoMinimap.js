// FOUNDRY GOD — Interactive 200x200 Isometric Corner Minimap (public/isoMinimap.js)
// Implements Claude Opus Master Spec §5:
//  - Pre-baked 72x72 iso diamond map, numbered zone badges ①~⑫, live viewport white frame,
//    live blinking agent dots, hover tooltip & highlight, click zone -> 650ms smooth glide,
//    drag empty area -> instant pan, and top-right ⤢ overview button!

const CIRCLED_NUMS = {
  1: '①', 2: '②', 3: '③', 4: '④', 5: '⑤', 6: '⑥',
  7: '⑦', 8: '⑧', 9: '⑨', 10: '⑩', 11: '⑪', 12: '⑫'
};

const ZONE_MINI_COLORS = {
  1: '#8A5E3C', 2: '#B58A55', 3: '#38BDF8', 12: '#9E8EC2',
  4: '#4F8A3A', 5: '#C07A50', 6: '#B9C8D3', 7: '#59334A',
  8: '#596578', 9: '#8E5E36', 10: '#C9A76A', 11: '#7C828C',
  99: '#5A5470'
};

const PROV_COLORS = {
  claude: '#FB923C', gemini: '#38BDF8', codex: '#34D399', hermes: '#FACC15', jensen: '#76B900'
};

export class IsoMinimap {
  constructor(gridW, gridH, roomMap, zoneCatalog) {
    this.gridW = gridW;
    this.gridH = gridH;
    this.roomMap = roomMap;
    this.zoneCatalog = zoneCatalog;
    this.baked = null;
    this.bakedSize = 0;
    this.hoveredZone = 0;
    this.dragging = false;
  }

  getRect(cw, ch, dpr) {
    // Hide on very narrow mobile canvases to preserve playable 3D view
    const cssW = cw / dpr, cssH = ch / dpr;
    if (cssW < 520 || cssH < 300) return null;
    const size = Math.round(Math.min(188, Math.max(136, cssW * 0.175)) * dpr);
    const pad = Math.round(12 * dpr);
    const bottomOffset = Math.round(32 * dpr); // sits cleanly 12px above ACT HUD bar!
    return { x: cw - size - pad, y: ch - size - bottomOffset, w: size, h: size };
  }

  getOverviewBtnRect(rect, dpr) {
    const s = Math.round(22 * dpr);
    return { x: rect.x + rect.w - s - Math.round(5 * dpr), y: rect.y + Math.round(5 * dpr), w: s, h: s };
  }

  worldToMini(gx, gy, rect) {
    const scale = (rect.w * 0.45) / this.gridW;
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.18;
    return {
      x: cx + (gx - gy) * scale,
      y: cy + (gx + gy) * (scale * 0.5)
    };
  }

  miniToWorld(mx, my, rect) {
    const scale = (rect.w * 0.45) / this.gridW;
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.18;
    const dx = (mx - cx) / scale;
    const dy = (my - cy) / (scale * 0.5);
    return { gx: (dx + dy) * 0.5, gy: (dy - dx) * 0.5 };
  }

  ensureBaked(rect) {
    if (this.baked && this.bakedSize === rect.w) return;
    const c = document.createElement('canvas');
    c.width = rect.w; c.height = rect.h;
    const ctx = c.getContext('2d');
    const localRect = { x: 0, y: 0, w: rect.w, h: rect.h };
    const dot = Math.max(2, Math.ceil((rect.w * 0.48) / this.gridW));

    for (let gy = 0; gy < this.gridH; gy++) {
      for (let gx = 0; gx < this.gridW; gx++) {
        const r = this.roomMap[gy * this.gridW + gx];
        if (r === 0 || r === 200) continue;
        const p = this.worldToMini(gx, gy, localRect);
        ctx.fillStyle = (r >= 100 && r <= 110) ? '#7DD3FC' : (ZONE_MINI_COLORS[r] || '#5A5470');
        ctx.fillRect(Math.round(p.x - dot * 0.5), Math.round(p.y - dot * 0.25), dot, Math.max(1, Math.ceil(dot * 0.6)));
      }
    }
    this.baked = c;
    this.bakedSize = rect.w;
  }

  hitTest(x, y, cw, ch, dpr) {
    const r = this.getRect(cw, ch, dpr);
    if (!r) return false;
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  handlePointerDown(x, y, cw, ch, dpr, cam) {
    const r = this.getRect(cw, ch, dpr);
    if (!r || !this.hitTest(x, y, cw, ch, dpr)) return false;

    const btn = this.getOverviewBtnRect(r, dpr);
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
      if (this.gridW >= 100) cam.flyTo(52, 52, 0.5);
      else cam.flyTo(36, 36, 0.75);
      return true;
    }

    const wPos = this.miniToWorld(x, y, r);
    const gx = Math.round(wPos.gx), gy = Math.round(wPos.gy);
    const room = (gx >= 0 && gy >= 0 && gx < this.gridW && gy < this.gridH) ? this.roomMap[gy * this.gridW + gx] : 0;
    if (room && room !== 99 && this.zoneCatalog[room]) {
      cam.focusZone(room, this.zoneCatalog[room]);
      return true;
    }

    this.dragging = true;
    cam.jumpTo(wPos.gx, wPos.gy);
    return true;
  }

  handlePointerMove(x, y, cw, ch, dpr, cam) {
    const r = this.getRect(cw, ch, dpr);
    if (!r) return false;
    if (this.dragging) {
      const wPos = this.miniToWorld(x, y, r);
      cam.jumpTo(wPos.gx, wPos.gy);
      return true;
    }
    if (!this.hitTest(x, y, cw, ch, dpr)) {
      this.hoveredZone = 0;
      return false;
    }
    const wPos = this.miniToWorld(x, y, r);
    const gx = Math.round(wPos.gx), gy = Math.round(wPos.gy);
    const room = (gx >= 0 && gy >= 0 && gx < this.gridW && gy < this.gridH) ? this.roomMap[gy * this.gridW + gx] : 0;
    this.hoveredZone = (room && room !== 99) ? room : 0;
    return true;
  }

  handlePointerUp() {
    if (!this.dragging) return false;
    this.dragging = false;
    return true;
  }

  render(ctx, cw, ch, dpr, cam, actorsMap, jensen, time) {
    const r = this.getRect(cw, ch, dpr);
    if (!r) return;
    this.ensureBaked(r);

    ctx.save();
    // Translucent dark citadel minimap panel
    ctx.fillStyle = 'rgba(10, 8, 20, 0.84)';
    ctx.strokeStyle = '#3B3555';
    ctx.lineWidth = Math.max(1.5, 2 * dpr);
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(r.x, r.y, r.w, r.h, 6 * dpr) : ctx.rect(r.x, r.y, r.w, r.h);
    ctx.fill();
    ctx.stroke();

    // Baked 72x72 iso diamond map
    ctx.drawImage(this.baked, r.x, r.y);

    // Circled zone badges ①..⑫
    ctx.font = `bold ${Math.round(9.5 * dpr)}px "Pretendard", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const id of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
      const zm = this.zoneCatalog[id];
      if (!zm) continue;
      const mp = this.worldToMini(zm.cx, zm.cy, r);
      const isHov = this.hoveredZone === id;
      ctx.fillStyle = isHov ? '#FDE68A' : 'rgba(241, 245, 249, 0.88)';
      ctx.fillText(CIRCLED_NUMS[id] || String(id), Math.round(mp.x), Math.round(mp.y));
    }

    // Live Agent Dots (2x2 provider-colored dots, blinking 1Hz when busy!)
    const blink = Math.floor(time * 2) % 2 === 0;
    const dotS = Math.max(2, Math.round(2.5 * dpr));
    if (jensen) {
      const jp = this.worldToMini(jensen.gx, jensen.gy, r);
      ctx.fillStyle = '#76B900';
      ctx.fillRect(Math.round(jp.x - dotS / 2), Math.round(jp.y - dotS / 2), dotS + 1, dotS + 1);
    }
    if (actorsMap) {
      for (const ent of actorsMap.values()) {
        if (ent.data?.isBusy && !blink) continue;
        if (!Number.isFinite(ent.gx) || !Number.isFinite(ent.gy)) continue;
        const ap = this.worldToMini(ent.gx, ent.gy, r);
        if (!Number.isFinite(ap.x) || !Number.isFinite(ap.y)) continue;
        ctx.fillStyle = PROV_COLORS[ent.data?.provider] || '#38BDF8';
        ctx.fillRect(Math.round(ap.x - dotS / 2), Math.round(ap.y - dotS / 2), dotS, dotS);
      }
    }

    // Live Viewport Frame Rectangle (mapped from 4 screen corners back into minimap iso coords!)
    const cTL = cam.screenToIso(0, 0);
    const cTR = cam.screenToIso(cw, 0);
    const cBR = cam.screenToIso(cw, ch);
    const cBL = cam.screenToIso(0, ch);
    const mTL = this.worldToMini(cTL.gx, cTL.gy, r);
    const mTR = this.worldToMini(cTR.gx, cTR.gy, r);
    const mBR = this.worldToMini(cBR.gx, cBR.gy, r);
    const mBL = this.worldToMini(cBL.gx, cBL.gy, r);

    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.90)';
    ctx.lineWidth = Math.max(1, 1.2 * dpr);
    ctx.beginPath();
    ctx.moveTo(mTL.x, mTL.y); ctx.lineTo(mTR.x, mTR.y);
    ctx.lineTo(mBR.x, mBR.y); ctx.lineTo(mBL.x, mBL.y);
    ctx.closePath(); ctx.stroke();
    ctx.restore();

    // Top-Right Full Overview Button (⤢ -> zoom 0.75, center 36,36)
    const btn = this.getOverviewBtnRect(r, dpr);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.strokeStyle = '#64748B'; ctx.lineWidth = 1;
    ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
    ctx.strokeRect(btn.x + 0.5, btn.y + 0.5, btn.w - 1, btn.h - 1);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `bold ${Math.round(12 * dpr)}px sans-serif`;
    ctx.fillText('⤢', btn.x + btn.w * 0.5, btn.y + btn.h * 0.52);

    // Top-Left Mini Header + Hover Zone Tooltip
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `bold ${Math.round(9 * dpr)}px "Pretendard", sans-serif`;
    const title = this.hoveredZone && this.zoneCatalog[this.hoveredZone]
      ? `${CIRCLED_NUMS[this.hoveredZone]} ${this.zoneCatalog[this.hoveredZone].name}`
      : `MAP ${this.gridW}×${this.gridH} · ${Math.round(cam.zoomLevel * 100)}%`;
    ctx.fillStyle = this.hoveredZone ? '#FDE68A' : '#94A3B8';
    ctx.fillText(title, r.x + Math.round(7 * dpr), r.y + Math.round(6 * dpr));

    ctx.restore();
  }
}
