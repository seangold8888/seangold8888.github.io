/* 왜 그럴까? — 받아올림(10 만들어 더하기)을 손으로 옮겨 보며 깨닫는 수업.
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. 기록·티켓·진도는 건드리지 않는다(저장 없음). */
(function () {
  "use strict";
  const $ = function (id) { return document.getElementById(id); };
  const eq = $("whyEq"), msg = $("whyMsg"), stage = $("whyStage"), actions = $("whyActions"), scene = $("whyScene"), dots = $("whyDots").children;
  // 한 판: 직접 옮길 식, 눈으로 맞힐 식, 견줄 두 식
  const ROUNDS = [
    { play: [8, 5], look: [9, 4], duo: [[7, 5], [8, 4]] },
    { play: [9, 4], look: [7, 6], duo: [[9, 5], [8, 6]] },
    { play: [7, 6], look: [8, 5], duo: [[9, 4], [8, 4]] },
    { play: [8, 6], look: [9, 5], duo: [[7, 4], [9, 2]] }
  ];
  const DOG = { sit: "../assets/friends/dough-v1.webp", point: "art/dough-point.webp", think: "art/dough-think.webp", cheer: "art/dough-cheer.webp" };
  const RON = { sit: "../assets/friends/ronnie-v1.webp", run: "art/ronnie-run.webp", cheer: "art/ronnie-cheer.webp" };
  let round = 0;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 소리: 내레이션은 한 번에 하나, 효과음은 겹쳐도 된다 */
  const sfxCache = {};
  function sfx(name, vol) {
    try {
      const a = (sfxCache[name] || (sfxCache[name] = new Audio("../../assets/sfx/" + name + ".mp3"))).cloneNode();
      a.volume = vol == null ? 0.7 : vol; const p = a.play(); if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  let voice = null, lastVoice = "";
  function speak(name) {
    lastVoice = name;
    try {
      if (voice) { voice.pause(); }
      voice = new Audio("voice/" + name + ".mp3"); const p = voice.play(); if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  $("whyHear").addEventListener("click", function () { if (lastVoice) speak(lastVoice); });

  function wait(ms) { return new Promise(function (r) { setTimeout(r, calm ? Math.min(ms, 60) : ms); }); }
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function img(src, cls, alt) { const i = el("img", cls); i.src = src; i.alt = alt || ""; i.draggable = false; return i; }
  function say(text, voiceName) { msg.textContent = text; if (voiceName) speak(voiceName); }
  // 숫자 뒤 조사: 받침 있는 수(0·1·3·6·7·8)와 없는 수(2·4·5·9)
  function josa(n, withFinal, without) { return n + ([0, 1, 3, 6, 7, 8].indexOf(n % 10) >= 0 ? withFinal : without); }
  function setEq(parts) {
    eq.textContent = "";
    parts.forEach(function (p) { eq.appendChild(typeof p === "string" ? el("span", "", p) : el("span", p[1], p[0])); });
  }
  function button(label, cls, fn) { const b = el("button", "why-btn" + (cls ? " " + cls : ""), label); b.type = "button"; b.addEventListener("click", function () { sfx("tap", 0.5); fn(); }); actions.appendChild(b); return b; }
  function clear(step) {
    stage.textContent = ""; stage.className = "why-stage"; actions.textContent = ""; eq.textContent = "";
    for (let i = 0; i < dots.length; i++) dots[i].className = i < step ? "done" : (i === step ? "on" : "");
  }
  // 쿠키 조각이 사방으로 튄다(깨닫는 순간·정답)
  function burst(target, count) {
    if (calm) return;
    const s = scene.getBoundingClientRect(), t = target.getBoundingClientRect();
    for (let i = 0; i < count; i++) {
      const b = img(i % 2 ? "art/cookie-heart.webp" : "art/cookie-bone.webp", "why-bit"), ang = Math.PI * 2 * i / count + Math.random() * 0.5, far = 110 + Math.random() * 120;
      b.style.left = (t.left - s.left + t.width / 2 - 17) + "px"; b.style.top = (t.top - s.top + t.height / 2 - 17) + "px";
      b.style.setProperty("--dx", Math.cos(ang) * far + "px"); b.style.setProperty("--dy", (Math.sin(ang) * far - 60) + "px"); b.style.setProperty("--rot", (Math.random() * 540 - 270) + "deg");
      scene.appendChild(b); setTimeout(function () { b.remove(); }, 1050);
    }
  }

  /* 장면 하나: 도우의 열 칸 상자(a개) + 로니의 쿠키(b개) */
  function makeSet(a, b, opt) {
    opt = opt || {};
    const root = el("div", "why-set");
    if (opt.label) root.appendChild(el("p", "why-set-label", a + " + " + b));
    const left = el("div", "why-side"), right = el("div", "why-side");
    const tray = el("div", "why-tray"); tray.setAttribute("aria-label", "열 칸 상자, " + a + "개 들어 있음");
    const cells = [];
    for (let i = 0; i < 10; i++) {
      const c = el(i < a ? "div" : "button", "why-cell");
      if (i < a) c.appendChild(img("art/cookie-bone.webp", "why-cookie")); else { c.type = "button"; c.disabled = true; c.setAttribute("aria-label", "빈칸"); }
      cells.push(c); tray.appendChild(c);
    }
    const loose = el("div", "why-loose"); const slots = [];
    for (let i = 0; i < b; i++) { const s = el("div", "why-slot"); s.appendChild(img("art/cookie-heart.webp", "why-cookie loose", "로니 쿠키")); slots.push(s); loose.appendChild(s); }
    let dough = null, ronnie = null;
    if (!opt.noDogs) {
      dough = img(DOG.sit, "why-dog", "도우"); left.appendChild(dough);
      ronnie = img(RON.sit, "why-dog small", "로니"); right.appendChild(ronnie);
    }
    left.appendChild(tray); right.appendChild(loose); root.appendChild(left); root.appendChild(right);
    let filled = a, onFull = null, busy = false;
    const set = { root: root, tray: tray };
    function full() { return filled >= 10; }
    set.pose = function (d, r) {
      if (dough && d) { dough.src = DOG[d]; dough.classList.toggle("cheer", d === "cheer"); }
      if (ronnie && r) { ronnie.src = RON[r]; ronnie.classList.toggle("run", r === "run"); ronnie.classList.toggle("cheer", r === "cheer"); }
    };
    function lock() {
      tray.classList.add("locked"); tray.appendChild(el("div", "why-ten", "10"));
      tray.setAttribute("aria-label", "꽉 찬 10 상자");
    }
    // 로니 쿠키 하나를 다음 빈칸으로 옮긴다(자리는 빗금 자국으로 남는다)
    function move(slot, quiet) {
      const c = slot.firstChild; if (!c || full()) return Promise.resolve(false);
      const from = c.getBoundingClientRect(), cell = cells[filled]; filled++;
      c.style.transform = ""; c.classList.remove("loose", "dragging");
      cell.appendChild(c); cell.classList.remove("ask", "found"); slot.classList.add("gone");
      const to = c.getBoundingClientRect(); sfx("pop", quiet ? 0.35 : 0.8);
      const fly = (c.animate && !calm) ? c.animate([{ transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(1.15)" }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.3,.8,.4,1)" }).finished : Promise.resolve();
      return fly.then(function () {
        c.classList.add("landed");
        if (!full()) return true;
        busy = true;
        // 깨닫는 순간: 반 박자 멈췄다가 상자가 통통 튀며 10 딱지가 붙는다
        return wait(500).then(function () {
          tray.classList.add("full"); lock(); sfx(quiet ? "pop2" : "unlock", quiet ? 0.4 : 0.8); if (!quiet) { sfx("sparkle", 0.6); burst(tray, 12); }
          busy = false; if (onFull) onFull(); return true;
        });
      });
    }
    set.fillAll = function () {
      let p = Promise.resolve();
      slots.slice(0, 10 - a).forEach(function (s) { p = p.then(function () { return move(s, true); }).then(function () { return wait(140); }); });
      return p;
    };
    set.interactive = function (cbFull) {
      onFull = cbFull;
      slots.forEach(function (slot) {
        const c = slot.firstChild; let start = null;
        c.addEventListener("pointerdown", function (e) {
          if (busy || !c.classList.contains("loose")) return;
          start = { x: e.clientX, y: e.clientY, far: false }; c.setPointerCapture(e.pointerId); c.classList.add("dragging");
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
          if (full()) { c.style.transform = ""; slot.classList.remove("shake"); void slot.offsetWidth; slot.classList.add("shake"); sfx("poke", 0.5); return; }
          move(slot);
        }
        c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end);
      });
    };
    // 빈칸을 모두 눌러 보게 한다
    set.askEmpty = function (cb) {
      let found = 0; const empties = cells.slice(a);
      empties.forEach(function (c) {
        c.disabled = false; c.classList.add("ask");
        c.addEventListener("click", function () {
          if (c.classList.contains("found")) return; c.classList.add("found"); c.classList.remove("ask"); sfx("note_marimba", 0.7);
          if (++found === empties.length) { empties.forEach(function (x) { x.disabled = true; }); cb(); }
        });
      });
    };
    return set;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const r = ROUNDS[round % ROUNDS.length], a = r.play[0], b = r.play[1];
    clear(-1); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", a + " + " + b)); box.appendChild(title);
    const dogs = el("div", "dogs"); dogs.appendChild(img(DOG.point, "why-dog", "도우")); dogs.appendChild(img(RON.run, "why-dog small run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 직접 옮겨 보기 */
  function play() {
    const r = ROUNDS[round % ROUNDS.length], a = r.play[0], b = r.play[1], need = 10 - a, rest = b - need, first = round % ROUNDS.length === 0;
    clear(0); setEq([String(a), "+", String(b)]); say("빈칸을 콕콕 눌러 봐!", "tap");
    const s = makeSet(a, b); stage.appendChild(s.root); s.pose("point", "sit");
    s.askEmpty(function () {
      say("빈칸 " + need + "개! 로니 쿠키를 쏙!", first ? "fill85" : "fill"); s.pose("sit", "run");
      s.interactive(function () {
        say("꽉 찼다, 10!", "full"); s.pose("cheer", "cheer"); sfx("bark_roni", 0.5);
        wait(2600).then(function () {
          setEq([String(a), "+", [String(need), "moved"], "+", [String(rest), "moved"]]);
          say(b + "개가 " + need + "개랑 " + rest + "개로!", first ? "split85" : "split"); s.pose("think", "sit");
          return wait(first ? 3600 : 4400);
        }).then(function () {
          setEq([["10", "ten"], "+", [String(rest), "moved"]]); say("10 상자 하나, 남은 건 " + rest + "개!", first ? "ten85" : "ten"); s.pose("point", "sit");
          button("합치면?", "primary", function () {
            actions.textContent = ""; setEq([[String(a + b), "big"]]); say("10이랑 " + rest + ", 그래서 " + (a + b) + "!", first ? "sum85" : "sum");
            s.pose("cheer", "cheer"); sfx("fanfare", 0.6); burst(eq, 16);
            wait(2600).then(function () { button("눈으로 맞히기 →", "primary", look); });
          });
        });
      });
    });
  }

  /* 2부: 옮기지 않고 눈으로 맞히기 */
  function look() {
    const r = ROUNDS[round % ROUNDS.length], a = r.look[0], b = r.look[1], sum = a + b;
    clear(1); setEq([String(a), "+", String(b)]); say("옮기지 말고 눈으로!", "look");
    const s = makeSet(a, b); stage.appendChild(s.root); s.pose("think", "sit");
    let shown = false;
    [sum - 1, sum, sum + 1].forEach(function (n) {
      const btn = button(String(n), "", function () {
        if (n !== sum) {
          btn.disabled = true;
          if (shown) { say("10이랑 몇 개가 남았지?"); return; }
          shown = true; say("같이 채워 볼까?", "hint"); s.pose("point", "run");
          s.fillAll().then(function () { say("10이랑 몇 개가 남았지?"); s.pose("think", "sit"); });
          return;
        }
        actions.textContent = "";
        (shown ? Promise.resolve() : s.fillAll()).then(function () {
          setEq([["10", "ten"], "+", [String(sum - 10), "moved"]]); say("맞아! 10이랑 " + (sum - 10) + ", " + sum + "!", "right");
          s.pose("cheer", "cheer"); sfx("correct", 0.7); burst(eq, 10);
          return wait(2200);
        }).then(function () { button("하나 더 →", "primary", duo); });
      });
    });
  }

  /* 3부: 두 식 견주기 */
  function duo() {
    const r = ROUNDS[round % ROUNDS.length], x = r.duo[0], y = r.duo[1], sx = x[0] + x[1], sy = y[0] + y[1];
    clear(2); stage.classList.add("duo"); say("어느 쪽이 더 많을까?", "which");
    const A = makeSet(x[0], x[1], { noDogs: true, label: true }), B = makeSet(y[0], y[1], { noDogs: true, label: true });
    stage.appendChild(A.root); stage.appendChild(B.root);
    const right = sx === sy ? 0 : (sx > sy ? -1 : 1);
    [[x[0] + " + " + x[1], -1], ["똑같아", 0], [y[0] + " + " + y[1], 1]].forEach(function (c) {
      button(c[0], "", function () {
        actions.textContent = ""; say("채워 보자!");
        Promise.all([A.fillAll(), B.fillAll()]).then(function () { return wait(500); }).then(function () {
          const tail = right === 0 ? "둘 다 10이랑 " + (sx - 10) + ", 똑같아!" : "10이랑 " + (sx - 10) + ", 10이랑 " + (sy - 10) + "!";
          say(c[1] === right ? "맞아! " + tail : "채워 보니 " + tail, right === 0 ? "same" : "diff");
          if (c[1] === right) { sfx("correct", 0.7); burst(msg, 10); }
          return wait(2600);
        }).then(function () { button("다 했다 →", "primary", tell); });
      });
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = ROUNDS[round % ROUNDS.length], a = r.play[0], b = r.play[1], need = 10 - a;
    clear(3); setEq([String(a), "+", String(b), "=", [String(a + b), "ten"]]); say("왜 " + (a + b) + "일까? 말해 줘!", "tell");
    const box = el("div", "why-intro"), dogs = el("div", "dogs");
    dogs.appendChild(img(DOG.think, "why-dog", "도우")); dogs.appendChild(img(RON.sit, "why-dog small", "로니")); box.appendChild(dogs);
    box.appendChild(el("p", "why-note", "어른에게: “" + josa(need, "을", "를") + " 옮겨 10, " + josa(b - need, "이", "가") + " 남아서”라고 말하면 성공이에요."));
    stage.appendChild(box);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    try { if (window.WhyWeeks) window.WhyWeeks.finish(3); } catch (e) {}
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
