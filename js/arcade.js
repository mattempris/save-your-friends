'use strict';
// The game within a game: chase the Gobbler round a maze on the arcade cabinet.
// An original maze and creature. You are a little copy of your character; the Gobbler flees.

(function () {
  const S = SYF;
  const r = S.art.rect;
  const T = (g, s, x, y, o) => S.art.text(g, s, x, y, o);
  const VW = S.VIEW_W, VH = S.VIEW_H;
  const TILE = 16;
  const MAZE = [
    '#####################',
    '#.........#.........#',
    '#.###.###.#.###.###.#',
    '#.#.......P.......#.#',
    '#.#.###.#####.###.#.#',
    '#.......#####.......#',
    '###.###.#####.###.###',
    '#.......#####.......#',
    '#.#.###.#####.###.#.#',
    '#.#.......G.......#.#',
    '#.###.###.#.###.###.#',
    '#.........#.........#',
    '#####################',
  ];
  const COLS = MAZE[0].length, ROWS = MAZE.length;
  const OX = Math.round((VW - COLS * TILE) / 2), OY = 46;
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const PLAYER_SPEED = 1.5, GOB_SPEED = 1.25, TIRED_SPEED = 0.9, TIRED_AFTER = 1800;

  const wall = (c, rr) => rr < 0 || rr >= ROWS || c < 0 || c >= COLS || MAZE[rr][c] === '#';
  const open = (c, rr, d) => !wall(c + DIRS[d][0], rr + DIRS[d][1]);

  let st = null;

  function find(ch) {
    for (let rr = 0; rr < ROWS; rr++) {
      const c = MAZE[rr].indexOf(ch);
      if (c >= 0) return { c, r: rr };
    }
    return null;
  }

  // Distance in steps from (c, r) to every open tile.
  function bfs(c0, r0) {
    const dist = new Array(COLS * ROWS).fill(-1);
    const q = [[c0, r0]];
    dist[r0 * COLS + c0] = 0;
    while (q.length) {
      const [c, rr] = q.shift();
      for (let d = 0; d < 4; d++) {
        const nc = c + DIRS[d][0], nr = rr + DIRS[d][1];
        if (wall(nc, nr) || dist[nr * COLS + nc] >= 0) continue;
        dist[nr * COLS + nc] = dist[rr * COLS + c] + 1;
        q.push([nc, nr]);
      }
    }
    return dist;
  }

  // An actor moves along a direction; at each tile centre choose() picks the next direction (or -1 to stop).
  function move(a, speed, choose) {
    let left = speed;
    for (let guard = 0; guard < 4 && left > 1e-6; guard++) {
      if (a.d < 0) {
        a.d = choose(a);
        if (a.d < 0) return;
      }
      const tx = a.c + DIRS[a.d][0], ty = a.r + DIRS[a.d][1];
      const dist = (1 - a.f) * TILE;
      if (left < dist) {
        a.f += left / TILE;
        return;
      }
      left -= dist;
      a.c = tx;
      a.r = ty;
      a.f = 0;
      const nd = choose(a);
      a.d = nd;
      if (nd < 0) return;
    }
  }
  const pos = (a) => ({
    x: OX + (a.c + (a.d >= 0 ? DIRS[a.d][0] * a.f : 0)) * TILE + TILE / 2,
    y: OY + (a.r + (a.d >= 0 ? DIRS[a.d][1] * a.f : 0)) * TILE + TILE / 2,
  });

  S.arcade = {
    start(game, cab) {
      const ps = find('P'), gs = find('G');
      const dots = new Set();
      for (let rr = 0; rr < ROWS; rr++) for (let c = 0; c < COLS; c++) if (MAZE[rr][c] === '.') dots.add(rr * COLS + c);
      st = {
        cab, t: 0, score: 0, won: false, wonT: 0, blipT: 0,
        pl: { c: ps.c, r: ps.r, d: -1, f: 0, want: -1, face: 1 },
        gb: { c: gs.c, r: gs.r, d: 2, f: 0 },
        dots,
      };
      game.scene = 'arcade';
      S.audio.play('start');
    },

    get state() {
      return st;
    },

    update(game) {
      const inp = S.input;
      if (game.timerOn) game.frames++;
      if (!st) {
        game.scene = 'play';
        return;
      }
      st.t++;
      if (st.won) {
        if (++st.wonT > 90) {
          st.cab.win(game);
          st = null;
          game.scene = 'play';
        }
        return;
      }
      if (inp.hit('back')) {
        st = null;
        game.scene = 'play';
        game.showHint('CATCH THE GOBBLER TO OPEN THE GATE', 120);
        return;
      }
      const pl = st.pl, gb = st.gb;
      if (inp.held('right')) pl.want = 0;
      else if (inp.held('down')) pl.want = 1;
      else if (inp.held('left')) pl.want = 2;
      else if (inp.held('up')) pl.want = 3;
      // turn round at once; other turns wait for a tile centre
      if (pl.d >= 0 && pl.f > 0 && pl.want === (pl.d + 2) % 4) {
        pl.c += DIRS[pl.d][0];
        pl.r += DIRS[pl.d][1];
        pl.f = 1 - pl.f;
        pl.d = pl.want;
      }
      move(pl, PLAYER_SPEED, (a) => {
        const k = a.r * COLS + a.c;
        if (st.dots.delete(k)) {
          st.score += 10;
          if (st.blipT <= 0) {
            S.audio.play('blip');
            st.blipT = 4;
          }
        }
        if (a.want >= 0 && open(a.c, a.r, a.want)) return a.want;
        if (a.d >= 0 && open(a.c, a.r, a.d)) return a.d;
        return -1;
      });
      if (st.blipT > 0) st.blipT--;
      if (pl.d === 0) pl.face = 1;
      else if (pl.d === 2) pl.face = -1;
      // the Gobbler flees: at each junction it takes the way furthest from you (with a little randomness)
      const speed = st.t > TIRED_AFTER ? TIRED_SPEED : GOB_SPEED;
      move(gb, speed, (a) => {
        const dist = bfs(pl.c, pl.r);
        const opts = [];
        for (let d = 0; d < 4; d++) {
          if (!open(a.c, a.r, d)) continue;
          if (a.d >= 0 && d === (a.d + 2) % 4) continue;
          const nc = a.c + DIRS[d][0], nr = a.r + DIRS[d][1];
          opts.push({ d, score: dist[nr * COLS + nc] + Math.random() * 3 });
        }
        if (!opts.length) return a.d >= 0 ? (a.d + 2) % 4 : -1;
        opts.sort((x, y) => y.score - x.score);
        return Math.random() < 0.15 && opts.length > 1 ? opts[1].d : opts[0].d;
      });
      const a = pos(pl), b = pos(gb);
      if (Math.hypot(a.x - b.x, a.y - b.y) < 11) {
        st.won = true;
        st.score += 1000;
        S.audio.play('caught');
      }
    },

    draw(g, game) {
      const t = game.t;
      // the cabinet bezel
      r(g, 0, 0, VW, VH, '#1a0a2a');
      for (let k = 0; k < 3; k++) r(g, 0, VH - 6 + k * 2, VW, 2, ['#e8283a', '#ffd21f', '#1fa84a'][k]);
      g.fillStyle = '#05030f';
      g.fillRect(OX - 10, 18, COLS * TILE + 20, ROWS * TILE + 36);
      g.strokeStyle = '#7a4ab0';
      g.lineWidth = 2;
      g.strokeRect(OX - 11, 17, COLS * TILE + 22, ROWS * TILE + 38);
      T(g, 'GOBBLER', VW / 2, 4, { scale: 2, align: 'center', color: `hsl(${(t * 3) % 360},100%,65%)`, shadow: '#000' });
      if (!st) return;
      T(g, 'SCORE ' + String(st.score).padStart(5, '0'), OX, 26, { color: '#ffffff' });
      T(g, 'CATCH IT!', OX + COLS * TILE, 26, { align: 'right', color: '#ffe14f' });
      // maze
      for (let rr = 0; rr < ROWS; rr++)
        for (let c = 0; c < COLS; c++) {
          const x = OX + c * TILE, y = OY + rr * TILE;
          if (MAZE[rr][c] === '#') {
            r(g, x, y, TILE, TILE, '#140a2a');
            if (!wall(c, rr - 1)) r(g, x, y, TILE, 2, '#3dff9a');
            if (!wall(c, rr + 1)) r(g, x, y + TILE - 2, TILE, 2, '#3dff9a');
            if (!wall(c - 1, rr)) r(g, x, y, 2, TILE, '#3dff9a');
            if (!wall(c + 1, rr)) r(g, x + TILE - 2, y, 2, TILE, '#3dff9a');
          } else if (st.dots.has(rr * COLS + c)) r(g, x + 7, y + 7, 2, 2, '#4fd8ff');
        }
      // the Gobbler: purple, toothy, with antennae
      const b = pos(st.gb);
      const chomp = Math.floor(t / 6) % 2;
      g.fillStyle = st.won && Math.floor(t / 4) % 2 ? '#ffffff' : '#9b4fff';
      g.beginPath();
      g.arc(b.x, b.y + 1, 6, 0, Math.PI * 2);
      g.fill();
      r(g, Math.round(b.x) - 4, Math.round(b.y) - 9, 1, 4, '#9b4fff');
      r(g, Math.round(b.x) + 3, Math.round(b.y) - 9, 1, 4, '#9b4fff');
      r(g, Math.round(b.x) - 5, Math.round(b.y) - 10, 2, 2, '#ffe14f');
      r(g, Math.round(b.x) + 3, Math.round(b.y) - 10, 2, 2, '#ffe14f');
      r(g, Math.round(b.x) - 3, Math.round(b.y) - 3, 2, 2, '#ffffff');
      r(g, Math.round(b.x) + 1, Math.round(b.y) - 3, 2, 2, '#ffffff');
      r(g, Math.round(b.x) - 4, Math.round(b.y) + 2, 8, chomp ? 2 : 3, '#2a0040');
      for (let k = 0; k < 4; k++) r(g, Math.round(b.x) - 4 + k * 2, Math.round(b.y) + 2, 1, 1, '#ffffff');
      // you
      const a = pos(st.pl);
      g.save();
      g.translate(Math.round(a.x), Math.round(a.y) - 2);
      if (st.pl.face < 0) g.scale(-1, 1);
      S.art.drawFace(g, game.character, 0, 0);
      g.restore();
      // scanlines
      g.fillStyle = 'rgba(0,0,0,0.18)';
      for (let y = 18; y < OY + ROWS * TILE + 18; y += 2) g.fillRect(OX - 10, y, COLS * TILE + 20, 1);
      if (st.won) {
        T(g, 'CAUGHT IT!', VW / 2, OY + 80, { scale: 4, align: 'center', color: '#ffe14f', glow: '#ff4fd8', shadow: '#000' });
      } else if (st.t < 120) {
        T(g, 'CATCH THE GOBBLER!', VW / 2, OY + 88, { scale: 2, align: 'center', color: '#ffffff', shadow: '#000' });
      }
      T(g, S.say('ARROWS TO MOVE    ESC TO LEAVE', 'PAD TO MOVE    EXIT TO LEAVE'), VW / 2, VH - 18, { align: 'center', color: '#8a80b0' });
    },
  };
})();
