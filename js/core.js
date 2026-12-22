'use strict';
// Core: namespace, constants, maths helpers, input, fixed-timestep loop, canvas scaling.

const SYF = (window.SYF = {});

SYF.VIEW_W = 480;
SYF.VIEW_H = 270;
SYF.FLOOR_H = 270;
SYF.FLOORS = 5;
SYF.WORLD_W = 2400;
SYF.WORLD_H = SYF.FLOOR_H * SYF.FLOORS;
SYF.SLAB_H = 40;
SYF.PLAYER_HW = 5;
SYF.PLAYER_H = 22;
SYF.DEBUG = /[?&]debug\b/.test(location.search);

SYF.groundY = (f) => f * SYF.FLOOR_H + 230;
SYF.floorTop = (f) => f * SYF.FLOOR_H;

// ---------- maths ----------
SYF.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
SYF.lerp = (a, b, t) => a + (b - a) * t;
SYF.approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
SYF.rand = (a, b) => a + Math.random() * (b - a);
SYF.overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
SYF.pointIn = (px, py, r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
SYF.circleRect = (cx, cy, rad, r) => {
  const nx = SYF.clamp(cx, r.x, r.x + r.w);
  const ny = SYF.clamp(cy, r.y, r.y + r.h);
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy < rad * rad;
};
// Deterministic pseudo-random in [0,1) for a number seed (stable decoration).
SYF.hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
SYF.floorOf = (y) => SYF.clamp(Math.floor((y - 1) / SYF.FLOOR_H), 0, SYF.FLOORS - 1);
SYF.fmtTime = (t) => {
  if (t == null || !isFinite(t)) return '--:--.--';
  const cs = Math.floor(t * 100);
  const m = Math.floor(cs / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const c = cs % 100;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(c).padStart(2, '0');
};
SYF.bezier = (p, t) => {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return {
    x: a * p[0].x + b * p[1].x + c * p[2].x + d * p[3].x,
    y: a * p[0].y + b * p[1].y + c * p[2].y + d * p[3].y,
  };
};

// ---------- input ----------
const KEYMAP = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  jump: ['Space'],
  action: ['KeyX', 'KeyK'],
  start: ['Enter', 'NumpadEnter'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
  board: ['KeyL'],
  back: ['Escape', 'Backspace'],
};
SYF.KEYMAP = KEYMAP;
const GAME_CODES = new Set([].concat(...Object.values(KEYMAP)));

SYF.input = {
  down: Object.create(null),
  pressed: Object.create(null),
  typed: [],
  tap: null, // { x, y } in game pixels, set by a touch on the game picture
  held(name) {
    return KEYMAP[name].some((c) => this.down[c]);
  },
  hit(name) {
    return KEYMAP[name].some((c) => this.pressed[c]);
  },
  code(c) {
    return !!this.pressed[c];
  },
  endFrame() {
    this.pressed = Object.create(null);
    this.typed.length = 0;
    this.tap = null;
  },
  // Used by the debug test harness.
  press(code) {
    this.down[code] = true;
    this.pressed[code] = true;
  },
  release(code) {
    this.down[code] = false;
  },
  clear() {
    this.down = Object.create(null);
  },
};

window.addEventListener('keydown', (e) => {
  if (SYF.audio) SYF.audio.unlock();
  if (!e.repeat) {
    SYF.input.pressed[e.code] = true;
    if (/^[a-zA-Z]$/.test(e.key)) SYF.input.typed.push(e.key.toUpperCase());
  }
  SYF.input.down[e.code] = true;
  if (GAME_CODES.has(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => {
  SYF.input.down[e.code] = false;
});
window.addEventListener('blur', () => SYF.input.clear());
window.addEventListener('pointerdown', () => SYF.audio && SYF.audio.unlock());

// ---------- loop ----------
SYF.startLoop = (update, render) => {
  const STEP = 1000 / 60;
  let acc = 0;
  let last = performance.now();
  function frame(now) {
    acc += Math.min(now - last, 250);
    last = now;
    while (acc >= STEP) {
      update();
      SYF.input.endFrame();
      acc -= STEP;
    }
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
};

// ---------- canvas ----------
SYF.canvas = document.getElementById('game');
SYF.ctx = SYF.canvas.getContext('2d');
SYF.ctx.imageSmoothingEnabled = false;

function fitCanvas() {
  const sx = window.innerWidth / SYF.VIEW_W;
  const sy = window.innerHeight / SYF.VIEW_H;
  let s = Math.min(sx, sy);
  // Whole-number scaling keeps pixels crisp on a monitor. On a touch screen, fill the width instead.
  if (s >= 1 && !SYF.touchMode) s = Math.floor(s);
  SYF.canvas.style.width = Math.floor(SYF.VIEW_W * s) + 'px';
  SYF.canvas.style.height = Math.floor(SYF.VIEW_H * s) + 'px';
}
SYF.touchMode = false;
SYF.fitCanvas = fitCanvas;
// Pick the keyboard or the touch wording for an on-screen prompt.
SYF.say = (keys, touch) => (SYF.touchMode ? touch : keys);
window.addEventListener('resize', fitCanvas);
window.addEventListener('orientationchange', () => setTimeout(fitCanvas, 200));
document.addEventListener('fullscreenchange', fitCanvas);
fitCanvas();
