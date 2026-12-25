/* 2주: 10 짝꿍. 열 칸 상자의 빈칸 수가 바로 10을 만드는 짝꿍 수라는 것을 도토리를 넣어 보며 깨닫는 수업.
   순서: 만지기(채우기 → 자리 바꾸기) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 2, voice: "voice/w02/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm, DOG = K.DOG, RON = K.RON;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, say = K.say, josa = K.josa, setEq = K.setEq, button = K.button, clear = K.clear;
  const BR = "art/w02-acorn.webp?v=2", GD = "art/w02-acorn-gold.webp?v=2", BOTH = [BR, GD];
  function burst(target, count) { K.burst(target, count, BOTH); }
  // 한 판: 직접 채울 상자(들어 있는 수), 눈으로 맞힐 상자, 견줄 두 상자[들어 있는 수, 밖에 있는 도토리]
  const ROUNDS = [
    { play: 7, look: 6, duo: [[8, 2], [7, 2]] },
    { play: 6, look: 8, duo: [[5, 4], [5, 5]] },
    { play: 8, look: 9, duo: [[6, 3], [6, 4]] },
    { play: 9, look: 7, duo: [[4, 6], [4, 5]] }
  ];
  let round = 0;
  K.scene.classList.add("w02-scene");
  function now() { return ROUNDS[round % ROUNDS.length]; }
  function fullEq(a, n, goldFirst) {
    setEq([[String(a), goldFirst ? "w02-gd" : "w02-br"], "+", [String(n), goldFirst ? "w02-br" : "w02-gd"], "=", ["10", "ten"]]);
  }

  /* 장면 하나: 도우의 열 칸 상자(a개 들어 있음) + 로니의 황금 도토리 바구니.
     opt.loose = 바구니 앞에 꺼내 놓은 황금 도토리 수, opt.gold = 상자 안이 황금 도토리, opt.noDogs, opt.label */
  function makeSet(a, opt) {
    opt = opt || {};
    const root = el("div", "why-set w02-set");
    if (opt.label) root.appendChild(el("p", "why-set-label", opt.label));
    const left = el("div", "why-side"), right = el("div", "why-side");
    const tray = el("div", "why-tray"); tray.setAttribute("aria-label", "열 칸 상자, " + a + "개 들어 있음");
    const cells = [];
    for (let i = 0; i < 10; i++) {
      const c = el(i < a ? "div" : "button", "why-cell w02-cell");
      if (i < a) c.appendChild(img(opt.gold ? GD : BR, "why-cookie")); else { c.type = "button"; c.disabled = true; c.setAttribute("aria-label", "빈칸"); }
      cells.push(c); tray.appendChild(c);
    }
    let dough = null, ronnie = null, basket = null;
    if (!opt.noDogs) {
      dough = img(DOG.sit, "why-dog", "도우"); left.appendChild(dough);
      const row = el("div", "w02-ron"); ronnie = img(RON.sit, "why-dog small", "로니"); row.appendChild(ronnie);
      basket = el("div", "w02-basket"); basket.appendChild(img("art/w02-basket.webp", "w02-bk"));
      for (let i = 0; i < 6; i++) basket.appendChild(img(GD, "w02-heap"));
      basket.appendChild(img("art/w02-basket-front.webp", "w02-bk", "황금 도토리 바구니")); row.appendChild(basket); right.appendChild(row);
    }
    left.appendChild(tray);
    const slots = [];
    if (opt.loose) {
      const loose = el("div", "why-loose");
      for (let i = 0; i < opt.loose; i++) { const s = el("div", "why-slot"); s.appendChild(img(GD, "why-cookie loose", "황금 도토리")); slots.push(s); loose.appendChild(s); }
      right.appendChild(loose);
    }
    root.appendChild(left); if (right.firstChild) root.appendChild(right);
    let filled = a, closing = false, onFull = null, onExtra = null;
    const set = { root: root, tray: tray };
    set.pose = function (d, r) {
      if (dough && d) { dough.src = DOG[d]; dough.classList.toggle("cheer", d === "cheer"); }
      if (ronnie && r) { ronnie.src = RON[r]; ronnie.classList.toggle("run", r === "run"); ronnie.classList.toggle("cheer", r === "cheer"); }
    };
    // 도토리 c 를 다음 빈칸에 앉힌다. from = 날아오기 시작하는 자리
    function seat(c, from, vol, cell) {
      cell = cell || cells.filter(function (x) { return !x.querySelector(".why-cookie"); })[0]; filled++; cell.disabled = true;
      cell.textContent = ""; cell.classList.remove("ask", "found", "w02-left"); cell.appendChild(c);
      const to = c.getBoundingClientRect(); sfx("m_wood", vol);
      const fly = (c.animate && !calm) ? c.animate([{ transform: "translate(" + (from.left + from.width / 2 - to.left - to.width / 2) + "px," + (from.top + from.height / 2 - to.top - to.height / 2) + "px) scale(1.15)" }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.3,.8,.4,1)" }).finished : Promise.resolve();
      return fly.then(function () { c.classList.add("landed"); });
    }
    function lid() { tray.classList.add("locked"); tray.setAttribute("aria-label", "꽉 찬 10 상자"); tray.appendChild(el("div", "w02-lid")); }
    // 깨닫는 순간: 반 박자 멈췄다가 뚜껑이 닫히고, 도토리가 통통 튀고, 10 도장이 쾅
    function close(quiet) {
      if (filled < 10 || closing) return Promise.resolve(false);
      closing = true;
      return wait(500).then(function () {
        tray.classList.add("full"); lid(); sfx("unlock", quiet ? 0.3 : 0.7);
        Array.prototype.forEach.call(tray.querySelectorAll(".why-cookie"), function (c, i) { c.classList.remove("landed"); c.style.animationDelay = (i * 45) + "ms"; c.classList.add("w02-hop"); });
        return wait(quiet ? 220 : 420);
      }).then(function () {
        tray.appendChild(el("div", "w02-stamp", "10")); sfx("stamp", quiet ? 0.4 : 0.85);
        if (!quiet) { sfx("sparkle", 0.6); burst(tray, 12); }
        if (onFull) onFull();
        return true;
      });
    }
    // 꺼내 놓은 황금 도토리 하나를 다음 빈칸으로
    function move(slot, quiet) {
      const c = slot.firstChild; if (!c || filled >= 10) return Promise.resolve(false);
      const from = c.getBoundingClientRect();
      c.style.transform = ""; c.classList.remove("loose", "dragging"); slot.classList.add("gone");
      return seat(c, from, quiet ? 0.3 : 0.8).then(function () { return close(quiet); });
    }
    function nope(slot) { slot.classList.remove("shake"); void slot.offsetWidth; slot.classList.add("shake"); }
    // 견주기: 꺼내 놓은 도토리를 모두 넣는다. 모자라면 빈칸이 남아 깜빡인다
    set.fillAll = function () {
      let p = Promise.resolve();
      slots.slice(0, 10 - a).forEach(function (s) { p = p.then(function () { return move(s, true); }).then(function () { return wait(140); }); });
      return p.then(function () {
        cells.slice(filled).forEach(function (c) { c.classList.add("w02-left"); });
      });
    };
    // 바구니(또는 도우)에서 count 개가 하나씩 날아와 들어간다
    set.fillFrom = function (who, count, src, each) {
      const source = who === "dough" ? dough : basket; let p = Promise.resolve();
      for (let i = 1; i <= count; i++) {
        p = p.then(function () {
          if (filled >= 10) return;
          const r = source.getBoundingClientRect();
          const done = seat(img(src, "why-cookie"), { left: r.left + r.width * 0.3, top: r.top + r.height * 0.2, width: r.width * 0.4, height: r.height * 0.4 }, 0.6);
          if (each) each(filled - a);
          return done.then(function () { return wait(230); });
        });
      }
      return p.then(function () { return close(false); });
    };
    // 준비 전(빈칸을 다 세기 전)에 도토리를 누르면: 도토리가 도리도리, 빈칸이 반짝
    let ready = false;
    if (opt.wait) slots.forEach(function (slot) {
      slot.addEventListener("pointerdown", function () {
        if (ready) return; nope(slot); sfx("poke", 0.4);
        tray.classList.remove("w02-here"); void tray.offsetWidth; tray.classList.add("w02-here");
      });
    });
    // 자리 바꾸기: 빈칸을 누르면 도우의 도토리가 그 칸으로 날아온다
    set.tapFill = function (src, each, cbFull) {
      onFull = cbFull;
      cells.forEach(function (c) {
        if (c.tagName !== "BUTTON") return;
        c.disabled = false; c.classList.add("ask");
        c.addEventListener("click", function () {
          if (c.querySelector(".why-cookie") || filled >= 10) return;
          const r = dough.getBoundingClientRect();
          const done = seat(img(src, "why-cookie"), { left: r.left + r.width * 0.3, top: r.top + r.height * 0.2, width: r.width * 0.4, height: r.height * 0.4 }, 0.7, c);
          each(filled - a); done.then(function () { return close(false); });
        });
      });
    };
    set.interactive = function (cbFull, cbExtra) {
      onFull = cbFull; onExtra = cbExtra; ready = true;
      slots.forEach(function (slot) {
        const c = slot.firstChild; let start = null;
        c.addEventListener("pointerdown", function (e) {
          if (!c.classList.contains("loose")) return;
          start = { x: e.clientX, y: e.clientY, far: false }; try { c.setPointerCapture(e.pointerId); } catch (err) {} c.classList.add("dragging");
        });
        c.addEventListener("pointermove", function (e) {
          if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
          if (Math.abs(dx) + Math.abs(dy) > 8) start.far = true;
          c.style.transform = "translate(" + dx + "px," + dy + "px)";
        });
        function end(e) {
          if (!start) return; const s = start; start = null; c.classList.remove("dragging");
          const f = tray.getBoundingClientRect(), pad = 40;
          const over = e.clientX > f.left - pad && e.clientX < f.right + pad && e.clientY > f.top - pad && e.clientY < f.bottom + pad;
          if (e.type === "pointercancel" || (s.far && !over)) { c.style.transform = ""; return; }
          // 꽉 찬 뒤에는 더 들어가지 않는다: 빈칸 수만큼만
          if (filled >= 10) { c.style.transform = ""; nope(slot); sfx("poke", 0.5); if (onExtra) onExtra(); return; }
          move(slot);
        }
        c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end);
      });
    };
    // 빈칸을 모두 눌러 보게 한다. 누른 차례대로 수가 붙는다
    set.askEmpty = function (cb) {
      let found = 0; const empties = cells.slice(a);
      empties.forEach(function (c) {
        c.disabled = false; c.classList.add("ask");
        c.addEventListener("click", function () {
          if (c.classList.contains("found") || c.disabled) return; c.classList.add("found"); c.classList.remove("ask"); sfx("note_marimba", 0.7);
          c.appendChild(el("span", "w02-num", String(++found)));
          if (found === empties.length) { empties.forEach(function (x) { x.disabled = true; }); cb(); }
        });
      });
    };
    // 로니가 빈칸마다 발도장을 찍으며 센다
    set.pawCount = function () {
      let p = Promise.resolve();
      cells.slice(filled).forEach(function (c, i) {
        p = p.then(function () {
          if (closing || c.querySelector(".why-cookie")) return;
          c.textContent = ""; c.appendChild(img("art/w02-paw.webp", "w02-paw")); c.appendChild(el("span", "w02-num", String(i + 1))); sfx("pop2", 0.6);
          return wait(520);
        });
      });
      return p;
    };
    // 말하기 화면용: 처음부터 꽉 찬 상자
    set.showFull = function () {
      while (filled < 10) { cells[filled].appendChild(img(GD, "why-cookie")); filled++; }
      closing = true; lid(); tray.appendChild(el("div", "w02-stamp", "10"));
    };
    set.ribbon = function (text) { tray.appendChild(el("div", "w02-ribbon", text)); };
    return set;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const a = now().play;
    clear(-1); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", a + "의 짝꿍은?")); box.appendChild(title);
    const dogs = el("div", "dogs"); dogs.appendChild(img(DOG.point, "why-dog", "도우")); dogs.appendChild(img(RON.run, "why-dog small run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 빈칸을 세고, 빈칸만큼 황금 도토리를 넣는다 */
  function play() {
    const a = now().play, n = 10 - a, first = round % ROUNDS.length === 0;
    clear(0); setEq([[String(a), "w02-br"], "+", ["?", "w02-q"], "=", "10"]); say("빈칸을 콕콕 눌러 봐!", "tap");
    const s = makeSet(a, { loose: n + 2, wait: true }); stage.appendChild(s.root); s.pose("point", "sit");
    let talking = false;
    s.askEmpty(function () {
      say("빈칸 " + n + "개! 황금 도토리를 쏙!", first ? "fill7" : "fill"); s.pose("sit", "run");
      s.interactive(function () {
        talking = true; fullEq(a, n); say("꽉 찼다, 10!", "full"); s.pose("cheer", "cheer"); sfx("bark_roni", 0.5);
        wait(2400).then(function () {
          say(josa(a, "과", "와") + " " + josa(n, "은", "는") + " 10 짝꿍!", first ? "pair7" : "pair");
          s.ribbon(josa(a, "과", "와") + " " + josa(n, "은", "는") + " 짝꿍"); s.pose("point", "sit"); sfx("note_harp", 0.6);
          return wait(3800);
        }).then(function () { talking = false; button("자리를 바꾸면?", "primary", swap); });
      }, function () { if (!talking) say("꽉 차서 더는 안 들어가!", "over"); });
    });
  }

  /* 1부 이어서: 자리를 바꾼 상자. 황금 n개가 들어 있고 도우의 갈색 도토리가 a개 들어간다 */
  function swap() {
    const a = now().play, n = 10 - a, first = round % ROUNDS.length === 0;
    clear(0); setEq([[String(n), "w02-gd"], "+", ["?", "w02-q"], "=", "10"]); say("자리를 바꾸면 몇 개?", "swap");
    const s = makeSet(n, { gold: true }); stage.appendChild(s.root); s.pose("think", "sit");
    // 빈칸을 하나씩 눌러 채운다(식의 수가 따라 올라간다). 단추는 남은 칸을 한꺼번에 채워 주는 도움
    let tapped = false, over = false, all = null;
    // '와르르!'는 빈칸을 한 번 눌러 본 뒤에(또는 한참 망설이면) 나온다. 단추만 누르고 지나가지 않게
    function showAll() { if (all || over) return; all = button("와르르!", "", function () { all.disabled = true; s.fillFrom("dough", a, BR, count); }); }
    function count(k) {
      if (k === 1) { tapped = true; showAll(); s.pose("point", "run"); setEq([[String(n), "w02-gd"], "+", ["1", "w02-br"]]); }
      else if (eq.children[2]) eq.children[2].textContent = String(k);
    }
    // 묻는 말이 끝나도 안 누르면 "빈칸을 눌러 봐"라고 알려 준다
    // (움직임 줄임 모드에서도 묻는 말이 잘리지 않게 K.wait 대신 실제 시간으로 기다린다)
    setTimeout(function () {
      if (tapped || over) return;
      say("빈칸을 콕콕 눌러 봐!", "tap"); s.pose("point", "sit");
      setTimeout(showAll, 7000);
    }, 3200);
    s.tapFill(BR, count, function () {
      over = true; actions.textContent = "";
      fullEq(n, a, true); say(n + "의 짝꿍은 " + a + "! 서로 짝꿍!", first ? "swap7" : "swapdone");
      s.ribbon(josa(n, "과", "와") + " " + a + "도 짝꿍"); s.pose("cheer", "cheer"); sfx("fanfare", 0.6); burst(eq, 14);
      wait(3200).then(function () { button("눈으로 맞히기 →", "primary", look); });
    });
  }

  /* 2부: 넣지 않고 눈으로 맞히기. 틀리면 로니가 빈칸마다 발도장을 찍어 센다 */
  function look() {
    const a = now().look, n = 10 - a;
    clear(1); setEq([[String(a), "w02-br"], "+", ["?", "w02-q"], "=", "10"]); say("몇 개 더 넣으면 10?", "look");
    const s = makeSet(a); stage.appendChild(s.root); s.pose("think", "sit");
    let shown = false, done = false; const btns = [];
    (n === 1 ? [1, 2, 3] : [n - 1, n, n + 1]).forEach(function (v) {
      const btn = button(String(v), "w02-opt", function () {
        if (done) return;
        if (v !== n) {
          btn.dataset.tried = "1"; btn.disabled = true;
          if (shown) { say("빈칸이 몇 칸이었지?", "again"); return; }
          shown = true; say("빈칸을 같이 세어 볼까?", "hint"); s.pose("point", "run");
          btns.forEach(function (x) { x.disabled = true; });
          wait(1300).then(function () { return s.pawCount(); }).then(function () {
            btns.forEach(function (x) { if (!x.dataset.tried) x.disabled = false; });
            say("빈칸이 몇 칸이었지?", "again"); s.pose("think", "sit");
          });
          return;
        }
        done = true; actions.textContent = ""; s.pose("sit", "run");
        s.fillFrom("basket", n, GD).then(function () {
          fullEq(a, n); say("맞아! " + n + "칸 채우면 딱 10!", "right");
          s.pose("cheer", "cheer"); sfx("correct", 0.7); burst(eq, 10);
          return wait(2800);
        }).then(function () { button("하나 더 →", "primary", duo); });
      });
      btns.push(btn);
    });
  }

  /* 3부: 두 상자 견주기. 빈칸 수와 도토리 수가 같은 쪽만 딱 10 */
  function duo() {
    const pairs = now().duo, good = pairs[0][0] + pairs[0][1] === 10 ? 0 : 1, need = 10 - pairs[good][0];
    clear(2); stage.classList.add("duo"); K.scene.classList.add("w02-duo"); say("어느 쪽이 딱 10이 될까?", "which");
    // 식 자리가 비는 단계라 그 자리에 도우와 로니가 서서 지켜본다
    const dogs = el("div", "w02-duodogs"), dough = img(DOG.think, "why-dog", "도우"), ronnie = img(RON.sit, "why-dog small", "로니");
    dogs.appendChild(dough); dogs.appendChild(ronnie); stage.appendChild(dogs);
    function pose(d, r) { dough.src = DOG[d]; dough.classList.toggle("cheer", d === "cheer"); ronnie.src = RON[r]; ronnie.classList.toggle("run", r === "run"); ronnie.classList.toggle("cheer", r === "cheer"); }
    const names = pairs.map(function (p) { return josa(p[0], "과", "와") + " " + p[1]; });
    const sets = pairs.map(function (p, i) { return makeSet(p[0], { noDogs: true, loose: p[1], label: names[i] }); });
    let busy = false, tried = -1; const btns = [];
    function pick(i) {
      if (busy || i === tried) return; busy = true; btns.forEach(function (b) { b.disabled = true; }); pose("point", "run");
      if (i !== good) {
        // 틀린 쪽: 그 상자만 넣어 보여 준다(빈칸이 남아 깜빡인다). 그 뒤 다시 묻는다
        tried = i;
        sets[i].fillAll().then(function () { return wait(1600); }).then(function () {
          sets[i].root.classList.add("w02-tried"); btns[good].disabled = false; busy = false;
          say("어느 쪽이 딱 10이 될까?", "which"); pose("think", "sit");
        });
        return;
      }
      actions.textContent = "";
      Promise.all(sets.map(function (s) { return s.fillAll(); })).then(function () { return wait(600); }).then(function () {
        sets[good].root.classList.add("w02-win");
        say("맞아! 빈칸 " + need + "칸에 딱 " + need + "개!", "duoright"); sfx("correct", 0.7); sfx("bark_dough", 0.5); burst(msg, 10); pose("cheer", "cheer");
        return wait(3000);
      }).then(function () { button("다 했다 →", "primary", tell); });
    }
    sets.forEach(function (s, i) { stage.appendChild(s.root); s.root.addEventListener("click", function () { pick(i); }); btns.push(button(names[i], "", function () { pick(i); })); });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const a = now().play, n = 10 - a;
    clear(3); K.scene.classList.remove("w02-duo"); fullEq(a, n); say("왜 짝꿍일까? 말해 줘!", "tell");
    const box = el("div", "why-intro w02-tellbox"), dogs = el("div", "dogs");
    dogs.appendChild(img(DOG.think, "why-dog", "도우")); dogs.appendChild(img(RON.sit, "why-dog small", "로니")); box.appendChild(dogs);
    const s = makeSet(a, { noDogs: true }); s.showFull(); s.root.classList.add("w02-tell"); box.appendChild(s.root);
    box.appendChild(el("p", "why-note", "어른에게: “" + a + "칸이 차 있으니까 빈칸 " + n + "칸만큼 넣어야 10이 돼”라고 말하면 성공이에요."));
    stage.appendChild(box);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
