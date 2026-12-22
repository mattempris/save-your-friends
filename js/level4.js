'use strict';
// Level 4, "SUPER SQUISH SQUISH": three floors from the drawings plus two invented ones.
// The whole gang follows you. Coins take 5 s off, the diamond 10 s.

SYF.buildLevel4 = function () {
  const S = SYF, E = S.E;
  const kit = S.levelKit();
  const { world, add, seg } = kit;
  const dirs = [-1, 1, -1, 1, -1];

  for (let i = 0; i < 5; i++) {
    const k = kit.floor(i, dirs[i]);
    const { dir, G, top, X } = k;

    if (i === 0) {
      // ---------------- FLOOR 1: SQUISH STAIRS (drawing: stairs, spikes, the blob) ----------------
      world.floors[0].checkpoint = { x: X(40), y: G - 100 };
      k.rectP(0, 250, G - 100, 100, 'stone');
      add(new E.Banner(X(150), G - 100, dir));
      k.rectP(250, 300, G - 75, 75, 'stone');
      k.rectP(300, 350, G - 50, 50, 'stone');
      k.rectP(350, 400, G - 25, 25, 'stone');
      k.rectP(480, 1000, G - 45, 45, 'stone');
      add(new E.Sign(X(455), G, ['SPIKES!', 'DOUBLE JUMP']));
      add(new E.Spikes(X(500), X(585), G - 45, { mode: 'hurt', respawnX: X(465), respawnY: G }));
      add(new E.Coin(X(542), G - 132));
      k.rectP(740, 764, G - 65, 20, 'stone');
      add(new E.RandomBox(X(860), G - 100));
      seg(X(1000), G - 45, X(1100), G);
      add(new E.Sign(X(1130), G, ['X TO SHOOT', 'THE BIG BLOB']));
      add(new E.Pickup(X(1180), G - 14, 'pistol'));
      world.bosses.push(new S.Bosses4.Blob({ homeX: X(1480), G, floor: i, face: -dir, gate: k.gate(1690) }));
      seg(X(1750), G, X(1900), G - 40);
      k.rectP(1900, 2150, G - 40, 40, 'stone');
      add(new E.Coin(X(2000), G - 90));
    } else if (i === 1) {
      // ---------------- FLOOR 2: LASER LAB (laser, button, vine, jetpack, spike pits) ----------------
      add(new E.Sign(X(262), G, ['BOUNCE UP TO', 'THE LASER BUTTON']));
      add(new E.Bouncer(X(330), G, 10, 'bubble'));
      k.rectP(375, 445, G - 120, 8, 'ledge');
      const laser = add(new E.Laser(X(560), top, G));
      add(new E.LaserButton(X(410), G - 120, laser));
      add(new E.RandomBox(X(780), G - 60));
      add(new E.Sign(X(940), G, ['CLIMB THE VINE', 'FOR THE JETPACK']));
      k.rectP(1010, 1200, G - 150, 10, 'ledge');
      const vine = k.ladder(1006, G - 150, true);
      vine.vine = true;
      add(new E.Pickup(X(1150), G - 164, 'jetpack'));
      for (const [a, b] of [[1250, 1370], [1470, 1590], [1690, 1810]]) {
        k.gap(a, b, false);
        k.rectP(a, b, G + 32, 8, 'pit');
        add(new E.Spikes(X(a), X(b), G + 32, { mode: 'hurt', respawnX: X(1185), respawnY: G - 150 }));
      }
      k.rectP(1370, 1470, G - 40, 40, 'stone');
      k.rectP(1590, 1690, G - 40, 40, 'stone');
      add(new E.Coin(X(1530), G - 90));
      add(new E.DropZone(X(1850), X(1950), G, 'jetpack'));
    } else if (i === 2) {
      // ---------------- FLOOR 3: SMOKY CHAOS (gas mask, gun, smoke, jetpack, spike pits) ----------------
      add(new E.MaskPickup(X(250), G - 14));
      add(new E.Sign(X(320), G, ['MASK ON, GRAB THE GUN,', 'SHOOT THE SMOKE MACHINE']));
      k.rectP(400, 440, G - 30, 30, 'stone');
      add(new E.Pickup(X(420), G - 44, 'pistol'));
      const cloud = add(new E.Cloud(X(640), X(1260), G - 175, G, 1.5));
      add(new E.SmokeMachine(X(1000), G, cloud));
      for (const [p, off] of [[760, 0], [900, 60], [1160, 120]]) add(new E.Critter({ kind: 'gremlin', x: X(p), G, range: 40, speed: 0.025, offset: off }));
      add(new E.Coin(X(880), G - 60));
      add(new E.Sign(X(1330), G, ['JETPACK OVER', 'THE SPIKES']));
      add(new E.Pickup(X(1400), G - 14, 'jetpack'));
      for (const [a, b] of [[1480, 1600], [1680, 1800], [1880, 2000]]) {
        k.gap(a, b, false);
        k.rectP(a, b, G + 32, 8, 'pit');
        add(new E.Spikes(X(a), X(b), G + 32, { mode: 'hurt', respawnX: X(1460), respawnY: G }));
      }
      k.rectP(1600, 1680, G - 40, 40, 'stone');
      k.rectP(1800, 1880, G - 40, 40, 'stone');
      add(new E.DropZone(X(2030), X(2150), G, 'jetpack'));
    } else if (i === 3) {
      // ---------------- FLOOR 4: POTATO PARTY (mystery boxes, bounce pads, the giant potato) ----------------
      add(new E.Sign(X(262), G, ['MYSTERY BOXES!', 'JUMP UP AND BUMP']));
      for (const p of [340, 420, 500]) add(new E.RandomBox(X(p), G - 60));
      add(new E.Bouncer(X(650), G, 10.2, 'mash'));
      k.rectP(700, 800, G - 130, 10, 'ledge');
      add(new E.Coin(X(760), G - 150));
      add(new E.Bouncer(X(900), G, 10.8, 'mash'));
      k.rectP(950, 1040, G - 150, 10, 'ledge');
      add(new E.Coin(X(1000), G - 172, 'diamond'));
      add(new E.Sign(X(1120), G, ['UH OH...']));
      for (const p of [1350, 1560, 1730]) k.rectP(p, p + 16, G - 16, 16, 'stone');
      k.gap(1850, 1900, true);
      add(new E.Gap(X(1850), X(1900), G, dir, X(1830), X(1920)));
      const plug = k.rectP(1850, 1900, G, 8, 'none'); // the potato fills the hole once it falls in
      plug.active = false;
      add(new E.GiantPotato({ startX: X(980), triggerX: X(1170), holeX: X(1875), dir, G, respawnX: X(1100), plug }));
      add(new E.Sign(X(1990), G, ['PHEW!']));
    } else {
      // ---------------- FLOOR 5: SQUISH FACTORY (crushers, conveyors, the cheering potatoes) ----------------
      add(new E.Sign(X(262), G, ['TIME THE', 'CRUSHERS!']));
      [[400, 0], [560, 55], [720, 110]].forEach(([p, off]) => {
        const m = add(new E.Mallet(X(p), G, top));
        m.t = off;
      });
      add(new E.Coin(X(560), G - 16));
      add(new E.Conveyor(X(850), X(1150), G, -dir * 0.9));
      add(new E.RandomBox(X(1000), G - 60));
      [[1300, 30], [1450, 90]].forEach(([p, off]) => {
        const m = add(new E.Mallet(X(p), G, top));
        m.t = off;
      });
      add(new E.Conveyor(X(1550), X(1800), G, dir * 1.1));
      add(new E.PotatoCrowd(X(1960), G));
      add(new E.Sign(X(2060), G, ['THE END OF', 'LEVEL 4!']));
      add(new E.ExitDoor(X(2140), G));
    }

    kit.finishFloor(k, i === 4);
  }

  world.start = { x: world.floors[0].checkpoint.x, y: world.floors[0].checkpoint.y, facing: -1 };
  return world;
};
