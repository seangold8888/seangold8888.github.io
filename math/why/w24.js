/* 24주: 곱셈의 뜻. 돗자리를 펴면 과자 접시가 접시째 늘어난다: 3개씩 4묶음 = 3의 4배 = 3 × 4.
   낱개 4개만 더 놓으면(3+4) 접시에 빈자리가 남는다.
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 24, voice: "voice/w24/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w16-dough-sit.webp", point: "art/w16-dough-point.webp", think: "art/w16-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp" };
  const RON = { sit: K.RON.sit, run: K.RON.run, cheer: K.RON.cheer, push: "art/w24-ronnie-push.webp", oops: "art/w12-ronnie-oops.webp" };
  const HEART = "art/cookie-heart.webp", BONE = "art/cookie-bone.webp", FLOWER = "art/w24-cookie-flower.webp";
  eq.classList.add("w24-eq");
  // 한 판: play = [몇씩, 몇 묶음], look = 눈으로 맞힐 [몇씩, 몇 묶음], opts = 보기(더하기로 착각한 수를 꼭 넣는다), duo = 견주기(turn: 돌리면 같은 것, add: 몇 배와 더하기)
  const ROUNDS = [
    { ck: HEART, play: [3, 4], say: ["세 개씩", "times34", "mul34"], look: [2, 5], opts: [10, 7, 12], duo: ["turn", 3, 4] },
    { ck: BONE, play: [5, 3], say: ["다섯 개씩", "times53", "mul53"], look: [4, 3], opts: [7, 12, 8], duo: ["add", 5, 3] },
    { ck: FLOWER, play: [2, 6], say: ["두 개씩", "times26", "mul26"], look: [5, 2], opts: [15, 7, 10], duo: ["turn", 2, 4] }
  ];
  let round = 0, scene = 0, mode = "intro", refit = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function S(n) { return String(n); }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(2) + "px"; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; K.clear(step); mode = m; refit = null; eq.classList.remove("w24-two", "w24-long"); stage.classList.add("w24-stage", "w24-m-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 내레이션 줄 길이(초). 화면이 스스로 잇는 줄은 앞 줄이 끝난 뒤에 말한다
  const LEN = { again: 2.52, count: 1.98, diff: 4.97, look: 3.62, mul26: 2.88, mul34: 2.66, mul53: 2.42, over: 3.16, right: 3.28, same: 3.84, see: 1.86, short: 3.04, start: 2.56, tell: 2.02, times26: 3.79, times34: 3.14, times53: 3.44, which: 3.72 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); talkEnd = Date.now() + (LEN[name] || 3) * 1000 + 250; }
  function heard(tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, Math.max(0, talkEnd - Date.now())); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  let fitting = false;
  // 무대 크기는 내용물을 잠깐 숨기고 잰다(내용물이 무대를 늘려 놓은 채로 재면 넘친 크기에 맞춰진다)
  function fit() {
    const c = stage.firstChild; if (!refit || fitting || !c) return; fitting = true;
    c.style.display = "none"; const W = stage.clientWidth, H = stage.clientHeight; c.style.display = ""; refit(W, H); fitting = false;
  }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);
  function pose(d, src, name) { d.src = src[name]; d.classList.toggle("cheer", name === "cheer"); d.classList.toggle("run", name === "run"); d.classList.toggle("w24-shove", name === "push"); }

  /* 접시 하나: 자리 n칸, 과자 fill개. 자리는 과자 없이도 오목하게 보인다 */
  function makePlate(n, fill, ck) {
    const root = el("div", "w24-plate"), seats = [];
    for (let i = 0; i < n; i++) { const s = el("div", "w24-seat"); root.appendChild(s); seats.push(s); }
    const P = { root: root, seats: seats };
    P.put = function (drop) {
      const s = seats.find(function (x) { return !x.firstChild; }); if (!s) return false;
      const c = img(ck, "w24-ck", "과자"); s.appendChild(c); if (drop) again(c, "w24-drop"); label(); return true;
    };
    P.count = function () { return seats.filter(function (x) { return x.firstChild; }).length; };
    P.empty = function () { seats.forEach(function (x) { x.textContent = ""; }); label(); };
    P.fill = function () { while (P.put(false)); };
    P.chip = function (v) { let c = root.querySelector(".w24-chip"); if (!c) { c = el("span", "w24-chip"); root.appendChild(c); } c.textContent = S(v); again(c, "w24-in"); };
    P.unchip = function () { const c = root.querySelector(".w24-chip"); if (c) c.remove(); };
    function label() { root.setAttribute("aria-label", "접시, 과자 " + P.count() + "개"); }
    for (let i = 0; i < fill; i++) P.put(false);
    label(); return P;
  }

  /* 돗자리 길: 접시 자리 M칸(+ 넘치는 한 칸). 넓은 화면은 옆으로, 좁은 화면은 아래로 길어진다 */
  function makeTrack(n, M, ck, opt) {
    opt = opt || {};
    const total = M + (opt.extra ? 1 : 0), root = el("div", "w24-set"), lane = el("div", "w24-lane"), track = el("div", "w24-track");
    const dough = img(DOUGH.sit, "why-dog w24-dough", "도우"), ronnie = img(RON.sit, "why-dog small w24-ron", "로니");
    lane.appendChild(ronnie); lane.appendChild(dough);
    const mat = el("div", "w24-mat"), roll = el("div", "w24-roll"); roll.appendChild(el("i"));
    track.appendChild(mat);
    const slots = [], marks = [], plates = [];
    for (let i = 0; i < total; i++) {
      const s = el("div", "w24-slot"); s.style.setProperty("--i", i); track.appendChild(s); slots.push(s); plates.push(null);
      if (i < M) { const m = el("span", "w24-mark" + (i === M - 1 ? " goal" : ""), (i + 1) + "배"); m.style.setProperty("--i", i); track.appendChild(m); marks.push(m); }
    }
    track.appendChild(roll); root.appendChild(lane); root.appendChild(track);
    const T = { root: root, track: track, mat: mat, dough: dough, ronnie: ronnie, plates: plates };
    let k = opt.open ? M : 1, count = 0, live = false, start = null, onStep = null, vertical = false;
    if (opt.open) roll.style.display = "none";
    T.count = function () { return count; };
    T.pose = function (d, r) { if (d) pose(dough, DOUGH, d); if (r) pose(ronnie, RON, r); };
    T.ronnieBack = function () { root.classList.add("w24-home"); };
    function setK(v) { k = v; root.style.setProperty("--k", v.toFixed(3)); }
    // 접시 i 를 놓는다. from 이 있으면 앞 접시에서 통째로 빠져나온다
    T.lay = function (i, fill, copy) {
      if (plates[i]) return plates[i];
      const P = makePlate(n, fill, ck); plates[i] = P; slots[i].appendChild(P.root);
      if (copy && i > 0 && !calm && P.root.animate) {
        const d = parseFloat(getComputedStyle(root).getPropertyValue("--s")) || 100, mv = function (f, sc) { return (vertical ? "translateY(" : "translateX(") + (-d * f) + "px) scale(" + sc + ")"; };
        P.root.animate([{ transform: mv(1, 1), offset: 0 }, { transform: mv(.45, 1.12), offset: .5 }, { transform: mv(-.04, 1.03), offset: .8 }, { transform: "none" }], { duration: 380, easing: "ease-out" });
      } else if (!opt.quiet) again(P.root, "w24-in");
      return P;
    };
    T.lift = function (i) { if (plates[i]) { plates[i].root.remove(); plates[i] = null; } };
    function show(c) {
      while (count < c) { T.lay(count, n, count > 0); if (count > 0) { sfx("pop", 0.7); sfx("note_marimba", 0.45); } count++; }
      while (count > c) { count--; T.lift(count); sfx("whiff", 0.3); }
      marks.forEach(function (m, i) { m.classList.toggle("on", i < count); });
      root.dataset.count = count;
    }
    T.lightMarks = function () { marks.forEach(function (m) { m.classList.add("on"); }); };
    show(opt.open ? 0 : 1); setK(k);
    function moveTo(v, tap) {
      setK(Math.max(1, Math.min(M, v))); const c = Math.min(M, Math.floor(k + 0.3)), ch = c !== count;
      if (ch) { show(c); if (onStep) onStep(count); }
      return ch;
    }
    function snap() { root.classList.remove("dragging"); setK(count); }
    function finishIfFull() { if (live && count >= M) { live = false; start = null; root.classList.remove("dragging", "live"); setK(M); root.classList.add("w24-open"); if (T.onFull) T.onFull(); } }
    function pull() { if (!live) return; moveTo(count + 1); snap(); again(roll, "w24-bump"); finishIfFull(); }
    T.pull = pull;
    track.addEventListener("pointerdown", function (e) {
      if (!live) { if (!root.classList.contains("w24-nope") || calm) { again(track, "w24-nope"); sfx("poke", 0.4); } return; }
      if (start) return;
      start = { p: vertical ? e.clientY : e.clientX, k: k, far: false, id: e.pointerId }; try { track.setPointerCapture(e.pointerId); } catch (x) {}
      root.classList.add("dragging"); T.pose(null, "push");
    });
    track.addEventListener("pointermove", function (e) {
      if (!start || !live || e.pointerId !== start.id) return; const d = (vertical ? e.clientY : e.clientX) - start.p, s = parseFloat(root.style.getPropertyValue("--s")) || 100;
      if (Math.abs(d) > 8) start.far = true; if (!start.far) return;
      moveTo(start.k + d / s); if (count >= M) finishIfFull();
    });
    function end(e) { if (!start || e.pointerId !== start.id) return; const s = start; start = null; if (!live) return; if (!s.far && e.type === "pointerup") { root.classList.remove("dragging"); pull(); } else snap(); if (live) T.pose(null, vertical ? "run" : "push"); }
    track.addEventListener("pointerup", end); track.addEventListener("pointercancel", end);
    roll.setAttribute("role", "button"); roll.setAttribute("aria-label", "말린 돗자리. 당기면 펴진다"); roll.tabIndex = 0;
    roll.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pull(); } });
    T.interactive = function (cb) { onStep = cb; live = true; root.classList.add("live"); };
    // 크기: u = 과자 한 칸. 돗자리가 무대를 꽉 채우고, 남는 높이는 도우가 쓴다
    T.fit = function (W, H) {
      W -= 4; H -= 8; if (W < 40 || H < 40) return;
      vertical = H > W * 0.8; root.classList.toggle("w24-v", vertical); root.classList.toggle("w24-h", !vertical);
      const pad = 0.3, gap = 0.2, rollU = opt.open ? 0 : 1.05; let u, d;
      const plateL = n + pad * 2, plateS = 1 + pad * 2;
      if (vertical) {
        if (eq.classList.contains("w24-two")) H -= 24;   // 기뻐서 뛸 때 식 아래 글을 가리지 않게
        d = Math.max(82, Math.min(210, H * 0.3)); u = Math.min((W - (W > 600 ? 136 : 104)) / (plateL + .5), (H - d - 6) / ((plateS + gap) * total + .5 + rollU), 130);
        d = Math.min(300, (W - 14) / 1.54, H - 6 - u * ((plateS + gap) * total + .5 + rollU));
      } else {
        const tag = Math.max(26, Math.min(46, H * .1)); u = Math.min(W / ((plateL + gap) * total + .5 + rollU), (H - tag - 4) / (plateS + .5) * .5, 100);
        d = Math.min(330, H - tag - 4 - u * (plateS + .5));
      }
      const s = (vertical ? plateS : plateL) + gap, st = root.style;
      st.setProperty("--u", px(u)); st.setProperty("--s", px(s * u)); st.setProperty("--d", px(d)); st.setProperty("--n", n); st.setProperty("--total", total);
    };
    T.hopAll = async function () { for (const P of plates) if (P) { again(P.root, "w24-hop"); sfx("pop2", 0.4); await wait(150); } };
    // 접시마다 이어 세기: n, 2n, 3n …
    T.countUp = async function (step) { for (let i = 0; i < M; i++) { plates[i].chip(n * (i + 1)); again(plates[i].root, "w24-hop"); sfx("note_marimba", 0.65); if (step) step(i + 1); await wait(620); } };
    T.unchip = function () { plates.forEach(function (P) { if (P) P.unchip(); }); };
    return T;
  }
  function sumOf(n, c) { const a = []; for (let i = 0; i < c; i++) { if (i) a.push("+"); a.push(S(n)); } return a; }
  // 더하기 줄과 곱하기 줄을 나란히 위아래로
  function setMul(n, M) {
    eq.textContent = ""; eq.classList.add("w24-two");
    const a = el("span", "w24-l1", sumOf(n, M).join("+").replace(/\++/g, " + ") + " = " + n * M), b = el("span", "w24-l2");
    [[S(n), n + "개씩"], ["×", ""], [S(M), M + "묶음"], ["=", ""], [S(n * M), ""]].forEach(function (x, i) { const t = el("b", "w24-t" + i, x[0]); if (x[1]) t.appendChild(el("i", "", x[1])); b.appendChild(t); });
    eq.appendChild(a); eq.appendChild(b);
  }

  /* 접시 줄무더기(견주기·말하기용): 접시 rows개, 접시마다 cols칸. 과자 칸 사이가 가로세로 같아서 돌려도 딱 맞는다 */
  function makeBlock(cols, rows, ck, side) {
    const root = el("div", "w24-block"), back = el("div", "w24-lay"), front = el("div", "w24-lay w24-turn"), bw = side || cols, bh = side || rows, cks = [];
    root.style.setProperty("--bw", bw); root.style.setProperty("--bh", bh);
    const ox = (bw - cols) / 2, oy = (bh - rows) / 2, plates = [];
    function at(n, x, y) { n.style.setProperty("--x", x); n.style.setProperty("--y", y); }
    for (let r = 0; r < rows; r++) { const p = el("div", "w24-bar"); p.style.setProperty("--c", cols); at(p, ox, oy + r); for (let c = 0; c < cols; c++) p.appendChild(el("div", "w24-seat")); back.appendChild(p); plates.push(p); }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const k = img(ck, "w24-bck", "과자"); at(k, ox + c, oy + r); front.appendChild(k); cks.push(k); }
    root.appendChild(back); root.appendChild(front);
    return { root: root, plates: plates, cks: cks, front: front };
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function talkBox(n, M, ck, d, r, note) {
    const box = el("div", "why-intro w24-talk"), row = el("div", "w24-trow"), b = makeBlock(n, M, ck);
    row.appendChild(img(DOUGH[d], "why-dog w24-tdough", "도우")); row.appendChild(b.root); row.appendChild(img(RON[r], "why-dog small w24-tron" + (r === "run" ? " run" : ""), "로니"));
    if (note) box.appendChild(row), box.appendChild(note); else box.appendChild(row);
    refit = function (W, H) {
      let d, u; W -= 8; H -= 8 + (row.nextSibling ? row.nextSibling.offsetHeight + 10 : 0) + (row.previousSibling ? row.previousSibling.offsetHeight + 10 : 0);
      const stack = H > W * .75; row.classList.toggle("stack", stack);
      if (stack) { d = Math.min(W * .5, H * .42, 330); u = Math.min((H - d - 14) / (M * 1.3 + .5), W * .9 / (n * 1.3 + .5), 104); }
      else { d = Math.min(H * .94, W * .3, 330); u = Math.min(H * .94 / (M * 1.3 + .5), (W - d * 1.55 - 30) / (n * 1.3 + .5), 92); }
      row.style.setProperty("--d", px(d)); row.style.setProperty("--u", px(u));
    };
    return box;
  }
  function intro() {
    const r = R(); enter(-1, "intro"); msg.textContent = "";
    const box = talkBox(r.play[0], 1, r.ck, "point", "run"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", r.play[0] + "의 " + r.play[1] + "배")); box.insertBefore(title, box.firstChild); stage.appendChild(box); fit();
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 돗자리를 당겨 접시째 늘리기 */
  function play() {
    const r = R(), n = r.play[0], M = r.play[1], tok = enter(0, "set");
    eq.classList.toggle("w24-long", M > 5); setEq([S(n)]); say("돗자리를 쭉 당겨서 펴 봐!", "start");
    const T = makeTrack(n, M, r.ck); stage.appendChild(T.root); refit = T.fit; fit(); T.pose("point", stage.querySelector(".w24-v") ? "run" : "push");
    T.onFull = function () {
      // 깨닫는 순간: 반 박자 멈춘 뒤 접시가 차례로 뛰고 과자가 튄다
      after(550, tok).then(function () { return heard(tok); }).then(function () {
        say(n + "개씩 " + M + "묶음, " + n + "의 " + M + "배!", r.say[1]); T.ronnieBack(); T.pose("cheer", "cheer"); sfx("unlock", 0.8); sfx("sparkle", 0.6); burst(T.track, 14, [r.ck]); T.hopAll();
        return rest(1200, tok);
      }).then(function () {
        T.pose("sit", "sit");
        button("세어 보기", "primary", function () {
          actions.textContent = ""; say("접시마다 같이 세어 보자!", "count"); T.pose("think", "run");
          T.countUp().then(function () {
            if (tok !== scene) return; setEq(sumOf(n, M).concat(["=", [S(n * M), "ten"]])); sfx("correct", 0.5); T.pose("sit", "sit");
            return rest(900, tok);
          }).then(function () {
            if (tok !== scene) return;
            button("짧게 쓰면?", "primary", function () {
              actions.textContent = ""; setMul(n, M); fit(); say("짧게 쓰면 " + n + " × " + M + "!", r.say[2]); T.pose("cheer", "cheer"); sfx("fanfare", 0.6); burst(eq, 16, [r.ck]);
              rest(1400, tok).then(function () { button("눈으로 맞히기 →", "primary", look); });
            });
          });
        });
      });
    };
    T.interactive(function (c) { setEq(sumOf(n, c)); });
  }

  /* 2부: 만지지 않고 눈으로 맞히기. 고른 수만큼 과자를 정말로 놓아 본다 */
  function look() {
    const r = R(), n = r.look[0], M = r.look[1], all = n * M, tok = enter(1, "set"), hasOver = r.opts.some(function (x) { return x > all; });
    setEq([S(n), "×", S(M)]); say("눈으로만 봐! 모두 몇 개일까?", "look");
    const T = makeTrack(n, M, r.ck, { open: true, extra: hasOver, quiet: true }); stage.appendChild(T.root); refit = T.fit; fit(); T.ronnieBack(); T.pose("think", "sit"); T.lightMarks();
    function reset() { T.lift(M); for (let i = 0; i < M; i++) { const P = T.lay(i, 0); P.unchip(); P.empty(); P.root.classList.remove("w24-short"); if (!i) P.fill(); } }
    reset();
    let showing = false; const btns = [];
    // v개를 정말 놓아 본다. 더하기로 착각한 수(n+M)는 첫 접시 옆에 낱개 M개만 하나씩 놓인다
    async function demo(v) {
      reset(); await wait(300); let left = v - n;
      for (let i = 1; i <= M && left > 0; i++) {
        if (i === M) { const P = T.lay(M, 0); P.root.classList.add("w24-over"); await wait(200); }
        const P = T.plates[i]; while (left > 0 && P.put(true)) { left--; sfx("pop", 0.5); await wait(v === n + M ? 330 : 170); }
      }
    }
    r.opts.forEach(function (v) {
      const btn = button(S(v), "", function () {
        if (showing) return; showing = true;
        if (v !== all) {
          btn.dataset.off = "1"; btns.forEach(function (b) { b.disabled = true; }); T.pose("think", "run"); heardDemo(v);
          return;
        }
        actions.textContent = ""; reset(); say("맞아! 접시마다 똑같이 담았어", "right"); T.pose("cheer", "cheer"); sfx("correct", 0.7); burst(msg, 10, [r.ck]);
        (async function () {
          await wait(350);
          for (let i = 1; i < M; i++) { T.lift(i); T.lay(i, n, true); sfx("pop", 0.5); await wait(230); }
          await T.countUp(); if (tok !== scene) return;
          setEq([S(n), "×", S(M), "=", [S(all), "ten"]]); sfx("sparkle", 0.6); burst(eq, 10, [r.ck]);
          await rest(900, tok); button("하나 더 →", "primary", duo);
        })();
      });
      btns.push(btn);
    });
    function heardDemo(v) {
      say("어떻게 되는지 같이 보자!", "see");
      Promise.all([demo(v), heard(tok)]).then(function () { return after(350, tok); }).then(function () {
        const over = v > all; say(over ? "어! 접시가 하나 더 많아졌어" : "어! 과자 없는 자리가 남았어", over ? "over" : "short");
        T.pose("wow", "oops"); sfx("m_hollow", 0.5);
        if (over) again(T.plates[M].root, "w24-wob"); else for (let i = 1; i < M; i++) if (T.plates[i].count() < n) T.plates[i].root.classList.add("w24-short");
        return rest(1500, tok);
      }).then(function () {
        T.lift(M); showing = false; say("그럼 이제, 모두 몇 개일까?", "again"); T.pose("point", "sit");
        btns.forEach(function (b) { b.disabled = !!b.dataset.off; });
      });
    }
  }

  /* 3부: 견주기. 돌리면 같은 것(3개씩 4묶음, 4개씩 3묶음) 또는 몇 배와 더하기 */
  function duo() {
    const r = R(), turn = r.duo[0] === "turn", n = r.duo[1], M = r.duo[2], tok = enter(2, "duo"), side = turn ? Math.max(n, M) : 0;
    say("과자 수가 같을까, 다를까?", "which");
    const wrap = el("div", "w24-duo"), cards = el("div", "w24-cards");
    const A = makeBlock(n, M, r.ck, side), B = turn ? makeBlock(M, n, r.ck, side) : makeBlock(n, M, r.ck);
    if (!turn) { B.cks.forEach(function (c, i) { if (i >= n + M) c.remove(); }); B.plates.forEach(function (p, i) { if (i) p.classList.add("w24-hide"); }); }
    const cardsEl = [[A, turn ? n + "개씩 " + M + "묶음" : n + "의 " + M + "배"], [B, turn ? M + "개씩 " + n + "묶음" : n + " + " + M]].map(function (x) {
      const c = el("div", "w24-card"), h = el("p", "w24-clabel", x[1]); c.appendChild(h); c.appendChild(x[0].root); cards.appendChild(c); return c;
    });
    const dough = img(DOUGH.think, "why-dog w24-ddough", "도우"), ronnie = img(RON.sit, "why-dog small w24-dron", "로니");
    wrap.appendChild(cards); wrap.appendChild(dough); wrap.appendChild(ronnie); stage.appendChild(wrap);
    const bw = side || n, bh = side || M;
    refit = function (W, H) {
      // 강아지를 옆에 두는 배치와 아래에 두는 배치 중 과자가 더 크게 나오는 쪽을 쓴다(머리글 높이 lb)
      W -= 4; H -= 6; const P = 1.3, big = W >= 640, lb = big ? 60 : 46, ds = Math.min(H * .7, W * .19, 270);
      const us = Math.min((H - 64) / (bh * P + .5), ((W - ds * 1.55 - 60) / 2 - 24) / (bw * P + .3), 80), dh = Math.max(112, H * .29);
      const u1 = Math.min(((W - 8) / 2 - (big ? 30 : 14)) / (bw * P + (big ? .3 : .2)), (H - dh - lb - 8) / (bh * P + .4)), u2 = Math.min((W - 24) / (bw * P + .3), ((H - dh - 14) / 2 - lb) / (bh * P + .3));
      const wide = W >= 560 && H < W * .8 && us > Math.max(u1, u2) * .92, col = !wide && u2 > u1; let u, d;
      if (wide) { d = ds; u = us; } else { u = Math.min(col ? u2 : u1, 92); d = Math.min(H - 34 - (col ? 2 : 1) * (u * (bh * P + .3) + lb), W * .55, 270); }
      wrap.classList.toggle("big", big); wrap.classList.toggle("wide", wide);
      cards.classList.toggle("col", col); wrap.style.setProperty("--u", px(u)); wrap.style.setProperty("--d", px(d));
      const over = cards.offsetWidth + (wide ? d * 1.52 + 30 : 0) - W; if (over > 0 && wide) wrap.style.setProperty("--d", px(d - over / 1.52));   // 개수 딱지가 붙어 카드가 넓어진 만큼
    };
    fit();
    let busy = false, shown = false;
    function tag(i, v) { const t = cardsEl[i].querySelector(".w24-sum") || el("b", "w24-sum"); t.textContent = v + "개"; cardsEl[i].firstChild.appendChild(t); again(t, "w24-in"); }
    async function demo() {
      shown = true;
      if (turn) {
        B.root.classList.add("w24-bare"); sfx("whiff", 0.4); await wait(450); B.root.classList.add("w24-rot"); sfx("whoosh", 0.6); await wait(1050);
        A.root.classList.add("w24-bare"); again(cardsEl[0], "w24-glow"); again(cardsEl[1], "w24-glow"); sfx("note_bell", 0.6); await wait(1300);
        A.root.classList.remove("w24-bare"); B.root.classList.remove("w24-rot"); sfx("whoosh", 0.4); await wait(850); B.root.classList.remove("w24-bare"); await wait(400);
      } else {
        for (let i = 1; i < M; i++) { B.plates[i].classList.remove("w24-hide"); again(B.plates[i], "w24-in"); sfx("m_wood", 0.5); await wait(420); }
        const filled = n + M; B.plates.forEach(function (p, i) { [].forEach.call(p.children, function (s, c) { if (i * n + c >= filled) s.classList.add("ask"); }); }); sfx("m_hollow", 0.5); await wait(900);
      }
    }
    [["같아", turn], ["달라", !turn]].forEach(function (x) {
      const btn = button(x[0], "", function () {
        if (busy) return; busy = true;
        if (!x[1]) {
          btn.disabled = true; [].forEach.call(actions.children, function (b) { b.classList.add("w24-dim"); }); say("어떻게 되는지 같이 보자!", "see"); pose(dough, DOUGH, "point"); pose(ronnie, RON, "run");
          demo().then(function () { return rest(300, tok); }).then(function () { busy = false; [].forEach.call(actions.children, function (b) { b.classList.remove("w24-dim"); }); say("과자 수가 같을까, 다를까?", "which"); pose(dough, DOUGH, "think"); pose(ronnie, RON, "sit"); });
          return;
        }
        actions.textContent = ""; sfx("correct", 0.7); burst(msg, 10, [r.ck]);
        (shown ? Promise.resolve() : (say("어떻게 되는지 같이 보자!", "see"), demo().then(function () { return heard(tok); }))).then(function () {
          if (tok !== scene) return; tag(0, n * M); tag(1, turn ? n * M : n + M); fit();
          say(turn ? "수는 같고, 묶는 모양만 달라!" : "달라! 몇 배는 접시째 늘어나", turn ? "same" : "diff"); pose(dough, DOUGH, "cheer"); pose(ronnie, RON, "cheer"); sfx("sparkle", 0.6); burst(cards, 12, [r.ck]);
          return rest(1000, tok);
        }).then(function () { if (tok === scene) button("다 했다 →", "primary", tell); });
      });
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R(), n = r.play[0], M = r.play[1]; enter(3, "intro");
    setEq([S(n), "×", S(M), "=", [S(n * M), "ten"]]); say("왜 그럴까? 말해 줘!", "tell");
    const note = el("p", "why-note", "어른에게: “" + n + "개씩 담은 접시가 " + M + "개라서 " + n * M + "개”라고 말하면 성공이에요.");
    stage.appendChild(talkBox(n, M, r.ck, "think", "sit", note)); fit();
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
