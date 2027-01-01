/* 12-22 Build a bridge: the child's sum IS the bridge. Planks fill the slots, "Go!" rolls them out over the river,
   and the pup walks as far as the sum reaches. Too short shows the missing gap; too long shows what sticks out.
   Idea: Neon (wide) -> Astra and Fable (debate) -> this one. Puzzles come from rules.js (one solution each).
   The first "Go!" of a puzzle is the only one written to zizzan:log (g:"bridge"). Its own save holds the bridge count
   and up to 6 missed puzzles, which float back on another day.
   12-23 (Neon -> Astra and Fable): the first plank lands at once, so the gap that is left can be read; the second stays
   secret until "Go!". After a miss every swap shows live. The third river is the Big River: it has two or more right
   answers, and once the pup is over, a friend may ask for a bridge of different planks. That one is optional and unlogged.
   12-23 (Astra and Fable): every other time, with whole sums up to 20, the friend wants the same bridge with a piece moved
   from one plank to the other (8 + 5 = 10 + 3). The length never changes, only the joint. */
(function () {
  "use strict";
  // 12-23 Safari before 16 and WebView before 99 have a dialog but no roundRect. The bridge, the yard and the pizza shop all draw with it,
  // so the missing piece is added once here, as the same path made of arcs.
  [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D].forEach(function (C) {
    if (C && !C.prototype.roundRect) C.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.max(0, Math.min(typeof r === "number" ? r : 0, Math.abs(w) / 2, Math.abs(h) / 2));
      this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
    };
  });
  var R = window.ZBridgeRules, KEY = "zizzan:bridge:v1", LOG = "zizzan:log", N = 3;
  if (!R || !window.HTMLDialogElement) return;
  var ko = function () { return document.documentElement.lang === "ko"; };
  var t = function (en, kr, es) { return ko() ? kr : document.documentElement.lang === "es-419" ? es : en; };
  var read = function (k, unavailable) {
    for (var i = 0; i < 2; i++) try { return localStorage.getItem(k); } catch (e) {}
    return unavailable;
  };
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  var SIGN = { "+": "+", "-": "−", "x": "×", "/": "÷" }, OP = { "+": "add", "-": "sub", "x": "mul", "/": "div" };

  /* ---------- page ---------- */
  var box = document.createElement("dialog");
  box.id = "bridge"; box.setAttribute("aria-labelledby", "brTitle"); box.setAttribute("data-noko", "");
  box.innerHTML = '<header class="br-top"><button type="button" class="br-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '<h2 id="brTitle"></h2><span class="br-dots" role="img"></span></header>' +
    '<div class="br-view"><canvas aria-hidden="true"></canvas><p class="br-say" role="status" aria-live="polite"></p></div>' +
    '<div class="br-desk"><div class="br-rows"></div><div class="br-tray" role="group"></div>' +
    '<div class="br-act"><button type="button" class="br-undo"></button><button type="button" class="br-go"></button></div></div>' +
    '<section class="br-done" hidden><h3></h3><p></p><div><button type="button" class="br-more"></button><button type="button" class="br-home"></button></div></section>';
  document.body.appendChild(box);
  var q = function (s) { return box.querySelector(s); };
  var cv = q("canvas"), c = cv.getContext("2d"), say = q(".br-say"), rowsBox = q(".br-rows"), tray = q(".br-tray"), go = q(".br-go"), undo = q(".br-undo"), done = q(".br-done");

  /* ---------- pictures and sound ---------- */
  var pics = {};
  function pic(src) {
    if (!pics[src]) { pics[src] = new Image(); pics[src].onload = paint; pics[src].src = src; }
    return pics[src].complete && pics[src].naturalWidth ? pics[src] : null;
  }
  var FILES = ["olive", "dough", "roni", "cheddar"], GROWN = [["olive_sit", "olive_sneak"], ["dough_wag", "dough_wag"], ["roni_nip", "roni_run"], ["cheddar_sit", "cheddar_ball"]];
  var LEFT = /(olive_baby|dough_baby|dough_junior)_run/;   // these three pictures run to the left
  function pup(friend) {
    var M = window.ZMyPup, id = 3, st = 0, name = "";
    if (friend !== undefined) id = friend; else try { if (M && M.has()) { id = M.current(); var p = M.progress(id); st = Math.max(0, Math.min(2, p.stage | 0)); name = p.name || ""; } } catch (e) {}
    var kid = "village/mypup/" + FILES[id] + "_" + ["baby", "junior", "grown"][st];
    ["_hm", "_happy"].forEach(function (f) { new Image().src = kid + f + ".webp"; });   // the puzzled and the laughing face are there when an answer needs them
    return { id: id, name: name || (ko() ? ["올리브", "도우", "로니", "체다"] : ["Olive", "Dough", "Roni", "Cheddar"])[id], big: [.95, 1.25, .75, .8][id],   // Dough stays clearly the biggest, Roni the smallest
     
      sit: st < 2 ? kid + ".webp" : "village/" + GROWN[id][0] + ".webp",
      run: st < 2 ? kid + "_run.webp" : "village/" + GROWN[id][1] + ".webp",
      happy: kid + "_happy.webp", hm: kid + "_hm.webp" };
  }
  var clips = {};
  function sound(file, vol, rate) {
    // No preference uses the default. An unreadable preference stays quiet.
    if (read("zizzan:sound", "0") === "0") return;
    try {
      var a = (clips[file] = clips[file] || new Audio(file)).cloneNode();
      a.volume = vol || .6; a.playbackRate = rate || 1; a.play().catch(function () {});
    } catch (e) {}
  }

  /* ---------- save ---------- */
  // A missing or damaged value can start over. An unavailable value must never be overwritten.
  function saved(key) {
    var raw = read(key), s;
    if (raw === undefined) return null;
    try { s = JSON.parse(raw); } catch (e) {}
    return s && typeof s === "object" && !Array.isArray(s) ? s : {};
  }
  function load() {
    var s = saved(KEY);
    if (!s) return null;
    s.n = Number.isSafeInteger(s.n) && s.n > 0 ? s.n : 0;
    s.miss = Array.isArray(s.miss) ? s.miss.filter(function (m) {
      try { return m && typeof m.d === "string" && m.p.pieces.length < 7 && R.sound(m.p); } catch (e) { return false; }
    }).slice(-6) : [];
    return s;
  }
  function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function log(row) {
    try {
      var raw = localStorage.getItem(LOG), L = JSON.parse(raw === null ? "[]" : raw);
      if (!Array.isArray(L)) return false;   // never replace a history that cannot be read
      L.push(row);
      var v = JSON.stringify(L.slice(-800));
      localStorage.setItem(LOG, v);
      return localStorage.getItem(LOG) === v;
    } catch (e) { return false; }
  }
  function level() {
    var n = Number(read("zizzan:level"));
    if (Number.isInteger(n) && n >= 1 && n <= 27) return n;
    var a = parseInt(read("zizzan:age"), 10), b = window.ZPlacement && window.ZPlacement.band && window.ZPlacement.band(a);
    return b && b.start || 2;
  }

  function allowed() { return (read("zizzan:ops") || "").split(",").filter(function (k) { return /^(add|sub|mul|div)$/.test(k); }); }

  /* ---------- one round of three bridges ---------- */
  var g = null, raf = 0, turn = 0;
  function text(row, x) {   // "8 + 6 = 14"; x = what stands in the two places
    var second = row.times ? x[1] + " × " + row.times : x[1];
    return x[0] + " " + SIGN[row.op] + " " + second + (row.add ? " + " + row.add : "") + " = " + row.t.s;
  }
  function changedPup() { return window.ZMyPup && g.owner !== window.ZMyPup.current(); }
  function start() {
    box.returnValue = "";
    var only = allowed(), s = load() || { n: 0, miss: [] }, old = s.miss.find(function (m) { return m.d !== today() && (!only.length || only.indexOf(OP[m.p.rows[0].op]) >= 0); });
    g = { i: 0, way: null, mode: "", lv: level(), old: old ? old.p : null, first: 0, marks: [], pup: pup(), owner: window.ZMyPup?.current(), s: s };
    done.hidden = true; q(".br-desk").hidden = false;
    next();
  }
  function next() {
    var p = g.i === 0 ? g.old || R.makeFor(Math.max(1, g.lv - 1), allowed()) : R.makeFor(g.lv, allowed(), undefined, g.i === N - 1);
    g.back = g.i === 0 && !!g.old;
    g.p = p; g.big = !!p.big; g.live = false; g.order = []; g.tries = 0; g.busy = false; g.help = false; g.river = 0;
    g.put = p.rows.map(function (r) { return r.fix ? [r.fix, null] : [null, null]; });
    g.at = null; g.anim = null; g.x = 0; g.shown = null;
    draw();
    tell(g.back ? t("This bridge floated back. Fix it!", "떠내려간 다리가 돌아왔어요. 다시 놓아 봐요!", "¡Volvió el puente! Vamos a repararlo.") :
      g.big ? p.rows.length > 1 ? t("Big rivers! Save some planks for the second one.", "큰 강이 두 개! 다음 강에 쓸 널빤지도 남겨 둬요.", "¡Dos ríos grandes! Guarda tablas para el segundo.") :
        t("Big River! There is more than one way.", "큰 강이에요! 방법이 여러 가지예요.", "¡Un gran río! Hay varias formas de cruzar.") :
      p.rows.length > 1 ? t("Two rivers, one box of planks. Plan ahead!", "강은 두 개, 널빤지는 한 상자! 먼저 계획해요.", "Dos ríos y una caja de tablas. ¿Cómo las repartirás?") :
      g.i === 0 && !g.s.n ? t("Pick a plank to fill the gap!", "빈자리에 맞는 널빤지를 골라요!", "Elige una tabla para llenar el espacio.") :
      t("Make the bridge exactly " + p.rows[0].t.s + " long!", "딱 " + p.rows[0].t.s + "만큼 긴 다리를 놓아요!", "El puente debe medir justo " + p.rows[0].t.s + "."));
    paint();
    tray.querySelector("button").focus({ preventScroll: true });
  }
  function tell(s, tone) { say.textContent = s; say.className = "br-say" + (tone ? " " + tone : ""); }
  function face(x) {   // stacked fractions read better than 3/8 for a child
    var m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(x.s);
    return m ? '<span class="br-f" role="img" aria-label="' + x.s + '">' + (m[1] ? "<b>" + m[1] + "</b>" : "") + "<i><u>" + m[2] + "</u><u>" + m[3] + "</u></i></span>" : "<b>" + x.s + "</b>";
  }
  function slots() { var a = []; g.put.forEach(function (r, i) { r.forEach(function (v, j) { if (!(g.p.rows[i].fix && j === 0)) a.push([i, j]); }); }); return a; }
  function where(x) { return slots().find(function (s) { return g.put[s[0]][s[1]] === x; }); }
  function free() {
    if (g.at && !g.put[g.at[0]][g.at[1]]) return g.at;
    return slots().find(function (s) { return !g.put[s[0]][s[1]]; });
  }
  function draw() {
    var p = g.p, long = p.lv <= 3 || g.help, most = Math.max.apply(null, p.pieces.map(function (x) { return x.v; }));
    q("#brTitle").textContent = t("Build a bridge", "다리 놓기", "Arma el puente");
    q(".br-x").setAttribute("aria-label", t("Back", "뒤로", "Volver"));
    var dots = q(".br-dots"); dots.innerHTML = "";
    for (var i = 0; i < N; i++) { var d = document.createElement("i"); d.className = i < g.i ? "on" : i === g.i ? "now" : ""; dots.appendChild(d); }
    dots.setAttribute("aria-label", t("Bridge " + Math.min(N, g.i + 1) + " of " + N, N + "개 중 " + Math.min(N, g.i + 1) + "번째 다리", "Puente " + Math.min(N, g.i + 1) + " de " + N));
    q(".br-act").hidden = false;
    if (g.join) return drawMove();
    rowsBox.innerHTML = "";
    p.rows.forEach(function (r, i) {
      var line = document.createElement("div"); line.className = "br-row" + (p.rows.length > 1 && i === g.river ? " here" : "");
      if (p.rows.length > 1) {
        line.setAttribute("role", "group");
        line.setAttribute("aria-label", t("River " + (i + 1), (i + 1) + "번째 강", "Río " + (i + 1)));
      }
      function put(j) {
        var x = g.put[i][j], b;
        if (r.fix && j === 0) { b = document.createElement("span"); b.className = "br-slot fix"; b.innerHTML = face(x); line.appendChild(b); return; }
        var picked = !!(g.at && g.at[0] === i && g.at[1] === j);
        b = document.createElement("button"); b.type = "button"; b.className = "br-slot" + (x ? " full" : "") + (picked ? " pick" : "");
        b.dataset.slot = i + "," + j; b.disabled = g.busy;
        b.innerHTML = x ? face(x) : "<b>?</b>";
        var label = x ? t("Take back " + x.s, x.s + " 빼기", "Quitar la tabla " + x.s) : t("Empty place " + (j + 1), "빈자리 " + (j + 1), "Espacio vacío " + (j + 1));
        if (p.rows.length > 1) label += t(", river " + (i + 1), ", " + (i + 1) + "번째 강", ", río " + (i + 1));
        b.setAttribute("aria-label", label);
        if (!x) b.setAttribute("aria-pressed", String(picked));
        line.appendChild(b);
      }
      function mark(s, cls) { var e = document.createElement("span"); e.className = cls || "br-op"; e.innerHTML = s; line.appendChild(e); }
      put(0); mark(SIGN[r.op]); put(1);
      if (r.times) mark("× " + r.times);
      if (r.add) mark("+ " + r.add);
      // A wrong sum must never read as a true one: 3 x 9 = 12 becomes a question until Go!, then "is not".
      var full = g.put[i][0] && g.put[i][1], known = full && g.shown && g.shown[i] !== undefined;
      if (!full) mark("="); else if (!known) mark("=<sup>?</sup>", "br-op ask"); else mark(g.shown[i] ? "=" : "≠", "br-op " + (g.shown[i] ? "yes" : "no"));
      mark(face(r.t), "br-goal");
      rowsBox.appendChild(line);
    });
    tray.innerHTML = ""; tray.className = "br-tray n" + p.pieces.length;
    tray.setAttribute("aria-label", t("Planks", "널빤지", "Tablas"));
    p.pieces.forEach(function (x, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "br-piece" + (long ? " long" : "");
      b.dataset.piece = i; b.disabled = g.busy || !!where(x) || spent(x);
      if (!b.disabled) b.setAttribute("aria-keyshortcuts", String(i + 1));
      b.innerHTML = face(x) + (long ? '<em style="width:' + Math.max(6, x.v / most * 100).toFixed(1) + '%"></em>' : "");
      b.setAttribute("aria-label", t("Plank " + x.s, "널빤지 " + x.s, "Tabla " + x.s));
      tray.appendChild(b);
    });
    undo.textContent = t("Undo", "되돌리기", "Deshacer"); undo.disabled = g.busy || !slots().some(function (s) { return g.put[s[0]][s[1]]; });
    go.textContent = t("Go!", "건너!", "¡Cruza!"); go.disabled = g.busy || !!slots().some(function (s) { return !g.put[s[0]][s[1]]; });
  }
  function put(x, slot) {
    if (g.busy || !x || where(x) || spent(x)) return;
    slot = slot || free(); if (!slot) return;
    g.put[slot[0]][slot[1]] = x; g.at = null; g.order = (g.order || []).filter(function (o) { return o !== x; }).concat([x]);
    g.shown = null; settle(slot, true);
    sound("time-defenders/sfx/build1.mp3", .5, 1.1);
    draw(); paint();
    var left = free(); (go.disabled ? left && tray.querySelector("button:enabled") : go).focus({ preventScroll: true });
  }
  function take(slot) {
    if (g.busy) return;
    var x = g.put[slot[0]][slot[1]];
    if (!x) {
      g.at = slot;
      if (slot[0] !== g.river) settle(slot, false);
      draw(); paint();
      box.querySelector('[data-slot="' + slot + '"]').focus({ preventScroll: true });
      return;
    }
    g.put[slot[0]][slot[1]] = null; g.at = slot; g.shown = null; g.order = g.order.filter(function (o) { return o !== x; }); settle(slot, false);
    sound("village/ui_tap.mp3", .5); draw(); paint();
    var b = tray.querySelector('[data-piece="' + g.p.pieces.indexOf(x) + '"]'); if (b) b.focus({ preventScroll: true });
  }

  /* What lies on the water while the child is choosing. */
  function settle(slot, fresh) {
    g.river = slot[0]; g.fresh = slot[1];
    g.anim = { kind: fresh ? "live" : "set", t: fresh ? 0 : 1 };
    g.after = function () { g.anim = { kind: "set", t: 1 }; };
    var r = g.p.rows[g.river], A = g.put[g.river][0], B = g.put[g.river][1];
    if (!g.live) {
      if (g.tries === 0 && !g.friend) tell(!!A !== !!B ? hint(r, A || B, !!A) : "");
    }
    else if (!A || !B) tell(t("Swap one plank and watch.", "한 장만 바꿔 봐요. 바로 보여요.", "Cambia una tabla y mira qué pasa."));
    else {
      var v = R.span(r, A.v, B.v), rest = slots().some(function (s) { return !g.put[s[0]][s[1]]; });
      tell(R.near(v, r.t.v) ? rest ? t("This one reaches! Now the other river.", "여기는 닿았어요! 다른 강도 놓아요.", "¡Ya llegaste! Ahora el otro río.") : t("It reaches the bank!", "건너편에 닿았어요!", "¡Llega a la otra orilla!") :
        odd(r, A, B, v) || gapText(r.t.v - v, true));
    }
    if (fresh) loop();
  }
  // Taking more than there is, and a cut that leaves a piece over, have no plain whole answer at these steps.
  function odd(r, A, B, v) {
    var part = r.op === "/" ? Math.round(A.v % B.v) : 0;
    return r.op === "-" && v < 0 ? t("You can't cut " + B.s + " off " + A.s + ". Start with the longer plank.", A.s + "에서 " + B.s + "만큼 자를 수 없어요. 긴 것부터 놓아요.",
      "No puedes quitar " + B.s + " de " + A.s + ". Pon la tabla más larga primero.") :
      part ? A.s + " ÷ " + B.s + " = " + Math.floor(A.v / B.v) + t(" remainder " + part + ". It does not cut evenly.", ", 나머지 " + part + ". 똑같이 나누어지지 않아요.",
        ", con residuo " + part + ". No es una división exacta.") : "";
  }
  function hint(r, x, first) {   // reads the picture aloud, never the answer
    if (r.op === "+" && !r.times) {
      // Every plank has positive length and both slots must be filled.
      if (R.near(x.v, r.t.v)) return t("It reaches by itself! Try two shorter planks.", "한 장으로 닿았어요! 더 짧은 두 장을 골라 봐요.", "¡Ya llegó! Prueba con dos tablas más cortas.");
      if (x.v > r.t.v) return t("Too long! Try a shorter plank.", "너무 길어요! 더 짧은 걸 골라 봐요.", "¡Es muy larga! Prueba con una más corta.");
      return t("One plank is down. How much is left?", "한 장 놓았어요. 얼마나 남았을까요?", "Ya pusiste una tabla. ¿Cuánto falta?");
    }
    if (r.op === "-" && first && x.v > r.t.v) return t("Too long! How much should come off?", "너무 길어요! 얼마나 잘라 낼까요?", "¡Es muy larga! ¿Cuánto hay que quitar?");
    if (r.op === "/" && first) return t("How many equal parts?", "똑같이 몇으로 나눌까요?", "¿En cuántas partes iguales?");
    if (r.op === "x" && !r.add && x.v >= 2 && x.v % 1 === 0) return t("How many " + x.s + "s make " + r.t.s + "?", x.s + "씩 몇 번이면 " + r.t.s + "일까요?", "¿Cuántos grupos de " + x.s + " forman " + r.t.s + "?");
    return t("One plank is down. What goes with it?", "한 장 놓았어요. 짝은 무엇일까요?", "Ya pusiste una tabla. ¿Cuál va con ella?");
  }
  function wayOf(put) {   // 3 + 5 and 5 + 3 are the same bridge
    return put.map(function (x, i) { var k = [x[0].s, x[1].s], w = g.p.rows[i]; return (/[+x]/.test(w.op) && !w.times ? k.sort() : k).join("|"); });
  }
  // The friend's planks: those in the first bridge are used up, if the rest of the box can still do it.
  function spent(x) { return !!g.used && g.used.indexOf(x) >= 0; }

  /* ---------- Go! ---------- */
  function cross() {
    if (changedPup()) return box.close("profile");
    if (g.busy || go.disabled) return;
    if (g.friend && wayOf(g.put).join() === wayOf(g.way).join()) { tell(t("That is the same bridge. Try different planks!", "아까와 같은 다리예요. 다른 널빤지로 놓아 봐요!", "Es el mismo puente. ¡Prueba con otras tablas!")); return; }
    var round = g, fits = g.p.rows.map(function (r, i) { return R.near(R.span(r, g.put[i][0].v, g.put[i][1].v), r.t.v); }), ok = fits.every(Boolean);
    g.busy = true; g.tries++;
    if (!g.friend && (g.tries === 1 || ok)) record(ok);
    draw(); tell("");
    g.river = 0; g.fits = fits; g.shown = [];
    function lay() { if (g.live) { g.anim = { kind: "lay", t: 1 }; g.after(); return loop(); } g.anim = { kind: "lay", t: 0 }; sound("time-defenders/sfx/build1.mp3", .7, .8); loop(); }
    g.after = function () {
      if (round !== g || !box.open) return;
      var k = g.anim.kind, fit = fits[g.river];
      if (k === "lay") { g.anim = { kind: fit ? "run" : "stop", t: 0 }; if (fit && window.PupSounds) PupSounds.bark(g.pup.id, { volume: .5 }); if (!fit) sound("time-defenders/sfx/no1.mp3", .45); return; }
      if (k === "stop") return miss();
      if (k === "run") { g.shown[g.river] = true; draw(); }
      if (k === "run" && g.river + 1 < g.p.rows.length) { g.anim = { kind: "walk", t: 0 }; return; }
      if (k === "walk") { g.river++; draw(); lay(); return; }
      if (k === "run") { g.anim = { kind: "win", t: 0 }; win(); return; }
      if (k === "win") { if (g.big) return g.friend ? finish() : offer(); g.anim = null; g.i++; next(); }
    };
    lay();
  }
  // Closing the dialog cancels the animation, so credit a solved bridge when Go! accepts it.
  function record(ok) {
    var current = load(), s = current || g.s, good = g.tries === 1;
    if (good) g.logged = first(ok, s);
    if (ok) s.n++;
    var savedNow = !!current && store(s);
    if (!savedNow || !g.logged) window.ZActivityProgress?.warn(box);
    g.s = s;
    if (!ok) return;
    mark("bridge");
    try { if (window.ZBook) ZBook.answer(good); } catch (e) {}
    var growthSaved = true;
    try { if (window.ZMyPup) growthSaved = ZMyPup.solved(good, g.owner) !== false; } catch (e) { growthSaved = false; }
    if (!growthSaved) window.ZActivityProgress?.warn(box);
    document.dispatchEvent(new CustomEvent("bridgebuilt", { detail: { first: good, saved: savedNow && g.logged && growthSaved } }));
  }
  function first(ok, s) {
    var r = g.p.rows, asked = r.map(function (x) { return text(x, [x.fix ? x.fix.s : "?", "?"]); }).join(", ");
    var logged = log({ d: today(), g: "bridge", q: asked.slice(0, 40), k: OP[r[0].op], ok: ok ? 1 : 0, l: g.p.lv });
    g.marks.push(ok); if (ok) g.first++;
    if (g.back) { var k = JSON.stringify(g.p); s.miss = s.miss.filter(function (m) { return JSON.stringify(m.p) !== k; }); }
    if (!ok && !g.big) s.miss = s.miss.concat([{ d: today(), p: g.p }]).slice(-6);
    return logged;
  }
  function amount(v) {   // a difference as the child would write it
    v = Math.abs(v); var unit = g.p.rows[g.river].t.s;
    if (/%/.test(unit)) return Math.round(v * 100) + "%";
    if (/\//.test(unit) || g.p.lv === 24 || g.p.lv === 19 || g.p.rows[g.river].op === "/") for (var d = 1; d <= 99; d++) if (R.near(v * d, Math.round(v * d))) { var n = Math.round(v * d), w = Math.floor(n / d); return (w ? w + (n % d ? " " : "") : "") + (n % d ? n % d + "/" + d : ""); }
    return String(+v.toFixed(2));
  }
  function gapEs(n, short) { return (short ? "Falta" : "Sobra") + (/^1(?:\/|$)/.test(n) ? " " : "n ") + n; }
  function gapText(gap, live) {
    var n = amount(gap), es = gapEs(n, gap > 0);
    if (live) return gap > 0 ? t(n + " more to go!", n + "만큼 더 필요해요!", "¡" + es + "!") : t(n + " too long!", n + "만큼 길어요!", "¡" + es + "!");
    return gap > 0 ? t("Too short by " + n + ".", n + " 모자라요!", es + ".") : t("Too long by " + n + ".", n + " 넘쳐요!", es + ".");
  }
  function miss() {
    var r = g.p.rows[g.river], A = g.put[g.river][0], B = g.put[g.river][1], v = R.span(r, A.v, B.v), gap = r.t.v - v, sum = text({ op: r.op, times: r.times, add: r.add, t: { s: amount(v) } }, [g.put[g.river][0].s, g.put[g.river][1].s]) + ". ";
    g.shown[g.river] = false;
    g.anim = { kind: "held", t: 1 }; g.busy = false; g.live = true;
    if (g.tries >= 2) g.help = true;
    draw();
    tell((odd(r, A, B, v) || sum + gapText(gap, false)) + " " +
      (cv.clientHeight < 245 || cv.clientHeight < 340 && cv.clientHeight > cv.clientWidth * .8 ? "" : g.help ? t("Look how long each plank is.", "널빤지 길이를 보고 골라요.", "Fíjate en el largo de cada tabla.") :
        r.op === "x" || r.op === "/" || r.times ? t("Change one number and watch.", "숫자 하나만 바꿔 봐요.", "Cambia un número y mira qué pasa.") :
        t("Swap one plank and watch.", "한 장만 바꿔 봐요.", "Cambia una tabla y mira qué pasa.")), "no");
    paint(); (rowsBox.querySelector('button.full[data-slot^="' + g.river + ',"]') || go).focus({ preventScroll: true });
  }
  function win() {
    if (g.friend) {   // both bridges in one line: 3 + 5 = 2 + 6
      var one = wayOf(g.way), two = wayOf(g.put), side = function (r, x) { return text(r, [x[0].s, x[1].s]).split(" = ")[0]; };
      sound("time-defenders/sfx/win1.mp3", .5);
      return tell(g.p.rows.map(function (r, i) { return one[i] === two[i] ? "" : side(r, g.way[i]) + " = " + side(r, g.put[i]); }).filter(Boolean).join("   "), "yes");
    }
    sound("time-defenders/sfx/win1.mp3", .5);
    tell(g.p.rows.map(function (r, i) { return text(r, [g.put[i][0].s, g.put[i][1].s]); }).join("   ") + (g.tries === 1 ? t("  First try!", "  한 번에 성공!", "  ¡A la primera!") : ""), "yes");
  }
  function panel(title, line, second, main, mode) {
    g.mode = mode; q(".br-desk").hidden = true; done.hidden = false;
    done.querySelector("h3").textContent = title; done.querySelector("p").textContent = line;
    q(".br-more").textContent = second; q(".br-home").textContent = main;
    q(".br-dots").lastChild.className = "on";
    q(".br-home").focus({ preventScroll: true });
  }
  function offer() {
    g.pal = pup((g.pup.id + 1) % 4); g.plan = Math.floor(g.s.n / N) % 2 && g.p.rows.length === 1 ? R.move(g.p.rows[0], g.put[0][0].v, g.put[0][1].v) : null; g.anim = { kind: "ask", t: 1 }; g.river = 0; paint(); tell("");
    if (window.PupSounds) PupSounds.bark(g.pal.id, { volume: .5 });
    panel(t(g.pal.name + " wants to cross too!", g.pal.name + "도 건너고 싶대요!", "¡" + g.pal.name + " también quiere cruzar!"),
      g.plan ? t("But " + g.pal.name + " wants a plank of " + g.plan.goal + ". Can you move a piece?", g.plan.goal + "짜리 널빤지가 좋대요. 옮겨 볼까요?", "Necesita una tabla de " + g.plan.goal + ". ¿Puedes mover una pieza?") :
        t("Can you build it with different planks?", "다른 널빤지로도 놓을 수 있을까요?", "¿Puedes armarlo con otras tablas?"),
      t("Next time", "다음에 해요", "Después"), t("Build it", "놓아 줄게요", "¡Vamos!"), "offer");
  }
  /* ---------- a piece moves, the length stays ---------- */
  function shift() {
    g.mode = ""; g.friend = true; g.join = g.plan; g.cut = 0; g.gone = []; g.way = g.put.map(function (r) { return r.slice(); });
    g.busy = g.live = g.help = false; g.shown = g.at = null; g.river = 0; g.tries = 0; g.anim = { kind: "set", t: 1 };
    done.hidden = true; q(".br-desk").hidden = false;
    draw(); tell(ask()); paint();
    tray.querySelector("button:enabled").focus({ preventScroll: true });
  }
  function ask() { return t("How many should move to make a plank of " + g.join.goal + "?", "몇을 옮기면 " + g.join.goal + "짜리 널빤지가 될까요?", "¿Cuántas piezas mueves para formar una tabla de " + g.join.goal + "?"); }
  function moved(n) {   // the two planks after n has moved
    var a = g.way[0][0].v, b = g.way[0][1].v; return g.join.from ? [a + n, b - n] : [a - n, b + n];
  }
  function give(n) {
    if (g.busy || !g.join || g.join.done || g.gone.indexOf(n) >= 0) return;
    var round = g, J = g.join, two = moved(n), got = two[J.at], ok = got === J.goal;
    g.busy = true; g.cut = n; draw(); tell("");
    sound("time-defenders/sfx/build1.mp3", .6, .9);
    g.anim = { kind: "slide", t: 0 };
    g.after = function () {
      if (round !== g || !box.open) return;
      g.busy = false;
      if (!ok) {
        g.anim = { kind: "set", t: 1 }; g.gone.push(n); g.help = true; draw();
        tell(two.join(" + ") + " = " + g.p.rows[0].t.s + ". " + (got < J.goal ?
          t("Still " + (J.goal - got) + " short of " + J.goal + ".", J.goal + "까지 " + (J.goal - got) + " 모자라요.", gapEs(J.goal - got, true) + " para llegar a " + J.goal + ".") :
          t("That is " + (got - J.goal) + " more than " + J.goal + ".", J.goal + "보다 " + (got - J.goal) + " 많아요.", gapEs(got - J.goal, false) + ". La meta es " + J.goal + ".")));
        paint(); return tray.querySelector("button:enabled").focus({ preventScroll: true });
      }
      J.done = true; g.live = true; g.put = [two.map(function (v) { return { v: v, s: String(v) }; })]; draw(); cross();
    };
    loop();
  }
  function drawMove() {
    var J = g.join, a = g.way[0], two = J.done ? moved(J.need) : [0, 1].map(function (i) { return i === J.at ? J.goal : "?"; }), h = "";
    var plank = function (s, cls) { return '<span class="br-slot ' + cls + '"><b>' + s + "</b></span>"; };
    h = plank(a[0].s, "fix") + '<span class="br-op">+</span>' + plank(a[1].s, "fix") + '<span class="br-op">=</span>' + plank(two[0], two[0] === "?" ? "" : "full") + '<span class="br-op">+</span>' + plank(two[1], two[1] === "?" ? "" : "full");
    rowsBox.innerHTML = '<div class="br-row move">' + h + "</div>";
    tray.innerHTML = ""; tray.className = "br-tray"; tray.setAttribute("aria-label", t("Pieces to move", "옮길 조각", "Piezas para mover"));
    J.picks.forEach(function (n, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "br-piece"; b.dataset.move = n; b.innerHTML = "<b>" + n + "</b>";
      b.disabled = g.busy || J.done || g.gone.indexOf(n) >= 0;
      if (!b.disabled) b.setAttribute("aria-keyshortcuts", String(i + 1));
      b.setAttribute("aria-label", t("Move " + n, n + " 옮기기", "Mover " + n)); tray.appendChild(b);
    });
    undo.disabled = true; go.disabled = g.busy || !J.done; q(".br-act").hidden = true;
  }
  function another() {
    if (g.plan) return shift();
    var p = g.p;
    g.mode = ""; g.friend = true; g.way = g.put; g.put = p.rows.map(function () { return [null, null]; });
    var mine = [].concat.apply([], g.way), left = p.pieces.filter(function (x) { return mine.indexOf(x) < 0; });
    g.used = left.length > 1 && R.solutions({ rows: p.rows, pieces: left }).length ? mine : null;
    g.busy = g.live = g.help = false; g.shown = g.at = null; g.order = []; g.river = 0; g.tries = 0; g.anim = { kind: "set", t: 1 };
    done.hidden = true; q(".br-desk").hidden = false;
    draw(); tell(g.used ? t("Those planks are used. Find another way!", "그 널빤지는 이미 썼어요. 다른 방법으로 놓아요!", "Ya usaste esas tablas. ¡Prueba con otras!") :
      t("Find another way across!", "건너는 다른 방법을 찾아요!", "¡Busca otra forma de cruzar!")); paint();
    tray.querySelector("button:enabled").focus({ preventScroll: true });
  }
  function finish() {
    panel(g.friend ? t("Same length, different planks!", "길이는 같은데 널빤지가 달라요!", "¡Otras tablas y el mismo largo!") : t("3 bridges built!", "다리 3개 완성!", "¡3 puentes listos!"),
      t(g.s.n + " bridges so far", "지금까지 놓은 다리 " + g.s.n + "개", "Llevas " + g.s.n + (g.s.n === 1 ? " puente." : " puentes.")),
      t("3 more bridges", "다리 3개 더", "3 puentes más"), t("Home", "집으로", "Inicio"), "done");
    if (!g.friend) tell(t(g.pup.name + " loves your bridges!", g.pup.name + ", 다리 위를 신나게 달려요!", "¡A " + g.pup.name + " le encantan tus puentes!"), "yes");
    g.busy = true; g.anim = { kind: "party", t: 0 }; g.after = function () { g.anim = { kind: "party", t: 0 }; }; loop();
  }

  /* ---------- the river ---------- */
  var LONG = { live: .24, slide: 1.1, lay: 1.15, run: 1.15, stop: .9, walk: .8, win: 1.5, party: 2.4 };
  function motionChanged() {
    if (!g || !box.open) return;
    if (g.anim?.kind === "party") loop(); else paint();
  }
  if (calm.addEventListener) calm.addEventListener("change", motionChanged);
  else calm.addListener?.(motionChanged);
  function loop() {
    cancelAnimationFrame(raf); var last = 0, mine = ++turn, drawn;
    if (calm.matches && g.anim?.kind === "party") return paint();
    raf = requestAnimationFrame(function tick(now) {
      if (!g || !box.open || mine !== turn) return;
      var dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
      if (g.anim && LONG[g.anim.kind]) {
        g.anim.t += dt / (calm.matches && g.anim.kind !== "win" && g.anim.kind !== "party" ? .15 : LONG[g.anim.kind]);
        if (g.anim.t >= 1) { g.anim.t = 1; paint(); g.after(); if (mine !== turn) return; }
      }
      if (!calm.matches || drawn !== g.anim) { paint(); drawn = g.anim; }
      if (g && g.anim && LONG[g.anim.kind]) raf = requestAnimationFrame(tick);
    });
  }
  var ease = function (x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
  function wood(x, y, w, h, s, tint) {   // rope ends keep their shape, the middle stretches
    if (w <= 1) return;
    var im = pic("bridge/plank.webp");
    if (!im) { c.fillStyle = "#c98a45"; c.fillRect(x, y, w, h); }
    else {
      var iw = im.naturalWidth, ih = im.naturalHeight, e = iw * .2, k = Math.min(h / ih, w / 2 / e), a = e * k;
      c.drawImage(im, 0, 0, e, ih, x, y, a, h); c.drawImage(im, iw - e, 0, e, ih, x + w - a, y, a, h);
      if (w > 2 * a) c.drawImage(im, e, 0, iw - 2 * e, ih, x + a - .5, y, w - 2 * a + 1, h);
    }
    if (tint) { c.fillStyle = tint; c.beginPath(); c.roundRect(x + 1, y + h * .1, w - 2, h * .8, 5); c.fill(); }
    if (s) tag(s, x + w / 2, y + h / 2 + 1, Math.min(h * .62, Math.max(11, w / Math.max(1.4, s.length * .62))), "#fff8e2", "#5a2f0c");
  }
  function tag(s, x, y, size, fill, line) {
    c.font = '700 ' + size + 'px Fredoka,Pretendard,system-ui,sans-serif'; c.textAlign = "center"; c.textBaseline = "middle";
    c.lineJoin = "round"; c.lineWidth = Math.max(3, size * .24); c.strokeStyle = line; c.strokeText(s, x, y); c.fillStyle = fill; c.fillText(s, x, y);
  }
  function paint() {
    if (!g || !g.p || !box.open) return;
    var W = cv.clientWidth, H = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1);
    if (!W || !H) return;
    if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    c.setTransform(D, 0, 0, D, 0, 0);
    var wide = W / H > 1.15, A = wide ? { src: "bridge/river_wide.webp", r: 1866 / 800, l: .299, e: .698, y: .558 } : { src: "bridge/river_tall.webp", r: .8, l: .307, e: .69, y: .527 };
    var Z = Math.max(1, Math.min(1.9, Math.min(W, H) / 400));   // tablets get bigger marks
    var iw = Math.max(.58 * W / (A.e - A.l), W), ih = iw / A.r;
    if (ih < H * 1.02) { ih = H * 1.02; iw = ih * A.r; }
    var deck = Math.min(A.y * ih, Math.max(H * .66, H - (1 - A.y) * ih)), top = deck - A.y * ih, mid = (A.l + A.e) / 2 * iw;
    var L = W / 2 - mid + A.l * iw, E = W / 2 - mid + A.e * iw, gap = E - L;
    var an = g.anim, k = an ? an.kind : "", u = an ? an.t : 0, row = g.p.rows[g.river];
    // Keep the feedback clock and scoring. With reduced motion show each result without moving the scene.
    if (calm.matches) {
      u = k === "party" ? 0 : 1;
      if (k === "run" || k === "walk") k = "win";
      else if (k === "stop") k = "held";
      else if (k === "slide") k = "set";
    }
    var pan = k === "walk" ? ease(u) : 0;
    c.fillStyle = "#7cc6df"; c.fillRect(0, 0, W, H);
    var im = pic(A.src), P0 = g.pup;
    var signY = Math.max(27 * Z, deck - Math.min((P0.big > 1 ? 215 : 180) * Z, H * .47));
    function scene(dx, r, live) {
      c.save(); c.translate(dx, 0);
      if (im) c.drawImage(im, W / 2 - mid, top, iw, ih);
      river(r, live); c.restore();
    }
    scene(-pan * W, g.river, true);
    if (pan) scene(W - pan * W, g.river + 1, false);

    function river(ri, live) {
      var r = g.p.rows[ri], h = Math.max(22, Math.min(34 * Z, H * .085)), put = g.put[ri], y = deck - h * .3;
      var unit = gap / r.t.v, a = put[0], b = put[1], v = a && b ? Math.max(0, R.span(r, a.v, b.v)) : 0;   // a plank is never shorter than nothing
      var shown = live && (k === "lay" || k === "run" || k === "stop" || k === "held" || k === "win" || k === "walk" || k === "party" || k === "ask"), both = k === "live" || k === "set";
      sign(r);
      if (g.p.lv <= 6 && r.t.v <= 20) { c.fillStyle = "#fff9dc"; for (var i = 0; i <= r.t.v; i++) { c.beginPath(); c.roundRect(L + i * unit - 1.5, deck + h * .95, 3, i % 5 ? 6 : 11, 1.5); c.fill(); } }
      if (g.friend && k !== "party") before(r, g.way[ri], unit, h);
      if (g.join && !g.join.done) joint(unit, h, y);
      else if (shown || live && both && g.live && a && b) planks(r, a.v, b.v, v, unit, h, y, k === "lay" ? u : 1);
      else if (a || b) { var one = a && b ? g.order.find(function (x) { return x === a || x === b; }) : a || b; if (r.fix) one = a; lone(r, one === a, one, unit, h, y); }
      if (g.pal) dog(live, v, unit, r, g.friend ? g.pup : g.pal, true);
      dog(live, v, unit, r, g.friend ? g.pal : g.pup, false);
      treat(live);
    }
    function sign(r) {   // the river's width, measured from bank to bank
      var y = signY;
      c.strokeStyle = "#143d38"; c.lineWidth = 3; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(L, y + 12); c.lineTo(L, deck - 8); c.moveTo(E, y + 12); c.lineTo(E, deck - 8); c.stroke(); c.setLineDash([]);
      c.lineCap = "round"; c.lineWidth = 4; c.beginPath(); c.moveTo(L + 5, y); c.lineTo(E - 5, y); c.moveTo(L + 13, y - 8); c.lineTo(L + 4, y); c.lineTo(L + 13, y + 8); c.moveTo(E - 13, y - 8); c.lineTo(E - 4, y); c.lineTo(E - 13, y + 8); c.stroke();
      var w = Math.max(64, r.t.s.length * 19 + 26) * Z;
      c.fillStyle = "#143d38"; c.beginPath(); c.roundRect((L + E) / 2 - w / 2, y - 23 * Z, w, 46 * Z, 23 * Z); c.fill();
      c.fillStyle = "#ffe08a"; c.font = "700 " + 28 * Z + "px Fredoka,Pretendard,system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(r.t.s, (L + E) / 2, y + 2);
    }
    function split(r, a, b, v, two) {   // the lengths that lie on the river: [length, slot]
      var parts = [], i;
      if (r.op === "+") { parts = [[a, 0]]; for (i = 0; i < (r.times || 1); i++) parts.push([b, 1]); }
      else if (r.op === "x") { var big = Math.max(a, b), few = Math.min(a, b); if (few % 1) { big = few; few = Math.max(a, b); }   // 9 planks of 0.4, never 0.4 planks of 9
        if (few % 1) parts = [[v, 0]];   // 0.6 of a 0.7 plank is one short plank
        else for (i = 0; i < few; i++) parts.push([big, i % 2]); }
      else if (r.op === "-") parts = [[Math.max(0, a - b * ease(two)), 0]];
      else parts = [[v, 0]];
      if (r.add) parts.push([r.add, 2]);
      return parts;
    }
    function falls(slot) { return k === "live" && !calm.matches && slot === g.fresh ? (1 - ease(u)) * -46 * Z : 0; }
    function lone(r, first, p, unit, h, y) {   // the plank that is already down
      var x = L, i, n = r.op === "+" && !first ? r.times || 1 : 1, dy = falls(first ? 0 : 1);
      if (r.op === "/") { if (first) wood(W * .07, y - h * 2.1 + dy, W * .86, h, p.s); return; }   // waits above the river to be cut
      if (r.op === "-" && !first) return;
      for (i = 0; i < n && x < W; i++) { wood(x, y + dy, Math.min(p.v * unit, W + 40 - x), h, p.v * unit > 15 ? p.s : null, i % 2 ? "#ffb44a33" : null); x += p.v * unit; }
    }
    function before(r, x, unit, h) {   // the first bridge stays on the water as a pale twin
      var at = L, y = deck + h * 1.35, flat = r.op === "-" || r.op === "/";
      c.save(); c.globalAlpha = .55;
      (flat ? [[r.t.v, 0]] : split(r, x[0].v, x[1].v, r.t.v, 1)).forEach(function (p) {
        var w = p[0] * unit; wood(at, y, w, h * .8, flat ? x[0].s + " " + SIGN[r.op] + " " + x[1].s : w > 15 ? amount(p[0]) : null); at += w; });
      c.restore();
    }
    function joint(unit, h, y) {   // the piece hops from one plank to the other; both ends of the bridge stay where they are
      var J = g.join, now = moved(g.cut), was = g.way[0], hop = k === "slide", x = L, al = "#ffb44a33";
      if (!hop) { wood(x, y, now[0] * unit, h, String(now[0])); wood(x + now[0] * unit, y, now[1] * unit, h, String(now[1]), al); }
      else {
        var a = Math.min(was[0].v, now[0]), n = g.cut, up = Math.sin(Math.PI * Math.min(1, u * 1.15)) * h * 1.5;
        wood(x, y, a * unit, h, String(a)); wood(x + (a + n) * unit, y, (g.p.rows[0].t.v - a - n) * unit, h, String(g.p.rows[0].t.v - a - n), al);
        wood(x + a * unit, y - Math.max(0, up), n * unit, h, String(n), u < .5 === !!J.from ? al : null);
      }
      if (g.help && !hop) {   // after a miss: where the end of the plank should be
        var gx = J.at ? E - J.goal * unit : L + J.goal * unit; c.strokeStyle = "#a5260c"; c.lineWidth = 4; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(gx, y - h * 1.3); c.lineTo(gx, y + h * 1.2); c.stroke(); c.setLineDash([]);
        tag(String(J.goal), gx, y - h * 1.3 - 12 * Z, 22 * Z, "#fff", "#a5260c");
      }
    }
    function planks(r, a, b, v, unit, h, y, u) {
      var one = Math.min(1, u * 2), two = Math.max(0, u * 2 - 1), i, parts = split(r, a, b, v, two);
      if (r.op === "/" && u < 1) {   // one long plank is cut into equal parts; one part comes down
        var full = W * .86, x0 = W * .07, py = y - h * 2.1; wood(x0, py, full * one, h, one === 1 ? null : g.put[g.river][0].s);
        if (one === 1) for (i = 0; i < Math.min(40, Math.floor(b)); i++) { c.fillStyle = "#5a2f0c"; if (i) c.fillRect(x0 + full * i / b - 1.5, py, 3, h); }
        if (two) { c.fillStyle = "#ffe08a88"; c.fillRect(x0, py, full / b, h); }
      }
      var x = L, limit = W + 40, total = parts.reduce(function (s, p) { return s + p[0]; }, 0), lenNow = r.op === "-" ? 1 : r.op === "/" ? two : u, sum = 0;
      for (i = 0; i < parts.length && x < limit; i++) {
        var from = sum / total, w = parts[i][0] * unit, seen = r.op === "-" ? one : lenNow === 1 ? 1 : Math.max(0, Math.min(1, (lenNow - from) / (parts[i][0] / total)));
        var label = seen === 1 ? r.op === "-" || r.op === "/" ? amount(parts[i][0]) : i === 0 && r.op !== "x" ? g.put[g.river][0].s : r.op === "+" && parts[i][1] === 1 ? g.put[g.river][1].s : amount(parts[i][0]) : null;
        wood(x, y + (r.op !== "+" ? falls(g.fresh) : falls(parts[i][1])), Math.min(w * seen, limit - x), h, w > 15 ? label : null, parts[i][1] === 1 ? "#ffb44a33" : parts[i][1] === 2 ? "#6fd0a944" : null);
        if (seen < 1 && seen > 0) { c.fillStyle = "#a8662b"; c.beginPath(); c.arc(x + w * seen, y + h * .3, h * .5 * (1 - seen * .5), 0, 7); c.fill(); }
        x += w; sum += parts[i][0];
      }
      if (k === "held" || k === "stop" || k === "set" && !R.near(v, r.t.v)) {
        var end = L + v * unit, glow = calm.matches ? .6 : .45 + .3 * Math.sin(performance.now() / 160);
        c.fillStyle = "rgba(255,84,52," + (k !== "stop" ? .62 : glow) + ")"; c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.setLineDash([6, 5]);
        var x1 = Math.min(end, E), x2 = Math.min(W - 3, Math.max(end, E)); c.beginPath(); c.roundRect(x1, y, Math.max(6, x2 - x1), h, 6); c.fill(); c.stroke(); c.setLineDash([]);
        if (!(v < r.t.v && fish((Math.min(end, E) + E) / 2, amount(r.t.v - v)))) tag((v < r.t.v ? "" : "+") + amount(r.t.v - v), Math.max(34, Math.min(W - 34, (x1 + x2) / 2)), y - 17 * Z, 24 * Z, "#fff", "#a5260c");
      }
    }
    /* Too short: a splash, then a fish comes up under the gap and holds the missing length. */
    function fish(x, s) {
      // The whole fish must fit above the caption. If it can't, label the gap directly.
      var bottom = H - 4;
      if (k !== "stop" && say.textContent) bottom = Math.min(bottom, say.getBoundingClientRect().top - cv.getBoundingClientRect().top - 4);
      var im = pic("bridge/fish.webp"), sp = pic("bridge/splash.webp"), h = Math.min(150 * Z, (bottom - deck) / 1.1);
      if (!im || !sp || h < 60) return false;
      var up = k === "stop" ? Math.max(0, u * 1.8 - .8) : 1, w = h * im.naturalWidth / im.naturalHeight, base = deck + h * .1 + h;
      x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x));
      if (k === "stop") { var sh = h * 1.1 * Math.sin(Math.min(1, u * 1.15) * Math.PI), sw = h * .95; if (sh > 2) c.drawImage(sp, x - sw / 2, base - sh, sw, sh); }
      if (up > 0) {
        c.save(); c.beginPath(); c.rect(0, 0, W, base); c.clip(); c.translate(0, (1 - ease(up)) * h);
        c.drawImage(im, x - w / 2, base - h, w, h);
        c.font = "700 " + Math.min(h * .3, w * .8 / Math.max(1, s.length * .6)) + "px Fredoka,Pretendard,system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#7a2a0c"; c.fillText(s, x, base - h * .78);
        c.restore();
      }
      return true;
    }
    /* P walks. With "wait" it only stands by: the friend on the near bank, or the first pup with its bone on the far one. */
    function dog(live, v, unit, r, P, wait) {
      // Keep the target above the pup's head even on a short screen.
      var h = Math.min(Math.min(150 * Z, Math.max(62, H * .29)) * P.big, Math.max(30, deck - signY - 23 * Z - 8));
      var home = Math.max(h * .44, L - h * .46), far = Math.min(W - h * .44, E + h * .46), x = home, src = P.sit, y = deck + 5, hop = 0, bone = g.pal && P === g.pup;
      if (wait && g.friend) {
        if (k === "walk" || !live) return;   // drawn once, never in a passing scene
        h *= .82; x = Math.min(W - h * .3, E + h * .62); src = P.happy; y -= 7;
        if (k === "win") hop = Math.abs(Math.sin(u * 13 + 1)) * 12 * (1 - u);
      } else if (wait) { if (k !== "ask" && k !== "party") return; if (k === "party") { x = far; src = P.happy; } }
      else {
      if (g.friend) far = E - h * .28;   // room for two on the far bank
      if (!live) { if (g.river + 1 && pan < 1) return; }
      if (k === "ask") { x = far; src = P.happy; }
      else if (k === "run") { x = home + (far - home) * ease(u); src = P.run; hop = Math.abs(Math.sin(u * 15)) * 7; }
      else if (k === "stop" || k === "held") { var edge = v < r.t.v ? Math.max(home, Math.min(E, L + v * unit) - h * .3) : home; x = k === "held" ? edge : home + (edge - home) * ease(Math.min(1, u * 1.3)); src = k === "stop" && u < .75 && edge > home ? P.run : v === r.t.v ? P.sit : P.hm; }
      else if (k === "walk") { x = far; src = P.run; }
      else if (k === "win") { x = far; src = P.happy; hop = Math.abs(Math.sin(u * 13)) * 12 * (1 - u); }
      else if (k === "party" && calm.matches) src = P.happy;
      else if (k === "party") { var z = u < .5 ? u * 2 : 2 - u * 2; x = home + (far - home) * ease(z); src = P.run; hop = Math.abs(Math.sin(u * 34)) * 7; }
      if (x > L && x < E) y -= 8;
      }
      var m = pic(src) || pic(P.sit); if (!m) return;
      var w = h * m.naturalWidth / m.naturalHeight, running = src === P.run && src !== P.sit, most = running ? h * (P.sit.indexOf("mypup") < 0 ? 1.3 : .98) : Math.max(60, L * 1.12); if (w > most) { h *= most / w; w = most; }
      c.fillStyle = "#12302a40"; c.beginPath(); c.ellipse(x, y, w * .36, 6, 0, 0, 7); c.fill();
      c.save(); c.translate(x, y - hop); if ((k === "party" && !wait && u >= .5) !== (running && LEFT.test(src))) c.scale(-1, 1); c.drawImage(m, -w / 2, -h, w, h); c.restore();
      var im = bone && pic("village/bone.webp");
      if (im) { var bw = Math.min(40 * Z, h * .4); c.drawImage(im, x + (k === "party" && u >= .5 ? -1 : 1) * w * .34 - bw / 2, y - hop - h * .36, bw, bw * im.naturalHeight / im.naturalWidth); }
      if (k === "win" && !wait) for (var i = 0; i < 7; i++) { var a = -Math.PI / 2 + (i - 3) * .42, d = 26 + 74 * Math.min(1, u * 1.6); heart(x + Math.cos(a) * d, y - h * .6 + Math.sin(a) * d, 9 + i % 3 * 3, Math.min(1, (1 - u) * 3)); }
    }
    function heart(x, y, s, al) {
      c.save(); c.globalAlpha = al; c.translate(x, y); c.scale(s / 10, s / 10); c.fillStyle = "#ff5d7d"; c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 9);
      c.bezierCurveTo(-16, -3, -9, -14, 0, -6); c.bezierCurveTo(9, -14, 16, -3, 0, 9); c.stroke(); c.fill(); c.restore();
    }
    function treat(live) {
      if (g.pal) return;
      if (live && ((k === "held" || k === "stop") && !g.fits[g.river] || k === "win" || k === "walk" || k === "party" || k === "run" && u > .85)) return;
      var m = pic("village/bone.webp"); if (!m) return;
      var w = Math.min(46 * Z, W * .11), x = Math.min(W - w * .7, E + w), y = deck - w * .55 - (calm.matches ? 0 : Math.abs(Math.sin(performance.now() / 420)) * 5);
      c.drawImage(m, x - w / 2, y - w / 2, w, w * m.naturalHeight / m.naturalWidth);
    }
  }

  /* ---------- hands and keys ---------- */
  var drag = null;
  tray.addEventListener("pointerdown", function (e) {
    var b = e.target.closest("button[data-piece]"); if (!b || b.disabled || e.button) return;
    drag = { b: b, x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null };
  });
  box.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
      var r = drag.b.getBoundingClientRect(), n = drag.b.cloneNode(true); n.className += " br-ghost"; n.removeAttribute("data-piece"); n.setAttribute("aria-hidden", "true"); n.tabIndex = -1; n.style.width = r.width + "px"; n.style.height = r.height + "px";
      box.appendChild(n); drag.ghost = n; drag.b.classList.add("lifted");
      try { box.setPointerCapture(e.pointerId); } catch (x) {}
    }
    drag.ghost.style.transform = "translate(" + (e.clientX - drag.ghost.offsetWidth / 2) + "px," + (e.clientY - drag.ghost.offsetHeight * .8) + "px)";
  });
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null; if (!d.ghost) return;
    d.ghost.remove(); d.b.classList.remove("lifted"); dropped = performance.now();
    if (e.type === "pointercancel" || !g || g.busy) return;
    var best = null, near = 90;   // a small finger may miss the slot by a little
    box.querySelectorAll("[data-slot]").forEach(function (s) {
      var r = s.getBoundingClientRect(), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom), m = Math.hypot(dx, dy);
      if (m < near) { near = m; best = s; }
    });
    if (!best) { var v = q(".br-view").getBoundingClientRect(); if (e.clientY < v.bottom && e.clientX < v.right) put(g.p.pieces[+d.b.dataset.piece]); return; }
    var slot = best.dataset.slot.split(",").map(Number); g.put[slot[0]][slot[1]] = null; put(g.p.pieces[+d.b.dataset.piece], slot);
  }
  var dropped = -1e4;
  box.addEventListener("pointerup", drop); box.addEventListener("pointercancel", drop);
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || !g) return;
    if (g.mode === "offer" && b.classList.contains("br-home")) return another();
    if (g.mode === "offer" && b.classList.contains("br-more")) return finish();
    if (b.classList.contains("br-x") || b.classList.contains("br-home")) return box.close();
    if (b.classList.contains("br-more")) return start();
    if (b === go) return cross();
    if (performance.now() - dropped < 60) return;   // the click that can follow a drag
    if (b === undo) { var last = (g.order || []).filter(where).pop(); if (last) take(where(last)); return; }
    if (b.dataset.move) return give(+b.dataset.move);
    if (b.dataset.piece) return put(g.p.pieces[+b.dataset.piece]);
    if (b.dataset.slot) take(b.dataset.slot.split(",").map(Number));
  });
  box.addEventListener("keydown", function (e) {
    if (!g || g.busy || e.ctrlKey || e.metaKey || e.altKey) return;
    if (g.join) { var n = tray.children[e.key - 1]; if (/^[1-3]$/.test(e.key) && n && !n.disabled) { e.preventDefault(); n.click(); } return; }
    if (/^[1-6]$/.test(e.key) && g.p.pieces[e.key - 1]) { e.preventDefault(); put(g.p.pieces[e.key - 1]); }
    else if (e.key === "Backspace" && !undo.disabled) { e.preventDefault(); undo.click(); }
  });
  box.addEventListener("close", function () {
    if (box.open) return;   // reopened before this event arrived
    cancelAnimationFrame(raf); if (drag && drag.ghost) drag.ghost.remove(); drag = null; g = null; });
  addEventListener("storage", function (e) {
    if (!box.open || !g) return;
    if (e.key === null || e.key === "zizzan:mypup:v1" && changedPup() || e.newValue === null && (e.key === KEY || e.key === "zizzan:age")) box.close("profile");
  });
  new ResizeObserver(paint).observe(cv);
  new MutationObserver(function () { if (g && box.open && !g.busy) { draw(); say.textContent = ""; } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  /* How the six other kinds of maths go, for the parents' page: { activity: [[step, right at the first try], …] }, the last 20 of each.
     last = [day, activity]: what the pup remembers the next day. The morning walk does not count as that. */
  var HOW = "zizzan:strands:v1";
  function how() { return saved(HOW) || {}; }
  function mark(act, step, ok) {
    var o = saved(HOW);
    if (!o) return;
    var list = Array.isArray(o[act]) ? o[act] : [];
    if (act !== "bridge") o[act] = list.concat([[step, ok ? 1 : 0]]).slice(-20);
    if (act !== "pizzastreet") o.last = [new Date().toDateString(), act];
    try { localStorage.setItem(HOW, JSON.stringify(o)); } catch (e) {}
  }
  window.ZBridge = { mark: mark, how: how,
    open: function () { if (box.open) return; box.showModal(); start(); },
    count: function () { var s = load(); return s ? s.n : 0; },
    pup: function () { return pup(); },   // teach.js shows the same pup
    round: function () { return g; }   // read by the browser test
  };
})();
