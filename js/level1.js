'use strict';
// Level 1 layout. Each floor is authored in "progress" coordinates p (0 = where the player enters).
// Floors 1, 3 and 5 run right-to-left, so X(p) mirrors them. Letter art is never mirrored.

SYF.buildLevel1 = function () {
  const S = SYF, E = S.E;
  const kit = S.levelKit();
  const { world, add } = kit;
  const dirs = [-1, 1, -1, 1, -1];

  for (let i = 0; i < 5; i++) {
    const k = kit.floor(i, dirs[i]);
    const { dir, G, top, X } = k;

    if (i === 0) {
      // ---------------- FLOOR 1 ----------------
      world.floors[0].checkpoint = { x: X(40), y: G };
      add(new E.Banner(X(110), G, dir));
      add(new E.Sign(X(178), G, ['GRAB THE JETPACK', 'HOLD JUMP TO FLY']));
      add(new E.Pickup(X(250), G - 14, 'jetpack'));
      k.gap(320, 540, true);
      add(new E.FirePit(X(320), X(540), G, dir, X(290), X(570)));
      add(new E.DropZone(X(545), X(690), G, 'jetpack'));
      // blade bypass: ladder up, rope over, ladder down
      const ropeY = G - 120;
      add(new E.Sign(X(625), G, ['CLIMB ^ AND', 'SWING OVER']));
      k.ladder(700, ropeY + S.PLAYER_H + 2, false, ropeY - 6);
      k.rope(700, 880, ropeY);
      k.ladder(880, ropeY + S.PLAYER_H + 2, false, ropeY - 6);
      add(new E.Blade(X(790), G));
      k.ramp(1000, 1200, 40);
      add(new E.Sign(X(1270), G, ['X TO SHOOT']));
      add(new E.Pickup(X(1330), G - 14, 'pistol'));
      world.bosses.push(new S.Bosses.Octopus({ homeX: X(1650), G, floor: i, face: -dir, gate: k.gate(1840) }));
    } else if (i === 1) {
      // ---------------- FLOOR 2 ----------------
      add(new E.Sign(X(300), G, ['PICK A TUNNEL', 'FOR SUPER SPEED']));
      k.ladder(397, G - 70, true);
      k.rectP(375, 420, G - 70, 8, 'platform');
      add(new E.RockFork(X(420), X(700), G, top));
      k.rectP(420, 700, G - 70, 36, 'rock');
      k.rectP(420, 700, top, G - 110 - top, 'rock');
      add(new E.Pickup(X(660), G - 12, 'speed', 30));
      add(new E.Pickup(X(660), G - 82, 'speed', 30));
      add(new E.Sign(X(748), G, ['POISON CLOUD!', "DON'T STOP"]));
      add(new E.Cloud(X(800), X(1060), G - 175, G));
      add(new E.Sign(X(1230), G, ['X TO SHOOT']));
      add(new E.Pickup(X(1290), G - 14, 'pistol'));
      world.bosses.push(new S.Bosses.Scarecrow({ homeX: X(1620), G, floor: i, face: -dir, gate: k.gate(1840) }));
    } else if (i === 2) {
      // ---------------- FLOOR 3 ----------------
      add(new E.Sign(X(320), G, ['GRAB THE GRAPPLE', 'X AT THE CLIFF']));
      add(new E.Pickup(X(420), G - 14, 'sickle'));
      add(new E.Sign(X(495), G, ['CLIMB, THEN JUMP', 'ONTO THE ROPE']));
      const mesa = k.rectP(560, 720, G - 150, 150, 'none');
      const faceX = X(560), side = dir;
      world.walls.push({ kind: 'wall', faceX, px: faceX - side * (S.PLAYER_HW + 1), topX: faceX + side * 12, top: G - 150, bottom: G, side });
      add(new E.Mountain(mesa, faceX, side));
      k.gap(720, 1000, true);
      add(new E.Lake(X(720), X(1000), G, dir, X(520), X(1030)));
      k.rope(724, 1075, G - 120);
      add(new E.DropZone(X(1080), X(1180), G, 'sickle'));
      k.ramp(1200, 1400, 40);
      add(new E.Sign(X(1440), G, ['X TO SHOOT']));
      add(new E.Pickup(X(1495), G - 14, 'pistol'));
      world.bosses.push(new S.Bosses.Insect({ homeX: X(1720), G, floor: i, face: -dir, gate: k.gate(1880) }));
    } else if (i === 3) {
      // ---------------- FLOOR 4 ----------------
      add(new E.Sign(X(300), G, ['X ON THE ROPE', 'TO LIFT THE CAGE']));
      const cage = add(new E.Cage(X(480), 40, 74, G, top, X(410)));
      world.solids.push(cage.solid);
      // semicircular arch over the neon J
      const a0 = 640, a1 = 1000;
      const { pts } = k.arch(a0, a1, 140);
      // invisible block under the arch so the player must run over it, not under
      k.rectP(694, 946, G - 58, 58, 'none', { noTop: true });
      const [jw] = S.art.LETTER_SIZE.J;
      add(new E.NeonLetter('J', X((a0 + a1) / 2) - jw / 2, G - 2));
      add(new E.Arch(pts));
      add(new E.Sign(X(1075), G, ['TUNNEL, JUMP,', 'TUNNEL, JUMP...']));
      const tubes = [[1120, 1200], [1340, 1440], [1590, 1710]];
      for (const [a, b] of tubes) {
        k.rectP(a, b, top, G - 32 - top, 'tubewall');
        add(new E.Tube(X(a), X(b), G));
      }
      for (const [a, b] of [[1220, 1260], [1460, 1510]]) {
        k.gap(a, b, true);
        add(new E.Gap(X(a), X(b), G, dir, X(a - 14), X(b + 14)));
      }
      add(new E.Sign(X(1900), G, ['FINAL SLIDE!']));
    } else {
      // ---------------- FLOOR 5 ----------------
      add(new E.Sign(X(320), G, ['GRAB THE SHOVEL', 'HOLD X + | TO DIG']));
      add(new E.Pickup(X(420), G - 14, 'shovel'));
      add(new E.Sign(X(478), G, ['DIG DEEP UNDER', 'THE GIANT M']));
      k.dirt(520, 760);
      const m = k.rectP(580, 700, top, G - top, 'none');
      add(new E.NeonLetter('M', m.x, G));
      add(new E.HintZone(X(705), X(770), G + 4, G + 60, 'shovel', 'HOLD X + ^ TO DIG UP, THEN JUMP'));
      add(new E.DropZone(X(800), X(900), G, 'shovel'));
      add(new E.Flower(X(1000), G));
      add(new E.Sign(X(1075), G, ['SAVE YOUR', 'FRIEND!']));
      add(new S.E.FriendCage(X(1160), G, top, false));
    }

    kit.finishFloor(k, i === 4);
  }

  // coins take 5 seconds off your time, the diamond 10
  for (const [f, p, h, kind] of [[0, 790, 105], [1, 560, 85], [2, 860, 105], [3, 820, 150], [4, 640, -20, 'diamond']]) add(new E.Coin(dirs[f] > 0 ? p : S.WORLD_W - p, S.groundY(f) - h, kind));

  world.start = { x: world.floors[0].checkpoint.x, y: world.floors[0].checkpoint.y, facing: -1 };
  return world;
};
