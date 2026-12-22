'use strict';
// Game: scene manager, run state, timer, camera, world rendering, boot.

(function () {
  const S = SYF;
  const r = S.art.rect;
  const inp = S.input;
  const VW = S.VIEW_W, VH = S.VIEW_H;

  const game = (S.game = {
    scene: 'loading',
    t: 0,
    TOX_MAX: 1.5,
    SPEED_T: 330,
    PENALTY: 5,
    loadProgress: 0,
    showBoxes: false,
    selectT: 0,
    level: 1,
    titleLevel: 1, // set from the saved flags once the game object exists
    friends: [],
    trail: [],
    trailIdle: 0,
    FOLLOW_GAP: 13, // trail samples (about 2 px each) between followers
    character: (() => {
      try {
        const c = localStorage.getItem('syf.character');
        if (S.art.CHARS[c]) return c;
      } catch (e) {
        /* storage blocked */
      }
      return 'dog';
    })(),

    // ---------- run lifecycle ----------
    // Highest level you can pick on the title screen.
    maxLevel() {
      if (S.DEBUG || S.loadFlag('beatLevel4') === true) return 5;
      if (S.loadFlag('beatLevel3') === true) return 4;
      if (S.loadFlag('beatLevel2') === true) return 3;
      if (S.loadFlag('hasFlower') === true) return 2;
      return 1;
    },
    level2Unlocked() {
      return this.maxLevel() >= 2;
    },

    // A random character that is not you and not already following you.
    pickFriend(exclude) {
      const pool = S.art.FRIENDS.filter((c) => c !== this.character && !exclude.includes(c));
      return pool[Math.floor(Math.random() * pool.length)];
    },

    newRun(level = this.level) {
      this.level = level;
      S.saveFlag('lastLevel', level);
      S.art.useLevel(level);
      const builders = { 1: S.buildLevel1, 2: S.buildLevel2, 3: S.buildLevel3, 4: S.buildLevel4, 5: S.buildLevel5 };
      this.world = (builders[level] || S.buildLevel1)();
      if (S.xmas) S.xmas.addPresents(this.world);
      const st = this.world.start;
      this.player = new S.Player(st.x, st.y, st.facing);
      this.player.char = this.character;
      this.player.canDouble = level >= 2; // the flower from Level 1
      this.hasKey = false;
      this.hasMap = false;
      this.mapShowT = 0;
      this.toxMax = this.TOX_MAX;
      // Level 2 starts with the friend saved at the end of Level 1 following you;
      // Level 3 with both friends saved so far.
      this.friends = [];
      const saved = level === 3 ? ['friend1', 'friend2'] : level === 2 ? ['friend1'] : [];
      for (const key of saved) {
        let f = S.loadFlag(key);
        if (!S.art.FRIENDS.includes(f) || f === this.character || this.friends.includes(f)) f = this.pickFriend(this.friends);
        this.friends.push(f);
      }
      // after Level 3 everyone has been saved, so the whole gang follows you
      if (level >= 4) this.friends = S.art.FRIENDS.filter((c) => c !== this.character);
      this.rescueChar = this.pickFriend(this.friends);
      // the big cage on Level 3 holds everyone else
      this.cageChars = S.art.FRIENDS.filter((c) => c !== this.character && !this.friends.includes(c));
      this.bonus = 0;
      this.bonusFlash = 0;
      this.bigText = null;
      this.friendsHidden = false;
      this.frames = 0;
      this.penalty = 0;
      this.penaltyFlash = 0;
      this.timerOn = false;
      this.finalTime = null;
      this.bullets = [];
      this.particles = [];
      this.floats = [];
      this.bossInView = null;
      this.curFloor = 0;
      this.floorBannerT = 120;
      this.hintText = '';
      this.hintT = 0;
      this.deathText = '';
      this.completeT = 0;
      this.cam = { x: S.clamp(st.x - VW / 2, 0, S.WORLD_W - VW), y: -8 };
      this.resetTrail();
    },

    // ---------- friends following you ----------
    resetTrail() {
      const p = this.player;
      this.trail = [];
      for (let k = 0; k < 80; k++) this.trail.push({ x: S.clamp(p.x - p.facing * k * 2, 4, S.WORLD_W - 4), y: p.y, pose: 'idle', facing: p.facing });
      this.trailIdle = 99;
    },

    recordTrail() {
      const p = this.player;
      if (p.state === 'ride' || p.state === 'dead') return;
      const last = this.trail[0];
      const d = last ? Math.hypot(p.x - last.x, p.y - last.y) : 999;
      if (d > 60) return this.resetTrail();
      if (d >= 2) {
        this.trail.unshift({ x: p.x, y: p.y, pose: p.pose, facing: p.facing, surf: p.state === 'swim' && p.ref ? p.ref.G + 16 : null });
        if (this.trail.length > 120) this.trail.length = 120;
        this.trailIdle = 0;
      } else this.trailIdle++;
    },

    drawFriends(g, t) {
      const p = this.player;
      if (p.state === 'ride' && p.vehicle && p.vehicle.seatsFriends) return;
      if (this.friendsHidden) return; // riding inside the taxi
      for (let k = this.friends.length - 1; k >= 0; k--) {
        const e = this.trail[Math.min(this.trail.length - 1, this.FOLLOW_GAP * (k + 1))];
        if (!e) continue;
        let pose = e.pose, y = e.y;
        if (this.trailIdle > 3 && pose === 'run') pose = 'idle';
        if (pose === 'dig') pose = 'idle';
        if (pose === 'swim') {
          // friends paddle behind in rubber rings
          const sy = e.surf ?? e.y;
          S.art.drawPlayer(g, { x: e.x, y: sy + Math.sin((t + k * 20) * 0.1), facing: e.facing, pose: 'idle', animT: t, invulnT: 0, item: null, state: 'normal', char: this.friends[k] }, t);
          g.fillStyle = k % 2 ? '#ff4f4f' : '#ffe14f';
          g.fillRect(Math.round(e.x) - 7, Math.round(sy) - 10, 14, 4);
          g.fillStyle = '#ffffff';
          g.fillRect(Math.round(e.x) - 3, Math.round(sy) - 10, 2, 4);
          continue;
        }
        // while you wait, a friend left in mid-air drops to the ground below
        if (this.trailIdle > 3 && ['jump', 'fall', 'fly', 'idle'].includes(pose)) {
          const land = S.T.landing(this.world, e.x, e.y - 1, e.y + 240);
          if (land !== null && land > e.y + 1) {
            y = Math.min(land, e.y + (this.trailIdle - 3) * 4);
            pose = y >= land ? 'idle' : 'fall';
          }
        }
        S.art.drawPlayer(g, { x: e.x, y, facing: e.facing, pose, animT: t + k * 7, invulnT: 0, item: null, state: 'normal', char: this.friends[k] }, t);
      }
    },

    gotFlower(f) {
      S.audio.play('speed');
      this.float('FLOWER!', f.x, f.G - 40, '#ff4fd8');
      this.spawn(f.x, f.G - 20, 24, { color: '#ff4fd8', life: 30, spread: 3 });
      this.showHint('NOW SAVE YOUR FRIEND!');
    },

    // Freed from a cage: the friend joins the line behind you.
    rescue(cage) {
      const chars = cage.chars || [this.rescueChar];
      this.friends.push(...chars);
      S.audio.play('cheer');
      const names = chars.map((c) => 'THE ' + S.art.CHARS[c].name).join(' AND ');
      this.float('YOU SAVED ' + names + '!', cage.cx, cage.G - 70, '#ffe14f');
      for (let k = 0; k < 4; k++) this.spawn(cage.cx, cage.G - 30, 10, { color: ['#ff4fd8', '#ffe14f', '#4fd8ff', '#7dff6a'][k], life: 40, spread: 3 });
      this.resetTrail();
      if (this.level === 1) this.complete();
      else this.showHint(chars.length > 1 ? 'EVERYONE IS TOGETHER! NOW GET TO THE EXIT!' : 'THE ' + S.art.CHARS[chars[0]].name + ' WILL FOLLOW YOU TOO!', 180);
    },

    time() {
      return this.finalTime != null ? this.finalTime : Math.max(0, this.frames / 60 + this.penalty - (this.bonus || 0));
    },

    // Coins take 5 seconds off your time, diamonds 10.
    collectCoin(c) {
      const secs = c.kind === 'diamond' ? 10 : 5;
      this.bonus += secs;
      this.bonusFlash = 90;
      S.audio.play(c.kind === 'diamond' ? 'diamond' : 'coin');
      this.float('-' + secs + 'S', c.x, c.y - 14, c.kind === 'diamond' ? '#9ae8ff' : '#ffd21f');
      this.spawn(c.x, c.y, 14, { color: c.kind === 'diamond' ? '#9ae8ff' : '#ffd21f', life: 24, spread: 2.5 });
    },

    // Huge words across the screen (AVOCADO!, ELF ATTACK!).
    shout(text, colors, frames = 130) {
      this.bigText = { text, colors, t: frames, max: frames };
    },

    // Step through a portal to the start of another floor.
    portalTo(i) {
      const f = this.world.floors[i];
      const p = this.player;
      S.audio.play('portal');
      this.spawn(p.x, p.y - 12, 30, { color: '#b05aff', life: 30, spread: 3 });
      p.x = f.checkpoint.x;
      p.y = f.checkpoint.y;
      p.vx = p.vy = 0;
      p.state = 'normal';
      p.onGround = true;
      p.lastGroundX = p.x;
      p.lastGroundY = p.y;
      p.facing = f.dir;
      this.reachFloor(i);
      this.resetTrail();
      this.spawn(p.x, p.y - 12, 30, { color: '#ff4fd8', life: 30, spread: 3 });
    },

    startTimer() {
      if (this.timerOn || this.finalTime != null) return;
      this.timerOn = true;
      S.audio.play('start');
      this.showHint('THE CLOCK IS RUNNING!');
    },

    showHint(text, frames = 120) {
      if (this.hintText !== text || this.hintT < 30) {
        this.hintText = text;
        this.hintT = frames;
      }
    },

    spawn(x, y, n, o = {}) {
      for (let k = 0; k < n; k++) {
        const sp = o.spread ?? 1.5;
        this.particles.push({
          x, y,
          vx: (o.vx || 0) + S.rand(-sp, sp),
          vy: (o.vy || 0) + S.rand(-sp, sp),
          life: o.life || 20,
          max: o.life || 20,
          color: o.color || '#fff',
          grav: o.grav ?? 0.05,
          size: o.size || (Math.random() < 0.3 ? 2 : 1),
        });
      }
    },

    float(text, x, y, color = '#ffe14f') {
      this.floats.push({ text, x, y, color, t: 60 });
    },

    collect(pk) {
      const p = this.player;
      if (pk.kind === 'speed') {
        if (p.speedT < this.SPEED_T - 30) {
          S.audio.play('speed');
          this.float('SUPER SPEED!', pk.x, pk.y - 14, '#ffe14f');
          this.spawn(pk.x, pk.y, 16, { color: '#ffe14f', life: 24, spread: 3 });
        }
        p.speedT = this.SPEED_T;
        return;
      }
      pk.gone = true;
      p.item = pk.kind;
      S.audio.play('pickup');
      this.float(S.art.ITEM_NAMES[pk.kind] + '!', pk.x, pk.y - 14, '#4fd8ff');
      this.spawn(pk.x, pk.y, 14, { color: '#4fd8ff', life: 22, spread: 2.5 });
    },

    dropItem() {
      const p = this.player;
      if (!p.item) return;
      this.world.entities.push(new S.E.Dropped(p.item, p.x, p.y, p.facing));
      this.float(S.art.ITEM_NAMES[p.item] + ' DROPPED', p.x, p.y - 30, '#8a80b0');
      p.item = null;
      S.audio.play('drop');
    },

    bounceTo(x, groundY, msg, sound) {
      const p = this.player;
      p.x = x;
      p.y = groundY;
      p.vx = 0;
      p.vy = 0;
      p.state = 'normal';
      p.ref = null;
      p.onGround = true;
      p.invulnT = 60;
      p.lastGroundX = x;
      S.audio.play(sound);
      this.showHint(msg);
      this.spawn(x, groundY - 10, 12, { color: '#ffffff', life: 20, spread: 2 });
    },

    penalise() {
      const p = this.player;
      if (this.timerOn) {
        this.penalty += this.PENALTY;
        this.penaltyFlash = 90;
      }
      this.float('+' + this.PENALTY + 'S', p.x, p.y - 30, '#ff4f4f');
      S.audio.play('hurt');
      this.spawn(p.x, p.y - 12, 14, { color: '#ff4f4f', life: 22, spread: 2.5 });
    },

    // Boss shots and Level 2 hazards: knockback plus the time penalty.
    playerHit(dir) {
      const p = this.player;
      if (p.state === 'ride' || p.state === 'dead') return;
      p.knock(dir, true);
      this.penalise();
    },

    // Hazards that put you back on safe ground, plus the time penalty.
    hazardHit(x, groundY, msg, sound = 'burn') {
      this.bounceTo(x, groundY, msg, sound);
      this.player.invulnT = 90;
      this.penalise();
    },

    killPlayer(text) {
      const p = this.player;
      if (p.state === 'dead') return;
      if (this.timerOn) {
        // dying costs 5 seconds, then the floor starts again
        this.penalty += this.PENALTY;
        this.penaltyFlash = 90;
      }
      p.vehicle = null;
      p.state = 'dead';
      p.stateT = 100;
      p.ref = null;
      p.vx = 0;
      p.vy = 0;
      this.deathText = text;
      S.audio.play('death');
      this.spawn(p.x, p.y - 12, 30, { color: text === 'POISONED!' ? '#9cff4a' : '#ff4f4f', life: 40, spread: 2 });
    },

    respawnAtCheckpoint() {
      const f = this.world.floors[this.curFloor];
      const p = this.player;
      p.x = f.checkpoint.x;
      p.y = f.checkpoint.y;
      p.vx = p.vy = 0;
      p.state = 'normal';
      p.ref = null;
      p.onGround = true;
      p.tox = 0;
      p.speedT = 0;
      p.item = null;
      p.invulnT = 60;
      p.facing = f.dir;
      p.lastGroundX = p.x;
      p.vehicle = null;
      p.drawing = false;
      p.lastGroundY = p.y;
      p.moonT = 0;
      p.bigT = 0;
      this.toxMax = this.TOX_MAX;
      if (f.onRespawn) f.onRespawn(this);
      this.resetTrail();
    },

    reachFloor(i) {
      this.curFloor = i;
      this.player.masked = false;
      this.floorBannerT = 120;
      this.bossInView = null;
      S.audio.play('floor');
    },

    bossDefeated(b) {
      this.float(b.name + ' DEFEATED!', b.x, b.y - 40, '#ffe14f');
      this.showHint('THE GATE IS OPEN. KEEP GOING!');
      if (S.art.WEAPONS.has(this.player.item)) this.dropItem();
    },

    complete() {
      this.finalTime = Math.max(0, this.frames / 60 + this.penalty - (this.bonus || 0));
      this.timerOn = false;
      this.completeT = 0;
      this.bigText = null;
      this.scene = 'complete';
      S.audio.stopMusic();
      S.audio.play('win');
      if (this.level === 1) {
        S.saveFlag('hasFlower', true);
        S.saveFlag('friend1', this.friends[0] || this.rescueChar);
      } else if (this.level === 2) {
        S.saveFlag('beatLevel2', true);
        S.saveFlag('friend1', this.friends[0]);
        S.saveFlag('friend2', this.friends[1] || this.rescueChar);
      } else S.saveFlag('beatLevel' + this.level, true);
      const p = this.player;
      for (let k = 0; k < 6; k++) this.spawn(p.x, p.y - 20, 12, { color: ['#ff4fd8', '#ffe14f', '#4fd8ff', '#7dff6a'][k % 4], life: 60, spread: 3.5 });
    },

    warp(i) {
      const f = this.world.floors[i];
      this.curFloor = i;
      this.respawnAtCheckpoint();
      this.cam.y = S.clamp(S.floorTop(i) - 8, -8, S.WORLD_H - VH);
      this.cam.x = S.clamp(this.player.x - VW / 2, 0, S.WORLD_W - VW);
      this.timerOn = true;
      this.floorBannerT = 90;
      void f;
    },

    // ---------- update ----------
    update() {
      this.t++;
      if (inp.hit('mute')) S.audio.toggleMute();
      switch (this.scene) {
        case 'loading': return this.updLoading();
        case 'greeting': return S.xmas.updGreeting(this);
        case 'title':
          {
            const max = this.maxLevel();
            const step = inp.hit('right') || inp.hit('down') ? 1 : inp.hit('left') || inp.hit('up') ? -1 : 0;
            if (step && max > 1) {
              this.titleLevel = ((this.titleLevel - 1 + step + max) % max) + 1;
              S.audio.play('select');
            }
            if (this.titleLevel > max) this.titleLevel = 1;
          }
          if (inp.hit('start')) {
            this.scene = 'select';
            this.selectT = 0;
            S.audio.play('select');
          } else if (inp.hit('board')) this.scene = 'board';
          return;
        case 'select': return this.updSelect();
        case 'board':
          if (inp.hit('start') || inp.hit('back') || inp.hit('board')) this.scene = 'title';
          return;
        case 'play': return this.updPlay();
        case 'arcade': return S.arcade.update(this);
        case 'pause':
          if (inp.hit('pause')) {
            this.scene = 'play';
            S.audio.startMusic();
          } else if (inp.hit('start')) {
            this.scene = 'title';
          }
          return;
        case 'complete':
          this.completeT++;
          this.updWorld(false);
          if (this.completeT > 90 && inp.hit('start')) {
            if (S.boardFor(this.level).qualifies(this.finalTime)) {
              this.initials = { letters: ['A', 'A', 'A'], pos: 0 };
              this.scene = 'initials';
            } else {
              this.newRank = -1;
              this.scene = 'results';
            }
          }
          return;
        case 'initials': return this.updInitials();
        case 'results':
          if (inp.hit('start')) this.scene = 'next';
          return;
        case 'next':
          if (inp.hit('start')) {
            if (this.level < 5) {
              // straight on to the next level with the friends you have saved
              const next = this.level + 1;
              this.newRun(next);
              this.titleLevel = next;
              this.scene = 'play';
              S.audio.play('start');
              S.audio.startMusic();
            } else this.scene = 'title';
          }
          return;
      }
    },

    updLoading() {
      if (!this.tasks) {
        this.tasks = S.art.buildTasks();
        this.tasksDone = 0;
        this.loadStart = this.t;
      }
      // one task per frame so the bar visibly fills
      if (this.tasksDone < this.tasks.length) {
        this.tasks[this.tasksDone]();
        this.tasksDone++;
      }
      const real = this.tasksDone / this.tasks.length;
      const minT = Math.min(1, (this.t - this.loadStart) / 70);
      this.loadProgress = Math.min(real, minT);
      if (real >= 1 && minT >= 1) this.scene = S.xmas ? S.xmas.afterLoading(this) : 'title';
    },

    // Character select: left/right (or tap a character) to choose, Enter/Jump (or tap it again) to play.
    updSelect() {
      const list = S.art.CHAR_ORDER;
      let k = list.indexOf(this.character);
      if (k < 0) k = 0;
      this.selectT++;
      if (inp.hit('back')) {
        this.scene = 'title';
        return;
      }
      let go = inp.hit('start') || inp.hit('jump') || inp.hit('action');
      if (inp.hit('left')) k = (k + list.length - 1) % list.length;
      if (inp.hit('right')) k = (k + 1) % list.length;
      if (inp.tap) {
        const hit = S.screens.selectSlotAt(inp.tap.x, inp.tap.y);
        if (hit === k) go = true;
        else if (hit >= 0) k = hit;
      }
      if (list[k] !== this.character) {
        this.character = list[k];
        this.selectT = 0;
        S.audio.play('select');
        try {
          localStorage.setItem('syf.character', this.character);
        } catch (e) {
          /* not remembered */
        }
      }
      if (go && this.selectT > 4) {
        this.newRun(this.titleLevel);
        this.scene = 'play';
        S.audio.play('start');
        S.audio.startMusic();
      }
    },

    updInitials() {
      const ini = this.initials;
      const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      for (const ch of inp.typed) {
        if (ini.pos < 3) {
          ini.letters[ini.pos] = ch;
          ini.pos = Math.min(2, ini.pos + 1);
          S.audio.play('select');
        }
      }
      const cur = A.indexOf(ini.letters[ini.pos]);
      if (inp.hit('up')) {
        ini.letters[ini.pos] = A[(cur + 1) % 26];
        S.audio.play('select');
      }
      if (inp.hit('down')) {
        ini.letters[ini.pos] = A[(cur + 25) % 26];
        S.audio.play('select');
      }
      if (inp.code('ArrowRight')) ini.pos = Math.min(2, ini.pos + 1);
      if (inp.code('ArrowLeft') || inp.code('Backspace')) ini.pos = Math.max(0, ini.pos - 1);
      if (inp.hit('start')) {
        this.newRank = S.boardFor(this.level).add(ini.letters.join(''), this.finalTime, this.character);
        S.audio.play('win');
        this.scene = 'results';
      }
    },

    updPlay() {
      if (inp.hit('pause')) {
        this.scene = 'pause';
        S.audio.stopMusic();
        return;
      }
      if (S.DEBUG) {
        for (let i = 0; i < 5; i++) if (inp.code('Digit' + (i + 1))) this.warp(i);
        if (inp.code('KeyH')) this.showBoxes = !this.showBoxes;
      }
      if (this.timerOn) this.frames++;
      this.updWorld(true);
    },

    updWorld(live) {
      const p = this.player;
      this.bossInView = null;
      this.inCloud = false;
      if (live) p.update(this);
      this.recordTrail();
      for (const e of this.world.entities) e.update(this);
      for (const b of this.world.bosses) b.update(this);
      this.world.entities = this.world.entities.filter((e) => !(e instanceof S.E.Dropped) || !e.gone);
      if (!this.inCloud && p.tox > 0) p.tox = Math.max(0, p.tox - 0.4 / 60);

      // bullets
      for (const b of this.bullets) {
        b.x += b.vx;
        if (b.vy) b.y += b.vy;
        if (b.grav) b.vy += b.grav;
        b.life--;
        if (b.life <= 0 || b.y > S.WORLD_H) b.dead = true;
        else {
          const s = S.T.hitSolid(this.world, { x: b.x - 1, y: b.y - 1, w: 2, h: 2 });
          if (s) {
            b.dead = true;
            if (s.owner && s.owner.hitBy) s.owner.hitBy(b, this); // e.g. a tentacle
            else this.spawn(b.x, b.y, 4, { color: '#ffe14f', life: 10 });
          }
        }
      }
      this.bullets = this.bullets.filter((b) => !b.dead);

      // particles and floating text
      for (const q of this.particles) {
        q.x += q.vx;
        q.y += q.vy;
        q.vy += q.grav;
        q.life--;
      }
      this.particles = this.particles.filter((q) => q.life > 0);
      if (this.particles.length > 600) this.particles.splice(0, this.particles.length - 600);
      for (const f of this.floats) {
        f.y -= 0.4;
        f.t--;
      }
      this.floats = this.floats.filter((f) => f.t > 0);
      if (this.hintT > 0) this.hintT--;
      if (this.floorBannerT > 0) this.floorBannerT--;
      if (this.penaltyFlash > 0) this.penaltyFlash--;
      if (this.mapShowT > 0) this.mapShowT--;
      if (this.bonusFlash > 0) this.bonusFlash--;
      if (this.bigText && --this.bigText.t <= 0) this.bigText = null;
      S.audio.track = this.level === 3 && this.curFloor === 4 ? 'reggae' : 'main';

      // camera
      let tx = S.clamp(p.x - VW / 2 + p.facing * 50, 0, S.WORLD_W - VW);
      if (p.state === 'ride' && p.vehicle && p.vehicle.camX != null) tx = p.vehicle.camX;
      this.cam.x = S.lerp(this.cam.x, tx, p.speedT > 0 ? 0.16 : 0.08);
      let ty;
      if (p.state === 'slide') ty = p.y - 150;
      else if (p.state === 'ride' && p.vehicle && p.vehicle.camY != null) ty = p.vehicle.camY;
      else if (this.world.grid && S.floorOf(this.world.grid.y0) === this.curFloor && p.y > S.groundY(this.curFloor) + 6)
        ty = S.floorTop(this.curFloor) + 8; // look down into the dig tunnel
      else ty = S.floorTop(this.curFloor) - 8;
      ty = S.clamp(ty, -8, S.WORLD_H - VH);
      this.cam.y = S.lerp(this.cam.y, ty, p.state === 'slide' || (p.vehicle && p.vehicle.camY != null) ? 0.2 : 0.1);
    },

    // ---------- render ----------
    render() {
      const g = S.ctx;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      switch (this.scene) {
        case 'loading': return S.screens.loading(g, this);
        case 'greeting': return S.xmas.greeting(g, this);
        case 'title': return S.screens.title(g, this);
        case 'select': return S.screens.select(g, this);
        case 'board': return S.screens.board(g, this, -1, 'LEVEL ' + this.titleLevel + ' TIMES', this.titleLevel);
        case 'initials': return S.screens.initials(g, this);
        case 'results': return S.screens.board(g, this, this.newRank >= 0 ? S.boardFor(this.level).lastRank() : -1,'LEVEL ' + this.level + ' TIMES', this.level);
        case 'next': return S.screens.next(g, this);
        case 'arcade': return S.arcade.draw(g, this);
      }
      this.renderWorld(g);
      if (S.festive && S.xmas) S.xmas.snow(g, this.t, this.cam.x);
      S.screens.hud(g, this);
      if (this.player.state === 'dead') S.screens.dead(g, this);
      if (this.scene === 'pause') S.screens.pause(g);
      if (this.scene === 'complete') S.screens.complete(g, this);
    },

    renderWorld(g) {
      const cam = this.cam, w = this.world, t = this.t;
      const cx = Math.round(cam.x), cy = Math.round(cam.y);
      r(g, 0, 0, VW, VH, '#000');
      // backgrounds with parallax, one band per visible floor
      for (let i = 0; i < 5; i++) {
        const top = S.floorTop(i), G = S.groundY(i);
        if (G < cy || top > cy + VH) continue;
        const bg = S.art.bg[i];
        if (!bg) continue;
        const off = -((cam.x * 0.35) % 480);
        for (let k = 0; k < 2; k++) g.drawImage(bg, Math.round(off + k * 480), top - cy);
      }
      g.save();
      g.translate(-cx, -cy);
      const view = { x: cx - 40, y: cy - 40, w: VW + 80, h: VH + 80 };
      const vis = (e) => {
        const x = e.x ?? e.x1 ?? e.cx ?? (e.pts ? e.pts[0].x : e.s ? e.s.x : e.grid ? e.grid.x0 : cx);
        return Math.abs(x - (cx + VW / 2)) < 900;
      };

      for (const e of w.entities) if (e.layer === 'back' && vis(e)) e.draw(g, this);
      this.drawSolids(g, view);
      this.drawLadders(g, view);
      for (const e of w.entities) if (e.layer === 'mid' && vis(e)) e.draw(g, this);
      for (const b of w.bosses) b.draw(g, this);
      this.drawFriends(g, t);
      const p = this.player;
      if (!(p.state === 'ride' && p.vehicle && p.vehicle.drawsRider)) S.art.drawPlayer(g, p, t);
      if (p.drawing) this.drawAim(g, p);
      for (const b of this.bullets) {
        if (b.arrow) {
          S.art.drawArrow(g, b.x, b.y, Math.atan2(b.vy, b.vx), b.diamond);
          continue;
        }
        r(g, Math.round(b.x) - 3, Math.round(b.y) - 1, 6, 2, '#ffe14f');
        r(g, Math.round(b.x) - 1, Math.round(b.y) - 1, 2, 2, '#ffffff');
      }
      for (const e of w.entities) if (e.layer === 'front' && vis(e)) e.draw(g, this);
      for (const q of this.particles) {
        g.globalAlpha = Math.min(1, q.life / (q.max * 0.5));
        r(g, Math.round(q.x), Math.round(q.y), q.size, q.size, q.color);
      }
      g.globalAlpha = 1;
      for (const f of this.floats) {
        g.globalAlpha = Math.min(1, f.t / 20);
        S.art.text(g, f.text, f.x, f.y, { align: 'center', color: f.color, shadow: '#000' });
      }
      g.globalAlpha = 1;
      if (S.DEBUG && this.showBoxes) {
        const p = this.player.box();
        g.strokeStyle = '#0f0';
        g.strokeRect(p.x, p.y, p.w, p.h);
        g.strokeStyle = '#ff0';
        for (const s of w.segments) {
          g.beginPath();
          g.moveTo(s.x1, s.y1);
          g.lineTo(s.x2, s.y2);
          g.stroke();
        }
      }
      g.restore();
    },

    // Dotted flight path and power bar while drawing the bow.
    drawAim(g, p) {
      const speed = 3 + 6 * p.draw, ca = Math.cos(p.aim), sa = Math.sin(p.aim);
      let x = p.x + p.facing * (1 + ca * 14), y = p.y - 11 + sa * 14, vx = p.facing * ca * speed, vy = sa * speed;
      for (let k = 1; k <= 30; k++) {
        x += vx;
        y += vy;
        vy += 0.13;
        if (k % 3 === 0) {
          g.globalAlpha = 0.9 - k / 40;
          r(g, Math.round(x), Math.round(y), 2, 2, '#ffffff');
        }
      }
      g.globalAlpha = 1;
      r(g, Math.round(p.x) - 9, Math.round(p.y) - 34, 18, 4, '#1a1030');
      r(g, Math.round(p.x) - 8, Math.round(p.y) - 33, Math.round(16 * p.draw), 2, p.draw >= 1 ? '#ffe14f' : '#4fd8ff');
    },

    drawSolids(g, view) {
      for (const s of this.world.solids) {
        if (!s.active || s.look === 'none' || s.look === 'tile') continue;
        if (!S.overlap(s, view)) continue;
        const x0 = Math.max(s.x, view.x), x1 = Math.min(s.x + s.w, view.x + view.w);
        const fi = S.floorOf(s.y + 1);
        const th = S.art.themes[s.look === 'slab' ? S.floorOf(Math.max(1, s.y - 1)) : fi];
        switch (s.look) {
          case 'slab': {
            r(g, x0, s.y, x1 - x0, s.h, th.slab);
            r(g, x0, s.y, x1 - x0, 2, th.accent);
            r(g, x0, s.y + 2, x1 - x0, 2, th.slabHi);
            for (let row = 0; row * 8 + 6 < s.h; row++) {
              const y = s.y + 4 + row * 8;
              r(g, x0, y + 7, x1 - x0, 1, th.mortar);
              const off = row % 2 ? 0 : 8;
              const start = Math.floor((x0 - off) / 16) * 16 + off;
              for (let x = start; x < x1; x += 16) if (x >= s.x && x < s.x + s.w) r(g, x, y, 1, 7, th.mortar);
            }
            break;
          }
          case 'pit':
            r(g, x0, s.y, x1 - x0, s.h, '#1a0a0a');
            break;
          case 'platform':
            r(g, s.x, s.y, s.w, s.h, '#5d4486');
            r(g, s.x, s.y, s.w, 2, th.accent);
            break;
          case 'rock':
            r(g, x0, s.y, x1 - x0, s.h, '#2c2040');
            for (let x = Math.floor(x0 / 12) * 12; x < x1; x += 12)
              for (let y = s.y + 4; y < s.y + s.h - 4; y += 10)
                if (S.hash(x * 3 + y) > 0.5 && x >= s.x) r(g, x + 2, y, 6, 3, '#3d2c58');
            r(g, x0, s.y + s.h - 2, x1 - x0, 2, '#7dff6a');
            break;
          case 'tubewall':
            r(g, x0, s.y, x1 - x0, s.h, '#1c0420');
            for (let y = s.y + 6; y < s.y + s.h; y += 12) r(g, x0, y, x1 - x0, 1, '#3a0a40');
            r(g, x0, s.y + s.h - 3, x1 - x0, 3, '#ff2bd6');
            break;
          case 'gate': {
            const hue = (this.t * 6) % 360;
            g.save();
            g.globalAlpha = 0.25;
            r(g, s.x, s.y, s.w, s.h, `hsl(${hue},100%,50%)`);
            g.globalAlpha = 1;
            for (let x = s.x + 1; x < s.x + s.w; x += 5) r(g, x, s.y, 2, s.h, `hsl(${(hue + x * 10) % 360},100%,65%)`);
            g.restore();
            for (let y = s.y + 40; y < s.y + s.h - 20; y += 60) S.art.text(g, 'X', s.x + s.w / 2, y, { align: 'center', color: '#ffffff' });
            break;
          }
          case 'stone':
            r(g, s.x, s.y, s.w, s.h, '#6a6a78');
            r(g, s.x, s.y, s.w, 2, '#9a9aa8');
            for (let y = s.y + 8; y < s.y + s.h; y += 8) r(g, s.x, y, s.w, 1, '#4a4a58');
            for (let y = s.y + 2; y < s.y + s.h; y += 16) r(g, s.x + s.w / 2, y, 1, 6, '#4a4a58');
            break;
          case 'crag':
            r(g, x0, s.y, x1 - x0, s.h, '#4a4258');
            for (let x = Math.floor(x0 / 14) * 14; x < x1; x += 14)
              for (let y = s.y + 6; y < s.y + s.h - 4; y += 12) if (S.hash(x * 7 + y) > 0.55 && x >= s.x) r(g, x + 2, y, 7, 3, '#5a5268');
            r(g, x0, s.y, x1 - x0, 3, '#d8e8ff');
            r(g, x0, s.y + 3, x1 - x0, 1, '#8a8aa8');
            break;
          case 'concrete':
            r(g, s.x, s.y, s.w, s.h, '#8a8a8a');
            r(g, s.x, s.y, s.w, 2, '#b8b8b8');
            r(g, s.x + 3, s.y + 10, s.w - 6, 2, '#6a6a6a');
            r(g, s.x + 3, s.y + 26, s.w - 6, 2, '#6a6a6a');
            break;
          case 'fence':
            for (let y = s.y; y < s.y + s.h; y += 6) r(g, s.x, y, s.w, 1, '#8a8a9a');
            r(g, s.x, s.y, 2, s.h, '#c8ccd8');
            r(g, s.x + s.w - 2, s.y, 2, s.h, '#c8ccd8');
            S.art.text(g, 'RIDE', s.x + s.w / 2, s.y + s.h - 60, { align: 'center', color: '#ffe14f', shadow: '#000' });
            S.art.text(g, 'ONLY', s.x + s.w / 2, s.y + s.h - 50, { align: 'center', color: '#ffe14f', shadow: '#000' });
            break;
          case 'ledge':
            r(g, s.x, s.y, s.w, s.h, '#5a3a20');
            r(g, s.x, s.y, s.w, 3, th.accent);
            for (let x = s.x + 4; x < s.x + s.w - 2; x += 9) r(g, x, s.y + 4, 4, 2, '#3a2410');
            break;
          default:
            r(g, s.x, s.y, s.w, s.h, '#444');
        }
      }
    },

    drawLadders(g, view) {
      const w = this.world;
      for (const L of w.ladders) {
        if (L.x < view.x || L.x > view.x + view.w) continue;
        const top = L.drawTop;
        if (L.vine) {
          // a leafy climbing vine
          for (let y = top; y < L.bottom; y += 2) r(g, L.x - 1 + Math.round(Math.sin(y * 0.2) * 2), y, 3, 2, '#2f8a30');
          for (let y = top + 4; y < L.bottom; y += 9) r(g, L.x + ((y / 9) % 2 ? 2 : -7), y, 5, 3, '#5ac83a');
          continue;
        }
        r(g, L.x - 7, top, 2, L.bottom - top, '#c89a5a');
        r(g, L.x + 5, top, 2, L.bottom - top, '#c89a5a');
        for (let y = L.bottom - 4; y > top; y -= 7) r(g, L.x - 6, y, 12, 2, '#e8c080');
      }
      for (const R of w.ropes) {
        if (R.x2 < view.x || R.x1 > view.x + view.w) continue;
        r(g, R.x1 - 4, R.y - 1, R.x2 - R.x1 + 8, 3, '#8a5a2a');
        for (let x = R.x1 - 4; x < R.x2 + 4; x += 4) r(g, x, R.y - 1, 2, 1, '#c89a5a');
        r(g, R.x1 - 6, R.y - 3, 4, 6, '#8890a8');
        r(g, R.x2 + 2, R.y - 3, 4, 6, '#8890a8');
      }
    },

    // ---------- test harness (debug only) ----------
    step(n = 1) {
      for (let k = 0; k < n; k++) {
        this.update();
        inp.endFrame();
      }
      return this.player && { x: this.player.x, y: this.player.y, state: this.player.state, item: this.player.item, floor: this.curFloor, onGround: this.player.onGround };
    },
  });

  {
    const last = S.loadFlag('lastLevel');
    if (typeof last === 'number' && last >= 1 && last <= game.maxLevel()) game.titleLevel = last;
  }

  // game.frozen lets the debug harness drive updates with game.step() instead of the clock.
  S.startLoop(() => game.frozen || game.update(), () => game.render());
})();
