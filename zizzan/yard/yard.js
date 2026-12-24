/* 12-23 Pup yard: the first shape and measuring activity. The child pulls one corner over a 6 by 6 lawn; blankets fill the
   yard (area) and fence panels stand around it (perimeter). Both wait as piles, so the answer is an empty pile, not a mark.
   Idea: Neon (wide) -> Astra (8 steps) and Fable (cut to one rectangle, one corner, 6 steps) -> this one.
   Steps by age: 1 lay N blankets, 2 rows of, 3 the same area, 4 use all fences, 5 both at once, 6 the widest yard.
   12-24 Steps 7 to 12 for ages 9 to 12, on a lawn of 8 by 8: 7 a missing side, 8 squares, 9 metres, 10 the same area with the
   fewest or the most fences, 11 one side against the other, 12 ratio, and "at most, at least".
   It never writes to zizzan:log: these are not sums, and the parents' numbers must not move.
   Own key zizzan:yard:v1 = { d: day, n: puzzles tried that day, r: right at the first try, yards: finished in all }. */
(function () {
  "use strict";
  var KEY = "zizzan:yard:v1", N = 3, G = 6, BIG = 8;

  /* ---------- rules: no page access ---------- */
  var AREA = { 1: [3, 4, 5, 6], 3: [8, 10, 12, 15, 18, 20] }, LONG = { 4: [8, 10, 12, 14, 16], 6: [10, 12, 14, 16, 18] };
  var BOTH = [[10, 4], [12, 5], [12, 8], [14, 10], [14, 12], [16, 12], [16, 15]];
  var PLAN = { 6: [1, 1, 1], 7: [1, 2, 2], 8: [2, 3, 3], 9: ["3|7", 4, "4|7"], 10: ["4|5", "5|7", "8|9"], 11: ["5|6|9", "8|10", "10|11"], 12: ["8|9", "10|11", 12] };
  function side(p) { return p.step > 6 ? BIG : G; }
  function widest(L) { return Math.floor(L * L / 16); }
  /* Steps 7 to 12: every puzzle there is, sorted by kind. Sides and areas are in squares of the lawn; k = metres along one square. */
  var UP = (function () {
    var o = {}, w, h, n;
    function add(step, kind, p) { p.step = step; p.kind = kind; o[step] = o[step] || {}; (o[step][kind] = o[step][kind] || []).push(p); }
    for (w = 3; w <= BIG; w++) for (h = 3; h <= BIG; h++) if (w !== h && w * h <= 48) { add(7, "area", { side: w, area: w * h }); add(7, "long", { side: w, long: 2 * (w + h) }); }
    for (n = 3; n <= BIG; n++) { add(8, "area", { square: 1, area: n * n }); add(8, "long", { square: 1, long: 4 * n }); }
    [2, 3, 5].forEach(function (k) {
      for (w = 3; w <= BIG; w++) for (h = 2; h < w; h++) add(9, "sides", { k: k, sides: [w, h] });
      [6, 8, 10, 12, 15, 16, 18, 20, 24].forEach(function (a) { add(9, "area", { k: k, area: a }); });
      [12, 14, 16, 18, 20, 22, 24].forEach(function (l) { add(9, "long", { k: k, long: l }); });
    });
    [6, 8, 12, 16, 24].forEach(function (a) {   // the areas with two shapes on this lawn
      var all = []; for (w = 1; w <= BIG; w++) if (a % w === 0 && a / w <= BIG) all.push(2 * (w + a / w));
      add(10, "few", { area: a, few: Math.min.apply(0, all) }); add(10, "many", { area: a, many: Math.max.apply(0, all) });
    });
    [[5, 3], [6, 4], [7, 5], [8, 6], [6, 3], [7, 4], [8, 5], [7, 3], [8, 4]].forEach(function (s) { add(11, "more", { more: s[0] - s[1], long: 2 * (s[0] + s[1]) }); add(11, "more", { more: s[0] - s[1], area: s[0] * s[1] }); });
    [[4, 2], [6, 3], [8, 4], [6, 2]].forEach(function (s) { add(11, "times", { times: s[0] / s[1], long: 2 * (s[0] + s[1]) }); add(11, "times", { times: s[0] / s[1], area: s[0] * s[1] }); });
    [[3, 2, 2], [4, 3, 2], [2, 1, 3], [2, 1, 4], [3, 1, 2], [4, 1, 2], [5, 3, 1]].forEach(function (s) {
      add(12, "ratio", { ratio: [s[0], s[1]], long: 2 * s[2] * (s[0] + s[1]) }); add(12, "ratio", { ratio: [s[0], s[1]], area: s[2] * s[2] * s[0] * s[1] });
    });
    [[14, 12], [16, 15], [18, 18], [20, 24], [22, 28], [24, 35], [26, 40], [28, 48]].forEach(function (s) { add(12, "bound", { max: s[0], min: s[1] }); });
    return o;
  })();
  function upper(step, rng, last) {   // another kind than the last one, and never the same puzzle twice running
    var kinds = Object.keys(UP[step]).filter(function (k) { return !last || last.step !== step || last.kind !== k; }), list = UP[step][kinds[Math.floor(rng() * kinds.length)]];
    return Object.assign({}, list[Math.floor(rng() * list.length)]);
  }
  function make(step, rng, last) {
    if (step > 6) return upper(step, rng, last);
    var pick = function (a) { return a[Math.floor(rng() * a.length)]; }, p, a, b;
    if (step === 2) {
      a = 2 + Math.floor(rng() * 4); b = 2 + Math.floor(rng() * 3); if (b >= a) b++;
      return { step: 2, a: a, b: b, area: a * b };
    }
    if (step === 1 || step === 3) { p = { step: step, area: pick(AREA[step]) }; return last && last.step === step && last.area === p.area ? make(step, rng, last) : p; }
    if (step === 5) { p = pick(BOTH); return { step: 5, long: p[0], area: p[1] }; }
    p = { step: step, long: pick(LONG[step]) };
    if (last && last.step === step && last.long === p.long) return make(step, rng, last);
    if (step === 6) p.most = widest(p.long);
    return p;
  }
  /* One reason at a time, fences first. "" = right. */
  function judge(p, w, h) {
    var A = w * h, P = 2 * (w + h), big = Math.max(w, h), small = Math.min(w, h);
    if (p.side && w !== p.side) return "side";
    if (p.max && P > p.max) return "gap";
    if (p.long && P !== p.long) return P > p.long ? "gap" : "fences";
    if (p.area && A !== p.area) return A > p.area ? "bare" : "blankets";
    if (p.a && (w !== p.a || h !== p.b)) return "rows";   // a row runs across: 3 rows of 4 is not 4 rows of 3
    if (p.most && A < p.most) return "wider";
    if (p.square && w !== h) return "square";
    if (p.sides && (big !== p.sides[0] || small !== p.sides[1])) return "sides";
    if (p.few && P > p.few || p.many && P < p.many) return "round";
    if (p.more && big - small !== p.more || p.times && big !== small * p.times || p.ratio && big * p.ratio[1] !== small * p.ratio[0]) return "apart";
    if (p.min && A < p.min) return "small";
    if (p.not && Math.min(w, h) === Math.min(p.not[0], p.not[1])) return "same";
    return "";
  }
  function answers(p) {
    var out = [], n = side(p);
    for (var w = 1; w <= n; w++) for (var h = 1; h <= n; h++) if (!judge(p, w, h)) out.push([w, h]);
    return out;
  }
  function round(age, rng) {
    var plan = PLAN[Math.max(6, Math.min(12, age | 0))] || PLAN[8], out = [];
    plan.forEach(function (kind, i) {   // "8|9" = one or the other, and not the step just done (a second fence yard is a new question)
      var last = out[i - 1], of = String(kind).split("|").map(Number), step;
      if (of.length > 1) of = of.filter(function (s) { return !last || s === 4 || s !== last.step; });
      step = of.length > 1 ? of[Math.floor(rng() * of.length)] : of[0];
      // The last fence yard of a nine-year-old asks for the same fence in another shape.
      out.push(step === 4 && i === 2 && last.step === 4 ? { step: 4, long: last.long, again: 1 } : make(step, rng, last));
    });
    return out;
  }
  window.ZYardRules = { make: make, judge: judge, answers: answers, round: round, plan: PLAN, size: G, side: side, all: UP };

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
    ["n", "r", "yards"].forEach(function (k) { if (!Number.isSafeInteger(s[k]) || s[k] < 0) s[k] = 0; });
    ["d", "pd"].forEach(function (k) {   // a restored "2026-01-02" is the same day
      var m = /^(\d{4})-0?(\d{1,2})-0?(\d{1,2})$/.exec(typeof s[k] === "string" ? s[k] : "");
      if (m) s[k] = m[1] + "-" + m[2] + "-" + m[3]; else delete s[k];
    });
    return s;
  }
  function whole(n) { return Number.isSafeInteger(n) && n > 0 ? n : 0; }
  function tried(ok) {
    var s = load(), d = today();
    if (s.d !== d) {   // yesterday stays until the adventure and the care shelf have counted it. A clock set back a day goes on from that day's own counts.
      var back = s.pd === d, n = back ? whole(s.pn) : 0, r = back ? whole(s.pr) : 0;
      if (s.d) { s.pd = s.d; s.pn = s.n; s.pr = s.r; }
      s.d = d; s.n = n; s.r = r;
    }
    s.n++; if (ok) s.r++;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }
  var steps = function (s) { var d = Array.isArray(s.done) ? s.done : []; return d.filter(function (n, i) { return Number.isInteger(n) && n >= 1 && n <= 12 && d.indexOf(n) === i; }).sort(function (a, b) { return a - b; }); };   // the steps solved at least once, for the math map
  function built(step) { var s = load(); s.yards++; s.done = steps({ done: steps(s).concat(step) }); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  var box = document.createElement("dialog");
  box.id = "yard"; box.setAttribute("aria-labelledby", "ydTitle"); box.setAttribute("data-noko", "");
  box.innerHTML = '<header class="br-top"><button type="button" class="br-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2 id="ydTitle"></h2><span class="br-dots" role="img"></span></header>' +
    '<div class="yd-view"><canvas tabindex="0" role="application"></canvas><input type="range" class="yd-sr" min="1" max="6" step="1" tabindex="-1" data-ax="w"><input type="range" class="yd-sr" min="1" max="6" step="1" tabindex="-1" data-ax="h"></div>' +
    '<div class="yd-desk"><img class="yd-pup" alt=""><p class="yd-say" role="status" aria-live="polite"></p><button type="button" class="yd-go"></button></div>';
  document.body.appendChild(box);
  var q = function (s) { return box.querySelector(s); }, cv = q("canvas"), c = cv.getContext("2d"), say = q(".yd-say"), who = q(".yd-pup"), go = q(".yd-go"), dots = q(".br-dots");
  var g = null, raf = 0, pics = {}, clips = {};
  function pic(src) {
    if (!pics[src]) { pics[src] = new Image(); pics[src].onload = paint; pics[src].src = src; }
    return pics[src].complete && pics[src].naturalWidth ? pics[src] : null;
  }
  function sound(file, vol, rate) {
    if (read("zizzan:sound") === "0") return;
    try { var a = (clips[file] = clips[file] || new Audio("time-defenders/sfx/" + file + ".mp3")).cloneNode(); a.volume = vol || .5; a.playbackRate = rate || 1; a.play().catch(function () {}); } catch (e) {}
  }
  function tell(line, mood) { who.src = g.pup[mood === "no" ? "hm" : mood === "yes" ? "happy" : "sit"]; g.line = line; say.textContent = plain(line()).replace(/ ([×+=÷:]) /g, "\u00a0$1\u00a0").replace(/(\d) m/g, "$1\u00a0m"); say.className = "yd-say " + (mood || ""); }

  /* Steps 7 to 12: the wish, the first miss (what was built, against what was asked), the second miss (how to work it out), the cheer. */
  var UPPER = {
    7: {
      wish: function (p) { return p.area ? t(p.side + " across, " + p.area + " blankets. How many down?", "가로 " + p.side + "칸, 이불 " + p.area + "장. 세로는 몇 칸?") : t(p.side + " across, " + p.long + " fences. How many down?", "가로 " + p.side + "칸, 울타리 " + p.long + "개. 세로는 몇 칸?"); },
      hint: function (p) { return p.area ? t(p.side + " blankets in each row, " + p.area + " in all: " + p.area + " ÷ " + p.side + " rows.", "한 줄에 " + p.side + "장씩 모두 " + p.area + "장이에요. " + p.area + " ÷ " + p.side + "줄이에요.") : t("Half of " + p.long + " is " + p.long / 2 + ": that is one across and one down.", p.long + "개의 반, " + p.long / 2 + "칸이 가로와 세로를 더한 길이예요."); },
      cheer: function (p, w, h) { return p.area ? t(p.area + " ÷ " + w + " = " + h + ". It fits!", p.area + " ÷ " + w + " = " + h + ". 딱 맞아요!") : t(p.long / 2 + " − " + w + " = " + h + ". It closes!", p.long / 2 + " − " + w + " = " + h + ". 딱 맞아요!"); }
    },
    8: {
      wish: function (p) { return p.area ? t(p.area + " blankets. Make a square yard!", "이불 " + p.area + "장으로 정사각형 마당을 만들어 줘!") : t(p.long + " fences. Make a square yard!", "울타리 " + p.long + "개로 정사각형 마당을 만들어 줘!"); },
      hint: function (p) { return p.area ? t("Which number times itself makes " + p.area + "?", "□ × □ = " + p.area + ". □에는 똑같은 수가 들어가요.") : t("Four equal sides share " + p.long + " fences: " + p.long + " ÷ 4.", "네 변의 길이가 같아요. " + p.long + " ÷ 4를 해 봐요."); },
      cheer: function (p, w) { return p.area ? t(w + " × " + w + " = " + p.area + ". A square!", w + " × " + w + " = " + p.area + ". 정사각형이에요!") : t(p.long + " ÷ 4 = " + w + ". A square!", p.long + " ÷ 4 = " + w + ". 정사각형이에요!"); }
    },
    9: {
      wish: function (p) { var a = p.sides && p.sides[0] * p.k, b = p.sides && p.sides[1] * p.k, m = p.area * p.k * p.k, l = p.long * p.k; return p.sides ? t("Make a yard " + a + " m by " + b + " m!", "두 변이 " + a + " m, " + b + " m인 마당을 만들어 줘!") : p.area ? t("Make a yard with an area of " + m + " m²!", "넓이가 " + m + " m²인 마당을 만들어 줘!") : t("Make a yard " + l + " m all the way round!", "둘레가 " + l + " m인 마당을 만들어 줘!"); },
      hint: function (p) { var k = p.k; return p.sides ? t("One square is " + k + " m long, so " + p.sides[0] * k + " m is " + p.sides[0] * k + " ÷ " + k + " squares.", "한 칸은 " + k + " m예요. " + p.sides[0] * k + " m는 " + p.sides[0] * k + " ÷ " + k + "칸이에요.") : p.area ? t("One square is " + k + " m × " + k + " m = " + k * k + " m². So " + p.area * k * k + " ÷ " + k * k + " squares.", "한 칸의 넓이는 " + k + " m × " + k + " m = " + k * k + " m²예요. " + p.area * k * k + " ÷ " + k * k + "칸이에요.") : t("One fence is " + k + " m long, so " + p.long * k + " ÷ " + k + " fences.", "울타리 하나는 " + k + " m예요. " + p.long * k + " ÷ " + k + "개예요."); },
      cheer: function (p, w, h) { var a = w * p.k, b = h * p.k; return p.long ? t(a + " + " + b + " + " + a + " + " + b + " = " + 2 * (a + b) + " m round!", a + " + " + b + " + " + a + " + " + b + " = " + 2 * (a + b) + " m. 딱 맞아요!") : t(a + " × " + b + " = " + a * b + " m². Just right!", a + " × " + b + " = " + a * b + " m². 딱 맞아요!"); }
    },
    10: {
      wish: function (p) { return p.few ? t(p.area + " blankets, with as few fences as you can!", "이불 " + p.area + "장을 깔고, 울타리는 가장 적게 써 줘!") : t(p.area + " blankets. Use the most fences you can on this lawn!", "이불 " + p.area + "장을 깔고, 이 잔디밭에서 울타리를 가장 많이 써 줘!"); },
      hint: function (p) { return p.few ? t("The closer the two sides, the fewer fences.", "두 변의 길이가 비슷할수록 울타리가 적게 들어요.") : t("The longer and thinner the yard, the more fences.", "길쭉할수록 울타리가 많이 들어요."); },
      cheer: function (p, w, h) {   // the other shape beside it: the same area, another perimeter
        var o, P = 2 * (w + h), i;
        for (i = 1; i <= BIG; i++) if (p.area % i === 0 && p.area / i <= BIG && 2 * (i + p.area / i) !== P) o = [i, p.area / i];
        return t(w + " × " + h + " takes " + P + " fences. " + o[0] + " × " + o[1] + " takes " + 2 * (o[0] + o[1]) + "!", w + " × " + h + ": 울타리 " + P + "개. " + o[0] + " × " + o[1] + ": 울타리 " + 2 * (o[0] + o[1]) + "개!");
      }
    },
    11: {
      wish: function (p) { var n = p.area ? t(p.area + " blankets. ", "이불 " + p.area + "장. ") : t(p.long + " fences. ", "울타리 " + p.long + "개. "); return n + (p.more ? t("One side " + p.more + " longer than the other!", "한 변이 다른 변보다 " + p.more + "칸 더 길게!", "", "한 변을 다른 변보다 " + p.more + "칸 더 길게 해 줘.") : t("One side " + (p.times === 2 ? "twice" : p.times + " times") + " as long as the other!", "한 변의 길이가 다른 변의 " + p.times + "배!", "", "한 변의 길이가 다른 변의 " + p.times + "배가 되게 해 줘.")); },
      hint: function (p) {
        if (p.more) return p.long ? t("Both sides make " + p.long / 2 + ". Take away " + p.more + ", then halve it.", "두 변을 더하면 " + p.long / 2 + "칸이에요. " + p.more + "칸을 빼고 반으로 나눠 봐요.") : t("Which two numbers, " + p.more + " apart, multiply to " + p.area + "?", "곱하면 " + p.area + ", 차이는 " + p.more + "인 두 수를 찾아요.");
        return p.long ? t("Both sides make " + p.long / 2 + ". That is " + (p.times + 1) + " short sides.", "두 변을 더하면 " + p.long / 2 + "칸이에요. 짧은 변 " + (p.times + 1) + "개와 같아요.") : t("Cut the yard into " + p.times + " equal squares: " + p.area + " ÷ " + p.times + " in each.", "마당을 똑같은 정사각형 " + p.times + "개로 나눠요. 하나에 " + p.area + " ÷ " + p.times + "장이에요.");
      },
      cheer: function (p, w, h) { var a = Math.max(w, h), b = Math.min(w, h), s = p.more ? a + " − " + b + " = " + p.more : b + " × " + p.times + " = " + a, n = p.long ? t(p.long + " fences", "울타리 " + p.long + "개") : t(p.area + " blankets", "이불 " + p.area + "장"); return t(s + ", and " + n + ". Both right!", s + ", " + n + ". 둘 다 맞아요!"); }
    },
    12: {
      wish: function (p) { return p.max ? t("At most " + p.max + " fences, at least " + p.min + " blankets!", "울타리는 " + p.max + "개 이하, 이불은 " + p.min + "장 이상으로!", "", "울타리는 " + p.max + "개 이하, 이불은 " + p.min + "장 이상으로 만들어 줘.") : (p.area ? t(p.area + " blankets. ", "이불 " + p.area + "장. ") : t(p.long + " fences. ", "울타리 " + p.long + "개. ")) + t("Sides in the ratio " + p.ratio.join(" : ") + "!", "두\u00a0변의 비는 " + p.ratio.join(" : ") + "!"); },
      hint: function (p) {
        if (p.max) return t("Across plus down is " + p.max / 2 + " at most. Keep them close in length.", "가로와 세로를 더해 " + p.max / 2 + "칸 이하예요. 두 변의 길이를 비슷하게 해 봐요.");
        var a = p.ratio[0], b = p.ratio[1];
        return p.long ? t("Both sides make " + p.long / 2 + ". Share it into " + a + " + " + b + " equal parts.", "두 변을 더하면 " + p.long / 2 + "칸. " + (a + b) + "묶음으로 똑같이 나누면 " + a + "묶음, " + b + "묶음이에요.") : t("A " + a + " × " + b + " grid of equal squares: " + p.area + " ÷ " + a * b + " blankets in each.", "똑같은 정사각형을 " + a + "개씩 " + b + "줄 놓은 모양이에요. 하나에 " + p.area + " ÷ " + a * b + "장이에요.");
      },
      cheer: function (p, w, h) { var a = Math.max(w, h), b = Math.min(w, h); return p.max ? t(2 * (w + h) + " fences and " + w * h + " blankets. Both are allowed!", "울타리 " + 2 * (w + h) + "개, 이불 " + w * h + "장. 둘 다 맞아요!") : a === p.ratio[0] ? t("The sides are " + a + " : " + b + ". Just right!", "두 변의 비가 " + a + " : " + b + ". 딱 맞아요!") : t(a + " : " + b + " = " + p.ratio.join(" : ") + ". Just right!", a + " : " + b + " = " + p.ratio.join(" : ") + ". 딱 맞아요!"); }
    }
  };
  function miss(p, w, h, k) {   // the first miss of steps 7 to 12, where the words of steps 1 to 6 do not fit
    var A = w * h, P = 2 * (w + h), a = Math.max(w, h), b = Math.min(w, h), m = p.k;
    if (k === "side") return t("The yard must be " + p.side + " across. This one is " + w + ".", "가로는 " + p.side + "칸이어야 해요. 지금은 " + w + "칸이에요.");
    if (k === "square") return t("This is " + w + " by " + h + ". A square has four equal sides.", "지금은 가로 " + w + "칸, 세로 " + h + "칸이에요. 정사각형은 네 변의 길이가 같아요.");
    if (k === "sides") return t("This yard is " + a * m + " m by " + b * m + " m.", "이 마당은 두 변이 " + a * m + " m, " + b * m + " m예요.");
    if (m && p.long) return t("This yard is " + P * m + " m round, not " + p.long * m + " m.", "이 마당의 둘레는 " + P * m + " m예요. " + p.long * m + " m가 되어야 해요.");
    if (m) return t("This yard is " + w * m + " × " + h * m + " = " + A * m * m + " m².", "지금은 " + w * m + " × " + h * m + " = " + A * m * m + " m²예요.");
    if (k === "gap" && p.max) return t("This yard needs " + P + " fences. " + p.max + " is the most you may use.", "울타리가 " + P + "개 필요해요. " + p.max + "개까지만 쓸 수 있어요.");
    if (k === "small") return t("Only " + A + " blankets fit. It needs at least " + p.min + ".", "이불이 " + A + "장만 들어가요. " + p.min + "장 이상이어야 해요.");
    if (k === "round") return p.few ? t("That took " + P + " fences. The same " + A + " blankets can need fewer!", "울타리 " + P + "개! 이불 " + A + "장은 그대로 두고 더 적게 쓸 수 있어요.") : t("That took " + P + " fences. The same " + A + " blankets can use more!", "울타리 " + P + "개! 이불 " + A + "장은 그대로 두고 더 많이 쓸 수 있어요.");
    if (k === "apart") return p.ratio ? t("The sides are " + a + " : " + b + ". That is not " + p.ratio.join(" : ") + ".", "비가 달라요. 지금은 " + a + " : " + b + ", 만들 비는 " + p.ratio.join(" : ") + "!") :
      p.more ? t("The sides are " + a + " and " + b + ": " + (a - b) + " apart, not " + p.more + ".", "두 변이 " + a + "칸, " + b + "칸이에요. 차이가 " + (a - b) + "칸이에요.") : t("The sides are " + a + " and " + b + ". " + p.times + " × " + b + " is " + p.times * b + ", not " + a + ".", "두 변이 " + a + "칸, " + b + "칸이에요. " + b + "칸의 " + p.times + "배는 " + p.times * b + "칸이에요.");
  }
  function wish(p) {
    if (UPPER[p.step]) return UPPER[p.step].wish(p);
    if (p.step === 2) return t(p.b + " rows of " + p.a + " blankets!", "이불을 " + p.a + "장씩 " + p.b + "줄로 깔아 줘!");
    if (p.step === 1) return t("Lay " + p.area + " blankets for me!", "이불 " + p.area + "장을 깔아 줘!");
    if (p.step === 3) return t("Make a yard for all " + p.area + " blankets!", "이불 " + p.area + "장이 딱 맞는 마당을 만들어 줘!");
    if (p.step === 5) return t(p.long + " fences and " + p.area + " blankets. Use them all!", "울타리 " + p.long + "개, 이불 " + p.area + "장을 다 써 줘!");
    if (p.step === 6) return t(p.long + " fences. Fit the most blankets!", "울타리 " + p.long + "개로 가장 넓은 마당을 만들어 줘!");
    return p.again ? t("Same " + p.long + " fences, a new shape!", "같은 울타리 " + p.long + "개로 다른 모양을 만들어 줘!") : t("Use all " + p.long + " fences!", "울타리 " + p.long + "개를 다 써 줘!");
  }
  function why(p, w, h, k) {
    var A = w * h, P = 2 * (w + h), n;
    if (UPPER[p.step]) { n = g.tries > 1 && k !== "side" ? UPPER[p.step].hint(p) : miss(p, w, h, k); if (n) return n; }
    if (k === "gap") { n = P - p.long; return t("There is a gap! " + n + " more fences needed.", "앗, 틈이 생겼어요! 울타리가 " + n + "개 모자라요.", "", "틈이 있어요. 울타리가 " + n + "개 모자라요."); }
    if (k === "fences") { n = p.long - P; return t(n + (n === 1 ? " fence is" : " fences are") + " left. Find a shape that uses them all.", "울타리가 " + n + "개 남았어요. 다 쓰는 모양을 찾아봐요."); }
    if (k === "bare") { n = A - p.area; return t(n + (n === 1 ? " spot has" : " spots have") + " no blanket.", "이불이 없는 자리가 " + n + "칸 있어요."); }
    if (k === "blankets") { n = p.area - A; return t(n + (n === 1 ? " blanket is" : " blankets are") + " left. " + (p.long ? "Same fences, more room?" : "A bigger yard?"), "이불이 " + n + "장 남았어요. " + (p.long ? "같은 울타리로 더 넓게 해 봐요." : "더 크게 해 볼까요?")); }
    if (k === "rows") return t("All " + p.area + " fit! Now " + p.a + " in each row, " + p.b + " rows.", p.area + "장은 맞아요! 한 줄에 " + p.a + "장씩 " + p.b + "줄로 놓아 봐요.");
    if (k === "wider") return t(A + " blankets fit. The same fences can hold more!", "이불 " + A + "장! 같은 울타리로 더 넓게 만들 수 있어요.");
    return t("That is the shape we just made. Try another!", "방금 만든 모양이에요. 다르게 해 봐요!");
  }
  function cheer(p, w, h) {
    var A = w * h;
    if (p.again && g.before) return A === g.before ? wishDone(p, w, h) : t("Same fences, but " + g.before + " blankets became " + A + "!", "울타리는 같은데 이불이 " + g.before + "장에서 " + A + "장이 됐어요!");
    return wishDone(p, w, h);
  }
  function wishDone(p, w, h) {
    var A = w * h, P = 2 * (w + h);
    if (UPPER[p.step]) return UPPER[p.step].cheer(p, w, h);
    if (p.step === 4) return t(w + " + " + h + " + " + w + " + " + h + " = " + P + ". It closes!", w + " + " + h + " + " + w + " + " + h + " = " + P + ". 딱 맞아요!");
    if (p.step === 6) return t("The most! " + w + " × " + h + " = " + A + " blankets.", "가장 넓어요! " + w + " × " + h + " = " + A + "장이에요.", "That is the most: " + w + " × " + h + " = " + A + " blankets.");
    return h === 1 || w === 1 ? t(A + " blankets. So cosy!", "이불 " + A + "장, 포근해요!", A + " blankets. That is right.", "이불 " + A + "장, 맞아요.") : t(w + " × " + h + " = " + A + ". So cosy!", w + " × " + h + " = " + A + ". 포근해요!", w + " × " + h + " = " + A + ". That fits.", w + " × " + h + " = " + A + ". 딱 맞아요.");
  }

  /* ---------- a round of three yards ---------- */
  function start(step) {
    var own = [];
    if (step) for (var i = 0; i < N; i++) own.push(make(step, Math.random, own[i - 1]));
    g = { i: 0, list: step ? own : round(parseInt(read("zizzan:age"), 10) || 8, Math.random), pup: window.ZBridge.pup(), fresh: !load().yards };
    next();
  }
  function next() {
    var p = g.list[g.i];
    if (p.again) { p.not = g.shape; g.before = g.shape[0] * g.shape[1]; }
    g.p = p; g.w = 1; g.h = 1; g.touched = false; g.tries = 0; g.busy = false; g.shown = null; g.anim = null; g.won = false; g.end = false;
    drop(); who.src = g.pup.sit; words(); tell(function () { return wish(p); }); draw();
  }
  function words() {
    q("h2").textContent = t("Pup yard", "강아지 마당"); q(".br-x").setAttribute("aria-label", t("Back", "뒤로"));
    go.textContent = g.end ? t("Done", "다 했어요") : g.won ? t("Next yard", "다음 마당") : t("Come in!", "들어와!", "Check", "확인");
    dots.innerHTML = g.list.map(function (_, i) { return '<i class="' + (i < g.i || i === g.i && g.won ? "on" : i === g.i ? "now" : "") + '"></i>'; }).join("");
    dots.setAttribute("aria-label", t("Yard " + (g.i + 1) + " of " + N, N + "개 중 " + (g.i + 1) + "번째 마당"));
    box.querySelectorAll(".yd-sr").forEach(function (r) { var w = r.dataset.ax === "w"; r.max = side(g.p); r.value = w ? g.w : g.h; r.setAttribute("aria-label", w ? t("Squares across", "가로 칸 수") : t("Squares down", "세로 칸 수")); });
    cv.setAttribute("aria-label", t("Yard: " + g.w + " across, " + g.h + " down. Use the arrow keys to change it.", "마당: 가로 " + g.w + "칸, 세로 " + g.h + "칸. 화살표 키로 바꿔요."));
  }
  function draw() { go.disabled = g.busy || !g.won && (!g.touched || !!g.shown); words(); paint(); }
  function resize(w, h) {
    if (!g) return;
    w = Math.max(1, Math.min(side(g.p), w)); h = Math.max(1, Math.min(side(g.p), h));
    if (g.busy || g.won || g.touched && w === g.w && h === g.h) return;
    var moved = w !== g.w || h !== g.h;
    if (moved && g.shown) { g.shown = null; tell(function () { return wish(g.p); }); }
    if (moved) sound("tap1", .25, .9 + (w + h) * .04);
    g.touched = true; g.w = w; g.h = h; draw();
  }
  /* Come in: the fences go up one by one, then the blankets go down. That is the check. */
  function check() {
    var p = g.p, w0 = g.w, h0 = g.h, k = judge(p, g.w, g.h), A = g.w * g.h, P = 2 * (g.w + g.h), round = g; drop();
    var have = p.long || p.max, fences = have ? Math.min(P, have) : p.few || p.many ? P : 0, cover = p.area ? Math.min(A, p.area) : have && (k === "gap" || k === "fences" || k === "side") ? 0 : A;
    if (!g.tries) { tried(!k); window.ZBridge.mark("yard", p.step, !k); }
    if (!k) built(p.step);   // saved now: closing while the fences still go up must not lose a yard that was right
    g.busy = true; g.shown = { k: k, fences: fences, cover: cover, P: P, A: A }; draw(); say.className = "yd-say";
    var total = fences + cover, ms = calm.matches ? 0 : Math.min(2300, total * 130), beat = -1;
    play("lay", ms, function (u) {
      var n = Math.floor(u * total); if (n !== beat) { if (beat >= 0 && n % 2 === 0) sound("tap1", .22, n <= fences ? .8 : 1.25); beat = n; }
    }, function () {
      if (g !== round) return;
      if (k) {
        g.tries++; tell(function () { return why(p, w0, h0, k); }, "no"); sound("no1", .25);
        var out = function () { g.busy = false; g.anim = null; draw(); if (g.keys) cv.focus({ preventScroll: true }); };
        return k === "gap" ? play("out", calm.matches ? 0 : 1100, null, out) : out();
      }
      g.shape = [g.w, g.h]; g.won = true; who.src = g.pup.happy; g.end = g.i === N - 1; tell(function () { return cheer(p, w0, h0); }, "yes"); sound("win1", .5);
      try { window.PupSounds && window.PupSounds.bark(g.pup.id, { volume: .5 }); } catch (e) {}
      play("win", calm.matches ? 400 : 1300, null, function () { g.busy = false; g.anim = null; draw(); if (g.keys) go.focus({ preventScroll: true }); });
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
  function fenced(p) { return !!(p.long || p.max || p.few || p.many); }
  function cards(p) {   // what is told beside the lawn, two at most: the scale, the fences, the blankets
    var o = []; if (p.k) o.push("scale"); if (fenced(p)) o.push("fence"); if (p.area || p.most || p.min) o.push("quilt"); return o;
  }
  function place(W, H) {
    var wide = W / H > 1.15, p = g.p, z = Math.max(1, Math.min(1.7, Math.min(W, H) / 400)), strip = wide ? 0 : Math.max(58, Math.min(120, H * .17));
    var G = side(p), big = G > 6, cell = Math.floor(Math.min(((wide ? W * .68 : W) - 44) / G, (H - strip - (big ? 46 : 34)) / G, 96));   // the bigger lawn has its lengths written above it
    var x = wide ? W * .32 + (W * .68 - cell * G) / 2 : (W - cell * G) / 2;
    return { wide: wide, z: z, cell: cell, x: Math.round(x), y: Math.round(strip + (H - strip - cell * G) * (big ? .56 : wide ? .55 : .4)), strip: strip, both: cards(p).length > 1 };
  }
  function num(s, x, y, size, fill, line) {
    c.font = "700 " + size + "px Fredoka,Pretendard,system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = Math.max(3, size * .22);
    c.strokeStyle = line; c.strokeText(s, x, y); c.fillStyle = fill; c.fillText(s, x, y);
  }
  function edges(w, h) {   // panels clockwise from the first post: x, y, 1 = lies across
    var out = [], i;
    for (i = 0; i < w; i++) out.push([i, 0, 1]);
    for (i = 0; i < h; i++) out.push([w, i, 0]);
    for (i = w - 1; i >= 0; i--) out.push([i, h, 1]);
    for (i = h - 1; i >= 0; i--) out.push([0, i, 0]);
    return out;
  }
  function panel(x, y, across, s) {
    c.save(); c.translate(x, y); c.fillStyle = "#23420e55";
    if (across) {
      c.fillRect(2, -1, s - 4, 5); c.fillStyle = "#fffdf4"; c.strokeStyle = "#b9853f"; c.lineWidth = Math.max(1, s * .025);
      var k = s / 4; c.beginPath(); c.rect(1, -s * .2, s - 2, s * .08); c.rect(1, -s * .08, s - 2, s * .08); c.fill(); c.stroke();
      for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(i * k + k * .2, 3); c.lineTo(i * k + k * .2, -s * .26); c.lineTo(i * k + k * .5, -s * .34); c.lineTo(i * k + k * .8, -s * .26); c.lineTo(i * k + k * .8, 3); c.closePath(); c.fill(); c.stroke(); }
    } else {
      c.fillRect(-1, 2, 7, s - 4); c.fillStyle = "#fffdf4"; c.strokeStyle = "#b9853f"; c.lineWidth = Math.max(1, s * .025);
      for (var j = 0; j < 4; j++) { var y0 = j * s / 4 + s * .04; c.beginPath(); c.moveTo(-s * .06, y0 + s * .2); c.lineTo(-s * .06, y0 - s * .1); c.lineTo(0, y0 - s * .16); c.lineTo(s * .06, y0 - s * .1); c.lineTo(s * .06, y0 + s * .2); c.closePath(); c.fill(); c.stroke(); }
    }
    c.restore();
  }
  function pile(kind, n, all, x, y, w, h, z) {   // what is still waiting, every piece countable
    c.fillStyle = "#fffbeaf2"; c.beginPath(); c.roundRect(x, y, w, h, 14); c.fill();
    var badge = 44 * z, s, i, cols, im = pic("yard/quilt.webp"), room = w - badge - 12, sack = all === null, under = !sack && room <= 60 && h > 100, left = badge + 6, down = 0;
    if (under) { room = w - 16; left = 8; down = 38; }   // a tall narrow card: the number on top, the pieces under it
    cols = sack ? 1 : Math.min(all, room > 200 * z ? 10 : 7);   // rows of 7 or 10 never look like an answer: a yard is at most 6 wide
    if (all > 20) cols = [9, 10, 12, 20].reduce(function (a, b) { var size = function (n) { return Math.min(room / n, (h - down - 10) / Math.ceil(all / n)); }; return size(b) > size(a) ? b : a; });   // steps 7 to 12 have bigger piles: rows longer than the lawn, whichever leaves the biggest pieces
    s = Math.min((sack ? room - 14 : room) / cols, (h - down - 10) / Math.ceil((all || 1) / cols), 34 * z);
    var top = y + down + (h - down - s * Math.ceil((all || 1) / cols)) / 2;
    if (sack) { for (i = 2; i >= 0; i--) if (im) c.drawImage(im, x + badge + 6 + i * 7, y + h / 2 - s / 2 - 5 + i * 5, s, s); }
    else if (room > 60) for (i = 0; i < all; i++) {   // no room beside the number on the lowest screens
      var px = x + left + (i % cols) * s, py = top + Math.floor(i / cols) * s;
      c.globalAlpha = i >= n ? .18 : 1;   // a piece that has gone to the yard leaves a pale print (empty dotted boxes read as broken letters)
      if (kind === "fence") panel(px + 1, py + s * .72, 1, s - 2);
      else if (im) c.drawImage(im, px + 1, py + 1, s - 2, s - 2);
      c.globalAlpha = 1;
    }
    num(sack ? "?" : String(n), x + (under ? w / 2 : badge / 2 + 3), under ? y + 23 : y + h / 2 + 1, 27 * z, "#143d38", "#fff");
  }
  function card(kind, text, x, y, w, h, z) {   // steps 7 to 12: an amount that must be worked out, so it is written and not laid out to count
    var s = Math.min(h - 14, 34 * z), size = 24 * z, im = pic("yard/quilt.webp"), cy = y + h / 2;
    c.fillStyle = "#fffbeaf2"; c.beginPath(); c.roundRect(x, y, w, h, 14); c.fill();
    c.font = "700 " + size + "px Fredoka,Pretendard,system-ui,sans-serif"; var wide = c.measureText(text).width; if (wide > w - s - 26) { size *= (w - s - 26) / wide; wide = w - s - 26; }
    var left = x + (w - s - 8 - wide) / 2;
    if (kind === "scale") { c.fillStyle = "#8fc262"; c.strokeStyle = "#2c760a"; c.lineWidth = 2.5; c.fillRect(left, cy - s / 2, s, s); c.strokeRect(left, cy - s / 2, s, s); }
    else if (kind === "fence") panel(left, cy + s * .2, 1, s); else if (im) c.drawImage(im, left, cy - s / 2, s, s);
    num(text, left + s + 8 + wide / 2, cy + 1, size, "#143d38", "#fff");
  }
  function length(text, x, y, turn, z) {   // a length written beside the yard
    c.save(); c.translate(x, y); if (turn) c.rotate(-Math.PI / 2);
    c.font = "700 " + 15 * z + "px Fredoka,Pretendard,system-ui,sans-serif"; var w = Math.max(20 * z, c.measureText(text).width + 12), h = 19 * z;
    c.fillStyle = "#fffbea"; c.strokeStyle = "#143d38"; c.lineWidth = 2; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 8); c.fill(); c.stroke();
    c.fillStyle = "#143d38"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, 0, 1); c.restore();
  }
  function paint() {
    if (!g || !g.p || !box.open) return;
    var W = cv.clientWidth, H = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
    if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    c.setTransform(D, 0, 0, D, 0, 0);
    var p = g.p, G = side(p), pen = fenced(p), L = place(W, H), s = L.cell, X = L.x, Y = L.y, w = g.w, h = g.h, sh = g.shown, an = g.anim || { kind: "", t: 1 }, i, j;
    var im = pic("yard/lawn.webp"); c.fillStyle = "#6fa548"; c.fillRect(0, 0, W, H);
    if (im) {   // a garden seen from above (12-23): the flower beds keep their size at the edges, only the lawn between them stretches
      var bed = Math.min(W, H) / 1024 * (L.wide ? 1.5 : 1), ax = [0, 200, 824, 1024], ay = [0, 200, 1336, 1536], bx = [0, 200 * bed, W - 200 * bed, W], by = [0, 200 * bed, H - 200 * bed, H];
      for (j = 0; j < 3; j++) for (i = 0; i < 3; i++) c.drawImage(im, ax[i], ay[j], ax[i + 1] - ax[i], ay[j + 1] - ay[j], bx[i], by[j], bx[i + 1] - bx[i] + .6, by[j + 1] - by[j] + .6);
    }
    c.fillStyle = "#4f8d1238"; c.beginPath(); c.roundRect(X - 9, Y - 9, s * G + 18, s * G + 18, 12); c.fill();
    c.fillStyle = "#ffffff24"; c.fillRect(X, Y, s * G, s * G);
    for (i = 0; i <= G; i++) {   // mown lines instead of a chequered board: still one square for one blanket, but a lawn
      c.fillStyle = "#2c760a59"; c.fillRect(X + i * s - 1, Y, 2, s * G); c.fillRect(X, Y + i * s - 1, s * G, 2);
      c.fillStyle = "#ffffff47"; c.fillRect(X + i * s + 1, Y, 1.5, s * G); c.fillRect(X, Y + i * s + 1, s * G, 1.5);
    }
    var fencesNow = 0, coverNow = 0;
    if (sh) { var all = sh.fences + sh.cover, n = an.kind === "lay" ? Math.floor(an.t * all) : all; fencesNow = Math.min(n, sh.fences); coverNow = Math.max(0, n - sh.fences); }
    var quilt = pic("yard/quilt.webp"), count = g.tries > 1 || sh && g.tries > 0 && !g.busy && !g.won;
    for (i = 0; i < coverNow; i++) {
      var qx = X + i % w * s, qy = Y + Math.floor(i / w) * s;
      if (quilt) c.drawImage(quilt, qx, qy, s, s); else { c.fillStyle = "#79bdf0"; c.fillRect(qx + 1, qy + 1, s - 2, s - 2); }
    }
    if (sh && an.kind !== "lay" && (sh.k === "bare" || sh.k === "side" && p.area)) for (i = coverNow; i < w * h; i++) hole(X + i % w * s, Y + Math.floor(i / w) * s);
    function hole(x, y) { c.fillStyle = "#8a5a2bb0"; c.fillRect(x + 2, y + 2, s - 4, s - 4); c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.setLineDash([6, 5]); c.strokeRect(x + 4, y + 4, s - 8, s - 8); c.setLineDash([]); num("?", x + s / 2, y + s / 2, s * .5, "#fff", "#5a2f0c"); }
    if (count) for (i = 0; i < coverNow; i++) num(String(i + 1), X + i % w * s + s * .5, Y + Math.floor(i / w) * s + s * .52, s * .36, "#fff", "#1b5a86");

    // the yard's outline
    if (!sh || !pen) { if (!sh) { c.fillStyle = "#ffe98a66"; c.fillRect(X, Y, w * s, h * s); } c.strokeStyle = "#143d38"; c.lineWidth = 4; c.setLineDash([9, 6]); c.strokeRect(X, Y, w * s, h * s); c.setLineDash([]); }
    var rim = edges(w, h), gapAt = null;
    var order = rim.map(function (e, n) { return [e, n]; }).sort(function (a, b) { return a[0][1] + (a[0][2] ? 0 : .5) - b[0][1] - (b[0][2] ? 0 : .5); });
    function fences(front) {
      order.forEach(function (o) {
        var e = o[0], n = o[1], low = !!e[2] && e[1] === h; if (low !== front) return;
        if (n < fencesNow) panel(X + e[0] * s, Y + e[1] * s, e[2], s);
        else if (sh && (sh.k === "gap" || sh.k === "side") && an.kind !== "lay") {
          c.strokeStyle = "#d8330c"; c.lineWidth = 6; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(X + e[0] * s, Y + e[1] * s); c.lineTo(X + (e[0] + (e[2] ? 1 : 0)) * s, Y + (e[1] + (e[2] ? 0 : 1)) * s); c.stroke(); c.setLineDash([]);
        }
        if (n < fencesNow && g.tries > 1 && !g.won && an.kind !== "lay") { var fx = X + (e[0] + (e[2] ? .5 : 0)) * s, fy = Y + (e[1] + (e[2] ? 0 : .5)) * s - (e[2] ? s * .1 : 0); num(String(n + 1), fx, fy, Math.max(11, s * .3), "#fff", "#7a3c08"); }
      });
    }
    if (sh && pen) { for (i = sh.fences; i < rim.length; i++) { gapAt = gapAt || rim[i]; } fences(false); }
    var post = pic("yard/post.webp");
    for (i = 0; i <= G; i++) for (j = 0; j <= G; j++) {
      var own = !i && !j; if (post) { var pw = own ? s * .3 : Math.max(7, s * .15), ph = pw * post.naturalHeight / post.naturalWidth; c.drawImage(post, X + i * s - pw / 2, Y + j * s - ph * .6, pw, ph); }
    }
    dog();
    if (sh && pen) fences(true);
    if (G > 6) {   // how long the sides are: the side that was given, and after a try both sides of the yard that was built
      var up = Y - s * .3 - 8 * L.z, far = p.k ? " m" : "", per = p.k || 1;
      if (sh && an.kind !== "lay" && an.kind !== "out") { length(w * per + far, X + w * s / 2, up, false, L.z); length(h * per + far, Math.max(11 * L.z, X - s * .1 - 10 * L.z), Y + (h > 1 ? Math.floor(h / 2) : .5) * s, !!p.k, L.z); }
      else if (p.side && !sh) {
        c.strokeStyle = "#fffbea"; c.lineWidth = 7; c.lineCap = "round"; bar(); c.strokeStyle = "#143d38"; c.lineWidth = 3; bar(); c.lineCap = "butt";
        length(String(p.side), X + p.side * s / 2, up, false, L.z);
      }
    }
    function bar() { var x = X + p.side * s; c.beginPath(); c.moveTo(X, up - 6); c.lineTo(X, up + 6); c.moveTo(X, up); c.lineTo(x, up); c.moveTo(x, up - 6); c.lineTo(x, up + 6); c.stroke(); }
    if (!g.won && !sh || !g.won && !g.busy) handle();

    var ps = L.wide ? { x: 12, w: W * .32 - 20, h: L.both ? (H - 34) / 2 : Math.min(H - 24, 150), y: 12 } : { x: 10, w: L.both ? W / 2 - 15 : W - 20, h: L.strip - 12, y: 8 };
    cards(p).forEach(function (kind, i) {
      var x = i && !L.wide ? ps.x + ps.w + 10 : ps.x, y = i && L.wide ? ps.y + ps.h + 10 : ps.y, all = p.long || p.max, m = p.k;
      if (kind === "scale") card(kind, m + " m × " + m + " m", x, y, ps.w, ps.h, L.z);
      else if (kind === "fence") { if (m) card(kind, p.long * m + " m", x, y, ps.w, ps.h, L.z); else if (all) pile(kind, all - fencesNow, all, x, y, ps.w, ps.h, L.z); else card(kind, sh ? String(fencesNow) : "?", x, y, ps.w, ps.h, L.z); }
      else if (m) card(kind, p.area * m * m + " m²", x, y, ps.w, ps.h, L.z);
      else if (p.min) card(kind, t(p.min + " or more", p.min + "장 이상"), x, y, ps.w, ps.h, L.z);
      else pile(kind, p.area ? p.area - coverNow : 0, p.area || null, x, y, ps.w, ps.h, L.z);
    });

    function handle() {
      var hx = X + w * s, hy = Y + h * s, demo = !g.touched && !calm.matches, u = demo ? performance.now() / 1500 % 1.35 : 0;
      if (g.tries > 2 && !g.busy) { var a = answers(p)[0]; c.save(); c.globalAlpha = .85; c.strokeStyle = "#d8330c"; c.lineWidth = 4; c.setLineDash([4, 6]); c.beginPath(); c.arc(X + a[0] * s, Y + a[1] * s, 17, 0, 7); c.stroke(); c.restore(); c.setLineDash([]); }
      if (demo) {   // nothing touched yet: the corner shows that it can be pulled
        var k = Math.min(1, u), ez = k * k * (3 - 2 * k); hx += ez * s * 1.6; hy += ez * s * .9;
        c.strokeStyle = "#143d3899"; c.lineWidth = 3; c.setLineDash([6, 6]); c.strokeRect(X, Y, hx - X, hy - Y); c.setLineDash([]);
        cancelAnimationFrame(raf); raf = requestAnimationFrame(paint);
      }
      var R = Math.max(19, Math.min(26, s * .42)); c.fillStyle = "#0000002e"; c.beginPath(); c.arc(hx + 1, hy + 4, R, 0, 7); c.fill();
      c.fillStyle = "#ffc22e"; c.strokeStyle = "#fff"; c.lineWidth = 4; c.beginPath(); c.arc(hx, hy, R, 0, 7); c.fill(); c.stroke();
      c.strokeStyle = "#4a2500"; c.lineWidth = 3.5; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath();   // a two-way arrow
      var d = R * .42, e = R * .34; c.moveTo(hx - d, hy - d); c.lineTo(hx + d, hy + d); c.moveTo(hx - d + e, hy - d); c.lineTo(hx - d, hy - d); c.lineTo(hx - d, hy - d + e); c.moveTo(hx + d - e, hy + d); c.lineTo(hx + d, hy + d); c.lineTo(hx + d, hy + d - e); c.stroke();
    }
    function dog() {
      var P = g.pup, out = an.kind === "out", win = g.won; if (!out && !win) return;
      var src = out ? P.run : P.happy, m = pic(src) || pic(P.sit); if (!m) return;
      var size = Math.min(s * 3 * P.big, Math.max(s * 1.9, h * s * 1.2), H * .5), x = X + w * s / 2, y = Y + h * s * .5 + size * .42, flip = false, u = an.t;
      if (out) {   // through the gap and away
        var gx = X + (gapAt[0] + (gapAt[2] ? .5 : 0)) * s, gy = Y + (gapAt[1] + (gapAt[2] ? 0 : .5)) * s; size = s * 1.3 * P.big;
        var a = Math.min(1, u * 2), b = Math.max(0, u * 2 - 1); x += (gx - x) * a; y = Y + h * s / 2 + (gy - Y - h * s / 2) * a + size * .4; x += (gapAt[0] === 0 && !gapAt[2] ? -1 : 1) * b * W * .8; y += gapAt[2] ? b * s : 0;
        flip = (gapAt[0] === 0 && !gapAt[2]) !== /(olive_baby|dough_baby|dough_junior)_run/.test(src); y -= Math.abs(Math.sin(u * 16)) * 7;
      } else if (an.kind === "win") y -= Math.abs(Math.sin(u * 13)) * 14 * (1 - u) + Math.max(0, .25 - u) * 4 * s;
      var dh = size, dw = dh * m.naturalWidth / m.naturalHeight;
      c.fillStyle = "#12302a40"; c.beginPath(); c.ellipse(x, y, dw * .36, dh * .07, 0, 0, 7); c.fill();
      c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.drawImage(m, -dw / 2, -dh, dw, dh); c.restore();
      if (an.kind === "win") for (var i = 0; i < 7; i++) { var A = -Math.PI / 2 + (i - 3) * .42, d = 26 + 74 * Math.min(1, u * 1.6); heart(x + Math.cos(A) * d, y - dh * .6 + Math.sin(A) * d, 9 + i % 3 * 3, Math.min(1, (1 - u) * 2)); }
    }
    function heart(x, y, k, al) {
      c.save(); c.globalAlpha = al; c.translate(x, y); c.scale(k / 10, k / 10); c.fillStyle = "#ff5d7d"; c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 9);
      c.bezierCurveTo(-16, -3, -9, -14, 0, -6); c.bezierCurveTo(9, -14, 16, -3, 0, 9); c.stroke(); c.fill(); c.restore();
    }
  }

  /* ---------- one finger, or the arrow keys ---------- */
  var hand = null, wide = 0;
  function drop() { if (hand !== null) { try { cv.releasePointerCapture(hand); } catch (e) {} } hand = null; }
  box.addEventListener("input", function (e) { var r = e.target; if (!g || !r.dataset.ax) return; var v = parseInt(r.value, 10) || 1; resize(r.dataset.ax === "w" ? v : g.w, r.dataset.ax === "h" ? v : g.h); words(); });
  addEventListener("storage", function (e) { if (box.open && (e.key === null || e.newValue === null && (e.key === KEY || /^zizzan:(?:welcome:v1|age)$/.test(e.key)))) box.close(); });   // erased in another tab: this round is over. Another tab that is only playing leaves it alone.
  function pull(e) {
    var r = cv.getBoundingClientRect(), L = place(cv.clientWidth, cv.clientHeight);
    resize(Math.round((e.clientX - r.left - L.x) / L.cell), Math.round((e.clientY - r.top - L.y) / L.cell));
  }
  cv.addEventListener("pointerdown", function (e) {
    if (hand !== null || e.button || !g || g.busy || g.won) return;
    var r = cv.getBoundingClientRect(), L = place(cv.clientWidth, cv.clientHeight), x = e.clientX - r.left - L.x, y = e.clientY - r.top - L.y, end = L.cell * side(g.p) + 26;
    if (x < -26 || y < -26 || x > end || y > end) return;
    hand = e.pointerId; g.keys = false; try { cv.setPointerCapture(hand); } catch (x) {} pull(e);
  });
  cv.addEventListener("pointermove", function (e) { if (e.pointerId === hand) pull(e); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { cv.addEventListener(n, function (e) { if (e.pointerId === hand) hand = null; }); });
  cv.addEventListener("keydown", function (e) {
    var d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (!g || e.ctrlKey || e.metaKey || e.altKey) return;
    if (d) { e.preventDefault(); g.keys = true; resize(g.w + d[0], g.h + d[1]); }
    else if (e.key === "Enter" && !go.disabled) { e.preventDefault(); g.keys = true; go.click(); }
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
  new ResizeObserver(function () { if (cv.clientWidth !== wide) { wide = cv.clientWidth; drop(); } paint(); }).observe(cv);   // a turned screen ends the drag; the words growing a line does not
  new MutationObserver(function () { if (g && box.open && g.line) { var mood = say.className; tell(g.line); say.className = mood; draw(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  window.ZYard = {
    stepCount: 12,
    open: function (step) { if (box.open || !window.ZBridge) return; old = parseInt(read("zizzan:age"), 10) >= 10; box.classList.toggle("older", old); box.showModal(); start(step >= 1 && step <= 12 ? Math.floor(step) : 0); },   // a step comes from the math map: three yards of that step
    done: function () { return steps(load()); },
    right: function () { var s = load(), by = {}; if (s.pd && whole(s.pr)) by[s.pd] = whole(s.pr); if (s.d && s.r) by[s.d] = s.r; return by; },   // right at the first check, today and the day before: they earn care items like sums do (village/care.js)
    count: function (day) { var s = load(); return s.d === day ? s.n : s.pd === day && Number.isSafeInteger(s.pn) && s.pn > 0 ? s.pn : 0; },
    total: function () { return load().yards; },
    round: function () { return g; }   // read by the browser test
  };
})();
