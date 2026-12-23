/* 12-23 Oven clock: the first clock-and-time activity. One big clock is the door of a pizza oven.
   One gesture: take a hand and turn it. The long hand follows the finger and carries the hour with it past 12;
   the short hand goes by whole hours and leaves the minutes alone. "Open!" opens the oven: too early and the pizza is pale,
   too late and it is burnt, and the time between is counted out in dots round the rim, one for each minute, a big one for each hour.
   Idea: Neon (ten wide) -> Astra (a photo studio with two rings) -> Fable (cut to one clock, hands to grab, minutes as dots) -> this one.
   Steps by age: 1 o'clock, 2 half past, 3 five minutes and "minutes to", 4 single minutes, 5 so many minutes later, 6 the 24-hour clock,
   over an hour, and counting back. The answer is always a time on the same 12-hour face (0-719 minutes).
   It never writes to zizzan:log. Own key zizzan:clock:v1 = { d, n, r, pizzas: baked in all, done: steps, pd/pn: the day before }. */
(function () {
  "use strict";
  var KEY = "zizzan:clock:v1", N = 3;

  /* ---------- rules: no page access ---------- */
  function mod(a, n) { return ((a % n) + n) % n; }
  var SNAP = { 1: 60, 2: 30, 3: 5, 4: 1, 5: 1, 6: 1 };   // what the long hand clicks to
  var STEP = { oclock: 1, far: 1, twelve: 1, half: 2, halfw: 2, five: 3, late: 3, to: 3, mina: 4, minb: 4, bake: 5, bakex: 5, bakex1: 5, set24: 6, bakelong: 6, putin: 6, putinlong: 6 };
  var PLAN = { 6: ["oclock", "far", "twelve"], 7: ["oclock", "half", "halfw"], 8: ["halfw", "five", "to"], 9: ["late", "mina", "minb"], 10: ["mina|minb", "bake", "bakex"], 11: ["bakex1", "set24", "bakelong"], 12: ["set24", "putin", "putinlong"] };
  var BY_STEP = { 1: ["oclock", "far", "twelve"], 2: ["half", "halfw", "half"], 3: ["five", "late", "to"], 4: ["mina", "minb", "mina|minb"], 5: ["bake", "bakex", "bakex1"], 6: ["set24", "putin", "bakelong"] };
  function make(kind, rng, used) {
    var int = function (a, b) { return a + Math.floor(rng() * (b - a + 1)); }, five = function (a, b) { return 5 * int(Math.ceil(a / 5), Math.floor(b / 5)); };
    var odd = function (a, b) { var m; do m = int(a, b); while (m % 5 === 0); return m; }, step = STEP[kind], p, tries = 0;
    do {
      p = { step: step, kind: kind, snap: SNAP[step] };
      var H = kind === "twelve" ? 12 : int(1, step === 1 ? 11 : 12), m = 0, D, far = kind === "far" ? int(5, 6) : int(2, 5);   // twelve o'clock has a puzzle of its own
      if (/^bake/.test(kind)) {   // the clock starts at the time the pizza went in; the answer is so many minutes later
        m = kind === "bake" ? five(0, 40) : kind === "bakex" ? five(25, 55) : kind === "bakex1" ? odd(31, 58) : five(0, 55);
        D = kind === "bake" ? five(10, 55 - m) : kind === "bakex" ? five(Math.max(10, 65 - m), 55) : kind === "bakex1" ? odd(Math.max(11, 61 - m), 49) : five(65, 175);
        while (D % 60 === 0) D = five(65, 175);   // whole hours alone would ask nothing of the minutes
        if (step === 6) H = int(13, 20);   // the longest bake still ends before midnight
        p.from = H * 60 + m; p.D = D; p.start = mod(p.from, 720); p.T = mod(p.from + D, 720);
      } else if (/^putin/.test(kind)) {   // the clock starts at the time to eat; the answer is so many minutes before, across the hour
        D = kind === "putin" ? five(15, 55) : five(65, 115); m = five(0, D % 60 - 5); H = int(14, 21);
        p.from = H * 60 + m; p.D = D; p.start = mod(p.from, 720); p.T = mod(p.from - D, 720);
      } else {
        if (kind === "to") { p.N = int(1, 3) * 5; p.H = H; m = -p.N; }
        else if (step === 2) m = 30;
        else if (kind === "five") m = five(5, 25);
        else if (kind === "late") m = five(40, 55);
        else if (kind === "mina") m = odd(1, 29);
        else if (kind === "minb") m = odd(31, 59);
        else if (kind === "set24") { H = int(13, 23); m = int(1, 59); }
        p.T = mod(H * 60 + m, 720);
        if (kind === "halfw") p.H = H; else if (kind !== "to") p.show = [H, m];   // a time in words, or on the digital display
        p.start = mod(p.T - p.T % 60 + (rng() < .5 ? far : -far) * 60, 720);   // on the hour, a few hours away
      }
    } while (used && used.indexOf(p.T) >= 0 && ++tries < 40);
    if (used) used.push(p.T);
    return p;
  }
  /* How far the clock is from the right time, in minutes: under 0 too early, over 0 too late. The shorter way round,
     unless the hands were led on from a time given (`moved` minutes, back counted under 0): then 8 hours on is 8 hours, not 4 hours short. */
  function gap(p, A, moved) {
    if (p.from !== undefined && typeof moved === "number" && mod(A - p.T, 720)) return (moved - (/^putin/.test(p.kind) ? -p.D : p.D)) % 720;   // led on from a known time: as far as it was led and that way, within one turn of the short hand
    return mod(A - p.T + 360, 720) - 360;
  }
  /* One reason at a time. "" = right. */
  function judge(p, A, moved) {
    var T = p.T, d = gap(p, A, moved), th = Math.floor(T / 60), tm = T % 60;
    if (!d) return "";
    if (tm % 5 === 0 && A === (tm / 5 % 12) * 60 + th * 5) return "swap";   // the long hand on the hour's number, the short one where the minutes are
    if (p.kind === "to" && d === 2 * p.N) return "back";   // "10 minutes to 3" set as ten past
    if (d === -60 && tm >= 30 && p.from === undefined) return "pass";   // 2:50 with the short hand still before 2
    return d < 0 ? "early" : "late";
  }
  function round(age, rng) {
    var used = [];
    return (PLAN[Math.max(6, Math.min(12, age | 0))] || PLAN[8]).map(function (kind) { var k = kind.split("|"); return make(k[Math.floor(rng() * k.length)], rng, used); });
  }
  window.ZClockRules = { make: make, judge: judge, gap: gap, round: round, plan: PLAN, steps: STEP, snap: SNAP, kinds: function (step) { return BY_STEP[step] || null; } };

  if (!window.HTMLDialogElement || !document.body) return;

  /* ---------- page ---------- */
  var ko = function () { return document.documentElement.lang === "ko"; }, t = function (en, kr) { return ko() ? kr : en; };
  var read = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  var steps = function (s) { var d = Array.isArray(s.done) ? s.done : []; return d.filter(function (n, i) { return Number.isInteger(n) && n >= 1 && n <= 6 && d.indexOf(n) === i; }).sort(); };
  function load() {
    var s; try { s = JSON.parse(read(KEY)); } catch (e) {}
    if (!s || typeof s !== "object" || Array.isArray(s)) s = {};
    ["n", "r", "pizzas"].forEach(function (k) { if (!Number.isSafeInteger(s[k]) || s[k] < 0) s[k] = 0; });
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
  function served(step) { var s = load(); s.pizzas++; s.done = steps({ done: steps(s).concat(step) }); keep(s); }

  var box = document.createElement("dialog");
  box.id = "ovenclock"; box.setAttribute("aria-labelledby", "ckTitle"); box.setAttribute("data-noko", "");
  box.innerHTML = '<header class="br-top"><button type="button" class="br-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2 id="ckTitle"></h2><span class="br-dots" role="img"></span></header>' +
    '<div class="ck-view"><canvas tabindex="0" role="application" aria-describedby="ckOrder"></canvas><p class="ck-hid" id="ckOrder"></p><input type="range" class="ck-sr" min="1" max="12" step="1" tabindex="-1" data-ax="h" aria-describedby="ckOrder"><input type="range" class="ck-sr" min="0" max="59" tabindex="-1" data-ax="m" aria-describedby="ckOrder"></div>' +
    '<div class="ck-desk"><img class="ck-pup" alt=""><p class="ck-say" role="status" aria-live="polite"></p><button type="button" class="ck-go"></button></div>';
  document.body.appendChild(box);
  var q = function (s) { return box.querySelector(s); }, cv = q("canvas"), c = cv.getContext("2d"), say = q(".ck-say"), who = q(".ck-pup"), go = q(".ck-go"), dots = q(".br-dots");
  var g = null, raf = 0, idle = 0, pics = {}, clips = {}, PIES = ["pepperoni", "mushroom", "pineapple", "plain"], FILES = ["olive", "dough", "roni", "cheddar"];
  var ORANGE = "#f97316", TEAL = "#0d9488", INK = "#143d38";
  function pic(src) {
    if (!pics[src]) { pics[src] = new Image(); pics[src].onload = paint; pics[src].src = src; }
    return pics[src].complete && pics[src].naturalWidth ? pics[src] : null;
  }
  function sound(file, vol, rate) {
    if (read("zizzan:sound") === "0") return;
    try { var a = (clips[file] = clips[file] || new Audio("time-defenders/sfx/" + file + ".mp3")).cloneNode(); a.volume = vol || .5; a.playbackRate = rate || 1; a.play().catch(function () {}); } catch (e) {}
  }
  function tell(line, mood) { who.src = g.pup[mood === "no" ? "hm" : mood === "yes" ? "happy" : "sit"]; g.line = line; say.textContent = line(); say.className = "ck-say " + (mood || ""); }

  /* ---------- words ---------- */
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function face(v) { return (Math.floor(mod(v, 720) / 60) || 12) + ":" + two(mod(v, 60)); }   // a time as the 12-hour face shows it
  function day(v) { return Math.floor(mod(v, 1440) / 60) + ":" + two(mod(v, 60)); }   // the 24-hour clock
  function dur(n) {
    var h = Math.floor(n / 60), m = n % 60;
    return ko() ? (h ? h + "시간" : "") + (h && m ? " " : "") + (m ? m + "분" : "") : (h ? h + (h === 1 ? " hour" : " hours") : "") + (h && m ? " " : "") + (m ? m + (m === 1 ? " minute" : " minutes") : "");
  }
  function brief(n) { var h = Math.floor(n / 60), m = n % 60; return ko() ? dur(n) : (h ? h + "h" : "") + (h && m ? " " : "") + (m ? m + "m" : ""); }   // for the small display
  function wish(p) {
    if (p.step === 1) return t("Take it out at " + p.show[0] + " o'clock!", p.show[0] + "시에 꺼내 줘!");
    if (p.kind === "halfw") return t("Take it out at half past " + p.H + "!", p.H + "시 반에 꺼내 줘!");
    if (p.kind === "to") return t("Take it out at " + p.N + " minutes to " + p.H + "!", p.H + "시 " + p.N + "분 전에 꺼내 줘!");
    if (/^bake/.test(p.kind)) return t("Bake it for " + dur(p.D) + "!", dur(p.D) + " 구워 줘!");
    if (/^putin/.test(p.kind)) return t("Put it in " + dur(p.D) + " earlier!", dur(p.D) + " 전에 넣어 줘!");
    return t("Take it out at this time!", "이때 꺼내 줘!");
  }
  function why(p, k, n) {
    var hour = Math.floor(p.T / 60) || 12, late = /^putin/.test(p.kind);
    if (k === "swap") return t("Short hand: hours. Long hand: minutes!", "짧은바늘이 시, 긴바늘이 분이야!");
    if (k === "back") return t("Go back, not forward!", "'전'은 거꾸로 가!");
    if (k === "pass") return t("The short hand must pass " + hour + " first!", "짧은바늘이 " + hour + ([1, 3, 6, 7, 8, 10, 11].indexOf(hour) >= 0 ? "을" : "를") + " 지나야 " + hour + "시야!");
    if (late) return k === "late" ? t("Not done! It went in " + dur(n) + " too late.", "덜 익었어! " + dur(n) + " 늦게 넣었어.") : t("Burnt! It went in " + dur(n) + " too early.", "탔어! " + dur(n) + " 일찍 넣었어.");
    return k === "early" ? t("Not done! " + dur(n) + " more!", "덜 익었어! " + dur(n) + " 더!") : t("Burnt! " + dur(n) + " too long!", "탔어! " + dur(n) + " 지났어!");
  }
  /* The way there in pieces, each one stopping at the full hour: 9:45 → 15 min → 10:00 → 10 min → 10:10. */
  function path(p) {
    var back = /^putin/.test(p.kind), show = p.step === 6 ? day : face, at = p.from, left = p.D, out = [show(at)], unit = function (n) { return ko() ? dur(n) + (back ? " 전" : "") : (n >= 60 ? dur(n) : n + " min") + (back ? " back" : ""); };
    var first = back ? at % 60 : (60 - at % 60) % 60;
    if (first && first < left) { at += back ? -first : first; left -= first; out.push(unit(first), show(at)); }
    at += back ? -left : left; out.push(unit(left), show(at));
    return out.join(" → ");
  }
  function cheer(p) {
    if (p.from !== undefined) return path(p);
    if (p.kind === "to") return t(p.N + " minutes to " + p.H + " is " + face(p.T) + "!", p.H + "시 " + p.N + "분 전은 " + face(p.T) + "이야!");
    if (p.kind === "set24") {
      var part = p.show[0] < 18 ? ["in the afternoon", "오후"] : p.show[0] < 21 ? ["in the evening", "저녁"] : ["at night", "밤"];
      return t(day(p.show[0] * 60 + p.show[1]) + " is " + face(p.T) + " " + part[0] + ". Just right!", day(p.show[0] * 60 + p.show[1]) + "은 " + part[1] + " " + face(p.T) + "이야. 딱 좋아!");
    }
    return t(face(p.T) + ". Golden and just right!", face(p.T) + ". 노릇노릇 딱 좋아!");
  }
  function describe(p) {   // the whole order in words for a screen reader, every time: the bubble may be saying something else by now
    var shown = p.step === 6 && p.show ? day(p.show[0] * 60 + p.show[1]) : face(p.T), given = p.step === 6 ? day(p.from) : face(p.from);
    return wish(p) + (p.show && p.step > 1 ? t(" The display shows " + shown + (p.step === 6 ? ", on the 24-hour clock." : "."), " 표시창에 보이는 시각은 " + (p.step === 6 ? "24시간제 " : "") + shown + "이에요.") : "")
      + (p.from !== undefined ? (/^bake/.test(p.kind) ? t(" The pizza went in at ", " 피자를 넣은 시각은 ") : t(" The pizza must come out at ", " 피자를 꺼낼 시각은 ")) + given + t(".", "이에요.") : "")
      + t(" The clock shows " + face(g.v) + ".", " 시계는 지금 " + face(g.v) + "이에요.");
  }

  /* ---------- a round of three pizzas ---------- */
  function start(kinds) {
    var used = [], pies = PIES.slice().sort(function () { return Math.random() - .5; });
    g = { i: 0, pup: window.ZBridge.pup(), pies: pies, baked: 0,
      list: kinds ? kinds.map(function (k) { var a = k.split("|"); return make(a[Math.floor(Math.random() * a.length)], Math.random, used); }) : round(parseInt(read("zizzan:age"), 10) || 8, Math.random) };
    next();
  }
  function next() {
    var p = g.list[g.i];
    g.p = p; g.v = p.start; g.moved = 0; g.touched = false; g.tries = 0; g.sent = []; g.busy = false; g.shown = null; g.anim = null; g.won = false; g.end = false; g.spin = null;
    drop(); who.src = g.pup.sit; words(); tell(function () { return wish(p); }); draw();
  }
  function words() {
    q("h2").textContent = t("Oven clock", "오븐 시계"); q(".br-x").setAttribute("aria-label", t("Back", "뒤로"));
    go.textContent = g.end ? t("Done", "다 했어요") : g.won ? t("Next pizza", "다음 피자") : t("Open!", "열어!");
    dots.innerHTML = g.list.map(function (_, i) { return '<i class="' + (i < g.i || i === g.i && g.won ? "on" : i === g.i ? "now" : "") + '"></i>'; }).join("");
    dots.setAttribute("aria-label", t("Pizza " + (g.i + 1) + " of " + N, N + "판 중 " + (g.i + 1) + "번째 피자"));
    box.querySelectorAll(".ck-sr").forEach(function (s) {
      var hour = s.dataset.ax === "h";
      if (!hour) { s.step = g.p.snap > 30 ? 60 : g.p.snap; s.disabled = g.p.snap > 30; }
      s.value = hour ? Math.floor(g.v / 60) || 12 : g.v % 60;
      s.setAttribute("aria-label", hour ? t("Hour", "시") : t("Minutes", "분"));
      s.setAttribute("aria-valuetext", face(g.v));
    });
    q("#ckOrder").textContent = describe(g.p);
    cv.setAttribute("aria-label", g.p.step === 1 ? t("Clock: " + face(g.v) + ". The arrow keys move the short hand by one hour.", "시계: " + face(g.v) + ". 화살표 키는 짧은바늘을 한 시간씩 돌려요.")
      : t("Clock: " + face(g.v) + ". Left and right turn the long hand, up and down the short hand.", "시계: " + face(g.v) + ". 좌우 화살표는 긴바늘, 위아래 화살표는 짧은바늘을 돌려요."));
  }
  function draw() { go.disabled = g.busy || !g.won && (!g.touched || g.sent.indexOf(g.v) >= 0); words(); paint(); }
  function set(v, hours) {
    if (!g || g.busy || g.won) return;
    v = mod(Math.round(v), 720);
    if (v === g.v) return;
    if (g.shown) { g.shown = null; var p = g.p; tell(function () { return wish(p); }); }   // the dots go when a hand moves
    if (hours && !calm.matches) g.spin = { t: performance.now(), way: mod(v - g.v, 720) < 360 ? 1 : -1 };   // an hour is one whole turn of the long hand
    var beat = performance.now(); if (beat - (g.beat || 0) > 70) { g.beat = beat; sound("tap1", .2, hours ? .8 : 1.15); }   // one click a notch, but not sixty in a turn
    g.moved += mod(v - g.v + 360, 720) - 360;   // how far the hands have been led since the puzzle began, and which way
    g.touched = true; g.v = v; draw();
  }
  /* Open: the oven shows the pizza, and the time between is counted out in dots. */
  function check() {
    var p = g.p, A = g.v, k = judge(p, A, g.moved), d = gap(p, A, g.moved), n = Math.abs(d), mine = g, beat = -1;
    drop(); g.spin = null;
    if (!g.tries) { tried(!k); window.ZBridge.mark("ovenclock", p.step, !k); }
    if (!k) served(p.step);   // saved now: closing while the oven still opens must not lose a pizza that was right
    g.sent.push(A); g.busy = true; g.shown = { k: k, A: A, d: d, n: n }; draw(); say.className = "ck-say";
    play("open", calm.matches ? 0 : k ? 700 + Math.min(1500, 250 + n * 45) : 800, function (u) {
      var seen = Math.floor(Math.max(0, u - .3) / .7 * count(n)); if (k && seen !== beat && seen > 0 && seen % 2) sound("tap1", .16, 1.3); beat = seen;
    }, function () {
      if (g !== mine) return;
      if (k) { g.tries++; tell(function () { return why(p, k, n); }, "no"); sound("no1", .25); g.busy = false; g.anim = null; draw(); if (g.keys) cv.focus({ preventScroll: true }); return; }
      g.won = true; g.baked++; who.src = g.pup.happy; g.end = g.i === N - 1; tell(function () { return cheer(p); }, "yes"); sound("win1", .5);
      try { window.PupSounds && window.PupSounds.bark(g.pup.id, { volume: .5 }); } catch (e) {}
      play("win", calm.matches ? 400 : 1300, null, function () { g.busy = false; g.anim = null; draw(); if (g.keys) go.focus({ preventScroll: true }); });
    });
  }
  function count(n) { return Math.floor(n / 60) + n % 60; }   // dots: a big one for each hour, a small one for each minute
  function play(kind, ms, tick, end) {
    cancelAnimationFrame(raf); var from = performance.now(), mine = g, still = calm.matches; g.anim = { kind: kind, t: ms && !still ? 0 : 1 };
    (function frame() {
      if (g !== mine || !box.open) return;
      var u = ms ? Math.min(1, (performance.now() - from) / ms) : 1; g.anim.t = still ? 1 : u; if (tick) tick(u); paint();
      if (u < 1) raf = requestAnimationFrame(frame); else end();
    })();
  }

  /* ---------- drawing ---------- */
  function place(W, H) {   // side by side on a wide picture: the clock takes what the height gives, the order what is left
    var wide = W / H > 1.15, band = wide ? Math.max(120, Math.min(W - (H - 14) - 18, 250)) : Math.max(56, Math.min(96, H * .17));
    var R = (wide ? Math.min(W - band - 18, H - 14) : Math.min(W - 16, H - band - 14)) / 2;
    return { wide: wide, band: band, R: R, cx: wide ? band + (W - band) / 2 : W / 2, cy: wide ? H / 2 : band + (H - band) / 2 };
  }
  function xy(L, deg, r) { var a = deg * Math.PI / 180; return [L.cx + Math.sin(a) * r * L.R, L.cy - Math.cos(a) * r * L.R]; }
  function reach(L, long) { return L.R < 100 ? (long ? .85 : .38) : long ? .79 : .44; }   // on a small clock the knobs keep clear of the numbers
  function knob(L, v, long) { return xy(L, long ? (v % 60) * 6 : v * .5, reach(L, long)); }
  function font(px, weight) { c.font = (weight || 700) + " " + px + "px Fredoka,Pretendard,system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; }
  function hand(L, deg, len, width, col, dash) {
    var tip = xy(L, deg, len), back = xy(L, deg + 180, .06);
    c.lineCap = "round"; c.setLineDash(dash || []);
    if (!dash) { c.strokeStyle = "#fff"; c.lineWidth = width + 4; c.beginPath(); c.moveTo(back[0], back[1]); c.lineTo(tip[0], tip[1]); c.stroke(); }
    c.strokeStyle = col; c.lineWidth = width; c.beginPath(); c.moveTo(back[0], back[1]); c.lineTo(tip[0], tip[1]); c.stroke(); c.setLineDash([]);
  }
  function pizza(src, x, y, size, state, glow) {   // state: 0 baking, -1 pale dough, 1 burnt, 2 golden
    var im = pic(src), r = size / 2;
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
    if (im) c.drawImage(im, x - r, y - r, size, size); else { c.fillStyle = "#f2b84b"; c.fillRect(x - r, y - r, size, size); }
    if (state === -1) { c.fillStyle = "rgba(255,246,224,.78)"; c.fillRect(x - r, y - r, size, size); }
    if (state === 1) { c.fillStyle = "rgba(24,12,4,.8)"; c.fillRect(x - r, y - r, size, size); }
    if (state === 0) { c.fillStyle = "rgba(60,18,0,.28)"; c.fillRect(x - r, y - r, size, size); }
    c.restore();
    if (state === 2 && glow) { c.save(); c.globalAlpha = glow; c.strokeStyle = "#ffe27a"; c.lineWidth = Math.max(3, size * .06); c.beginPath(); c.arc(x, y, r + 2, 0, 7); c.stroke(); c.restore(); }
  }
  function paint() {
    if (!g || !g.p || !box.open) return;
    var W = cv.clientWidth, H = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
    if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    c.setTransform(D, 0, 0, D, 0, 0);
    var p = g.p, L = place(W, H), R = L.R, sh = g.shown, an = g.anim || { kind: "", t: 1 }, i, a, pt, again = false, now = performance.now();
    var wall = pic("clock/brick.webp"), pie = "village/pizza_" + g.pies[g.i % g.pies.length] + ".webp", hint = g.tries > 1 && !g.won;

    // the oven wall
    c.fillStyle = "#c9683a";
    if (wall) try { var bricks = c.createPattern(wall, "repeat"); bricks.setTransform(new DOMMatrix().scaleSelf(Math.max(150, R * 1.3) / wall.naturalWidth)); c.fillStyle = bricks; } catch (e) {}
    c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(40,14,2,.22)"; c.fillRect(0, 0, W, H);

    // the order and the shelf of baked pizzas
    var bx = 8, by = 8, bw = L.wide ? L.band - 12 : W - 16, bh = L.wide ? H - 16 : L.band - 12, slot = Math.min(L.wide ? (bw - 24) / 3 : bh - 12, L.wide ? 70 : 64);
    c.fillStyle = "#00000033"; c.beginPath(); c.roundRect(bx + 1, by + 3, bw, bh, 14); c.fill();
    c.fillStyle = "#fff6df"; c.beginPath(); c.roundRect(bx, by, bw, bh, 14); c.fill();
    var shelfW = slot * 3 + 16, sx = L.wide ? bx + (bw - shelfW) / 2 : bx + bw - shelfW - 6, sy = L.wide ? by + bh - slot - 14 : by + (bh - slot) / 2;
    for (i = 0; i < 3; i++) {
      var px = sx + i * (slot + 8) + slot / 2, py = sy + slot / 2, landed = i < g.baked - (g.won && an.kind === "win" && an.t < .7 ? 1 : 0);
      c.fillStyle = "#ead9b8"; c.beginPath(); c.arc(px, py, slot / 2, 0, 7); c.fill(); c.fillStyle = "#fffdf6"; c.beginPath(); c.arc(px, py, slot / 2 - 3, 0, 7); c.fill();
      if (landed) pizza("village/pizza_" + g.pies[i % g.pies.length] + ".webp", px, py, slot - 10, 2, 0);
    }
    var dx = L.wide ? bx + bw / 2 : bx + (bw - shelfW - 6) / 2 + 3, dy = L.wide ? by + (bh - slot - 14) / 2 : by + bh / 2, dw = Math.min(L.wide ? bw - 20 : bw - shelfW - 22, 190), dh = Math.min(L.wide ? 76 : bh - 12, 64);
    var label = p.from !== undefined ? (/^bake/.test(p.kind) ? t("In · bake " + brief(p.D), "넣음 · " + dur(p.D) + " 굽기") : /^putin/.test(p.kind) ? t("Out · bake " + brief(p.D), "꺼냄 · " + dur(p.D) + " 굽기") : t("Out", "꺼냄")) : "", text = p.show ? (p.step === 6 ? day(p.show[0] * 60 + p.show[1]) : face(p.T)) : p.from !== undefined ? (p.step === 6 ? day(p.from) : face(p.from)) : g.won ? face(p.T) : "?:??";   // a time asked in words shows its digits once it is found
    if (text) {   // a digital display: the hour in the short hand's colour, the minutes in the long hand's
      c.fillStyle = "#10302c"; c.beginPath(); c.roundRect(dx - dw / 2, dy - dh / 2, dw, dh, 12); c.fill();
      var size = Math.min(dh * .62, dw * .26), parts = text.split(":"), small = Math.max(11, size * .46), lw = 0, over = false;
      font(size, 700); var w1 = c.measureText(parts[0]).width, w2 = c.measureText(parts[1]).width, wc = size * .32;
      if (label) { font(small, 700); lw = c.measureText(label).width + size * .24; if (lw + w1 + wc + w2 > dw - 12) { over = true; lw = 0; while (c.measureText(label).width > dw - 10 && small > 10) font(--small, 700); if (c.measureText(label).width > dw - 10) label = (/^putin/.test(p.kind) ? t("Out ", "꺼냄 ") : t("In ", "넣음 ")) + brief(p.D).replace(" ", ""); while (c.measureText(label).width > dw - 6 && small > 7) font(--small, 700); } }   // a narrow band: the label goes above, and the digits keep their size
      var left = dx - (lw + w1 + wc + w2) / 2, ty = dy + (over ? small * .55 : 0);
      if (label) { font(small, 700); c.fillStyle = "#e9f6f1"; if (over) c.fillText(label, dx, ty - size * .5 - small * .45); else { c.textAlign = "left"; c.fillText(label, left, dy + 1); } }
      font(size, 700); c.textAlign = "left"; c.fillStyle = "#ffb357"; c.fillText(parts[0], left + lw, ty + 2); c.fillStyle = "#fff"; c.fillText(":", left + lw + w1 + wc * .18, ty - size * .04); c.fillStyle = "#5eead4"; c.fillText(parts[1], left + lw + w1 + wc, ty + 2);
    }

    // the oven door: an iron ring, a dial, a window in the middle
    c.fillStyle = "#00000047"; c.beginPath(); c.arc(L.cx + 2, L.cy + 5, R, 0, 7); c.fill();
    var iron = c.createLinearGradient(L.cx - R, L.cy - R, L.cx + R, L.cy + R); iron.addColorStop(0, "#5d646d"); iron.addColorStop(.5, "#2e3339"); iron.addColorStop(1, "#4a5058");
    c.fillStyle = iron; c.beginPath(); c.arc(L.cx, L.cy, R, 0, 7); c.fill();
    c.fillStyle = "#fff8e6"; c.beginPath(); c.arc(L.cx, L.cy, R * .93, 0, 7); c.fill();
    var at = g.v % 60;
    for (i = 0; i < 60; i++) {
      var big = i % 5 === 0, on = i === at && p.step > 1, o = xy(L, i * 6, .925), n = xy(L, i * 6, on ? .83 : big ? .855 : .885);
      c.strokeStyle = on ? ORANGE : TEAL; c.lineWidth = Math.max(1, R * (on ? .03 : big ? .02 : .009)); c.lineCap = "round"; c.beginPath(); c.moveTo(o[0], o[1]); c.lineTo(n[0], n[1]); c.stroke();
    }
    if (hint && p.step > 1) { font(Math.max(8, R * .062), 700); c.fillStyle = "#d9f3ec"; for (i = 0; i < 12; i++) { pt = xy(L, i * 30, .965); c.fillText(two(i * 5), pt[0], pt[1]); } }   // from the second miss the rim says its minutes
    var wr = R * .3, state = sh && an.kind !== "open" || sh && an.t > .25 ? (sh.k ? ((/^putin/.test(p.kind) ? sh.d > 0 : sh.d < 0) ? -1 : 1) : 2) : 0;
    var glass = c.createRadialGradient(L.cx, L.cy, wr * .2, L.cx, L.cy, wr); glass.addColorStop(0, "#a8430c"); glass.addColorStop(1, "#33140a");
    c.fillStyle = glass; c.beginPath(); c.arc(L.cx, L.cy, wr, 0, 7); c.fill();
    if (!(g.won && (an.kind !== "win" || an.t >= .7))) pizza(pie, L.cx, L.cy, wr * 1.62, g.won ? 2 : state, 0);
    c.strokeStyle = "#3b4148"; c.lineWidth = Math.max(3, R * .035); c.beginPath(); c.arc(L.cx, L.cy, wr, 0, 7); c.stroke();
    c.strokeStyle = "#ffffff55"; c.lineWidth = Math.max(2, R * .018); c.beginPath(); c.arc(L.cx, L.cy, wr * .86, 3.5, 4.6); c.stroke();

    // where the pizza went in (or must come out): pale hands that stay
    if (p.from !== undefined) { hand(L, mod(p.start, 720) * .5, .42, Math.max(3, R * .035), "#8d8f93", [5, 5]); hand(L, (p.start % 60) * 6, .84, Math.max(2, R * .022), "#8d8f93", [5, 5]); }
    if (g.tries > 2 && !g.won && !g.busy) { hand(L, p.T * .5, .44, Math.max(3, R * .03), "#d8330c", [4, 5]); hand(L, (p.T % 60) * 6, .87, Math.max(2, R * .022), "#d8330c", [4, 5]); }   // the third miss: the right hands in red dashes

    // the two hands. After an hour moved by the short hand, the long one runs once round.
    var swing = 0, wiggle = 0;
    if (g.spin) { var su = (now - g.spin.t) / 280; if (su >= 1) g.spin = null; else { swing = g.spin.way * (su - 1) * 360; again = true; } }
    if (!g.touched && !sh && !calm.matches) { wiggle = Math.sin(now / 260) * 9; again = true; }   // nothing touched yet: a fingertip rocks on the hand to take. The hand itself stays on its time.
    var long = p.step > 1, md = (g.v % 60) * 6 + swing, hd = g.v * .5;
    hand(L, hd, .44, Math.max(6, R * .075), ORANGE);
    hand(L, md, .87, Math.max(4, R * .045), long ? TEAL : "#7fb5ae");   // at step 1 the long hand rests on 12, pale: it is not for taking yet
    var kr = Math.max(R < 100 ? 7 : 11, R * .075), hk = xy(L, hd, reach(L, false)), mk = xy(L, md, reach(L, true));
    c.fillStyle = "#fff"; c.strokeStyle = ORANGE; c.lineWidth = Math.max(4, kr * .42); c.beginPath(); c.arc(hk[0], hk[1], kr, 0, 7); c.fill(); c.stroke();
    if (long) { c.fillStyle = "#fff"; c.strokeStyle = TEAL; c.lineWidth = Math.max(4, kr * .42); c.beginPath(); c.arc(mk[0], mk[1], kr, 0, 7); c.fill(); c.stroke(); }
    font(Math.max(13, R * .14), 700); c.lineJoin = "round"; c.lineWidth = Math.max(3, R * .04); c.strokeStyle = "#fff8e6"; c.fillStyle = "#9a3f06";   // the numbers lie over the hands and their knobs, so 12 can still be read at o'clock and no knob hides a number on a small clock
    for (i = 1; i <= 12; i++) { pt = xy(L, i * 30, .615); c.strokeText(String(i), pt[0], pt[1] + 1); c.fillText(String(i), pt[0], pt[1] + 1); }
    c.fillStyle = INK; c.beginPath(); c.arc(L.cx, L.cy, Math.max(4, R * .035), 0, 7); c.fill();
    // the time between the clock and the right moment, one dot for each minute and a big one for each hour. Drawn last, so no hand hides one.
    if (sh && sh.k) {
      var under = state === -1, from = sh.d < 0 ? sh.A : p.T, hours = Math.floor(sh.n / 60), mins = sh.n % 60, total = hours + mins, seen = an.kind === "open" ? Math.floor(Math.max(0, an.t - .3) / .7 * total + .001) : total;
      for (i = 0; i < Math.min(seen, total); i++) {
        var whole = i < hours, v = from + (whole ? (i + 1) * 60 : hours * 60 + (i - hours + 1)), fifth = !whole && (i - hours + 1) % 5 === 0;
        var hourAt = mod(v, 720) * .5, onNumber = whole && Math.abs(turn(hourAt - Math.round(hourAt / 30) * 30)) < 8;
        if (onNumber) {   // an hour that ends at a number: a ring round that number (a dot there would be cut by it)
          pt = xy(L, Math.round(hourAt / 30) * 30, .615); c.strokeStyle = under ? "#c98a1e" : "#1d130c"; c.lineWidth = Math.max(3, R * .028); c.beginPath(); c.arc(pt[0], pt[1], Math.max(12, R * .1), 0, 7); c.stroke();
          continue;
        }
        pt = whole ? xy(L, hourAt, .525) : xy(L, (mod(v, 60)) * 6, .905); a = whole ? Math.max(6, R * .055) : Math.max(2.6, R * (fifth ? .032 : .022));   // a minute's dot sits on its own mark, outside the hand's knob
        c.fillStyle = under ? "#fff" : "#1d130c"; c.strokeStyle = under ? "#b98a3f" : "#fff"; c.lineWidth = whole ? 2.5 : 1.5; c.beginPath(); c.arc(pt[0], pt[1], a, 0, 7); c.fill(); c.stroke();
      }
    }
    if (!g.touched && !sh && !calm.matches) { pt = xy(L, (long ? md : hd) + wiggle, reach(L, long)); c.fillStyle = "#00000030"; c.beginPath(); c.arc(pt[0] + 6, pt[1] + 12, 15, 0, 7); c.fill(); c.fillStyle = "#ffffffe6"; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(pt[0] + 5, pt[1] + 9, 14, 0, 7); c.fill(); c.stroke(); }

    // the oven opens: the pizza comes forward, pale, golden or burnt
    if (sh && (an.kind === "open" || an.kind === "win")) {
      var u = an.kind === "open" ? Math.min(1, an.t / .3) * (an.t > .85 && sh.k ? Math.max(0, (1 - an.t) / .15) : 1) : Math.max(0, 1 - an.t / .45), big2 = wr * 1.62 * (1 + u * .75);
      if (u > 0 && an.kind === "open") {
        pizza(pie, L.cx, L.cy, big2, sh.k ? state : 2, 0);
        c.strokeStyle = "#3b4148"; c.lineWidth = Math.max(3, R * .035); c.beginPath(); c.arc(L.cx, L.cy, big2 / 2 + 2, 0, 7); c.stroke();
        if (state === 1) for (i = 0; i < 4; i++) { c.fillStyle = "rgba(70,70,70," + (.45 * u) + ")"; c.beginPath(); c.arc(L.cx + (i - 1.5) * big2 * .2 + Math.sin(now / 300 + i) * 6, L.cy - big2 * (.45 + i % 2 * .16) - an.t * 22, big2 * (.11 + i % 3 * .03), 0, 7); c.fill(); }
      }
      if (an.kind === "win") {   // the baked pizza flies to its place on the shelf
        var k2 = Math.min(1, an.t / .7), e = k2 * k2 * (3 - 2 * k2), tx = sx + (g.baked - 1) * (slot + 8) + slot / 2, ty = sy + slot / 2, sz = wr * 1.62 + (slot - 10 - wr * 1.62) * e;
        if (an.t < .7) pizza(pie, L.cx + (tx - L.cx) * e, L.cy + (ty - L.cy) * e - Math.sin(k2 * Math.PI) * R * .35, sz, 2, 1 - e);
        for (i = 0; i < 8; i++) { a = i / 8 * 6.283 + an.t * 2; var far = R * (.36 + an.t * .5); c.fillStyle = "rgba(255,214,90," + Math.max(0, 1 - an.t * 1.2) + ")"; c.beginPath(); c.arc(L.cx + Math.cos(a) * far, L.cy + Math.sin(a) * far, Math.max(3, R * .03), 0, 7); c.fill(); }
      }
    }
    if (again && !g.anim) { cancelAnimationFrame(idle); idle = requestAnimationFrame(paint); }   // its own frame: the check's animation must never be cancelled by a wiggle or a spin
  }

  /* ---------- one finger, or the arrow keys ---------- */
  var held = null, wide = 0;
  function drop() { if (held) { try { cv.releasePointerCapture(held.id); } catch (e) {} } held = null; }
  function turn(deg) { var a = mod(deg, 360); return a > 180 ? a - 360 : a; }
  function angle(e, L) { var b = cv.getBoundingClientRect(); return mod(Math.atan2(e.clientX - b.left - L.cx, -(e.clientY - b.top - L.cy)) * 180 / Math.PI, 360); }
  function pull(e) {
    var L = place(cv.clientWidth, cv.clientHeight), b = cv.getBoundingClientRect(), deg = angle(e, L), m = g.v % 60, snap = g.p.snap, far;
    if (Math.hypot(e.clientX - b.left - L.cx, e.clientY - b.top - L.cy) < L.R * .1) return;   // at the very middle there is no direction to read
    if (!held.long) return set(mod(Math.round((deg - m * .5) / 30), 12) * 60 + m, true);   // the short hand: whole hours, the minutes stay
    far = turn(deg - held.deg);
    if (held.put || Math.abs(far) > 150) {   // set down away from the hand, or a jump across the face: no way round can be read, so the hand is put there within the same hour
      held.put = false; held.deg = deg; held.at = Math.floor(g.v / 60) * 60 + Math.round(deg / 6 / snap) * snap % 60;
      return set(held.at);
    }
    held.at += far / 6; held.deg = deg;   // led round: every turn past 12 carries the hour along
    set(Math.round(held.at / snap) * snap);
  }
  cv.addEventListener("pointerdown", function (e) {
    if (held || e.button || !g || g.busy || g.won) return;
    var L = place(cv.clientWidth, cv.clientHeight), b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (Math.hypot(x - L.cx, y - L.cy) > L.R * 1.08 || Math.hypot(x - L.cx, y - L.cy) < L.R * .16) return;   // only the clock is for touching, and not its very middle
    var hk = knob(L, g.v, false), mk = knob(L, g.v, true), long = g.p.step > 1 && Math.hypot(x - mk[0], y - mk[1]) <= Math.hypot(x - hk[0], y - hk[1]);   // the nearer hand is taken
    var onKnob = long && Math.hypot(x - mk[0], y - mk[1]) <= Math.max(24, L.R * .16);   // taken by its knob, the long hand does not jump: a press alone changes nothing
    held = { id: e.pointerId, long: long, at: g.v, deg: angle(e, L), put: long && !onKnob }; g.keys = false;
    try { cv.setPointerCapture(e.pointerId); } catch (x2) {}
    pull(e);
  });
  cv.addEventListener("pointermove", function (e) { if (held && e.pointerId === held.id) pull(e); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { cv.addEventListener(n, function (e) { if (held && e.pointerId === held.id) held = null; }); });
  cv.addEventListener("keydown", function (e) {
    if (!g || e.ctrlKey || e.metaKey || e.altKey) return;
    var side = { ArrowRight: 1, ArrowLeft: -1 }[e.key], up = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (side || up) { e.preventDefault(); g.keys = true; set(g.v + (up ? up * 60 : side * g.p.snap), !!up || g.p.snap === 60); }
    else if (e.key === "Enter" && !go.disabled) { e.preventDefault(); g.keys = true; go.click(); }
  });
  box.addEventListener("input", function (e) {   // the two sliders a screen reader offers
    var s = e.target; if (!g || !s.dataset.ax) return;
    var v = parseInt(s.value, 10) || 0;
    if (s.dataset.ax === "h") set((v % 12) * 60 + g.v % 60, true); else set(Math.floor(g.v / 60) * 60 + Math.round(v / g.p.snap) * g.p.snap % 60);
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
  box.addEventListener("close", function () { if (box.open) return; cancelAnimationFrame(raf); cancelAnimationFrame(idle); g = null; held = null; });
  addEventListener("storage", function (e) { if (box.open && (e.key === null || e.newValue === null && (e.key === KEY || /^zizzan:(?:welcome:v1|age)$/.test(e.key)))) box.close(); });   // erased in another tab: this round is over. Another tab that is only playing leaves it alone.
  new ResizeObserver(function () { if (cv.clientWidth !== wide) { wide = cv.clientWidth; drop(); } paint(); }).observe(cv);
  new MutationObserver(function () { if (g && box.open && g.line) { var mood = say.className; tell(g.line); say.className = mood; draw(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  window.ZClock = {
    open: function (kinds) { if (box.open || !window.ZBridge) return; box.showModal(); start(Array.isArray(kinds) && kinds.length === N ? kinds : null); },   // the kinds come from the math map, or from the browser test
    kinds: function (step) { return window.ZClockRules.kinds(step); },
    right: function () { var s = load(), by = {}; if (s.pd && whole(s.pr)) by[s.pd] = whole(s.pr); if (s.d && s.r) by[s.d] = s.r; return by; },   // right at the first check, today and the day before: they earn care items like sums do (village/care.js)
    count: function (day) { var s = load(); return s.d === day ? s.n : s.pd === day && Number.isSafeInteger(s.pn) && s.pn > 0 ? s.pn : 0; },
    total: function () { return load().pizzas; },
    done: function () { return steps(load()); },
    spot: function (long, v) { var b = cv.getBoundingClientRect(), k = knob(place(cv.clientWidth, cv.clientHeight), v, long); return [b.left + k[0], b.top + k[1]]; },   // where a hand's knob is at that time (for the browser test)
    round: function () { return g; }   // read by the browser test
  };
})();
