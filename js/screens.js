'use strict';
// Screens: loading, title, leaderboard, HUD, pause/death overlays, level complete, initials entry, next-level card.

(function () {
  const S = SYF;
  const r = S.art.rect;
  const T = (g, s, x, y, o) => S.art.text(g, s, x, y, o);
  const VW = S.VIEW_W, VH = S.VIEW_H;

  const stars = [];
  for (let k = 0; k < 120; k++) stars.push({ x: Math.random() * VW, y: Math.random() * VH, z: 0.2 + Math.random() * 1.2 });

  function starfield(g, t) {
    r(g, 0, 0, VW, VH, '#05030f');
    for (const s of stars) {
      s.x -= s.z * 0.6;
      if (s.x < 0) {
        s.x += VW;
        s.y = Math.random() * VH;
      }
      g.globalAlpha = Math.min(1, s.z);
      r(g, Math.floor(s.x), Math.floor(s.y), s.z > 1 ? 2 : 1, 1, '#ffffff');
    }
    g.globalAlpha = 1;
    // synth grid floor
    g.strokeStyle = S.festive ? 'rgba(170,220,255,0.35)' : 'rgba(255,43,214,0.35)';
    g.lineWidth = 1;
    const horizon = 200;
    for (let k = 0; k < 8; k++) {
      const y = horizon + Math.pow((k + (t * 0.02) % 1) / 8, 2) * 70;
      g.beginPath();
      g.moveTo(0, Math.round(y) + 0.5);
      g.lineTo(VW, Math.round(y) + 0.5);
      g.stroke();
    }
    for (let x = -VW; x < VW * 2; x += 40) {
      g.beginPath();
      g.moveTo(VW / 2 + (x - VW / 2) * 0.2, horizon);
      g.lineTo(x, VH);
      g.stroke();
    }
  }

  function neonTitle(g, t, y) {
    const hue = (t * 2) % 360;
    // at Christmas the two lines glow red and green, swapping over
    const swap = Math.floor(t / 30) % 2 === 0;
    const glowA = S.festive ? (swap ? '#ff2a2a' : '#2adc4a') : `hsl(${hue},100%,60%)`;
    const glowB = S.festive ? (swap ? '#2adc4a' : '#ff2a2a') : `hsl(${(hue + 120) % 360},100%,60%)`;
    T(g, 'SAVE YOUR', VW / 2, y, { scale: 4, align: 'center', color: '#ffffff', glow: glowA, glowBlur: 12, shadow: S.festive ? '#3a0000' : '#3a0050' });
    T(g, 'FRIENDS', VW / 2, y + 34, { scale: 5, align: 'center', color: '#ffe14f', glow: glowB, glowBlur: 14, shadow: S.festive ? '#003a10' : '#5a2000' });
  }

  function boardTable(g, list, x, y, highlight, rows, t) {
    T(g, 'RANK  NAME   TIME', x, y, { color: '#4fd8ff' });
    for (let k = 0; k < rows; k++) {
      const e = list[k];
      const yy = y + 12 + k * 10;
      const hl = k === highlight && Math.floor(t / 8) % 2 === 0;
      const col = hl ? '#ffe14f' : k === 0 ? '#ff4fd8' : '#ffffff';
      const rank = String(k + 1).padStart(2, ' ');
      T(g, rank + '.  ' + (e ? e.name.padEnd(3, ' ') : '---') + '   ' + (e ? S.fmtTime(e.time) : '--:--.--'), x, yy, { color: e ? col : '#55506a' });
      if (e && e.char) S.art.drawFace(g, e.char, x + 57, yy + 3);
    }
  }

  // Draw a character enlarged, feet at (x, yFeet).
  function bigChar(g, ch, x, yFeet, scale, pose, t, facing = 1) {
    g.save();
    g.translate(Math.round(x), Math.round(yFeet));
    g.scale(scale, scale);
    S.art.drawPlayer(g, { x: 0, y: 0, facing, pose, animT: t, invulnT: 0, item: null, state: 'normal', char: ch }, t);
    g.restore();
  }

  // Character select layout: five slots across the screen.
  const SLOT = { x0: 16, w: 56, top: 50, h: 172, feet: 168 };

  S.screens = {
    selectSlotAt(x, y) {
      if (y < SLOT.top || y > SLOT.top + SLOT.h) return -1;
      const k = Math.floor((x - SLOT.x0) / SLOT.w);
      return k >= 0 && k < S.art.CHAR_ORDER.length ? k : -1;
    },

    select(g, game) {
      const t = game.t;
      starfield(g, t);
      T(g, 'CHOOSE YOUR HERO', VW / 2, 14, { scale: 3, align: 'center', color: '#ffe14f', glow: '#ff8a1f', shadow: '#5a2000' });
      S.art.CHAR_ORDER.forEach((ch, k) => {
        const sel = ch === game.character;
        const x = SLOT.x0 + k * SLOT.w;
        const cx = x + SLOT.w / 2;
        g.fillStyle = sel ? 'rgba(255,79,216,0.18)' : 'rgba(20,14,48,0.55)';
        g.fillRect(x + 3, SLOT.top, SLOT.w - 6, SLOT.h);
        if (sel) {
          g.save();
          g.shadowColor = '#ff4fd8';
          g.shadowBlur = 10;
          g.strokeStyle = Math.floor(t / 8) % 2 ? '#ff4fd8' : '#ffe14f';
          g.lineWidth = 2;
          g.strokeRect(x + 4, SLOT.top + 1, SLOT.w - 8, SLOT.h - 2);
          g.restore();
          T(g, '|', cx, SLOT.top + 6 + (Math.floor(t / 10) % 2), { align: 'center', color: '#ffe14f' });
        } else {
          g.strokeStyle = 'rgba(138,128,176,0.5)';
          g.lineWidth = 1;
          g.strokeRect(x + 3.5, SLOT.top + 0.5, SLOT.w - 7, SLOT.h - 1);
        }
        g.save();
        if (!sel) g.globalAlpha = 0.65;
        bigChar(g, ch, cx, SLOT.feet, sel ? 3.4 : 2.6, sel ? 'run' : 'idle', sel ? game.selectT : t);
        g.restore();
        const nm = S.art.CHARS[ch].short || [S.art.CHARS[ch].name];
        nm.forEach((l, j) => T(g, l, cx, SLOT.feet + 12 + j * 10, { align: 'center', color: sel ? '#ffffff' : '#8a80b0', shadow: sel ? '#3a0050' : null }));
      });
      if (Math.floor(t / 30) % 2 === 0)
        T(g, S.say('{ } TO CHOOSE    ENTER TO PLAY    ESC BACK', 'TAP TO CHOOSE    TAP AGAIN TO PLAY'), VW / 2, 240, { align: 'center', color: '#ffffff' });
    },

    loading(g, game) {
      r(g, 0, 0, VW, VH, '#05030f');
      T(g, 'SAVE YOUR FRIENDS', VW / 2, 100, { scale: 2, align: 'center', color: '#ff4fd8' });
      T(g, 'LOADING', VW / 2, 130, { align: 'center', color: '#ffffff' });
      const w = 200, pct = game.loadProgress;
      r(g, VW / 2 - w / 2 - 2, 146, w + 4, 12, '#ffffff');
      r(g, VW / 2 - w / 2, 148, w, 8, '#05030f');
      r(g, VW / 2 - w / 2, 148, Math.round(w * pct), 8, '#4fd8ff');
      T(g, Math.round(pct * 100) + '%', VW / 2, 166, { align: 'center', color: '#4fd8ff' });
    },

    title(g, game) {
      const t = game.t;
      starfield(g, t);
      if (S.festive) {
        S.xmas.tree(g, 46, 132, t);
        S.xmas.tree(g, VW - 46, 132, t);
        S.xmas.fairyLights(g, t, 2);
        S.xmas.snow(g, t);
      }
      neonTitle(g, t, 22);
      const lv = game.titleLevel;
      const lvCol = ['#4fd8ff', '#9cff4a', '#ffb43f', '#ff4fd8', '#ff4f4f'][lv - 1] || '#4fd8ff';
      if (game.maxLevel() > 1) {
        T(g, '{ LEVEL ' + lv + ' }', VW / 2, 98, { scale: 2, align: 'center', color: lvCol });
      } else T(g, 'LEVEL 1', VW / 2, 98, { scale: 2, align: 'center', color: lvCol });
      if (Math.floor(t / 30) % 2 === 0) T(g, S.say('PRESS ENTER TO START', 'TAP TO START'), VW / 2, 122, { scale: 1, align: 'center', color: '#ffffff' });
      // controls
      const cx = 22, cy = 148;
      T(g, 'CONTROLS', cx, cy, { color: '#ffe14f' });
      const lines = S.touchMode
        ? ['PAD { }    MOVE', 'PAD ^ |    CLIMB', 'JUMP       JUMP / FLY', 'X          USE ITEM', 'II PAUSE']
        : ['{ } OR A D  MOVE', '^ | OR W S  CLIMB', 'SPACE      JUMP / FLY', 'X          USE ITEM', 'P PAUSE    M MUTE'];
      lines.forEach((l, k) => T(g, l, cx, cy + 12 + k * 10, { color: '#d8d0ff' }));
      // top times
      const list = S.boardFor(lv).load();
      T(g, 'LEVEL ' + lv + ' TIMES', 300, cy, { color: '#ffe14f' });
      for (let k = 0; k < 5; k++) {
        const e = list[k];
        T(g, (k + 1) + '. ' + (e ? e.name.padEnd(3, ' ') + '    ' + S.fmtTime(e.time) : '---    --:--.--'), 300, cy + 12 + k * 10, { color: e ? (k === 0 ? '#ff4fd8' : '#ffffff') : '#55506a' });
        if (e && e.char) S.art.drawFace(g, e.char, 348, cy + 15 + k * 10);
      }
      const more = game.maxLevel() > 1 ? S.say('{ } CHOOSE LEVEL    ', 'LEVEL BUTTON CHOOSES    ') : '';
      T(g, more + S.say('L  FULL LEADERBOARD', 'TIMES  FULL LEADERBOARD'), VW / 2, 256, { align: 'center', color: '#8a80b0' });
      if (S.festive) {
        const c = Math.floor(t / 20) % 2;
        T(g, 'MERRY CHRISTMAS!', VW / 2, 224, { scale: 2, align: 'center', color: c ? '#ff3a3a' : '#3cdc5a', shadow: '#000' });
        T(g, 'OPEN THE PRESENTS FOR SURPRISES', VW / 2, 242, { align: 'center', color: '#ffd21f' });
      }
      // a little runner crossing the screen
      const px = ((t * 1.5) % (VW + 40)) - 20;
      const who = S.art.CHAR_ORDER[Math.floor((t * 1.5) / (VW + 40)) % S.art.CHAR_ORDER.length];
      S.art.drawPlayer(g, { x: px, y: 140, facing: 1, pose: 'run', animT: t, invulnT: 0, item: null, state: 'normal', char: who }, t);
    },

    board(g, game, highlight = -1, heading = 'LEADERBOARD', level = 1) {
      const t = game.t;
      starfield(g, t);
      T(g, heading, VW / 2, 20, { scale: 3, align: 'center', color: '#ffe14f', glow: '#ff8a1f', shadow: '#5a2000' });
      boardTable(g, S.boardFor(level).load(), 150, 64, highlight, 10, t);
      if (Math.floor(t / 30) % 2 === 0) T(g, S.say('PRESS ENTER', 'TAP TO CONTINUE'), VW / 2, 240, { align: 'center', color: '#ffffff' });
    },

    initials(g, game) {
      const t = game.t;
      starfield(g, t);
      T(g, 'NEW FAST TIME!', VW / 2, 34, { scale: 3, align: 'center', color: '#ff4fd8', glow: '#ff4fd8', shadow: '#3a0050' });
      T(g, S.fmtTime(game.finalTime), VW / 2, 72, { scale: 3, align: 'center', color: '#ffe14f' });
      T(g, 'ENTER YOUR INITIALS', VW / 2, 112, { align: 'center', color: '#ffffff' });
      bigChar(g, game.character, 70, 190, 3, 'run', t);
      bigChar(g, game.character, VW - 70, 190, 3, 'run', t, -1);
      const ini = game.initials;
      for (let k = 0; k < 3; k++) {
        const x = VW / 2 - 45 + k * 30;
        const sel = k === ini.pos;
        T(g, ini.letters[k], x + 12, 130, { scale: 4, align: 'center', color: sel ? '#ffe14f' : '#ffffff' });
        r(g, x, 162, 24, 2, sel && Math.floor(t / 8) % 2 === 0 ? '#ffe14f' : '#55506a');
        if (sel) {
          T(g, '^', x + 12, 120, { align: 'center', color: '#4fd8ff' });
          T(g, '|', x + 12, 168, { align: 'center', color: '#4fd8ff' });
        }
      }
      T(g, S.say('TYPE OR USE ^ | { }   ENTER TO SAVE', 'USE THE PAD ^ | { }   THEN SAVE'), VW / 2, 200, { align: 'center', color: '#8a80b0' });
    },

    next(g, game) {
      const t = game.t;
      starfield(g, t);
      if (game.level === 1) {
        // you, your new friend and the flower
        const f = game.friends[0];
        bigChar(g, game.character, VW / 2 - 70, 100, 3, 'run', t);
        if (f) bigChar(g, f, VW / 2 + 70, 100, 3, 'run', t + 9, -1);
        g.save();
        g.translate(VW / 2, 66);
        g.scale(3, 3);
        S.art.drawItem(g, 'flower', 0, 0, t);
        g.restore();
        T(g, f ? 'YOU SAVED THE ' + S.art.CHARS[f].name + '!' : 'LEVEL 1 DONE!', VW / 2, 116, { scale: 2, align: 'center', color: '#ff4fd8', glow: '#ff4fd8' });
        T(g, 'THE FLOWER GIVES YOU A DOUBLE JUMP:', VW / 2, 146, { align: 'center', color: '#ffffff' });
        T(g, 'PRESS JUMP AGAIN IN THE AIR', VW / 2, 158, { align: 'center', color: '#ffffff' });
        T(g, 'ON TO LEVEL 2!', VW / 2, 186, { scale: 2, align: 'center', color: '#9cff4a' });
        if (Math.floor(t / 30) % 2 === 0) T(g, S.say('PRESS ENTER TO PLAY', 'TAP TO PLAY'), VW / 2, 236, { align: 'center', color: '#ffffff' });
      } else if (game.level === 2) {
        // you and both friends, on to Level 3
        const crew = [game.character, ...game.friends];
        crew.forEach((c, k) => bigChar(g, c, VW / 2 + (k - (crew.length - 1) / 2) * 70, 110, 3, Math.floor((t + k * 10) / 20) % 2 ? 'jump' : 'idle', t + k * 5));
        const f = game.friends[1];
        T(g, 'LEVEL 2 DONE!', VW / 2, 24, { scale: 3, align: 'center', color: '#ffe14f', glow: '#ff8a1f', shadow: '#5a2000' });
        T(g, f ? 'YOU SAVED THE ' + S.art.CHARS[f].name + '!' : 'WELL DONE!', VW / 2, 128, { scale: 2, align: 'center', color: '#ff4fd8', glow: '#ff4fd8' });
        T(g, 'TWO MORE FRIENDS ARE LOCKED UP.', VW / 2, 156, { align: 'center', color: '#ffffff' });
        T(g, 'ON TO LEVEL 3!', VW / 2, 182, { scale: 2, align: 'center', color: '#ffb43f' });
        if (Math.floor(t / 30) % 2 === 0) T(g, S.say('PRESS ENTER TO PLAY', 'TAP TO PLAY'), VW / 2, 236, { align: 'center', color: '#ffffff' });
      } else {
        const crew = [game.character, ...game.friends];
        const gap = Math.min(70, 400 / Math.max(1, crew.length - 1));
        crew.forEach((c, k) => bigChar(g, c, VW / 2 + (k - (crew.length - 1) / 2) * gap, 120, 3, Math.floor((t + k * 10) / 20) % 2 ? 'jump' : 'idle', t + k * 5));
        const blink = Math.floor(t / 30) % 2 === 0;
        if (game.level === 3) {
          T(g, 'LEVEL 3 DONE!', VW / 2, 24, { scale: 3, align: 'center', color: '#ffe14f', glow: '#ff8a1f', shadow: '#5a2000' });
          T(g, 'YOU SAVED ALL YOUR FRIENDS!', VW / 2, 140, { scale: 2, align: 'center', color: '#ff4fd8' });
          T(g, 'NEXT: SUPER SQUISH SQUISH', VW / 2, 170, { align: 'center', color: '#ffffff' });
          T(g, 'ON TO LEVEL 4!', VW / 2, 190, { scale: 2, align: 'center', color: '#ff4fd8' });
        } else if (game.level === 4) {
          T(g, 'LEVEL 4 DONE!', VW / 2, 24, { scale: 3, align: 'center', color: '#ffe14f', glow: '#ff8a1f', shadow: '#5a2000' });
          T(g, 'NOW FOR THE HARDEST LEVEL...', VW / 2, 146, { align: 'center', color: '#ffffff' });
          T(g, 'COINS -5S  DIAMONDS -10S  DYING +5S', VW / 2, 162, { align: 'center', color: '#ffd21f' });
          T(g, 'ON TO LEVEL 5!', VW / 2, 186, { scale: 2, align: 'center', color: '#ff4f4f' });
        } else {
          // the happy ending: everyone with presents
          crew.forEach((c, k) => {
            g.save();
            g.translate(VW / 2 + (k - (crew.length - 1) / 2) * gap + 14, 104);
            g.scale(1.6, 1.6);
            S.art.drawItem(g, 'presents', 0, 0, t);
            g.restore();
          });
          T(g, 'HAPPY ENDING!', VW / 2, 24, { scale: 4, align: 'center', color: '#ffe14f', glow: `hsl(${(t * 4) % 360},100%,60%)`, shadow: '#5a2000' });
          T(g, 'PRESENTS FOR EVERYONE!', VW / 2, 146, { scale: 2, align: 'center', color: '#ff4fd8' });
          T(g, 'THANKS FOR PLAYING SAVE YOUR FRIENDS', VW / 2, 180, { align: 'center', color: '#ffffff' });
        }
        if (blink) T(g, S.say(game.level < 5 ? 'PRESS ENTER TO PLAY' : 'PRESS ENTER', game.level < 5 ? 'TAP TO PLAY' : 'TAP TO CONTINUE'), VW / 2, 236, { align: 'center', color: '#ffffff' });
      }
    },

    hud(g, game) {
      const p = game.player, t = game.t;
      g.fillStyle = 'rgba(5,3,15,0.7)';
      g.fillRect(0, 0, VW, 15);
      const time = game.time();
      T(g, 'TIME', 4, 4, { color: '#4fd8ff' });
      T(g, S.fmtTime(time), 32, 4, { color: game.timerOn || game.finalTime != null ? '#ffffff' : '#8a80b0' });
      if (game.penaltyFlash > 0) T(g, '+5S', 86, 4, { color: Math.floor(t / 4) % 2 ? '#ff4f4f' : '#ffffff' });
      else if (game.bonusFlash > 0) T(g, '-' + game.bonus + 'S', 86, 4, { color: Math.floor(t / 4) % 2 ? '#ffd21f' : '#ffffff' });
      // item
      T(g, 'ITEM', 180, 4, { color: '#4fd8ff' });
      r(g, 206, 1, 13, 13, '#2a2048');
      if (p.item) {
        g.save();
        g.translate(212, 8);
        g.scale(0.75, 0.75);
        S.art.drawItem(g, p.item, 0, 0, t);
        g.restore();
        T(g, S.art.ITEM_NAMES[p.item], 222, 4, { color: '#ffe14f' });
      }
      T(g, 'FLOOR ' + (Math.min(4, game.curFloor) + 1) + '/5', VW - 4, 4, { align: 'right', color: '#4fd8ff' });
      // friends following you, and the key
      game.friends.forEach((c, k) => S.art.drawFace(g, c, 336 + k * 13, 8));
      if (game.hasKey) {
        g.save();
        g.translate(312, 8);
        g.scale(0.8, 0.8);
        S.art.drawItem(g, 'key', 0, 0, t);
        g.restore();
      }
      if (game.hasMap) {
        g.save();
        g.translate(296, 8);
        g.scale(0.7, 0.7);
        S.art.drawItem(g, 'map', 0, 0, t);
        g.restore();
      }
      // speed gauge on the roller coaster you drive
      const gv = p.state === 'ride' && p.vehicle && p.vehicle.gauge ? p.vehicle.gauge() : null;
      if (gv) {
        const max = 8, w = 120, x0 = VW / 2 - w / 2, y = 22;
        const inBand = gv.v >= gv.min && gv.v <= gv.max;
        T(g, 'SPEED', x0 - 4, y, { align: 'right', color: '#4fd8ff', shadow: '#000' });
        r(g, x0 - 1, y - 1, w + 2, 9, '#ffffff');
        r(g, x0, y, w, 7, '#2a2048');
        r(g, x0 + Math.round((w * gv.min) / max), y, Math.round((w * (gv.max - gv.min)) / max), 7, '#1f8a3a');
        const nx = x0 + Math.round((w * S.clamp(gv.v, 0, max)) / max);
        r(g, nx - 1, y - 3, 3, 13, inBand ? '#ffffff' : Math.floor(t / 4) % 2 ? '#ff4f4f' : '#ffe14f');
        T(g, 'NEXT: ' + gv.label, x0 + w + 6, y, { color: '#ffe14f', shadow: '#000' });
      }
      if (S.audio.muted) T(g, 'MUTED', VW - 64, 4, { align: 'right', color: '#8a80b0' });

      // super speed bar
      if (p.speedT > 0) {
        T(g, 'SUPER SPEED', 4, 20, { color: '#ffe14f' });
        r(g, 72, 21, 60, 5, '#2a2048');
        r(g, 72, 21, Math.round(60 * (p.speedT / game.SPEED_T)), 5, '#ffe14f');
      }
      // toxicity
      if (p.tox > 0.01) {
        const y = p.speedT > 0 ? 30 : 20;
        const danger = p.tox / (game.toxMax || game.TOX_MAX);
        T(g, 'POISON', 4, y, { color: danger > 0.6 && Math.floor(t / 4) % 2 ? '#ff4f4f' : '#9cff4a' });
        r(g, 44, y + 1, 80, 5, '#2a2048');
        r(g, 44, y + 1, Math.round(80 * Math.min(1, danger)), 5, danger > 0.6 ? '#ff4f4f' : '#9cff4a');
      }
      // boss health
      const b = game.bossInView;
      if (b && b.state === 'active') {
        T(g, b.name, VW / 2, 20, { align: 'center', color: b.color });
        r(g, VW / 2 - 51, 29, 102, 7, '#ffffff');
        r(g, VW / 2 - 50, 30, 100, 5, '#2a0010');
        r(g, VW / 2 - 50, 30, Math.round(100 * (b.hp / b.maxHp)), 5, b.color);
      }
      // floor banner
      if (game.floorBannerT > 0) {
        const th = S.art.themes[game.curFloor];
        const a = Math.min(1, game.floorBannerT / 20);
        g.save();
        g.globalAlpha = a;
        T(g, 'FLOOR ' + (game.curFloor + 1), VW / 2, 70, { scale: 3, align: 'center', color: '#ffffff', glow: th.accent, shadow: '#000' });
        T(g, th.name, VW / 2, 98, { scale: 2, align: 'center', color: th.accent, shadow: '#000' });
        g.restore();
      }
      // huge words (AVOCADO!)
      const bt = game.bigText;
      if (bt) {
        const a = Math.min(1, bt.t / 15, (bt.max - bt.t) / 6 + 0.2);
        const wob = Math.sin(t * 0.3) * 3;
        g.save();
        g.globalAlpha = a;
        const sc = Math.min(8, Math.floor(440 / (bt.text.length * 6)));
        T(g, bt.text, VW / 2, 92 + wob, { scale: sc, align: 'center', color: bt.colors[0], glow: bt.colors[1], glowBlur: 14, shadow: bt.colors[2] || '#000' });
        g.restore();
      }
      // the forest map unrolls on screen for a moment
      if (game.mapShowT > 0) {
        const forest = game.world.entities.find((e) => e instanceof S.E.Forest);
        if (forest) {
          const a = Math.min(1, game.mapShowT / 20, (160 - game.mapShowT) / 12 + 0.05);
          const mw = 340, mh = 96, mx = VW / 2 - mw / 2, my = 44;
          const dir = game.world.floors[game.curFloor].dir;
          const pg = (x) => (dir > 0 ? x : S.WORLD_W - x);
          const p0 = pg(forest.startX), p1 = p0 + 1440;
          const sx = (x) => mx + 20 + ((pg(x) - p0) / (p1 - p0)) * (mw - 40);
          g.save();
          g.globalAlpha = a;
          r(g, mx - 4, my, 4, mh, '#c8a868');
          r(g, mx + mw, my, 4, mh, '#c8a868');
          r(g, mx, my, mw, mh, '#e8d8a8');
          T(g, 'FOREST MAP', VW / 2, my + 6, { scale: 2, align: 'center', color: '#5a3a1a' });
          const py = my + 62;
          for (let x = mx + 20; x < mx + mw - 20; x += 6) r(g, x, py, 3, 1, '#5a3a1a');
          for (const l of forest.launchers) {
            const a1 = sx(l.xNear), a2 = sx(l.xFar);
            r(g, Math.min(a1, a2), py - (l.height === 'low' ? 4 : 12), Math.abs(a2 - a1), 2, '#c83a2a');
            T(g, l.height === 'low' ? 'LOW' : 'HIGH', (a1 + a2) / 2, py + 8, { align: 'center', color: '#c83a2a' });
          }
          for (const w of forest.wires) {
            const x = Math.round(sx(w.x));
            T(g, 'X', x, py - 3, { align: 'center', color: '#c83a2a' });
          }
          T(g, 'X = TRIP WIRE: JUMP IT    RED LINE = ARROWS', VW / 2, my + mh - 12, { align: 'center', color: '#5a3a1a' });
          g.restore();
        }
      }
      // hint line
      if (game.hintT > 0 && game.hintText) {
        const w = S.art.textWidth(game.hintText) + 10;
        g.fillStyle = 'rgba(5,3,15,0.8)';
        g.fillRect(VW / 2 - w / 2, VH - 20, w, 13);
        T(g, game.hintText, VW / 2, VH - 17, { align: 'center', color: '#ffe14f' });
      }
      if (!game.timerOn && game.finalTime == null && game.curFloor === 0 && game.t % 60 < 40)
        T(g, 'RUN { THROUGH THE START BANNER', VW / 2, VH - 30, { align: 'center', color: '#ffffff', shadow: '#000' });
    },

    pause(g) {
      g.fillStyle = 'rgba(5,3,15,0.7)';
      g.fillRect(0, 0, VW, VH);
      T(g, 'PAUSED', VW / 2, 100, { scale: 4, align: 'center', color: '#ffffff', glow: '#4fd8ff' });
      T(g, S.say('P TO RESUME    ENTER TO QUIT', 'TAP TO RESUME    QUIT TO EXIT'), VW / 2, 150, { align: 'center', color: '#d8d0ff' });
    },

    dead(g, game) {
      const p = game.player;
      const a = Math.min(0.6, (100 - p.stateT) / 60);
      const poison = game.deathText === 'POISONED!';
      g.fillStyle = poison ? `rgba(40,120,20,${a})` : `rgba(140,20,20,${a})`;
      g.fillRect(0, 0, VW, VH);
      const sc = Math.min(4, Math.floor(440 / (game.deathText.length * 6)));
      T(g, game.deathText, VW / 2, 100, { scale: sc, align: 'center', color: poison ? '#9cff4a' : '#ff8a8a', shadow: '#000' });
      T(g, 'BACK TO THE START OF THE FLOOR  +5 SECONDS', VW / 2, 140, { align: 'center', color: '#ffffff', shadow: '#000' });
      T(g, game.level >= 4 ? 'DYING ADDS 5 SECONDS' : game.level >= 2 ? 'TIP: RUN STRAIGHT FOR THE MASK' : 'TIP: GET SUPER SPEED FIRST', VW / 2, 154, { align: 'center', color: '#ffe14f', shadow: '#000' });
    },

    complete(g, game) {
      const t = game.t;
      const a = Math.min(0.75, game.completeT / 60);
      g.fillStyle = `rgba(5,3,15,${a})`;
      g.fillRect(0, 0, VW, VH);
      if (game.completeT < 20) return;
      T(g, game.level === 5 ? 'VICTORY!' : 'LEVEL COMPLETE!', VW / 2, 60, { scale: 3, align: 'center', color: '#ffe14f', glow: `hsl(${(t * 4) % 360},100%,60%)`, shadow: '#000' });
      T(g, 'YOUR TIME', VW / 2, 104, { align: 'center', color: '#4fd8ff' });
      T(g, S.fmtTime(game.finalTime), VW / 2, 118, { scale: 4, align: 'center', color: '#ffffff', shadow: '#3a0050' });
      if (game.penalty > 0) T(g, 'INCLUDES +' + game.penalty + 'S OF HITS', VW / 2, 154, { align: 'center', color: '#ff8a8a' });
      if (game.bonus > 0) T(g, 'AND -' + game.bonus + 'S OF COINS', VW / 2, 166, { align: 'center', color: '#ffd21f' });
      if (game.completeT > 90 && Math.floor(t / 30) % 2 === 0) T(g, S.say('PRESS ENTER', 'TAP TO CONTINUE'), VW / 2, 200, { align: 'center', color: '#ffffff' });
    },
  };
})();
