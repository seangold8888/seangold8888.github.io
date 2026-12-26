/* 9주: 백은 십이 열 개. 십 상자(과자 10개)를 큰 궤짝에 하나씩 넣다가 열 번째에 뚜껑이 닫혀 백 상자가 된다.
   순서: 만지기(궤짝 채우기) → 눈으로 맞히기(몇 개 더?) → 견주기(백 상자와 십 상자들) → 말하기.
   그림: 십 상자 = art/w05-box.webp, 백 상자 = art/num-hundred(.webp, -open.webp), 빈 궤짝 = art/w09-crate.webp */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 9, voice: "voice/w09/" });
  const msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm, DOG = K.DOG;
  const RON = { sit: K.RON.sit, run: K.RON.run, cheer: K.RON.cheer, push: "art/w09-ronnie-push.webp", oops: "art/w09-ronnie-oops.webp" };
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const TB = "art/w05-box.webp", TBO = "art/w09-tenbox-open.webp", CR = "art/w09-crate.webp", H = "art/num-hundred.webp", HO = "art/num-hundred-open.webp";
  // 한 판: 채울 궤짝 수, 눈으로 맞히기에서 이미 든 십 상자 수, 견주기 [도우 것, 로니 것](h 백 상자, t 십 상자)
  const ROUNDS = [
    { crates: 1, look: 7, duo: [{ h: 1, t: 0 }, { h: 0, t: 10 }] },
    { crates: 2, look: 4, duo: [{ h: 0, t: 9 }, { h: 1, t: 0 }] },
    { crates: 3, look: 8, duo: [{ h: 0, t: 12 }, { h: 1, t: 0 }] }
  ];
  let round = 0, handDone = 0; // handDone: 이 수업에서 손으로 닫아 본 궤짝 수(한 번 해 본 뒤에는 궤짝을 누르면 줄줄이 들어간다)
  function R() { return ROUNDS[round % ROUNDS.length]; }

  // 내레이션 한 줄의 길이(초). 앞 줄이 끝나기 전에는 다음 줄을 틀지 않는다
  const LEN = { peek: 2.38, ten: 3.02, put: 3.24, gap: 3.28, one: 1.72, full: 3.34, shake: 1.88, rattle: 3.87, sum1: 3.08, sum2: 5.18, sum3: 5.3, more: 4.44, look: 2.28, hint: 1.86, right: 3.1, which: 1.96, pour: 1.72, same: 4.1, less: 3.66, over: 3.68, tell: 2.61 };
  let talkEnd = 0;
  function talked() { return calm ? wait(0) : new Promise(function (r) { setTimeout(r, Math.max(0, talkEnd - Date.now())); }); }
  function say(text, name) { K.say(text, name); if (name) talkEnd = Date.now() + (LEN[name] || 4) * 1000 + 250; }
  // 글은 화면의 일과 함께 바로 바꾸고, 목소리는 앞 줄이 끝난 뒤에 튼다
  async function sayNext(text, name) { msg.textContent = text; await talked(); say(text, name); }

  // 화면이 낮아 세로로 넘치면 무대의 물건을 조금씩 줄여 한 화면에 맞춘다(단계가 바뀌면 처음 크기로)
  let fitK = 1;
  function fit() { const de = document.documentElement; let n = 0; while (de.scrollHeight > window.innerHeight && fitK > 0.45 && n++ < 14) { fitK = Math.max(0.45, fitK - 0.05); stage.style.setProperty("--k", fitK); } }
  function unfit() { fitK = 1; stage.style.setProperty("--k", 1); }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(K.scene.parentNode);
  window.addEventListener("resize", function () { unfit(); fit(); });
  function clear(step, eqOn) { K.clear(step); unfit(); stage.classList.add("w09-stage"); K.eq.classList.add("w09-eq"); K.eq.classList.toggle("w09-off", !eqOn); }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function pose(d, src, anim) { d.src = src; d.classList.remove("run", "cheer"); if (anim) again(d, anim); }
  function dough(src) { return img(src, "why-dog w09-dough", "도우"); }
  function ronnie(src, anim) { return img(src, "why-dog small w09-ron" + (anim ? " " + anim : ""), "로니"); }
  function tenBox() { return img(TB, "w09-tb", "십 상자"); }
  // 자리를 옮긴 조각이 옛 자리에서 새 자리로 날아온다
  function flip(n, from, ms) {
    if (calm || !n.animate) return Promise.resolve();
    const to = n.getBoundingClientRect(), s = to.width ? from.width / to.width : 1;
    return n.animate([{ transformOrigin: "0 0", transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + s + ")" }, { transformOrigin: "0 0", transform: "none" }], { duration: ms, easing: "cubic-bezier(.3,.8,.4,1)" }).finished.catch(function () {});
  }

  /* 큰 궤짝. 십 상자가 뒷줄 다섯, 앞줄 다섯 자리로 들어가고, 열 개가 차면 닫힌 백 상자 그림으로 바뀐다.
     자리(궤짝 그림 너비·높이에 대한 %): 뒷줄 왼쪽부터, 다음 앞줄 왼쪽부터 */
  // 로니가 뚜껑을 닫아 볼 때 앞발이 닿는 곳: 열린 뚜껑의 오른쪽 위 모서리, 닫힌 상자의 윗면 오른쪽. PAW 는 미는 그림에서 앞발 끝의 자리
  const LID_OPEN = [0.93, 0.27], LID_SHUT = [0.88, 0.47], PAW = [0.07, 0.5];
  const SLOT = [[18.25, 43.2], [30.85, 45.7], [43.45, 48.2], [56.05, 50.8], [68.65, 53.3], [9.25, 52.2], [21.85, 54.7], [34.45, 57.2], [47.05, 59.8], [59.65, 62.3]];
  function makeCrate(n0) {
    const root = el("div", "w09-crate"), front = img(CR, "w09-cr w09-front"), shut = img(H, "w09-shutimg", "백 상자"), peekI = img(HO, "w09-peekimg"), chip = el("span", "w09-chip");
    root.appendChild(img(CR, "w09-cr")); root.appendChild(front); root.appendChild(shut); root.appendChild(peekI); root.appendChild(chip);
    const c = { root: root, n: 0, shut: false, gaps: [] };
    c.setChip = function (t) { chip.textContent = t; again(chip, "w09-bump"); };
    c.clearGaps = function () { c.gaps.forEach(function (g) { g.remove(); }); c.gaps = []; };
    // 십 상자 하나가 다음 자리로 들어간다(from 이 있으면 거기서 날아온다)
    c.add = function (from, vol) {
      if (c.n >= 10) return Promise.resolve();
      c.clearGaps();
      const i = c.n++, b = img(TB, "w09-in"); b.style.left = SLOT[i][0] + "%"; b.style.top = SLOT[i][1] + "%"; b.style.zIndex = i < 5 ? 1 : 2;
      root.insertBefore(b, front); c.setChip(String(c.n * 10)); root.setAttribute("aria-label", "큰 상자, 십 상자 " + c.n + "개");
      if (vol !== 0) sfx("pop", vol || 0.7);
      return from ? flip(b, from, 260).then(function () { again(b, "w09-land"); }) : Promise.resolve();
    };
    // 빈자리마다 반짝이는 고리(count 면 1, 2, 3… 딱지를 하나씩 붙인다)
    c.showGaps = async function (count) {
      c.clearGaps();
      const order = []; for (let i = c.n; i < 10; i++) order.push(i);
      if (count) order.sort(function (a, b) { return SLOT[a][0] - SLOT[b][0]; }); // 셀 때는 화면 왼쪽 빈자리부터 1, 2, 3…
      for (let k = 0; k < order.length; k++) {
        const i = order[k], g = el("i", "w09-gap", count ? String(k + 1) : ""); g.style.left = SLOT[i][0] + "%"; g.style.top = SLOT[i][1] + "%";
        root.insertBefore(g, front); c.gaps.push(g);
        if (count) { sfx("note_marimba", 0.6); await wait(560); }
      }
    };
    // 뚜껑이 닫혀 백 상자가 된다
    c.close = function () { c.shut = true; c.clearGaps(); root.classList.add("w09-shut"); chip.classList.add("w09-gold"); c.setChip("100"); root.setAttribute("aria-label", "닫힌 백 상자"); };
    // 덜 찬 궤짝을 닫아 보면 뚜껑이 튕겨 열리고 빈자리가 반짝인다
    c.tryClose = async function () {
      root.classList.add("w09-try"); sfx("thud", 0.6);
      await wait(260);
      root.classList.remove("w09-try"); again(root, "w09-spring"); sfx("trampoline", 0.5); sfx("poke", 0.6);
      await c.showGaps(false);
    };
    c.wobble = function () { again(root, "w09-wobble"); [0, 170, 340].forEach(function (t) { setTimeout(function () { sfx("m_wood", 0.7); }, calm ? 0 : t); }); };
    c.peek = function (on) { root.classList.toggle("w09-peek", on); if (on) sfx("pop2", 0.7); };
    if (n0) { for (let i = 0; i < n0; i++) c.add(null, 0); }
    return c;
  }
  // 궤짝과 그 아래 "십 상자 N개" 딱지
  function crateWrap(c) {
    const w = el("div", "w09-cw"), holder = el("div", "w09-hold"), tag = el("p", "w09-tag"), nb = el("b");
    tag.appendChild(el("span", "", "십 상자")); tag.appendChild(nb); tag.appendChild(el("span", "", "개"));
    holder.appendChild(c.root); w.appendChild(holder); w.appendChild(tag);
    return { root: w, holder: holder, tag: tag, set: function (n) { nb.textContent = n; again(tag, "w09-bump"); } };
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    clear(-1); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", "십 상자 " + R().crates * 10 + "개")); box.appendChild(title);
    const dogs = el("div", "dogs w09-idogs"); dogs.appendChild(dough(DOG.point)); dogs.appendChild(img(H, "w09-ibox", "백 상자")); dogs.appendChild(ronnie(RON.run, "run")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
    fit();
  }

  /* 1부: 십 상자를 큰 궤짝에 넣기. 열 번째에 뚜껑이 닫힌다 */
  function play() {
    const NC = R().crates, veryFirst = handDone === 0;
    clear(0);
    const root = el("div", "w09-play"), shelf = el("div", "w09-shelf"), work = el("div", "w09-work"), done = el("div", "w09-done");
    shelf.setAttribute("aria-label", "십 상자 선반");
    const cells = [];
    for (let i = 0; i < 10; i++) cells.push(shelf.appendChild(el("div", "w09-cell")));
    const D = dough(DOG.point), Rn = ronnie(RON.run, "run");
    let crate = makeCrate(0), total = 0, packed = 0, busy = true, phase = veryFirst ? "peek" : "pack", ronTried = false, closeBtn = null;
    const cw = crateWrap(crate); cw.set(0);
    work.appendChild(D); work.appendChild(cw.root); work.appendChild(Rn);
    root.appendChild(shelf); root.appendChild(work); root.appendChild(done); stage.appendChild(root);
    if (NC === 1) done.classList.add("w09-none");

    function boxes() { return Array.prototype.slice.call(shelf.querySelectorAll(".w09-tb")); }
    function ask() { shelf.classList.toggle("w09-ask", !busy && phase === "peek"); crate.root.classList.toggle("w09-ask", !busy && (phase === "pack" || phase === "shake")); }
    function free() { busy = false; ask(); }
    function hold() { busy = true; ask(); }
    function showClose(on) {
      if (closeBtn) { closeBtn.remove(); closeBtn = null; }
      if (on) closeBtn = button("뚜껑 닫기", "", manualClose);
    }
    function refill() {
      cells.forEach(function (cell, i) {
        cell.textContent = ""; cell.classList.remove("gone");
        const b = tenBox(); b.style.setProperty("--r", ((i * 37) % 9 - 4) + "deg"); cell.appendChild(b); bind(b); again(b, "w09-pop");
      });
      sfx("pop2", 0.5);
    }

    // 십 상자 하나를 궤짝으로
    function move(b) {
      const from = b.getBoundingClientRect(), cell = b.parentNode; b.remove(); cell.classList.add("gone");
      crate.add(from); total++; cw.set(total);
    }
    function put(b) {
      if (busy || phase !== "pack" || crate.n >= 10 || !b || !b.parentNode) return;
      move(b);
      if (crate.n === 10) full();
      else if (veryFirst && crate.n === 9 && !ronTried) ronTry();
    }
    // 한 번 손으로 채워 본 뒤에는 궤짝을 누르면 남은 십 상자가 줄줄이 들어간다
    async function auto() {
      hold(); showClose(false);
      while (crate.n < 10 && boxes().length) { move(boxes()[0]); if (crate.n < 10) await wait(130); }
      if (crate.n === 10) full(); else { showClose(true); free(); }
    }
    // 아홉 개에서 로니가 뚜껑을 닫아 본다: 튕겨 열리고 빈자리 하나가 반짝인다
    async function ronTry() {
      ronTried = true; hold(); showClose(false);
      await wait(650); pose(Rn, RON.push); ronTo(LID_OPEN); sfx("bark_roni", 0.5); // 폴짝 뛰어 열린 뚜껑 모서리에 앞발을 댄다
      await wait(700); const shutting = crate.tryClose(); ronTo(LID_SHUT);         // 뚜껑과 함께 내려가 눌렀다가
      await wait(260); ronTo(null); pose(Rn, RON.oops); pose(D, DOG.think);        // 뚜껑이 튕겨 열리면 엉덩방아
      await shutting;
      await sayNext("어? 빈자리가 있어서 안 닫혀!", "gap"); await talked();
      pose(Rn, RON.run, "run"); pose(D, DOG.point);
      say("하나만 더 넣어 봐!", "one"); showClose(true); free();
    }
    // 로니의 앞발 끝(그림 안의 자리 PAW)이 궤짝의 한 점(궤짝 너비·높이에 대한 비율)에 닿게 옮긴다. null 이면 제자리로
    let ronHome = null;
    function ronTo(at) {
      if (!at) { Rn.style.translate = ""; Rn.classList.remove("w09-up"); ronHome = null; return; }
      const h = cw.holder.getBoundingClientRect();
      if (!ronHome) { const r = Rn.getBoundingClientRect(); ronHome = { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height }; } // 뛰기 전 제자리(궤짝 기준)
      Rn.classList.add("w09-up");
      Rn.style.translate = (h.width * at[0] - ronHome.x - ronHome.w * PAW[0]) + "px " + (h.height * at[1] - ronHome.y - ronHome.h * PAW[1]) + "px";
    }
    async function manualClose() {
      if (busy || phase !== "pack") return;
      hold(); pose(D, DOG.think);
      await crate.tryClose(); pose(Rn, RON.oops);
      await sayNext("어? 빈자리가 있어서 안 닫혀!", "gap"); await talked();
      pose(D, DOG.point); pose(Rn, RON.run, "run");
      say("십 상자를 큰 상자에 넣어 봐!", "put"); free();
    }
    // 열 개가 찼다: 반 박자 멈춘 뒤 뚜껑이 닫히고 백 상자가 된다
    async function full() {
      hold(); showClose(false);
      await wait(650);
      crate.close(); sfx("thud", 0.7); sfx("unlock", 0.8); sfx("sparkle", 0.5); burst(crate.root, 14, [TB, "art/cookie-bone.webp", "art/cookie-heart.webp"]);
      pose(D, DOG.cheer, "cheer"); pose(Rn, RON.cheer, "cheer"); sfx("bark_roni", 0.5);
      packed++; handDone++;
      if (packed < NC) {
        // 다 찬 궤짝은 아래로, 새 궤짝과 새 십 상자가 온다
        await wait(1100);
        await toDone();
        crate = makeCrate(0); cw.holder.appendChild(crate.root); again(crate.root, "w09-pop"); refill();
        pose(D, DOG.point); pose(Rn, RON.run, "run");
        await sayNext("또 왔어! 큰 상자를 눌러 봐!", "more"); phase = "pack"; showClose(true); free();
        return;
      }
      await sayNext("열 개가 꽉! 뚜껑이 탁!", "full"); await talked();
      phase = "shake"; pose(D, DOG.point); pose(Rn, RON.sit);
      say("큰 상자를 흔들어 봐!", "shake"); free();
    }
    // 닫힌 궤짝이 작아져 아래 줄로 내려간다. 딱지는 상자마다 100(그 상자에 든 과자 수). 모두 몇 개인지는 식에서만 보인다
    async function toDone(before) {
      const from = crate.root.getBoundingClientRect(), w = el("div", "w09-dw"), b = img(H, "w09-dbox", "백 상자");
      w.appendChild(b); w.appendChild(el("span", "w09-chip w09-gold", "100"));
      crate.root.remove(); if (before) before(); done.appendChild(w); sfx("whoosh", 0.5);
      await flip(b, from, 420); again(w, "w09-bump"); sfx("note_marimba", 0.7);
    }
    // 흔들면 덜컹덜컹, 안을 들여다보면 십 상자 열 개가 그대로
    async function shake() {
      hold(); phase = "done"; crate.wobble();
      await wait(750); crate.peek(true); pose(D, DOG.think);
      await sayNext("덜컹덜컹! 십 상자 10개 그대로!", "rattle"); await talked();
      crate.peek(false); sfx("thud", 0.5); pose(D, DOG.point);
      button("모두 몇 개?", "primary", sum); busy = false;
    }
    async function sum() {
      if (busy) return; busy = true; actions.textContent = "";
      // 빈 선반은 치우고 식이 들어갈 자리를 낸다. 궤짝이 여럿이면 백 상자들을 강아지 위에 크게 나란히 모은다
      const was = work.getBoundingClientRect(), olds = Array.prototype.map.call(done.children, function (w) { return [w, w.getBoundingClientRect()]; });
      function tidy() {
        K.eq.classList.remove("w09-off"); shelf.classList.add("w09-none");
        if (NC > 1) { cw.holder.classList.add("w09-none"); work.classList.add("w09-flat"); done.classList.add("w09-sum"); root.insertBefore(done, work); }
        unfit(); fit(); olds.forEach(function (o) { flip(o[0], o[1], 420); });
      }
      pose(D, DOG.think);
      if (NC > 1) { await toDone(tidy); await wait(500); } else { tidy(); await flip(work, was, 350); }
      setEq([["10", "ten"], "이 ", [String(NC * 10), "moved"], "개"]); sfx("note_marimba", 0.7);
      await wait(1300);
      if (NC > 1) { setEq([["100", "ten"], "이 ", [String(NC), "moved"], "개"]); sfx("note_marimba", 0.7); await wait(1300); }
      await wait(350); // 반 박자 멈춤
      setEq([[String(NC * 100), "big"]]); sfx("fanfare", 0.6); burst(K.eq, 16, [TB, "art/cookie-bone.webp"]);
      pose(D, DOG.cheer, "cheer"); pose(Rn, RON.cheer, "cheer");
      await sayNext("십 상자 " + NC * 10 + "개는 과자 " + NC * 100 + "개!", "sum" + NC); await talked();
      button("눈으로 맞히기 →", "primary", look);
    }

    function onCrate() {
      if (busy) return;
      if (phase === "pack") { if (handDone > 0) auto(); else put(boxes()[0]); }
      else if (phase === "shake") shake();
      else if (phase === "done") crate.wobble();
    }
    cw.holder.setAttribute("role", "button"); cw.holder.tabIndex = 0;
    cw.holder.addEventListener("click", onCrate);
    cw.holder.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onCrate(); } });

    // 처음 한 번: 십 상자를 눌러 열어 본다(과자 10개)
    async function peek(b) {
      hold(); phase = "pack";
      const from = b.getBoundingClientRect(), big = el("div", "w09-open"), pic = img(TBO, "", "과자 10개가 든 십 상자");
      big.appendChild(pic); big.appendChild(el("span", "w09-chip w09-gold", "10")); b.style.visibility = "hidden";
      shelf.appendChild(big); sfx("pop2", 0.8); sfx("note_marimba", 0.6); pose(D, DOG.think);
      await flip(pic, from, 320);
      await sayNext("한 상자에 과자가 10개!", "ten"); await talked(); await wait(300);
      big.remove(); b.style.visibility = ""; again(b, "w09-pop"); pose(D, DOG.point);
      say("십 상자를 큰 상자에 넣어 봐!", "put"); showClose(true); free();
    }

    // 십 상자: 톡 누르면 들어가고, 끌어서 궤짝에 놓아도 된다. 엉뚱한 곳에 놓으면 제자리로
    function bind(b) {
      let start = null;
      b.addEventListener("pointerdown", function (e) {
        if (busy || start || phase === "shake" || phase === "done") return;
        start = { x: e.clientX, y: e.clientY, far: false }; try { b.setPointerCapture(e.pointerId); } catch (err) {}
      });
      b.addEventListener("pointermove", function (e) {
        if (!start || phase !== "pack") return;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (!start.far && Math.hypot(dx, dy) < 10) return;
        if (!start.far) { start.far = true; b.classList.add("w09-drag"); }
        b.style.translate = dx + "px " + dy + "px";
      });
      function end(e) {
        if (!start) return; const s = start; start = null; b.classList.remove("w09-drag");
        const cancel = e.type === "pointercancel" || busy;
        if (!s.far) { if (!cancel) { if (phase === "peek") peek(b); else put(b); } return; }
        const f = cw.holder.getBoundingClientRect(), pad = 24;
        const over = !cancel && e.clientX > f.left - pad && e.clientX < f.right + pad && e.clientY > f.top - pad && e.clientY < f.bottom + pad;
        if (over && phase === "pack") { put(b); return; }
        const from = b.getBoundingClientRect(); b.style.translate = ""; flip(b, from, 300); sfx("poke", 0.5);
      }
      b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
    }

    refill();
    if (veryFirst) say("십 상자를 톡 눌러 봐!", "peek"); else { say("십 상자를 큰 상자에 넣어 봐!", "put"); showClose(true); }
    free(); fit();
  }

  /* 2부: 세지 않고 눈으로 — 몇 개 더 넣으면 꽉 찰까 */
  function look() {
    const have = R().look, need = 10 - have;
    clear(1); say("몇 개 더 넣으면 꽉 찰까?", "look");
    const root = el("div", "w09-play"), work = el("div", "w09-work"), D = dough(DOG.think), Rn = ronnie(RON.sit), crate = makeCrate(have), cw = crateWrap(crate);
    cw.set(have); work.appendChild(D); work.appendChild(cw.root); work.appendChild(Rn); root.appendChild(work); stage.appendChild(root);
    let shown = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (b) { b.disabled = on || b.dataset.wrong === "1"; }); }
    [need - 1, need, need + 1].forEach(function (v) {
      const btn = button(String(v), "w09-opt", async function () {
        if (busy) return;
        if (v !== need) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (shown) { crate.gaps.forEach(function (g) { again(g, "w09-bump"); }); sfx("note_marimba", 0.5); return; }
          // 틀리면 빈자리를 하나씩 세어 보여 준 뒤 같은 물음을 다시 묻는다
          shown = true; busy = true; lock(true); pose(D, DOG.point);
          await sayNext("빈자리를 세어 보자!", "hint"); await wait(500);
          await crate.showGaps(true); await talked();
          say("몇 개 더 넣으면 꽉 찰까?", "look"); pose(D, DOG.think); busy = false; lock(false);
          return;
        }
        busy = true; actions.textContent = ""; pose(Rn, RON.run, "run");
        for (let i = 0; i < need; i++) { await crate.add(Rn.getBoundingClientRect()); cw.set(crate.n); await wait(330); }
        await wait(600);
        crate.close(); sfx("thud", 0.7); sfx("unlock", 0.8); sfx("correct", 0.7); burst(crate.root, 12, [TB, "art/cookie-bone.webp"]);
        pose(D, DOG.cheer, "cheer"); pose(Rn, RON.cheer, "cheer");
        await sayNext("맞아! 열 개가 차야 백 상자!", "right"); await talked();
        button("하나 더 →", "primary", duo);
      });
      btns.push(btn);
    });
    fit();
  }

  /* 3부: 도우 것과 로니 것 견주기(백 상자 하나와 십 상자 여러 개) */
  function duo() {
    const x = R().duo[0], y = R().duo[1], nx = x.h * 100 + x.t * 10, ny = y.h * 100 + y.t * 10, right = nx === ny ? 0 : (nx > ny ? -1 : 1);
    clear(2); stage.classList.add("w09-duo"); say("누구 과자가 더 많을까?", "which");
    function side(isDough, v) {
      const root = el("div", "w09-side"), head = el("div", "w09-head"), d = isDough ? dough(DOG.sit) : ronnie(RON.sit), total = el("span", "w09-total"), loose = el("div", "w09-loose"), hold = el("div", "w09-hold");
      head.appendChild(d); head.appendChild(el("span", "", isDough ? "도우" : "로니"));
      root.appendChild(head); root.appendChild(total); root.appendChild(loose); root.appendChild(hold); stage.appendChild(root);
      const s = { root: root, d: d, v: v, crate: null };
      if (v.h) { s.crate = makeCrate(0); s.crate.close(); s.crate.setChip(""); hold.appendChild(s.crate.root); loose.classList.add("w09-none"); }
      for (let i = 0; i < v.t; i++) { const b = tenBox(); b.style.setProperty("--r", ((i * 53) % 21 - 10) + "deg"); loose.appendChild(b); }
      // 흩어진 십 상자를 궤짝에 넣어 본다: 열 개면 닫히고, 모자라면 튕겨 열리고, 남으면 밖에 남는다
      s.pour = async function () {
        if (!v.t) return;
        s.crate = makeCrate(0); hold.appendChild(s.crate.root); again(s.crate.root, "w09-pop"); await wait(450);
        const bs = Array.prototype.slice.call(loose.children).slice(0, 10);
        for (let i = 0; i < bs.length; i++) { const from = bs[i].getBoundingClientRect(); bs[i].style.visibility = "hidden"; s.crate.add(from, 0.5); await wait(170); }
        await wait(650);
        if (s.crate.n === 10) { s.crate.close(); s.crate.setChip(""); sfx("thud", 0.7); sfx("unlock", 0.7); }
        else await s.crate.tryClose();
        await wait(500);
      };
      s.show = function () { total.textContent = String(v.h * 100 + v.t * 10); if (s.crate) s.crate.setChip(""); };
      return s;
    }
    const A = side(true, x), B = side(false, y);
    let poured = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (b) { b.disabled = on || b.dataset.wrong === "1"; }); }
    async function pour() { poured = true; await sayNext("큰 상자에 넣어 보자!", "pour"); await Promise.all([A.pour(), B.pour()]); await talked(); }
    [["도우", -1], ["똑같아", 0], ["로니", 1]].forEach(function (c) {
      const btn = button(c[0], "w09-opt", async function () {
        if (busy) return;
        if (c[1] !== right) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (poured) return;
          // 틀리면 궤짝에 넣어 보여 준 뒤 같은 물음을 다시 묻는다
          busy = true; lock(true); pose(A.d, DOG.think); await pour();
          say("누구 과자가 더 많을까?", "which"); pose(A.d, DOG.sit); busy = false; lock(false);
          return;
        }
        busy = true; actions.textContent = "";
        if (!poured) await pour();
        A.show(); B.show(); sfx("pop", 0.7);
        await wait(700);
        if (right < 0) { A.root.classList.add("win"); pose(A.d, DOG.cheer, "cheer"); }
        if (right > 0) { B.root.classList.add("win"); pose(B.d, RON.cheer, "cheer"); }
        if (right === 0) { A.root.classList.add("win"); B.root.classList.add("win"); pose(A.d, DOG.cheer, "cheer"); pose(B.d, RON.cheer, "cheer"); }
        const t = x.t || y.t, kind = t === 10 ? "same" : (t < 10 ? "less" : "over");
        sfx("correct", 0.7); burst(msg, 10, [TB, "art/cookie-bone.webp"]);
        await sayNext(kind === "same" ? "똑같아! 십 상자 10개가 백 상자!" : (kind === "less" ? "하나 모자라! 백 상자 쪽이 더 많아!" : "채우고도 남았어! 이쪽이 더 많아!"), kind); await talked();
        button("다 했다 →", "primary", tell);
      });
      btns.push(btn);
    });
    fit();
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const NC = R().crates, words = ["", "라서", ", 스무 개면 백 상자 둘이라서", ", 서른 개면 백 상자 셋이라서"];
    clear(3, true); setEq([["10", "ten"], "이 ", [String(NC * 10), "moved"], "개", "=", [String(NC * 100), "ten"]]); say("왜 그럴까? 말해 줘!", "tell");
    const box = el("div", "why-intro"), dogs = el("div", "dogs w09-idogs");
    dogs.appendChild(dough(DOG.think)); dogs.appendChild(img(H, "w09-ibox", "백 상자")); dogs.appendChild(ronnie(RON.sit)); box.appendChild(dogs);
    box.appendChild(el("p", "why-note", "어른에게: “십 상자 열 개가 모이면 백 상자 하나" + words[NC] + "”라고 말하면 성공이에요."));
    stage.appendChild(box);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
    fit();
  }

  intro();
})();
