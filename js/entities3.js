'use strict';
// Level 3 entities: the choice hut, monster truck, junk, player-controlled roller coaster, falling boulders,
// mountain lookout (the map), forest brambles and traps, Pit of Doom carriage and scorpions, spiky star,
// arcade cabinet, big cage, sound system and the exit door.

(function () {
  const S = SYF;
  const r = S.art.rect;
  const E = S.E;
  const HW = S.PLAYER_HW;
  const free = (p) => p.state === 'normal' || p.state === 'knock';
  const prog = (dir, x) => (dir > 0 ? x : S.WORLD_W - x);
  const RASTA = ['#e8283a', '#ffd21f', '#1fa84a'];

  // Draw a character at (x, yFeet) with a given pose.
  function figure(g, ch, x, y, facing, pose, t) {
    S.art.drawPlayer(g, { x, y, facing, pose, animT: t, invulnT: 0, item: null, state: 'normal', char: ch }, t);
  }

  // ======================= FLOOR 1: hut, truck, junk =======================

  // A hut with a table: wrench (right), tomato or pea (wrong: back to the start).
  E.ChoiceHut = class {
    constructor(o) {
      Object.assign(this, o); // x1, x2, G, items [{x, kind}], startX
      this.x = (this.x1 + this.x2) / 2;
      this.layer = 'back';
      this.taken = null;
      this.done = false;
      this.wrongT = 0;
      this.wrongKind = null;
    }
    update(game) {
      const p = game.player, inp = S.input;
      if (this.wrongT > 0) {
        this.wrongT--;
        p.vx = 0;
        if (this.wrongT === 0) {
          this.taken = null;
          game.bounceTo(this.startX, this.G, 'WRONG CHOICE! BACK TO THE START', 'bounce');
          game.resetTrail();
        }
        return;
      }
      if (this.done) return;
      const inside = free(p) && p.onGround && Math.abs(p.y - this.G) < 2 && p.x > this.x1 && p.x < this.x2;
      if (!inside) return;
      if (!p.item) game.showHint('STAND BY ONE AND PRESS X TO TAKE IT', 20);
      if (!inp.hit('action') || p.item) return;
      let best = null;
      for (const it of this.items) if (Math.abs(p.x - it.x) < 14 && (!best || Math.abs(p.x - it.x) < Math.abs(p.x - best.x))) best = it;
      if (!best) return;
      if (best.kind === 'wrench') {
        this.done = true;
        this.taken = 'wrench';
        p.item = 'wrench';
        S.audio.play('pickup');
        game.float('RIGHT CHOICE!', best.x, this.G - 46, '#9cff4a');
        game.spawn(best.x, this.G - 24, 16, { color: '#9cff4a', life: 24, spread: 2.5 });
        game.showHint('NOW FIX THE MONSTER TRUCK WITH IT');
      } else {
        this.taken = best.kind;
        this.wrongKind = best.kind;
        this.wrongT = 60;
        p.vx = 0;
        p.state = 'pull';
        p.stateT = 60;
        S.audio.play('splat');
        game.spawn(p.x + p.facing * 3, p.y - 17, 22, { color: best.kind === 'tomato' ? '#ff3a2a' : '#5ad83a', life: 30, spread: 2.5 });
        game.showHint('WRONG CHOICE!', 60);
      }
    }
    draw(g, game) {
      const { x1, x2, G } = this, t = game.t, w = x2 - x1;
      // back wall, roof and open doorways
      r(g, x1, G - 72, w, 72, '#5a3a24');
      for (let y = G - 70; y < G; y += 8) r(g, x1, y, w, 1, '#3e2614');
      for (let x = x1 + 20; x < x2; x += 40) r(g, x, G - 72, 1, 72, '#3e2614');
      r(g, x1 + 50, G - 58, 24, 18, '#ffd88a');
      r(g, x1 + 50, G - 49, 24, 1, '#5a3a24');
      r(g, x1 + 61, G - 58, 1, 18, '#5a3a24');
      g.fillStyle = '#8a2a1a';
      g.beginPath();
      g.moveTo(x1 - 12, G - 70);
      g.lineTo(this.x, G - 104);
      g.lineTo(x2 + 12, G - 70);
      g.closePath();
      g.fill();
      r(g, x1 - 12, G - 72, w + 24, 3, '#c84a2a');
      r(g, x1, G - 72, 4, 72, '#3e2614');
      r(g, x2 - 4, G - 72, 4, 72, '#3e2614');
      S.art.text(g, 'PICK ONE', this.x, G - 90, { align: 'center', color: '#ffe14f', shadow: '#000' });
      // table
      const ta = Math.min(...this.items.map((i) => i.x)) - 16, tb = Math.max(...this.items.map((i) => i.x)) + 16;
      r(g, ta, G - 16, tb - ta, 4, '#c8873a');
      r(g, ta + 3, G - 12, 3, 12, '#8a5a2a');
      r(g, tb - 6, G - 12, 3, 12, '#8a5a2a');
      for (const it of this.items) {
        if (this.taken === it.kind) continue;
        const y = G - 24 + Math.sin(t * 0.06 + it.x) * 1.5;
        S.art.glow(g, it.x, y, 12, 'rgba(255,225,79,0.35)');
        S.art.drawItem(g, it.kind, it.x, y, t);
      }
      if (this.wrongT > 0) {
        const p = game.player;
        g.fillStyle = this.wrongKind === 'tomato' ? '#ff3a2a' : '#5ad83a';
        g.beginPath();
        g.arc(p.x + p.facing * 2, p.y - 17, 5, 0, Math.PI * 2);
        g.fill();
        if (Math.floor(t / 6) % 2 === 0) S.art.text(g, 'WRONG CHOICE!', p.x, G - 120, { scale: 2, align: 'center', color: '#ff4f4f', shadow: '#000' });
      }
    }
  };

  // Mud you can't cross on foot.
  E.Mud = class {
    constructor(x1, x2, G, respawnX) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.x = this.x1;
      this.G = G;
      this.respawnX = respawnX;
      this.layer = 'front';
      this.rect = { x: this.x1, y: G + 6, w: this.x2 - this.x1, h: 30 };
    }
    update(game) {
      const p = game.player;
      if (free(p) && S.overlap(p.box(), this.rect)) {
        game.spawn(p.x, this.G + 8, 20, { color: '#8a5a2a', vy: -2.5, life: 30, spread: 2, grav: 0.15 });
        game.bounceTo(this.respawnX, this.G, 'TOO WIDE! TAKE THE MONSTER TRUCK', 'splash');
        game.resetTrail();
      }
    }
    draw(g, game) {
      const t = game.t, G = this.G;
      r(g, this.x1, G + 8, this.x2 - this.x1, 24, '#4a2e14');
      for (let x = this.x1; x < this.x2; x += 7) r(g, x, G + 8 + Math.round(Math.sin(t * 0.05 + x * 0.3)), 5, 2, '#6a4422');
      for (let k = 0; k < 5; k++) {
        const bx = this.x1 + ((k * 37 + Math.floor(t / 40) * 13) % (this.x2 - this.x1 - 4));
        if ((t + k * 20) % 80 < 30) r(g, bx, G + 6, 3, 3, '#8a5a2a');
      }
    }
  };

  // A junk car the truck flattens.
  E.JunkCar = class {
    constructor(x, G, hue) {
      this.x = x;
      this.G = G;
      this.hue = hue;
      this.crushed = false;
      this.layer = 'mid';
    }
    update() {}
    crush(game) {
      if (this.crushed) return;
      this.crushed = true;
      S.audio.play('crash');
      game.float('CRUNCH!', this.x, this.G - 30, '#ffb43f');
      game.spawn(this.x, this.G - 6, 18, { color: `hsl(${this.hue},60%,50%)`, life: 30, spread: 2.5, vy: -1.5 });
    }
    draw(g) {
      const x = Math.round(this.x), G = this.G, c = `hsl(${this.hue},55%,42%)`, d = `hsl(${this.hue},55%,28%)`;
      if (this.crushed) {
        r(g, x - 16, G - 4, 32, 4, c);
        r(g, x - 14, G - 5, 28, 1, d);
        return;
      }
      r(g, x - 16, G - 12, 32, 8, c);
      r(g, x - 9, G - 18, 18, 6, d);
      r(g, x - 7, G - 17, 6, 4, '#4a6a80');
      r(g, x + 1, G - 17, 6, 4, '#4a6a80');
      r(g, x - 12, G - 5, 6, 5, '#1a1a22');
      r(g, x + 6, G - 5, 6, 5, '#1a1a22');
      r(g, x - 16, G - 12, 2, 2, '#c8ccd8');
    }
  };

  // A tall pile of junk cars. Only the truck at speed gets through.
  E.JunkWall = class {
    constructor(x1, x2, G) {
      this.x = Math.min(x1, x2);
      this.G = G;
      this.solid = { x: Math.min(x1, x2), y: G - 130, w: Math.abs(x2 - x1), h: 130, look: 'none', active: true };
      this.solids = [this.solid];
      this.layer = 'mid';
      this.bits = [];
    }
    update(game) {
      for (const b of this.bits) {
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.25;
        b.rot += b.vr;
      }
      this.bits = this.bits.filter((b) => b.y < this.G + 30);
      const p = game.player;
      if (this.solid.active && free(p) && p.onGround && Math.abs(p.y - this.G) < 4 && Math.abs(p.x - (this.solid.x + this.solid.w / 2)) < this.solid.w / 2 + 14)
        game.showHint('TOO HIGH! SMASH IT WITH THE TRUCK', 20);
    }
    smash(game, vx) {
      this.solid.active = false;
      S.audio.play('crash');
      S.audio.play('thud');
      game.float('SMASH!', this.solid.x + this.solid.w / 2, this.G - 80, '#ffe14f');
      for (let k = 0; k < 7; k++)
        this.bits.push({ x: this.solid.x + this.solid.w / 2, y: this.G - 20 - k * 18, vx: Math.sign(vx) * S.rand(1, 4), vy: S.rand(-5, -1), rot: 0, vr: S.rand(-0.2, 0.2), hue: (k * 70) % 360 });
    }
    draw(g) {
      const s = this.solid;
      if (s.active) {
        for (let k = 0; k < 7; k++) {
          const y = this.G - 18 - k * 18, off = (k % 2 ? 3 : -3);
          const c = `hsl(${(k * 70) % 360},50%,40%)`;
          r(g, s.x - 4 + off, y, s.w + 8, 16, c);
          r(g, s.x + 2 + off, y + 3, 10, 5, '#4a6a80');
          r(g, s.x - 4 + off, y + 14, s.w + 8, 2, '#1a1a22');
        }
        S.art.text(g, 'JUNK', s.x + s.w / 2, this.G - 140, { align: 'center', color: '#ffb43f', shadow: '#000' });
      }
      for (const b of this.bits) {
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.rot);
        r(g, -10, -6, 20, 12, `hsl(${b.hue},50%,40%)`);
        g.restore();
      }
    }
  };

  // The monster truck: fix the wheel with the wrench, then drive it down the slide.
  E.MonsterTruck = class {
    constructor(o) {
      this.x = o.x;
      this.homeX = o.x;
      this.y = o.G;
      this.G0 = o.G;
      this.dir = o.dir;
      this.face = o.dir;
      this.wheelX = o.wheelX;
      this.ramp = o.ramp; // the launch ramp segment
      this.mud = o.mud; // { x1, x2 }
      this.cars = o.cars || [];
      this.wall = o.wall;
      this.fixed = false;
      this.fixT = 0;
      this.state = 'parked'; // parked, fixing, driving, sunk, sliding, landed
      this.vx = 0;
      this.vy = 0;
      this.onGround = true;
      this.ang = -0.12 * o.dir; // sags on the missing wheel
      this.dist = 0;
      this.layer = 'mid';
      this.drawsRider = true;
      this.seatsFriends = true;
      this.camY = null;
      this.sunkT = 0;
      this.slideT = 0;
    }
    rearAxleX() {
      return this.x - 18 * this.face;
    }
    near(p) {
      return Math.abs(p.x - this.x) < 52 && Math.abs(p.y - this.y) < 4;
    }
    // X with the wrench next to the truck.
    onUse(game, p) {
      if (this.state !== 'parked' || this.fixed || p.item !== 'wrench' || !this.near(p) || !p.onGround) return false;
      this.state = 'fixing';
      this.fixT = 0;
      p.state = 'pull';
      p.stateT = 50;
      p.vx = 0;
      p.facing = Math.sign(this.x - p.x) || 1;
      return true;
    }
    update(game) {
      const p = game.player;
      if (this.state === 'fixing') {
        this.fixT++;
        if (this.fixT % 12 === 0) S.audio.play('ratchet');
        this.ang = S.lerp(-0.12 * this.dir, 0, Math.min(1, this.fixT / 48));
        if (this.fixT >= 48) {
          this.fixed = true;
          this.state = 'parked';
          this.ang = 0;
          game.float('FIXED!', this.x, this.y - 60, '#9cff4a');
          game.dropItem();
          game.showHint('JUMP IN THE TRUCK!');
        }
        return;
      }
      if (this.state !== 'parked') return;
      if (!this.fixed) {
        if (free(p) && this.near(p))
          game.showHint(p.item === 'wrench' ? 'PRESS X TO BOLT THE WHEEL ON' : 'THE TRUCK NEEDS A WHEEL. FIND A WRENCH!', 20);
        return;
      }
      if (free(p) && S.overlap(p.box(), { x: this.x - 26, y: this.y - 46, w: 52, h: 46 })) {
        this.state = 'driving';
        p.state = 'ride';
        p.vehicle = this;
        p.drawing = false;
        S.audio.play('engine');
        game.showHint(S.say('{ } TO DRIVE, JUMP TO HOP. FULL SPEED AT THE RAMP!', 'PAD { } TO DRIVE, JUMP TO HOP. FULL SPEED AT THE RAMP!'), 200);
      }
    }
    carry(game, p) {
      const w = game.world, inp = S.input;
      if (this.state === 'driving') this.drive(game, w, inp);
      else if (this.state === 'sunk') {
        this.y = Math.min(this.y + 0.3, this.G0 + 26);
        if (++this.sunkT > 50) {
          this.x = this.homeX;
          this.y = this.G0;
          this.vx = this.vy = 0;
          this.onGround = true;
          this.ang = 0;
          this.face = this.dir;
          this.state = 'driving';
          game.showHint('STUCK IN THE MUD! GO FULL SPEED UP THE RAMP', 180);
        }
      } else if (this.state === 'sliding') this.slideStep(game, p);
      p.x = this.x;
      p.y = this.y - 14;
      p.facing = this.face;
      p.onGround = true;
    }
    drive(game, w, inp) {
      const lr = (inp.held('right') ? 1 : 0) - (inp.held('left') ? 1 : 0);
      if (lr) this.face = lr;
      const wasOnRamp = this.onGround && this.ramp && this.x >= this.ramp.x1 - 2 && this.x <= this.ramp.x2 + 2;
      this.vx = S.approach(this.vx, lr * 3.8, lr ? (this.onGround ? 0.07 : 0.02) : 0.05);
      let nx = this.x + this.vx;
      // the junk pile
      const s = this.wall && this.wall.solid;
      if (s && s.active && this.y > s.y) {
        const front = nx + Math.sign(this.vx || this.face) * 26;
        if (front > s.x && front < s.x + s.w) {
          if (Math.abs(this.vx) >= 2.2) {
            this.wall.smash(game, this.vx);
            this.vx *= 0.6;
          } else {
            nx = this.x;
            this.vx = 0;
            game.showHint('FASTER! SMASH THROUGH THE JUNK!', 60);
          }
        }
      }
      this.x = S.clamp(nx, 30, S.WORLD_W - 30);
      this.dist += this.vx * this.face;
      if (lr && game.t % 14 === 0) S.audio.play('engine');
      // ground and air
      if (this.onGround) {
        const gy = S.T.groundNear(w, this.x, this.y);
        if (gy !== null) this.y = gy;
        else {
          this.onGround = false;
          if (wasOnRamp && Math.abs(this.vx) >= 3) {
            this.vy = -4.6;
            S.audio.play('jump2');
            game.float('LAUNCH!', this.x, this.y - 50, '#ffe14f');
          } else this.vy = 0;
        }
      }
      if (this.onGround && inp.hit('jump')) {
        this.vy = -4.2;
        this.onGround = false;
        S.audio.play('jump');
      }
      if (!this.onGround) {
        this.vy = Math.min(this.vy + 0.28, 8);
        const py = this.y;
        this.y += this.vy;
        if (this.vy > 0) {
          const land = S.T.landing(w, this.x, py, this.y);
          if (land !== null) {
            this.y = land;
            if (this.vy > 3) {
              S.audio.play('thud');
              game.spawn(this.x, this.y - 2, 10, { color: '#c8b8a0', vy: -1, life: 20, spread: 2 });
            }
            this.vy = 0;
            this.onGround = true;
          }
        }
      }
      // tilt with the ground
      let target = 0;
      if (this.onGround) {
        const a = S.T.groundNear(w, this.x - 16, this.y), b = S.T.groundNear(w, this.x + 16, this.y);
        if (a !== null && b !== null) target = Math.atan2(b - a, 32);
      } else target = S.clamp(this.vy * 0.04, -0.3, 0.3) * this.face;
      this.ang = S.approach(this.ang, target, 0.04);
      // junk cars
      for (const c of this.cars) if (!c.crushed && Math.abs(c.x - this.x) < 28 && this.y >= this.G0 - 4) c.crush(game);
      // stuck in the mud
      if (this.mud && this.y > this.G0 + 8 && this.x > this.mud.x1 && this.x < this.mud.x2) {
        this.state = 'sunk';
        this.sunkT = 0;
        this.vx = 0;
        S.audio.play('splash');
        game.spawn(this.x, this.G0 + 8, 24, { color: '#8a5a2a', vy: -2.5, life: 30, spread: 2.5, grav: 0.15 });
      }
      // the truck slide down to the next floor
      if (prog(this.dir, this.x) >= 2200 && this.onGround) {
        this.slide = game.world.entities.find((e) => e instanceof E.Slide && e.from === 0);
        if (this.slide) {
          this.state = 'sliding';
          this.slideT = 0;
          S.audio.play('slide');
        }
      }
    }
    slideStep(game, p) {
      const sl = this.slide;
      this.slideT = Math.min(1, this.slideT + 1 / 90);
      const a = S.bezier(sl.curve, this.slideT), b = S.bezier(sl.curve, Math.min(1, this.slideT + 0.01));
      this.x = a.x;
      this.y = a.y;
      if (Math.abs(b.x - a.x) > 0.01) this.face = Math.sign(b.x - a.x);
      this.ang = S.clamp(Math.atan2(b.y - a.y, Math.abs(b.x - a.x) + 0.001), -1.2, 1.2) * this.face;
      this.camY = this.y - 150;
      if (game.t % 2 === 0) game.spawn(this.x, this.y, 1, { color: '#ffe14f', life: 12, spread: 1 });
      if (this.slideT >= 1) {
        // parked at the bottom; you hop out and the coaster powers up
        this.state = 'landed';
        this.camY = null;
        this.ang = 0;
        this.face = sl.exitDir;
        game.reachFloor(sl.to);
        S.audio.play('thud');
        p.state = 'normal';
        p.vehicle = null;
        p.x = this.x + sl.exitDir * 40;
        p.y = this.y;
        p.vx = sl.exitDir * 1.8;
        p.vy = -3;
        p.onGround = false;
        p.facing = sl.exitDir;
        game.resetTrail();
        const coaster = game.world.entities.find((e) => e instanceof E.ThrottleCoaster);
        if (coaster) coaster.powerUp(game);
      }
    }
    drawWheel(g, x, y, spin) {
      g.fillStyle = '#16161e';
      g.beginPath();
      g.arc(x, y, 10, 0, Math.PI * 2);
      g.fill();
      for (let k = 0; k < 8; k++) {
        const a = spin + (k * Math.PI) / 4;
        r(g, Math.round(x + Math.cos(a) * 9) - 1, Math.round(y + Math.sin(a) * 9) - 1, 3, 3, '#3a3a48');
      }
      g.fillStyle = '#c8ccd8';
      g.beginPath();
      g.arc(x, y, 4, 0, Math.PI * 2);
      g.fill();
      r(g, Math.round(x) - 1, Math.round(y) - 1, 2, 2, '#5a6478');
    }
    draw(g, game) {
      const t = game.t, p = game.player, riding = p.vehicle === this;
      // the spare wheel leaning against the truck, then moving onto the axle
      if (!this.fixed) {
        const k = this.state === 'fixing' ? Math.min(1, this.fixT / 30) : 0;
        const wx = S.lerp(this.wheelX, this.rearAxleX(), k), wy = S.lerp(this.G0 - 10, this.G0 - 10, k);
        this.drawWheel(g, wx, wy, k * 6);
      }
      g.save();
      g.translate(Math.round(this.x), Math.round(this.y));
      g.rotate(this.ang);
      g.scale(this.face, 1);
      const spin = this.dist / 10;
      if (this.fixed) this.drawWheel(g, -18, -10, spin);
      this.drawWheel(g, 18, -10, spin);
      r(g, -22, -22, 4, 10, '#c8ccd8');
      r(g, 18, -22, 4, 10, '#c8ccd8');
      r(g, -27, -26, 54, 6, '#2a2a34');
      // friends ride in the back
      if (riding || this.state === 'sliding') game.friends.forEach((c, k) => figure(g, c, -20 + k * 9, -28, 1, 'idle', t + k * 7));
      r(g, -29, -36, 31, 11, '#ff3a5a');
      r(g, -29, -36, 31, 2, '#ff8a9a');
      r(g, -25, -31, 8, 2, '#ffb43f');
      r(g, -15, -30, 9, 2, '#ffe14f');
      r(g, 2, -48, 22, 23, '#ff3a5a');
      r(g, 2, -48, 22, 2, '#ff8a9a');
      r(g, 6, -45, 14, 10, '#9ae8ff');
      if (riding || this.state === 'sliding') S.art.drawFace(g, p.char, 14, -42);
      r(g, 24, -36, 6, 11, '#ff3a5a');
      r(g, 28, -34, 3, 3, '#ffe14f');
      r(g, 2, -25, 28, 2, '#1a1a22');
      g.restore();
      if (riding && this.state === 'driving' && Math.abs(this.vx) > 1 && this.onGround && t % 3 === 0)
        game.spawn(this.x - this.face * 26, this.y - 3, 1, { color: '#c8b8a0', vx: -this.face, life: 14, spread: 0.6 });
    }
  };

  // ======================= FLOOR 2: roller coaster, mountain =======================

  // A roller coaster you drive: hold forward to speed up, back to brake.
  // Too fast over the hill or into the loop, or too slow at the top of the loop, and you fly off.
  E.ThrottleCoaster = class {
    constructor(pts, G, dir, o) {
      this.pts = pts;
      this.G = G;
      this.dir = dir;
      this.len = [0];
      for (let k = 1; k < pts.length; k++) this.len.push(this.len[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
      this.total = this.len[this.len.length - 1];
      this.crest = { s: this.len[o.crest], max: o.crestMax };
      this.loop = { sIn: this.len[o.loopIn], sTop: this.len[o.loopTop], sOut: this.len[o.loopOut], min: o.loopMin, max: o.loopMax, topMin: o.topMin };
      this.s = 0;
      this.v = 0;
      this.state = 'waiting'; // waiting, running, crash, done
      this.holdT = 0;
      this.crashT = 0;
      this.off = { x: 0, y: 0, vx: 0, vy: 0, spin: 0 };
      this.powerT = 0;
      this.clackD = 0;
      this.layer = 'mid';
      this.drawsRider = true;
      this.seatsFriends = true;
      this.x = pts[0].x;
      this.tries = 0;
    }
    at(s) {
      s = S.clamp(s, 0, this.total);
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
    powerUp(game) {
      this.powerT = 120;
      game.float('POWER ON!', this.pts[0].x, this.pts[0].y - 60, '#ffe14f');
      game.showHint('THE TRUCK SWITCHED ON THE ROLLER COASTER!', 150);
    }
    inLoop() {
      return this.s > this.loop.sIn && this.s < this.loop.sOut;
    }
    // Speed band for the next part of the ride, for the gauge.
    gauge() {
      if (this.state !== 'running' && this.state !== 'crash') return null;
      if (this.s < this.crest.s) return { v: this.v, min: 0.3, max: this.crest.max, label: 'HILL' };
      if (this.s < this.loop.sIn) return { v: this.v, min: this.loop.min, max: this.loop.max, label: 'LOOP' };
      return { v: this.v, min: 0.3, max: 8, label: 'RIDE' };
    }
    update(game) {
      if (this.powerT > 0) this.powerT--;
      const p = game.player;
      if (this.state !== 'waiting' || !free(p)) return;
      const c = this.at(0);
      if (S.overlap(p.box(), { x: c.x - 16, y: c.y - 20, w: 32, h: 20 })) {
        this.state = 'running';
        this.holdT = 20;
        p.state = 'ride';
        p.vehicle = this;
        p.drawing = false;
        S.audio.play('start');
        const f = this.dir > 0 ? '}' : '{', b = this.dir > 0 ? '{' : '}';
        game.showHint(`HOLD ${f} TO SPEED UP, ${b} TO BRAKE. KEEP THE SPEED IN THE GREEN`, 240);
      }
    }
    crash(game, msg, fell) {
      const c = this.at(this.s);
      this.state = 'crash';
      this.crashT = 80;
      const sp = Math.max(1.5, this.v);
      this.off = { x: 0, y: 0, vx: Math.cos(c.ang) * sp, vy: fell ? 0.5 : Math.sin(c.ang) * sp - 2, spin: 0 };
      this.tries++;
      S.audio.play('crash');
      game.showHint(msg, 160);
    }
    carry(game, p) {
      const inp = S.input;
      if (this.state === 'running') {
        const prevS = this.s;
        const c = this.at(this.s), c2 = this.at(this.s + 1);
        let a = 0.1 * (c2.y - c.y); // gravity along the track
        const fwd = inp.held(this.dir > 0 ? 'right' : 'left'), bk = inp.held(this.dir > 0 ? 'left' : 'right');
        if (this.holdT > 0) this.holdT--;
        else if (!this.inLoop()) {
          if (fwd) a += 0.08;
          if (bk) a -= 0.12;
        }
        this.v += a;
        if (!this.inLoop()) this.v *= 0.999;
        const left = this.total - this.s;
        if (left < 90) this.v = Math.min(this.v, Math.max(0.6, left / 25));
        if (this.s <= 0 && this.v < 0) this.v = 0;
        this.s = S.clamp(this.s + this.v, 0, this.total);
        this.clackD += Math.abs(this.v);
        if (this.clackD > 14) {
          this.clackD = 0;
          S.audio.play('clack');
        }
        const crossed = (s) => prevS < s && this.s >= s;
        if (crossed(this.crest.s) && this.v > this.crest.max) this.crash(game, 'TOO FAST OVER THE HILL! TRY AGAIN', false);
        else if (crossed(this.loop.sIn) && this.v > this.loop.max) this.crash(game, 'TOO FAST! YOU SPUN OFF THE LOOP. TRY AGAIN', false);
        else if (crossed(this.loop.sTop) && this.v < this.loop.topMin) this.crash(game, 'TOO SLOW! YOU FELL OFF THE LOOP. TRY AGAIN', true);
        else if (this.inLoop() && this.v < 0.2) this.crash(game, 'TOO SLOW! YOU FELL OFF THE LOOP. TRY AGAIN', true);
        else if (this.s >= this.total) {
          this.state = 'done';
          S.audio.play('win');
          game.float('WHEE!', this.at(this.total).x, this.at(this.total).y - 40, '#ffe14f');
          // hop out onto the platform
          const end = this.at(this.total);
          p.state = 'normal';
          p.vehicle = null;
          p.x = end.x + this.dir * 24;
          p.y = end.y;
          p.vy = -4;
          p.vx = this.dir * 1.8;
          p.onGround = false;
          p.facing = this.dir;
          game.resetTrail();
          game.showHint('NOW CLIMB THE MOUNTAIN!');
          return;
        }
      } else if (this.state === 'crash') {
        const o = this.off;
        o.x += o.vx;
        o.y += o.vy;
        o.vy += 0.25;
        o.spin += 0.22 * (o.vx >= 0 ? 1 : -1);
        if (--this.crashT <= 0) {
          this.state = 'running';
          this.s = 0;
          this.v = 0;
          this.holdT = 30;
          this.off = { x: 0, y: 0, vx: 0, vy: 0, spin: 0 };
          game.showHint('BACK TO THE START. KEEP THE SPEED IN THE GREEN', 160);
        }
      }
      const c = this.at(this.s);
      p.x = c.x + this.off.x;
      p.y = c.y + this.off.y;
      p.facing = this.dir;
    }
    drawCar(g, c, rider, t, lead, spin) {
      g.save();
      g.translate(c.x, c.y);
      g.rotate(c.ang + spin);
      if (this.dir < 0) g.scale(1, -1);
      if (rider) figure(g, rider, -2, -4, 1, 'idle', t);
      r(g, -13, -11, 26, 9, lead ? '#ffb43f' : '#4fd8ff');
      r(g, -13, -11, 26, 2, '#ffffff');
      r(g, -13, -4, 26, 2, '#2a1040');
      if (lead) r(g, 11, -14, 3, 5, '#ff4fd8');
      r(g, -10, -2, 4, 4, '#1a1030');
      r(g, 6, -2, 4, 4, '#1a1030');
      g.restore();
    }
    draw(g, game) {
      const t = game.t, pts = this.pts;
      for (let k = 0; k < pts.length; k += 12) {
        const q = pts[k];
        if (q.y < this.G - 2 && q.y > this.G - 70) r(g, Math.round(q.x) - 1, Math.round(q.y) + 2, 2, this.G - q.y - 2, '#5a4a6a');
      }
      g.save();
      g.strokeStyle = '#c8ccd8';
      g.lineWidth = 2;
      g.beginPath();
      pts.forEach((q, k) => (k ? g.lineTo(q.x, q.y + 1) : g.moveTo(q.x, q.y + 1)));
      g.stroke();
      g.restore();
      for (let k = 0; k < pts.length; k += 4) r(g, Math.round(pts[k].x) - 1, Math.round(pts[k].y), 3, 3, '#7a5a3a');
      // station, with lights that flash when the power comes on
      const st = pts[0];
      r(g, st.x - 24, st.y - 46, 48, 4, '#ffb43f');
      r(g, st.x - 22, st.y - 42, 2, 42, '#c8ccd8');
      r(g, st.x + 20, st.y - 42, 2, 42, '#c8ccd8');
      for (let k = 0; k < 6; k++) {
        const on = this.powerT > 0 ? (Math.floor(t / 5) + k) % 2 === 0 : true;
        r(g, st.x - 20 + k * 8, st.y - 49, 3, 3, on ? ['#ff4fd8', '#ffe14f', '#4fd8ff'][k % 3] : '#3a3048');
      }
      // the train: you in front, friends behind
      const p = game.player, riding = p.vehicle === this;
      const crew = riding ? [p.char, ...game.friends] : [];
      const cars = Math.max(1, crew.length);
      const o = this.off;
      for (let k = cars - 1; k >= 0; k--) {
        const c = this.at(this.s - k * 26);
        this.drawCar(g, { x: c.x + o.x, y: c.y + o.y, ang: c.ang }, crew[k], t + k * 5, k === 0, o.spin);
      }
      if (this.state === 'waiting' && Math.floor(t / 20) % 2 === 0) S.art.text(g, 'JUMP IN!', st.x, st.y - 62, { align: 'center', color: '#ffe14f', shadow: '#000' });
    }
  };

  // Boulders that tumble down onto a ledge and roll off down the mountain.
  E.Rockfall = class {
    constructor(o) {
      Object.assign(this, o); // x (spawn), y (spawn), dir (roll direction, world), G, period, offset
      this.rocks = [];
      this.t = this.offset || 0;
      this.layer = 'mid';
    }
    update(game) {
      const w = game.world, p = game.player;
      this.t++;
      if (this.t % this.period === 0) this.rocks.push({ x: this.x, y: this.y, vx: 0, vy: 0, rot: 0, onG: false, dead: false });
      for (const b of this.rocks) {
        if (!b.onG) {
          b.vy = Math.min(b.vy + 0.3, 7);
          const py = b.y;
          b.y += b.vy;
          const land = S.T.landing(w, b.x, py, b.y);
          if (land !== null) {
            b.y = land;
            b.vy = 0;
            b.onG = true;
            if (Math.abs(p.y - b.y) < 200) S.audio.play('land');
          }
        } else {
          b.vx = S.approach(b.vx, this.dir * 1.7, 0.1);
          b.x += b.vx;
          const gy = S.T.groundNear(w, b.x, b.y);
          if (gy === null) b.onG = false;
          else b.y = gy;
        }
        b.rot += b.vx / 8;
        const past = this.stopX != null && (this.dir < 0 ? b.x < this.stopX : b.x > this.stopX);
        if ((b.onG && b.y >= this.G - 0.5) || past) {
          b.dead = true;
          game.spawn(b.x, b.y - 6, 10, { color: '#8a7a6a', life: 22, spread: 2 });
        }
        if ((free(p) || p.state === 'climb') && p.invulnT === 0 && S.circleRect(b.x, b.y - 8, 8, p.box())) game.playerHit(this.dir);
      }
      this.rocks = this.rocks.filter((b) => !b.dead && b.y < this.G + 50);
    }
    draw(g) {
      for (const b of this.rocks) {
        g.save();
        g.translate(b.x, b.y - 8);
        g.rotate(b.rot);
        g.fillStyle = '#7a6a5a';
        g.beginPath();
        g.arc(0, 0, 8, 0, Math.PI * 2);
        g.fill();
        r(g, -4, -5, 4, 3, '#a8988a');
        r(g, 2, 2, 3, 2, '#5a4a3a');
        g.restore();
      }
    }
  };

  // The mountain's rock body behind the climbable shapes, and its snowy top.
  E.MountainBack = class {
    constructor(poly, G) {
      this.poly = poly;
      this.G = G;
      this.x = poly[Math.floor(poly.length / 2)].x;
      this.layer = 'back';
    }
    update() {}
    draw(g) {
      g.fillStyle = '#3a3448';
      g.beginPath();
      this.poly.forEach((q, k) => (k ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
      g.closePath();
      g.fill();
      g.strokeStyle = '#d8e8ff';
      g.lineWidth = 3;
      g.beginPath();
      this.poly.forEach((q, k) => (k ? g.lineTo(q.x, q.y + 1) : g.moveTo(q.x, q.y + 1)));
      g.stroke();
      for (let k = 0; k < 30; k++) {
        const q = this.poly[k % this.poly.length];
        r(g, q.x + ((k * 37) % 50) - 25, Math.min(this.G - 6, q.y + 20 + ((k * 53) % 60)), 6, 3, '#4a4458');
      }
    }
  };

  // The lookout at the summit: a telescope and the forest map.
  E.Lookout = class {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.taken = false;
      this.layer = 'mid';
    }
    update(game) {
      if (this.taken) return;
      const p = game.player;
      if (p.state !== 'dead' && S.overlap(p.box(), { x: this.x - 14, y: this.y - 40, w: 28, h: 40 })) {
        this.taken = true;
        game.hasMap = true;
        S.audio.play('unlock');
        game.float('MAP!', this.x, this.y - 40, '#ffe14f');
        game.spawn(this.x, this.y - 20, 18, { color: '#ffe14f', life: 26, spread: 2.5 });
        game.showHint('FROM UP HERE YOU CAN SEE THE WAY THROUGH THE FOREST!', 220);
      }
    }
    draw(g, game) {
      const x = this.x, y = this.y, t = game.t;
      // flag
      r(g, x - 20, y - 46, 2, 46, '#c8ccd8');
      for (let k = 0; k < 3; k++) r(g, x - 18, y - 46 + k * 4, 14 + Math.round(Math.sin(t * 0.1 + k) * 2), 4, RASTA[k]);
      // telescope on a tripod
      r(g, x + 10, y - 14, 1, 14, '#8a5a2a');
      r(g, x + 6, y - 6, 1, 6, '#8a5a2a');
      r(g, x + 14, y - 6, 1, 6, '#8a5a2a');
      g.save();
      g.translate(x + 10, y - 16);
      g.rotate(-0.35);
      r(g, -6, -2, 14, 4, '#c8ccd8');
      r(g, 8, -3, 3, 6, '#5a6478');
      g.restore();
      if (!this.taken) {
        const my = y - 18 + Math.sin(t * 0.07) * 2;
        S.art.glow(g, x, my, 16, 'rgba(255,225,79,0.6)');
        S.art.drawItem(g, 'map', x, my, t);
      }
    }
  };

  // ======================= FLOOR 3: the trap forest =======================

  // A wall of brambles; the map shows the way through.
  E.Brambles = class {
    constructor(xa, xb, G, top, dir) {
      this.x = Math.min(xa, xb);
      this.w = Math.abs(xb - xa);
      this.G = G;
      this.top = top;
      this.dir = dir;
      this.open = false;
      this.openT = 0;
      this.solid = { x: this.x, y: top, w: this.w, h: G - top, look: 'none', active: true };
      this.solids = [this.solid];
      this.layer = 'mid';
    }
    update(game) {
      const p = game.player;
      if (this.open) {
        this.openT++;
        return;
      }
      if (!free(p) || Math.abs(p.y - this.G) > 60 || Math.abs(p.x - (this.x + this.w / 2)) > this.w / 2 + 40) return;
      if (game.hasMap) {
        this.open = true;
        this.solid.active = false;
        game.mapShowT = 160;
        S.audio.play('unlock');
        game.showHint('THE MAP SHOWS THE TRAPS: JUMP THE TRIP WIRES!', 200);
      } else game.showHint("TOO THICK! YOU NEED THE MAP FROM THE MOUNTAIN", 30);
    }
    draw(g, game) {
      const shrink = this.open ? Math.min(1, this.openT / 40) : 0;
      const t = game.t;
      for (let k = 0; k < 18; k++) {
        const side = k % 2 ? 1 : -1;
        const bx = this.x + this.w / 2 + ((k * 13) % this.w) - this.w / 2 + side * shrink * 40;
        const by = this.G - 10 - ((k * 29) % (this.G - this.top - 30));
        const rad = 12 + (k % 3) * 4;
        g.globalAlpha = 1 - shrink * 0.6;
        g.fillStyle = k % 3 ? '#1e4a1a' : '#2a6a22';
        g.beginPath();
        g.arc(bx, by, rad * (1 - shrink * 0.5), 0, Math.PI * 2);
        g.fill();
        if (!this.open && (k + Math.floor(t / 30)) % 4 === 0) r(g, bx - 2, by - 2, 3, 3, '#ff4f4f');
      }
      g.globalAlpha = 1;
    }
  };

  // Tree trunks and leaves along the forest path.
  E.ForestDecor = class {
    constructor(x1, x2, G, top) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.x = (this.x1 + this.x2) / 2;
      this.G = G;
      this.top = top;
      this.layer = 'back';
    }
    update() {}
    draw(g, game) {
      const cx = game.cam.x;
      for (let x = Math.floor(this.x1 / 46) * 46; x < this.x2; x += 46) {
        if (x < cx - 60 || x > cx + 540) continue;
        const w = 10 + Math.floor(S.hash(x) * 8);
        r(g, x, this.top, w, this.G - this.top, '#2a1a10');
        r(g, x + 2, this.top, 2, this.G - this.top, '#3e2a1a');
        g.fillStyle = S.hash(x + 1) > 0.5 ? '#0e2a12' : '#143a18';
        g.beginPath();
        g.arc(x + w / 2, this.top + 30 + S.hash(x + 2) * 30, 34, 0, Math.PI * 2);
        g.fill();
      }
    }
  };

  // The forest: getting caught sends you back to its start.
  E.Forest = class {
    constructor(startX, G) {
      this.startX = startX;
      this.G = G;
      this.wires = [];
      this.launchers = [];
      this.layer = 'none';
      this.x = startX;
    }
    update() {}
    draw() {}
    caught(game) {
      game.bounceTo(this.startX, this.G, 'GOT YOU! BACK TO THE FOREST START', 'hurt');
      game.resetTrail();
      for (const w of this.wires) w.reset();
      for (const l of this.launchers) l.arrows = [];
    }
  };

  // A trip wire at ankle height: touch it and an arrow flies at you.
  E.TripWire = class {
    constructor(x, G, dir, forest) {
      this.x = x;
      this.G = G;
      this.dir = dir;
      this.forest = forest;
      this.state = 'set';
      this.arrow = null;
      this.layer = 'mid';
    }
    reset() {
      this.state = 'set';
      this.arrow = null;
    }
    update(game) {
      const p = game.player;
      if (this.state === 'set') {
        if (free(p) && p.y > this.G - 4 && p.y < this.G + 10 && Math.abs(p.x - this.x) < HW + 1) {
          this.state = 'fired';
          S.audio.play('twang');
          this.arrow = { x: p.x + this.dir * 90, y: p.y - 12, vx: -this.dir * 6, life: 40 };
        }
        return;
      }
      const a = this.arrow;
      if (!a) return;
      a.x += a.vx;
      a.y = S.approach(a.y, p.y - 12, 2);
      if (--a.life <= 0) this.arrow = null;
      else if (free(p) && S.pointIn(a.x, a.y, p.box())) {
        this.arrow = null;
        this.forest.caught(game);
      }
    }
    draw(g, game) {
      const x = this.x, G = this.G, t = game.t;
      r(g, x - 16, G - 6, 2, 6, '#5a3a20');
      r(g, x + 14, G - 6, 2, 6, '#5a3a20');
      if (this.state === 'set') {
        const glow = game.hasMap && Math.floor(t / 15) % 2 === 0;
        r(g, x - 14, G - 4, 28, 1, glow ? '#ff4f4f' : '#8a8070');
        if (glow) r(g, x - 1, G - 9, 2, 3, '#ff4f4f');
      } else r(g, x - 14, G - 2, 28, 1, '#6a6050');
      if (this.arrow) S.art.drawArrow(g, this.arrow.x, this.arrow.y, this.arrow.vx > 0 ? 0 : Math.PI, false);
    }
  };

  // A tree that fires bursts of arrows back along the path.
  E.ArrowLauncher = class {
    constructor(o) {
      Object.assign(this, o); // xNear, xFar (world), G, height 'low' | 'high', period, offset, forest
      this.arrows = [];
      this.t = this.offset;
      this.x = this.xFar;
      this.layer = 'mid';
      this.ay = this.height === 'low' ? this.G - 5 : this.G - 16;
      this.vx = Math.sign(this.xNear - this.xFar) * 3.5;
    }
    update(game) {
      this.t++;
      const c = this.t % this.period;
      if (c === 0 || c === 14 || c === 28) {
        this.arrows.push({ x: this.xFar, y: this.ay });
        const p = game.player;
        if (Math.abs(p.x - this.xFar) < 300 && Math.abs(p.y - this.G) < 100) S.audio.play('arrow');
      }
      for (const a of this.arrows) a.x += this.vx;
      this.arrows = this.arrows.filter((a) => (this.vx < 0 ? a.x > this.xNear : a.x < this.xNear));
      const p = game.player;
      if (!free(p)) return;
      const box = p.box();
      for (const a of this.arrows) {
        if (S.pointIn(a.x, a.y, box) || S.pointIn(a.x - Math.sign(this.vx) * 8, a.y, box)) {
          this.forest.caught(game);
          return;
        }
      }
    }
    draw(g, game) {
      const { xFar, xNear, G } = this;
      // the archer tree and its arrow slit
      r(g, xFar - 8, G - 120, 16, 120, '#3a2414');
      r(g, xFar - 6, G - 120, 3, 120, '#4e3420');
      r(g, xFar - 5, this.ay - 2, 10, 4, '#0a0604');
      if (this.t % this.period > this.period - 30 && Math.floor(game.t / 4) % 2) r(g, xFar - 5, this.ay - 2, 10, 4, '#ff4f4f');
      r(g, xNear - 6, G - 14, 12, 14, '#3a2414');
      if (game.hasMap) r(g, Math.min(xFar, xNear), G - 1, Math.abs(xFar - xNear), 1, 'rgba(255,79,79,0.35)');
      for (const a of this.arrows) S.art.drawArrow(g, a.x, a.y, this.vx > 0 ? 0 : Math.PI, false);
    }
  };

  // ======================= FLOOR 4: Pit of Doom, the lake =======================

  E.BigSign = class {
    constructor(x, G, lines) {
      this.x = x;
      this.G = G;
      this.lines = lines;
      this.layer = 'back';
    }
    update() {}
    draw(g, game) {
      const x = this.x, G = this.G, t = game.t;
      r(g, x - 34, G - 40, 4, 40, '#5a3a20');
      r(g, x + 30, G - 40, 4, 40, '#5a3a20');
      r(g, x - 46, G - 82, 92, 46, '#6a4424');
      r(g, x - 46, G - 82, 92, 3, '#8a5a2a');
      // skull
      r(g, x - 6, G - 78, 12, 9, '#f0e8d8');
      r(g, x - 4, G - 69, 8, 3, '#f0e8d8');
      r(g, x - 4, G - 75, 3, 3, '#1a0a0a');
      r(g, x + 1, G - 75, 3, 3, '#1a0a0a');
      this.lines.forEach((l, k) =>
        S.art.text(g, l, x, G - 62 + k * 12, { scale: k === 0 ? 1 : 1, align: 'center', color: Math.floor(t / 20) % 2 ? '#ff4f4f' : '#ffb43f', shadow: '#000' }));
    }
  };

  // A big scorpion at the bottom of the pit. Its tail strikes up to the cable after a wind-up.
  E.Scorpion = class {
    constructor(x, G, range, period, offset) {
      this.home = x;
      this.x = x;
      this.G = G;
      this.range = range;
      this.period = period;
      this.t = offset;
      this.face = 1;
      this.layer = 'back';
    }
    phase() {
      const c = this.t % this.period;
      if (c < this.period - 75) return 'crawl';
      if (c < this.period - 25) return 'windup';
      return 'strike';
    }
    striking() {
      return this.phase() === 'strike';
    }
    strikeRect() {
      return { x: this.x - 10, y: this.G - 140, w: 20, h: 140 };
    }
    update(game) {
      this.t++;
      if (this.phase() === 'crawl') {
        const nx = this.home + Math.sin(this.t * 0.025) * this.range;
        if (Math.abs(nx - this.x) > 0.01) this.face = Math.sign(nx - this.x);
        this.x = nx;
      }
      const c = this.t % this.period;
      const p = game.player;
      if (Math.abs(p.x - this.x) < 260 && Math.abs(p.y - this.G) < 160) {
        if (c === this.period - 75) S.audio.play('hiss');
        if (c === this.period - 25) S.audio.play('chomp');
      }
    }
    draw(g, game) {
      const t = game.t, x = Math.round(this.x), G = this.G, ph = this.phase();
      const c = this.t % this.period;
      // warning glow up at the cable during the wind-up
      if (ph === 'windup' && Math.floor(t / 5) % 2 === 0) {
        g.fillStyle = 'rgba(255,60,60,0.18)';
        g.fillRect(x - 12, G - 140, 24, 120);
      }
      g.save();
      g.translate(x, G);
      g.scale(this.face, 1);
      const leg = Math.floor(t / 6) % 2;
      for (let k = 0; k < 4; k++) {
        r(g, -14 + k * 7, -4 + (k % 2 === leg ? 0 : -1), 2, 4, '#3a0a0a');
      }
      r(g, -18, -14, 30, 10, '#7a1a1a');
      r(g, -18, -14, 30, 2, '#a83a2a');
      for (let k = 0; k < 4; k++) r(g, -16 + k * 7, -12, 1, 7, '#4a0a0a');
      // claws
      r(g, 12, -12, 8, 3, '#7a1a1a');
      r(g, 18, -16, 6, 4, '#a83a2a');
      r(g, 18, -9, 6, 3, '#a83a2a');
      r(g, 10, -12, 2, 2, '#ffe14f');
      // tail
      let tipY;
      if (ph === 'strike') tipY = -140 + Math.min(1, (c - (this.period - 25)) / 4) * 0;
      else if (ph === 'windup') tipY = -30 - ((c - (this.period - 75)) / 50) * 20;
      else tipY = -30;
      const segs = 6;
      for (let k = 0; k < segs; k++) {
        const y = -14 + ((tipY + 14) * (k + 1)) / segs;
        const xx = ph === 'strike' ? -12 : -18 - Math.sin((k / segs) * Math.PI) * 8;
        r(g, xx - 3, Math.round(y) - 3, 7, 7, k % 2 ? '#7a1a1a' : '#8a2a1a');
      }
      const tipX = ph === 'strike' ? -12 : -18;
      r(g, tipX - 2, Math.round(tipY) - 6, 5, 6, ph === 'windup' && Math.floor(t / 4) % 2 ? '#ff4f4f' : '#ffb43f');
      g.restore();
    }
  };

  // Catches you at the bottom of the pit.
  E.PitZone = class {
    constructor(x1, x2, G, startX, startY) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.x = this.x1;
      this.G = G;
      this.startX = startX;
      this.startY = startY;
      this.layer = 'back';
    }
    update(game) {
      const p = game.player;
      if (free(p) && p.x > this.x1 && p.x < this.x2 && p.y > this.G - 6 && p.y < this.G + 30) {
        game.bounceTo(this.startX, this.startY, 'INTO THE PIT OF DOOM! BACK TO THE START', 'hurt');
        game.resetTrail();
      }
    }
    // A dark pit between the two cliffs, glowing red at the bottom, with old bones.
    draw(g, game) {
      const { x1, x2, G } = this, w = x2 - x1, t = game.t;
      const grad = g.createLinearGradient(0, G - 92, 0, G);
      grad.addColorStop(0, 'rgba(20,4,2,0.55)');
      grad.addColorStop(1, 'rgba(60,8,4,0.95)');
      g.fillStyle = grad;
      g.fillRect(x1, G - 92, w, 92);
      // jagged rock walls
      g.fillStyle = '#2a120a';
      for (let y = G - 90; y < G; y += 10) {
        const a = 4 + S.hash(y) * 10, b = 4 + S.hash(y + 7) * 10;
        g.fillRect(x1, y, a, 10);
        g.fillRect(x2 - b, y, b, 10);
      }
      g.globalAlpha = 0.25 + Math.sin(t * 0.05) * 0.1;
      r(g, x1, G - 6, w, 6, '#ff4f1f');
      g.globalAlpha = 1;
      for (let k = 0; k < 9; k++) {
        const bx = x1 + 20 + ((k * 61) % (w - 40)), by = G - 3;
        r(g, bx, by, 8, 2, '#e8dcc8');
        r(g, bx - 1, by - 1, 2, 4, '#e8dcc8');
        r(g, bx + 7, by - 1, 2, 4, '#e8dcc8');
        if (k % 3 === 0) {
          r(g, bx + 14, by - 5, 6, 5, '#e8dcc8');
          r(g, bx + 15, by - 4, 1, 1, '#2a120a');
          r(g, bx + 18, by - 4, 1, 1, '#2a120a');
        }
      }
    }
  };

  // A carriage on a sagging cable over the pit. Tap X to pull yourself along.
  E.CableCarriage = class {
    constructor(o) {
      Object.assign(this, o); // xa, xb (world), dir, ya, sag, G, scorpions
      this.L = Math.abs(this.xb - this.xa);
      this.q0 = 14;
      // the carriage floor lines up exactly with the cliff tops at both ends
      if (this.deckY != null) this.ya = this.deckY - 46 - this.sag * 4 * (this.q0 / this.L) * (1 - this.q0 / this.L);
      this.q = this.q0;
      this.v = 0;
      this.state = 'waiting'; // waiting, riding, tipping, done
      this.pullT = 0;
      this.tipT = 0;
      this.layer = 'mid';
      this.drawsRider = true;
      this.seatsFriends = true;
      this.x = this.xa;
    }
    cableY(q) {
      const u = S.clamp(q / this.L, 0, 1);
      return this.ya + this.sag * 4 * u * (1 - u);
    }
    get cx() {
      return this.xa + this.dir * this.q;
    }
    floorY() {
      return this.cableY(this.q) + 46;
    }
    box() {
      const x = this.cx, fy = this.floorY();
      return { x: x - 16, y: fy - 26, w: 32, h: 26 };
    }
    update(game) {
      this.x = this.cx;
      if (this.state === 'tipping') {
        if (++this.tipT > 50) {
          this.state = 'waiting';
          this.q = this.q0;
          this.v = 0;
        }
        return;
      }
      const p = game.player;
      if (this.state === 'waiting' && free(p) && p.onGround && Math.abs(p.x - this.cx) < 16 && Math.abs(p.y - this.floorY()) < 6) {
        this.state = 'riding';
        p.state = 'ride';
        p.vehicle = this;
        p.drawing = false;
        S.audio.play('pickup');
        game.showHint('TAP X FAST TO PULL YOURSELF ALONG. WATCH THE TAILS!', 220);
      }
    }
    carry(game, p) {
      if (this.state === 'riding') {
        if (S.input.hit('action')) {
          this.v = Math.min(2.4, this.v + 0.55);
          this.pullT = 10;
          S.audio.play('row');
        }
        if (this.pullT > 0) this.pullT--;
        this.v *= 0.95; // stops soon after you stop pulling, so you can wait for a tail to drop
        this.q = S.clamp(this.q + this.v, this.q0, this.L - this.q0);
        if (this.q <= this.q0 && this.v < 0) this.v = 0;
        for (const sc of this.scorpions) {
          if (sc.striking() && S.overlap(this.box(), sc.strikeRect())) {
            // the tail knocks you out of the carriage
            this.state = 'tipping';
            this.tipT = 0;
            S.audio.play('hurt');
            p.state = 'normal';
            p.vehicle = null;
            p.x = this.cx;
            p.y = this.floorY() - 2;
            p.knock(0, true);
            game.showHint('STUNG! YOU FELL IN', 90);
            return;
          }
        }
        if (this.q >= this.L - this.q0) {
          this.state = 'done';
          S.audio.play('cheer');
          p.state = 'normal';
          p.vehicle = null;
          p.x = this.cx + this.dir * 20;
          p.y = this.floorY() - 0.5;
          p.vy = -3;
          p.vx = this.dir * 1.8;
          p.onGround = false;
          p.facing = this.dir;
          game.resetTrail();
          game.showHint('ACROSS THE PIT OF DOOM!');
          return;
        }
      }
      p.x = this.cx;
      p.y = this.floorY() - 2;
      p.facing = this.dir;
    }
    draw(g, game) {
      const t = game.t, p = game.player;
      // towers
      for (const tx of [this.xa, this.xb]) {
        r(g, tx - 3, this.ya - 14, 6, this.G - 90 - this.ya + 14, '#5a4a3a');
        r(g, tx - 7, this.ya - 16, 14, 4, '#8a7a6a');
      }
      // cable
      g.strokeStyle = '#c8ccd8';
      g.lineWidth = 1;
      g.beginPath();
      for (let q = 0; q <= this.L; q += 10) {
        const x = this.xa + this.dir * q, y = this.cableY(q);
        if (q === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
      // carriage
      const x = Math.round(this.cx), cy = Math.round(this.cableY(this.q)), fy = cy + 46;
      const tip = this.state === 'tipping' ? Math.min(1.2, this.tipT * 0.06) : 0;
      g.save();
      g.translate(x, cy);
      g.rotate(tip);
      g.fillStyle = '#8890a8';
      g.beginPath();
      g.arc(0, 0, 4, 0, Math.PI * 2);
      g.fill();
      r(g, -1, 0, 2, 22, '#5a6478');
      const riding = p.vehicle === this;
      if (riding) {
        game.friends.forEach((c, k) => figure(g, c, -10 + k * 7 - (k > 1 ? 14 : 0), 44, this.dir, 'idle', t + k * 6));
        figure(g, p.char, 8, 44, this.dir, this.pullT > 0 ? 'pull' : 'idle', t);
      }
      r(g, -18, 22, 36, 2, '#c8873a');
      r(g, -18, 32, 36, 14, '#8a4a20');
      r(g, -18, 32, 36, 2, '#c8873a');
      r(g, -18, 22, 2, 24, '#8a4a20');
      r(g, 16, 22, 2, 24, '#8a4a20');
      g.restore();
      void fy;
      if (this.state === 'waiting' && Math.floor(t / 20) % 2 === 0) S.art.text(g, 'JUMP IN!', x, cy - 12, { align: 'center', color: '#ffe14f', shadow: '#000' });
    }
  };

  // A spiky sea star that bobs up and dives near the far bank.
  E.SpikyStar = class {
    constructor(x, G, boat, respawnX) {
      this.x = x;
      this.G = G;
      this.boat = boat;
      this.respawnX = respawnX;
      this.t = 0;
      this.layer = 'front';
    }
    y() {
      const c = this.t % 210, up = this.G - 4 + Math.sin(this.t * 0.12) * 2, down = this.G + 30;
      if (c < 90) return up;
      if (c < 110) return S.lerp(up, down, (c - 90) / 20);
      if (c < 190) return down;
      return S.lerp(down, up, (c - 190) / 20);
    }
    update(game) {
      this.t++;
      const y = this.y();
      if (y > this.G + 10) return;
      const p = game.player;
      const onBoat = p.state === 'ride' && p.vehicle === this.boat;
      if ((onBoat || free(p) || p.state === 'swim') && S.circleRect(this.x, y, 12, p.box())) {
        game.spawn(this.x, this.G, 20, { color: '#9ae8ff', vy: -2, life: 26, spread: 2.5 });
        game.bounceTo(this.respawnX, this.G, 'SPIKED! BACK TO THE START OF THE LAKE', 'hurt');
        p.vehicle = null;
        if (this.boat) this.boat.reset();
        game.resetTrail();
      }
    }
    draw(g, game) {
      const y = this.y(), t = game.t;
      g.save();
      if (y > this.G + 10) g.globalAlpha = 0.35;
      g.translate(this.x, y);
      g.rotate(t * 0.05);
      g.fillStyle = '#ff8a1f';
      g.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2, rad = k % 2 ? 6 : 14;
        if (k) g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else g.moveTo(rad, 0);
      }
      g.closePath();
      g.fill();
      g.fillStyle = '#ffe14f';
      g.beginPath();
      g.arc(0, 0, 4, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  };

  // A post the key sits above.
  E.Post = class {
    constructor(x, G, h) {
      this.x = x;
      this.G = G;
      this.h = h;
      this.layer = 'back';
    }
    update() {}
    draw(g) {
      r(g, this.x - 2, this.G - this.h, 4, this.h, '#8a5a2a');
      r(g, this.x - 6, this.G - this.h, 12, 3, '#c8873a');
    }
  };

  // ======================= FLOOR 5: arcade, big cage, sound system =======================

  E.ArcadeCabinet = class {
    constructor(x, gate, G) {
      this.x = x;
      this.gate = gate;
      this.G = G;
      this.won = false;
      this.layer = 'mid';
    }
    update(game) {
      if (this.won) return;
      const p = game.player;
      if (free(p) && p.onGround && Math.abs(p.x - this.x) < 22 && Math.abs(p.y - this.G) < 2) {
        game.showHint('PRESS X TO PLAY. CATCH THE GOBBLER TO OPEN THE GATE!', 20);
        if (S.input.hit('action') && !p.item) S.arcade.start(game, this);
      }
    }
    win(game) {
      this.won = true;
      this.gate.active = false;
      S.audio.play('unlock');
      game.showHint('THE GATE IS OPEN!', 150);
    }
    draw(g, game) {
      const x = Math.round(this.x), G = this.G, t = game.t;
      r(g, x - 16, G - 64, 32, 64, '#3a1a5a');
      r(g, x - 16, G - 64, 32, 2, '#7a4ab0');
      r(g, x - 14, G - 62, 28, 10, '#1a0a2a');
      S.art.text(g, 'GOBBLER', x, G - 60, { align: 'center', color: `hsl(${(t * 3) % 360},100%,65%)` });
      r(g, x - 12, G - 48, 24, 20, '#05030f');
      // a tiny chase on the screen
      const k = (t * 0.5) % 24;
      r(g, x - 12 + Math.round(k), G - 39, 3, 3, '#9b4fff');
      r(g, x - 12 + Math.round((k + 8) % 24), G - 39, 3, 3, '#ffe14f');
      for (let d = 0; d < 24; d += 4) r(g, x - 12 + d, G - 35, 1, 1, '#4fd8ff');
      r(g, x - 16, G - 28, 32, 6, '#5a2a8a');
      r(g, x - 6, G - 33, 2, 5, '#c8ccd8');
      r(g, x - 7, G - 35, 4, 3, '#ff4f4f');
      r(g, x + 3, G - 30, 3, 2, '#ffe14f');
      if (!this.won && Math.floor(t / 20) % 2 === 0) S.art.text(g, 'PLAY ME!', x, G - 76, { align: 'center', color: '#ffe14f', shadow: '#000' });
    }
  };

  // A big cage holding the last two friends. The key opens it.
  E.BigCage = class {
    constructor(cx, G, top) {
      this.cx = cx;
      this.x = cx;
      this.G = G;
      this.top = top;
      this.open = false;
      this.openT = 0;
      this.layer = 'mid';
      this.solid = { x: cx - 34, y: top, w: 68, h: G - top, look: 'none', active: true };
      this.solids = [this.solid];
    }
    update(game) {
      const p = game.player;
      if (this.open) {
        this.openT++;
        return;
      }
      if (p.state === 'dead' || Math.abs(p.y - this.G) > 46 || Math.abs(p.x - this.cx) > 34 + HW + 4) return;
      if (!game.hasKey) {
        game.showHint('LOCKED! YOU NEED THE KEY', 30);
        return;
      }
      this.open = true;
      this.solid.active = false;
      game.hasKey = false;
      S.audio.play('unlock');
      this.chars = game.cageChars.slice();
      game.rescue(this);
    }
    draw(g, game) {
      const t = game.t, cx = this.cx, G = this.G;
      const lift = this.open ? Math.min(80, this.openT * 2) : 0;
      const cy = G - 52 - lift;
      r(g, cx - 1, this.top, 2, cy - this.top, '#9aa0b4');
      for (let y = this.top + 4; y < cy; y += 6) r(g, cx - 2, y, 4, 3, '#6a7088');
      if (!this.open) {
        game.cageChars.forEach((c, k) => {
          const pose = Math.floor((t + k * 15) / 20) % 3 === 0 ? 'jump' : 'idle';
          figure(g, c, cx - 13 + k * 26, G - 3, k ? -1 : 1, pose, t + k * 9);
        });
        if (Math.floor(t / 30) % 2 === 0) S.art.text(g, 'HELP US!', cx, cy - 12, { align: 'center', color: '#ffffff', shadow: '#000' });
      }
      r(g, cx - 34, cy, 68, 3, '#c8ccd8');
      r(g, cx - 34, cy + 49, 68, 3, '#c8ccd8');
      for (let x = cx - 34; x <= cx + 32; x += 6) r(g, x, cy, 2, 52, '#9aa0b4');
      if (!this.open) {
        r(g, cx - 4, cy + 22, 8, 8, '#ffe14f');
        r(g, cx - 1, cy + 25, 2, 3, '#1a1030');
      }
    }
  };

  // Palms, bunting and a sunset stage for the sound system.
  E.BeachDecor = class {
    constructor(xs, G) {
      this.xs = xs;
      this.x = xs[0];
      this.G = G;
      this.layer = 'back';
    }
    update() {}
    draw(g, game) {
      const t = game.t;
      for (const x of this.xs) {
        if (Math.abs(x - game.cam.x - 240) > 320) continue;
        for (let k = 0; k < 8; k++) r(g, x + Math.round(Math.sin(k * 0.4) * 4), this.G - 8 - k * 9, 6, 9, k % 2 ? '#7a5a2a' : '#8a6a3a');
        const tx = x + 3 + Math.round(Math.sin(2.8) * 4), ty = this.G - 80;
        for (let k = 0; k < 5; k++) {
          const a = -Math.PI / 2 + (k - 2) * 0.7 + Math.sin(t * 0.03 + k) * 0.05;
          g.strokeStyle = '#2a9a3a';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(tx, ty);
          g.quadraticCurveTo(tx + Math.cos(a) * 18, ty + Math.sin(a) * 18 - 6, tx + Math.cos(a) * 30, ty + Math.sin(a) * 30 + 10);
          g.stroke();
        }
      }
    }
  };

  // The big rig: a speaker stack sending sound waves along the floor.
  // Jump the low ripples; hide behind the concrete blocks from the tall waves.
  E.SoundSystem = class {
    constructor(o) {
      Object.assign(this, o); // pFront (progress of the speaker front), pEnd, G, dir, top, blocks [[pa, pb]]
      this.x = this.dir > 0 ? this.pFront : S.WORLD_W - this.pFront;
      this.waves = [];
      this.t = 0;
      this.n = 0;
      this.beat = 0;
      this.layer = 'mid';
    }
    sheltered(pp, p) {
      for (const [pa] of this.blocks) if (pp >= pa - 36 && pp <= pa + 1 && p.y > this.G - 43) return true;
      return false;
    }
    update(game) {
      const p = game.player;
      this.t++;
      this.beat = Math.max(0, this.beat - 1);
      if (this.t % 90 === 0) {
        const tall = this.n % 4 === 3;
        this.n++;
        this.waves.push({ pp: this.pFront - 10, tall, speed: tall ? 2 : 1.8 });
        this.beat = 12;
        if (Math.abs(p.y - this.G) < 200) S.audio.play(tall ? 'bigwave' : 'wave');
      }
      for (const w of this.waves) w.pp -= w.speed;
      this.waves = this.waves.filter((w) => w.pp > this.pEnd);
      // music volume rises as you get closer
      const dist = Math.abs(prog(this.dir, p.x) - this.pFront);
      S.audio.reggaeVol = game.curFloor === 4 ? S.clamp(1 - dist / 1500, 0.2, 1) : 0;
      if (!free(p) || p.invulnT > 0 || Math.abs(p.y - this.G) > 120) return;
      const pp = prog(this.dir, p.x);
      if (pp > this.pFront) return;
      for (const w of this.waves) {
        if (Math.abs(pp - w.pp) > 6 + HW) continue;
        const hit = w.tall ? true : p.y > this.G - 10;
        if (hit && !this.sheltered(pp, p)) {
          game.playerHit(-this.dir);
          game.showHint(w.tall ? 'HIDE BEHIND A BLOCK FROM THE BIG WAVES!' : 'JUMP OVER THE SMALL WAVES!', 120);
          return;
        }
      }
    }
    draw(g, game) {
      const t = game.t, G = this.G, d = this.dir;
      const X = (pp) => (d > 0 ? pp : S.WORLD_W - pp);
      const x0 = Math.min(X(this.pFront), X(this.pFront + 100));
      // stage and the speaker stack
      r(g, x0 - 10, G - 8, 120, 8, '#3a2a1a');
      for (let k = 0; k < 3; k++) r(g, x0 - 10, G - 8 + k * 2, 120, 1, RASTA[k]);
      const pump = this.beat > 6 ? 2 : 0;
      for (let col = 0; col < 2; col++)
        for (let row = 0; row < 3; row++) {
          const bx = x0 + col * 50, by = G - 8 - (row + 1) * 48;
          r(g, bx, by, 48, 46, '#1a1a1a');
          r(g, bx, by, 48, 3, RASTA[(row + col) % 3]);
          g.fillStyle = '#3a3a3a';
          g.beginPath();
          g.arc(bx + 24, by + 24, 15 + pump, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#0a0a0a';
          g.beginPath();
          g.arc(bx + 24, by + 24, 6 + pump / 2, 0, Math.PI * 2);
          g.fill();
        }
      S.art.text(g, 'BASS BEACH', x0 + 49, G - 172, { scale: 2, align: 'center', color: RASTA[Math.floor(t / 15) % 3], shadow: '#000' });
      S.art.text(g, 'SOUND SYSTEM', x0 + 49, G - 186, { align: 'center', color: '#ffffff', shadow: '#000' });
      // bunting back towards the player
      for (let k = 0; k < 18; k++) {
        const bx = X(this.pFront - 20 - k * 22), by = this.top + 24 + Math.round(Math.sin(k * 0.6) * 4);
        g.fillStyle = RASTA[k % 3];
        g.beginPath();
        g.moveTo(bx - 6, by);
        g.lineTo(bx + 6, by);
        g.lineTo(bx, by + 10);
        g.closePath();
        g.fill();
      }
      // the waves
      for (const w of this.waves) {
        const x = X(w.pp);
        const h = w.tall ? 120 : 11;
        g.strokeStyle = w.tall ? 'rgba(255,210,31,0.8)' : 'rgba(79,216,255,0.85)';
        g.lineWidth = w.tall ? 3 : 2;
        for (let k = 0; k < (w.tall ? 3 : 2); k++) {
          g.beginPath();
          g.ellipse(x + d * k * 6, G, 5, h - k * 8, 0, d > 0 ? Math.PI / 2 : -Math.PI / 2, d > 0 ? Math.PI * 1.5 : Math.PI / 2, d < 0);
          g.stroke();
        }
      }
    }
  };

  E.ExitDoor = class {
    constructor(x, G) {
      this.x = x;
      this.G = G;
      this.done = false;
      this.layer = 'back';
    }
    update(game) {
      if (this.done) return;
      const p = game.player;
      if (free(p) && Math.abs(p.x - this.x) < 10 && Math.abs(p.y - this.G) < 4) {
        this.done = true;
        game.complete();
      }
    }
    draw(g, game) {
      const x = Math.round(this.x), G = this.G, t = game.t;
      r(g, x - 16, G - 56, 32, 56, '#ffffff');
      r(g, x - 14, G - 54, 28, 54, this.done ? '#ffe14f' : '#2a1a40');
      if (!this.done) for (let y = G - 50; y < G; y += 10) r(g, x - 12, y, 24, 1, '#3a2a58');
      S.art.text(g, 'EXIT', x, G - 68, { align: 'center', color: Math.floor(t / 15) % 2 ? '#9cff4a' : '#ffffff', glow: '#9cff4a' });
    }
  };
})();
