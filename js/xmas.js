'use strict';
// Christmas 2026: a greeting after loading, snow on every level and the title, Santa hats (drawn in art.js),
// a festive title screen and a present on every floor with a surprise inside.
// The surprises never change your time, so Christmas times are fair against everyone else's.
// It is on until midnight at the start of 1 January 2027 (the player's own clock), then switches off by itself.
// For testing: add ?xmas to the address to force it on, or ?noxmas to force it off.

(function () {
  const S = SYF;
  const r = S.art.rect;
  const T = (g, s, x, y, o) => S.art.text(g, s, x, y, o);
  const VW = S.VIEW_W, VH = S.VIEW_H;

  const END = new Date(2027, 0, 1).getTime();
  const q = typeof location !== 'undefined' && location.search ? location.search : '';
  S.festive = /[?&]noxmas(&|$)/.test(q) ? false : /[?&]xmas(&|$)/.test(q) ? true : Date.now() < END;

  const NAMES = ['JANE, JAGO, BODHI,', 'HARRIET, ZACHARY,', 'THOMAS, FREDDIE', '& SEBASTIAN!'];

  // ---------------- snow ----------------
  const flakes = [];
  for (let k = 0; k < 120; k++) flakes.push({ x: Math.random() * VW, y: Math.random() * VH, z: 0.35 + Math.random() * 0.95, ph: Math.random() * 6.3 });

  // a SNOW STORM! present adds a blizzard for a while
  const storm = [];
  for (let k = 0; k < 260; k++) storm.push({ x: Math.random() * VW, y: Math.random() * VH, z: 0.6 + Math.random() * 1.2, ph: Math.random() * 6.3 });
  let stormUntil = 0;

  function snow(g, t, camX = 0) {
    const list = t < stormUntil ? flakes.concat(storm) : flakes;
    const wind = t < stormUntil ? 2.2 : 0;
    for (const f of list) {
      const x = (((f.x - camX * 0.35 * f.z - t * wind * f.z + Math.sin(t * 0.025 + f.ph) * 7) % VW) + VW) % VW;
      const y = (f.y + t * (wind ? 1.1 : 0.4) * f.z) % VH;
      const big = f.z > 1;
      g.globalAlpha = 0.45 + f.z * 0.4;
      r(g, Math.round(x), Math.round(y), big ? 2 : 1, big ? 2 : 1, '#ffffff');
    }
    g.globalAlpha = 1;
  }

  // ---------------- decorations ----------------
  const BULBS = ['#ff3a3a', '#3cdc5a', '#ffd21f', '#4fb8ff', '#ff4fd8'];

  function fairyLights(g, t, y0 = 4) {
    g.fillStyle = '#1e3a1e';
    for (let x = 0; x < VW; x++) {
      const sag = Math.sin(((x % 80) / 80) * Math.PI) * 6;
      r(g, x, Math.round(y0 + sag), 1, 1, '#2a4a2a');
    }
    for (let k = 0; k * 20 + 10 < VW; k++) {
      const x = k * 20 + 10;
      const sag = Math.sin(((x % 80) / 80) * Math.PI) * 6;
      const on = (Math.floor(t / 20) + k) % 3 !== 0;
      const c = BULBS[k % BULBS.length];
      const y = Math.round(y0 + sag) + 1;
      r(g, x, y, 2, 1, '#555');
      g.globalAlpha = on ? 1 : 0.35;
      r(g, x - 1, y + 1, 4, 4, c);
      r(g, x, y + 1, 1, 1, '#ffffff');
      g.globalAlpha = 1;
    }
  }

  function tree(g, x, base, t, s = 1) {
    // trunk
    r(g, x - 3 * s, base - 8 * s, 6 * s, 8 * s, '#6a3a1a');
    // three layers of branches
    const layers = [[0, 30], [14, 24], [26, 16]];
    for (const [up, w] of layers) {
      for (let row = 0; row < 16; row++) {
        const half = Math.round(((w / 2) * (16 - row)) / 16) * s;
        r(g, x - half, base - (8 + up + row) * s, half * 2, s, row % 4 === 0 ? '#1f7a33' : '#2ea043');
      }
    }
    // baubles
    const balls = [[-8, 14], [6, 12], [-3, 24], [5, 30], [-5, 36], [1, 44]];
    balls.forEach(([dx, dy], k) => r(g, x + dx * s - s, base - dy * s, 2 * s, 2 * s, BULBS[(k + Math.floor(t / 30)) % BULBS.length]));
    // star
    const glow = Math.floor(t / 12) % 2 === 0;
    r(g, x - 1 * s, base - 54 * s, 2 * s, 6 * s, glow ? '#fff7a0' : '#ffd21f');
    r(g, x - 3 * s, base - 52 * s, 6 * s, 2 * s, glow ? '#fff7a0' : '#ffd21f');
    // presents underneath
    present(g, x - 12 * s, base, '#e02828', '#ffd21f', s);
    present(g, x + 11 * s, base, '#2e7ae0', '#ffffff', s);
  }

  function present(g, cx, base, col, rib, s = 1, h = 8) {
    const w = 10 * s, hh = h * s;
    r(g, cx - w / 2, base - hh, w, hh, col);
    r(g, cx - s, base - hh, 2 * s, hh, rib);
    r(g, cx - w / 2, base - hh + Math.round(hh / 2) - s, w, 2 * s, rib);
    r(g, cx - 3 * s, base - hh - 2 * s, 2 * s, 2 * s, rib);
    r(g, cx + s, base - hh - 2 * s, 2 * s, 2 * s, rib);
  }

  // ---------------- the greeting ----------------
  function greeting(g, game) {
    const t = game.greetT || 0;
    r(g, 0, 0, VW, VH, '#061026');
    // snowy hills
    r(g, 0, 222, VW, 48, '#e8f0ff');
    for (let x = 0; x < VW; x += 2) r(g, x, 222 - Math.round(Math.abs(Math.sin(x * 0.03)) * 6), 2, 8, '#e8f0ff');
    snow(g, game.t);
    fairyLights(g, game.t);
    tree(g, 48, 224, game.t);
    tree(g, VW - 48, 224, game.t);
    const hue = Math.floor(t / 15) % 2;
    T(g, 'MERRY CHRISTMAS', VW / 2, 26, { scale: 3, align: 'center', color: hue ? '#ff3a3a' : '#3cdc5a', shadow: '#000', glow: hue ? '#3cdc5a' : '#ff3a3a', glowBlur: 10 });
    NAMES.forEach((line, k) => {
      // each line pops in after the one before
      const show = t - 30 - k * 20;
      if (show < 0) return;
      const bob = show < 8 ? 8 - show : 0;
      T(g, line, VW / 2, 70 + k * 22 - bob, { scale: 2, align: 'center', color: ['#ffd21f', '#ffffff', '#ffd21f', '#ff4fd8'][k], shadow: '#000' });
    });
    // all eight heroes in Santa hats, dancing
    const list = S.art.CHAR_ORDER;
    list.forEach((ch, k) => {
      const x = 110 + k * 37;
      const hop = Math.abs(Math.sin((game.t + k * 9) * 0.12)) * 6;
      S.art.drawPlayer(g, { x, y: 222 - hop, facing: k % 2 ? -1 : 1, pose: hop > 1 ? 'jump' : 'idle', animT: game.t, invulnT: 0, item: null, state: 'normal', char: ch }, game.t);
    });
    if (t > 150 && Math.floor(game.t / 30) % 2 === 0) T(g, S.say('PRESS ENTER', 'TAP TO CONTINUE'), VW / 2, 252, { align: 'center', color: '#1a2a5a' });
  }

  // ---------------- presents on every floor ----------------
  // None of these change how fast you can finish: giant mode only changes how you look.
  const GIFTS = [
    { text: 'GIANT MODE!', colors: ['#ff8a1f', '#ff4f4f'], go: (game) => (game.player.bigT = 480) },
    {
      text: 'HO HO HO!', colors: ['#ff3a3a', '#3cdc5a'],
      go: (game, p) => {
        S.audio.play('cheer');
        for (let k = 0; k < 8; k++) game.spawn(p.x, p.y - 30, 12, { color: ['#ff3a3a', '#3cdc5a', '#ffd21f', '#ffffff'][k % 4], life: 60, spread: 4 });
      },
    },
    { text: 'SNOW STORM!', colors: ['#ffffff', '#4fb8ff'], go: (game) => (stormUntil = game.t + 480) },
  ];
  const WRAP = [['#e02828', '#ffd21f'], ['#2ea043', '#ffffff'], ['#2e7ae0', '#ffd21f'], ['#ff4fd8', '#ffffff'], ['#ffd21f', '#e02828']];

  S.E.Present = class {
    constructor(x, y, k) {
      this.x = x;
      this.y = y; // the ground it sits on
      this.wrap = WRAP[k % WRAP.length];
      this.taken = false;
      this.layer = 'mid';
    }
    update(game) {
      if (this.taken) return;
      const p = game.player;
      if (p.state !== 'normal') return;
      if (!S.overlap(p.box(), { x: this.x - 7, y: this.y - 14, w: 14, h: 14 })) return;
      this.taken = true;
      const gift = GIFTS[Math.floor(Math.random() * GIFTS.length)];
      S.audio.play('pickup');
      gift.go(game, this);
      game.shout(gift.text, [gift.colors[0], gift.colors[1], '#000'], 100);
      for (let k = 0; k < 4; k++) game.spawn(this.x, this.y - 8, 10, { color: ['#e02828', '#2ea043', '#ffd21f', '#ffffff'][k], life: 45, spread: 3 });
    }
    draw(g, game) {
      if (this.taken) return;
      const bob = Math.round(Math.sin(game.t * 0.08 + this.x) * 1.5);
      const glint = Math.floor((game.t + this.x) / 40) % 4 === 0;
      present(g, Math.round(this.x), Math.round(this.y) - 1 + bob, this.wrap[0], glint ? '#ffffff' : this.wrap[1], 1, 10);
    }
  };

  // One present near where you start each floor, on solid ground and clear of walls.
  function addPresents(world) {
    const onGround = (x, y) =>
      world.solids.some((s) => s.active !== false && Math.abs(s.y - y) < 2 && x - 5 >= s.x && x + 5 <= s.x + s.w) ||
      world.segments.some((s) => {
        const lo = Math.min(s.x1, s.x2), hi = Math.max(s.x1, s.x2);
        if (x < lo || x > hi || hi === lo) return false;
        return Math.abs(s.y1 + ((s.y2 - s.y1) * (x - s.x1)) / (s.x2 - s.x1) - y) < 2;
      });
    const blocked = (x, y) => world.solids.some((s) => s.active !== false && S.overlap(s, { x: x - 7, y: y - 16, w: 14, h: 15 }));
    world.floors.forEach((f, i) => {
      if (!f || !f.checkpoint) return;
      const { x: cx, y } = f.checkpoint;
      for (const off of [80, 110, 50, 140, 170, 30]) {
        const x = cx + f.dir * off;
        if (x < 20 || x > S.WORLD_W - 20) continue;
        if (onGround(x, y) && !blocked(x, y)) {
          world.entities.push(new S.E.Present(x, y, i));
          return;
        }
      }
    });
  }

  S.xmas = {
    snow,
    fairyLights,
    tree,
    greeting,
    addPresents: (world) => S.festive && addPresents(world),
    // the greeting shows once, after loading
    afterLoading: (game) => (S.festive ? 'greeting' : 'title'),
    updGreeting(game) {
      game.greetT = (game.greetT || 0) + 1;
      if ((game.greetT > 60 && S.input.hit('start')) || game.greetT > 600) game.scene = 'title';
    },
  };
})();
