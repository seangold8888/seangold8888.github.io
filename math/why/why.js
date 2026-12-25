/* 왜 그럴까? — 받아올림(10 만들어 더하기)을 손으로 옮겨 보며 깨닫는 시험판.
   기록·티켓·진도는 건드리지 않는다(저장 없음). */
(function () {
  "use strict";
  const $ = function (id) { return document.getElementById(id); };
  const eq = $("whyEq"), msg = $("whyMsg"), stage = $("whyStage"), actions = $("whyActions");
  // 한 판: 직접 옮길 식, 눈으로 맞힐 식, 견줄 두 식
  const ROUNDS = [
    { play: [8, 5], look: [9, 4], duo: [[7, 5], [8, 4]] },
    { play: [9, 4], look: [7, 6], duo: [[9, 5], [8, 6]] },
    { play: [7, 6], look: [8, 5], duo: [[9, 4], [8, 4]] },
    { play: [8, 6], look: [9, 5], duo: [[7, 4], [9, 2]] }
  ];
  let round = 0;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pop = new Audio("../../ages/sfx/pop1.mp3"); pop.preload = "auto";
  function sound() { try { pop.currentTime = 0; const p = pop.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, calm ? Math.min(ms, 60) : ms); }); }
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function say(text) { msg.textContent = text; }
  // 숫자 뒤 조사: 받침 있는 수(0·1·3·6·7·8)와 없는 수(2·4·5·9)
  function josa(n, withFinal, without) { return n + ([0, 1, 3, 6, 7, 8].indexOf(n % 10) >= 0 ? withFinal : without); }
  function setEq(parts) {
    eq.textContent = "";
    parts.forEach(function (p) { eq.appendChild(typeof p === "string" ? el("span", "", p) : el("span", p[1], p[0])); });
  }
  function button(label, cls, fn) { const b = el("button", "why-btn" + (cls ? " " + cls : ""), label); b.type = "button"; b.addEventListener("click", fn); actions.appendChild(b); return b; }
  function clear() { stage.textContent = ""; stage.className = "why-stage"; actions.textContent = ""; }

  /* 장면 하나: 도우의 열 칸 상자(a개) + 로니의 블록(b개) */
  function makeScene(a, b, opt) {
    opt = opt || {};
    const root = el("div", "why-scene");
    if (opt.label) root.appendChild(el("p", "why-scene-label", a + " + " + b));
    const left = el("div", "why-side"), right = el("div", "why-side");
    const frame = el("div", "why-frame"); frame.setAttribute("aria-label", "열 칸 상자, " + a + "개 들어 있음");
    const cells = [];
    for (let i = 0; i < 10; i++) {
      const c = el(i < a ? "div" : "button", "why-cell" + (i < a ? " has" : ""));
      if (i < a) c.appendChild(el("div", "why-block")); else { c.type = "button"; c.disabled = true; c.setAttribute("aria-label", "빈칸"); }
      cells.push(c); frame.appendChild(c);
    }
    const loose = el("div", "why-loose"); const slots = [];
    for (let i = 0; i < b; i++) { const s = el("div", "why-slot"); s.appendChild(el("div", "why-block loose")); slots.push(s); loose.appendChild(s); }
    if (!opt.noDogs) {
      const d = el("img", "why-dog"); d.src = "../assets/friends/dough-v1.webp"; d.alt = "도우"; d.width = d.height = 256; left.appendChild(d);
      const r = el("img", "why-dog small"); r.src = "../assets/friends/ronnie-v1.webp"; r.alt = "로니"; r.width = r.height = 256; right.appendChild(r);
    }
    left.appendChild(frame); right.appendChild(loose); root.appendChild(left); root.appendChild(right);
    let filled = a, onFull = null, onRefuse = null, busy = false;
    const scene = { root: root, frame: frame, a: a, b: b, need: 10 - a, left: function () { return b - (filled - a); } };
    function full() { return filled >= 10; }
    function lock() {
      frame.classList.add("locked"); frame.appendChild(el("div", "why-lid", "10"));
      frame.setAttribute("aria-label", "꽉 찬 10 상자");
    }
    // 로니 블록 하나를 다음 빈칸으로 옮긴다(자리는 점선 자국으로 남는다)
    function move(slot) {
      const block = slot.firstChild; if (!block || full()) return Promise.resolve(false);
      const from = block.getBoundingClientRect(), cell = cells[filled]; filled++;
      block.style.transform = ""; block.classList.remove("loose", "dragging"); block.classList.add("moved");
      cell.appendChild(block); cell.classList.add("has"); cell.classList.remove("ask", "found"); slot.classList.add("gone");
      const to = block.getBoundingClientRect(); sound();
      const done = (block.animate && !calm) ? block.animate([{ transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px)" }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.9,.3,1.2)" }).finished : Promise.resolve();
      return done.then(function () {
        if (!full()) return true;
        busy = true;
        return wait(500).then(function () { lock(); busy = false; if (onFull) onFull(); return true; });
      });
    }
    function refuse(slot) {
      slot.classList.remove("shake"); void slot.offsetWidth; slot.classList.add("shake");
      if (onRefuse) onRefuse();
    }
    scene.fillAll = function () {
      let p = Promise.resolve();
      slots.slice(0, 10 - a).forEach(function (s) { p = p.then(function () { return move(s); }).then(function () { return wait(120); }); });
      return p;
    };
    scene.interactive = function (cbFull, cbRefuse) {
      onFull = cbFull; onRefuse = cbRefuse;
      slots.forEach(function (slot) {
        const block = slot.firstChild; let start = null;
        block.addEventListener("pointerdown", function (e) {
          if (busy || !block.classList.contains("loose")) return;
          start = { x: e.clientX, y: e.clientY, far: false }; block.setPointerCapture(e.pointerId); block.classList.add("dragging");
        });
        block.addEventListener("pointermove", function (e) {
          if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
          if (Math.abs(dx) + Math.abs(dy) > 8) start.far = true;
          block.style.transform = "translate(" + dx + "px," + dy + "px)";
        });
        function end(e) {
          if (!start) return; const s = start; start = null; block.classList.remove("dragging");
          const f = frame.getBoundingClientRect(), pad = 36;
          const over = e.clientX > f.left - pad && e.clientX < f.right + pad && e.clientY > f.top - pad && e.clientY < f.bottom + pad;
          if (e.type === "pointercancel" || (s.far && !over)) { block.style.transform = ""; return; }
          if (full()) { block.style.transform = ""; refuse(slot); return; }
          move(slot);
        }
        block.addEventListener("pointerup", end); block.addEventListener("pointercancel", end);
      });
    };
    // 빈칸을 모두 눌러 보게 한다
    scene.askEmpty = function (cb) {
      let found = 0; const empties = cells.slice(a);
      empties.forEach(function (c) {
        c.disabled = false; c.classList.add("ask");
        c.addEventListener("click", function once() {
          if (c.classList.contains("found")) return; c.classList.add("found"); c.classList.remove("ask"); sound();
          if (++found === empties.length) { empties.forEach(function (x) { x.disabled = true; }); cb(); }
        });
      });
    };
    scene.cheer = function () { root.querySelectorAll(".why-dog").forEach(function (d) { d.classList.add("cheer"); }); };
    return scene;
  }

  /* 1부: 직접 옮겨 보기 */
  function play() {
    const r = ROUNDS[round % ROUNDS.length], a = r.play[0], b = r.play[1], need = 10 - a, rest = b - need;
    clear(); setEq([String(a), "+", String(b)]); say("빈칸을 눌러 봐!");
    const s = makeScene(a, b); stage.appendChild(s.root);
    s.askEmpty(function () {
      say("빈칸 " + need + "개! 로니 블록을 쏙!");
      s.interactive(function () {
        say("꽉 찼다, 10!");
        wait(700).then(function () {
          setEq([String(a), "+", [String(need), "moved"], "+", [String(rest), "moved"]]);
          return wait(1300);
        }).then(function () {
          setEq([["10", "ten"], "+", [String(rest), "moved"]]); say("10 상자 하나, 남은 건 " + rest + "!");
          button("합치면?", "primary", function () {
            actions.textContent = ""; setEq([[String(a + b), "big"]]); say("10이랑 " + rest + ", 그래서 " + (a + b) + "!"); s.cheer(); sound();
            wait(900).then(function () { button("눈으로 맞히기 →", "primary", look); });
          });
        });
      });
    });
  }

  /* 2부: 옮기지 않고 눈으로 맞히기 */
  function look() {
    const r = ROUNDS[round % ROUNDS.length], a = r.look[0], b = r.look[1], sum = a + b;
    clear(); setEq([String(a), "+", String(b)]); say("옮기지 말고 눈으로!");
    const s = makeScene(a, b); stage.appendChild(s.root);
    let shown = false;
    [sum - 1, sum, sum + 1].forEach(function (n) {
      const btn = button(String(n), "", function () {
        if (n !== sum) {
          btn.disabled = true;
          if (shown) { say("10이랑 몇이 남았지?"); return; }
          shown = true; say("같이 채워 볼까?");
          s.fillAll().then(function () { say("10이랑 몇이 남았지?"); });
          return;
        }
        actions.textContent = "";
        (shown ? Promise.resolve() : s.fillAll()).then(function () {
          setEq([["10", "ten"], "+", [String(sum - 10), "moved"]]); say("맞아! 10이랑 " + (sum - 10) + ", " + sum + "!"); s.cheer();
          return wait(900);
        }).then(function () { button("하나 더 →", "primary", duo); });
      });
    });
  }

  /* 3부: 두 식 견주기 */
  function duo() {
    const r = ROUNDS[round % ROUNDS.length], x = r.duo[0], y = r.duo[1], sx = x[0] + x[1], sy = y[0] + y[1];
    clear(); stage.classList.add("duo"); eq.textContent = ""; say("어느 쪽이 더 많을까?");
    const A = makeScene(x[0], x[1], { noDogs: true, label: true }), B = makeScene(y[0], y[1], { noDogs: true, label: true });
    stage.appendChild(A.root); stage.appendChild(B.root);
    const right = sx === sy ? 0 : (sx > sy ? -1 : 1);
    [[x[0] + " + " + x[1], -1], ["똑같아", 0], [y[0] + " + " + y[1], 1]].forEach(function (c) {
      button(c[0], "", function () {
        actions.textContent = ""; say("채워 보자!");
        Promise.all([A.fillAll(), B.fillAll()]).then(function () { return wait(500); }).then(function () {
          const tail = right === 0 ? "둘 다 10이랑 " + (sx - 10) + ", 똑같아!" : "10이랑 " + (sx - 10) + ", 10이랑 " + (sy - 10) + "!";
          say(c[1] === right ? "맞아! " + tail : "채워 보니 " + tail);
          return wait(1100);
        }).then(function () { button("다 했다 →", "primary", tell); });
      });
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = ROUNDS[round % ROUNDS.length], a = r.play[0], b = r.play[1], need = 10 - a;
    clear(); setEq([String(a), "+", String(b), "=", [String(a + b), "ten"]]); say("왜 " + (a + b) + "일까? 말해 줘!");
    const box = el("div", "why-tell"), dogs = el("div", "dogs");
    const d = el("img", "why-dog cheer"); d.src = "../assets/friends/dough-v1.webp"; d.alt = "도우"; d.width = d.height = 256;
    const o = el("img", "why-dog small"); o.src = "../assets/friends/ronnie-v1.webp"; o.alt = "로니"; o.width = o.height = 256;
    dogs.appendChild(d); dogs.appendChild(o); box.appendChild(dogs);
    box.appendChild(el("small", "", "어른에게: “" + josa(need, "을", "를") + " 옮겨 10, " + josa(b - need, "이", "가") + " 남아서”라고 말하면 성공이에요."));
    stage.appendChild(box);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const home = el("a", "why-btn", "놀이터로"); home.href = "../"; home.style.textDecoration = "none"; home.style.display = "inline-flex"; home.style.alignItems = "center"; home.style.justifyContent = "center"; actions.appendChild(home);
  }

  play();
})();
