/* 7주: 세 수 더하기. 10이 되는 짝부터 묶으면 쉽고, 순서를 바꿔도 답은 같다.
   순서: 만지기(쟁반을 상자에 넣기) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 7, voice: "voice/w07/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, say = K.say, josa = K.josa, setEq = K.setEq, button = K.button, clear = K.clear, burst = K.burst;
  // 도우 그림은 가장자리 분홍 테를 지운 w07 사본을 쓴다
  const DOG = { sit: "art/w07-dough-sit.webp", point: "art/w07-dough-point.webp", think: "art/w07-dough-think.webp", cheer: "art/w07-dough-cheer.webp" }; DOG.oops = DOG.think; DOG.hug = DOG.cheer;
  const RON = Object.assign({}, K.RON); RON.jump = RON.cheer;
  const COOKIE = ["art/cookie-bone.webp", "art/cookie-heart.webp", "art/w07-cookie-mint.webp"];
  // 한 판: 직접 넣을 세 수(first 쟁반을 먼저 넣고, mate 가 10 짝), 눈으로 맞힐 세 수
  const ROUNDS = [
    { play: [6, 7, 4], first: 0, mate: 2, look: [8, 5, 2] },
    { play: [4, 6, 8], first: 0, mate: 1, look: [5, 7, 3] },
    { play: [9, 3, 7], first: 1, mate: 2, look: [2, 8, 6] },
    { play: [5, 6, 5], first: 0, mate: 2, look: [4, 9, 1] }
  ];
  let round = 0, scene = 0; // scene: 장면이 바뀌면 앞 장면의 늦은 움직임을 버린다
  function cur() { return ROUNDS[round % ROUNDS.length]; }
  function third(a, b) { return 3 - a - b; }
  // 쟁반이 둥글어서 쿠키를 줄마다 몇 개씩 놓을지 정해 둔다(테두리 밖으로 안 나가게)
  const ROWS = { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [2, 3, 2], 8: [3, 2, 3], 9: [3, 3, 3] };
  function num(nums, i, cls) { return [String(nums[i]), "w07-k" + i + (cls ? " " + cls : "")]; }

  /* 쿠키 하나를 dest 로 날려 보낸다 */
  function fly(c, dest) {
    const from = c.getBoundingClientRect(); dest.appendChild(c);
    if (calm || !c.animate) return Promise.resolve();
    const to = c.getBoundingClientRect(), dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2, s = to.width ? from.width / to.width : 1;
    return c.animate([{ transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")" }, { transform: "translate(" + dx / 2 + "px," + (dy / 2 - 26) + "px) scale(" + (s + 1) / 2 * 1.12 + ")", offset: 0.55 }, { transform: "none" }], { duration: 330, easing: "ease-out" }).finished.catch(function () {});
  }

  /* 무대: 쟁반 셋 + 열 칸 상자 + 도우·로니 */
  function makeBoard(nums) {
    const root = el("div", "w07-board"), row = el("div", "w07-plates"), floor = el("div", "w07-floor");
    const plates = nums.map(function (n, i) {
      const p = el("div", "w07-plate"), pile = el("div", "w07-pile"), cookies = [];
      p.setAttribute("role", "img"); p.setAttribute("aria-label", "쿠키 " + n + "개 쟁반"); p.dataset.i = i;
      const rows = ROWS[n] || [n]; if (rows.length > 2) pile.classList.add("tight");
      rows.forEach(function (m) {
        const line = el("div", "w07-row"); pile.appendChild(line);
        for (let k = 0; k < m; k++) { const seat = el("div", "w07-seat"), c = img(COOKIE[i], "why-cookie"); c.home = seat; seat.appendChild(c); line.appendChild(seat); cookies.push(c); }
      });
      p.appendChild(pile); p.appendChild(el("span", "w07-num", String(n))); row.appendChild(p);
      return { el: p, cookies: cookies, n: n, out: false };
    });
    const dough = img(DOG.sit, "why-dog", "도우"), ronnie = img(RON.sit, "why-dog small", "로니");
    const box = el("div", "w07-box"), tray = el("div", "why-tray"), over = el("div", "w07-over"), cells = [];
    tray.setAttribute("aria-label", "열 칸 상자");
    for (let i = 0; i < 10; i++) { const c = el("div", "why-cell"); cells.push(c); tray.appendChild(c); }
    box.appendChild(tray); box.appendChild(over);
    floor.appendChild(dough); floor.appendChild(box); floor.appendChild(ronnie); root.appendChild(row); root.appendChild(floor);
    let filled = 0;
    const B = { root: root, plates: plates, tray: tray };
    B.pose = function (d, r) {
      if (d) { dough.src = DOG[d]; dough.classList.toggle("cheer", d === "cheer"); dough.classList.toggle("oops", d === "oops"); }
      if (r) { ronnie.src = RON[r]; ronnie.classList.toggle("run", r === "run"); ronnie.classList.toggle("cheer", r === "cheer"); ronnie.classList.toggle("jump", r === "jump"); }
    };
    function glowEmpty() { cells.forEach(function (c, i) { c.classList.toggle("wait", i >= filled && filled > 0 && filled < 10); }); }
    // 쟁반 i 의 쿠키를 상자에 줄줄이 넣는다. 칸이 모자라면 상자 밖에 삐져나온다
    B.pour = function (i) {
      const p = plates[i]; if (p.out) return Promise.resolve(null);
      p.out = true; cells.forEach(function (c) { c.classList.remove("wait"); });
      let chain = Promise.resolve();
      p.cookies.forEach(function (c) {
        chain = chain.then(function () {
          const dest = filled < 10 ? cells[filled++] : over;
          sfx(dest === over ? "pop2" : "pop", 0.55);
          fly(c, dest).then(function () { c.classList.remove("landed"); void c.offsetWidth; c.classList.add("landed"); });
          return wait(95);
        });
      });
      return chain.then(function () { return wait(340); }).then(function () {
        p.el.style.transform = ""; glowEmpty();
        return { full: filled === 10 && !over.children.length, over: over.children.length, left: 10 - filled };
      });
    };
    // 쟁반 i 의 쿠키가 제자리로 돌아간다
    B.back = function (i) {
      const p = plates[i]; if (!p.out) return Promise.resolve();
      sfx("whoosh", 0.5);
      p.cookies.forEach(function (c) { if (c.parentNode !== over) filled--; c.classList.remove("landed"); fly(c, c.home); });
      p.out = false;
      return wait(420).then(glowEmpty);
    };
    B.lock = function () {
      cells.forEach(function (c) { c.classList.remove("wait"); });
      tray.classList.add("full", "locked"); tray.appendChild(el("div", "why-ten", "10")); tray.setAttribute("aria-label", "꽉 찬 10 상자");
    };
    // 남은 쟁반이 상자 곁으로 다가오고, 빈 쟁반은 사라진다
    B.gather = function (k) {
      plates.forEach(function (p, i) { if (i !== k) p.el.classList.add("gone"); });
      const p = plates[k].el, a = p.getBoundingClientRect(), t = tray.getBoundingClientRect();
      p.classList.remove("glow", "on"); p.classList.add("stay");
      p.style.transform = "translate(" + (t.left + t.width * 0.7 - a.left - a.width / 2) + "px," + Math.max(0, (t.top - a.bottom) * 0.35) + "px)";
    };
    return B;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const n = cur().play;
    scene++; clear(-1); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", n.join(" + "))); box.appendChild(title);
    const dogs = el("div", "dogs"); dogs.appendChild(img(DOG.point, "why-dog", "도우")); dogs.appendChild(img(RON.run, "why-dog small run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 쟁반을 상자에 넣어 10 짝 찾기 */
  function play() {
    const r = cur(), n = r.play, first = r.first, mate = r.mate, rest = third(first, mate), sum = n[0] + n[1] + n[2], one = round % ROUNDS.length === 0;
    const me = ++scene; function live() { return me === scene; }
    clear(0); setEq([num(n, 0), "+", num(n, 1), "+", num(n, 2)]); say("반짝이는 쟁반을 상자에 쏙!", "start");
    const B = makeBoard(n); stage.appendChild(B.root); B.pose("point", "sit");
    let step = 0, busy = false, misses = 0;
    B.plates[first].el.classList.add("on", "glow");

    function nope(p) { p.el.classList.remove("nope"); void p.el.offsetWidth; p.el.classList.add("nope"); sfx("poke", 0.5); }
    function act(i) {
      const p = B.plates[i];
      if (busy || step > 1 || p.out || (step === 0 && i !== first)) { p.el.style.transform = ""; if (!busy && step <= 1) nope(p); return; }
      busy = true; p.el.classList.remove("glow"); sfx("m_wood", 0.5);
      if (step === 0) {
        B.pour(i).then(function () {
          if (!live()) return;
          step = 1; busy = false; p.el.classList.remove("on");
          say("빈칸 " + (10 - n[first]) + "개! 딱 맞는 쟁반은?", "pick"); sfx("note_marimba", 0.6); B.pose("think", "run");
          B.plates.forEach(function (q, k) { if (k !== first) q.el.classList.add("on"); });
        });
        return;
      }
      B.pour(i).then(function (res) {
        if (!live()) return;
        if (res.full) { step = 2; return aha(); }
        // 넘치거나 모자라면: 혼내지 않고 쿠키가 쟁반으로 돌아간다
        misses++; B.pose("oops", "sit");
        say(res.over ? "어, 넘쳤다! 쿠키가 돌아가네" : "어, 빈칸이 남았네!", res.over ? "over" : "under");
        return wait(1900).then(function () { return live() && B.back(i); }).then(function () { return wait(1500); }).then(function () {
          if (!live()) return;
          busy = false; say("다시 골라 볼까? 딱 맞는 짝꿍!", "again"); B.pose("think", "run");
          if (misses >= 2) B.plates[mate].el.classList.add("glow");
        });
      });
    }
    // 깨닫는 순간: 반 박자 멈췄다가 상자가 튀고 10 딱지, 식의 숫자 카드가 자리를 바꾼다
    function aha() {
      B.plates.forEach(function (q) { q.el.classList.remove("on", "glow"); q.el.setAttribute("role", "img"); q.el.removeAttribute("tabindex"); });
      return wait(500).then(function () {
        if (!live()) return;
        B.lock(); sfx("unlock", 0.8); sfx("sparkle", 0.6); burst(B.tray, 14, COOKIE); B.pose("cheer", "jump"); sfx("bark_roni", 0.5);
        say("딱 맞았다! 상자가 꽉 찼어!", "full");
        setEq([num(n, 0, "w07-still " + (0 === rest ? "w07-rest" : "w07-pair")), ["+", "w07-still"], num(n, 1, "w07-still " + (1 === rest ? "w07-rest" : "w07-pair")), ["+", "w07-still"], num(n, 2, "w07-still " + (2 === rest ? "w07-rest" : "w07-pair"))]);
        return wait(3000);
      }).then(function () {
        if (!live()) return;
        const a = Math.min(first, mate), b = Math.max(first, mate);
        if (rest !== 2) { // 짝이 떨어져 있거나 뒤에 있으면 숫자 카드가 자리를 바꾼다
          const before = [0, 1, 2].map(function (i) { const s = eq.querySelector(".w07-k" + i); return s ? s.getBoundingClientRect().left : 0; });
          setEq([num(n, a, "w07-still w07-pair"), ["+", "w07-still"], num(n, b, "w07-still w07-pair"), ["+", "w07-still"], num(n, rest, "w07-still w07-rest")]);
          [0, 1, 2].forEach(function (i) {
            const s = eq.querySelector(".w07-k" + i), dx = s ? before[i] - s.getBoundingClientRect().left : 0;
            if (s && s.animate && !calm && Math.abs(dx) > 2) s.animate([{ transform: "translateX(" + dx + "px)" }, { transform: "translate(" + dx / 2 + "px," + (dx > 0 ? -30 : 30) + "px) scale(1.12)" }, { transform: "none" }], { duration: 900, easing: "ease-in-out" });
          });
          sfx("whoosh", 0.5); say("자리를 바꿔도 돼. 짝꿍 먼저!", "swap"); B.pose("think", "sit");
          return wait(3400);
        }
      }).then(function () {
        if (!live()) return;
        setEq([["10", "ten"], "+", [String(n[rest]), "moved"]]); B.gather(rest); sfx("pop2", 0.6);
        say("둘이 10! 쟁반 하나 남았네", "ten"); B.pose("point", "sit");
        return wait(3000);
      }).then(function () {
        if (!live()) return;
        button("합치면?", "primary", function () {
          actions.textContent = ""; setEq([[String(sum), "big"]]); say("10에 " + n[rest] + "만 붙이면 " + sum + "!", one ? "sum17" : "sum");
          B.pose("hug", "cheer"); sfx("fanfare", 0.6); burst(eq, 16, COOKIE);
          wait(2600).then(function () { if (live()) button("눈으로 맞히기 →", "primary", look); });
        });
      });
    }
    // 쟁반은 끌어다 놓아도 되고 그냥 눌러도 된다
    B.plates.forEach(function (p, i) {
      const e = p.el; let start = null;
      e.setAttribute("role", "button"); e.tabIndex = 0;
      e.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); act(i); } });
      e.addEventListener("pointerdown", function (ev) {
        if (busy || step > 1 || p.out || (step === 0 && i !== first)) { if (!busy && step <= 1) nope(p); return; }
        start = { x: ev.clientX, y: ev.clientY, far: false }; try { e.setPointerCapture(ev.pointerId); } catch (x) {} e.classList.add("dragging");
      });
      e.addEventListener("pointermove", function (ev) {
        if (!start) return; const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
        if (Math.abs(dx) + Math.abs(dy) > 8) start.far = true;
        e.style.transform = "translate(" + dx + "px," + dy + "px)";
      });
      function end(ev) {
        if (!start) return; const s = start; start = null; e.classList.remove("dragging");
        const f = B.tray.getBoundingClientRect(), pad = 50;
        const over = ev.clientX > f.left - pad && ev.clientX < f.right + pad && ev.clientY > f.top - pad && ev.clientY < f.bottom + pad;
        if (ev.type === "pointercancel" || (s.far && !over)) { e.style.transform = ""; return; }
        act(i);
      }
      e.addEventListener("pointerup", end); e.addEventListener("pointercancel", end);
    });
  }

  /* 2부: 넣지 않고 눈으로 10 짝 고르기 */
  function look() {
    const n = cur().look, sum = n[0] + n[1] + n[2];
    const me = ++scene; function live() { return me === scene; }
    clear(1); setEq([num(n, 0), "+", num(n, 1), "+", num(n, 2)]); say("눈으로만! 어느 둘이 10일까?", "look");
    const B = makeBoard(n); stage.appendChild(B.root); B.pose("think", "sit");
    let busy = false;
    [[0, 2], [0, 1], [1, 2]].forEach(function (pair) {
      const x = pair[0], y = pair[1], rest = third(x, y);
      const btn = button(josa(n[x], "과", "와") + " " + n[y], "w07-opt", function () {
        if (busy) return; busy = true;
        B.pour(x).then(function () { return live() && B.pour(y); }).then(function (res) {
          if (!live() || !res) return;
          if (!res.full) {
            btn.disabled = true; B.pose("oops", "run");
            say(res.over ? "어, 넘쳤다! 쿠키가 돌아가네" : "어, 빈칸이 남았네!", res.over ? "over" : "under");
            return wait(1900).then(function () { return live() && B.back(y); }).then(function () { return live() && B.back(x); }).then(function () { return wait(1300); }).then(function () {
              if (!live()) return; busy = false; say("다시 골라 볼까? 딱 맞는 짝꿍!", "again"); B.pose("think", "sit");
            });
          }
          actions.textContent = "";
          return wait(500).then(function () {
            if (!live()) return;
            B.lock(); B.gather(rest); sfx("unlock", 0.7); sfx("correct", 0.7); burst(B.tray, 10, COOKIE); B.pose("cheer", "jump");
            setEq([["10", "ten"], "+", [String(n[rest]), "moved"], "=", [String(sum), "ten w07-t"]]); say("맞아! 둘이 딱 10이야!", "right");
            return wait(2400);
          }).then(function () { if (live()) button("하나 더 →", "primary", duo); });
        });
      });
    });
  }

  /* 3부: 더하는 순서가 다른 두 줄 견주기 */
  function duo() {
    const r = cur(), n = r.play, first = r.first, mate = r.mate, rest = third(first, mate), sum = n[0] + n[1] + n[2];
    const me = ++scene; function live() { return me === scene; }
    clear(2); stage.classList.add("w07-duo"); say("순서가 달라도 답이 같을까?", "which");
    const outer = el("div", "w07-duo-wrap"), wrap = el("div", "w07-panels"), dough = img(DOG.think, "why-dog", "도우"), ronnie = img(RON.sit, "why-dog small", "로니");
    outer.appendChild(dough); outer.appendChild(wrap); outer.appendChild(ronnie); stage.appendChild(outer);
    function panel(order) {
      const p = el("div", "w07-panel"), label = el("p", "w07-label"), frames = el("div", "w07-frames"), cells = [], trays = [];
      label.appendChild(el("span", "first", n[order[0]] + " + " + n[order[1]])); label.appendChild(el("span", "", " + " + n[order[2]]));
      for (let t = 0; t < 2; t++) { const tray = el("div", "why-tray"); for (let i = 0; i < 10; i++) { const c = el("div", "why-cell"); cells.push(c); tray.appendChild(c); } trays.push(tray); frames.appendChild(tray); }
      p.appendChild(label); p.appendChild(frames); wrap.appendChild(p);
      p.fill = function () {
        let chain = Promise.resolve(), at = 0;
        order.forEach(function (idx) {
          for (let k = 0; k < n[idx]; k++) chain = chain.then(function () {
            if (!live()) return;
            const c = img(COOKIE[idx], "why-cookie landed"); cells[at++].appendChild(c); sfx("pop", 0.25);
            if (at === 10) { trays[0].classList.add("locked"); trays[0].appendChild(el("div", "why-ten", "10")); sfx("pop2", 0.5); }
            return wait(80);
          });
          chain = chain.then(function () { return wait(450); });
        });
        return chain.then(function () { if (live()) label.appendChild(el("span", "sum", " = " + sum)); });
      };
      return p;
    }
    // 윗줄은 아이가 방금 본 식 그대로, 아랫줄은 짝꿍을 앞으로 보낸 식. 짝꿍이 처음부터 앞에 있던 판만 윗줄을 다른 순서로 한다
    const A = panel(rest === 2 ? [first, rest, mate] : [0, 1, 2]), Bp = panel([Math.min(first, mate), Math.max(first, mate), rest]);
    let busy = false;
    [["같아", true], ["달라", false]].forEach(function (c) {
      button(c[0], "", function () {
        if (busy) return; busy = true; actions.textContent = ""; dough.src = DOG.point; ronnie.src = RON.run; ronnie.classList.add("run");
        Promise.all([A.fill(), Bp.fill()]).then(function () { return wait(500); }).then(function () {
          if (!live()) return;
          dough.src = DOG.cheer; dough.classList.add("cheer"); ronnie.src = RON.cheer; ronnie.classList.remove("run"); ronnie.classList.add("cheer"); sfx("bark_dough", 0.5);
          if (c[1]) { say("맞아! 순서를 바꿔도 똑같아!", "same"); sfx("correct", 0.7); burst(msg, 10, COOKIE); } else { say("채워 보니 똑같네!", "same2"); sfx("sparkle", 0.6); }
          return wait(c[1] ? 2800 : 4200);
        }).then(function () { if (live()) button("다 했다 →", "primary", tell); });
      });
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = cur(), n = r.play, a = n[r.first], b = n[r.mate], c = n[third(r.first, r.mate)], sum = a + b + c;
    scene++; clear(3); setEq([[String(n[0]), "w07-t"], ["+", "w07-t"], [String(n[1]), "w07-t"], ["+", "w07-t"], [String(n[2]), "w07-t"], ["=", "w07-t"], [String(sum), "ten w07-t"]]); say("왜 그럴까? 말해 줘!", "tell");
    const box = el("div", "why-intro"), dogs = el("div", "dogs");
    dogs.appendChild(img(DOG.hug, "why-dog", "도우")); dogs.appendChild(img(RON.sit, "why-dog small", "로니")); box.appendChild(dogs);
    box.appendChild(el("p", "why-note", "어른에게: “" + josa(a, "이랑", "랑") + " " + josa(b, "을", "를") + " 먼저 더하면 10, " + josa(c, "을", "를") + " 붙여 " + sum + "”" + josa(sum, "이라고", "라고").slice(String(sum).length) + " 말하면 성공이에요."));
    stage.appendChild(box);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
