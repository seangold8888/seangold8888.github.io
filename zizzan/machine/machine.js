/* 12-23 The topping machine: patterns and rules (Gemini wide -> Astra deep; the plate instead of a slider is ours). Balls of dough go
   in, toppings come out, always by the same rule. Two trays are shown; the child sweeps a finger over the third and lays the
   toppings that must come out. A miss first shows in colours which toppings each ball made, then the rule on the machine,
   then the right places. Three trays a round, about a minute and a half. */
(function () {
  "use strict";
  var KEY = "zizzan:machine:v1", N = 3, COLS = 5;

  /* ---------- the sums, without a page (tests/machine_rules.test.cjs) ----------
     out = m × in + c. Step 6 keeps a ratio a : b instead (k batches of a make k batches of b). */
  var SPEC = {
    same: { step: 1, m: 1, c: 0, lo: 1, hi: 3 }, one: { step: 1, m: 1, c: 1, lo: 1, hi: 3 }, two: { step: 1, m: 1, c: 2, lo: 1, hi: 3 },
    add2: { step: 2, m: 1, c: 2, lo: 4, hi: 8 }, add3: { step: 2, m: 1, c: 3, lo: 4, hi: 8 }, add4: { step: 2, m: 1, c: 4, lo: 4, hi: 8 },
    dbl: { step: 3, m: 2, c: 0, lo: 4, hi: 7 }, triple: { step: 3, m: 3, c: 0, lo: 4, hi: 6 }, four: { step: 3, m: 4, c: 0, lo: 4, hi: 5 },
    d1: { step: 4, m: 2, c: 1, lo: 4, hi: 7 }, d2: { step: 4, m: 2, c: 2, lo: 4, hi: 7 }, t1: { step: 4, m: 3, c: 1, lo: 4, hi: 6 },
    far2: { step: 5, m: 2, c: 3, lo: 6, hi: 8 }, far3: { step: 5, m: 3, c: 2, lo: 5, hi: 6 }, far1: { step: 5, m: 3, c: 1, lo: 5, hi: 6 },
    r23: { step: 6, a: 2, b: 3, lo: 3, hi: 4 }, r32: { step: 6, a: 3, b: 2, lo: 3, hi: 4 }, r25: { step: 6, a: 2, b: 5, lo: 3, hi: 4 }
  };
  /* Steps 3 and 4 never show 1 and 2 together: 1 -> 2, 2 -> 4 could also mean "twice as many each time". */
  var ROOM = { 1: 10, 2: 15, 3: 20, 4: 20, 5: 20, 6: 20 };   // places on the tray, always rows of five
  var PLAN = { 6: ["same", "one", "two"], 7: ["one", "two", "add2"], 8: ["add2", "add3", "add4"], 9: ["add3", "dbl", "triple"], 10: ["four", "d1", "t1"], 11: ["d2", "far2", "far3"], 12: ["far1", "r23", "r32|r25"] };
  var BY_STEP = { 1: ["same", "one", "two"], 2: ["add2", "add3", "add4"], 3: ["dbl", "triple", "four"], 4: ["d1", "d2", "t1"], 5: ["far2", "far3", "far1"], 6: ["r23", "r32", "r25"] };
  function out(p, x) { return p.a ? x / p.a * p.b : p.m * x + p.c; }
  function make(kind, rng, used) {
    var s = SPEC[kind], p, tries = 0, k;
    do {
      k = s.lo + Math.floor(rng() * (s.hi - s.lo + 1));
      p = { step: s.step, kind: kind, room: ROOM[s.step] };
      if (s.a) { p.a = s.a; p.b = s.b; p.x = s.a * k; p.shown = [s.a, 2 * s.a]; }
      else { p.m = s.m; p.c = s.c; p.x = k; p.shown = s.step === 1 ? [1, 2, 3].filter(function (n) { return n !== k; }) : s.step === 3 || s.step === 4 ? [k - 2, k - 1] : [1, 3]; }
      p.T = out(p, p.x);
    } while (used && used.indexOf(p.T) >= 0 && ++tries < 30);
    if (used) used.push(p.T);
    return p;
  }
  /* One reason at a time, the likeliest slip first. "" = right. */
  function judge(p, A) {
    if (A === p.T) return "";
    if (p.a) { if (A === p.x + p.b - p.a) return "diff"; if (A === p.b || A === 2 * p.b) return "batch"; }
    if (A === p.x) return "copy";
    if (p.step === 3 && A === p.x + p.m) return "add";
    if (p.step > 3 && !p.a) { if (A === p.m * p.x) return "bonus"; if (A === p.m * (p.x + p.c)) return "order"; }
    if ((p.step === 2 || p.step === 5) && p.x > 4 && A === out(p, 4)) return "next";   // went on as if 4 came after 3
    return A < p.T ? "short" : "over";
  }
  function round(age, rng) {
    var used = [];
    return (PLAN[Math.max(6, Math.min(12, age | 0))] || PLAN[8]).map(function (kind) { var k = kind.split("|"); return make(k[Math.floor(rng() * k.length)], rng, used); });
  }
  /* Which ball made topping number i (0, 1, 2 …)? -1 = one of the extra ones that come whatever goes in. */
  function maker(p, x, i) { return p.a ? Math.floor(i / p.b) : i < p.m * x ? Math.floor(i / p.m) : -1; }
  window.ZMachineRules = { make: make, judge: judge, round: round, out: out, maker: maker, plan: PLAN, steps: Object.keys(SPEC).reduce(function (o, k) { o[k] = SPEC[k].step; return o; }, {}), kinds: function (step) { return BY_STEP[step] || null; } };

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
    ["n", "r", "trays"].forEach(function (k) { if (!Number.isSafeInteger(s[k]) || s[k] < 0) s[k] = 0; });
    ["d", "pd"].forEach(function (k) {   // a restored "2026-01-02" is the same day
      var m = /^(\d{4})-0?(\d{1,2})-0?(\d{1,2})$/.exec(typeof s[k] === "string" ? s[k] : "");
      if (m) s[k] = m[1] + "-" + m[2] + "-" + m[3]; else delete s[k];
    });
    return s;
  }
  function keep(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function tried(ok) {
    var s = load(), d = today();
    if (s.d !== d) {   // yesterday stays until the adventure and the care shelf have counted it. A clock set back a day goes on from that day's own counts.
      var back = s.pd === d, n = back ? whole(s.pn) : 0, r = back ? whole(s.pr) : 0;
      if (s.d) { s.pd = s.d; s.pn = s.n; s.pr = s.r; }
      s.d = d; s.n = n; s.r = r;
    }
    s.n++; if (ok) s.r++; keep(s);
  }
  function served(step) { var s = load(); s.trays++; s.done = steps({ done: steps(s).concat(step) }); keep(s); }

  var box = document.createElement("dialog");
  box.id = "toppingmachine"; box.setAttribute("aria-labelledby", "mcTitle"); box.setAttribute("data-noko", "");
  box.innerHTML = '<header class="br-top"><button type="button" class="br-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2 id="mcTitle"></h2><span class="br-dots" role="img"></span></header>' +
    '<div class="mc-view"><canvas tabindex="0" role="application" aria-describedby="mcOrder"></canvas><p class="mc-hid" id="mcOrder"></p><input type="range" class="mc-sr" min="0" step="1" tabindex="-1" aria-describedby="mcOrder"></div>' +
    '<div class="mc-desk"><img class="mc-pup" alt=""><p class="mc-say" role="status" aria-live="polite"></p><button type="button" class="mc-go"></button></div>';
  document.body.appendChild(box);
  var q = function (s) { return box.querySelector(s); }, cv = q("canvas"), c = cv.getContext("2d"), say = q(".mc-say"), who = q(".mc-pup"), go = q(".mc-go"), dots = q(".br-dots"), slide = q(".mc-sr");
  var g = null, raf = 0, idle = 0, pics = {}, clips = {};
  var TINT = ["#0d9488", "#f97316", "#7c3aed", "#2563eb", "#db2777", "#65a30d", "#b45309", "#0891b2", "#be123c", "#4d7c0f", "#6d28d9", "#0369a1"], GOLD = "#f5b301", INK = "#143d38";
  function pic(src) {
    if (!pics[src]) { pics[src] = new Image(); pics[src].onload = function () { paint(); }; pics[src].src = src; }
    return pics[src].complete && pics[src].naturalWidth ? pics[src] : null;
  }
  function sound(file, vol, rate) {
    if (read("zizzan:sound") === "0") return;
    try { var a = (clips[file] = clips[file] || new Audio("time-defenders/sfx/" + file + ".mp3")).cloneNode(); a.volume = vol || .5; a.playbackRate = rate || 1; a.play().catch(function () {}); } catch (e) {}
  }
  function tell(line, mood) { who.src = g.pup[mood === "no" ? "hm" : mood === "yes" ? "happy" : "sit"]; g.line = line; say.textContent = line(); say.className = "mc-say " + (mood || ""); }

  /* ---------- words ---------- */
  function rule(p) { return p.a ? p.a + " : " + p.b : p.m > 1 ? "×" + p.m + (p.c ? " +" + p.c : "") : p.c ? "+" + p.c : "="; }
  function wish(p) { return p.a ? t("Same recipe! How many come out?", "같은 비율이야! 몇 개가 나올까?") : t("How many come out this time?", "이번엔 몇 개가 나올까?"); }
  function why(p, k) {
    if (k === "copy") return t("The machine changes the number!", "기계를 지나면 수가 바뀌어!");
    if (k === "add") return t("Each ball makes " + p.m + ", not just " + p.m + " more!", "반죽 하나마다 " + p.m + "개씩이야!");
    if (k === "bonus") return t("Don't forget the extra ones!", "덤으로 더 나오는 게 있어!");
    if (k === "order") return t("Groups first, then the extra!", "먼저 묶고, 덤은 나중에!");
    if (k === "next") return t("Look again: how many go in?", "몇 개가 들어가는지 다시 봐!");
    if (k === "diff") return t("Both grow together, batch by batch!", "두 수가 묶음으로 같이 커져!");
    if (k === "batch") return t("More batches than that go in!", "그보다 여러 묶음이 들어가!");
    return k === "short" ? t("Too few! Look at both trays again.", "모자라! 두 접시를 다시 봐.") : t("Too many! Look at both trays again.", "너무 많아! 두 접시를 다시 봐.");
  }
  /* The words lead on with the picture: first the slip, then the rule, at last where to stop. */
  function aid(p, k, n) {
    if (n < 2) return why(p, k);
    if (n > 2) return t("Fill just the red circles!", "빨간 동그라미까지만 채워 봐!");
    if (p.a) return t("Every " + p.a + " balls make " + p.b + "!", "반죽 " + p.a + "개마다 토핑 " + p.b + "개야!");
    if (p.m > 1) return p.c ? t("Each ball makes " + p.m + ", then " + p.c + " more!", "반죽마다 " + p.m + "개씩, 그리고 " + p.c + "개 더!") : t("Each ball makes " + p.m + "!", "반죽 하나마다 " + p.m + "개씩이야!");
    return p.c ? t("Always " + p.c + " more than go in!", "들어간 수보다 언제나 " + p.c + "개 더!") : t("As many as go in!", "들어간 만큼 나와!");
  }
  function cheer(p) {
    if (p.a) return t(p.a + " to " + p.b + " is the same as " + p.x + " to " + p.T + "!", p.a + " 대 " + p.b + (p.b === 3 ? "은 " : "는 ") + p.x + " 대 " + p.T + ", 같은 비율!");
    if (p.m > 1) return p.x + " × " + p.m + (p.c ? " + " + p.c : "") + " = " + p.T + t(". You found the rule!", ". 규칙을 찾았어!");
    return p.c ? p.x + " + " + p.c + " = " + p.T + t(". You found the rule!", ". 규칙을 찾았어!") : t(p.x + " in, " + p.T + " out. The same!", p.x + "개가 " + p.T + "개로. 똑같네!");
  }
  function describe(p) {   // the whole puzzle in words for a screen reader, every time
    return p.shown.map(function (x) { return t(x + " in, " + out(p, x) + " out.", x + "개가 들어가면 " + out(p, x) + "개가 나와요."); }).join(" ") +
      t(" Now " + p.x + " in. How many come out? You put " + g.v + ".", " 이번에는 " + p.x + "개가 들어가요. 몇 개가 나올까요? 지금 놓은 토핑은 " + g.v + "개예요.") + (g.tries && !g.won ? " " + aid(p, g.slip, g.tries) : "");
  }

  /* ---------- a round of three trays ---------- */
  function start(kinds) {
    var used = [];
    g = { i: 0, pup: window.ZBridge.pup(), list: kinds ? kinds.map(function (k) { var a = k.split("|"); return make(a[Math.floor(Math.random() * a.length)], Math.random, used); }) : round(parseInt(read("zizzan:age"), 10) || 8, Math.random) };
    next();
  }
  function next() {
    var p = g.list[g.i];
    g.p = p; g.v = 0; g.touched = false; g.tries = 0; g.sent = []; g.busy = false; g.shown = null; g.anim = null; g.won = false; g.end = false; g.pops = {};
    g.demo = calm.matches ? 0 : performance.now();   // the machine first runs the two trays that are shown
    drop(); who.src = g.pup.sit; words(); tell(function () { return wish(p); }); draw();
  }
  function words() {
    q("h2").textContent = t("Topping machine", "토핑 기계"); q(".br-x").setAttribute("aria-label", t("Back", "뒤로"));
    go.textContent = g.end ? t("Done", "다 했어요") : g.won ? t("Next tray", "다음 접시") : t("Run it!", "돌려!");
    dots.innerHTML = g.list.map(function (_, i) { return '<i class="' + (i < g.i || i === g.i && g.won ? "on" : i === g.i ? "now" : "") + '"></i>'; }).join("");
    dots.setAttribute("aria-label", t("Tray " + (g.i + 1) + " of " + N, N + "접시 중 " + (g.i + 1) + "번째"));
    slide.max = g.p.room; slide.value = g.v; slide.setAttribute("aria-label", t("Toppings that come out", "나오는 토핑")); slide.setAttribute("aria-valuetext", t(g.v + " of " + g.p.room, g.p.room + "개 중 " + g.v + "개"));
    q("#mcOrder").textContent = describe(g.p);
    cv.setAttribute("aria-label", t("Tray: " + g.v + " toppings. Left and right change it by one, up and down by five.", "접시: 토핑 " + g.v + "개. 좌우 화살표는 하나씩, 위아래 화살표는 다섯씩 바꿔요."));
  }
  function draw() { go.disabled = g.busy || !g.won && (!g.touched || g.sent.indexOf(g.v) >= 0); words(); paint(); }
  function set(v) {
    if (!g || g.busy || g.won) return;
    v = Math.max(0, Math.min(g.p.room, v)); g.demo = 0;
    if (v === g.v) return draw();
    if (g.shown) { g.shown = null; var p = g.p; tell(function () { return wish(p); }); }
    var now = performance.now(); for (var i = g.v; i < v; i++) g.pops[i] = now + (i - g.v) * 18;   // each new topping drops in
    if (now - (g.beat || 0) > 45) { g.beat = now; sound("tap1", .2, .85 + v * .03); }
    g.touched = true; g.v = v; draw();
  }
  /* Run it: the dough goes in, the machine turns, and the tray is right or wrong. */
  function check() {
    var p = g.p, A = g.v, k = judge(p, A), mine = g;
    drop(); g.demo = 0;
    if (!g.tries) { tried(!k); window.ZBridge.mark("toppingmachine", p.step, !k); }
    if (!k) served(p.step);   // saved now: closing while the machine still runs must not lose a tray that was right
    g.sent.push(A); g.busy = true; g.shown = { k: k }; draw(); say.className = "mc-say";
    play("run", calm.matches ? 0 : k ? 1000 : 950, function () {
      if (g !== mine) return;
      if (k) { var n = ++g.tries; g.slip = k; tell(function () { return aid(p, k, n); }, "no"); sound("no1", .25); g.busy = false; g.anim = null; draw(); if (g.keys) cv.focus({ preventScroll: true }); return; }
      g.won = true; who.src = g.pup.happy; g.end = g.i === N - 1; tell(function () { return cheer(p); }, "yes"); sound("win1", .5);
      try { window.PupSounds && window.PupSounds.bark(g.pup.id, { volume: .5 }); } catch (e) {}
      play("win", calm.matches ? 350 : 1000, function () { g.busy = false; g.anim = null; draw(); if (g.keys) go.focus({ preventScroll: true }); });
    });
  }
  function play(kind, ms, end) {
    cancelAnimationFrame(raf); var from = performance.now(), mine = g, still = calm.matches; g.anim = { kind: kind, t: ms && !still ? 0 : 1 };
    (function frame() {
      if (g !== mine || !box.open) return;
      var u = ms ? Math.min(1, (performance.now() - from) / ms) : 1; g.anim.t = still ? 1 : u; paint();
      if (u < 1) raf = requestAnimationFrame(frame); else end();
    })();
  }

  /* ---------- drawing ---------- */
  /* The painted machine: where its panel, funnel, chute and lamps are, in parts of the picture. */
  var ART = { src: "machine/machine.webp", mid: .415, panel: [.14, .407, .552, .32], funnel: [.415, .07], chute: [.415, .87], lamps: [[.333, .32], [.492, .32]] };
  function place(W, H) {   // the machine, two trays that are shown and the new one, then the big tray to fill. Side by side on a wide picture.
    var wide = W / H > 1.15, w = wide ? Math.min(W * .5 - 14, 460) : Math.min(W - 16, 640), x = wide ? Math.max(8, W * .25 - w / 2) : (W - w) / 2, rows = g.p.room / COLS;
    var rh = wide ? Math.min(62, (H * .58 - 26) / 3) : Math.max(33, Math.min(H * .088, 72)), need = Math.min((w - 24) / COLS, 92) * rows + 46;   // the machine takes what a full-sized tray leaves over
    var mh = wide ? Math.min(H * .42, 210) : Math.max(82, H * .24, Math.min(260, H - need - 3 * (rh + 5) - 10)), y = mh + 4;
    var tx = wide ? W * .5 + 8 : x, tw = wide ? W * .5 - 20 : w, ty = wide ? 10 : y + 3 * (rh + 5) + 10, th = H - ty - 10;
    var cell = Math.min((tw - 24) / COLS, (th - 20) / Math.max(rows, 2.4), 92), pw = cell * COLS + 24, ph = cell * rows + 20;
    return { wide: wide, x: x, w: w, mh: mh, mx: x + w / 2, rh: rh, y: y, cell: cell, tray: [tx + (tw - pw) / 2, ty + (wide ? (th - ph) / 2 : Math.max(0, (th - ph) / 2)), pw, ph] };
  }
  function spot(L, n) { var i = Math.max(0, n - 1); return n ? [L.tray[0] + 12 + (i % COLS + .5) * L.cell, L.tray[1] + 10 + (Math.floor(i / COLS) + .5) * L.cell] : [L.tray[0] + 3, L.tray[1] + 10 + L.cell / 2]; }
  function font(px, weight) { c.font = (weight || 700) + " " + px + "px Fredoka,Pretendard,system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; }
  function dough(x, y, r, ring) {
    var s = c.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r); s.addColorStop(0, "#fff9e9"); s.addColorStop(1, "#e9c58c");
    c.fillStyle = s; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = ring || "#c79a57"; c.lineWidth = ring ? Math.max(2.5, r * .3) : Math.max(1, r * .1); c.stroke();
  }
  function topping(x, y, r, ring) {
    if (r <= 0) return;
    var s = c.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); s.addColorStop(0, "#ef6a4a"); s.addColorStop(1, "#c22f20");
    c.fillStyle = s; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = ring || "#8f1d14"; c.lineWidth = ring ? Math.max(2.5, r * .3) : Math.max(1, r * .12); c.stroke();
    if (r > 8) { c.fillStyle = "#8f1d1466"; [[-.35, -.15], [.3, -.35], [.15, .38], [-.2, .3]].forEach(function (d) { c.beginPath(); c.arc(x + d[0] * r, y + d[1] * r, r * .11, 0, 7); c.fill(); }); }
  }
  function mark(x, y, r, m) {   // which ball it is, or which ball made it; + = the extra ones
    if (r < 7) return; font(r * 1.25, 700); c.lineWidth = Math.max(2, r * .28); c.lineJoin = "round"; c.strokeStyle = "#4a1408"; var s = m < 0 ? "+" : String(m + 1); c.strokeText(s, x, y + r * .08); c.fillStyle = "#fff"; c.fillText(s, x, y + r * .08);
  }
  /* n small balls or toppings in rows of five, or of ten with a gap after five: whichever lets them be bigger. */
  function chips(x, y, w, h, n, draw1) {
    var size = function (per) { return Math.min(w / (Math.min(n, per) + (per > 5 && n > 5 ? .5 : 0)), h / Math.ceil(n / per), 30); };
    var per = size(5) >= size(10) ? 5 : 10, lines = Math.ceil(n / per), d = size(per), i;
    for (i = 0; i < n; i++) { var col = i % per; draw1(x + d * (col + .5 + (col > 4 ? .5 : 0)), y + h / 2 + (Math.floor(i / per) - (lines - 1) / 2) * d, d * .42, i); }
    return d;
  }
  function paint() {
    if (!g || !g.p || !box.open) return;
    var W = cv.clientWidth, H = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
    if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    c.setTransform(D, 0, 0, D, 0, 0);
    var p = g.p, L = place(W, H), an = g.anim || { kind: "", t: 1 }, now = performance.now(), i, pt, again = false, colours = g.tries > 0 && !g.won || g.won, numbers = p.step > 1;
    var wood = pic("pizza/wood.webp");
    c.fillStyle = "#d9a066";
    if (wood) try { var grain = c.createPattern(wood, "repeat"); grain.setTransform(new DOMMatrix().scaleSelf(Math.max(300, W * .8) / wood.naturalWidth)); c.fillStyle = grain; } catch (e) {}
    c.fillRect(0, 0, W, H);

    // the demo: each shown tray in turn, the dough hops into the machine and its toppings drop out
    var dt = g.demo ? (now - g.demo) / 1000 : 99, BEAT = 1.25;
    if (g.demo && dt > BEAT * 2 + 1) { g.demo = 0; dt = 99; }
    if (g.demo) again = true;

    // the machine
    var run = an.kind === "run" ? an.t : 0, busyDemo = dt < BEAT * 2 && dt % BEAT > .45 && dt % BEAT < .85, shake = (run > .4 && run < .85 || busyDemo) && !calm.matches ? Math.sin(now / 22) * L.mh * .012 : 0;
    var s = L.mh, mx = L.mx - s * ART.mid + shake, my = 2, body = pic(ART.src), wrong = g.shown && g.shown.k && (run > .85 || an.kind !== "run");
    c.fillStyle = "#00000030"; c.beginPath(); c.ellipse(L.mx, my + s * .97, s * .42, s * .045, 0, 0, 7); c.fill();
    if (body) c.drawImage(body, mx, my, s, s); else { c.fillStyle = "#c8402d"; c.beginPath(); c.roundRect(mx + s * .15, my + s * .22, s * .7, s * .7, s * .1); c.fill(); }
    ART.lamps.forEach(function (l) {
      var on = g.won ? "#8cff9b" : wrong ? "#ff6a4a" : run > 0 || busyDemo ? "#ffd84a" : ""; if (!on) return;
      var lx = mx + l[0] * s, ly = my + l[1] * s, halo = c.createRadialGradient(lx, ly, 0, lx, ly, s * .09); halo.addColorStop(0, "#fff"); halo.addColorStop(.35, on); halo.addColorStop(1, on + "00"); c.fillStyle = halo; c.beginPath(); c.arc(lx, ly, s * .09, 0, 7); c.fill();
    });
    var pn = ART.panel, told = g.won || g.tries > 1;
    var sign = told ? rule(p) : "?"; font(s * .22, 700); var wide = c.measureText(sign).width, max = pn[2] * s * .88; if (wide > max) font(s * .22 * max / wide, 700);
    c.fillStyle = told ? "#ffe27a" : "#9fe0c9"; c.fillText(sign, mx + (pn[0] + pn[2] / 2) * s, my + (pn[1] + pn[3] / 2) * s + s * .012);
    var mouth = [mx + ART.funnel[0] * s, my + ART.funnel[1] * s], chute = [mx + ART.chute[0] * s, my + ART.chute[1] * s];

    // the trays that are shown, then the one that is asked
    var list = p.shown.concat(p.x), leftW = L.w * .4, rx = L.x + leftW + 34, rw = L.x + L.w - rx - 8;
    list.forEach(function (x, n) {
      var y = L.y + n * (L.rh + 5), ask = n === 2, T = out(p, x), lead = numbers ? Math.min(36, L.w * .1) : 8, from = n * BEAT, seen = dt - from;
      c.fillStyle = "#00000026"; c.beginPath(); c.roundRect(L.x, y + 3, L.w, L.rh, 14); c.fill();
      c.fillStyle = ask ? "#fffdf3" : "#fff3d8"; c.beginPath(); c.roundRect(L.x, y, L.w, L.rh, 14); c.fill();
      if (ask) { c.strokeStyle = GOLD; c.lineWidth = 3.5; c.beginPath(); c.roundRect(L.x + 1.5, y + 1.5, L.w - 3, L.rh - 3, 13); c.stroke(); }
      if (numbers) { font(Math.min(26, L.rh * .52), 700); c.fillStyle = "#8a5a1a"; c.fillText(String(x), L.x + lead * .55, y + L.rh / 2 + 1); }
      var flew = ask ? an.kind === "run" ? an.t / .45 : 0 : seen / .5, balls = [];
      chips(L.x + lead + 2, y + 3, leftW - lead - 4, L.rh - 6, x, function (cx, cy, r, i) { balls.push([cx, cy, r]); var m = p.a ? Math.floor(i / p.a) : i; dough(cx, cy, r, colours ? TINT[m % TINT.length] : null); if (colours) mark(cx, cy, r, m); });
      // an arrow between what goes in and what comes out
      var ax = L.x + leftW + 6, ay = y + L.rh / 2; c.strokeStyle = c.fillStyle = "#b9803a"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + 13, ay); c.stroke(); c.beginPath(); c.moveTo(ax + 23, ay); c.lineTo(ax + 11, ay - 7); c.lineTo(ax + 11, ay + 7); c.fill();
      if (!ask) {
        var shown = Math.max(0, Math.min(1, (seen - .8) / .3));
        if (numbers && shown > .5) { font(Math.min(26, L.rh * .52), 700); c.fillStyle = "#b3261a"; c.fillText(String(T), rx + lead * .5, y + L.rh / 2 + 1); }
        chips(rx + lead + 2, y + 3, rw - lead - 2, L.rh - 6, T, function (cx, cy, r, i) { var m = maker(p, x, i); topping(cx, cy, r * shown, colours ? m < 0 ? GOLD : TINT[m % TINT.length] : null); if (colours) mark(cx, cy, r * shown, m); });
      } else {
        // still choosing is blue in a dashed box, right is green, and red is kept for an answer the machine turned down
        var ink = g.won ? "#0f7a4a" : !g.busy && g.sent.indexOf(g.v) >= 0 ? "#b3261a" : g.touched ? "#0a5fa8" : "#c79a57", num = g.v || g.touched ? String(g.v) : "?"; font(Math.min(34, L.rh * .66), 700); var bw = Math.max(Math.min(rw * .5, L.rh * 1.9), c.measureText(num).width + 14), bh = L.rh * .78;
        if (!g.won) { c.strokeStyle = ink; c.lineWidth = 2.5; c.setLineDash([6, 5]); c.beginPath(); c.roundRect(rx + rw * .5 - bw / 2, y + (L.rh - bh) / 2, bw, bh, 10); c.stroke(); c.setLineDash([]); }
        c.fillStyle = ink;
        c.fillText(num, rx + rw * .5, y + L.rh / 2 + 1);
      }
      if (flew > 0 && flew < 1.35) balls.forEach(function (b, i) {   // the balls hop into the funnel, one after another
        var u = Math.max(0, Math.min(1, flew * 1.35 - i * .35 / balls.length)); if (u <= 0 || u >= 1) return;
        dough(b[0] + (mouth[0] - b[0]) * u, b[1] + (mouth[1] - b[1]) * u - Math.sin(u * Math.PI) * L.mh * .25, b[2] * (1 - u * .3), colours ? TINT[(p.a ? Math.floor(i / p.a) : i) % TINT.length] : null);
      });
      if (!ask && seen > .55 && seen < 1.05) for (i = 0; i < Math.min(T, 10); i++) { var u2 = (seen - .55) / .5; topping(chute[0] + (rx + rw * (.2 + .06 * i) - chute[0]) * u2, chute[1] + (y + L.rh / 2 - chute[1]) * u2 - Math.sin(u2 * Math.PI) * 16, 7); }
    });
    if (wrong && an.kind === "run" && !calm.matches) for (i = 0; i < 4; i++) { c.fillStyle = "rgba(90,90,90," + .4 * (1 - run) * 4 + ")"; c.beginPath(); c.arc(chute[0] + (i - 1.5) * s * .1, chute[1] - (run - .85) * s, s * .05, 0, 7); c.fill(); }

    // the tray to fill: a pan pizza with places in rows of five
    var T0 = L.tray, baked = g.won ? an.kind === "win" ? an.t : 1 : 0;
    c.fillStyle = "#00000038"; c.beginPath(); c.roundRect(T0[0] - 4, T0[1] + 1, T0[2] + 8, T0[3] + 6, 20); c.fill();
    c.fillStyle = "#4b5157"; c.beginPath(); c.roundRect(T0[0] - 6, T0[1] - 6, T0[2] + 12, T0[3] + 12, 22); c.fill();
    c.fillStyle = "#7b838b"; c.beginPath(); c.roundRect(T0[0] - 6, T0[1] - 6, T0[2] + 12, T0[3] + 7, 22); c.fill();
    c.fillStyle = baked > .5 ? "#d99a45" : "#ecca92"; c.beginPath(); c.roundRect(T0[0], T0[1], T0[2], T0[3], 17); c.fill();
    c.save(); c.beginPath(); c.roundRect(T0[0] + 6, T0[1] + 5, T0[2] - 12, T0[3] - 10, 13); c.clip();
    c.fillStyle = "#ffdf8e"; c.fillRect(T0[0], T0[1], T0[2], T0[3]);
    if (baked) { c.fillStyle = "rgba(232,150,40," + .35 * baked + ")"; c.fillRect(T0[0], T0[1], T0[2], T0[3]); }
    c.restore();
    var R = L.cell * .37, ghost = g.tries > 2 && !g.won;
    for (i = 0; i < p.room; i++) {
      pt = spot(L, i + 1);
      c.strokeStyle = ghost && i < p.T ? "#d8330c" : "#b9803a55"; c.lineWidth = ghost && i < p.T ? 3 : 2; c.setLineDash(ghost && i < p.T ? [5, 5] : [3, 5]); c.beginPath(); c.arc(pt[0], pt[1], R * .92, 0, 7); c.stroke(); c.setLineDash([]);
      if (i < g.v) {
        var drop1 = g.pops[i] ? (now - g.pops[i]) / 170 : 1; if (drop1 < 1 && !calm.matches) again = true; drop1 = calm.matches ? 1 : Math.max(0, Math.min(1, drop1));
        var hop = g.won && an.kind === "win" && !calm.matches ? Math.max(0, Math.sin(Math.min(1, Math.max(0, an.t * 2.2 - i * .05)) * Math.PI)) * L.cell * .22 : 0, m = maker(p, p.x, i);
        c.globalAlpha = ghost && i >= p.T ? .3 : 1;   // the third time: what is too many turns pale, and the red circles stay in sight on top
        if (drop1 > 0) { topping(pt[0], pt[1] - hop - (1 - drop1) * L.cell * .5, R * (.6 + .4 * drop1), g.won ? m < 0 ? GOLD : TINT[m % TINT.length] : null); if (g.won) mark(pt[0], pt[1] - hop, R * .8, m); }
        c.globalAlpha = 1;
        if (ghost && i < p.T) { c.strokeStyle = "#fff"; c.lineWidth = 6; c.beginPath(); c.arc(pt[0], pt[1], R * 1.08, 0, 7); c.stroke(); c.strokeStyle = "#d8330c"; c.lineWidth = 3.5; c.stroke(); }
      }
    }
    if (!g.touched && !g.busy && !g.demo && !g.shown) {   // nothing laid yet: a fingertip sweeps the first places
      var sweep = calm.matches ? .5 : now / 900 % 1.6 / 1.6, a = spot(L, 1), b = spot(L, 4), fx = a[0] + (b[0] - a[0]) * Math.min(1, sweep * 1.25), fade = sweep > .85 ? (1 - sweep) / .15 : 1; again = again || !calm.matches;
      for (i = 1; i <= 4; i++) { pt = spot(L, i); if (pt[0] <= fx + 4) { c.globalAlpha = .38 * fade; topping(pt[0], pt[1], R); c.globalAlpha = 1; } }
      c.globalAlpha = fade; c.fillStyle = "#00000030"; c.beginPath(); c.arc(fx + 6, a[1] + 14, 16, 0, 7); c.fill(); c.fillStyle = "#ffffffee"; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(fx + 5, a[1] + 11, 15, 0, 7); c.fill(); c.stroke(); c.globalAlpha = 1;
    }
    if (g.won && an.kind === "win") for (i = 0; i < 10; i++) { var r2 = i / 10 * 6.283 + an.t * 2, far = L.cell * (1 + an.t * 2); c.fillStyle = "rgba(255,226,122," + Math.max(0, 1 - an.t) + ")"; c.beginPath(); c.arc(T0[0] + T0[2] / 2 + Math.cos(r2) * far * 1.4, T0[1] + T0[3] / 2 + Math.sin(r2) * far, 5, 0, 7); c.fill(); }
    if (again && !g.anim) { cancelAnimationFrame(idle); idle = requestAnimationFrame(paint); }   // its own frame, never the check's
  }

  /* ---------- one finger, or the arrow keys ---------- */
  var held = null, wideNow = 0;
  function drop() { if (held) { try { cv.releasePointerCapture(held.id); } catch (e) {} } held = null; }
  /* The toppings reach to the finger: its row, and in it the place under it. Left of the first place = that row empty. */
  function reach(e) {
    var L = place(cv.clientWidth, cv.clientHeight), b = cv.getBoundingClientRect(), rows = g.p.room / COLS;
    var x = (e.clientX - b.left - L.tray[0] - 12) / L.cell, y = (e.clientY - b.top - L.tray[1] - 10) / L.cell;
    return { n: Math.max(0, Math.min(rows - 1, Math.floor(y))) * COLS + Math.max(0, Math.min(COLS, Math.ceil(x))), on: x > -.6 && x < COLS + .6 && y > -.5 && y < rows + .5 };
  }
  cv.addEventListener("pointerdown", function (e) {
    if (held || e.button || !g || g.busy || g.won) return;
    var r = reach(e); if (!r.on) { if (g.demo) { g.demo = 0; paint(); } return; }   // only the tray is for touching; a tap elsewhere ends the demo
    held = { id: e.pointerId, from: g.v, n: r.n, moved: false }; g.keys = false;
    try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    set(r.n);
  });
  cv.addEventListener("pointermove", function (e) { if (!held || e.pointerId !== held.id) return; var n = reach(e).n; if (n !== held.n) held.moved = true; if (held.moved) set(n); });
  cv.addEventListener("pointerup", function (e) {   // a tap on the last topping takes it off again
    if (held && e.pointerId === held.id && !held.moved && held.n === held.from && held.n > 0) set(held.n - 1);
  });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { cv.addEventListener(n, function (e) { if (held && e.pointerId === held.id) held = null; }); });
  cv.addEventListener("keydown", function (e) {
    if (!g || e.ctrlKey || e.metaKey || e.altKey) return;
    var by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS }[e.key];
    if (by || e.key === "Home" || e.key === "End") { e.preventDefault(); g.keys = true; set(by ? g.v + by : e.key === "Home" ? 0 : g.p.room); }
    else if (e.key === "Enter" && !go.disabled) { e.preventDefault(); g.keys = true; go.click(); }
  });
  slide.addEventListener("input", function () { if (g) { set(parseInt(slide.value, 10) || 0); words(); } });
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
  new ResizeObserver(function () { var size = cv.clientWidth + "x" + cv.clientHeight; if (size !== wideNow) { wideNow = size; drop(); } paint(); }).observe(cv);
  new MutationObserver(function () { if (g && box.open && g.line) { var mood = say.className; tell(g.line); say.className = mood; draw(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  window.ZMachine = {
    open: function (kinds) { if (box.open || !window.ZBridge) return; box.showModal(); start(Array.isArray(kinds) && kinds.length === N ? kinds : null); },   // the kinds come from the math map, or from the browser test
    kinds: function (step) { return window.ZMachineRules.kinds(step); },
    right: function () { var s = load(), by = {}; if (s.pd && whole(s.pr)) by[s.pd] = whole(s.pr); if (s.d && s.r) by[s.d] = s.r; return by; },   // right at the first check, today and the day before: they earn care items like sums do (village/care.js)
    count: function (day) { var s = load(); return s.d === day ? s.n : s.pd === day ? whole(s.pn) : 0; },
    total: function () { return load().trays; },
    done: function () { return steps(load()); },
    spot: function (n) { var b = cv.getBoundingClientRect(), k = spot(place(cv.clientWidth, cv.clientHeight), n); return [b.left + k[0], b.top + k[1]]; },   // where a finger lays n toppings (for the browser test)
    round: function () { return g; }   // read by the browser test
  };
})();
