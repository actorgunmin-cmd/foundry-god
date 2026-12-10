// FOUNDRY GOD — Living Disasters, Miracles & Interactive God Toys Engine
// Implements Astra's signature scenes (Compaction Black Hole + Lunchbox Rescue,
// 429 Blackout + Jensen Emergency Bike Generator, Twin-Headed Merge Conflict Beetle Boss,
// Hallucination Ghosts, Cache-Hit Jackpot, Thermal Lava Toast, Disco Ball, SKILL.md Crane)
// plus 6 new interactive God Powers (Coffee Rain, Twin Portals, Time Freeze, Pet Treats, Lifebuoy, Vacuum).

const WORLD_W = 640;
const WORLD_H = 384;

export const EXTRA_WEATHER_META = {
  blackhole:   { icon: '🕳️', label: '컴팩션 블랙홀 · 도시락 구조!', roof: '압축 중' },
  blackout:    { icon: '🔦', label: '429 정전 · 비상 발전기 가동!', roof: '정전!' },
  boss_battle: { icon: '👾', label: '머지 충돌 보스전 · 레이저 발사!', roof: '교전 중' },
  ghosts:      { icon: '👻', label: '할루시네이션 유령 침공!', roof: '퇴마 중' },
  jackpot:     { icon: '🎰', label: '캐시 히트 잭팟 · 황금 코인!', roof: 'JACKPOT' },
  lava:        { icon: '🌋', label: '열폭주 95°C · GPU 용암 토스트!', roof: '과열!' },
  disco:       { icon: '🪩', label: 'RTX 나이트클럽 · 야근 디스코!', roof: 'PARTY' }
};

export class FoundryEventsEngine {
  constructor() {
    this.time = 0;

    // ── Active Special Event States ──
    this.blackhole = null;     // { x, y, age, duration, notes[], lunchbox: { x, y, rescued, ropeTension }, crystalTimer }
    this.blackout = null;      // { clicks: 0, restored: false, bikePhase: 0, flicker: 0 }
    this.boss = null;          // { x, y, hp, maxHp, maxPhase, hitFlash, fireTimer, lasers[], projectiles[], defeatedTimer }
    this.ghosts = [];          // [{ id, x, y, vx, vy, phase, quote, hp, alpha }]
    this.jackpot = null;       // { age, reels: [0,0,0], stopped: [false,false,false], coins: [] }
    this.lava = null;          // { heat: 0, toastPhase: 0, toastPopped: false, bubbles: [] }
    this.disco = null;         // { ballY: -20, angle: 0 }
    this.cranes = [];          // SKILL.md origami cranes flying around desks!

    // ── Interactive God Toys ──
    this.portals = [];         // max 2: [{ x, y, color: '#38BDF8' | '#FB923C', age, cooldownMap }]
    this.coffeeDrops = [];     // falling steaming espresso cups
    this.treats = [];          // pet treats on the floor [{ x, y, kind: 'bone'|'fish', eaten: false }]
    this.lifebuoys = [];       // thrown rescue tubes [{ x, y, sx, sy, tx, ty, t, landed, claimedBy }]
    this.timeScale = 1.0;      // 0 = frozen, 1 = normal, 2 = hyper
    this.timeModeTimer = 0;
    this.timeMode = 'normal';  // 'normal' | 'frozen' | 'hyper'
    this.crystals = [];        // souvenir compressed crystals left behind
  }

  onEventEnter(mode, ctxInfo = {}) {
    const { vfx, triggerShake } = ctxInfo;
    // Clear previous exclusive disaster overlays cleanly when switching
    if (mode !== 'blackhole') this.blackhole = null;
    if (mode !== 'blackout') this.blackout = null;
    if (mode !== 'boss_battle') this.boss = null;
    if (mode !== 'ghosts') this.ghosts = [];
    if (mode !== 'jackpot') this.jackpot = null;
    if (mode !== 'lava') this.lava = null;
    if (mode !== 'disco') this.disco = null;

    if (mode === 'blackhole') {
      const notes = Array.from({ length: 12 }, (_, i) => ({
        angle: (i / 12) * Math.PI * 2,
        radius: 56 + (i % 4) * 14,
        speed: 1.8 + (i % 3) * 0.55,
        color: ['#FEF08A', '#F9A8D4', '#93C5FD', '#A7F3D0'][i % 4]
      }));
      this.blackhole = {
        x: 200, y: 176, age: 0, duration: 12,
        notes,
        lunchbox: { x: 288, y: 196, rescued: false, pulledByPet: false },
        crystalDone: false
      };
      triggerShake?.(3.2, 0.5);
      vfx?.popup(200, 130, '🕳️ 컴팩션 블랙홀! 도시락을 클릭해 구하세요!', '#C4B5FD', 1.05);
    } else if (mode === 'blackout') {
      this.blackout = { clicks: 0, restored: false, bikePhase: 0, flicker: 1.0 };
      triggerShake?.(2.5, 0.35);
      vfx?.popup(240, 130, '🔦 429 레이트 리밋 정전! 젠슨 자전거를 3번 탭!', '#FDE047', 1.05);
    } else if (mode === 'boss_battle') {
      this.boss = {
        x: 200, y: 158, hp: 100, maxHp: 100,
        hitFlash: 0, fireTimer: 0.6,
        lasers: [], projectiles: [],
        defeatedTimer: 0
      };
      triggerShake?.(4.8, 0.6);
      vfx?.popup(200, 114, '👾 머지 충돌 쌍두풍뎅이 보스 출현! 클릭 공격!', '#FCA5A5', 1.1);
    } else if (mode === 'ghosts') {
      const quotes = [
        '존재하지 않는 API v99...',
        'package-fake@404.0',
        '환각 함수() 호출 중...',
        '없는 파일 읽는 중... 👻',
        '100% 확실함 (아님)'
      ];
      this.ghosts = Array.from({ length: 5 }, (_, i) => ({
        id: `gh-${i}-${Date.now()}`,
        x: 48 + i * 68, y: 76 + (i % 2) * 86,
        vx: (i % 2 === 0 ? 1 : -1) * (16 + i * 3),
        vy: (i % 3 - 1) * 10,
        phase: i * 1.3,
        quote: quotes[i % quotes.length],
        hp: 1
      }));
      vfx?.popup(180, 88, '👻 할루시네이션 유령 침공! 클릭해서 퇴마!', '#D8B4FE', 1.05);
    } else if (mode === 'jackpot') {
      this.jackpot = {
        age: 0,
        reels: [0, 0, 0],
        stopped: [false, false, false],
        coins: [],
        paidOut: false
      };
      vfx?.spawnConfetti(160, 74);
      vfx?.popup(160, 88, '🎰 CACHE HIT 777 JACKPOT!!', '#FDE047', 1.15);
    } else if (mode === 'lava') {
      this.lava = {
        heat: 0,
        toastPhase: 0,
        toastPopped: false,
        bubbles: Array.from({ length: 14 }, () => ({
          x: 24 + Math.random() * 250,
          y: 52 + Math.random() * 192,
          phase: Math.random() * 6.28
        }))
      };
      triggerShake?.(3.0, 0.45);
      vfx?.popup(152, 88, '🌋 95°C 열폭주! GPU 오븐 CUDA 토스트!', '#FB923C', 1.1);
    } else if (mode === 'disco') {
      this.disco = { ballY: -18, angle: 0 };
      vfx?.spawnConfetti(220, 70);
      vfx?.popup(220, 86, '🪩 RTX NIGHTCLUB PARTY ON!!', '#F472B6', 1.15);
    }
  }

  spawnOrigamiCrane(x, y, label = 'SKILL.md') {
    this.cranes.push({
      x, y,
      vx: 22 + Math.random() * 18,
      vy: -8 + Math.random() * 16,
      life: 9.0,
      phase: Math.random() * 6.28,
      label
    });
    if (this.cranes.length > 6) this.cranes.shift();
  }

  // ── Cast New God Powers ──
  castPower(tool, wx, wy, ctxInfo = {}) {
    const { vfx, actors, pets, triggerShake } = ctxInfo;

    if (tool === 'coffee') {
      for (let i = 0; i < 6; i++) {
        this.coffeeDrops.push({
          x: wx + (Math.random() - 0.5) * 72,
          y: wy - 70 - Math.random() * 55,
          targetY: Math.min(WORLD_H - 22, wy + (Math.random() - 0.5) * 38),
          vy: 120 + Math.random() * 45,
          landed: false,
          life: 6.5
        });
      }
      // Boost nearby actors immediately!
      for (const a of (actors || [])) {
        if (Math.hypot(a.x - wx, a.y - wy) < 62) {
          a.caffeineBoost = 9.0;
          a.emote = '카페인 200% 각성!! ☕⚡';
          a.emoteTimer = 3.2;
          a.vz = 58;
        }
      }
      vfx?.burst(wx, wy - 12, '#D97706', 14, { speed: 34, gravity: 70 });
      vfx?.popup(wx, wy - 20, '☕ 카페인 폭우!! 2x SPEED', '#FDE68A', 1.05);
      return { ok: true, sound: 'coffee', achievement: 'tool-coffee' };
    }

    if (tool === 'portal') {
      const clampedX = Math.max(24, Math.min(WORLD_W - 24, wx));
      const clampedY = Math.max(48, Math.min(WORLD_H - 24, wy));
      if (this.portals.length >= 2) this.portals.shift();
      const isFirst = this.portals.length === 0 || this.portals[0].color === '#FB923C';
      const color = isFirst ? '#38BDF8' : '#FB923C';
      this.portals.push({ x: clampedX, y: clampedY, color, age: 0, cooldowns: new Map() });
      vfx?.burst(clampedX, clampedY, color, 16, { speed: 36, gravity: 0 });
      vfx?.popup(clampedX, clampedY - 18, isFirst ? '🌀 포털 A 개방!' : '🌀 포털 B 연결!', color, 1.0);
      return { ok: true, sound: 'portal', achievement: 'tool-portal' };
    }

    if (tool === 'freeze') {
      if (this.timeMode === 'normal') {
        this.timeMode = 'frozen';
        this.timeScale = 0;
        this.timeModeTimer = 5.5;
        vfx?.burst(wx, wy, '#BAE6FD', 22, { speed: 46, gravity: 0 });
        vfx?.popup(WORLD_W * 0.5, 92, '❄️ THE WORLD! 시간 정지 (5.5s)', '#7DD3FC', 1.15);
      } else if (this.timeMode === 'frozen') {
        this.timeMode = 'hyper';
        this.timeScale = 2.2;
        this.timeModeTimer = 6.0;
        vfx?.burst(wx, wy, '#FDE047', 18, { speed: 52, gravity: 0 });
        vfx?.popup(WORLD_W * 0.5, 92, '⏩ 2.2x 하이퍼 가속!', '#FDE047', 1.15);
      } else {
        this.timeMode = 'normal';
        this.timeScale = 1.0;
        this.timeModeTimer = 0;
        vfx?.popup(WORLD_W * 0.5, 92, '⏱️ 정상 시간 복귀', '#E2E8F0', 1.0);
      }
      return { ok: true, sound: 'freeze', achievement: 'tool-freeze' };
    }

    if (tool === 'treat') {
      if (this.treats.length >= 4) this.treats.shift();
      const kind = Math.random() < 0.5 ? 'bone' : 'fish';
      this.treats.push({ x: wx, y: Math.max(46, Math.min(WORLD_H - 22, wy)), kind, age: 0, eaten: false });
      vfx?.burst(wx, wy, '#F9A8D4', 10, { speed: 26, gravity: 55 });
      vfx?.popup(wx, wy - 14, kind === 'bone' ? '🦴 뼈다귀 간식!' : '🐟 생선 간식!', '#F9A8D4', 0.95);
      // Attract pets!
      for (const p of (pets || [])) {
        p.treatTarget = { x: wx, y: wy };
      }
      return { ok: true, sound: 'pet', achievement: 'pet-lover' };
    }

    if (tool === 'lifebuoy') {
      this.lifebuoys.push({
        sx: WORLD_W * 0.5, sy: 12,
        tx: wx, ty: Math.max(52, Math.min(WORLD_H - 22, wy)),
        x: WORLD_W * 0.5, y: 12,
        t: 0, landed: false, life: 11.0, claimedBy: null
      });
      vfx?.popup(wx, wy - 16, '🛟 구조 튜브 투척!', '#FB923C', 1.0);
      return { ok: true, sound: 'splash', achievement: 'ev-flood' };
    }

    if (tool === 'vacuum') {
      // Sucks particles & spawns a souvenir compressed crystal!
      this.crystals.push({
        x: Math.max(28, Math.min(WORLD_W - 28, wx)),
        y: Math.max(52, Math.min(WORLD_H - 24, wy)),
        color: ['#C084FC', '#38BDF8', '#4ADE80', '#FDE047'][this.crystals.length % 4],
        age: 0
      });
      if (this.crystals.length > 8) this.crystals.shift();
      triggerShake?.(2.6, 0.3);
      vfx?.burst(wx, wy, '#C084FC', 20, { speed: 42, gravity: 0 });
      vfx?.popup(wx, wy - 18, '💎 컨텍스트 결정 생성! +40 GP', '#E9D5FF', 1.0);
      return { ok: true, sound: 'blackhole', rewardGp: 40, achievement: 'tool-blackhole' };
    }

    return { ok: false };
  }

  // ── Handle Click Interaction Inside Active Events ──
  handleClick(wx, wy, ctxInfo = {}) {
    const { vfx, triggerShake, jensen } = ctxInfo;

    // 1. Rescue Chibi's Lunchbox from Compaction Black Hole!
    if (this.blackhole && !this.blackhole.lunchbox.rescued) {
      const lb = this.blackhole.lunchbox;
      if (Math.hypot(wx - lb.x, wy - lb.y) < 26 || Math.hypot(wx - this.blackhole.x, wy - this.blackhole.y) < 24) {
        lb.rescued = true;
        lb.x = 248;
        lb.y = 148;
        vfx?.spawnBlessing(lb.x, lb.y);
        vfx?.popup(lb.x, lb.y - 18, '🍱 도시락 구출 성공!! +120 GP', '#FEF08A', 1.1);
        return { hit: true, rewardGp: 120, sound: 'bless', message: '치비의 도시락을 블랙홀에서 구출했습니다!' };
      }
    }

    // 2. Pedal Jensen's Emergency Bicycle Generator during 429 Blackout!
    if (this.blackout && !this.blackout.restored) {
      const jx = (jensen?.x || 180) + 8;
      const jy = (jensen?.y || 128) - 8;
      if (Math.hypot(wx - jx, wy - jy) < 38 || Math.hypot(wx - 210, wy - 134) < 36) {
        this.blackout.clicks++;
        this.blackout.bikePhase += 3.5;
        this.blackout.flicker = 1.0;
        vfx?.burst(jx, jy, '#BEF264', 12, { speed: 34, gravity: 45 });
        if (this.blackout.clicks >= 3) {
          this.blackout.restored = true;
          vfx?.spawnBlessing(jx, jy);
          vfx?.popup(jx, jy - 22, '💡 비상 발전 성공! +100 GP', '#BEF264', 1.1);
          return { hit: true, rewardGp: 100, sound: 'bless', message: '젠슨 자전거 발전기로 비상등을 켰습니다!' };
        }
        vfx?.popup(jx, jy - 18, `🚲 발전기 페달 (${this.blackout.clicks}/3)`, '#FDE047', 1.0);
        return { hit: true, rewardGp: 15, sound: 'crane', message: '페달 회전 중!' };
      }
    }

    // 3. Attack Merge-Conflict Twin-Headed Beetle Boss!
    if (this.boss && this.boss.hp > 0) {
      if (Math.hypot(wx - this.boss.x, wy - this.boss.y) < 34) {
        this.boss.hp = Math.max(0, this.boss.hp - 18);
        this.boss.hitFlash = 0.25;
        triggerShake?.(3.2, 0.25);
        vfx?.burst(wx, wy, '#FCA5A5', 14, { speed: 44, gravity: 60 });
        vfx?.popup(wx, wy - 16, '⚔️ -18 CRIT!', '#FEF08A', 1.05);
        if (this.boss.hp <= 0) {
          this.boss.defeatedTimer = 4.0;
          triggerShake?.(6.0, 0.7);
          vfx?.spawnConfetti(this.boss.x, this.boss.y);
          vfx?.spawnBlessing(this.boss.x, this.boss.y);
          vfx?.popup(this.boss.x, this.boss.y - 24, '🏆 MERGE CONFLICT 처치! +300 GP', '#BEF264', 1.2);
          return { hit: true, rewardGp: 300, sound: 'jackpot', achievement: 'ev-boss', message: '쌍두풍뎅이 보스 처치!' };
        }
        return { hit: true, rewardGp: 20, sound: 'bossLaser', message: '보스 타격!' };
      }
    }

    // 4. Exorcise Hallucination Ghosts!
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const g = this.ghosts[i];
      if (Math.hypot(wx - g.x, wy - g.y) < 22) {
        this.ghosts.splice(i, 1);
        vfx?.burst(g.x, g.y, '#D8B4FE', 16, { speed: 38, gravity: 0 });
        vfx?.popup(g.x, g.y - 16, '👻 퇴마 완료! +60 GP', '#E9D5FF', 1.0);
        return { hit: true, rewardGp: 60, sound: 'ghostZap', achievement: 'ev-ghost', message: '할루시네이션 유령 퇴치!' };
      }
    }

    return { hit: false };
  }

  getSimDt(rawDt) {
    return rawDt * this.timeScale;
  }

  update(rawDt, ctxInfo = {}) {
    this.time += rawDt;
    const { actors, pets, vfx, weather } = ctxInfo;

    // Pocket watch time mode countdown (uses real dt!)
    if (this.timeModeTimer > 0) {
      this.timeModeTimer -= rawDt;
      if (this.timeModeTimer <= 0) {
        this.timeMode = 'normal';
        this.timeScale = 1.0;
      }
    }

    const dt = rawDt * (this.timeMode === 'frozen' ? 0.05 : this.timeScale);

    // Update Compaction Black Hole
    if (this.blackhole) {
      const bh = this.blackhole;
      bh.age += dt;
      for (const n of bh.notes) {
        n.angle += n.speed * dt * (1 + bh.age * 0.14);
        n.radius = Math.max(4, n.radius - dt * 5.2);
      }
      if (!bh.lunchbox.rescued) {
        // Slowly pulled toward black hole rim!
        const dx = bh.x - bh.lunchbox.x;
        const dy = bh.y - bh.lunchbox.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 18) {
          bh.lunchbox.x += (dx / dist) * dt * 8.5;
          bh.lunchbox.y += (dy / dist) * dt * 8.5;
        }
        // If user didn't click by 7.5s, Claudio automatically rescues it!
        if (bh.age > 7.5 && !bh.lunchbox.pulledByPet) {
          bh.lunchbox.pulledByPet = true;
          bh.lunchbox.rescued = true;
          bh.lunchbox.x = 244;
          bh.lunchbox.y = 148;
          vfx?.popup(244, 130, '🐶 Claudio가 도시락 구출!', '#BEF264', 1.0);
        }
      }
      if (bh.age > 9.5 && !bh.crystalDone) {
        bh.crystalDone = true;
        this.crystals.push({ x: bh.x, y: bh.y + 8, color: '#C084FC', age: 0 });
        vfx?.spawnBlessing(bh.x, bh.y);
        vfx?.popup(bh.x, bh.y - 20, '💎 컴팩션 결정 완성!', '#E9D5FF', 1.05);
      }
      if (bh.age > 14 && weather === 'blackhole') {
        // Loop gently if pinned to blackhole weather
        bh.age = 0;
        bh.crystalDone = false;
        bh.lunchbox = { x: 222, y: 142, rescued: false, pulledByPet: false };
        bh.notes.forEach((n, i) => { n.radius = 56 + (i % 4) * 14; });
      }
    }

    // Update Blackout
    if (this.blackout) {
      this.blackout.bikePhase += dt * (this.blackout.restored ? 10 : 4.5);
      if (this.blackout.flicker > 0) this.blackout.flicker = Math.max(0, this.blackout.flicker - dt * 2.2);
    }

    // Update Merge-Conflict Boss Battle!
    if (this.boss) {
      const b = this.boss;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
      if (b.hp > 0) {
        b.x = 152 + Math.sin(this.time * 1.6) * 32;
        b.y = 108 + Math.cos(this.time * 2.3) * 12;
        b.fireTimer -= dt;
        if (b.fireTimer <= 0) {
          b.fireTimer = 0.55;
          // Agents auto-fire color-coded code lasers at the boss!
          const list = Array.from(actors || []);
          const shooter = list[Math.floor(Math.random() * list.length)];
          if (shooter) {
            const colMap = { claude: '#FB923C', gemini: '#60A5FA', codex: '#34D399', hermes: '#FDE047' };
            b.lasers.push({
              x1: shooter.x + 8, y1: shooter.y - 10,
              x2: b.x + (Math.random() - 0.5) * 14, y2: b.y + (Math.random() - 0.5) * 10,
              color: colMap[shooter.data?.provider] || '#60A5FA',
              life: 0.28
            });
            b.hp = Math.max(1, b.hp - 1.5);
            b.hitFlash = 0.1;
            vfx?.burst(b.x, b.y, '#FDE047', 4, { speed: 28, gravity: 40 });
          }
          // Boss fires red syntax shards outward
          const ang = Math.random() * Math.PI * 2;
          b.projectiles.push({
            x: b.x, y: b.y,
            vx: Math.cos(ang) * 58, vy: Math.sin(ang) * 58,
            life: 1.6
          });
        }
      } else {
        b.defeatedTimer -= dt;
        if (b.defeatedTimer <= 0 && weather === 'boss_battle') {
          b.hp = 100; // Respawn wave in pinned Boss Battle mode!
          vfx?.popup(b.x, b.y - 24, '👾 WAVE 2 보스 출현!', '#FCA5A5', 1.05);
        }
      }
      for (let i = b.lasers.length - 1; i >= 0; i--) {
        b.lasers[i].life -= dt;
        if (b.lasers[i].life <= 0) b.lasers.splice(i, 1);
      }
      for (let i = b.projectiles.length - 1; i >= 0; i--) {
        const p = b.projectiles[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (p.life <= 0) b.projectiles.splice(i, 1);
      }
    }

    // Update Hallucination Ghosts
    for (const g of this.ghosts) {
      g.phase += dt * 3.2;
      g.x += g.vx * dt;
      g.y += (g.vy + Math.sin(g.phase) * 14) * dt;
      if (g.x < 28 || g.x > WORLD_W - 32) g.vx *= -1;
      if (g.y < 52 || g.y > WORLD_H - 36) g.vy *= -1;
    }
    if (weather === 'ghosts' && this.ghosts.length < 2 && Math.random() < dt * 0.7) {
      this.ghosts.push({
        id: `gh-re-${Date.now()}`,
        x: 60 + Math.random() * 260, y: 80 + Math.random() * 120,
        vx: (Math.random() < 0.5 ? -1 : 1) * 18, vy: 8,
        phase: 0, quote: '환각 패키지 생성 중... 👻', hp: 1
      });
    }

    // Update Cache-Hit Jackpot
    if (this.jackpot) {
      const jp = this.jackpot;
      jp.age += dt;
      if (!jp.stopped[0] && jp.age > 0.7) { jp.stopped[0] = true; jp.reels[0] = 7; }
      if (!jp.stopped[1] && jp.age > 1.3) { jp.stopped[1] = true; jp.reels[1] = 7; }
      if (!jp.stopped[2] && jp.age > 1.9) { jp.stopped[2] = true; jp.reels[2] = 7; }
      for (let r = 0; r < 3; r++) {
        if (!jp.stopped[r]) jp.reels[r] = Math.floor(this.time * 18 + r * 3) % 10;
      }
      if (jp.stopped[2] && Math.random() < dt * 18) {
        jp.coins.push({
          x: 152 + (Math.random() - 0.5) * 44,
          y: 64,
          vx: (Math.random() - 0.5) * 75,
          vy: -45 - Math.random() * 55,
          life: 2.2
        });
      }
      for (let i = jp.coins.length - 1; i >= 0; i--) {
        const c = jp.coins[i];
        c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 150 * dt; c.life -= dt;
        if (c.life <= 0) jp.coins.splice(i, 1);
      }
    }

    // Update Thermal Lava Toast
    if (this.lava) {
      this.lava.heat = Math.min(1, this.lava.heat + dt * 0.8);
      this.lava.toastPhase += dt;
      if (this.lava.toastPhase > 4.0 && !this.lava.toastPopped) {
        this.lava.toastPopped = true;
        vfx?.burst(260, 52, '#FDE047', 12, { speed: 32, gravity: 60 });
        vfx?.popup(260, 40, '🍞 CUDA 토스트 완성!!', '#FDE68A', 1.0);
      }
      if (this.lava.toastPhase > 9.0) {
        this.lava.toastPhase = 0;
        this.lava.toastPopped = false;
      }
    }

    // Update Disco Ball
    if (this.disco) {
      this.disco.ballY += (26 - this.disco.ballY) * Math.min(1, dt * 4);
      this.disco.angle += dt * 2.4;
    }

    // Update SKILL.md Origami Cranes
    for (let i = this.cranes.length - 1; i >= 0; i--) {
      const c = this.cranes[i];
      c.life -= dt;
      c.phase += dt * 8;
      c.x += c.vx * dt;
      c.y += (c.vy + Math.sin(c.phase * 0.5) * 14) * dt;
      if (c.x < 24 || c.x > WORLD_W - 24) c.vx *= -1;
      if (c.y < 38 || c.y > WORLD_H - 36) c.vy *= -1;
      if (c.life <= 0) this.cranes.splice(i, 1);
    }

    // Update Coffee Drops
    for (let i = this.coffeeDrops.length - 1; i >= 0; i--) {
      const d = this.coffeeDrops[i];
      if (!d.landed) {
        d.y += d.vy * dt;
        if (d.y >= d.targetY) {
          d.y = d.targetY;
          d.landed = true;
          vfx?.burst(d.x, d.y, '#D97706', 5, { speed: 18, gravity: 55 });
        }
      } else {
        d.life -= dt;
        if (d.life <= 0) this.coffeeDrops.splice(i, 1);
      }
    }

    // Update Twin Portals & Teleportation!
    for (const p of this.portals) {
      p.age += dt;
      for (const [k, cd] of p.cooldowns.entries()) {
        if (cd - dt <= 0) p.cooldowns.delete(k);
        else p.cooldowns.set(k, cd - dt);
      }
    }
    if (this.portals.length === 2) {
      const [pA, pB] = this.portals;
      const entities = [...(actors || []), ...(pets || [])];
      for (const ent of entities) {
        const key = ent.id || ent.name;
        if (pA.cooldowns.has(key) || pB.cooldowns.has(key)) continue;
        if (Math.hypot(ent.x + 8 - pA.x, ent.y - pA.y) < 12) {
          ent.x = pB.x - 8; ent.y = pB.y; ent.vz = 42;
          pB.cooldowns.set(key, 3.0); pA.cooldowns.set(key, 3.0);
          vfx?.burst(pB.x, pB.y, pB.color, 10, { speed: 28, gravity: 0 });
          vfx?.popup(pB.x, pB.y - 16, '🌀 WARP!', pB.color, 0.9);
        } else if (Math.hypot(ent.x + 8 - pB.x, ent.y - pB.y) < 12) {
          ent.x = pA.x - 8; ent.y = pA.y; ent.vz = 42;
          pA.cooldowns.set(key, 3.0); pB.cooldowns.set(key, 3.0);
          vfx?.burst(pA.x, pA.y, pA.color, 10, { speed: 28, gravity: 0 });
          vfx?.popup(pA.x, pA.y - 16, '🌀 WARP!', pA.color, 0.9);
        }
      }
    }

    // Update Pet Treats
    for (let i = this.treats.length - 1; i >= 0; i--) {
      const tr = this.treats[i];
      tr.age += dt;
      for (const p of (pets || [])) {
        if (Math.hypot(p.x + 8 - tr.x, p.y - tr.y) < 16) {
          tr.eaten = true;
          p.heartTimer = 3.0;
          p.vz = 55;
          vfx?.burst(tr.x, tr.y, '#F472B6', 10, { speed: 26, gravity: 45 });
          vfx?.popup(tr.x, tr.y - 16, '♥ 냠냠!', '#F9A8D4', 0.95);
          break;
        }
      }
      if (tr.eaten || tr.age > 24) this.treats.splice(i, 1);
    }

    // Update Lifebuoys
    for (let i = this.lifebuoys.length - 1; i >= 0; i--) {
      const lb = this.lifebuoys[i];
      if (!lb.landed) {
        lb.t = Math.min(1, lb.t + dt * 2.2);
        lb.x = lb.sx + (lb.tx - lb.sx) * lb.t;
        lb.y = lb.sy + (lb.ty - lb.sy) * lb.t - Math.sin(lb.t * Math.PI) * 34;
        if (lb.t >= 1) {
          lb.landed = true;
          vfx?.spawnSplash(lb.x, lb.y, 1.1);
        }
      } else {
        lb.life -= dt;
        if (lb.life <= 0) this.lifebuoys.splice(i, 1);
      }
    }

    // Update Souvenir Crystals
    for (const cr of this.crystals) cr.age += dt;
  }

  // ── DRAW UNDER CHARACTERS (Floor Cracks, Portals, Treats, Lifebuoys, Crystals) ──
  drawUnder(ctx) {
    // 1. Lava Floor Cracks (Thermal Throttling 95°C!)
    if (this.lava) {
      ctx.save();
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 5);
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.72 * this.lava.heat * pulse})`;
      ctx.lineWidth = 2;
      const cracks = [
        [[36, 98], [76, 118], [116, 112], [148, 134]],
        [[168, 138], [204, 152], [244, 140], [272, 166]],
        [[64, 184], [108, 174], [148, 206], [196, 198]],
        [[212, 82], [242, 102], [270, 96]]
      ];
      for (const line of cracks) {
        ctx.beginPath();
        line.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
        ctx.strokeStyle = `rgba(254, 240, 138, ${0.55 * this.lava.heat * pulse})`;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.strokeStyle = `rgba(249, 115, 22, ${0.72 * this.lava.heat * pulse})`;
        ctx.lineWidth = 2;
      }
      for (const b of this.lava.bubbles) {
        const r = 1.5 + Math.abs(Math.sin(this.time * 3 + b.phase)) * 2.5;
        ctx.fillStyle = 'rgba(251, 146, 60, 0.75)';
        ctx.beginPath();
        ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Twin Portals on floor!
    for (const p of this.portals) {
      ctx.save();
      const rot = this.time * 4;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(5, 8, 16, 0.85)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Inner spinning ring
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 5, rot, rot + Math.PI * 1.2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Pet Treats
    for (const tr of this.treats) {
      ctx.save();
      ctx.translate(Math.round(tr.x), Math.round(tr.y));
      if (tr.kind === 'bone') {
        ctx.fillStyle = '#FEF3C7';
        ctx.fillRect(-4, -1, 8, 2);
        ctx.fillRect(-5, -2, 2, 4);
        ctx.fillRect(3, -2, 2, 4);
      } else {
        ctx.fillStyle = '#60A5FA';
        ctx.fillRect(-4, -2, 6, 4);
        ctx.fillRect(2, -3, 2, 6);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(-3, -1, 1, 1);
      }
      ctx.restore();
    }

    // 4. Thrown Lifebuoy Tubes
    for (const lb of this.lifebuoys) {
      const bob = lb.landed ? Math.sin(this.time * 4 + lb.x) * 1.5 : 0;
      ctx.save();
      ctx.translate(Math.round(lb.x), Math.round(lb.y + bob));
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 0); ctx.lineTo(-5, 0);
      ctx.moveTo(5, 0); ctx.lineTo(7, 0);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Souvenir Compressed Crystals
    for (const cr of this.crystals) {
      const bob = Math.sin(this.time * 3 + cr.x) * 2;
      ctx.save();
      ctx.translate(Math.round(cr.x), Math.round(cr.y + bob));
      ctx.fillStyle = cr.color;
      ctx.beginPath();
      ctx.moveTo(0, -6); ctx.lineTo(4, 0); ctx.lineTo(0, 5); ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(-1, -4, 2, 3);
      ctx.restore();
    }
  }

  // ── DRAW OVER CHARACTERS (Black Hole, Boss, Ghosts, Blackout Cones, Jackpot, Disco, Cranes) ──
  drawOver(ctx, ctxInfo = {}) {
    const { actors, jensen } = ctxInfo;

    // 1. Coffee Drops
    for (const d of this.coffeeDrops) {
      ctx.save();
      ctx.translate(Math.round(d.x), Math.round(d.y));
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-3, -3, 6, 5);
      ctx.fillStyle = '#92400E';
      ctx.fillRect(-2, -2, 4, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(-1, -6 - Math.floor(Math.sin(this.time * 8 + d.x) * 2), 1, 2);
      ctx.restore();
    }

    // 2. SKILL.md Origami Cranes
    for (const c of this.cranes) {
      const flap = Math.sin(c.phase) * 4;
      ctx.save();
      ctx.translate(Math.round(c.x), Math.round(c.y));
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(2, -3); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-2, 0); ctx.lineTo(2, 0); ctx.lineTo(0, -6 + flap); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 3. Compaction Black Hole + Chibi's Lunchbox Rescue (Astra's Signature Scene!)
    if (this.blackhole) {
      const bh = this.blackhole;
      ctx.save();
      // Accretion vortex rings
      for (let r = 34; r >= 8; r -= 6) {
        ctx.strokeStyle = r > 20 ? 'rgba(168, 85, 247, 0.45)' : 'rgba(233, 213, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bh.x, bh.y, r, this.time * 4 + r, this.time * 4 + r + Math.PI * 1.45);
        ctx.stroke();
      }
      // Event horizon core
      ctx.fillStyle = '#05020C';
      ctx.beginPath();
      ctx.arc(bh.x, bh.y, 11 + Math.sin(this.time * 9) * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Spiraling sticky notes
      for (const n of bh.notes) {
        const nx = bh.x + Math.cos(n.angle) * n.radius;
        const ny = bh.y + Math.sin(n.angle) * n.radius * 0.72;
        ctx.fillStyle = n.color;
        ctx.fillRect(Math.round(nx - 2), Math.round(ny - 2), 4, 4);
      }

      // Chibi's Lunchbox tethered with Codex's emerald safety rope!
      const lb = bh.lunchbox;
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(256, 152);
      ctx.lineTo(lb.x, lb.y);
      ctx.stroke();

      // Pixel Bento Lunchbox
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(Math.round(lb.x - 6), Math.round(lb.y - 4), 12, 8);
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(Math.round(lb.x - 5), Math.round(lb.y - 3), 10, 3);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(Math.round(lb.x - 6), Math.round(lb.y - 1), 12, 2);

      // Click prompt tag
      ctx.font = 'bold 7px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = lb.rescued ? '#BEF264' : '#FEF08A';
      ctx.fillText(lb.rescued ? '🍱 구출 완료!' : '🍱 클릭 구출!', lb.x, lb.y - 8);
      ctx.restore();
    }

    // 4. Merge-Conflict Twin-Headed Beetle Boss + Code Lasers!
    if (this.boss) {
      const b = this.boss;
      ctx.save();
      // Draw agent code lasers
      for (const l of b.lasers) {
        ctx.strokeStyle = l.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      // Draw boss projectiles
      for (const p of b.projectiles) {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(Math.round(p.x - 2), Math.round(p.y - 2), 4, 4);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(Math.round(p.x - 1), Math.round(p.y - 1), 2, 2);
      }

      if (b.hp > 0) {
        const bx = Math.round(b.x);
        const by = Math.round(b.y);
        // Floor shadow
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(bx, by + 22, 20, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Beetle metallic shell
        ctx.fillStyle = b.hitFlash > 0 ? '#FFFFFF' : '#7F1D1D';
        ctx.fillRect(bx - 16, by - 12, 32, 22);
        ctx.fillStyle = b.hitFlash > 0 ? '#FEF08A' : '#DC2626';
        ctx.fillRect(bx - 13, by - 15, 26, 18);
        // Glowing yellow stripes
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(bx - 10, by - 9, 20, 2);
        ctx.fillRect(bx - 8, by - 3, 16, 2);

        // Twin heads: OURS (left) vs THEIRS (right)
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(bx - 22, by - 10, 8, 8);
        ctx.fillStyle = '#F97316';
        ctx.fillRect(bx + 14, by - 10, 8, 8);
        // Glowing eyes
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx - 20, by - 8, 2, 2);
        ctx.fillRect(bx + 18, by - 8, 2, 2);

        // Animated legs
        const legWig = Math.sin(this.time * 14) * 2;
        ctx.fillStyle = '#1E293B';
        for (let i = -1; i <= 1; i++) {
          ctx.fillRect(bx - 19, by + i * 5 + legWig, 4, 2);
          ctx.fillRect(bx + 15, by + i * 5 - legWig, 4, 2);
        }

        // Boss HP Bar
        const bw = 54;
        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
        ctx.fillRect(bx - bw / 2 - 1, by - 26, bw + 2, 7);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(bx - bw / 2, by - 25, Math.round((b.hp / b.maxHp) * bw), 5);
        ctx.font = 'bold 6px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(`MERGE BOSS ${Math.ceil(b.hp)}%`, bx, by - 28);
      }
      ctx.restore();
    }

    // 5. Hallucination Ghosts
    for (const g of this.ghosts) {
      ctx.save();
      const gx = Math.round(g.x);
      const gy = Math.round(g.y);
      ctx.globalAlpha = 0.72 + Math.sin(g.phase * 2) * 0.2;
      ctx.fillStyle = '#A855F7';
      ctx.fillRect(gx - 6, gy - 8, 12, 12);
      ctx.fillRect(gx - 4, gy - 10, 8, 2);
      // Wavy bottom tail
      ctx.fillRect(gx - 6, gy + 4, 3, 2);
      ctx.fillRect(gx - 1, gy + 4, 3, 3);
      ctx.fillRect(gx + 3, gy + 4, 3, 2);
      // Spooky eyes
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(gx - 3, gy - 5, 2, 3);
      ctx.fillRect(gx + 1, gy - 5, 2, 3);
      ctx.globalAlpha = 0.95;
      ctx.font = '6px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E9D5FF';
      ctx.fillText(g.quote, gx, gy - 13);
      ctx.restore();
    }

    // 6. Cache-Hit Slot Jackpot Banner + Coins
    if (this.jackpot) {
      const jp = this.jackpot;
      ctx.save();
      const cx = 152;
      const cy = 46;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(cx - 46, cy - 16, 92, 28);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 46, cy - 16, 92, 28);
      for (let r = 0; r < 3; r++) {
        const rx = cx - 34 + r * 26;
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(rx, cy - 10, 18, 16);
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = jp.stopped[r] ? '#FDE047' : '#94A3B8';
        ctx.fillText(String(jp.reels[r]), rx + 9, cy + 2);
      }
      // Falling golden coins
      for (const c of jp.coins) {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(Math.round(c.x - 2), Math.round(c.y - 2), 4, 4);
        ctx.fillStyle = '#FEF9C3';
        ctx.fillRect(Math.round(c.x - 1), Math.round(c.y - 1), 2, 2);
      }
      ctx.restore();
    }

    // 7. Thermal Lava Toast Popup on GPU Oven
    if (this.lava && this.lava.toastPopped) {
      ctx.save();
      const bob = Math.sin(this.time * 7) * 2;
      ctx.fillStyle = '#D97706';
      ctx.fillRect(254, 46 + bob, 12, 10);
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(256, 48 + bob, 8, 6);
      ctx.fillStyle = '#76B900';
      ctx.fillRect(258, 50 + bob, 4, 2); // CUDA brand mark!
      ctx.restore();
    }

    // 8. RTX Disco Ball & Rainbow Laser Beams!
    if (this.disco) {
      ctx.save();
      const bx = 224;
      const by = this.disco.ballY;
      // Rod
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(bx - 1, 0, 2, by);
      // Sweeping rainbow beams
      const colors = ['#F43F5E', '#38BDF8', '#A855F7', '#4ADE80', '#FACC15'];
      for (let i = 0; i < 5; i++) {
        const a = this.disco.angle + (i / 5) * Math.PI * 2;
        const tx = bx + Math.cos(a) * 210;
        const ty = by + 160 + Math.sin(a * 1.3) * 60;
        ctx.fillStyle = colors[i];
        ctx.globalAlpha = 0.14;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(tx - 16, ty);
        ctx.lineTo(tx + 16, ty);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Mirror ball
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(bx, by, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      for (let m = 0; m < 6; m++) {
        const mx = bx + Math.cos(this.disco.angle * 2 + m) * 5;
        const my = by + Math.sin(this.disco.angle + m * 2) * 5;
        ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
      }
      ctx.restore();
    }

    // 9. 429 Rate-Limit Blackout Overlay + Flashlight Cones + Jensen Emergency Bike!
    if (this.blackout) {
      ctx.save();
      const darkAlpha = this.blackout.restored ? 0.32 : Math.max(0.52, 0.78 - this.blackout.flicker * 0.25);
      ctx.fillStyle = `rgba(2, 4, 12, ${darkAlpha})`;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Flashlight glow cutouts around every character + Jensen
      ctx.globalCompositeOperation = 'lighter';
      const lights = [];
      for (const a of (actors || [])) lights.push({ x: a.x + 8, y: a.y - 6, r: 34, c: 'rgba(254, 240, 138, 0.24)' });
      if (jensen) lights.push({ x: jensen.x + 8, y: jensen.y - 6, r: this.blackout.restored ? 76 : 44, c: 'rgba(118, 185, 0, 0.34)' });
      for (const lt of lights) {
        const g = ctx.createRadialGradient(lt.x, lt.y, 2, lt.x, lt.y, lt.r);
        g.addColorStop(0, lt.c);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lt.x, lt.y, lt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      // Draw Emergency Bicycle Generator next to Jensen!
      const jx = Math.round((jensen?.x || 180) + 18);
      const jy = Math.round((jensen?.y || 128) + 2);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(jx, jy, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#BEF264';
      const px = jx + Math.cos(this.blackout.bikePhase) * 4;
      const py = jy + Math.sin(this.blackout.bikePhase) * 4;
      ctx.beginPath();
      ctx.moveTo(jx, jy); ctx.lineTo(px, py);
      ctx.stroke();

      // Blinking red EMERGENCY EXIT light at top
      if (Math.sin(this.time * 6) > 0) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.fillRect(WORLD_W - 44, 30, 26, 8);
        ctx.font = 'bold 6px "JetBrains Mono", monospace';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText('EXIT', WORLD_W - 31, 36);
      }
      ctx.restore();
    }

    // 10. Pocket Watch Time Freeze / Hyper Tint Overlay
    if (this.timeMode === 'frozen') {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, WORLD_W - 4, WORLD_H - 4);
      ctx.restore();
    } else if (this.timeMode === 'hyper') {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, WORLD_W - 4, WORLD_H - 4);
      ctx.restore();
    }
  }
}
