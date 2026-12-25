/* 8주: 시계 첫걸음. 긴바늘이 12면 '몇 시', 반 바퀴 돌아 6이면 '몇 시 30분',
   그때 짧은바늘은 두 숫자 한가운데. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 8, voice: "voice/w08/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm, DOG = K.DOG, RON = K.RON;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, say = K.say, josa = K.josa, setEq = K.setEq, button = K.button, clear = K.clear, burst = K.burst;
  // 한 판: 직접 돌릴 시각, 눈으로 맞힐 시각, 견줄 시각. 보기 순서와 견주기의 가·나 자리는 판마다 섞는다.
  const ROUNDS = [
    { play: 3, look: 7, duo: 4 },
    { play: 7, look: 10, duo: 9 },
    { play: 10, look: 1, duo: 2 },
    { play: 1, look: 3, duo: 11 }
  ];
  // 도우 자세 그림은 가장자리 분홍 테두리를 지운 이 수업 사본을 쓴다
  const DOUGH = { sit: DOG.sit, point: "art/w08-dough-point.webp", think: "art/w08-dough-think.webp", cheer: "art/w08-dough-cheer.webp" };
  const RONNIE = { sit: RON.sit, run: RON.run, cheer: RON.cheer };
  const BITS = ["art/w08-bell.webp", "art/cookie-bone.webp"];
  const NUM_R = 32.5, MID_R = 24, RON_R = 62, MIN_R = 45.5, RON_LEAD = 17;   // RON_LEAD: 로니는 긴바늘보다 한 발(도) 앞서 달려 분 딱지를 가리지 않는다   // 시계 지름에 대한 %: 숫자 자리, 한가운데 점, 로니가 도는 길, 분 딱지(나무 테두리 위)
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  let round = 0, token = 0;         // token: 장면이 바뀌면 앞 장면의 기다림을 버린다
  function cur() { return ROUNDS[round % ROUNDS.length]; }
  function next(h) { return h % 12 + 1; }
  // 시각 글: 시는 짧은바늘 색(빨강), 분은 긴바늘 색(파랑)
  function timeParts(h, half) { return half ? [[h + "시", "moved"], ["30분", "ten"]] : [[h + "시", "moved"]]; }

  /* 시계 하나. 시계판은 그림, 숫자는 그 위에 각도대로 얹은 글자, 바늘은 따로 그린 그림을 돌린다.
     짧은바늘 = 시×30도 + 분×0.5도, 긴바늘 = 분×6도 */
  function makeClock(hour, min, opt) {
    opt = opt || {};
    const root = el("div", "w08-clock"); root.setAttribute("role", "img");
    root.appendChild(img("art/w08-clock.webp", "w08-face"));
    const half = el("div", "w08-half"); root.appendChild(half);
    const nums = [];
    for (let n = 1; n <= 12; n++) {
      const s = el("span", "w08-num", String(n)), a = n * 30 * Math.PI / 180;
      s.style.left = (50 + NUM_R * Math.sin(a)) + "%"; s.style.top = (50 - NUM_R * Math.cos(a)) + "%";
      nums[n] = s; root.appendChild(s);
    }
    // 긴바늘이 숫자를 하나 지날 때마다 5분씩: 1→5, 2→10, … 6→30 (count 를 켠 시계만 보인다)
    const mins = [];
    for (let n = 1; n <= 6; n++) {
      const s = el("span", "w08-min", String(n * 5)), a = n * 30 * Math.PI / 180;
      s.style.left = (50 + MIN_R * Math.sin(a)) + "%"; s.style.top = (50 - MIN_R * Math.cos(a)) + "%";
      mins[n] = s; root.appendChild(s);
    }
    const mid = el("i", "w08-mid"), ma = (hour * 30 + 15) * Math.PI / 180;
    mid.style.left = (50 + MID_R * Math.sin(ma)) + "%"; mid.style.top = (50 - MID_R * Math.cos(ma)) + "%"; root.appendChild(mid);
    const shortArm = el("div", "w08-arm"), longArm = el("div", "w08-arm");
    shortArm.appendChild(img("art/w08-hand-short.webp", "w08-hand short"));
    longArm.appendChild(img("art/w08-hand-long.webp", "w08-hand long"));
    longArm.appendChild(el("i", "w08-grip"));
    root.appendChild(shortArm); root.appendChild(longArm);
    let ron = null;
    if (opt.ronnie) { ron = img(RONNIE.sit, "why-dog w08-ron", "로니"); root.appendChild(ron); }
    let six = null;
    if (opt.six) { six = el("button", "w08-six"); six.type = "button"; six.disabled = true; six.setAttribute("aria-label", "6을 누르면 긴바늘이 6까지 돌아가요"); root.appendChild(six); }
    const c = { root: root, hour: hour, m: 0, busy: false, ron: ron, six: six, count: !!opt.count, onFive: null };
    c.set = function (m) {
      const five = Math.floor((m + 0.01) / 5), was = Math.floor((c.m + 0.01) / 5);
      if (five > was) sfx("tick", 0.45);   // 숫자를 지날 때마다 똑
      c.m = m;
      for (let n = 1; n <= 6; n++) mins[n].classList.toggle("on", c.count && five >= n);
      if (five !== was && c.onFive) c.onFive(five * 5);
      shortArm.style.transform = "rotate(" + (hour * 30 + m * 0.5) + "deg)";
      longArm.style.transform = "rotate(" + (m * 6) + "deg)";
      half.style.setProperty("--sweep", (m * 6) + "deg");
      if (ron) { const a = (m * 6 + RON_LEAD) * Math.PI / 180; ron.style.left = (50 + RON_R * Math.sin(a)) + "%"; ron.style.top = (50 - RON_R * Math.cos(a)) + "%"; }
      const lm = Math.round(m / 5) || 12;
      root.setAttribute("aria-label", "시계. 짧은바늘은 " + (m < 15 ? hour : josa(hour, "과", "와") + " " + next(hour) + " 사이") + ", 긴바늘은 " + lm);
    };
    // 숫자 몇 개를 눈에 띄게(다시 부르면 앞의 표시는 지운다)
    c.mark = function (list, cls) {
      for (let n = 1; n <= 12; n++) nums[n].className = "w08-num" + (list.indexOf(n) >= 0 ? " " + cls : "");
    };
    c.nudge = function () { root.classList.remove("nudge"); void root.offsetWidth; root.classList.add("nudge"); };
    c.m = min; c.set(min);
    return c;
  }

  // 긴바늘이 to 분까지 스스로 돈다
  function tween(c, to, ms) {
    if (calm) { c.set(to); return Promise.resolve(); }
    const from = c.m, my = token, t0 = performance.now();
    return new Promise(function (res) {
      function step() {
        if (my !== token) { res(); return; }
        const k = Math.min(1, (performance.now() - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        c.set(from + (to - from) * e);
        if (k < 1) requestAnimationFrame(step); else res();
      }
      step();
    });
  }

  /* 마당: 시계 + 그 둘레를 긴바늘 따라 도는 로니 + 옆에서 느긋한 도우 */
  function makeYard(hour, min, opt) {
    opt = opt || {};
    const root = el("div", "w08-yard" + (opt.mini ? " mini" : ""));
    const dough = img(DOUGH.sit, "why-dog w08-dough", "도우"); root.appendChild(dough);
    const clock = makeClock(hour, min, { ronnie: true, six: opt.six, count: opt.count }); root.appendChild(clock.root);
    if (opt.goal) { const g = el("p", "w08-goal", "산책"); g.appendChild(el("b", "", hour + "시 30분")); root.appendChild(g); }
    const y = { root: root, clock: clock, dough: dough };
    y.pose = function (d, r) {
      if (d) { dough.src = DOUGH[d]; dough.classList.toggle("cheer", d === "cheer"); }
      if (r) { clock.ron.src = RONNIE[r]; clock.ron.classList.toggle("run", r === "run"); clock.ron.classList.toggle("cheer", r === "cheer"); }
    };
    return y;
  }

  /* 긴바늘을 손으로 돌리게 한다. 시계 방향으로만, 6(30분)까지. 6을 눌러도 돌아간다. */
  function turnable(y, on) {
    const c = y.clock, root = c.root; let grab = false, done = false;
    function minuteAt(e) {
      const b = root.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      if (Math.hypot(dx, dy) < b.width * 0.07) return null;
      let a = Math.atan2(dx, -dy) * 180 / Math.PI; if (a < 0) a += 360; return a / 6;
    }
    function gap(m) { let d = m - c.m; if (d > 30) d -= 60; if (d < -30) d += 60; return d; }
    function finish() { if (done) return; done = true; grab = false; root.classList.remove("live", "grab"); c.six.disabled = true; on.done(); }
    root.classList.add("live"); c.six.disabled = false;
    root.addEventListener("pointerdown", function (e) {
      if (done || c.busy || e.target === c.six) return;
      const m = minuteAt(e); if (m == null || Math.abs(gap(m)) > 9) return;   // 바늘 가까이를 잡아야 한다
      grab = true; try { root.setPointerCapture(e.pointerId); } catch (x) {} root.classList.add("grab"); e.preventDefault();
    });
    root.addEventListener("pointermove", function (e) {
      if (!grab || done || c.busy) return;
      const m = minuteAt(e); if (m == null) return; const d = gap(m);
      if (d < -1.5) { on.back(); return; }          // 거꾸로는 안 돌아간다
      if (d <= 0 || d > 14) return;
      const to = Math.min(30, c.m + d); c.set(to >= 29.2 ? 30 : to);
      on.step();
      if (c.m >= 30) finish();
    });
    function up() { grab = false; root.classList.remove("grab"); }
    root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up);
    c.six.addEventListener("click", function () {
      if (done || c.busy) return; c.busy = true; grab = false; sfx("tap", 0.5); on.step();
      tween(c, 30, 700 + (30 - c.m) * 45).then(function () { c.busy = false; finish(); });
    });
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const h = cur().play;
    clear(-1); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", h + "시 30분")); box.appendChild(title);
    const dogs = el("div", "dogs"); dogs.appendChild(img(DOUGH.point, "why-dog", "도우")); dogs.appendChild(img(RONNIE.run, "why-dog small run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 긴바늘을 12에서 6까지 직접 돌려 보기 */
  function play() {
    const my = ++token, h = cur().play, first = round % ROUNDS.length === 0;
    clear(0); setEq(timeParts(h, false));
    const y = makeYard(h, 0, { goal: true, six: true, count: true }), c = y.clock; stage.appendChild(y.root);
    c.root.classList.add("trail"); c.mark([12], "pair"); y.pose("point", "sit");
    // 5분, 10분, … 긴바늘이 숫자를 지날 때마다 식이 따라 센다(30분은 종이 울릴 때 크게)
    c.onFive = function (n) { if (my === token && n > 0 && n < 30) setEq([[h + "시", "moved"], [n + "분", "ten"]]); };
    if (first) say("산책은 " + h + "시 30분이래!", "now3"); else say("긴바늘이 12면 ‘몇 시’!", "now");
    wait(3700).then(function () {
      if (my !== token) return;
      const ask = "긴바늘을 6까지 빙글!"; let lastBack = 0, backs = 0;
      c.mark([6], "aim"); say(ask, "turn"); y.pose("think", "run");
      turnable(y, {
        step: function () { if (msg.textContent !== ask) msg.textContent = ask; },
        back: function () {
          const now = Date.now(); if (now - lastBack < 3500) return; lastBack = now;
          c.nudge(); sfx("poke", 0.4); msg.textContent = "이쪽으로만 돌아!"; if (backs++ < 2) K.speak("back");
        },
        done: function () { reached(my, y, h, first); }
      });
    });
  }
  // 긴바늘이 6에 닿았다: 반 박자 멈춘 뒤 종이 울리고 '몇 시 30분'
  function reached(my, y, h, first) {
    const c = y.clock;
    c.mark([], ""); y.pose("sit", "sit");
    wait(500).then(function () {
      if (my !== token) return;
      c.root.classList.add("ring"); sfx("bell", 0.8); sfx("sparkle", 0.5); burst(c.root, 12, BITS);
      setEq(timeParts(h, true)); say("댕댕! 반 바퀴, 30분!", "half"); y.pose("cheer", "cheer"); sfx("bark_roni", 0.5);
      return wait(4400);
    }).then(function () {
      if (my !== token) return;
      c.mark([h, next(h)], "pair"); c.root.classList.add("mid"); sfx("note_marimba", 0.7);
      say("짧은바늘은 " + josa(h, "과", "와") + " " + next(h) + " 사이!", first ? "mid3" : "mid"); y.pose("point", "sit");
      return wait(3600);
    }).then(function () {
      if (my !== token) return;
      button("산책 가자!", "primary", function () {
        actions.textContent = ""; say(h + "시 30분, 산책 가자!", "go");
        sfx("fanfare", 0.6); sfx("bark_dough", 0.5); burst(eq, 14, BITS);
        // 로니가 먼저 달려 나가고, 도우가 신나서 깡충깡충 따라 나간다. 산책 말풍선은 터지듯 사라진다.
        c.mark([], ""); y.pose("cheer", "run"); y.root.classList.add("go"); sfx("whoosh", 0.5);
        wait(2600).then(function () { if (my === token) button("눈으로 맞히기 →", "primary", look); });
      });
    });
  }

  /* 2부: 돌리지 않고 바늘만 보고 맞히기 */
  function look() {
    const my = ++token, h = cur().look;
    clear(1); setEq(["?"]); say("지금 몇 시일까?", "look");
    const y = makeYard(h, 30, {}), c = y.clock; stage.appendChild(y.root); y.pose("think", "sit");
    let busy = false;
    shuffle([[h + "시", "hour"], [h + "시 30분", "ok"], [next(h) + "시 30분", "next"]]).forEach(function (o) {
      const btn = button(o[0], "", function () {
        if (busy) return;
        if (o[1] !== "ok") {
          // 틀리면 몇 시(긴바늘 12)부터 긴바늘이 6까지 도는 것을 다시 보여 준다
          btn.disabled = true; busy = true; c.mark([], ""); c.root.classList.add("trail"); c.count = true;
          say("처음부터 다시 볼게!", "hint"); setEq(timeParts(h, false)); c.set(0); y.pose("point", "run");
          wait(1900).then(function () { return my === token ? tween(c, 30, 2600) : null; }).then(function () {
            if (my !== token) return;
            setEq(["?"]); y.pose("think", "sit"); busy = false;
            if (o[1] === "next") { say("아직 " + next(h) + "에 못 갔어!", "notyet"); c.mark([next(h)], "far"); c.root.classList.add("mid"); }
            else { say("긴바늘이 6이면 30분!", "six"); c.mark([6], "pair"); }
          });
          return;
        }
        busy = true; actions.textContent = ""; c.root.classList.add("trail", "mid"); c.mark([h], "pair");
        setEq(timeParts(h, true)); say("짧은바늘이 지나온 숫자!", "right");
        y.pose("cheer", "cheer"); sfx("correct", 0.7); burst(eq, 10, BITS);
        wait(3200).then(function () { if (my === token) button("하나 더 →", "primary", duo); });
      });
    });
  }

  /* 3부: 시계 둘 견주기. 어느 쪽이 '몇 시 30분'일까. 도우와 로니가 옆에서 같이 고민한다. */
  function duo() {
    const my = ++token, h = cur().duo, pick = Math.random() < 0.5 ? 0 : 1, names = ["가", "나"], cards = [], btns = [];
    clear(2); stage.classList.add("w08-duo"); say("어느 쪽이 " + h + "시 30분일까?", "which");
    const pals = el("div", "w08-pals"), dough = img(DOUGH.think, "why-dog w08-pal-d", "도우"), ron = img(RONNIE.sit, "why-dog w08-pal-r", "로니");
    function pose(d, r) {
      dough.src = DOUGH[d]; ron.src = RONNIE[r];
      [dough, ron].forEach(function (x, k) { x.classList.remove("cheer"); void x.offsetWidth; if ((k ? r : d) === "cheer") x.classList.add("cheer"); });
    }
    let done = false;
    function choose(i) {
      if (done || cards[i].card.disabled) return;
      if (i !== pick) {
        // 틀린 쪽: 긴바늘이 12에 있으니 딱 몇 시라는 것을 그 시계가 보여 준다
        btns[i].disabled = true; cards[i].card.disabled = true; cards[i].tag.textContent = h + "시";
        cards[i].c.mark([12], "pair"); cards[i].c.nudge(); sfx("note_marimba", 0.6); say("여긴 긴바늘이 12, 딱 " + h + "시!", "now"); pose("point", "sit");
        return;
      }
      done = true; actions.textContent = "";
      cards.forEach(function (x, k) { x.card.disabled = true; x.tag.textContent = h + "시" + (k === pick ? " 30분" : ""); x.c.mark([k === pick ? 6 : 12], "pair"); });
      cards[pick].c.root.classList.add("trail", "mid"); cards[pick].card.classList.add("yes");
      say("맞아! 긴바늘이 6인 쪽!", "duo"); sfx("correct", 0.7); sfx("bark_roni", 0.45); burst(cards[pick].card, 10, BITS); pose("cheer", "cheer");
      wait(3000).then(function () { if (my === token) button("다 했다 →", "primary", tell); });
    }
    pals.appendChild(dough); pals.appendChild(ron); stage.appendChild(pals);
    names.forEach(function (nm, i) {
      const card = el("button", "w08-card"); card.type = "button"; card.setAttribute("aria-label", nm + " 시계");
      card.appendChild(el("b", "w08-name", nm));
      const c = makeClock(h, i === pick ? 30 : 0); card.appendChild(c.root);
      const tag = el("span", "w08-tag"); card.appendChild(tag);
      card.addEventListener("click", function () { sfx("tap", 0.5); choose(i); });
      stage.appendChild(card); cards.push({ card: card, c: c, tag: tag });
    });
    names.forEach(function (nm, i) { btns.push(button(nm, "", function () { choose(i); })); });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const h = cur().play; ++token;
    clear(3); stage.classList.add("w08-tell"); setEq(timeParts(h, true)); say("왜 " + h + "시 30분일까? 말해 줘!", "tell");
    const y = makeYard(h, 30, { mini: true, count: true }); y.clock.root.classList.add("trail", "mid"); y.clock.mark([h, next(h)], "pair"); y.pose("think", "sit");
    stage.appendChild(y.root);
    stage.appendChild(el("p", "why-note", "어른에게: “긴바늘이 반 바퀴 돌아 6, 짧은바늘은 " + josa(h, "과", "와") + " " + next(h) + " 사이”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
