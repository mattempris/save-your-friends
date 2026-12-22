'use strict';
// Level 4 and 5 entities, plus coins and diamonds (every level).
// Shared: coin, portal, spikes, critters (gremlins and elves), bounce pads, mystery boxes.
// Level 4: laser and button, worn gas mask, smoke machine, giant rolling potato, conveyor, potato crowd, Big Blob boss.
// Level 5: saws, knife, knife box, quicksand, popping spike, avocado, orbs, angry chickens, tilting taxi, nails,
// Evil Santa and his bag, the party.

(function () {
  const S = SYF;
  const r = S.art.rect;
  const E = S.E;
  const HW = S.PLAYER_HW;
  const free = (p) => p.state === 'normal' || p.state === 'knock';
  const figure = (g, ch, x, y, facing, pose, t) =>
    S.art.drawPlayer(g, { x, y, facing, pose, animT: t, invulnT: 0, item: null, state: 'normal', char: ch }, t);

  // ======================= shared =======================

  // Coins take 5 seconds off your time, diamonds 10.
  E.Coin = class {
    constructor(x, y, kind = 'coin') {
      this.x = x;
      this.y = y;
      this.kind = kind;
      this.taken = false;
      this.layer = 'mid';
    }
    update(game) {
      if (this.taken) return;
      const p = game.player;
      if (p.state !== 'dead' && S.circleRect(this.x, this.y, this.kind === 'diamond' ? 9 : 7, p.box())) {
        this.taken = true;
        game.collectCoin(this);
      }
    }
    draw(g, game) {
      if (this.taken) return;
      const y = this.y + Math.sin(game.t * 0.08 + this.x) * 1.5;
      S.art.glow(g, this.x, y, 14, this.kind === 'diamond' ? 'rgba(154,232,255,0.55)' : 'rgba(255,210,31,0.45)');
      S.art.drawItem(g, this.kind, this.x, y, game.t);
    }
  };

  // A swirling portal to another floor.
  E.Portal = class {
    constructor(x, G, to) {
      this.x = x;
      this.G = G;
      this.to = to;
      this.layer = 'mid';
    }
    update(game) {
      const p = game.player;
      if (free(p) && S.overlap(p.box(), { x: this.x - 8, y: this.G - 44, w: 16, h: 44 })) game.portalTo(this.to);
    }
    draw(g, game) {
      const t = game.t;
      for (let k = 0; k < 4; k++) {
        g.strokeStyle = `hsl(${(t * 4 + k * 40) % 360},100%,${60 + k * 8}%)`;
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(this.x, this.G - 22, 12 - k * 3 + Math.sin(t * 0.1 + k) * 1.5, 22 - k * 4, 0, 0, Math.PI * 2);
        g.stroke();
      }
      if (Math.floor(t / 20) % 2 === 0) S.art.text(g, 'PORTAL', this.x, this.G - 56, { align: 'center', color: '#ff4fd8', shadow: '#000' });
    }
  };

  // A row of spikes. mode 'kill' (Level 5) or 'hurt' (knockback to a safe spot, +5 s).
  E.Spikes = class {
    constructor(x1, x2, y, o = {}) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.x = this.x1;
      this.y = y;
      this.o = o;
      this.layer = 'mid';
    }
    update(game) {
      const p = game.player;
      if (!free(p) || p.invulnT > 0) return;
      if (S.overlap(p.box(), { x: this.x1 + 1, y: this.y - 7, w: this.x2 - this.x1 - 2, h: 8 })) {
        if (this.o.mode === 'kill') game.killPlayer(this.o.msg || 'SPIKED!');
        else game.hazardHit(this.o.respawnX, this.o.respawnY, this.o.msg || 'OUCH! SPIKES', 'hurt');
      }
    }
    draw(g) {
      g.fillStyle = '#c8ccd8';
      for (let x = this.x1; x < this.x2; x += 8) {
        g.beginPath();
        g.moveTo(x, this.y);
        g.lineTo(x + 4, this.y - 8);
        g.lineTo(x + 8, this.y);
        g.fill();
      }
      r(g, this.x1, this.y - 1, this.x2 - this.x1, 1, '#6a7088');
    }
  };

  // Small walking baddies: smoke gremlins (Level 4) and evil elves with bazookas (Level 5).
  // Jump on their heads or shoot them. The head elf drops mistletoe.
  const CRIT = {
    gremlin: { h: 14, w: 10, name: 'GREMLIN' },
    elf: { h: 18, w: 10, name: 'ELF' },
    headElf: { h: 24, w: 12, name: 'HEAD ELF' },
  };
  E.Critter = class {
    constructor(o) {
      Object.assign(this, { range: 40, speed: 0.02, shoots: false, offset: 0, drop: null }, o);
      this.home = this.x;
      this.spec = CRIT[this.kind];
      this.layer = 'mid';
      this.reset();
    }
    reset() {
      this.x = this.home;
      this.dead = false;
      this.deadT = 0;
      this.face = -1;
      this.t = this.offset;
      this.rockets = [];
    }
    box() {
      const { h, w } = this.spec;
      return { x: this.x - w, y: this.G - h, w: w * 2, h };
    }
    die(game, how) {
      this.dead = true;
      this.deadT = 0;
      S.audio.play('stomp');
      game.float(how === 'stomp' ? 'SQUISH!' : 'POW!', this.x, this.G - 30, '#ffe14f');
      game.spawn(this.x, this.G - 8, 14, { color: this.kind === 'gremlin' ? '#8a8a9a' : '#3cc864', life: 22, spread: 2 });
      if (this.drop) {
        const pk = new E.Pickup(this.x, this.G - 14, this.drop);
        game.world.entities.push(pk);
        if (this.onDrop) this.onDrop(pk);
        game.showHint(this.drop === 'mistletoe' ? 'THE HEAD ELF DROPPED MISTLETOE! GRAB IT' : 'IT DROPPED SOMETHING!', 150);
      }
    }
    update(game) {
      const p = game.player;
      for (const k of this.rockets) {
        k.x += k.vx;
        k.life--;
        if (free(p) && p.invulnT === 0 && S.pointIn(k.x, k.y, p.box())) {
          k.life = 0;
          game.spawn(k.x, k.y, 12, { color: '#ff8a1f', life: 20, spread: 2 });
          game.playerHit(Math.sign(k.vx));
        }
      }
      this.rockets = this.rockets.filter((k) => k.life > 0);
      if (this.dead) {
        this.deadT++;
        return;
      }
      this.t++;
      const nx = this.home + Math.sin(this.t * this.speed) * this.range;
      if (Math.abs(nx - this.x) > 0.01) this.face = Math.sign(nx - this.x);
      this.x = nx;
      const near = Math.abs(p.x - this.x) < 260 && Math.abs(p.y - this.G) < 70;
      if (near && this.shoots) this.face = Math.sign(p.x - this.x) || this.face;
      // bullets from the pistol
      for (const b of game.bullets) {
        if (!b.dead && S.pointIn(b.x, b.y, this.box())) {
          b.dead = true;
          this.die(game, 'shot');
          return;
        }
      }
      if (free(p) && S.overlap(p.box(), this.box())) {
        if (p.vy > 0.5 && p.y - (this.G - this.spec.h) < 9) {
          // stomp
          p.vy = -4.6;
          p.jumped = false;
          p.airJumps = p.canDouble ? 1 : 0;
          this.die(game, 'stomp');
          return;
        }
        if (p.invulnT === 0) game.playerHit(p.x < this.x ? -1 : 1);
      }
      if (this.shoots && near && this.t % 120 === 60 && (!this.activeWhen || this.activeWhen())) {
        this.rockets.push({ x: this.x + this.face * 10, y: this.G - 12, vx: this.face * 2.1, life: 170 });
        S.audio.play('shoot');
      }
    }
    draw(g, game) {
      const t = game.t, x = Math.round(this.x), G = this.G;
      for (const k of this.rockets) {
        r(g, Math.round(k.x) - 5, Math.round(k.y) - 2, 10, 4, '#5a6478');
        r(g, Math.round(k.x) + (k.vx > 0 ? 3 : -5), Math.round(k.y) - 2, 2, 4, '#ff4f4f');
        r(g, Math.round(k.x) - Math.sign(k.vx) * 7, Math.round(k.y) - 1, 3, 2, t % 4 < 2 ? '#ffe14f' : '#ff8a1f');
      }
      if (this.dead) {
        if (this.deadT < 40) {
          g.globalAlpha = 1 - this.deadT / 40;
          r(g, x - 9, G - 3, 18, 3, this.kind === 'gremlin' ? '#6a6a7a' : '#2a8a3a');
          g.globalAlpha = 1;
        }
        return;
      }
      g.save();
      g.translate(x, G);
      g.scale(this.face, 1);
      const step = Math.floor(t / 8) % 2;
      if (this.kind === 'gremlin') {
        g.fillStyle = '#7a7a8a';
        g.beginPath();
        g.arc(0, -7, 8, 0, Math.PI * 2);
        g.fill();
        r(g, -6, -13, 3, 4, '#5a5a6a');
        r(g, 3, -13, 3, 4, '#5a5a6a');
        r(g, 1, -9, 2, 2, '#ff2020');
        r(g, 4, -9, 2, 2, '#ff2020');
        r(g, -4, -1, 3, 1 + step, '#4a4a5a');
        r(g, 2, -1, 3, 2 - step, '#4a4a5a');
      } else {
        const big = this.kind === 'headElf';
        const s = big ? 1.3 : 1;
        g.scale(s, s);
        r(g, -3, -4, 2, 4, '#1a5a1a');
        r(g, 1, -4, 2, 4, '#1a5a1a');
        r(g, -4, -11, 8, 7, '#2a9a3a');
        r(g, -4, -8, 8, 1, '#ffe14f');
        r(g, -3, -16, 6, 5, '#f7c48b');
        r(g, 1, -14, 1, 1, '#1a0a0a');
        r(g, -1, -12, 3, 1, '#8a1a1a'); // nasty grin
        r(g, -5, -15, 2, 2, '#f7c48b'); // pointy ear
        if (big) {
          r(g, -4, -20, 8, 4, '#ffd21f');
          r(g, -4, -22, 2, 2, '#ffd21f');
          r(g, 2, -22, 2, 2, '#ffd21f');
        } else {
          g.fillStyle = '#c83a2a';
          g.beginPath();
          g.moveTo(-4, -16);
          g.lineTo(4, -16);
          g.lineTo(-6, -23);
          g.fill();
          r(g, -7, -24, 2, 2, '#ffffff');
        }
        // bazooka
        r(g, -6, -13, 14, 4, '#4a4a58');
        r(g, 8, -14, 2, 6, '#2a2a34');
      }
      g.restore();
    }
  };

  // A squishy pad that throws you high.
  E.Bouncer = class {
    constructor(x, G, power = 9, look = 'jelly') {
      this.x = x;
      this.G = G;
      this.power = power;
      this.look = look;
      this.squash = 0;
      this.layer = 'mid';
    }
    update(game) {
      if (this.squash > 0) this.squash--;
      const p = game.player;
      if (free(p) && p.vy >= 0 && Math.abs(p.x - this.x) < 15 && p.y >= this.G - 10 && p.y <= this.G + 1) {
        p.vy = -this.power;
        p.onGround = false;
        p.jumped = false;
        p.airJumps = p.canDouble ? 1 : 0;
        p.y = this.G - 10;
        this.squash = 10;
        S.audio.play('boing');
      }
    }
    draw(g, game) {
      const sq = this.squash > 0 ? 4 : 0, x = this.x, G = this.G;
      if (this.look === 'bubble') {
        g.save();
        g.globalAlpha = 0.75;
        g.fillStyle = '#9ae8ff';
        g.beginPath();
        g.ellipse(x, G - 9 + sq / 2, 18 + sq, 9 - sq / 2, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
        r(g, x - 8, G - 15 + sq, 4, 2, '#ffffff');
      } else {
        g.fillStyle = this.look === 'mash' ? '#f0e0a0' : '#ff4fd8';
        g.beginPath();
        g.ellipse(x, G - 5 + sq / 2, 16 + sq, 6 - sq / 2, 0, Math.PI, 0);
        g.fill();
        r(g, x - 16, G - 2, 32, 2, this.look === 'mash' ? '#c8a858' : '#c8307a');
      }
      if (Math.floor(game.t / 25) % 2 === 0 && this.squash === 0) S.art.text(g, 'BOING', x, G - 26, { align: 'center', color: '#ffffff', shadow: '#000' });
    }
  };

  // A mystery box: bump it from below for a random surprise.
  const SURPRISES = [
    { text: 'COIN!', colors: ['#ffd21f', '#ff8a1f'], go: (game, box) => game.collectCoin({ kind: 'coin', x: box.x, y: box.y - 20 }) },
    { text: 'SUPER SPEED!', colors: ['#ffe14f', '#ff4fd8'], go: (game) => (game.player.speedT = game.SPEED_T) },
    { text: 'MOON JUMP!', colors: ['#d8e8ff', '#4fd8ff'], go: (game) => (game.player.moonT = 480) },
    { text: 'GIANT MODE!', colors: ['#ff8a1f', '#ff4f4f'], go: (game) => (game.player.bigT = 480) },
    { text: 'SQUEAK!', colors: ['#ffe14f', '#c8a020'], go: (game, box) => { S.audio.play('squeak'); box.chicken = 60; } },
    { text: 'PARTY!', colors: ['#ff4fd8', '#9cff4a'], go: (game, box) => { S.audio.play('cheer'); for (let k = 0; k < 6; k++) game.spawn(box.x, box.y - 30, 12, { color: ['#ff4fd8', '#ffe14f', '#4fd8ff', '#9cff4a'][k % 4], life: 50, spread: 3.5 }); } },
  ];
  E.RandomBox = class {
    constructor(x, y) {
      this.x = x;
      this.y = y; // bottom edge
      this.used = false;
      this.bump = 0;
      this.chicken = 0;
      this.solid = { x: x - 8, y: y - 16, w: 16, h: 16, look: 'none', active: true };
      this.solids = [this.solid];
      this.layer = 'mid';
    }
    update(game) {
      if (this.bump > 0) this.bump--;
      if (this.chicken > 0) this.chicken--;
      if (this.used) return;
      const p = game.player;
      if (p.state === 'normal' && !p.onGround && Math.abs(p.x - this.x) < 11 && Math.abs(p.y - S.PLAYER_H - this.y) < 1.5) {
        this.used = true;
        this.bump = 8;
        const s = SURPRISES[Math.floor(Math.random() * SURPRISES.length)];
        this.result = s.text;
        S.audio.play('pickup');
        s.go(game, this);
        game.shout(s.text, [s.colors[0], s.colors[1], '#000'], 100);
      }
    }
    draw(g, game) {
      const x = this.x - 8, y = this.y - 16 - (this.bump > 4 ? 3 : 0), t = game.t;
      r(g, x, y, 16, 16, this.used ? '#7a5a3a' : '#ffb43f');
      r(g, x, y, 16, 2, this.used ? '#8a6a4a' : '#ffe14f');
      r(g, x, y + 14, 16, 2, '#8a5a1a');
      if (!this.used) S.art.text(g, '?', this.x, y + 5, { align: 'center', color: Math.floor(t / 15) % 2 ? '#ffffff' : '#8a3a00' });
      if (this.chicken > 0) {
        // a rubber chicken pops out and does nothing
        const cy = this.y - 30 - (60 - this.chicken) * 0.6;
        r(g, this.x - 5, cy, 10, 6, '#ffe14f');
        r(g, this.x + 3, cy - 4, 4, 4, '#ffe14f');
        r(g, this.x + 7, cy - 3, 3, 1, '#ff8a1f');
        r(g, this.x + 4, cy - 3, 1, 1, '#1a1a22');
      }
    }
  };

  // ======================= Level 4 =======================

  // A laser wall. The button switches it off.
  E.Laser = class {
    constructor(x, top, G) {
      this.x = x;
      this.top = top;
      this.G = G;
      this.on = true;
      this.solid = { x: x - 3, y: top, w: 6, h: G - top, look: 'none', active: true };
      this.solids = [this.solid];
      this.layer = 'mid';
    }
    update(game) {
      const p = game.player;
      if (!this.on || !free(p) || p.invulnT > 0) return;
      if (S.overlap(p.box(), { x: this.x - 5, y: this.top, w: 10, h: this.G - this.top })) {
        S.audio.play('zap');
        game.playerHit(p.x < this.x ? -1 : 1);
        game.showHint('ZAP! FIND THE BUTTON TO TURN THE LASER OFF', 150);
      }
    }
    draw(g, game) {
      const t = game.t;
      r(g, this.x - 8, this.top, 16, 8, '#5a6478');
      r(g, this.x - 8, this.G - 6, 16, 6, '#5a6478');
      if (!this.on) return;
      g.save();
      g.globalAlpha = 0.35 + Math.sin(t * 0.5) * 0.15;
      r(g, this.x - 3, this.top + 8, 6, this.G - this.top - 14, '#ff2020');
      g.globalAlpha = 1;
      r(g, this.x - 1, this.top + 8, 2, this.G - this.top - 14, '#ffd0d0');
      g.restore();
    }
  };
  E.LaserButton = class {
    constructor(x, y, laser) {
      this.x = x;
      this.y = y;
      this.laser = laser;
      this.layer = 'mid';
    }
    update(game) {
      const p = game.player;
      if (this.laser.on && p.onGround && Math.abs(p.x - this.x) < 9 && Math.abs(p.y - this.y) < 2) {
        this.laser.on = false;
        this.laser.solid.active = false;
        S.audio.play('unlock');
        game.shout('LASER OFF!', ['#ff4f4f', '#ffe14f'], 90);
      }
    }
    draw(g) {
      r(g, this.x - 8, this.y - 2, 16, 2, '#3a3a48');
      r(g, this.x - 5, this.y - (this.laser.on ? 5 : 3), 10, this.laser.on ? 3 : 1, this.laser.on ? '#ff2020' : '#5a1010');
      if (this.laser.on) S.art.text(g, 'BUTTON', this.x, this.y - 16, { align: 'center', color: '#ff8a8a', shadow: '#000' });
    }
  };

  // A gas mask you wear, leaving your hands free for the gun.
  E.MaskPickup = class {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.gone = false;
      this.layer = 'mid';
    }
    update(game) {
      const p = game.player;
      if (!this.gone && p.state !== 'dead' && S.overlap(p.box(), { x: this.x - 8, y: this.y - 50, w: 16, h: 60 })) {
        this.gone = true;
        p.masked = true;
        S.audio.play('pickup');
        game.float('GAS MASK ON!', this.x, this.y - 20, '#4fd8ff');
        game.showHint('THE MASK STAYS ON, SO YOU CAN CARRY THE GUN TOO', 160);
      }
    }
    draw(g, game) {
      if (this.gone) return;
      S.art.glow(g, this.x, this.y, 16, 'rgba(79,216,255,0.45)');
      S.art.drawItem(g, 'mask', this.x, this.y + Math.sin(game.t * 0.08) * 2, game.t);
    }
  };

  // The smoke machine pumps out the poison cloud. Shoot it three times to switch it off.
  E.SmokeMachine = class {
    constructor(x, G, cloud) {
      this.x = x;
      this.G = G;
      this.cloud = cloud;
      this.hp = 3;
      this.flash = 0;
      this.layer = 'mid';
    }
    update(game) {
      if (this.flash > 0) this.flash--;
      if (this.hp <= 0) return;
      if (game.t % 6 === 0) game.spawn(this.x + 6, this.G - 52, 1, { color: '#c8c8d0', vy: -1, life: 40, spread: 0.6, grav: -0.01, size: 3 });
      for (const b of game.bullets) {
        if (!b.dead && S.pointIn(b.x, b.y, { x: this.x - 20, y: this.G - 40, w: 40, h: 40 })) {
          b.dead = true;
          this.hp--;
          this.flash = 8;
          S.audio.play('hit');
          if (this.hp <= 0) {
            S.audio.play('boom');
            game.spawn(this.x, this.G - 20, 30, { color: '#c8c8d0', life: 40, spread: 3 });
            this.cloud.rect.h = 0;
            this.cloud.puffs = [];
            game.shout('SMOKE OFF!', ['#ffffff', '#c8ff3a'], 90);
          }
        }
      }
    }
    draw(g) {
      const x = this.x, G = this.G;
      const c = this.hp <= 0 ? '#3a3a3a' : this.flash > 0 ? '#ffffff' : '#6a5a7a';
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x - 22, G);
      g.lineTo(x, G - 40);
      g.lineTo(x + 22, G);
      g.fill();
      r(g, x + 3, G - 54, 7, 20, this.hp <= 0 ? '#2a2a2a' : '#4a3a5a');
      r(g, x - 4, G - 16, 8, 8, this.hp <= 0 ? '#1a1a1a' : '#ffb43f');
      if (this.hp > 0) S.art.text(g, 'SMOKE', x, G - 66, { align: 'center', color: '#c8ff3a', shadow: '#000' });
    }
  };

  // A giant potato that rolls after you. It falls into the hole at the end.
  E.GiantPotato = class {
    constructor(o) {
      Object.assign(this, o); // startX, triggerX, holeX, dir, G, respawnX
      this.layer = 'mid';
      this.reset();
    }
    reset() {
      this.x = this.startX;
      this.state = 'waiting'; // waiting, rolling, fallen
      this.rot = 0;
      this.y = this.G - 40;
      this.vy = 0;
      if (this.plug) this.plug.active = false;
    }
    update(game) {
      const p = game.player, d = this.dir;
      const pg = (x) => (d > 0 ? x : S.WORLD_W - x);
      if (this.state === 'waiting') {
        if (free(p) && Math.abs(p.y - this.G) < 40 && pg(p.x) >= pg(this.triggerX)) {
          this.state = 'rolling';
          S.audio.play('roar');
          game.shout('RUN!', ['#ffa84a', '#ff4f4f'], 80);
        }
        return;
      }
      if (this.state === 'rolling') {
        this.x += d * 1.65;
        this.rot += 1.65 / 40 * d;
        if (game.t % 20 === 0) S.audio.play('thud');
        if (pg(this.x) >= pg(this.holeX)) {
          this.state = 'fallen';
          this.vy = 0;
          S.audio.play('boom');
          game.shout('PLOP!', ['#ffa84a', '#8a5a1a'], 70);
        }
        if (free(p) && p.invulnT === 0 && S.circleRect(this.x, this.y, 36, p.box())) {
          game.hazardHit(this.respawnX, this.G, 'SQUASHED BY THE GIANT POTATO!', 'thud');
          game.resetTrail();
          this.reset();
        }
      } else if (this.y < this.G + 14) {
        this.vy += 0.3;
        this.y = Math.min(this.G + 14, this.y + this.vy);
        if (this.y >= this.G + 14 && this.plug) {
          this.plug.active = true;
          game.showHint('THE POTATO FILLED THE HOLE!', 120);
        }
      }
    }
    draw(g, game) {
      g.save();
      g.translate(this.x, this.y);
      if (this.state === 'fallen') g.scale(1, 0.5); // squashed into the hole
      g.rotate(this.rot);
      g.fillStyle = '#c8904a';
      g.beginPath();
      g.ellipse(0, 0, 44, 38, 0, 0, Math.PI * 2);
      g.fill();
      for (const [a, b] of [[-20, -14], [12, -20], [22, 8], [-10, 18], [-26, 4]]) r(g, a, b, 5, 4, '#8a5a2a');
      g.restore();
      // angry face stays upright
      if (this.state === 'fallen') return;
      const x = this.x, y = this.y;
      r(g, x - 16, y - 10, 8, 3, '#1a0a0a');
      r(g, x + 8, y - 10, 8, 3, '#1a0a0a');
      r(g, x - 12, y - 6, 4, 4, '#ffffff');
      r(g, x + 9, y - 6, 4, 4, '#ffffff');
      r(g, x - 10, y + 10, 20, 4, '#3a1a0a');
      void game;
    }
  };

  // A conveyor belt that carries you along.
  E.Conveyor = class {
    constructor(x1, x2, G, speed) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.x = this.x1;
      this.G = G;
      this.speed = speed; // world px per frame
      this.layer = 'mid';
    }
    update(game) {
      const p = game.player;
      if (p.state === 'normal' && p.onGround && Math.abs(p.y - this.G) < 1 && p.x > this.x1 && p.x < this.x2) p.moveX(game.world, this.speed);
    }
    draw(g, game) {
      const off = Math.floor(game.t * this.speed) % 12;
      r(g, this.x1, this.G - 4, this.x2 - this.x1, 4, '#2a2a34');
      for (let x = this.x1 + ((off + 12) % 12); x < this.x2 - 4; x += 12) r(g, x, this.G - 4, 4, 2, '#ffb43f');
      S.art.text(g, this.speed > 0 ? '}}' : '{{', (this.x1 + this.x2) / 2, this.G - 14, { align: 'center', color: '#ffb43f' });
    }
  };

  // Potatoes cheering you on at the end of Level 4.
  E.PotatoCrowd = class {
    constructor(x, G) {
      this.x = x;
      this.G = G;
      this.layer = 'back';
    }
    update() {}
    draw(g, game) {
      const t = game.t;
      const who = ['potatoG', 'potatoP', 'potatoO'].filter((c) => c !== game.character);
      who.forEach((c, k) => figure(g, c, this.x - 20 + k * 20, this.G, k % 2 ? -1 : 1, Math.floor((t + k * 12) / 15) % 2 ? 'jump' : 'idle', t + k * 3));
      if (Math.floor(t / 20) % 2) S.art.text(g, 'GO GO GO!', this.x, this.G - 40, { align: 'center', color: '#ffe14f', shadow: '#000' });
    }
  };

  // ---------- Level 4 boss: the Big Blob ----------
  const Boss = S.Bosses.Boss;
  class Blob extends Boss {
    constructor(o) {
      super(o);
      this.name = 'BIG BLOB';
      this.color = '#7aff5a';
      this.shotColor = '#9cff4a';
      this.hw = 34;
      this.hTop = 66;
      this.hBot = 0;
      this.muzzle = [10, -40];
    }
    move() {
      this.x = this.homeX + Math.sin(this.t * 0.008) * 60;
      this.y = this.G;
    }
    drawBody(g, t, wind) {
      const { x, y } = this, f = this.face;
      const sq = Math.sin(t * 0.12) * 4;
      g.fillStyle = '#5ac83a';
      g.beginPath();
      g.ellipse(x, y - 32 + sq / 2, 38 + sq, 32 - sq, 0, Math.PI, 0);
      g.lineTo(x + 38 + sq, y);
      g.lineTo(x - 38 - sq, y);
      g.fill();
      g.fillStyle = '#7aff5a';
      g.beginPath();
      g.ellipse(x - 10, y - 46 + sq, 12, 8, -0.4, 0, Math.PI * 2);
      g.fill();
      // drips
      for (let k = 0; k < 4; k++) r(g, x - 30 + k * 18, y - 4, 4, 4 + ((t / 8 + k) % 4), '#4aa82a');
      // face: two eyes and a big frown
      r(g, x + f * 6 - 10, y - 46, 8, 8, '#ffffff');
      r(g, x + f * 6 + 4, y - 46, 8, 8, '#ffffff');
      r(g, x + f * 6 - 8 + f * 2, y - 43, 4, 4, wind > 0 ? '#ff2020' : '#1a1030');
      r(g, x + f * 6 + 6 + f * 2, y - 43, 4, 4, wind > 0 ? '#ff2020' : '#1a1030');
      r(g, x + f * 6 - 12, y - 26, 24, 4, '#1a4a0a');
      r(g, x + f * 6 - 14, y - 24, 4, 4, '#1a4a0a');
      r(g, x + f * 6 + 10, y - 24, 4, 4, '#1a4a0a');
    }
    drawShot(g, s) {
      g.fillStyle = '#9cff4a';
      g.beginPath();
      g.arc(s.x, s.y, 6, 0, Math.PI * 2);
      g.fill();
      r(g, s.x - 2, s.y - 3, 2, 2, '#ffffff');
    }
  }
  S.Bosses4 = { Blob };

  // ======================= Level 5 =======================

  E.Saw = class {
    constructor(x, G) {
      this.x = x;
      this.G = G;
      this.layer = 'mid';
    }
    update(game) {
      const p = game.player;
      if (free(p) && S.circleRect(this.x, this.G - 4, 12, p.box())) game.killPlayer('SLICED!');
    }
    draw(g, game) {
      g.save();
      g.translate(this.x, this.G - 4);
      g.rotate(game.t * 0.3);
      g.fillStyle = '#c8ccd8';
      g.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2, rad = k % 2 ? 11 : 15;
        if (k) g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else g.moveTo(rad, 0);
      }
      g.closePath();
      g.fill();
      g.fillStyle = '#5a6478';
      g.beginPath();
      g.arc(0, 0, 4, 0, Math.PI * 2);
      g.fill();
      g.restore();
      r(g, this.x - 18, this.G - 2, 36, 2, '#3a3a48');
    }
  };

  // A big knife stuck in the ground.
  E.Knife = class {
    constructor(x, G, h = 34) {
      this.x = x;
      this.G = G;
      this.h = h;
      this.layer = 'mid';
    }
    update(game) {
      const p = game.player;
      if (free(p) && S.overlap(p.box(), { x: this.x - 3, y: this.G - this.h, w: 6, h: this.h })) game.killPlayer('SLICED!');
    }
    draw(g) {
      const x = this.x, G = this.G, h = this.h;
      g.fillStyle = '#d8e0f0';
      g.beginPath();
      g.moveTo(x - 4, G);
      g.lineTo(x - 4, G - h + 8);
      g.lineTo(x, G - h);
      g.lineTo(x + 4, G - h + 10);
      g.lineTo(x + 4, G);
      g.fill();
      r(g, x - 1, G - h + 6, 1, h - 8, '#ffffff');
      r(g, x - 7, G - 4, 14, 3, '#5a3a20');
    }
  };

  // A big box covered in knives. Only a small patch of its top is safe to stand on.
  E.KnifeBox = class {
    constructor(x1, x2, top, bottom, safe) {
      this.x1 = x1;
      this.x2 = x2;
      this.x = (x1 + x2) / 2;
      this.top = top;
      this.bottom = bottom;
      this.safe = safe; // [sx1, sx2] on the top
      this.solid = { x: x1, y: top, w: x2 - x1, h: bottom - top, look: 'none', active: true };
      this.solids = [this.solid];
      this.zones = [
        { x: x1, y: bottom, w: x2 - x1, h: 10 },
        { x: x1 - 9, y: top + 8, w: 9, h: bottom - top + 2 },
        { x: x2, y: top + 8, w: 9, h: bottom - top + 2 },
        { x: x1, y: top - 9, w: safe[0] - x1, h: 9 },
        { x: safe[1], y: top - 9, w: x2 - safe[1], h: 9 },
      ];
      this.layer = 'mid';
    }
    update(game) {
      const p = game.player;
      if (!free(p)) return;
      const b = p.box();
      for (const z of this.zones) if (z.w > 0 && S.overlap(b, z)) return game.killPlayer('SLICED!');
    }
    draw(g) {
      const { x1, x2, top, bottom, safe } = this;
      r(g, x1, top, x2 - x1, bottom - top, '#4a3a2a');
      for (let y = top + 6; y < bottom; y += 12) r(g, x1, y, x2 - x1, 1, '#3a2a1a');
      const blade = (x, y, dx, dy) => {
        g.fillStyle = '#d8e0f0';
        g.beginPath();
        g.moveTo(x - dy * 3, y - dx * 3);
        g.lineTo(x + dx * 9, y + dy * 9);
        g.lineTo(x + dy * 3, y + dx * 3);
        g.fill();
      };
      for (let x = x1 + 4; x < x2; x += 10) {
        blade(x, bottom, 0, 1);
        if (x < safe[0] - 3 || x > safe[1] + 3) blade(x, top, 0, -1);
      }
      for (let y = top + 12; y < bottom; y += 10) {
        blade(x1, y, -1, 0);
        blade(x2, y, 1, 0);
      }
      r(g, safe[0], top, safe[1] - safe[0], 2, '#9cff4a');
    }
  };

  // A spike that keeps popping out of a surface.
  E.PopSpike = class {
    constructor(x, y, period = 100, outFor = 45) {
      this.x = x;
      this.y = y;
      this.period = period;
      this.outFor = outFor;
      this.t = 0;
      this.layer = 'mid';
    }
    out() {
      const c = this.t % this.period;
      return c < this.outFor ? Math.min(1, c / 4, (this.outFor - c) / 4) : 0;
    }
    update(game) {
      this.t++;
      const p = game.player, o = this.out();
      if (o > 0.5 && free(p) && S.overlap(p.box(), { x: this.x - 3, y: this.y - 22 * o, w: 6, h: 22 * o })) game.killPlayer('SPIKED!');
    }
    draw(g) {
      const o = this.out();
      if (o <= 0) {
        r(g, this.x - 4, this.y - 1, 8, 1, '#8a8aa0');
        return;
      }
      g.fillStyle = '#e8ecf8';
      g.beginPath();
      g.moveTo(this.x - 4, this.y);
      g.lineTo(this.x, this.y - 22 * o);
      g.lineTo(this.x + 4, this.y);
      g.fill();
    }
  };

  // Quicksand: you sink while you stand on it. Little hops keep you up.
  E.Quicksand = class {
    constructor(x1, x2, G) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.x = this.x1;
      this.G = G;
      this.sink = 0;
      this.on = false;
      this.prevX = 0;
      this.layer = 'front';
    }
    update(game) {
      const p = game.player;
      const inside = p.x > this.x1 + 2 && p.x < this.x2 - 2 && Math.abs(p.y - this.G) < 40;
      if (!inside || p.state === 'dead') {
        this.sink = Math.max(0, this.sink - 0.2);
        this.on = false;
        return;
      }
      if (this.on && p.vy < -3) p.vy = -3.2; // only little hops out of quicksand
      if (this.on) p.x = this.prevX + S.clamp(p.x - this.prevX, -0.7, 0.7);
      if (free(p) && p.vy >= 0 && p.y >= this.G + this.sink - 0.5) {
        p.y = this.G + this.sink;
        p.vy = 0;
        p.onGround = true;
        this.on = true;
        this.sink += 0.12;
        if (game.t % 30 === 0) game.showHint('QUICKSAND! HOP, HOP, HOP!', 40);
        if (this.sink > 26) {
          this.sink = 0;
          this.on = false;
          game.killPlayer('SWALLOWED!');
          return;
        }
      } else {
        this.on = false;
        this.sink = Math.max(0, this.sink - 0.05);
      }
      this.prevX = p.x;
    }
    draw(g, game) {
      const t = game.t;
      r(g, this.x1, this.G, this.x2 - this.x1, 32, '#c8a058');
      for (let x = this.x1; x < this.x2; x += 6) r(g, x, this.G + Math.round(Math.sin(t * 0.05 + x * 0.2)), 4, 1, '#e8c878');
      for (let k = 0; k < 5; k++) r(g, this.x1 + ((k * 41 + t * 0.2) % (this.x2 - this.x1)), this.G + 8 + k * 4, 3, 2, '#a88038');
    }
  };

  // The avocado. It does nothing at all, very loudly.
  E.Avocado = class {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.taken = false;
      this.layer = 'mid';
    }
    update(game) {
      if (this.taken) return;
      const p = game.player;
      if (p.state !== 'dead' && S.circleRect(this.x, this.y, 8, p.box())) {
        this.taken = true;
        S.audio.play('cheer');
        game.shout('AVOCADO', ['#c8e86a', '#3a8a1a', '#1a3a0a'], 150);
      }
    }
    draw(g, game) {
      if (this.taken) return;
      S.art.glow(g, this.x, this.y, 16, 'rgba(200,232,106,0.5)');
      g.save();
      g.translate(this.x, this.y + Math.sin(game.t * 0.08) * 2);
      g.scale(1.3, 1.3);
      S.art.drawItem(g, 'avocado', 0, 0, game.t);
      g.restore();
    }
  };

  // A glowing orb: land on it and it fires you upwards.
  E.Orb = class {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.pop = 0;
      this.layer = 'mid';
    }
    update(game) {
      if (this.pop > 0) this.pop--;
      const p = game.player;
      if (free(p) && p.vy > 0 && S.circleRect(this.x, this.y, 9, p.box())) {
        p.vy = -9.2;
        p.jumped = false;
        p.airJumps = p.canDouble ? 1 : 0;
        p.onGround = false;
        this.pop = 12;
        S.audio.play('boing');
        game.spawn(this.x, this.y, 12, { color: '#ffe14f', life: 18, spread: 2 });
      }
    }
    draw(g, game) {
      const rad = 8 + (this.pop > 0 ? 3 : Math.sin(game.t * 0.15));
      S.art.glow(g, this.x, this.y, 20, 'rgba(255,225,79,0.6)');
      g.fillStyle = '#ffe14f';
      g.beginPath();
      g.arc(this.x, this.y, rad, 0, Math.PI * 2);
      g.fill();
      r(g, this.x - 3, this.y - 4, 3, 3, '#ffffff');
    }
  };

  // Angry chickens below the orbs. Fall in and they eat you.
  E.Chickens = class {
    constructor(x1, x2, G) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.x = (this.x1 + this.x2) / 2;
      this.G = G;
      this.flock = [];
      for (let k = 0; k < 9; k++) this.flock.push({ x: this.x1 + 20 + S.hash(k) * (this.x2 - this.x1 - 40), ph: k * 1.7 });
      this.layer = 'mid';
    }
    update(game) {
      for (const c of this.flock) c.x = S.clamp(c.x + Math.sin(game.t * 0.03 + c.ph) * 0.8, this.x1 + 10, this.x2 - 10);
      const p = game.player;
      if (free(p) && p.x > this.x1 && p.x < this.x2 && p.y > this.G - 24 && p.y < this.G + 10) {
        S.audio.play('cluck');
        game.killPlayer('EATEN BY CHICKENS!');
      }
      if (game.t % 90 === 0 && Math.abs(p.y - this.G) < 220 && Math.abs(p.x - this.x) < 500) S.audio.play('cluck');
    }
    draw(g, game) {
      const t = game.t;
      for (const c of this.flock) {
        const x = Math.round(c.x), G = this.G, peck = Math.floor((t + c.ph * 10) / 10) % 3 === 0 ? 2 : 0;
        const f = Math.sin(t * 0.03 + c.ph) > 0 ? 1 : -1;
        g.save();
        g.translate(x, G);
        g.scale(f, 1);
        r(g, -6, -10, 11, 7, '#f0f0f0');
        r(g, 2, -15 + peck, 5, 6, '#f0f0f0');
        r(g, 7, -13 + peck, 3, 2, '#ffb43f');
        r(g, 3, -18 + peck, 3, 3, '#ff2020');
        r(g, 4, -14 + peck, 1, 1, '#1a0a0a');
        r(g, 3, -15 + peck, 3, 1, '#ff2020'); // angry eyebrow
        r(g, -2, -3, 1, 3, '#ffb43f');
        r(g, 1, -3, 1, 3, '#ffb43f');
        g.restore();
      }
    }
  };

  // Nails on the road: deadly to walk on (the taxi's tyres are fine).
  E.Nails = class {
    constructor(x1, x2, G) {
      this.x1 = Math.min(x1, x2);
      this.x2 = Math.max(x1, x2);
      this.x = this.x1;
      this.G = G;
      this.layer = 'mid';
    }
    update(game) {
      const p = game.player;
      if (free(p) && p.x > this.x1 && p.x < this.x2 && p.y > this.G - 4 && p.y < this.G + 10) game.killPlayer('NAILED IT... OUCH!');
    }
    draw(g) {
      for (let x = this.x1; x < this.x2; x += 5) {
        r(g, x, this.G - 4 - ((x * 7) % 3), 1, 4, '#c8ccd8');
        r(g, x - 1, this.G - 5 - ((x * 7) % 3), 3, 1, '#8890a8');
      }
    }
  };

  // The yellow taxi. Land on its roof light to set it going. Move about and it tips:
  // half tilted, you can reach the diamond; past 70 degrees you slide off.
  E.Taxi = class {
    constructor(o) {
      Object.assign(this, o); // x, G, dir, stopX (world), game-wide refs
      this.home = this.x;
      this.seg = { x1: 0, y1: 0, x2: 1, y2: 0 };
      this.layer = 'mid';
      this.reset();
    }
    reset() {
      this.x = this.home;
      this.th = 0;
      this.om = 0;
      this.state = 'parked'; // parked, driving, stopped
      this.carrying = false;
      this.wasGround = true;
      this.dist = 0;
      this.place();
    }
    roofPt(lx) {
      const c = Math.cos(this.th), s = Math.sin(this.th);
      return { x: this.x + lx * c + 34 * s, y: this.G + lx * s - 34 * c };
    }
    place() {
      const a = this.roofPt(-34), b = this.roofPt(34);
      const [p, q] = a.x <= b.x ? [a, b] : [b, a];
      Object.assign(this.seg, { x1: p.x, y1: p.y, x2: q.x, y2: q.y });
    }
    onRoof(p) {
      if (p.x < this.seg.x1 - 1 || p.x > this.seg.x2 + 1 || !p.onGround) return false;
      return Math.abs(p.y - S.T.segY(this.seg, p.x)) < 2.5;
    }
    update(game) {
      const p = game.player;
      const on = p.state === 'normal' && this.onRoof(p);
      // tipping: your weight off-centre tilts the taxi (measured along the roof)
      this.lx = on ? (p.x - this.x - 34 * Math.sin(this.th)) / Math.cos(this.th) : 0;
      const d = this.lx;
      const target = S.clamp(d * 0.036, -1.5, 1.5);
      this.om += (target - this.th) * 0.012;
      this.om *= 0.88;
      this.th += this.om;
      const oldX = this.x;
      if (this.state === 'driving') {
        this.x += this.dir * 1.1;
        this.dist += 1.1;
        if (game.t % 10 === 0) S.audio.play('engine');
        if ((this.dir > 0 && this.x >= this.stopX) || (this.dir < 0 && this.x <= this.stopX)) {
          this.state = 'stopped';
          if (this.onStop) this.onStop(game);
        }
      }
      this.place();
      if (on) {
        p.x += this.x - oldX;
        if (Math.abs(this.th) > 0.45) p.x += Math.sin(this.th) * 0.45; // past about 26 degrees you start to slide
        p.y = S.T.segY(this.seg, p.x);
        if (Math.abs(this.th) > 0.5 && game.t % 40 === 0) game.showHint('CAREFUL! THE TAXI IS TIPPING', 40);
        if (Math.abs(this.th) > 1.22) {
          game.killPlayer('SLID OFF THE TAXI!');
          return;
        }
        // landing on the roof light starts the taxi
        if (this.state === 'parked' && !this.wasGround && Math.abs(p.x - this.x) < 9) {
          this.state = 'driving';
          S.audio.play('start');
          game.showHint('STAND STILL IN THE MIDDLE. THE TAXI TIPS IF YOU MOVE!', 200);
        }
      }
      this.wasGround = on;
      this.carrying = on;
      game.friendsHidden = this.state !== 'stopped' && (on || this.state === 'driving');
    }
    draw(g, game) {
      const t = game.t;
      g.save();
      g.translate(this.x, this.G);
      g.rotate(this.th);
      // wheels
      for (const wx of [-22, 22]) {
        g.fillStyle = '#16161e';
        g.beginPath();
        g.arc(wx, -6, 6, 0, Math.PI * 2);
        g.fill();
        r(g, wx - 2, -8, 4, 4, '#8890a8');
      }
      r(g, -36, -24, 72, 14, '#ffd21f');
      r(g, -26, -34, 52, 11, '#ffd21f');
      r(g, -36, -24, 72, 2, '#fff08a');
      r(g, -22, -32, 20, 8, '#4a6a8a');
      r(g, 2, -32, 20, 8, '#4a6a8a');
      // friends riding inside
      if (game.friendsHidden) game.friends.slice(0, 4).forEach((c, k) => S.art.drawFace(g, c, -17 + k * 11, -31));
      for (let x = -34; x < 34; x += 8) r(g, x, -18, 4, 4, (x / 8) % 2 ? '#1a1a22' : '#ffd21f');
      r(g, 34, -20, 3, 4, '#ffffff');
      r(g, -37, -20, 2, 4, '#ff4f4f');
      // the roof light (the block you land on)
      r(g, -7, -40, 14, 6, this.state === 'parked' && Math.floor(t / 12) % 2 ? '#ffffff' : '#ff4f4f');
      S.art.text(g, 'TAXI', 0, -39, { align: 'center', color: '#1a1a22' });
      g.restore();
      if (this.state === 'parked' && Math.floor(t / 20) % 2 === 0) S.art.text(g, 'LAND ON THE LIGHT!', this.x, this.G - 62, { align: 'center', color: '#ffe14f', shadow: '#000' });
      // tilt gauge
      if (this.carrying) {
        const deg = Math.round(Math.abs(this.th) * 57.3);
        S.art.text(g, deg + ' DEGREES', this.x, this.G - 78, { align: 'center', color: deg > 55 ? '#ff4f4f' : deg > 25 ? '#ffe14f' : '#9cff4a', shadow: '#000' });
      }
    }
  };

  // Evil Santa guards his bag of presents. Distract him with mistletoe (X near him), then take the bag.
  E.Santa = class {
    constructor(o) {
      Object.assign(this, o); // x, G, dir, bag (Pickup)
      this.home = this.x;
      this.solid = { x: this.x - 16, y: this.G - 60, w: 32, h: 60, look: 'none', active: true };
      this.solids = [this.solid];
      this.layer = 'mid';
      this.reset();
    }
    reset() {
      this.x = this.home;
      this.state = 'guard'; // guard, smitten, robbed
      this.t = 0;
      this.smitT = 0;
      this.coal = [];
      this.solid.active = true;
      this.solid.x = this.x - 16;
    }
    onUse(game, p) {
      if (p.item !== 'mistletoe' || this.state !== 'guard' || Math.abs(p.x - this.x) > 70 || Math.abs(p.y - this.G) > 30) return false;
      p.item = null;
      this.state = 'smitten';
      this.smitT = 0;
      this.solid.active = false;
      S.audio.play('cheer');
      game.shout('MISTLETOE!', ['#3cc864', '#ff3a3a'], 100);
      game.showHint('SANTA IS DISTRACTED! GRAB THE BAG OF PRESENTS!', 220);
      return true;
    }
    update(game) {
      const p = game.player;
      this.t++;
      for (const c of this.coal) {
        c.x += c.vx;
        c.vy += 0.12;
        c.y += c.vy;
        if (free(p) && p.invulnT === 0 && S.circleRect(c.x, c.y, 4, p.box())) {
          c.y = 9999;
          game.playerHit(Math.sign(c.vx));
        }
      }
      this.coal = this.coal.filter((c) => c.y < this.G + 10);
      if (this.state === 'guard') {
        const near = Math.abs(p.x - this.x) < 300 && Math.abs(p.y - this.G) < 80;
        if (near && this.t % 100 === 0) {
          const dx = p.x - this.x;
          this.coal.push({ x: this.x + Math.sign(dx) * 14, y: this.G - 50, vx: S.clamp(dx / 50, -3, 3), vy: -3.5 });
          S.audio.play('hoho');
        }
        if (free(p) && p.invulnT === 0 && S.overlap(p.box(), { x: this.x - 20, y: this.G - 60, w: 40, h: 60 })) game.playerHit(p.x < this.x ? -1 : 1);
      } else if (this.state === 'smitten') {
        this.smitT++;
        if (this.bag.gone && p.item === 'presents') {
          this.state = 'robbed';
          S.audio.play('hoho');
          game.shout('NOOOO!', ['#ff3a3a', '#ffffff'], 90);
          game.showHint('RUN TO YOUR FRIENDS WITH THE PRESENTS!', 220);
        }
      }
    }
    draw(g, game) {
      const t = game.t, x = Math.round(this.x), G = this.G;
      const dance = this.state === 'smitten' ? Math.sin(t * 0.2) * 3 : 0;
      const f = this.state === 'smitten' ? -this.dir : this.dir * -1;
      g.save();
      g.translate(x, G);
      g.scale(f, 1);
      r(g, -10, -10, 8, 10, '#1a1a1a');
      r(g, 2, -10, 8, 10, '#1a1a1a');
      r(g, -16, -44 + dance, 32, 34, '#c8202a');
      r(g, -16, -24 + dance, 32, 4, '#1a1a1a');
      r(g, -3, -25 + dance, 6, 6, '#ffd21f');
      r(g, -16, -44 + dance, 32, 3, '#ffffff');
      r(g, -9, -58 + dance, 18, 14, '#f7c48b');
      r(g, -11, -50 + dance, 22, 10, '#ffffff'); // beard
      r(g, -10, -64 + dance, 20, 6, '#c8202a');
      r(g, -12, -59 + dance, 24, 3, '#ffffff');
      r(g, 8, -68 + dance, 4, 4, '#ffffff');
      // eyes: wild when guarding, hearts when smitten
      if (this.state === 'smitten') {
        r(g, -6, -55 + dance, 3, 3, '#ff4fd8');
        r(g, 3, -55 + dance, 3, 3, '#ff4fd8');
        if (t % 30 < 15) S.art.text(g, '<3', 0, -80, { align: 'center', color: '#ff4fd8' });
      } else {
        r(g, -6, -56 + dance, 4, 3, '#ffffff');
        r(g, 2, -56 + dance, 4, 3, '#ffffff');
        r(g, -5, -55 + dance, 2, 2, '#ff2020');
        r(g, 3, -55 + dance, 2, 2, '#ff2020');
        r(g, -7, -58 + dance, 5, 1, '#1a1a1a');
        r(g, 2, -58 + dance, 5, 1, '#1a1a1a');
      }
      if (this.state === 'robbed') r(g, -4, -46, 8, 2, '#1a1a1a');
      g.restore();
      if (this.state === 'smitten') {
        // he dances under the mistletoe he is holding up
        g.save();
        g.translate(x, G - 80);
        S.art.drawItem(g, 'mistletoe', 0, 0, t);
        g.restore();
      }
      for (const c of this.coal) r(g, Math.round(c.x) - 3, Math.round(c.y) - 3, 6, 6, '#2a2a2a');
      if (this.state === 'guard' && Math.floor(t / 30) % 2) S.art.text(g, 'EVIL SANTA', x, G - 86, { align: 'center', color: '#ff3a3a', shadow: '#000' });
    }
  };

  // The party: bring the presents to your friends.
  E.Party = class {
    constructor(x, G) {
      this.x = x;
      this.G = G;
      this.done = false;
      this.layer = 'back';
    }
    update(game) {
      if (this.done) return;
      const p = game.player;
      if (!free(p) || Math.abs(p.x - this.x) > 30 || Math.abs(p.y - this.G) > 4) return;
      if (p.item !== 'presents') {
        game.showHint('YOUR FRIENDS ARE WAITING FOR THE PRESENTS!', 30);
        return;
      }
      this.done = true;
      p.item = null;
      game.shout('HAPPY ENDING!', ['#ffe14f', '#ff4fd8'], 200);
      for (let k = 0; k < 8; k++) game.spawn(this.x, this.G - 40, 14, { color: ['#ff4fd8', '#ffe14f', '#4fd8ff', '#9cff4a'][k % 4], life: 60, spread: 3.5 });
      game.complete();
    }
    draw(g, game) {
      const t = game.t, x = this.x, G = this.G;
      r(g, x - 30, G - 14, 60, 3, '#c8873a');
      r(g, x - 26, G - 11, 3, 11, '#8a5a2a');
      r(g, x + 23, G - 11, 3, 11, '#8a5a2a');
      r(g, x - 10, G - 24, 20, 10, '#ff4fd8');
      r(g, x - 10, G - 20, 20, 2, '#ffe14f');
      for (let k = 0; k < 5; k++) {
        const bx = x - 40 + k * 20, by = G - 70 - Math.sin(t * 0.05 + k) * 4;
        g.fillStyle = ['#ff4fd8', '#ffe14f', '#4fd8ff', '#9cff4a', '#ff8a1f'][k];
        g.beginPath();
        g.ellipse(bx, by, 7, 9, 0, 0, Math.PI * 2);
        g.fill();
        r(g, bx, by + 9, 1, 30, '#d8d0ff');
      }
      S.art.text(g, 'PARTY!', x, G - 100, { scale: 2, align: 'center', color: `hsl(${(t * 4) % 360},100%,65%)`, shadow: '#000' });
    }
  };
})();
