/* 12-23 Pup yard: the first shape and measuring activity. The child pulls one corner over a 6 by 6 lawn; blankets fill the
   yard (area) and fence panels stand around it (perimeter). Both wait as piles, so the answer is an empty pile, not a mark.
   Idea: Neon (wide) -> Astra (8 steps) and Fable (cut to one rectangle, one corner, 6 steps) -> this one.
   Steps by age: 1 lay N blankets, 2 rows of, 3 the same area, 4 use all fences, 5 both at once, 6 the widest yard.
   It never writes to zizzan:log: these are not sums, and the parents' numbers must not move.
   Own key zizzan:yard:v1 = { d: day, n: puzzles tried that day, r: right at the first try, yards: finished in all }. */
(function () {
  "use strict";
  var KEY = "zizzan:yard:v1", N = 3, G = 6;

  /* ---------- rules: no page access ---------- */
  var AREA = { 1: [3, 4, 5, 6], 3: [8, 10, 12, 15, 18, 20] }, LONG = { 4: [8, 10, 12, 14, 16], 6: [10, 12, 14, 16, 18] };
  var BOTH = [[10, 4], [12, 5], [12, 8], [14, 10], [14, 12], [16, 12], [16, 15]];
  var PLAN = { 6: [1, 1, 1], 7: [1, 2, 2], 8: [2, 3, 3], 9: [3, 4, 4], 10: [4, 5, 5], 11: [5, 6, 6], 12: [5, 6, 6] };
  function widest(L) { return Math.floor(L * L / 16); }
  function make(step, rng, last) {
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
    var A = w * h, P = 2 * (w + h);
    if (p.long && P !== p.long) return P > p.long ? "gap" : "fences";
    if (p.area && A !== p.area) return A > p.area ? "bare" : "blankets";
    if (p.a && (w !== p.a || h !== p.b)) return "rows";   // a row runs across: 3 rows of 4 is not 4 rows of 3
    if (p.most && A < p.most) return "wider";
    if (p.not && Math.min(w, h) === Math.min(p.not[0], p.not[1])) return "same";
    return "";
  }
  function answers(p) {
    var out = [];
    for (var w = 1; w <= G; w++) for (var h = 1; h <= G; h++) if (!judge(p, w, h)) out.push([w, h]);
    return out;
  }
  function round(age, rng) {
    var plan = PLAN[Math.max(6, Math.min(12, age | 0))] || PLAN[8], out = [];
    plan.forEach(function (step, i) {
      var last = out[i - 1];
      // The last fence yard of a nine-year-old asks for the same fence in another shape.
      out.push(step === 4 && i === 2 && last.step === 4 ? { step: 4, long: last.long, again: 1 } : make(step, rng, last));
    });
    return out;
  }
  window.ZYardRules = { make: make, judge: judge, answers: answers, round: round, plan: PLAN, size: G };

  if (!window.HTMLDialogElement || !document.body) return;

  /* ---------- page ---------- */
  var ko = function () { return document.documentElement.lang === "ko"; }, t = function (en, kr) { return ko() ? kr : en; };
  var read = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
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
  var steps = function (s) { var d = Array.isArray(s.done) ? s.done : []; return d.filter(function (n, i) { return Number.isInteger(n) && n >= 1 && n <= 6 && d.indexOf(n) === i; }).sort(); };   // the steps solved at least once, for the math map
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
  function tell(line, mood) { who.src = g.pup[mood === "no" ? "hm" : mood === "yes" ? "happy" : "sit"]; g.line = line; say.textContent = line().replace(/ ([×+=]) /g, "\u00a0$1\u00a0"); say.className = "yd-say " + (mood || ""); }

  function wish(p) {
    if (p.step === 2) return t(p.b + " rows of " + p.a + " blankets!", "이불을 " + p.a + "장씩 " + p.b + "줄로 깔아 줘!");
    if (p.step === 1) return t("Lay " + p.area + " blankets for me!", "이불 " + p.area + "장을 깔아 줘!");
    if (p.step === 3) return t("Make a yard for all " + p.area + " blankets!", "이불 " + p.area + "장이 딱 맞는 마당을 만들어 줘!");
    if (p.step === 5) return t(p.long + " fences and " + p.area + " blankets. Use them all!", "울타리 " + p.long + "개, 이불 " + p.area + "장을 다 써 줘!");
    if (p.step === 6) return t(p.long + " fences. Fit the most blankets!", "울타리 " + p.long + "개로 가장 넓은 마당을 만들어 줘!");
    return p.again ? t("Same " + p.long + " fences, a new shape!", "같은 울타리 " + p.long + "개로 다른 모양을 만들어 줘!") : t("Use all " + p.long + " fences!", "울타리 " + p.long + "개를 다 써 줘!");
  }
  function why(p, w, h, k) {
    var A = w * h, P = 2 * (w + h), n;
    if (k === "gap") { n = P - p.long; return t("There is a gap! " + n + " more fences needed.", "앗, 틈이 생겼어요! 울타리가 " + n + "개 모자라요."); }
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
    if (p.step === 4) return t(w + " + " + h + " + " + w + " + " + h + " = " + P + ". It closes!", w + " + " + h + " + " + w + " + " + h + " = " + P + ". 딱 맞아요!");
    if (p.step === 6) return t("The most! " + w + " × " + h + " = " + A + " blankets.", "가장 넓어요! " + w + " × " + h + " = " + A + "장이에요.");
    return h === 1 || w === 1 ? t(A + " blankets. So cosy!", "이불 " + A + "장, 포근해요!") : t(w + " × " + h + " = " + A + ". So cosy!", w + " × " + h + " = " + A + ". 포근해요!");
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
    go.textContent = g.end ? t("Done", "다 했어요") : g.won ? t("Next yard", "다음 마당") : t("Come in!", "들어와!");
    dots.innerHTML = g.list.map(function (_, i) { return '<i class="' + (i < g.i || i === g.i && g.won ? "on" : i === g.i ? "now" : "") + '"></i>'; }).join("");
    dots.setAttribute("aria-label", t("Yard " + (g.i + 1) + " of " + N, N + "개 중 " + (g.i + 1) + "번째 마당"));
    box.querySelectorAll(".yd-sr").forEach(function (r) { var w = r.dataset.ax === "w"; r.value = w ? g.w : g.h; r.setAttribute("aria-label", w ? t("Squares across", "가로 칸 수") : t("Squares down", "세로 칸 수")); });
    cv.setAttribute("aria-label", t("Yard: " + g.w + " across, " + g.h + " down. Use the arrow keys to change it.", "마당: 가로 " + g.w + "칸, 세로 " + g.h + "칸. 화살표 키로 바꿔요."));
  }
  function draw() { go.disabled = g.busy || !g.won && (!g.touched || !!g.shown); words(); paint(); }
  function resize(w, h) {
    w = Math.max(1, Math.min(G, w)); h = Math.max(1, Math.min(G, h));
    if (!g || g.busy || g.won || g.touched && w === g.w && h === g.h) return;
    var moved = w !== g.w || h !== g.h;
    if (moved && g.shown) { g.shown = null; tell(function () { return wish(g.p); }); }
    if (moved) sound("tap1", .25, .9 + (w + h) * .04);
    g.touched = true; g.w = w; g.h = h; draw();
  }
  /* Come in: the fences go up one by one, then the blankets go down. That is the check. */
  function check() {
    var p = g.p, w0 = g.w, h0 = g.h, k = judge(p, g.w, g.h), A = g.w * g.h, P = 2 * (g.w + g.h), round = g; drop();
    var fences = p.long ? Math.min(P, p.long) : 0, cover = p.area ? Math.min(A, p.area) : p.long && (k === "gap" || k === "fences") ? 0 : A;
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
  function place(W, H) {
    var wide = W / H > 1.15, p = g.p, z = Math.max(1, Math.min(1.7, Math.min(W, H) / 400)), strip = wide ? 0 : Math.max(58, Math.min(120, H * .17));
    var cell = Math.floor(Math.min(((wide ? W * .68 : W) - 44) / G, (H - strip - 34) / G, 96));
    var x = wide ? W * .32 + (W * .68 - cell * G) / 2 : (W - cell * G) / 2;
    return { wide: wide, z: z, cell: cell, x: Math.round(x), y: Math.round(strip + (H - strip - cell * G) * (wide ? .55 : .4)), strip: strip, both: !!(p.long && (p.area || p.most)) };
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
  function paint() {
    if (!g || !g.p || !box.open) return;
    var W = cv.clientWidth, H = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
    if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    c.setTransform(D, 0, 0, D, 0, 0);
    var p = g.p, L = place(W, H), s = L.cell, X = L.x, Y = L.y, w = g.w, h = g.h, sh = g.shown, an = g.anim || { kind: "", t: 1 }, i, j;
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
    if (sh && an.kind !== "lay" && sh.k === "bare") for (i = coverNow; i < w * h; i++) hole(X + i % w * s, Y + Math.floor(i / w) * s);
    function hole(x, y) { c.fillStyle = "#8a5a2bb0"; c.fillRect(x + 2, y + 2, s - 4, s - 4); c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.setLineDash([6, 5]); c.strokeRect(x + 4, y + 4, s - 8, s - 8); c.setLineDash([]); num("?", x + s / 2, y + s / 2, s * .5, "#fff", "#5a2f0c"); }
    if (count) for (i = 0; i < coverNow; i++) num(String(i + 1), X + i % w * s + s * .5, Y + Math.floor(i / w) * s + s * .52, s * .36, "#fff", "#1b5a86");

    // the yard's outline
    if (!sh || !p.long) { if (!sh) { c.fillStyle = "#ffe98a66"; c.fillRect(X, Y, w * s, h * s); } c.strokeStyle = "#143d38"; c.lineWidth = 4; c.setLineDash([9, 6]); c.strokeRect(X, Y, w * s, h * s); c.setLineDash([]); }
    var rim = edges(w, h), gapAt = null;
    var order = rim.map(function (e, n) { return [e, n]; }).sort(function (a, b) { return a[0][1] + (a[0][2] ? 0 : .5) - b[0][1] - (b[0][2] ? 0 : .5); });
    function fences(front) {
      order.forEach(function (o) {
        var e = o[0], n = o[1], low = !!e[2] && e[1] === h; if (low !== front) return;
        if (n < fencesNow) panel(X + e[0] * s, Y + e[1] * s, e[2], s);
        else if (sh && sh.k === "gap" && an.kind !== "lay") {
          c.strokeStyle = "#d8330c"; c.lineWidth = 6; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(X + e[0] * s, Y + e[1] * s); c.lineTo(X + (e[0] + (e[2] ? 1 : 0)) * s, Y + (e[1] + (e[2] ? 0 : 1)) * s); c.stroke(); c.setLineDash([]);
        }
        if (n < fencesNow && g.tries > 1 && !g.won && an.kind !== "lay") { var fx = X + (e[0] + (e[2] ? .5 : 0)) * s, fy = Y + (e[1] + (e[2] ? 0 : .5)) * s - (e[2] ? s * .1 : 0); num(String(n + 1), fx, fy, s * .3, "#fff", "#7a3c08"); }
      });
    }
    if (sh && p.long) { for (i = sh.fences; i < rim.length; i++) { gapAt = gapAt || rim[i]; } fences(false); }
    var post = pic("yard/post.webp");
    for (i = 0; i <= G; i++) for (j = 0; j <= G; j++) {
      var own = !i && !j; if (post) { var pw = own ? s * .3 : Math.max(7, s * .15), ph = pw * post.naturalHeight / post.naturalWidth; c.drawImage(post, X + i * s - pw / 2, Y + j * s - ph * .6, pw, ph); }
    }
    dog();
    if (sh && p.long) fences(true);
    if (!g.won && !sh || !g.won && !g.busy) handle();

    var ps = L.wide ? { x: 12, w: W * .32 - 20, h: L.both ? (H - 34) / 2 : Math.min(H - 24, 150), y: 12 } : { x: 10, w: L.both ? W / 2 - 15 : W - 20, h: L.strip - 12, y: 8 };
    if (p.long) pile("fence", p.long - fencesNow, p.long, ps.x, ps.y, ps.w, ps.h, L.z);
    if (p.area || p.most) pile("quilt", p.area ? p.area - coverNow : 0, p.area || null, L.wide || !p.long ? ps.x : ps.x + ps.w + 10, L.wide && p.long ? ps.y + ps.h + 10 : ps.y, ps.w, ps.h, L.z);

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
    var r = cv.getBoundingClientRect(), L = place(cv.clientWidth, cv.clientHeight), x = e.clientX - r.left - L.x, y = e.clientY - r.top - L.y, end = L.cell * G + 26;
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
    open: function (step) { if (box.open || !window.ZBridge) return; box.showModal(); start(step >= 1 && step <= 6 ? Math.floor(step) : 0); },   // a step comes from the math map: three yards of that step
    done: function () { return steps(load()); },
    right: function () { var s = load(), by = {}; if (s.pd && whole(s.pr)) by[s.pd] = whole(s.pr); if (s.d && s.r) by[s.d] = s.r; return by; },   // right at the first check, today and the day before: they earn care items like sums do (village/care.js)
    count: function (day) { var s = load(); return s.d === day ? s.n : s.pd === day && Number.isSafeInteger(s.pn) && s.pn > 0 ? s.pn : 0; },
    total: function () { return load().yards; },
    round: function () { return g; }   // read by the browser test
  };
})();
