/* 12-23 Pizza Street: the number line, and what the morning is for (Gemini wide -> Astra deep; one walk a morning is ours).
   Seven houses stand in a row, their numbers go up by the same step. The pup hops along with the finger and knocks where the clue says.
   A morning after a finished adventure there are paw prints on the street: three clues, and at the third door something for a secret party
   comes out. Fourteen mornings, and the party turns out to be for the child. A missed day costs nothing: the next clue waits. */
(function () {
  "use strict";
  var KEY = "zizzan:street:v1", N = 3, HOUSES = 7, HOME = 3;   // HOME = the pizzeria, house four: a walk starts there

  /* ---------- the sums, without a page (tests/street_rules.test.cjs) ----------
     House i (0 to 6) has the number (from + i × unit) ÷ den. "jump" = so many houses from here, "find" = the house with this number.
     12-24 Steps 7 to 12, for ages 9 to 12: over = a door on the other side of a multiple of this is asked first, look = how far away the
     second known house of a jump is, mix = fractions and decimals by turns and the clue in the other way of writing, far = known houses 4 to 6 apart. */
  var SPEC = {
    paws: { step: 1, ask: "jump", unit: [1], from: function () { return 1; } },
    cross: { step: 2, ask: "jump", unit: [1], from: function (u, rng) { return 10 * int(rng, 2, 9) - int(rng, 2, 4); } },
    hundred: { step: 2, ask: "jump", unit: [1], from: function (u, rng) { return 100 * int(rng, 1, 9) - int(rng, 2, 4); } },
    twos: { step: 3, ask: "find", unit: [2], gap: 1, from: function (u, rng) { return 2 * int(rng, 3, 20); } },
    fives: { step: 3, ask: "find", unit: [5], gap: 1, from: function (u, rng) { return 5 * int(rng, 0, 12); } },
    tens: { step: 3, ask: "find", unit: [10], gap: 1, from: function (u, rng) { return 10 * int(rng, 1, 14); } },
    hundreds: { step: 3, ask: "find", unit: [100], gap: 1, from: function (u, rng) { return 100 * int(rng, 1, 3); } },
    gap2: { step: 4, ask: "find", unit: [4, 6, 20, 25, 50], gap: 2, from: function (u, rng) { return u * int(rng, 0, 3); } },
    gap3: { step: 4, ask: "find", unit: [3, 4, 20, 30, 50], gap: 3, from: function (u, rng) { return u * int(rng, 0, 3); } },
    gap4: { step: 4, ask: "find", unit: [5, 15, 20, 25], gap: 4, from: function (u, rng) { return u * int(rng, 0, 3); } },
    half: { step: 5, ask: "find", unit: [5], den: 10, one: 2, from: function () { return 0; } },
    quarter: { step: 5, ask: "find", unit: [25], den: 100, one: 4, from: function () { return 0; } },
    tenths: { step: 5, ask: "find", unit: [1], den: 10, gap: 2, from: function (u, rng) { return 10 * int(rng, 1, 5) - int(rng, 2, 4); } },
    thirds: { step: 5, ask: "find", unit: [1], den: 3, one: 3, frac: 1, from: function () { return 0; } },
    fourths: { step: 5, ask: "find", unit: [1], den: 4, one: 4, frac: 1, from: function () { return 0; } },
    sixths: { step: 5, ask: "find", unit: [1], den: 6, one: 6, frac: 1, from: function () { return 0; } },
    neg1: { step: 6, ask: "jump", unit: [1], zero: 1, from: function (u) { return -3 * u; } },
    neg5: { step: 6, ask: "jump", unit: [5], zero: 1, from: function (u) { return -3 * u; } },
    neg10: { step: 6, ask: "jump", unit: [10], zero: 1, from: function (u) { return -3 * u; } },
    dec1: { step: 7, ask: "jump", unit: [1, 2], den: 10, over: 10, look: 1, from: function (u, rng) { return 10 * int(rng, 1, 9) - u * int(rng, 2, 4) + int(rng, 0, u - 1); } },
    dec2: { step: 7, ask: "jump", unit: [1], den: 100, over: 10, look: 1, from: function (u, rng) { return 10 * int(rng, 11, 99) - int(rng, 2, 4); } },
    dec2find: { step: 7, ask: "find", unit: [1, 5], den: 100, gap: 2, from: function (u, rng) { return 100 * int(rng, 1, 9) - u * int(rng, 2, 4); } },
    big: { step: 8, ask: "jump", unit: [250, 500, 1000, 2500], over: 10000, look: 1, from: thousands },
    bigfind: { step: 8, ask: "find", unit: [250, 500, 1000, 2500], gap: 3, from: thousands },
    mixed2: { step: 9, ask: "jump", unit: [1, 3], den: 2, frac: 1, over: 2, look: 1, from: function (u, rng) { return int(rng, 1, 5); } },
    mixed3: { step: 9, ask: "jump", unit: [1, 2], den: 3, frac: 1, over: 3, look: 1, from: function (u, rng) { return int(rng, 1, 6); } },
    mixed4: { step: 9, ask: "jump", unit: [3], den: 4, frac: 1, over: 4, look: 1, from: function (u, rng) { return int(rng, 1, 8); } },
    mixed5: { step: 9, ask: "find", unit: [2, 3], den: 5, frac: 1, gap: 2, from: function (u, rng) { return int(rng, 1, 9); } },
    both4: { step: 10, ask: "find", unit: [1], den: 4, frac: 1, mix: 1, gap: 3, from: function (u, rng) { return int(rng, 0, 7); } },
    both5: { step: 10, ask: "find", unit: [1], den: 5, frac: 1, mix: 1, gap: 3, from: function (u, rng) { return int(rng, 0, 8); } },
    both8: { step: 10, ask: "find", unit: [1], den: 8, frac: 1, mix: 1, gap: 3, from: function (u, rng) { return int(rng, 0, 7); } },
    across: { step: 11, ask: "jump", unit: [3, 4, 6], over: 1e6, look: 2, from: function (u, rng) { return int(rng, 1, u - 1) - u * int(rng, 2, 4); } },
    across5: { step: 11, ask: "jump", unit: [5], over: 1e6, look: 2, from: function (u, rng) { return int(rng, 1, u - 1) - u * int(rng, 2, 4); } },
    below: { step: 11, ask: "find", unit: [3, 4, 6], gap: 3, from: function (u, rng) { return int(rng, 0, u - 1) - u * int(rng, 4, 6); } },
    far10: { step: 12, ask: "find", unit: [3, 4, 6, 7, 8], den: 10, far: 1, from: function (u, rng) { return -u * int(rng, 2, 4) + int(rng, 0, 1) * int(rng, 1, 2); } },
    far4: { step: 12, ask: "find", unit: [1, 3], den: 4, frac: 1, far: 1, from: function (u, rng) { return -int(rng, 2, 4) * u - int(rng, 0, 1); } },
    farboth: { step: 12, ask: "find", unit: [1], den: 4, frac: 1, mix: 1, far: 1, from: function (u, rng) { return -int(rng, 3, 7); } }
  };
  function thousands(u, rng) { return 10000 * int(rng, 1, 4) - u * int(rng, 2, 4) + (u > 250 ? int(rng, 0, 1) * u / 2 : 0); }
  var PLAN = { 6: ["paws"], 7: ["cross"], 8: ["hundred", "twos", "fives", "tens"], 9: ["hundreds", "gap2", "gap3", "dec1", "dec2", "dec2find"],
    10: ["gap4", "tenths", "quarter", "dec2", "dec2find", "big", "bigfind", "mixed2", "mixed3"], 11: ["sixths", "neg5", "bigfind", "mixed3", "mixed4", "mixed5", "both4", "both5", "both8", "across", "across5"],
    12: ["mixed4", "mixed5", "both5", "both8", "across", "across5", "below", "far10", "far4", "farboth"] };
  var HOPS = [[1, 2], [2, 4], [2, 6]];   // the hops grow through a round
  function int(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
  function pick(list, rng) { return list[Math.floor(rng() * list.length)]; }
  function byStep(step) { return Object.keys(SPEC).filter(function (k) { return SPEC[k].step === step; }); }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  /* The number on house i: { w, n, d } for a fraction, otherwise only text. other: on a street with fractions and decimals, the other way to write it. */
  function plate(p, i, other) {
    var v = p.from + i * p.unit, minus = v < 0 ? "−" : ""; v = Math.abs(v);
    if (!p.frac || p.mix && (i + p.mix + (other ? 1 : 0)) % 2) return { s: minus + String(Math.round(v / p.den * 1000) / 1000).replace(/^(\d+)(\d{3})$/, "$1,$2") };
    var w = Math.floor(v / p.den), r = v - w * p.den, k = gcd(r, p.den);
    return r ? { w: minus + (w || ""), n: r / k, d: p.den / k, s: minus + (w ? w + " " : "") + r / k + "/" + p.den / k } : { s: minus + w };
  }
  function line(kind, rng) { var s = SPEC[kind], u = pick(s.unit, rng); return { kind: kind, step: s.step, ask: s.ask, unit: u, from: s.from(u, rng), den: s.den || 1, frac: s.frac || 0, mix: s.mix ? int(rng, 1, 2) : 0 }; }
  function isWhole(p, k) { return (p.from + k * p.unit) % p.den === 0; }
  function same(p, k) { return isWhole(p, k) || isWhole(p, k - 2) && isWhole(p, k + 2); }   // on a mixed street: a door whose clue needs no other way of writing
  /* One clue. a = where the pup stands, i = first, second or third, end = the door the walk must reach (or -1). */
  function make(kind, rng, a, i, prev, end) {
    var s = SPEC[kind], p = prev && prev.kind === kind ? { kind: kind, step: s.step, ask: s.ask, unit: prev.unit, from: prev.from, den: prev.den, frac: prev.frac, mix: prev.mix } : line(kind, rng), hop = s.step > 6 && !i ? [2, 3] : HOPS[i], all = [], k, near = end >= 0 && i === 1 && s.ask === "jump" ? 1 : 0;   // near: leave more than one hop for the last clue, where the street allows it
    while (s.mix && end >= 0 && same(p, end)) p = line(kind, rng);   // the last door of a walk is given, so the street is chosen for it
    for (; !all.length; near--) for (k = 0; k < HOUSES; k++) {
      var far = Math.abs(k - a), left = Math.abs(k - end);
      if (k !== a && k !== end && (s.ask === "find" || far >= hop[0] && far <= hop[1]) && left > near) all.push(k);
    }
    if (s.step > 6) {   // the doors that ask for the idea of the step, where there are any
      var best = all.filter(function (h) { return s.mix && same(p, h) ? false : s.far ? h > 0 && h < 6 : !s.over || Math.floor((p.from + a * p.unit) / s.over) !== Math.floor((p.from + h * p.unit) / s.over); });
      if (best.length) all = best;
    }
    p.a = a; p.T = end >= 0 && i === N - 1 ? end : pick(all, rng);
    if (s.step === 1) p.known = [0, 1, 2, 3, 4, 5, 6];
    else if (s.look) { var to = p.T > a ? 1 : -1; p.known = [a, [-s.look, s.look, s.look + 1].map(function (n) { return a + n * to; }).filter(function (h) { return h >= 0 && h < HOUSES && h !== p.T; })[0]]; }
    else if (s.far || s.mix) {   // on a mixed street the clue and the two houses are never all written the same way
      var two = [], way = function (h, other) { return isWhole(p, h) ? "" : plate(p, h, other).d ? "f" : "d"; }, ask = way(p.T, 1);
      (s.far ? [[0, 6], [0, 5], [1, 6], [0, 4], [1, 5], [2, 6]] : [[0, 3], [1, 4], [2, 5], [3, 6]]).forEach(function (h) { if (h[0] !== p.T && h[1] !== p.T) two.push(h); });
      [function (h) { return !s.far || p.T > h[0] && p.T < h[1] || p.T % 6 === 0; }, function (h) { var x = ask + way(h[0]) + way(h[1]); return !s.mix || /f/.test(x) && /d/.test(x); }].forEach(function (ok) { var some = two.filter(ok); if (some.length) two = some; });
      p.known = pick(two, rng);
    }
    else if (s.ask === "jump") p.known = [a, s.zero ? HOME : a, a !== 0 && p.T !== 0 ? 0 : a !== 6 && p.T !== 6 ? 6 : HOME].filter(function (h) { return h !== p.T; });   // a second house shows how much one hop is worth
    else {   // two houses to read the step from, never the one that is asked
      var pairs = [], g1 = s.one || s.gap; for (k = 0; k + g1 < HOUSES; k++) if (k !== p.T && k + g1 !== p.T && (!s.one || k === 0)) pairs.push([k, k + g1]);
      p.known = pairs.length ? pick(pairs, rng) : [0, s.one, s.one * 2 < HOUSES ? s.one * 2 : s.one / 2].filter(function (h) { return h !== p.T; });
    }
    p.known = p.known.filter(function (h, n) { return p.known.indexOf(h) === n; }).sort();
    p.n = p.T - a;
    return p;
  }
  /* One reason at a time, the likeliest slip first. "" = right. */
  function judge(p, A) {
    if (A === p.T) return "";
    if (p.ask === "jump") {
      if (A === p.a) return "stay";
      if ((A - p.a) * p.n < 0) return "way";
      if (A === p.T - Math.sign(p.n)) return "start";   // counted the house the pup stands at as one
    }
    return A < p.T ? "less" : "more";
  }
  function round(kinds, rng, end) {
    var list = [], a = HOME;
    kinds.forEach(function (kind, i) { var p = make(kind, rng, a, i, list[i - 1], end === undefined ? -1 : end); list.push(p); a = p.T; });
    return list;
  }
  function kindsFor(age, rng) { var k = pick(PLAN[Math.max(6, Math.min(12, age | 0))] || PLAN[8], rng); return [k, k, k]; }   // one street, one row of numbers: all three clues share it

  // The other wrong house may miss a different digit than the one the pup learned.
  function deliveryHint(p, guess, say) {
    var op = "\u00a0" + p.op + "\u00a0", reversed = p.ans % 10 * 10 + Math.floor(p.ans / 10);
    if (guess % 10 !== p.ans % 10 && guess !== reversed) {
      var ones = (p.a % 10 + (p.kind === "borrow" ? 10 : 0)) + op + p.b % 10;
      if (p.kind === "carry") return say("What’s the ones digit of " + ones + "?", ones + "의 답에서 일의 자리는 뭘까요?");
      if (p.kind === "borrow") return say("Borrow a ten. How many ones? " + ones + " = ?", "십을 하나 빌려요. 일의 자리는? " + ones + " = ?");
      return say("Check the ones. " + ones + " = ?", "일의 자리를 봐요. " + ones + " = ?");
    }
    // A reversed house number needs its left digit first. Regroup before subtracting.
    var a = Math.floor(p.a / 10), b = Math.floor(p.b / 10), tens = a + op + b;
    if (p.kind === "carry") tens = a + (b ? op + b : "") + op + 1;
    if (p.kind === "borrow") tens = a + op + 1 + (b ? op + b : "");
    return say("Check the tens. " + tens + " = ?", "십의 자리를 봐요. " + tens + " = ?");
  }

  /* ---------- the walks ---------- */
  var DOORS = [2, 5, 7, 3, 1, 6, 4, 6, 1, 7, 3, 5, 2, 4], AFTER = [2, 5, 7, 3, 1, 6, 4];   // house numbers, 1 to 7
  function door(walk) { return walk < DOORS.length ? DOORS[walk] : AFTER[(walk - DOORS.length) % AFTER.length]; }
  function ms(d) { var m = /^(\d{4})-0?(\d{1,2})-0?(\d{1,2})$/.exec(typeof d === "string" ? d : ""); return m ? Date.UTC(+m[1], m[2] - 1, +m[3]) : NaN; }
  /* A walk is due when an adventure was finished on a day before today, on or after the day of the last walk. Never two on one day. */
  function due(state, awards, day) {
    var now = ms(day), last = state.last ? ms(state.last) : -Infinity;
    return !(last >= now) && !!awards && typeof awards === "object" && Object.keys(awards).some(function (k) { var d = ms(k); return d < now && d >= last; });
  }
  window.ZStreetRules = { make: make, judge: judge, round: round, plate: plate, plan: PLAN, door: door, due: due, walks: DOORS.length, steps: Object.keys(SPEC).reduce(function (o, k) { o[k] = SPEC[k].step; return o; }, {}), kinds: byStep, forAge: kindsFor };

  if (!window.HTMLDialogElement || !document.body || typeof window.ZActivityProgress !== "function") return;

  /* ---------- page ---------- */
  var ko = function () { return document.documentElement.lang === "ko"; }, t = function (en, kr, en10, kr10) { return ko() ? old && kr10 || kr : old && en10 || en; };   // the last two: the words from age 10 on, where the first ones are for a small child
  var read = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var old = false, plain = function (s) { return old ? s.replace(/([=:]\s[^\s가-힣a-z]+(\s\d+\/\d+)?)!$/, "$1").replace(/!/g, ".") : s; };   // from age 10 on: a calmer look (.older in bridge.css) and voice
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function whole(n) { return Number.isSafeInteger(n) && n > 0 ? n : 0; }
  var progress = window.ZActivityProgress(KEY, "doors"), load = progress.load;
  function spots(s) {
    var p = s.spots, out = {};
    if (p && typeof p === "object" && !Array.isArray(p)) Object.keys(p).forEach(function (k) { if (typeof p[k] === "string") out[k] = p[k]; });
    return out;
  }
  function won() { try { return JSON.parse(read("zizzan:welcome:v1")).awards; } catch (e) {} }
  function ready(awards) { return due(load(), awards || won(), today()); }
  // A lesson is independent of the prize walk. Looking it up never starts a walk or loads art.
  function order() { return window.ZBridge && window.ZTeach?.recall?.(); }
  /* What the lounge's window shows (village/lounge.js): the things on the square so far, how many of them it has shown before, and
     whether the next one waits: a walk is due now, or it will be tomorrow because today's adventure is finished. */
  function outside() {
    var s = load(), a = won(), day = today(), d = new Date(), next;
    d.setDate(d.getDate() + 1); next = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
    return { party: s.walk === DOORS.length && s.last === day,   // the day of the last walk
      fresh: s.walk > 0 && s.last === day && s.shown >= s.walk,   // today's walk has brought its thing
      have: Math.max(0, s.walk - 1, Math.min(s.walk, s.shown)), seen: s.seen,   // a thing nobody has seen come out of the door yet is not on the table
      wait: due(s, a, day) || !!a && typeof a === "object" && Object.keys(a).some(function (k) { return ms(k) === ms(day); }) && due(s, a, next) };
  }

  var box = document.createElement("dialog");
  box.id = "pizzastreet"; box.setAttribute("aria-labelledby", "stTitle"); box.setAttribute("data-noko", "");
  box.innerHTML = '<header class="br-top"><button type="button" class="br-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2 id="stTitle"></h2><span class="br-dots" role="img"></span></header>' +
    '<div class="st-view"><canvas tabindex="0" role="application" aria-describedby="stOrder"></canvas><p class="st-hid" id="stOrder"></p><input type="range" class="st-sr" min="1" max="7" step="1" tabindex="-1" aria-describedby="stOrder">' +
    '<div class="st-ticket" id="stTicket"><span aria-live="polite" aria-atomic="true"></span><b></b></div><div class="st-houses" role="group" aria-labelledby="stTicket" aria-describedby="stTalk"></div>' +
    '<div id="stPad" role="group" aria-labelledby="stTicket" aria-describedby="stTalk" hidden></div></div>' +
    '<div class="st-desk"><img class="st-pup" alt=""><p class="st-say" id="stTalk" role="status" aria-live="polite"></p><button type="button" class="st-go"></button><button type="button" id="stTurn" hidden></button></div>';
  document.body.appendChild(box);
  var q = function (s) { return box.querySelector(s); }, cv = q("canvas"), c = cv.getContext("2d"), say = q(".st-say"), who = q(".st-pup"), go = q(".st-go"), dots = q(".br-dots"), slide = q(".st-sr");
  var g = null, raf = 0, idle = 0, pics = {}, clips = {};
  var GOLD = "#f5b301", INK = "#143d38";
  function pic(src) {
    if (!pics[src]) { pics[src] = new Image(); pics[src].onload = function () { paint(); document.dispatchEvent(new Event("streetart")); }; pics[src].src = src; }
    return pics[src].complete && pics[src].naturalWidth ? pics[src] : null;
  }
  function sound(file, vol, rate) {
    if (read("zizzan:sound") === "0") return;
    try { var a = (clips[file] = clips[file] || new Audio("time-defenders/sfx/" + file + ".mp3")).cloneNode(); a.volume = vol || .5; a.playbackRate = rate || 1; a.play().catch(function () {}); } catch (e) {}
  }
  function tell(text, mood) { who.src = g.pup[mood === "no" ? "hm" : mood === "yes" ? "happy" : "sit"]; g.line = text; say.textContent = plain(text()); say.className = "st-say " + (mood || ""); }

  /* ---------- words ---------- */
  function many(p, n) { return plate({ from: 0, unit: p.unit, den: p.den, frac: p.frac }, n); }   // what n hops are worth
  function amount(p) { return many(p, Math.abs(p.n)).s; }
  function clue(p) { return p.ask === "jump" ? (p.n > 0 ? "+" : "−") + amount(p) : plate(p, p.T, 1).s; }
  function sum(p, h) { return plate(p, p.a).s + (h > p.a ? " + " : " − ") + many(p, Math.abs(h - p.a)).s; }   // from the pup's house to house h
  function two(p, h) { var a = plate(p, h).s, b = plate(p, h, 1).s; return a === b ? a : a + " = " + b; }   // 1/2 = 0.5 on a mixed street
  function close(s) { return s.replace(/ ([+−÷]) /g, "\u00a0$1\u00a0").replace(/ = /g, " =\u00a0").replace(/(\d) (\d+\/)/g, "$1\u00a0$2"); }   // a sum breaks only before its =
  /* Steps 7 to 12: the wish, the first miss (this house against the clue), the second miss (how to find what one hop is worth). */
  var UPPER = {
    wish: function (p) { return p.ask === "jump" ? t(sum(p, p.T) + ". Which house?", sum(p, p.T) + ", 어느 집일까?") : t("Which house is " + clue(p) + "?", "숫자 " + clue(p) + ", 어느 집일까?"); },
    miss: function (p, A) {
      if (p.ask === "jump") { var is = sum(p, A) + " = " + plate(p, A).s; return t("Here is " + is + ". Go " + clue(p) + "!", "여기는 " + is + ". " + clue(p) + "만큼 가야 해!"); }
      return A < p.T ? t("This is " + two(p, A) + ", less than " + clue(p) + ".", "여기는 " + two(p, A) + ". " + clue(p) + "보다 작아!") : t("This is " + two(p, A) + ", more than " + clue(p) + ".", "여기는 " + two(p, A) + ". " + clue(p) + "보다 커!");
    },
    hint: function (p) {
      if (p.ask === "jump") return t("Every hop is " + hop(p) + ". How many hops make " + amount(p) + "?", "한 칸에 " + hop(p) + "씩! 몇 칸 가야 " + amount(p) + "만큼일까?");
      var a = p.known[0], b = p.known[1], all = many(p, b - a).s, one = all + " ÷ " + (b - a) + " = " + hop(p) + (p.mix ? " = " + plate({ from: 0, unit: p.unit, den: p.den }, 1).s : "");
      return t(plate(p, a).s + " to " + plate(p, b).s + " is " + all + ". One hop: " + one, plate(p, a).s + "에서 " + plate(p, b).s + "까지 " + all + ". 한\u00a0칸은 " + one);
    }
  };
  function wish(p) {
    if (p.step > 6) return close(UPPER.wish(p));
    if (p.step === 1) return t("Follow the paw prints! Which door?", "발자국을 따라가! 어느 문일까?", "Which door do the paw prints lead to?", "발자국을 따라가면 어느 문일까?");
    if (p.step === 2) return p.n > 0 ? t("Find the house " + p.n + " more than " + plate(p, p.a).s + "!", plate(p, p.a).s + "보다 " + p.n + " 큰 집을 찾아!") : t("Find the house " + -p.n + " less than " + plate(p, p.a).s + "!", plate(p, p.a).s + "보다 " + -p.n + " 작은 집을 찾아!");
    if (p.ask === "jump") return t("From " + plate(p, p.a).s + ", go " + clue(p) + "!", plate(p, p.a).s + "에서 " + clue(p) + "만큼 가 봐!");
    return t("Find house " + clue(p) + "!", "숫자 " + clue(p) + ", 어느 집일까?");
  }
  function why(p, k, A) {
    if (k === "stay") return t("The pup must hop to another door!", "다른 문으로 뛰어가야 해!", "Move to another door first.", "먼저 다른 문으로 옮겨 가야 해.");
    if (k === "way") return p.step === 1 ? t("Look which way the paws go!", "발자국이 어느 쪽으로 가는지 봐!") : t("+ goes right, − goes left!", "+는 오른쪽, −는 왼쪽이야!");
    if (k === "start") return t("Hop first, then count 1!", "한 칸 뛰고 나서 1이야!", "Count 1 after the first move.", "한 칸 간 다음부터 1로 세어야 해.");
    if (p.step > 6) return close(UPPER.miss(p, A));
    var here = plate(p, A).s;
    if (p.ask === "find") return t("This is " + here + ". Look for " + clue(p) + "!", "여기는 " + here + "! " + clue(p) + ", 어디 있을까?");
    return A * p.n < p.T * p.n ? t("Not far enough! Count again.", "조금 더 가야 해! 다시 세어 봐.") : t("Too far! Count again.", "너무 멀리 갔어! 다시 세어 봐.");
  }
  function hop(p) { return plate({ from: 0, unit: p.unit, den: p.den, frac: p.frac }, 1).s; }
  /* The words lead on with the picture: first the slip, then the hops, at last the door. */
  function aid(p, k, n, A) {
    if (n < 2) return why(p, k, A);
    if (n > 2) return t("Knock where the red ring is!", "빨간 동그라미가 있는 문이야!");
    if (p.step > 6) return close(UPPER.hint(p));
    if (p.step === 1) return t("Count each hop: " + [1, 2, 3, 4, 5, 6].slice(0, Math.abs(p.n)).join(", ") + "!", "뛸 때마다 세어 봐: " + ["하나", "둘", "셋", "넷", "다섯", "여섯"].slice(0, Math.abs(p.n)).join(", ") + "!", "", "한 칸 갈 때마다 세어 봐: " + [1, 2, 3, 4, 5, 6].slice(0, Math.abs(p.n)).join(", "));
    return p.frac ? t(p.den + " hops make 1. Count them!", p.den + "칸을 가야 1이야. 세어 봐!") : t("Every hop is " + hop(p) + "!", "한 칸에 " + hop(p) + "씩이야!");
  }
  function cheer(p) {
    if (p.step > 6) return close(p.ask === "find" ? t("Here it is: " + two(p, p.T) + "!", "찾았다! 여기가 " + two(p, p.T) + "!", "", "맞았어. 이 집이야: " + two(p, p.T) + "!") : sum(p, p.T) + " = " + plate(p, p.T).s + "!");
    if (p.ask === "find") return t("Here it is: " + clue(p) + "!", "찾았다! 여기가 " + clue(p) + "!", "", "맞았어. 이 집이야: " + clue(p) + "!");
    return plate(p, p.a).s + (p.n > 0 ? " + " : " − ") + amount(p) + " = " + plate(p, p.T).s + "!";
  }
  var NAMES = [["Olive", "올리브"], ["Dough", "도우"], ["Roni", "로니"], ["Cheddar", "체다"]], GROWN = ["olive_sit", "dough_wag", "roni_nip", "cheddar_sit"];
  function guests() { return [1, 3, 0, 2].filter(function (id) { return id !== g.pup.id; }); }
  function gift(walk) {   // what comes out of the third door
    var n = function (i) { return t(NAMES[guests()[i]][0], NAMES[guests()[i]][1]); };
    return [
      t("A red tablecloth! What is it for?", "빨간 식탁보네! 어디에 쓸까?"),
      t("Little lamps! They are still dark.", "꼬마전구야! 아직 불은 안 켜져.", "", "줄에 달린 전구야. 아직 불은 안 켜져."),
      t("A giant empty tray! What goes on it?", "엄청 큰 빈 쟁반! 뭘 담을까?", "", "아주 큰 빈 쟁반이야. 뭘 담을까?"),
      t("Soft pizza dough! Is someone baking?", "말랑한 피자 반죽! 누가 굽나 봐.", "Pizza dough. Is someone baking?", "피자 반죽이야. 누가 피자를 구우려나 봐."),
      t("Four cushions! Who will sit there?", "방석이 네 개! 누가 앉을까?"),
      t("Three letters! Who are they for?", "편지가 세 통! 누구한테 갈까?"),
      t("The lamps are on! Someone is peeking!", "불이 켜졌다! 누가 내다보고 있어!"),
      t(n(0) + " got a letter and came!", n(0) + ": 편지 받고 왔어!"),
      t(n(1) + " is here too! What is it all for?", n(1) + ": 나도 왔어! 무슨 날이야?"),
      t("Fresh tomatoes! Almost ready.", "싱싱한 토마토! 거의 다 됐어."),
      t(n(2) + " came running!", n(2) + ": 나도 불렀지? 뛰어왔어!"),
      t("The lamps shine in every colour!", "전구가 알록달록 반짝여!", "", "전구가 여러 색으로 빛나."),
      t("A card! It says: For my teacher.", "카드다! “문제를 풀어 준 너에게”"),
      t("Surprise! The party was for YOU!", "짜잔! 전부 너를 위한 파티였어!", "All along, the party was for you.", "알고 보니 전부 너를 위한 파티였어.")
    ][walk] || t("Pizza delivered! Their lights go on.", "피자 배달 끝! 창문에 불이 켜졌어.");
  }
  /* What the pup says in the lounge on the morning of that walk: a hint at the thing behind the third door, never its name. */
  function delivering(walk) { return walk >= DOORS.length && walk < DOORS.length + HOUSES; }   // 12-25 after the party a pizza goes to each of the seven houses
  function hint(walk) {
    if (delivering(walk)) { var n = walk - DOORS.length; return n === HOUSES - 1 ? t("One last house to go! Let’s deliver its pizza!", "이제 마지막 집만 남았어! 배달 가자!") : t("Pizza time! Let’s deliver to our " + ["first", "second", "third", "fourth", "fifth", "sixth"][n] + " house!", "오늘은 " + ["첫", "두", "세", "네", "다섯", "여섯"][n] + " 번째 집에 배달 가자!"); }
    return [
      t("There are paw prints on Pizza Street!", "밤사이 피자 골목에 발자국이 생겼어!"),
      t("Clink, clink! What is that tiny sound?", "골목에서 딸랑딸랑 소리가 나. 이게 무슨 소리지?"),
      t("Something big and round rolled by last night!", "밤에 엄청 크고 둥근 게 굴러갔어. 뭘까?"),
      t("White powder on the street! Sniff, sniff…", "골목에 하얀 가루가 떨어졌어. 킁킁, 뭐지?"),
      t("Who needs four cushions? Let’s find out!", "방석이 네 개나 필요한 손님은 누굴까?"),
      t("The red mailbox was rattling! What’s in it?", "빨간 우체통이 덜컹거렸어. 안에 뭐가 있지?"),
      t("I saw a window light up! Who’s there?", "깜깜한 골목에서 창문이 반짝했어. 누구지?"),
      t("My ears are tickling. Someone is coming!", "오늘은 누가 올 것 같아. 귀가 간질간질해!"),
      t("I hear footsteps again! Who is it this time?", "발소리가 또 들려! 이번엔 누굴까?"),
      t("Something red and round rolled away! After it!", "빨갛고 동글동글한 게 굴러갔어. 따라가 보자!"),
      t("Someone is running this way, really fast!", "멀리서 다다다 뛰는 소리가 나! 누가 이렇게 급하지?"),
      t("Is there a rainbow on the street? Let’s look!", "골목에 무지개가 떴나? 알록달록한 빛이 보여!"),
      t("Someone wrote something in secret. Who is it for?", "누가 밤새 몰래 뭘 썼어. 누구한테 주는 걸까?"),
      t("It smells so good today! You have to come!", "고소한 냄새가 솔솔 나! 오늘은 꼭 같이 가자!")
    ][walk < GIFTS.length ? walk : 0];
  }
  function thanks(more) {   // more: the line after it, which opens the deliveries. After the seventh delivery: the closing line.
    if (outside().have > DOORS.length) return t("The whole street is shining. All because of you!", "골목이 전부 환해졌어. 네 덕분이야!");
    if (more) return t("Tomorrow it’s our turn! Let’s bring pizza to all seven houses!", "내일부터는 우리가 배달할 차례야! 일곱 집에 피자를 나눠 주자!");
    return t("Surprise! The whole party was for YOU, for all the math you did!", "짜잔! 전부 너를 위한 파티였어! 문제를 풀어 줘서 고마워!");   // the lounge's line when the fourteenth thing is there
  }
  function describe(p) {   // the whole puzzle in words for a screen reader, every time
    var houses = g.seen.slice().sort().map(function (i) { return t("House " + (i + 1) + " has the number " + plate(p, i).s, (i + 1) + "번째 집은 " + plate(p, i).s); }).join(", ");
    return t("Seven houses in a row. ", "집 일곱 채가 나란히 있어요. ") + houses + ". " + t("The pup stands at house " + (g.v + 1) + ". ", "강아지는 " + (g.v + 1) + "번째 집 앞에 있어요. ") +
      (p.ask === "jump" ? t("Clue: from house " + (p.a + 1) + ", " + Math.abs(p.n) + (p.step === 1 ? " hops " : " in steps: ") + (p.step === 1 ? p.n > 0 ? "to the right." : "to the left." : clue(p) + "."), "단서: " + (p.a + 1) + "번째 집에서 " + (p.step === 1 ? (p.n > 0 ? "오른쪽" : "왼쪽") + "으로 " + Math.abs(p.n) + "칸." : clue(p) + ".")) : t("Clue: the number " + clue(p) + ".", "단서: 숫자 " + clue(p) + ".")) +
      (g.shown && g.shown.k && !g.busy ? " " + aid(p, g.slip, g.tries, g.sent[g.sent.length - 1]) : "") + (g.tries > 2 && !g.won ? t(" It is house " + (p.T + 1) + ".", " " + (p.T + 1) + "번째 집이에요.") : "") +
      (g.story && g.have === g.walk && g.i + (g.won ? 1 : 0) < N ? t(" Ribbons left on today’s parcel: ", " 오늘의 꾸러미에 남은 리본: ") + (N - g.i - (g.won ? 1 : 0)) + t(".", "개.") : "");
  }

  /* ---------- a delivery from the pup's notebook ----------
     A child can walk right past the ticket. It never takes a clue, a turn or a reward. */
  var receipt = q(".st-ticket"), houses = q(".st-houses"), ask = q("#stTurn"), pad = q("#stPad");
  function ticketMode(on) {
    box.classList.toggle("delivery", on);
    cv.inert = slide.disabled = q("#stOrder").hidden = on;
    if (!on) {
      houses.replaceChildren(); houses.hidden = false;
      ask.hidden = pad.hidden = true; box.classList.remove("writing");
      receipt.lastChild.removeAttribute("aria-live");
      go.removeAttribute("aria-describedby"); g.turn = null;
    }
  }
  function lesson() {
    var p = g.turn || g.ticket, a = p.a % 10, b = p.b % 10, tens = Math.floor(p.ans / 10), ones = p.ans % 10;
    if (g.turn && !p.done) return p.miss ? deliveryHint(p, p.miss, t) :
      t("Type your answer, then tap ✓.", "답을 쓰고 ✓를 눌러요.");
    if (!g.won && !g.sent.length) return t("I remember what you taught me! Which house gets this pizza?", "가르쳐 준 방법, 기억나요! 몇 번 집에 배달할까요?");
    if (!g.won) return deliveryHint(p, g.sent.at(-1), t);
    var work = a + "\u00a0" + p.op + "\u00a0" + b, line;
    if (p.kind === "carry") {
      work += "\u00a0=\u00a0" + (a + b);
      line = t(work + ". I carried one ten!", work + ". 십의 자리에 1을 올렸어요!");
    } else if (p.kind === "borrow") {
      work = (a + 10) + "\u00a0−\u00a0" + b + "\u00a0=\u00a0" + ones;
      line = t("I borrowed a ten. " + work + ".", "10을 빌려서 " + work + ".");
    } else if (p.kind === "swap") {
      line = t("Tens first, then ones. " + tens * 10 + " + " + ones + ".", "십의 자리부터 읽었어요. " + tens * 10 + " + " + ones + ".");
    } else {
      line = t("I checked the ones. " + work + " = " + ones + ".", "일의 자리를 다시 셌어요. " + work + " = " + ones + ".");
    }
    return g.turn ? line : line + t(" House " + p.ans + "!", " " + p.ans + "번 집이에요!");
  }
  function ticketWords() {
    var p = g.ticket, prev = p.taught, expr = function (s) { return s.a + " " + s.op + " " + s.b + " = "; };
    var names = NAMES[g.pup.id], name = names.includes(g.pup.name) ? t(names[0], names[1]) : g.pup.name;
    q("h2").textContent = t(name + "’s delivery", name + "의 피자 배달"); q(".br-x").setAttribute("aria-label", t("Back", "뒤로"));
    if (g.turn) return turnWords();
    var memory = receipt.firstChild;
    if (g.unsaved) memory.textContent = t("Couldn’t save. This may come back.", "저장하지 못해 또 나올 수 있어요.");
    else {
      // Let the child try first. Bring back the label from the board only after a choice.
      var tag = document.createElement("mark");
      tag.textContent = g.won || g.sent.length ? ZTeach.method(p.kind) :
        p.yesterday ? t("Yesterday", "어제 배운 식") : t("You taught me", "전에 배운 식");
      memory.replaceChildren(tag, " · " + expr(prev) + (prev.a + (prev.op === "+" ? prev.b : -prev.b)));
    }
    receipt.lastChild.textContent = expr(p) + (g.won ? p.ans : "?");
    Array.from(houses.children).forEach(function (b, i) {
      var n = p.choices[i]; b.setAttribute("aria-label", t("House " + n, n + "번 집"));
      b.disabled = g.won || n === g.sent.at(-1);
      b.classList.toggle("hit", g.won && n === p.ans);
    });
    tell(lesson, g.won ? "yes" : g.sent.length ? "no" : "");
    go.disabled = false;
    go.setAttribute("aria-describedby", g.unsaved ? "stTicket stTalk" : "stTalk");
    go.textContent = g.won ? g.story ? t("Start the walk", "산책 시작하기") : t("Done", "다 했어요") :
      g.story ? t("Skip to the walk", "산책 먼저 하기") : t("Skip to practice", "연습 먼저 하기");
    var onOffer = document.activeElement === ask;
    ask.hidden = !g.won || g.unsaved || !window.ZTeach.turn(p);
    if (!ask.hidden) ask.textContent = t("Try a new sum", "나도 한 문제");
    else if (onOffer) go.focus({ preventScroll: true });
    box.classList.toggle("delivered", g.won);
    paint();
  }
  function offer(ticket) {
    var last = window.ZTeach.tried(ticket);
    g.ticket = ticket; g.sent = last === null ? [] : [last]; g.won = false;
    ticketMode(true);
    houses.replaceChildren(...ticket.choices.map(function (n) {
      var b = document.createElement("button"); b.type = "button"; b.dataset.address = n; b.textContent = n; return b;
    }));
    ticketWords(); houses.querySelector("button:enabled").focus({ preventScroll: true });
  }
  function address(b) {
    if (g.won || b.disabled) return;
    var n = Number(b.dataset.address), p = g.ticket;
    if (n !== p.ans) {
      if (!g.sent.length) window.ZTeach.retry(p, n);
      g.sent = [n]; ticketWords(); sound("tap1", .3);
      if (g.keys) houses.querySelector("button:enabled").focus({ preventScroll: true });
      return;
    }
    g.won = true; g.unsaved = !window.ZTeach.deliver(p, g.sent.length > 0);
    ticketWords(); sound("win1", .5);
    play("deliver", calm.matches ? 0 : 850, function () { g.anim = null; });
    go.focus({ preventScroll: true });
  }

  // One optional sum. The house numbers and previous answers leave the screen before typing.
  function myTurn() {
    var p = window.ZTeach.turn(g.ticket);
    if (!p) { ask.hidden = true; go.focus({ preventScroll: true }); return; }
    g.turn = p; p.digits = ""; p.slots = "□□";
    ask.hidden = houses.hidden = true;
    if (!pad.children.length) {
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "erase", "0", "check"].forEach(function (value) {
        var key = document.createElement("button");
        key.type = "button"; key.dataset.digit = value;
        key.textContent = value === "check" ? "✓" : value === "erase" ? "⌫" : value;
        pad.append(key);
      });
    }
    pad.hidden = false;
    receipt.lastChild.setAttribute("aria-live", "polite");
    box.classList.add("writing");
    turnWords(); pad.firstChild.focus({ preventScroll: true });
  }
  function turnWords() {
    var p = g.turn, title = document.createElement("mark");
    title.textContent = p.done ? t("You got it!", "맞았어요!") : t("Your turn", "이번엔 내 차례");
    if (p.miss && !p.done) title.textContent = p.slots === "□□" ? t("Try both digits", "두 자리 다시") :
      p.slots[0] === "□" ? t("Just the tens", "십의 자리만") : t("Just the ones", "일의 자리만");
    if (p.unsaved) title.textContent = t("Not saved", "저장하지 못했어요");
    receipt.firstChild.replaceChildren(title);
    q('[data-digit="erase"]').setAttribute("aria-label", t("Erase a digit", "한 자리 지우기"));
    q('[data-digit="check"]').setAttribute("aria-label", t("Check my answer", "답 확인"));
    showDigits();
    tell(lesson, p.done ? "yes" : p.miss ? "no" : "");
    go.textContent = g.story ? t("Start the walk", "산책 시작하기") :
      p.done ? t("Done", "다 했어요") : t("Finish here", "여기까지 할래요");
    go.setAttribute("aria-describedby", "stTicket stTalk");
    box.classList.toggle("delivered", !!p.done);
    paint();
  }
  function filled(p) {
    var i = 0;
    return p.slots.replace(/□/g, function () { return p.digits[i++] || "□"; });
  }
  function showDigits() {
    var p = g.turn, typed = filled(p), line = receipt.lastChild;
    line.replaceChildren(p.a + " " + p.op + " " + p.b + " = ");
    for (var i = 0; i < 2; i++) {
      if (p.slots[i] === "□" || p.done) line.append(typed[i]);
      else {
        var kept = document.createElement("em");
        kept.textContent = typed[i]; line.append(kept);
      }
    }
    q('[data-digit="0"]').disabled = typed[0] === "□";
    q('[data-digit="erase"]').disabled = !p.digits;
    q('[data-digit="check"]').disabled = typed.includes("□");
  }
  function digit(value) {
    var p = g.turn;
    if (!p || p.done) return;
    if (value === "check") {
      if (filled(p).includes("□")) return;
      var n = Number(filled(p));
      p.unsaved = !window.ZTeach.answer(g.ticket, n, !!p.miss, p);
      p.done = n === p.ans;
      if (p.done) { pad.hidden = true; sound("win1", .5); }
      else {
        // Keep the matching place. If only the ones need work, 0 is a valid answer there.
        p.slots = Array.from(String(n), function (d, i) { return d === String(p.ans)[i] ? d : "□"; }).join("");
        p.miss = n; p.digits = ""; sound("tap1", .3);
      }
      turnWords();
      (p.done ? go : pad.firstChild).focus({ preventScroll: true });
      return;
    }
    var active = document.activeElement, typed = filled(p);
    if (value === "erase") p.digits = p.digits.slice(0, -1);
    else if (typed.includes("□") && (typed[0] !== "□" || value !== "0")) p.digits += value;
    showDigits();
    if (g.keys && !filled(p).includes("□")) q('[data-digit="check"]').focus({ preventScroll: true });
    else if (active?.disabled) pad.firstChild.focus({ preventScroll: true });
  }

  /* ---------- a round of three doors ---------- */
  function start(kinds, story, again) {   // again: the last walk's gift was never seen, the page was closed too soon. Its door opens once more.
    var s = load(), rng = Math.random, age = parseInt(read("zizzan:age"), 10) || 8, walk = again ? s.walk - 1 : s.walk;
    g = { i: again ? N - 1 : 0, pup: window.ZBridge.pup(), story: story || again, walk: walk, have: walk, list: round(kinds || kindsFor(age, rng), rng, story || again ? door(walk) - 1 : -1), x: HOME };
    var ticket = !kinds && order();
    if (ticket && ticket.pup === g.pup.id) {
      if (!again) return offer(ticket);
      g.afterGift = true;   // Show the earned parcel first, then deliver without repeating any clues.
    }
    next();
    if (again) { g.v = g.x = g.p.T; g.touched = g.busy = true; opened(true); }
  }
  function next() {
    if (box.classList.contains("delivery")) { cancelAnimationFrame(raf); ticketMode(false); box.classList.remove("delivered"); g.ticket = null; }
    var p = g.list[g.i];
    g.p = p; g.v = p.a; g.x = p.a; g.touched = false; g.tries = 0; g.sent = []; g.seen = p.known.slice(); g.busy = false; g.shown = null; g.anim = null; g.won = false; g.end = false; g.move = null;
    drop(); box.classList.toggle("up", p.step > 6); who.src = g.pup.sit; words(); tell(function () { return wish(p); }); draw();
  }
  function words() {
    q("h2").textContent = t("Pizza Street", "피자 골목"); q(".br-x").setAttribute("aria-label", t("Back", "뒤로"));
    go.textContent = g.end && g.afterGift ? t("Deliver a pizza", "피자 배달 가기") : g.end ? t("Done", "다 했어요") : g.won ? t("Next clue", "다음 단서") : t("Knock knock!", "똑똑!", "Check", "확인");
    dots.innerHTML = g.list.map(function (_, i) { return '<i class="' + (i < g.i || i === g.i && g.won ? "on" : i === g.i ? "now" : "") + '"></i>'; }).join("");
    dots.setAttribute("aria-label", t("Clue " + (g.i + 1) + " of " + N, "단서 " + N + "개 중 " + (g.i + 1) + "번째"));
    slide.value = g.v + 1; slide.setAttribute("aria-label", t("House", "집")); slide.setAttribute("aria-valuetext", t("House " + (g.v + 1) + " of 7", "일곱 집 중 " + (g.v + 1) + "번째") + (g.seen.indexOf(g.v) >= 0 ? ", " + plate(g.p, g.v).s : ""));
    q("#stOrder").textContent = describe(g.p);
    cv.setAttribute("aria-label", t("Street: the pup is at house " + (g.v + 1) + ". Left and right hop one house.", "골목: 강아지는 " + (g.v + 1) + "번째 집. 좌우 화살표로 한 집씩 뛰어요."));
  }
  function draw() { go.disabled = g.busy || !g.won && (!g.touched || g.sent.indexOf(g.v) >= 0); words(); paint(); }
  function set(v) {
    if (!g || g.busy || g.won) return;
    v = Math.max(0, Math.min(HOUSES - 1, v));
    if (v === g.v && g.touched) return;
    if (g.shown) { g.shown = null; var p = g.p; tell(function () { return wish(p); }); }
    if (v !== g.v) { g.move = { from: g.x, to: v, t: performance.now(), ms: Math.min(520, 190 * Math.abs(v - g.x)) || 1 }; sound("tap1", .2, .9 + v * .06); }
    if (calm.matches) { g.move = null; g.x = v; }
    g.touched = g.touched || v !== g.p.a; g.v = v; draw();
  }
  /* Knock: the door shakes, and opens or tells its number. */
  function check() {
    var p = g.p, A = g.v, k = judge(p, A), mine = g, last = !k && g.story && g.i === N - 1;
    drop();
    progress.record(box, !g.tries, !k, p.step, last ? g.walk : undefined);
    if (!g.tries) { try { if (window.ZMyPup) ZMyPup.solved(!k); } catch (e) {} window.ZBridge.mark("pizzastreet", p.step, !k); }
    g.sent.push(A); g.busy = true; g.shown = { k: k }; draw(); say.className = "st-say"; sound("tap1", .4, .6);
    play("knock", calm.matches ? 0 : 620, function () {
      if (g !== mine) return;
      if (g.seen.indexOf(A) < 0) g.seen.push(A);   // whoever is knocked at shows the number of the house
      if (k) { var n = ++g.tries; g.slip = k; tell(function () { return aid(p, k, n, A); }, "no"); sound("no1", .25); g.busy = false; g.anim = null; draw(); if (g.keys) cv.focus({ preventScroll: true }); return; }
      opened(last);
    });
  }
  function opened(last) {
    var p = g.p, mine = g;
    g.won = true; who.src = g.pup.happy; g.end = g.i === N - 1; tell(function () { return cheer(p); }, "yes"); sound("win1", .5);
    try { window.PupSounds && window.PupSounds.bark(g.pup.id, { volume: .5 }); } catch (e) {}
    play("win", calm.matches ? 350 : last ? 1900 : 900, function () {
      if (last) { g.have = g.walk + 1; progress.unwrapped(g.walk); tell(function () { return gift(mine.walk); }, "yes"); }
      g.busy = false; g.anim = null; draw(); if (g.keys) go.focus({ preventScroll: true });
    });
  }
  function play(kind, time, end) {
    cancelAnimationFrame(raf); var from = performance.now(), mine = g, still = calm.matches; g.anim = { kind: kind, t: time && !still ? 0 : 1 };
    (function frame() {
      if (g !== mine || !box.open) return;
      var u = time ? Math.min(1, (performance.now() - from) / time) : 1; g.anim.t = still ? 1 : u; paint();
      if (u < 1) raf = requestAnimationFrame(frame); else end();
    })();
  }

  /* ---------- drawing ---------- */
  /* The painted street, in its own pixels: where each house begins, its roof, two floors and ground floor, the doors (left and width in
     parts of the house) and the middles of the windows. A low screen leaves out one floor or both. */
  var ART = { cuts: [0, 221, 442, 657, 878, 1093, 1314, 1536], wide: 219.4, rows: [[0, 107], [107, 297], [297, 482], [482, 906]], doors: [[.317, .484], [.271, .475], [.237, .498], [.267, .484], [.284, .465], [.226, .475], [.23, .475]], top: 276, step: 12, plate: 252,
    panes: [.53, .502, .502, .502, .507, .498, .513], light: [[769, 679], [579, 489]], ground: .456 };
  function rows(floors) { return floors === 2 ? ART.rows : floors ? [ART.rows[0], ART.rows[2], ART.rows[3]] : [ART.rows[0], ART.rows[3]]; }
  function place(W, H) {   // the clue, the houses, the pavement with the pup, and in front of it the square where the party grows
    var wide = W / H > 1.15, ch = Math.max(38, Math.min(H * .14, 104)), hh, cell = Math.min(W, wide ? 940 : 760) / HOUSES, most = (H - ch) * (wide ? .58 : .5), floors = 2, tall;
    for (;; floors--) { tall = rows(floors).reduce(function (n, r) { return n + r[1] - r[0]; }, 0); if (!floors || cell * tall / ART.wide <= most * 1.12) break; }
    hh = Math.min(cell * tall / ART.wide, most); cell = Math.min(cell, hh * 1.28 * ART.wide / tall);
    var base = ch + 12 + hh + Math.max(0, H - ch - 12 - hh - cell * 4.6) * .4, size = Math.max(30, Math.min(cell * 1.5, (H - base) * .5, 150));
    return { x: (W - cell * HOUSES) / 2, cell: cell, hh: hh, base: base, ch: ch, pup: size, foot: base + size * .7, floors: floors, v: hh / tall };
  }
  function font(px) { c.font = "700 " + px + "px Fredoka,Pretendard,system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; }
  function number(o, x, y, w, h, col) {   // a number as large as its place allows; a fraction the way school writes it
    c.fillStyle = col; var size = h * (o.d ? .4 : .78), wide;
    var parts = function () { font(size); var a = Math.max(c.measureText(String(o.n)).width, c.measureText(String(o.d)).width) + size * .3; font(size * 1.5); return [a, o.w ? c.measureText(String(o.w)).width + size * .2 : 0]; };
    if (!o.d) { font(size); wide = c.measureText(o.s).width; if (wide > w) font(size * w / wide); c.fillText(o.s, x, y + size * .06); return; }
    var k = parts(); if (k[0] + k[1] > w) { size *= w / (k[0] + k[1]); k = parts(); }
    var mid = x + k[1] / 2; if (o.w) { font(size * 1.5); c.fillText(String(o.w), x - k[0] / 2, y + size * .08); }
    font(size); c.fillText(String(o.n), mid, y - size * .56); c.fillText(String(o.d), mid, y + size * .66); c.fillRect(mid - k[0] / 2, y - size * .05, k[0], Math.max(1.6, size * .11));
  }
  /* Steps 7 to 12 have long numbers. Would one be too small over its door, then every second sign hangs higher and all may be wider. */
  function tight(p, w, h) {
    return p.step > 6 && [0, 1, 2, 3, 4, 5, 6].some(function (i) {
      var o = plate(p, i), size = h * (o.d ? .4 : .78), wide; font(size);
      if (!o.d) return size * Math.min(1, w / c.measureText(o.s).width) < 15 && c.measureText(o.s).width > w;
      wide = Math.max(c.measureText(String(o.n)).width, c.measureText(String(o.d)).width) + size * .3; font(size * 1.5); wide += o.w ? c.measureText(o.w).width + size * .2 : 0; return size * Math.min(1, w / wide) < 12.5;
    });
  }
  function put(name, cx, foot, w, alpha) {   // a thing standing on its foot, w wide
    var im = pic("street/" + name + ".webp"); if (!im) return 0;
    var h = w * im.naturalHeight / im.naturalWidth; c.globalAlpha = alpha === undefined ? 1 : alpha; c.drawImage(im, cx - w / 2, foot - h, w, h); c.globalAlpha = 1; return h;
  }
  function dog(src, cx, foot, h, flip) {
    var im = pic(src); if (!im) return;
    var w = h * im.naturalWidth / im.naturalHeight; c.save(); c.translate(cx, foot); if (flip) c.scale(-1, 1); c.drawImage(im, -w / 2, -h, w, h); c.restore();
  }
  function shade(cx, y, w) { c.fillStyle = "#5b2f0a38"; c.beginPath(); c.ellipse(cx, y, w / 2, w * .1, 0, 0, 7); c.fill(); }
  function paw(cx, cy, s, turn, alpha) { var im = pic("village/paw.webp"); if (!im) return; c.save(); c.globalAlpha = alpha === undefined ? 1 : alpha; c.translate(cx, cy); c.rotate(turn || 0); c.drawImage(im, -s / 2, -s / 2, s, s); c.restore(); }
  function heart(x, y, k, al) {
    c.save(); c.globalAlpha = Math.max(0, al); c.translate(x, y); c.scale(k / 10, k / 10); c.fillStyle = "#ff5d7d"; c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 9);
    c.bezierCurveTo(-16, -3, -9, -14, 0, -6); c.bezierCurveTo(9, -14, 16, -3, 0, 9); c.stroke(); c.fill(); c.restore();
  }
  var LAMPS = ["#ff6b6b", "#ffd23f", "#4cc9f0", "#80ed99", "#c77dff", "#ff9f1c"], GIFTS = ["cloth", "lamps", "tray", "dough", "cushions", "letters", "", 0, 1, "tomatoes", 2, "lamps", "card", "pizza"];
  function present(walk, cx, foot, w) {   // what comes out of the third door, big
    var id = walk < GIFTS.length ? GIFTS[walk] : "heart";
    if (typeof id === "number") return dog("village/" + GROWN[guests()[id]] + ".webp", cx, foot, w * 1.1);
    if (id === "heart") return heart(cx, foot - w * .4, w * .32, 1);
    if (id === "card") return card(cx, foot - w * .34, w);
    if (id === "pizza") { var im = pic("village/pizza_pepperoni.webp"); if (im) c.drawImage(im, cx - w / 2, foot - w * .9, w, w * im.naturalHeight / im.naturalWidth); return; }
    if (id) put(id, cx, foot, w);
  }
  function card(cx, cy, w) {
    var h = w * .66; c.save(); c.translate(cx, cy); c.rotate(-.06); c.fillStyle = "#00000022"; c.beginPath(); c.roundRect(-w / 2 + 2, -h / 2 + 4, w, h, w * .07); c.fill();
    c.fillStyle = "#fffaf0"; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, w * .07); c.fill(); c.strokeStyle = "#f0a3b4"; c.lineWidth = Math.max(2, w * .03); c.stroke();
    heart(0, -h * .16, w * .1, 1); font(w * .17); c.fillStyle = "#a83246"; c.fillText(t("For you", "너에게"), 0, h * .27); c.restore();
  }
  /* What the walks so far have brought: k things. */
  function party(L, W, H, k, now, grand) {   // grand: the evening of the last walk, the table fills the picture. L.table: its width in the lounge's window
    var y0 = L.base + L.pup * .5, room = H - y0, tw = L.table || (grand ? Math.min(W * .56, H * .78, 560) : Math.min(W * .5, room * 1.02, 380)), mid = W / 2, foot = H - Math.max(6, room * .13), top = foot - tw * .37, i;
    if (room < 26 && !L.table) return;
    if (!L.table) [[0, g.box ? 0 : 1, 1.02], [.74, 5, .4], [-.74, 10, .42]].forEach(function (m) {   // chalk rings on the pavement: something is still to come here
      if (k >= m[1]) return; var cx = mid + m[0] * tw, r = m[2] * tw / 2, cy = foot - r * .3;
      c.strokeStyle = "#fffdf6"; c.lineWidth = Math.max(2, tw * .014); c.setLineDash([tw * .05, tw * .035]); c.beginPath(); c.ellipse(cx, cy, r, r * .42, 0, 0, 7); c.stroke(); c.setLineDash([]); font(r * .62); c.fillStyle = "#fffdf6"; c.fillText("?", cx, cy + r * .04);
    });
    if (!k) return;
    var come = [8, 9, 11], size = tw * .5, g3 = guests();
    for (i = 0; i < 3; i++) {   // the other three: on the seventh day only their ears show behind the table, later each sits at it
      var here = k >= come[i], peek = !here && k >= 7; if (!here && !peek) continue;
      var bob = calm.matches ? 0 : Math.sin(now / 420 + i * 2) * tw * .012, h = size * (g3[i] === 1 ? 1.18 : 1);
      dog("village/" + GROWN[g3[i]] + ".webp", mid + (i - 1) * tw * .37, (here ? top + tw * .13 : top + h * .62) + bob, h, i === 0);
    }
    var by = tw * (L.side || .74); shade(mid, foot, tw * 1.05); put("table", mid, foot, tw);
    if (k >= 5) { shade(mid + by, foot, tw * .34); put("cushions", mid + by, foot + 2, tw * .33); }
    if (k >= 10) { shade(mid - by, foot, tw * .36); put("tomatoes", mid - by, foot + 2, tw * .38); }
    if (k >= 3) put("tray", mid, top + tw * .13, tw * .46);
    if (k >= 14) { var im = pic("village/pizza_pepperoni.webp"), pw = tw * .4; if (im) c.drawImage(im, mid - pw / 2, top - tw * .125, pw, pw * .56); }
    else if (k >= 4) put("dough", mid, top + tw * .08, tw * .3);
    if (k >= 6 && k < 8) put("letters", mid - tw * .33, top + tw * .07, tw * .19);
    if (k >= 13 && !grand) card(mid + tw * .34, top - tw * .01, tw * .22);
  }
  function lamps(L, k, now) {   // across the street: dark on the second day, warm on the seventh, in colours on the twelfth
    if (k < 2) return;
    var x0 = L.x, x1 = L.x + L.cell * HOUSES, y = Math.max(L.hang || -1e4, L.base - L.hh + 112 * L.v), n = 14, at = function (u) { return [x0 + (x1 - x0) * u, y + Math.sin(u * Math.PI * 2 % Math.PI) * L.cell * .3]; }, i, p;
    c.strokeStyle = "#4a3524"; c.lineWidth = 2; c.beginPath(); for (i = 0; i <= 56; i++) { p = at(i / 56); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke();
    for (i = 0; i < n; i++) {
      p = at((i + .5) / n); var r = Math.max(3, L.cell * .075), on = k >= 7, col = k >= 12 ? LAMPS[i % LAMPS.length] : "#ffd97a", tw = calm.matches ? 1 : .75 + .25 * Math.sin(now / 300 + i * 1.7);
      bulb(p[0], p[1] + r, r, on ? col : "", tw);
    }
  }
  function bulb(x, y, r, col, glow) {   // no colour: dark
    if (col) { var s = c.createRadialGradient(x, y, 0, x, y, r * 4); s.addColorStop(0, col); s.addColorStop(1, col + "00"); c.globalAlpha = .75 * glow; c.fillStyle = s; c.beginPath(); c.arc(x, y, r * 4, 0, 7); c.fill(); c.globalAlpha = 1; }
    var f = "#33313a"; if (col) { f = c.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, "#ffffff"); f.addColorStop(.4, "#fffbe8"); f.addColorStop(1, col); }   // 12-25 lit: a white heart in its own colour. Dark: dull glass
    c.fillStyle = f; c.strokeStyle = col || "#1c1a20"; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
    if (!col) { c.fillStyle = "#7a7784"; c.beginPath(); c.arc(x - r * .35, y - r * .35, r * .22, 0, 7); c.fill(); }
  }
  function spot(k, mid, foot, tw, by) {   // where thing k goes: before the table is there, beside it, or on it
    return k === 0 ? [mid, foot] : k === 4 ? [mid + tw * by, foot] : k === 9 ? [mid - tw * by, foot] : [mid, foot - tw * .24];
  }
  var BOWS = ["#ffd23f", "#4cc9f0", "#80ed99"];
  /* 12-25 today's prize in the walk: the same parcel, tied with one ribbon for each door. Every solved door takes one off, and it grows.
     off = ribbons that are gone (2.4: the third is falling), lid 0 to 1 = the lid comes up, pie = a pizza to deliver instead of a secret. */
  function prize(cx, foot, w, off, lid, pie) {
    var h = w * .74, y = foot - h, i; shade(cx, foot, w * 1.25);
    c.lineWidth = Math.max(1.2, w * .035); c.strokeStyle = "#7d1f3a"; c.fillStyle = lid ? "#7d1f3a" : "#ec4f74"; c.beginPath(); c.roundRect(cx - w / 2, y, w, h, w * .06); c.fill(); c.stroke();
    if (lid) { var s = c.createRadialGradient(cx, y, 0, cx, y, w * .95); s.addColorStop(0, "#fff7cf"); s.addColorStop(1, "#fff7cf00"); c.fillStyle = s; c.beginPath(); c.arc(cx, y, w * .95, 0, 7); c.fill(); c.fillStyle = "#ec4f74"; c.beginPath(); c.roundRect(cx - w / 2, y + h * .16, w, h * .84, w * .06); c.fill(); c.stroke(); }
    var band = function (i, up) { c.fillStyle = BOWS[i]; c.fillRect(cx + (i - 1) * w * .34 - w * .045, y, w * .09, h); };
    for (i = Math.floor(off); i < N; i++) if (i >= off) band(i);
    c.save(); c.translate(cx, y - lid * w * .5); c.rotate(-lid * .5); c.globalAlpha = 1 - lid * .75; c.fillStyle = "#ff7d9a"; c.beginPath(); c.roundRect(-w * .55, -w * .06, w * 1.1, w * .2, w * .06); c.fill(); c.stroke(); c.restore();
    for (i = Math.floor(off); i < N; i++) {   // the bows on the lid
      var fall = Math.max(0, off - i); c.save(); c.globalAlpha = 1 - fall; c.translate(cx + (i - 1) * w * .34 * (1 + fall), y - w * .1 - Math.sin(fall * 3) * w * .35); c.rotate((i - 1 || .6) * fall * 2);
      c.fillStyle = BOWS[i]; c.fillRect(-w * .045, 0, w * .09, w * .22); [-1, 1].forEach(function (d) { c.beginPath(); c.ellipse(d * w * .085, 0, w * .1, w * .07, d * -.45, 0, 7); c.fill(); c.stroke(); }); c.restore();
    }
    if (lid) return;
    if (pie) { var im = pic("village/pizza_pepperoni.webp"), d = w * .62; c.fillStyle = "#fff6e6"; c.beginPath(); c.arc(cx, y + h * .6, d * .5, 0, 7); c.fill(); if (im) c.drawImage(im, cx - d / 2, y + h * .6 - d / 2, d, d); return; }
    font(w * .6); c.lineJoin = "round"; c.lineWidth = w * .13; c.strokeStyle = "#7d1f3a"; c.strokeText("?", cx, y + h * .64); c.fillStyle = "#fff"; c.fillText("?", cx, y + h * .64);
  }
  function parcel(cx, foot, w) {
    var h = w * .74, y = foot - h; shade(cx, foot, w * 1.2);
    c.lineWidth = Math.max(1.2, w * .045); c.strokeStyle = "#7d1f3a"; c.fillStyle = "#ec4f74"; c.beginPath(); c.roundRect(cx - w / 2, y, w, h, w * .08); c.fill(); c.stroke();
    c.fillStyle = "#ff7d9a"; c.beginPath(); c.roundRect(cx - w * .55, y - w * .06, w * 1.1, w * .2, w * .07); c.fill(); c.stroke();
    c.fillStyle = "#ffd23f"; [-1, 1].forEach(function (s) { c.beginPath(); c.ellipse(cx + s * w * .15, y - w * .13, w * .17, w * .09, s * -.45, 0, 7); c.fill(); c.stroke(); });
    font(w * .62); c.lineJoin = "round"; c.lineWidth = w * .12; c.strokeText("?", cx, y + h * .62); c.fillStyle = "#fff"; c.fillText("?", cx, y + h * .62);
  }
  function doorway(L, i) { var d = ART.doors[i]; return [L.x + (i + d[0]) * L.cell, L.base - ART.top * L.v, L.cell * d[1], (ART.top - ART.step) * L.v]; }   // left, top, width, height
  function arc(L, a, b, text, col, y) {   // one hop above the doors
    var x0 = L.x + (a + .5) * L.cell, x1 = L.x + (b + .5) * L.cell, up = Math.min(L.cell * .42, Math.max(14, y - L.ch - 12));
    [["#fff", 7], [col, 3.4]].forEach(function (s) { c.strokeStyle = s[0]; c.lineWidth = s[1]; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y - up * 2, x1, y); c.stroke(); });
    var side = Math.sign(b - a); c.fillStyle = col; c.beginPath(); c.moveTo(x1 + side * 1, y + 5); c.lineTo(x1 - side * 9, y - 3); c.lineTo(x1 + side * 3, y - 8); c.fill();
    if (text) { var s = Math.min(L.cell * .4, 26); font(s); while (c.measureText(text).width > L.cell * .92 && s > 9) font(--s); c.lineWidth = s * .3; c.lineJoin = "round"; c.strokeStyle = "#fff"; c.strokeText(text, (x0 + x1) / 2, y - up * 1.12); c.fillStyle = col; c.fillText(text, (x0 + x1) / 2, y - up * 1.12); }
  }
  /* 12-25 the hour outside the lounge's window. Morning is the picture as it is. */
  var HOURS = [null, { sky: ["#ffb52e", "#ffe6a0"], tint: "#ffdc94" }, { sky: ["#c25aa8", "#ff9d7a"], tint: "#ffc4e0" }, { sky: ["#0d1246", "#39418f"], tint: "#8e93dc" }];
  function heaven(W, y, hour) {
    var a = c.createLinearGradient(0, 0, 0, y), i; a.addColorStop(0, HOURS[hour].sky[0]); a.addColorStop(1, HOURS[hour].sky[1]);
    c.globalAlpha = hour === 3 ? .94 : .72; c.fillStyle = a; c.fillRect(0, 0, W, y); c.globalAlpha = 1;
    if (hour < 3) { c.fillStyle = hour === 1 ? "#fff6c8" : "#ffd9a0"; c.beginPath(); c.arc(W * (hour === 1 ? .8 : .22), y * (hour === 1 ? .16 : .24), W * .055, 0, 7); c.fill(); return; }
    c.fillStyle = "#fff"; for (i = 0; i < 26; i++) { c.beginPath(); c.arc(W * (i * .618 % 1), y * .5 * (i * .414 % 1) + 2, W * (i % 4 ? .005 : .009), 0, 7); c.fill(); }
    c.fillStyle = "#fff3c4"; c.beginPath(); c.arc(W * .84, y * .15, W * .055, 0, 7); c.fill(); c.fillStyle = "#161b54"; c.beginPath(); c.arc(W * .815, y * .13, W * .048, 0, 7); c.fill();
  }
  function square(L, W, H, hour) {
    var i, x, s;
    // the sky with the sea behind the houses, and the square before them
    var air = pic("street/square.webp"), cut = ART.ground; c.fillStyle = "#5cb8f0"; c.fillRect(0, 0, W, L.base); c.fillStyle = "#efc78a"; c.fillRect(0, L.base, W, H - L.base);
    if (air) {
      var aw = air.naturalWidth, ah = air.naturalHeight, k = Math.max(W / aw, L.base / (ah * cut)); c.drawImage(air, (aw - W / k) / 2, ah * cut - L.base / k, W / k, L.base / k, 0, 0, W, L.base);
      k = Math.max(W / aw, (H - L.base) / (ah * (1 - cut))); c.drawImage(air, (aw - W / k) / 2, ah * cut, W / k, (H - L.base) / k, 0, L.base, W, H - L.base);
    }
    if (hour) heaven(W, L.base, hour);
    // seven houses, each brought to the same width
    var row = pic("street/houses.webp");
    for (i = 0; i < HOUSES; i++) {
      x = L.x + i * L.cell;
      if (row) { var ty = L.base - L.hh; rows(L.floors).forEach(function (r) { var h = (r[1] - r[0]) * L.v; c.drawImage(row, ART.cuts[i], r[0], ART.cuts[i + 1] - ART.cuts[i], r[1] - r[0], x, ty, L.cell + .6, h + .6); ty += h; }); }
      else { c.fillStyle = ["#f6cf5a", "#e8735a", "#f3e3c2", "#c9683c", "#7fb8e0", "#9ed8b4", "#b9a3dc"][i]; c.fillRect(x, L.base - L.hh * .85, L.cell, L.hh * .85); }
    }
    s = c.createLinearGradient(0, L.base, 0, L.base + 12); s.addColorStop(0, "#5b2f0a66"); s.addColorStop(1, "#5b2f0a00"); c.fillStyle = s; c.fillRect(L.x, L.base, L.cell * HOUSES, 12);
    if (hour) { c.save(); c.globalCompositeOperation = "multiply"; c.fillStyle = HOURS[hour].tint; c.fillRect(0, 0, W, H); c.restore(); }
  }
  function lights(L, have) {
    var i, x, d, s;
    for (i = 0; i < Math.min(7, Math.max(0, have - DOORS.length)); i++) {   // after the party each house that got a pizza lights its windows
      x = AFTER[i] - 1; ART.light.slice(2 - L.floors).forEach(function (w) { var wx = L.x + (x + ART.panes[x] - .16) * L.cell, wy = L.base - w[0] * L.v; c.globalAlpha = .82; c.fillStyle = "#ffe48a"; c.fillRect(wx, wy, L.cell * .32, (w[0] - w[1]) * L.v); c.globalAlpha = 1; });
      if (!L.floors) { d = doorway(L, x); s = c.createRadialGradient(d[0] + d[2] / 2, d[1] + d[3] * .3, 1, d[0] + d[2] / 2, d[1] + d[3] * .3, d[3] * .7); s.addColorStop(0, "#ffe48ad0"); s.addColorStop(1, "#ffe48a00"); c.fillStyle = s; c.fillRect(d[0], d[1], d[2], d[3]); }
    }
  }
  // Number signs are real buttons on the painted houses. The pup brings the pie to the chosen door.
  function paintDelivery(W, H) {
    var top = receipt.offsetHeight + 14, room = Math.max(1, H - top), L = place(W, room);
    L.base = top + room * .63;
    L.cell = Math.max(Math.min(W / 7, 34), L.cell); L.x = W / 2 - L.cell * 3.5;
    square(L, W, H);
    var gap = L.cell * 2, dest = W / 2, signTop = Math.max(top, L.base - L.hh * .53 - houses.firstChild.offsetHeight / 2);
    Array.from(houses.children).forEach(function (b, i) {
      var x = W / 2 + (i - 1) * gap;
      if (g.ticket.choices[i] === g.ticket.ans) dest = x;
      b.style.left = x + "px"; b.style.top = signTop + "px";
    });
    var done = g.turn ? g.turn.done : g.won, retry = g.turn ? g.turn.miss : g.sent.length;
    var u = g.turn ? 0 : g.anim ? g.anim.t : g.won ? 1 : 0, run = u > 0 && u < 1, left = g.won && dest < W / 2;
    var size = Math.min(room * .33, W * .31, 150), x = W / 2 + (dest - W / 2) * u;
    var edge = g.turn ? done ? top : pad.offsetTop + pad.offsetHeight : signTop + houses.firstChild.offsetHeight;
    // Leave a whole face below the signs or the keypad, even after rotating a small phone.
    if (H - edge < 46) return;
    var y = Math.min(H - 7, Math.max(H - 6 - room * .14 * u, edge + size * (g.pup.big || 1) + 10));
    size = Math.min(size, (y - edge - 8) / (g.pup.big || 1));
    var hop = Math.abs(Math.sin(u * Math.PI * 3)) * size * .11;
    var src = run ? g.pup.run : done ? g.pup.happy : retry ? g.pup.hm : g.pup.sit;
    shade(x, y, size * .78);
    dog(src, x, y - hop, size * (g.pup.big || 1), run && (/(olive_baby|dough_baby|dough_junior)_run/.test(src) ? !left : left));
    present(DOORS.length - 1, x + (left ? 1 : -1) * size * .52, y - hop, size * .59);
    if (done && !run) heart(x + size * .37, y - size * .85, size * .14, 1);
  }
  function paint() {
    if (!g || !box.open) return;
    var W = cv.clientWidth, H = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
    if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    c.setTransform(D, 0, 0, D, 0, 0);
    if (g.ticket) return paintDelivery(W, H);
    if (!g.p) return;
    var p = g.p, L = place(W, H), an = g.anim || { kind: "", t: 1 }, now = performance.now(), still = calm.matches, again = false, i, x, d, s;
    var last = g.story && g.i === N - 1, fly = last && an.kind === "win" ? an.t : last && g.won ? 1 : 0, grand = last && g.won && g.walk === DOORS.length - 1 && g.have >= DOORS.length, wrong = g.shown && g.shown.k && an.kind !== "knock", have = g.have, row = pic("street/houses.webp");
    square(L, W, H); lights(L, have);
    lamps(L, have, now);
    // the doors: knocked at, open, or the one to find
    for (i = 0; i < HOUSES; i++) {
      d = doorway(L, i); var mine = i === g.v, open = mine && g.won ? an.kind === "win" ? Math.min(1, an.t * (last ? 5 : 3)) : 1 : 0, knock = mine && an.kind === "knock" && !still ? Math.sin(an.t * 30) * Math.max(0, 1 - an.t) * 2 : 0;
      if (knock && row) { var hw = ART.cuts[i + 1] - ART.cuts[i]; c.drawImage(row, ART.cuts[i] + ART.doors[i][0] * hw, 906 - ART.top + 26, ART.doors[i][1] * hw, ART.top - 26 - ART.step, d[0] + knock, d[1] + 26 * L.v, d[2], d[3] - 26 * L.v); }
      if (open > 0) {
        c.save(); c.beginPath(); c.roundRect(d[0], d[1], d[2], d[3], [Math.min(d[2] * .48, d[3] * .5), Math.min(d[2] * .48, d[3] * .5), 0, 0]); c.clip(); c.fillStyle = "#5a2c10"; c.fillRect(d[0], d[1], d[2], d[3]);
        s = c.createRadialGradient(d[0] + d[2] / 2, L.base, 1, d[0] + d[2] / 2, L.base, d[3] * 1.2); s.addColorStop(0, "#fff6c9"); s.addColorStop(.55, "#ffc34d"); s.addColorStop(1, "#c9661a"); c.globalAlpha = open; c.fillStyle = s; c.fillRect(d[0], d[1], d[2], d[3]); c.restore();
      }
      var ring = g.tries > 2 && !g.won && i === p.T;
      if (mine && g.touched && !g.won || ring) {
        c.beginPath(); c.roundRect(d[0] - 4, d[1] - 4, d[2] + 8, d[3] + 5, [Math.min(d[2], d[3]) * .5, Math.min(d[2], d[3]) * .5, 4, 4]); c.strokeStyle = "#fff"; c.lineWidth = 6.5; c.stroke(); c.strokeStyle = ring ? "#d8330c" : GOLD; c.lineWidth = 3.6; c.setLineDash(ring ? [7, 5] : []); c.stroke(); c.setLineDash([]);
      }
    }
    // the numbers over the doors
    var tall = p.frac ? .74 : .46, pw = L.cell * .84, ph = Math.min(Math.max(L.cell * tall, p.frac ? 26 : 17), Math.max(p.frac ? 30 : 18, (p.frac ? 160 : 120) * L.v)), py = L.base - ART.plate * L.v - ph / 2, low = py, one = pw, high = py - ph * 1.5 - 4 > L.ch && tight(p, pw * .88, ph) ? ph + 4 : 0;   // never up under the clue
    for (i = 0; i < HOUSES; i++) {
      x = L.x + (i + .5) * L.cell; var told = g.won || g.seen.indexOf(i) >= 0, hit = g.won && i === p.T, bad = wrong && g.sent[g.sent.length - 1] === i;
      if (high) {
        var o = plate(p, i); font(ph * .78); pw = told ? Math.max(one, Math.min(L.cell * 1.5, o.d ? o.w ? L.cell * 1.15 : 0 : c.measureText(o.s).width / .88 + 5)) : one; py = low - i % 2 * high; if (i % 2) { c.fillStyle = "#9a6a35"; c.fillRect(x - 1.5, py, 3, high); }
        x = Math.max(pw / 2 + 2, Math.min(W - pw / 2 - 2, x));
      }
      c.fillStyle = "#3a1c0640"; c.beginPath(); c.roundRect(x - pw / 2, py - ph / 2 + 2, pw, ph, 7); c.fill();
      c.fillStyle = hit ? "#dff7e4" : bad ? "#ffdcc9" : told ? "#fffaf0" : "#fffaf0d9"; c.beginPath(); c.roundRect(x - pw / 2, py - ph / 2, pw, ph, 7); c.fill(); c.strokeStyle = hit ? "#1c9a5b" : bad ? "#c8401c" : "#9a6a35"; c.lineWidth = hit || bad ? 3 : 1.8; c.stroke();
      if (told) number(plate(p, i), x, py, pw * .88, ph, hit ? "#0f6a3f" : bad ? "#a5300f" : INK); else number({ s: "?" }, x, py, pw, ph * .9, "#cdb48a");
    }
    // the hops, counted: from the second miss on, and once it is right
    var ay = low - high - ph / 2 - 5, dir = Math.sign(p.n) || 1;
    if (p.ask === "jump" && (g.tries > 1 || g.won)) for (i = 1; i <= Math.abs(p.n); i++) arc(L, p.a + dir * (i - 1), p.a + dir * i, p.step > 5 ? many(p, i).s : String(i), g.won ? "#0f7a4a" : "#c8330c", ay);
    if (p.ask === "find" && g.tries > 1 && !g.won) for (i = p.known[0]; i < p.known[p.known.length - 1]; i++) arc(L, i, i + 1, p.frac && p.step < 7 ? String(i - p.known[0] + 1) : "+" + hop(p), "#c8330c", ay);

    // the clue on its slip of paper
    var n = Math.abs(p.n), ph2 = L.ch - 8, unit = Math.min(ph2 * .62, (W * .8 - 60) / (n + 1)), cw = p.step === 1 ? unit * n + unit * .95 + 30 : Math.max(ph2 * 1.7, 96), cx = W / 2;
    if (p.ask === "jump" && p.step !== 1) cw = Math.max(ph2 * 2.6, 130);
    c.fillStyle = "#00000030"; c.beginPath(); c.roundRect(cx - cw / 2, 9, cw, ph2, 14); c.fill(); c.fillStyle = "#fffdf3"; c.beginPath(); c.roundRect(cx - cw / 2, 6, cw, ph2, 14); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 3.5; c.stroke();
    var cy = 6 + ph2 / 2, point = function (ax, size, way) { c.fillStyle = "#d8330c"; c.beginPath(); c.moveTo(ax + way * size, cy); c.lineTo(ax, cy - size * .8); c.lineTo(ax, cy - size * .3); c.lineTo(ax - way * size * .7, cy - size * .3); c.lineTo(ax - way * size * .7, cy + size * .3); c.lineTo(ax, cy + size * .3); c.lineTo(ax, cy + size * .8); c.fill(); };
    if (p.step === 1) { for (i = 0; i < n; i++) paw(cx - cw / 2 + 15 + (p.n < 0 ? unit * .95 : 0) + (i + .5) * unit, cy, unit * .86, p.n < 0 ? -1.2 : 1.2); point(p.n < 0 ? cx - cw / 2 + 15 + unit * .5 : cx + cw / 2 - 15 - unit * .5, unit * .42, dir); }
    else if (p.ask === "jump") { var by = many(p, n), sign = p.n > 0 ? "+" : "−"; number(by.d ? { w: sign + by.w, n: by.n, d: by.d } : { s: clue(p) }, cx - dir * ph2 * .42, cy, cw * .55, ph2 * .86, INK); point(cx + dir * cw * .3, ph2 * .24, dir); }
    else number(plate(p, p.T, 1), cx, cy, cw * .8, ph2 * .92, INK);

    // today's prize stands in front of the table until its last ribbon is off
    var gone = g.i + (g.won ? an.kind === "win" && !still ? Math.min(1, an.t * (last ? 6 : 1.6)) : 1 : 0), pie = g.walk >= DOORS.length, lid = gone >= N ? Math.min(1, Math.max(.01, (fly - .16) * 9)) : 0;
    var stand = W / H > 1.6 ? W / 2 - Math.min(W * .3, L.cell * 2.1) : W / 2, pw3 = Math.max(48, Math.min(L.cell * 2, (H - L.base) * .52, 170)) * (.76 + .08 * gone);
    g.box = g.story && have === g.walk ? { x: stand, y: H - 5, w: pw3, ribbons: Math.max(0, N - Math.ceil(gone)), open: lid > 0 } : null;
    if (!grand) party(L, W, H, have, now);
    if (g.box) prize(stand, H - 5, pw3, gone, lid, pie);
    if (p.step === 1 && !g.i && !g.won) for (i = 0; i < n; i++) paw(L.x + (p.a + .5 + dir * (i + .62)) * L.cell, L.foot + L.pup * .22 + (i % 2 ? 6 : -5), L.cell * .46, dir * 1.4, .9);   // the first time the prints lie on the street itself

    if (p.ask === "jump" && !g.won && Math.round(g.x) !== p.a) {   // where the count began
      x = L.x + (p.a + .5) * L.cell; c.strokeStyle = "#fffdf6"; c.fillStyle = "#fffdf659"; c.lineWidth = 3; c.setLineDash([6, 4]); c.beginPath(); c.ellipse(x, L.foot, L.pup * .36, L.pup * .13, 0, 0, 7); c.fill(); c.stroke(); c.setLineDash([]); paw(x, L.foot, L.pup * .3, 0, .9);
    }

    // the pup
    if (g.move) { var mv = g.move, u2 = Math.min(1, (now - mv.t) / mv.ms); g.x = mv.from + (mv.to - mv.from) * u2; again = true; if (u2 === 1) g.move = null; }
    var px = L.x + (g.x + .5) * L.cell, run = g.move, side = run ? Math.sign(g.move.to - g.move.from) : 1, hopUp = run ? Math.abs(Math.sin((g.x % 1) * Math.PI)) * L.pup * .22 : g.won && an.kind === "win" && !still ? Math.abs(Math.sin(an.t * 9)) * L.pup * .16 * (1 - an.t * .7) : 0, src = run ? g.pup.run : g.won ? g.pup.happy : wrong ? g.pup.hm : g.pup.sit;
    if (!grand) shade(px, L.foot, L.pup * .7), dog(src, px, L.foot + 2 - hopUp, L.pup * (g.pup.big || 1), run && (/(olive_baby|dough_baby|dough_junior)_run/.test(src) ? side > 0 : side < 0));
    if (an.kind === "knock" && !still) { d = doorway(L, g.v); c.strokeStyle = "#fff"; c.lineWidth = 3; c.lineCap = "round"; for (i = 0; i < 3; i++) { var an1 = -2.2 + i * .55, r0 = d[2] * (.62 + (an.t * 3 % 1) * .3); c.beginPath(); c.moveTo(d[0] + d[2] / 2 + Math.cos(an1) * r0, d[1] + d[3] * .5 + Math.sin(an1) * r0); c.lineTo(d[0] + d[2] / 2 + Math.cos(an1) * (r0 + 9), d[1] + d[3] * .5 + Math.sin(an1) * (r0 + 9)); c.stroke(); } }

    // what comes out: hearts, or today's thing for the party, first big and then to its place
    d = doorway(L, p.T); x = d[0] + d[2] / 2;
    if (g.won && !last && an.kind === "win") for (i = 0; i < 5; i++) heart(x + Math.sin(i * 2.4 + an.t * 4) * L.cell * .5, L.base - L.hh * .2 - an.t * L.hh * (.3 + i * .1), L.cell * .14, 1 - an.t);
    if (last && lid > 0 && have === g.walk) {
      var big = Math.min(W * .42, L.hh * .95, 260), a1 = Math.min(1, (fly - .16) / .3), a2 = Math.max(0, (fly - .72) / .28), ease = a1 * (2 - a1), mx = W / 2, my = L.base + L.pup * .35, ex = pie ? x : W / 2, ey = pie ? L.base : H - 20;   // out of the parcel, and to its place on the square; a pizza goes in at the door
      var gx = stand + (mx - stand) * ease + (ex - mx) * a2, gy = H - 5 - pw3 * .5 + (my - H + 5 + pw3 * .5) * ease + (ey - my) * a2, gw = big * (.25 + .75 * ease) * (1 - a2 * .45);
      c.globalAlpha = .9 * ease * (1 - a2); s = c.createRadialGradient(gx, gy - gw * .4, 0, gx, gy - gw * .4, gw); s.addColorStop(0, "#fff7cf"); s.addColorStop(1, "#fff7cf00"); c.fillStyle = s; c.beginPath(); c.arc(gx, gy - gw * .4, gw, 0, 7); c.fill(); c.globalAlpha = 1;
      present(pie ? DOORS.length - 1 : g.walk, gx, gy, gw);
    }
    if (grand) {   // the party itself: evening light over the street, everyone round one table
      s = c.createLinearGradient(0, 0, 0, H); s.addColorStop(0, "#2b1d5ce0"); s.addColorStop(.55, "#8a3f63b8"); s.addColorStop(1, "#ffb45e70"); c.fillStyle = s; c.fillRect(0, 0, W, H);
      lamps(L, have, now); s = c.createRadialGradient(W / 2, H * .72, 0, W / 2, H * .72, Math.min(W, H) * .8); s.addColorStop(0, "#ffe9a8c0"); s.addColorStop(1, "#ffe9a800"); c.fillStyle = s; c.fillRect(0, 0, W, H);
      party(L, W, H, have, now, true);
      var gt = Math.min(W * .56, H * .78, 560), gh = gt * .5; shade(W / 2 - gt * .62, H - 6, gh * .7); dog(g.pup.happy, W / 2 - gt * .62, H - 6 - (still ? 0 : Math.abs(Math.sin(now / 260)) * gh * .08), gh * (g.pup.big || 1));
      card(W / 2, H * .17, Math.min(W * .4, H * .36));
    }
    if (grand && !still) { again = true; for (i = 0; i < 40; i++) { c.fillStyle = LAMPS[i % LAMPS.length]; c.save(); c.translate((i * 97 + Math.sin(now / 500 + i) * 14) % W, (now * (.05 + i % 5 * .012) + i * 53) % (H + 20) - 10); c.rotate(now / 300 + i); c.fillRect(-4, -2.5, 8, 5); c.restore(); } }

    if (!g.touched && !g.busy && !g.won && !g.shown) {   // not moved yet: a fingertip shows that the pup follows, to both sides
      var sway = still ? .5 : Math.sin(now / 620), fx = L.x + (p.a + .5 + Math.max(-p.a, Math.min(HOUSES - 1 - p.a, sway))) * L.cell, fy = L.foot + L.pup * .14; again = again || !still;
      c.fillStyle = "#00000030"; c.beginPath(); c.arc(fx + 1, fy + 3, 16, 0, 7); c.fill(); c.fillStyle = "#ffffffee"; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(fx, fy, 15, 0, 7); c.fill(); c.stroke();
    }
    if (have >= 7 && !still) again = true;   // the lamps twinkle
    if (again && !g.anim) { cancelAnimationFrame(idle); idle = requestAnimationFrame(paint); }   // its own frame, never the check's
  }

  /* ---------- one finger, or the arrow keys ---------- */
  var held = null, sizeNow = "";
  function drop() { if (held) { try { cv.releasePointerCapture(held); } catch (e) {} } held = null; }
  function reach(e) { var L = place(cv.clientWidth, cv.clientHeight), b = cv.getBoundingClientRect(); return Math.max(0, Math.min(HOUSES - 1, Math.floor((e.clientX - b.left - L.x) / L.cell))); }
  cv.addEventListener("pointerdown", function (e) {
    if (held !== null || e.button || !g || g.ticket || g.busy || g.won) return;
    held = e.pointerId; g.keys = false;
    try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    set(reach(e));
  });
  cv.addEventListener("pointermove", function (e) { if (held === e.pointerId) set(reach(e)); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { cv.addEventListener(n, function (e) { if (held === e.pointerId) held = null; }); });
  cv.addEventListener("keydown", function (e) {
    if (!g || g.ticket || e.ctrlKey || e.metaKey || e.altKey) return;
    var by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (by || e.key === "Home" || e.key === "End") { e.preventDefault(); g.keys = true; set(by ? g.v + by : e.key === "Home" ? 0 : HOUSES - 1); }
    else if (e.key === "Enter" && !go.disabled) { e.preventDefault(); g.keys = true; go.click(); }
  });
  slide.addEventListener("input", function () { if (g && !g.ticket) { set((parseInt(slide.value, 10) || 1) - 1); words(); } });
  box.addEventListener("keydown", function (e) {
    // A key held while focus moves must not pick another house or skip the receipt.
    if (!g || !g.ticket || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
    if (g.turn && !g.turn.done && (/^[0-9]$/.test(e.key) || e.key === "Backspace")) {
      e.preventDefault(); g.keys = true;
      if (!e.repeat) digit(e.key === "Backspace" ? "erase" : e.key);
    }
  });
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || !g) return;
    if (b.classList.contains("br-x")) return box.close();
    if (g.ticket) {
      if (e.detail === 0) g.keys = true;
      if (b === ask && !ask.hidden) return myTurn();
      if (b.dataset.digit) return digit(b.dataset.digit);
      if (b.dataset.address) return address(b);
      if (b !== go) return;
      if (g.story ? load().walk !== g.walk : g.won) return box.close();   // Another tab may have finished the walk.
      next(); cv.focus({ preventScroll: true }); return;
    }
    if (b !== go || g.busy) return;
    if (e.detail === 0) g.keys = true;
    if (!g.won) return check();
    if (g.i === N - 1) {
      if (g.afterGift && order()) return start(null, ready(), false);
      return box.close();
    }
    g.i++; next(); if (g.keys) cv.focus({ preventScroll: true });
  });
  box.addEventListener("close", function () { if (box.open) return; cancelAnimationFrame(raf); cancelAnimationFrame(idle); if (g && g.ticket) { ticketMode(false); box.classList.remove("delivered"); } g = null; held = null; });
  addEventListener("storage", function (e) {
    if (!box.open) return;
    if (e.key === null || e.newValue === null && (e.key === KEY || /^zizzan:(?:welcome:v1|age)$/.test(e.key))) return box.close();
    var p = g && g.ticket;
    if (!p) return;
    if (e.key === "zizzan:mypup:v1" && !window.ZTeach.sameAdoption(p.pup, p.born, p.ownerKey)) return box.close();
    if (e.key === "zizzan:teach:v1" && e.newValue === null) return box.close();
    if (!/^zizzan:(?:teach:v1|ops|level)$/.test(e.key)) return;
    if (g.won) {
      if (g.unsaved) return;
      var card = window.ZTeach.memory();
      if (!card || card.lesson !== p.d || card.kind !== p.kind || card.a !== p.a || card.b !== p.b ||
          card.op !== p.op || card.taught.a !== p.taught.a || card.taught.b !== p.taught.b) return box.close();
      var fresh = window.ZTeach.turn(p);
      if (g.turn && !g.turn.done && (!fresh || fresh.a !== g.turn.a || fresh.b !== g.turn.b)) return box.close();
      if (!g.turn) ticketWords();
      return;
    }
    var pending = window.ZTeach.recall();
    if (!pending || pending.pup !== p.pup || pending.d !== p.d || pending.kind !== p.kind ||
        pending.a !== p.a || pending.b !== p.b || pending.op !== p.op ||
        pending.taught.a !== p.taught.a || pending.taught.b !== p.taught.b) return box.close();
    var miss = window.ZTeach.tried(p);
    if (miss !== null && !g.sent.length) {
      var focused = document.activeElement;
      g.sent = [miss]; ticketWords();
      if (focused?.disabled && houses.contains(focused)) houses.querySelector("button:enabled").focus({ preventScroll: true });
    }
  });
  new ResizeObserver(function () { var size = cv.clientWidth + "x" + cv.clientHeight; if (size !== sizeNow) { sizeNow = size; drop(); } paint(); }).observe(cv);
  new MutationObserver(function () { if (g && box.open && g.line) { if (g.ticket) return ticketWords(); var mood = say.className; tell(g.line); say.className = mood; draw(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  window.ZStreet = {
    order: order,
    outside: outside,
    saw: function (n) { progress.update(function (s) { s.seen = Math.max(s.seen, n); }); },
    /* 12-25 where the child wants the party things in the room: { table: "left", ... }. No entry = where it has always been (village/lounge.js). */
    spots: function () { return spots(load()); },
    put: function (name, where) {
      return progress.update(function (s) {
        s.spots = spots(s); s.spots[name] = where;
        s.put = { k: name, n: s.walk, d: today() };
      });
    },
    /* What the child put somewhere last, until the pup has thanked for it once (lounge.js): ago = 0 today, 1 yesterday, 2 longer. */
    recall: function (told) {
      if (told) { progress.update(function (s) { delete s.put; }); return; }
      var p = load().put, d = new Date();
      if (!p || typeof p !== "object" || typeof p.k !== "string" || typeof p.d !== "string") return null;
      d.setDate(d.getDate() - 1); return { k: p.k, n: whole(p.n), ago: p.d === today() ? 0 : p.d === d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate() ? 1 : 2 };
    },
    /* The square as the lounge's window shows it, drawn onto the picture x: k things there, o.id = the child's pup,
       o.hour = 0 morning, 1 afternoon, 2 sunset, 3 evening, o.wait = the next thing waits in its wrapping, o.fall 0 to 1 = thing k + 1 on its way to the table. */
    view: function (x, W, H, k, o) {
      var c0 = c, g0 = g, tall = W < H, floors = tall ? 2 : 0, cell = W / HOUSES, v = cell / ART.wide, base = H * (tall ? .48 : .43), by = tall ? .54 : .74, tw = tall ? W * .68 : Math.min(W * .54, H * .9), foot = H - (H - base) * .13, L;
      L = { x: 0, cell: cell, floors: floors, v: v, hh: v * rows(floors).reduce(function (n, r) { return n + r[1] - r[0]; }, 0), base: base, pup: 0, table: tw, side: by, hang: H * .06 };
      c = x; g = { pup: { id: o.id } };
      try {
        square(L, W, H, o.hour); lights(L, k); lamps(L, k, 0);
        if (o.wait) for (var i = 0; i < 8; i++) paw(W * (.05 + i * .06), base + (H - base) * (.42 - (i % 2) * .16 - i * .012), tw * .16, 1.4, .95);
        party(L, W, H, k, 0);
        if (o.wait && k < GIFTS.length) { var at = spot(k, W / 2, foot, tw, by); parcel(at[0], at[1], tw * .46); }
        if (o.fall !== undefined) {
          var to = spot(k, W / 2, foot, tw, by), u = o.fall;
          if (typeof GIFTS[k] === "number") present(k, to[0] + W * .7 * (1 - u), foot - Math.abs(Math.sin(u * 9)) * tw * .12, tw * .5);   // a guest comes hopping along
          else present(k, to[0], to[1] - (1 - u * u) * (to[1] + tw * .1), tw * .5);
        }
      } finally { c = c0; g = g0; }
    },
    hint: function (walk) { return hint(walk === undefined ? load().walk : walk); },
    thanks: thanks,
    delivering: function (more) { return delivering(load().walk + (more || 0)); },   // the next walk brings a pizza to a house
    homes: function (k) { return [1, 2, 3, 4, 5, 6, 7].map(function (h) { return AFTER.indexOf(h) < k - DOORS.length; }); },   // which of the seven houses have had theirs, from left to right
    bulb: function (x, cx, cy, r, i, on) { var c0 = c; c = x; bulb(cx, cy, r, on ? LAMPS[i % LAMPS.length] : "", .8); c = c0; },
    lamp: function (x, cx, cy, r, col) { var c0 = c; c = x; bulb(cx, cy, r, col, .8); c = c0; },   // no colour: dark
    parcel: function (x, cx, foot, w) { var c0 = c; c = x; parcel(cx, foot, w); c = c0; },
    card: function (x, cx, cy, w) { var c0 = c; c = x; card(cx, cy, w); c = c0; },
    stepCount: 12,
    /* With kinds: practice from the math map (or the browser test). Without: today's walk if there is one, or else practice at the child's age. */
    open: function (kinds) { if (box.open || !window.ZBridge) return; old = parseInt(read("zizzan:age"), 10) >= 10; box.classList.toggle("older", old); box.showModal(); var three = Array.isArray(kinds) && kinds.length === N ? kinds : null; var s = load(); start(three, !three && ready(), !three && s.walk > s.shown); },
    ready: ready,
    kinds: function (step) { var k = byStep(step); if (!k.length) return null; k = pick(k, Math.random); return [k, k, k]; },
    right: progress.right,
    count: progress.count,
    total: function () { return load().doors; },
    walks: function () { return load().walk; },
    done: progress.done,
    spot: function (i) { var b = cv.getBoundingClientRect(), L = place(cv.clientWidth, cv.clientHeight); return [b.left + L.x + (i + .5) * L.cell, b.top + L.base - L.cell * .4]; },   // the door of house i, 0 to 6 (for the browser test)
    round: function () { return g; }   // read by the browser test
  };
})();
