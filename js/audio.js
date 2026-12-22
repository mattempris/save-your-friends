'use strict';
// WebAudio chiptune sound effects and a looping background tune. M mutes.

SYF.audio = {
  ctx: null,
  master: null,
  muted: false,
  musicOn: false,
  _timer: null,
  _step: 0,
  _next: 0,
  track: 'main', // 'main' or 'reggae' (the sound system on Level 3)
  reggaeVol: 0.5,

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.45;
      this.master.connect(this.ctx.destination);
      this._noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate);
      const d = this._noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) {
      this.ctx = null;
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.45;
  },

  tone(freq, dur, type = 'square', vol = 0.12, slideTo = 0, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  },

  noise(dur, vol = 0.2, freq = 1200, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  },

  play(name) {
    switch (name) {
      case 'jump': this.tone(280, 0.14, 'square', 0.08, 620); break;
      case 'land': this.noise(0.05, 0.08, 500); break;
      case 'pickup': this.tone(660, 0.08, 'square', 0.1); this.tone(990, 0.12, 'square', 0.1, 0, 0.07); break;
      case 'speed': this.tone(440, 0.3, 'sawtooth', 0.08, 1760); break;
      case 'drop': this.tone(500, 0.12, 'triangle', 0.1, 200); break;
      case 'shoot': this.tone(900, 0.08, 'square', 0.07, 200); break;
      case 'hit': this.noise(0.08, 0.15, 3000); this.tone(200, 0.08, 'square', 0.08, 90); break;
      case 'hurt': this.tone(400, 0.3, 'sawtooth', 0.12, 80); this.noise(0.2, 0.12, 900); break;
      case 'burn': this.noise(0.35, 0.18, 1800); this.tone(300, 0.25, 'sawtooth', 0.06, 100); break;
      case 'splash': this.noise(0.4, 0.2, 2500); break;
      case 'bounce': this.tone(180, 0.12, 'square', 0.08, 90); break;
      case 'dig': this.noise(0.07, 0.12, 700); break;
      case 'pull': this.tone(150, 0.5, 'triangle', 0.12, 420); break;
      case 'cage': this.noise(0.1, 0.08, 400); break;
      case 'slide': this.tone(900, 0.9, 'triangle', 0.06, 220); break;
      case 'bossShot': this.tone(140, 0.35, 'sawtooth', 0.1, 60); break;
      case 'windup': this.tone(120, 0.5, 'square', 0.04, 360); break;
      case 'roar': this.tone(90, 0.7, 'sawtooth', 0.12, 50); this.noise(0.5, 0.08, 600); break;
      case 'boom':
        this.noise(0.8, 0.3, 900);
        this.tone(120, 0.8, 'square', 0.1, 30);
        break;
      case 'poison': this.tone(220, 0.15, 'square', 0.04, 200); break;
      case 'death': [440, 370, 311, 262, 196].forEach((f, i) => this.tone(f, 0.18, 'square', 0.1, 0, i * 0.15)); break;
      case 'start': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, 'square', 0.09, 0, i * 0.08)); break;
      case 'win':
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.2, 'square', 0.1, 0, i * 0.12));
        break;
      case 'select': this.tone(880, 0.05, 'square', 0.07); break;
      case 'floor': [392, 523, 659].forEach((f, i) => this.tone(f, 0.1, 'triangle', 0.1, 0, i * 0.07)); break;
      case 'jump2': this.tone(420, 0.12, 'square', 0.08, 900); break;
      case 'draw': this.tone(220, 0.4, 'triangle', 0.05, 330); break;
      case 'arrow': this.noise(0.12, 0.1, 4000); this.tone(700, 0.1, 'triangle', 0.05, 300); break;
      case 'ping': this.tone(1800, 0.12, 'square', 0.05, 1400); break;
      case 'thud': this.noise(0.3, 0.3, 400); this.tone(70, 0.3, 'square', 0.12, 40); break;
      case 'crumble': this.noise(0.25, 0.15, 900); break;
      case 'chomp': this.tone(160, 0.1, 'square', 0.1, 70); this.noise(0.08, 0.12, 1500, 0.04); break;
      case 'snip': this.tone(2400, 0.05, 'square', 0.06, 1200); this.tone(2000, 0.05, 'square', 0.06, 1000, 0.07); break;
      case 'hiss': this.noise(1.2, 0.2, 5000); break;
      case 'unlock': [660, 880, 1320].forEach((f, i) => this.tone(f, 0.09, 'square', 0.08, 0, i * 0.06)); break;
      case 'row': this.noise(0.15, 0.06, 1200); break;
      case 'clack': this.noise(0.03, 0.08, 2500); break;
      case 'cheer': [523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.09, 0, i * 0.09)); break;
      case 'splat': this.noise(0.25, 0.25, 1400); this.tone(160, 0.2, 'square', 0.1, 60); break;
      case 'ratchet': [0, 0.05, 0.1].forEach((d) => this.noise(0.03, 0.12, 5000, d)); break;
      case 'engine': this.tone(70, 0.25, 'sawtooth', 0.05, 95); break;
      case 'crash': this.noise(0.4, 0.28, 2200); this.tone(110, 0.3, 'square', 0.08, 50); break;
      case 'twang': this.tone(520, 0.25, 'triangle', 0.1, 260); break;
      case 'wave': this.tone(55, 0.35, 'sine', 0.22, 45); break;
      case 'bigwave': this.tone(45, 0.7, 'sine', 0.3, 35); this.noise(0.5, 0.08, 300); break;
      case 'blip': this.tone(1200, 0.03, 'square', 0.04); break;
      case 'coin': this.tone(988, 0.06, 'square', 0.08); this.tone(1319, 0.14, 'square', 0.08, 0, 0.06); break;
      case 'diamond': [1319, 1568, 1976, 2637].forEach((f, i) => this.tone(f, 0.08, 'triangle', 0.09, 0, i * 0.05)); break;
      case 'portal': this.tone(200, 0.5, 'sine', 0.12, 1200); this.tone(300, 0.5, 'triangle', 0.06, 1800, 0.05); break;
      case 'boing': this.tone(180, 0.25, 'sine', 0.16, 720); break;
      case 'zap': this.noise(0.15, 0.1, 6000); this.tone(1200, 0.12, 'sawtooth', 0.05, 300); break;
      case 'squeak': this.tone(1400, 0.08, 'square', 0.07, 1900); this.tone(1700, 0.1, 'square', 0.07, 1100, 0.08); break;
      case 'cluck': this.tone(500, 0.06, 'square', 0.06, 700); this.tone(450, 0.08, 'square', 0.05, 300, 0.08); break;
      case 'stomp': this.tone(300, 0.1, 'square', 0.1, 80); this.noise(0.08, 0.1, 1200); break;
      case 'hoho': [196, 175, 147].forEach((f, i) => this.tone(f, 0.22, 'sawtooth', 0.08, 0, i * 0.24)); break;
      case 'caught': [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.1, 'square', 0.08, 0, i * 0.07)); break;
    }
  },

  // ---- background tune: an original loop over Am - F - C - G ----
  startMusic() {
    if (this.musicOn) return;
    this.musicOn = true;
    this._step = 0;
    this._next = this.ctx ? this.ctx.currentTime + 0.1 : 0;
    clearInterval(this._timer);
    this._timer = setInterval(() => this._schedule(), 30);
  },

  stopMusic() {
    this.musicOn = false;
    clearInterval(this._timer);
    this._timer = null;
  },

  _schedule() {
    if (!this.ctx || this.muted || !this.musicOn) {
      if (this.ctx) this._next = this.ctx.currentTime + 0.1;
      return;
    }
    if (this.track === 'reggae') return this._reggae();
    const sixteenth = 60 / 132 / 4;
    const roots = [110, 87.31, 130.81, 98];
    const arps = [
      [440, 523.25, 659.25, 523.25],
      [349.23, 440, 523.25, 440],
      [523.25, 659.25, 783.99, 659.25],
      [392, 493.88, 587.33, 493.88],
    ];
    const lead = [
      659.25, 0, 587.33, 0, 523.25, 0, 587.33, 659.25, 0, 0, 659.25, 0, 783.99, 0, 659.25, 0,
      698.46, 0, 659.25, 0, 587.33, 0, 523.25, 0, 440, 0, 0, 0, 523.25, 0, 587.33, 0,
      659.25, 0, 783.99, 0, 880, 0, 783.99, 659.25, 0, 0, 587.33, 0, 523.25, 0, 587.33, 0,
      587.33, 0, 493.88, 0, 392, 0, 493.88, 0, 587.33, 0, 0, 0, 493.88, 0, 0, 0,
    ];
    while (this._next < this.ctx.currentTime + 0.12) {
      const s = this._step % 64;
      const bar = Math.floor(s / 16);
      const delay = this._next - this.ctx.currentTime;
      if (s % 2 === 0) this.tone(roots[bar] * (s % 4 === 0 ? 1 : 2), sixteenth * 1.8, 'triangle', 0.09, 0, delay);
      this.tone(arps[bar][s % 4] / 2, sixteenth * 0.9, 'square', 0.018, 0, delay);
      if (lead[s]) this.tone(lead[s], sixteenth * 1.9, 'square', 0.035, 0, delay);
      if (s % 4 === 2) this.noise(0.04, 0.04, 6000, delay);
      this._next += sixteenth;
      this._step++;
    }
  },

  // An original reggae-style loop for the sound system: offbeat chord stabs, a one-drop beat and a bass line.
  _reggae() {
    const sixteenth = 60 / 150 / 4;
    const v = Math.max(0.05, this.reggaeVol);
    const roots = [110, 98, 87.31, 98];
    const chords = [
      [440, 523.25, 659.25],
      [392, 493.88, 587.33],
      [349.23, 440, 523.25],
      [392, 493.88, 587.33],
    ];
    const bass = { 0: 1, 3: 1, 6: 1.5, 10: 2, 12: 1.5, 14: 1.335 };
    const lead = [
      659.25, 0, 0, 0, 783.99, 0, 659.25, 0, 587.33, 0, 0, 0, 523.25, 0, 0, 0,
      587.33, 0, 0, 0, 0, 0, 493.88, 0, 587.33, 0, 659.25, 0, 0, 0, 0, 0,
      523.25, 0, 0, 0, 440, 0, 523.25, 0, 587.33, 0, 0, 0, 523.25, 0, 440, 0,
      493.88, 0, 0, 0, 587.33, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ];
    while (this._next < this.ctx.currentTime + 0.12) {
      const s = this._step % 64;
      const bar = Math.floor(s / 16), b = s % 16;
      const delay = this._next - this.ctx.currentTime;
      if (bass[b]) this.tone(roots[bar] * bass[b] * 0.5, sixteenth * 2.4, 'sine', 0.3 * v, 0, delay);
      if (b % 4 === 2) for (const f of chords[bar]) this.tone(f, 0.06, 'square', 0.022 * v, 0, delay);
      if (b === 8) {
        this.tone(60, 0.25, 'sine', 0.35 * v, 40, delay);
        this.noise(0.04, 0.12 * v, 5000, delay);
      }
      if (b % 2 === 1) this.noise(0.02, 0.03 * v, 8000, delay);
      if (lead[s]) this.tone(lead[s], sixteenth * 3, 'triangle', 0.05 * v, 0, delay);
      this._next += sixteenth;
      this._step++;
    }
  },
};
