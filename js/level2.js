'use strict';
// Level 2 layout, in the same progress coordinates as Level 1. Friends follow you throughout.

SYF.buildLevel2 = function () {
  const S = SYF, E = S.E, B = S.Bosses2;
  const kit = S.levelKit();
  const { world, add, seg } = kit;
  const dirs = [-1, 1, -1, 1, -1];

  for (let i = 0; i < 5; i++) {
    const k = kit.floor(i, dirs[i]);
    const { dir, G, top, X } = k;

    if (i === 0) {
      // ---------------- FLOOR 1: mallet, the T, one-eyed alien ----------------
      world.floors[0].checkpoint = { x: X(40), y: G };
      add(new E.Banner(X(110), G, dir));
      add(new E.Sign(X(185), G, ['PRESS JUMP TWICE', 'FOR A DOUBLE JUMP']));
      add(new E.Sign(X(268), G, ['WAIT FOR THE MALLET,', 'THEN RUN UNDER']));
      add(new E.Mallet(X(370), G, top));
      add(new E.Sign(X(455), G, ['DIG UNDER THE T,', 'OR RUN OVER FAST!']));
      add(new E.Pickup(X(515), G - 14, 'shovel'));
      // bridge: one-way ledges at each end, a semicircle between them
      const b0 = 600, b1 = 1000, steps = 24, base = G - 40, rise = 150;
      seg(X(b0 - 40), base, X(b0), base);
      seg(X(b1), base, X(b1 + 40), base);
      const pts = [], segs = [];
      for (let n = 0; n <= steps; n++) pts.push({ x: X(b0 + ((b1 - b0) * n) / steps), y: base - rise * Math.sin((Math.PI * n) / steps) });
      for (let n = 0; n < steps; n++) segs.push(seg(pts[n].x, pts[n].y, pts[n + 1].x, pts[n + 1].y));
      const bridge = add(new E.CrumbleBridge(pts, segs, G, dir, steps / 2, X(b0 - 30), X(b1)));
      bridge.ledges = [[X(b0 - 40), X(b0), base], [X(b1), X(b1 + 40), base]];
      // the giant T under the bridge, with diggable ground beneath it
      const [tw, th] = S.art.LETTER_SIZE.T;
      const tP = 760;
      k.rectP(tP - 10, tP + 10, G - th, th, 'none'); // stem
      k.rectP(tP - tw / 2, tP + tw / 2, G - th, 24, 'none', { noTop: true }); // crossbar
      add(new E.NeonLetter('T', X(tP) - tw / 2, G));
      k.dirt(712, 808);
      add(new E.HintZone(X(712), X(808), G + 4, G + 60, 'shovel', 'HOLD X + ^ TO DIG UP, THEN JUMP'));
      add(new E.DropZone(X(1050), X(1150), G, 'shovel'));
      add(new E.Sign(X(1120), G, ['HOLD X TO DRAW,', '^ | AIM, LET GO']));
      add(new E.Pickup(X(1185), G - 14, 'bow'));
      world.bosses.push(new B.Cyclops({ homeX: X(1620), G, floor: i, face: -dir, gate: k.gate(1840) }));
    } else if (i === 1) {
      // ---------------- FLOOR 2: key, vines, stepping stones, diamond beast ----------------
      add(new E.Sign(X(290), G, ['DOUBLE JUMP OVER', 'THE WALL: GET THE KEY']));
      k.rectP(372, 394, G - 64, 64, 'stone');
      add(new E.KeyPickup(X(383), G - 96, G - 160, G - 64));
      add(new E.Sign(X(455), G, ['JUMP TO A VINE,', 'JUMP AGAIN TO LET GO']));
      k.gap(520, 1000, true);
      add(new E.Water(X(520), X(1000), G, X(495), 'swamp', 'SPLASH! BACK TO THE VINES'));
      for (let n = 0; n < 4; n++) {
        const v = add(new E.Vine(X(585 + n * 122), top + 16, 172, 0.5, 170, n * 1.9));
        world.vines.push(v);
      }
      // stepping stones; cracked ones crumble
      k.gap(1060, 1420, true);
      const stones = [];
      [[1085, false], [1135, false], [1185, true], [1235, false], [1285, true], [1335, false], [1385, true]].forEach(([p, cracked]) =>
        stones.push(add(new E.Stone(X(p), G, cracked))));
      add(new E.Sign(X(1030), G, ['CRACKED STONES', 'CRUMBLE!']));
      const pond = add(new E.Water(X(1060), X(1420), G, X(1040), 'lake', 'SPLASH! START THE STONES AGAIN'));
      pond.onFall = () => stones.forEach((s) => s.reset());
      add(new E.Sign(X(1460), G, ['DIAMOND ARROWS', 'BREAK DIAMONDS']));
      add(new E.Pickup(X(1510), G - 14, 'dbow'));
      world.bosses.push(new B.DiamondBeast({ homeX: X(1760), G, floor: i, face: -dir, gate: k.gate(1900) }));
    } else if (i === 2) {
      // ---------------- FLOOR 3: tentacle titan and the caged friend ----------------
      add(new E.Sign(X(280), G, ['SHOOT THE TENTACLES', 'TO GET THROUGH']));
      add(new E.Pickup(X(340), G - 14, 'bow'));
      const core = new B.TentacleCore({ homeX: X(1640), G, floor: i, face: -dir, gate: k.gate(1860) });
      world.bosses.push(core);
      for (const [p, ceil] of [[620, false], [850, true], [1080, false], [1300, true]]) core.tentacles.push(add(new E.Tentacle(X(p), G, top, ceil, dir)));
      add(new E.Sign(X(1935), G, ['FREE YOUR', 'FRIEND!']));
      add(new E.FriendCage(X(2020), G, top, true));
    } else if (i === 3) {
      // ---------------- FLOOR 4: gas cloud and mask, the giant flytrap ----------------
      add(new E.Sign(X(270), G, ['RUN FOR THE GAS MASK!', "DON'T STOP"]));
      add(new E.Cloud(X(320), X(900), G - 175, G, 3));
      add(new E.Pickup(X(590), G - 14, 'mask'));
      add(new E.DropZone(X(940), X(1040), G, 'mask'));
      add(new E.Sign(X(1010), G, ['GRAB THE SHEARS,', 'CLIMB UP, X TO SNIP']));
      add(new E.Pickup(X(1080), G - 14, 'shears'));
      k.rectP(1150, 1200, G - 40, 10, 'ledge');
      k.rectP(1225, 1275, G - 80, 10, 'ledge');
      k.rectP(1300, 1372, G - 120, 10, 'ledge');
      add(new E.Flytrap(X(1400), G, top, dir));
      add(new E.DropZone(X(1460), X(1560), G, 'shears'));
    } else {
      // ---------------- FLOOR 5: row, volcano, crocodile, roller coaster ----------------
      add(new E.Sign(X(258), G, ['STEP INTO THE BOAT', 'AND ROW ACROSS']));
      k.gap(320, 680, true);
      const sea = add(new E.Water(X(320), X(680), G, X(300), 'sea', 'SPLASH! BACK TO THE BOAT'));
      const boat = add(new E.Boat(X(342), G, X(320), X(680), dir)); // flush with the bank: step straight in
      sea.onFall = () => boat.reset();
      add(new E.Sign(X(722), G, ['GRAB THE WATER,', 'X AT THE TOP TO POUR']));
      const v0 = 780, rimA = 980, rimB = 1060, v1 = 1260, vh = 150;
      seg(X(v0), G, X(rimA), G - vh);
      seg(X(rimA), G - vh + 30, X(rimB), G - vh + 30); // lava floor
      const crust = seg(X(rimA), G - vh, X(rimB), G - vh);
      crust.off = true;
      seg(X(rimB), G - vh, X(v1), G);
      const slopeY = (p) => G - (vh * (p - v0)) / (rimA - v0);
      add(new E.Volcano({ X, G, dir, p0: v0, rimA, rimB, p1: v1, h: vh, crust, safeX: X(rimA - 24), safeY: slopeY(rimA - 24) }));
      add(new E.Pickup(X(880), slopeY(880) - 14, 'bucket'));
      add(new E.Sign(X(1300), G, ['DODGE THE CROC,', 'JUMP IN THE CAR!']));
      add(new E.Croc(X(1400), G, dir));
      // coaster track (world coordinates; this floor runs right to left)
      const ty = G - 30;
      const pts = [];
      const line = (x2, y2) => {
        const a = pts[pts.length - 1];
        const n = Math.max(1, Math.ceil(Math.hypot(x2 - a.x, y2 - a.y) / 3));
        for (let m = 1; m <= n; m++) pts.push({ x: a.x + ((x2 - a.x) * m) / n, y: a.y + ((y2 - a.y) * m) / n });
      };
      const arc = (cx, cy, R, a0, a1) => {
        const n = Math.ceil((Math.abs(a1 - a0) * R) / 3);
        for (let m = 1; m <= n; m++) {
          const a = a0 + ((a1 - a0) * m) / n;
          pts.push({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) });
        }
      };
      pts.push({ x: X(1530), y: ty });
      line(X(1610), ty);
      for (let x = X(1610) - 3; x >= X(1700); x -= 3) pts.push({ x, y: ty + 16 * Math.sin((Math.PI * (X(1610) - x)) / 90) });
      line(X(1760), ty);
      arc(X(1760), ty - 70, 70, Math.PI / 2, Math.PI / 2 + Math.PI * 2); // loop-the-loop
      line(480, ty);
      const lapFrom = pts.length;
      const tp = top + 30;
      line(60, ty);
      arc(60, ty - 40, 40, Math.PI / 2, Math.PI);
      line(20, tp + 40);
      arc(60, tp + 40, 40, Math.PI, Math.PI * 1.5);
      line(420, tp);
      arc(420, tp + 40, 40, Math.PI * 1.5, Math.PI * 2);
      line(460, ty - 40);
      arc(420, ty - 40, 40, 0, Math.PI / 2);
      line(240, ty);
      const coaster = add(new E.Coaster(pts, G, dir, 0));
      coaster.camFrom = coaster.len[lapFrom];
      k.rectP(1505, 1560, ty, 6, 'platform'); // station platform
    }

    kit.finishFloor(k, i === 4);
  }

  // coins take 5 seconds off your time, the diamond 10
  for (const [f, p, h, kind] of [[0, 800, 202], [1, 1335, 30], [2, 1000, 30], [3, 450, 20, 'diamond'], [4, 930, 130]]) add(new E.Coin(dirs[f] > 0 ? p : S.WORLD_W - p, S.groundY(f) - h, kind));

  world.start = { x: world.floors[0].checkpoint.x, y: world.floors[0].checkpoint.y, facing: -1 };
  return world;
};
