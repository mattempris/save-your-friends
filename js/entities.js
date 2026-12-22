'use strict';
// World entities: pickups, banner, signs, hazards (fire, blade, lake, gaps), poison cloud,
// mountain, cage + pulley, arch, tunnels, neon letters, dirt grid, flower, slides.

(function () {
  const S = SYF;
  const r = S.art.rect;
  const E = (S.E = {});

  // ---------- pickups ----------
  E.Pickup = class {
    constructor(x, y, kind, trigH = 70) {
      this.x = x;
      this.y = y;
      this.kind = kind;
      this.trigH = trigH;
      this.gone = false;
      this.persistent = kind === 'speed';
      this.layer = 'mid';
    }
    update(game) {
      if (this.gone) return;
      const p = game.player;
      if (p.state === 'dead' || p.state === 'slide') return;
      const trig = { x: this.x - 8, y: this.y + 12 - this.trigH, w: 16, h: this.trigH };
      if (S.overlap(p.box(), trig)) game.collect(this);
    }
    draw(g, game) {
      if (this.gone) return;
      const t = game.t;
      const y = this.y + Math.sin(t * 0.08 + this.x) * 2;
      S.art.glow(g, this.x, y, 16, this.kind === 'speed' ? 'rgba(255,225,79,0.6)' : 'rgba(79,216,255,0.45)');
      S.art.drawItem(g, this.kind, this.x, y, t);
    }
  };

  // Item drops automatically once the player stands in this zone holding it.
  E.DropZone = class {
    constructor(x1, x2, groundY, kind) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.groundY = groundY;
      this.kind = kind;
      this.layer = 'none';
    }
    update(game) {
      const p = game.player;
      if (p.item === this.kind && p.state === 'normal' && p.onGround && p.x >= this.x1 && p.x <= this.x2 && Math.abs(p.y - this.groundY) < 2) {
        game.dropItem();
      }
    }
    draw() {}
  };

  // Falling, fading item left behind after use.
  E.Dropped = class {
    constructor(kind, x, y, dir) {
      this.kind = kind;
      this.x = x;
      this.y = y - 12;
      this.vx = -dir * 1.2;
      this.vy = -2.5;
      this.life = 70;
      this.layer = 'mid';
      this.gone = false;
    }
    update() {
      this.vy += 0.2;
      this.x += this.vx;
      this.y += this.vy;
      if (--this.life <= 0) this.gone = true;
    }
    draw(g, game) {
      g.save();
      g.globalAlpha = Math.min(1, this.life / 30);
      S.art.drawItem(g, this.kind, this.x, this.y, game.t);
      g.restore();
    }
  };

  // Shows a hint while the player is inside the zone holding the given item.
  E.HintZone = class {
    constructor(x1, x2, y1, y2, item, text) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.y1 = y1;
      this.y2 = y2;
      this.item = item;
      this.text = text;
      this.layer = 'none';
    }
    update(game) {
      const p = game.player;
      if (p.item === this.item && p.x >= this.x1 && p.x <= this.x2 && p.y > this.y1 && p.y < this.y2) game.showHint(this.text, 30);
    }
    draw() {}
  };

  // ---------- start banner ----------
  E.Banner = class {
    constructor(x, groundY, dir) {
      this.x = x;
      this.G = groundY;
      this.dir = dir;
      this.layer = 'back';
      this.crossed = false;
    }
    update(game) {
      const p = game.player;
      if (!this.crossed && (this.dir < 0 ? p.x <= this.x : p.x >= this.x)) {
        this.crossed = true;
        game.startTimer();
        game.spawn(this.x, this.G - 70, 30, { color: '#ffe14f', life: 40, spread: 3, grav: 0.1 });
      }
    }
    draw(g, game) {
      const x = this.x, G = this.G, t = game.t;
      r(g, x - 34, G - 84, 3, 84, '#d8d8e8');
      r(g, x + 31, G - 84, 3, 84, '#d8d8e8');
      r(g, x - 35, G - 86, 5, 3, '#ff4fd8');
      r(g, x + 30, G - 86, 5, 3, '#ff4fd8');
      const sag = this.crossed ? 6 : 0;
      for (let i = 0; i < 62; i += 2) {
        const wave = Math.round(Math.sin(t * 0.1 + i * 0.3) * 1.5);
        const checker = (Math.floor(i / 4) % 2) === 0;
        r(g, x - 31 + i, G - 82 + wave + sag, 2, 3, checker ? '#ffffff' : '#111');
        r(g, x - 31 + i, G - 79 + wave + sag, 2, 14, '#e8205a');
        r(g, x - 31 + i, G - 65 + wave + sag, 2, 3, checker ? '#111' : '#ffffff');
      }
      S.art.text(g, this.crossed ? 'GO GO GO' : 'START', x, G - 76 + sag, { align: 'center', color: '#ffe14f', shadow: '#5a0020' });
    }
  };

  // ---------- signs ----------
  E.Sign = class {
    constructor(x, groundY, lines) {
      this.x = x;
      this.G = groundY;
      this.lines = lines;
      this.layer = 'back';
      this.w = Math.max(...lines.map((l) => S.art.textWidth(l))) + 8;
    }
    update() {}
    draw(g) {
      const h = this.lines.length * 9 + 5;
      const top = this.G - 36 - h;
      r(g, this.x - 1, top + h, 3, 36, '#6a4a2a');
      r(g, this.x - this.w / 2 - 1, top - 1, this.w + 2, h + 2, '#ffe14f');
      r(g, this.x - this.w / 2, top, this.w, h, '#1a1030');
      this.lines.forEach((l, i) => S.art.text(g, l, this.x, top + 3 + i * 9, { align: 'center', color: '#ffffff' }));
    }
  };

  // ---------- hazards ----------
  // Pit-type hazards return the player to the side they jumped from.
  function sideRespawn(game, hz) {
    const p = game.player;
    const prog = (x) => (hz.dir > 0 ? x : S.WORLD_W - x);
    const fromNear = prog(p.lastGroundX) < hz.pc;
    return fromNear ? hz.nearX : hz.farX;
  }

  E.FirePit = class {
    constructor(x1, x2, G, dir, nearX, farX) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.G = G;
      this.dir = dir;
      this.nearX = nearX;
      this.farX = farX;
      this.pc = dir > 0 ? (this.x1 + this.x2) / 2 : S.WORLD_W - (this.x1 + this.x2) / 2;
      this.layer = 'mid';
      this.rect = { x: this.x1, y: G - 12, w: this.x2 - this.x1, h: 52 };
    }
    update(game) {
      const p = game.player;
      if (game.t % 3 === 0)
        game.spawn(S.rand(this.x1, this.x2), this.G - 10, 1, { color: Math.random() < 0.5 ? '#ffcf3f' : '#ff5a1f', vy: -1.2, life: 40, spread: 0.4, grav: -0.01 });
      if (p.state !== 'dead' && p.state !== 'slide' && S.overlap(p.box(), this.rect)) {
        const rx = p.item === 'jetpack' ? this.nearX : sideRespawn(game, this);
        game.spawn(p.x, p.y - 10, 20, { color: '#ff8a1f', life: 30, spread: 2.5 });
        game.bounceTo(rx, this.G, 'OUCH! HOT!', 'burn');
      }
    }
    draw(g, game) {
      const t = game.t, G = this.G;
      const grad = g.createLinearGradient(0, G - 30, 0, G + 32);
      grad.addColorStop(0, 'rgba(255,90,31,0)');
      grad.addColorStop(1, 'rgba(255,90,31,0.55)');
      g.fillStyle = grad;
      g.fillRect(this.x1, G - 30, this.x2 - this.x1, 62);
      r(g, this.x1, G + 18, this.x2 - this.x1, 14, '#3a0a04');
      for (let x = this.x1; x < this.x2; x += 4) {
        const h = 14 + 7 * Math.sin(t * 0.21 + x * 0.37) + 5 * Math.sin(t * 0.13 + x * 0.11);
        r(g, x, G + 24 - h - 8, 4, h + 8, '#c41e0a');
        r(g, x, G + 24 - h * 0.7, 4, h * 0.7, '#ff5a1f');
        r(g, x + 1, G + 24 - h * 0.4, 2, h * 0.4, '#ffcf3f');
      }
    }
  };

  E.Blade = class {
    constructor(cx, G) {
      this.cx = cx;
      this.G = G;
      this.rad = 34;
      this.layer = 'mid';
      this.rect = { x: cx - 27, y: G - 66, w: 54, h: 66 };
    }
    update(game) {
      const p = game.player;
      if ((p.state === 'normal' || p.state === 'knock') && p.invulnT === 0 && S.overlap(p.box(), this.rect)) {
        p.knock(Math.sign(p.x - this.cx) || 1, false);
        p.invulnT = 30;
        S.audio.play('bounce');
        game.spawn(p.x, p.y - 12, 10, { color: '#ffffff', life: 14, spread: 2.5 });
        game.showHint('CLIMB THE LADDER, SWING OVER THE BLADE');
      }
    }
    draw(g, game) {
      const cy = this.G - this.rad, t = game.t;
      r(g, this.cx - 4, cy, 8, this.rad, '#3a3a46');
      r(g, this.cx - 16, this.G - 4, 32, 4, '#3a3a46');
      g.save();
      g.translate(this.cx, cy);
      g.rotate(t * 0.25);
      g.fillStyle = '#c8d0e0';
      g.beginPath();
      const teeth = 14;
      for (let k = 0; k < teeth * 2; k++) {
        const a = (k / (teeth * 2)) * Math.PI * 2;
        const rr = k % 2 ? this.rad - 6 : this.rad;
        g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      g.closePath();
      g.fill();
      g.fillStyle = '#8890a8';
      g.beginPath();
      g.arc(0, 0, this.rad - 12, 0, Math.PI * 2);
      g.fill();
      r(g, -14, -1, 28, 2, '#c8d0e0');
      r(g, -1, -14, 2, 28, '#c8d0e0');
      g.fillStyle = '#ff4fd8';
      g.beginPath();
      g.arc(0, 0, 4, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  };

  E.Lake = class {
    constructor(x1, x2, G, dir, nearX, farX) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.G = G;
      this.dir = dir;
      this.nearX = nearX;
      this.farX = farX;
      this.pc = dir > 0 ? (this.x1 + this.x2) / 2 : S.WORLD_W - (this.x1 + this.x2) / 2;
      this.layer = 'front';
      this.rect = { x: this.x1, y: G + 6, w: this.x2 - this.x1, h: 30 };
    }
    update(game) {
      const p = game.player;
      if (p.state === 'normal' || p.state === 'knock') {
        if (S.overlap(p.box(), this.rect)) {
          game.spawn(p.x, this.G + 8, 24, { color: '#9ae8ff', vy: -2.5, life: 30, spread: 2, grav: 0.15 });
          const rx = p.item === 'sickle' ? this.nearX : sideRespawn(game, this);
          game.bounceTo(rx, this.G, 'SPLASH! SWIM BACK', 'splash');
        }
      }
    }
    draw(g, game) {
      const t = game.t, G = this.G;
      g.fillStyle = 'rgba(30,120,200,0.75)';
      g.fillRect(this.x1, G + 10, this.x2 - this.x1, 22);
      for (let x = this.x1; x < this.x2; x += 6) {
        const wy = Math.round(Math.sin(t * 0.08 + x * 0.2) * 1.5);
        r(g, x, G + 10 + wy, 4, 1, '#9ae8ff');
      }
    }
  };

  E.Gap = class {
    constructor(x1, x2, G, dir, nearX, farX) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.G = G;
      this.dir = dir;
      this.nearX = nearX;
      this.farX = farX;
      this.pc = dir > 0 ? (this.x1 + this.x2) / 2 : S.WORLD_W - (this.x1 + this.x2) / 2;
      this.layer = 'mid';
      this.rect = { x: this.x1, y: G + 8, w: this.x2 - this.x1, h: 30 };
    }
    update(game) {
      const p = game.player;
      if ((p.state === 'normal' || p.state === 'knock') && S.overlap(p.box(), this.rect)) {
        game.bounceTo(sideRespawn(game, this), this.G, 'TRY THAT JUMP AGAIN', 'bounce');
      }
    }
    draw(g, game) {
      const G = this.G;
      r(g, this.x1, G, this.x2 - this.x1, 32, '#05000a');
      const c = `hsl(${(game.t * 3) % 360},100%,60%)`;
      r(g, this.x1, G, 2, 32, c);
      r(g, this.x2 - 2, G, 2, 32, c);
    }
  };

  // ---------- poison cloud ----------
  E.Cloud = class {
    constructor(x1, x2, top, G, toxMax = 1.5) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.top = top;
      this.G = G;
      this.toxMax = toxMax; // seconds of breathing it before you pass out
      this.layer = 'front';
      this.rect = { x: this.x1, y: top, w: this.x2 - this.x1, h: G - top };
      this.puffs = [];
      for (let k = 0; k < 46; k++) {
        this.puffs.push({
          x: this.x1 + S.hash(k * 3.1) * (this.x2 - this.x1),
          y: top + 20 + S.hash(k * 7.7) * (G - top - 20),
          rad: 16 + S.hash(k * 1.3) * 22,
          ph: S.hash(k * 9.9) * 6.28,
        });
      }
    }
    update(game) {
      const p = game.player;
      if (p.state === 'dead' || p.state === 'slide') return;
      if (S.overlap(p.box(), this.rect)) {
        game.inCloud = true;
        game.toxMax = this.toxMax;
        if (p.item === 'mask' || p.masked) return; // the gas mask keeps you safe
        p.tox += 1 / 60;
        if (game.t % 10 === 0) S.audio.play('poison');
        if (p.tox >= this.toxMax) game.killPlayer('POISONED!');
      }
    }
    draw(g, game) {
      const t = game.t;
      g.save();
      for (const q of this.puffs) {
        const x = q.x + Math.sin(t * 0.01 + q.ph) * 10;
        const y = q.y + Math.cos(t * 0.013 + q.ph) * 6;
        g.globalAlpha = 0.22 + 0.08 * Math.sin(t * 0.03 + q.ph);
        g.fillStyle = q.ph > 3 ? '#5ad83a' : '#9cff4a';
        g.beginPath();
        g.arc(x, y, q.rad, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
  };

  // ---------- mountain (drawn over a solid mesa) ----------
  E.Mountain = class {
    constructor(solid, faceX, side) {
      this.s = solid;
      this.faceX = faceX;
      this.side = side;
      this.layer = 'back';
    }
    update() {}
    draw(g) {
      const s = this.s;
      const top = s.y, bot = s.y + s.h;
      // distant peak behind the climbable cliff
      const cx = s.x + s.w / 2;
      g.fillStyle = '#26303a';
      g.beginPath();
      g.moveTo(s.x - 90, bot);
      g.lineTo(cx - 20, top - 70);
      g.lineTo(cx + 6, top - 62);
      g.lineTo(cx + 24, top - 76);
      g.lineTo(s.x + s.w + 90, bot);
      g.closePath();
      g.fill();
      g.fillStyle = '#dfeaf4';
      g.beginPath();
      g.moveTo(cx - 44, top - 40);
      g.lineTo(cx - 20, top - 70);
      g.lineTo(cx + 6, top - 62);
      g.lineTo(cx + 24, top - 76);
      g.lineTo(cx + 52, top - 40);
      g.lineTo(cx + 20, top - 48);
      g.lineTo(cx, top - 38);
      g.lineTo(cx - 24, top - 48);
      g.closePath();
      g.fill();
      g.fillStyle = '#4a5560';
      g.beginPath();
      g.moveTo(s.x, bot);
      for (let y = bot; y >= top; y -= 10) g.lineTo(s.x + S.hash(y) * 5, y);
      g.lineTo(s.x + s.w * 0.3, top - 6);
      g.lineTo(s.x + s.w * 0.55, top - 2);
      g.lineTo(s.x + s.w * 0.75, top - 8);
      for (let y = top; y <= bot; y += 10) g.lineTo(s.x + s.w - S.hash(y + 3) * 5, y);
      g.closePath();
      g.fill();
      for (let k = 0; k < 40; k++) {
        const x = s.x + 6 + S.hash(k * 5) * (s.w - 12), y = top + 10 + S.hash(k * 13) * (s.h - 14);
        r(g, Math.floor(x), Math.floor(y), 6, 2, k % 2 ? '#3a434c' : '#5f6c78');
      }
      g.fillStyle = '#f0f8ff';
      g.beginPath();
      g.moveTo(s.x + 2, top + 4);
      g.lineTo(s.x + s.w * 0.3, top - 6);
      g.lineTo(s.x + s.w * 0.55, top - 2);
      g.lineTo(s.x + s.w * 0.75, top - 8);
      g.lineTo(s.x + s.w - 2, top + 4);
      g.lineTo(s.x + s.w * 0.6, top + 8);
      g.lineTo(s.x + s.w * 0.3, top + 6);
      g.closePath();
      g.fill();
      // climbing cracks on the face
      for (let y = top + 10; y < bot - 6; y += 14) r(g, this.faceX - (this.side > 0 ? 0 : 4), y, 4, 2, '#2a3038');
    }
  };

  // ---------- cage + pulley ----------
  E.Cage = class {
    constructor(x, w, h, G, top, handleX) {
      this.isCage = true;
      this.x = x;
      this.w = w;
      this.h = h;
      this.G = G;
      this.ceil = top;
      this.handleX = handleX;
      this.lift = 0;
      this.phase = 'closed';
      this.hold = 0;
      this.layer = 'mid';
      this.solid = { x, y: G - h, w, h, look: 'none', active: true, noTop: true };
      this.wheelX = (handleX + x + w / 2) / 2;
    }
    canPull() {
      return this.phase === 'closed' || this.phase === 'lowering';
    }
    pull() {
      this.phase = 'rising';
      S.audio.play('pull');
    }
    update(game) {
      const p = game.player;
      if (this.phase === 'rising') {
        this.lift = Math.min(64, this.lift + 1.9);
        if (this.lift >= 64) {
          this.phase = 'open';
          this.hold = 20;
        }
      } else if (this.phase === 'open') {
        if (--this.hold <= 0) this.phase = 'lowering';
      } else if (this.phase === 'lowering') {
        this.lift = Math.max(0, this.lift - 64 / (3.6 * 60));
        if (game.t % 20 === 0) S.audio.play('cage');
        if (this.lift <= 0) this.phase = 'closed';
      }
      this.solid.y = this.G - this.h - this.lift;
      // closing on the player pushes them out to the nearer side
      if (S.overlap(p.box(), this.solid) && p.state !== 'dead') {
        const mid = this.x + this.w / 2;
        p.x = p.x < mid ? this.x - S.PLAYER_HW - 0.5 : this.x + this.w + S.PLAYER_HW + 0.5;
        p.vx = 0;
        S.audio.play('bounce');
        game.showHint('TOO SLOW! PULL THE ROPE AGAIN');
      }
    }
    draw(g, game) {
      const s = this.solid, wx = this.wheelX, wy = this.ceil + 30;
      // pulley wheel on a bracket from the ceiling
      r(g, wx - 1, this.ceil, 2, 24, '#888');
      r(g, wx - 6, this.ceil, 12, 3, '#888');
      g.strokeStyle = '#c8ccd8';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(wx, wy, 7, 0, Math.PI * 2);
      g.stroke();
      r(g, wx - 1, wy - 1, 2, 2, '#ff4fd8');
      // rope: cage top -> wheel -> handle
      const handleY = this.G - 34 + this.lift * 0.35;
      g.strokeStyle = '#c89a5a';
      g.lineWidth = 1.5;
      const side = Math.sign(s.x + s.w / 2 - wx) || 1;
      g.beginPath();
      g.moveTo(s.x + s.w / 2, s.y);
      g.lineTo(wx + 7 * side, wy);
      g.moveTo(wx - 7 * side, wy);
      g.lineTo(this.handleX, handleY);
      g.stroke();
      r(g, this.handleX - 3, handleY, 6, 3, '#ff4fd8');
      // cage bars
      r(g, s.x, s.y, s.w, 3, '#c8ccd8');
      r(g, s.x, s.y + s.h - 3, s.w, 3, '#c8ccd8');
      for (let x = s.x; x <= s.x + s.w - 2; x += 6) r(g, x, s.y, 2, s.h, '#9aa0b4');
      r(g, s.x, s.y + s.h / 2, s.w, 2, '#9aa0b4');
      if (this.phase !== 'closed') {
        const pct = this.lift / 64;
        r(g, s.x, s.y - 6, s.w * pct, 3, pct > 0.4 ? '#7dff6a' : '#ff4f4f');
      }
      void game;
    }
  };

  // ---------- arch ramp over the J ----------
  E.Arch = class {
    constructor(points) {
      this.points = points;
      this.layer = 'back';
    }
    update() {}
    draw(g, game) {
      const pts = this.points;
      const hue = (game.t * 2) % 360;
      g.save();
      // supports
      g.strokeStyle = '#3a1a4a';
      g.lineWidth = 2;
      for (let k = 2; k < pts.length - 2; k += 2) {
        g.beginPath();
        g.moveTo(pts[k].x, pts[k].y + 3);
        g.lineTo(pts[k].x, pts[k].y + 14);
        g.stroke();
      }
      g.shadowColor = `hsl(${hue},100%,60%)`;
      g.shadowBlur = 10;
      g.strokeStyle = `hsl(${hue},100%,62%)`;
      g.lineWidth = 4;
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y + 2) : g.moveTo(p.x, p.y + 2)));
      g.stroke();
      g.shadowBlur = 0;
      g.strokeStyle = '#ffffff';
      g.lineWidth = 1;
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y + 1) : g.moveTo(p.x, p.y + 1)));
      g.stroke();
      g.restore();
    }
  };

  E.NeonLetter = class {
    constructor(ch, x, yBottom) {
      this.ch = ch;
      this.x = x;
      this.yBottom = yBottom;
      this.layer = 'back';
    }
    update() {}
    draw(g, game) {
      S.art.drawLetter(g, this.ch, this.x, this.yBottom, game.t);
    }
  };

  // ---------- floor 2 rock with two tunnels ----------
  E.RockFork = class {
    constructor(x1, x2, G, top) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.G = G;
      this.top = top;
      this.layer = 'back';
    }
    update() {}
    draw(g, game) {
      const { x1, x2, G } = this;
      // tunnel interiors
      r(g, x1, G - 34, x2 - x1, 34, '#0c0614');
      r(g, x1, G - 110, x2 - x1, 40, '#0c0614');
      const c = `hsl(${120 + Math.sin(game.t * 0.05) * 20},100%,60%)`;
      for (let x = x1 + 10; x < x2; x += 30) {
        r(g, x, G - 33, 4, 2, c);
        r(g, x, G - 109, 4, 2, c);
      }
    }
  };

  // ---------- floor 4 neon tubes ----------
  E.Tube = class {
    constructor(x1, x2, G) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.G = G;
      this.layer = 'front';
    }
    update() {}
    draw(g, game) {
      const { x1, x2, G } = this;
      const hue = (game.t * 3 + x1) % 360;
      g.save();
      g.globalAlpha = 0.35;
      r(g, x1, G - 32, x2 - x1, 32, `hsl(${hue},100%,40%)`);
      g.globalAlpha = 1;
      g.shadowColor = `hsl(${hue},100%,60%)`;
      g.shadowBlur = 8;
      g.strokeStyle = `hsl(${hue},100%,65%)`;
      g.lineWidth = 3;
      for (let x = x1 + 2; x <= x2 - 2; x += 20) {
        g.beginPath();
        g.ellipse(x, G - 16, 5, 17, 0, 0, Math.PI * 2);
        g.stroke();
      }
      g.beginPath();
      g.ellipse(x2 - 2, G - 16, 5, 17, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
  };

  // ---------- diggable dirt grid ----------
  E.DirtGrid = class {
    constructor(grid) {
      this.grid = grid;
      this.layer = 'back';
    }
    update() {}
    draw(g) {
      const gr = this.grid;
      r(g, gr.x0, gr.y0, gr.cols * gr.size, gr.rows * gr.size, '#120a04');
      for (let rr = 0; rr < gr.rows; rr++) {
        for (let c = 0; c < gr.cols; c++) {
          const t = gr.cells[rr * gr.cols + c];
          if (!t.active) continue;
          const x = gr.x0 + c * gr.size, y = gr.y0 + rr * gr.size;
          r(g, x, y, gr.size, gr.size, rr === 0 ? '#5a3f22' : '#4a3420');
          if (S.hash(c * 31 + rr * 7) > 0.5) r(g, x + 2, y + 3, 2, 1, '#6c4c2e');
          if (S.hash(c * 13 + rr * 19) > 0.7) r(g, x + 5, y + 5, 1, 1, '#ffe14f88');
          if (rr === 0) r(g, x, y, gr.size, 2, '#3cc864');
        }
      }
    }
  };

  // ---------- flower ----------
  E.Flower = class {
    constructor(x, G) {
      this.x = x;
      this.G = G;
      this.layer = 'mid';
      this.taken = false;
    }
    update(game) {
      if (this.taken) return;
      const p = game.player;
      if (S.overlap(p.box(), { x: this.x - 10, y: this.G - 70, w: 20, h: 70 })) {
        this.taken = true;
        game.gotFlower(this);
      }
    }
    draw(g, game) {
      if (this.taken) return;
      const y = this.G - 16 + Math.sin(game.t * 0.06) * 2;
      S.art.glow(g, this.x, y - 4, 30, 'rgba(255,79,216,0.6)');
      g.save();
      g.translate(this.x, y);
      g.scale(1.6, 1.6);
      S.art.drawItem(g, 'flower', 0, 0, game.t);
      g.restore();
    }
  };

  // ---------- slide chute between floors ----------
  E.Slide = class {
    constructor(curve, from, to, triggerX, dir, exitDir) {
      this.curve = curve;
      this.from = from;
      this.to = to;
      this.triggerX = triggerX;
      this.dir = dir;
      this.exitDir = exitDir;
      this.layer = 'back';
      this.pts = [];
      for (let k = 0; k <= 30; k++) this.pts.push(S.bezier(curve, k / 30));
    }
    update(game) {
      const p = game.player;
      if (p.state !== 'normal' && p.state !== 'knock') return;
      if (p.floor !== this.from) return;
      const past = this.dir < 0 ? p.x <= this.triggerX : p.x >= this.triggerX;
      if (past) p.startSlide(game, this);
    }
    draw(g) {
      g.save();
      g.lineCap = 'round';
      g.strokeStyle = '#7a4a10';
      g.lineWidth = 12;
      this.stroke(g, 3);
      g.strokeStyle = '#ffb43f';
      g.lineWidth = 8;
      this.stroke(g, 2);
      g.strokeStyle = '#ffe14f';
      g.lineWidth = 2;
      this.stroke(g, -1);
      g.restore();
    }
    stroke(g, dy) {
      g.beginPath();
      this.pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y + dy) : g.moveTo(p.x, p.y + dy)));
      g.stroke();
    }
  };
})();
