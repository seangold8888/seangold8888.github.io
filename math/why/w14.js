/* 14주: 원과 칠교.
   ① 원은 어느 쪽으로 돌려도 똑같다(둥근 쟁반과 길쭉한 쟁반을 돌려 보기).
   ② 작은 세모 쿠키 둘을 돌려 붙이면 큰 세모·네모가 되고, 그 크기는 큰 조각 하나와 같다.
   순서: 만지기(쟁반 돌리기 → 쿠키 조각 맞추기) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 14, voice: "voice/w14/" });
  const eq = K.eq, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, clear = K.clear, burst = K.burst;
  const A = "art/w14-";
  const ART = { round: A + "tray-round.webp", egg: A + "tray-egg.webp", tri: A + "tri.webp", big: A + "tri-big.webp", sq: A + "square.webp", bone: "art/cookie-bone.webp" };
  const DOG = { sit: A + "dough-sit.webp", point: A + "dough-point.webp", think: A + "dough-think.webp", cheer: A + "dough-cheer.webp", wow: A + "dough-wow.webp", turn: A + "dough-turn.webp" };
  const RON = { sit: K.RON.sit, run: K.RON.run, cheer: K.RON.cheer, bone: A + "ronnie-bone.webp" };
  const BITS = [ART.tri, ART.big, ART.sq];
  [ART, DOG, RON].forEach(function (o) { Object.keys(o).forEach(function (k) { new Image().src = o[k]; }); });
  const R2 = Math.SQRT2, C = Math.SQRT1_2;
  const EGG_A = 0.7, EGG_B = 0.4375; // 길쭉한 쟁반의 긴 반지름·짧은 반지름(둥근 쟁반 지름 = 1)

  /* 모양: 작은 세모(짧은 변 1, 직각이 왼쪽 아래인 그림) 둘로 만든다.
     slots = 조각마다 돌린 각(rot, 시계 방향)과 직각 꼭짓점 자리(rx, ry). one = 같은 모양의 큰 조각 하나(그림, 변 길이, 각, 가운데) */
  function rotv(deg, x, y) { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [x * c - y * s, x * s + y * c]; }
  function triCenter(s, L) { const v = rotv(s.rot, -L / 2, L / 2); return [s.rx - v[0], s.ry - v[1]]; }
  function triCentroid(s) { const a = rotv(s.rot, 0, -1), b = rotv(s.rot, 1, 0); return [s.rx + (a[0] + b[0]) / 3, s.ry + (a[1] + b[1]) / 3]; }
  function bigTri(rot, rx, ry) { return { src: ART.big, L: R2, rot: rot, c: triCenter({ rot: rot, rx: rx, ry: ry }, R2) }; }
  const SHAPES = {
    triUp: { kind: "tri", w: 2, h: 1, slots: [{ rot: 270, rx: 1, ry: 1 }, { rot: 0, rx: 1, ry: 1 }], one: bigTri(135, 1, 0) },
    triDown: { kind: "tri", w: 2, h: 1, slots: [{ rot: 180, rx: 1, ry: 0 }, { rot: 90, rx: 1, ry: 0 }], one: bigTri(315, 1, 1) },
    triLeg: { kind: "tri", w: R2, h: R2, slots: [{ rot: 225, rx: C, ry: C }, { rot: 135, rx: C, ry: C }], one: bigTri(0, 0, R2) },
    square: { kind: "sq", w: 1, h: 1, slots: [{ rot: 0, rx: 0, ry: 1 }, { rot: 180, rx: 1, ry: 0 }], one: { src: ART.sq, L: 1, rot: 0, c: [0.5, 0.5] } },
    diamond: { kind: "sq", w: R2, h: R2, slots: [{ rot: 135, rx: C, ry: 0 }, { rot: 315, rx: C, ry: R2 }], one: { src: ART.sq, L: 1, rot: 45, c: [C, C] } }
  };
  const NAME = { tri: "큰 세모", sq: "네모", circle: "원" };
  /* 한 판: 길쭉한 쟁반 자리와 처음 각, 만들 모양과 조각의 처음 각(45도씩 몇 번 덜 돌았나), 눈으로 맞히기, 견주기(one = 조각 하나 쪽) */
  const ROUNDS = [
    { eggLeft: false, egg0: 0, play: "triUp", start: [2, 1], look: { type: "join", shape: "square", opts: ["tri", "sq", "circle"] }, duo: { one: "triUp", two: "square", oneLeft: true } },
    { eggLeft: true, egg0: 90, play: "square", start: [1, 3], look: { type: "pick", order: ["sq", "round", "egg"] }, duo: { one: "small", two: "triUp", oneLeft: true } },
    { eggLeft: true, egg0: 0, play: "triLeg", start: [3, 2], look: { type: "join", shape: "triDown", opts: ["circle", "sq", "tri"] }, duo: { one: "square", two: "triLeg", oneLeft: false } },
    { eggLeft: false, egg0: 90, play: "diamond", start: [2, 2], look: { type: "pick", order: ["egg", "sq", "round"] }, duo: { one: "small", two: "square", oneLeft: false } }
  ];
  let round = 0, scene = 0;
  function cur() { return ROUNDS[round % ROUNDS.length]; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step) { scene++; clear(step); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 내레이션 줄 길이(초). kit 의 speak 는 앞 줄을 바로 끊으므로, 다음 줄은 앞 줄이 끝난 뒤에 말한다
  const LEN = { spin: 2.91, circle: 6.01, build: 6.02, turn: 4.59, tri: 3.9, sq: 3.21, look: 4.24, lookc: 4.48, show: 1.66, again: 2.01, rtri: 3.31, rsq: 2.74, rcir: 3.53, which: 3.57, same: 3.99, more: 5.13, tell: 2.84 };
  let talkEnd = 0, lastLine = "";
  function say(text, name) { K.say(text, name); if (name) { lastLine = name; talkEnd = Date.now() + (LEN[name] || 4) * 1000 + 250; } }
  // "다시 듣기"로 다시 튼 줄도 끝까지 듣고 넘어간다
  document.getElementById("whyHear").addEventListener("click", function () { if (lastLine) talkEnd = Date.now() + (LEN[lastLine] || 4) * 1000 + 250; });
  function heard(tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, Math.max(0, talkEnd - Date.now())); }); }
  function mod(r) { return ((r % 360) + 360) % 360; }
  function near(from, to) { return from + ((((to - from) % 360) + 540) % 360) - 180; }

  /* 조각 놓기: 자리는 조각 한 변(--u)의 배수, 각은 시계 방향 */
  function put(n, x, y, rot) {
    n.style.left = "calc(var(--u)*" + x.toFixed(4) + ")"; n.style.top = "calc(var(--u)*" + y.toFixed(4) + ")";
    if (rot != null) { n.rot = rot; n.style.rotate = rot + "deg"; n.dataset.rot = mod(rot); }
  }
  function piece() {
    const p = el("div", "w14-pc"); p.appendChild(img(ART.tri, "", "")); p.setAttribute("aria-label", "작은 세모 쿠키"); return p;
  }
  function one(S, ox, oy, cls) {
    const o = S.one, n = img(o.src, "w14-one" + (cls ? " " + cls : ""), ""); n.style.setProperty("--L", o.L.toFixed(4));
    put(n, ox + o.c[0], oy + o.c[1], o.rot); return n;
  }
  function pop(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  // 식 자리에 그림으로: 세모 + 세모 = 만든 모양
  function eqPics(S) {
    eq.textContent = "";
    [0, 1].forEach(function (i) { if (i) eq.appendChild(el("span", "", "+")); const s = el("span", "w14-eqp"); s.appendChild(img(ART.tri, "", "작은 세모")); eq.appendChild(s); });
    eq.appendChild(el("span", "", "="));
    const m = el("span", "w14-mini"); m.style.width = "calc(var(--u)*" + S.w.toFixed(3) + ")"; m.style.height = "calc(var(--u)*" + S.h.toFixed(3) + ")";
    m.setAttribute("role", "img"); m.setAttribute("aria-label", NAME[S.kind]); m.appendChild(one(S, 0, 0)); eq.appendChild(m);
  }

  /* 무대 틀: 도우 · 놀이판 · 로니 */
  function frame(board, cls) {
    const root = el("div", "w14-floor" + (cls ? " " + cls : "")), d = img(DOG.sit, "why-dog", "도우"), r = img(RON.sit, "why-dog small", "로니");
    root.appendChild(d); root.appendChild(board); root.appendChild(r); stage.appendChild(root);
    return { root: root, pose: function (dp, rp) {
      if (dp) { d.src = DOG[dp]; d.classList.remove("cheer"); d.classList.toggle("flip", dp === "turn"); if (dp === "cheer") pop(d, "cheer"); }
      if (rp) { r.src = RON[rp]; r.classList.remove("cheer"); r.classList.toggle("run", rp === "run"); if (rp === "cheer") pop(r, "cheer"); }
    } };
  }

  /* 돌려 보는 물건 하나: 아래에 처음 모양 그대로의 자리 그늘이 깔려 있어, 돌렸을 때 삐져나오는지가 보인다 */
  const SPIN = { round: [ART.round, "둥근 쟁반"], egg: [ART.egg, "길쭉한 쟁반"], sq: [ART.sq, "네모 쿠키"] };
  function makeSpin(kind, rot0) {
    const root = el("button", "w14-spin " + kind), nest = img(SPIN[kind][0], "w14-nest", ""), item = img(SPIN[kind][0], "w14-item", "");
    let rot = rot0 || 0;
    root.type = "button"; root.setAttribute("aria-label", SPIN[kind][1]); root.dataset.kind = kind; root.dataset.rot = mod(rot);
    nest.style.rotate = item.style.rotate = rot + "deg"; root.appendChild(nest); root.appendChild(item);
    function top() { const t = rot * Math.PI / 180; return kind === "egg" ? Math.sqrt(EGG_A * EGG_A * Math.sin(t) * Math.sin(t) + EGG_B * EGG_B * Math.cos(t) * Math.cos(t)) : 0.5; }
    root.style.setProperty("--hh", top().toFixed(3));
    return { el: root, kind: kind, turn: function (d) { rot += d; item.style.rotate = rot + "deg"; root.dataset.rot = mod(rot); root.style.setProperty("--hh", top().toFixed(3)); } };
  }
  function tagCircle(sp) { sp.el.classList.add("is-circle"); sp.el.appendChild(el("span", "w14-tag", "원")); }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1); K.msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", "원과 칠교")); box.appendChild(title);
    const dogs = el("div", "dogs w14-dogs"); dogs.appendChild(img(DOG.point, "why-dog", "도우")); dogs.appendChild(img(ART.round, "w14-intro-tray", "")); dogs.appendChild(img(RON.run, "why-dog small run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); spin(); });
  }

  /* 1부 ㄱ: 두 쟁반을 돌려 본다. 둥근 쟁반은 자리 그늘에 늘 꼭 맞고 뼈다귀도 얌전, 길쭉한 쟁반은 삐져나오고 뼈다귀가 떨어진다 */
  function spin() {
    const r = cur(), tok = enter(0);
    say("두 쟁반을 빙글 돌려 봐!", "spin");
    const row = el("div", "w14-trays"), R = makeSpin("round", 0), E = makeSpin("egg", r.egg0), F = frame(row);
    const count = { round: 0, egg: 0 }; let done = false;
    [R, E].forEach(function (sp) { sp.bone = img(ART.bone, "w14-bone", ""); sp.el.appendChild(sp.bone); sp.el.classList.add("call"); });
    (r.eggLeft ? [E, R] : [R, E]).forEach(function (sp) { row.appendChild(sp.el); });
    F.pose("turn", "sit");
    function check() {
      if (done || count.round < 2 || count.egg < 2) return;
      done = true;
      // 깨닫는 순간: 반 박자 멈췄다가 둥근 쟁반에 "원" 딱지
      after(900, tok).then(function () { return heard(tok); }).then(function () { return after(500, tok); }).then(function () {
        tagCircle(R); sfx("unlock", 0.8); sfx("sparkle", 0.6); burst(R.el, 12, BITS); F.pose("cheer", RON.cur === "bone" ? null : "cheer");
        say("돌려도 똑같은 모양, 원!", "circle");
        return heard(tok);
      }).then(function () { button("쿠키 조각 →", "primary", build); });
    }
    R.el.addEventListener("click", function () {
      R.turn(45); sfx("tick", 0.6); if (done) return;
      if (++count.round === 2) { R.el.classList.remove("call"); K.say("둥근 쟁반은 그대로네!"); }
      check();
    });
    E.el.addEventListener("click", function () {
      E.turn(45); sfx("tick", 0.6); if (done && count.egg >= 2) return;
      count.egg++; pop(E.bone, "wob");
      if (count.egg === 1) { K.say("어, 길쭉한 쟁반이 들썩!"); F.pose("wow", null); }
      if (count.egg === 2) {
        E.el.classList.remove("call"); E.bone.classList.remove("wob"); E.bone.classList.add("fall"); sfx("whoosh", 0.5);
        K.say("앗, 뼈다귀가 떨어졌어!");
        after(650, tok).then(function () { E.bone.hidden = true; RON.cur = "bone"; F.pose(null, "bone"); sfx("bark_roni", 0.5); });
      }
      check();
    });
    RON.cur = "";
  }

  /* 1부 ㄴ: 작은 세모 둘을 돌려 빈자리에 넣는다. 누르면 45도씩 돌고, 모양이 맞으면 반짝 → 누르거나 끌면 쏙 */
  function build() {
    const r = cur(), S = SHAPES[r.play], tok = enter(0), W = 4.8;
    say("세모를 톡톡 돌려 빈자리에 쏙!", "build");
    const board = el("div", "w14-board w14-build"), mold = el("div", "w14-mold"), F = frame(board);
    board.dataset.shape = r.play; board.appendChild(mold);
    const ox = (W - S.w) / 2, oy = 0.24 + (1.42 - S.h) / 2, ghost = one(S, ox, oy, "w14-ghost"); board.appendChild(ghost);
    const slots = S.slots.map(function (s) { return { rot: s.rot, c: triCenter(s, 1), filled: false }; });
    const homes = [[0.82, 2.9], [W - 0.82, 2.9]];
    let busy = false, placed = 0, misses = 0, idleT = 0;
    const pcs = [0, 1].map(function (i) {
      const p = piece(); p.home = homes[i]; put(p, homes[i][0], homes[i][1], S.slots[i].rot - 45 * r.start[i]);
      p.setAttribute("role", "button"); p.tabIndex = 0; board.appendChild(p); return p;
    });
    F.pose("point", "sit");
    function ready(p) { const a = mod(p.rot); for (let i = 0; i < slots.length; i++) if (!slots[i].filled && slots[i].rot === a) return slots[i]; return null; }
    function mark() {
      let any = false;
      pcs.forEach(function (p) { const ok = !p.placed && !!ready(p); p.classList.toggle("ready", ok); if (ok) any = true; });
      ghost.classList.toggle("call", any);
    }
    function turn(p, quiet) {
      put(p, p.home[0], p.home[1], p.rot + 45); sfx("tick", 0.6);
      if (ready(p)) { sfx("note_marimba", 0.6); if (!quiet) K.say("딱 맞는 모양! 쏙 넣어 봐"); F.pose("point", "run"); }
      mark();
    }
    function drop(p) {
      const s = ready(p); if (!s) return;
      s.filled = true; p.placed = true; placed++; p.classList.remove("ready", "dragging", "hop"); p.classList.add("in"); p.style.translate = "";
      put(p, ox + s.c[0], oy + s.c[1]); sfx("pop", 0.8); mark();
      p.removeAttribute("tabindex"); p.setAttribute("role", "img");
      after(380, tok).then(function () { pop(p, "landed"); if (placed === 2) aha(); });
    }
    // 화면이 스스로 보여 준다: 조각이 빙글빙글 돌아 맞는 모양에서 멈추고 살짝 떠오른다
    function demo(p) {
      let target = null; slots.forEach(function (s) { if (!target && !s.filled) target = s; });
      if (!target) return; busy = true;
      let steps = mod(target.rot - p.rot) / 45;
      (function step() {
        if (tok !== scene) return;
        if (steps-- <= 0) { busy = false; pop(p, "hop"); arm(); return; }
        turn(p, true); setTimeout(step, calm ? 30 : 320);
      })();
    }
    function miss(p) {
      misses++; p.style.translate = ""; sfx("poke", 0.5); pop(ghost, "blink"); F.pose("think", "sit");
      if (misses === 1) heard(tok).then(function () { if (placed < 2) say("톡 누르면 빙글 돌아!", "turn"); }); else K.say("톡 누르면 빙글 돌아!");
      busy = true; after(600, tok).then(function () { demo(p); });
    }
    // 한참 망설이면: 먼저 조각이 스스로 돌아 보이고, 그래도 가만있으면 자석처럼 빨려 들어간다
    function arm() {
      clearTimeout(idleT);
      idleT = setTimeout(function () {
        if (tok !== scene || placed === 2) return; if (busy) { arm(); return; }
        let p = null; pcs.forEach(function (x) { if (!p && !x.placed) p = x; });
        if (ready(p)) drop(p); else { K.say("빙글, 이렇게 돌려 봐!"); demo(p); }
        arm();
      }, 12000);
    }
    function tap(p) { if (busy || p.placed) return; arm(); if (ready(p)) drop(p); else turn(p); }
    // 깨닫는 순간: 반 박자 멈췄다가 두 조각이 한 덩어리로 반짝
    function aha() {
      busy = true; clearTimeout(idleT);
      heard(tok).then(function () { return after(500, tok); }).then(function () {
        board.classList.add("fused"); pcs.forEach(function (p) { pop(p, "fuse"); });
        sfx("unlock", 0.8); sfx("sparkle", 0.6); burst(mold, 14, BITS); F.pose("cheer", "cheer"); sfx("bark_dough", 0.5);
        say(S.kind === "tri" ? "세모 둘이 큰 세모가 됐어!" : "세모 둘이 네모가 됐어!", S.kind); eqPics(S);
        return heard(tok);
      }).then(function () { button("눈으로 맞히기 →", "primary", look); });
    }
    pcs.forEach(function (p) {
      let start = null;
      p.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(p); } });
      p.addEventListener("pointerdown", function (e) {
        if (busy || p.placed || start) return;
        start = { x: e.clientX, y: e.clientY, far: false }; try { p.setPointerCapture(e.pointerId); } catch (x) {} p.classList.add("dragging"); p.classList.remove("hop");
      });
      p.addEventListener("pointermove", function (e) {
        if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.abs(dx) + Math.abs(dy) > 10) start.far = true;
        if (start.far) p.style.translate = dx + "px " + dy + "px";
      });
      function end(e) {
        if (!start) return; const s = start; start = null; p.classList.remove("dragging");
        if (tok !== scene || busy || p.placed) { p.style.translate = ""; return; }
        if (e.type === "pointercancel") { p.style.translate = ""; return; }
        if (!s.far) { p.style.translate = ""; tap(p); return; }
        const f = mold.getBoundingClientRect(), pad = 24;
        const over = e.clientX > f.left - pad && e.clientX < f.right + pad && e.clientY > f.top - pad && e.clientY < f.bottom + pad;
        arm();
        if (!over) { p.style.translate = ""; return; }
        if (ready(p)) drop(p); else miss(p);
      }
      p.addEventListener("pointerup", end); p.addEventListener("pointercancel", end);
    });
    arm();
  }

  /* 2부: 눈으로 맞히기. 판마다 번갈아 — 붙이면 어떤 모양? / 돌려도 똑같은 건? */
  function look() { const L = cur().look; if (L.type === "join") lookJoin(L); else lookPick(L); }

  function lookJoin(L) {
    const S = SHAPES[L.shape], tok = enter(1), W = 4.8, H = 2.4;
    say("눈으로만! 붙이면 어떤 모양?", "look");
    const board = el("div", "w14-board w14-look"), mold = el("div", "w14-mold"), F = frame(board);
    board.dataset.shape = L.shape; board.appendChild(mold);
    const ox = (W - S.w) / 2, oy = (H - S.h) / 2, cs = S.slots.map(triCentroid), mid = [(cs[0][0] + cs[1][0]) / 2, (cs[0][1] + cs[1][1]) / 2];
    const pcs = S.slots.map(function (s, i) {
      const p = piece(), c = triCenter(s, 1), dx = cs[i][0] - mid[0], dy = cs[i][1] - mid[1], d = Math.hypot(dx, dy) || 1;
      p.to = [ox + c[0], oy + c[1]]; put(p, p.to[0] + dx / d * 0.42, p.to[1] + dy / d * 0.42, s.rot); p.classList.add("in"); p.setAttribute("role", "img"); board.appendChild(p); return p;
    });
    F.pose("think", "sit");
    let joined = false, busy = false;
    function join() {
      if (joined) return Promise.resolve(); joined = true; board.dataset.joined = "1";
      pcs.forEach(function (p) { put(p, p.to[0], p.to[1]); }); sfx("whoosh", 0.4);
      return after(450, tok).then(function () { sfx("pop", 0.7); pcs.forEach(function (p) { pop(p, "landed"); }); });
    }
    L.opts.forEach(function (k) {
      const btn = button(NAME[k], "w14-opt", function () {
        if (busy) return;
        if (k !== S.kind) {
          btn.disabled = true; sfx("poke", 0.4);
          busy = true;
          if (joined) { heard(tok).then(function () { say("다시 골라 볼까?", "again"); busy = false; }); return; }
          F.pose("point", "run");
          heard(tok).then(function () { say("그럼 같이 해 볼까?", "show"); return join(); }).then(function () { return heard(tok); }).then(function () {
            say("다시 골라 볼까?", "again"); F.pose("think", "sit"); busy = false;
          });
          return;
        }
        busy = true; actions.textContent = "";
        join().then(function () { return heard(tok); }).then(function () { return after(500, tok); }).then(function () {
          board.classList.add("fused"); pcs.forEach(function (p) { pop(p, "fuse"); });
          sfx("correct", 0.7); burst(mold, 10, BITS); F.pose("cheer", "cheer");
          say(S.kind === "tri" ? "맞아! 붙이면 큰 세모!" : "맞아! 붙이면 네모!", S.kind === "tri" ? "rtri" : "rsq"); eqPics(S);
          return heard(tok);
        }).then(function () { button("하나 더 →", "primary", duo); });
      });
    });
  }

  function lookPick(L) {
    const tok = enter(1);
    say("눈으로만! 돌려도 똑같은 건?", "lookc");
    const row = el("div", "w14-trays w14-picks"), F = frame(row);
    F.pose("think", "sit");
    let busy = false, shown = false;
    L.order.forEach(function (kind) {
      const sp = makeSpin(kind, 0); row.appendChild(sp.el);
      sp.el.addEventListener("click", function () {
        if (busy || sp.el.classList.contains("no")) return;
        busy = true;
        if (kind !== "round") {
          // 화면이 보여 준다: 돌리면 자리 그늘 밖으로 삐져나온다
          sp.el.classList.add("no"); sfx("poke", 0.4); F.pose("point", "run");
          (shown ? Promise.resolve() : heard(tok)).then(function () {
            if (!shown) say("그럼 같이 해 볼까?", "show"); shown = true;
            sp.turn(45); sfx("tick", 0.6); return after(520, tok);
          }).then(function () { if (kind === "egg") { sp.turn(45); sfx("tick", 0.6); } sp.el.classList.add("out"); return after(520, tok); }).then(function () { return heard(tok); }).then(function () {
            say("다시 골라 볼까?", "again"); F.pose("think", "sit"); busy = false;
          });
          return;
        }
        row.classList.add("chosen"); sp.el.classList.add("slow"); sp.turn(360); sfx("whoosh", 0.5);
        after(1300, tok).then(function () { return heard(tok); }).then(function () { return after(500, tok); }).then(function () {
          tagCircle(sp); sfx("correct", 0.7); burst(sp.el, 10, BITS); F.pose("cheer", "cheer");
          say("맞아! 원은 돌려도 똑같아!", "rcir");
          return heard(tok);
        }).then(function () { button("하나 더 →", "primary", duo); });
      });
    });
  }

  /* 3부: 견주기. 조각 하나와, 작은 세모 둘로 만든 모양 — 어느 쪽이 클까? 두 조각이 날아가 포개 본다 */
  function duo() {
    const D = cur().duo, S2 = SHAPES[D.two], tok = enter(2), H = 2.3, zc = [[1.25, H / 2], [3.75, H / 2]];
    say("어느 쪽이 더 클까?", "which");
    const board = el("div", "w14-board w14-duo"), F = frame(board), z1 = D.oneLeft ? 0 : 1, z2 = 1 - z1;
    zc.forEach(function (c, i) { const card = el("div", "w14-card"); put(card, c[0], c[1]); card.dataset.side = i ? "R" : "L"; board.appendChild(card); });
    const o2 = [zc[z2][0] - S2.w / 2, zc[z2][1] - S2.h / 2];
    let target, solo = null;
    if (D.one === "small") {
      // 조각 하나 쪽: 작은 세모 하나. 이 조각이 날아가 두 조각 가운데 하나에 꼭 포개지고, 한 조각이 남는다
      const g = triCentroid(S2.slots[0]), o1 = [zc[z1][0] - g[0], zc[z1][1] - g[1]], c0 = triCenter(S2.slots[0], 1);
      solo = piece(); solo.classList.add("in", "solo"); solo.setAttribute("role", "img"); put(solo, o1[0] + c0[0], o1[1] + c0[1], S2.slots[0].rot);
      target = [{ c: [o2[0] + c0[0], o2[1] + c0[1]], rot: S2.slots[0].rot }];
    } else {
      const S1 = SHAPES[D.one], o1 = [zc[z1][0] - S1.w / 2, zc[z1][1] - S1.h / 2];
      board.appendChild(one(S1, o1[0], o1[1], "w14-single"));
      target = S1.slots.map(function (s) { const c = triCenter(s, 1); return { c: [o1[0] + c[0], o1[1] + c[1]], rot: s.rot }; });
    }
    const pcs = S2.slots.map(function (s) { const p = piece(), c = triCenter(s, 1); p.classList.add("in"); p.setAttribute("role", "img"); put(p, o2[0] + c[0], o2[1] + c[1], s.rot); board.appendChild(p); return p; });
    if (solo) board.appendChild(solo); // 두 조각보다 위에 그린다
    const movers = solo ? [solo] : pcs;
    const right = D.one === "small" ? (z2 === 0 ? "L" : "R") : "S";
    board.dataset.right = right;
    F.pose("think", "sit");
    let busy = false, shown = false;
    function overlay() {
      if (shown) return Promise.resolve(); shown = true;
      movers.forEach(function (p, i) { setTimeout(function () { if (tok !== scene) return; p.classList.add("over"); put(p, target[i].c[0], target[i].c[1], near(p.rot, target[i].rot)); sfx("whoosh", 0.4); }, calm ? 0 : i * 300); });
      return after(1250, tok).then(function () {
        sfx("pop", 0.7); board.dataset.shown = "1";
        if (right === "S") { board.classList.add("fit"); pcs.forEach(function (p) { pop(p, "landed"); }); } else { pop(solo, "landed"); solo.classList.add("on"); pcs[1].classList.add("extra"); }
      });
    }
    function result() {
      sfx("correct", 0.7); burst(board, 12, BITS); F.pose("cheer", "cheer"); sfx("bark_roni", 0.5);
      say(right === "S" ? "딱 포개졌어! 크기가 똑같아" : "한 조각이 남네! 두 조각이 더 커", right === "S" ? "same" : "more");
      return heard(tok).then(function () { button("다 했다 →", "primary", tell); });
    }
    [["왼쪽", "L"], ["똑같아", "S"], ["오른쪽", "R"]].forEach(function (c) {
      const btn = button(c[0], "w14-opt", function () {
        if (busy) return;
        if (c[1] !== right) {
          btn.disabled = true; sfx("poke", 0.4);
          busy = true;
          if (shown) { heard(tok).then(function () { say("다시 골라 볼까?", "again"); busy = false; }); return; }
          F.pose("point", "run");
          heard(tok).then(function () { say("그럼 같이 해 볼까?", "show"); return overlay(); }).then(function () { return heard(tok); }).then(function () {
            say("다시 골라 볼까?", "again"); F.pose("think", "sit"); busy = false;
          });
          return;
        }
        busy = true; actions.textContent = "";
        heard(tok).then(overlay).then(function () { return after(500, tok); }).then(result);
      });
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const S = SHAPES[cur().play];
    enter(3); eqPics(S); say("왜 그럴까? 말해 줘!", "tell");
    const box = el("div", "why-intro"), dogs = el("div", "dogs w14-dogs");
    dogs.appendChild(img(DOG.think, "why-dog", "도우")); dogs.appendChild(img(ART.round, "w14-intro-tray", "")); dogs.appendChild(img(RON.sit, "why-dog small", "로니")); box.appendChild(dogs);
    box.appendChild(el("p", "why-note", "어른에게: “원은 돌려도 똑같고, 작은 세모 둘을 붙이면 " + (S.kind === "tri" ? "큰 세모가" : "네모가") + " 돼”라고 말하면 성공이에요."));
    stage.appendChild(box);
    K.finish();
    const tok = scene;
    heard(tok).then(function () {
      button("다른 모양으로 한 번 더", "primary", function () { round++; spin(); });
      const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
    });
  }

  intro();
})();
