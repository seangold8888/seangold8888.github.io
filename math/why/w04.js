/* 4주: 받아내림 뺄셈. 낱개가 모자라 뺄 수 없으면 10 상자를 열어 그 안에서 꺼낸다.
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 4, voice: "voice/w04/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm, DOG = K.DOG, RON = K.RON;
  const DOUGH = { sit: "art/w04-dough-sit.webp", point: "art/w04-dough-point.webp", think: "art/w04-dough-think.webp", cheer: "art/w04-dough-cheer.webp" };   // 가장자리 분홍 테두리를 턴 사본
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, clear = K.clear, burst = K.burst;
  // 한 판: [모두, 줄 개수]. 직접 해 볼 식, 눈으로 맞힐 식, 견줄 두 식(한쪽만 상자를 연다)
  const ROUNDS = [
    { play: [13, 5], look: [12, 4], duo: [[13, 3], [13, 5]] },
    { play: [12, 5], look: [14, 6], duo: [[15, 6], [15, 5]] },
    { play: [15, 6], look: [13, 6], duo: [[12, 2], [12, 3]] },
    { play: [11, 3], look: [14, 5], duo: [[14, 5], [14, 4]] }
  ];
  let round = 0, scene = 0;
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step) { scene++; clear(step); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  function S(n) { return String(n); }
  // 내레이션 줄 길이(초, mp3 길이). kit 의 speak 는 앞 줄을 바로 끊는다 → 화면이 스스로 잇는 줄은 앞 줄이 끝난 뒤에 말한다
  const LEN = { aha: 4.74, ans: 3.38, count: 2.36, done: 3.17, duoEnd: 4.42, duoR: 3.88, give: 3.54, hint: 3.49, hint2: 4.09, knock: 3.75, left: 2.58, look: 4.79, more: 4.33, num: 2.0, open: 3.06, open2: 3.48, right: 4.16, short: 3.76, show: 2.59, sure: 2.38, tell: 3.11, which: 2.46 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); if (name) talkEnd = Date.now() + (LEN[name] || 4) * 1000 + 250; }
  // 지금 나오는 줄이 끝날 때까지(움직임 줄임에서도 소리는 실제 길이만큼 기다린다)
  function heard(tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, Math.max(0, talkEnd - Date.now())); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }

  /* 장면 하나: 닫힌 10 상자 + 밖의 낱개(total-10개) + 로니 통(take칸) */
  function makeSet(total, take, opt) {
    opt = opt || {};
    const ones = total - 10, need = Math.max(0, take - ones);
    const root = el("div", "why-set w04-set");
    if (opt.label) root.appendChild(el("p", "why-set-label", total + " − " + take));
    let dough = null, ronnie = null;
    if (opt.peek) { dough = img(opt.peek === "dough" ? DOUGH.think : RON.sit, "why-dog w04-peek" + (opt.peek === "dough" ? "" : " small"), opt.peek === "dough" ? "도우" : "로니"); root.appendChild(dough); if (opt.peek !== "dough") { ronnie = dough; dough = null; } }
    else if (!opt.noDogs) {
      dough = img(DOUGH.sit, "why-dog", "도우"); root.appendChild(dough);
      ronnie = img(RON.sit, "why-dog small", "로니"); root.appendChild(ronnie);
    }
    const box = el("div", "w04-box"), tray = el("div", "why-tray"), cells = [];
    tray.setAttribute("aria-label", "닫힌 10 상자");
    for (let i = 0; i < 10; i++) { const c = el("div", "why-cell"); c.appendChild(img("art/cookie-bone.webp", "why-cookie", "상자 쿠키")); cells.push(c); tray.appendChild(c); }
    const lid = el("button", "w04-lid"), ten = el("span", "why-ten w04-ten", "10");
    lid.type = "button"; lid.setAttribute("aria-label", "닫힌 10 상자 뚜껑"); lid.appendChild(ten);
    box.appendChild(tray); box.appendChild(lid);
    const loose = el("div", "w04-loose" + (ones > 4 ? " w04-many" : "")), slots = [];   // 5개부터는 세 칸씩(두 칸씩이면 세 줄이 되어 넘친다)
    for (let i = 0; i < ones; i++) { const s = el("div", "why-slot"); s.appendChild(img("art/cookie-heart.webp", "why-cookie loose", "밖에 있는 쿠키")); slots.push(s); loose.appendChild(s); }
    const bowl = el("div", "w04-bowl"), cups = [];
    bowl.setAttribute("aria-label", "로니 통, " + take + "칸");
    for (let i = 0; i < take; i++) { const c = el("div", "why-cell"); cups.push(c); bowl.appendChild(c); }
    bowl.appendChild(el("span", "w04-tag", take + "개"));
    root.appendChild(box); root.appendChild(loose); root.appendChild(bowl);

    let given = 0, opened = false, busy = false, live = false, hooks = {};
    const set = { root: root, tray: tray, bowl: bowl };
    set.given = function () { return given; };
    set.looseLeft = function () { return slots.filter(function (s) { return !s.classList.contains("gone"); }).length; };
    set.pose = function (d, r) {
      if (dough && d) { dough.src = DOUGH[d]; dough.classList.toggle("cheer", d === "cheer"); }
      if (ronnie && r) {
        ronnie.src = r === "run" ? RON.run : (r === "cheer" || r === "spin" ? RON.cheer : RON.sit);
        ronnie.classList.toggle("run", r === "run"); ronnie.classList.toggle("cheer", r === "cheer");
        ronnie.classList.toggle("w04-want", r === "want"); ronnie.classList.toggle("w04-spin", r === "spin");
      }
    };
    set.short = function (on) { bowl.classList.toggle("short", on); };
    function rattle() { lid.classList.remove("rattle"); void lid.offsetWidth; lid.classList.add("rattle"); sfx("m_wood", 0.7); }
    // 상자가 "나 열어 줘" 하고 혼자 달그락거린다
    set.call = function () { if (opened) return; rattle(); lid.classList.add("calling"); };
    function nope(c) { c.classList.remove("w04-nope"); void c.offsetWidth; c.classList.add("w04-nope"); sfx("poke", 0.5); setTimeout(function () { c.classList.remove("w04-nope"); }, 380); }

    // 쿠키 하나를 로니 통의 다음 빈칸으로 보낸다
    function give(c, quiet) {
      if (!c || given >= take) return Promise.resolve(false);
      const from = c.getBoundingClientRect(), cup = cups[given], home = c.parentNode; given++;
      c.style.transform = ""; c.classList.remove("loose", "dragging", "w04-nope");
      cup.appendChild(c); home.classList.add(home.classList.contains("why-slot") ? "gone" : "w04-out"); home.classList.remove("w04-left");
      const to = c.getBoundingClientRect(); sfx("pop", quiet ? 0.35 : 0.8);
      const fly = (c.animate && !calm) ? c.animate([{ transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + (from.width / (to.width || 1)).toFixed(2) + ")" }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.3,.8,.4,1)" }).finished.catch(function () {}) : Promise.resolve();
      return fly.then(function () {
        c.classList.add("landed");
        if (given >= take) { bowl.classList.remove("short"); bowl.classList.add("full"); }
        return true;
      });
    }
    function markLeft() {
      cells.forEach(function (c) { if (c.firstChild) { c.firstChild.classList.remove("loose"); c.classList.add("w04-left"); } });
      tray.classList.add("w04-glow"); tray.setAttribute("aria-label", "열린 상자, 남은 쿠키 " + (10 - need) + "개");
    }
    set.markLeft = markLeft;
    // 남은 쿠키에 1, 2, 3… 번호를 붙이며 센다(여러 번 불러도 한 번만)
    let counting = null;
    set.count = function () {
      if (counting) return counting;
      const rest = cells.filter(function (c) { return c.firstChild; }); let p = Promise.resolve();
      rest.forEach(function (c, i) {
        p = p.then(function () {
          c.appendChild(el("span", "w04-num", S(i + 1))); c.classList.add("w04-hop"); sfx("note_marimba", 0.6);
          return wait(260);
        });
      });
      counting = p; return p;
    };
    // 깨닫는 순간: 반 박자 숨을 참았다가 뚜껑이 날아가고, 10 딱지가 떨어지고, 낱개 10개가 차례로 나타난다
    function open(quiet) {
      if (opened) return Promise.resolve();
      opened = true; busy = true; lid.classList.remove("calling", "rattle"); lid.classList.add("hold");
      return wait(500).then(function () {
        box.classList.add("opened"); box.appendChild(ten); ten.classList.add("drop"); lid.classList.remove("hold"); lid.classList.add("off"); lid.disabled = true;
        tray.setAttribute("aria-label", "열린 상자, 낱개 10개");
        sfx("unlock", quiet ? 0.4 : 0.8);
        if (!quiet) { sfx("sparkle", 0.6); burst(tray, 12, ["art/cookie-bone.webp"]); }
        cells.forEach(function (c, i) {
          const k = c.firstChild; k.style.animationDelay = (i * 70) + "ms"; k.classList.add("w04-pour");
          if (!calm && !quiet) setTimeout(function () { sfx("pop2", 0.22); }, i * 70);
        });
        if (hooks.onOpen) hooks.onOpen();
        return wait(10 * 70 + 380);
      }).then(function () {
        ten.remove(); lid.remove(); busy = false;
        cells.forEach(function (c) { const k = c.firstChild; if (!k) return; k.classList.remove("w04-pour"); k.style.animationDelay = ""; if (live && given < take) k.classList.add("loose"); });
      });
    }
    lid.addEventListener("click", function () {
      if (opened || busy) return;
      if (hooks.canOpen && hooks.canOpen()) { open(false); return; }
      rattle(); if (hooks.onKnock) hooks.onKnock();
    });
    // 끌어다 놓거나 톡 누르면 로니 통으로 간다. 통 밖에 놓으면 제자리로 돌아온다
    function arm(c, from) {
      const hold = c.parentNode; let start = null;   // 누르는 곳은 쿠키가 놓인 칸 전체
      hold.addEventListener("pointerdown", function (e) {
        if (!live || busy || start || c.parentNode !== hold || !c.classList.contains("loose")) return;
        start = { x: e.clientX, y: e.clientY, far: false }; try { hold.setPointerCapture(e.pointerId); } catch (x) {} c.classList.add("dragging");
      });
      hold.addEventListener("pointermove", function (e) {
        if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.abs(dx) + Math.abs(dy) > 8) start.far = true;
        c.style.transform = "translate(" + dx + "px," + dy + "px)";
      });
      function end(e) {
        if (!start) return; const s = start; start = null; c.classList.remove("dragging");
        const f = bowl.getBoundingClientRect(), pad = 40;
        const over = e.clientX > f.left - pad && e.clientX < f.right + pad && e.clientY > f.top - pad && e.clientY < f.bottom + pad;
        if (e.type === "pointercancel" || (s.far && !over)) { c.style.transform = ""; return; }
        if (given >= take) { c.style.transform = ""; nope(c); return; }
        give(c).then(function (ok) { if (ok && hooks.onGive) hooks.onGive(from); });
      }
      hold.addEventListener("pointerup", end); hold.addEventListener("pointercancel", end);
    }
    slots.forEach(function (s) { arm(s.firstChild, "loose"); });
    cells.forEach(function (c) { arm(c.firstChild, "box"); });
    set.interactive = function (h) { hooks = h || {}; live = true; };
    // 화면이 스스로 해 보인다: 낱개부터 주고, 모자라면 상자를 열어 더 꺼낸다
    set.demo = function (onShort, onOpen) {
      let p = Promise.resolve();
      slots.slice(0, Math.min(ones, take)).forEach(function (s) { p = p.then(function () { return give(s.firstChild, true); }).then(function () { return wait(170); }); });
      if (!need) return p;
      return p.then(function () { return onShort ? onShort() : wait(350); })
        .then(function () { rattle(); return wait(480); })
        .then(function () { return open(true); })
        .then(function () {
          if (onOpen) onOpen();
          let q = wait(250);
          for (let i = 9; i > 9 - need; i--) q = q.then(function () { return give(cells[i].firstChild, true); }).then(function () { return wait(170); });
          return q;
        }).then(markLeft);
    };
    return set;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const r = ROUNDS[round % ROUNDS.length], t = r.play[0], b = r.play[1];
    enter(-1); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", t + " − " + b)); box.appendChild(title);
    const dogs = el("div", "dogs"), mini = el("div", "w04-intro-box"), lid = el("div", "w04-lid");
    lid.appendChild(el("span", "why-ten w04-ten", "10")); mini.appendChild(lid);
    dogs.appendChild(img(DOUGH.think, "why-dog", "도우")); dogs.appendChild(mini); dogs.appendChild(img(RON.run, "why-dog small run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_roni", 0.6); play(); });
  }

  /* 1부: 직접 담아 주기 */
  function play() {
    const r = ROUNDS[round % ROUNDS.length], t = r.play[0], b = r.play[1], ones = t - 10, need = b - ones, left = t - b;
    const tok = enter(0); setEq([S(t), "−", S(b)]); say("로니 통에 " + b + "개 담아 줘!", "give");
    const s = makeSet(t, b); stage.appendChild(s.root); s.pose("point", "run");
    let phase = "loose", knocked = false;
    function done() {
      phase = "done"; say(b + "개 다 줬다!", "done"); s.pose("cheer", "spin"); sfx("bark_roni", 0.6); sfx("correct", 0.5);
      burst(s.bowl, 8, ["art/cookie-heart.webp"]); s.markLeft();
      rest(3400, tok).then(function () {
        say("상자에 몇 개 남았지?", "left"); s.pose("think", "sit");
        button("세어 보기", "primary", function () {
          actions.textContent = ""; say("하나씩 세어 보자!", "ans"); s.pose("point", "sit");
          s.count().then(function () { return rest(450, tok); }).then(function () {
            setEq([S(t), "−", S(b), "=", [S(left), "big"]]); say(left + "개 남았어!", "num");
            s.pose("cheer", "cheer"); sfx("fanfare", 0.6); burst(eq, 16);
            return after(2600, tok);
          }).then(function () { button("눈으로 맞히기 →", "primary", look); });
        });
      });
    }
    s.interactive({
      canOpen: function () { return phase === "short" || (phase === "loose" && s.looseLeft() === 0); },   // 마지막 낱개가 날아가는 중에도 열 수 있다
      onKnock: function () { if (phase === "loose" && !knocked) { knocked = true; say("달그락! 밖에 있는 쿠키부터!", "knock"); } },
      onOpen: function () {
        phase = "box"; s.short(true); setEq([["10", "ten"], "−", [S(need), "moved"]]); say("10이 낱개 10개로!", "aha"); s.pose("cheer", "run"); sfx("bark_dough", 0.5);
        rest(5200, tok).then(function () { if (phase === "box") { say("이제 " + need + "개 더 꺼내 줘!", "more"); s.pose("point", "want"); } });
      },
      onGive: function () {
        if (phase === "loose" && s.looseLeft() === 0) {
          // 낱개가 다 떨어졌는데 아직 모자라다 → 상자가 달그락
          phase = "short";
          after(500, tok).then(function () {
            if (phase !== "short") return;
            setEq([S(t), "−", [S(ones), "moved"], "−", [S(need), "moved"]]); say("어? " + need + "개 모자라!", "short"); s.pose("think", "want"); s.short(true); s.call();
            return rest(5400, tok);
          }).then(function () { if (phase === "short") { say("닫힌 상자를 톡! 열어 봐", "open"); s.pose("point", "want"); s.call(); } });
        } else if (phase === "box" && s.given() >= b) done();
      }
    });
  }

  /* 2부: 만지지 않고 눈으로 맞히기. 보기에는 '큰 수에서 작은 수 빼기'로 틀린 답도 있다 */
  function look() {
    const r = ROUNDS[round % ROUNDS.length], t = r.look[0], b = r.look[1], ones = t - 10, need = b - ones, left = t - b;
    const tok = enter(1); setEq([S(t), "−", S(b)]); say("눈으로만! 몇 개 남을까?", "look");
    const s = makeSet(t, b); stage.appendChild(s.root); s.pose("think", "run");
    let shown = false, showing = false; const btns = [], wrong = [];
    function show() {
      return s.demo(function () {
        return heard(tok).then(function () {
          setEq([S(t), "−", [S(ones), "moved"], "−", [S(need), "moved"]]); say("아직 " + need + "개 모자라!", "hint2"); s.pose("think", "want"); s.short(true);
          return rest(4300, tok);
        });
      }, function () { setEq([["10", "ten"], "−", [S(need), "moved"]]); say("상자를 열어 " + need + "개 더!", "open2"); s.pose("point", "run"); });
    }
    [left - 1, left, 10 + need].sort(function (x, y) { return x - y; }).forEach(function (n) {
      const btn = button(S(n), "", function () {
        if (showing) return;
        if (n !== left) {
          btn.disabled = true; wrong.push(btn);
          if (shown) { say("남은 쿠키를 세어 봐!", "count"); s.count(); return; }
          shown = true; showing = true; btns.forEach(function (x) { x.disabled = true; });
          say("같이 해 보자!", "hint"); s.pose("point", "run");
          after(1600, tok).then(show).then(function () { return rest(400, tok); }).then(function () {
            showing = false; say("상자에 몇 개 남았지?", "left"); s.pose("think", "sit");
            btns.forEach(function (x) { if (wrong.indexOf(x) < 0) x.disabled = false; });
          });
          return;
        }
        showing = true; actions.textContent = "";
        let first = Promise.resolve();
        if (!shown) {   // 처음부터 맞혔다: 바로 기뻐하고, 정말 그런지 화면이 해 보인다
          setEq([S(t), "−", S(b), "=", [S(left), "ten"]]); say("맞아! 같이 해 보자!", "sure"); s.pose("cheer", "cheer"); sfx("correct", 0.7); burst(msg, 8);
          first = after(2600, tok).then(function () { s.pose("point", "run"); return s.demo(); }).then(function () { return rest(400, tok); });
        }
        first.then(function () {
          setEq([["10", "ten"], "−", [S(need), "moved"], "=", [S(left), "ten"]]); say("맞아! " + left + "개 남았어!", "right");
          s.pose("cheer", "spin"); sfx(shown ? "correct" : "sparkle", 0.7); burst(eq, 10);
          return after(2800, tok);
        }).then(function () { button("하나 더 →", "primary", duo); });
      });
      btns.push(btn);
    });
  }

  /* 3부: 두 식 견주기. 어느 쪽이 상자를 열어야 할까 */
  function duo() {
    const r = ROUNDS[round % ROUNDS.length], pair = r.duo, tok = enter(2);
    stage.classList.add("duo"); say("어느 쪽이 상자를 열까?", "which");
    const sets = pair.map(function (p, i) { const s = makeSet(p[0], p[1], { peek: i ? "ronnie" : "dough", label: true }); stage.appendChild(s.root); return s; });
    const right = pair[0][1] > pair[0][0] - 10 ? 0 : 1, R = pair[right];
    pair.forEach(function (p, i) {
      button(p[0] + " − " + p[1], "", function () {
        actions.textContent = "";
        if (i === right) { say("맞아! 낱개가 " + (R[0] - 10) + "개뿐이라!", "duoR"); sfx("correct", 0.7); burst(msg, 10); }
        else say("둘 다 해 볼게, 잘 봐!", "show");
        sets[0].pose("point"); sets[1].pose(null, "run");
        after(i === right ? 2600 : 2000, tok).then(function () { return Promise.all(sets.map(function (s) { return s.demo(); })); })
          .then(function () { return rest(500, tok); })
          .then(function () { say(R[0] + " − " + R[1] + " 쪽만 상자를 열었어!", "duoEnd"); sets[right].root.classList.add("w04-pick"); sets[0].pose("cheer"); sets[1].pose(null, "cheer"); sfx("sparkle", 0.5); return after(3200, tok); })
          .then(function () { button("다 했다 →", "primary", tell); });
      });
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = ROUNDS[round % ROUNDS.length], t = r.play[0], b = r.play[1], ones = t - 10, need = b - ones, left = t - b;
    enter(3); setEq([S(t), "−", S(b), "=", [S(left), "ten"]]); say("왜 " + left + "개일까? 말해 줘!", "tell");
    const box = el("div", "why-intro"), dogs = el("div", "dogs");
    dogs.appendChild(img(DOUGH.point, "why-dog", "도우")); dogs.appendChild(img(RON.sit, "why-dog small", "로니")); box.appendChild(dogs);
    box.appendChild(el("p", "why-note", "어른에게: “밖에 " + ones + "개뿐이라 10 상자를 열어서 " + need + "개를 더 꺼냈어. 그래서 " + left + "개가 남았어”라고 말하면 성공이에요."));
    stage.appendChild(box);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
