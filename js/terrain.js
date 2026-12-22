'use strict';
// Terrain queries: solid rectangles, sloped surface segments, ladders, ropes, climb walls, diggable tiles.

(function () {
  const S = SYF;
  const HW = S.PLAYER_HW;

  const segY = (s, x) => {
    const cx = S.clamp(x, s.x1, s.x2);
    return s.y1 + ((s.y2 - s.y1) * (cx - s.x1)) / (s.x2 - s.x1);
  };

  S.T = {
    segY,

    hitSolid(w, box) {
      for (const s of w.solids) if (s.active && S.overlap(box, s)) return s;
      return null;
    },

    // Highest walkable surface near feet height y at x (used while grounded).
    groundNear(w, x, y) {
      let best = null;
      for (const s of w.solids) {
        if (!s.active || s.noTop) continue;
        if (x + HW > s.x && x - HW < s.x + s.w && s.y >= y - 0.5 && s.y <= y + 10) {
          if (best === null || s.y < best) best = s.y;
        }
      }
      for (const s of w.segments) {
        if (s.off || x < s.x1 - 2 || x > s.x2 + 2) continue;
        const ys = segY(s, x);
        if (ys >= y - 10 && ys <= y + 10 && (best === null || ys < best)) best = ys;
      }
      return best;
    },

    // Surface crossed while falling from prevY to newY at x, or null.
    landing(w, x, prevY, newY) {
      let best = null;
      for (const s of w.solids) {
        if (!s.active || s.noTop) continue;
        if (x + HW > s.x && x - HW < s.x + s.w && prevY <= s.y + 0.5 && newY >= s.y) {
          if (best === null || s.y < best) best = s.y;
        }
      }
      for (const s of w.segments) {
        if (s.off || x < s.x1 - 2 || x > s.x2 + 2) continue;
        const ys = segY(s, x);
        if (prevY <= ys + 2 && newY >= ys && (best === null || ys < best)) best = ys;
      }
      return best;
    },

    ceiling(w, x, headPrev, head) {
      let hit = null;
      for (const s of w.solids) {
        if (!s.active) continue;
        if (x + HW > s.x && x - HW < s.x + s.w) {
          const b = s.y + s.h;
          if (headPrev >= b - 0.5 && head < b && (hit === null || b > hit)) hit = b;
        }
      }
      return hit;
    },

    ladderAt(w, x, y) {
      for (const L of w.ladders) if (Math.abs(x - L.x) < 7 && y >= L.top - 1 && y <= L.bottom + 1) return L;
      return null;
    },

    ladderTopAt(w, x, y) {
      for (const L of w.ladders) if (L.exitTop && Math.abs(x - L.x) < 7 && Math.abs(y - L.top) < 2) return L;
      return null;
    },

    ropeAtHands(w, x, handY) {
      for (const R of w.ropes) if (Math.abs(R.y - handY) <= 4 && x >= R.x1 - 3 && x <= R.x2 + 3) return R;
      return null;
    },

    // A swinging vine within reach of the hands at (hx, hy). Returns { vine, d } (d = distance down the vine).
    vineAt(w, hx, hy, t, skip) {
      for (const v of w.vines) {
        if (v === skip) continue;
        const a = v.angle(t);
        const ex = Math.sin(a), ey = Math.cos(a);
        const d = (hx - v.ax) * ex + (hy - v.ay) * ey;
        if (d < 24 || d > v.len) continue;
        const px = v.ax + ex * d, py = v.ay + ey * d;
        if (Math.hypot(hx - px, hy - py) < 10) return { vine: v, d };
      }
      return null;
    },

    wallNear(w, x, y) {
      for (const C of w.walls) if (Math.abs(x - C.px) < 9 && y >= C.top && y <= C.bottom + 1) return C;
      return null;
    },

    // Remove diggable tiles overlapping rect. Returns the number removed.
    digRect(w, rect) {
      const grid = w.grid;
      if (!grid) return 0;
      let n = 0;
      const c0 = Math.floor((rect.x - grid.x0) / grid.size);
      const c1 = Math.floor((rect.x + rect.w - 0.01 - grid.x0) / grid.size);
      const r0 = Math.floor((rect.y - grid.y0) / grid.size);
      const r1 = Math.floor((rect.y + rect.h - 0.01 - grid.y0) / grid.size);
      for (let c = c0; c <= c1; c++) {
        for (let rr = r0; rr <= r1; rr++) {
          if (c < 0 || rr < 0 || c >= grid.cols || rr >= grid.rows) continue;
          const tile = grid.cells[rr * grid.cols + c];
          if (tile && tile.active) {
            tile.active = false;
            n++;
          }
        }
      }
      return n;
    },
  };
})();
