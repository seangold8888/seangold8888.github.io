/* 1주: 가르기와 모으기. 한 바구니를 두 접시에 어떻게 나눠 담아도, 모으면 모두는 그대로.
   순서: 만지기(담기 → 옮기기 → 모으기) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 1, voice: "voice/w01/" });
  const msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, say = K.say, josa = K.josa, setEq = K.setEq, button = K.button, clear = K.clear, burst = K.burst;
  // 놀람·낑낑·꼬리 살랑 전용 그림은 아직 없어 있는 자세에 움직임을 더해 쓴다
  const DOG = Object.assign({}, K.DOG, { wow: K.DOG.cheer });
  const RON = Object.assign({}, K.RON, { whine: K.RON.sit, wag: K.RON.cheer });
  const FRUIT = { bone: "art/cookie-bone.webp", heart: "art/cookie-heart.webp" };
  // 한 판은 같은 바구니(모두 total개)로 끝까지 간다: 직접 나누기 → 눈으로 맞히기(look = 도우가 가져간 수) → 견줄 두 가르기.
  // 견주기는 셋째 판만 한쪽이 하나 적다(늘 "똑같아"만 누르지 않게). 많은 쪽은 그 판의 바구니 수(6)라서 말하기 "모두 6"으로 이어진다.
  const ROUNDS = [
    { total: 7, fruit: "bone", look: 4, duo: [[4, 3], [2, 5]] },
    { total: 9, fruit: "heart", look: 4, duo: [[5, 4], [3, 6]] },
    { total: 6, fruit: "bone", look: 2, duo: [[5, 1], [3, 2]] },
    { total: 8, fruit: "heart", look: 5, duo: [[6, 2], [3, 5]] }
  ];
  let round = 0;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  // "4와" "3과" 의 조사만
  function wa(n) { return josa(n, "과", "와").slice(String(n).length); }
  function again(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
  // 자리를 옮긴 뒤, 옛 자리에서 새 자리로 날아오게 한다
  function fly(node, from, ms) {
    const to = node.getBoundingClientRect();
    if (!node.animate || calm) return Promise.resolve();
    return node.animate([{ transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(1.15)" }, { transform: "none" }], { duration: ms || 320, easing: "cubic-bezier(.3,.8,.4,1)" }).finished.catch(function () {});
  }

  /* 무대: 가운데 바구니(모두 total개), 도우의 파란 접시, 로니의 노란 접시.
     opt.dough 를 주면 그만큼은 도우 접시에 놓고 나머지는 로니 접시 덮개 밑에 숨긴다(눈으로 맞히기). */
  function makeBoard(total, fruit, opt) {
    opt = opt || {};
    const root = el("div", "w01-board idle");
    const sideA = el("div", "w01-side a"), sideB = el("div", "w01-side b"), mid = el("div", "w01-mid");
    const dough = img(DOG.point, "why-dog", "도우"), ronnie = img(RON.sit, "why-dog small", "로니");
    const sign = el("p", "w01-sign", "모두"); sign.appendChild(el("b", "", String(total)));
    // 바구니는 뒤판 그림 · 쿠키 더미 · 앞판 그림 세 겹(쿠키가 바구니 안에 서 있다)
    const basket = el("div", "w01-basket"), heap = el("div", "w01-heap"), yelp = el("span", "w01-yelp", "낑낑…");
    basket.style.setProperty("--cols", total <= 6 ? 3 : (total <= 8 ? 4 : 5)); basket.setAttribute("aria-label", "바구니");
    basket.appendChild(img("art/w01-basket.webp", "w01-bk")); basket.appendChild(heap); basket.appendChild(img("art/w01-basket-front.webp", "w01-bf"));
    const box = {}, grid = {}, num = {};
    [["a", "도우 접시"], ["b", "로니 접시"]].forEach(function (p) {
      const k = p[0], plate = el("div", "w01-plate " + k); plate.setAttribute("role", "button"); plate.tabIndex = 0; plate.setAttribute("aria-label", p[1]);
      grid[k] = el("div", "w01-grid"); num[k] = el("span", "w01-num " + k, "0"); plate.appendChild(grid[k]); plate.appendChild(num[k]); box[k] = plate;
      function press() {
        if (mode === "fill") { const it = items.filter(function (i) { return i.at === "k"; })[0]; if (it) move(it, k); }
        else if (mode === "gather") gather(k);
      }
      // 한 번 누르면 하나: 손가락·마우스는 pointerup 한 곳에서만 센다. 뒤따르는 click 은 세지 않는다
      // (과자가 담기며 줄이 바뀌면 click 이 접시에 떨어져 하나가 더 담기던 문제).
      let down = false;
      plate.addEventListener("pointerdown", function () { down = true; });
      plate.addEventListener("pointerup", function (e) {
        const was = down; down = false;
        if (!was || (mode === "fill" && e.target.closest && e.target.closest(".w01-it"))) return;   // 담는 중 접시 위 과자를 누른 것은 과자 쪽에서 센다
        press();
      });
      plate.addEventListener("pointercancel", function () { down = false; });
      plate.addEventListener("pointerleave", function () { down = false; });
      plate.addEventListener("click", function (e) { if (!e.detail) press(); });   // 손가락·마우스가 아닌 누름(보조 기기)만
      plate.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(); } });
    });
    box.k = basket;
    sideA.appendChild(dough); sideA.appendChild(box.a); sideB.appendChild(ronnie); sideB.appendChild(yelp); sideB.appendChild(box.b); basket.appendChild(sign); mid.appendChild(basket);
    root.appendChild(sideA); root.appendChild(mid); root.appendChild(sideB);
    const slots = [], items = [];
    let mode = "idle", onChange = null, flying = 0, cloth = null;
    for (let i = 0; i < total; i++) {
      const s = el("div", "w01-slot"), node = el("div", "w01-it"); node.appendChild(img(FRUIT[fruit], "", ""));
      const it = { node: node, slot: i, at: "k" }; slots.push(s); items.push(it); heap.appendChild(s);
      s.appendChild(node);
      if (opt.dough != null) s.classList.add(i < opt.dough ? "ta" : "tb");   // 빈자리 색: 도우가 가져간 자리 · 로니가 가져간 자리
      hook(it);
    }
    if (opt.dough != null) { cloth = el("div", "w01-cloth"); cloth.appendChild(img("art/w01-cover.webp", "", "덮개")); cloth.appendChild(el("span", "", "?")); box.b.appendChild(cloth); num.b.style.visibility = "hidden"; }
    function count(k) { return items.filter(function (i) { return i.at === k; }).length; }
    function counts() { return { a: count("a"), b: count("b"), k: count("k") }; }
    function show() { ["a", "b"].forEach(function (k) { const v = String(count(k)); if (num[k].textContent !== v) { num[k].textContent = v; again(num[k], "tick"); } }); }
    show();
    // 과일 하나를 to(k: 바구니, a·b: 접시)로 옮긴다
    function put(it, to, quiet) {
      const node = it.node, from = node.getBoundingClientRect(), prev = it.at;
      node.style.transform = ""; node.classList.remove("dragging", "landed"); it.at = to;
      if (to === "k") { slots[it.slot].appendChild(node); slots[it.slot].classList.remove("gone", "ask"); }
      else { grid[to].appendChild(node); if (prev === "k") slots[it.slot].classList.add("gone"); }
      show(); sfx(quiet ? "pop2" : "pop", quiet ? 0.4 : 0.8);
      const dest = box[to]; dest.classList.add("lift"); flying++;
      return fly(node, from).then(function () { flying--; if (!flying) [box.a, box.b, box.k].forEach(function (b) { b.classList.remove("lift"); }); node.classList.add("landed"); return prev; });
    }
    // 옮기자마자 알린다(날아가는 동안 연달아 눌러도 판이 어긋나지 않게)
    function move(it, to) { const prev = it.at, p = put(it, to); if (onChange) onChange({ type: "move", from: prev, to: to }); return p; }
    // 여러 개를 차례로
    function sweep(list, to) {
      let p = Promise.resolve();
      list.forEach(function (it) { p = p.then(function () { put(it, to, true); return wait(110); }); });
      return p.then(function () { return wait(330); });
    }
    const gathering = {};
    function gather(k) {
      const list = items.filter(function (i) { return i.at === k; });
      if (gathering[k]) return;
      if (!list.length) { again(box[k], "nudge"); sfx("poke", 0.4); return; }
      gathering[k] = true; box[k].classList.remove("call");
      sweep(list, "k").then(function () { gathering[k] = false; if (onChange) onChange({ type: "gather", from: k }); });
    }
    function hit(x, y) {
      let best = null, bestD = 1e9;
      ["a", "b"].forEach(function (k) {
        const f = box[k].getBoundingClientRect(), pad = 26;
        if (x < f.left - pad || x > f.right + pad || y < f.top - pad || y > f.bottom + pad) return;
        const d = Math.abs(x - (f.left + f.width / 2)) + Math.abs(y - (f.top + f.height / 2));
        if (d < bestD) { bestD = d; best = k; }
      });
      return best;
    }
    function hook(it) {
      const node = it.node; let start = null;
      node.addEventListener("pointerdown", function (e) {
        if ((mode !== "fill" && mode !== "move") || start) return;
        start = { x: e.clientX, y: e.clientY, far: false }; try { node.setPointerCapture(e.pointerId); } catch (x) {}
        node.classList.add("dragging"); box[it.at].classList.add("lift");
      });
      node.addEventListener("pointermove", function (e) {
        if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.abs(dx) + Math.abs(dy) > 8) start.far = true;
        node.style.transform = "translate(" + dx + "px," + dy + "px)";
      });
      function back() { node.style.transform = ""; node.classList.remove("dragging"); if (!flying) box[it.at].classList.remove("lift"); }
      function end(e) {
        if (!start) return; const s = start; start = null;
        if (e.type === "pointercancel" || (mode !== "fill" && mode !== "move")) { back(); return; }
        let to;
        if (s.far) { to = hit(e.clientX, e.clientY); if (!to || to === it.at) { back(); return; } }
        else if (it.at === "k") { back(); again(box.a, "nudge"); again(box.b, "nudge"); sfx("poke", 0.4); return; }   // 바구니 과일을 그냥 누르면: 접시가 손짓한다
        else if (mode === "fill") { const k = it.at, next = items.filter(function (i) { return i.at === "k"; })[0]; back(); if (next) move(next, k); return; }   // 담는 중에 접시 위를 누르면 그 접시에 하나 더
        else to = it.at === "a" ? "b" : "a";                                                                          // 옮기는 중에 접시 과일을 누르면 옆 접시로
        move(it, to);
      }
      node.addEventListener("pointerup", end); node.addEventListener("pointercancel", end);
    }
    return {
      root: root, sign: sign, counts: counts,
      mode: function (m, cb) { mode = m; if (cb !== undefined) onChange = cb; root.className = "w01-board " + m; box.a.classList.toggle("call", m === "gather" && count("a") > 0); box.b.classList.toggle("call", m === "gather" && count("b") > 0); },
      pose: function (d, r) {
        if (d) { dough.src = DOG[d]; dough.classList.remove("cheer"); if (d === "cheer" || d === "wow") again(dough, "cheer"); }
        if (r) { ronnie.src = RON[r]; ronnie.classList.toggle("run", r === "run"); ronnie.classList.toggle("sad", r === "whine"); yelp.classList.toggle("on", r === "whine"); ronnie.classList.remove("cheer"); if (r === "cheer" || r === "wag") again(ronnie, "cheer"); }
      },
      pulse: function (big) { again(sign, big ? "big" : "pulse"); },
      // 눈으로 맞히기 첫머리: 바구니에서 도우 접시로, 나머지는 로니 접시 덮개 밑으로 들어간다. 바구니에는 빈자리가 남는다
      deal: function () {
        return wait(700).then(function () { return sweep(items.slice(0, opt.dough), "a"); }).then(function () {
          let p = Promise.resolve();
          items.slice(opt.dough).forEach(function (it) {
            p = p.then(function () { put(it, "b", true).then(function () { it.at = "h"; it.node.remove(); show(); }); return wait(110); });
          });
          return p.then(function () { return wait(450); });
        });
      },
      // 틀렸을 때: 도우 접시 것을 바구니 자리로 돌려 놓아 로니 몫의 빈자리만 남긴다 / 다시 접시로
      toBasket: function () { return sweep(items.filter(function (i) { return i.at === "a"; }), "k").then(function () { slots.forEach(function (s) { if (s.classList.contains("gone")) s.classList.add("ask"); }); }); },
      toPlate: function () { slots.forEach(function (s) { s.classList.remove("ask"); }); return sweep(items.filter(function (i) { return i.at === "k"; }), "a"); },
      reveal: function () {
        if (cloth) { cloth.classList.add("off"); sfx("whoosh", 0.5); const c = cloth; cloth = null; setTimeout(function () { c.remove(); }, 650); }
        num.b.style.visibility = "";
        let p = wait(350);
        items.filter(function (i) { return i.at === "h"; }).forEach(function (it) {
          p = p.then(function () { it.at = "b"; grid.b.appendChild(it.node); it.node.classList.add("landed"); show(); sfx("pop2", 0.5); return wait(170); });
        });
        return p;
      }
    };
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const r = R();
    clear(-1); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", "나눠도 " + r.total + "?")); box.appendChild(title);
    const dogs = el("div", "dogs"); dogs.appendChild(img(DOG.point, "why-dog", "도우")); dogs.appendChild(img(RON.run, "why-dog small run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 담기 → 옮기기 → 모으기 */
  function play() {
    const r = R(), T = r.total, pic = [FRUIT[r.fruit]];
    clear(0); say("두 접시에 나눠 담아 봐!", "put");
    const b = makeBoard(T, r.fruit); stage.appendChild(b.root); b.pose("point", "sit");
    let phase = "fill", moves = 0, sad = false;
    function split() { const c = b.counts(); setEq([[String(c.a), "ten"], wa(c.a), [String(c.b), "moved"]]); }
    // 로니 접시가 너무 적으면(0·1개) 낑낑, 하나 받으면 바로 신이 난다
    function mood(ev) {
      const got = ev && ev.to === "b";
      if (sad && got) { sad = false; b.pose(null, "wag"); sfx("bark_roni", 0.5); }
      else if (!sad && !got && b.counts().b <= 1) { sad = true; b.pose(null, "whine"); }
    }
    b.mode("fill", function (ev) {
      const c = b.counts();
      if (phase === "fill") {
        if (c.k > 0) return;
        phase = "wait"; b.mode("idle");
        wait(500).then(function () {
          // 한 접시에 다 담았으면(7과 0) "둘로 나눠 담았네"는 건너뛰고 바로 다음 말로
          const one = !c.a || !c.b;
          split(); sfx("note_marimba", 0.7); if (!one) say("둘로 나눠 담았네!", "split"); b.pose("think", null); mood();
          return wait(one ? 900 : 2400);
        }).then(function () {
          phase = "move"; b.mode("move"); b.pose("point", sad ? null : "run");
          if (sad) say("로니가 낑낑! 하나 나눠 줘!", "whine"); else say("하나를 옆 접시로 옮겨 봐!", "move");
        });
      } else if (phase === "move" && ev.type === "move") {
        moves++; split(); b.pulse(); sfx("note_marimba", 0.7); mood(ev);
        if (moves < 3) { if (msg.textContent !== "한 번 더 옮겨 봐!") say("한 번 더 옮겨 봐!", "again"); return; }
        phase = "wait"; b.mode("idle");
        // 깨닫는 순간: 반 박자 멈췄다가 '모두' 팻말이 크게 튄다
        wait(500).then(function () {
          b.pulse(true); sfx("unlock", 0.8); sfx("sparkle", 0.6); burst(b.sign, 12, pic); b.pose("wow", sad ? null : "cheer");
          say("옮겨도 다 합치면 그대로야!", "still");
          return wait(3000);
        }).then(function () {
          phase = "gather"; b.mode("gather"); b.pose("point", sad ? null : "sit"); say("접시를 눌러 다시 모아 봐!", "gather");
        });
      } else if (phase === "gather" && ev.type === "gather") {
        if (c.k < T) return;
        phase = "wait"; b.mode("idle");
        wait(500).then(function () {
          setEq([[String(T), "big"]]); b.pulse(true); sfx("fanfare", 0.6); burst(K.eq, 16, pic); b.pose("cheer", "cheer"); sfx("bark_dough", 0.5);
          say("모으니까 다시 " + T + "개!", "back" + T);
          return wait(2600);
        }).then(function () { button("눈으로 맞히기 →", "primary", look); });
      }
    });
  }

  /* 2부: 세지 않고 눈으로 맞히기 — 로니 접시는 덮개 밑 */
  function look() {
    const r = R(), T = r.total, d = r.look, ans = T - d, pic = [FRUIT[r.fruit]];
    clear(1); say("로니 접시엔 몇 개 숨었을까?", "look");
    const b = makeBoard(T, r.fruit, { dough: d }); stage.appendChild(b.root); b.pose("think", "sit");
    let shown = false, chain = b.deal().then(function () { setEq([[String(d), "ten"], wa(d), ["?", "moved"]]); [ans - 1, ans, ans + 1].forEach(option); });
    function option(n) {
      const btn = button(String(n), "w01-opt", function () {
        if (n !== ans) {
          btn.disabled = true; say("빈자리가 몇 개인지 세어 봐!", "hint"); b.pose("point", null);
          if (!shown) { shown = true; chain = chain.then(function () { return b.toBasket(); }); }
          return;
        }
        actions.textContent = "";
        chain = chain.then(function () { return shown ? b.toPlate() : null; }).then(function () { return b.reveal(); }).then(function () { return wait(400); }).then(function () {
          setEq([[String(d), "ten"], wa(d), [String(ans), "moved"]]); b.pulse(true); say("맞아! 모으면 딱 맞지?", "right");
          b.pose("cheer", "wag"); sfx("correct", 0.7); burst(K.eq, 10, pic);
          return wait(2400);
        }).then(function () { button("하나 더 →", "primary", duo); });
      });
    }
  }

  /* 3부: 두 가르기 견주기 — 한 줄로 세워 보면 안다 */
  function makeRow(pair, fruit, n) {
    const root = el("div", "w01-panel"), both = el("div", "w01-pair"), line = el("div", "w01-line"), fruits = [], spots = [];
    root.appendChild(el("p", "w01-lab", pair[0] + wa(pair[0]) + " " + pair[1]));
    ["a", "b"].forEach(function (k, i) {
      const m = el("div", "w01-mini " + k);
      for (let j = 0; j < pair[i]; j++) { const f = img(FRUIT[fruit], "w01-f", ""); fruits.push(f); m.appendChild(f); }
      both.appendChild(m);
    });
    for (let i = 0; i < n; i++) { const s = el("div", "w01-spot"); spots.push(s); line.appendChild(s); }
    const sum = el("span", "w01-sum", String(pair[0] + pair[1])); line.style.setProperty("--n", n);
    root.appendChild(both); root.appendChild(line); root.appendChild(sum);
    return {
      root: root,
      line: function () {
        let p = Promise.resolve();
        fruits.forEach(function (f, i) {
          p = p.then(function () { const from = f.getBoundingClientRect(); spots[i].appendChild(f); spots[i].classList.add("on"); sfx("pop2", 0.3); fly(f, from, 260); return wait(120); });
        });
        return p.then(function () { return wait(300); }).then(function () { sum.classList.add("on"); });
      }
    };
  }
  function duo() {
    const r = R(), x = r.duo[0], y = r.duo[1], sx = x[0] + x[1], sy = y[0] + y[1], n = Math.max(sx, sy);
    clear(2); stage.classList.add("w01-duo"); say("어느 쪽이 더 많을까?", "which");
    const A = makeRow(x, r.fruit, n), B = makeRow(y, r.fruit, n);
    const dough = img(DOG.think, "why-dog w01-pd", "도우"), ronnie = img(RON.run, "why-dog small run w01-pr", "로니");
    stage.appendChild(dough); stage.appendChild(ronnie); stage.appendChild(A.root); stage.appendChild(B.root);
    const right = sx === sy ? 0 : (sx > sy ? -1 : 1), btns = [];
    let lined = false, busy = false;
    function done() {
      busy = true; actions.textContent = "";
      if (right === 0) setEq([[String(sx), "ten"], "=", [String(sy), "ten"]]); else (right < 0 ? A : B).root.classList.add("more");
      say(right === 0 ? "맞아! 똑같아! 나눈 모양만 달랐어!" : "맞아! 줄이 긴 쪽이 더 많아!", right === 0 ? "same" : "diff");
      sfx("correct", 0.7); burst(msg, 10, [FRUIT[r.fruit]]);
      dough.src = DOG.cheer; again(dough, "cheer"); ronnie.src = RON.cheer; ronnie.classList.remove("run"); again(ronnie, "cheer");
      wait(2600).then(function () { button("다 했다 →", "primary", tell); });
    }
    // 틀리면: 그 보기만 흐려지고 다시 묻는다
    function retry(btn) { btn.disabled = true; dough.src = DOG.point; say("어느 쪽이 더 많을까?", "which"); }
    [[x[0] + wa(x[0]) + " " + x[1], -1], ["똑같아", 0], [y[0] + wa(y[0]) + " " + y[1], 1]].forEach(function (c) {
      const btn = button(c[0], "w01-opt", function () {
        if (busy) return;
        const ok = c[1] === right;
        if (lined) { if (ok) done(); else retry(btn); return; }
        // 처음 고르면 맞든 틀리든 화면이 먼저 한 줄로 세워 보여 준다
        lined = busy = true; btns.forEach(function (q) { q.disabled = true; }); say("한 줄로 세워 보자!", "line");
        Promise.all([A.line(), B.line()]).then(function () { return wait(ok ? 500 : 900); }).then(function () {
          busy = false;
          if (ok) { done(); return; }
          btns.forEach(function (q) { q.disabled = false; }); retry(btn);
        });
      });
      btns.push(btn);
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const T = R().total;
    clear(3); setEq(["모두", [String(T), "ten"]]); say("왜 그대로일까? 말해 줘!", "tell");
    const box = el("div", "why-intro"), dogs = el("div", "dogs");
    dogs.appendChild(img(DOG.think, "why-dog", "도우")); dogs.appendChild(img(RON.wag, "why-dog small", "로니")); box.appendChild(dogs);
    box.appendChild(el("p", "why-note", "어른에게: “옮기기만 했으니까 모으면 똑같이 " + T + "개야”라고 말하면 성공이에요."));
    stage.appendChild(box);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center";
    actions.appendChild(home);
  }

  intro();
})();
