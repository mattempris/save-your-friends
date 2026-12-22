'use strict';
// Shared level-building kit. Each floor is authored in "progress" coordinates p (0 = where the player enters).
// Floors with dir -1 run right-to-left, so X(p) mirrors them.

SYF.levelKit = function () {
  const S = SYF, W = S.WORLD_W;
  const world = { solids: [], segments: [], ladders: [], ropes: [], walls: [], vines: [], entities: [], bosses: [], grid: null, floors: [] };

  const solid = (x, y, w, h, look = 'slab', extra = {}) => {
    const s = Object.assign({ x, y, w, h, look, active: true }, extra);
    world.solids.push(s);
    return s;
  };
  const add = (e) => {
    world.entities.push(e);
    if (e.solids) for (const s of e.solids) world.solids.push(s); // moving or breakable blocks the entity owns
    return e;
  };
  const seg = (xa, ya, xb, yb) => {
    if (xa > xb) [xa, ya, xb, yb] = [xb, yb, xa, ya];
    const s = { x1: xa, y1: ya, x2: xb, y2: yb };
    world.segments.push(s);
    return s;
  };

  solid(0, -40, W, 40, 'slab', { floor: 0 }); // ceiling above the top floor

  function floor(i, dir) {
    const G = S.groundY(i), top = S.floorTop(i);
    const X = (p) => (dir > 0 ? p : W - p);
    const k = {
      i, dir, G, top, X, gaps: [],
      rectP(p1, p2, y, h, look, extra) {
        const a = X(p1), b = X(p2);
        return solid(Math.min(a, b), y, Math.abs(b - a), h, look, extra);
      },
      ramp(p1, p2, height) {
        const pm = (p1 + p2) / 2;
        seg(X(p1), G, X(pm), G - height);
        seg(X(pm), G - height, X(p2), G);
      },
      ladder(p, topY, exitTop, drawTop) {
        const L = { kind: 'ladder', x: X(p), top: topY, bottom: G, exitTop, drawTop: drawTop ?? topY };
        world.ladders.push(L);
        return L;
      },
      rope(p1, p2, y) {
        const R = { x1: Math.min(X(p1), X(p2)), x2: Math.max(X(p1), X(p2)), y };
        world.ropes.push(R);
        return R;
      },
      gate(p) {
        return k.rectP(p, p + 16, top, G - top, 'gate');
      },
      gap(p1, p2, bottom) {
        k.gaps.push({ p1, p2, bottom });
      },
      // Semicircle of segments from p1 to p2. Returns the points and the segments.
      arch(p1, p2, height, steps = 24) {
        const pts = [], segs = [];
        for (let n = 0; n <= steps; n++) pts.push({ x: X(p1 + ((p2 - p1) * n) / steps), y: G - height * Math.sin((Math.PI * n) / steps) });
        for (let n = 0; n < steps; n++) segs.push(seg(pts[n].x, pts[n].y, pts[n + 1].x, pts[n + 1].y));
        return { pts, segs };
      },
      // Diggable 8 px dirt tiles under the ground from p1 to p2, with bedrock below.
      dirt(p1, p2, rows = 5) {
        const size = 8;
        const x0 = Math.min(X(p1), X(p2));
        const cols = Math.round(Math.abs(X(p2) - X(p1)) / size);
        const grid = { x0, y0: G, size, cols, rows, cells: [] };
        for (let rr = 0; rr < rows; rr++)
          for (let c = 0; c < cols; c++) grid.cells.push(solid(x0 + c * size, G + rr * size, size, size, 'tile'));
        world.grid = grid;
        solid(x0, G + rows * size, cols * size, 20, 'none'); // bedrock: cannot dig out of the world
        add(new S.E.DirtGrid(grid));
        k.gap(p1, p2, false);
        return grid;
      },
    };
    world.floors[i] = { dir, G, top, checkpoint: { x: X(220), y: G } };
    return k;
  }

  // Slide down to the next floor (unless last), then the ground slab with its gaps.
  function finishFloor(k, last) {
    const { i, dir, G, X } = k;
    if (!last) {
      k.gap(2200, W, false);
      const Gn = S.groundY(i + 1);
      const curve = [
        { x: X(2200), y: G },
        { x: X(2385), y: G + 40 },
        { x: X(2385), y: Gn - 60 },
        { x: X(2200), y: Gn },
      ];
      world.entities.unshift(new S.E.Slide(curve, i, i + 1, X(2200), dir, -dir));
    }
    k.gaps.sort((a, b) => a.p1 - b.p1);
    let p = 0;
    for (const gp of k.gaps) {
      if (gp.p1 > p) k.rectP(p, gp.p1, G, S.SLAB_H, 'slab', { floor: i });
      if (gp.bottom) k.rectP(gp.p1, gp.p2, G + 32, 8, 'pit');
      p = Math.max(p, gp.p2);
    }
    if (p < W) k.rectP(p, W, G, S.SLAB_H, 'slab', { floor: i });
  }

  return { world, solid, add, seg, floor, finishFloor };
};
