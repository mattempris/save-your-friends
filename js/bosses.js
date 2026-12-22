'use strict';
// Bosses: shared base (5 HP, slow movement, one shot at a time, gate) and three bosses.

(function () {
  const S = SYF;
  const r = S.art.rect;
  const SHOT_SPEED = 1.6;
  const WINDUP = 40;
  const COOLDOWN = 150;

  class Boss {
    constructor(o) {
      Object.assign(this, o); // homeX, G, floor, face, gate, name
      this.x = this.homeX;
      this.y = this.G - 40;
      this.hp = this.maxHp = 5;
      this.t = 0;
      this.state = 'idle';
      this.shot = null;
      this.cd = 60;
      this.windup = 0;
      this.flash = 0;
      this.deathT = 0;
      this.layer = 'mid';
    }
    get hitbox() {
      return { x: this.x - this.hw, y: this.y - this.hTop, w: this.hw * 2, h: this.hTop + this.hBot };
    }
    near(p) {
      return p.floor === this.floor && Math.abs(p.x - this.x) < 330 && p.state !== 'slide';
    }
    update(game) {
      if (this.state === 'dead') return;
      const p = game.player;
      this.t++;
      if (this.flash > 0) this.flash--;
      if (this.state === 'dying') {
        this.deathT++;
        if (this.deathT % 4 === 0) {
          game.spawn(this.x + S.rand(-20, 20), this.y + S.rand(-20, 20), 8, { color: ['#ffe14f', '#ff5a1f', '#ffffff', this.color][this.deathT % 4], life: 30, spread: 3 });
        }
        if (this.deathT > 70) this.state = 'dead';
        return;
      }
      this.move();
      const near = this.near(p);
      if (near && this.state === 'idle') {
        this.state = 'active';
        S.audio.play('roar');
        game.showHint(this.name + ' APPEARS! DODGE ITS SHOT');
      }
      if (this.state !== 'active') return;
      if (near) game.bossInView = this;

      // one shot at a time
      if (!this.shot && near) {
        if (this.windup > 0) {
          this.windup--;
          if (this.windup === 0) this.fire(p);
        } else if (--this.cd <= 0) {
          this.windup = WINDUP;
          S.audio.play('windup');
        }
      }
      if (this.shot) {
        const s = this.shot;
        s.x += s.vx;
        s.y += s.vy;
        s.t++;
        if (p.invulnT === 0 && p.state !== 'dead' && S.circleRect(s.x, s.y, s.r, p.box())) {
          game.playerHit(Math.sign(p.x - s.x) || -this.face);
          this.shot = null;
          this.cd = COOLDOWN;
        } else if (s.y > this.G + 4 || s.y < this.G - 240 || Math.abs(s.x - this.x) > 440 || s.t > 600) {
          game.spawn(s.x, Math.min(s.y, this.G), 8, { color: this.shotColor, life: 18, spread: 1.8 });
          this.shot = null;
          this.cd = COOLDOWN;
        }
      }

      // player bullets
      const hb = this.hitbox;
      for (const b of game.bullets) {
        if (!b.dead && S.pointIn(b.x, b.y, hb)) {
          b.dead = true;
          // some bosses shrug off a shot (wrong arrows, shield still up)
          const why = this.blocks ? this.blocks(b, game) : null;
          if (why) {
            S.audio.play('ping');
            game.spawn(b.x, b.y, 6, { color: '#ffffff', life: 12, spread: 2 });
            game.showHint(why);
            continue;
          }
          this.hp--;
          this.flash = 8;
          S.audio.play('hit');
          game.spawn(b.x, b.y, 8, { color: this.color, life: 16, spread: 2 });
          if (this.hp <= 0) {
            this.die(game);
            break;
          }
        }
      }

      // touching the boss pushes the player back (no penalty)
      if (this.state === 'active' && p.state === 'normal' && S.overlap(p.box(), hb)) {
        p.knock(Math.sign(p.x - this.x) || -this.face, false);
        S.audio.play('bounce');
      }
    }
    fire(p) {
      const sx = this.x + this.muzzle[0] * this.face;
      const sy = this.y + this.muzzle[1];
      const dx = p.x - sx, dy = p.y - 12 - sy;
      const len = Math.hypot(dx, dy) || 1;
      this.shot = { x: sx, y: sy, vx: (dx / len) * SHOT_SPEED, vy: (dy / len) * SHOT_SPEED, r: 6, t: 0 };
      S.audio.play('bossShot');
    }
    die(game) {
      this.state = 'dying';
      this.shot = null;
      this.gate.active = false;
      S.audio.play('boom');
      game.bossDefeated(this);
    }
    draw(g, game) {
      if (this.state === 'dead') return;
      g.save();
      if (this.state === 'dying') {
        g.globalAlpha = Math.max(0, 1 - this.deathT / 70);
        g.translate(S.rand(-2, 2), S.rand(-2, 2));
      }
      const wind = this.windup > 0 ? 1 - this.windup / WINDUP : 0;
      if (wind > 0) S.art.glow(g, this.x, this.y, 30 + wind * 20, `rgba(255,60,60,${0.25 + wind * 0.4})`);
      this.drawBody(g, game.t, wind);
      if (this.flash > 0) {
        g.globalCompositeOperation = 'lighter';
        this.drawBody(g, game.t, wind);
      }
      g.restore();
      if (this.shot) this.drawShot(g, this.shot, game.t);
      if (S.DEBUG && game.showBoxes) {
        const hb = this.hitbox;
        g.strokeStyle = '#f00';
        g.strokeRect(hb.x, hb.y, hb.w, hb.h);
      }
    }
  }

  // ---------- Octopus: bobs up and down, fires an ink blob ----------
  class Octopus extends Boss {
    constructor(o) {
      super(o);
      this.name = 'OCTOPUS';
      this.color = '#c040ff';
      this.shotColor = '#5a1a8a';
      this.hw = 22;
      this.hTop = 24;
      this.hBot = 22;
      this.muzzle = [0, 4];
    }
    move() {
      this.x = this.homeX + Math.sin(this.t * 0.011) * 40;
      this.y = this.G - 40 + Math.sin(this.t * 0.031) * 14;
    }
    drawBody(g, t, wind) {
      const { x, y } = this;
      // tentacles
      g.strokeStyle = '#8a20c8';
      g.lineWidth = 5;
      g.lineCap = 'round';
      for (let k = 0; k < 6; k++) {
        const bx = x - 15 + k * 6;
        g.beginPath();
        g.moveTo(bx, y + 4);
        for (let s = 1; s <= 4; s++) g.lineTo(bx + Math.sin(t * 0.12 + k + s) * 3 * s * 0.6 + (k - 2.5) * s * 1.2, y + 4 + s * 5);
        g.stroke();
      }
      // head
      g.fillStyle = '#c040ff';
      g.beginPath();
      g.ellipse(x, y - 6, 22, 20, 0, Math.PI, 0);
      g.lineTo(x + 22, y + 6);
      g.lineTo(x - 22, y + 6);
      g.fill();
      r(g, x - 16, y - 20, 6, 4, '#e080ff');
      for (let k = 0; k < 5; k++) r(g, x - 14 + k * 7, y - 14 + (k % 2) * 4, 2, 2, '#7a10b0');
      // angry eyes
      const ex = this.face * 4;
      r(g, x - 12 + ex, y - 6, 8, 6, '#ffffff');
      r(g, x + 4 + ex, y - 6, 8, 6, '#ffffff');
      r(g, x - 9 + ex + this.face * 2, y - 4, 3, 3, wind > 0 ? '#ff2020' : '#1a0020');
      r(g, x + 7 + ex + this.face * 2, y - 4, 3, 3, wind > 0 ? '#ff2020' : '#1a0020');
      r(g, x - 13 + ex, y - 9, 9, 2, '#3a0060');
      r(g, x + 4 + ex, y - 9, 9, 2, '#3a0060');
      r(g, x - 6 + ex, y + 2, 12, 2, '#3a0060');
    }
    drawShot(g, s, t) {
      S.art.glow(g, s.x, s.y, 16, 'rgba(255,80,255,0.8)');
      g.fillStyle = '#ff60ff';
      g.beginPath();
      g.arc(s.x, s.y, 7 + Math.sin(t * 0.3), 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#4a0a70';
      g.beginPath();
      g.arc(s.x, s.y, 4, 0, Math.PI * 2);
      g.fill();
      r(g, s.x - 3, s.y - 5, 2, 2, '#ffffff');
    }
  }

  // ---------- Scarecrow: sways side to side on its pole, fires a crow ----------
  class Scarecrow extends Boss {
    constructor(o) {
      super(o);
      this.name = 'SCARECROW';
      this.color = '#ff8a1f';
      this.shotColor = '#222';
      this.hw = 18;
      this.hTop = 96;
      this.hBot = 0;
      this.muzzle = [6, -80];
    }
    move() {
      this.x = this.homeX + Math.sin(this.t * 0.008) * 30;
      this.y = this.G;
    }
    drawBody(g, t, wind) {
      const { x, y } = this;
      const sway = Math.sin(t * 0.05) * 2;
      r(g, x - 2, y - 70, 4, 70, '#6a4a2a');
      r(g, x - 30 + sway, y - 64, 60, 4, '#6a4a2a');
      // coat
      g.fillStyle = '#3a5a2a';
      g.beginPath();
      g.moveTo(x - 14, y - 66);
      g.lineTo(x + 14, y - 66);
      g.lineTo(x + 18, y - 26);
      g.lineTo(x - 18, y - 26);
      g.fill();
      for (let k = 0; k < 5; k++) r(g, x - 16 + k * 7, y - 28, 3, 6, '#e8c050');
      for (let k = 0; k < 4; k++) {
        r(g, x - 34 + sway, y - 64 + k * 2, 4, 1, '#e8c050');
        r(g, x + 30 + sway, y - 64 + k * 2, 4, 1, '#e8c050');
      }
      r(g, x - 4, y - 56, 8, 8, '#8a3a2a');
      // sack head
      r(g, x - 11, y - 88, 22, 22, '#c8a870');
      r(g, x - 11, y - 88, 22, 2, '#a8885a');
      // hat
      r(g, x - 16, y - 90, 32, 3, '#2a2030');
      r(g, x - 9, y - 102, 18, 12, '#2a2030');
      r(g, x - 9, y - 94, 18, 2, '#8a1a1a');
      // glowing eyes and stitched grin
      const ec = wind > 0 ? '#ffffff' : '#ff8a1f';
      S.art.glow(g, x - 5, y - 80, 7, 'rgba(255,138,31,0.8)');
      S.art.glow(g, x + 5, y - 80, 7, 'rgba(255,138,31,0.8)');
      r(g, x - 7, y - 82, 4, 4, ec);
      r(g, x + 3, y - 82, 4, 4, ec);
      r(g, x - 7, y - 73, 14, 1, '#3a1a0a');
      for (let k = 0; k < 5; k++) r(g, x - 6 + k * 3, y - 75, 1, 4, '#3a1a0a');
    }
    drawShot(g, s, t) {
      const flap = Math.floor(t / 6) % 2;
      const d = Math.sign(s.vx) || 1;
      r(g, s.x - 5, s.y - 2, 10, 5, '#151515');
      r(g, s.x + d * 5 - (d < 0 ? 3 : 0), s.y - 3, 3, 3, '#151515');
      r(g, s.x + d * 8 - (d < 0 ? 2 : 0), s.y - 2, 2, 1, '#ffb43f');
      r(g, s.x - 4, s.y - (flap ? 7 : -3), 6, 4, '#2a2a2a');
      r(g, s.x + d * 5, s.y - 3, 1, 1, '#ff2020');
    }
  }

  // ---------- Insect alien: hovers in a figure of eight, fires acid ----------
  class Insect extends Boss {
    constructor(o) {
      super(o);
      this.name = 'INSECT ALIEN';
      this.color = '#7dff6a';
      this.shotColor = '#b8ff3a';
      this.hw = 20;
      this.hTop = 18;
      this.hBot = 18;
      this.muzzle = [18, 6];
    }
    move() {
      this.x = this.homeX + Math.sin(this.t * 0.013) * 50;
      this.y = this.G - 46 + Math.sin(this.t * 0.026) * 20;
    }
    drawBody(g, t, wind) {
      const { x, y } = this;
      const f = this.face;
      // wings
      const wf = Math.floor(t / 2) % 2;
      g.fillStyle = 'rgba(180,255,240,0.45)';
      g.beginPath();
      g.ellipse(x - f * 4, y - 16 - wf * 3, 16, 6, -0.5 * f, 0, Math.PI * 2);
      g.ellipse(x - f * 10, y - 12 + wf * 3, 14, 5, -0.3 * f, 0, Math.PI * 2);
      g.fill();
      // abdomen segments
      for (let k = 0; k < 3; k++) {
        g.fillStyle = k % 2 ? '#2a8a2a' : '#3cc83c';
        g.beginPath();
        g.ellipse(x - f * (10 + k * 7), y + 2 + k * 2, 9 - k, 8 - k, 0, 0, Math.PI * 2);
        g.fill();
      }
      // thorax and head
      g.fillStyle = '#5ae05a';
      g.beginPath();
      g.ellipse(x, y, 11, 10, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#7dff6a';
      g.beginPath();
      g.ellipse(x + f * 13, y - 2, 9, 8, 0, 0, Math.PI * 2);
      g.fill();
      // eyes
      const ec = wind > 0 ? '#ffffff' : '#ff2020';
      r(g, x + f * 14 - 2, y - 7, 4, 4, ec);
      r(g, x + f * 10 - 1, y - 6, 3, 3, ec);
      r(g, x + f * 17 - 1, y - 3, 2, 2, ec);
      // mandibles
      const m = Math.sin(t * 0.3) * 2;
      r(g, x + f * 20 - (f < 0 ? 5 : 0), y + 2 - m, 5, 2, '#d8ffb0');
      r(g, x + f * 20 - (f < 0 ? 5 : 0), y + 5 + m, 5, 2, '#d8ffb0');
      // legs and antennae
      g.strokeStyle = '#1a5a1a';
      g.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(x - 4 + k * 5, y + 8);
        g.lineTo(x - 8 + k * 7, y + 16 + Math.sin(t * 0.2 + k) * 2);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(x + f * 12, y - 9);
      g.lineTo(x + f * 18, y - 22);
      g.moveTo(x + f * 15, y - 8);
      g.lineTo(x + f * 24, y - 18);
      g.stroke();
    }
    drawShot(g, s, t) {
      S.art.glow(g, s.x, s.y, 12, 'rgba(184,255,58,0.6)');
      g.fillStyle = '#b8ff3a';
      g.beginPath();
      g.arc(s.x, s.y, 5 + Math.sin(t * 0.4), 0, Math.PI * 2);
      g.fill();
      r(g, s.x - 1, s.y - 3, 2, 2, '#ffffff');
    }
  }

  S.Bosses = { Boss, Octopus, Scarecrow, Insect };
  S.BOSS_WINDUP = WINDUP;
})();
