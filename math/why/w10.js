/* 10주: 자리마다 값이 달라. 세 칸 간식 자판기(백·십·일 칸)에 숫자 조각을 꽂으면 그 자리의 물건이 나온다.
   백 칸 = 큰 상자(과자 100개), 십 칸 = 작은 상자(과자 10개), 일 칸 = 과자 낱개.
   순서: 만지기(같은 조각을 세 칸에 → 수 만들기) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 10, voice: "voice/w10/" });
  const msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm, DOG = K.DOG, RON = K.RON;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, josa = K.josa, setEq = K.setEq, button = K.button, burst = K.burst;
  const MUL = [100, 10, 1], PLACE = ["백", "십", "일"], THING = ["큰 상자", "작은 상자", "과자"];
  const OPEN = "art/num-hundred-open.webp", WOW = { d: "art/w10-dough-wow.webp", r: "art/w10-ronnie-wow.webp" };
  // 한 판: 만들 수 n(백·십·일), 세 칸에 꽂아 볼 조각의 자리 tile, 눈으로 맞힐 수와 반짝이는 자리, 견줄 두 수와 반짝이는 자리
  const ROUNDS = [
    { n: [3, 5, 2], tile: 0, look: { n: [2, 4, 3], at: 1 }, duo: [{ n: [3, 5, 2], at: 0 }, { n: [2, 3, 5], at: 1 }] },
    { n: [2, 3, 5], tile: 2, look: { n: [5, 1, 2], at: 0 }, duo: [{ n: [1, 5, 2], at: 1 }, { n: [2, 1, 5], at: 2 }] },
    { n: [5, 2, 3], tile: 1, look: { n: [3, 4, 1], at: 2 }, duo: [{ n: [5, 2, 3], at: 1 }, { n: [3, 2, 5], at: 1 }] },
    { n: [4, 0, 4], tile: 0, look: { n: [1, 4, 0], at: 1 }, duo: [{ n: [3, 0, 4], at: 2 }, { n: [2, 4, 0], at: 1 }] }
  ];
  let round = (parseInt(new URLSearchParams(location.search).get("r"), 10) || 1) - 1; // ?r=3 이면 셋째 판부터(검사용)
  if (!(round >= 0 && round < ROUNDS.length)) round = 0;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function art(i) { return i === 0 ? "art/num-hundred.webp" : (i === 1 ? "art/w05-box.webp" : (round % 2 ? "art/cookie-heart.webp" : "art/cookie-bone.webp")); }
  function arts() { return [art(0), art(1), art(2)]; }

  // 내레이션 줄 길이(초). kit 의 speak 는 앞 줄을 바로 끊는다 → 화면이 스스로 잇는 줄은 앞 줄이 끝난 뒤에 말한다(sayAfter)
  const LEN = { start: 2.74, more: 2.96, aha: 3.54, pick: 3.56, open: 3.92, sum352: 5.71, sum235: 5.65, sum523: 5.53, sum404: 3.87, zero: 3.28, zero2: 3.08, zero3: 2.82, look: 3.24, hint: 2.54, right: 3.22, which: 3.9, show: 2.26, diff: 4.68, same: 3.84, tell: 3.92 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); if (name) talkEnd = Date.now() + (LEN[name] || 4) * 1000 + 250; }
  function heard() { return new Promise(function (res) { setTimeout(res, Math.max(0, talkEnd - Date.now())); }); }
  function hold(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  function sayAfter(text, name) { return heard().then(function () { say(text, name); }); }

  // 화면이 낮아 세로로 넘치면 무대의 물건을 조금씩 줄여 한 화면에 맞춘다(단계가 바뀌면 처음 크기로)
  let fitK = 1;
  function fit() { const de = document.documentElement; let n = 0; while (de.scrollHeight > window.innerHeight && fitK > 0.45 && n++ < 14) { fitK = Math.max(0.45, fitK - 0.05); stage.style.setProperty("--k", fitK); } }
  function unfit() { fitK = 1; stage.style.setProperty("--k", 1); }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(K.scene.parentNode);
  window.addEventListener("resize", function () { unfit(); fit(); });
  function clear(step, eqOn) { K.clear(step); unfit(); stage.classList.add("w10-stage"); K.eq.classList.toggle("w10-off", !eqOn); }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function pose(d, src, anim) { d.src = src; d.classList.remove("run", "cheer", "w10-jump"); if (anim) again(d, anim); }
  function flip(n, from, ms) {
    if (calm || !n.animate) return Promise.resolve();
    const to = n.getBoundingClientRect();
    return n.animate([{ transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(1.12)" }, { transform: "none" }], { duration: ms, easing: "cubic-bezier(.3,.8,.4,1)" }).finished.catch(function () {});
  }
  function tileEl(d) { return el("div", "w10-tile", String(d)); }

  // i 자리의 물건 d개가 하나씩 떨어지고, 딱지의 수가 100·200·300(10·20…, 1·2…)으로 올라간다
  async function dropInto(pile, val, tag, i, d, fast) {
    for (let k = 0; k < d; k++) {
      const it = img(art(i), "w10-it"); it.style.zIndex = String(9 - k); pile.appendChild(it);
      val.textContent = String((k + 1) * MUL[i]); again(tag, "w10-bump");
      if (i === 0) { sfx("thud", fast ? 0.4 : 0.8); if (!fast) again(stage, "w10-shake"); } else sfx(i === 1 ? "pop" : "pop2", fast ? 0.4 : 0.7);
      await wait(fast ? 150 : (i === 0 ? 430 : 290));
    }
  }

  /* 세 칸 자판기: 위에 숫자 조각 꽂는 홈 셋, 아래에 칸마다 나온 물건과 딱지 */
  function makeMachine() {
    const root = el("div", "w10-mach"), body = el("div", "w10-body"), cols = el("div", "w10-cols");
    const M = { root: root, body: body, slots: [], piles: [], vals: [], tags: [], onSlot: null };
    for (let i = 0; i < 3; i++) {
      const s = el("div", "w10-slot w10-s" + i); s.setAttribute("role", "button"); s.tabIndex = 0; s.setAttribute("aria-label", PLACE[i] + " 칸");
      s.addEventListener("click", function (e) { if (M.onSlot) M.onSlot(i, e); });
      s.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && M.onSlot) { e.preventDefault(); M.onSlot(i, e); } });
      body.appendChild(s); M.slots.push(s);
      const c = el("div", "w10-col"), p = el("div", "w10-pile w10-p" + i), tag = el("p", "w10-tag w10-t" + i), v = el("b");
      c.appendChild(el("span", "w10-lab w10-t" + i, PLACE[i])); // 출구 바로 아래 자리 이름
      p.setAttribute("aria-label", PLACE[i] + " 칸에서 나온 " + THING[i]);
      tag.appendChild(v); c.appendChild(p); c.appendChild(tag); cols.appendChild(c);
      M.piles.push(p); M.vals.push(v); M.tags.push(tag);
    }
    root.appendChild(body); root.appendChild(cols);
    M.clearPile = function (i) { M.piles[i].textContent = ""; M.vals[i].textContent = ""; };
    M.drop = async function (i, d, fast) {
      again(body, "w10-rattle");
      if (!d) { sfx("whiff", 0.7); await wait(500); M.vals[i].textContent = "0"; again(M.tags[i], "w10-bump"); await wait(300); return; }
      await dropInto(M.piles[i], M.vals[i], M.tags[i], i, d, fast);
    };
    // 큰 상자 뚜껑을 열어 작은 상자 10개를 보여 준다
    M.open = async function () {
      const cr = Array.prototype.slice.call(M.piles[0].children);
      for (let k = 0; k < cr.length; k++) { cr[k].src = OPEN; cr[k].classList.add("w10-open"); again(cr[k], "w10-bump"); sfx("pop", 0.6); sfx("note_marimba", 0.5); await wait(420); }
    };
    return M;
  }
  // 바닥: 도우 · (조각 받침) · 로니. 넓은 화면에서는 자판기 양옆에 선다
  function floor(dSrc, rSrc, withRack) {
    const f = el("div", "w10-floor"), D = img(dSrc, "why-dog w10-dough", "도우"), side = el("div", "w10-nook"), rack = el("div", "w10-rack"), Rn = img(rSrc, "why-dog small w10-ron", "로니");
    f.appendChild(D); if (withRack) side.appendChild(rack); side.appendChild(Rn); f.appendChild(side);
    return { root: f, D: D, Rn: Rn, rack: rack };
  }
  function wow(F) { pose(F.D, WOW.d, "w10-jump"); pose(F.Rn, WOW.r, "w10-jump"); sfx("bark_roni", 0.5); }
  function cheer(F) { pose(F.D, DOG.cheer, "cheer"); pose(F.Rn, RON.cheer, "cheer"); }
  function scene(dSrc, rSrc, withRack) {
    const M = makeMachine(), F = floor(dSrc, rSrc, withRack), root = el("div", "w10-play");
    root.appendChild(M.root); root.appendChild(F.root); stage.appendChild(root);
    return { M: M, F: F };
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    clear(-1); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", R().n.join(""))); box.appendChild(title);
    box.appendChild(img("art/w10-machine.webp", "w10-deco", "간식 자판기"));
    const dogs = el("div", "dogs"); dogs.appendChild(img(DOG.point, "why-dog w10-dough", "도우")); dogs.appendChild(img(RON.run, "why-dog small w10-ron run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부 ㄱ: 똑같은 조각 하나를 세 칸에 차례로 꽂아 본다. 조각을 톡 누르면 오른쪽 칸부터, 칸을 누르거나 끌어다 놓으면 그 칸에 */
  function play() {
    const r = R(), d = r.n[r.tile];
    clear(0); say("조각을 칸에 꽂아 봐!", "start");
    const S = scene(DOG.point, RON.run, true), M = S.M, F = S.F; pose(F.Rn, RON.run, "run");
    const t = tileEl(d); t.classList.add("w10-live"); t.setAttribute("aria-label", "숫자 조각 " + d); F.rack.appendChild(t);
    const tried = [false, false, false]; let cur = -1, busy = false, n = 0, drag = null;
    function ask(on) { M.slots.forEach(function (s, i) { s.classList.toggle("w10-ask", on && !tried[i]); }); t.classList.toggle("w10-wig", on); }
    ask(true);
    async function put(i) {
      if (busy) return;
      if (tried[i]) { again(M.slots[i], "w10-nope"); sfx("poke", 0.5); return; }
      busy = true; ask(false);
      const from = t.getBoundingClientRect();
      if (cur >= 0) { const g = tileEl(d); g.classList.add("w10-ghost"); M.slots[cur].appendChild(g); } // 꽂아 본 칸에는 흐린 자국이 남는다
      t.style.translate = ""; M.slots[i].appendChild(t); cur = i; tried[i] = true; n++; sfx("m_wood", 0.8); flip(t, from, 280);
      await wait(420);
      await M.drop(i, d);
      if (i === 0) { wow(F); await wait(900); }
      if (n === 3) return aha();
      if (n === 1) await sayAfter("다른 칸에도 꽂아 봐!", "more"); else msg.textContent = "남은 칸에도 꽂아 봐!";
      pose(F.D, DOG.point); pose(F.Rn, RON.run, "run");
      busy = false; ask(true);
    }
    // 깨닫는 순간: 반 박자 멈춘 뒤, 세 칸의 같은 숫자와 서로 다른 더미가 한꺼번에 튄다
    async function aha() {
      await wait(650);
      M.root.classList.add("w10-aha"); M.tags.forEach(function (g) { again(g, "w10-bump"); }); M.piles.forEach(function (p) { again(p, "w10-bump"); });
      sfx("unlock", 0.8); sfx("sparkle", 0.6); burst(M.body, 14, arts()); cheer(F); sfx("bark_dough", 0.5);
      await sayAfter("똑같은 " + d + "인데 다 달라!", "aha");
      await heard();
      button(r.n.join("") + " 만들기 →", "primary", build);
    }
    M.onSlot = function (i, e) { if (e.target.closest && e.target.closest(".w10-live")) return; put(i); };
    t.addEventListener("pointerdown", function (e) {
      if (busy || drag) return;
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
      try { t.setPointerCapture(e.pointerId); } catch (err) {}
    });
    t.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 10) return;
      if (!drag.moved) { drag.moved = true; t.classList.add("w10-drag"); }
      t.style.translate = dx + "px " + dy + "px";
    });
    function end(e, cancel) {
      if (!drag || e.pointerId !== drag.id) return;
      const g = drag; drag = null; t.classList.remove("w10-drag");
      if (!g.moved) { if (!cancel) { const nx = [2, 1, 0].filter(function (i) { return !tried[i]; })[0]; if (nx !== undefined) put(nx); } return; }
      let hit = -1;
      if (!cancel && !busy) { const b = M.root.getBoundingClientRect(); if (e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top - 20 && e.clientY <= b.bottom) hit = Math.min(2, Math.floor((e.clientX - b.left) / (b.width / 3))); }
      if (hit >= 0 && !tried[hit]) { put(hit); return; }
      // 엉뚱한 곳(이미 꽂아 본 칸 포함)에 놓으면 통 하고 돌아온다
      const from = t.getBoundingClientRect(); t.style.translate = ""; flip(t, from, 300); sfx("poke", 0.5);
      if (hit >= 0) again(M.slots[hit], "w10-nope");
    }
    t.addEventListener("pointerup", function (e) { end(e, false); });
    t.addEventListener("pointercancel", function (e) { end(e, true); });
  }

  /* 1부 ㄴ: 수를 만든다. 숫자를 누르면 그 자리의 물건이 튀어나온다. 가운데가 0이면 아무것도 안 나오지만 자리는 지킨다 */
  function build() {
    const r = R(), n = r.n, N = n[0] * 100 + n[1] * 10 + n[2];
    clear(0); say("많이 나올 숫자부터 콕!", "pick");
    const S = scene(DOG.think, RON.sit), M = S.M, F = S.F;
    const tiles = n.map(function (d, i) { const t = tileEl(d); M.slots[i].appendChild(t); return t; });
    const done = [false, false, false]; let busy = false, left = 3;
    function ask(on) { M.slots.forEach(function (s, i) { s.classList.toggle("w10-ask", on && !done[i]); }); }
    ask(true);
    M.onSlot = async function (i) {
      if (busy) return;
      if (done[i]) { again(M.slots[i], "w10-nope"); sfx("poke", 0.5); return; }
      busy = true; done[i] = true; left--; ask(false); again(tiles[i], "w10-press"); sfx("press", 0.6);
      await wait(300);
      await M.drop(i, n[i]);
      if (n[i] === 0) { pose(F.D, DOG.think); await sayAfter("0은 아무것도 안 나와!", "zero"); }
      else if (i === 0) { wow(F); await wait(900); pose(F.D, DOG.think); pose(F.Rn, RON.sit); }
      if (left) { busy = false; ask(true); return; }
      finish();
    };
    async function finish() {
      await wait(500);
      if (n[1] === 0) await zeroDemo();
      pose(F.D, DOG.point); await sayAfter("큰 상자엔 작은 상자 10개!", "open");
      await M.open(); await heard();
      button("모두 몇 개?", "primary", total);
    }
    // 놀랄 장치: 0을 빼면 앞의 숫자가 옆 칸으로 미끄러져 큰 상자가 작은 상자로 바뀐다. 0이 돌아오면 제자리
    async function zeroDemo() {
      await heard();
      await new Promise(function (res) { button("0을 빼 볼까?", "primary", function () { actions.textContent = ""; res(); }); });
      const z = tiles[1], a = tiles[0];
      z.classList.add("w10-out"); sfx("whoosh", 0.6);
      await wait(500);
      let from = a.getBoundingClientRect(); M.slots[1].appendChild(a); sfx("m_wood", 0.8); flip(a, from, 350);
      M.clearPile(0); M.clearPile(1);
      await wait(450);
      await M.drop(1, n[0], true);
      wow(F); await sayAfter("0이 없으면 " + (n[0] * 10 + n[2]) + "!", "zero2"); await heard();
      await wait(300);
      from = a.getBoundingClientRect(); M.slots[0].appendChild(a); sfx("m_wood", 0.8); flip(a, from, 350);
      M.clearPile(1); z.classList.remove("w10-out"); again(z, "w10-bump"); sfx("pop", 0.7);
      await wait(400);
      await M.drop(0, n[0], true); M.vals[1].textContent = "0";
      pose(F.D, DOG.point); pose(F.Rn, RON.sit); await sayAfter("0이 자리를 지켜서 " + N + "!", "zero3"); await heard();
    }
    // 300 + 50 + 2 가 찰칵 모여 352
    async function total() {
      actions.textContent = ""; K.eq.classList.remove("w10-off");
      const parts = [], words = [];
      n.forEach(function (d, i) { if (!d) return; if (parts.length) parts.push("+"); parts.push([String(d * MUL[i]), "w10-e" + i]); words.push(d * MUL[i]); });
      setEq(parts); sfx("pop", 0.7); pose(F.D, DOG.think); fit();
      await hold(1200); // 반 박자 멈춤(식을 읽을 시간이라 움직임 줄임 화면에서도 그대로)
      setEq([[String(N), "big"]]); sfx("stamp", 0.7); sfx("fanfare", 0.6); burst(K.eq, 16, arts()); cheer(F); sfx("bark_roni", 0.5);
      say(words.join("하고 ") + ", " + N + "!", "sum" + N);
      await heard();
      button("눈으로 맞히기 →", "primary", look);
    }
  }

  /* 2부: 꺼내지 않고 눈으로. 반짝이는 숫자는 과자 몇 개? */
  function look() {
    const L = R().look, d = L.n[L.at], v = d * MUL[L.at], q = "반짝이는 " + josa(d, "은", "는") + " 몇 개일까?";
    clear(1); say(q, "look");
    const S = scene(DOG.think, RON.sit), M = S.M, F = S.F;
    L.n.forEach(function (x, i) { M.slots[i].appendChild(tileEl(x)); });
    M.slots[L.at].classList.add("w10-glow");
    let shown = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (b) { b.disabled = on || b.dataset.wrong === "1"; }); }
    [d, d * 10, d * 100].forEach(function (c) {
      const btn = button(c + "개", "w10-opt", async function () {
        if (busy) return;
        if (c !== v) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (shown) { msg.textContent = q; return; }
          // 틀리면 그 칸에서 물건을 꺼내 함께 센 뒤 같은 물음을 다시 묻는다
          shown = true; busy = true; lock(true); pose(F.D, DOG.point);
          await sayAfter("꺼내서 같이 세어 보자!", "hint");
          await wait(600); await M.drop(L.at, d); await heard();
          say(q, "look"); pose(F.D, DOG.think); busy = false; lock(false);
          return;
        }
        busy = true; actions.textContent = "";
        if (!shown) await M.drop(L.at, d);
        await wait(450);
        M.tags[L.at].classList.add("w10-win"); again(M.tags[L.at], "w10-bump"); sfx("correct", 0.7); burst(M.piles[L.at], 10, arts()); cheer(F);
        await sayAfter("맞아! 자리를 보면 알아!", "right"); await heard();
        button("하나 더 →", "primary", duo);
      });
      btns.push(btn);
    });
  }

  /* 3부: 도우 수와 로니 수에서 똑같은 숫자 둘을 견준다 */
  function duo() {
    const r = R(), X = r.duo[0], Y = r.duo[1], d = X.n[X.at], vx = d * MUL[X.at], vy = Y.n[Y.at] * MUL[Y.at], right = vx === vy ? 0 : (vx > vy ? -1 : 1);
    const q = "누구 " + josa(d, "이", "가") + " 더 많을까?";
    clear(2); stage.classList.add("w10-duo"); say(q, "which");
    function side(isDough, s) {
      const root = el("div", "w10-side"), head = el("div", "w10-head"), dog = isDough ? img(DOG.sit, "why-dog w10-dough", "도우") : img(RON.sit, "why-dog small w10-ron", "로니");
      const num = el("div", "w10-num"), pile = el("div", "w10-pile w10-p" + s.at), tag = el("p", "w10-tag w10-hide w10-t" + s.at), val = el("b");
      num.setAttribute("aria-label", s.n.join(""));
      s.n.forEach(function (x, i) { const t = tileEl(x); if (i === s.at) t.classList.add("w10-glow"); num.appendChild(t); });
      tag.appendChild(el("span", "", PLACE[s.at])); tag.appendChild(val);
      head.appendChild(dog); head.appendChild(el("span", "", isDough ? "도우" : "로니"));
      root.appendChild(head); root.appendChild(num); root.appendChild(pile); root.appendChild(tag); stage.appendChild(root);
      return { root: root, dog: dog, show: function () { tag.classList.remove("w10-hide"); return dropInto(pile, val, tag, s.at, s.n[s.at], true); } };
    }
    const A = side(true, X), B = side(false, Y);
    let shown = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (b) { b.disabled = on || b.dataset.wrong === "1"; }); }
    function show() { shown = true; return Promise.all([A.show(), B.show()]); }
    [["도우", -1], ["똑같아", 0], ["로니", 1]].forEach(function (c) {
      const btn = button(c[0], "w10-opt", async function () {
        if (busy) return;
        if (c[1] !== right) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (shown) { msg.textContent = q; return; }
          // 틀리면 둘 다 꺼내 보여 준 뒤 같은 물음을 다시 묻는다
          busy = true; lock(true); pose(A.dog, DOG.think);
          await sayAfter("둘 다 꺼내 보자!", "show");
          await wait(500); await show(); await heard();
          say(q, "which"); pose(A.dog, DOG.sit); busy = false; lock(false);
          return;
        }
        busy = true; actions.textContent = "";
        if (!shown) await show();
        await wait(500);
        if (right <= 0) { A.root.classList.add("win"); pose(A.dog, DOG.cheer, "cheer"); }
        if (right >= 0) { B.root.classList.add("win"); pose(B.dog, RON.cheer, "cheer"); }
        sfx("correct", 0.7); burst(msg, 10, arts());
        await sayAfter(right === 0 ? "맞아! 자리가 같아 똑같아!" : "맞아! 자리가 달라 값이 달라!", right === 0 ? "same" : "diff"); await heard();
        button("다 했다 →", "primary", tell);
      });
      btns.push(btn);
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const n = R().n, twin = n[0] === n[2];
    clear(3, true); setEq(n.map(function (d, i) { return [String(d), "w10-e" + i]; })); say("왜 자리마다 다를까? 말해 줘!", "tell");
    const box = el("div", "why-intro"), dogs = el("div", "dogs");
    dogs.appendChild(img(DOG.think, "why-dog w10-dough", "도우")); dogs.appendChild(img(RON.sit, "why-dog small w10-ron", "로니")); box.appendChild(dogs);
    const why = n.map(function (d, i) {
      if (!d) return "0은 " + PLACE[i] + "의 자리를 지키고";
      return (twin ? (i === 0 ? "앞의 " : "뒤의 ") : "") + josa(d, "은", "는") + " " + PLACE[i] + "의 자리라 " + d * MUL[i];
    }).join(", ");
    box.appendChild(el("p", "why-note", "어른에게: “" + why + "”라고 말하면 성공이에요."));
    stage.appendChild(box); fit();
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
