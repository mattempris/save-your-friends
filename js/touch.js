'use strict';
// Touch controls for tablets and phones.
// On-screen buttons press the same key codes as the keyboard, so the game logic is unchanged.
// The buttons shown depend on the current scene (body[data-scene] drives the CSS).

(function () {
  const S = SYF, inp = S.input;

  // What a tap on the game picture (not on a button) does in each scene.
  const TAP = { greeting: 'Enter', title: 'Enter', board: 'Enter', pause: 'KeyP', complete: 'Enter', results: 'Enter', next: 'Enter' };

  const layer = document.createElement('div');
  layer.id = 'touch';
  layer.innerHTML = `
    <div class="pad" data-zone="pad"><span class="u">&#9650;</span><span class="d">&#9660;</span><span class="l">&#9664;</span><span class="r">&#9654;</span></div>
    <div class="acts">
      <button class="btn act" data-code="KeyX">X</button>
      <button class="btn jump" data-code="Space">JUMP</button>
    </div>
    <div class="sys">
      <button class="btn small" data-code="KeyL" data-show="title">TIMES</button>
      <button class="btn small" data-code="ArrowRight" data-show="title">LEVEL</button>
      <button class="btn small" data-code="Escape" data-show="select">BACK</button>
      <button class="btn small" data-code="KeyP" data-show="play pause">II</button>
      <button class="btn small" data-code="Escape" data-show="arcade">EXIT</button>
      <button class="btn small" data-code="Enter" data-show="pause">QUIT</button>
      <button class="btn small" data-code="Enter" data-show="initials">SAVE</button>
      <button class="btn small" data-code="KeyM" data-show="title play pause">&#9835;</button>
    </div>`;
  document.body.appendChild(layer);
  const pad = layer.querySelector('.pad');
  const buttons = [...layer.querySelectorAll('.btn')];

  const pointers = new Map(); // pointerId -> { owner: 'pad' | 'btn' | 'tap', x, y }
  let heldNow = new Set();

  function enable() {
    if (S.touchMode) return;
    S.touchMode = true;
    document.body.classList.add('touch');
    S.fitCanvas();
  }
  if (/[?&]touch\b/.test(location.search) || matchMedia('(pointer: coarse)').matches) enable();

  const visible = (el) => el.getClientRects().length > 0;

  function buttonAt(x, y) {
    for (const b of buttons) {
      if (!visible(b)) continue;
      const r = b.getBoundingClientRect();
      const m = 10; // forgiving edge for thumbs
      if (x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m) return b;
    }
    return null;
  }

  function inPad(x, y) {
    if (!visible(pad)) return false;
    const r = pad.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return Math.hypot(x - cx, y - cy) <= r.width * 0.65;
  }

  // 8-way direction from the pad centre. Diagonals press two directions (for example run + climb).
  function padCodes(x, y, out) {
    const r = pad.getBoundingClientRect();
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.12) return;
    const sector = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)); // -4..4, 0 = right, 2 = down
    const s = (sector + 8) % 8;
    if (s === 7 || s === 0 || s === 1) out.add('ArrowRight');
    if (s === 3 || s === 4 || s === 5) out.add('ArrowLeft');
    if (s === 1 || s === 2 || s === 3) out.add('ArrowDown');
    if (s === 5 || s === 6 || s === 7) out.add('ArrowUp');
  }

  // Work out which codes are held from every finger, then press and release the differences.
  function sync() {
    const next = new Set();
    const showPad = visible(pad);
    pad.classList.remove('on-u', 'on-d', 'on-l', 'on-r');
    for (const b of buttons) b.classList.remove('on');
    for (const p of pointers.values()) {
      if (p.owner === 'pad' && showPad) padCodes(p.x, p.y, next);
      else if (p.owner === 'btn') {
        const b = buttonAt(p.x, p.y);
        if (b) {
          next.add(b.dataset.code);
          b.classList.add('on');
        }
      }
    }
    if (next.has('ArrowUp')) pad.classList.add('on-u');
    if (next.has('ArrowDown')) pad.classList.add('on-d');
    if (next.has('ArrowLeft')) pad.classList.add('on-l');
    if (next.has('ArrowRight')) pad.classList.add('on-r');
    for (const c of next) if (!heldNow.has(c)) {
      inp.down[c] = true;
      inp.pressed[c] = true;
    }
    for (const c of heldNow) if (!next.has(c)) inp.down[c] = false;
    heldNow = next;
  }

  function goFullscreen() {
    const el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    try {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        const r = req.call(el);
        if (r && r.catch) r.catch(() => {});
      }
    } catch (e) {
      /* fullscreen is optional */
    }
  }

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') enable();
    if (!S.touchMode) return;
    S.audio && S.audio.unlock();
    let owner;
    if (inPad(e.clientX, e.clientY)) owner = 'pad';
    else if (buttonAt(e.clientX, e.clientY)) owner = 'btn';
    else {
      owner = 'tap';
      const scene = S.game && S.game.scene;
      const code = TAP[scene];
      if (scene === 'select') {
        // Character select needs to know where on the picture was touched.
        const cr = S.canvas.getBoundingClientRect();
        inp.tap = { x: ((e.clientX - cr.left) / cr.width) * S.VIEW_W, y: ((e.clientY - cr.top) / cr.height) * S.VIEW_H };
      } else if (code) {
        // Only in menus; a short press is enough for the game to see it this frame.
        inp.pressed[code] = true;
        if (scene === 'title' && e.pointerType !== 'mouse') goFullscreen();
      }
    }
    pointers.set(e.pointerId, { owner, x: e.clientX, y: e.clientY });
    sync();
    e.preventDefault();
  }, { passive: false });

  window.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX;
    p.y = e.clientY;
    sync();
  });

  const end = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    sync();
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  window.addEventListener('blur', () => {
    pointers.clear();
    sync();
  });

  // Stop the browser from zooming, scrolling, selecting text or opening menus during play.
  const block = (e) => {
    if (S.touchMode) e.preventDefault();
  };
  document.addEventListener('touchstart', block, { passive: false });
  document.addEventListener('touchmove', block, { passive: false });
  document.addEventListener('gesturestart', block);
  document.addEventListener('contextmenu', block);
  document.addEventListener('dblclick', block);
  // iOS only resumes audio reliably from touchend.
  document.addEventListener('touchend', () => S.audio && S.audio.unlock());

  // Show the buttons that suit the current scene.
  let lastScene = '';
  function watch() {
    const scene = (S.game && S.game.scene) || 'loading';
    if (scene !== lastScene) {
      lastScene = scene;
      document.body.dataset.scene = scene;
      for (const b of buttons) {
        const show = b.dataset.show;
        b.hidden = !!show && !show.split(' ').includes(scene);
      }
      sync(); // release anything that just disappeared
    }
    requestAnimationFrame(watch);
  }
  requestAnimationFrame(watch);
})();
