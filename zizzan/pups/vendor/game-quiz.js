(function (root) {
  "use strict";
  var FAMILY_KIDS = null;
  function freezeKids(list) {
    if (!Array.isArray(list) || !list.length) return null;
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var k = list[i];
      if (!k || typeof k.id !== "string" || !k.id) continue;
      var o = { id: k.id, name: String(k.name || k.id), age: parseInt(k.age, 10) || 8 };
      if (k.start) o.start = parseInt(k.start, 10) || 0;
      if (k.cap) o.cap = parseInt(k.cap, 10) || 0;
      if (k.max) o.max = parseInt(k.max, 10) || 0;
      out.push(Object.freeze(o));
    }
    return out.length ? Object.freeze(out) : null;
  }
  var KIDS = freezeKids(root.GAMEQUIZ_PROFILES) || freezeKids(FAMILY_KIDS) || Object.freeze([]);
  function defaultKid() { return KIDS[1] || KIDS[0] || null; }
  var TUNE = Object.freeze({
    win: 8, promoteOk: 7,
    reentryWin: 10, reentryOk: 9, reentrySpan: 40,
    demoteWin: 8, demoteMaxOk: 5, missRun: 3,
    placeStreak: 3, placeStep: 2, placeMax: 30,
    tapMs: 700,
    dayDrop: 3,
    histMax: 40, reviewShare: 0.12, shortText: 14
  });
  var ADAPT_V = 2;
  var CURRENT_KEY = "gq_kid_v1";
  var STATE_PREFIX = "gq_kid_";
  var STATE_SUFFIX = "_v1";
  var HUB_KEY = "math10_state";
  var PASS_KEY = "hub_play_pass";
  var PASS_LEND_MS = 90000;
  var BANDS_FALLBACK = {
    5: { start: 1, cap: 2 }, 6: { start: 1, cap: 4 }, 7: { start: 3, cap: 10 },
    8: { start: 5, cap: 19 }, 9: { start: 5, cap: 19 }, 10: { start: 13, cap: 19 }
  };
  function mods() {
    var r = root, req = typeof require !== "undefined" ? require : null;
    function get(name, path) {
      if (r[name]) return r[name];
      if (req) { try { return req(path); } catch (_) {} }
      return null;
    }
    return {
      H: get("HubMath", "./math-bridge.js"),
      C: get("Curriculum", "./curriculum.js"),
      L: get("MathLearning", "./learning.js"),
      S: get("MathStore", "./store.js")
    };
  }
  function kidById(id) {
    for (var i = 0; i < KIDS.length; i++) if (KIDS[i].id === id) return KIDS[i];
    return null;
  }
  function bandForAge(age) {
    var n = Math.min(10, Math.max(5, parseInt(age, 10) || 7)), m = mods();
    var b = m.H && m.H.AGE_BANDS && m.H.AGE_BANDS[n] ? m.H.AGE_BANDS[n] : BANDS_FALLBACK[n];
    return { age: n, start: b.start, cap: b.cap };
  }
  function defaultStorage() {
    try { if (typeof localStorage !== "undefined") return localStorage; } catch (_) {}
    return null;
  }
  function stateKey(kidId) { return STATE_PREFIX + kidId + STATE_SUFFIX; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function rangeFor(kid) {
    var b = bandForAge(kid.age);
    var cap = Math.max(b.cap, kid.cap || 0);
    if (kid.max > 0) cap = Math.max(1, Math.min(cap, kid.max));
    return { age: b.age, start: Math.min(b.start, cap), floor: 1, cap: cap };
  }
  function freshState(level) {
    return { v: ADAPT_V, level: level, skills: {}, wrong: [], solved: 0, firstTries: 0, seeded: "", boost: 0,
      hist: [], since: 0, placing: true, missRun: 0, downFrom: null, day: null, best: level, last: null, taps: 0 };
  }
  function cleanHist(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (h) { return h && typeof h === "object" && h.l >= 1 && h.l <= 99; }).slice(-TUNE.histMax).map(function (h) {
      var o = { l: h.l | 0, t: String(h.t || ""), ok: h.ok ? 1 : 0, k: String(h.k || "at") };
      if (typeof h.ms === "number" && isFinite(h.ms)) o.ms = Math.max(0, Math.min(600000, Math.round(h.ms)));
      if (h.tap) o.tap = 1;
      if (h.d) o.d = String(h.d).slice(0, 10);
      return o;
    });
  }
  function cleanState(raw, band) {
    var s = freshState(band.start);
    if (raw && typeof raw === "object") {
      s.level = parseInt(raw.level, 10) || band.start;
      s.skills = raw.skills && typeof raw.skills === "object" && !Array.isArray(raw.skills) ? raw.skills : {};
      s.wrong = Array.isArray(raw.wrong) ? raw.wrong.filter(function (w) { return w && w.key && w.problem; }).slice(-60) : [];
      s.solved = Math.max(0, parseInt(raw.solved, 10) || 0);
      s.firstTries = Math.max(0, parseInt(raw.firstTries, 10) || 0);
      s.seeded = typeof raw.seeded === "string" ? raw.seeded : "";
      s.boost = Math.max(0, parseInt(raw.boost, 10) || 0);
      s.hist = cleanHist(raw.hist);
      s.since = Math.max(0, parseInt(raw.since, 10) || 0);
      s.placing = (parseInt(raw.v, 10) || 1) < ADAPT_V ? true : raw.placing === true;
      s.missRun = Math.max(0, parseInt(raw.missRun, 10) || 0);
      s.downFrom = raw.downFrom && raw.downFrom.l >= 1 ? { l: raw.downFrom.l | 0, at: Math.max(0, raw.downFrom.at | 0) } : null;
      s.day = raw.day && typeof raw.day.d === "string" && raw.day.start >= 1 ? { d: raw.day.d.slice(0, 10), start: raw.day.start | 0 } : null;
      s.best = Math.max(s.level, parseInt(raw.best, 10) || 0);
      s.last = raw.last && typeof raw.last === "object" ? { k: String(raw.last.k || ""), t: String(raw.last.t || ""), l: raw.last.l | 0 } : null;
      s.taps = Math.max(0, parseInt(raw.taps, 10) || 0);
      if (raw.lastTap != null && isFinite(raw.lastTap)) s.lastTap = Math.max(0, parseInt(raw.lastTap, 10) || 0);
      if (raw.placeN != null) s.placeN = Math.max(0, parseInt(raw.placeN, 10) || 0);
    }
    s.v = ADAPT_V;
    s.level = clamp(s.level, band.floor != null ? band.floor : band.start, band.cap);
    return s;
  }
  function hubSeedLevel(storage, kid, band) {
    if (!storage) return null;
    try {
      var hub = JSON.parse(storage.getItem(HUB_KEY) || "null");
      if (!hub || typeof hub !== "object") return null;
      var name = String(hub.name || "");
      if (!name || name.indexOf(kid.name) < 0) return null;
      var lv = parseInt(hub.level, 10);
      return lv >= 1 ? clamp(lv, band.start, band.cap) : null;
    } catch (_) { return null; }
  }
  var TYPE_OP = { join: "add", add: "add", make10: "add", teenAdd: "add", carry: "add", carry2: "add", add3: "add",
    split: "sub", split10: "sub", from10: "sub", sub: "sub", teenSub: "sub", borrow: "sub", borrow2: "sub", sub3: "sub",
    mulFact: "mul", mulGroups: "mul", mulTimes: "mul", mulMissing: "mul", mulTens: "mul", mul21: "mul", mul21Story: "mul",
    divFact: "div", divShare: "div", divGroups: "div", divQuot: "div", divRem: "div" };
  function opOf(p, allow) {
    if (p?.type === "story3") return (p.raw || p).visual.op === "+" ? "add" : "sub";
    if (/^mix/.test(p?.type) && !allow?.[p.text.includes("+") ? "add" : "sub"]) return "other";
    if (p && TYPE_OP[p.type]) return TYPE_OP[p.type];
    var q = String(p && p.text || "");
    return /[×*]/.test(q) ? "mul" : /÷/.test(q) ? "div" : /[−\-]/.test(q) ? "sub" : /\+/.test(q) ? "add" : "other";
  }
  function opsAllowed() {
    try { var Z = typeof window !== "undefined" && window.ZIZZAN; return Z && Z.ops ? Z.ops() : null; } catch (_) { return null; }
  }
  function rint(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
  function choicesFor(answer, rng, distractors) {
    var m = mods();
    if (m.H && m.H.choices) { try { return m.H.choices({ answer: answer, distractors: distractors }, rng); } catch (_) {} }
    var out = [answer], tries = 0;
    while (out.length < 3 && tries++ < 50) { var v = answer + rint(rng, -3, 3); if (v >= 0 && out.indexOf(v) < 0) out.push(v); }
    while (out.length < 3) out.push(answer + out.length);
    return out.sort(function (a, b) { return a - b; });
  }
  function fallbackProblem(age, rng) {
    var a, b, text, answer, wrong;
    if (age >= 10) {
      a = rint(rng, 2, 9); b = rint(rng, 2, 9); text = a + " × " + b + " = □"; answer = a * b;
      wrong = [a * (b - 1), a * (b + 1), (a + 1) * b];
    } else if (age <= 5) { a = rint(rng, 1, 4); b = rint(rng, 1, 5 - a); text = a + " + " + b + " = □"; answer = a + b; }
    else if (age <= 7) {
      if (rng() < 0.5) { a = rint(rng, 1, 8); b = rint(rng, 1, 9 - a); text = a + " + " + b + " = □"; answer = a + b; }
      else { a = rint(rng, 3, 10); b = rint(rng, 1, a - 1); text = a + " − " + b + " = □"; answer = a - b; }
    } else {
      if (rng() < 0.5) { a = rint(rng, 12, 68); b = rint(rng, 3, 9); text = a + " + " + b + " = □"; answer = a + b; }
      else { a = rint(rng, 21, 89); b = rint(rng, 3, 9); text = a + " − " + b + " = □"; answer = a - b; }
    }
    return { text: text, answer: answer, choices: choicesFor(answer, rng, wrong), level: 0, type: "fallback", key: "fb:" + text, raw: null };
  }
  function shuffled(list, rng) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function textChoices(p, rng) {
    var nums = (String(p.text).match(/\d+/g) || []).map(Number), ans = Number(p.answer);
    if (p.type === "evenPick" || p.type === "oddPick") {
      var list = nums.filter(function (v, i) { return nums.indexOf(v) === i; });
      if (list.length === 3 && list.indexOf(ans) >= 0) return list.sort(function (a, b) { return a - b; });
    }
    if (p.type === "bigger" || p.type === "smaller") {
      if (nums.length === 3 && new Set(nums).size === 3 && nums.includes(ans)) return nums;
      if (nums.length === 2 && nums[0] !== nums[1] && nums.includes(ans)) {
        const lo = Math.min(...nums), hi = Math.max(...nums);
        if (hi - lo > 1) return [lo, hi, lo + 1 + Math.floor(rng() * (hi - lo - 1))];
        const sides = [lo - 1, hi + 1].filter(v => v >= 51 && v <= 99);
        if (sides.length) return [lo, hi, sides[Math.floor(rng() * sides.length)]];
      }
    }
    if ((p.type === "biggest2" || p.type === "smallest2") && nums.length >= 4) {
      var cards = nums.slice(0, 3), made = [];
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) if (i !== j) made.push(cards[i] * 10 + cards[j]);
      made.sort((a, b) => a - b);
      if (new Set(made).size === 6 && (ans === made[0] || ans === made[5]))
        return [made[0], made[5], made[1 + Math.floor(rng() * 4)]];
    }
    return null;
  }
  function buildChoices(p, rng) {
    rng = rng || Math.random;
    var fromText = textChoices(p, rng);
    if (fromText) return shuffled(fromText, rng);
    var ans = Number(p.answer), len = String(ans).length;
    var digit = ["placeDigit", "bigDigit", "decAddSub"].includes(p.type);
    var minChoice = /\d\/[?□]/.test(p.text) ? 1 : 0;
    var maxChoice = digit ? 9 : ([0, 5, 9, 9, 10][p.level] || Infinity);
    function ok(v) { return Number.isInteger(v) && v >= minChoice && v <= maxChoice && v !== ans && Math.abs(String(v).length - len) <= 1; }
    var typed = Array.isArray(p.distractors) ? shuffled(p.distractors.map(Number), rng).filter(ok) : [];
    var offs = ans > 100 ? [10, 100, 1, 20] : ans >= 20 ? [10, 1, 2, 20] : [1, 2, 3, 4];
    var below = [], above = [];
    function add(v) { if (!ok(v) || below.indexOf(v) >= 0 || above.indexOf(v) >= 0) return; (v < ans ? below : above).push(v); }
    typed.forEach(add);
    var nb = below.length, na = above.length;
    var places = digit && /자리 숫자|which digit is/i.test(p.text) && nb + na >= 2;
    if (!places) shuffled(offs, rng).forEach(function (d) { add(ans - d); add(ans + d); });
    var pos = Math.floor(rng() * 3), can = [0, 1, 2].filter(function (k) { return below.length >= k && above.length >= 2 - k; });
    if (can.indexOf(pos) < 0) pos = can.length ? can[Math.floor(rng() * can.length)] : 0;
    function near(v) { var d = Math.abs(v - ans); return ans >= 20 && d === 10 ? 0.5 : d; }
    function take(list, typedCount, n) {
      var t = list.slice(0, typedCount), rest = list.slice(typedCount).sort(function (x, y) { return near(x) - near(y); });
      return t.concat(rest).slice(0, n);
    }
    var out = [ans].concat(take(below, nb, pos), take(above, na, 2 - pos));
    var f = 1;
    while (out.length < 3 && f < 50) { for (const v of [ans - f, ans + f]) if (out.length < 3 && ok(v) && !out.includes(v)) out.push(v); f++; }
    return shuffled(out, rng);
  }
  function forKid(kidId, opts) {
    opts = opts || {};
    var kid = kidById(kidId) || kidById(currentKid(opts.storage)) || defaultKid();
    var storage = opts.storage !== undefined ? opts.storage : defaultStorage();
    var rng = opts.rng || Math.random;
    var band = rangeFor(kid);
    var lastKey = null, recentSigs = [];
    var EASY8 = { readKor: 1, readSino: 1, nextNum: 1, prevNum: 1, tenMore: 1, bigger: 1, smaller: 1, hundred: 1, tensCount: 1, tensOnes: 1, evenPick: 1, oddPick: 1, split: 1, join: 1, split10: 1 };
    function sigOf(p) { var n = String(p.text).match(/\d+/g) || []; return n.concat([String(p.answer)]).sort().join(","); }
    function today() { var m = mods(); return m.S && m.S.today ? m.S.today(opts.now) : dayOf(opts.now ? new Date(opts.now).getTime() : Date.now()); }
    var fullCap = band.cap, soft = false, slow = 0, recentTexts = [];
    function zApp() { try { return typeof window !== "undefined" && window.ZIZZAN ? window.ZIZZAN : null; } catch (_) { return null; } }
    function load() {
      var raw = null;
      if (storage) { try { raw = JSON.parse(storage.getItem(stateKey(kid.id)) || "null"); } catch (_) { raw = null; } }
      var Z = zApp();
      var zAge = Z ? parseInt(Z.age, 10) || band.age : 0;
      slow = zAge === 8 || zAge === 9 ? zAge : 0;
      if (slow) {
        var want = Math.min(fullCap, slow === 8 ? 14 : 16);
        var seen = Math.max(raw ? parseInt(raw.level, 10) || 0 : 0, raw ? parseInt(raw.best, 10) || 0 : 0, Z.level ? parseInt(Z.level(), 10) || 0 : 0, kid.cap || 0);
        soft = seen <= want; band.cap = soft ? want : fullCap;
      }
      if (Z && zAge >= 10 && fullCap >= 19) {
        var CU = mods().C, gameTop = CU && CU.GAME_TOP ? CU.GAME_TOP : 0;
        if (gameTop > fullCap) band.cap = Math.min(gameTop, zAge >= 12 ? 27 : zAge === 11 ? 25 : 22, kid.max > 0 ? kid.max : gameTop);
      }
      var zCB = Z && root.ZPlacement && root.ZPlacement.band ? root.ZPlacement.band() : null;
      if (zCB) { var zTopStep = mods().C && mods().C.GAME_TOP ? mods().C.GAME_TOP : 19; band.cap = Math.min(Math.max(zCB.top,Z.level()||0), zTopStep); band.start = Math.min(zCB.start, band.cap); }
      var s = cleanState(raw, band);
      if (!raw) {
        var seed = hubSeedLevel(storage, kid, band);
        if (seed) { s.level = seed; s.seeded = "hub"; }
      }
      var st = kid.start ? clamp(kid.start, band.start, band.cap) : 0;
      if (st && s.boost !== st) { if (s.level < st) s.level = st; s.boost = st; }
      var zl = root.ZIZZAN && root.ZIZZAN.level ? root.ZIZZAN.level() : 0;
      var warm = root.ZPlacement?.next(band.cap);
      if (warm) { s.level = warm.lv; s.placing = true; s.day = null; }
      if (zl && !warm) { s.level = clamp(zl, 1, band.cap); s.placing = false; }
      s.best = Math.max(s.best || 0, s.level);
      var t = today();
      if (!s.day || s.day.d !== t) s.day = { d: t, start: s.level };
      return s;
    }
    function save(s) {
      if (!storage) return;
      s.wrong = s.wrong.slice(-60);
      s.hist = s.hist.slice(-TUNE.histMax);
      try { storage.setItem(stateKey(kid.id), JSON.stringify(s)); } catch (_) {}
    }
    var state = load();
    function windowAt(s, lv, n, orAbove) {
      var out = [], recent = s.hist.slice(-s.since);
      if (!s.since) return out;
      for (var i = recent.length - 1; i >= 0 && out.length < n; i--) if (recent[i].l === lv || (orAbove && recent[i].l > lv)) out.push(recent[i]);
      return out;
    }
    function okCount(list) { return list.reduce(function (a, h) { return a + (h.ok ? 1 : 0); }, 0); }
    function recentRate(s, n) { var r = s.hist.slice(-n); return r.length ? okCount(r) / r.length : null; }
    function pickType(m, s, lv, pace) {
      var rows = m.L.summary(s, lv), lastT = s.last && s.last.l === lv ? s.last.t : "";
      var fewest = Math.min.apply(null, rows.map(function (r) { return r.count; }));
      var w = rows.map(function (r) {
        var x = r.count === fewest ? 3 : 1, rate = r.count ? r.correct / r.count : null;
        if (rate !== null && r.count >= 3 && rate < 0.5) x *= 0.4;
        if (pace === "quick" && rate !== null && r.count >= 2 && rate < 0.75) x *= 0.3;
        if (rows.length > 1 && r.type === lastT) x *= 0.15;
        return x;
      });
      var sum = w.reduce(function (a, b) { return a + b; }, 0), u = rng() * sum;
      for (var i = 0; i < rows.length; i++) { u -= w[i]; if (u < 0) return rows[i].type; }
      return rows[rows.length - 1].type;
    }
    function make(m, s, lv, pace) {
      var type = pickType(m, s, lv, pace), best = null, app = !!zApp(), tries = app ? 12 : 6, last = tries - 1;
      for (var i = 0; i < tries; i++) {
        var p = m.C.makeProblem(lv, rng, type);
        if (p.key === lastKey || (s.last && p.key === s.last.k)) continue;
        if (i < last && recentSigs.indexOf(sigOf(p)) >= 0) continue;
        if (app && i < last && recentTexts.indexOf(String(p.text)) >= 0) { if (i % 3 === 2) type = pickType(m, s, lv, pace); continue; }
        if (i < last && (p.type === "seq" && band.age >= 7 || band.age >= 8 && EASY8[p.type] || band.age <= 5 && (p.type === "split" || p.type === "split10"))) {     type = pickType(m, s, lv, pace); continue; }
        if (pace === "quick" && String(p.text).length > TUNE.shortText) { if (!best || p.text.length < best.text.length) best = p; type = pickType(m, s, lv, pace); continue; }
        return p;
      }
      return best || m.C.makeProblem(lv, rng, type);
    }
    function plan(s, pace) {
      var H = s.level, canUp = H < band.cap, canDown = H > 1, r10 = recentRate(s, 10), n10 = Math.min(10, s.hist.length);
      var real3 = s.hist.filter(function (h) { return !h.tap; }).slice(-3), lastMiss = real3.length && !real3[real3.length - 1].ok;
      var floor = kid.start ? Math.max(1, Math.min(H, kid.start - 1)) : 1;
      if (s.missRun >= 1 || lastMiss) return canDown ? { slot: "builder", lv: Math.max(floor, H - (s.missRun >= 2 ? 2 : 1)) } : { slot: "builder", lv: H };
      if (zApp() && (slow || band.age === 6 || band.age === 7) && !canUp && canDown && !s.placing) {
        var capW = windowAt(s, H, 8);
        if (capW.length >= 8 && okCount(capW) >= 7 && rng() < 0.5) return { slot: "recall", lv: H - 1 - Math.floor(rng() * Math.min(4, H - 1)) };
      }
      if (real3.some(function (h) { return !h.ok; })) canUp = false;
      var last6 = s.hist.slice(-6), streak6 = last6.length === 6 && last6.every(function (h) { return h.ok; });
      var last8 = s.hist.slice(-8), streak8 = last8.length === 8 && last8.every(function (h) { return h.ok; });
      if (pace === "quick") {
        if (streak8 && canUp && !s.placing) return { slot: "up", lv: H + 1 };
        return streak6 ? { slot: "at", lv: H } : canDown && rng() < 0.35 ? { slot: "down", lv: H - 1 } : { slot: "at", lv: H };
      }
      if (streak6 && canUp && !s.placing) return { slot: "up", lv: H + 1 };
      if (pace === "challenge") return canUp && !s.placing && (r10 === null || r10 >= 0.7) ? { slot: "up", lv: H + 1 } : { slot: "at", lv: H };
      if (s.placing) return { slot: "at", lv: H };
      var up, down;
      if (r10 === null || n10 < 5) { up = 0.05; down = 0.15; }
      else if (r10 >= 0.9) { up = 0.25; down = 0.05; }
      else if (r10 >= 0.8) { up = 0.15; down = 0.10; }
      else if (r10 >= 0.65) { up = 0.05; down = 0.20; }
      else { up = 0; down = 0.35; }
      if (!canUp) up = 0;
      if (!canDown) down = 0;
      var u = rng();
      if (u < up) return { slot: "up", lv: H + 1 };
      if (u < up + down) return { slot: "down", lv: H - 1 };
      return { slot: "at", lv: H };
    }
    function next(askOpts) {
      var m = mods(), pace = askOpts && (askOpts.pace === "quick" || askOpts.pace === "challenge") ? askOpts.pace : "";
      state = load();
      if (m.H && m.C && m.L && m.S) {
        try {
          var s = state, warm = root.ZPlacement?.next(band.cap), track = warm ? null : root.ZPlacement?.plan(), p = null;
          var pl = warm ? {slot:"at",lv:warm.lv} : track || plan(s,pace);
          if (pl.slot !== "builder" && pl.slot !== "up" && !s.placing && (askOpts?.recall || rng() < TUNE.reviewShare)) {
            var due = m.S.dueReviews(s, opts.now).filter(function (e) { return e.problem.level <= s.level && e.key !== lastKey && !(s.last && e.key === s.last.k); });
            if (due.length && (pace !== "quick" || String(due[0].problem.text).length <= TUNE.shortText)) {
              var old = due[0].problem, v = null;
              for (var n = 0; n < 12 && !(v && opOf(v) === opOf(old)); n++) v = m.L.variant(old, rng, []);
              if (!v || opOf(v) !== opOf(old)) v = old;
              p = Object.assign({}, v, { review: true, reviewKey: due[0].key });
              pl = { slot: "review", lv: p.level };
            }
          }
          if (!p) p = make(m, s, pl.lv, pace);
          var allow = opsAllowed();
          if (allow) {
            var want = Object.keys(allow), aim = want[Math.floor(rng() * want.length)];
            var early = s.level <= 4 && (aim === "add" || aim === "sub") && zApp()?.level?.() === s.level;
            if (early && pl.lv > s.level) pl = {slot: "ops", lv: s.level};
            if ((early && p.level > s.level) || opOf(p, allow) !== aim) {
              var top = early ? s.level : m.C.GAME_TOP || (m.C.LEVELS || []).length || 19, q = null;
              [aim, null].forEach(function (k) {
                for (var d = 0; d < top && !q; d++) {
                  [pl.lv - d, pl.lv + d].forEach(function (lv) {
                    if (q || lv < 1 || lv > top || (d === 0 && lv !== pl.lv)) return;
                    for (var t = 0; t < 6 && !q; t++) { var c = m.C.makeProblem(lv, rng), o = opOf(c, allow); if ((k ? o === k : allow[o]) && c.key !== lastKey) q = c; }
                  });
                }
              });
              if (!q && early) q = m.C.makeProblem(pl.lv, rng, m.C.levelById(pl.lv).types.find(t => TYPE_OP[t] === aim));
              if (q) { p = q; pl = { slot: "ops", lv: q.level }; }
            }
          }
          lastKey = p.key; recentSigs.push(sigOf(p)); if (recentSigs.length > 3) recentSigs.shift();
          recentTexts.push(String(p.text)); if (recentTexts.length > 8) recentTexts.shift();
          return { text: p.text, answer: Number(p.answer), choices: buildChoices(p, rng), level: p.level, type: p.type, key: p.key, review: !!p.review, slot: pl.slot, home: s.level, raw: p, warm: warm, track: track, filtered: !!allow };
        } catch (_) {}
      }
      var f = fallbackProblem(band.age, rng); lastKey = f.key; return f;
    }
    function move(s, to, why) {
      var from = s.level;
      to = clamp(to, 1, band.cap);
      if (to > from && to > 16 && band.cap > 19 && zApp()) {
        if (from >= 16) {
          var evidence = windowAt(s, from, TUNE.win, true);
          if (evidence.length < TUNE.win || okCount(evidence) < TUNE.promoteOk) return;
        }
        to = from + 1;
      }
      if (to < from) to = Math.max(to, s.day.start - TUNE.dayDrop);
      if (to === from) return;
      if (to < from) {
        s.downFrom = { l: from, at: s.solved };
        s.placing = false;
      }
      s.level = to; s.since = 0; s.missRun = 0; s.moved = why;
      s.best = Math.max(s.best || 0, to);
    }
    function real(list) { return list.filter(function (h) { return !h.tap; }); }
    function adapt(s) {
      var H = s.level, w;
      if (s.missRun >= TUNE.missRun) {
        var lowMiss = s.hist.slice(-2).some(function (h) { return !h.ok && !h.tap && h.l < H; });
        return move(s, H - (lowMiss ? 2 : 1), "miss-run");
      }
      if (s.placing) {
        s.placeN = (s.placeN || 0) + 1;
        w = windowAt(s, H, 4);
        var step = slow ? 1 : TUNE.placeStep;
        if (soft) step = Math.min(step, band.cap - 2 - H);
        if (zApp() && H >= 19) step = 0;
        if (step > 0 && w.length >= TUNE.placeStreak && w.slice(0, TUNE.placeStreak).every(function (h) { return h.ok; }) && H < band.cap) return move(s, H + step, "place-up");
        w = real(w);
        if (w.length >= 2 && w.length - okCount(w) >= 2) return move(s, H - 1, "place-down");
        if (s.placeN >= TUNE.placeMax || H >= band.cap || step <= 0) s.placing = false;
        return;
      }
      w = real(windowAt(s, H, TUNE.demoteWin + 4)).slice(0, TUNE.demoteWin);
      if (w.length >= TUNE.demoteWin && okCount(w) <= TUNE.demoteMaxOk) return move(s, H - 1, "low-rate");
      if (H >= band.cap) return;
      var re = s.downFrom && s.downFrom.l === H + 1 && s.solved - s.downFrom.at < TUNE.reentrySpan;
      var near = soft && H >= band.cap - 2;
      if (near) re = true;
      var need = re ? TUNE.reentryWin : TUNE.win, okNeed = re ? TUNE.reentryOk : TUNE.promoteOk;
      var ups = windowAt(s, H + 1, 4), upOk = okCount(ups);
      w = windowAt(s, H, need, true);
      if (w.length >= need && okCount(w) >= okNeed) {
        if (ups.length >= 2 ? upOk / ups.length >= 0.75 : okCount(windowAt(s, H, need + 2, true)) >= need + 1 && !re) return move(s, H + 1, "window");
      }
      var w5 = windowAt(s, H, 5, true);
      if (!near && ups.length >= 3 && ups.slice(0, 3).every(function (h) { return h.ok; }) && w5.length >= 5 && okCount(w5) >= 4) return move(s, H + 1, "stretch");
    }
    function record(problem, firstTry, info) {
      var m = mods();
      if (!problem || !problem.raw || !m.S || !m.L) return null;
      try {
        state = load();
        var s = state, before = s.level, bestBefore = s.best || s.level, ok = !!firstTry, ms = info && typeof info.ms === "number" && isFinite(info.ms) ? info.ms : null;
        s.solved++; if (ok) s.firstTries++;
        if (typeof window !== "undefined" && window.ZIZZAN && window.ZIZZAN.logAnswer) window.ZIZZAN.logAnswer({ q: problem.text, k: opOf(problem), ok: ok, lv: problem.level, filtered: problem.filtered || !!opsAllowed(), en: (root.QuizEN || root.ZIZZAN.reviewEnglish)?.text(problem) || "", a: problem.answer, c: problem.choices, model: root.ZMathHint?.model?.(problem), pick: info?.pick });
        s.last = { k: problem.key, t: problem.type, l: problem.level };
        var tap = !ok && ((ms !== null && ms < TUNE.tapMs) || (s.lastTap != null && s.solved - s.lastTap <= 5));
        if (!ok && ms !== null && ms < TUNE.tapMs) { s.taps++; s.lastTap = s.solved; s.placing = false; }
        if (!tap) m.S.recordAnswer(s, problem.raw, ok, opts.now);
        else m.L.record(s, problem.raw, false, today());
        var h = { l: problem.level, t: problem.type, ok: ok ? 1 : 0, k: problem.slot || "at", d: today() };
        if (ms !== null) h.ms = Math.round(ms);
        if (tap) h.tap = 1;
        s.hist.push(h); s.since++;
        if (!tap) s.missRun = ok ? 0 : s.missRun + 1;
        delete s.moved;
        if (problem.warm) {
          var placed = root.ZPlacement.answer(problem.warm, ok);
          s.level = placed || root.ZPlacement.next(band.cap)?.lv || before;
          s.best = Math.max(placed || 0, problem.warm.base || 0, parseInt(localStorage.getItem("zizzan:levelBest"), 10) || 0);
          s.placing = !placed; s.since = 0; s.missRun = 0; s.day = null;
          save(s);
          return {promoted:false, rose:false, demoted:false, level:s.level};
        }
        var targeted = problem.filtered || opsAllowed();
        if (problem.track) {
          var up = !problem.review && root.ZPlacement.record(problem.track, ok);
          if (up) { s.level = up; s.best = Math.max(up,s.best); s.since = 0; s.missRun = 0; }
        } else if (!targeted) adapt(s);
        var reentry = s.downFrom && s.downFrom.l === s.level + 1 && s.solved - s.downFrom.at < TUNE.reentrySpan;
        if (!problem.track && !targeted && ok && s.level === before && s.level < band.cap && !s.placing && !reentry && m.L.ready(s, s.level)) move(s, s.level + 1, "mastery");
        save(s);
        if (!targeted && root.ZIZZAN && root.ZIZZAN.noteLevel) root.ZIZZAN.noteLevel(before, s.level, s.placing);
        return { promoted: s.level > before && s.level > bestBefore, rose: s.level > before, demoted: s.level < before, level: s.level };
      } catch (_) { return null; }
    }
    return {
      kid: kid, band: band, next: next, record: record,
      get level() { return state.level; },
      get state() { return state; }
    };
  }
  function levels(storage) {
    storage = storage !== undefined ? storage : defaultStorage();
    return KIDS.map(function (k) {
      var raw = null;
      try { raw = storage ? JSON.parse(storage.getItem(stateKey(k.id)) || "null") : null; } catch (_) {}
      var s = cleanState(raw, rangeFor(k)), r = s.hist.slice(-20);
      return { id: k.id, name: k.name, level: raw ? s.level : null, best: raw ? s.best : null, solved: s.solved,
        firstTryPct: s.solved ? Math.round(100 * s.firstTries / s.solved) : null,
        recent: r.length ? Math.round(100 * r.filter(function (h) { return h.ok; }).length / r.length) : null, placing: !!raw && s.placing };
    });
  }
  function setLevel(kidId, level, storage) {
    var kid = kidById(kidId); if (!kid) return null;
    storage = storage !== undefined ? storage : defaultStorage();
    if (!storage) return null;
    var band = rangeFor(kid), raw = null;
    try { raw = JSON.parse(storage.getItem(stateKey(kid.id)) || "null"); } catch (_) {}
    var s = cleanState(raw, band);
    s.level = clamp(parseInt(level, 10) || s.level, 1, band.cap);
    s.best = Math.max(s.best || 0, s.level); s.placing = false; s.since = 0; s.missRun = 0; s.downFrom = null; s.day = null;
    if (kid.start) s.boost = clamp(kid.start, band.start, band.cap);
    try { storage.setItem(stateKey(kid.id), JSON.stringify(s)); } catch (_) { return null; }
    return s.level;
  }
  function currentKid(storage) {
    storage = storage !== undefined ? storage : defaultStorage();
    try { var id = storage && storage.getItem(CURRENT_KEY); return kidById(id) ? id : null; } catch (_) { return null; }
  }
  function setKid(id, storage) {
    if (!kidById(id)) return false;
    storage = storage !== undefined ? storage : defaultStorage();
    try { if (storage) storage.setItem(CURRENT_KEY, id); } catch (_) {}
    return true;
  }
  var hasDom = typeof document !== "undefined" && typeof window !== "undefined";
  var CSS = [
    ".gq-layer{position:fixed;inset:0;z-index:2147483000;pointer-events:none;font-family:'Pretendard Variable',Pretendard,system-ui,-apple-system,sans-serif;}",
    ".gq-layer[hidden]{display:none}",
    ".gq-panel{pointer-events:auto;position:absolute;left:50%;top:var(--gq-top,calc(60px + env(safe-area-inset-top)));transform:translateX(-50%);",
    "width:min(calc(100vw - 24px),var(--gq-width,520px));max-height:calc(100vh - var(--gq-top-num,72px) - 8px);max-height:calc(100dvh - var(--gq-top-num,72px) - 8px);overflow-y:auto;box-sizing:border-box;",
    "padding:clamp(12px,2.6vmin,22px) clamp(14px,3vmin,22px);border:1px solid rgba(255,255,255,.24);border-radius:26px;background:var(--gq-bg,rgba(12,18,58,.96));color:var(--gq-text,#fff);text-align:center;",
    "box-shadow:0 14px 40px rgba(0,0,0,.35);-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;}",
    ".gq-panel *{box-sizing:border-box}",
    ".gq-kicker{margin:0 0 4px;font-size:15px;font-weight:800;line-height:1.35;color:var(--gq-accent,#ffd95a);word-break:keep-all}",
    ".gq-kicker:empty{display:none}",
    ".gq-pic{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 10px;margin:-4px 0 12px}.gq-pic[hidden]{display:none}" +
    ".gq-pic .g{display:grid;grid-template-columns:repeat(5,auto);gap:4px;padding:6px;border-radius:14px;background:rgba(255,255,255,.1)}" +
    ".gq-pic .d{width:clamp(16px,4.6vmin,26px);height:clamp(16px,4.6vmin,26px);border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6b0,#ffc531 55%,#e08a00);box-shadow:0 2px 0 rgba(0,0,0,.25)}" +
    ".gq-pic .q{display:grid;place-items:center;min-width:clamp(40px,10vmin,58px);height:clamp(40px,10vmin,58px);border:3px dashed var(--gq-accent,#ffd84a);border-radius:14px;font-size:clamp(22px,6vmin,34px);font-weight:900;color:var(--gq-accent,#ffd84a)}" +
    ".gq-pic .o{font-size:clamp(24px,6.4vmin,38px);font-weight:900;color:var(--gq-text,#fff)}" +
    ".gq-formula{margin:6px 0 12px;font-size:clamp(24px,min(6.4vw,7vh),40px);font-weight:900;line-height:1.25;letter-spacing:-.02em;color:var(--gq-text,#fff);word-break:keep-all}",
    ".gq-hint{margin:-4px 0 10px;font-size:14px;font-weight:700;color:var(--gq-sub,#cfd8ff);word-break:keep-all}",
    ".gq-hint:empty{display:none}",
    ".gq-choices{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}",
    ".gq-choices.gq-kids{grid-template-columns:repeat(2,1fr)}",
    ".gq-btn{min-height:var(--gq-btn-h,72px);margin:0;padding:6px 4px;border:0;border-radius:18px;background:var(--gq-button,#fff);color:var(--gq-button-text,#17225c);font:inherit;font-weight:900;font-size:clamp(26px,min(6vw,6.5vh),36px);line-height:1.1;cursor:pointer;transition:opacity .2s,filter .2s;}",
    ".gq-btn:active{transform:translateY(2px)}",
    ".gq-btn:focus-visible{outline:4px solid var(--gq-accent,#ffd95a);outline-offset:2px}",
    ".gq-btn.gq-no{background:var(--gq-no,#56608f);color:#aeb7dd}",
    ".gq-btn.gq-ok{background:var(--gq-ok,#7dffb0);color:#06361c}",
    ".gq-panel.gq-locked .gq-btn{opacity:.85}",
    ".gq-say{min-height:24px;margin:8px 0 0;font-size:16px;font-weight:700;line-height:1.4;color:var(--gq-sub,#dfe5ff);word-break:keep-all}"
  ].join("\n");
  var layer = null, panel = null, els = {};
  function ensureDom() {
    if (!hasDom) throw new Error("GameQuiz: 화면(document)이 없어요");
    if (layer && layer.isConnected) return;
    if (!document.getElementById("gq-style")) {
      var st = document.createElement("style"); st.id = "gq-style"; st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    layer = document.createElement("div"); layer.className = "gq-layer"; layer.hidden = true;
    panel = document.createElement("section"); panel.className = "gq-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-live", "polite");
    els.kicker = document.createElement("p"); els.kicker.className = "gq-kicker";
    els.formula = document.createElement("p"); els.formula.className = "gq-formula";
    els.pic = document.createElement("div"); els.pic.className = "gq-pic"; els.pic.hidden = true; els.pic.setAttribute("aria-hidden", "true");
    els.hint = document.createElement("p"); els.hint.className = "gq-hint";
    els.choices = document.createElement("div"); els.choices.className = "gq-choices";
    els.say = document.createElement("p"); els.say.className = "gq-say";
    panel.append(els.kicker, els.formula, els.pic, els.hint, els.choices, els.say);
    layer.appendChild(panel);
    ["pointerdown", "touchstart", "mousedown"].forEach(function (t) {
      panel.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
    });
    (document.body || document.documentElement).appendChild(layer);
  }
  var THEME_VARS = { bg: "--gq-bg", accent: "--gq-accent", text: "--gq-text", sub: "--gq-sub", button: "--gq-button", buttonText: "--gq-button-text", ok: "--gq-ok", no: "--gq-no", top: "--gq-top", width: "--gq-width" };
  function applyTheme(theme) {
    for (var k in THEME_VARS) panel.style.removeProperty(THEME_VARS[k]);
    panel.style.removeProperty("--gq-top-num");
    if (!theme) return;
    for (var key in theme) if (THEME_VARS[key] && theme[key] != null) panel.style.setProperty(THEME_VARS[key], String(theme[key]));
    if (typeof theme.top === "number") { panel.style.setProperty("--gq-top", theme.top + "px"); panel.style.setProperty("--gq-top-num", theme.top + "px"); }
  }
  var LOCK_MS = 700;
  var guard = null, keyHooked = false;
  function hookKeys() {
    if (keyHooked || !hasDom) return; keyHooked = true;
    window.addEventListener("keydown", function (e) {
      if (!guard || e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || performance.now() < guard.armAt) return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= guard.buttons.length) {
        if (session?.kind === "ask" && !panel.contains(document.activeElement)) return;
        e.preventDefault(); e.stopPropagation();
        var b = guard.buttons[n - 1];
        if (!b.disabled) guard.onPick(b, n - 1);
      }
    }, true);
  }
  function arm(buttons, onPick) {
    hookKeys();
    var g = guard = { armAt: performance.now() + LOCK_MS, buttons: buttons, onPick: onPick, down: null };
    panel.classList.add("gq-locked");
    setTimeout(function () { if (guard === g) panel.classList.remove("gq-locked"); }, LOCK_MS);
    buttons.forEach(function (b, i) {
      b.addEventListener("keydown", function (e) {
        if ((e.key === "Enter" || e.key === " ") && (e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || performance.now() < g.armAt)) e.preventDefault();
      });
      b.addEventListener("pointerdown", function (e) { g.down = guard === g && performance.now() >= g.armAt ? { b: b, id: e.pointerId } : null; });
      b.addEventListener("pointerup", function (e) {
        var d = g.down; g.down = null;
        if (guard !== g || !d || d.b !== b || d.id !== e.pointerId || performance.now() < g.armAt || b.disabled) return;
        var at = document.elementFromPoint(e.clientX, e.clientY);
        if (at && !b.contains(at)) return;
        onPick(b, i);
      });
      b.addEventListener("pointercancel", function () { g.down = null; });
      b.addEventListener("click", function (e) {
        if (e.detail === 0 && guard === g && !b.disabled && performance.now() >= g.armAt) onPick(b, i);
      });
    });
  }
  function disarm() { guard = null; if (panel) panel.classList.remove("gq-locked"); }
  function makeButtons(labels, extraClass) {
    els.choices.innerHTML = "";
    els.choices.className = "gq-choices" + (extraClass ? " " + extraClass : "");
    return labels.map(function (label) {
      var b = document.createElement("button"); b.type = "button"; b.className = "gq-btn"; b.textContent = String(label);
      els.choices.appendChild(b); return b;
    });
  }
  function readPass(storage) {
    try {
      var p = JSON.parse(storage.getItem(PASS_KEY) || "null");
      return p && typeof p === "object" && !Array.isArray(p) ? p : null;
    } catch (_) { return null; }
  }
  function dayOf(ms) { var d = new Date(ms); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function passUsable(p, now) {
    if (!p || typeof p.until !== "number" || !isFinite(p.until)) return false;
    if (p.free === true && p.day === dayOf(now)) return false;
    return p.until > now;
  }
  function writePass(storage, p) { try { storage.setItem(PASS_KEY, JSON.stringify(p)); return true; } catch (_) { return false; } }
  function lendPlayTime(storage, now) {
    storage = storage !== undefined ? storage : defaultStorage();
    now = now != null ? now : Date.now();
    if (!storage) return null;
    var p = readPass(storage);
    if (!passUsable(p, now)) return null;
    p.until += PASS_LEND_MS;
    return writePass(storage, p) ? { at: now, storage: storage } : null;
  }
  function settlePlayTime(lend, now) {
    if (!lend || lend.done) return;
    lend.done = true;
    now = now != null ? now : Date.now();
    var used = Math.min(PASS_LEND_MS, Math.max(0, now - lend.at)), back = PASS_LEND_MS - used;
    if (back <= 0) return;
    var p = readPass(lend.storage);
    if (!p || typeof p.until !== "number" || !isFinite(p.until) || (p.free === true && p.day === dayOf(now))) return;
    p.until -= back;
    writePass(lend.storage, p);
  }
  var lend = null, lendHooked = false, lendOn = true;
  function openLend() {
    settlePlayTime(lend); lend = lendOn ? lendPlayTime() : null;
    if (!lendHooked && hasDom) { lendHooked = true; window.addEventListener("pagehide", function () { settlePlayTime(lend); lend = null; }); }
  }
  function closeLend() { settlePlayTime(lend); lend = null; }
  var session = null;
  var closeTimer = 0;
  function show() { layer.hidden = false; }
  function picTokens(text, age) {
    if (!(age > 0) || age > 6) return null;
    text = String(text || "").replace(/^(\d+)[은는] (\d+)[과와] [□?]$/, "$2 + ? = $1")
      .replace(/^(\d+)[과와] (\d+)[을를] 모으면 [□?]$/, "$1 + $2 = ?");
    var t0 = String(text || "").replace(/\b(and|make|take away)\b/gi, " ");
    if (/[^0-9\s+−=?□-]/.test(t0.replace(/\.\s*$/, ""))) return null;
    var raw = String(text).match(/\d+|[?□]|[+−-]|=|\band\b|\bmake\b|\btake away\b/gi) || [];
    var toks = raw.map(function (t) { t = t.toLowerCase(); return t === "and" ? "+" : t === "make" ? "=" : (t === "-" || t === "take away") ? "−" : t === "□" ? "?" : t; });
    if (!/^(\d+|\?)([+−](\d+|\?))+=(\d+|\?)$/.test(toks.join("")) || toks.indexOf("?") < 0) return null;
    if (toks.some(function (t) { return /^\d+$/.test(t) && +t > 10; })) return null;
    return toks;
  }
  function picAid(text, kid) {
    var box = els.pic; box.hidden = true; box.textContent = "";
    var toks = kid ? picTokens(text, kid.age) : null; if (!toks) return;
    toks.forEach(function (t) {
      var el = document.createElement("span");
      if (/^\d+$/.test(t)) { el.className = "g"; for (var i = 0; i < +t; i++) { var d = document.createElement("i"); d.className = "d"; el.appendChild(d); } }
      else if (t === "?") { el.className = "q"; el.textContent = "?"; }
      else { el.className = "o"; el.textContent = t; }
      box.appendChild(el);
    });
    box.hidden = false;
  }
  var backFocus;
  function hide() {
    if (!layer) return;
    var previous = backFocus && panel.contains(document.activeElement) && backFocus;
    backFocus = null;
    layer.hidden = true;
    panel.removeAttribute?.("aria-describedby");
    if (previous) previous.focus?.({preventScroll:true});
  }
  var quizCache = {};
  function quizFor(kidId) { if (!quizCache[kidId]) quizCache[kidId] = forKid(kidId); return quizCache[kidId]; }
  function ask(opts) {
    opts = opts || {};
    ensureDom();
    close();
    var kidId = kidById(opts.kid) ? opts.kid : (currentKid() || defaultKid().id);
    var q = opts.quiz || quizFor(kidId);
    var problem = q.next({ pace: opts.pace });
    var resolveFn;
    var promise = new Promise(function (res) { resolveFn = res; });
    var s = session = { kind: "ask", kid: kidId, problem: problem, firstTry: true, done: false, resolve: resolveFn };
    openLend();
    applyTheme(opts.theme);
    els.kicker.textContent = opts.title || "";
    els.formula.textContent = (uiText.textFor && (function () { try { return uiText.textFor(problem); } catch (_) { return null; } })()) || problem.text; els.formula.textContent = els.formula.textContent.replace(/([a-z])-([a-z])/g, "$1\u2011$2");
    if (root.ZMathHint?.display) els.formula.textContent = root.ZMathHint.display(els.formula.textContent);
    picAid(els.formula.textContent, kidById(kidId));
    if (root.ZZRead) { var zzS = session; setTimeout(function () { if (session === zzS && !zzS.done) root.ZZRead.say(els.formula.textContent); }, 500); }
    els.hint.textContent = opts.hint || "";
    if (problem.track && !problem.review) { var cue = root.ZPlacement.cue(problem.track, problem.text); if (cue) els.hint.textContent = cue; }
    els.say.textContent = "";
    var values = problem.choices.slice();
    var buttons = makeButtons(values);
    var ko = document.documentElement.lang === "ko";
    els.choices.setAttribute("data-keys", ko ? "왼쪽부터 1, 2, 3 키" : "Keys 1, 2, 3 from left to right");
    buttons.forEach(function (b, i) {
      b.setAttribute("aria-keyshortcuts", String(i + 1));
      b.setAttribute("aria-label", b.textContent + (ko ? ", " + (i + 1) + "번 키" : ", key " + (i + 1)));
    });
    function clearShortcut(b) {
      b.removeAttribute("aria-keyshortcuts");
      b.removeAttribute("aria-label");
    }
    panel.setAttribute("aria-label", uiText.aria || "수학 문제");
    show();
    els.formula.id = "gq-question";
    panel.setAttribute("aria-describedby", els.formula.id);
    panel.tabIndex = -1;
    backFocus = document.activeElement;
    panel.focus?.({preventScroll:true});
    arm(buttons, function (b, i) {
      if (session !== s || s.done || b.disabled) return;
      if (s.firstMs == null && guard) s.firstMs = Math.max(0, performance.now() - guard.armAt);
      if (Number(values[i]) !== Number(problem.answer)) {
        var hadFocus = document.activeElement === b;
        if (s.firstTry) s.growth = q.record(problem, false, { ms: s.firstMs, pick: Number(values[i]) });
        if (opts.retryTitle) els.kicker.textContent = opts.retryTitle;
        s.firstTry = false; b.disabled = true; b.classList.add("gq-no");
        clearShortcut(b);
        if (hadFocus) buttons.find(function (x) { return !x.disabled; })?.focus();
        els.say.textContent = opts.retryText || uiText.retry || "괜찮아요. 천천히 다시 골라 봐요.";
        if (uiText.textFor && root.QuizEN && root.QuizEN.explain) {
          var help = root.QuizEN.explain(problem);
          if (help) els.hint.textContent = help;
        }
        var clue = root.ZMathHint?.(problem, values[i]);
        if (clue) {
          if (clue.frame) els.pic.hidden = true;
          root.ZMathHint.show(els.hint, clue);
        } else {
          var hint = root.ZPlacement?.picture(problem.text);
          if (hint) els.hint.textContent = hint;
        }
        if (typeof opts.onWrong === "function") { try { opts.onWrong({ problem: problem, value: values[i] }); } catch (_) {} }
        return;
      }
      s.done = true; disarm();
      b.classList.add("gq-ok");
      buttons.forEach(function (x) { x.disabled = true; clearShortcut(x); });
      els.choices.removeAttribute("data-keys");
      null
      root.ZZRead?.hush();
      var growth = s.firstTry ? q.record(problem, true, { ms: s.firstMs }) : s.growth;
      var result = { firstTry: s.firstTry, correct: true, problem: problem, growth: growth, kid: kidId };
      var msg = "";
      if (typeof opts.onCorrect === "function") { try { msg = opts.onCorrect(result) || ""; } catch (_) {} }
      els.say.textContent = msg || (s.firstTry ? uiText.ok || "정답!" : uiText.okRetry || "정답! 잘했어요.");
      var delay = opts.closeDelay != null ? opts.closeDelay : 650;
      closeTimer = setTimeout(function () {
        if (session !== s) return;
        session = null; hide(); closeLend();
        if (typeof opts.onDone === "function") { try { opts.onDone(result); } catch (e) { setTimeout(function () { throw e; }); } }
        s.resolve(result);
      }, delay);
    });
    return promise;
  }
  function pickKid(opts) {
    opts = opts || {};
    ensureDom();
    close();
    var resolveFn;
    var promise = new Promise(function (res) { resolveFn = res; });
    var s = session = { kind: "pick", problem: null, done: false, resolve: resolveFn };
    openLend();
    applyTheme(opts.theme);
    els.kicker.textContent = opts.kicker || "";
    els.formula.textContent = opts.title || "누가 해요?";
    els.pic.hidden = true; els.hint.textContent = opts.hint || "";
    els.say.textContent = "";
    var buttons = makeButtons(KIDS.map(function (k) { return k.name; }), "gq-kids");
    var now = currentKid();
    buttons.forEach(function (b, i) { b.setAttribute("aria-pressed", String(KIDS[i].id === now)); });
    panel.setAttribute("aria-label", "누가 하는지 고르기");
    show();
    arm(buttons, function (b, i) {
      if (session !== s || s.done) return;
      s.done = true; disarm();
      var id = KIDS[i].id; setKid(id);
      b.classList.add("gq-ok"); buttons.forEach(function (x) { x.disabled = true; });
      closeTimer = setTimeout(function () {
        if (session !== s) return;
        session = null; hide(); closeLend();
        if (typeof opts.onPick === "function") { try { opts.onPick(id); } catch (e) { setTimeout(function () { throw e; }); } }
        s.resolve(id);
      }, opts.closeDelay != null ? opts.closeDelay : 250);
    });
    return promise;
  }
  function isOpen() { return !!session; }
  function close() {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = 0; }
    session = null; disarm(); hide(); closeLend(); if (root.ZZRead) root.ZZRead.hush();
  }
  function peek() {
    if (!session) return null;
    return { kind: session.kind, kid: session.kid || null, text: session.problem ? session.problem.text : null, answer: session.problem ? session.problem.answer : null, level: session.problem ? session.problem.level : null, slot: session.problem ? session.problem.slot || null : null, armIn: guard ? Math.round(guard.armAt - performance.now()) : 0 };
  }
  function panelElement() { return panel; }
  var uiText = {};
  function configure(opts) {
    opts = opts || {};
    if (typeof opts.textFor === "function") uiText.textFor = opts.textFor;
    if (opts.ui) { for (var k in opts.ui) if (Object.prototype.hasOwnProperty.call(opts.ui, k)) uiText[k] = opts.ui[k]; }
    var list = freezeKids(opts.profiles);
    if (list) { KIDS = list; api.KIDS = KIDS; quizCache = {}; }
    if (opts.voice === false) api.voiceEnabled = false;
    if (opts.playPass === false) { lendOn = false; closeLend(); }
    return api;
  }
  var api = {
    KIDS: KIDS, CURRENT_KEY: CURRENT_KEY, HUB_KEY: HUB_KEY, LOCK_MS: LOCK_MS,
    stateKey: stateKey, kidById: kidById, bandForAge: bandForAge, rangeFor: rangeFor, fallbackProblem: fallbackProblem,
    TUNE: TUNE, ADAPT_V: ADAPT_V, buildChoices: buildChoices, cleanState: cleanState,
    PASS_KEY: PASS_KEY, PASS_LEND_MS: PASS_LEND_MS, lendPlayTime: lendPlayTime, settlePlayTime: settlePlayTime,
    forKid: forKid, currentKid: currentKid, setKid: setKid, levels: levels, setLevel: setLevel,
    picTokens: picTokens, ask: ask, pickKid: pickKid, isOpen: isOpen, close: close, peek: peek, panel: panelElement, configure: configure,
    voiceEnabled: true
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.GameQuiz = api;
})(typeof window !== "undefined" ? window : globalThis);
