/* 12-22 Bridge puzzles: put planks on the slots so that they span the river exactly.
   Pure rules, no page access. Every puzzle has one full solution (the order of + and x does not count).
   A row is { t: target, op: "+", "-", "x" or "/", add: number after the pair, times: factor on the 2nd slot, fix: fixed first plank }.
   Steps 1-27 are the steps of the curriculum. Steps with sharing give two rivers and one box of planks. */
(function (root) {
  "use strict";
  var EPS = 1e-7;
  function near(a, b) { return Math.abs(a - b) < EPS; }
  function piece(v, s) { return { v: v, s: s === undefined ? String(v) : s }; }
  function frac(n, d) { return piece(n / d, n % d ? n + "/" + d : String(n / d)); }
  function dec(n) { return piece(n / 10, String(n / 10)); }
  function pct(n) { return piece(n / 100, n + "%"); }

  function span(row, a, b) {
    var v = row.op === "+" ? a + b * (row.times || 1) : row.op === "-" ? a - b : row.op === "x" ? a * b : b ? a / b : NaN;
    return v + (row.add || 0);
  }
  function swaps(row) { return !row.times && (row.op === "+" || row.op === "x"); }
  /* Every way to fill all rows. Two equal-looking orders of + or x are the same way. */
  function solutions(p, only) {
    var rows = only === undefined ? p.rows : [p.rows[only]], out = [], used = {};
    (function fill(i, got) {
      if (i === rows.length) { out.push(got.slice()); return; }
      var row = rows[i], P = p.pieces;
      for (var a = row.fix ? -1 : 0; a < (row.fix ? 0 : P.length); a++) {
        if (a >= 0 && used[a]) continue;
        for (var b = 0; b < P.length; b++) {
          if (b === a || used[b] || (swaps(row) && a >= 0 && b < a)) continue;
          if (!near(span(row, a < 0 ? row.fix.v : P[a].v, P[b].v), row.t.v)) continue;
          if (a >= 0) used[a] = 1; used[b] = 1; got.push([a, b]);
          fill(i + 1, got);
          got.pop(); delete used[a]; delete used[b];
        }
      }
    })(0, []);
    return out;
  }
  function sound(p) {
    var seen = {}, ok = p.pieces.every(function (x) {
      var k = x.v.toFixed(6), fresh = !seen[k]; seen[k] = 1;
      return fresh && Number.isFinite(x.v) && x.v > 0;
    });
    return ok && p.rows.every(function (r) { return r.t.v > 0; }) && solutions(p).length === 1;
  }

  /* 12-23 Big river: at least two different ways to fill every slot, and never the same way with + or x turned round. */
  function soundBig(p) {
    var seen = {};
    return p.pieces.every(function (x) { var k = x.v.toFixed(6), fresh = !seen[k]; seen[k] = 1; return fresh && Number.isFinite(x.v) && x.v > 0; }) &&
      p.rows.every(function (r) { return r.t.v > 0; }) && !(p.rows[1] && near(p.rows[0].t.v, p.rows[1].t.v)) && solutions(p).length > 1;
  }

  function make(lv, rng, big) {
    lv = Math.max(1, Math.min(27, lv | 0)); rng = rng || Math.random;
    var int = function (a, b) { return a + Math.floor(rng() * (b - a + 1)); };
    var pick = function (a) { return a[Math.floor(rng() * a.length)]; };
    var shuffle = function (a) {
      for (var i = a.length - 1; i > 0; i--) { var j = int(0, i), x = a[i]; a[i] = a[j]; a[j] = x; }
      return a;
    };
    var nums = function (list) { return list.map(function (n) { return piece(n); }); };
    var one = function (row, list) { return { lv: lv, rows: [row], pieces: shuffle(list) }; };
    /* two rivers, six planks: four belong to the answer, two are left over */
    var two = function (unit, list, name) {
      var n = shuffle(list.slice()).slice(0, 6);
      return { lv: lv, rows: [0, 2].map(function (i) { return { t: name(n[i] + n[i + 1]), op: "+" }; }), pieces: shuffle(n.map(unit)) };
    };
    var a, b, t, k;
    function build() {
      switch (lv) {
        case 1: case 2:
          t = lv === 1 ? big ? int(5, 7) : int(3, 5) : int(6, 9); a = int(1, t - 1); b = t - a;
          return one({ t: piece(t), op: "+", fix: piece(a) }, nums([b, b + 1, b > 1 ? b - 1 : b + 2]));
        case 3:
          if (rng() < .5) { t = int(6, 9); a = int(2, t - 2); return one({ t: piece(t), op: "+", fix: piece(a) }, nums([t - a, t - a + 1, t - a - 1])); }
          a = int(6, 9); t = int(2, a - 2); return one({ t: piece(t), op: "-", fix: piece(a) }, nums([a - t, a - t + 1, a - t - 1]));
        case 4:
          a = int(1, 9); return one({ t: piece(10), op: "+" }, nums([a, 10 - a, pick([1, 2, 3, 4]), pick([5, 6, 7]), pick([8, 9])]));
        case 5:
          a = int(2, 9) * 10; b = int(1, 9); return one({ t: piece(a + b), op: "+" }, nums([a, b, a / 10 === b ? b + 1 : a / 10, b * 10, pick([a + 10, a - 10])]));
        case 6:
          a = int(11, 16); b = int(2, 19 - a); return one({ t: piece(a + b), op: "+" }, nums([a, b, a - 1, b + 2, a + 2]));
        case 7:
          a = int(21, 79); b = int(3, 9); return one({ t: piece(a + b), op: "+" }, nums([a, b, a + 10, b - 1, a - 2]));
        case 8:
          a = int(1, 5) * 10; b = int(12, 39); return one({ t: piece(a + b), op: "+" }, nums([a, b, a + 10, b + 1, b - 1]));
        case 9:
          a = int(4, 9); b = int(11 - a, 9); return one({ t: piece(a + b), op: "+" }, nums([a, b, pick([2, 3, 4]), pick([5, 6]), pick([7, 8, 9])]));
        case 10:
          a = int(11, 18); b = int(a - 9, 9); return one({ t: piece(a - b), op: "-" }, nums([a, b, a + 1, b - 1, pick([2, 3, 19])]));
        case 11:
          a = int(15, 58); b = int(15, 39); if (a % 10 + b % 10 < 10) return null;
          return one({ t: piece(a + b), op: "+" }, nums([a, b, a + 10, b - 1, b + 10 > 49 ? b - 9 : b + 9]));
        case 12:
          a = int(41, 95); b = int(14, 38); if (a % 10 >= b % 10 || a - b < 10) return null;
          return one({ t: piece(a - b), op: "-" }, nums([a, b, a - 10, b + 1, b - 9]));
        case 13:
          a = int(2, 5); b = int(3, 9); return one({ t: piece(a * b), op: "x" }, nums([a, b].concat(shuffle([2, 3, 4, 5, 6, 7, 8, 9].filter(function (n) { return n !== a && n !== b; })).slice(0, 3))));
        case 14:
          a = int(6, 9); b = int(6, 9); if (a === b) return null;
          return one({ t: piece(a * b), op: "x" }, nums([a, b].concat(shuffle([4, 5, 6, 7, 8, 9].filter(function (n) { return n !== a && n !== b; })).slice(0, 3))));
        case 15:
          a = int(12, 58) * 10; b = int(11, 39) * 10; return one({ t: piece(a + b), op: "+" }, nums([a, b, a + 100, b - 10, b + 10]));
        case 16:
          b = int(3, 9); t = int(3, 9); a = b * t; return one({ t: piece(t), op: "/" }, nums([a, b, a + b, b + 1, a - b + 1]));
        case 17:
          a = int(12, 29); b = int(3, 9); return one({ t: piece(a * b), op: "x" }, nums([a, b, a + 1, b + 1, a - 10]));
        case 18:
          a = int(4, 9); b = int(5, 9); k = int(1, Math.min(a, b) - 1); return one({ t: piece(a * b + k), op: "x", add: k }, nums([a, b, a + 1, b - 1, pick([2, 3])]));
        case 19:
          k = pick([8, 10, 12]); return two(function (n) { return piece(n / k, n + "/" + k); }, Array.from({ length: k - 2 }, function (_, i) { return i + 1; }), function (n) { return n < k ? piece(n / k, n + "/" + k) : piece(n / k, n % k ? "1 " + (n - k) + "/" + k : String(n / k)); });
        case 20:
          a = int(12, 29); b = int(11, 25); return one({ t: piece(a * b), op: "x" }, nums([a, b, a + 2, b + 1, a - 1]));
        case 21:
          return two(dec, Array.from({ length: 24 }, function (_, i) { return i + 1; }), dec);
        case 22:
          a = int(3, 20); b = int(3, 9); k = int(2, 6); return one({ t: piece(a + b * k), op: "+", times: k }, nums([a, b, a + 1, b + 1, b - 1]));
        case 23: {
          var f = shuffle(big ? [2, 3, 4, 5, 6, 8, 9, 10, 12, 15] : [2, 3, 4, 5, 6, 7, 8, 9, 12, 15]).slice(0, 6);
          return { lv: lv, rows: [0, 2].map(function (i) { return { t: piece(f[i] * f[i + 1]), op: "x" }; }), pieces: shuffle(nums(f)) };
        }
        case 24: {
          var q = shuffle([[1, 2], [1, 4], [3, 4], [1, 8], [3, 8], [5, 8], [7, 8], [1, 1]]).slice(0, 6);
          var mixed = function (n) { var w = Math.floor(n / 8), r = n % 8, d = 8; while (r && r % 2 === 0) { r /= 2; d /= 2; } return piece(n / 8, (w ? w + (r ? " " : "") : "") + (r ? r + "/" + d : "")); };
          return { lv: lv, rows: [0, 2].map(function (i) { return { t: mixed(q[i][0] * 8 / q[i][1] + q[i + 1][0] * 8 / q[i + 1][1]), op: "+" }; }),
            pieces: shuffle(q.map(function (x) { return frac(x[0], x[1]); })) };
        }
        case 25:
          a = int(2, 9); b = int(3, 9); if (a === b) return null;
          return one({ t: dec(a * b), op: "x" }, [dec(a), piece(b), dec(a + 1), piece(b + 1), dec(b)]);
        default: {   /* 26 percent, 27 ratios: the same length written in different ways */
          var c = shuffle([10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90]).slice(0, 6), names = { 10: "1/10", 20: "1/5", 25: "1/4", 40: "2/5", 50: "1/2", 60: "3/5", 75: "3/4", 80: "4/5" };
          var say = function (n, i) { return i % 3 === 0 ? pct(n) : i % 3 === 1 && names[n] && lv === 27 ? piece(n / 100, names[n]) : piece(n / 100, String(n / 100)); };
          return { lv: lv, rows: [0, 2].map(function (i) { var s = c[i] + c[i + 1]; return { t: lv === 26 ? pct(s) : piece(s / 100, String(s / 100)), op: "+" }; }), pieces: shuffle(c.map(say)) };
        }
      }
    }
    /* A second pair for the same river: move some length across, or share it out in other equal groups. */
    function widen(p) {
      var r = p.rows[0], s = solutions(p)[0], x, y, d, m = 1, name = function (n) { return piece(n); }, name2 = name;
      if (p.rows.length > 1) return p;
      if (r.fix) {   // steps 1 to 3: nothing is fixed here, so there is something to choose
        x = r.fix.v; y = p.pieces[s[0][1]].v; delete r.fix;
      } else { x = p.pieces[s[0][0]].v; y = p.pieces[s[0][1]].v; }
      if (lv === 25) { m = 10; x = Math.round(x * 10); y = Math.round(y * 10); if (x > y) { d = x; x = y; y = d; } if (y % 10) return null; y /= 10; name = dec; }
      var x2, y2;
      if (r.op === "+") { d = lv === 5 || lv === 15 ? 10 * int(1, 3) : int(1, lv < 5 ? 3 : 6); if (rng() < .5) d = -d; x2 = x + d * (r.times || 1); y2 = y - d; }
      else if (r.op === "-") { d = int(1, 5) * (rng() < .5 ? 1 : -1); x2 = x + d; y2 = y + d; }
      else if (r.op === "/") { y2 = int(2, 9); x2 = y2 * r.t.v; }
      else {
        var all = x * y, top = lv < 14 ? 10 : lv < 19 ? 24 : 40, ways = [];
        for (d = 2; d <= top; d++) if (all % d === 0 && all / d >= 2 && all / d <= top && d !== x && d !== y) ways.push(d);
        if (!ways.length) return null;
        x2 = pick(ways); y2 = all / x2;
      }
      if (x2 < 1 || y2 < 1) return null;
      var extra = pick([x + 1, y + 1, x2 + 1, y2 + 1, Math.max(1, y - 1), Math.max(1, y2 - 1)]);
      p.pieces = shuffle([name(x), name2(y), name(x2), name2(y2), rng() < .5 ? name(extra) : name2(extra)]);
      return p;
    }
    var spare = null;
    if (big) {
      for (var n = 0; n < 4000; n++) {
        var w = build(); if (!w || w.rows.length < 2 && !sound(w)) continue;
        w = widen(w); if (!w || !soundBig(w)) continue;
        /* With two rivers, one tempting pair must spoil the other river. */
        if (w.rows.length > 1 && solutions(w, 0).length + solutions(w, 1).length <= 2 * solutions(w).length - 1 && n < 3000) continue;
        w.big = true; return w;
      }
      return { lv: lv, rows: [{ t: piece(8), op: "+" }], pieces: nums([5, 2, 3, 6, 4]), big: true };
    }
    for (var i = 0; i < 600; i++) {
      var p = build();
      if (!p || !sound(p)) continue;
      if (p.rows.length < 2) return p;
      /* A shared box is only a plan if a river can also be crossed with the wrong planks. */
      if (solutions(p, 0).length + solutions(p, 1).length > 2) return p;
      spare = spare || p;
      if (i > 300 && spare) break;
    }
    return spare || { lv: lv, rows: [{ t: piece(8), op: "+", fix: piece(5) }], pieces: nums([2, 3, 4]) };
  }

  /* The parent's choice of sums. A step without that kind of sum gives way to the nearest one below it, or else above it. */
  var KINDS = { add: "+", sub: "-", mul: "x", div: "/" };
  var HAS = { 3: "+-", 10: "-", 12: "-", 13: "x", 14: "x", 16: "/", 17: "x", 18: "x", 20: "x", 23: "x", 25: "x" };
  function makeFor(lv, ops, rng, big) {
    var signs = (ops || []).map(function (k) { return KINDS[k]; }).filter(Boolean).join("");
    if (!signs) return make(lv, rng, big);
    var fits = function (n) { return (HAS[n] || "+").split("").some(function (s) { return signs.indexOf(s) >= 0; }); };
    var n = lv; while (n > 0 && !fits(n)) n--;
    if (!n) { n = lv; while (n < 27 && !fits(n)) n++; }
    for (var i = 0; i < 60; i++) { var p = make(n, rng, big); if (signs.indexOf(p.rows[0].op) >= 0) return p; }
    return p;
  }

  /* 12-23 Move a piece: 8 + 5 is as long as 10 + 3. One plank gives a piece to the other and the bridge keeps its length.
     Teens make a ten; other sums make the shorter plank a little longer. a, b are the two planks as they lie. */
  function move(row, a, b, rng) {
    rng = rng || Math.random;
    var t = row.t.v, whole = [a, b, t].every(function (v) { return Number.isInteger(v) && v > 0; });
    if (row.op !== "+" || row.times || row.add || !whole || t > 20) return null;
    var goal, at, from, need, ten = t > 10 && t < 20 && a !== 10 && b !== 10, small = a < b ? 0 : 1;
    if (ten) { at = small ? 0 : 1; goal = 10; need = Math.abs(10 - Math.max(a, b)); from = Math.max(a, b) < 10 ? small : at; }
    else {
      var ok = [1, 2, 3].filter(function (n) { var g = Math.min(a, b) + n; return n < Math.max(a, b) && g !== a && g !== b; });
      if (!ok.length) return null;
      at = small; from = 1 - small; need = ok[Math.floor(rng() * ok.length)]; goal = Math.min(a, b) + need;
    }
    var most = (from ? b : a) - 1, picks = [need].concat([need + 1, need - 1, need + 2, need - 2].filter(function (n) { return n > 0 && n <= most; })).slice(0, 3);
    return need > most || picks.length < 2 ? null : { goal: goal, at: at, from: from, need: need, picks: picks.sort(function (x, y) { return x - y; }) };
  }

  root.ZBridgeRules = { move: move, makeFor: makeFor,  make: make, soundBig: soundBig, solutions: solutions, sound: sound, span: span, near: near };
})(globalThis);
