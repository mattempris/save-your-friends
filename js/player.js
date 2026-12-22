'use strict';
// Player: state machine and physics.
// States: normal (run/jump/fall/jetpack), knock, climb (ladder or cliff), hang (rope), vine (swinging),
// ride (boat, roller coaster, truck, carriage), swim (the fish in a lake), slide, pull, dead.

(function () {
  const S = SYF;
  const HW = S.PLAYER_HW, H = S.PLAYER_H;
  const RUN = 1.8, SUPER = 4.6, GRAV = 0.35, JUMP = 6.2, MAXFALL = 7, CLIMB = 1.4, HANG = 1.3;
  const FUEL = 190; // enough to clear the fire pit, not enough to skip the blade
  S.PHYS = { RUN, SUPER, GRAV, JUMP };

  class Player {
    constructor(x, y, facing) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.h = H;
      this.facing = facing;
      this.state = 'normal';
      this.stateT = 0;
      this.onGround = true;
      this.item = null;
      this.speedT = 0;
      this.tox = 0;
      this.invulnT = 0;
      this.animT = 0;
      this.coyote = 0;
      this.jumpBuf = 0;
      this.jumped = false;
      this.regrabT = 0;
      this.ladderCd = 0;
      this.fuel = FUEL;
      this.shootCd = 0;
      this.digCd = 0;
      this.digT = 0;
      this.knockT = 0;
      this.muzzleT = 0;
      this.thrusting = false;
      this.ref = null;
      this.slide = null;
      this.lastGroundX = x;
      this.canDouble = false; // the flower's double jump (Level 2)
      this.airJumps = 0;
      this.aim = -0.35; // bow angle in radians, negative is up
      this.draw = 0; // bow draw-back, 0..1
      this.drawing = false;
      this.flingT = 0; // frames of kept momentum after letting go of a vine
      this.vehicle = null;
      this.lastVine = null;
      this.lastVineT = 0;
      this.vineD = 0;
      this.swimCd = 0;
      this.moonT = 0; // low gravity from a mystery box
      this.bigT = 0; // giant mode from a mystery box (looks only)
      this.masked = false; // wearing a gas mask without holding it (Level 4)
      this.lastGroundY = y;
    }

    get floor() {
      return S.floorOf(this.y);
    }

    box(x = this.x, y = this.y) {
      if (this.state === 'swim') return { x: x - 11, y: y - 9, w: 22, h: 9 }; // lying flat in the water
      return { x: x - HW, y: y - H, w: HW * 2, h: H };
    }

    get pose() {
      switch (this.state) {
        case 'climb': return 'climb';
        case 'hang': return 'hang';
        case 'vine': return 'hang';
        case 'ride': return 'idle';
        case 'swim': return 'swim';
        case 'slide': return 'slide';
        case 'pull': return 'pull';
        case 'dead': return 'dead';
      }
      if (this.digT > 0) return 'dig';
      if (!this.onGround) return this.thrusting ? 'fly' : this.vy < 0 ? 'jump' : 'fall';
      return Math.abs(this.vx) > 0.3 ? 'run' : 'idle';
    }

    toNormal(grounded) {
      this.state = 'normal';
      this.ref = null;
      this.onGround = grounded;
      this.vy = 0;
      this.airJumps = this.canDouble ? 1 : 0;
    }

    knock(dir, big = true) {
      if (this.state === 'dead' || this.state === 'slide' || this.state === 'ride') return;
      this.drawing = false;
      this.state = 'knock';
      this.ref = null;
      this.knockT = big ? 26 : 14;
      this.vx = dir * (big ? 2.8 : 2.2);
      this.vy = big ? -3.2 : -2;
      this.onGround = false;
      if (big) this.invulnT = 90;
    }

    update(game) {
      const w = game.world;
      this.animT++;
      if (this.invulnT > 0) this.invulnT--;
      if (this.speedT > 0) this.speedT--;
      if (this.regrabT > 0) this.regrabT--;
      if (this.ladderCd > 0) this.ladderCd--;
      if (this.shootCd > 0) this.shootCd--;
      if (this.digCd > 0) this.digCd--;
      if (this.digT > 0) this.digT--;
      if (this.muzzleT > 0) this.muzzleT--;
      if (this.lastVineT > 0) this.lastVineT--;
      if (this.swimCd > 0) this.swimCd--;
      if (this.moonT > 0) this.moonT--;
      if (this.bigT > 0) this.bigT--;
      this.thrusting = false;

      switch (this.state) {
        case 'normal':
          this.updNormal(game, true);
          break;
        case 'knock':
          this.knockT--;
          this.updNormal(game, false);
          if ((this.knockT <= 0 && this.onGround) || this.knockT < -90) this.state = 'normal';
          break;
        case 'climb':
          this.updClimb(game);
          break;
        case 'hang':
          this.updHang(game);
          break;
        case 'vine':
          this.updVine(game);
          break;
        case 'ride':
          this.vx = 0;
          this.vy = 0;
          if (this.vehicle) this.vehicle.carry(game, this);
          break;
        case 'slide':
          this.updSlide(game);
          break;
        case 'swim':
          this.updSwim(game);
          break;
        case 'pull':
          this.stateT--;
          this.vx = 0;
          if (this.stateT <= 0) this.toNormal(true);
          break;
        case 'dead':
          this.stateT--;
          this.vx = 0;
          if (this.stateT <= 0) game.respawnAtCheckpoint();
          break;
      }
      if (this.state === 'normal' && this.onGround) {
        this.lastGroundX = this.x;
        this.lastGroundY = this.y;
      }
      void w;
    }

    updNormal(game, control) {
      const w = game.world, inp = S.input;
      const L = control && inp.held('left'), R = control && inp.held('right');
      const dirIn = (R ? 1 : 0) - (L ? 1 : 0);
      if (dirIn) this.facing = dirIn;
      const top = this.speedT > 0 ? SUPER : RUN;
      if (control) {
        const acc = this.onGround ? (this.speedT > 0 ? 0.5 : 0.35) : 0.22;
        const dec = this.onGround ? 0.4 : 0.06;
        if (this.flingT > 0) this.flingT--;
        else this.vx = S.approach(this.vx, dirIn * top, dirIn ? acc : dec);
        if (this.drawing && this.onGround) this.vx = S.approach(this.vx, 0, 0.5); // stand still to shoot
      }
      if (this.onGround) this.flingT = 0;

      // ---- interactions ----
      if (control && this.interact(game, dirIn)) return;

      // ---- jump ----
      if (control && inp.hit('jump')) this.jumpBuf = 7;
      else if (this.jumpBuf > 0) this.jumpBuf--;
      if (this.onGround) this.coyote = 6;
      else if (this.coyote > 0) this.coyote--;
      if (this.jumpBuf > 0 && this.coyote > 0) {
        this.vy = -JUMP;
        this.onGround = false;
        this.coyote = 0;
        this.jumpBuf = 0;
        this.jumped = true;
        S.audio.play('jump');
      } else if (control && inp.hit('jump') && !this.onGround && this.airJumps > 0 && this.item !== 'jetpack') {
        // the flower's double jump (never slows a bigger bounce)
        this.vy = Math.min(this.vy, -JUMP * 0.88);
        this.airJumps--;
        this.jumpBuf = 0;
        this.jumped = true;
        this.flingT = 0;
        S.audio.play('jump2');
        game.spawn(this.x, this.y - 2, 10, { color: Math.random() < 0.5 ? '#ff4fd8' : '#ffe14f', life: 18, spread: 1.6, vy: 1 });
      }
      const holdJump = control && inp.held('jump');

      // ---- horizontal ----
      this.moveX(w, this.vx);

      // ---- vertical ----
      if (this.onGround && this.vy >= 0) {
        const gy = S.T.groundNear(w, this.x, this.y);
        if (gy !== null) {
          this.y = gy;
          this.vy = 0;
        } else {
          this.onGround = false;
        }
      } else {
        this.onGround = false;
        if (this.item === 'jetpack' && holdJump && this.fuel > 0) {
          // keep the jump's launch speed, then thrust holds a steady climb
          this.vy = this.vy < -2.6 ? this.vy + GRAV : Math.max(this.vy - 0.62, -2.6);
          this.fuel--;
          this.thrusting = true;
          if (game.t % 2 === 0)
            game.spawn(this.x - this.facing * 6, this.y - 4, 1, { color: Math.random() < 0.5 ? '#ffcf3f' : '#ff5a1f', vy: 1.5, life: 18, spread: 0.6 });
        } else {
          this.vy = Math.min(this.vy + (this.moonT > 0 ? GRAV * 0.45 : GRAV), MAXFALL);
          if (this.jumped && !holdJump && this.vy < -2.4 && this.state === 'normal') this.vy = -2.4;
        }
        const prevY = this.y;
        this.y += this.vy;
        if (this.vy < 0) {
          const c = S.T.ceiling(w, this.x, prevY - H, this.y - H);
          if (c !== null) {
            this.y = c + H;
            this.vy = 0;
          }
        } else {
          const land = S.T.landing(w, this.x, prevY, this.y);
          if (land !== null) {
            if (this.vy > 4) S.audio.play('land');
            // some floors squish you if you drop too far in one go
            const fl = game.world.floors[game.curFloor];
            if (fl && fl.squishDrop && land - this.lastGroundY > fl.squishDrop && this.state === 'normal') {
              this.y = land;
              game.killPlayer('SQUISHED!');
              return;
            }
            this.y = land;
            this.vy = 0;
            this.onGround = true;
            this.jumped = false;
          } else if (this.regrabT === 0) {
            // catch a rope while falling
            const hp = prevY - H - 2, hn = this.y - H - 2;
            for (const rope of w.ropes) {
              if (this.x >= rope.x1 - 2 && this.x <= rope.x2 + 2 && hp <= rope.y && hn >= rope.y) {
                this.state = 'hang';
                this.ref = rope;
                this.y = rope.y + H + 2;
                this.vx = 0;
                this.vy = 0;
                this.x = S.clamp(this.x, rope.x1, rope.x2);
                S.audio.play('pickup');
                break;
              }
            }
          }
        }
      }
      if (this.onGround) {
        this.fuel = FUEL;
        this.jumped = false;
        this.airJumps = this.canDouble ? 1 : 0;
      }
      // catch a swinging vine (rising or falling)
      if (this.state === 'normal' && !this.onGround && this.regrabT === 0 && w.vines.length) {
        const hit = S.T.vineAt(w, this.x, this.y - H - 2, game.t, this.lastVineT > 0 ? this.lastVine : null);
        if (hit) this.grabVine(hit.vine, hit.d);
      }
      if (this.y > S.WORLD_H + 50) game.respawnAtCheckpoint();
    }

    // Returns true when an interaction took over this frame.
    interact(game, dirIn) {
      const w = game.world, inp = S.input;
      const up = inp.held('up'), down = inp.held('down');

      // bow: hold X to draw back (longer = further), ^ | to aim, let go to shoot
      const bow = this.item === 'bow' || this.item === 'dbow';
      if (!bow) this.drawing = false;
      else if (this.shootCd === 0) {
        if (inp.held('action')) {
          if (!this.drawing) {
            this.drawing = true;
            this.draw = 0;
            S.audio.play('draw');
          }
          this.draw = Math.min(1, this.draw + 1 / 50);
          if (up) this.aim = Math.max(-1.25, this.aim - 0.035);
          if (down) this.aim = Math.min(0.7, this.aim + 0.035);
        } else if (this.drawing) {
          this.drawing = false;
          this.shootCd = 10;
          if (this.draw > 0.12) game.bullets.push(this.arrow());
          this.draw = 0;
        }
      }

      // ladders
      if (up && this.ladderCd === 0 && !this.drawing) {
        const L = S.T.ladderAt(w, this.x, this.y);
        if (L && this.y > L.top + 0.5) {
          this.startClimb(L);
          return true;
        }
      }
      if (down && this.onGround && this.ladderCd === 0 && !this.drawing) {
        const L = S.T.ladderTopAt(w, this.x, this.y);
        if (L) {
          this.startClimb(L);
          return true;
        }
      }

      // cliff wall (needs the grapple sickle)
      const C = S.T.wallNear(w, this.x, this.y);
      if (C && this.onGround && (inp.hit('action') || up || (dirIn === C.side && Math.abs(this.x - C.px) < 1.5))) {
        if (this.item === 'sickle') {
          if (inp.hit('action') || up) {
            S.audio.play('pickup');
            game.spawn(C.faceX, this.y - 30, 6, { color: '#d8e0f0', life: 14 });
            this.startClimb(C);
            return true;
          }
        } else {
          game.showHint('TOO STEEP! YOU NEED THE GRAPPLE');
        }
      }

      if (inp.hit('action') && this.onGround) {
        // pulley handle
        for (const e of w.entities) {
          if (e.isCage && Math.abs(this.x - e.handleX) < 14 && e.canPull()) {
            this.x = e.handleX;
            this.facing = Math.sign(e.x + e.w / 2 - e.handleX) || 1;
            this.state = 'pull';
            this.stateT = 34;
            this.vx = 0;
            e.pull(game);
            return true;
          }
        }
      }

      // tools used on something nearby (shears, bucket)
      if (inp.hit('action') && this.item && !S.art.WEAPONS.has(this.item)) {
        for (const e of w.entities) if (e.onUse && e.onUse(game, this)) return true;
      }

      // shovel: dig while holding X
      if (this.item === 'shovel' && inp.held('action') && this.digCd === 0) {
        let rect;
        if (down) rect = { x: this.x - HW, y: this.y + 1, w: HW * 2, h: 6 };
        else if (up) rect = { x: this.x - HW, y: this.y - H - 7, w: HW * 2, h: 6 };
        else rect = { x: this.facing > 0 ? this.x + HW + 1 : this.x - HW - 7, y: this.y - H + 1, w: 6, h: H - 2 };
        const n = S.T.digRect(w, rect);
        this.digT = 10;
        if (n) {
          this.digCd = 6;
          S.audio.play('dig');
          game.spawn(rect.x + rect.w / 2, rect.y + rect.h / 2, 6, { color: '#8a5a2a', life: 22, spread: 1.6, grav: 0.15 });
          if (down) this.onGround = false;
        } else {
          this.digCd = 5;
          if (!w.grid || this.x < w.grid.x0 - 20 || this.x > w.grid.x0 + w.grid.cols * w.grid.size + 20)
            game.showHint('NOTHING TO DIG HERE');
        }
      }

      // pistol
      if (this.item === 'pistol' && inp.hit('action') && this.shootCd === 0) {
        this.shootCd = 14;
        this.muzzleT = 4;
        game.bullets.push({ x: this.x + this.facing * 13, y: this.y - 12, vx: this.facing * 5.5, life: 75 });
        S.audio.play('shoot');
      }
      return false;
    }

    // Arrow leaving the bow at the current aim and draw.
    arrow() {
      const speed = 3 + 6 * this.draw;
      const ca = Math.cos(this.aim), sa = Math.sin(this.aim);
      S.audio.play('arrow');
      return {
        x: this.x + this.facing * (1 + ca * 14),
        y: this.y - 11 + sa * 14,
        vx: this.facing * ca * speed,
        vy: sa * speed,
        grav: 0.13,
        arrow: true,
        diamond: this.item === 'dbow',
        life: 220,
      };
    }

    grabVine(v, d) {
      this.state = 'vine';
      this.ref = v;
      this.vineD = S.clamp(d, 30, v.len - 2);
      this.vx = 0;
      this.vy = 0;
      this.onGround = false;
      this.flingT = 0;
      this.drawing = false;
      S.audio.play('pickup');
    }

    updVine(game) {
      const v = this.ref, inp = S.input, t = game.t;
      const ud = (inp.held('down') ? 1 : 0) - (inp.held('up') ? 1 : 0);
      this.vineD = S.clamp(this.vineD + ud * 0.9, 30, v.len - 2);
      const lr = (inp.held('right') ? 1 : 0) - (inp.held('left') ? 1 : 0);
      if (lr) this.facing = lr;
      const a = v.angle(t), da = v.omega(t);
      this.x = v.ax + Math.sin(a) * this.vineD;
      this.y = v.ay + Math.cos(a) * this.vineD + H + 2;
      if (t % 2) this.animT++;
      if (inp.hit('jump')) {
        // let go with the vine's swing speed plus a hop
        const tvx = Math.cos(a) * da * this.vineD, tvy = -Math.sin(a) * da * this.vineD;
        this.toNormal(false);
        this.vx = S.clamp(tvx * 1.1 + lr * 1.4, -4.2, 4.2);
        this.vy = Math.min(tvy, 0) - 3.6;
        this.flingT = 24;
        this.regrabT = 6;
        this.lastVine = v;
        this.lastVineT = 30;
        this.jumped = false;
        S.audio.play('jump');
      }
    }

    // The fish swims instead of splashing back to the bank.
    startSwim(water, game) {
      this.state = 'swim';
      this.ref = water;
      this.vx *= 0.5;
      this.vy = Math.max(0, this.vy) * 0.3;
      this.drawing = false;
      this.onGround = false;
      S.audio.play('splash');
      game.spawn(this.x, water.G + 8, 16, { color: '#9ae8ff', vy: -2, life: 24, spread: 2, grav: 0.15 });
      game.showHint('FISH CAN SWIM! JUMP AT THE FAR BANK TO HOP OUT', 160);
    }

    updSwim(game) {
      const inp = S.input, w = this.ref;
      const lr = (inp.held('right') ? 1 : 0) - (inp.held('left') ? 1 : 0);
      const ud = (inp.held('down') ? 1 : 0) - (inp.held('up') ? 1 : 0);
      if (lr) this.facing = lr;
      this.vx = S.approach(this.vx, lr * 1.9, 0.12);
      this.vy = S.approach(this.vy, ud ? ud * 1.4 : -0.3, 0.1);
      const surf = w.G + 12, bottom = w.G + 31;
      this.x = S.clamp(this.x + this.vx, w.x1 - 3, w.x2 + 3);
      this.y = S.clamp(this.y + this.vy, surf, bottom);
      if (lr || ud) this.animT++;
      if (game.t % 20 === 0) game.spawn(this.x + this.facing * 8, this.y - 6, 1, { color: '#bff4ff', vy: -0.6, life: 30, spread: 0.3, grav: -0.01 });
      // hop out at the surface
      if (inp.hit('jump') && this.y <= surf + 8) {
        this.toNormal(false);
        this.vy = -6.4;
        this.vx = this.facing * 1.8;
        this.jumped = false; // always a full hop out of the water
        this.swimCd = 24;
        S.audio.play('jump');
      }
    }

    startClimb(L) {
      this.state = 'climb';
      this.ref = L;
      this.vx = 0;
      this.vy = 0;
      this.onGround = false;
      this.x = L.kind === 'wall' ? L.px : L.x;
      if (L.kind === 'wall') this.facing = L.side;
    }

    updClimb(game) {
      const w = game.world, inp = S.input, L = this.ref;
      const up = inp.held('up'), down = inp.held('down');
      const dy = (down ? 1 : 0) - (up ? 1 : 0);
      this.y = S.clamp(this.y + dy * CLIMB, L.top, L.bottom);
      this.x = L.kind === 'wall' ? L.px : L.x;
      if (dy) this.animT++;
      else this.animT--;

      if (up && this.y <= L.top + 0.01) {
        if (L.kind === 'wall') {
          this.x = L.topX;
          this.y = L.top;
          this.toNormal(true);
          if (this.item === 'sickle') game.showHint('JUMP ONTO THE ROPE!');
          return;
        }
        if (L.exitTop) {
          this.y = L.top;
          this.toNormal(true);
          return;
        }
      }
      if (down && this.y >= L.bottom - 0.01) {
        this.y = L.bottom;
        this.toNormal(true);
        this.ladderCd = 10;
        return;
      }
      const lr = (inp.held('right') ? 1 : 0) - (inp.held('left') ? 1 : 0);
      if (lr && L.kind !== 'wall') {
        const rope = S.T.ropeAtHands(w, this.x, this.y - H - 2);
        if (rope) {
          this.state = 'hang';
          this.ref = rope;
          this.y = rope.y + H + 2;
          this.facing = lr;
          return;
        }
        if (this.y >= L.bottom - 0.5) {
          this.toNormal(true);
          this.facing = lr;
          this.ladderCd = 10;
          return;
        }
      }
      if (inp.hit('jump')) {
        this.toNormal(false);
        this.regrabT = 12;
        this.ladderCd = 20;
      }
    }

    updHang(game) {
      const w = game.world, inp = S.input, R = this.ref;
      const lr = (inp.held('right') ? 1 : 0) - (inp.held('left') ? 1 : 0);
      if (lr) {
        this.facing = lr;
        this.animT++;
      }
      this.vx = lr * HANG;
      this.x = S.clamp(this.x + this.vx, R.x1, R.x2);
      this.y = R.y + H + 2;
      const atEnd = (lr < 0 && this.x <= R.x1) || (lr > 0 && this.x >= R.x2);
      let ladder = null;
      for (const L of w.ladders) if (Math.abs(this.x - L.x) < 6 && Math.abs(this.y - L.top) < 3) ladder = L;
      if (ladder && (inp.held('down') || atEnd)) {
        this.startClimb(ladder);
        return;
      }
      if (inp.hit('jump') || inp.held('down')) {
        this.toNormal(false);
        this.vy = inp.hit('jump') ? -2.5 : 0;
        this.vx = lr * RUN;
        this.regrabT = 20;
      }
    }

    startSlide(game, slide) {
      this.state = 'slide';
      this.slide = slide;
      this.slideT = 0;
      this.ref = null;
      this.vx = 0;
      this.vy = 0;
      this.onGround = false;
      this.item = null;
      S.audio.play('slide');
    }

    updSlide(game) {
      const sl = this.slide;
      this.slideT = Math.min(1, this.slideT + 1 / 80);
      const p = S.bezier(sl.curve, this.slideT);
      const dx = p.x - this.x;
      if (Math.abs(dx) > 0.05) this.facing = Math.sign(dx);
      this.x = p.x;
      this.y = p.y;
      if (game.t % 2 === 0) game.spawn(this.x, this.y, 1, { color: '#ffe14f', life: 12, spread: 1 });
      if (this.slideT >= 1) {
        this.toNormal(true);
        this.facing = sl.exitDir;
        this.vx = sl.exitDir * RUN;
        game.reachFloor(sl.to);
      }
    }

    moveX(w, dx) {
      const n = Math.max(1, Math.ceil(Math.abs(dx) / 3));
      const sd = dx / n;
      for (let i = 0; i < n; i++) {
        this.x += sd;
        const s = S.T.hitSolid(w, this.box());
        if (s) {
          // step up onto small ledges (dug tile edges)
          if (this.onGround && s.y >= this.y - 9 && s.y < this.y && !S.T.hitSolid(w, this.box(this.x, s.y))) {
            this.y = s.y;
            continue;
          }
          this.x = sd > 0 ? s.x - HW - 0.01 : s.x + s.w + HW + 0.01;
          this.vx = 0;
          break;
        }
      }
      this.x = S.clamp(this.x, HW, S.WORLD_W - HW);
    }
  }

  S.Player = Player;
})();
