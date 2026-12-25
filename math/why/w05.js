/* 5주: 십과 일. 낱개 10개가 모이면 상자 하나, 상자 수와 낱개 수가 두 자리 수의 앞자리와 뒷자리.
   순서: 만지기(상자에 담기) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 5, voice: "voice/w05/" });
  const msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm, DOG = K.DOG, RON = K.RON;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, say = K.say, setEq = K.setEq, button = K.button, burst = K.burst;
  const CKS = ["art/cookie-bone.webp", "art/cookie-heart.webp"]; // 판마다 쿠키 모양을 바꾼다
  // 한 판: 직접 담을 수, 눈으로 맞힐 [상자, 낱개], 견줄 두 묶음 [상자, 낱개]
  const ROUNDS = [
    { play: 34, look: [2, 6], duo: [[2, 5], [5, 2]] },
    { play: 26, look: [4, 3], duo: [[4, 1], [1, 4]] },
    { play: 43, look: [1, 7], duo: [[2, 3], [3, 2]] },
    { play: 17, look: [3, 1], duo: [[3, 1], [2, 9]] }
  ];
  let round = 0;
  function R() { return ROUNDS[round % ROUNDS.length]; }

  // 화면이 낮아 세로로 넘치면 무대의 물건을 조금씩 줄여 한 화면에 맞춘다(단계가 바뀌면 처음 크기로)
  let fitK = 1;
  function fit() { const de = document.documentElement; let n = 0; while (de.scrollHeight > window.innerHeight && fitK > 0.5 && n++ < 12) { fitK = Math.max(0.5, fitK - 0.05); stage.style.setProperty("--k", fitK); } }
  function unfit() { fitK = 1; stage.style.setProperty("--k", 1); }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(K.scene.parentNode);
  window.addEventListener("resize", function () { unfit(); fit(); });
  function clear(step, eqOn) { K.clear(step); unfit(); stage.classList.add("w05-stage"); K.eq.classList.toggle("w05-off", !eqOn); }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function pose(d, src, anim) { d.src = src; d.classList.remove("run", "cheer"); if (anim) again(d, anim); }
  function dough(src) { return img(src, "why-dog w05-dough", "도우"); }
  function ronnie(src, anim) { return img(src, "why-dog small w05-ron" + (anim ? " " + anim : ""), "로니"); }
  function ck() { return CKS[round % CKS.length]; }
  function cookie() { return img(ck(), "w05-ck"); }
  function box() { return img("art/w05-box.webp", "w05-box", "쿠키 10개 상자"); }
  // 자리를 옮긴 조각이 옛 자리에서 새 자리로 날아온다
  function flip(n, from, ms) {
    if (calm || !n.animate) return Promise.resolve();
    const to = n.getBoundingClientRect(), s = to.width ? from.width / to.width : 1;
    return n.animate([{ transformOrigin: "0 0", transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + s + ")" }, { transformOrigin: "0 0", transform: "none" }], { duration: ms, easing: "cubic-bezier(.3,.8,.4,1)" }).finished.catch(function () {});
  }

  /* 상자 자리(초록)와 낱개 자리(노랑). 아래 딱지에 개수가 붙는다 */
  function makeMats() {
    const root = el("div", "w05-mats"), pg = el("div", "w05-place"), py = el("div", "w05-place");
    const matG = el("div", "w05-mat w05-mat-g"), matY = el("div", "w05-mat w05-mat-y");
    matG.setAttribute("aria-label", "상자 자리"); matY.setAttribute("aria-label", "낱개 자리");
    const tagG = el("p", "w05-tag w05-tg"), tagY = el("p", "w05-tag w05-ty"), nG = el("b"), nY = el("b");
    tagG.appendChild(el("span", "", "상자")); tagG.appendChild(nG); tagY.appendChild(el("span", "", "낱개")); tagY.appendChild(nY);
    pg.appendChild(matG); pg.appendChild(tagG); py.appendChild(matY); py.appendChild(tagY); root.appendChild(pg); root.appendChild(py);
    const m = { root: root, matG: matG, matY: matY, boxes: [], loose: [] };
    m.addBox = function (b) { const w = el("div", "w05-bw"); w.appendChild(b || box()); w.appendChild(el("span", "w05-chip")); matG.appendChild(w); m.boxes.push(w); return w; };
    m.addLoose = function (c) { c = c || cookie(); matY.appendChild(c); m.loose.push(c); return c; };
    m.setG = function (n) { nG.textContent = n; again(tagG, "w05-bump"); };
    m.setY = function (n) { nY.textContent = n; again(tagY, "w05-bump"); };
    // 상자마다 10, 20, 30… 딱지가 붙는다
    m.countBoxes = async function (ms) {
      for (let i = 0; i < m.boxes.length; i++) { m.boxes[i].lastChild.textContent = 10 * (i + 1); again(m.boxes[i], "w05-bump"); sfx("note_marimba", 0.6); await wait(ms); }
    };
    // 뚜껑을 열어 10개씩 들어 있는 것을 보여 준다
    m.openBoxes = async function () {
      root.classList.add("open");
      for (let i = 0; i < m.boxes.length; i++) {
        const w = m.boxes[i], tray = el("div", "why-tray w05-mini");
        for (let k = 0; k < 10; k++) tray.appendChild(el("div", "why-cell")).appendChild(cookie());
        w.replaceChild(tray, w.firstChild); w.lastChild.textContent = 10 * (i + 1); sfx("pop", 0.7); sfx("note_marimba", 0.5); await wait(750);
      }
    };
    // 낱개를 이어서 센다: 21, 22, …
    m.countLoose = async function (base) {
      const chip = el("span", "w05-chip w05-run"); py.appendChild(chip);
      for (let i = 0; i < m.loose.length; i++) { chip.textContent = base + i + 1; again(m.loose[i], "w05-bump"); sfx("tick", 0.7); await wait(420); }
    };
    return m;
  }

  /* 초록 30 카드와 노랑 4 카드. merge 하면 4가 0 위에 겹쳐 34 */
  function sumCards(t, l) {
    const root = el("div", "w05-sum"), a = el("span", "w05-card w05-cg"), b = el("span", "w05-card w05-cy");
    a.appendChild(el("i", "", String(t))); a.appendChild(el("i", "", "0")); b.appendChild(el("i", "", String(l))); root.appendChild(a);
    return {
      root: root,
      ones: function () { root.appendChild(el("span", "w05-plus", "+")); root.appendChild(b); },
      merge: function () { root.classList.add("merged"); root.dataset.n = String(t * 10 + l); root.setAttribute("aria-label", String(t * 10 + l)); }
    };
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    clear(-1); msg.textContent = "";
    const boxEl = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", "쿠키 " + R().play + "개")); boxEl.appendChild(title);
    const dogs = el("div", "dogs"); dogs.appendChild(dough(DOG.point)); dogs.appendChild(ronnie(RON.run, "run")); boxEl.appendChild(dogs);
    stage.appendChild(boxEl);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 쿠키를 10개씩 상자에 담기. 첫 상자는 하나씩(누르거나 끌어서) 열까지 세며 담고, 다음부터는 상자를 누르면 10개가 줄줄이 */
  function play() {
    const N = R().play, T = Math.floor(N / 10), L = N % 10;
    clear(0); say("쿠키를 상자에 담아 봐!", "start");
    const root = el("div", "w05-play"), bench = el("div", "w05-bench"), work = el("div", "w05-work"), dock = el("div", "w05-dock");
    // 무더기는 한 줄이 10개가 되지 않게 놓는다(줄만 보고 세지 않도록)
    const wide = window.matchMedia("(min-width:1000px) and (min-height:760px)").matches, cols = wide ? (N > 39 ? 15 : 13) : (N > 27 ? 9 : 7);
    bench.style.setProperty("--cols", cols); bench.style.setProperty("--rows", Math.ceil(N / cols)); bench.setAttribute("aria-label", "쿠키 무더기");
    const pile = [];
    for (let i = 0; i < N; i++) {
      const c = cookie();
      c.style.setProperty("--x", (i % cols) + 0.04 + ((i * 37) % 11 - 5) / 100); c.style.setProperty("--y", Math.floor(i / cols) + 0.04 + ((i * 53) % 9 - 4) / 100); c.style.setProperty("--r", ((i * 29) % 41 - 20) + "deg");
      bench.appendChild(c); pile.push(c);
    }
    const tray = el("div", "why-tray w05-tray"), cells = [], cnt = el("span", "w05-chip w05-cnt");
    tray.setAttribute("role", "button"); tray.tabIndex = 0; tray.setAttribute("aria-label", "빈 열 칸 상자");
    for (let i = 0; i < 10; i++) cells.push(tray.appendChild(el("div", "why-cell")));
    tray.appendChild(cnt); dock.appendChild(tray);
    const D = dough(DOG.point), Rn = ronnie(RON.run, "run"), mats = makeMats();
    work.appendChild(D); work.appendChild(dock); work.appendChild(Rn);
    root.appendChild(bench); root.appendChild(work); root.appendChild(mats.root); stage.appendChild(root);
    let boxes = 0, busy = false, phase = "pack", inTray = [], drag = null; // pack(담기) → loose(남은 낱개 옮기기) → done
    function ready(on) { tray.classList.toggle("w05-ask", on && phase === "pack"); mats.matY.classList.toggle("w05-ask", on && phase === "loose"); }
    ready(true);

    // 쿠키 하나가 상자의 다음 칸으로 날아 들어가고, 상자 위 딱지가 1, 2, 3… 센다
    function moveIn(c) {
      const from = c.getBoundingClientRect(); c.style.translate = "";
      cells[inTray.length].appendChild(c); inTray.push(c); cnt.textContent = inTray.length; again(cnt, "w05-bump"); sfx("pop", 0.5); flip(c, from, 240);
    }
    function settle() { if (inTray.length === 10) shut(); else if (!pile.length) notEnough(); }
    function putOne(c) {
      if (busy || phase !== "pack") return;
      const i = c ? pile.indexOf(c) : pile.length - 1; if (i < 0) return;
      moveIn(pile.splice(i, 1)[0]); settle();
    }
    async function fillAll() {
      busy = true; ready(false);
      while (inTray.length < 10 && pile.length) { moveIn(pile.pop()); await wait(85); }
      settle();
    }
    // 10개가 찼다: 반 박자 멈춘 뒤 뚜껑을 닫고 리본을 묶어 초록 자리로
    async function shut() {
      busy = true; ready(false);
      await wait(750);
      const take = inTray; inTray = []; cnt.textContent = "";
      const b = box(); b.classList.add("w05-lid"); tray.classList.add("w05-shut"); dock.appendChild(b);
      take.forEach(function (c) { c.remove(); });
      sfx("unlock", 0.8); sfx("sparkle", 0.4); pose(D, DOG.cheer, "cheer"); pose(Rn, RON.cheer, "cheer");
      boxes++; say(boxes === 1 ? "10개가 꽉! 상자 하나!" : "또 꽉 찼어! 하나 더?", boxes === 1 ? "ten" : "more");
      await wait(800);
      const from = b.getBoundingClientRect(); b.classList.remove("w05-lid"); mats.addBox(b); sfx("whoosh", 0.5);
      await flip(b, from, 420);
      mats.setG(boxes); sfx("note_marimba", 0.7);
      await wait(350);
      tray.classList.remove("w05-shut"); again(tray, "w05-in"); pose(D, DOG.point); pose(Rn, RON.run, "run");
      await wait(360); tray.classList.remove("w05-in"); // 등장 움직임이 끝나야 "눌러 봐" 반짝임이 다시 보인다
      if (boxes === 1) { await wait(1500); say("상자를 누르면 10개가 쏙!", "fast"); } // 첫 상자를 손으로 담았으니 이제부터는 한 번에
      busy = false; ready(true);
    }
    // 10개가 안 된다: 상자가 도리도리, 쿠키가 무더기로 되돌아온다
    async function notEnough() {
      busy = true; ready(false);
      await wait(700); again(tray, "w05-nope"); sfx("poke", 0.7); say("어? 10개가 안 돼!", "short"); pose(D, DOG.think);
      await wait(1400);
      const take = inTray; inTray = []; cnt.textContent = "";
      for (let i = 0; i < take.length; i++) { const c = take[i], from = c.getBoundingClientRect(); bench.appendChild(c); pile.push(c); flip(c, from, 300); sfx("pop2", 0.3); await wait(70); }
      await wait(450);
      phase = "loose"; msg.textContent = "남은 건 낱개 자리로!"; pose(D, DOG.point); busy = false; ready(true);
    }
    function looseMove(c) {
      const i = pile.indexOf(c); if (i < 0) return;
      pile.splice(i, 1); const from = c.getBoundingClientRect(); c.style.translate = "";
      mats.addLoose(c); flip(c, from, 300); mats.setY(mats.loose.length); sfx("pop", 0.6);
    }
    async function sendLoose() {
      busy = true; ready(false);
      while (pile.length) { looseMove(pile[0]); await wait(190); }
      doneLoose();
    }
    async function doneLoose() {
      busy = true; phase = "done"; ready(false);
      await wait(450);
      dock.classList.add("w05-gone"); say("상자 " + T + "개, 낱개 " + L + "개!", "have" + N); pose(D, DOG.point); pose(Rn, RON.sit);
      await wait(2300);
      button("모두 몇 개?", "primary", total);
    }
    // 상자 3개는 30, 낱개 4개는 4. 두 카드가 찰칵 겹쳐 34
    async function total() {
      actions.textContent = ""; say("상자 하나에 10개씩!", "each"); pose(D, DOG.think);
      await wait(700);
      await mats.countBoxes(520);
      const s = sumCards(T, L); bench.appendChild(s.root); sfx("pop", 0.7);
      await wait(750);
      mats.loose.forEach(function (c) { again(c, "w05-bump"); }); s.ones(); sfx("pop2", 0.7);
      await wait(950); // 반 박자 멈춤
      s.merge(); sfx("stamp", 0.8); sfx("fanfare", 0.6); burst(s.root, 16); sfx("bark_roni", 0.5);
      pose(D, DOG.cheer, "cheer"); pose(Rn, RON.cheer, "cheer"); say(T * 10 + "하고 " + L + ", 그래서 " + N + "!", "sum" + N); // "삼십이랑"은 32랑으로 들려서 "하고"
      await wait(2800);
      button("눈으로 맞히기 →", "primary", look);
    }
    function nope() { again(tray, "w05-nope"); sfx("poke", 0.5); }
    function onTray() {
      if (busy) return;
      if (phase === "pack") { if (boxes === 0) putOne(); else fillAll(); } else if (phase === "loose") nope();
    }
    tray.addEventListener("click", function (e) { e.stopPropagation(); onTray(); });
    tray.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTray(); } });
    mats.matY.addEventListener("click", function () { if (!busy && phase === "loose") sendLoose(); });
    mats.matY.setAttribute("role", "button"); mats.matY.tabIndex = 0;
    mats.matY.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && !busy && phase === "loose") { e.preventDefault(); sendLoose(); } });

    // 무더기의 쿠키: 톡 누르면 하나가 들어가고, 끌어서 상자(담기)나 노란 자리(낱개)에 놓아도 된다. 엉뚱한 곳에 놓으면 통 하고 돌아온다
    function near(x, y) {
      let best = null, bd = 1e9;
      pile.forEach(function (c) { const r = c.getBoundingClientRect(), d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); if (d < bd) { bd = d; best = c; } });
      return best && bd < best.getBoundingClientRect().width * 1.1 ? best : null;
    }
    bench.addEventListener("pointerdown", function (e) {
      if (busy || drag || phase === "done") return;
      drag = { c: near(e.clientX, e.clientY), x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
      try { bench.setPointerCapture(e.pointerId); } catch (err) {}
    });
    bench.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id || !drag.c) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 10) return;
      if (!drag.moved) { drag.moved = true; drag.c.classList.add("w05-drag"); sfx("tap", 0.3); }
      drag.c.style.translate = dx + "px " + dy + "px";
    });
    function drop(e, cancel) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag, c = d.c; drag = null;
      if (c) c.classList.remove("w05-drag");
      if (!d.moved) { if (!cancel && !busy) { if (phase === "pack") putOne(c); else if (phase === "loose") sendLoose(); } return; }
      const under = cancel || busy ? null : document.elementFromPoint(e.clientX, e.clientY);
      if (under && phase === "pack" && under.closest(".w05-tray")) { putOne(c); return; }
      if (under && phase === "loose" && under.closest(".w05-mat-y")) { looseMove(c); if (!pile.length) doneLoose(); return; }
      const from = c.getBoundingClientRect(); c.style.translate = ""; flip(c, from, 320); sfx("poke", 0.5);
      if (under && under.closest(".w05-tray")) again(tray, "w05-nope");
    }
    bench.addEventListener("pointerup", function (e) { drop(e, false); });
    bench.addEventListener("pointercancel", function (e) { drop(e, true); });
  }

  /* 2부: 세지 않고 눈으로 맞히기 */
  function look() {
    const t = R().look[0], l = R().look[1], n = t * 10 + l;
    clear(1); say("눈으로! 모두 몇 개?", "look");
    const root = el("div", "w05-play"), top = el("div", "w05-top"), dogs = el("div", "w05-dogs"), D = dough(DOG.think), Rn = ronnie(RON.sit), mats = makeMats();
    dogs.appendChild(D); dogs.appendChild(Rn);
    for (let i = 0; i < t; i++) mats.addBox();
    for (let i = 0; i < l; i++) mats.addLoose();
    root.appendChild(top); root.appendChild(dogs); root.appendChild(mats.root); stage.appendChild(root);
    let shown = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (b) { b.disabled = on || b.dataset.wrong === "1"; }); }
    [t + l, n, l * 10 + t].sort(function (a, b) { return a - b; }).forEach(function (v) {
      const btn = button(String(v), "w05-opt", async function () {
        if (busy) return;
        if (v !== n) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (shown) { say("상자 하나에 10개씩!", "each"); return; }
          // 틀리면 상자를 열어 10, 20, 21… 함께 센 뒤 다시 묻는다
          shown = true; busy = true; lock(true); say("상자를 열어 세어 볼까?", "hint"); pose(D, DOG.point);
          root.classList.add("w05-opened"); await wait(1300); await mats.openBoxes(); await mats.countLoose(t * 10);
          say("한 상자에 10개! 모두 몇 개?", "recount"); pose(D, DOG.think); busy = false; lock(false);
          return;
        }
        busy = true; actions.textContent = "";
        if (!shown) await mats.countBoxes(380);
        const s = sumCards(t, l); (shown ? dogs : top).appendChild(s.root); s.ones(); sfx("pop", 0.7); // 상자를 열어 둔 화면에서는 강아지 옆에
        await wait(850);
        s.merge(); mats.setG(t); mats.setY(l); sfx("correct", 0.7); burst(s.root, 10); pose(D, DOG.cheer, "cheer"); pose(Rn, RON.cheer, "cheer");
        say("맞아! 상자가 앞, 낱개가 뒤!", "right");
        await wait(2800);
        button("하나 더 →", "primary", duo);
      });
      btns.push(btn);
    });
  }

  /* 3부: 도우 것과 로니 것 견주기 */
  function duo() {
    const x = R().duo[0], y = R().duo[1], nx = x[0] * 10 + x[1], ny = y[0] * 10 + y[1], right = nx === ny ? 0 : (nx > ny ? -1 : 1);
    clear(2); stage.classList.add("w05-duo"); say("누구 쿠키가 더 많을까?", "which");
    function side(isDough, v) {
      const root = el("div", "w05-side"), head = el("div", "w05-head"), d = isDough ? dough(DOG.sit) : ronnie(RON.sit), total = el("span", "w05-total"), mats = makeMats();
      head.appendChild(d); head.appendChild(el("span", "", isDough ? "도우" : "로니")); head.appendChild(total);
      for (let i = 0; i < v[0]; i++) mats.addBox();
      for (let i = 0; i < v[1]; i++) mats.addLoose();
      root.appendChild(head); root.appendChild(mats.root); stage.appendChild(root);
      return { root: root, d: d, mats: mats, show: function () { total.appendChild(el("i", "g", String(v[0]))); total.appendChild(el("i", "y", String(v[1]))); total.dataset.n = String(v[0] * 10 + v[1]); } };
    }
    const A = side(true, x), B = side(false, y);
    // 틀리면 상자마다 10, 20, 30… 딱지를 붙여 보여 준 뒤 다시 묻는다
    let counted = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (b) { b.disabled = on || b.dataset.wrong === "1"; }); }
    async function count() { counted = true; say("상자를 세어 보자!", "count"); await wait(800); await Promise.all([A.mats.countBoxes(450), B.mats.countBoxes(450)]); }
    [["도우", -1], ["똑같아", 0], ["로니", 1]].forEach(function (c) {
      const btn = button(c[0], "w05-opt", async function () {
        if (busy) return;
        if (c[1] !== right) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (counted) return;
          busy = true; lock(true); pose(A.d, DOG.think); await count(); await wait(600);
          say("누구 쿠키가 더 많을까?", "which"); pose(A.d, DOG.sit); busy = false; lock(false);
          return;
        }
        busy = true; actions.textContent = "";
        if (!counted) await count();
        A.show(); B.show(); sfx("pop", 0.7);
        await wait(700);
        if (right < 0) { A.root.classList.add("win"); pose(A.d, DOG.cheer, "cheer"); }
        if (right > 0) { B.root.classList.add("win"); pose(B.d, RON.cheer, "cheer"); }
        say("맞아! 상자 많은 쪽이 더 많아!", "boxes"); sfx("correct", 0.7); burst(msg, 10);
        await wait(3200);
        button("다 했다 →", "primary", tell);
      });
      btns.push(btn);
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const N = R().play, T = Math.floor(N / 10), L = N % 10;
    clear(3, true); setEq([[String(T), "w05-eg"], [String(L), "w05-ey"]]); say("왜 " + N + "일까? 말해 줘!", "tell");
    const boxEl = el("div", "why-intro"), dogs = el("div", "dogs");
    dogs.appendChild(dough(DOG.think)); dogs.appendChild(ronnie(RON.sit)); boxEl.appendChild(dogs);
    boxEl.appendChild(el("p", "why-note", "어른에게: “10개씩 담은 상자가 " + T + "개라 " + T * 10 + ", 낱개가 " + L + "개 더 있어서 " + N + "”라고 말하면 성공이에요."));
    stage.appendChild(boxEl);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
