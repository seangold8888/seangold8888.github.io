// Pup Board: the rules only, no screen. The page and the robot test (sim.cjs) both use this file.
// Goblins always take the shortest way to the pizza. A pup fills its square, so every pup also bends the road.
// A turn: see the next wave and its gate -> solve a sum for a pup -> place it -> the goblins walk, one square a beat.
(function (root) {
  "use strict";
  var PIZZA = 8;
  // The board grows with age: more squares, more hedges and more waves.
  // gates: the columns of the left and right way in. hedge: squares in each hedge, on every second row.
  var BOARDS = [
    { to: 7, cols: 5, rows: 7, waves: 8, gates: [1, 3], hedge: 2, boss: 3 },
    { to: 9, cols: 6, rows: 8, waves: 10, gates: [1, 4], hedge: 3, boss: 2.4 },
    { to: 99, cols: 7, rows: 9, waves: 12, gates: [1, 5], hedge: 3, boss: 2.4 }
  ];
  var COLS, ROWS, WAVES, BOSS, GATES, GOAL, HEDGE;
  var key = function (x, y) { return y * COLS + x; };
  // One game runs at a time, so the current board is shared by all the rules below.
  function setBoard(age) {
    var b = BOARDS.filter(function (o) { return age <= o.to; })[0];
    COLS = b.cols; ROWS = b.rows; WAVES = b.waves; BOSS = b.boss; HEDGE = b.hedge;
    GATES = { left: key(b.gates[0], 0), right: key(b.gates[1], 0) };
    GOAL = key(COLS >> 1, ROWS - 1);
    api.COLS = COLS; api.ROWS = ROWS; api.WAVES = WAVES; api.GATES = GATES; api.GOAL = GOAL;
  }
  // Hedges on every second row leave gaps. Which gap the goblins use is up to the player.
  function hedges(rng) {
    var out = {};
    for (var y = 2; y < ROWS - 1; y += 2) {
      var x = Math.floor(rng() * (COLS - HEDGE + 1));
      for (var n = 0; n < HEDGE; n++) out[key(x + n, y)] = true;
    }
    return out;
  }
  // Steps to the pizza from every square that is open. Missing: no way through.
  function steps(g, pups) {
    var shut = {}, far = {}, line = [GOAL], i, n;
    pups.forEach(function (p) { shut[key(p.x, p.y)] = true; });
    far[GOAL] = 0;
    for (i = 0; i < line.length; i++) {
      var x = line[i] % COLS, y = Math.floor(line[i] / COLS);
      for (n = 0; n < 4; n++) {
        var a = x + WAYS[n][0], b = y + WAYS[n][1], k = key(a, b);
        if (inside(a, b) && !shut[k] && !g.hedges[k] && far[k] === undefined) { far[k] = far[line[i]] + 1; line.push(k); }
      }
    }
    return far;
  }
  // Both roads as lists of squares. A tie is always settled the same way: down, then sideways, then up.
  function routes(g, pups) {
    var far = steps(g, pups || g.pups), out = {};
    ["left", "right"].forEach(function (side) {
      var k = GATES[side], road = [];
      for (;;) {
        var x = k % COLS, y = Math.floor(k / COLS), next = null;
        road.push([x, y]);
        if (k === GOAL) break;
        for (var n = 0; n < 4 && next === null; n++) {
          var a = x + WAYS[n][0], b = y + WAYS[n][1];
          if (inside(a, b) && far[key(a, b)] === far[k] - 1) next = key(a, b);
        }
        k = next;
      }
      out[side] = road;
    });
    return out;
  }

  // dmg: per beat, by level 1 and 2
  var PUPS = {
    dough: { shape: "rook", dmg: [1, 2] },
    olive: { shape: "bishop", dmg: [2, 3] },
    roni: { shape: "knight", dmg: [2, 3] },
    cheddar: { shape: "king", dmg: [1, 2] }
  };
  var KINDS = Object.keys(PUPS);
  // step: squares a beat
  var GOBLINS = {
    slime: { hp: 1, step: 1, eat: 1 },
    imp: { hp: .6, step: 2, eat: 1 },
    shell: { hp: 2.1, step: 1, eat: 1 },
    boss: { step: 1, eat: 3 }   // health: BOSS, by board
  };
  var WAYS = [[0, 1], [-1, 0], [1, 0], [0, -1]];
  var DIRS = { rook: [[1, 0], [-1, 0], [0, 1], [0, -1]], bishop: [[1, 1], [1, -1], [-1, 1], [-1, -1]] };
  var JUMPS = {
    knight: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]],
    king: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
  };
  var inside = function (x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; };

  // Squares a pup hits. As in chess, a friend or a hedge in the way stops a straight or slanted line. Ronnie jumps over.
  function reach(kind, x, y, pups, hedge) {
    var shape = PUPS[kind].shape, out = [];
    var busy = function (a, b) { return hedge[key(a, b)] || pups.some(function (p) { return p.x === a && p.y === b; }); };
    if (JUMPS[shape]) JUMPS[shape].forEach(function (d) { if (inside(x + d[0], y + d[1])) out.push(key(x + d[0], y + d[1])); });
    else DIRS[shape].forEach(function (d) {
      for (var a = x + d[0], b = y + d[1]; inside(a, b) && !busy(a, b); a += d[0], b += d[1]) out.push(key(a, b));
    });
    return out;
  }
  // The squares a pup hits in this game. Ages 6 and 7: nothing blocks a line (to them it looks like a fault).
  function aim(g, kind, x, y, pups) { return g.age <= 7 ? reach(kind, x, y, [], {}) : reach(kind, x, y, pups || g.pups, g.hedges); }
  // Younger children get softer goblins.
  function tuning(age) { return { hp: ({ 6: .7, 7: .9, 8: 1.15, 9: 1.3, 10: 1.4 })[age] || (age < 6 ? .7 : 1.5), kinds: KINDS }; }
  var POP = 2;
  var HP = [3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25];
  // "both": goblins come in at both gates.
  var WAVE = {
    a: ["slime", "slime", "slime"],
    b: ["slime", "imp", "slime", "imp"],
    c: ["slime", "shell", "slime"],
    d: ["imp", "imp", "slime", "slime", "imp"],
    e: ["shell", "slime", "shell", "slime"],
    f: ["both", "imp", "shell", "imp", "slime", "imp"],
    g: ["shell", "slime", "shell", "imp", "shell"],
    h: ["both", "slime", "slime", "boss", "imp", "imp"],
    m: ["slime", "boss", "slime"]
  };
  var ORDER = { 8: "abcdefgh", 10: "abcdefmdgh", 12: "abcdefmdefgh" };
  // Roads are known one wave ahead. No side comes more than twice in a row.
  function plan(rng) {
    var out = [], sides = [];
    for (var i = 0; i < WAVES; i++) {
      var s = rng() < .5 ? "left" : "right";
      if (i > 1 && sides[i - 1] === s && sides[i - 2] === s) s = s === "left" ? "right" : "left";
      sides.push(s);
      var w = WAVE[ORDER[WAVES][i]], both = w[0] === "both", other = s === "left" ? "right" : "left";
      out.push(w.slice(both ? 1 : 0).map(function (k, n) { return { kind: k, road: both && n % 2 ? other : s }; }));
    }
    return out;
  }
  function create(opt) {
    opt = opt || {};
    var rng = opt.rng || Math.random;
    setBoard(opt.age || 8);
    return { rng: rng, age: opt.age || 8, tune: tuning(opt.age || 8), wave: 0, pizza: PIZZA, pups: [], hedges: hedges(rng), plan: plan(rng), over: null, home: 0, lastOffer: null };
  }
  // Why a pup cannot stand here: "taken", or "seals" when no way to the pizza would be left. skip: the pup being moved.
  function bar(g, x, y, skip) {
    var k = key(x, y), others = g.pups.filter(function (p) { return p !== skip; });
    if (!inside(x, y) || g.hedges[k] || k === GOAL || k === GATES.left || k === GATES.right ||
        others.some(function (p) { return p.x === x && p.y === y; }) || skip && skip.x === x && skip.y === y) return "taken";
    var far = steps(g, others.concat({ x: x, y: y }));
    return far[GATES.left] === undefined || far[GATES.right] === undefined ? "seals" : "";
  }
  var free = function (g, x, y, skip) { return !bar(g, x, y, skip); };
  // The first two waves hand over one pup, the third opens the choice of two and the one free move a turn.
  var canMove = function (g) { return g.wave >= 2; };
  function offer(g) {
    var bag = g.age <= 7 && g.wave < 2 ? ["dough", "cheddar"] : g.tune.kinds, a = bag[Math.floor(g.rng() * bag.length)], b;
    do b = bag[Math.floor(g.rng() * bag.length)]; while (b === a);
    return g.wave < 2 ? [a] : [a, b];
  }
  function place(g, kind, lv, x, y) {
    if (!free(g, x, y)) return null;
    var p = { kind: kind, lv: lv, x: x, y: y };
    g.pups.push(p);
    return p;
  }
  function move(g, p, x, y) { if (!free(g, x, y, p)) return false; p.x = x; p.y = y; return true; }

  // Plays a wave without changing the game. Returns every beat, so the page only has to show it.
  function fight(g, wave) {
    wave = wave == null ? g.wave : wave;
    var mobs = g.plan[wave].map(function (m, i) {
      var G = GOBLINS[m.kind], hp = Math.max(1, Math.round(HP[wave] * (G.hp || BOSS) * g.tune.hp));
      return { id: i, kind: m.kind, road: m.road, hp: hp, max: hp, at: -1 - i, step: G.step, eat: G.eat, out: false };
    });
    var hits = g.pups.map(function (p) { return { p: p, cells: aim(g, p.kind, p.x, p.y), dmg: PUPS[p.kind].dmg[p.lv - 1] }; });
    var roads = routes(g), beats = [], eaten = 0, sent = 0;
    for (var t = 0; t < 120 && mobs.some(function (m) { return !m.out; }); t++) {
      var beat = { mobs: [], hits: [], pops: [], sent: [], eat: [] };
      mobs.forEach(function (m) {
        if (m.out) return;
        var road = roads[m.road];
        m.at += m.at < 0 ? 1 : m.step;
        if (m.at >= road.length - 1) { m.at = road.length - 1; m.out = true; eaten += m.eat; beat.eat.push(m.id); }
      });
      var hit = function (m, dmg, by) {
        m.hp -= dmg; beat.hits.push({ id: m.id, by: by, dmg: dmg });
        if (m.hp <= 0 && !m.out) { m.out = true; sent++; beat.sent.push(m.id); }
      };
      var on = function (m, cells) { if (m.out || m.at < 0) return false; var c = roads[m.road][m.at]; return cells.indexOf(key(c[0], c[1])) >= 0; };
      // All pups hit at once. Two or more different pups on the same goblin: a pop, with extra damage.
      mobs.forEach(function (m) {
        var who = hits.map(function (h, i) { return i; }).filter(function (i) { return on(m, hits[i].cells); });
        var kinds = who.map(function (i) { return hits[i].p.kind; }).filter(function (k, n, all) { return all.indexOf(k) === n; });
        if (kinds.length > 1) { beat.pops.push(m.id); m.hp -= POP; }
        who.forEach(function (i) { hit(m, hits[i].dmg, i); });
      });
      mobs.forEach(function (m) { beat.mobs.push({ id: m.id, at: m.at, hp: Math.max(0, m.hp), out: m.out }); });
      beats.push(beat);
    }
    return { roads: roads, mobs: mobs, beats: beats, eaten: eaten, sent: sent };
  }
  function finish(g, f) {
    g.pizza = Math.max(0, g.pizza - f.eaten); g.home += f.sent; g.wave++;
    if (!g.pizza) g.over = "lose"; else if (g.wave >= WAVES) g.over = "win";
    return g.over;
  }
  var api = { PIZZA: PIZZA, PUPS: PUPS, GOBLINS: GOBLINS, HP: HP, POP: POP, key: key, aim: aim, canMove: canMove, reach: reach, routes: routes, create: create, bar: bar, free: free, offer: offer, place: place, move: move, fight: fight, finish: finish };
  setBoard(8);
  root.PupBoard = api;
})(typeof window !== "undefined" ? window : globalThis);
