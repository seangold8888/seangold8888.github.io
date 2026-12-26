/* 15주: 두 자리 받아올림. 낱개는 용수철 접시에 9개까지만 올라간다. 열 번째가 올라가면 뿅! 열 개가 십 상자로 포장되어 상자 줄로 건너간다.
   순서: 만지기(상자는 상자 줄로, 낱개는 접시로) → 눈으로 맞히기 → 견주기(어디서 새 상자가 생길까) → 말하기(세로셈은 여기서 한 번만).
   십 상자는 5주와 같은 그림(art/w05-box.webp), 낱개는 3주와 같은 과자. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 15, voice: "voice/w15/" });
  const msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm, DOG = K.DOG, RON = K.RON;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const WOW = { d: "art/w15-dough-wow.webp", r: "art/w15-ronnie-wow.webp" };
  // 한 판: 직접 옮길 식, 눈으로 맞힐 식과 보기 셋(받아올림을 빼먹은 수·정답·자리마다 따로 붙여 쓴 수), 견줄 두 식
  const ROUNDS = [
    { play: [27, 16], look: [36, 18], opts: [44, 54, 414], duo: [[27, 16], [23, 16]] },
    { play: [38, 25], look: [45, 27], opts: [72, 62, 612], duo: [[34, 25], [38, 25]] },
    { play: [47, 38], look: [28, 34], opts: [512, 52, 62], duo: [[47, 38], [45, 26]] }
  ];
  let round = Math.max(0, parseInt(new URLSearchParams(location.search).get("r"), 10) || 0), scene = 0; // ?r=1 이면 둘째 판부터(검사용)
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function S(n) { return String(n); }

  // 내레이션: [화면 글, 줄 길이(초)]. kit 의 speak 는 앞 줄을 바로 끊으므로, 화면이 스스로 잇는 줄은 앞 줄이 끝난 뒤에 말한다
  const LINE = {
    guess: ["상자는 모두 몇 개가 될까?", 2.31], boxes: ["상자를 상자 줄로 옮겨 봐!", 2.86], push: ["낱개는 접시에 밀어 봐!", 2.27],
    pop: ["뿅! 열 개가 상자로 변신!", 3.57], more: ["어? 상자가 하나 더 생겼네!", 2.72], look: ["밀지 말고 눈으로 맞혀 봐!", 2.39],
    hint: ["접시에 올려 볼까?", 1.72], spill: ["열 개는 상자로! 모두 몇 개?", 4.03], again: ["상자 줄을 다시 세어 봐!", 2.02],
    right: ["맞아! 열 개는 상자 쪽으로!", 3.83], which: ["어디서 새 상자가 생길까?", 2.62], duoR: ["맞아! 열 개 모이면 상자!", 3.44], tell: ["왜 그럴까? 말해 줘!", 1.98]
  };
  let talkEnd = 0;
  function speakFor(text, name, secs) { K.say(text, name); talkEnd = Date.now() + secs * 1000 + 250; }
  function line(name) { speakFor(LINE[name][0], name, LINE[name][1]); }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 지금 나오는 줄이 끝날 때까지(움직임 줄임 화면에서도 소리는 실제 길이만큼 기다린다)
  function heard(tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, Math.max(0, talkEnd - Date.now())); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }

  // 화면이 낮아 세로로 넘치면 무대의 물건을 조금씩 줄여 한 화면에 맞춘다(단계가 바뀌면 처음 크기로)
  let fitK = 1;
  function fit() { const de = document.documentElement; let n = 0; while (de.scrollHeight > window.innerHeight && fitK > 0.45 && n++ < 14) { fitK = Math.max(0.45, fitK - 0.05); stage.style.setProperty("--k", fitK); } }
  function unfit() { fitK = 1; stage.style.setProperty("--k", 1); }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(K.scene.parentNode);
  window.addEventListener("resize", function () { unfit(); fit(); });
  function enter(step, eqOn) { scene++; K.clear(step); unfit(); stage.classList.add("w15-stage"); K.eq.classList.toggle("w15-off", !eqOn); return scene; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function setDog(d, src, anim) { if (!d) return; d.src = src; d.classList.remove("run", "cheer"); if (anim) again(d, anim); }
  // 자리를 옮긴 조각이 옛 자리에서 새 자리로 날아온다
  function flip(n, from, ms) {
    if (calm || !n.animate) return Promise.resolve();
    const to = n.getBoundingClientRect(), s = to.width ? from.width / to.width : 1;
    return n.animate([{ transformOrigin: "0 0", transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + s + ")" }, { transformOrigin: "0 0", transform: "none" }], { duration: ms, easing: "cubic-bezier(.3,.8,.4,1)" }).finished.catch(function () {});
  }

  // 접시 위 아홉 자리(뒤에서 앞으로)와 넘치는 열 번째 자리. 접시 그림 크기에 대한 %
  const SPOTS = [[30, 31], [50, 28], [70, 31], [26, 52], [50, 50], [74, 52], [30, 73], [50, 75], [70, 73], [50, 40]];

  /* 식 하나의 판: 도우 줄(상자 + 뼈다귀 낱개), 로니 줄(상자 + 하트 낱개), 아래에 상자 줄(초록 깔개)과 용수철 접시.
     상자 자리는 왼쪽, 낱개 자리는 오른쪽이라 두 자리 수의 자리와 같다. opt.mini 는 견주기용 작은 판 */
  function makeBoard(a, b, opt) {
    opt = opt || {};
    const root = el("div", "w15-board" + (opt.mini ? " w15-mini" : "")), body = el("div", "w15-body");
    if (opt.mini) root.appendChild(el("p", "w15-label", a + " + " + b));
    root.appendChild(body); root.setAttribute("aria-label", a + " + " + b);
    const rows = [], boxesLeft = [], loose = [], vol = opt.mini ? 0.4 : 1;
    let D = null, Rn = null, onMat = 0, onPlate = [], busy = false, enabled = false, done = false;
    [[a, "art/cookie-bone.webp", "도우"], [b, "art/cookie-heart.webp", "로니"]].forEach(function (v, i) {
      const row = el("div", "w15-row"), tens = el("div", "w15-tens"), ones = el("div", "w15-ones"), t = Math.floor(v[0] / 10), l = v[0] % 10;
      if (!opt.mini) {
        const who = el("div", "w15-who" + (i ? " w15-wb" : "")), d = i ? img(RON.sit, "why-dog small w15-ron", "로니") : img(DOG.sit, "why-dog w15-dough", "도우");
        who.appendChild(d); who.appendChild(el("span", "w15-num", S(v[0]))); row.appendChild(who); if (i) Rn = d; else D = d;
      }
      tens.setAttribute("role", "button"); tens.tabIndex = 0; tens.setAttribute("aria-label", v[2] + " 상자 " + t + "개");
      ones.setAttribute("aria-label", v[2] + " 낱개 " + l + "개");
      for (let k = 0; k < t; k++) { const bx = img("art/w05-box.webp", "w15-box", "과자 10개 상자"); tens.appendChild(bx); boxesLeft.push(bx); }
      for (let k = 0; k < l; k++) { const c = img(v[1], "w15-ck"); ones.appendChild(c); loose.push(c); }
      row.appendChild(tens); row.appendChild(ones); body.appendChild(row); rows.push({ tens: tens, ones: ones });
    });
    function tag(name, cls) { const p = el("p", "w15-tag " + cls), n = el("b", "", "0"); p.appendChild(el("span", "", name)); p.appendChild(n); p.num = n; return p; }
    const res = el("div", "w15-row w15-res"), colG = el("div", "w15-col"), colY = el("div", "w15-col");
    const mat = el("div", "w15-mat"), tagG = tag("상자", "w15-tg"), tagY = tag("낱개", "w15-ty");
    const plate = el("div", "w15-plate"), dish = el("div", "w15-dish");
    mat.setAttribute("aria-label", "상자 줄"); plate.setAttribute("role", "button"); plate.tabIndex = 0; plate.setAttribute("aria-label", "용수철 접시");
    if (Math.floor(a / 10) + Math.floor(b / 10) + 1 > 4) mat.classList.add("w15-two");
    plate.appendChild(img("art/w15-spring.webp", "w15-spring")); dish.appendChild(img("art/w15-plate.webp", "w15-dish-img")); plate.appendChild(dish);
    colG.appendChild(mat); colG.appendChild(tagG); colY.appendChild(plate); colY.appendChild(tagY);
    if (!opt.mini) res.appendChild(el("div", "w15-who"));
    res.appendChild(colG); res.appendChild(colY); body.appendChild(res);

    const board = { root: root, onPop: null, onDone: null, onStep: null, carried: false };
    function setTags() { tagG.num.textContent = onMat; tagY.num.textContent = onPlate.length; }
    function sink() { plate.style.setProperty("--n", onPlate.length); dish.classList.toggle("w15-strain", onPlate.length === 9); }
    // 지금 만질 것이 반짝인다: 상자가 남았으면 상자, 다 옮겼으면 낱개와 접시
    function hint() {
      const on = enabled && !busy;
      rows.forEach(function (r) {
        r.tens.classList.toggle("w15-ask", on && !!r.tens.querySelector(".w15-box"));
        r.ones.classList.toggle("w15-ask", on && !boxesLeft.length && !!r.ones.querySelector(".w15-ck"));
      });
    }
    function changed() {
      hint();
      if (!loose.length && !boxesLeft.length && !busy) { if (!done) { done = true; if (board.onDone) board.onDone(); } }
      else if (board.onStep) board.onStep();
    }
    function nope(n) { again(n, "w15-nope"); sfx("poke", 0.4 * vol); }
    // 상자 하나가 상자 줄로
    function moveBox(bx) {
      const i = boxesLeft.indexOf(bx); if (i < 0) return;
      boxesLeft.splice(i, 1); const from = bx.getBoundingClientRect();
      bx.parentNode.replaceChild(el("span", "w15-gap w15-gbx"), bx); mat.appendChild(bx); onMat++;
      flip(bx, from, 360); sfx("m_wood", 0.6 * vol); setTags(); again(tagG, "w15-bump"); changed();
    }
    // 낱개 하나가 접시로. 열 번째면 뿅! (끝나면 풀리는 약속을 돌려준다)
    function moveLoose(c) {
      const i = loose.indexOf(c); if (i < 0 || busy) return Promise.resolve();
      loose.splice(i, 1); const from = c.getBoundingClientRect(), p = SPOTS[onPlate.length];
      c.style.translate = ""; c.classList.remove("w15-drag"); c.parentNode.replaceChild(el("span", "w15-gap"), c);
      c.style.left = p[0] + "%"; c.style.top = p[1] + "%"; c.classList.add("w15-on"); dish.appendChild(c); onPlate.push(c);
      sink(); setTags(); again(tagY, "w15-bump"); sfx("pop", 0.6 * vol); flip(c, from, 240);
      if (onPlate.length < 10) { changed(); return Promise.resolve(); }
      return pop();
    }
    // 깨닫는 순간: 반 박자 멈췄다가 용수철이 튀어 오르고, 열 개가 빈 상자로 들어가 리본이 묶인 뒤 상자 줄로 날아간다
    async function pop() {
      busy = true; hint(); tagY.classList.add("w15-over");
      await wait(320); dish.classList.remove("w15-strain"); plate.classList.add("w15-hold");
      await wait(520);
      plate.classList.remove("w15-hold"); plate.classList.add("w15-pop"); sfx("trampoline", 0.7 * vol); sfx("whoosh", 0.5 * vol);
      const pack = el("div", "w15-pack"), open = img("art/w15-box-open.webp", "w15-box w15-open"); pack.appendChild(open); plate.appendChild(pack);
      const take = onPlate; onPlate = []; plate.style.setProperty("--n", 0);
      if (!calm && open.animate) {
        const t = pack.getBoundingClientRect();
        take.forEach(function (c, i) {
          const q = c.getBoundingClientRect(), dx = t.left + t.width / 2 - q.left - q.width / 2, dy = t.top + t.height * 0.45 - q.top - q.height / 2;
          c.animate([{ transform: "none" }, { transform: "translate(" + dx * 0.4 + "px," + (dy - 40) + "px) rotate(120deg)", offset: 0.55 }, { transform: "translate(" + dx + "px," + dy + "px) rotate(240deg) scale(.45)", opacity: 0.2 }], { duration: 430, delay: i * 28, easing: "ease-in", fill: "forwards" });
        });
      }
      await wait(760);
      take.forEach(function (c) { c.remove(); });
      const bx = img("art/w05-box.webp", "w15-box w15-shut", "과자 10개 상자"); pack.replaceChild(bx, open);
      sfx("unlock", 0.8 * vol); sfx("sparkle", 0.5 * vol); if (!opt.mini) burst(pack, 12);
      tagY.classList.remove("w15-over"); setTags(); again(tagY, "w15-bump");
      if (board.onPop) board.onPop();
      await wait(opt.mini ? 800 : 1300);
      const from = bx.getBoundingClientRect(); bx.classList.remove("w15-shut"); bx.classList.add("w15-new"); mat.appendChild(bx); pack.remove(); onMat++; sfx("whoosh", 0.5 * vol);
      await flip(bx, from, 480);
      setTags(); again(tagG, "w15-bump"); sfx("note_marimba", 0.7 * vol); plate.classList.remove("w15-pop"); board.carried = true;
      busy = false; // 상자가 도착하면 남은 낱개를 바로 누를 수 있다
      await wait(300);
      changed();
    }

    // 손: 상자 자리를 누르면 상자 하나가, 낱개를 누르거나 끌어 접시에 놓으면 낱개 하나가 간다. 접시를 눌러도 다음 낱개가 온다
    rows.forEach(function (r) {
      function tapTens() { if (!enabled) { nope(r.tens); return; } const all = r.tens.querySelectorAll(".w15-box"); if (all.length) moveBox(all[all.length - 1]); }
      r.tens.addEventListener("click", tapTens);
      r.tens.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapTens(); } });
      let drag = null;
      function near(x, y) {
        let best = null, bd = 1e9;
        r.ones.querySelectorAll(".w15-ck").forEach(function (c) { const q = c.getBoundingClientRect(), d = Math.hypot(x - q.left - q.width / 2, y - q.top - q.height / 2); if (d < bd) { bd = d; best = c; } });
        return best;
      }
      r.ones.addEventListener("pointerdown", function (e) {
        if (!enabled) { nope(r.ones); return; }
        if (busy || drag) return;
        const c = near(e.clientX, e.clientY); if (!c) return;
        drag = { c: c, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
        try { r.ones.setPointerCapture(e.pointerId); } catch (err) {}
      });
      r.ones.addEventListener("pointermove", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 10) return;
        if (!drag.moved) { drag.moved = true; drag.c.classList.add("w15-drag"); sfx("tap", 0.3); }
        drag.c.style.translate = dx + "px " + dy + "px";
      });
      function drop(e, cancel) {
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag, c = d.c; drag = null; c.classList.remove("w15-drag");
        if (!d.moved) { if (!cancel && !busy) moveLoose(c); return; }
        const q = plate.getBoundingClientRect(), pad = 30, over = !cancel && !busy && e.clientX > q.left - pad && e.clientX < q.right + pad && e.clientY > q.top - pad * 2 && e.clientY < q.bottom + pad;
        if (over) { moveLoose(c); return; }
        const from = c.getBoundingClientRect(); c.style.translate = ""; flip(c, from, 300); sfx("poke", 0.5);
      }
      r.ones.addEventListener("pointerup", function (e) { drop(e, false); });
      r.ones.addEventListener("pointercancel", function (e) { drop(e, true); });
    });
    function tapPlate() { if (!enabled) { nope(plate); return; } if (!busy && loose.length) moveLoose(loose[0]); }
    plate.addEventListener("click", tapPlate);
    plate.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapPlate(); } });

    board.enable = function () { enabled = true; hint(); };
    board.boxesLeft = function () { return boxesLeft.length; };
    board.looseLeft = function () { return loose.length; };
    board.busy = function () { return busy; };
    board.pose = function (d, r) {
      if (d) setDog(D, d === "wow" ? WOW.d : DOG[d], d === "cheer" ? "cheer" : "");
      if (r) setDog(Rn, r === "wow" ? WOW.r : RON[r], r === "cheer" ? "cheer" : (r === "run" ? "run" : ""));
    };
    board.bump = function () { again(tagG, "w15-bump"); again(tagY, "w15-bump"); };
    board.win = function () { root.classList.add("w15-win"); };
    // 화면이 스스로 옮겨 보여 준다: 상자는 상자 줄로, 낱개는 하나씩 접시로(열 번째에서 뿅)
    board.auto = async function () {
      enabled = false; hint();
      while (boxesLeft.length) { moveBox(boxesLeft[0]); await wait(opt.mini ? 150 : 210); }
      await wait(260);
      while (loose.length) { await moveLoose(loose[0]); await wait(125); }
      if (onPlate.length === 9) { await wait(1100); dish.classList.remove("w15-strain"); again(dish, "w15-safe"); sfx("pop2", 0.4); } // 아홉 개: 낑낑대다가 버틴다
      await wait(350);
    };
    setTags();
    return board;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const r = R(); enter(-1); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", r.play[0] + " + " + r.play[1])); box.appendChild(title);
    const dogs = el("div", "dogs"); dogs.appendChild(img(DOG.point, "why-dog w15-dough", "도우")); dogs.appendChild(img(RON.run, "why-dog small w15-ron run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 먼저 상자가 몇 개가 될지 골라 보고, 상자는 상자 줄로, 낱개는 접시로 옮긴다 */
  function play() {
    const r = R(), a = r.play[0], b = r.play[1], N = a + b, T = Math.floor(N / 10), L = N % 10, tok = enter(0, true);
    setEq([S(a), "+", S(b)]);
    const B = makeBoard(a, b); stage.appendChild(B.root); B.pose("think", "sit"); fit();
    line("guess");
    // 맞았는지는 말하지 않는다. 손으로 옮겨 보면 알게 된다
    [T - 1, T].forEach(function (n) {
      button(n + "개", "w15-opt", function () { if (tok !== scene) return; actions.textContent = ""; B.enable(); B.pose("point", "run"); line("boxes"); told.boxes = 1; });
    });
    const told = {}; let waiting = false;
    function want() { return B.boxesLeft() ? (B.looseLeft() ? "" : "boxes") : (B.looseLeft() ? "push" : ""); }
    // 상자를 다 옮기면 낱개를, 낱개만 먼저 다 옮기면 상자를 다시 알려 준다(앞 줄이 끝난 뒤에)
    B.onStep = function () {
      if (!want() || waiting) return;
      waiting = true;
      heard(tok).then(function () {
        waiting = false; const w = want(); if (!w || B.busy() || msg.textContent === LINE[w][0]) return;
        if (told[w]) msg.textContent = LINE[w][0]; else { told[w] = 1; line(w); }
      });
    };
    B.onPop = function () { line("pop"); B.pose("wow", "wow"); sfx("bark_roni", 0.5); after(1500, tok).then(function () { B.pose("cheer", "cheer"); }); };
    B.onDone = async function () {
      await heard(tok); line("more"); B.bump(); B.pose("point", "sit");
      await rest(400, tok); button("모두 몇 개?", "primary", total);
    };
    async function total() {
      actions.textContent = ""; B.bump(); sfx("pop", 0.6);
      await after(600, tok); // 반 박자 멈춤
      setEq([S(a), "+", S(b), "=", [S(T), "w15-eg"], [S(L), "w15-ey"]]); again(K.eq, "w15-big"); sfx("fanfare", 0.6); burst(K.eq, 16); B.pose("cheer", "cheer");
      speakFor(T * 10 + "하고 " + L + ", 그래서 " + N + "!", "sum" + N, 3.75);
      await rest(700, tok); button("눈으로 맞히기 →", "primary", look);
    }
  }

  /* 2부: 옮기지 않고 눈으로 맞히기. 틀리면 화면이 스스로 옮겨 보여 준 뒤 다시 묻는다 */
  function look() {
    const r = R(), a = r.look[0], b = r.look[1], n = a + b, tok = enter(1, true);
    setEq([S(a), "+", S(b)]); line("look");
    const B = makeBoard(a, b); stage.appendChild(B.root); B.pose("think", "sit"); fit();
    let shown = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (x) { x.disabled = on || x.dataset.wrong === "1"; }); }
    r.opts.forEach(function (v) {
      const btn = button(S(v), "w15-opt", async function () {
        if (busy || tok !== scene) return;
        if (v !== n) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (shown) { line("again"); B.bump(); return; }
          shown = true; busy = true; lock(true); line("hint"); B.pose("point", "run");
          B.onPop = function () { B.pose("wow", "wow"); };
          await after(700, tok); await B.auto(); await heard(tok);
          line("spill"); B.bump(); B.pose("think", "sit"); busy = false; lock(false);
          return;
        }
        busy = true; actions.textContent = "";
        if (!shown) { B.pose("point", "run"); await B.auto(); }
        B.bump(); await after(500, tok);
        setEq([S(a), "+", S(b), "=", [S(Math.floor(n / 10)), "w15-eg"], [S(n % 10), "w15-ey"]]); again(K.eq, "w15-big");
        line("right"); B.pose("cheer", "cheer"); sfx("correct", 0.7); burst(K.eq, 10);
        await rest(700, tok); button("하나 더 →", "primary", duo);
      });
      btns.push(btn);
    });
  }

  /* 3부: 두 식 견주기. 어느 쪽 접시에서 새 상자가 생길까(낱개가 열 개가 되는 쪽) */
  function duo() {
    const r = R(), x = r.duo[0], y = r.duo[1], tok = enter(2, false);
    const cx = x[0] % 10 + x[1] % 10 >= 10, cy = y[0] % 10 + y[1] % 10 >= 10, right = cx && cy ? 0 : (cx ? -1 : 1);
    stage.classList.add("w15-duo"); line("which");
    const A = makeBoard(x[0], x[1], { mini: true }), B = makeBoard(y[0], y[1], { mini: true }), dogs = el("div", "w15-dogs");
    const D = img(DOG.think, "why-dog w15-dough", "도우"), Rn = img(RON.sit, "why-dog small w15-ron", "로니");
    dogs.appendChild(D); dogs.appendChild(Rn); stage.appendChild(A.root); stage.appendChild(dogs); stage.appendChild(B.root); fit();
    let shown = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (b2) { b2.disabled = on || b2.dataset.wrong === "1"; }); }
    function run() { shown = true; return Promise.all([A.auto(), B.auto()]); }
    [[x[0] + " + " + x[1], -1], ["둘 다", 0], [y[0] + " + " + y[1], 1]].forEach(function (c) {
      const btn = button(c[0], "w15-opt", async function () {
        if (busy || tok !== scene) return;
        if (c[1] !== right) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (shown) return;
          busy = true; lock(true); line("hint"); setDog(D, DOG.point); setDog(Rn, RON.run, "run");
          await after(700, tok); await run(); await heard(tok);
          line("which"); setDog(D, DOG.think); setDog(Rn, RON.sit); busy = false; lock(false);
          return;
        }
        busy = true; actions.textContent = "";
        if (!shown) { setDog(D, DOG.point); setDog(Rn, RON.run, "run"); await run(); }
        await after(450, tok);
        if (cx) A.win(); if (cy) B.win();
        line("duoR"); sfx("correct", 0.7); burst(msg, 10); setDog(D, DOG.cheer, "cheer"); setDog(Rn, RON.cheer, "cheer");
        await rest(700, tok); button("다 했다 →", "primary", tell);
      });
      btns.push(btn);
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인). 세로셈은 여기서 한 번만 곁들인다 */
  function tell() {
    const r = R(), a = r.play[0], b = r.play[1], N = a + b, la = a % 10, lb = b % 10, tok = enter(3, false);
    line("tell");
    const box = el("div", "why-intro w15-tell"), dogs = el("div", "dogs"), v = el("div", "w15-vert"), carry = el("span", "w15-carry");
    v.setAttribute("role", "img"); v.setAttribute("aria-label", a + " + " + b + " = " + N + " 세로셈");
    carry.appendChild(img("art/w05-box.webp", "")); carry.appendChild(el("i", "", "1"));
    function cell(t, cls) { v.appendChild(el("span", cls || "", t)); }
    cell(""); v.appendChild(carry); cell("");
    cell(""); cell(S(Math.floor(a / 10))); cell(S(la));
    cell("+"); cell(S(Math.floor(b / 10))); cell(S(lb));
    v.appendChild(el("hr"));
    cell(""); cell(S(Math.floor(N / 10)), "w15-vg"); cell(S(N % 10), "w15-vy");
    dogs.appendChild(img(DOG.think, "why-dog w15-dough", "도우")); dogs.appendChild(v); dogs.appendChild(img(RON.sit, "why-dog small w15-ron", "로니")); box.appendChild(dogs);
    box.appendChild(el("p", "why-note", "어른에게: “낱개 " + la + "개와 " + lb + "개를 모으면 " + (la + lb) + "개, 그중 10개가 상자 하나가 돼서 상자 " + Math.floor(N / 10) + "개와 낱개 " + N % 10 + "개”라고 말하면 성공이에요."));
    stage.appendChild(box); fit();
    button("다른 수로 한 번 더", "primary", function () { if (tok !== scene) return; round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
