'use strict';
// Level 5, the hardest level. Dying restarts the floor you are on and adds 5 seconds.
// Coins take 5 s off, diamonds 10 s. Floors 2 to 5 are reached through portals.

SYF.buildLevel5 = function () {
  const S = SYF, E = S.E;
  const kit = S.levelKit();
  const { world, add } = kit;
  const dirs = [-1, 1, -1, 1, -1];

  for (let i = 0; i < 5; i++) {
    const k = kit.floor(i, dirs[i]);
    const { dir, G, top, X } = k;
    const resets = [];

    if (i === 0) {
      // ---------------- FLOOR 1: KNIFE ALLEY (two saws and a knife) ----------------
      world.floors[0].checkpoint = { x: X(40), y: G };
      add(new E.Banner(X(110), G, dir));
      add(new E.Sign(X(220), G, ['THE HARDEST LEVEL!', 'DYING ADDS 5 SECONDS']));
      add(new E.Sign(X(380), G, ['JUMP THE SAWS']));
      add(new E.Saw(X(520), G));
      add(new E.Saw(X(780), G));
      add(new E.Sign(X(960), G, ['CLEAR THE KNIFE', 'FOR A COIN']));
      add(new E.Knife(X(1120), G, 34));
      add(new E.Coin(X(1120), G - 52));
      add(new E.Sign(X(1500), G, ['SLIDE ON DOWN...']));
    } else if (i === 1) {
      // ---------------- FLOOR 2: THE KNIFE BOX (down, under, up round it; quicksand; popping spike) ----------------
      k.rectP(240, 285, G - 40, 8, 'ledge');
      k.rectP(295, 335, G - 80, 8, 'ledge');
      k.rectP(345, 470, G - 120, 8, 'ledge');
      add(new E.Sign(X(410), G - 120, ['DOWN, UNDER', 'AND UP AGAIN']));
      k.rectP(490, 530, G - 90, 8, 'ledge');
      k.rectP(550, 590, G - 60, 8, 'ledge');
      k.rectP(610, 650, G - 30, 8, 'ledge');
      add(new E.KnifeBox(X(700), X(1300), G - 120, G - 60, [X(1240), X(1300)]));
      add(new E.Sign(X(1345), G, ['QUICKSAND']));
      k.gap(1420, 1580, false);
      add(new E.Quicksand(X(1420), X(1580), G));
      add(new E.Coin(X(1640), G - 18, 'diamond'));
      k.rectP(1700, 1740, top, G - top, 'stone');
      // steps up to the safe corner on top of the knife box
      k.rectP(1330, 1380, G - 40, 8, 'ledge');
      k.rectP(1320, 1360, G - 80, 8, 'ledge');
      add(new E.PopSpike(X(1268), G - 120, 110, 50));
      add(new E.Coin(X(1248), G - 140));
      k.rectP(1355, 1480, G - 140, 8, 'ledge');
      add(new E.Portal(X(1420), G - 140, 2));
    } else if (i === 2) {
      // ---------------- FLOOR 3: THE DROP (one platform at a time; avocado; spikes below) ----------------
      world.floors[2].checkpoint = { x: X(60), y: G - 195 };
      world.floors[2].squishDrop = 50;
      k.rectP(0, 400, G - 195, 195, 'stone');
      add(new E.Sign(X(250), G - 195, ['DROP ONE PLATFORM', 'AT A TIME!']));
      const plats = [[420, 480, 160], [500, 560, 125], [580, 640, 90], [660, 720, 55], [740, 820, 20]];
      for (const [a, b, h] of plats) k.rectP(a, b, G - h, 8, 'ledge');
      add(new E.Avocado(X(530), G - 140));
      add(new E.Coin(X(610), G - 104));
      add(new E.Portal(X(795), G - 20, 3));
      add(new E.Spikes(X(400), X(900), G, { mode: 'kill' }));
      k.rectP(900, 940, top, G - top, 'stone');
    } else if (i === 3) {
      // ---------------- FLOOR 4: CHICKEN ORBS (double jump, orbs, angry chickens) ----------------
      world.floors[3].checkpoint = { x: X(60), y: G - 100 };
      k.rectP(0, 300, G - 100, 100, 'stone');
      add(new E.Sign(X(230), G - 100, ['DOUBLE JUMP!', 'THEN BOUNCE ON ORBS']));
      add(new E.Coin(X(345), G - 186));
      const plats = [[390, 450, 100], [570, 630, 125], [750, 810, 150], [910, 990, 175]];
      for (const [a, b, h] of plats) k.rectP(a, b, G - h, 8, 'ledge');
      for (const [p, h] of [[510, 70], [690, 95], [870, 120]]) add(new E.Orb(X(p), G - h));
      add(new E.Chickens(X(300), X(990), G));
      add(new E.Portal(X(960), G - 175, 4));
      k.rectP(990, 1030, top, G - top, 'stone');
    } else {
      // ---------------- FLOOR 5: TAXI VS SANTA ----------------
      world.floors[4].checkpoint = { x: X(60), y: G };
      add(new E.Sign(X(150), G, ['JUMP ON THE TAXI LIGHT', "DON'T TIP IT OVER!"]));
      const taxi = add(new E.Taxi({ x: X(240), G, dir, stopX: X(1040) }));
      world.segments.push(taxi.seg);
      resets.push(taxi);
      add(new E.Nails(X(300), X(960), G));
      add(new E.Coin(X(640), G - 16, 'diamond')); // only reachable when the taxi is half tipped
      add(new E.Sign(X(1080), G, ['EVIL ELVES!', 'STOMP THEM']));
      taxi.onStop = (game) => {
        game.shout('ELF ATTACK!', ['#ff3a3a', '#3cc864'], 120);
        S.audio.play('roar');
      };
      const elves = [[1220, 'elf', 0], [1310, 'elf', 40], [1400, 'headElf', 80], [1480, 'elf', 20]].map(([p, kind, off]) =>
        add(new E.Critter({ kind, x: X(p), G, range: 30, speed: 0.02, shoots: true, offset: off, drop: kind === 'headElf' ? 'mistletoe' : null,
          activeWhen: () => taxi.state === 'stopped' }))); // they wait until you are off the road
      resets.push(...elves);
      const bag = add(new E.Pickup(X(1665), G - 14, 'presents'));
      const santa = add(new E.Santa({ x: X(1610), G, dir, bag }));
      resets.push(santa, { reset: () => (bag.gone = false) });
      // dropped mistletoe pickups are removed on a restart
      resets.push({ reset: () => (world.entities = world.entities.filter((e) => !(e instanceof E.Pickup && e.kind === 'mistletoe'))) });
      add(new E.Sign(X(1800), G, ['RUN TO YOUR', 'FRIENDS!']));
      add(new E.Party(X(2120), G));
    }

    if (resets.length) world.floors[i].onRespawn = () => resets.forEach((o) => o.reset());
    kit.finishFloor(k, i !== 0);
  }

  world.start = { x: world.floors[0].checkpoint.x, y: world.floors[0].checkpoint.y, facing: -1 };
  return world;
};
