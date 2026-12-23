/* 12-23 The order book: data (Gemini wide -> Astra deep; sweeping the graph's own row instead of a slider, and rows that are already
   right as examples, are ours). Pizza orders lie on the counter; the book shows them as a graph with one row still empty. The child
   sweeps a finger along that row. Six steps: sort, sticker graph, picture graph, bar graph, the mean, percent. */
(function () {
  "use strict";
  var KEY = "zizzan:orders:v1", N = 3;

  /* ---------- the numbers, without a page (tests/orders_rules.test.cjs) ----------
     T is always counted in places of the row: pizzas, stickers, pictures, spaces of a bar, or 5% parts of the strip. */
  var SPEC = {
    sort2: { step: 1, menus: 2, lo: 1, hi: 3 }, sort3: { step: 1, menus: 3, lo: 1, hi: 4 }, sort4: { step: 1, menus: 3, lo: 1, hi: 5 },
    dot3: { step: 2, menus: 3, lo: 2, hi: 5 }, dot5: { step: 2, menus: 3, lo: 3, hi: 7 }, dot8: { step: 2, menus: 3, lo: 3, hi: 8 },
    pic2: { step: 3, menus: 3, lo: 2, hi: 7, unit: 2 }, pic5: { step: 3, menus: 3, lo: 2, hi: 7, unit: 5 }, pic10: { step: 3, menus: 3, lo: 2, hi: 7, unit: 10 },
    bar2: { step: 4, menus: 3, lo: 2, hi: 9, unit: 2 }, bar5: { step: 4, menus: 3, lo: 2, hi: 9, unit: 5 }, bar10: { step: 4, menus: 3, lo: 2, hi: 9, unit: 10 },
    mean3: { step: 5, rows: 3 }, mean4: { step: 5, rows: 4 },
    pct10: { step: 6, D: 10, by: 1 }, pct20: { step: 6, D: 20, by: 1 }, pct50: { step: 6, D: 50, by: 5 }
  };
  var ROOM = { 1: 6, 2: 10, 3: 8, 4: 10, 5: 10, 6: 20 };
  var PLAN = { 6: ["sort2", "sort3", "sort4"], 7: ["sort4", "dot3", "dot5"], 8: ["dot5", "dot8", "pic2"], 9: ["pic2", "pic5", "pic10"], 10: ["bar2", "bar5", "bar10"], 11: ["bar5", "mean3", "mean4"], 12: ["mean4", "pct10|pct20", "pct50"] };
  var BY_STEP = { 1: ["sort2", "sort3", "sort4"], 2: ["dot3", "dot5", "dot8"], 3: ["pic2", "pic5", "pic10"], 4: ["bar2", "bar5", "bar10"], 5: ["mean3", "mean4", "mean3"], 6: ["pct10", "pct20", "pct50"] };
  function int(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }
  function shuffle(list, rng) { for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), x = list[i]; list[i] = list[j]; list[j] = x; } return list; }
  function sum(list) { return list.reduce(function (a, b) { return a + b; }, 0); }
  function make(kind, rng, used) {
    var s = SPEC[kind], p, tries = 0, i;
    do {
      p = { step: s.step, kind: kind, room: ROOM[s.step], unit: s.unit || 1 };
      if (s.menus) {   // different rows, or "which one is longest" would have nothing to show
        p.menus = shuffle([0, 1, 2], rng).slice(0, s.menus);
        do { p.counts = p.menus.map(function () { return int(rng, s.lo, s.hi); }); } while (p.counts.some(function (n, k) { return p.counts.indexOf(n) !== k; }) || sum(p.counts) > 18 && s.step < 3);
        p.ask = int(rng, 0, s.menus - 1); p.T = p.counts[p.ask];
        if (s.step < 3) { p.items = []; p.counts.forEach(function (n, k) { for (i = 0; i < n; i++) p.items.push(k); }); shuffle(p.items, rng); }
      } else if (s.rows) {
        do { p.T = int(rng, 3, 7); p.rows = []; for (i = 1; i < s.rows; i++) p.rows.push(int(rng, 1, 10)); p.rows.push(p.T * s.rows - sum(p.rows)); }
        while (p.rows[s.rows - 1] < 1 || p.rows[s.rows - 1] > 10 || p.rows[s.rows - 1] === p.T || p.rows.every(function (n) { return n === p.T; }) || Math.max.apply(null, p.rows) - Math.min.apply(null, p.rows) < 3);
        shuffle(p.rows, rng);
      } else {
        do p.n = int(rng, 1, s.D / s.by - 1) * s.by; while (p.n * 2 === s.D && rng() < .7);
        p.D = s.D; p.menus = shuffle([0, 1, 2], rng).slice(0, 2); p.T = 20 * p.n / p.D;
      }
    } while (used && used.indexOf(p.T) >= 0 && ++tries < 30);
    if (used) used.push(p.T);
    return p;
  }
  /* One reason at a time, the likeliest slip first. "" = right. */
  function judge(p, A) {
    if (A === p.T) return "";
    if (p.unit > 1 && A === p.T * p.unit) return "unit";   // one picture (or space) for each pizza
    if (p.step < 3 && A === sum(p.counts)) return "all";
    if (p.step < 5 && p.counts.indexOf(A) >= 0) return "menu";
    if (p.rows) { if (A === Math.max.apply(null, p.rows)) return "big"; if (A === Math.min.apply(null, p.rows)) return "small"; }
    if (p.D) { if (A === 20 - p.T) return "other"; if (A * 5 === p.n) return "count"; }
    return A < p.T ? "short" : "over";
  }
  function round(age, rng) {
    var used = [];
    return (PLAN[Math.max(6, Math.min(12, age | 0))] || PLAN[8]).map(function (kind) { var k = kind.split("|"); return make(k[Math.floor(rng() * k.length)], rng, used); });
  }
  window.ZOrdersRules = { make: make, judge: judge, round: round, plan: PLAN, steps: Object.keys(SPEC).reduce(function (o, k) { o[k] = SPEC[k].step; return o; }, {}), kinds: function (step) { return BY_STEP[step] || null; } };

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
    ["n", "r", "books"].forEach(function (k) { if (!Number.isSafeInteger(s[k]) || s[k] < 0) s[k] = 0; });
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
  function served(step) { var s = load(); s.books++; s.done = steps({ done: steps(s).concat(step) }); keep(s); }

  var box = document.createElement("dialog");
  box.id = "orderbook"; box.setAttribute("aria-labelledby", "obTitle"); box.setAttribute("data-noko", "");
  box.innerHTML = '<header class="br-top"><button type="button" class="br-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2 id="obTitle"></h2><span class="br-dots" role="img"></span></header>' +
    '<div class="ob-view"><canvas tabindex="0" role="application" aria-describedby="obOrder"></canvas><p class="ob-hid" id="obOrder"></p><input type="range" class="ob-sr" min="0" step="1" tabindex="-1" aria-describedby="obOrder"></div>' +
    '<div class="ob-desk"><img class="ob-pup" alt=""><p class="ob-say" role="status" aria-live="polite"></p><button type="button" class="ob-go"></button></div>';
  document.body.appendChild(box);
  var q = function (s) { return box.querySelector(s); }, cv = q("canvas"), c = cv.getContext("2d"), say = q(".ob-say"), who = q(".ob-pup"), go = q(".ob-go"), dots = q(".br-dots"), slide = q(".ob-sr");
  var g = null, raf = 0, idle = 0, pics = {}, clips = {};
  var INK = "#143d38", GOLD = "#f5b301", BAR = ["#e4572e", "#0d9488", "#f2a900"], PIE = ["pepperoni", "mushroom", "pineapple"], PUPS = ["dough", "roni", "cheddar", "olive"];
  function pic(src) {
    if (!pics[src]) { pics[src] = new Image(); pics[src].onload = function () { paint(); }; pics[src].src = src; }
    return pics[src].complete && pics[src].naturalWidth ? pics[src] : null;
  }
  function sound(file, vol, rate) {
    if (read("zizzan:sound") === "0") return;
    try { var a = (clips[file] = clips[file] || new Audio("time-defenders/sfx/" + file + ".mp3")).cloneNode(); a.volume = vol || .5; a.playbackRate = rate || 1; a.play().catch(function () {}); } catch (e) {}
  }
  function tell(line, mood) { who.src = g.pup[mood === "no" ? "hm" : mood === "yes" ? "happy" : "sit"]; g.line = line; say.textContent = line(); say.className = "ob-say " + (mood || ""); }

  /* ---------- words ---------- */
  function menu(k) { return [["pepperoni", "페퍼로니"], ["mushroom", "버섯"], ["pineapple", "파인애플"]][k][ko() ? 1 : 0]; }
  function value(p, v) { return p.D ? v * 5 + "%" : String(v * (p.step === 4 ? p.unit : 1)); }
  function wish(p) {
    if (p.step === 5) return t("Share fairly! How many for each pup?", "똑같이 나누면 몇 조각씩일까?");
    if (p.step === 6) return t("What percent is " + menu(p.menus[0]) + "?", menu(p.menus[0]) + " 피자는 몇 퍼센트일까?");
    return p.step === 1 ? t("Fill the " + menu(p.menus[p.ask]) + " row!", menu(p.menus[p.ask]) + " 줄을 채워 줘!") : t("Finish the " + menu(p.menus[p.ask]) + " row!", menu(p.menus[p.ask]) + " 줄을 그려 줘!");
  }
  function why(p, k) {
    var m = p.menus ? menu(p.menus[p.ask || 0]) : "";
    if (k === "unit") return p.step === 3 ? t("One picture means " + p.unit + " pizzas!", "그림 하나가 " + p.unit + "판이야!") : t("One space means " + p.unit + " pizzas!", "한 칸이 " + p.unit + "판이야!");
    if (k === "all") return t("Count only the " + m + " ones!", m + " 피자만 세어 봐!");
    if (k === "menu") return t("That is another pizza's number!", "그건 다른 피자의 수야!");
    if (k === "big") return t("Not everyone can have that many!", "모두 그만큼은 못 먹어!");
    if (k === "small") return t("There are still some left to share!", "나눠 줄 게 아직 남았어!");
    if (k === "other") return t("That part is the other pizza!", "그건 다른 피자의 몫이야!");
    if (k === "count") return t("All " + p.D + " orders together make 100%!", "주문 " + p.D + "판 전체가 100%야!");
    return k === "short" ? t("Too short! Count again.", "모자라! 다시 세어 봐.") : t("Too long! Count again.", "너무 길어! 다시 세어 봐.");
  }
  /* The words lead on with the picture: first the slip, then how to count, at last where to stop. */
  function aid(p, k, n) {
    if (n < 2) return why(p, k);
    if (n > 2) return p.step === 4 || p.D ? t("Pull it to the red outline!", "빨간 테두리까지 당겨 봐!") : t("Fill just the red circles!", "빨간 동그라미까지만 채워 봐!");
    if (p.rows) return t(sum(p.rows) + " slices in all, for " + p.rows.length + " pups!", "모두 " + sum(p.rows) + "조각을 " + p.rows.length + "마리가 똑같이!");
    if (p.D) return t("Where is " + p.n + " on the red numbers?", "빨간 숫자에서 " + p.n + "판은 어디쯤일까?");
    return p.unit > 1 ? t("Count by " + p.unit + "s: " + [1, 2, 3].map(function (i) { return i * p.unit; }).join(", ") + "…", p.unit + "씩 뛰어 세어 봐: " + [1, 2, 3].map(function (i) { return i * p.unit; }).join(", ") + "…") : t("Count the numbered pizzas!", "번호가 붙은 피자를 세어 봐!");
  }
  function cheer(p) {
    if (p.rows) return sum(p.rows) + " ÷ " + p.rows.length + " = " + p.T + t("! Fair for all!", "! 모두 똑같아!");
    if (p.D) return t(p.n + " of " + p.D + " is " + p.T * 5 + "%!", p.D + "판 중 " + p.n + "판은 " + p.T * 5 + "%!");
    if (p.unit > 1) return p.T + " × " + p.unit + " = " + p.T * p.unit + t("! The graph is done!", "! 그래프 완성!");
    return t(p.T + " " + menu(p.menus[p.ask]) + "! All counted!", menu(p.menus[p.ask]) + " " + p.T + "판! 다 셌어!");
  }
  function describe(p) {   // the whole puzzle in words for a screen reader, every time
    var each = p.counts && p.counts.map(function (n, k) { return menu(p.menus[k]) + " " + n * p.unit; }).join(", "), so = t(" Your row: ", " 지금 줄: ") + value(p, g.v) + "." + (g.tries && !g.won ? " " + aid(p, g.slip, g.tries) : "");
    if (p.rows) return t("The pups have ", "강아지들이 가진 조각: ") + p.rows.join(", ") + t(" slices. Share them equally.", ". 똑같이 나눠요.") + so;
    if (p.D) return t(p.n + " of " + p.D + " orders are " + menu(p.menus[0]) + ". What percent?", "주문 " + p.D + "판 중 " + p.n + "판이 " + menu(p.menus[0]) + (p.menus[0] ? "이에요" : "예요") + ". 몇 퍼센트일까요?") + so;
    if (p.items) return t("Pizzas on the counter: ", "카운터 위의 피자: ") + p.items.map(function (k) { return menu(p.menus[k]); }).join(", ") + ". " + wish(p) + so;   // one by one: counting them is the puzzle
    return t("Orders: ", "주문: ") + each + ". " + (p.unit > 1 ? (p.step === 3 ? t("One picture means " + p.unit + ". ", "그림 하나가 " + p.unit + "판이에요. ") : t("One space means " + p.unit + ". ", "한 칸이 " + p.unit + "판이에요. ")) : "") + wish(p) + so;
  }

  /* ---------- a round of three pages ---------- */
  function start(kinds) {
    var used = [];
    g = { i: 0, pup: window.ZBridge.pup(), list: kinds ? kinds.map(function (k) { var a = k.split("|"); return make(a[Math.floor(Math.random() * a.length)], Math.random, used); }) : round(parseInt(read("zizzan:age"), 10) || 8, Math.random) };
    next();
  }
  function next() {
    var p = g.list[g.i];
    g.p = p; g.v = 0; g.touched = false; g.tries = 0; g.sent = []; g.busy = false; g.shown = null; g.anim = null; g.won = false; g.end = false; g.pops = {};
    drop(); who.src = g.pup.sit; words(); tell(function () { return wish(p); }); draw();
  }
  function words() {
    q("h2").textContent = t("Order book", "주문 장부"); q(".br-x").setAttribute("aria-label", t("Back", "뒤로"));
    go.textContent = g.end ? t("Done", "다 했어요") : g.won ? t("Next page", "다음 장") : t("Stamp it!", "도장 쾅!");
    dots.innerHTML = g.list.map(function (_, i) { return '<i class="' + (i < g.i || i === g.i && g.won ? "on" : i === g.i ? "now" : "") + '"></i>'; }).join("");
    dots.setAttribute("aria-label", t("Page " + (g.i + 1) + " of " + N, N + "장 중 " + (g.i + 1) + "번째"));
    slide.max = g.p.room; slide.value = g.v; slide.setAttribute("aria-label", t("Length of the row", "줄의 길이")); slide.setAttribute("aria-valuetext", value(g.p, g.v));
    q("#obOrder").textContent = describe(g.p);
    cv.setAttribute("aria-label", t("Row: " + value(g.p, g.v) + ". Left and right change it by one place.", "줄: " + value(g.p, g.v) + ". 좌우 화살표로 한 칸씩 바꿔요."));
  }
  function draw() { go.disabled = g.busy || !g.won && (!g.touched || g.sent.indexOf(g.v) >= 0); words(); paint(); }
  function set(v) {
    if (!g || g.busy || g.won) return;
    v = Math.max(0, Math.min(g.p.room, v));
    if (v === g.v) return draw();
    if (g.shown) { g.shown = null; var p = g.p; tell(function () { return wish(p); }); }
    var now = performance.now(); for (var i = g.v; i < v; i++) g.pops[i] = now + (i - g.v) * 18;   // each new place pops up
    if (now - (g.beat || 0) > 45) { g.beat = now; sound("tap1", .2, .85 + v * .03); }
    g.touched = true; g.v = v; draw();
  }
  /* Stamp it: the paw comes down on the page, and the row is right or wrong. */
  function check() {
    var p = g.p, A = g.v, k = judge(p, A), mine = g;
    drop();
    if (!g.tries) { tried(!k); window.ZBridge.mark("orderbook", p.step, !k); }
    if (!k) served(p.step);   // saved now: closing while the page is still being stamped must not lose one that was right
    g.sent.push(A); g.busy = true; g.shown = { k: k }; draw(); say.className = "ob-say";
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
  function place(W, H) {   // the orders on the counter, then the book. Side by side on a wide picture.
    var p = g.p, wide = W / H > 1.15 && (W > 420 || !p.rows), slim = wide && W <= 420 ? Math.max(84, W * .3) : 0, w = wide ? W * .5 - 14 : Math.min(W - 16, 640), sh = wide ? H - 16 : Math.max(104, Math.min(H * (p.rows ? .46 : .36), 340));
    var S = [wide ? 8 : (W - w) / 2, 8, slim || w, sh], B = slim ? [slim + 22, 8, W - slim - 30, H - 16] : wide ? [W * .5 + 4, 8, w, H - 16] : [S[0], sh + 18, w, H - sh - 28];
    var icon = Math.min(56, B[2] * .15), tail = p.step === 1 || p.step === 3 ? 10 : p.D ? 58 : 44, gx = B[0] + 14 + icon, gw = B[2] - 24 - icon - tail, n = p.counts ? p.counts.length : 1, head = p.step === 3 ? 40 : 0, foot = p.step === 4 || p.D ? 28 : 0;
    var rh = Math.min((B[3] - 22 - head - foot) / n - 8, n > 1 ? 86 : 104), all = n * (rh + 8) - 8, y0 = B[1] + 11 + head + Math.max(0, (B[3] - 22 - head - foot - all) * (n > 1 ? .3 : .42));   // a little high on the page: the stamp comes under the rows
    var hundred = null;
    if (p.D && B[3] > 290) {   // the strip goes up, and the same share stands under it as so many of a hundred squares
      rh = Math.min(rh, 84); all = rh; y0 = B[1] + 38; var side = Math.min(B[3] - rh - 38 - 72, B[2] - 60, 300); hundred = [B[0] + (B[2] - side) / 2, y0 + rh + 34 + (B[3] - rh - 38 - 72 - side) / 2, side];
    }
    return { hundred: hundred, S: S, B: B, icon: icon, gx: gx, gw: gw, cell: gw / p.room, rh: rh, y: function (i) { return y0 + i * (rh + 8); }, foot: y0 + all, ask: p.counts ? p.ask : 0 };
  }
  function spot(L, n) { return [n ? L.gx + (n - .5) * L.cell : L.gx - 5, L.y(L.ask) + L.rh / 2]; }
  function font(px, weight, align) { c.font = (weight || 700) + " " + px + "px Fredoka,Pretendard,system-ui,sans-serif"; c.textAlign = align || "center"; c.textBaseline = "middle"; }
  function image(src, x, y, d, alpha) { var im = pic(src); if (!im || d <= 0) return; var k = d / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; c.globalAlpha = alpha === undefined ? 1 : alpha; c.drawImage(im, x - w / 2, y - h / 2, w, h); c.globalAlpha = 1; }
  /* Each pizza lies on a plate of its own colour, the colour of its stickers and bars: a small child tells them apart by that. */
  function slice(x, y, d, alpha) {   // the picture, or a plain slice until it is there: these are counted from the first moment
    if (pic("village/pizza_slice.webp")) return image("village/pizza_slice.webp", x, y, d, alpha);
    c.globalAlpha = alpha === undefined ? 1 : alpha; c.fillStyle = "#f0a530"; c.strokeStyle = "#a85a17"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - d * .42, y - d * .4); c.lineTo(x + d * .42, y - d * .4); c.lineTo(x, y + d * .45); c.closePath(); c.fill(); c.stroke(); c.globalAlpha = 1;
  }
  function pizza(k, x, y, d, alpha) { if (d <= 0) return; c.globalAlpha = alpha === undefined ? 1 : alpha; c.fillStyle = BAR[k]; c.beginPath(); c.arc(x, y, d * .5, 0, 7); c.fill(); c.globalAlpha = 1; image("village/pizza_" + PIE[k] + ".webp", x, y, d * .84, alpha); }
  function ring(x, y, r, col, width, dash) { c.strokeStyle = col; c.lineWidth = width; c.setLineDash(dash || []); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.setLineDash([]); }
  function card(x, y, w, h, r, fill, line) { c.fillStyle = "#00000026"; c.beginPath(); c.roundRect(x, y + 3, w, h, r); c.fill(); c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 3.5; c.stroke(); } }
  function paint() {
    if (!g || !g.p || !box.open) return;
    var W = cv.clientWidth, H = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
    if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    c.setTransform(D, 0, 0, D, 0, 0);
    var p = g.p, L = place(W, H), an = g.anim || { kind: "", t: 1 }, now = performance.now(), i, j, x, y, d, again = false, S = L.S, B = L.B, help = g.won ? 0 : g.tries, still = calm.matches;
    var wood = pic("pizza/wood.webp");
    c.fillStyle = "#d9a066";
    if (wood) try { var grain = c.createPattern(wood, "repeat"); grain.setTransform(new DOMMatrix().scaleSelf(Math.max(300, W * .8) / wood.naturalWidth)); c.fillStyle = grain; } catch (e) {}
    c.fillRect(0, 0, W, H);

    /* the orders */
    if (p.items) {   // whole pizzas, all mixed up on the counter
      var n = p.items.length, cols = Math.max(1, Math.ceil(Math.sqrt(n * S[2] / S[3]))), lines = Math.ceil(n / cols), size = Math.min(S[2] / cols, S[3] / lines, 118), seen = 0;
      for (i = 0; i < n; i++) {
        var row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), k = p.items[i], mine = k === p.ask;
        x = S[0] + S[2] / 2 + (i % cols - (inRow - 1) / 2) * size + Math.sin(i * 7.3) * size * .05; y = S[1] + S[3] / 2 + (row - (lines - 1) / 2) * size + Math.cos(i * 5.1) * size * .05;
        c.fillStyle = "#00000030"; c.beginPath(); c.ellipse(x + 2, y + size * .06, size * .43, size * .42, 0, 0, 7); c.fill();
        pizza(p.menus[k], x, y, size * .88, help && !mine ? .35 : 1);
        if (help && mine) { ring(x, y, size * .44, GOLD, Math.max(3, size * .06)); if (help > 1) { seen++; c.fillStyle = INK; c.beginPath(); c.arc(x, y, size * .2, 0, 7); c.fill(); font(size * .27, 700); c.fillStyle = "#fff"; c.fillText(String(seen), x, y + 1); } }
      }
    } else if (p.rows) {   // each pup and its slices; the line shows how far the child's row reaches
      var many = p.rows.length, h = Math.min((S[3] - 10) / many, 92), top = S[1] + (S[3] - h * many) / 2;
      card(S[0], S[1], S[2], S[3], 18, "#fff3d8");
      for (i = 0; i < many; i++) {
        y = top + (i + .5) * h; image("village/mypup/" + PUPS[i] + "_baby.webp", L.gx - B[0] + S[0] - L.icon * .55, y, Math.min(h * .92, L.icon * 1.05));
        var have = p.rows[i], level = g.won ? p.T : have, x0 = S[0] + L.gx - B[0]; d = Math.min(L.cell, h) * .86;
        for (j = 0; j < 10; j++) {
          x = x0 + (j + .5) * L.cell;
          if (j < level) { if (g.won && j >= have) { c.fillStyle = "#ffe27a"; c.beginPath(); c.arc(x, y, d * .58, 0, 7); c.fill(); } slice(x, y, d, g.touched && !g.won && j >= g.v ? .45 : 1); if (g.touched && !g.won && j >= g.v) ring(x, y, d * .5, "#d8330c", 2.5); }
          else if (g.touched && !g.won && j < g.v) ring(x, y, d * .42, "#0d9488", 2.5, [4, 4]);
        }
      }
      if (g.touched && !g.won) { x = S[0] + L.gx - B[0] + g.v * L.cell; c.strokeStyle = "#0d9488"; c.lineWidth = 4; c.setLineDash([9, 7]); c.beginPath(); c.moveTo(x, S[1] + 6); c.lineTo(x, S[1] + S[3] - 6); c.stroke(); c.setLineDash([]); }
      if (help > 1) { font(Math.min(24, h * .4), 700, "right"); c.fillStyle = "#b3261a"; for (i = 0; i < many; i++) c.fillText(String(p.rows[i]), S[0] + S[2] - 10, top + (i + .5) * h); }
    } else {   // tickets: a pizza and how many were ordered
      var list = p.D ? [[p.menus[0], p.n], [p.menus[1], p.D - p.n]] : p.menus.map(function (m, k) { return [m, p.counts[k] * p.unit]; }), tw = Math.min((S[2] - 8 * (list.length - 1)) / list.length, 190), left = S[0] + (S[2] - tw * list.length - 8 * (list.length - 1)) / 2, th = Math.min(S[3] - (p.D ? 40 : 6), 230), ty = S[1] + (S[3] - (p.D ? 36 : 0) - th) / 2, tall = tw < 56;
      list.forEach(function (o, k) {
        x = left + k * (tw + 8); var on = p.D ? k === 0 : k === p.ask;
        if (tall) {   // a narrow counter: one ticket under another
          var hh = (S[3] - (p.D ? 26 : 0)) / list.length - 6, yy = S[1] + k * (hh + 6);
          card(S[0], yy, S[2], hh, 12, on ? "#fffdf3" : "#fff3d8", on ? GOLD : ""); pizza(o[0], S[0] + S[2] * .28, yy + hh / 2, Math.min(S[2] * .46, hh * .84));
          font(Math.min(30, hh * .5, S[2] * .3), 700); c.fillStyle = on ? "#b3261a" : "#8a5a1a"; c.fillText(String(o[1]), S[0] + S[2] * .74, yy + hh / 2 + 1); return;
        }
        card(x, ty, tw, th, 16, on ? "#fffdf3" : "#fff3d8", on ? GOLD : ""); d = Math.min(tw * .72, th * .56); pizza(o[0], x + tw / 2, ty + th * .36, d);
        font(Math.min(46, th * .3, tw * .42), 700); c.fillStyle = on ? "#b3261a" : "#8a5a1a"; c.fillText(String(o[1]), x + tw / 2, ty + th * .82);
      });
      if (p.D) { font(Math.min(22, W * .05, S[2] * .14), 700); c.fillStyle = "#4a2500"; c.fillText(t("All orders: " + p.D, "모든 주문: " + p.D + "판"), S[0] + S[2] / 2, tall ? S[1] + S[3] - 9 : ty + th + 22); }
    }

    /* the book */
    c.fillStyle = "#00000038"; c.beginPath(); c.roundRect(B[0] - 3, B[1] + 2, B[2] + 6, B[3] + 5, 18); c.fill();
    c.fillStyle = "#8a4b22"; c.beginPath(); c.roundRect(B[0] - 4, B[1] - 4, B[2] + 8, B[3] + 8, 18); c.fill();
    c.fillStyle = "#fffaf0"; c.beginPath(); c.roundRect(B[0], B[1], B[2], B[3], 14); c.fill();
    c.fillStyle = "#f1e2c4"; c.beginPath(); c.roundRect(B[0], B[1] + (p.step === 3 ? 44 : 0), L.icon + 16, B[3] - (p.step === 3 ? 44 : 0), [p.step === 3 ? 0 : 14, 0, 0, 14]); c.fill();   // the names stand in a column of their own: that pizza is not one to count
    if (p.step === 3) {   // the key: one picture stands for so many pizzas
      var kx = B[0] + B[2] / 2, ky = B[1] + 26, pulse = help === 1 && !still ? 1 + Math.sin(now / 160) * .07 : 1; if (pulse !== 1) again = true;
      pizza(p.menus[p.ask], kx - 42, ky, 34 * pulse); font(24 * pulse, 700); c.fillStyle = help ? "#b3261a" : "#4a2500"; c.fillText("= " + p.unit, kx + 22, ky + 1);
    }
    if (p.step === 4 || p.D) {   // the scale under the bars
      var per = p.D ? 10 : L.cell < 27 ? 2 : 1;
      for (i = 0; i <= p.room; i += p.D ? 2 : 1) { x = L.gx + i * L.cell; c.strokeStyle = i % (p.D ? 10 : 5) ? "#d9c7a3" : "#a98a55"; c.lineWidth = i % (p.D ? 10 : 5) ? 1 : 2; c.beginPath(); c.moveTo(x, L.y(0) - 5); c.lineTo(x, L.foot + 4); c.stroke(); }
      font(Math.min(17, Math.max(12, L.cell * .5)), 700); c.fillStyle = "#6b4a1f";
      for (i = 0; i <= p.room; i++) if (p.D ? i % per === 0 : per === 1 || i % 5 === 0 || i === 1) c.fillText(p.D ? i * 5 + "%" : String(i * p.unit), L.gx + i * L.cell, L.foot + 16);
      if (p.D && help > 1) { c.fillStyle = "#b3261a"; for (i = 0; i <= 20; i += 4) c.fillText(String(i / 20 * p.D), L.gx + i * L.cell, L.y(0) - 15); }   // the same strip counted in orders
    }
    if (L.hundred) {   // percent means "of a hundred": ten columns of ten, one column for every 10%
      var hx = L.hundred[0], hy = L.hundred[1], hc = L.hundred[2] / 10, full = g.v * 5;
      for (i = 0; i < 100; i++) {
        c.fillStyle = i < full ? BAR[p.menus[0]] : BAR[p.menus[1]] + "40"; c.beginPath(); c.roundRect(hx + Math.floor(i / 10) * hc + 1.5, hy + i % 10 * hc + 1.5, hc - 3, hc - 3, Math.min(5, hc * .2)); c.fill();
      }
      font(17, 700); c.fillStyle = g.touched ? g.won ? "#0f7a4a" : !g.busy && g.sent.indexOf(g.v) >= 0 ? "#b3261a" : "#0a5fa8" : "#8a5a1a"; c.fillText((g.touched ? full : "?") + " / 100", hx + L.hundred[2] / 2, hy + L.hundred[2] + 18);
    }
    var count = p.counts ? p.counts.length : 1;
    for (i = 0; i < count; i++) {
      var ask = i === L.ask, v = ask ? g.v : p.counts[i], ry = L.y(i), cy = ry + L.rh / 2, col = BAR[p.menus ? p.menus[p.counts ? i : 0] : 1], ghost = ask && help > 2;
      if (ask) { c.fillStyle = p.step === 4 || p.D ? "#ffe07a55" : "#fff3c4"; c.beginPath(); c.roundRect(B[0] + 6, ry - 2, B[2] - 12, L.rh + 4, 13); c.fill(); c.strokeStyle = g.won ? "#3fae6a" : GOLD; c.lineWidth = 3.5; c.stroke(); c.fillStyle = "#f3d98f"; c.beginPath(); c.roundRect(B[0] + 8, ry, L.icon + 8, L.rh, [11, 0, 0, 11]); c.fill(); }
      if (p.menus) pizza(p.menus[p.counts ? i : 0], B[0] + 12 + L.icon / 2, cy, Math.min(L.icon, L.rh) * .92); else { c.fillStyle = INK; for (j = 0; j < 3; j++) { c.beginPath(); c.roundRect(B[0] + 16, cy - 15 + j * 12, L.icon * .62, 7, 3); c.fill(); } }   // three equal lines: the same for everyone
      if (p.step === 4 || p.D) {
        var bh = L.rh * (p.D ? .62 : .58), by = cy - bh / 2;
        if (p.D) { c.fillStyle = BAR[p.menus[1]] + "55"; c.beginPath(); c.roundRect(L.gx, by, L.gw, bh, 8); c.fill(); }
        if (v) { c.fillStyle = col; c.beginPath(); c.roundRect(L.gx, by, v * L.cell, bh, [0, 8, 8, 0]); c.fill(); c.fillStyle = "#ffffff40"; c.fillRect(L.gx, by + 3, Math.max(0, v * L.cell - 6), bh * .22); }
        if (ask && !g.won) { x = L.gx + v * L.cell; c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.roundRect(x - 7, cy - bh * .62, 14, bh * 1.24, 7); c.fill(); c.stroke(); }   // the edge to pull
        if (ghost) { c.strokeStyle = "#d8330c"; c.lineWidth = 3; c.setLineDash([6, 5]); c.strokeRect(L.gx, by, p.T * L.cell, bh); c.setLineDash([]); }
        if (help > 1 && !p.D && ask) { font(12, 700); c.fillStyle = "#fff"; var every = Math.ceil(21 / L.cell); for (j = every; j <= v; j += every) c.fillText(String(j * p.unit), L.gx + (j - .5) * L.cell, cy); }
      } else for (j = 0; j < p.room; j++) {
        x = L.gx + (j + .5) * L.cell; d = Math.min(L.cell, L.rh) * .84;
        if (j >= v) { if (ask) ring(x, cy, d * .42, ghost && j < p.T ? "#d8330c" : "#c9a96a", ghost && j < p.T ? 3 : 1.6, [4, 4]); continue; }
        var k1 = ask && g.pops[j] && !still ? Math.max(0, Math.min(1, (now - g.pops[j]) / 160)) : 1; if (k1 < 1) again = true;
        var hop = ask && g.won && an.kind === "win" && !still ? Math.max(0, Math.sin(Math.min(1, Math.max(0, an.t * 2.2 - j * .08)) * Math.PI)) * L.rh * .2 : 0;
        var pale = ghost && j >= p.T ? .3 : 1; c.globalAlpha = pale;
        if (p.step === 2) { c.fillStyle = col; c.beginPath(); c.arc(x, cy - hop, d * .42 * (.5 + .5 * k1), 0, 7); c.fill(); c.fillStyle = "#ffffff55"; c.beginPath(); c.arc(x - d * .12, cy - hop - d * .14, d * .1, 0, 7); c.fill(); }
        else if (p.rows) slice(x, cy - hop, d * (.6 + .4 * k1), pale); else pizza(p.menus[i], x, cy - hop, d * (.6 + .4 * k1), pale);
        c.globalAlpha = 1;
        if (ghost && j < p.T) { ring(x, cy, d * .5, "#fff", 5.5); ring(x, cy, d * .5, "#d8330c", 3); }
        if (help > 1 && p.unit > 1) { c.fillStyle = "#143d38e0"; c.beginPath(); c.arc(x, cy, d * .3, 0, 7); c.fill(); font(d * .34, 700); c.fillStyle = "#fff"; c.fillText(String((j + 1) * p.unit), x, cy + 1); }   // counted in pizzas: 5, 10, 15
      }
      if (p.step === 2 || p.rows || p.D || p.step === 4) { font(Math.min(p.D ? 23 : 27, L.rh * .5), 700, "right"); c.fillStyle = ask ? g.won ? "#0f7a4a" : !g.busy && g.sent.indexOf(g.v) >= 0 ? "#b3261a" : "#0a5fa8" : "#8a5a1a"; if (!ask || g.touched && (p.step !== 4 || g.won || g.shown)) c.fillText(p.D ? v * 5 + "%" : String(p.step === 4 ? v * p.unit : v), B[0] + B[2] - 12, cy + 1); else { c.fillStyle = "#c79a57"; c.fillText("?", B[0] + B[2] - 14, cy + 1); } }
    }
    if (!g.touched && !g.busy && !g.shown) {   // nothing drawn yet: a fingertip sweeps the start of the row
      var sweep = still ? .5 : now / 1500 % 1, far = p.D ? 6 : Math.min(3, p.room), a = spot(L, 1), fx = L.gx + far * L.cell * Math.min(1, sweep * 1.25), fade = sweep > .85 ? (1 - sweep) / .15 : 1; again = again || !still;
      c.globalAlpha = .35 * fade;
      if (p.step === 4 || p.D) { c.fillStyle = BAR[p.menus[p.counts ? p.ask : 0]]; c.fillRect(L.gx, a[1] - L.rh * .29, fx - L.gx, L.rh * .58); }
      else for (j = 0; j < far; j++) { x = L.gx + (j + .5) * L.cell; d = Math.min(L.cell, L.rh) * .84; if (x > fx) break; c.globalAlpha = .35 * fade; if (p.step === 2) { c.fillStyle = BAR[p.menus[p.ask]]; c.beginPath(); c.arc(x, a[1], d * .42, 0, 7); c.fill(); } else if (p.rows) slice(x, a[1], d, .4 * fade); else pizza(p.menus[p.ask], x, a[1], d, .4 * fade); }
      c.globalAlpha = fade; c.fillStyle = "#00000030"; c.beginPath(); c.arc(fx + 1, a[1] + 14, 16, 0, 7); c.fill(); c.fillStyle = "#ffffffee"; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(fx, a[1] + 11, 15, 0, 7); c.fill(); c.stroke(); c.globalAlpha = 1;
    }
    /* the stamp: the pup's paw comes down on the page */
    var hit = an.kind === "run" ? Math.min(1, an.t / .45) : 0;
    if (an.kind === "run" && !still || g.won) {
      var good = g.shown && !g.shown.k, room = B[1] + B[3] - L.foot - (p.step === 4 || p.D ? 26 : 4), size2 = L.hundred ? 40 : Math.max(40, Math.min(78, room * .95)), small = room < 44 || !!L.hundred, px = small ? B[0] + B[2] - 26 : B[0] + B[2] / 2, py = small ? B[1] + B[3] - 24 : Math.min(B[1] + B[3] - size2 * .5 - 2, L.foot + (p.step === 4 || p.D ? 26 : 4) + room / 2), big = size2 * (g.won ? 1 : 2.4 - 1.4 * hit), air = g.won ? .92 : hit;
      if (good || hit < 1) { c.save(); c.translate(px, py); c.rotate(-.22); image("village/paw.webp", 0, 0, big, air); c.restore(); }
    }
    if (g.won && an.kind === "win") for (i = 0; i < 10; i++) { var r2 = i / 10 * 6.283 + an.t * 2, out2 = 34 + an.t * 90; c.fillStyle = "rgba(255,190,60," + Math.max(0, 1 - an.t) + ")"; c.beginPath(); c.arc(B[0] + B[2] / 2 + Math.cos(r2) * out2 * 1.5, L.y(L.ask) + L.rh / 2 + Math.sin(r2) * out2, 5, 0, 7); c.fill(); }
    if (again && !g.anim) { cancelAnimationFrame(idle); idle = requestAnimationFrame(paint); }   // its own frame, never the check's
  }

  /* ---------- one finger, or the arrow keys ---------- */
  var held = null, wideNow = 0;
  function drop() { if (held) { try { cv.releasePointerCapture(held.id); } catch (e) {} } held = null; }
  /* The row reaches to the finger. */
  function reach(e) {
    var L = place(cv.clientWidth, cv.clientHeight), b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, at = (x - L.gx) / L.cell, top = L.y(L.ask);
    return { n: Math.max(0, Math.min(g.p.room, g.p.step === 4 || g.p.D ? Math.round(at) : Math.ceil(at))), on: x > L.B[0] && x < L.B[0] + L.B[2] && y > top - 14 && y < top + L.rh + 14 };
  }
  cv.addEventListener("pointerdown", function (e) {
    if (held || e.button || !g || g.busy || g.won) return;
    var r = reach(e); if (!r.on) return;   // only the empty row is for touching
    held = { id: e.pointerId, from: g.v, n: r.n, moved: false }; g.keys = false;
    try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    set(r.n);
  });
  cv.addEventListener("pointermove", function (e) { if (!held || e.pointerId !== held.id) return; var n = reach(e).n; if (n !== held.n) held.moved = true; if (held.moved) set(n); });
  cv.addEventListener("pointerup", function (e) {   // a tap on the last place takes it off again
    if (held && e.pointerId === held.id && !held.moved && held.n === held.from && held.n > 0 && g.p.step !== 4 && !g.p.D) set(held.n - 1);
  });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { cv.addEventListener(n, function (e) { if (held && e.pointerId === held.id) held = null; }); });
  cv.addEventListener("keydown", function (e) {
    if (!g || e.ctrlKey || e.metaKey || e.altKey) return;
    var by = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 1, ArrowDown: -1 }[e.key];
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

  window.ZOrders = {
    open: function (kinds) { if (box.open || !window.ZBridge) return; box.showModal(); start(Array.isArray(kinds) && kinds.length === N ? kinds : null); },   // the kinds come from the math map, or from the browser test
    kinds: function (step) { return window.ZOrdersRules.kinds(step); },
    right: function () { var s = load(), by = {}; if (s.pd && whole(s.pr)) by[s.pd] = whole(s.pr); if (s.d && s.r) by[s.d] = s.r; return by; },   // right at the first check, today and the day before: they earn care items like sums do (village/care.js)
    count: function (day) { var s = load(); return s.d === day ? s.n : s.pd === day ? whole(s.pn) : 0; },
    total: function () { return load().books; },
    done: function () { return steps(load()); },
    spot: function (n) { var b = cv.getBoundingClientRect(), k = spot(place(cv.clientWidth, cv.clientHeight), n); return [b.left + k[0], b.top + k[1]]; },   // where a finger draws the row n places long (for the browser test)
    round: function () { return g; }   // read by the browser test
  };
})();
