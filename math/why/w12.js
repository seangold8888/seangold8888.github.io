/* 12주: 어느 수가 더 클까. 보자기 덮인 두 수레를 시소에 올리고, 보자기를 걷어 높은 자리부터 견준다.
   순서: 만지기(보자기 걷기) → 눈으로 맞히기 → 견주기(어디까지 걷어야 알까) → 말하기.
   칸은 왼쪽부터 백 상자(궤짝)·십 상자·낱개. 부등호 기호는 쓰지 않는다. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 12, voice: "voice/w12/" });
  const msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm, DOG = K.DOG, RON = K.RON;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst, josa = K.josa;
  // 한 판: [도우 수레, 로니 수레]. play 만지기, look 눈으로 맞히기, duo 어디까지 걷어야 알까
  const ROUNDS = [
    { play: [301, 299], look: [198, 205], duo: [746, 728] },
    { play: [389, 401], look: [610, 599], duo: [253, 257] },
    { play: [452, 425], look: [548, 548], duo: [499, 601] },
    { play: [367, 369], look: [830, 803], duo: [615, 651] }
  ];
  const PLACE = ["백", "십", "일"], OOPS = "art/w12-ronnie-oops.webp";
  const ITEM = [["art/num-hundred.webp", "art/w05-box.webp", "art/cookie-bone.webp"], ["art/num-hundred.webp", "art/w05-box.webp", "art/cookie-heart.webp"]];
  // 깨닫는 순간에 처음 뜨는 그림은 미리 받아 둔다(늦게 뜨면 연출이 비어 보인다)
  [OOPS, "art/w12-lock.webp", "art/num-hundred-open.webp", DOG.cheer, DOG.think, RON.cheer].forEach(function (src) { const i = new Image(); i.src = src; });
  let round = 0, scene = 0;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function dig(n) { return [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10]; }
  function diffAt(a, b) { const x = dig(a), y = dig(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return i; return 3; }

  // 내레이션 한 줄의 길이(초). 한 줄이 끝나기 전에 다음 줄로 넘어가지 않는다
  const LEN = { start: 2.3, guess: 1.7, mid: 2.04, ronwin: 3.74, flip: 3.31, gap: 2.8, front: 2.62, pick: 2.08, notyet: 2.79, same: 2.87, lock: 2.78, last: 2.06, done: 2.26, look: 3.34, hint: 2.02, right: 3.16, even: 2.92, which: 2.26, duoR: 3.36, tell: 1.88, tip: 2.44 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); if (name) talkEnd = Date.now() + (LEN[name] || 4) * 1000 + 250; }
  function heard() { const tok = scene; return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, calm ? 30 : Math.max(0, talkEnd - Date.now())); }); }

  // 화면이 낮아 세로로 넘치면 무대의 물건을 조금씩 줄여 한 화면에 맞춘다(단계가 바뀌면 처음 크기로)
  let fitK = 1;
  function fit() { const de = document.documentElement; let n = 0; while (de.scrollHeight > window.innerHeight && fitK > 0.45 && n++ < 14) { fitK = Math.max(0.45, fitK - 0.05); stage.style.setProperty("--k", fitK); } }
  function unfit() { fitK = 1; stage.style.setProperty("--k", 1); }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(K.scene.parentNode);
  window.addEventListener("resize", function () { unfit(); fit(); });
  function clear(step, eqOn) { scene++; K.clear(step); unfit(); stage.classList.add("w12-stage"); K.eq.classList.toggle("w12-off", !eqOn); }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function pose(d, src, anim) { d.src = src; d.classList.remove("run", "cheer"); if (anim) again(d, anim); }

  /* 마당: 도우·로니, 시소 위의 두 수레. 수레마다 보자기 덮인 세 칸(백·십·일) */
  function makeYard(a, b, opt) {
    opt = opt || {};
    const nums = [a, b], D = [dig(a), dig(b)];
    const root = el("div", "w12-yard"), top = el("div", "w12-top"), saw = el("div", "w12-saw"), carts = el("div", "w12-carts");
    const dough = img(DOG.sit, "why-dog w12-dough", "도우"), ron = img(RON.sit, "why-dog small w12-ron", "로니");
    top.appendChild(dough); top.appendChild(ron);
    const bays = [[], []], chips = [[], []];
    [0, 1].forEach(function (s) {
      const cart = el("div", "w12-cart " + (s ? "w12-cr" : "w12-cd"));
      for (let p = 0; p < 3; p++) {
        const chip = el("span", "w12-chip w12-c" + p); chip.appendChild(el("small", "", PLACE[p])); chip.appendChild(el("b", "", "?"));
        cart.appendChild(chip); chips[s].push(chip);
      }
      for (let p = 0; p < 3; p++) {
        const most = Math.max(D[0][p], D[1][p]); // 같은 자리의 두 칸은 쌓이는 간격이 같아야 높이로 견줄 수 있다
        const bay = el("button", "w12-bay"), pile = el("span", "w12-pile w12-p" + p);
        [1, 2, 3].forEach(function (c) { pile.style.setProperty("--r" + c, Math.max(1, Math.ceil(most / c))); }); // 한 줄에 c개씩 쌓을 때의 줄 수
        bay.type = "button"; bay.dataset.p = p; bay.setAttribute("aria-label", (s ? "로니 " : "도우 ") + PLACE[p] + " 자리 보자기");
        for (let i = 0; i < D[s][p]; i++) pile.appendChild(img(ITEM[s][p], "w12-it"));
        bay.appendChild(pile); bay.appendChild(img(s ? "art/w12-cloth-red.webp" : "art/w12-cloth-blue.webp", "w12-cloth"));
        cart.appendChild(bay); bays[s].push(bay);
      }
      cart.appendChild(img("art/w12-cart.webp", "w12-wagon"));
      carts.appendChild(cart);
    });
    saw.appendChild(carts); saw.appendChild(img("art/w12-plank.webp", "w12-plank"));
    const pivot = el("div", "w12-pivot"); pivot.appendChild(saw); pivot.appendChild(img("art/w12-fulcrum.webp", "w12-fulc"));
    root.appendChild(top); root.appendChild(pivot);
    const Y = { root: root, top: top, dough: dough, ron: ron, open: [false, false, false], locked: [false, false, false], onTap: null, d: diffAt(a, b) };
    Y.winner = Y.d === 3 ? 0 : (D[0][Y.d] > D[1][Y.d] ? -1 : 1); // -1 도우, 1 로니, 0 같다
    function digit(p) { [0, 1].forEach(function (s) { chips[s][p].lastChild.textContent = D[s][p]; again(chips[s][p], "w12-bump"); }); }
    Y.showDigits = function () { for (let p = 0; p < 3; p++) [0, 1].forEach(function (s) { chips[s][p].lastChild.textContent = D[s][p]; }); };
    // 한 자리의 보자기 두 장을 함께 걷는다
    Y.reveal = function (p, quiet) {
      if (Y.open[p]) return Promise.resolve();
      Y.open[p] = true; sfx("whoosh", quiet ? 0.3 : 0.55);
      [0, 1].forEach(function (s) { bays[s][p].classList.remove("w12-ask", "w12-lockd"); bays[s][p].classList.add("w12-open"); again(bays[s][p].firstChild, "w12-bump"); });
      digit(p);
      return wait(420).then(function () { sfx("pop", 0.5); });
    };
    Y.coverAll = function () {
      for (let p = 0; p < 3; p++) { Y.open[p] = false; Y.locked[p] = false; [0, 1].forEach(function (s) { bays[s][p].classList.remove("w12-open", "w12-lockd", "w12-same", "w12-diff"); const k = bays[s][p].querySelector(".w12-lock"); if (k) k.remove(); }); }
      carts.children[0].classList.remove("w12-won"); carts.children[1].classList.remove("w12-won");
      Y.tilt(0);
    };
    Y.ask = function (ps) { for (let p = 0; p < 3; p++) [0, 1].forEach(function (s) { bays[s][p].classList.toggle("w12-ask", ps.indexOf(p) >= 0 && !Y.open[p] && !Y.locked[p]); }); };
    // 걷은 칸끼리만 견준 값: -1 도우 쪽이 많다, 1 로니 쪽이 많다
    Y.partial = function () { let x = 0, y = 0; for (let p = 0; p < 3; p++) if (Y.open[p]) { x = x * 10 + D[0][p]; y = y * 10 + D[1][p]; } else { x *= 10; y *= 10; } return x === y ? 0 : (x > y ? -1 : 1); };
    // 맨 앞부터 처음 달라지는 칸까지 다 걷혔으면 승부가 났다
    Y.decided = function () { for (let p = 0; p < 3; p++) { if (!Y.open[p]) return false; if (p === Y.d) return true; } return true; };
    Y.allOpen = function () { return Y.open[0] && Y.open[1] && Y.open[2]; };
    Y.dir = 0;
    Y.tilt = function (dir, big) {
      Y.dir = dir; saw.style.setProperty("--tilt", (dir * (big ? 6 : 2)) + "deg"); saw.classList.toggle("w12-slam", !!big);
      if (big) { sfx("thud", 0.9); sfx("m_wood", 0.6); again(root, "w12-shake"); }
    };
    // 남은 보자기에 자물쇠가 걸린다(안 걷어도 된다)
    Y.lockRest = function () {
      let n = 0;
      for (let p = 0; p < 3; p++) if (!Y.open[p]) { Y.locked[p] = true; n++; [0, 1].forEach(function (s) { bays[s][p].classList.remove("w12-ask"); bays[s][p].classList.add("w12-lockd"); bays[s][p].appendChild(img("art/w12-lock.webp", "w12-lock")); }); }
      if (n) sfx("unlock", 0.6); return n;
    };
    Y.unlockAll = function () { for (let p = 0; p < 3; p++) if (Y.locked[p]) { Y.locked[p] = false; [0, 1].forEach(function (s) { bays[s][p].classList.remove("w12-lockd"); const k = bays[s][p].querySelector(".w12-lock"); if (k) k.remove(); }); } };
    Y.mark = function (p, same) { [0, 1].forEach(function (s) { bays[s][p].classList.add(same ? "w12-same" : "w12-diff"); again(chips[s][p], "w12-bump"); }); sfx(same ? "tick" : "note_marimba", 0.7); };
    Y.nope = function (p) { [0, 1].forEach(function (s) { again(bays[s][p], "w12-nope"); }); sfx("poke", 0.5); };
    Y.win = function () {
      if (Y.winner < 0) { pose(dough, DOG.cheer, "cheer"); pose(ron, OOPS); sfx("bark_dough", 0.6); }
      else if (Y.winner > 0) { pose(ron, RON.cheer, "cheer"); pose(dough, DOG.think); sfx("bark_roni", 0.6); }
      else { pose(dough, DOG.cheer, "cheer"); pose(ron, RON.cheer, "cheer"); }
      carts.children[0].classList.toggle("w12-won", Y.winner < 0); carts.children[1].classList.toggle("w12-won", Y.winner > 0);
    };
    Y.bay = function (s, p) { return bays[s][p]; };
    [0, 1].forEach(function (s) { bays[s].forEach(function (bay, p) { bay.addEventListener("click", function () { if (Y.onTap) Y.onTap(p); }); }); });
    if (opt.digits) Y.showDigits();
    return Y;
  }

  // 맨 앞 칸부터 차례로 걷으며 견준다. 처음 달라지는 칸에서 멈춘다
  async function walk(Y, ms) {
    for (let p = 0; p < 3; p++) {
      await Y.reveal(p, true); await wait(ms * 0.5);
      Y.mark(p, p !== Y.d); await wait(ms);
      if (p === Y.d) break;
    }
  }
  // 승부가 났다: 반 박자 멈춘 뒤 시소가 쾅
  async function slam(Y) {
    await wait(550);
    Y.tilt(Y.winner, true); Y.win();
    if (Y.winner) burst(Y.bay(Y.winner < 0 ? 0 : 1, Math.min(Y.d, 2)), 12, ["art/cookie-bone.webp", "art/cookie-heart.webp"]);
    await wait(500);
    return Y.lockRest();
  }

  /* 왜 뒷자리가 많아도 질까: 윗자리 상자 하나(열 칸) 옆에, 진 쪽의 아랫자리를 다 모아 세워 본다. 빈칸이 깜빡인다
     lvl 0: 궤짝 하나(십 상자 10개) 대 십 상자·낱개,  lvl 1: 십 상자 하나(낱개 10개) 대 낱개 */
  async function demo(Y, lvl, n, s) {
    const d = dig(n), panel = el("div", "w12-demo" + (lvl ? " w12-l1" : "")), L = el("div", "w12-dl"), Rr = el("div", "w12-dr"), ck = ITEM[s][2];
    function tray(cls) { const t = el("div", "why-tray " + cls), cells = []; for (let i = 0; i < 10; i++) cells.push(t.appendChild(el("div", "why-cell"))); t.cells = cells; return t; }
    const mini = tray("w12-mini");
    if (lvl === 0) L.appendChild(img("art/num-hundred-open.webp", "w12-open100", "십 상자 10개가 든 큰 상자"));
    else { const full = tray("w12-mini"); full.cells.forEach(function (c) { c.appendChild(img(ITEM[1 - s][2], "w12-it")); }); L.appendChild(img("art/w05-box.webp", "w12-box10")); L.appendChild(full); }
    const rack = lvl === 0 ? tray("w12-rack") : null;
    if (rack) Rr.appendChild(rack);
    Rr.appendChild(mini);
    panel.appendChild(L); panel.appendChild(Rr); Y.top.classList.add("w12-demo-on"); Y.top.insertBefore(panel, Y.ron); fit();
    await wait(600);
    if (rack) for (let i = 0; i < d[1]; i++) { rack.cells[i].appendChild(img("art/w05-box.webp", "w12-it")); sfx("pop", 0.4); await wait(110); }
    for (let i = 0; i < d[2]; i++) { mini.cells[i].appendChild(img(ck, "w12-it")); sfx("pop2", 0.3); await wait(80); }
    await wait(500);
    if (rack) rack.cells.slice(d[1]).forEach(function (c) { c.classList.add("w12-gap"); });
    mini.cells.slice(d[2]).forEach(function (c) { c.classList.add("w12-gap"); });
    sfx("note_marimba", 0.6);
    return panel;
  }
  function demoOff(Y) { const p = Y.top.querySelector(".w12-demo"); if (p) p.remove(); Y.top.classList.remove("w12-demo-on"); unfit(); fit(); }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const r = R().play;
    clear(-1); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "어느 수가 더 클까?");
    title.appendChild(el("b", "", josa(r[0], "과", "와") + " " + r[1])); box.appendChild(title);
    const dogs = el("div", "dogs"); dogs.appendChild(img(DOG.point, "why-dog w12-dough", "도우")); dogs.appendChild(img(RON.run, "why-dog small w12-ron run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 보자기 걷기. 첫 판은 맨 뒤부터(일부러 속는다), 다음 판부터는 고른 칸부터 */
  function play() {
    const r = R().play, first = round % ROUNDS.length === 0;
    clear(0);
    const Y = makeYard(r[0], r[1]); stage.appendChild(Y.root);
    let busy = true, over = false, step = 0; // 첫 판의 순서: 일(2) → 십(1) → 백(0). over: 승부가 난 뒤
    function lockedTap(p) { if (Y.locked[p]) { Y.nope(p); msg.textContent = "안 걷어도 알아!"; } }
    function next() { button("눈으로 맞히기 →", "primary", look); }

    async function firstRound(p) {
      const want = [2, 1, 0][step];
      if (p !== want) { Y.nope(p); return; }
      busy = true; Y.ask([]);
      await Y.reveal(p);
      if (step === 0) {
        Y.tilt(Y.partial()); pose(Y.ron, RON.run, "run");
        await wait(700); say("누가 더 많을 것 같아?", "guess"); await wait(400);
        ["도우", "로니"].forEach(function (name) {
          button(name, "w12-opt", async function () {
            if (step !== 0) return; step = 1; actions.textContent = "";
            await heard(); say("가운데 보자기도 걷어 봐!", "mid"); pose(Y.dough, DOG.point);
            await heard(); Y.ask([1]); busy = false;
          });
        });
        return;
      }
      if (step === 1) {
        step = 2; Y.tilt(Y.partial()); pose(Y.ron, RON.cheer, "cheer"); sfx("bark_roni", 0.5); pose(Y.dough, DOG.think);
        await wait(600); say("로니가 이긴 걸까? 맨 앞도 걷어 봐!", "ronwin");
        await heard(); Y.ask([0]); busy = false;
        return;
      }
      step = 3;
      await slam(Y); say("쾅! 앞 칸에서 시소가 뒤집혔어!", "flip");
      await heard(); await wait(500);
      button("왜 그럴까?", "primary", async function () {
        actions.textContent = "";
        await demo(Y, 0, r[1], 1);
        say("다 모아도 상자 하나가 안 돼!", "gap"); pose(Y.dough, DOG.point);
        await heard(); await wait(900);
        demoOff(Y); say("맨 앞 큰 상자가 많으면 이겨!", "front"); Y.win(); sfx("fanfare", 0.6); burst(Y.bay(0, 0), 14);
        await heard(); next();
      });
    }

    async function freeRound(p) {
      busy = true; Y.ask([]);
      const before = Y.dir;
      await Y.reveal(p);
      if (Y.decided()) {
        over = true;
        const left = await slam(Y);
        if (left) say("벌써 끝났어! 뒤는 안 봐도 돼.", "lock");
        else if (Y.d === 2) say("끝까지 걷어서 알았어!", "last");
        else if (before && before !== Y.winner) say("쾅! 앞 칸에서 시소가 뒤집혔어!", "flip");
        else if (Y.d === 0) say("맨 앞 큰 상자가 많으면 이겨!", "front");
        else say("이제 알았어! 다 걷었네.", "done");
        sfx("fanfare", 0.5);
        await heard(); await wait(400);
        if (left) button("나머지도 볼까?", "", async function () {
          actions.textContent = ""; Y.unlockAll();
          for (let q = 0; q < 3; q++) if (!Y.open[q]) { await Y.reveal(q, true); await wait(350); }
          msg.textContent = "다 봐도 그대로야!"; await wait(900); next();
        });
        next();
        return;
      }
      Y.tilt(Y.partial());
      await wait(500);
      // 앞 칸이 아직 덮여 있으면 모른다. 앞에서부터 걷은 칸이 똑같으면 다음 칸으로
      let lead = true; for (let q = 0; q < p; q++) if (!Y.open[q]) lead = false;
      if (lead) { Y.mark(p, true); say("여기는 똑같아! 다음 칸을 봐.", "same"); pose(Y.dough, DOG.point); }
      else { say("아직 몰라! 앞 칸이 남았어.", "notyet"); pose(Y.dough, DOG.think); pose(Y.ron, Y.dir > 0 ? RON.run : RON.sit, Y.dir > 0 ? "run" : ""); }
      await heard(); Y.ask([0, 1, 2]); busy = false;
    }

    Y.onTap = function (p) { if (over) { lockedTap(p); return; } if (busy || Y.open[p]) return; if (first) firstRound(p); else freeRound(p); };
    (async function () {
      const tok = scene;
      if (first) { say("맨 뒤 보자기부터 걷어 봐!", "start"); pose(Y.dough, DOG.point); pose(Y.ron, RON.sit); await heard(); if (tok !== scene) return; Y.ask([2]); }
      else { say("어느 보자기부터 걷을까?", "pick"); pose(Y.dough, DOG.think); pose(Y.ron, RON.run, "run"); await heard(); if (tok !== scene) return; Y.ask([0, 1, 2]); }
      busy = false;
    })();
  }

  /* 2부: 걷지 않고 눈으로 맞히기. 수는 딱지에 보이고 보자기는 덮여 있다 */
  function look() {
    const r = R().look;
    clear(1); say("걷지 말고 수만 봐! 누가 더 많을까?", "look");
    const Y = makeYard(r[0], r[1], { digits: true }); stage.appendChild(Y.root); pose(Y.dough, DOG.think);
    let shown = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (b) { b.disabled = on || b.dataset.wrong === "1"; }); }
    [["도우", -1], ["똑같아", 0], ["로니", 1]].forEach(function (c) {
      const btn = button(c[0], "w12-opt", async function () {
        if (busy) return;
        if (c[1] !== Y.winner) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (shown) { msg.textContent = "앞 칸부터 다시 봐!"; return; }
          // 틀리면 맨 앞 칸부터 걷어 견주고, 아랫자리를 다 모아도 상자 하나가 안 되는 것을 보여 준 뒤 다시 묻는다
          shown = true; busy = true; lock(true); await heard();
          say("맨 앞 칸부터 비교해 볼까?", "hint"); pose(Y.dough, DOG.point);
          await wait(900); await walk(Y, 800); await heard();
          if (Y.d < 2) { const loser = Y.winner < 0 ? 1 : 0; await demo(Y, Y.d, r[loser], loser); say("다 모아도 상자 하나가 안 돼!", "gap"); await heard(); await wait(700); demoOff(Y); }
          say("누가 더 많을 것 같아?", "guess"); pose(Y.dough, DOG.think); busy = false; lock(false);
          return;
        }
        busy = true; actions.textContent = ""; await heard();
        if (!shown) await walk(Y, 500);
        await slam(Y); sfx("correct", 0.7);
        if (Y.winner) say("맞아! 맨 앞자리부터 보면 돼.", "right"); else { say("끝까지 똑같아! 둘은 같은 수야.", "even"); burst(msg, 10); }
        await heard(); await wait(300);
        button("하나 더 →", "primary", duo);
      });
      btns.push(btn);
    });
  }

  /* 3부: 견주기. 두 수를 자리끼리 견줘, 어느 자리까지 걷어야 알 수 있는지 고른다 */
  function duo() {
    const r = R().duo;
    clear(2); say("어디까지 걷어야 알 수 있을까?", "which");
    const Y = makeYard(r[0], r[1], { digits: true }); stage.appendChild(Y.root); pose(Y.dough, DOG.think); pose(Y.ron, RON.run, "run");
    let shown = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (b) { b.disabled = on || b.dataset.wrong === "1"; }); }
    ["백 자리만", "십 자리까지", "일 자리까지"].forEach(function (label, i) {
      const btn = button(label, "w12-opt w12-opt3", async function () {
        if (busy) return;
        if (i !== Y.d) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (shown) { msg.textContent = "처음 달라지는 칸은?"; return; }
          // 틀리면 앞에서부터 걷어 시소가 어디서 기우는지 보여 주고, 보자기를 다시 덮은 뒤 같은 물음을 묻는다
          shown = true; busy = true; lock(true); await heard();
          say("맨 앞 칸부터 비교해 볼까?", "hint"); pose(Y.dough, DOG.point); pose(Y.ron, RON.sit);
          await wait(900); await walk(Y, 800); await heard(); await slam(Y);
          say("바로 이 칸에서 시소가 기울었어!", "tip"); await heard(); await wait(700);
          Y.coverAll(); pose(Y.dough, DOG.think); pose(Y.ron, RON.sit); sfx("whoosh", 0.4);
          await wait(500); say("어디까지 걷어야 알 수 있을까?", "which"); busy = false; lock(false);
          return;
        }
        busy = true; actions.textContent = ""; await heard();
        await walk(Y, 500); await slam(Y);
        say("맞아! 다른 칸이 나오면 거기서 끝이야.", "duoR"); sfx("correct", 0.7); burst(msg, 10);
        await heard(); await wait(300);
        button("다 했다 →", "primary", tell);
      });
      btns.push(btn);
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R().play, d = diffAt(r[0], r[1]), w = dig(r[0])[d] > dig(r[1])[d] ? 0 : 1, big = r[w], small = r[1 - w], x = dig(big)[d], y = dig(small)[d];
    clear(3, true); K.setEq([[String(big), "w12-big"], [String(small), "w12-small"]]); say("왜 그럴까? 말해 줘!", "tell");
    const box = el("div", "why-intro w12-tell"), dogs = el("div", "dogs");
    dogs.appendChild(img(w ? DOG.think : DOG.cheer, "why-dog w12-dough", "도우")); dogs.appendChild(img(w ? RON.cheer : RON.sit, "why-dog small w12-ron", "로니")); box.appendChild(dogs);
    const head = ["", "백의 자리는 같고, ", "백의 자리와 십의 자리는 같고, "][d];
    box.appendChild(el("p", "why-note", "어른에게: “" + head + PLACE[d] + "의 자리가 " + x + "인 " + josa(big, "이", "가") + " " + y + "인 " + small + "보다 커”라고 말하면 성공이에요."));
    stage.appendChild(box);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
