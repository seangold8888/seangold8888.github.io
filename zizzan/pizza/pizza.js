/* 12-23 Pizza shop: the first fraction activity. Long pizzas wait on a shelf, each cut into equal slices.
   One gesture: pull along a pizza from its left end. The pizza chosen is the denominator, the slices passed are the numerator.
   "Dig in!" sends the slices up to the plate one by one, and what is left over or missing there is the check.
   Idea: Neon (ten wide) -> Astra (a walk along a number line) -> Fable (cut to one gesture on a wall of real slices) -> this one.
   Steps by age: 1 share fairly, 2 part of a whole, 3 the same amount in other slices, 4 the biggest of three,
   5 two unlike parts joined, 6 more than one whole. Equal amounts are always right, whatever the slices.
   12-24 steps 7 to 12 for nine and older: 7 take away in the same slices, 8 take away in unlike slices, 9 how much more, 10 a fraction so many times,
   11 a part of a part, 12 decimals, percent and ratio. These orders are written in numbers only; the picture of the sum comes after a miss.
   It never writes to zizzan:log: these are not sums, and the parents' numbers must not move.
   Own key zizzan:pizza:v1 = { d: day, n: orders tried that day, r: right at the first try, orders: served in all, pd/pn: the day before }. */
(function () {
  "use strict";
  var KEY = "zizzan:pizza:v1", N = 3, ROWS = [2, 3, 4, 6, 8];

  /* ---------- rules: no page access ---------- */
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function fr(n, d) { var k = gcd(n, d) || 1; return [n / k, d / k]; }
  function cmp(a, b) { return a[0] * b[1] - b[0] * a[1]; }
  function add(a, b) { return fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]); }
  // Step 1 needs two wrong pizzas: one cut into as many slices as pups but not fairly (in eighths), one whose equal slices cannot go round.
  var UNEVEN = { 2: [[3, 5], [5, 3]], 3: [[2, 2, 4], [4, 2, 2], [2, 4, 2]], 4: [[1, 3, 2, 2], [3, 1, 2, 2], [2, 2, 1, 3], [2, 2, 3, 1]] };
  var OTHER = { 2: [3], 3: [2, 4], 4: [3] };
  var PLAN = { 6: ["k2", "k3", "k4"], 7: ["k4", "p1", "p23"], 8: ["p23", "half", "other"], 9: ["other|unit", "trap", "take|fromone"],
    10: ["trap|one|both", "less|lessx|lessm", "gap|gapx"], 11: ["both|improper|mixed|sum", "each|lots|many", "part|share"], 12: ["lessm|gapm|lots", "partx|share", "dec|pct|ratio"] };   // "a|b": one of these
  var POOL = { k2: [{ step: 1, k: 2 }], k3: [{ step: 1, k: 3 }], k4: [{ step: 1, k: 4 }],
    p1: [{ step: 2, k: 2, p: 1 }, { step: 2, k: 3, p: 1 }, { step: 2, k: 4, p: 1 }], p23: [{ step: 2, k: 3, p: 2 }, { step: 2, k: 4, p: 3 }],
    half: [], other: [], unit: [], trap: [], one: [], both: [], improper: [], mixed: [], sum: [],
    take: [], fromone: [], less: [], lessx: [], lessm: [], gap: [], gapx: [], gapm: [], each: [], lots: [], many: [], part: [], partx: [], share: [], dec: [], pct: [], ratio: [] };
  (function () {
    var proper = [], i, j, k;
    ROWS.forEach(function (d) { for (var n = 1; n < d; n++) if (gcd(n, d) === 1) proper.push([n, d]); });
    // 3: every amount on the shelf that another pizza can make too. The halves come first.
    ROWS.forEach(function (q) {
      for (var p = 1; p < q; p++) { var v = fr(p, q); if (ROWS.some(function (d) { return d !== q && d % v[1] === 0; })) POOL[v[1] === 2 ? "half" : "other"].push({ step: 3, sample: [[p, q]] }); }
    });
    for (i = 0; i < proper.length; i++) for (j = i + 1; j < proper.length; j++) {
      var a = proper[i], b = proper[j], s = add(a, b), lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]);
      // 5: unlike parts that stay under one pizza. "one": only one of them has to change. "both": a third kind of slice is needed.
      if (a[1] !== b[1] && cmp(s, [1, 1]) < 0 && (ROWS.indexOf(s[1]) >= 0 || s[1] === 12)) POOL[hi % lo ? "both" : "one"].push({ step: 5, sample: [a, b], rows: s[1] === 12 ? [2, 3, 4, 6, 12] : ROWS });
      if (a[1] !== b[1] && hi < 8 && cmp(s, [1, 1]) > 0 && [2, 3, 4, 6].indexOf(s[1]) >= 0) POOL.sum.push({ step: 6, sample: [a, b] });
      for (k = j + 1; k < proper.length; k++) {
        var o = [a, b, proper[k]], sorted = o.slice().sort(cmp), top = sorted[2];
        if (a[1] === b[1] || b[1] === o[2][1] || a[1] === o[2][1]) continue;
        // 4: unit fractions (more cuts, smaller slices), then sets where the biggest has neither the biggest top nor the biggest bottom number.
        if (o.every(function (f) { return f[0] === 1; })) POOL.unit.push({ step: 4, opts: o });
        else if (o.some(function (f) { return f[0] > top[0]; }) && o.some(function (f) { return f[1] > top[1]; }) && cmp(top, add(sorted[1], [1, 24])) >= 0) POOL.trap.push({ step: 4, opts: o });
      }
    }
    proper.forEach(function (f) { if (f[1] < 8 && f[0] * 2 > f[1]) POOL.sum.push({ step: 6, sample: [f, f] }); });   // 2/3 + 2/3 and the like
    [2, 3, 4, 6].forEach(function (q) { for (var p = q + 1; p < 2 * q; p++) if (gcd(p, q) === 1) { POOL.improper.push({ step: 6, label: [p, q] }); POOL.mixed.push({ step: 6, mixed: [1, p - q, q] }); } });
  })();
  /* Steps 7 to 12. a and b are the numbers of the order, k how many times or shares. "pair" keeps the same numbers from coming twice in one round. */
  (function () {
    var TWO = [2, 3, 4, 6], TWELVE = [2, 3, 4, 6, 12], small = [], all = [];
    ROWS.forEach(function (d) { for (var n = 1; n < d; n++) if (gcd(n, d) === 1) { all.push([n, d]); if (d < 8) small.push([n, d]); } });
    function put(kind, step, op, a, b, k, target, rows, wholes) { POOL[kind].push({ step: step, op: op, a: a, b: b, k: k, target: target, rows: rows, wholes: wholes || 1, pair: a.join("/") + " " + (b ? b.join("/") : k) }); }
    [4, 6, 8].forEach(function (d) {
      for (var a = 3; a < d; a++) for (var b = 1; b < a; b++) put("take", 7, "take", [a, d], [b, d], 0, fr(a - b, d), ROWS);
      for (b = 1; b < d; b++) put("fromone", 7, "take", [d, d], [b, d], 0, fr(d - b, d), ROWS);
    });
    all.forEach(function (a) {
      all.forEach(function (b) {   // 8 and 9: unlike slices. "x": neither pizza fits both parts, a third kind of slice is needed.
        var lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]), L = lo * hi / gcd(lo, hi), x = hi % lo ? "x" : "";
        if (a[1] === b[1] || cmp(a, b) <= 0 || L > 12) return;
        put("less" + x, 8, "take", a, b, 0, add(a, [-b[0], b[1]]), L === 12 ? TWELVE : ROWS); put("gap" + x, 9, "gap", a, b, 0, add(a, [-b[0], b[1]]), L === 12 ? TWELVE : ROWS);
      });
    });
    small.forEach(function (f) {
      small.forEach(function (b) {   // from a mixed number
        var a = [f[0] + f[1], f[1]], L = f[1] * b[1] / gcd(f[1], b[1]);
        if (f[1] === b[1] || L > 6) return;
        put("lessm", 8, "take", a, b, 0, add(a, [-b[0], b[1]]), TWO, 2); put("gapm", 9, "gap", a, b, 0, add(a, [-b[0], b[1]]), TWO, 2);
      });
      for (var k = 2; k < 6; k++) { var v = fr(f[0] * k, f[1]); if (v[0] > v[1] && v[0] < 2 * v[1] && v[1] > 1) put("lots", 10, "times", f, null, k, v, TWO, 2); }
      if (f[1] > 2) put("many", 10, "many", f, null, 2, fr(f[0] * 2, f[1]), TWO, 2);
    });
    all.forEach(function (f) {
      for (var k = 2; k < 5; k++) if (f[0] * k < f[1]) put("each", 10, "times", f, null, k, fr(f[0] * k, f[1]), ROWS);
      // 11: the slices that fit both cuts must lie on the shelf
      [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]].forEach(function (b) {
        var m = b[1] / gcd(f[0], b[1]), L = f[1] * m, rows = L === 12 ? TWELVE : ROWS; if (rows.indexOf(L) < 0) return;
        put(m > 1 ? "partx" : "part", 11, "part", f, b, 0, fr(f[0] * b[0], f[1] * b[1]), rows);
        if (b[0] === 1) put("share", 11, "share", f, null, b[1], fr(f[0], f[1] * b[1]), rows);
      });
    });
    [[1, 4], [3, 4], [1, 8], [3, 8], [5, 8], [7, 8], [5, 4], [3, 2], [7, 4]].forEach(function (f) {   // 12
      var two = f[0] > f[1]; put("dec", 12, "dec", f, null, 0, f, two ? TWO : ROWS, two ? 2 : 1); put("pct", 12, "pct", f, null, 0, f, two ? TWO : ROWS, two ? 2 : 1);
    });
    [[1, 2], [1, 3], [1, 5], [3, 5], [1, 7], [2, 4], [2, 6], [5, 7]].forEach(function (r) {   // the first number is the one asked for; the other way round is there too
      [r, [r[1], r[0]]].forEach(function (x) { var L = x[0] + x[1]; put("ratio", 12, "ratio", x, null, 0, fr(x[0], L), L === 12 ? TWELVE : ROWS); });
    });
  })();
  /* The amounts a child lays when one thought is missing: each has its own reason. */
  function near(p) {
    var a = p.a, b = p.b;
    return p.op === "take" ? [[a, "start"], [b, "gone"], [add(a, b), "added"]] : p.op === "gap" ? [[a, "bigger"], [b, "lesser"], [add(a, b), "added"]]
      : p.op === "times" ? [[a, "one"]] : p.op === "many" ? [[a, "onepie"]] : p.op === "part" ? [[a, "all"], [b, "ofone"]] : p.op === "share" ? [[a, "all"], [[1, p.k], "ofone"]]
      : p.op === "ratio" ? [[[a[1], a[0] + a[1]], "other"], [a, "against"]] : [];
  }
  function shuffle(a, rng) { for (var m = a.length - 1; m > 0; m--) { var s = Math.floor(rng() * (m + 1)), x = a[m]; a[m] = a[s]; a[s] = x; } return a; }
  function make(kind, rng, used) {
    var pick = function (a) { return a[Math.floor(rng() * a.length)]; }; kind = pick(kind.split("|")); var pool = POOL[kind];
    var fresh = pool.filter(function (b) { return !used || !used.some(function (u) { return u === b || b.pair && u.pair === b.pair; }); }), b = pick(fresh.length ? fresh : pool);
    if (used) used.push(b);
    var p = { step: b.step, kind: kind, wholes: b.wholes || (b.step === 6 ? 2 : 1) };
    p.rows = (b.rows || (b.step === 2 ? [2, 3, 4] : b.step === 6 ? [2, 3, 4, 6] : ROWS)).map(function (d) { return { d: d }; });
    if (b.step === 1) { p.k = p.p = b.k; p.target = [1, 1]; p.rows = shuffle([{ d: b.k }, { d: b.k, parts: pick(UNEVEN[b.k]) }, { d: pick(OTHER[b.k]) }], rng); }
    else if (b.op) { p.op = b.op; p.a = b.a; p.b = b.b; p.k = b.k; p.target = b.target; p.flip = rng() < .5; }   // flip: which of the two orders, or of ham and cheese, stands first
    else if (b.step === 2) { p.k = b.k; p.p = b.p; p.target = fr(b.p, b.k); }
    else if (b.sample) {
      p.sample = rng() < .5 ? b.sample.slice() : b.sample.slice().reverse();
      p.target = b.sample.length > 1 ? add(b.sample[0], b.sample[1]) : fr(b.sample[0][0], b.sample[0][1]);
      if (b.step === 3) p.rows.forEach(function (r) { if (r.d === b.sample[0][1]) r.out = 1; });   // that pizza is sold out
    }
    else if (b.opts) { p.opts = shuffle(b.opts.slice(), rng); p.target = b.opts.slice().sort(cmp)[2]; }
    else if (b.label) p.label = p.target = b.label;
    else { p.mixed = b.mixed; p.target = [b.mixed[2] + b.mixed[1], b.mixed[2]]; }
    return p;
  }
  function amount(row, n) { if (!row.parts) return fr(n, row.d); for (var s = 0, i = 0; i < n; i++) s += row.parts[i]; return fr(s, 8); }
  /* One reason at a time. "" = right. r: which pizza, n: slices taken from its left end. */
  function judge(p, r, n) {
    var row = p.rows[r], a = amount(row, n), c = cmp(a, p.target);
    if (p.step === 6 && c < 0 && cmp(a, [1, 1]) <= 0) return "whole";
    if (p.opts && c < 0 && p.opts.some(function (o) { return !cmp(o, a); })) return "smaller";
    if (c && p.op) { var slip = near(p).filter(function (x) { return !cmp(x[0], a); })[0]; if (slip) return slip[1]; }
    if (c) return c < 0 ? "short" : "over";
    return p.step > 1 ? "" : row.parts ? "sizes" : row.d !== p.k ? "stuck" : "";
  }
  function answers(p) {
    var out = [];
    p.rows.forEach(function (row, r) { if (!row.out) for (var n = 1; n <= row.d * p.wholes; n++) if (!judge(p, r, n)) out.push([r, n]); });
    return out;
  }
  function round(age, rng) { var used = []; return (PLAN[Math.max(6, Math.min(12, age | 0))] || PLAN[8]).map(function (kind) { return make(kind, rng, used); }); }
  window.ZPizzaRules = { make: make, judge: judge, answers: answers, round: round, amount: amount, plan: PLAN, pools: POOL };

  if (!window.HTMLDialogElement || !document.body) return;

  /* ---------- page ---------- */
  var ko = function () { return document.documentElement.lang === "ko"; }, t = function (en, kr, en10, kr10) { return ko() ? old && kr10 || kr : old && en10 || en; };   // the last two: the words from age 10 on, where the first ones are for a small child
  var read = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var old = false, plain = function (s) { return old ? s.replace(/([=:]\s[^\s가-힣a-z]+(\s\d+\/\d+)?)!$/, "$1").replace(/!/g, ".") : s; };   // from age 10 on: a calmer look (.older in bridge.css) and voice
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function load() {
    var s; try { s = JSON.parse(read(KEY)); } catch (e) {}
    if (!s || typeof s !== "object" || Array.isArray(s)) s = {};
    ["n", "r", "orders"].forEach(function (k) { if (!Number.isSafeInteger(s[k]) || s[k] < 0) s[k] = 0; });
    ["d", "pd"].forEach(function (k) {   // a restored "2026-01-02" is the same day
      var m = /^(\d{4})-0?(\d{1,2})-0?(\d{1,2})$/.exec(typeof s[k] === "string" ? s[k] : "");
      if (m) s[k] = m[1] + "-" + m[2] + "-" + m[3]; else delete s[k];
    });
    return s;
  }
  function keep(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function whole(n) { return Number.isSafeInteger(n) && n > 0 ? n : 0; }
  function tried(ok) {
    var s = load(), d = today();
    if (s.d !== d) {   // yesterday stays until the adventure and the care shelf have counted it. A clock set back a day goes on from that day's own counts.
      var back = s.pd === d, n = back ? whole(s.pn) : 0, r = back ? whole(s.pr) : 0;
      if (s.d) { s.pd = s.d; s.pn = s.n; s.pr = s.r; }
      s.d = d; s.n = n; s.r = r;
    }
    s.n++; if (ok) s.r++; keep(s);
  }
  var steps = function (s) { var d = Array.isArray(s.done) ? s.done : []; return d.filter(function (n, i) { return Number.isInteger(n) && n >= 1 && n <= 12 && d.indexOf(n) === i; }).sort(function (a, b) { return a - b; }); };   // the steps served at least once, for the math map
  function served(step) { var s = load(); s.orders++; s.done = steps({ done: steps(s).concat(step) }); keep(s); }

  var box = document.createElement("dialog");
  box.id = "pizzeria"; box.setAttribute("aria-labelledby", "pzTitle"); box.setAttribute("data-noko", "");
  box.innerHTML = '<header class="br-top"><button type="button" class="br-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2 id="pzTitle"></h2><span class="br-dots" role="img"></span></header>' +
    '<div class="pz-view"><canvas tabindex="0" role="application" aria-describedby="pzOrder"></canvas><p class="pz-hid" id="pzOrder"></p><input type="range" class="pz-sr" step="1" tabindex="-1" data-ax="r"><input type="range" class="pz-sr" step="1" tabindex="-1" data-ax="n"></div>' +
    '<div class="pz-desk"><img class="pz-pup" alt=""><p class="pz-say" role="status" aria-live="polite"></p><button type="button" class="pz-go"></button></div>';
  document.body.appendChild(box);
  var q = function (s) { return box.querySelector(s); }, cv = q("canvas"), c = cv.getContext("2d"), say = q(".pz-say"), who = q(".pz-pup"), go = q(".pz-go"), dots = q(".br-dots");
  var g = null, raf = 0, pics = {}, clips = {}, pies = {}, FILES = ["olive", "dough", "roni", "cheddar"];
  function pic(src) {
    if (!pics[src]) { pics[src] = new Image(); pics[src].onload = paint; pics[src].src = src; }
    return pics[src].complete && pics[src].naturalWidth ? pics[src] : null;
  }
  function sound(file, vol, rate) {
    if (read("zizzan:sound") === "0") return;
    try { var a = (clips[file] = clips[file] || new Audio("time-defenders/sfx/" + file + ".mp3")).cloneNode(); a.volume = vol || .5; a.playbackRate = rate || 1; a.play().catch(function () {}); } catch (e) {}
  }
  /* The words may hold fractions as {2/3} or {1 1/4}. They are written the way school writes them, one number over the other. */
  function tell(line, mood) {
    var s = plain(line()), row = document.createElement("span");
    g.line = line; who.src = g.pup[mood === "no" ? "hm" : mood === "yes" ? "happy" : "sit"];
    s.split(/((?:= )?(?:\d+ × )?\{[^}]+\}(?: [+−×÷] (?:\{[^}]+\}|\d+))*(?:(?:판|만큼)[^\s{]*)?)/).forEach(function (chunk, at) {   // a sum, with the "=" before it, never breaks in the middle
      if (!(at % 2)) { if (chunk) row.appendChild(document.createTextNode(chunk)); return; }
      var sum = row.appendChild(document.createElement("span")); sum.className = "pz-eq";
      chunk.split(/(\{[^}]+\})/).forEach(function (part) {
        var m = /^\{(?:(\d+) )?(\d+)\/(\d+)\}$/.exec(part);
        if (!m) { if (part) sum.appendChild(document.createTextNode(part)); return; }
        var f = sum.appendChild(document.createElement("span")), pile = document.createElement("span");
        f.className = "pz-fr"; f.setAttribute("role", "img");
        f.setAttribute("aria-label", (m[1] ? m[1] + t(" and ", "과 ") : "") + t(m[2] + " over " + m[3], m[3] + "분의 " + m[2]));
        if (m[1]) f.appendChild(document.createElement("b")).textContent = m[1];
        pile.appendChild(document.createElement("b")).textContent = m[2]; pile.appendChild(document.createElement("b")).textContent = m[3];
        f.appendChild(pile);
      });
    });
    say.textContent = ""; say.appendChild(row); say.setAttribute("data-line", s); say.className = "pz-say " + (mood || "");
  }
  function fx(f) { return "{" + f[0] + "/" + f[1] + "}"; }
  function mixed(f) { var w = Math.floor(f[0] / f[1]), r = f[0] - w * f[1]; return r ? "{" + w + " " + r + "/" + f[1] + "}" : String(w); }

  function val(f) { return f[0] < f[1] ? fx(f) : mixed(f); }
  function tenths(p) { return p.op === "pct" ? p.a[0] * 100 / p.a[1] + "%" : String(p.a[0] / p.a[1]); }   // quarters and eighths come out exact
  function names(p) { var h = [t("ham", "햄"), t("cheese", "치즈")]; return p.flip ? h.reverse() : h; }   // the one asked for, and the other
  function lcm(p) { return p.a[1] * p.b[1] / gcd(p.a[1], p.b[1]); }
  function alike(f, d) { return "{" + f[0] * d / f[1] + "/" + d + "}"; }
  /* An order of steps 7 to 12 as it stands on the slip: numbers, signs and fractions. */
  function slip(p) {
    var h = names(p), r = p.op === "ratio" && [h[0] + " " + p.a[0], h[1] + " " + p.a[1]];
    return p.op === "take" ? [p.a, "−", p.b] : p.op === "times" ? [p.a, "×", String(p.k)] : p.op === "many" ? [String(p.k), "×", p.a]
      : p.op === "part" ? ko() ? [p.a, "의", p.b] : [p.b, "of", p.a] : p.op === "share" ? [p.a, "÷", String(p.k)] : r ? [(p.flip ? r.reverse() : r).join(" : ")] : p.op === "gap" ? p.flip ? [p.b, "↔", p.a] : [p.a, "↔", p.b] : [tenths(p)];
  }
  function aloud(f) { return t(f[0] + " over " + f[1], f[1] + "분의 " + f[0]); }
  /* What the picture shows, for a screen reader: who ordered what, and how each pizza is cut. */
  function describe(p) {
    var two = p.wholes > 1, rows = p.rows.map(function (r, i) {
      var n = i + 1;
      return r.out ? t("pizza " + n + " is sold out", n + "번째 피자는 다 팔렸어요") : r.parts ? t("pizza " + n + " has " + r.d + " slices of different sizes", n + "번째 피자는 크기가 다른 " + r.d + "조각")
        : two ? t("row " + n + " has " + r.d + " equal slices in each pizza", n + "번째 줄은 한 판이 똑같은 " + r.d + "조각") : t("pizza " + n + " has " + r.d + " equal slices", n + "번째 피자는 똑같은 " + r.d + "조각");
    }).join(", ");
    var order = p.op ? t("The order: ", "주문: ") + slip(p).map(function (x) {
      return typeof x === "string" ? { "−": t("minus", "빼기"), "×": t("times", "곱하기"), "÷": t("divided by", "나누기"), "↔": t("compared with", "비교") }[x] || x
        : x[0] < x[1] ? aloud(x) : Math.floor(x[0] / x[1]) + (x[0] % x[1] ? t(" and ", "과 ") + aloud([x[0] % x[1], x[1]]) : "");
    }).join(" ") + "."
      : p.step === 1 ? t(p.k + " pups share one pizza.", "강아지 " + p.k + "마리가 피자 한 판을 나눠 먹어요.")
      : p.step === 2 ? t("A table for " + p.k + ", but only " + p.p + " came. Each place holds one of " + p.k + " equal slices.", p.k + "자리 식탁에 " + p.p + "마리만 왔어요. 한 자리에는 똑같이 " + p.k + "조각 낸 피자 한 조각이 들어가요.")
      : p.step === 3 ? t("The order shows " + p.sample[0][0] + " of " + p.sample[0][1] + " equal slices.", "주문은 똑같은 " + p.sample[0][1] + "조각 중 " + p.sample[0][0] + "조각이에요.")
      : p.opts ? t("Three amounts: ", "세 가지 양: ") + p.opts.map(aloud).join(", ") + "."
      : p.sample ? t("The order: ", "주문: ") + aloud(p.sample[0]) + t(" plus ", " 더하기 ") + aloud(p.sample[1]) + "."
      : t("The order: ", "주문: ") + (p.mixed ? p.mixed[0] + t(" and ", "과 ") + aloud([p.mixed[1], p.mixed[2]]) : aloud(p.label)) + ".";
    return order + " " + t(two ? "Two pizzas in each row: " : "On the shelf: ", two ? "줄마다 피자가 두 판: " : "진열대: ") + rows + ".";
  }
  function wish(p) {
    if (p.step === 1) return t("Share it fairly!", "똑같이 나눠 줘!");
    if (p.step === 2) return t(p.p > 1 ? "Fill the " + p.p + " pups' places!" : "Fill the 1 pup's place!", "강아지 " + p.p + "마리 자리만 꽉 채워 줘!");
    if (p.step === 3) return t("Same amount, other slices!", "똑같은 만큼, 다른 조각으로!", "Lay the same amount in other slices.", "같은 양을 다른 조각으로 담아 줘.");
    if (p.step === 7) return t("Some was eaten. Lay what is left!", "먹고 남은 만큼 담아 줘!");
    if (p.step === 8) return t("Take that much away. Lay what is left!", "그만큼 덜어 내고, 남은 양을 담아 줘!");
    if (p.step === 9) return t("How much more is the bigger order? Lay only the difference!", "많은 쪽이 얼마나 더 많을까? 그 차이만 담아 줘!");
    if (p.kind === "each") return t(p.k + " pups, " + fx(p.a) + " of a pizza each. How much in all?", "강아지 " + p.k + "마리, 한 마리에 " + fx(p.a) + "판씩. 모두 얼마일까?");
    if (p.op === "times") return t(p.k + " orders of " + fx(p.a) + ". How much in all?", fx(p.a) + "판씩 주문이 " + p.k + "개. 모두 얼마일까?");
    if (p.op === "many") return t("Lay " + fx(p.a) + " of 2 pizzas!", "피자 2판의 " + fx(p.a) + "만큼 담아 줘!");
    if (p.op === "part") return t("There is " + fx(p.a) + " of a pizza. Lay " + fx(p.b) + " of that!", fx(p.a) + "판이 있어. 그중 " + fx(p.b) + "만큼만 담아 줘!");
    if (p.op === "share") return t(p.k + " pups share " + fx(p.a) + " of a pizza. Lay one share!", fx(p.a) + "판을 " + p.k + "마리가 똑같이 나눠. 한 마리 몫만 담아 줘!");
    if (p.op === "dec") return t(tenths(p) + " of a pizza, please!", "피자 " + tenths(p) + "판만큼 담아 줘!");
    if (p.op === "pct") return t(tenths(p) + " of one pizza, please!", "피자 한 판의 " + tenths(p) + "\u2060만큼 담아 줘!");
    if (p.op === "ratio") return t("One pizza, ham and cheese in this ratio. Lay the " + names(p)[0] + " part!", "한 판을 햄과 치즈가 이 비로 나눠. " + names(p)[0] + "\u00a0자리만큼 담아 줘!");
    if (p.step === 4) return t("Put the biggest one on the plate!", "가장 큰 걸 골라, 그만큼 접시에 담아 줘!");
    if (p.sample) return fx(p.sample[0]) + " + " + fx(p.sample[1]) + (p.step === 6 ? t(". More than one pizza!", ". 한\u00a0판이\u00a0넘어!") : t(" in one kind of slice!", ", 한\u00a0가지\u00a0조각으로!"));
    return t("This much! More than one pizza.", "이만큼 줘! 한\u00a0판이\u00a0넘어.", "Lay this much. It is more than one pizza.", "이만큼 담아 줘. 한\u00a0판이\u00a0넘어.");
  }
  /* The second miss at steps 7 to 12: the way there, without the last line. */
  function tip(p) {
    var a = p.a, b = p.b, L, m, i, sum = [];
    if (p.step === 7) return a[0] === a[1] ? t("One pizza is " + fx(a) + ". Take " + b[0] + (b[0] > 1 ? " slices" : " slice") + " away!", "한 판 = " + fx(a) + ". 거기서 " + b[0] + "조각을 빼!")
      : t(fx(a) + " is " + a[0] + " slices. Take " + b[0] + " away!", fx(a) + "판은 " + a[0] + "조각. 거기서 " + b[0] + "조각을 빼!");
    if (b && p.op !== "part") { L = lcm(p); return t("Same slices first: ", "먼저 같은 조각으로! ") + (p.op === "take" ? val(a) + " − " + val(b) + " = " + alike(a, L) + " − " + alike(b, L) : [a, b].filter(function (f) { return f[1] !== L || f[0] > f[1]; }).map(function (f) { return val(f) + " = " + alike(f, L); }).join(", ")); }
    if (p.step === 10) { for (i = 0; i < p.k; i++) sum.push(fx(a)); return (p.op === "many" ? t("Take it from each pizza: ", "한 판마다 덜어 봐! ") : t("Join them: ", "이어 붙여 봐! ")) + sum.join(" + "); }
    if (p.step === 11) {
      if (!b) b = [1, p.k]; m = b[1] / gcd(a[0], b[1]); L = a[0] * m;
      return (m > 1 ? fx(a) + " = " + alike(a, a[1] * m) + t(". Split those " + L + " slices into ", ". 그 " + L + "조각을 ") : t(fx(a) + " is " + L + " slices. Split them into ", fx(a) + "판은 " + L + "조각. "))
        + t(b[1] + " equal groups and take " + b[0] + "!", b[1] + "묶음으로 똑같이 나눠 " + b[0] + "묶음만!");
    }
    if (p.op === "ratio") return t(a[0] + " + " + a[1] + " = " + (a[0] + a[1]) + " equal parts in all. The " + names(p)[0] + " takes " + a[0] + "!", "모두 " + a[0] + " + " + a[1] + " = " + (a[0] + a[1]) + "칸. " + names(p)[0] + "은 그중 " + a[0] + "칸!").replace("치즈은", "치즈는");
    L = a[0] * 100 / a[1]; i = L % 1 ? 1000 : 100;
    return tenths(p) + " = {" + L * i / 100 + "/" + i + "}" + t(". Now make it simpler!", ". 이제 약분해 봐!");
  }
  function why(p, k, row, tries) {
    if (p.op && tries > 1) return tip(p);
    if (k === "start") return t("That is what was there at first. Take " + val(p.b) + " away!", "그건 처음에 있던 양이야. 거기서 " + val(p.b) + "판을 빼야 해!");
    if (k === "gone") return t("That is the part that goes away. Lay what is left!", "그건 덜어 낸 양이야. 남은 쪽을 담아 줘!");
    if (k === "added") return p.op === "gap" ? t("You put them together. Find the difference!", "둘을 더했어! 둘의 차이를 찾아봐.") : t("You put them together. This one takes away!", "둘을 더했어! 이번에는 빼는 거야.");
    if (k === "bigger") return t("That is the whole bigger order. Lay only the difference!", "그건 많은 쪽 전부야. 더 많은 만큼만 담아 줘!");
    if (k === "lesser") return t("That is the smaller order. How far is it to the bigger one?", "그건 적은 쪽이야. 많은 쪽까지 얼마나 더 필요할까?");
    if (k === "one") return t("That is only one of them. There are " + p.k + "!", "그건 한 몫뿐이야. 모두 " + p.k + "몫이 필요해!");
    if (k === "onepie") return t("That comes from one pizza. There are 2!", "그건 한 판에서 덜어 낸 양이야. 피자는 2판이야!");
    if (k === "all") return t("That is all of it. Only a part goes on the plate!", "그건 있는 걸 다 담은 거야. 그중 일부만 담아 줘!");
    if (k === "ofone") return t("That is a part of a whole pizza. Only " + fx(p.a) + " is here!", "그건 한 판을 통째로 나눈 양이야. 여기는 " + fx(p.a) + "판뿐이야!");
    if (k === "other") return t("That is the " + names(p)[1] + " part. Lay the " + names(p)[0] + " part!", "그건 " + names(p)[1] + " 자리야. " + names(p)[0] + " 자리를 담아 줘!");
    if (k === "against") return t("That compares " + names(p).join(" with ") + ". How many parts in all?", "그건 햄과 치즈끼리만 비교한 거야. 모두 몇 칸일까?");
    if (k === "whole") return row.d % p.target[1] ? t("One pizza is not enough! Go past one with other slices.", "한 판으로는 모자라! 다른 조각으로 한 판을 넘겨 봐.")   // these slices can never make the order
      : t("One pizza is not enough! Take more from the second.", "한 판으로는 모자라! 둘째 판에서 더 가져와.");
    if (k === "smaller") return p.kind === "unit" ? t("That is a smaller one. More cuts make smaller slices!", "그건 작은 쪽이야. 많이 자를수록 한 조각은 작아져!") : t("That is a smaller one. Look for a longer one!", "그건 작은 쪽이야. 더 긴 쪽을 찾아봐!");
    if (k === "sizes") return t("Same count, but the sizes differ!", "조각 수는 같은데 크기가 달라!");
    if (k === "stuck") return t("The slices do not fit the pups' places!", "조각이 강아지들 사이에 걸렸어!", "", "조각이 강아지 자리에 딱 맞지 않아.");
    if (k === "short") return t("Not enough! The plate has an empty spot.", "모자라! 접시에 빈자리가 있어.");
    return t("Too much! More than the order.", "남았어! 주문보다 많아.");
  }
  function cheer(p, row, n) {
    var d = row.d, mine = "{" + n + "/" + d + "}", s = p.sample;
    if (p.op) {
      var same = p.b && d % p.a[1] === 0 && d % p.b[1] === 0 && (p.a[1] !== d || p.b[1] !== d) ? " = " + alike(p.a, d) + " − " + alike(p.b, d) : "";
      // other slices than the sum itself gives: the simplest name goes with them, so that 1/2 − 1/4 = 2/8 can be followed
      var end = fr(n, d)[1] < d && !same && d !== p.a[1] ? " = " + val(fr(n, d)) : n > d && n % d ? " = " + mixed([n, d]) : "";
      if (p.op === "take") return val(p.a) + " − " + val(p.b) + same + " = " + mine + end;
      if (p.op === "gap") return val(p.a) + " − " + val(p.b) + same + " = " + mine + end + t(" more!", " 더 많아!");
      if (p.step === 10) return (p.op === "many" ? p.k + " × " + fx(p.a) : fx(p.a) + " × " + p.k) + " = " + mine + end;
      if (p.op === "part") return fx(p.a) + " × " + fx(p.b) + " = " + mine + end;
      if (p.op === "share") return fx(p.a) + " ÷ " + p.k + " = " + mine + end;
      if (p.op === "ratio") return t(p.a[0] + " of " + (p.a[0] + p.a[1]) + " parts are " + names(p)[0] + ": ", (p.a[0] + p.a[1]) + "칸 중 " + names(p)[0] + " " + p.a[0] + "칸: ") + mine + end;
      return tenths(p) + " = " + mine + end;
    }
    if (p.step === 1) return t("A fair share! Every slice is the same size.", "똑같이 나눴어! 모두 같은 크기야.");
    if (p.step === 2) return t(n + " of " + d + " equal slices: " + mine + "!", d + "조각 중 " + n + "조각, " + mine + "!");
    if (p.step === 3) return fx(s[0]) + " = " + mine + t(". The same amount!", ". 같은 만큼이야!");
    if (p.step === 4) return t(fx(p.target) + " is the biggest!", "가장 큰 쪽은 " + fx(p.target) + "!");
    if (s) {   // both parts in the child's own slices, when those slices can make them
      var recut = d % s[0][1] === 0 && d % s[1][1] === 0 && (s[0][1] !== d || s[1][1] !== d);
      return fx(s[0]) + " + " + fx(s[1]) + (recut ? " = {" + s[0][0] * d / s[0][1] + "/" + d + "} + {" + s[1][0] * d / s[1][1] + "/" + d + "}" : "") + " = " + mine + (p.step === 6 ? " = " + mixed([n, d]) : "");
    }
    return p.label ? fx(p.label) + " = " + mixed(p.label) + t(". One pizza and a bit more!", ". 한 판하고 조금 더!", ". That is more than one pizza.", ". 한 판이 넘는 양이야.") : mixed(p.target) + " = " + mine + t(". One pizza and more!", ". 한 판하고 더!", ". That is more than one pizza.", ". 한 판이 넘는 양이야.");
  }

  /* ---------- a round of three orders ---------- */
  function start(kinds) {
    var me = window.ZBridge.pup(), table = [me], used = [];
    for (var i = 1; i < 4; i++) { var id = (me.id + i) % 4, f = "village/mypup/" + FILES[id] + "_baby"; table.push({ id: id, sit: f + ".webp", happy: f + "_happy.webp" }); }
    g = { i: 0, list: kinds ? kinds.map(function (k) { return make(k, Math.random, used); }) : round(parseInt(read("zizzan:age"), 10) || 8, Math.random), pup: me, table: table };
    next();
  }
  function next() {
    var p = g.list[g.i];
    g.p = p; g.r = -1; g.n = 0; g.touched = false; g.tries = 0; g.busy = false; g.shown = null; g.anim = null; g.won = false; g.end = false;
    drop(); who.src = g.pup.sit; words(); tell(function () { return wish(p); }); draw();
  }
  function words() {
    var rows = g.p.rows, row = rows[g.r];
    q("h2").textContent = t("Pizza shop", "피자 가게"); q(".br-x").setAttribute("aria-label", t("Back", "뒤로"));
    go.textContent = g.end ? t("Done", "다 했어요") : g.won ? t("Next order", "다음 주문") : t("Dig in!", "먹어!", "Check", "확인");
    dots.innerHTML = g.list.map(function (_, i) { return '<i class="' + (i < g.i || i === g.i && g.won ? "on" : i === g.i ? "now" : "") + '"></i>'; }).join("");
    dots.setAttribute("aria-label", t("Order " + (g.i + 1) + " of " + N, N + "개 중 " + (g.i + 1) + "번째 주문"));
    box.querySelectorAll(".pz-sr").forEach(function (s) {
      var which = s.dataset.ax === "r";
      s.min = which ? 1 : 0; s.max = which ? rows.length : row ? row.d * g.p.wholes : 0; s.value = which ? Math.max(1, g.r + 1) : g.n;
      s.setAttribute("aria-label", which ? t("Which pizza", "몇 번째 피자") : t("How many slices", "조각 수"));
    });
    q("#pzOrder").textContent = describe(g.p);
    cv.setAttribute("aria-label", row ? t("Pizza " + (g.r + 1) + ", cut into " + row.d + " slices: " + g.n + " taken. The arrow keys change it.", (g.r + 1) + "번째 피자(" + row.d + "조각)에서 " + g.n + "조각 골랐어요. 화살표 키로 바꿔요.")
      : t("Pizza shelf. Up and down choose a pizza, left and right take slices.", "피자 진열대. 위아래로 피자를 고르고 좌우로 조각을 골라요."));
  }
  function draw() { go.disabled = g.busy || !g.won && (g.r < 0 || g.n < 1 || !!g.shown); words(); paint(); }
  function pick(r, n) {
    if (!g || g.busy || g.won) return;
    var p = g.p, row = p.rows[r]; if (!row || row.out) return;
    n = Math.max(0, Math.min(row.d * p.wholes, n));
    var moved = r !== g.r || n !== g.n;
    if (g.touched && !moved) return;
    if (moved && g.shown) { g.shown = null; tell(function () { return wish(p); }); }   // the slices go back to the shelf
    if (moved) sound("tap1", .25, .85 + n * .05);
    g.touched = true; g.r = r; g.n = n; draw();
  }
  /* Dig in: the slices fly up to the plate one by one. What sticks out or stays empty there is the check. */
  function check() {
    var p = g.p, r0 = g.r, n0 = g.n, row = p.rows[r0], k = judge(p, r0, n0), mine = g, gap = Math.min(170, 1100 / n0), ms = calm.matches ? 0 : Math.round(300 + (n0 - 1) * gap + 260 + 160), beat = -1;
    drop();
    if (!g.tries) { tried(!k); window.ZBridge.mark("pizzeria", p.step, !k); }
    if (!k) served(p.step);   // saved now: closing while the slices still fly must not lose an order that was right
    g.busy = true; g.shown = { k: k, r: r0, n: n0, ms: ms, gap: gap }; draw(); say.className = "pz-say";
    play("lay", ms, function (u) {
      var landed = Math.min(n0, Math.floor((u * ms - 300 - 200) / gap) + 1); if (landed !== beat && landed > 0) sound("tap1", .22, 1 + landed * .04); beat = landed;
    }, function () {
      if (g !== mine) return;
      if (k) { var tries = ++g.tries; tell(function () { return why(p, k, row, tries); }, "no"); sound("no1", .25); g.busy = false; g.anim = null; draw(); if (g.keys) cv.focus({ preventScroll: true }); return; }
      g.won = true; who.src = g.pup.happy; g.end = g.i === N - 1; tell(function () { return cheer(p, row, n0); }, "yes"); sound("win1", .5);
      try { window.PupSounds && window.PupSounds.bark(g.pup.id, { volume: .5 }); } catch (e) {}
      play("win", calm.matches ? 400 : 1500, null, function () { g.busy = false; g.anim = null; draw(); if (g.keys) go.focus({ preventScroll: true }); });
    });
  }
  function play(kind, ms, tick, end) {
    cancelAnimationFrame(raf); var from = performance.now(), mine = g, still = calm.matches; g.anim = { kind: kind, t: ms && !still ? 0 : 1 };
    (function frame() {
      if (g !== mine || !box.open) return;
      var u = ms ? Math.min(1, (performance.now() - from) / ms) : 1; g.anim.t = still ? 1 : u; if (tick) tick(u); paint();
      if (u < 1) raf = requestAnimationFrame(frame); else end();
    })();
  }

  /* ---------- drawing ---------- */
  function place(W, H) {
    var p = g.p, R = p.rows.length, whole = Math.min(W - 56, 760), h = Math.min(104, Math.round(whole / 4.6)), s;
    var size = function (h, tight) {   // the pups get a tall seat, a written order a little less, real slices just their own height
      var hs = p.op ? Math.max(tight ? 34 : 62, Math.round(h * 1.6)) : p.step < 3 ? Math.max(tight ? 34 : 56, Math.round(h * 1.55)) : p.sample ? h + (tight ? 6 : 12) : Math.max(tight ? 30 : 46, Math.round(h * 1.22)), pad = tight ? [4, 6, 12, 5] : [8, 12, 24, 10], gap = tight ? 3 : 8;
      return { h: h, hs: hs, pad: pad, gap: gap, need: pad[0] + hs + pad[1] + h + pad[2] + R * h + (R - 1) * gap + pad[3] };
    };
    for (s = size(h, 0); s.need > H && h > 20; s = size(--h, 0));
    if (s.need > H) for (s = size(h, 1); s.need > H && h > 8; s = size(--h, 1));   // a very low screen: closer together rather than cut off
    var top = s.pad[0] + Math.max(0, Math.round((H - s.need) * .42));
    return { X: Math.round((W - whole) / 2), whole: whole, unit: whole / p.wholes, h: s.h, hs: s.hs, stripY: top, trayY: top + s.hs + s.pad[1], shelfY: top + s.hs + s.pad[1] + s.h + s.pad[2], step: s.h + s.gap };
  }
  function bounds(row, wholes) {   // where each slice starts and ends, in pizzas from the left end
    var out = [], w, j, at;
    for (w = 0; w < wholes; w++) for (j = 0, at = 0; j < row.d; j++) {
      if (row.parts) { out.push([w + at / 8, w + (at + row.parts[j]) / 8]); at += row.parts[j]; } else out.push([w + j / row.d, w + (j + 1) / row.d]);
    }
    return out;
  }
  function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, Math.max(0, w), Math.max(0, h), r); }
  /* One whole long pizza, baked once for each size. Every slice is a part of this picture, so equal slices show equal pizza. */
  function pie(w, h) {
    var D = Math.min(2, devicePixelRatio || 1), tile = pic("pizza/topping.webp"), key = Math.round(w * D) + "x" + Math.round(h * D);
    if (pies[key] && pies[key].baked === !!tile) return pies[key];
    if (Object.keys(pies).length > 8) pies = {};
    var el = document.createElement("canvas"), x = el.getContext("2d"), cr = h * .15, r = h * .3, ih = h - 2 * cr;
    el.width = Math.max(1, Math.round(w * D)); el.height = Math.max(1, Math.round(h * D)); x.scale(D, D);
    var crust = x.createLinearGradient(0, 0, 0, h); crust.addColorStop(0, "#f9d283"); crust.addColorStop(.5, "#eaa94b"); crust.addColorStop(1, "#c27a28");
    x.fillStyle = crust; x.beginPath(); x.roundRect(0, 0, w, h, r); x.fill();
    x.save(); x.beginPath(); x.roundRect(cr, cr, w - 2 * cr, ih, r * .55); x.clip();
    x.fillStyle = "#f6c653";
    if (tile) try {   // the tile is two rows high, so one full row of pepperoni runs along the middle
      var pat = x.createPattern(tile, "repeat"); pat.setTransform(new DOMMatrix().translateSelf(cr, cr - ih / 2).scaleSelf(2 * ih / tile.naturalHeight)); x.fillStyle = pat;
    } catch (e) {}
    x.fillRect(0, 0, w, h);
    x.strokeStyle = "rgba(122,52,6,.5)"; x.lineWidth = Math.max(2, h * .07); x.beginPath(); x.roundRect(cr, cr, w - 2 * cr, ih, r * .55); x.stroke();
    x.restore();
    x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = Math.max(1.5, h * .045); x.lineCap = "round"; x.beginPath(); x.moveTo(r, cr * .5); x.lineTo(w - r, cr * .5); x.stroke();
    x.strokeStyle = "#9a5a17"; x.lineWidth = 1; x.beginPath(); x.roundRect(.5, .5, w - 1, h - 1, r); x.stroke();
    el.baked = !!tile; pies[key] = el; return el;
  }
  function piece(pz, x, y, w, h, from, len) { c.drawImage(pz, from * pz.width, 0, len * pz.width, pz.height, x + 1.5, y, Math.max(1, w - 3), h); }
  function num(s, x, y, size, fill, line) {
    c.font = "700 " + size + "px Fredoka,Pretendard,system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = Math.max(3, size * .22);
    c.strokeStyle = line; c.strokeText(s, x, y); c.fillStyle = fill; c.fillText(s, x, y);
  }
  function frac(x, y, f, size, col, whole) {   // a fraction the way school writes it, centred on x, y
    var font = function (s) { c.font = "700 " + s + "px Fredoka,Pretendard,system-ui,sans-serif"; }, lead = 0;
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = col; font(size);
    var w = Math.max(c.measureText(String(f[0])).width, c.measureText(String(f[1])).width) + size * .4;
    if (whole) { font(size * 1.55); lead = c.measureText(String(whole)).width + size * .25; c.fillText(String(whole), x - w / 2, y + size * .06); font(size); }
    var mid = x + lead / 2;
    c.fillText(String(f[0]), mid, y - size * .58); c.fillText(String(f[1]), mid, y + size * .64); c.fillRect(mid - w / 2, y - Math.max(1, size * .06), w, Math.max(2, size * .12));
  }
  function font(s) { c.font = "700 " + s + "px Fredoka,Pretendard,system-ui,sans-serif"; }
  function room(x, size) {   // how wide a number, a sign or a fraction will be
    if (typeof x === "string") { font(size * 1.45); return c.measureText(x).width; }
    var r = x[0] % x[1], w = Math.floor(x[0] / x[1]), out = 0; font(size * 1.55); if (w) out = c.measureText(String(w)).width;
    if (r) { font(size); out += Math.max(c.measureText(String(r)).width, c.measureText(String(x[1])).width) + size * (w ? .65 : .4); } return out;
  }
  function written(list, x, y, size, most) {   // an order in numbers, centred on x, y
    var gap = size * .5, len = function () { return list.reduce(function (n, one) { return n + room(one, size); }, gap * (list.length - 1)); };
    while (size > 9 && len() > most) { size--; gap = size * .5; }
    var at = x - len() / 2;
    list.forEach(function (one) {
      var w = room(one, size), r = typeof one !== "string" && one[0] % one[1];
      if (r) frac(at + w / 2, y, [r, one[1]], size, "#143d38", Math.floor(one[0] / one[1]));
      else { c.fillStyle = "#143d38"; c.textAlign = "center"; c.textBaseline = "middle"; font(size * (typeof one === "string" ? 1.45 : 1.55)); c.fillText(typeof one === "string" ? one : String(one[0] / one[1]), at + w / 2, y + size * .06); }
      at += w + gap;
    });
  }
  /* The order of steps 7 to 12 as a picture under its numbers, drawn to the size of the pizzas below. It comes with a miss, and with the right answer. */
  function sketch(p, X, U, y, h) {
    var a = p.a, b = p.b, i, d;
    function bar(from, to, cut, fill, y0, h0, gone) {   // one length, cut into slices of 1/cut
      var x = X + from * U, w = (to - from) * U, j; c.save(); rr(x + .5, y0, w - 1, h0, 4); c.fillStyle = fill; c.fill(); c.clip();
      if (gone) { c.strokeStyle = "#b9a27a"; c.lineWidth = 1.5; for (j = x - h0; j < x + w; j += 7) { c.beginPath(); c.moveTo(j, y0 + h0); c.lineTo(j + h0, y0); c.stroke(); } }
      c.strokeStyle = "#7a3c08aa"; c.lineWidth = 1.2; for (j = 1; j < (to - from) * cut - .01; j++) { c.beginPath(); c.moveTo(x + j / cut * U, y0); c.lineTo(x + j / cut * U, y0 + h0); c.stroke(); }
      c.restore(); c.strokeStyle = gone ? "#a98d5e" : "#7a3c08"; c.lineWidth = 1.5; if (gone) c.setLineDash([4, 3]); rr(x + .5, y0, w - 1, h0, 4); c.stroke(); c.setLineDash([]);
    }
    var A = a[0] / a[1], B = b ? b[0] / b[1] : 0, full = "#f5b843", pale = "#fbe3ae";
    if (p.op === "take") { d = lcm(p); bar(0, A - B, d, full, y, h); bar(A - B, A, d, "#f4ead2", y, h, 1); }
    else if (p.op === "gap") { d = lcm(p); var half = (h - 3) / 2; bar(0, B, d, pale, y, half); bar(B, A, d, "#ff9d3c", y, half); bar(0, B, d, pale, y + half + 3, half); }
    else if (p.op === "times") for (i = 0; i < p.k; i++) bar(i * A, (i + 1) * A, a[1], i % 2 ? "#ffd98a" : full, y, h);
    else if (p.op === "many") for (i = 0; i < p.k; i++) { bar(i, i + A, a[1], full, y, h); bar(i + A, i + 1, a[1], "#f4ead2", y, h, 1); }
    else if (p.step === 11) {   // what is there, in equal groups; the groups asked for are darker
      if (!b) b = [1, p.k]; d = a[1] * b[1] / gcd(a[0], b[1]);
      for (i = 0; i < b[1]; i++) bar(i * A / b[1], (i + 1) * A / b[1], d, i < b[0] ? full : pale, y, h);
    } else if (p.op === "ratio") {
      d = a[0] + a[1]; var ham = "#f4a3a0", cheese = "#ffd95e"; bar(0, a[0] / d, d, p.flip ? cheese : ham, y, h); bar(a[0] / d, 1, d, p.flip ? ham : cheese, y, h);
      names(p).forEach(function (s, n) { var mid = n ? (a[0] / d + 1) / 2 : a[0] / d / 2, wide = (n ? a[1] : a[0]) / d * U; font(Math.min(13, h * .7)); c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 3; c.lineJoin = "round"; if (c.measureText(s).width + 4 > wide) return; c.strokeStyle = "#fffbea"; c.strokeText(s, X + mid * U, y + h / 2 + .5); c.fillStyle = "#4a2a08"; c.fillText(s, X + mid * U, y + h / 2 + .5); });
    } else {   // a scale of ten steps for each pizza
      var low = Math.max(6, h - 11); bar(0, A, 10, full, y, low); bar(A, p.wholes, 1, "#fffdf7", y, low);
      for (i = 0; i <= p.wholes * 10; i++) { c.fillStyle = "#7a3c08"; c.fillRect(X + i / 10 * U - (i % 5 ? .5 : 1), y + (i % 5 ? low * .5 : 0), i % 5 ? 1 : 2, i % 5 ? low * .5 : low + 1); }
      font(10); c.textBaseline = "top"; c.fillStyle = "#4a2a08";
      for (i = 0; i <= p.wholes * 2; i++) { c.textAlign = i ? i === p.wholes * 2 ? "right" : "center" : "left"; c.fillText(p.op === "pct" ? i * 50 + "%" : String(i / 2), X + i / 2 * U, y + low + 2); }
    }
  }
  function heart(x, y, k, al) {
    c.save(); c.globalAlpha = al; c.translate(x, y); c.scale(k / 10, k / 10); c.fillStyle = "#ff5d7d"; c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 9);
    c.bezierCurveTo(-16, -3, -9, -14, 0, -6); c.bezierCurveTo(9, -14, 16, -3, 0, 9); c.stroke(); c.fill(); c.restore();
  }
  function paint() {
    if (!g || !g.p || !box.open) return;
    var W = cv.clientWidth, H = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
    if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    c.setTransform(D, 0, 0, D, 0, 0);
    var p = g.p, L = place(W, H), X = L.X, U = L.unit, h = L.h, hs = L.hs, all = L.whole, sy = L.stripY, ty = L.trayY, sh = g.shown, an = g.anim || { kind: "", t: 1 }, i;
    var pz = pie(U, h), wood = pic("pizza/wood.webp"), lift = Math.max(4, h * .12), first = -1, demo = null, tv = p.target[0] / p.target[1];
    p.rows.forEach(function (row, r) { if (first < 0 && !row.out) first = r; });

    // the counter, and a cloth where the order waits
    c.fillStyle = "#e7a95a";
    if (wood) try { var grain = c.createPattern(wood, "repeat"); grain.setTransform(new DOMMatrix().scaleSelf(280 / wood.naturalWidth)); c.fillStyle = grain; } catch (e) {}
    c.fillRect(0, 0, W, H);
    var edge = ty + h + 15, sq = 20;
    c.fillStyle = "#fff8ec"; c.fillRect(0, 0, W, edge); c.fillStyle = "rgba(224,62,50,.16)";
    for (i = 0; i * sq < W; i += 2) c.fillRect(i * sq, 0, sq, edge);
    for (i = 0; i * sq < edge; i += 2) c.fillRect(0, i * sq, W, Math.min(sq, edge - i * sq));
    c.fillStyle = "rgba(84,40,8,.3)"; c.fillRect(0, edge, W, 3);

    // who ordered, and what
    if (p.step < 3) {
      var paw = pic("village/paw.webp");
      for (i = 0; i < p.k; i++) {
        var cx = X + (i + .5) / p.k * all, P = g.table[i];
        if (i >= p.p) { if (paw) { c.globalAlpha = .3; c.drawImage(paw, cx - hs * .26, sy + hs * .34, hs * .52, hs * .52 * paw.naturalHeight / paw.naturalWidth); c.globalAlpha = 1; } continue; }   // this pup did not come
        var m = pic(g.won ? P.happy : P.sit) || pic(P.sit); if (!m) continue;
        var ph = hs * 1.06, pw = ph * m.naturalWidth / m.naturalHeight, most = all / p.k - 2; if (pw > most) { ph *= most / pw; pw = most; }
        c.drawImage(m, cx - pw / 2, sy + hs - ph + 6 - (an.kind === "win" ? Math.abs(Math.sin(an.t * 13 + i)) * 7 * (1 - an.t) : 0), pw, ph);
      }
    } else {
      c.fillStyle = "#0000001f"; rr(X - 8, sy + 2, all + 16, hs, 10); c.fill();
      c.fillStyle = "#fff1c4"; rr(X - 9, sy, all + 18, hs, 10); c.fill(); c.strokeStyle = "#e0b659"; c.lineWidth = 1.5; c.stroke();
      c.setLineDash([4, 4]); c.strokeStyle = "#e7c57a"; rr(X - 5, sy + 4, all + 10, hs - 8, 7); c.stroke(); c.setLineDash([]);   // a yellow order slip; the plate under it stays white
      c.fillStyle = "#e2483d"; c.beginPath(); c.arc(X - 1, sy + 6, 4.5, 0, 7); c.fill(); c.fillStyle = "#ffffffb5"; c.beginPath(); c.arc(X - 2.3, sy + 4.6, 1.5, 0, 7); c.fill();
      var cy = sy + hs / 2, size = Math.min(22, hs * .3), at = 0;
      if (p.op) {
        var told = (g.tries || g.won) && hs > 52, mark = told ? Math.max(12, Math.min(24, hs * .3)) : 0, mid = told ? sy + (hs - mark) / 2 - 1 : cy, big = Math.min(told ? 20 : 28, (told ? hs - mark - 12 : hs - 8) / 2.5);   // a very low screen has no room for the picture
        if (p.op === "gap" || p.kind === "each") {   // who ordered what
          var list = p.op === "gap" ? p.flip ? [p.b, p.a] : [p.a, p.b] : Array(p.k).fill(p.a), wide1 = all / list.length;
          list.forEach(function (f, n) {
            var who1 = g.table[n], m = pic(who1.sit), ih = Math.min((told ? hs - mark : hs) - 8, wide1 * .5), iw = m ? Math.min(wide1 * .46, ih * m.naturalWidth / m.naturalHeight) : 0, fw = room(f, big), x0 = X + (n + .5) * wide1 - (iw + 5 + fw) / 2;
            if (m) { ih = iw * m.naturalHeight / m.naturalWidth; c.drawImage(m, x0, mid - ih / 2, iw, ih); }
            written([f], x0 + iw + 5 + fw / 2, mid, big, fw + 1);
          });
        } else written(slip(p), X + all / 2, mid, big, all - 16);
        if (told) sketch(p, X, U, sy + hs - mark - 5, mark);
      }
      else if (p.sample) p.sample.forEach(function (f, n) {   // the order as real slices. The second kind comes from the middle of a pizza, so it has no end crust.
        for (var j = 0; j < f[0]; j++) piece(pz, X + (at + j / f[1]) * U, cy - h / 2, U / f[1], h, n ? .2 + (j / f[1]) % (.75 - 1 / f[1]) : j / f[1], 1 / f[1]);
        at += f[0] / f[1];
      });
      else if (p.opts) p.opts.forEach(function (f, n) {
        var ox = X + (n + .5) / 3 * all, cw = Math.min(all / 3 - 12, 70), best = g.won && !cmp(f, p.target);
        c.fillStyle = best ? "#fff1bf" : "#fff"; rr(ox - cw / 2, sy + 4, cw, hs - 8, 8); c.fill(); c.strokeStyle = best ? "#e9a400" : "#d8c69c"; c.lineWidth = best ? 3 : 1.5; c.stroke();
        frac(ox, cy, f, size, "#143d38");
      });
      else frac(X + all / 2, cy, p.label || [p.mixed[1], p.mixed[2]], size * 1.08, "#143d38", p.mixed && p.mixed[0]);
    }

    // the plate, as long as the pizzas and lined up with them
    c.fillStyle = "#00000024"; rr(X - 9, ty - 3, all + 18, h + 12, h / 2 + 6); c.fill();
    c.fillStyle = "#fffdf7"; rr(X - 10, ty - 6, all + 20, h + 12, h / 2 + 6); c.fill(); c.strokeStyle = "#e0cfae"; c.lineWidth = 2; c.stroke();
    c.strokeStyle = "#efe4cd"; c.lineWidth = 1.5; rr(X - 5, ty - 2, all + 10, h + 4, h / 2 + 2); c.stroke();
    if (!sh && p.step > 2) {   // a fork and a knife say "plate" while it is still empty (it was taken for a blank box)
      var kx = X + all - h * .62, ky = ty + h / 2, ks = h * .62;
      c.save(); c.globalAlpha = .34; c.strokeStyle = c.fillStyle = "#8a7758"; c.lineWidth = Math.max(1.6, ks * .08); c.lineCap = "round"; c.beginPath();
      c.moveTo(kx, ky - ks * .05); c.lineTo(kx, ky + ks * .5);
      for (i = -1; i <= 1; i++) { c.moveTo(kx + i * ks * .1, ky - ks * .5); c.lineTo(kx + i * ks * .1, ky - ks * .22); }
      c.moveTo(kx - ks * .1, ky - ks * .22); c.quadraticCurveTo(kx, ky - ks * .02, kx + ks * .1, ky - ks * .22);
      c.moveTo(kx + ks * .4, ky + ks * .5); c.lineTo(kx + ks * .4, ky - ks * .02); c.stroke();
      c.beginPath(); c.moveTo(kx + ks * .37, ky - ks * .02); c.quadraticCurveTo(kx + ks * .56, ky - ks * .3, kx + ks * .37, ky - ks * .5); c.closePath(); c.fill(); c.restore();
    }
    if (p.wholes > 1) { c.strokeStyle = "#cdb88f"; c.lineWidth = 2; c.beginPath(); c.moveTo(X + U, ty - 4); c.lineTo(X + U, ty + h + 4); c.stroke(); }
    c.setLineDash([5, 4]); c.lineWidth = 2;
    if (p.step < 3) { c.strokeStyle = "#a9885c"; for (i = 0; i < p.p; i++) { rr(X + i / p.k * all + 2, ty + 1, all / p.k - 4, h - 2, 7); c.stroke(); } }   // one place for each pup that came
    else if (sh) {   // only now the order shows its size: so many parts of a pizza cut into so many
      c.globalAlpha = an.kind === "lay" && sh.ms ? Math.min(1, an.t * sh.ms / 300) : 1; c.strokeStyle = "#143d38";
      rr(X + 1, ty + 1, tv * U - 2, h - 2, 7); c.stroke();
      if (!p.sample) for (i = 1; i < p.target[0]; i++) { c.beginPath(); c.moveTo(X + i / p.target[1] * U, ty + 3); c.lineTo(X + i / p.target[1] * U, ty + h - 3); c.stroke(); }
      c.globalAlpha = 1;
    }
    c.setLineDash([]);

    // the shelf
    if (!g.touched && !sh && !calm.matches && first >= 0) {   // nothing touched yet: a fingertip shows that slices can be pulled along
      var u = performance.now() / 1500 % 1.4, k = Math.min(1, u); demo = k * k * (3 - 2 * k) * .75;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(paint);
    }
    p.rows.forEach(function (row, r) {
      var y = L.shelfY + r * L.step, B = bounds(row, p.wholes), taken = sh && r === sh.r ? sh.n : 0;
      var chosen = sh ? 0 : g.touched ? (r === g.r ? g.n : 0) : demo !== null && r === first ? Math.round(demo * B.length) : 0;
      c.fillStyle = "#0000002b"; rr(X - 9, y - 2, all + 18, h + 10, 11); c.fill();
      c.fillStyle = row.out ? "#a5825c" : "#603918"; rr(X - 10, y - 5, all + 20, h + 10, 11); c.fill();
      c.fillStyle = "#ffffff1f"; rr(X - 7, y - 3, all + 14, 4, 2); c.fill();
      if (row.out) {
        c.save(); c.translate(X + all / 2, y + h / 2); c.rotate(-.05); c.font = "700 " + Math.max(13, Math.min(17, h * .4)) + "px Fredoka,Pretendard,system-ui,sans-serif";
        var word = t("Sold out", "다 팔렸어요"), tw = c.measureText(word).width + 22, th = Math.max(22, h * .62);
        c.fillStyle = "#fff6dd"; rr(-tw / 2, -th / 2, tw, th, 6); c.fill(); c.fillStyle = "#7a3210"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(word, 0, 1); c.restore();
        return;
      }
      if (p.step > 3) {   // from nine on each pizza says how many slices it is cut into: counting twelve small slices is not the lesson there
        var cr = Math.max(8, Math.min(11, (X - 12) / 2 + 3)), ccx = Math.max(cr + 1, X - 10 - cr * .35);
        c.fillStyle = "#fff6dd"; c.beginPath(); c.arc(ccx, y + h / 2, cr, 0, 7); c.fill(); c.strokeStyle = "#b98a3f"; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = "#4a2a08"; c.font = "700 " + Math.round(cr * 1.25) + "px Fredoka,Pretendard,system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(row.d), ccx, y + h / 2 + .5);
      }
      B.forEach(function (b, n) {
        if (n < taken) return;   // on the plate, or on its way
        var up = n < chosen ? lift : 0, x = X + b[0] * U, w = (b[1] - b[0]) * U;
        if (up) { c.fillStyle = "#00000042"; rr(x + 2, y + 1, w - 3, h, 5); c.fill(); }
        piece(pz, x, y - up, w, h, b[0] - Math.floor(b[0] + 1e-9), b[1] - b[0]);
      });
      if (chosen) { rr(X, y - lift - 2, B[chosen - 1][1] * U, h + 4, 8); c.strokeStyle = "#fff"; c.lineWidth = 5; c.stroke(); c.strokeStyle = "#ffb81f"; c.lineWidth = 3; c.stroke(); }
      if (chosen && g.touched && p.step > 3) {   // from nine on, the slices in hand carry their name. An order written one way is named the other way, so there is still something to work out.
        var over = p.step === 6 && p.label && chosen > row.d, lead = over && chosen % row.d ? 1 : 0, name = over ? [chosen % row.d || chosen / row.d, chosen % row.d ? row.d : 1] : [chosen, row.d];
        var ts = Math.max(11, Math.min(16, h * .31)), bw = ts * (lead ? 3 : 2), bh = Math.min(h + 2, ts * 2.9), end = X + B[chosen - 1][1] * U, bx = end + 7 + bw > W - 3 ? end - 7 - bw / 2 : end + 7 + bw / 2, by = y - lift + h / 2;
        c.fillStyle = "#00000033"; rr(bx - bw / 2 + 1, by - bh / 2 + 2, bw, bh, 8); c.fill();
        c.fillStyle = "#ffd94a"; rr(bx - bw / 2, by - bh / 2, bw, bh, 8); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke();
        if (name[1] === 1) num(String(name[0]), bx, by + 1, ts * 1.5, "#3d2400", "#ffd94a"); else frac(bx, by, name, ts, "#3d2400", lead);
      }
      if (demo !== null && r === first) { var fxp = X + demo * all, fy = y + h * .6; c.fillStyle = "#00000030"; c.beginPath(); c.arc(fxp + 1, fy + 3, 15, 0, 7); c.fill(); c.fillStyle = "#ffffffe6"; c.strokeStyle = "#143d38"; c.lineWidth = 3; c.beginPath(); c.arc(fxp, fy, 14, 0, 7); c.fill(); c.stroke(); }
    });
    if (g.tries > 2 && !g.busy && !g.won) {   // the third miss: a ring where the pull should end
      var ans = answers(p)[0], ay = L.shelfY + ans[0] * L.step + h / 2;
      c.save(); c.strokeStyle = "#d8330c"; c.lineWidth = 4; c.setLineDash([4, 6]); c.beginPath(); c.arc(X + ans[1] / p.rows[ans[0]].d * U, ay, 17, 0, 7); c.stroke(); c.restore();
    }

    // the slices that were sent up
    if (sh) {
      var row = p.rows[sh.r], B = bounds(row, p.wholes), from = L.shelfY + sh.r * L.step - lift, T = an.kind === "lay" && sh.ms ? an.t * sh.ms : 1e9, got = amount(row, sh.n), a = got[0] / got[1];
      var eaten = function (n) { return g.won && (an.kind === "win" ? an.t > .2 + .6 * (n + 1) / sh.n : !g.anim); };
      for (i = 0; i < sh.n; i++) {
        if (eaten(i)) continue;
        var f = Math.max(0, Math.min(1, (T - 300 - i * sh.gap) / 260)), ease = f * f * (3 - 2 * f);
        piece(pz, X + B[i][0] * U, from + (ty - from) * ease, (B[i][1] - B[i][0]) * U, h, B[i][0] - Math.floor(B[i][0] + 1e-9), B[i][1] - B[i][0]);
      }
      if (sh.k && an.kind !== "lay") {
        if (sh.k === "sizes" || sh.k === "stuck") {   // a slice lies across the line between two pups
          for (i = 0; i < sh.n; i++) for (var s = 1; s < p.k; s++) {
            var line = s / p.k; if (B[i][0] > line - .001 || B[i][1] < line + .001) continue;
            c.strokeStyle = "#d8330c"; c.lineWidth = 3; c.setLineDash([6, 4]); rr(X + B[i][0] * U + 1, ty - 1, (B[i][1] - B[i][0]) * U - 2, h + 2, 6); c.stroke(); c.setLineDash([]);
            c.lineJoin = "round"; c.beginPath(); for (var z = 0, zy = ty - 5; zy <= ty + h + 5; zy += 6, z++) c[z ? "lineTo" : "moveTo"](X + line * U + (z % 2 ? 4 : -4), zy); c.strokeStyle = "#fff"; c.lineWidth = 6; c.stroke(); c.strokeStyle = "#d8330c"; c.lineWidth = 3; c.stroke();
          }
        } else if (a < tv) {   // an empty spot
          var hx = X + a * U, hw = (tv - a) * U; c.fillStyle = "#8a5a2b5c"; rr(hx + 2, ty + 2, hw - 4, h - 4, 6); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);
          if (hw > 20) num("?", hx + hw / 2, ty + h / 2, Math.min(h * .5, hw * .7), "#fff", "#5a2f0c");
        } else {   // more than the order
          var ox2 = X + tv * U, ow = (a - tv) * U; c.save(); rr(ox2, ty - 2, ow, h + 4, 6); c.clip(); c.fillStyle = "rgba(255,108,0,.42)"; c.fillRect(ox2, ty - 2, ow, h + 4);
          c.strokeStyle = "#ffffff9c"; c.lineWidth = 3; for (var hx2 = ox2 - h; hx2 < ox2 + ow; hx2 += 11) { c.beginPath(); c.moveTo(hx2, ty + h + 2); c.lineTo(hx2 + h, ty - 2); c.stroke(); }
          c.restore(); c.strokeStyle = "#d8330c"; c.lineWidth = 3; c.setLineDash([6, 4]); rr(ox2 + 1, ty - 1, ow - 2, h + 2, 6); c.stroke(); c.setLineDash([]);
        }
        if (g.tries > 1) for (i = 0; i < sh.n; i++) { var sw = (B[i][1] - B[i][0]) * U; if (sw >= 15) num(String(i + 1), X + (B[i][0] + B[i][1]) / 2 * U, ty + h * .52, Math.min(h * .42, sw * .62), "#fff", "#7a3c08"); }   // from the second miss the slices are counted
      }
      if (g.won) {
        for (i = 0; i < 9; i++) if (eaten(Math.min(sh.n - 1, Math.floor(i / 9 * sh.n)))) { c.fillStyle = i % 2 ? "#e2a445" : "#c9762f"; c.beginPath(); c.arc(X + (i + .5) / 9 * a * U + (i * 37 % 11 - 5), ty + h * (.25 + (i * 53 % 50) / 100), 1.6 + i % 3 * .6, 0, 7); c.fill(); }   // crumbs
        if (p.step === 1 && !g.anim) for (i = 0; i < p.k; i++) {   // each share gets its name
          var tx = X + (i + .5) / p.k * all, ts = Math.min(15, h * .3), tw2 = ts * 1.9, th2 = ts * 2.9;
          c.fillStyle = "#fffbea"; rr(tx - tw2 / 2, ty + h / 2 - th2 / 2, tw2, th2, 8); c.fill(); c.strokeStyle = "#d9b56a"; c.lineWidth = 1.5; c.stroke(); frac(tx, ty + h / 2, [1, p.k], ts, "#143d38");
        }
        if (an.kind === "win") for (i = 0; i < 7; i++) { var A = -Math.PI / 2 + (i - 3) * .42, far = 20 + 60 * Math.min(1, an.t * 1.6); heart(X + a * U / 2 + Math.cos(A) * far * 1.5, ty + Math.sin(A) * far, 9 + i % 3 * 3, Math.min(1, (1 - an.t) * 2)); }
      }
    }
  }

  /* ---------- one finger, or the arrow keys ---------- */
  var hand = null, wide = 0, held = null;
  function drop() { if (hand !== null) { try { cv.releasePointerCapture(hand); } catch (e) {} } hand = null; }
  function under(e, L) { return Math.max(0, Math.min(g.p.rows.length - 1, Math.round((e.clientY - cv.getBoundingClientRect().top - L.shelfY - L.h / 2) / L.step))); }
  function pull(e) {
    // The words under the picture may change height in the middle of a pull and move the shelf. So the pizza is counted from where the finger began.
    var b = cv.getBoundingClientRect(), L = place(cv.clientWidth, cv.clientHeight), p = g.p, u = (e.clientX - b.left - L.X) / L.unit;
    var r = Math.max(0, Math.min(p.rows.length - 1, held.r + Math.round((e.clientY - held.y) / L.step))), n = 0;
    if (p.rows[r].out) r = g.r < 0 ? held.r : g.r;   // nothing to take there: the finger keeps the pizza it had
    bounds(p.rows[r], p.wholes).forEach(function (s) { if (u > s[0] + (s[1] - s[0]) * .3) n++; });   // a slice counts once the finger is well into it
    pick(r, n);
  }
  cv.addEventListener("pointerdown", function (e) {
    if (hand !== null || e.button || !g || g.busy || g.won) return;
    var L = place(cv.clientWidth, cv.clientHeight), r = under(e, L);
    if (e.clientY - cv.getBoundingClientRect().top < L.shelfY - 12 || g.p.rows[r].out) return;   // the plate, the order and a sold-out pizza are not for touching
    hand = e.pointerId; held = { r: r, y: e.clientY }; g.keys = false; try { cv.setPointerCapture(hand); } catch (x) {} pull(e);
  });
  cv.addEventListener("pointermove", function (e) { if (e.pointerId === hand) pull(e); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { cv.addEventListener(n, function (e) { if (e.pointerId === hand) hand = null; }); });
  cv.addEventListener("keydown", function (e) {
    if (!g || e.ctrlKey || e.metaKey || e.altKey) return;
    var rows = g.p.rows, r = g.r, down = { ArrowDown: 1, ArrowUp: -1 }[e.key], side = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (down || side) {
      e.preventDefault(); g.keys = true;
      if (r < 0) return pick(rows.findIndex(function (x) { return !x.out; }), 1);
      if (!down) return pick(r, g.n + side);
      do { r += down; } while (rows[r] && rows[r].out);
      if (rows[r]) pick(r, Math.max(1, Math.min(g.n, rows[r].d * g.p.wholes)));
    } else if (e.key === "Enter" && !go.disabled) { e.preventDefault(); g.keys = true; go.click(); }
  });
  box.addEventListener("input", function (e) {   // the two sliders a screen reader offers
    var s = e.target; if (!g || !s.dataset.ax) return;
    var v = parseInt(s.value, 10) || 0, rows = g.p.rows, to = v - 1, way = to < g.r ? -1 : 1;
    if (s.dataset.ax !== "r") pick(g.r < 0 ? rows.findIndex(function (x) { return !x.out; }) : g.r, v);
    else { while (rows[to] && rows[to].out) to += way; if (rows[to]) pick(to, Math.max(1, g.n)); }   // over a sold-out pizza, the way the slider moved
    words();
  });
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || !g) return;
    if (b.classList.contains("br-x")) return box.close();
    if (b !== go || g.busy) return;
    if (e.detail === 0) g.keys = true;
    if (g.end) return box.close();
    if (g.won) { var keys = g.keys; g.i++; next(); g.keys = keys; if (keys) cv.focus({ preventScroll: true }); return; }
    check();
  });
  box.addEventListener("close", function () { if (box.open) return; cancelAnimationFrame(raf); g = null; hand = null; });
  addEventListener("storage", function (e) { if (box.open && (e.key === null || e.newValue === null && (e.key === KEY || /^zizzan:(?:welcome:v1|age)$/.test(e.key)))) box.close(); });   // erased in another tab: this round is over. Another tab that is only playing leaves it alone.
  new ResizeObserver(function () { if (cv.clientWidth !== wide) { wide = cv.clientWidth; drop(); } paint(); }).observe(cv);   // a turned screen ends the pull; the words growing a line does not
  new MutationObserver(function () { if (g && box.open && g.line) { var mood = say.className; tell(g.line); say.className = mood; draw(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  window.ZPizza = {
    open: function (kinds) { if (box.open || !window.ZBridge) return; old = parseInt(read("zizzan:age"), 10) >= 10; box.classList.toggle("older", old); box.showModal(); start(Array.isArray(kinds) && kinds.length === N ? kinds : null); },   // the kinds come from the math map, or from the browser test
    kinds: function (step) { return { 1: ["k2", "k3", "k4"], 2: ["p1", "p23", "p1"], 3: ["half", "other", "other"], 4: ["unit", "trap", "trap"], 5: ["one", "both", "both"], 6: ["improper", "mixed", "sum"],
      7: ["take", "fromone", "take"], 8: ["less", "lessx", "lessm"], 9: ["gap", "gapx", "gapm"], 10: ["each", "lots", "many"], 11: ["part", "share", "partx"], 12: ["dec", "pct", "ratio"] }[step] || null; },
    stepCount: 12,
    done: function () { return steps(load()); },
    spot: function (r, n) {   // where a finger takes n slices of pizza r (for the browser test)
      var b = cv.getBoundingClientRect(), L = place(cv.clientWidth, cv.clientHeight), s = bounds(g.p.rows[r], g.p.wholes)[Math.max(0, n - 1)];
      return [b.left + L.X + (n ? s[0] + (s[1] - s[0]) * .6 : -.04) * L.unit, b.top + L.shelfY + r * L.step + L.h / 2];
    },
    right: function () { var s = load(), by = {}; if (s.pd && whole(s.pr)) by[s.pd] = whole(s.pr); if (s.d && s.r) by[s.d] = s.r; return by; },   // right at the first check, today and the day before: they earn care items like sums do (village/care.js)
    count: function (day) { var s = load(); return s.d === day ? s.n : s.pd === day && Number.isSafeInteger(s.pn) && s.pn > 0 ? s.pn : 0; },
    total: function () { return load().orders; },
    round: function () { return g; }   // read by the browser test
  };
})();
