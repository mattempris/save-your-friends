'use strict';
// Level 2 bosses: the one-eyed alien, the diamond beast (diamond arrows only) and the tentacle titan
// (its tentacles must be cut before it can be hurt). All use the shared Boss base.

(function () {
  const S = SYF;
  const r = S.art.rect;
  const Boss = S.Bosses.Boss;

  // ---------- one-eyed alien with wild purple hair ----------
  class Cyclops extends Boss {
    constructor(o) {
      super(o);
      this.name = 'ONE-EYED ALIEN';
      this.color = '#b05aff';
      this.shotColor = '#ff4fd8';
      this.hw = 20;
      this.hTop = 96;
      this.hBot = 0;
      this.muzzle = [4, -70];
    }
    move() {
      this.x = this.homeX + Math.sin(this.t * 0.009) * 45;
      this.y = this.G;
    }
    drawBody(g, t, wind) {
      const { x, y } = this, f = this.face;
      const step = Math.sin(t * 0.12) * 3;
      // legs and feet
      r(g, x - 12, y - 30 + Math.max(0, step), 8, 30 - Math.max(0, step), '#3a9a5a');
      r(g, x + 4, y - 30 + Math.max(0, -step), 8, 30 - Math.max(0, -step), '#3a9a5a');
      r(g, x - 15, y - 4, 13, 4, '#2a2040');
      r(g, x + 2, y - 4, 13, 4, '#2a2040');
      // body
      g.fillStyle = '#5ad87a';
      g.beginPath();
      g.ellipse(x, y - 50, 22, 26, 0, 0, Math.PI * 2);
      g.fill();
      r(g, x - 12, y - 48, 24, 12, '#3a9a5a');
      r(g, x - 4, y - 44, 8, 2, '#c8ff3a');
      // arms
      const sw = Math.sin(t * 0.08) * 4;
      r(g, x - 30, y - 60 + sw, 9, 24, '#4ac86a');
      r(g, x + 21, y - 60 - sw, 9, 24, '#4ac86a');
      r(g, x - 32, y - 38 + sw, 11, 6, '#3a9a5a');
      r(g, x + 21, y - 38 - sw, 11, 6, '#3a9a5a');
      // head and the big single eye
      g.fillStyle = '#6ae88a';
      g.beginPath();
      g.ellipse(x, y - 76, 18, 16, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.ellipse(x + f * 3, y - 76, 11, 10, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = wind > 0 ? '#ff2020' : '#7a20c8';
      g.beginPath();
      g.arc(x + f * 7, y - 75, 5, 0, Math.PI * 2);
      g.fill();
      r(g, x + f * 7 - 1, y - 76, 2, 2, '#1a0020');
      r(g, x + f * 3 - 6, y - 82, 3, 2, '#ffffff');
      r(g, x - 8, y - 66, 16, 2, '#2a5a3a');
      // wild purple hair
      g.fillStyle = '#b05aff';
      for (let k = 0; k < 7; k++) {
        const hx = x - 18 + k * 6, wob = Math.sin(t * 0.1 + k) * 2;
        g.beginPath();
        g.moveTo(hx - 4, y - 86);
        g.lineTo(hx + wob, y - 104 - (k % 2) * 6);
        g.lineTo(hx + 4, y - 86);
        g.fill();
      }
      r(g, x - 18, y - 90, 36, 6, '#8a3ad8');
    }
    drawShot(g, s, t) {
      S.art.glow(g, s.x, s.y, 16, 'rgba(255,79,216,0.7)');
      g.strokeStyle = '#ff4fd8';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(s.x, s.y, 6 + Math.sin(t * 0.4), 0, Math.PI * 2);
      g.stroke();
      r(g, s.x - 1, s.y - 1, 3, 3, '#ffffff');
    }
  }

  // ---------- diamond beast with big eyes: only diamond arrows hurt it ----------
  class DiamondBeast extends Boss {
    constructor(o) {
      super(o);
      this.name = 'DIAMOND BEAST';
      this.color = '#9ae8ff';
      this.shotColor = '#bff4ff';
      this.hw = 26;
      this.hTop = 54;
      this.hBot = 0;
      this.muzzle = [10, -30];
    }
    move() {
      this.x = this.homeX + Math.sin(this.t * 0.008) * 50;
      this.y = this.G - Math.abs(Math.sin(this.t * 0.035)) * 22;
    }
    blocks(b) {
      return b.diamond ? null : 'ONLY DIAMOND ARROWS CAN HURT IT!';
    }
    drawBody(g, t, wind) {
      const { x, y } = this, f = this.face;
      // feet
      r(g, x - 16, y - 4, 10, 4, '#5aa8c8');
      r(g, x + 6, y - 4, 10, 4, '#5aa8c8');
      // faceted gem body
      const facets = [
        ['#bff4ff', [[0, -56], [-26, -36], [0, -30]]],
        ['#8fe0ff', [[0, -56], [26, -36], [0, -30]]],
        ['#5ac0e8', [[-26, -36], [-18, -6], [0, -30]]],
        ['#3a9ac8', [[26, -36], [18, -6], [0, -30]]],
        ['#6ad0f0', [[-18, -6], [18, -6], [0, -30]]],
      ];
      for (const [col, pts] of facets) {
        g.fillStyle = col;
        g.beginPath();
        pts.forEach(([px, py], i) => (i ? g.lineTo(x + px, y + py) : g.moveTo(x + px, y + py)));
        g.closePath();
        g.fill();
      }
      if (Math.floor(t / 12) % 5 === 0) r(g, x - 10, y - 46, 3, 3, '#ffffff');
      // huge googly eyes
      for (const ex of [-9, 9]) {
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(x + ex, y - 36, 8, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = wind > 0 ? '#ff2020' : '#1a1030';
        g.beginPath();
        g.arc(x + ex + f * 3, y - 35 + Math.sin(t * 0.1) * 1.5, 4, 0, Math.PI * 2);
        g.fill();
        r(g, x + ex - 4, y - 41, 2, 2, '#ffffff');
      }
      r(g, x - 6, y - 22, 12, 2, '#1a5a7a');
    }
    drawShot(g, s, t) {
      S.art.glow(g, s.x, s.y, 12, 'rgba(191,244,255,0.7)');
      g.save();
      g.translate(s.x, s.y);
      g.rotate(t * 0.2);
      g.fillStyle = '#bff4ff';
      g.beginPath();
      g.moveTo(0, -7);
      g.lineTo(5, 0);
      g.lineTo(0, 7);
      g.lineTo(-5, 0);
      g.closePath();
      g.fill();
      r(g, -1, -3, 2, 2, '#ffffff');
      g.restore();
    }
  }

  // ---------- huge green tentacle titan ----------
  class TentacleCore extends Boss {
    constructor(o) {
      super(o);
      this.name = 'TENTACLE TITAN';
      this.color = '#5ad83a';
      this.shotColor = '#9cff4a';
      this.hw = 40;
      this.hTop = 80;
      this.hBot = 0;
      this.muzzle = [20, -40];
      this.tentacles = [];
    }
    get shielded() {
      return this.tentacles.some((tn) => tn.alive);
    }
    move() {
      this.x = this.homeX;
      this.y = this.G + Math.sin(this.t * 0.03) * 3;
    }
    blocks() {
      return this.shielded ? 'CUT ALL ITS TENTACLES FIRST!' : null;
    }
    drawBody(g, t, wind) {
      const { x, y } = this, f = this.face;
      // little tentacles waving around the base
      g.strokeStyle = '#2a9a3a';
      g.lineWidth = 6;
      g.lineCap = 'round';
      for (let k = 0; k < 6; k++) {
        const bx = x - 40 + k * 16;
        g.beginPath();
        g.moveTo(bx, y - 4);
        for (let sgm = 1; sgm <= 4; sgm++) g.lineTo(bx + Math.sin(t * 0.08 + k + sgm) * 4 + (k - 2.5) * sgm * 2, y - 4 - sgm * 6);
        g.stroke();
      }
      // dome
      g.fillStyle = this.shielded ? '#3a9a3a' : '#5ad83a';
      g.beginPath();
      g.ellipse(x, y - 30, 44, 50, 0, Math.PI, 0);
      g.lineTo(x + 44, y);
      g.lineTo(x - 44, y);
      g.fill();
      for (let k = 0; k < 8; k++) r(g, x - 34 + k * 9, y - 60 + (k % 3) * 8, 4, 4, '#2a7a2a');
      // three eyes
      for (const [ex, ey, rad] of [[-16, -52, 6], [f * 4, -60, 9], [18, -50, 6]]) {
        g.fillStyle = '#fffbe0';
        g.beginPath();
        g.arc(x + ex, y + ey, rad, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = wind > 0 ? '#ff2020' : '#1a1030';
        g.beginPath();
        g.arc(x + ex + f * rad * 0.35, y + ey + 1, rad * 0.45, 0, Math.PI * 2);
        g.fill();
      }
      // mouth
      g.fillStyle = '#1a0a10';
      g.beginPath();
      g.ellipse(x + f * 6, y - 28, 18, 6 + wind * 6, 0, 0, Math.PI * 2);
      g.fill();
      for (let k = 0; k < 5; k++) r(g, x + f * 6 - 14 + k * 7, y - 33 - wind * 5, 3, 4, '#ffffff');
      if (this.shielded) {
        g.save();
        g.globalAlpha = 0.25 + 0.1 * Math.sin(t * 0.1);
        g.strokeStyle = '#c8ffb0';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(x, y - 34, 52, 58, 0, Math.PI, 0);
        g.stroke();
        g.restore();
      }
    }
    drawShot(g, s, t) {
      S.art.glow(g, s.x, s.y, 14, 'rgba(156,255,74,0.7)');
      g.fillStyle = '#9cff4a';
      g.beginPath();
      g.arc(s.x, s.y, 6 + Math.sin(t * 0.3), 0, Math.PI * 2);
      g.fill();
      r(g, s.x - 2, s.y - 3, 2, 2, '#ffffff');
    }
  }

  S.Bosses2 = { Cyclops, DiamondBeast, TentacleCore };
})();
