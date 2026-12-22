'use strict';
// Level 3 layout ("Save Your Friends"), in the same progress coordinates as Levels 1 and 2.
// Two friends follow you from the start; the last two are in the big cage on floor 5.

SYF.buildLevel3 = function () {
  const S = SYF, E = S.E;
  const kit = S.levelKit();
  const { world, add, seg } = kit;
  const dirs = [-1, 1, -1, 1, -1];
  const isFish = S.game && S.game.character === 'fish';

  // Track builders shared by the coaster.
  const track = (pts) => ({
    line(x2, y2) {
      const a = pts[pts.length - 1];
      const n = Math.max(1, Math.ceil(Math.hypot(x2 - a.x, y2 - a.y) / 3));
      for (let m = 1; m <= n; m++) pts.push({ x: a.x + ((x2 - a.x) * m) / n, y: a.y + ((y2 - a.y) * m) / n });
    },
    arc(cx, cy, R, a0, a1) {
      const n = Math.ceil((Math.abs(a1 - a0) * R) / 3);
      for (let m = 1; m <= n; m++) {
        const a = a0 + ((a1 - a0) * m) / n;
        pts.push({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) });
      }
    },
    curve(x1, f) {
      const a = pts[pts.length - 1];
      for (let x = a.x + 3; x <= x1 + 0.01; x += 3) pts.push({ x, y: f(x) });
    },
  });

  for (let i = 0; i < 5; i++) {
    const k = kit.floor(i, dirs[i]);
    const { dir, G, top, X } = k;

    if (i === 0) {
      // ---------------- FLOOR 1: the hut, the monster truck, the junk ----------------
      world.floors[0].checkpoint = { x: X(40), y: G };
      add(new E.Banner(X(110), G, dir));
      add(new E.Sign(X(200), G, ['PICK THE RIGHT', 'TOOL IN THE HUT']));
      add(new E.ChoiceHut({
        x1: Math.min(X(300), X(480)), x2: Math.max(X(300), X(480)), G, startX: X(40),
        items: [{ x: X(355), kind: 'tomato' }, { x: X(390), kind: 'wrench' }, { x: X(425), kind: 'pea' }],
      }));
      add(new E.Sign(X(530), G, ['THE TRUCK NEEDS', 'A WHEEL']));
      // launch ramp, then a mud pit only the truck can jump
      const ramp = seg(X(860), G, X(960), G - 36);
      k.gap(960, 1080, true);
      add(new E.Mud(X(960), X(1080), G, X(840)));
      const cars = [add(new E.JunkCar(X(1190), G, 200)), add(new E.JunkCar(X(1270), G, 30))];
      const wall = add(new E.JunkWall(X(1500), X(1540), G));
      add(new E.Sign(X(1420), G, ['SMASH THROUGH', 'THE JUNK!']));
      add(new E.Sign(X(2080), G, ['TRUCK SLIDE!']));
      add(new E.MonsterTruck({ x: X(640), G, dir, wheelX: X(575), ramp, mud: { x1: Math.min(X(960), X(1080)), x2: Math.max(X(960), X(1080)) }, cars, wall }));
    } else if (i === 1) {
      // ---------------- FLOOR 2: roller coaster, the mountain, the map ----------------
      add(new E.Sign(X(262), G, ['HOP ON THE', 'ROLLER COASTER']));
      const y0 = G - 30;
      k.rectP(296, 350, y0, 6, 'platform');
      k.rectP(428, 436, top, G - top, 'fence'); // ride only: no way through on foot
      const pts = [{ x: X(320), y: y0 }];
      const tr = track(pts);
      tr.line(X(420), y0);
      tr.curve(X(660), (x) => y0 - 60 * Math.sin((Math.PI * (x - 420)) / 240) ** 2);
      const crest = pts.reduce((best, q, n) => (q.y < pts[best].y ? n : best), 0);
      tr.curve(X(760), (x) => y0 + 24 * Math.sin(((Math.PI / 2) * (x - 660)) / 100) ** 2);
      tr.line(X(880), y0 + 24);
      const loopIn = pts.length - 1;
      tr.arc(X(880), y0 + 24 - 45, 45, Math.PI / 2, Math.PI / 2 - Math.PI * 2);
      const loopOut = pts.length - 1;
      const loopTop = Math.round((loopIn + loopOut) / 2);
      tr.line(X(1000), y0 + 24);
      tr.curve(X(1100), (x) => y0 + 24 - 24 * Math.sin(((Math.PI / 2) * (x - 1000)) / 100) ** 2);
      tr.line(X(1190), y0);
      add(new E.ThrottleCoaster(pts, G, dir, { crest, crestMax: 4.2, loopIn, loopTop, loopOut, loopMin: 4.7, loopMax: 6.4, topMin: 1.6 }));
      k.rectP(1180, 1235, y0, 6, 'platform');
      // the mountain
      add(new E.Sign(X(1268), G, ['CLIMB THE MOUNTAIN', 'DODGE THE BOULDERS']));
      add(new E.MountainBack([
        { x: X(1290), y: G }, { x: X(1420), y: G - 60 }, { x: X(1420), y: G - 97 }, { x: X(1530), y: G - 97 },
        { x: X(1570), y: G - 160 }, { x: X(1640), y: G - 186 }, { x: X(1725), y: G - 200 }, { x: X(1790), y: G - 181 }, { x: X(2030), y: G },
      ], G));
      seg(X(1300), G, X(1420), G - 60);
      k.rectP(1420, 1520, G - 95, 95, 'crag');
      world.ladders.push({ kind: 'ladder', x: X(1416), top: G - 95, bottom: G - 55, exitTop: true, drawTop: G - 95 });
      k.rectP(1520, 1680, G - 60, 60, 'crag');
      k.rectP(1560, 1588, G - 150, 8, 'ledge');
      k.rectP(1622, 1648, G - 170, 8, 'ledge');
      k.rectP(1680, 1770, G - 180, 180, 'crag');
      seg(X(1770), G - 180, X(2020), G);
      add(new E.Rockfall({ x: X(1510), y: top + 20, dir: -dir, G, period: 150, offset: 40, stopX: X(1442) })); // they smash at the cliff edge
      add(new E.Lookout(X(1725), G - 180));
    } else if (i === 2) {
      // ---------------- FLOOR 3: the trap forest ----------------
      add(new E.Sign(X(262), G, ['THE FOREST IS', 'FULL OF TRAPS!']));
      add(new E.Brambles(X(330), X(370), G, top, dir));
      add(new E.ForestDecor(X(380), X(1820), G, top));
      const forest = add(new E.Forest(X(395), G));
      for (const p of [500, 790, 1080, 1370, 1660]) forest.wires.push(add(new E.TripWire(X(p), G, dir, forest)));
      for (const [pa, pb, height, offset] of [[600, 740, 'low', 0], [890, 1030, 'high', 50], [1180, 1320, 'low', 100], [1470, 1610, 'high', 150]])
        forest.launchers.push(add(new E.ArrowLauncher({ xNear: X(pa), xFar: X(pb), G, height, period: 200, offset, forest })));
      add(new E.Sign(X(1900), G, ['YOU GOT THROUGH', 'THE FOREST!']));
    } else if (i === 3) {
      // ---------------- FLOOR 4: Pit of Doom, the lake, the key ----------------
      add(new E.BigSign(X(262), G, ['PIT OF DOOM', 'KEEP OUT!']));
      k.ladder(326, G - 90, true);
      k.rectP(330, 400, G - 90, 90, 'crag');
      k.rectP(900, 970, G - 90, 90, 'crag');
      add(new E.PitZone(X(400), X(900), G, X(370), G - 90)); // drawn first, behind the scorpions
      const scorpions = [[520, 0], [650, 57], [780, 114]].map(([p, off]) => add(new E.Scorpion(X(p), G, 15, 170, off)));
      add(new E.CableCarriage({ xa: X(400), xb: X(900), dir, deckY: G - 90, sag: 30, G, scorpions }));
      add(new E.Sign(X(1045), G, isFish ? ['FISH CAN SWIM!', 'DIVE UNDER THE STAR'] : ['ROW ACROSS AND', 'DODGE THE STAR']));
      k.gap(1100, 1600, true);
      const lake = add(new E.Water(X(1100), X(1600), G, X(1080), 'lake', 'SPLASH! BACK TO THE BOAT'));
      lake.swimmable = true;
      let boat = null;
      if (!isFish) {
        boat = add(new E.Boat(X(1122), G, X(1100), X(1600), dir));
        lake.onFall = () => boat.reset();
      }
      add(new E.SpikyStar(X(1500), G, boat, X(1080)));
      add(new E.Post(X(1650), G, 26));
      add(new E.KeyPickup(X(1650), G - 40, G - 110, G));
      add(new E.Sign(X(1760), G, ['THE KEY OPENS', 'THE BIG CAGE']));
    } else {
      // ---------------- FLOOR 5: arcade, the big cage, the sound system ----------------
      add(new E.BeachDecor([450, 620, 900, 1120, 1350, 1580, 1830].map(X), G));
      add(new E.Sign(X(240), G, ['PLAY THE ARCADE', 'TO OPEN THE GATE']));
      const gate = k.rectP(360, 376, top, G - top, 'gate');
      add(new E.ArcadeCabinet(X(320), gate, G));
      add(new E.Sign(X(560), G, ['SAVE YOUR', 'LAST FRIENDS!']));
      add(new E.BigCage(X(700), G, top));
      add(new E.Sign(X(890), G, ['JUMP THE SMALL WAVES,', 'HIDE FROM THE BIG ONES']));
      const blocks = [[1000, 1024], [1220, 1244], [1440, 1464], [1660, 1684], [1870, 1894]];
      for (const [pa, pb] of blocks) k.rectP(pa, pb, G - 44, 44, 'concrete');
      add(new E.SoundSystem({ pFront: 1950, pEnd: 880, G, dir, top, blocks }));
      add(new E.ExitDoor(X(2130), G));
    }

    kit.finishFloor(k, i === 4);
  }

  // coins take 5 seconds off your time, the diamond 10
  for (const [f, p, h, kind] of [[0, 1020, 65], [1, 880, 100], [2, 945, 40], [3, 650, 72], [4, 1882, 70, 'diamond']]) add(new E.Coin(dirs[f] > 0 ? p : S.WORLD_W - p, S.groundY(f) - h, kind));

  world.start = { x: world.floors[0].checkpoint.x, y: world.floors[0].checkpoint.y, facing: -1 };
  return world;
};
