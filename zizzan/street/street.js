/* 12-23 Pizza Street: the number line, and what the morning is for (Gemini wide -> Astra deep; one walk a morning is ours).
   Seven houses stand in a row, their numbers go up by the same step. The pup hops along with the finger and knocks where the clue says.
   A morning after a finished adventure there are paw prints on the street: three clues, and at the third door something for a secret party
   comes out. Fourteen mornings, and the party turns out to be for the child. A missed day costs nothing: the next clue waits. */
(function () {
  "use strict";
  var KEY = "zizzan:street:v1", N = 3, HOUSES = 7, HOME = 3;   // HOME = the pizzeria, house four: a walk starts there

  /* ---------- the sums, without a page (tests/street_rules.test.cjs) ----------
     House i (0 to 6) has the number (from + i × unit) ÷ den. "jump" = so many houses from here, "find" = the house with this number. */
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
    neg10: { step: 6, ask: "jump", unit: [10], zero: 1, from: function (u) { return -3 * u; } }
  };
  var PLAN = { 6: ["paws"], 7: ["cross"], 8: ["hundred", "twos", "fives", "tens"], 9: ["hundreds", "gap2", "gap3"], 10: ["gap4", "half", "tenths", "quarter"], 11: ["thirds", "fourths", "sixths"], 12: ["sixths", "neg1", "neg5", "neg10"] };
  var HOPS = [[1, 2], [2, 4], [2, 6]];   // the hops grow through a round
  function int(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
  function pick(list, rng) { return list[Math.floor(rng() * list.length)]; }
  function byStep(step) { return Object.keys(SPEC).filter(function (k) { return SPEC[k].step === step; }); }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  /* The number on house i: { w, n, d } for a fraction, otherwise only text. */
  function plate(p, i) {
    var v = p.from + i * p.unit;
    if (!p.frac) return { s: (v < 0 ? "−" : "") + String(Math.round(Math.abs(v) / p.den * 100) / 100) };
    var w = Math.floor(v / p.den), r = v - w * p.den, k = gcd(r, p.den);
    return r ? { w: w, n: r / k, d: p.den / k, s: (w ? w + " " : "") + r / k + "/" + p.den / k } : { s: String(w) };
  }
  function line(kind, rng) { var s = SPEC[kind], u = pick(s.unit, rng); return { kind: kind, step: s.step, ask: s.ask, unit: u, from: s.from(u, rng), den: s.den || 1, frac: s.frac || 0 }; }
  /* One clue. a = where the pup stands, i = first, second or third, end = the door the walk must reach (or -1). */
  function make(kind, rng, a, i, prev, end) {
    var s = SPEC[kind], p = prev && prev.kind === kind ? { kind: kind, step: s.step, ask: s.ask, unit: prev.unit, from: prev.from, den: prev.den, frac: prev.frac } : line(kind, rng), hop = HOPS[i], all = [], k, near = end >= 0 && i === 1 && s.ask === "jump" ? 1 : 0;   // near: leave more than one hop for the last clue, where the street allows it
    for (; !all.length; near--) for (k = 0; k < HOUSES; k++) {
      var far = Math.abs(k - a), left = Math.abs(k - end);
      if (k !== a && k !== end && (s.ask === "find" || far >= hop[0] && far <= hop[1]) && left > near) all.push(k);
    }
    p.a = a; p.T = end >= 0 && i === N - 1 ? end : pick(all, rng);
    if (s.step === 1) p.known = [0, 1, 2, 3, 4, 5, 6];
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

  if (!window.HTMLDialogElement || !document.body) return;

  /* ---------- page ---------- */
  var ko = function () { return document.documentElement.lang === "ko"; }, t = function (en, kr) { return ko() ? kr : en; };
  var read = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function whole(n) { return Number.isSafeInteger(n) && n > 0 ? n : 0; }
  var steps = function (s) { var d = Array.isArray(s.done) ? s.done : []; return d.filter(function (n, i) { return Number.isInteger(n) && n >= 1 && n <= 6 && d.indexOf(n) === i; }).sort(); };
  function load() {
    var s; try { s = JSON.parse(read(KEY)); } catch (e) {}
    if (!s || typeof s !== "object" || Array.isArray(s)) s = {};
    ["n", "r", "doors", "walk", "shown"].forEach(function (k) { if (!Number.isSafeInteger(s[k]) || s[k] < 0) s[k] = 0; });
    ["d", "pd", "last"].forEach(function (k) {   // a restored "2026-01-02" is the same day
      var m = /^(\d{4})-0?(\d{1,2})-0?(\d{1,2})$/.exec(typeof s[k] === "string" ? s[k] : "");
      if (m && new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).getUTCDate() === +m[3] && m[2] < 13) s[k] = m[1] + "-" + m[2] + "-" + m[3]; else delete s[k];
    });
    return s;
  }
  function keep(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function tried(ok) {
    var s = load(), d = today();
    if (s.d !== d) {   // yesterday stays until the care shelf has counted it. A clock set back a day goes on from that day's own counts.
      var back = s.pd === d, n = back ? whole(s.pn) : 0, r = back ? whole(s.pr) : 0;
      if (s.d) { s.pd = s.d; s.pn = s.n; s.pr = s.r; }
      s.d = d; s.n = n; s.r = r;
    }
    s.n++; if (ok) s.r++; keep(s);
  }
  function served(step, last) {
    var s = load(); s.doors++; s.done = steps({ done: steps(s).concat(step) });
    if (last && s.walk === g.walk) { s.walk++; s.last = today(); }   // another tab may have taken this walk already
    keep(s);
  }
  function unwrapped() { var s = load(); s.shown = Math.max(s.shown, g.walk + 1); keep(s); }
  function ready(awards) {
    if (!awards) try { awards = JSON.parse(read("zizzan:welcome:v1")).awards; } catch (e) {}
    return due(load(), awards, today());
  }

  var box = document.createElement("dialog");
  box.id = "pizzastreet"; box.setAttribute("aria-labelledby", "stTitle"); box.setAttribute("data-noko", "");
  box.innerHTML = '<header class="br-top"><button type="button" class="br-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2 id="stTitle"></h2><span class="br-dots" role="img"></span></header>' +
    '<div class="st-view"><canvas tabindex="0" role="application" aria-describedby="stOrder"></canvas><p class="st-hid" id="stOrder"></p><input type="range" class="st-sr" min="1" max="7" step="1" tabindex="-1" aria-describedby="stOrder"></div>' +
    '<div class="st-desk"><img class="st-pup" alt=""><p class="st-say" role="status" aria-live="polite"></p><button type="button" class="st-go"></button></div>';
  document.body.appendChild(box);
  var q = function (s) { return box.querySelector(s); }, cv = q("canvas"), c = cv.getContext("2d"), say = q(".st-say"), who = q(".st-pup"), go = q(".st-go"), dots = q(".br-dots"), slide = q(".st-sr");
  var g = null, raf = 0, idle = 0, pics = {}, clips = {};
  var GOLD = "#f5b301", INK = "#143d38";
  function pic(src) {
    if (!pics[src]) { pics[src] = new Image(); pics[src].onload = function () { paint(); }; pics[src].src = src; }
    return pics[src].complete && pics[src].naturalWidth ? pics[src] : null;
  }
  function sound(file, vol, rate) {
    if (read("zizzan:sound") === "0") return;
    try { var a = (clips[file] = clips[file] || new Audio("time-defenders/sfx/" + file + ".mp3")).cloneNode(); a.volume = vol || .5; a.playbackRate = rate || 1; a.play().catch(function () {}); } catch (e) {}
  }
  function tell(text, mood) { who.src = g.pup[mood === "no" ? "hm" : mood === "yes" ? "happy" : "sit"]; g.line = text; say.textContent = text(); say.className = "st-say " + (mood || ""); }

  /* ---------- words ---------- */
  function amount(p) { return plate({ from: 0, unit: p.unit, den: p.den }, Math.abs(p.n)).s; }
  function clue(p) { return p.ask === "jump" ? (p.n > 0 ? "+" : "−") + amount(p) : plate(p, p.T).s; }
  function wish(p) {
    if (p.step === 1) return t("Follow the paw prints! Which door?", "발자국을 따라가! 어느 문일까?");
    if (p.step === 2) return p.n > 0 ? t("Find the house " + p.n + " more than " + plate(p, p.a).s + "!", plate(p, p.a).s + "보다 " + p.n + " 큰 집을 찾아!") : t("Find the house " + -p.n + " less than " + plate(p, p.a).s + "!", plate(p, p.a).s + "보다 " + -p.n + " 작은 집을 찾아!");
    if (p.ask === "jump") return t("From " + plate(p, p.a).s + ", go " + clue(p) + "!", plate(p, p.a).s + "에서 " + clue(p) + "만큼 가 봐!");
    return t("Find house " + clue(p) + "!", "숫자 " + clue(p) + ", 어느 집일까?");
  }
  function why(p, k, A) {
    if (k === "stay") return t("The pup must hop to another door!", "다른 문으로 뛰어가야 해!");
    if (k === "way") return p.step === 1 ? t("Look which way the paws go!", "발자국이 어느 쪽으로 가는지 봐!") : t("+ goes right, − goes left!", "+는 오른쪽, −는 왼쪽이야!");
    if (k === "start") return t("Hop first, then count 1!", "한 칸 뛰고 나서 1이야!");
    var here = plate(p, A).s;
    if (p.ask === "find") return t("This is " + here + ". Look for " + clue(p) + "!", "여기는 " + here + "! " + clue(p) + ", 어디 있을까?");
    return A * p.n < p.T * p.n ? t("Not far enough! Count again.", "조금 더 가야 해! 다시 세어 봐.") : t("Too far! Count again.", "너무 멀리 갔어! 다시 세어 봐.");
  }
  function hop(p) { return plate({ from: 0, unit: p.unit, den: p.den, frac: p.frac }, 1).s; }
  /* The words lead on with the picture: first the slip, then the hops, at last the door. */
  function aid(p, k, n, A) {
    if (n < 2) return why(p, k, A);
    if (n > 2) return t("Knock where the red ring is!", "빨간 동그라미가 있는 문이야!");
    if (p.step === 1) return t("Count each hop: " + [1, 2, 3, 4, 5, 6].slice(0, Math.abs(p.n)).join(", ") + "!", "뛸 때마다 세어 봐: " + ["하나", "둘", "셋", "넷", "다섯", "여섯"].slice(0, Math.abs(p.n)).join(", ") + "!");
    return p.frac ? t(p.den + " hops make 1. Count them!", p.den + "칸을 가야 1이야. 세어 봐!") : t("Every hop is " + hop(p) + "!", "한 칸에 " + hop(p) + "씩이야!");
  }
  function cheer(p) {
    if (p.ask === "find") return t("Here it is: " + clue(p) + "!", "찾았다! 여기가 " + clue(p) + "!");
    return plate(p, p.a).s + (p.n > 0 ? " + " : " − ") + amount(p) + " = " + plate(p, p.T).s + "!";
  }
  var NAMES = [["Olive", "올리브"], ["Dough", "도우"], ["Roni", "로니"], ["Cheddar", "체다"]], GROWN = ["olive_sit", "dough_wag", "roni_nip", "cheddar_sit"];
  function guests() { return [1, 3, 0, 2].filter(function (id) { return id !== g.pup.id; }); }
  function gift(walk) {   // what comes out of the third door
    var n = function (i) { return t(NAMES[guests()[i]][0], NAMES[guests()[i]][1]); };
    return [
      t("A red tablecloth! What is it for?", "빨간 식탁보네! 어디에 쓸까?"),
      t("Little lamps! They are still dark.", "꼬마전구야! 아직 불은 안 켜져."),
      t("A giant empty tray! What goes on it?", "엄청 큰 빈 쟁반! 뭘 담을까?"),
      t("Soft pizza dough! Is someone baking?", "말랑한 피자 반죽! 누가 굽나 봐."),
      t("Four cushions! Who will sit there?", "방석이 네 개! 누가 앉을까?"),
      t("Three letters! Who are they for?", "편지가 세 통! 누구한테 갈까?"),
      t("The lamps are on! Someone is peeking!", "불이 켜졌다! 누가 내다보고 있어!"),
      t(n(0) + " got a letter and came!", n(0) + ": 편지 받고 왔어!"),
      t(n(1) + " is here too! What is it all for?", n(1) + ": 나도 왔어! 무슨 날이야?"),
      t("Fresh tomatoes! Almost ready.", "싱싱한 토마토! 거의 다 됐어."),
      t(n(2) + " came running!", n(2) + ": 나도 불렀지? 뛰어왔어!"),
      t("The lamps shine in every colour!", "전구가 알록달록 반짝여!"),
      t("A card! It says: For my teacher.", "카드다! “문제를 풀어 준 너에게”"),
      t("Surprise! The party was for YOU!", "짜잔! 전부 너를 위한 파티였어!")
    ][walk] || t("Pizza delivered! Their lights go on.", "피자 배달 끝! 창문에 불이 켜졌어.");
  }
  function describe(p) {   // the whole puzzle in words for a screen reader, every time
    var houses = g.seen.slice().sort().map(function (i) { return t("House " + (i + 1) + " has the number " + plate(p, i).s, (i + 1) + "번째 집은 " + plate(p, i).s); }).join(", ");
    return t("Seven houses in a row. ", "집 일곱 채가 나란히 있어요. ") + houses + ". " + t("The pup stands at house " + (g.v + 1) + ". ", "강아지는 " + (g.v + 1) + "번째 집 앞에 있어요. ") +
      (p.ask === "jump" ? t("Clue: from house " + (p.a + 1) + ", " + Math.abs(p.n) + (p.step === 1 ? " hops " : " in steps: ") + (p.step === 1 ? p.n > 0 ? "to the right." : "to the left." : clue(p) + "."), "단서: " + (p.a + 1) + "번째 집에서 " + (p.step === 1 ? (p.n > 0 ? "오른쪽" : "왼쪽") + "으로 " + Math.abs(p.n) + "칸." : clue(p) + ".")) : t("Clue: the number " + clue(p) + ".", "단서: 숫자 " + clue(p) + ".")) +
      (g.shown && g.shown.k && !g.busy ? " " + aid(p, g.slip, g.tries, g.sent[g.sent.length - 1]) : "") + (g.tries > 2 && !g.won ? t(" It is house " + (p.T + 1) + ".", " " + (p.T + 1) + "번째 집이에요.") : "");
  }

  /* ---------- a round of three doors ---------- */
  function start(kinds, story, again) {   // again: the last walk's gift was never seen, the page was closed too soon. Its door opens once more.
    var s = load(), rng = Math.random, age = parseInt(read("zizzan:age"), 10) || 8, walk = again ? s.walk - 1 : s.walk;
    g = { i: again ? N - 1 : 0, pup: window.ZBridge.pup(), story: story || again, walk: walk, have: walk, list: round(kinds || kindsFor(age, rng), rng, story || again ? door(walk) - 1 : -1), x: HOME };
    next();
    if (again) { g.v = g.x = g.p.T; g.touched = g.busy = true; opened(true); }
  }
  function next() {
    var p = g.list[g.i];
    g.p = p; g.v = p.a; g.x = p.a; g.touched = false; g.tries = 0; g.sent = []; g.seen = p.known.slice(); g.busy = false; g.shown = null; g.anim = null; g.won = false; g.end = false; g.move = null;
    drop(); who.src = g.pup.sit; words(); tell(function () { return wish(p); }); draw();
  }
  function words() {
    q("h2").textContent = t("Pizza Street", "피자 골목"); q(".br-x").setAttribute("aria-label", t("Back", "뒤로"));
    go.textContent = g.end ? t("Done", "다 했어요") : g.won ? t("Next clue", "다음 단서") : t("Knock knock!", "똑똑!");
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
    if (!g.tries) { tried(!k); window.ZBridge.mark("pizzastreet", p.step, !k); }
    if (!k) served(p.step, last);   // saved now: closing while the door still opens must not lose a clue that was right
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
      if (last) { g.have = g.walk + 1; unwrapped(); tell(function () { return gift(mine.walk); }, "yes"); }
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
  function party(L, W, H, k, now, grand) {   // grand: the evening of the last walk, the table fills the picture
    var y0 = L.base + L.pup * .5, room = H - y0, tw = grand ? Math.min(W * .56, H * .78, 560) : Math.min(W * .5, room * 1.02, 380), mid = W / 2, foot = H - Math.max(6, room * .13), top = foot - tw * .37, i;
    if (room < 26) return;
    [[0, 1, 1.02], [.74, 5, .4], [-.74, 10, .42]].forEach(function (m) {   // chalk rings on the pavement: something is still to come here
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
    shade(mid, foot, tw * 1.05); put("table", mid, foot, tw);
    if (k >= 5) { shade(mid + tw * .74, foot, tw * .34); put("cushions", mid + tw * .74, foot + 2, tw * .33); }
    if (k >= 10) { shade(mid - tw * .74, foot, tw * .36); put("tomatoes", mid - tw * .74, foot + 2, tw * .38); }
    if (k >= 3) put("tray", mid, top + tw * .13, tw * .46);
    if (k >= 14) { var im = pic("village/pizza_pepperoni.webp"), pw = tw * .4; if (im) c.drawImage(im, mid - pw / 2, top - tw * .125, pw, pw * .56); }
    else if (k >= 4) put("dough", mid, top + tw * .08, tw * .3);
    if (k >= 6 && k < 8) put("letters", mid - tw * .33, top + tw * .07, tw * .19);
    if (k >= 13 && !grand) card(mid + tw * .34, top - tw * .01, tw * .22);
  }
  function lamps(L, k, now) {   // across the street: dark on the second day, warm on the seventh, in colours on the twelfth
    if (k < 2) return;
    var x0 = L.x, x1 = L.x + L.cell * HOUSES, y = L.base - L.hh + 112 * L.v, n = 14, at = function (u) { return [x0 + (x1 - x0) * u, y + Math.sin(u * Math.PI * 2 % Math.PI) * L.cell * .3]; }, i, p;
    c.strokeStyle = "#4a3524"; c.lineWidth = 2; c.beginPath(); for (i = 0; i <= 56; i++) { p = at(i / 56); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke();
    for (i = 0; i < n; i++) {
      p = at((i + .5) / n); var r = Math.max(3, L.cell * .075), on = k >= 7, col = k >= 12 ? LAMPS[i % LAMPS.length] : "#ffd97a", tw = calm.matches ? 1 : .75 + .25 * Math.sin(now / 300 + i * 1.7);
      if (on) { var s = c.createRadialGradient(p[0], p[1] + r, 0, p[0], p[1] + r, r * 4); s.addColorStop(0, col); s.addColorStop(1, col + "00"); c.globalAlpha = .75 * tw; c.fillStyle = s; c.beginPath(); c.arc(p[0], p[1] + r, r * 4, 0, 7); c.fill(); c.globalAlpha = 1; }
      c.fillStyle = on ? "#fffbe8" : "#b9b3a6"; c.strokeStyle = on ? col : "#7d766a"; c.lineWidth = 1.6; c.beginPath(); c.arc(p[0], p[1] + r, r, 0, 7); c.fill(); c.stroke();
    }
  }
  function doorway(L, i) { var d = ART.doors[i]; return [L.x + (i + d[0]) * L.cell, L.base - ART.top * L.v, L.cell * d[1], (ART.top - ART.step) * L.v]; }   // left, top, width, height
  function arc(L, a, b, text, col, y) {   // one hop above the doors
    var x0 = L.x + (a + .5) * L.cell, x1 = L.x + (b + .5) * L.cell, up = Math.min(L.cell * .42, Math.max(14, y - L.ch - 12));
    [["#fff", 7], [col, 3.4]].forEach(function (s) { c.strokeStyle = s[0]; c.lineWidth = s[1]; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y - up * 2, x1, y); c.stroke(); });
    var side = Math.sign(b - a); c.fillStyle = col; c.beginPath(); c.moveTo(x1 + side * 1, y + 5); c.lineTo(x1 - side * 9, y - 3); c.lineTo(x1 + side * 3, y - 8); c.fill();
    if (text) { var s = Math.min(L.cell * .4, 26); font(s); while (c.measureText(text).width > L.cell * .92 && s > 9) font(--s); c.lineWidth = s * .3; c.lineJoin = "round"; c.strokeStyle = "#fff"; c.strokeText(text, (x0 + x1) / 2, y - up * 1.12); c.fillStyle = col; c.fillText(text, (x0 + x1) / 2, y - up * 1.12); }
  }
  function paint() {
    if (!g || !g.p || !box.open) return;
    var W = cv.clientWidth, H = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
    if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    c.setTransform(D, 0, 0, D, 0, 0);
    var p = g.p, L = place(W, H), an = g.anim || { kind: "", t: 1 }, now = performance.now(), still = calm.matches, again = false, i, x, d, s;
    var last = g.story && g.i === N - 1, fly = last && an.kind === "win" ? an.t : last && g.won ? 1 : 0, grand = last && g.won && g.walk === DOORS.length - 1 && g.have >= DOORS.length, wrong = g.shown && g.shown.k && an.kind !== "knock", have = g.have;
    // the sky with the sea behind the houses, and the square before them
    var air = pic("street/square.webp"), cut = ART.ground; c.fillStyle = "#5cb8f0"; c.fillRect(0, 0, W, L.base); c.fillStyle = "#efc78a"; c.fillRect(0, L.base, W, H - L.base);
    if (air) {
      var aw = air.naturalWidth, ah = air.naturalHeight, k = Math.max(W / aw, L.base / (ah * cut)); c.drawImage(air, (aw - W / k) / 2, ah * cut - L.base / k, W / k, L.base / k, 0, 0, W, L.base);
      k = Math.max(W / aw, (H - L.base) / (ah * (1 - cut))); c.drawImage(air, (aw - W / k) / 2, ah * cut, W / k, (H - L.base) / k, 0, L.base, W, H - L.base);
    }
    // seven houses, each brought to the same width
    var row = pic("street/houses.webp");
    for (i = 0; i < HOUSES; i++) {
      x = L.x + i * L.cell;
      if (row) { var ty = L.base - L.hh; rows(L.floors).forEach(function (r) { var h = (r[1] - r[0]) * L.v; c.drawImage(row, ART.cuts[i], r[0], ART.cuts[i + 1] - ART.cuts[i], r[1] - r[0], x, ty, L.cell + .6, h + .6); ty += h; }); }
      else { c.fillStyle = ["#f6cf5a", "#e8735a", "#f3e3c2", "#c9683c", "#7fb8e0", "#9ed8b4", "#b9a3dc"][i]; c.fillRect(x, L.base - L.hh * .85, L.cell, L.hh * .85); }
    }
    s = c.createLinearGradient(0, L.base, 0, L.base + 12); s.addColorStop(0, "#5b2f0a66"); s.addColorStop(1, "#5b2f0a00"); c.fillStyle = s; c.fillRect(L.x, L.base, L.cell * HOUSES, 12);
    for (i = 0; i < Math.min(7, Math.max(0, have - DOORS.length)); i++) {   // after the party each house that got a pizza lights its windows
      x = AFTER[i] - 1; ART.light.slice(2 - L.floors).forEach(function (w) { var wx = L.x + (x + ART.panes[x] - .16) * L.cell, wy = L.base - w[0] * L.v; c.globalAlpha = .82; c.fillStyle = "#ffe48a"; c.fillRect(wx, wy, L.cell * .32, (w[0] - w[1]) * L.v); c.globalAlpha = 1; });
      if (!L.floors) { d = doorway(L, x); s = c.createRadialGradient(d[0] + d[2] / 2, d[1] + d[3] * .3, 1, d[0] + d[2] / 2, d[1] + d[3] * .3, d[3] * .7); s.addColorStop(0, "#ffe48ad0"); s.addColorStop(1, "#ffe48a00"); c.fillStyle = s; c.fillRect(d[0], d[1], d[2], d[3]); }
    }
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
    var tall = p.frac ? .74 : .46, pw = L.cell * .84, ph = Math.min(Math.max(L.cell * tall, p.frac ? 26 : 17), Math.max(p.frac ? 30 : 18, (p.frac ? 160 : 120) * L.v)), py = L.base - ART.plate * L.v - ph / 2;
    for (i = 0; i < HOUSES; i++) {
      x = L.x + (i + .5) * L.cell; var told = g.won || g.seen.indexOf(i) >= 0, hit = g.won && i === p.T, bad = wrong && g.sent[g.sent.length - 1] === i;
      c.fillStyle = "#3a1c0640"; c.beginPath(); c.roundRect(x - pw / 2, py - ph / 2 + 2, pw, ph, 7); c.fill();
      c.fillStyle = hit ? "#dff7e4" : bad ? "#ffdcc9" : told ? "#fffaf0" : "#fffaf0d9"; c.beginPath(); c.roundRect(x - pw / 2, py - ph / 2, pw, ph, 7); c.fill(); c.strokeStyle = hit ? "#1c9a5b" : bad ? "#c8401c" : "#9a6a35"; c.lineWidth = hit || bad ? 3 : 1.8; c.stroke();
      if (told) number(plate(p, i), x, py, pw * .88, ph, hit ? "#0f6a3f" : bad ? "#a5300f" : INK); else number({ s: "?" }, x, py, pw, ph * .9, "#cdb48a");
    }
    // the hops, counted: from the second miss on, and once it is right
    var ay = py - ph / 2 - 5, dir = Math.sign(p.n) || 1;
    if (p.ask === "jump" && (g.tries > 1 || g.won)) for (i = 1; i <= Math.abs(p.n); i++) arc(L, p.a + dir * (i - 1), p.a + dir * i, p.step === 6 ? plate({ from: 0, unit: p.unit, den: 1 }, i).s : String(i), g.won ? "#0f7a4a" : "#c8330c", ay);
    if (p.ask === "find" && g.tries > 1 && !g.won) for (i = p.known[0]; i < p.known[p.known.length - 1]; i++) arc(L, i, i + 1, p.frac ? String(i - p.known[0] + 1) : "+" + hop(p), "#c8330c", ay);

    // the clue on its slip of paper
    var n = Math.abs(p.n), ph2 = L.ch - 8, unit = Math.min(ph2 * .62, (W * .8 - 60) / (n + 1)), cw = p.step === 1 ? unit * n + unit * .95 + 30 : Math.max(ph2 * 1.7, 96), cx = W / 2;
    if (p.ask === "jump" && p.step !== 1) cw = Math.max(ph2 * 2.6, 130);
    c.fillStyle = "#00000030"; c.beginPath(); c.roundRect(cx - cw / 2, 9, cw, ph2, 14); c.fill(); c.fillStyle = "#fffdf3"; c.beginPath(); c.roundRect(cx - cw / 2, 6, cw, ph2, 14); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 3.5; c.stroke();
    var cy = 6 + ph2 / 2, point = function (ax, size, way) { c.fillStyle = "#d8330c"; c.beginPath(); c.moveTo(ax + way * size, cy); c.lineTo(ax, cy - size * .8); c.lineTo(ax, cy - size * .3); c.lineTo(ax - way * size * .7, cy - size * .3); c.lineTo(ax - way * size * .7, cy + size * .3); c.lineTo(ax, cy + size * .3); c.lineTo(ax, cy + size * .8); c.fill(); };
    if (p.step === 1) { for (i = 0; i < n; i++) paw(cx - cw / 2 + 15 + (p.n < 0 ? unit * .95 : 0) + (i + .5) * unit, cy, unit * .86, p.n < 0 ? -1.2 : 1.2); point(p.n < 0 ? cx - cw / 2 + 15 + unit * .5 : cx + cw / 2 - 15 - unit * .5, unit * .42, dir); }
    else if (p.ask === "jump") { number({ s: clue(p) }, cx - dir * ph2 * .42, cy, cw * .55, ph2 * .86, INK); point(cx + dir * cw * .3, ph2 * .24, dir); }
    else number(plate(p, p.T), cx, cy, cw * .8, ph2 * .92, INK);

    if (!grand) party(L, W, H, have, now);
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
    if (last && fly > 0 && have === g.walk) {
      var big = Math.min(W * .42, L.hh * .95, 260), a1 = Math.min(1, fly / .3), a2 = Math.max(0, (fly - .72) / .28), ease = a1 * (2 - a1), mx = W / 2, my = L.base + L.pup * .35, ex = W / 2, ey = H - 20;
      var gx = x + (mx - x) * ease + (ex - mx) * a2, gy = L.base + (my - L.base) * ease + (ey - my) * a2, gw = big * (.25 + .75 * ease) * (1 - a2 * .45);
      c.globalAlpha = .9 * ease * (1 - a2); s = c.createRadialGradient(gx, gy - gw * .4, 0, gx, gy - gw * .4, gw); s.addColorStop(0, "#fff7cf"); s.addColorStop(1, "#fff7cf00"); c.fillStyle = s; c.beginPath(); c.arc(gx, gy - gw * .4, gw, 0, 7); c.fill(); c.globalAlpha = 1;
      present(g.walk, gx, gy, gw);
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
    if (held !== null || e.button || !g || g.busy || g.won) return;
    held = e.pointerId; g.keys = false;
    try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    set(reach(e));
  });
  cv.addEventListener("pointermove", function (e) { if (held === e.pointerId) set(reach(e)); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { cv.addEventListener(n, function (e) { if (held === e.pointerId) held = null; }); });
  cv.addEventListener("keydown", function (e) {
    if (!g || e.ctrlKey || e.metaKey || e.altKey) return;
    var by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (by || e.key === "Home" || e.key === "End") { e.preventDefault(); g.keys = true; set(by ? g.v + by : e.key === "Home" ? 0 : HOUSES - 1); }
    else if (e.key === "Enter" && !go.disabled) { e.preventDefault(); g.keys = true; go.click(); }
  });
  slide.addEventListener("input", function () { if (g) { set((parseInt(slide.value, 10) || 1) - 1); words(); } });
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || !g) return;
    if (b.classList.contains("br-x")) return box.close();
    if (b !== go || g.busy) return;
    if (e.detail === 0) g.keys = true;
    if (!g.won) return check();
    if (g.i === N - 1) return box.close();
    g.i++; next(); if (g.keys) cv.focus({ preventScroll: true });
  });
  box.addEventListener("close", function () { if (box.open) return; cancelAnimationFrame(raf); cancelAnimationFrame(idle); g = null; held = null; });
  addEventListener("storage", function (e) { if (box.open && (e.key === null || e.newValue === null && (e.key === KEY || /^zizzan:(?:welcome:v1|age)$/.test(e.key)))) box.close(); });   // erased in another tab: this round is over
  new ResizeObserver(function () { var size = cv.clientWidth + "x" + cv.clientHeight; if (size !== sizeNow) { sizeNow = size; drop(); } paint(); }).observe(cv);
  new MutationObserver(function () { if (g && box.open && g.line) { var mood = say.className; tell(g.line); say.className = mood; draw(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  window.ZStreet = {
    /* With kinds: practice from the math map (or the browser test). Without: today's walk if there is one, or else practice at the child's age. */
    open: function (kinds) { if (box.open || !window.ZBridge) return; box.showModal(); var three = Array.isArray(kinds) && kinds.length === N ? kinds : null; var s = load(); start(three, !three && ready(), !three && s.walk > s.shown); },
    ready: ready,
    kinds: function (step) { var k = byStep(step); if (!k.length) return null; k = pick(k, Math.random); return [k, k, k]; },
    right: function () { var s = load(), by = {}; if (s.pd && whole(s.pr)) by[s.pd] = whole(s.pr); if (s.d && s.r) by[s.d] = s.r; return by; },   // right at the first knock, today and the day before: they earn care items like sums do (village/care.js)
    count: function (day) { var s = load(); return s.d === day ? s.n : s.pd === day ? whole(s.pn) : 0; },
    total: function () { return load().doors; },
    walks: function () { return load().walk; },
    done: function () { return steps(load()); },
    spot: function (i) { var b = cv.getBoundingClientRect(), L = place(cv.clientWidth, cv.clientHeight); return [b.left + L.x + (i + .5) * L.cell, b.top + L.base - L.cell * .4]; },   // the door of house i, 0 to 6 (for the browser test)
    round: function () { return g; }   // read by the browser test
  };
})();
