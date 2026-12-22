'use strict';
// Level 2 entities: friend cage, mallet, crumbling bridge, key, vines, water, stepping stones,
// tentacles, giant flytrap, rowing boat, volcano, crocodile and the roller coaster.

(function () {
  const S = SYF;
  const r = S.art.rect;
  const E = S.E;
  const HW = S.PLAYER_HW;
  const prog = (dir, x) => (dir > 0 ? x : S.WORLD_W - x);
  const free = (p) => p.state === 'normal' || p.state === 'knock';

  // ---------- a friend locked in a hanging cage ----------
  E.FriendCage = class {
    constructor(cx, G, top, needsKey) {
      this.cx = cx;
      this.G = G;
      this.top = top;
      this.needsKey = needsKey;
      this.open = false;
      this.openT = 0;
      this.layer = 'mid';
      this.solid = { x: cx - 18, y: top, w: 36, h: G - top, look: 'none', active: true };
      this.solids = [this.solid];
    }
    update(game) {
      const p = game.player;
      if (this.open) {
        this.openT++;
        return;
      }
      if (p.state === 'dead' || Math.abs(p.y - this.G) > 46 || Math.abs(p.x - this.cx) > 18 + HW + 4) return;
      if (this.needsKey && !game.hasKey) {
        game.showHint('LOCKED! YOU NEED THE KEY');
        return;
      }
      this.open = true;
      this.solid.active = false;
      if (this.needsKey) {
        game.hasKey = false;
        S.audio.play('unlock');
      }
      game.rescue(this);
    }
    draw(g, game) {
      const t = game.t, cx = this.cx, G = this.G;
      const lift = this.open ? Math.min(60, this.openT * 2) : 0;
      const cy = G - 44 - lift; // cage top
      r(g, cx - 1, this.top, 2, cy - this.top, '#9aa0b4');
      for (let y = this.top + 4; y < cy; y += 6) r(g, cx - 2, y, 4, 3, '#6a7088');
      if (!this.open) {
        const pose = Math.floor(t / 20) % 3 === 0 ? 'jump' : 'idle';
        S.art.drawPlayer(g, { x: cx, y: G - 3, facing: Math.floor(t / 50) % 2 ? 1 : -1, pose, animT: t, invulnT: 0, item: null, state: 'normal', char: game.rescueChar }, t);
        if (Math.floor(t / 30) % 2 === 0) S.art.text(g, 'HELP!', cx, cy - 12, { align: 'center', color: '#ffffff', shadow: '#000' });
      }
      r(g, cx - 18, cy, 36, 3, '#c8ccd8');
      r(g, cx - 18, cy + 41, 36, 3, '#c8ccd8');
      for (let x = cx - 18; x <= cx + 16; x += 6) r(g, x, cy, 2, 44, '#9aa0b4');
      if (this.needsKey && !this.open) {
        r(g, cx - 4, cy + 18, 8, 8, '#ffe14f');
        r(g, cx - 1, cy + 21, 2, 3, '#1a1030');
      }
    }
  };

  // ---------- giant upside-down mallet pounding the ground ----------
  E.Mallet = class {
    constructor(cx, G, top) {
      this.cx = cx;
      this.G = G;
      this.top = top;
      this.t = 0;
      this.lift = 72;
      this.layer = 'mid';
      this.solid = { x: cx - 32, y: G - 34 - 72, w: 64, h: 34, look: 'none', active: true };
      this.solids = [this.solid];
    }
    update(game) {
      this.t++;
      const c = this.t % 160;
      if (c < 70) this.lift = 72;
      else if (c < 78) this.lift = 72 * (1 - (c - 70) / 8);
      else if (c < 104) this.lift = 0;
      else this.lift = (72 * (c - 104)) / 56;
      if (c === 78) {
        S.audio.play('thud');
        game.spawn(this.cx - 30, this.G - 2, 8, { color: '#c8b8a0', vy: -1, life: 24, spread: 1.5 });
        game.spawn(this.cx + 30, this.G - 2, 8, { color: '#c8b8a0', vy: -1, life: 24, spread: 1.5 });
      }
      this.solid.y = this.G - 34 - this.lift;
      const p = game.player;
      if (p.state === 'dead' || p.state === 'slide' || !S.overlap(p.box(), this.solid)) return;
      const dir = p.x < this.cx ? -1 : 1;
      if (p.invulnT === 0 && c >= 70 && c < 104) game.playerHit(dir);
      p.x = dir < 0 ? this.solid.x - HW - 0.5 : this.solid.x + this.solid.w + HW + 0.5;
      if (p.state === 'normal') p.vx = 0;
    }
    draw(g) {
      const s = this.solid, cx = this.cx;
      // gearbox in the ceiling and the handle down to the head
      r(g, cx - 22, this.top, 44, 16, '#3a3040');
      r(g, cx - 22, this.top + 14, 44, 3, '#ffb43f');
      for (let k = 0; k < 4; k++) r(g, cx - 18 + k * 10, this.top + 4, 6, 6, '#5a5068');
      r(g, cx - 5, this.top + 16, 10, s.y - this.top - 16, '#8a5a2a');
      r(g, cx - 3, this.top + 16, 2, s.y - this.top - 16, '#b07438');
      // the head
      r(g, s.x, s.y, s.w, s.h, '#a06a3a');
      r(g, s.x, s.y, s.w, 3, '#c8874a');
      r(g, s.x + 6, s.y, 5, s.h, '#8890a8');
      r(g, s.x + s.w - 11, s.y, 5, s.h, '#8890a8');
      r(g, s.x, s.y + s.h - 4, s.w, 4, '#6a4020');
      if (this.lift > 60) for (let k = 0; k < 3; k++) r(g, s.x + 12 + k * 16, s.y + s.h + 6 + k * 3, 8, 1, '#ffffff33');
    }
  };

  // ---------- semicircular bridge whose second half crumbles behind the apex ----------
  E.CrumbleBridge = class {
    constructor(pts, segs, G, dir, apexIdx, startX, endX) {
      this.pts = pts;
      this.segs = segs;
      this.G = G;
      this.dir = dir;
      this.apexIdx = apexIdx;
      this.startX = startX;
      this.endX = endX;
      this.state = 'whole';
      this.t = 0;
      this.rider = false;
      this.resetT = 0;
      this.debris = [];
      this.layer = 'back';
      this.x = pts[apexIdx].x;
    }
    reset() {
      for (const s of this.segs) s.off = false;
      this.state = 'whole';
      this.rider = false;
    }
    update(game) {
      const p = game.player, d = this.dir;
      const pp = prog(d, p.x), apex = prog(d, this.pts[this.apexIdx].x), end = prog(d, this.endX);
      if (this.state === 'whole') {
        if (p.state === 'normal' && p.onGround && pp >= apex && pp < end && p.y < this.G - 50) {
          this.state = 'crumbling';
          this.t = 0;
          this.rider = true;
          S.audio.play('crumble');
          game.showHint("IT'S CRUMBLING! KEEP RUNNING!");
        }
        return;
      }
      this.t++;
      // pieces past the apex drop one after another
      for (let k = this.apexIdx; k < this.segs.length; k++) {
        const s = this.segs[k];
        if (!s.off && this.t >= 12 + (k - this.apexIdx) * 9) {
          s.off = true;
          this.debris.push({ x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2, vy: 0, rot: 0, w: s.x2 - s.x1 });
          if (k % 2 === 0) S.audio.play('crumble');
        }
      }
      if (this.rider && p.onGround && Math.abs(p.y - this.G) < 1) {
        if (pp > apex && pp < end - 4) {
          game.bounceTo(this.startX, this.G, 'THE BRIDGE CRUMBLED! TRY AGAIN', 'bounce');
          this.rider = false;
        } else if (pp >= end - 4) this.rider = false;
      }
      if (!this.rider) {
        if (++this.resetT > 100 && (pp < prog(d, this.startX) + 10 || pp > end + 30)) {
          this.resetT = 0;
          this.reset();
        }
      } else this.resetT = 0;
      for (const b of this.debris) {
        b.vy += 0.3;
        b.y += b.vy;
        b.rot += 0.05;
      }
      this.debris = this.debris.filter((b) => b.y < this.G + 40);
    }
    draw(g) {
      const pts = this.pts;
      g.save();
      g.lineCap = 'round';
      for (let k = 0; k < this.segs.length; k++) {
        const s = this.segs[k];
        if (s.off) continue;
        const a = pts[k], b = pts[k + 1];
        g.strokeStyle = '#5a4a3a';
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(a.x, a.y + 4);
        g.lineTo(b.x, b.y + 4);
        g.stroke();
        g.strokeStyle = k >= this.apexIdx ? '#b0907a' : '#c8b090';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(a.x, a.y + 1.5);
        g.lineTo(b.x, b.y + 1.5);
        g.stroke();
        if (k >= this.apexIdx && k % 2 === 0) r(g, Math.round((a.x + b.x) / 2), Math.round((a.y + b.y) / 2) + 2, 1, 5, '#2a1a10');
      }
      g.restore();
      for (const b of this.debris) {
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.rot);
        r(g, -b.w / 2, -3, b.w, 6, '#8a7060');
        g.restore();
      }
      // the ledges you step onto at each end, on pillars
      for (const [xa, xb, y] of this.ledges || []) {
        const x0 = Math.min(xa, xb), w = Math.abs(xb - xa);
        r(g, x0, y, w, 5, '#5a4a3a');
        r(g, x0, y, w, 2, '#c8b090');
        r(g, x0 + w / 2 - 3, y + 5, 6, this.G - y - 5, '#5a4a3a');
      }
    }
  };

  // ---------- key floating high in the air ----------
  E.KeyPickup = class {
    constructor(x, y, trigTop, trigBot) {
      this.x = x;
      this.y = y;
      this.trig = { x: x - 10, y: trigTop, w: 20, h: trigBot - trigTop };
      this.taken = false;
      this.layer = 'mid';
    }
    update(game) {
      if (this.taken) return;
      const p = game.player;
      if (p.state !== 'dead' && S.overlap(p.box(), this.trig)) {
        this.taken = true;
        game.hasKey = true;
        S.audio.play('unlock');
        game.float('KEY!', this.x, this.y - 14, '#ffe14f');
        game.spawn(this.x, this.y, 18, { color: '#ffe14f', life: 26, spread: 2.5 });
        game.showHint('THE KEY OPENS A CAGE LATER ON');
      }
    }
    draw(g, game) {
      if (this.taken) return;
      const t = game.t, y = this.y + Math.sin(t * 0.07) * 3;
      S.art.glow(g, this.x, y, 18, 'rgba(255,225,79,0.6)');
      g.save();
      g.translate(this.x, y);
      g.scale(1.4, 1.4);
      S.art.drawItem(g, 'key', 0, 0, t);
      g.restore();
      if (t % 20 < 10) r(g, this.x + 8, y - 8, 1, 1, '#ffffff');
    }
  };

  // ---------- vine swinging from the ceiling ----------
  E.Vine = class {
    constructor(ax, ay, len, amp, period, phase) {
      this.ax = ax;
      this.ay = ay;
      this.x = ax;
      this.len = len;
      this.amp = amp;
      this.w = (Math.PI * 2) / period;
      this.phase = phase;
      this.layer = 'mid';
    }
    angle(t) {
      return this.amp * Math.sin(t * this.w + this.phase);
    }
    omega(t) {
      return this.amp * this.w * Math.cos(t * this.w + this.phase);
    }
    update() {}
    draw(g, game) {
      const a = this.angle(game.t), ex = Math.sin(a), ey = Math.cos(a);
      r(g, this.ax - 4, this.ay - 4, 8, 6, '#3a2a14');
      g.strokeStyle = '#2f7a30';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(this.ax, this.ay);
      g.lineTo(this.ax + ex * this.len, this.ay + ey * this.len);
      g.stroke();
      for (let d = 12; d < this.len; d += 13) {
        const x = this.ax + ex * d, y = this.ay + ey * d, s = (d / 13) % 2 ? 1 : -1;
        r(g, Math.round(x + s * 2 - (s < 0 ? 4 : 0)), Math.round(y), 4, 2, '#5ac83a');
      }
      r(g, Math.round(this.ax + ex * this.len) - 2, Math.round(this.ay + ey * this.len) - 1, 4, 4, '#3a9a2a');
    }
  };

  // ---------- water you fall into: back to the given spot, no penalty ----------
  const WATER = {
    swamp: ['rgba(60,110,30,0.85)', '#9cd85a'],
    lake: ['rgba(30,120,200,0.75)', '#9ae8ff'],
    sea: ['rgba(30,90,170,0.8)', '#8fd0ff'],
  };
  E.Water = class {
    constructor(x1, x2, G, respawnX, kind = 'lake', msg = 'SPLASH! TRY AGAIN') {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.x = this.x1;
      this.G = G;
      this.respawnX = respawnX;
      this.kind = kind;
      this.msg = msg;
      this.onFall = null;
      this.layer = 'front';
      this.rect = { x: this.x1, y: G + 6, w: this.x2 - this.x1, h: 30 };
    }
    update(game) {
      const p = game.player;
      if (free(p) && S.overlap(p.box(), this.rect)) {
        if (this.swimmable && game.character === 'fish') {
          if (p.swimCd === 0) p.startSwim(this, game);
          return;
        }
        game.spawn(p.x, this.G + 8, 24, { color: WATER[this.kind][1], vy: -2.5, life: 30, spread: 2, grav: 0.15 });
        game.bounceTo(this.respawnX, this.G, this.msg, 'splash');
        if (this.onFall) this.onFall(game);
      }
    }
    draw(g, game) {
      const t = game.t, G = this.G, [fill, hi] = WATER[this.kind];
      g.fillStyle = fill;
      g.fillRect(this.x1, G + 10, this.x2 - this.x1, 22);
      for (let x = this.x1; x < this.x2; x += 6) {
        const wy = Math.round(Math.sin(t * 0.08 + x * 0.2) * 1.5);
        r(g, x, G + 10 + wy, 4, 1, hi);
      }
      if (this.kind === 'swamp') for (let k = 0; k < 6; k++) r(g, this.x1 + ((k * 83 + t * 0.3) % (this.x2 - this.x1)), G + 14 + (k % 3) * 5, 2, 2, '#c8ff6a88');
    }
  };

  // ---------- stepping stone; cracked ones crumble when you stand on them ----------
  E.Stone = class {
    constructor(x, G, cracked) {
      this.x = x;
      this.G = G;
      this.cracked = cracked;
      this.standT = 0;
      this.sink = 0;
      this.layer = 'mid';
      this.solid = { x: x - 12, y: G, w: 24, h: 10, look: 'none', active: true };
      this.solids = [this.solid];
    }
    reset() {
      this.solid.active = true;
      this.standT = 0;
      this.sink = 0;
    }
    update(game) {
      const p = game.player;
      if (!this.solid.active) {
        this.sink = Math.min(40, this.sink + 1.5);
        return;
      }
      if (!this.cracked) return;
      const on = p.onGround && Math.abs(p.y - this.G) < 1 && Math.abs(p.x - this.x) < 12 + HW;
      if (on) {
        if (++this.standT > 16) {
          this.solid.active = false;
          S.audio.play('crumble');
          game.spawn(this.x, this.G + 2, 12, { color: '#8a8a98', life: 24, spread: 1.8, grav: 0.2 });
        } else if (this.standT % 4 === 0) game.spawn(this.x + S.rand(-8, 8), this.G + 2, 1, { color: '#b0b0c0', life: 14, spread: 0.5 });
      }
    }
    draw(g) {
      const x = this.x - 12, y = this.G + this.sink, shake = this.standT > 0 && this.solid.active ? S.rand(-1, 1) : 0;
      if (this.sink >= 40) return;
      r(g, x + shake, y, 24, 10, '#7a7a88');
      r(g, x + shake, y, 24, 2, '#a8a8b8');
      r(g, x + shake + 2, y + 8, 20, 2, '#5a5a68');
      if (this.cracked) {
        r(g, x + shake + 7, y + 1, 1, 4, '#2a2a34');
        r(g, x + shake + 8, y + 4, 3, 1, '#2a2a34');
        r(g, x + shake + 11, y + 4, 1, 5, '#2a2a34');
        r(g, x + shake + 16, y + 1, 1, 3, '#2a2a34');
      }
    }
  };

  // ---------- tentacle that grows from the floor or ceiling; shoot it 3 times ----------
  E.Tentacle = class {
    constructor(x, G, top, fromCeil, dir) {
      this.x = x;
      this.G = G;
      this.top = top;
      this.fromCeil = fromCeil;
      this.dir = dir;
      this.full = fromCeil ? G - top - 16 : 120;
      this.len = 0;
      this.hp = 3;
      this.state = 'hidden';
      this.flash = 0;
      this.layer = 'mid';
      this.solid = { x: x - 9, y: fromCeil ? top : G, w: 18, h: 0, look: 'none', active: false, noTop: true, owner: this };
      this.solids = [this.solid];
    }
    hitBy(b, game) {
      if (this.state === 'cut' || this.state === 'hidden') return;
      this.hp--;
      this.flash = 8;
      S.audio.play('hit');
      game.spawn(b.x, b.y, 10, { color: '#7dff6a', life: 16, spread: 2 });
      if (this.hp <= 0) {
        this.state = 'cut';
        this.solid.active = false;
        S.audio.play('boom');
        game.spawn(this.x, this.fromCeil ? this.top + this.len : this.G - this.len / 2, 30, { color: '#5ad83a', life: 30, spread: 3 });
        game.float('TENTACLE CUT!', this.x, this.G - 60, '#7dff6a');
      }
    }
    get alive() {
      return this.state !== 'cut';
    }
    update(game) {
      const p = game.player;
      if (this.flash > 0) this.flash--;
      if (this.state === 'hidden') {
        if (p.floor === S.floorOf(this.G - 1) && Math.abs(p.x - this.x) < 260) {
          this.state = 'growing';
          S.audio.play('roar');
          game.showHint('SHOOT THE TENTACLE!');
        }
        return;
      }
      if (this.state === 'growing') {
        this.len = Math.min(this.full, this.len + 3);
        if (this.len >= this.full) this.state = 'alive';
      }
      if (this.state === 'cut') {
        this.len = Math.max(0, this.len - 4);
        this.solid.active = false;
        return;
      }
      this.solid.active = true;
      this.solid.h = this.len;
      this.solid.y = this.fromCeil ? this.top : this.G - this.len;
      // brushing against it pushes you back
      if (this.state !== 'cut' && p.state === 'normal' && S.overlap(p.box(), this.solid)) {
        p.knock(Math.sign(p.x - this.x) || -this.dir, false);
        S.audio.play('bounce');
      }
    }
    draw(g, game) {
      if (this.len <= 0) return;
      const t = game.t, n = Math.ceil(this.len / 8);
      const baseY = this.fromCeil ? this.top : this.G, sgn = this.fromCeil ? 1 : -1;
      r(g, this.x - 14, baseY - (this.fromCeil ? 0 : 3), 28, 3, '#0a1a14');
      for (let k = 0; k < n; k++) {
        const f = k / n;
        const sway = Math.sin(t * 0.06 + k * 0.5) * 3 * f;
        const w = 18 - f * 10;
        const y = baseY + sgn * (k * 8);
        const col = this.flash > 0 ? '#ffffff' : k % 2 ? '#2a9a3a' : '#3cc84c';
        r(g, Math.round(this.x - w / 2 + sway), Math.round(this.fromCeil ? y : y - 8), Math.round(w), 8, col);
        if (k % 2 === 0) r(g, Math.round(this.x + sway - 1 + (this.dir > 0 ? -w / 4 : w / 4)), Math.round(this.fromCeil ? y + 3 : y - 5), 3, 3, '#c8ffb0');
      }
      const tipY = baseY + sgn * this.len;
      r(g, Math.round(this.x - 2 + Math.sin(t * 0.1) * 4), Math.round(tipY - (this.fromCeil ? 2 : 0)), 4, 4, '#3cc84c');
    }
  };

  // ---------- giant flytrap: climb up and snip its head off with the shears ----------
  E.Flytrap = class {
    constructor(baseX, G, top, dir) {
      this.baseX = baseX;
      this.x = baseX;
      this.G = G;
      this.top = top;
      this.dir = dir;
      this.restX = baseX - dir * 30;
      this.restY = G - 158;
      this.hx = this.restX;
      this.hy = this.restY;
      this.neck = { x: baseX - dir * 12, y: G - 136 };
      this.state = 'idle';
      this.t = 0;
      this.cd = 60;
      this.jaw = 0.25;
      this.layer = 'mid';
      this.solid = { x: baseX - 14, y: top, w: 30, h: G - top, look: 'none', active: true };
      this.solids = [this.solid];
      this.head = null; // falling head after the cut
    }
    update(game) {
      const p = game.player;
      this.t++;
      if (this.state === 'dead') {
        const h = this.head;
        if (h && !h.rest) {
          h.vy += 0.3;
          h.x += h.vx;
          h.y += h.vy;
          h.rot += h.vx * 0.05;
          if (h.y >= this.G - 10) {
            h.y = this.G - 10;
            if (Math.abs(h.vy) > 2) {
              h.vy *= -0.4;
              h.vx *= 0.6;
            } else h.rest = true;
          }
        }
        return;
      }
      const dx = p.x - this.hx, dy = p.y - 12 - this.hy, dist = Math.hypot(dx, dy);
      if (this.cd > 0) this.cd--;
      switch (this.state) {
        case 'idle':
          this.hx = this.restX + Math.sin(this.t * 0.04) * 4;
          this.hy = this.restY + Math.sin(this.t * 0.03) * 3;
          this.jaw = 0.25 + Math.sin(this.t * 0.05) * 0.05;
          if (this.cd === 0 && dist < 120 && p.state !== 'dead') {
            this.state = 'windup';
            this.st = 0;
            S.audio.play('windup');
          }
          break;
        case 'windup':
          this.jaw = Math.min(0.9, this.jaw + 0.03);
          if (++this.st >= 30) {
            this.state = 'lunge';
            this.st = 0;
            const k = Math.min(1, 64 / (dist || 1));
            this.tx = this.hx + dx * k;
            this.ty = this.hy + dy * k;
          }
          break;
        case 'lunge':
          this.hx = S.lerp(this.hx, this.tx, 0.35);
          this.hy = S.lerp(this.hy, this.ty, 0.35);
          if (++this.st === 6) {
            this.jaw = 0.02;
            S.audio.play('chomp');
          }
          if (this.st >= 18) {
            this.state = 'back';
            this.st = 0;
          }
          break;
        case 'back':
          this.hx = S.lerp(this.hx, this.restX, 0.08);
          this.hy = S.lerp(this.hy, this.restY, 0.08);
          this.jaw = Math.min(0.25, this.jaw + 0.01);
          if (++this.st >= 40) {
            this.state = 'idle';
            this.cd = 50;
          }
          break;
      }
      // bite
      if (this.state === 'lunge' && p.invulnT === 0 && p.state !== 'dead') {
        if (S.overlap(p.box(), { x: this.hx - 14, y: this.hy - 12, w: 28, h: 24 })) game.playerHit(Math.sign(p.x - this.hx) || -this.dir);
      }
    }
    onUse(game, p) {
      if (p.item !== 'shears' || this.state === 'dead') return false;
      const hx = p.x + p.facing * 8, hy = p.y - 14;
      if (Math.hypot(hx - this.neck.x, hy - this.neck.y) > 34) {
        if (Math.abs(p.x - this.baseX) < 200) game.showHint('CLIMB UP TO ITS NECK FIRST');
        return false;
      }
      this.state = 'dead';
      this.solid.active = false;
      this.head = { x: this.hx, y: this.hy, vx: -this.dir * 1.5, vy: -3, rot: 0, rest: false };
      S.audio.play('snip');
      S.audio.play('boom');
      game.spawn(this.neck.x, this.neck.y, 30, { color: '#9cff4a', life: 34, spread: 3 });
      game.float('SNIP!', this.neck.x, this.neck.y - 20, '#ffe14f');
      game.showHint('THE FLYTRAP IS BEATEN. KEEP GOING!');
      game.dropItem();
      return true;
    }
    drawHead(g, x, y, jaw, rot, t) {
      const f = -this.dir; // faces the player
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.scale(f, 1);
      // lower and upper jaw lobes, opening around the hinge at the back
      for (const side of [1, -1]) {
        g.save();
        g.rotate(side * jaw * 0.6);
        g.fillStyle = '#3cb83c';
        g.beginPath();
        g.ellipse(6, 0, 20, 11, 0, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : Math.PI * 2);
        g.fill();
        g.fillStyle = '#ff4f7a';
        g.beginPath();
        g.ellipse(6, side * 1, 17, 7, 0, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : Math.PI * 2);
        g.fill();
        g.fillStyle = '#ffffff';
        for (let k = 0; k < 6; k++) {
          const tx = -8 + k * 5.5;
          g.beginPath();
          g.moveTo(tx, side * 1);
          g.lineTo(tx + 2, side * 6);
          g.lineTo(tx + 4, side * 1);
          g.fill();
        }
        for (let k = 0; k < 4; k++) r(g, -6 + k * 8, side * 9 - 1, 3, 2, '#e8ff6a');
        g.restore();
      }
      g.restore();
      void t;
    }
    draw(g, game) {
      const t = game.t, bx = this.baseX, G = this.G;
      // pot
      r(g, bx - 26, G - 30, 52, 30, '#b0582a');
      r(g, bx - 30, G - 34, 60, 6, '#d06a32');
      r(g, bx - 22, G - 22, 44, 2, '#8a4020');
      if (this.state === 'dead') {
        // wilted stump
        g.strokeStyle = '#5a6a2a';
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(bx, G - 32);
        g.quadraticCurveTo(bx + this.dir * 20, G - 60, bx + this.dir * 34, G - 40);
        g.stroke();
        const h = this.head;
        if (h) {
          g.save();
          g.globalAlpha = 0.9;
          this.drawHead(g, h.x, h.y, 0.1, h.rot, t);
          g.restore();
        }
        return;
      }
      // stem, leaves and head
      g.strokeStyle = '#2a8a2a';
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(bx, G - 32);
      g.bezierCurveTo(bx + this.dir * 16, G - 80, bx - this.dir * 6, G - 120, this.hx + this.dir * 14, this.hy + 8);
      g.stroke();
      g.strokeStyle = '#3cb83c';
      g.lineWidth = 3;
      g.stroke();
      for (const [ly, side] of [[G - 60, 1], [G - 90, -1], [G - 46, -1]]) {
        g.fillStyle = '#2f9a30';
        g.beginPath();
        g.ellipse(bx + side * 16, ly, 16, 5, side * 0.5, 0, Math.PI * 2);
        g.fill();
      }
      if (this.state === 'windup') S.art.glow(g, this.hx, this.hy, 30, 'rgba(255,60,60,0.35)');
      this.drawHead(g, this.hx, this.hy, this.jaw, 0, t);
      // neck target marker for the shears
      if (game.player.item === 'shears' && Math.floor(t / 15) % 2 === 0) {
        r(g, this.neck.x - 4, this.neck.y, 8, 1, '#ffe14f');
        r(g, this.neck.x, this.neck.y - 4, 1, 8, '#ffe14f');
      }
    }
  };

  // ---------- rowing boat across the pool ----------
  E.Boat = class {
    constructor(x, G, x1, x2, dir) {
      this.homeX = x;
      this.x = x;
      this.G = G;
      this.minX = Math.min(x1, x2) + 22;
      this.maxX = Math.max(x1, x2) - 22;
      this.dir = dir;
      this.vx = 0;
      this.rowT = 0;
      this.offset = 0;
      this.layer = 'front';
      this.seatsFriends = true;
      this.solid = { x: x - 20, y: G + 4, w: 40, h: 6, look: 'none', active: true };
      this.solids = [this.solid];
    }
    reset() {
      this.x = this.homeX;
      this.vx = 0;
    }
    update(game) {
      const p = game.player;
      this.solid.x = this.x - 20;
      if (p.state === 'normal' && p.onGround && Math.abs(p.y - (this.G + 4)) < 1 && Math.abs(p.x - this.x) < 20) {
        p.state = 'ride';
        p.vehicle = this;
        p.drawing = false;
        this.offset = S.clamp(p.x - this.x, -6, 6);
        game.showHint(S.say('{ } TO ROW, JUMP TO GET OUT', 'PAD { } TO ROW, JUMP TO GET OUT'));
      }
    }
    carry(game, p) {
      const inp = S.input;
      const lr = (inp.held('right') ? 1 : 0) - (inp.held('left') ? 1 : 0);
      this.vx = S.approach(this.vx, lr * 1.4, 0.05);
      this.x = S.clamp(this.x + this.vx, this.minX, this.maxX);
      if (this.x === this.minX || this.x === this.maxX) this.vx = 0;
      if (lr) {
        p.facing = lr;
        if (++this.rowT % 24 === 0) S.audio.play('row');
      }
      p.x = this.x + this.offset;
      p.y = this.G + 4;
      p.onGround = true;
      this.solid.x = this.x - 20;
      const atEnd = (this.dir > 0 && this.x >= this.maxX) || (this.dir < 0 && this.x <= this.minX);
      if (inp.hit('jump') || (atEnd && lr === this.dir)) {
        p.state = 'normal';
        p.vehicle = null;
        p.onGround = false;
        p.vy = -5.6;
        p.vx = (lr || p.facing) * 1.8;
        p.jumped = true;
        S.audio.play('jump');
      }
    }
    draw(g, game) {
      const t = game.t, x = Math.round(this.x), y = this.G + 4;
      const p = game.player, riding = p.vehicle === this;
      const f = riding ? p.facing : this.dir;
      if (riding) game.friends.forEach((c, k) => S.art.drawPlayer(g, { x: x - f * (10 + k * 8), y, facing: f, pose: 'idle', animT: t, invulnT: 0, item: null, state: 'normal', char: c }, t));
      // oars
      const row = riding && Math.abs(this.vx) > 0.1 ? Math.sin(this.rowT * 0.26) * 6 : 0;
      g.strokeStyle = '#c8873a';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x - 6, y - 2);
      g.lineTo(x - 18 + row, y + 9);
      g.moveTo(x + 6, y - 2);
      g.lineTo(x + 18 + row, y + 9);
      g.stroke();
      // hull
      g.fillStyle = '#8a4a20';
      g.beginPath();
      g.moveTo(x - 24, y - 2);
      g.lineTo(x + 24, y - 2);
      g.lineTo(x + 18, y + 8);
      g.lineTo(x - 18, y + 8);
      g.closePath();
      g.fill();
      r(g, x - 24, y - 3, 48, 2, '#c8873a');
      r(g, x - 16, y + 2, 32, 1, '#6a3410');
    }
  };

  // ---------- volcano: grab the bucket, it erupts, pour the water in at the top ----------
  E.Volcano = class {
    constructor(o) {
      Object.assign(this, o); // X, G, dir, p0, rimA, rimB, p1, h, crust, safeX, safeY
      this.state = 'dormant';
      this.bomb = null;
      this.cd = 60;
      this.layer = 'back';
      this.x = o.X((o.rimA + o.rimB) / 2);
      this.cx = this.x;
      this.rimY = o.G - o.h;
      const xa = o.X(o.rimA), xb = o.X(o.rimB);
      this.lava = { x: Math.min(xa, xb) + 2, y: this.rimY + 10, w: Math.abs(xb - xa) - 4, h: 40 };
    }
    update(game) {
      const p = game.player;
      if (this.state === 'dormant' && p.item === 'bucket') {
        this.state = 'erupting';
        S.audio.play('boom');
        game.showHint('ERUPTION! POUR THE WATER IN AT THE TOP');
      }
      if (this.state === 'erupting') {
        if (game.t % 3 === 0)
          game.spawn(this.cx + S.rand(-18, 18), this.rimY, 1, { color: Math.random() < 0.5 ? '#ff5a1f' : '#ffcf3f', vy: -3.5, life: 34, spread: 1.4, grav: 0.12 });
        // one lava bomb at a time, lobbed at you
        if (!this.bomb && p.floor === S.floorOf(this.G - 1) && Math.abs(p.x - this.cx) < 300) {
          if (--this.cd <= 0) {
            const vy = -6, g2 = 0.16, y0 = this.rimY - 4, dy = p.y - 10 - y0;
            const tf = (-vy + Math.sqrt(vy * vy + 2 * g2 * Math.max(0, dy))) / g2;
            this.bomb = { x: this.cx, y: y0, vx: (p.x - this.cx) / tf, vy, g: g2 };
            S.audio.play('bossShot');
          }
        }
      }
      const b = this.bomb;
      if (b) {
        b.vy += b.g;
        b.x += b.vx;
        b.y += b.vy;
        if (p.invulnT === 0 && p.state !== 'dead' && S.circleRect(b.x, b.y, 6, p.box())) {
          game.playerHit(Math.sign(p.x - b.x) || this.dir);
          this.bomb = null;
          this.cd = 100;
        } else if (b.vy > 0 && (b.y > this.G || S.T.landing(game.world, b.x, b.y - b.vy, b.y) !== null)) {
          game.spawn(b.x, b.y, 12, { color: '#ff8a1f', life: 22, spread: 2, vy: -1 });
          this.bomb = null;
          this.cd = 100;
        }
      }
      // the crater is red hot until the fire is out; erupting, its fountain blocks the way over
      const top = S.floorTop(S.floorOf(this.G - 1));
      const hz = this.state === 'erupting' ? { x: this.lava.x, y: top, w: this.lava.w, h: this.lava.y + this.lava.h - top } : this.lava;
      if (this.state !== 'out' && free(p) && p.invulnT === 0 && S.overlap(p.box(), hz)) {
        game.hazardHit(this.safeX, this.safeY, 'TOO HOT! POUR THE WATER IN', 'burn');
      }
    }
    onUse(game, p) {
      if (p.item !== 'bucket' || this.state === 'out') return false;
      if (Math.abs(p.x - this.cx) > 70 || p.y > this.rimY + 30) {
        game.showHint('CLIMB TO THE TOP, THEN POUR');
        return true;
      }
      this.state = 'out';
      this.bomb = null;
      this.crust.off = false;
      p.item = null;
      S.audio.play('hiss');
      game.float('SPLASH! THE FIRE IS OUT', this.cx, this.rimY - 30, '#9ae8ff');
      for (let k = 0; k < 40; k++) game.spawn(this.cx + S.rand(-24, 24), this.rimY + 4, 1, { color: k % 2 ? '#ffffff' : '#c8d8e8', vy: -2.2, life: 60, spread: 0.8, grav: -0.02, size: 3 });
      return true;
    }
    draw(g, game) {
      const { X, G, h } = this, t = game.t;
      const x0 = X(this.p0), xa = X(this.rimA), xb = X(this.rimB), x1 = X(this.p1), ry = this.rimY;
      g.fillStyle = '#3a2620';
      g.beginPath();
      g.moveTo(x0, G);
      g.lineTo(xa, ry);
      g.lineTo(xb, ry);
      g.lineTo(x1, G);
      g.closePath();
      g.fill();
      g.fillStyle = '#4e3228';
      g.beginPath();
      g.moveTo(x0, G);
      g.lineTo(xa, ry);
      g.lineTo((xa + x0) / 2 + 10, G);
      g.fill();
      for (let k = 0; k < 24; k++) {
        const fx = S.hash(k * 7), fy = S.hash(k * 13);
        const yy = ry + 10 + fy * (h - 14), half = ((yy - ry) / h) * Math.abs(x1 - x0) * 0.45;
        r(g, Math.round(this.cx + (fx - 0.5) * 2 * half), Math.round(yy), 5, 2, '#2a1a16');
      }
      // crater
      const cl = Math.min(xa, xb), cw = Math.abs(xb - xa);
      if (this.state === 'out') {
        r(g, cl, ry + 2, cw, 8, '#2a2a30');
        r(g, cl, ry, cw, 2, '#5a5a68');
      } else {
        const hot = this.state === 'erupting' ? 1 : 0.5;
        S.art.glow(g, this.cx, ry + 8, 50 * hot + 20, `rgba(255,90,31,${0.35 * hot + 0.15})`);
        for (let x = cl; x < cl + cw; x += 4) {
          const hh = 4 + 3 * Math.sin(t * 0.2 + x * 0.3) * hot;
          r(g, x, ry + 10 - hh, 4, hh + 30, '#c41e0a');
          r(g, x, ry + 12 - hh * 0.6, 4, 4, '#ff8a1f');
        }
        if (this.state === 'erupting') {
          // lava fountain over the crater
          for (let x = cl + 4; x < cl + cw - 4; x += 6) {
            const fh = 90 + 40 * Math.sin(t * 0.17 + x * 0.5);
            g.globalAlpha = 0.85;
            r(g, x, ry - fh, 5, fh, x % 12 < 6 ? '#ff5a1f' : '#ff8a1f');
            r(g, x + 1, ry - fh, 3, 6, '#ffe14f');
          }
          g.globalAlpha = 1;
          // lava trickling down both sides
          for (const [sx, ex] of [[xa, x0], [xb, x1]]) {
            for (let k = 0; k < 6; k++) {
              const f = ((t * 0.01 + k / 6) % 1);
              r(g, Math.round(sx + (ex - sx) * f * 0.6), Math.round(ry + h * f * 0.6), 3, 3, k % 2 ? '#ff5a1f' : '#ffcf3f');
            }
          }
        }
      }
      // smoke
      for (let k = 0; k < 4; k++) {
        g.globalAlpha = this.state === 'out' ? 0.15 : 0.3;
        g.fillStyle = '#6a5a5a';
        g.beginPath();
        g.arc(this.cx + Math.sin(t * 0.02 + k) * 8, ry - 14 - ((t * 0.4 + k * 18) % 70), 8 + k * 2, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      const b = this.bomb;
      if (b) {
        S.art.glow(g, b.x, b.y, 14, 'rgba(255,120,40,0.8)');
        g.fillStyle = '#ff5a1f';
        g.beginPath();
        g.arc(b.x, b.y, 6, 0, Math.PI * 2);
        g.fill();
        r(g, b.x - 2, b.y - 3, 3, 3, '#ffe14f');
      }
    }
  };

  // ---------- snapping crocodile ----------
  E.Croc = class {
    constructor(cx, G, dir) {
      this.home = cx;
      this.x = cx;
      this.G = G;
      this.f = -dir; // the head faces the player as they arrive
      this.t = 0;
      this.jaw = 0;
      this.lunge = 0;
      this.layer = 'mid';
      this.solid = { x: cx - 46, y: G - 14, w: 92, h: 14, look: 'none', active: true };
      this.solids = [this.solid];
    }
    update(game) {
      this.t++;
      this.x = this.home + Math.sin(this.t * 0.012) * 14;
      const c = this.t % 100;
      if (c < 40) this.jaw = 0;
      else if (c < 70) this.jaw = ((c - 40) / 30) * 0.9;
      else if (c < 76) this.jaw = 0.9 * (1 - (c - 70) / 6);
      else this.jaw = 0;
      this.lunge = c >= 70 && c < 84 ? 10 : 0;
      if (c === 75) S.audio.play('chomp');
      this.solid.x = this.x - 46;
      const p = game.player;
      // standing on its back carries you along
      if (p.onGround && Math.abs(p.y - (this.G - 14)) < 1 && Math.abs(p.x - this.x) < 46 + HW) p.x += Math.cos(this.t * 0.012) * 14 * 0.012;
      // the open jaws bite
      if (this.jaw > 0.15 && p.invulnT === 0 && free(p)) {
        const hx = this.x + this.f * (46 + this.lunge);
        const bite = { x: this.f > 0 ? hx - 6 : hx - 30, y: this.G - 16 - this.jaw * 40, w: 36, h: 16 + this.jaw * 40 };
        if (S.overlap(p.box(), bite)) game.playerHit(this.f);
      }
      // pushed out if the croc slides into you
      if (free(p) && S.overlap(p.box(), this.solid) && p.y > this.G - 13) {
        p.x = p.x < this.x ? this.solid.x - HW - 0.5 : this.solid.x + this.solid.w + HW + 0.5;
      }
    }
    draw(g, game) {
      const t = game.t, x = Math.round(this.x), G = this.G, f = this.f;
      g.save();
      g.translate(x, G);
      g.scale(f, 1);
      // tail, body, legs
      g.fillStyle = '#2f7a3a';
      g.beginPath();
      g.moveTo(-46, -4);
      g.lineTo(-70, -2 + Math.sin(t * 0.1) * 2);
      g.lineTo(-46, -10);
      g.fill();
      r(g, -46, -14, 82, 13, '#3a9a46');
      r(g, -46, -5, 82, 4, '#c8d87a');
      for (let k = 0; k < 8; k++) r(g, -42 + k * 10, -17, 5, 3, '#2a6a32');
      const step = Math.floor(t / 10) % 2;
      for (const lx of [-34, -6, 18]) r(g, lx + step * 2, -3, 6, 3, '#2f7a3a');
      // head: upper jaw hinges open
      const L = this.lunge;
      r(g, 36 + L * 0.3, -12, 12, 11, '#3a9a46');
      r(g, 38, -15, 4, 3, '#ffe14f');
      r(g, 39, -14, 2, 2, '#1a1030');
      g.save();
      g.translate(44 + L, -6);
      r(g, 0, 0, 28, 5, '#3a9a46'); // lower jaw
      r(g, 0, 0, 28, 1, '#ff6a7a');
      for (let k = 0; k < 6; k++) r(g, 2 + k * 4, -2, 2, 2, '#ffffff');
      g.rotate(-this.jaw);
      r(g, 0, -6, 30, 6, '#3a9a46'); // upper jaw
      r(g, 0, -1, 30, 1, '#ff6a7a');
      for (let k = 0; k < 6; k++) r(g, 3 + k * 4, 0, 2, 2, '#ffffff');
      r(g, 26, -7, 3, 2, '#1a3a1a');
      g.restore();
      g.restore();
    }
  };

  // ---------- runaway roller coaster to the finish ----------
  E.Coaster = class {
    constructor(pts, G, dir, camFrom) {
      this.pts = pts;
      this.G = G;
      this.dir = dir;
      this.len = [0];
      for (let k = 1; k < pts.length; k++) this.len.push(this.len[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
      this.total = this.len[this.len.length - 1];
      this.camFrom = camFrom; // track distance where the camera locks for the lap around the screen
      this.s = 0;
      this.v = 0;
      this.state = 'waiting';
      this.doneT = 0;
      this.clackD = 0;
      this.camX = null;
      this.layer = 'mid';
      this.drawsRider = true;
      this.seatsFriends = true;
      this.x = pts[0].x;
      this.yBase = pts[0].y;
    }
    at(s) {
      if (s < 0) {
        // cars waiting behind the first car sit on a straight run-up
        const a = this.pts[0], b = this.pts[1], ang = Math.atan2(b.y - a.y, b.x - a.x);
        return { x: a.x + Math.cos(ang) * s, y: a.y + Math.sin(ang) * s, ang };
      }
      s = Math.min(s, this.total);
      let lo = 0, hi = this.len.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (this.len[mid] <= s) lo = mid;
        else hi = mid;
      }
      const a = this.pts[lo], b = this.pts[hi];
      const f = (s - this.len[lo]) / (this.len[hi] - this.len[lo] || 1);
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, ang: Math.atan2(b.y - a.y, b.x - a.x) };
    }
    update(game) {
      const p = game.player;
      if (this.state !== 'waiting' || !free(p)) return;
      const c = this.at(0);
      if (S.overlap(p.box(), { x: c.x - 16, y: c.y - 18, w: 32, h: 18 })) {
        this.state = 'running';
        p.state = 'ride';
        p.vehicle = this;
        p.drawing = false;
        p.item = null;
        game.timerOn = false; // the clock stops once you're in the car
        S.audio.play('start');
        game.showHint('HOLD ON TIGHT!');
      }
    }
    carry(game, p) {
      if (this.state === 'running') {
        const c = this.at(this.s);
        const target = S.clamp(2.6 + (c.y - this.yBase) * 0.012, 1.4, 4.2);
        this.v = S.approach(this.v, target, 0.08);
        const left = this.total - this.s;
        if (left < 80) this.v = Math.min(this.v, Math.max(0.5, left / 30));
        this.s = Math.min(this.total, this.s + this.v);
        this.clackD += this.v;
        if (this.clackD > 12) {
          this.clackD = 0;
          S.audio.play('clack');
        }
        if (this.s >= this.camFrom) this.camX = 0;
        if (this.s >= this.total) {
          this.state = 'done';
          S.audio.play('win');
        }
      } else if (this.state === 'done') {
        if (game.t % 6 === 0) {
          const cols = ['#ff4fd8', '#ffe14f', '#4fd8ff', '#7dff6a'];
          game.spawn(S.rand(60, 420), S.floorTop(S.floorOf(this.G - 1)) + S.rand(40, 120), 16, { color: cols[game.t % 4], life: 40, spread: 2.5, grav: 0.02 });
        }
        if (++this.doneT === 50) game.complete();
      }
      const c = this.at(this.s);
      p.x = c.x;
      p.y = c.y;
      p.facing = this.dir;
    }
    drawCar(g, c, rider, t, isLead) {
      g.save();
      g.translate(c.x, c.y);
      g.rotate(c.ang);
      if (this.dir < 0) g.scale(1, -1); // keep the car's floor on the track whichever way it runs
      if (rider) S.art.drawPlayer(g, { x: -2, y: -4, facing: 1, pose: 'idle', animT: t, invulnT: 0, item: null, state: 'normal', char: rider }, t);
      r(g, -13, -11, 26, 9, isLead ? '#ff2bd6' : '#4fd8ff');
      r(g, -13, -11, 26, 2, '#ffffff');
      r(g, -13, -4, 26, 2, '#2a1040');
      if (isLead) r(g, 11, -14, 3, 5, '#ffe14f');
      r(g, -10, -2, 4, 4, '#1a1030');
      r(g, 6, -2, 4, 4, '#1a1030');
      g.restore();
    }
    draw(g, game) {
      const t = game.t, pts = this.pts;
      // supports (only where the track is low enough to stand on legs)
      for (let k = 0; k < pts.length; k += 14) {
        const q = pts[k];
        if (q.y < this.G - 4 && q.y > this.G - 60) r(g, Math.round(q.x) - 1, Math.round(q.y) + 2, 2, this.G - q.y - 2, '#5a4a6a');
      }
      // rails and sleepers
      g.save();
      g.strokeStyle = '#c8ccd8';
      g.lineWidth = 2;
      g.beginPath();
      pts.forEach((q, k) => (k ? g.lineTo(q.x, q.y + 1) : g.moveTo(q.x, q.y + 1)));
      g.stroke();
      g.restore();
      for (let k = 0; k < pts.length; k += 4) r(g, Math.round(pts[k].x) - 1, Math.round(pts[k].y), 3, 3, '#7a5a3a');
      // station roof at the start
      const st = pts[0];
      r(g, st.x - 24, st.y - 46, 48, 4, '#ff2bd6');
      r(g, st.x - 22, st.y - 42, 2, 42, '#c8ccd8');
      r(g, st.x + 20, st.y - 42, 2, 42, '#c8ccd8');
      // cars: you in front, friends behind
      const p = game.player, riding = p.vehicle === this;
      const crew = riding ? [p.char, ...game.friends] : [];
      const cars = Math.max(1, Math.ceil((game.friends.length + 1) / 1));
      for (let k = cars - 1; k >= 0; k--) {
        const c = this.at(this.s - k * 28);
        this.drawCar(g, c, crew[k], t, k === 0);
      }
      if (this.state === 'waiting' && Math.floor(t / 20) % 2 === 0) S.art.text(g, 'JUMP IN!', st.x, st.y - 58, { align: 'center', color: '#ffe14f', shadow: '#000' });
      if (this.state === 'done') S.art.text(g, 'FINISH!', 240, this.G - 120, { scale: 3, align: 'center', color: '#ffe14f', glow: '#ff4fd8', shadow: '#000' });
    }
  };
})();
