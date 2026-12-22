'use strict';
// Art: bitmap font, floor themes, pre-rendered backgrounds and neon letters, player and item sprites.

SYF.art = {};

// ---------- 5x7 bitmap font ----------
const GLYPHS = {
  A: '01110 10001 10001 11111 10001 10001 10001',
  B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111',
  F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111',
  H: '10001 10001 10001 11111 10001 10001 10001',
  I: '01110 00100 00100 00100 00100 00100 01110',
  J: '00111 00010 00010 00010 00010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001',
  L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001',
  N: '10001 10001 11001 10101 10011 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101',
  R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110',
  T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100',
  W: '10001 10001 10001 10101 10101 10101 01010',
  X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100',
  Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110',
  1: '00100 01100 00100 00100 00100 00100 01110',
  2: '01110 10001 00001 00010 00100 01000 11111',
  3: '11111 00010 00100 00010 00001 10001 01110',
  4: '00010 00110 01010 10010 11111 00010 00010',
  5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110',
  7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100',
  '.': '00000 00000 00000 00000 00000 01100 01100',
  ':': '00000 01100 01100 00000 01100 01100 00000',
  '!': '00100 00100 00100 00100 00100 00000 00100',
  '?': '01110 10001 00001 00010 00100 00000 00100',
  '-': '00000 00000 00000 11111 00000 00000 00000',
  '+': '00000 00100 00100 11111 00100 00100 00000',
  '/': '00001 00001 00010 00100 01000 10000 10000',
  "'": '00100 00100 01000 00000 00000 00000 00000',
  ',': '00000 00000 00000 00000 01100 00100 01000',
  '>': '01000 00100 00010 00001 00010 00100 01000',
  '<': '00010 00100 01000 10000 01000 00100 00010',
  '(': '00010 00100 01000 01000 01000 00100 00010',
  ')': '01000 00100 00010 00010 00010 00100 01000',
  '=': '00000 00000 11111 00000 11111 00000 00000',
  '_': '00000 00000 00000 00000 00000 00000 11111',
  '#': '01010 01010 11111 01010 11111 01010 01010',
  '*': '00000 10101 01110 11111 01110 10101 00000',
  '&': '01100 10010 10100 01000 10101 10010 01101',
  '%': '11001 11010 00010 00100 01000 01011 10011',
  // Arrow glyphs: ^ up, | down, { left, } right
  '^': '00100 01110 10101 00100 00100 00100 00100',
  '|': '00100 00100 00100 00100 10101 01110 00100',
  '{': '00000 00100 01000 11111 01000 00100 00000',
  '}': '00000 00100 00010 11111 00010 00100 00000',
};
const GLYPH_PIX = {};
for (const k in GLYPHS) {
  const rows = GLYPHS[k].split(' ');
  const pix = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < 5; x++) if (row[x] === '1') pix.push(x, y);
  });
  GLYPH_PIX[k] = pix;
}

SYF.art.textWidth = (str, scale = 1) => Math.max(0, String(str).length * 6 * scale - scale);

// opts: scale, color, align ('left'|'center'|'right'), shadow (colour), glow (colour)
SYF.art.text = (g, str, x, y, opts = {}) => {
  const s = opts.scale || 1;
  str = String(str).toUpperCase();
  const w = SYF.art.textWidth(str, s);
  let x0 = x;
  if (opts.align === 'center') x0 = x - w / 2;
  else if (opts.align === 'right') x0 = x - w;
  x0 = Math.round(x0);
  y = Math.round(y);
  const build = (ox, oy) => {
    g.beginPath();
    for (let i = 0; i < str.length; i++) {
      const pix = GLYPH_PIX[str[i]];
      if (!pix) continue;
      const cx = x0 + i * 6 * s + ox;
      for (let j = 0; j < pix.length; j += 2) g.rect(cx + pix[j] * s, y + pix[j + 1] * s + oy, s, s);
    }
  };
  if (opts.shadow) {
    build(s, s);
    g.fillStyle = opts.shadow;
    g.fill();
  }
  build(0, 0);
  if (opts.glow) {
    g.save();
    g.shadowColor = opts.glow;
    g.shadowBlur = opts.glowBlur || 8;
    g.fillStyle = opts.color || '#fff';
    g.fill();
    g.restore();
  }
  g.fillStyle = opts.color || '#fff';
  g.fill();
};

const r = (g, x, y, w, h, c) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
SYF.art.rect = r;

// ---------- floor themes (one set per level) ----------
SYF.art.themeSets = {};
SYF.art.themeSets[1] = [
  { name: 'NEON CITY', sky: ['#0a0d2e', '#2a1050'], slab: '#6e2a20', slabHi: '#a8462f', mortar: '#2a0f0c', accent: '#ff4fd8', star: '#ffffff' },
  { name: 'TOXIC WORKS', sky: ['#120826', '#3a1046'], slab: '#3d2a5c', slabHi: '#5d4486', mortar: '#1a1028', accent: '#7dff6a', star: '#c8ffb8' },
  { name: 'WILD PEAKS', sky: ['#04131f', '#0f3c4a'], slab: '#2f4a3a', slabHi: '#4c7258', mortar: '#122018', accent: '#4fd8ff', star: '#d8f4ff' },
  { name: 'RETRO RIDE', sky: ['#14001f', '#4a0a4a'], slab: '#4a1450', slabHi: '#7a2a84', mortar: '#1c0420', accent: '#ff2bd6', star: '#ffd6f8' },
  { name: 'THE DIG', sky: ['#020d08', '#0b2a1a'], slab: '#4a3420', slabHi: '#6c4c2e', mortar: '#20160c', accent: '#ffe14f', star: '#fff6c8' },
];
SYF.art.themeSets[2] = [
  { name: 'HAMMER YARD', sky: ['#1a0a1e', '#5a2030'], slab: '#4a4050', slabHi: '#6a6078', mortar: '#201a28', accent: '#ffb43f', star: '#ffe8c8' },
  { name: 'VINE JUNGLE', sky: ['#03140a', '#0f3a1c'], slab: '#3a4a22', slabHi: '#5a7036', mortar: '#18200c', accent: '#9cff4a', star: '#e8ffd0' },
  { name: 'TENTACLE DEEP', sky: ['#020a1a', '#06304a'], slab: '#1a3a4a', slabHi: '#2a5a6a', mortar: '#0a1a24', accent: '#4fffc8', star: '#c8fff0' },
  { name: 'GAS GARDEN', sky: ['#10081a', '#28320e'], slab: '#4a3a2a', slabHi: '#6a5a3a', mortar: '#201810', accent: '#c8ff3a', star: '#f0ffd0' },
  { name: 'FIRE ISLAND', sky: ['#1a0408', '#6a1a10'], slab: '#3a2a2a', slabHi: '#5a3a30', mortar: '#1a0c0c', accent: '#ff8a1f', star: '#ffe0c0' },
];
SYF.art.themeSets[3] = [
  { name: 'MONSTER YARD', sky: ['#120a1e', '#4a2a14'], slab: '#4a3a2a', slabHi: '#6a5238', mortar: '#201810', accent: '#ff3a5a', star: '#ffe8c8' },
  { name: 'COASTER PEAK', sky: ['#081428', '#2a4a78'], slab: '#3a3a52', slabHi: '#56567a', mortar: '#16162a', accent: '#ffb43f', star: '#e8f0ff' },
  { name: 'TRAP FOREST', sky: ['#020a04', '#0a2410'], slab: '#2a3a1a', slabHi: '#3e5426', mortar: '#101a08', accent: '#ff4f4f', star: '#d0ffd0' },
  { name: 'PIT OF DOOM', sky: ['#1a0604', '#4a1a0a'], slab: '#4a2a1a', slabHi: '#6a3e26', mortar: '#200e06', accent: '#ff8a1f', star: '#ffd8b0' },
  { name: 'SOUND SYSTEM BEACH', sky: ['#1a0830', '#ff7a3a'], slab: '#a88a50', slabHi: '#d8b878', mortar: '#6a5028', accent: '#1fa84a', star: '#fff0c8' },
];
SYF.art.themeSets[4] = [
  { name: 'SQUISH STAIRS', sky: ['#0a1a10', '#1a5a3a'], slab: '#3a5a3a', slabHi: '#5a8a5a', mortar: '#1a2a1a', accent: '#9cff4a', star: '#e8ffd8', bg: 'blobs' },
  { name: 'LASER LAB', sky: ['#04040e', '#101a3a'], slab: '#3a4050', slabHi: '#5a6478', mortar: '#1a1e28', accent: '#ff2020', star: '#c8d8ff', bg: 'lab' },
  { name: 'SMOKY CHAOS', sky: ['#0e0a14', '#3a3446'], slab: '#4a4450', slabHi: '#6a6478', mortar: '#201c28', accent: '#c8ff3a', star: '#e8e8f0', bg: 'smoke' },
  { name: 'POTATO PARTY', sky: ['#1a0a2a', '#6a2a6a'], slab: '#8a5a2a', slabHi: '#b07a3a', mortar: '#3a2410', accent: '#ffe14f', star: '#fff0d0', bg: 'party' },
  { name: 'SQUISH FACTORY', sky: ['#100808', '#3a2a20'], slab: '#4a3a30', slabHi: '#6a5040', mortar: '#201814', accent: '#ffb43f', star: '#ffe0c0', bg: 'factory' },
];
SYF.art.themeSets[5] = [
  { name: 'KNIFE ALLEY', sky: ['#0a0a10', '#3a2a3a'], slab: '#4a4a58', slabHi: '#7a7a88', mortar: '#1a1a22', accent: '#d8e0f0', star: '#ffffff', bg: 'knives' },
  { name: 'THE KNIFE BOX', sky: ['#100a04', '#4a3010'], slab: '#5a4a30', slabHi: '#8a7048', mortar: '#2a2010', accent: '#ffe14f', star: '#fff0c8', bg: 'desert' },
  { name: 'THE DROP', sky: ['#02040a', '#0a1430'], slab: '#30384a', slabHi: '#4a5468', mortar: '#101420', accent: '#4fd8ff', star: '#c8f0ff', bg: 'shaft' },
  { name: 'CHICKEN ORBS', sky: ['#0a1a2a', '#4a7aa8'], slab: '#6a4a2a', slabHi: '#8a6a3a', mortar: '#2a1a0a', accent: '#ff8a1f', star: '#ffffff', bg: 'farm' },
  { name: 'TAXI VS SANTA', sky: ['#04081a', '#1a2a5a'], slab: '#5a5a68', slabHi: '#d8e8ff', mortar: '#2a2a38', accent: '#ff3a3a', star: '#ffffff', bg: 'snow' },
];
SYF.art.themes = SYF.art.themeSets[1];

// ---------- pre-render tasks (driven by the loading screen) ----------
SYF.art.bgSets = { 1: [], 2: [], 3: [], 4: [], 5: [] };
SYF.art.bg = SYF.art.bgSets[1];
SYF.art.letters = { J: [], M: [], T: [] };
// Switch the floor themes and backgrounds to a level's set.
SYF.art.useLevel = (n) => {
  SYF.art.themes = SYF.art.themeSets[n] || SYF.art.themeSets[1];
  SYF.art.bg = SYF.art.bgSets[n] || SYF.art.bgSets[1];
};
SYF.art.HUES = [320, 285, 200, 175, 120, 55, 30, 0];

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeBackground(i) {
  const W = 480, H = 230;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const th = SYF.art.themeSets[1][i];
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, th.sky[0]);
  grad.addColorStop(1, th.sky[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // stars
  for (let k = 0; k < 70; k++) {
    const x = Math.floor(SYF.hash(k * 3 + i * 101) * W);
    const y = Math.floor(SYF.hash(k * 7 + i * 31) * H * 0.7);
    g.globalAlpha = 0.3 + SYF.hash(k * 11 + i) * 0.7;
    r(g, x, y, 1, 1, th.star);
  }
  g.globalAlpha = 1;
  if (i === 0) {
    // distant neon city skyline
    for (let x = 0; x < W; ) {
      const bw = 18 + Math.floor(SYF.hash(x + 5) * 30);
      const bh = 40 + Math.floor(SYF.hash(x + 9) * 90);
      r(g, x, H - bh, bw - 2, bh, '#140a30');
      for (let wy = H - bh + 6; wy < H - 6; wy += 8)
        for (let wx = x + 3; wx < x + bw - 5; wx += 6)
          if (SYF.hash(wx * 13 + wy) > 0.55) r(g, wx, wy, 2, 3, SYF.hash(wx + wy) > 0.5 ? '#ff4fd866' : '#4fd8ff55');
      x += bw;
    }
  } else if (i === 1) {
    // factory chimneys and haze
    g.fillStyle = '#7dff6a22';
    g.beginPath();
    g.arc(380, 50, 26, 0, Math.PI * 2);
    g.fill();
    for (let x = 10; x < W; x += 70) {
      const h = 60 + SYF.hash(x) * 70;
      r(g, x, H - h, 26, h, '#1d0f30');
      r(g, x + 6, H - h - 40, 10, 40, '#1d0f30');
      r(g, x + 6, H - h - 42, 10, 3, '#7dff6a55');
    }
  } else if (i === 2) {
    // layered mountain silhouettes
    const layers = [['#0c2a36', 120, 0.9], ['#123a44', 80, 1.7]];
    for (const [col, amp, f] of layers) {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) {
        const y = H - amp * (0.5 + 0.5 * Math.abs(Math.sin((x / W) * Math.PI * 2 * f + f)));
        g.lineTo(x, y);
      }
      g.lineTo(W, H);
      g.fill();
    }
    g.fillStyle = '#e8f8ff';
    g.beginPath();
    g.arc(90, 40, 14, 0, Math.PI * 2);
    g.fill();
  } else if (i === 3) {
    // synthwave sun and perspective grid
    const sun = g.createLinearGradient(0, 40, 0, 150);
    sun.addColorStop(0, '#ffe14f');
    sun.addColorStop(1, '#ff2bd6');
    g.fillStyle = sun;
    g.beginPath();
    g.arc(240, 140, 70, Math.PI, 0);
    g.fill();
    for (let y = 100; y < 140; y += 8) r(g, 170, y, 140, 2 + (y - 100) / 10, th.sky[1]);
    g.strokeStyle = '#ff2bd655';
    g.lineWidth = 1;
    for (let y = 150; y < H; y += Math.max(4, (y - 140) / 3)) {
      g.beginPath();
      g.moveTo(0, Math.round(y) + 0.5);
      g.lineTo(W, Math.round(y) + 0.5);
      g.stroke();
    }
    for (let x = -480; x < 960; x += 40) {
      g.beginPath();
      g.moveTo(240 + (x - 240) * 0.15, 140);
      g.lineTo(x, H);
      g.stroke();
    }
  } else {
    // cave: stalactites and glowing roots
    g.fillStyle = '#06180f';
    for (let x = 0; x < W; x += 16) {
      const h = 10 + SYF.hash(x * 3) * 40;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 8, h);
      g.lineTo(x + 16, 0);
      g.fill();
    }
    for (let k = 0; k < 30; k++) {
      const x = SYF.hash(k * 17) * W, y = 60 + SYF.hash(k * 29) * 150;
      r(g, Math.floor(x), Math.floor(y), 2, 2, '#ffe14f55');
    }
  }
  SYF.art.bgSets[1][i] = c;
}

// Level 2 backgrounds.
function makeBackground2(i) {
  const W = 480, H = 230;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const th = SYF.art.themeSets[2][i];
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, th.sky[0]);
  grad.addColorStop(1, th.sky[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  for (let k = 0; k < 50; k++) {
    const x = Math.floor(SYF.hash(k * 5 + i * 77) * W);
    const y = Math.floor(SYF.hash(k * 9 + i * 13) * H * 0.6);
    g.globalAlpha = 0.25 + SYF.hash(k * 3 + i) * 0.6;
    r(g, x, y, 1, 1, th.star);
  }
  g.globalAlpha = 1;
  if (i === 0) {
    // workshop yard: big sunset, cranes and sheds
    const sun = g.createLinearGradient(0, 60, 0, 170);
    sun.addColorStop(0, '#ffd04f');
    sun.addColorStop(1, '#ff5a3a');
    g.fillStyle = sun;
    g.beginPath();
    g.arc(330, 170, 60, Math.PI, 0);
    g.fill();
    for (let x = 0; x < W; x += 90) {
      const h = 50 + SYF.hash(x + 3) * 40;
      r(g, x, H - h, 60, h, '#24121e');
      g.fillStyle = '#24121e';
      g.beginPath();
      g.moveTo(x - 4, H - h);
      g.lineTo(x + 30, H - h - 16);
      g.lineTo(x + 64, H - h);
      g.fill();
      for (let wx = x + 8; wx < x + 54; wx += 12) r(g, wx, H - h + 12, 6, 6, SYF.hash(wx) > 0.5 ? '#ffb43f55' : '#3a1e2e');
    }
    // crane
    r(g, 60, 40, 4, 150, '#2e1a26');
    r(g, 30, 40, 120, 4, '#2e1a26');
    for (let x = 34; x < 146; x += 8) r(g, x, 44, 1, 6, '#2e1a26');
    r(g, 130, 44, 1, 40, '#2e1a26');
  } else if (i === 1) {
    // jungle: tree trunks, canopy, hanging leaves
    for (let x = 10; x < W; x += 60) {
      const w = 12 + SYF.hash(x) * 10;
      r(g, x, 20, w, H - 20, '#0a2410');
      r(g, x + 2, 20, 2, H - 20, '#123818');
    }
    g.fillStyle = '#0d3016';
    for (let x = -20; x < W + 20; x += 34) {
      g.beginPath();
      g.arc(x, 18 + SYF.hash(x + 7) * 16, 30, 0, Math.PI * 2);
      g.fill();
    }
    for (let k = 0; k < 40; k++) {
      const x = SYF.hash(k * 11) * W, len = 20 + SYF.hash(k * 13) * 60;
      r(g, Math.floor(x), 20, 1, len, '#1f5a24');
      r(g, Math.floor(x) - 2, 20 + len, 5, 3, '#2f7a30');
    }
    for (let k = 0; k < 20; k++) r(g, Math.floor(SYF.hash(k * 23) * W), Math.floor(80 + SYF.hash(k * 29) * 130), 2, 2, '#c8ff3a66');
  } else if (i === 2) {
    // deep water: light rays, kelp, bubbles, a sunken ruin
    g.fillStyle = 'rgba(120,255,230,0.06)';
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      g.moveTo(60 + k * 90, 0);
      g.lineTo(90 + k * 90, 0);
      g.lineTo(40 + k * 90, H);
      g.lineTo(0 + k * 90, H);
      g.fill();
    }
    r(g, 300, 110, 120, 120, '#0a2434');
    for (let x = 304; x < 420; x += 22) r(g, x, 90, 12, 140, '#0c2c3e');
    r(g, 296, 84, 128, 8, '#0e3448');
    for (let k = 0; k < 14; k++) {
      const x = SYF.hash(k * 7) * W, h = 50 + SYF.hash(k * 3) * 100;
      g.strokeStyle = k % 2 ? '#0e4a30' : '#126040';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x, H);
      for (let y = H; y > H - h; y -= 10) g.lineTo(x + Math.sin(y * 0.08 + k) * 5, y);
      g.stroke();
    }
    for (let k = 0; k < 30; k++) {
      g.strokeStyle = '#8ff4ff55';
      g.lineWidth = 1;
      g.beginPath();
      g.arc(SYF.hash(k * 31) * W, SYF.hash(k * 37) * H, 1 + SYF.hash(k) * 3, 0, Math.PI * 2);
      g.stroke();
    }
  } else if (i === 3) {
    // greenhouse: glass panes on a frame, with plants
    g.strokeStyle = '#3a4a2a';
    g.lineWidth = 2;
    for (let x = 0; x <= W; x += 48) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, H);
      g.stroke();
    }
    for (let y = 30; y < H; y += 50) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    g.fillStyle = 'rgba(200,255,120,0.05)';
    for (let x = 0; x < W; x += 96) g.fillRect(x + 4, 4, 40, H);
    for (let k = 0; k < 16; k++) {
      const x = SYF.hash(k * 17) * W;
      g.fillStyle = k % 2 ? '#1a3a14' : '#24501a';
      g.beginPath();
      g.ellipse(x, H - 10, 10 + SYF.hash(k) * 14, 30 + SYF.hash(k * 5) * 40, 0, Math.PI, 0);
      g.fill();
    }
  } else {
    // fire island: sea, distant smoking volcano, sunset
    r(g, 0, 160, W, 70, '#3a0c10');
    for (let y = 164; y < H; y += 6) r(g, 0, y, W, 1, '#5a1a18');
    g.fillStyle = '#2a0a0c';
    g.beginPath();
    g.moveTo(240, 160);
    g.lineTo(330, 70);
    g.lineTo(360, 70);
    g.lineTo(460, 160);
    g.fill();
    r(g, 333, 66, 24, 6, '#ff5a1f');
    g.fillStyle = 'rgba(80,40,40,0.5)';
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.arc(345 + k * 8, 50 - k * 9, 8 + k * 2, 0, Math.PI * 2);
      g.fill();
    }
    for (let k = 0; k < 4; k++) {
      const x = 30 + k * 50;
      r(g, x, 110, 3, 50, '#1a0606');
      g.fillStyle = '#1a0606';
      g.beginPath();
      g.ellipse(x + 1, 110, 16, 5, 0.3, 0, Math.PI * 2);
      g.fill();
    }
  }
  SYF.art.bgSets[2][i] = c;
}


function makeBackground3(i) {
  const W = 480, H = 230;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const th = SYF.art.themeSets[3][i];
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, th.sky[0]);
  grad.addColorStop(1, th.sky[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  const h = (n) => SYF.hash(n + i * 101);
  if (i !== 4)
    for (let k = 0; k < 50; k++) {
      g.globalAlpha = 0.25 + h(k * 3) * 0.6;
      r(g, Math.floor(h(k * 5) * W), Math.floor(h(k * 9) * H * 0.55), 1, 1, th.star);
    }
  g.globalAlpha = 1;
  if (i === 0) {
    // junkyard at sunset: piles of old cars and a crane with a magnet
    g.fillStyle = '#ff8a3a';
    g.beginPath();
    g.arc(120, 180, 50, Math.PI, 0);
    g.fill();
    for (let x = -20; x < W; x += 70) {
      const ph = 40 + h(x) * 50;
      g.fillStyle = '#2a1810';
      g.beginPath();
      g.moveTo(x, H);
      g.lineTo(x + 35, H - ph);
      g.lineTo(x + 80, H);
      g.fill();
      for (let k = 0; k < 4; k++) r(g, x + 20 + k * 8, H - ph * (0.3 + k * 0.12), 10, 5, k % 2 ? '#3a2418' : '#4a2e1e');
    }
    r(g, 340, 40, 4, 190, '#24140e');
    r(g, 300, 40, 120, 4, '#24140e');
    r(g, 302, 44, 1, 50, '#24140e');
    r(g, 294, 94, 18, 8, '#3a2418');
  } else if (i === 1) {
    // far mountains and clouds
    for (let layer = 0; layer < 2; layer++) {
      g.fillStyle = layer ? '#1e2e4e' : '#2a3e62';
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 40) g.lineTo(x, H - 60 - layer * 30 - h(x + layer * 9) * 70);
      g.lineTo(W, H);
      g.fill();
    }
    for (let k = 0; k < 5; k++) {
      g.fillStyle = 'rgba(232,240,255,0.18)';
      const cx = h(k * 7) * W, cy = 30 + h(k * 11) * 60;
      g.beginPath();
      g.ellipse(cx, cy, 40, 10, 0, 0, Math.PI * 2);
      g.fill();
    }
  } else if (i === 2) {
    // deep forest: layers of trunks and fireflies
    for (let layer = 0; layer < 3; layer++) {
      g.fillStyle = ['#06140a', '#0a1e0e', '#0e2812'][layer];
      for (let x = (layer * 17) % 30; x < W; x += 30 + layer * 8) {
        const w = 6 + layer * 3 + h(x + layer) * 6;
        g.fillRect(x, 0, w, H);
      }
      g.beginPath();
      for (let x = 0; x < W; x += 30) g.arc(x + h(x + layer * 5) * 20, 20 + layer * 10 + h(x) * 20, 26, 0, Math.PI * 2);
      g.fill();
    }
    for (let k = 0; k < 24; k++) r(g, Math.floor(h(k * 13) * W), 60 + Math.floor(h(k * 17) * 150), 1, 1, '#d8ff6a');
  } else if (i === 3) {
    // red canyon
    for (let layer = 0; layer < 2; layer++) {
      g.fillStyle = layer ? '#3a1408' : '#5a2210';
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 30) g.lineTo(x, H - 50 - layer * 40 - (h(x * 3 + layer) > 0.5 ? 60 : 20));
      g.lineTo(W, H);
      g.fill();
    }
    for (let k = 0; k < 3; k++) {
      const vx = 80 + k * 140, vy = 50 + k * 15;
      r(g, vx - 6, vy, 5, 1, '#1a0604');
      r(g, vx + 1, vy, 5, 1, '#1a0604');
      r(g, vx - 1, vy + 1, 2, 1, '#1a0604');
    }
  } else {
    // beach sunset over the sea
    const sun = g.createLinearGradient(0, 70, 0, 170);
    sun.addColorStop(0, '#ffe14f');
    sun.addColorStop(1, '#ff4f6a');
    g.fillStyle = sun;
    g.beginPath();
    g.arc(240, 160, 60, Math.PI, 0);
    g.fill();
    r(g, 0, 160, W, 70, '#1a4a7a');
    for (let y = 164; y < H; y += 6) for (let x = (y * 7) % 20; x < W; x += 24) r(g, x, y, 10, 1, '#4a8ab8');
    for (let y = 162; y < 200; y += 4) r(g, 200 - (y - 160), y, 80 + (y - 160) * 2, 1, 'rgba(255,225,79,0.35)');
    for (const px of [40, 430]) {
      for (let k = 0; k < 8; k++) r(g, px + k, 160 - k * 10, 4, 10, '#1a0a20');
      g.fillStyle = '#1a0a20';
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.ellipse(px + 8 + (k - 2) * 10, 84 + Math.abs(k - 2) * 6, 14, 4, (k - 2) * 0.5, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  SYF.art.bgSets[3][i] = c;
}

// Backgrounds for Levels 4 and 5, one style per floor.
function makeBackground45(level, i) {
  const W = 480, H = 230;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const th = SYF.art.themeSets[level][i];
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, th.sky[0]);
  grad.addColorStop(1, th.sky[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  const h = (n) => SYF.hash(n + i * 131 + level * 977);
  for (let k = 0; k < 60; k++) {
    g.globalAlpha = 0.2 + h(k * 3) * 0.6;
    r(g, Math.floor(h(k * 5) * W), Math.floor(h(k * 9) * H * 0.6), 1, 1, th.star);
  }
  g.globalAlpha = 1;
  const hills = (col, base, amp, step) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += step) g.lineTo(x, H - base - h(x + base) * amp);
    g.lineTo(W, H);
    g.fill();
  };
  switch (th.bg) {
    case 'blobs':
      for (let k = 0; k < 9; k++) {
        g.fillStyle = k % 2 ? '#1e5a2e' : '#2a7a3a';
        g.beginPath();
        g.ellipse(h(k) * W, H - 10 - h(k + 1) * 30, 30 + h(k + 2) * 40, 20 + h(k + 3) * 30, 0, Math.PI, 0);
        g.fill();
        r(g, h(k) * W - 6, H - 30 - h(k + 1) * 30, 3, 3, '#ffffff');
      }
      break;
    case 'lab':
      g.strokeStyle = 'rgba(79,216,255,0.15)';
      for (let x = 0; x < W; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = 0; y < H; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      for (let k = 0; k < 6; k++) {
        const x = 20 + k * 80;
        r(g, x, 120, 30, 110, '#1a2030');
        for (let y = 128; y < 220; y += 10) r(g, x + 4, y, 4, 3, h(k * 7 + y) > 0.5 ? '#ff2020' : '#4fd8ff');
      }
      break;
    case 'smoke':
      hills('#2a2632', 40, 60, 30);
      for (let k = 0; k < 14; k++) {
        g.fillStyle = 'rgba(200,200,210,0.08)';
        g.beginPath();
        g.arc(h(k) * W, 40 + h(k + 4) * 120, 30 + h(k + 8) * 40, 0, Math.PI * 2);
        g.fill();
      }
      break;
    case 'party':
      for (let k = 0; k < 12; k++) {
        const bx = h(k) * W, by = 30 + h(k + 3) * 110;
        g.fillStyle = ['#ff4fd8', '#ffe14f', '#4fd8ff', '#9cff4a'][k % 4];
        g.beginPath();
        g.ellipse(bx, by, 9, 11, 0, 0, Math.PI * 2);
        g.fill();
        r(g, bx, by + 11, 1, 24, '#d8d0ff');
      }
      hills('#3a1a3a', 20, 30, 40);
      break;
    case 'factory':
      for (let k = 0; k < 7; k++) {
        const x = k * 72, ch = 60 + h(k) * 70;
        r(g, x, H - ch, 50, ch, '#24181a');
        r(g, x + 30, H - ch - 40, 10, 40, '#24181a');
        for (let y = H - ch + 10; y < H; y += 14) r(g, x + 6, y, 8, 6, h(y + k) > 0.6 ? '#ffb43f66' : '#3a2a2a');
      }
      break;
    case 'knives':
      hills('#1a1420', 30, 50, 24);
      for (let k = 0; k < 8; k++) {
        const x = 20 + k * 60, kh = 60 + h(k) * 60;
        g.fillStyle = '#3a3a4a';
        g.beginPath();
        g.moveTo(x, H);
        g.lineTo(x + 8, H - kh);
        g.lineTo(x + 16, H);
        g.fill();
      }
      break;
    case 'desert':
      g.fillStyle = '#ffb43f';
      g.beginPath();
      g.arc(360, 90, 26, 0, Math.PI * 2);
      g.fill();
      hills('#6a4418', 30, 40, 50);
      hills('#4a2e10', 10, 20, 40);
      break;
    case 'shaft':
      for (let x = 0; x < W; x += 16) r(g, x, 0, 1, H, 'rgba(79,216,255,0.08)');
      for (let k = 0; k < 20; k++) r(g, h(k) * W, h(k + 2) * H, 2, 12, 'rgba(79,216,255,0.25)');
      break;
    case 'farm':
      hills('#3a6a2a', 20, 30, 60);
      r(g, 300, 120, 80, 70, '#8a2a1a');
      g.fillStyle = '#6a1a10';
      g.beginPath();
      g.moveTo(292, 120);
      g.lineTo(340, 90);
      g.lineTo(388, 120);
      g.fill();
      r(g, 328, 150, 24, 40, '#3a0a06');
      for (let x = 0; x < W; x += 14) r(g, x, 196, 2, 16, '#c8a868');
      r(g, 0, 200, W, 2, '#c8a868');
      break;
    case 'snow':
      for (let k = 0; k < 8; k++) {
        const x = k * 62, bh = 50 + h(k) * 80;
        r(g, x, H - bh, 54, bh, '#141a30');
        r(g, x, H - bh, 54, 4, '#e8f0ff');
        for (let y = H - bh + 12; y < H; y += 14) for (let wx = x + 6; wx < x + 50; wx += 12) r(g, wx, y, 5, 6, h(wx + y) > 0.55 ? '#ffd86a' : '#232a48');
      }
      for (let k = 0; k < 70; k++) r(g, h(k * 11) * W, h(k * 13) * H, 1, 1, '#ffffff');
      break;
  }
  SYF.art.bgSets[level][i] = c;
}

// Path for a letter in a w x h box (stroke-based, so extrusion layers are cheap).
function letterPath(ch, w, h) {
  const p = new Path2D();
  if (ch === 'J') {
    p.moveTo(w * 0.12, h * 0.07);
    p.lineTo(w * 0.94, h * 0.07);
    p.moveTo(w * 0.68, h * 0.07);
    p.lineTo(w * 0.68, h * 0.62);
    p.arc(w * 0.42, h * 0.62, w * 0.26, 0, Math.PI, false);
    p.lineTo(w * 0.16, h * 0.5);
  } else if (ch === 'T') {
    p.moveTo(w * 0.04, h * 0.08);
    p.lineTo(w * 0.96, h * 0.08);
    p.moveTo(w * 0.5, h * 0.08);
    p.lineTo(w * 0.5, h * 0.98);
  } else {
    p.moveTo(w * 0.1, h * 0.96);
    p.lineTo(w * 0.1, h * 0.05);
    p.lineTo(w * 0.5, h * 0.55);
    p.lineTo(w * 0.9, h * 0.05);
    p.lineTo(w * 0.9, h * 0.96);
  }
  return p;
}

function makeLetter(ch, w, h, hue) {
  const pad = 26, depth = 12;
  const c = makeCanvas(w + pad * 2 + depth, h + pad * 2 + depth);
  const g = c.getContext('2d');
  const path = letterPath(ch, w, h);
  const lw = Math.round(w * (ch === 'J' ? 0.17 : ch === 'T' ? 0.2 : 0.14));
  g.translate(pad, pad + depth);
  g.lineJoin = 'miter';
  g.lineCap = 'butt';
  for (let k = depth; k >= 1; k--) {
    g.save();
    g.translate(k, -k);
    g.strokeStyle = `hsl(${hue},85%,${10 + (depth - k) * 2.2}%)`;
    g.lineWidth = lw;
    g.stroke(path);
    g.restore();
  }
  g.save();
  g.shadowColor = `hsl(${hue},100%,60%)`;
  g.shadowBlur = 18;
  g.strokeStyle = `hsl(${hue},100%,52%)`;
  g.lineWidth = lw;
  g.stroke(path);
  g.stroke(path);
  g.restore();
  g.strokeStyle = `hsl(${hue},100%,86%)`;
  g.lineWidth = Math.max(2, Math.round(lw * 0.28));
  g.stroke(path);
  return { canvas: c, ox: pad, oy: pad + depth, w, h };
}

SYF.art.LETTER_SIZE = { J: [90, 100], M: [120, 200], T: [100, 130] };

SYF.art.buildTasks = () => {
  const tasks = [];
  for (let i = 0; i < 5; i++) tasks.push(() => makeBackground(i));
  for (let i = 0; i < 5; i++) tasks.push(() => makeBackground2(i));
  for (let i = 0; i < 5; i++) tasks.push(() => makeBackground3(i));
  for (let i = 0; i < 5; i++) tasks.push(() => makeBackground45(4, i));
  for (let i = 0; i < 5; i++) tasks.push(() => makeBackground45(5, i));
  for (const ch of ['J', 'M', 'T']) {
    const [w, h] = SYF.art.LETTER_SIZE[ch];
    SYF.art.HUES.forEach((hue, k) => tasks.push(() => (SYF.art.letters[ch][k] = makeLetter(ch, w, h, hue))));
  }
  return tasks;
};

// Draw a flashing neon letter whose bottom-left is at (x, yBottom).
SYF.art.drawLetter = (g, ch, x, yBottom, t) => {
  const set = SYF.art.letters[ch];
  if (!set.length) return;
  const k = Math.floor(t / 14) % set.length;
  const L = set[k];
  const blink = Math.floor(t / 7) % 23 === 0 ? 0.35 : 1;
  g.save();
  g.globalAlpha = blink;
  g.drawImage(L.canvas, Math.round(x - L.ox), Math.round(yBottom - L.h - L.oy));
  g.restore();
};

// ---------- player characters ----------
// Every character shares one skeleton: feet at y = 0, head from y = -23 to -13, facing +x.
// Each supplies its own head, body, leg and arm colours, plus optional extras behind the body (tails).
const EYE = '#1a1030';
const CHARS = {
  dog: {
    name: 'DOG', arm: '#b07438', hand: '#f4dcb0', legC: '#c8874a', shoe: '#8a5226',
    head(g, dy) {
      r(g, -3, -20 + dy, 7, 7, '#c8874a');
      r(g, 3, -17 + dy, 3, 4, '#f4dcb0');
      r(g, 5, -17 + dy, 2, 2, EYE);
      r(g, 3, -14 + dy, 2, 1, '#8a5226');
      r(g, 1, -18 + dy, 1, 2, EYE);
      r(g, -2, -21 + dy, 3, 2, '#8a5226');
      r(g, -2, -20 + dy, 3, 6, '#8a5226');
    },
    body(g, dy) {
      r(g, -3, -13 + dy, 7, 7, '#c8874a');
      r(g, 0, -12 + dy, 3, 5, '#f4dcb0');
      r(g, -3, -13 + dy, 7, 1, '#ff3f5a');
      r(g, 2, -12 + dy, 1, 1, '#ffe14f');
    },
    back(g, pose, f, t) {
      const w = Math.floor(t / 4) % 2;
      r(g, -5, -11, 2, 2, '#c8874a');
      r(g, -6 - w, -13, 2, 2, '#c8874a');
      r(g, -6 - w, -14, 2, 1, '#f4dcb0');
    },
  },
  girl: {
    name: 'GIRL', arm: '#d8307a', hand: '#f7c48b', legC: '#f7c48b', shoe: '#ff4fd8',
    head(g, dy) {
      r(g, -3, -19 + dy, 7, 6, '#f7c48b');
      r(g, -3, -21 + dy, 7, 3, '#5a2e1a');
      r(g, -4, -21 + dy, 1, 7, '#5a2e1a');
      r(g, -5, -19 + dy, 1, 6, '#5a2e1a');
      r(g, -6, -17 + dy, 1, 4, '#3a1a0a');
      r(g, 4, -20 + dy, 1, 2, '#5a2e1a');
      r(g, -5, -23 + dy, 3, 2, '#ff4fd8');
      r(g, 2, -17 + dy, 1, 2, EYE);
      r(g, 3, -15 + dy, 1, 1, '#ff9a9a');
      r(g, 2, -14 + dy, 2, 1, '#c0604a');
    },
    body(g, dy) {
      r(g, -3, -13 + dy, 7, 5, '#ff5aa8');
      r(g, -4, -8 + dy, 9, 3, '#ff5aa8');
      r(g, -4, -6 + dy, 9, 1, '#c8307a');
      r(g, 0, -12 + dy, 2, 1, '#ffffff');
    },
  },
  cat: {
    name: 'CAT', arm: '#4e5268', hand: '#d8dbe8', legC: '#7a7f99', shoe: '#d8dbe8',
    head(g, dy) {
      r(g, -3, -20 + dy, 7, 7, '#7a7f99');
      r(g, -3, -23 + dy, 1, 1, '#7a7f99');
      r(g, -3, -22 + dy, 2, 2, '#7a7f99');
      r(g, 3, -23 + dy, 1, 1, '#7a7f99');
      r(g, 2, -22 + dy, 2, 2, '#7a7f99');
      r(g, 2, -21 + dy, 1, 1, '#ff9ab8');
      r(g, -1, -20 + dy, 1, 2, '#4e5268');
      r(g, 1, -20 + dy, 1, 2, '#4e5268');
      r(g, 2, -16 + dy, 3, 2, '#d8dbe8');
      r(g, 4, -16 + dy, 1, 1, '#ff9ab8');
      r(g, 2, -18 + dy, 1, 2, '#9cff4a');
      r(g, 5, -15 + dy, 2, 1, '#d8dbe8');
    },
    body(g, dy) {
      r(g, -3, -13 + dy, 7, 7, '#7a7f99');
      r(g, -3, -11 + dy, 7, 1, '#4e5268');
      r(g, -3, -8 + dy, 7, 1, '#4e5268');
      r(g, 1, -13 + dy, 2, 4, '#d8dbe8');
    },
    back(g, pose, f, t) {
      const s = Math.round(Math.sin(t * 0.1));
      r(g, -5, -7, 2, 1, '#7a7f99');
      r(g, -6, -10, 1, 4, '#7a7f99');
      r(g, -6 + s, -13, 1, 3, '#7a7f99');
      r(g, -6 + s, -14, 1, 1, '#4e5268');
    },
  },
  pigeon: {
    name: 'PIGEON', arm: '#6a7088', hand: '#4e5268', legC: '#e05a6a', shoe: '#e05a6a', thinLegs: true,
    head(g, dy) {
      r(g, -2, -21 + dy, 6, 5, '#9aa0b4');
      r(g, 4, -19 + dy, 2, 1, '#4a4450');
      r(g, 3, -20 + dy, 1, 1, '#f0f0f0');
      r(g, 2, -19 + dy, 1, 1, '#ff8a1f');
      r(g, -2, -16 + dy, 6, 2, '#3fae8a');
      r(g, -2, -14 + dy, 6, 1, '#9a5ac4');
    },
    body(g, dy) {
      r(g, -4, -13 + dy, 8, 8, '#9aa0b4');
      r(g, 1, -12 + dy, 3, 5, '#b8bccb');
      r(g, -3, -10 + dy, 4, 1, '#4e5268');
      r(g, -3, -8 + dy, 4, 1, '#4e5268');
    },
    back(g) {
      r(g, -7, -8, 3, 2, '#6a7088');
      r(g, -8, -7, 1, 1, '#3a3e50');
    },
  },
  fish: {
    name: 'FISH', arm: '#ffd84f', hand: '#e0a020', legC: '#3f9cff', shoe: '#ffd84f',
    head(g, dy) {
      r(g, -3, -20 + dy, 8, 7, '#3f9cff');
      r(g, -2, -21 + dy, 6, 1, '#3f9cff');
      r(g, -2, -23 + dy, 4, 2, '#ffd84f');
      r(g, 1, -19 + dy, 3, 3, '#ffffff');
      r(g, 2, -18 + dy, 2, 2, EYE);
      r(g, 5, -16 + dy, 1, 1, '#ff6a8a');
      r(g, 5, -15 + dy, 1, 1, EYE);
      r(g, -1, -17 + dy, 1, 3, '#2468c8');
      // glass bubble helmet full of water
      g.save();
      g.globalAlpha *= 0.45;
      r(g, -5, -25 + dy, 11, 1, '#bff4ff');
      r(g, -6, -24 + dy, 1, 10, '#bff4ff');
      r(g, 6, -24 + dy, 1, 10, '#bff4ff');
      r(g, -5, -14 + dy, 2, 1, '#bff4ff');
      r(g, 4, -14 + dy, 2, 1, '#bff4ff');
      r(g, 3, -23 + dy, 2, 1, '#ffffff');
      g.restore();
    },
    body(g, dy) {
      r(g, -3, -13 + dy, 7, 7, '#3f9cff');
      r(g, 0, -12 + dy, 3, 5, '#bfe8ff');
      r(g, -2, -11 + dy, 1, 1, '#2468c8');
      r(g, -1, -9 + dy, 1, 1, '#2468c8');
      r(g, -3, -8 + dy, 1, 1, '#2468c8');
    },
    back(g, pose, f, t) {
      const s = Math.floor(t / 6) % 2;
      r(g, -5, -10, 1, 4, '#ffd84f');
      r(g, -6, -11 - s, 1, 6, '#ffd84f');
      r(g, -7, -12 - s, 1, 3, '#e0a020');
      r(g, -7, -8 - s, 1, 3, '#e0a020');
    },
  },
};
// Potato heroes: one round body; the head draws the top half, the body the bottom half.
function potato(name, short, skin, dark, extra) {
  return {
    name, short, arm: dark, hand: dark, legC: dark, shoe: dark, thinLegs: true, hatTop: -22, hatWide: true,
    head(g, dy) {
      r(g, -4, -22 + dy, 9, 1, skin);
      r(g, -5, -21 + dy, 11, 8, skin);
      r(g, -3, -20 + dy, 1, 1, dark);
      r(g, 1, -18 + dy, 1, 2, EYE);
      r(g, 4, -18 + dy, 1, 2, EYE);
      r(g, 1, -15 + dy, 4, 1, dark);
      r(g, 2, -14 + dy, 2, 1, dark);
      if (extra && !SYF.festive) extra(g, dy); // at Christmas the Santa hat replaces their own
    },
    body(g, dy) {
      r(g, -5, -13 + dy, 11, 7, skin);
      r(g, -4, -6 + dy, 9, 1, skin);
      r(g, -3, -11 + dy, 1, 1, dark);
      r(g, 2, -9 + dy, 1, 1, dark);
      r(g, -1, -8 + dy, 1, 1, dark);
    },
  };
}
CHARS.potatoG = potato('GREEN POTATO', ['GREEN', 'POTATO'], '#8ad85a', '#3a7a2a', (g, dy) => {
  r(g, -2, -25 + dy, 1, 3, '#3a7a2a');
  r(g, 3, -25 + dy, 1, 3, '#3a7a2a');
  r(g, -3, -26 + dy, 2, 1, '#ffe14f');
  r(g, 3, -26 + dy, 2, 1, '#ffe14f');
});
CHARS.potatoP = potato('PURPLE POTATO', ['PURPLE', 'POTATO'], '#b07ae8', '#5a2a8a', (g, dy) => {
  // a round cap with a peak and a badge
  r(g, -5, -24 + dy, 11, 3, '#ff4fd8');
  r(g, -3, -26 + dy, 7, 2, '#ff4fd8');
  r(g, 5, -22 + dy, 3, 1, '#c8307a');
  r(g, 0, -25 + dy, 2, 2, '#ffffff');
});
CHARS.potatoO = potato('ORANGE POTATO', ['ORANGE', 'POTATO'], '#ffa84a', '#a8501a', (g, dy) => {
  // top hat
  r(g, -5, -23 + dy, 11, 2, '#1a1a22');
  r(g, -3, -30 + dy, 7, 7, '#1a1a22');
  r(g, -3, -25 + dy, 7, 1, '#ff4f4f');
});
SYF.art.CHARS = CHARS;
SYF.art.CHAR_ORDER = ['dog', 'girl', 'cat', 'pigeon', 'fish', 'potatoG', 'potatoP', 'potatoO'];
// The friends of the rescue story (the potatoes are extra heroes).
SYF.art.FRIENDS = ['dog', 'girl', 'cat', 'pigeon', 'fish'];
const PC = { metal: '#b0b8c8', metalD: '#5c6478', gun: '#3a3a46' };
let C = CHARS.girl; // the character currently being drawn

let HELD = null; // item held by the character being drawn
let MASKED = false; // wearing a gas mask without holding it
// Christmas: a Santa hat sitting on the top of the head, the tip flopping backwards.
function santaHat(g, top) {
  const w = C.hatWide ? 11 : 9, x0 = -Math.floor(w / 2);
  const b = top - 2;
  r(g, x0, b, w, 2, '#f4f4f4');
  r(g, x0 + 1, b - 2, w - 2, 2, '#d8202a');
  r(g, x0 + 2, b - 4, w - 5, 2, '#d8202a');
  r(g, x0, b - 5, 5, 2, '#d8202a');
  r(g, x0 + 3, b - 2, 2, 1, '#ff6a6a');
  r(g, x0 - 2, b - 6, 3, 3, '#ffffff');
}
function head(g, dy = 0) {
  C.head(g, dy);
  if (SYF.festive) santaHat(g, (C.hatTop || -21) + dy);
  if (HELD === 'mask' || MASKED) {
    r(g, -2, -18 + dy, 7, 4, '#2a3040');
    r(g, 1, -18 + dy, 3, 2, '#9ae8ff');
    r(g, 4, -15 + dy, 3, 3, '#5a6478');
    r(g, 5, -14 + dy, 2, 1, '#c8ff3a');
    r(g, -3, -17 + dy, 1, 2, '#2a3040');
  }
}
function torso(g, dy = 0) {
  C.body(g, dy);
}
function leg(g, x, lift = 0) {
  r(g, C.thinLegs ? x + 1 : x, -5 - lift, C.thinLegs ? 1 : 2, 4, C.legC);
  r(g, x, -1 - lift, 3, 1, C.shoe);
}

// Head-only portrait for leaderboards, centred on (x, y).
SYF.art.drawFace = (g, ch, x, y) => {
  const c = CHARS[ch];
  if (!c) return;
  const prev = C;
  C = c;
  HELD = null;
  MASKED = false;
  g.save();
  g.translate(Math.round(x), Math.round(y) + 18);
  head(g);
  g.restore();
  C = prev;
};

SYF.art.drawPlayer = (g, p, t) => {
  if (p.invulnT > 0 && Math.floor(p.invulnT / 3) % 2 === 0 && p.state !== 'dead') return;
  const pose = p.pose;
  C = CHARS[p.char] || CHARS.girl;
  HELD = p.item;
  MASKED = !!p.masked;
  const f = Math.floor(p.animT / 5) % 4;
  g.save();
  g.translate(Math.round(p.x), Math.round(p.y));
  if (pose === 'dead') {
    g.translate(0, -2);
    g.rotate(-Math.PI / 2 * Math.min(1, (100 - p.stateT) / 20));
    g.globalAlpha = 0.85;
  }
  if (p.bigT > 0) g.scale(1.5, 1.5); // giant mode from a mystery box
  if (p.facing < 0) g.scale(-1, 1);

  // jetpack on the back
  if (p.item === 'jetpack') {
    r(g, -8, -15, 4, 10, PC.metalD);
    r(g, -7, -15, 2, 9, PC.metal);
    r(g, -8, -16, 4, 1, '#ff4fd8');
    if (p.thrusting) {
      const fl = 3 + (t % 4 < 2 ? 2 : 5);
      r(g, -8, -5, 4, fl, '#ffcf3f');
      r(g, -7, -5, 2, fl + 2, '#ff5a1f');
    }
  }
  if (p.item === 'sickle' && pose !== 'climb') {
    g.save();
    g.translate(-5, -10);
    g.rotate(-0.6);
    r(g, 0, -8, 2, 10, '#8a5a2a');
    r(g, -4, -10, 6, 2, '#d8e0f0');
    r(g, -5, -9, 2, 3, '#d8e0f0');
    g.restore();
  }

  if (C.back && pose !== 'dead' && pose !== 'swim') C.back(g, pose, f, t);

  switch (pose) {
    case 'run': {
      const la = [-3, -1, 2, -1][f], lb = [2, 0, -3, 0][f];
      leg(g, la, f === 1 ? 1 : 0);
      leg(g, lb, f === 3 ? 1 : 0);
      torso(g, f % 2 ? -1 : 0);
      head(g, f % 2 ? -1 : 0);
      break;
    }
    case 'jump':
    case 'fall':
    case 'fly':
      leg(g, -3, 1);
      leg(g, 2, pose === 'jump' ? 3 : 0);
      torso(g);
      head(g);
      break;
    case 'climb': {
      const up = f < 2;
      leg(g, -2, up ? 2 : 0);
      leg(g, 1, up ? 0 : 2);
      torso(g);
      head(g);
      r(g, 2, up ? -21 : -18, 2, 8, C.arm);
      r(g, 2, up ? -22 : -19, 2, 2, C.hand);
      r(g, -3, up ? -18 : -21, 2, 8, C.arm);
      r(g, -3, up ? -19 : -22, 2, 2, C.hand);
      if (p.item === 'sickle') r(g, 3, -26, 3, 2, '#d8e0f0');
      break;
    }
    case 'hang': {
      const sw = Math.sin(p.animT * 0.25) * 1.5;
      leg(g, -2 + Math.round(sw), 0);
      leg(g, 1 + Math.round(sw), 0);
      torso(g);
      head(g);
      const a = f < 2 ? 0 : 1;
      r(g, -3, -24 + a, 2, 12 - a, C.arm);
      r(g, 2, -24 + (1 - a), 2, 12 - (1 - a), C.arm);
      r(g, -3, -25 + a, 2, 2, C.hand);
      r(g, 2, -25 + (1 - a), 2, 2, C.hand);
      break;
    }
    case 'slide':
      r(g, -2, -5, 7, 2, C.legC);
      r(g, 5, -6, 1, 3, C.shoe);
      g.save();
      g.translate(0, 2);
      g.rotate(-0.3);
      torso(g);
      head(g);
      g.restore();
      r(g, -5, -10, 2, 6, C.arm);
      break;
    case 'pull':
      leg(g, -2, 0);
      leg(g, 1, 0);
      torso(g);
      head(g);
      r(g, 1, -24, 2, 12, C.arm);
      r(g, 1, -25, 2, 2, C.hand);
      break;
    case 'swim': {
      // lying flat, head forward, kicking
      g.save();
      g.translate(-11, -3);
      g.rotate(Math.PI / 2);
      const kick = Math.round(Math.sin(p.animT * 0.5) * 1.5);
      if (C.back) C.back(g, pose, f, t);
      leg(g, -2 + kick, 0);
      leg(g, 1 - kick, 0);
      torso(g);
      head(g);
      r(g, 2, -13 + kick, 2, 6, C.arm);
      g.restore();
      break;
    }
    case 'dig': {
      leg(g, -3, 0);
      leg(g, 2, 0);
      torso(g, 1);
      head(g, 1);
      const sw = f % 2 ? 1 : 0;
      r(g, 1, -10, 4, 2, C.arm);
      g.save();
      g.translate(5, -10);
      g.rotate(0.9 + sw * 0.3);
      r(g, 0, 0, 2, 12, '#8a5a2a');
      r(g, -2, 11, 6, 4, '#c8ccd8');
      g.restore();
      break;
    }
    default:
      leg(g, -2, 0);
      leg(g, 1, 0);
      torso(g, t % 60 < 30 ? 0 : 0);
      head(g);
  }

  // front arm and held item
  if (pose !== 'climb' && pose !== 'hang' && pose !== 'pull' && pose !== 'dig' && pose !== 'swim') {
    if (p.item === 'pistol') {
      r(g, 0, -11, 5, 2, C.arm);
      r(g, 5, -11, 2, 2, C.hand);
      r(g, 6, -12, 6, 2, PC.gun);
      r(g, 6, -10, 2, 2, PC.gun);
      if (p.muzzleT > 0) r(g, 12, -13, 3, 4, '#ffe14f');
    } else if (p.item === 'shovel') {
      r(g, 0, -11, 3, 2, C.arm);
      r(g, 3, -16, 1, 14, '#8a5a2a');
      r(g, 2, -3, 3, 3, '#c8ccd8');
    } else if (p.item === 'bow' || p.item === 'dbow') {
      // aim and draw-back shown while X is held
      const aim = p.drawing ? p.aim : -0.15, pull = p.drawing ? p.draw : 0;
      g.save();
      g.translate(1, -11);
      g.rotate(aim);
      r(g, 0, -1, 6, 2, C.arm);
      r(g, 6, -1, 2, 2, C.hand);
      g.strokeStyle = p.item === 'dbow' ? '#9ae8ff' : '#c8873a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(1, 0, 9, -1.15, 1.15);
      g.stroke();
      const tipX = 1 + 9 * Math.cos(1.15), tipY = 9 * Math.sin(1.15);
      const nx = tipX - pull * 8;
      g.strokeStyle = '#f0f0f0';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(tipX, -tipY);
      g.lineTo(nx, 0);
      g.lineTo(tipX, tipY);
      g.stroke();
      if (p.drawing) {
        r(g, nx, -0.5, 14 - nx, 1, '#d8b070');
        r(g, 13, -1.5, 3, 3, p.item === 'dbow' ? '#bff4ff' : '#c8ccd8');
      }
      g.restore();
    } else if (p.item === 'shears') {
      r(g, 0, -11, 5, 2, C.arm);
      r(g, 5, -11, 2, 2, C.hand);
      r(g, 6, -13, 2, 2, '#ff4f4f');
      r(g, 6, -10, 2, 2, '#ff4f4f');
      r(g, 8, -12, 7, 1, '#d8e0f0');
      r(g, 8, -11, 7, 1, '#b0b8c8');
    } else if (p.item === 'wrench') {
      r(g, 0, -11, 5, 2, C.arm);
      r(g, 5, -11, 2, 2, C.hand);
      g.save();
      g.translate(6, -10);
      g.rotate(-0.8);
      r(g, 0, -1, 10, 2, '#b0b8c8');
      r(g, 9, -3, 3, 2, '#b0b8c8');
      r(g, 9, 1, 3, 2, '#b0b8c8');
      g.restore();
    } else if (p.item === 'bucket') {
      r(g, 0, -12, 2, 6, C.arm);
      r(g, 0, -6, 2, 1, C.hand);
      r(g, -2, -5, 7, 6, '#8890a8');
      r(g, -2, -5, 7, 1, '#c8ccd8');
      r(g, -1, -4, 5, 1, '#4fa8ff');
    } else if (pose === 'run') {
      const sw = [1, 0, -1, 0][f];
      r(g, sw, -12, 2, 5, C.arm);
      r(g, sw, -7, 2, 1, C.hand);
    } else if (pose === 'jump' || pose === 'fly' || pose === 'fall') {
      r(g, 1, -15, 2, 4, C.arm);
      r(g, 1, -16, 2, 1, C.hand);
    } else {
      r(g, 0, -12, 2, 5, C.arm);
      r(g, 0, -7, 2, 1, C.hand);
    }
  }
  g.restore();
};

// ---------- items ----------
SYF.art.ITEM_NAMES = {
  jetpack: 'JETPACK', pistol: 'PISTOL', speed: 'SUPER SPEED', sickle: 'GRAPPLE SICKLE', shovel: 'SHOVEL', flower: 'FLOWER',
  bow: 'BOW', dbow: 'DIAMOND BOW', mask: 'GAS MASK', shears: 'SHEARS', bucket: 'BUCKET', key: 'KEY',
  wrench: 'WRENCH', tomato: 'TOMATO', pea: 'PEA', map: 'MAP',
  avocado: 'AVOCADO', mistletoe: 'MISTLETOE', presents: 'BAG OF PRESENTS', coin: 'COIN', diamond: 'DIAMOND',
};
SYF.art.WEAPONS = new Set(['pistol', 'bow', 'dbow']);

// Arrow in flight, tip at (x, y), pointing along angle a.
SYF.art.drawArrow = (g, x, y, a, diamond) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  r(g, -13, -0.5, 11, 1, '#d8b070');
  r(g, -14, -1.5, 3, 1, '#ff4fd8');
  r(g, -14, 0.5, 3, 1, '#ff4fd8');
  if (diamond) {
    g.fillStyle = '#bff4ff';
    g.beginPath();
    g.moveTo(2, 0);
    g.lineTo(-2, -2.5);
    g.lineTo(-4, 0);
    g.lineTo(-2, 2.5);
    g.closePath();
    g.fill();
    r(g, -2, -1, 1, 1, '#ffffff');
  } else {
    r(g, -3, -1.5, 4, 3, '#c8ccd8');
  }
  g.restore();
};

SYF.art.drawItem = (g, kind, x, y, t = 0) => {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  switch (kind) {
    case 'jetpack':
      r(g, -6, -7, 5, 12, '#5c6478');
      r(g, 1, -7, 5, 12, '#5c6478');
      r(g, -5, -6, 3, 10, '#b0b8c8');
      r(g, 2, -6, 3, 10, '#b0b8c8');
      r(g, -1, -4, 2, 4, '#ff4fd8');
      r(g, -5, 5, 3, 2, '#ff8a1f');
      r(g, 2, 5, 3, 2, '#ff8a1f');
      break;
    case 'pistol':
      r(g, -7, -3, 12, 4, '#4a4a58');
      r(g, -7, -3, 12, 1, '#8a8a9a');
      r(g, -4, 1, 4, 6, '#4a4a58');
      r(g, 5, -2, 2, 2, '#ffe14f');
      break;
    case 'speed':
      g.fillStyle = '#ffe14f';
      g.beginPath();
      g.moveTo(2, -9);
      g.lineTo(-5, 1);
      g.lineTo(0, 1);
      g.lineTo(-2, 9);
      g.lineTo(5, -2);
      g.lineTo(0, -2);
      g.closePath();
      g.fill();
      r(g, 0, -6, 1, 3, '#ffffff');
      break;
    case 'sickle':
      r(g, -1, -2, 2, 10, '#8a5a2a');
      g.strokeStyle = '#d8e0f0';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(-2, -2, 6, -Math.PI * 0.9, 0.1);
      g.stroke();
      r(g, 1, 7, 6, 1, '#c89a5a');
      break;
    case 'shovel':
      r(g, -1, -9, 2, 12, '#8a5a2a');
      r(g, -3, -10, 6, 2, '#8a5a2a');
      r(g, -4, 3, 8, 6, '#c8ccd8');
      r(g, -3, 9, 6, 1, '#c8ccd8');
      break;
    case 'bow':
    case 'dbow': {
      g.strokeStyle = kind === 'dbow' ? '#9ae8ff' : '#c8873a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(-4, 0, 9, -1.1, 1.1);
      g.stroke();
      r(g, -4 + 9 * Math.cos(1.1), -8, 1, 16, '#f0f0f0');
      r(g, -6, -1, 12, 1, '#d8b070');
      if (kind === 'dbow') {
        r(g, 5, -2, 3, 3, '#bff4ff');
        r(g, 6, -1, 1, 1, '#ffffff');
      } else r(g, 5, -2, 3, 3, '#c8ccd8');
      break;
    }
    case 'mask':
      r(g, -6, -5, 12, 8, '#2a3040');
      r(g, -5, -4, 4, 3, '#9ae8ff');
      r(g, 1, -4, 4, 3, '#9ae8ff');
      r(g, -3, 3, 6, 5, '#5a6478');
      r(g, -2, 4, 4, 2, '#c8ff3a');
      r(g, -8, -3, 2, 2, '#5a6478');
      r(g, 6, -3, 2, 2, '#5a6478');
      break;
    case 'shears':
      r(g, -7, 2, 4, 4, '#ff4f4f');
      r(g, -7, -5, 4, 4, '#ff4f4f');
      r(g, -3, -2, 2, 4, '#5a6478');
      r(g, -1, -2, 9, 2, '#d8e0f0');
      r(g, -1, 0, 9, 2, '#b0b8c8');
      break;
    case 'bucket':
      r(g, -5, -4, 10, 10, '#8890a8');
      r(g, -5, -4, 10, 2, '#c8ccd8');
      r(g, -4, -3, 8, 2, '#4fa8ff');
      g.strokeStyle = '#c8ccd8';
      g.lineWidth = 1;
      g.beginPath();
      g.arc(0, -4, 6, Math.PI, 0);
      g.stroke();
      break;
    case 'key':
      g.strokeStyle = '#ffe14f';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(-4, 0, 4, 0, Math.PI * 2);
      g.stroke();
      r(g, 0, -1, 9, 2, '#ffe14f');
      r(g, 6, 1, 2, 3, '#ffe14f');
      r(g, 3, 1, 2, 2, '#ffe14f');
      break;
    case 'wrench':
      g.rotate(-0.7);
      r(g, -7, -1, 12, 3, '#b0b8c8');
      r(g, -7, -1, 12, 1, '#e0e4ee');
      r(g, 4, -4, 3, 3, '#b0b8c8');
      r(g, 4, 2, 3, 3, '#b0b8c8');
      r(g, -9, -2, 3, 5, '#8890a8');
      break;
    case 'tomato':
      g.fillStyle = '#e8302a';
      g.beginPath();
      g.arc(0, 1, 6, 0, Math.PI * 2);
      g.fill();
      r(g, -3, -2, 2, 2, '#ff8a7a');
      r(g, -3, -6, 6, 2, '#3cc864');
      r(g, -1, -8, 2, 3, '#2a8a3a');
      break;
    case 'pea':
      g.fillStyle = '#3cc864';
      g.beginPath();
      g.ellipse(0, 0, 8, 4, -0.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#9cff6a';
      for (let k = -1; k <= 1; k++) {
        g.beginPath();
        g.arc(k * 4, k * -0.8, 2.2, 0, Math.PI * 2);
        g.fill();
      }
      r(g, 7, -4, 2, 2, '#2a8a3a');
      break;
    case 'map':
      r(g, -8, -6, 16, 12, '#e8d8a8');
      r(g, -8, -6, 16, 1, '#c8b888');
      r(g, -9, -7, 2, 14, '#c8a868');
      r(g, 7, -7, 2, 14, '#c8a868');
      for (let k = 0; k < 5; k++) r(g, -6 + k * 3, 2 - (k % 2) * 3, 2, 1, '#c83a2a');
      r(g, 4, -3, 1, 1, '#c83a2a');
      r(g, 5, -2, 1, 1, '#c83a2a');
      r(g, 3, -2, 1, 1, '#c83a2a');
      r(g, 5, -4, 1, 1, '#c83a2a');
      r(g, 3, -4, 1, 1, '#c83a2a');
      break;
    case 'avocado':
      g.fillStyle = '#2a5a1a';
      g.beginPath();
      g.ellipse(0, 1, 6, 8, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#c8e86a';
      g.beginPath();
      g.ellipse(0, 1, 4.5, 6.5, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#8a5a2a';
      g.beginPath();
      g.arc(0, 3, 2.6, 0, Math.PI * 2);
      g.fill();
      break;
    case 'mistletoe':
      r(g, -1, -8, 2, 6, '#2a8a3a');
      for (const [lx, ly] of [[-6, -2], [3, -2], [-4, 2], [1, 2]]) r(g, lx, ly, 5, 3, '#3cc864');
      r(g, -2, 0, 2, 2, '#ffffff');
      r(g, 1, 1, 2, 2, '#ffffff');
      r(g, -3, -9, 6, 2, '#ff3a3a');
      break;
    case 'presents':
      g.fillStyle = '#c83a2a';
      g.beginPath();
      g.ellipse(0, 2, 8, 7, 0, 0, Math.PI * 2);
      g.fill();
      r(g, -3, -7, 6, 4, '#c83a2a');
      r(g, -4, -5, 8, 2, '#ffe14f');
      r(g, -5, 0, 3, 3, '#4fd8ff');
      r(g, 2, 2, 3, 3, '#9cff4a');
      break;
    case 'coin':
    case 'diamond': {
      const w = Math.abs(Math.cos(t * 0.08));
      if (kind === 'coin') {
        g.fillStyle = '#ffd21f';
        g.beginPath();
        g.ellipse(0, 0, Math.max(1, 6 * w), 6, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fff0a0';
        g.fillRect(-1 * w, -3, Math.max(1, 2 * w), 6);
      } else {
        g.fillStyle = '#9ae8ff';
        g.beginPath();
        g.moveTo(0, -8);
        g.lineTo(7 * w + 1, -2);
        g.lineTo(0, 8);
        g.lineTo(-7 * w - 1, -2);
        g.closePath();
        g.fill();
        r(g, -1, -5, 2, 3, '#ffffff');
      }
      break;
    }
    case 'flower': {
      r(g, -1, 0, 2, 12, '#3cc864');
      r(g, 1, 5, 4, 2, '#3cc864');
      const cols = ['#ff4fd8', '#ffe14f', '#4fd8ff', '#ff8a1f', '#7dff6a'];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + t * 0.03;
        g.fillStyle = cols[(k + Math.floor(t / 10)) % 5];
        g.beginPath();
        g.arc(Math.cos(a) * 5, -4 + Math.sin(a) * 5, 3.2, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#fff6c8';
      g.beginPath();
      g.arc(0, -4, 2.6, 0, Math.PI * 2);
      g.fill();
      break;
    }
  }
  g.restore();
};

// Soft glow disc behind pickups.
SYF.art.glow = (g, x, y, rad, color) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
};
