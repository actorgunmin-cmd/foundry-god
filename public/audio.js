// FOUNDRY GOD — Dark Cyberpunk Synthwave Radio (Zero Ppongjjak!) + 20 Cinematic Game SFX
// Pure WebAudio API, zero external files required.

export class OfficeAudio {
  constructor() {
    this.ctx = null;
    this.radioOn = false;
    this.chimeOn = true;
    this.timer = null;
    this.step = 0;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, dur, type = 'triangle', vol = 0.045, delay = 0, cutoff = 2800) {
    const ctx = this.ensureCtx();
    if (!ctx || !freq) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  noise(dur, vol = 0.04, cutoff = 1200, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoff, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  // ── Core Notification & God Power SFX ──
  playAttentionChime() {
    if (!this.chimeOn) return;
    this.tone(587.33, 0.14, 'triangle', 0.045, 0, 2200);
    this.tone(880.0, 0.22, 'triangle', 0.05, 0.1, 2600);
  }

  playDoneChime() {
    if (!this.chimeOn) return;
    [440, 554.37, 659.25, 880].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.05, i * 0.075, 2400));
  }

  playPetPurr() {
    if (!this.chimeOn) return;
    this.tone(440, 0.07, 'sine', 0.04, 0);
    this.tone(587.33, 0.1, 'sine', 0.04, 0.06);
  }

  playSmite() {
    if (!this.chimeOn) return;
    this.noise(0.24, 0.08, 1800, 0);
    this.tone(920, 0.06, 'sawtooth', 0.05, 0, 2400);
    this.tone(210, 0.2, 'sawtooth', 0.065, 0.04, 900);
    this.tone(88, 0.34, 'triangle', 0.08, 0.09, 450);
  }

  playMeteor() {
    if (!this.chimeOn) return;
    this.noise(0.4, 0.09, 520, 0.08);
    this.tone(360, 0.12, 'sawtooth', 0.045, 0, 1200);
    this.tone(150, 0.22, 'sawtooth', 0.06, 0.09, 700);
    this.tone(68, 0.42, 'sine', 0.1, 0.14, 300);
  }

  playSplash() {
    if (!this.chimeOn) return;
    this.noise(0.22, 0.06, 1400, 0);
    this.tone(300, 0.08, 'sine', 0.04, 0);
    this.tone(520, 0.12, 'triangle', 0.04, 0.05);
  }

  playBlessing() {
    if (!this.chimeOn) return;
    [587.33, 739.99, 880.0, 1174.66, 1479.98].forEach((f, i) => {
      this.tone(f, 0.28, 'sine', 0.042, i * 0.06, 3200);
    });
  }

  playGrab() {
    if (!this.chimeOn) return;
    this.tone(392, 0.06, 'triangle', 0.04, 0);
    this.tone(587.33, 0.08, 'triangle', 0.04, 0.04);
  }

  playDrop() {
    if (!this.chimeOn) return;
    this.tone(260, 0.07, 'triangle', 0.045, 0);
    this.tone(150, 0.11, 'sine', 0.055, 0.04);
  }

  // ── New Expansion SFX (Marine Gauss, Dragon, Magic, Blackhole, Jackpot, Freeze, Portal) ──
  playGaussBurst() {
    if (!this.chimeOn) return;
    for (let i = 0; i < 4; i++) {
      this.noise(0.045, 0.065, 2200, i * 0.055);
      this.tone(180 - i * 12, 0.04, 'sawtooth', 0.045, i * 0.055, 1100);
    }
  }

  playDropPod() {
    if (!this.chimeOn) return;
    this.noise(0.36, 0.09, 640, 0);
    this.tone(92, 0.35, 'sawtooth', 0.075, 0.02, 420);
    this.tone(55, 0.45, 'sine', 0.1, 0.06, 260);
  }

  playDragonRoar() {
    if (!this.chimeOn) return;
    this.noise(0.45, 0.08, 720, 0);
    this.tone(145, 0.35, 'sawtooth', 0.06, 0, 620);
    this.tone(110, 0.45, 'sawtooth', 0.065, 0.12, 480);
  }

  playMagicSpell() {
    if (!this.chimeOn) return;
    [784, 987.77, 1174.66, 1567.98].forEach((f, i) => {
      this.tone(f, 0.18, 'sine', 0.04, i * 0.045, 3600);
    });
  }

  playBlackhole() {
    if (!this.chimeOn) return;
    this.tone(220, 0.32, 'sine', 0.06, 0, 500);
    this.tone(130, 0.42, 'triangle', 0.07, 0.1, 380);
    this.tone(75, 0.5, 'sine', 0.08, 0.2, 260);
  }

  playBlackout() {
    if (!this.chimeOn) return;
    this.tone(320, 0.12, 'sawtooth', 0.04, 0, 800);
    this.tone(160, 0.18, 'sawtooth', 0.045, 0.1, 500);
    this.tone(72, 0.3, 'triangle', 0.055, 0.22, 300);
  }

  playBossLaser() {
    if (!this.chimeOn) return;
    this.tone(860, 0.05, 'sawtooth', 0.038, 0, 2600);
    this.tone(420, 0.09, 'sawtooth', 0.04, 0.035, 1600);
  }

  playJackpot() {
    if (!this.chimeOn) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      this.tone(f, 0.2, 'triangle', 0.048, i * 0.055, 3400);
    });
  }

  playPortal() {
    if (!this.chimeOn) return;
    this.tone(340, 0.14, 'sine', 0.045, 0);
    this.tone(680, 0.18, 'sine', 0.045, 0.07);
  }

  playFreeze() {
    if (!this.chimeOn) return;
    [1318.5, 1174.66, 987.77, 1567.98].forEach((f, i) => {
      this.tone(f, 0.24, 'sine', 0.035, i * 0.04, 4000);
    });
  }

  playCoffee() {
    if (!this.chimeOn) return;
    this.noise(0.18, 0.04, 2400, 0);
    this.tone(587.33, 0.1, 'triangle', 0.04, 0.05);
    this.tone(880, 0.14, 'triangle', 0.045, 0.12);
  }

  playGhostZap() {
    if (!this.chimeOn) return;
    this.tone(740, 0.08, 'sine', 0.045, 0);
    this.tone(1120, 0.14, 'triangle', 0.045, 0.05);
  }

  playNamed(name) {
    const map = {
      smite: 'playSmite',
      meteor: 'playMeteor',
      splash: 'playSplash',
      bless: 'playBlessing',
      grab: 'playGrab',
      drop: 'playDrop',
      pet: 'playPetPurr',
      gauss: 'playGaussBurst',
      droppod: 'playDropPod',
      dragon: 'playDragonRoar',
      magic: 'playMagicSpell',
      blackhole: 'playBlackhole',
      blackout: 'playBlackout',
      bossLaser: 'playBossLaser',
      jackpot: 'playJackpot',
      portal: 'playPortal',
      freeze: 'playFreeze',
      coffee: 'playCoffee',
      ghostZap: 'playGhostZap',
      crane: 'playMagicSpell'
    };
    const fn = map[name];
    if (fn && typeof this[fn] === 'function') this[fn]();
  }

  toggleRadio() {
    this.radioOn = !this.radioOn;
    if (this.radioOn) {
      this.ensureCtx();
      this.startLoop();
    } else {
      this.stopLoop();
    }
    return this.radioOn;
  }

  toggleChime() {
    this.chimeOn = !this.chimeOn;
    if (this.chimeOn) this.tone(783.99, 0.1, 'triangle', 0.04, 0);
    return this.chimeOn;
  }

  startLoop() {
    this.stopLoop();
    // Sleek Dark Cyberpunk Lo-Fi Synthwave in D minor9 (Dm9 -> Bbmaj7 -> Gm7 -> A7sus4) — ZERO ppongjjak!
    const chords = [
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [116.54, 174.61, 220.0, 293.66], // Bbmaj7
      [98.0, 146.83, 174.61, 233.08],  // Gm7
      [110.0, 164.81, 220.0, 293.66]   // A7sus4
    ];
    const arp = [
      587.33, 0, 523.25, 0, 440.0, 0, 659.25, 0,
      587.33, 0, 440.0, 0, 349.23, 0, 523.25, 0,
      466.16, 0, 392.0, 0, 587.33, 0, 523.25, 0,
      440.0, 0, 329.63, 0, 587.33, 0, 0, 0
    ];
    this.timer = setInterval(() => {
      if (!this.radioOn) return;
      const s = this.step % 32;
      const bar = Math.floor(s / 8);
      // Warm deep synth pad on beat 1 of each bar
      if (s % 8 === 0) {
        const ch = chords[bar];
        ch.forEach((f) => this.tone(f, 2.3, 'sawtooth', 0.011, 0, 680));
        this.tone(ch[0] * 0.5, 0.45, 'sine', 0.055, 0, 260); // Deep sub-kick
      }
      // Subtle off-beat lo-fi kick + crisp soft hi-hat
      if (s % 4 === 0 && s % 8 !== 0) {
        this.tone(62, 0.16, 'sine', 0.042, 0, 200);
      }
      if (s % 2 === 1) {
        this.noise(0.03, 0.012, 6500, 0);
      }
      // Glassy dark pluck arpeggio
      if (arp[s]) {
        this.tone(arp[s], 0.32, 'triangle', 0.022, 0, 1750);
      }
      this.step++;
    }, 285);
  }

  stopLoop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
