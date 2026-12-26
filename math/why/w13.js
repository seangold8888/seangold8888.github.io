/* 13주: 삼각형과 사각형. 마당에 말뚝(꼭짓점)을 박고 끈(변)을 팽팽히 걸어 울타리를 만든다.
   모양이 길쭉해지고 기울어도 곧은 변과 꼭짓점의 수가 그대로면 같은 도형이고,
   둥근 호스가 섞이거나 끈이 풀려 열리면 로니가 빠져나간다(삼각형·사각형이 아니다).
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 13, voice: "voice/w13/" });
  const stage = K.stage, actions = K.actions, calm = K.calm, DOG = K.DOG, RON = K.RON;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, clear = K.clear, burst = K.burst;
  const ART = { stake: "art/w13-stake.webp", hose: "art/w13-hose.webp", loose: "art/w13-rope-loose.webp", grass: "art/w13-grass.webp" };
  const D = { sit: DOG.sit, point: DOG.point, think: DOG.think, cheer: DOG.cheer, nose: "art/w13-dough-nose.webp", wow: "art/w13-dough-wow.webp" };
  const R = { sit: RON.sit, run: RON.run, cheer: RON.cheer, push: "art/w13-ronnie-push.webp" };
  // 자세가 바뀌거나 호스·끈이 걸릴 때 비어 보이지 않게 그림을 미리 받아 둔다
  [ART, D, R, { rope: "art/w13-rope.webp" }].forEach(function (o) { Object.keys(o).forEach(function (k) { new Image().src = o[k]; }); });
  const NAME = { 3: "삼각형", 4: "사각형" }, WORD = { 3: "셋", 4: "넷" };
  // 울타리 모양(말뚝 자리, 0~1). 모두 시계 방향
  const SHAPES = {
    up: [[.5, .2], [.84, .82], [.16, .82]], down: [[.16, .26], [.84, .26], [.5, .86]], long: [[.14, .3], [.86, .6], [.3, .86]], lean: [[.3, .2], [.86, .8], [.14, .6]],
    fan: [[.5, .16], [.82, .64], [.18, .64]], cone: [[.2, .34], [.8, .34], [.5, .86]],
    square: [[.18, .34], [.68, .34], [.68, .84], [.18, .84]], tilt: [[.36, .34], [.88, .26], [.64, .8], [.12, .86]], trap: [[.3, .26], [.74, .3], [.86, .84], [.14, .8]], kite: [[.5, .2], [.86, .52], [.44, .88], [.16, .46]],
    bowl: [[.22, .22], [.78, .22], [.78, .62], [.22, .62]]
  };
  // 한 판: 만질 울타리, 눈으로 고를 셋(hose=둥근 호스가 걸린 변, open=끈이 풀린 변), 견줄 둘
  const ROUNDS = [
    { n: 3, play: "up", look: [{ s: "fan", hose: 1 }, { s: "down" }, { s: "lean", open: 2 }], duo: { n: 4, a: { s: "square" }, b: { s: "tilt" }, both: true } },
    { n: 4, play: "square", look: [{ s: "tilt" }, { s: "trap", open: 1 }, { s: "bowl", hose: 2 }], duo: { n: 3, a: { s: "lean" }, b: { s: "fan", hose: 1 }, both: false } },
    { n: 3, play: "down", look: [{ s: "trap" }, { s: "cone", hose: 0 }, { s: "long" }], duo: { n: 4, a: { s: "kite", open: 0 }, b: { s: "trap" }, both: false } },
    { n: 4, play: "trap", look: [{ s: "square", open: 0 }, { s: "kite" }, { s: "up" }], duo: { n: 3, a: { s: "down" }, b: { s: "long" }, both: true } }
  ];
  // 내레이션 줄 길이(초). 소리를 못 내는 기기에서 글을 보여 줄 시간으로만 쓴다(평소에는 소리가 실제로 끝날 때까지 기다린다)
  const LEN = { tap: 2.71, vtx: 2.72, ropes: 3.24, side: 3.44, push: 2.86, firm: 3.77, lean: 4.69, drag: 2.73, keep3: 5.74, keep4: 7.18, look3: 2.36, look4: 2.48, round: 4.73, open: 4.65, count: 2.02, is3: 4.05, is4: 4.04, right3: 2.98, right4: 3.18, duo3: 1.86, duo4: 1.82, go: 1.86, stuck: 3.81, shape: 1.97, both: 3.58, one: 4.26, tell: 3.02 };
  const quick = /[?&]quick\b/.test(location.search); // 검사용: 주소에 ?quick 이 있으면 내레이션이 끝나기를 기다리지 않는다
  let round = 0, scene = 0;
  function cur() { return ROUNDS[round % ROUNDS.length]; }
  function enter(step) { scene++; clear(step); stage.classList.add("w13-st"); K.eq.hidden = step === 1 || step === 2; return scene; } // 눈으로·견주기에는 식이 없으니 그 자리를 울타리에 준다
  /* 내레이션: 줄이 "실제로 끝났을 때"(소리의 ended)까지 기다린다. 소리가 늦게 시작돼도 꼬리가 잘리지 않는다.
     앞 줄이 아직 나오는 중에 부른 줄은 앞 줄이 끝난 뒤에 이어서 나온다(화면 글은 바로 바뀐다). */
  const VO = {};
  let talk = Promise.resolve(), seq = 0, lastName = "", playing = null;
  function audio(name) { return VO[name] || (VO[name] = new Audio("voice/w13/" + name + ".mp3")); }
  function playLine(name) {
    lastName = name;
    return new Promise(function (res) {
      let a, fin = false, timer = 0;
      function done() { if (fin) return; fin = true; clearTimeout(timer); a.removeEventListener("ended", done); a.removeEventListener("error", mute); if (playing === a) playing = null; res(); }
      function mute() { clearTimeout(timer); timer = setTimeout(done, (LEN[name] || 4) * 1000); } // 소리를 못 내도 줄 길이만큼은 글을 보여 준다
      try { a = audio(name); a.currentTime = 0; } catch (e) { return res(); }
      a.addEventListener("ended", done); a.addEventListener("error", mute);
      timer = setTimeout(done, (LEN[name] || 4) * 1000 + 4000); // 끝났다는 알림이 안 와도 수업이 멈추지 않게
      playing = a;
      try { const p = a.play(); if (p && p.catch) p.catch(mute); } catch (e) { mute(); }
    });
  }
  function say(text, name) {
    K.say(text); if (!name) return;
    const my = ++seq;
    if (quick) { if (playing) playing.pause(); playLine(name); return; }
    talk = talk.then(function () { if (my === seq) return playLine(name); });
  }
  function heard(tok) {
    return new Promise(function (res) { (function loop() { const t = talk; t.then(function () { if (tok !== scene) return; if (t !== talk) loop(); else res(); }); })(); });
  }
  // 목소리 파일을 하나씩 차례로 미리 받아 둔다(한꺼번에 받으면 일부가 실패한다)
  function warm() {
    const names = Object.keys(LEN); let i = 0;
    (function next() {
      if (i >= names.length) return; const k = names[i++];
      fetch("voice/w13/" + k + ".mp3").then(function (r) { return r.blob(); }).catch(function () {}).then(next);
    })();
  }
  document.getElementById("whyHear").addEventListener("click", function () { if (lastName && !playing) talk = talk.then(function () { return playLine(lastName); }); });
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  // 방금 부른 줄이 끝나기 2초 앞. 다음 단추를 이때 내놓는다(앞 줄이 다 끝난 뒤에 부를 것)
  function nearEnd(name, tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, quick ? 60 : Math.max(900, LEN[name] * 1000 - 2000)); }); }
  // 아직 차례가 아니거나 이미 누른 것을 눌렀을 때: 살짝 흔들리고 작은 소리
  function nudge(e) { e.classList.remove("nudge"); void e.offsetWidth; e.classList.add("nudge"); sfx("poke", .35); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function pose(i, src, cls) { i.src = src; i.classList.remove("cheer", "run"); if (cls) { void i.offsetWidth; i.classList.add(cls); } }
  function kindOf(o, n) { return o.hose != null ? "hose" : (o.open != null ? "open" : (SHAPES[o.s].length === n ? "ok" : "count")); }

  /* 울타리 하나: 말뚝(꼭짓점) + 끈(변). 자리는 모두 % 라서 크기가 바뀌어도 그대로 맞는다 */
  function fence(spec, opt) {
    opt = opt || {};
    const pts = SHAPES[spec.s], n = pts.length, v = pts.map(function (p) { return { x: p[0], y: p[1] }; });
    const root = el("div", "w13-field"), sides = [], stakes = [];
    root.appendChild(img(ART.grass, "w13-grass"));
    for (let i = 0; i < n; i++) {
      const kind = spec.hose === i ? "h" : (spec.open === i ? "o" : "r");
      const s = el(opt.tap ? "button" : "div", "w13-side " + kind), num = el("span", "w13-num side");
      if (opt.tap) { s.type = "button"; s.setAttribute("aria-label", "끈"); }
      s.appendChild(kind === "h" ? img(ART.hose, "w13-hose") : (kind === "o" ? img(ART.loose, "w13-loose") : el("span", "w13-rope")));
      root.appendChild(s); root.appendChild(num); sides.push({ el: s, num: num, kind: kind });
    }
    for (let i = 0; i < n; i++) {
      const b = el(opt.tap ? "button" : "div", "w13-stake"), num = el("span", "w13-num");
      if (opt.tap) { b.type = "button"; b.setAttribute("aria-label", "말뚝"); }
      b.appendChild(img(ART.stake, "")); b.appendChild(num); root.appendChild(b); stakes.push({ el: b, num: num });
    }
    /* 화면 크기와 상관없는 치수(울타리 너비 = 1). 말뚝 26%, 딱지 글자 크기는 w13.css 의 cqw 와 같은 값이어야 한다.
       모든 치수가 울타리에 비례하므로 어떤 화면에서도 같은 모양이 되고, 밀기·끌기 결과도 똑같다 */
    const BH = (opt.tap ? .072 : .09) * 1.5, OFF = .46 * .26 + .22 * BH, RW = opt.tap ? .24 : .36;
    const ron = img(R.sit, "w13-ron" + (opt.ron ? "" : " away"), "로니"); root.appendChild(ron);
    let ronIn = !!opt.ron;
    function cross(t, i) { const a = t[i], b = t[(i + 1) % n], c = t[(i + 2) % n]; return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x); }
    const sgn = Math.sign(cross(v, 0));
    // 말뚝 번호 딱지와 말뚝 몸통에서 떨어진 여유
    function stakeGap(t, x, y) {
      let s = 9;
      for (let i = 0; i < n; i++) s = Math.min(s, Math.hypot(x - t[i].x, y - t[i].y + OFF) - BH * 1.2, Math.hypot(x - t[i].x, y - clamp(y, t[i].y - OFF, t[i].y + .04)) - BH / 2 - .035);
      return s;
    }
    // 끈 번호 딱지는 끈 바로 바깥쪽에 둔다(안쪽은 로니 자리). 가운데가 말뚝 딱지와 붙으면 끈을 따라 비켜난다
    function sideMark(t, i) {
      const a = t[i], b = t[(i + 1) % n], ex = b.x - a.x, ey = b.y - a.y, L = Math.hypot(ex, ey) || 1;
      let best = null, top = -9;
      for (let k = 0; k <= 16; k++) {
        const f = .5 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * .035, m = { x: clamp(a.x + ex * f + sgn * ey / L * .09, .06, .94), y: clamp(a.y + ey * f - sgn * ex / L * .09, .06, .94) }, g = stakeGap(t, m.x, m.y);
        if (g >= 0) return m;
        if (g > top) { top = g; best = m; }
      }
      return best;
    }
    // 로니 자리: 울타리 안에서 끈·말뚝·말뚝 딱지와 가장 멀리 떨어진 곳과 그 여유(r)
    function pole(t) {
      let x0 = 1, x1 = 0, y0 = 1, y1 = 0; t.forEach(function (p) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
      function score(x, y) {
        let s = 9;
        for (let i = 0; i < n; i++) {
          const a = t[i], b = t[(i + 1) % n], ex = b.x - a.x, ey = b.y - a.y;
          s = Math.min(s, sgn * (ex * (y - a.y) - ey * (x - a.x)) / (Math.hypot(ex, ey) || 1), Math.hypot(x - a.x, y - a.y) - .05, Math.hypot(x - a.x, y - a.y + OFF) - BH / 2 - .012);
        }
        return s;
      }
      let best = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: -9 }, step = Math.max(x1 - x0, y1 - y0) / 16;
      for (let x = x0; x <= x1 + 1e-9; x += step) for (let y = y0; y <= y1 + 1e-9; y += step) { const r = score(x, y); if (r > best.r) best = { x: x, y: y, r: r }; }
      for (let k = 0; k < 4; k++) {
        step /= 2; const c = best;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const x = c.x + dx * step, y = c.y + dy * step, r = score(x, y); if (r > best.r) best = { x: x, y: y, r: r }; }
      }
      return best;
    }
    // 로니는 여유가 좁으면 작아진다(울타리보다 커지지 않게). 그림 한가운데가 pole 자리에 오게 발 자리를 잡는다
    function ronAt(P) { const rs = clamp(P.r / (RW * (opt.tap ? .68 : .64)), .5, 1); ron.style.setProperty("--rs", rs.toFixed(3)); return { x: P.x, y: P.y + RW * .12 * rs, hs: RW / 2 * rs }; }
    /* 모양의 여유(0 이상이면 좋은 모양): 뒤집히거나 납작해지지 않기, 말뚝끼리 붙지 않기, (안에 있을 때) 로니 자리, 끈 딱지 자리.
       "된다/안 된다"가 아니라 수로 재서, 지금보다 나빠지지 않는 움직임은 늘 허락한다. 그래서 어떤 모양에서 시작해도 말뚝이 갇히지 않는다 */
    function slack(t) {
      let s = 9;
      for (let i = 0; i < n; i++) { const c = cross(t, i) * sgn; if (c <= 0) return -9; s = Math.min(s, c - (n === 3 ? .11 : .1)); }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) s = Math.min(s, Math.hypot(t[i].x - t[j].x, t[i].y - t[j].y) - .36);
      if (ronIn) s = Math.min(s, pole(t).r - .125); // 끌기 때는 로니가 밖에 나와 있어서 납작한 모양도 된다
      const m = t.map(function (p, i) { return sideMark(t, i); });
      for (let i = 0; i < n; i++) { s = Math.min(s, stakeGap(t, m[i].x, m[i].y) + .012); for (let j = i + 1; j < n; j++) s = Math.min(s, Math.hypot(m[i].x - m[j].x, m[i].y - m[j].y) - BH * 1.1); }
      return s;
    }
    function center() { let x = 0, y = 0; v.forEach(function (p) { x += p.x; y += p.y; }); return { x: x / n, y: y / n }; }
    function mid(i) { const a = v[i], b = v[(i + 1) % n]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
    function put(e, p) { e.style.left = (p.x * 100).toFixed(2) + "%"; e.style.top = (p.y * 100).toFixed(2) + "%"; }
    function layout() {
      const c = center();
      for (let i = 0; i < n; i++) {
        const a = v[i], b = v[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), deg = ang * 180 / Math.PI, s = sides[i], st = s.el.style, m = mid(i);
        put(s.el, a); put(s.num, sideMark(v, i));
        if (s.kind === "h") {
          const out = Math.sin(ang) * (m.x - c.x) - Math.cos(ang) * (m.y - c.y) >= 0; // 볼록한 쪽이 울타리 바깥을 보게
          st.width = (len * 100).toFixed(2) + "%"; st.transform = "translateY(-100%) rotate(" + deg.toFixed(2) + "deg) scaleY(" + (out ? 1 : -1) + ")";
        } else if (s.kind === "o") { // 풀린 끈: 한쪽 말뚝에만 묶여 바깥으로 늘어진다
          st.width = (len * 78).toFixed(2) + "%"; st.transform = "translateY(-50%) rotate(" + (deg - 30).toFixed(2) + "deg)";
        } else { st.width = (len * 100).toFixed(2) + "%"; st.transform = "translateY(-50%) rotate(" + deg.toFixed(2) + "deg)"; }
      }
      stakes.forEach(function (s, i) { put(s.el, v[i]); s.el.style.zIndex = 5 + Math.round(v[i].y * 10); }); // 아래쪽 말뚝이 앞에 온다
      if (ronIn) put(ron, ronAt(pole(v)));
    }
    layout();
    function light(i, num) { stakes[i].el.classList.add("lit"); stakes[i].num.textContent = num; }
    const F = { root: root, n: n };
    F.ronPose = function (p, cls) { ron.src = R[p]; ron.classList.remove("hop"); if (cls) { void ron.offsetWidth; ron.classList.add(cls); } };
    // 말뚝에 차례로 불이 켜지며 수를 센다
    F.count = function (slow) {
      let p = Promise.resolve();
      stakes.forEach(function (s, i) { p = p.then(function () { light(i, i + 1); sfx("note_marimba", .6); return wait(slow ? 560 : 300); }); });
      return p;
    };
    // 말뚝에만 번호를 켠다(작은 그림에서는 끈 번호가 로니 얼굴을 가린다)
    F.lightAll = function () { root.classList.add("nonum"); stakes.forEach(function (s, i) { light(i, i + 1); }); sides.forEach(function (s) { if (s.kind === "r") s.el.classList.add("lit"); }); };
    // 끈(변)에도 차례로 불이 켜진다. "변이 셋"이라고 말하기 바로 앞에 쓴다
    F.ropes = function () {
      root.classList.add("nonum"); let p = Promise.resolve();
      sides.forEach(function (s) { if (s.kind === "r") p = p.then(function () { s.el.classList.add("lit"); sfx("note_marimba", .6); return wait(260); }); });
      return p;
    };
    F.glow = function () { root.classList.remove("glow"); void root.offsetWidth; root.classList.add("glow"); };
    F.askStakes = function (cb) {
      let k = 0;
      stakes.forEach(function (s, i) {
        s.el.classList.add("ask");
        s.el.addEventListener("click", function () {
          if (root.classList.contains("drag")) return;
          if (k >= n || s.el.classList.contains("lit")) return nudge(s.el);
          s.el.classList.remove("ask"); light(i, ++k); sfx("note_marimba", .7); if (k === n) cb();
        });
      });
    };
    let sideOpen = false; // 끈은 말뚝을 다 센 뒤에 열린다. 그 전에 누르면 흔들리기만 한다
    if (opt.tap) sides.forEach(function (s) { s.el.addEventListener("click", function () { if (!sideOpen || s.el.classList.contains("lit")) nudge(s.el); }); });
    F.askSides = function (cb) {
      let k = 0; sideOpen = true;
      sides.forEach(function (s) {
        s.el.classList.add("ask");
        s.el.addEventListener("click", function () {
          if (k >= n || s.el.classList.contains("lit")) return;
          s.el.classList.remove("ask"); s.el.classList.add("lit"); s.num.textContent = ++k; sfx("rope", .7);
          if (k === n) cb();
        });
      });
    };
    // 처음 모양에서 얼마나 달라졌나(0~1). 통째로 옮긴 것은 치지 않는다
    let first = null;
    F.changed = function () {
      const mean = function (t, k) { return t.reduce(function (a, p) { return a + p[k]; }, 0) / n; }, dx = mean(v, "x") - mean(first, "x"), dy = mean(v, "y") - mean(first, "y");
      return Math.sqrt(v.reduce(function (a, p, i) { return a + Math.pow(p.x - first[i].x - dx, 2) + Math.pow(p.y - first[i].y - dy, 2); }, 0) / n);
    };
    // 말뚝을 끌어 옮긴다. 제대로 옮길 때마다 onMove, 막힌 쪽으로 끌면 onStuck. 처음 모양은 옅게 남아 견줄 수 있다
    F.draggable = function (onMove, onStuck) {
      root.classList.add("drag"); first = v.map(function (p) { return { x: p.x, y: p.y }; });
      sides.forEach(function (s) { const g = s.el.cloneNode(true); g.className = "w13-side r w13-ghost"; g.tabIndex = -1; g.setAttribute("aria-hidden", "true"); root.insertBefore(g, sides[0].el); });
      stakes.forEach(function (s, i) {
        let st = null, tight = false;
        s.el.addEventListener("pointerdown", function (e) {
          if (st) return; st = { x: v[i].x, y: v[i].y }; tight = false;
          try { s.el.setPointerCapture(e.pointerId); } catch (err) {}
          s.el.classList.add("held"); ron.classList.remove("move"); sfx("pop", .4);
        });
        s.el.addEventListener("pointermove", function (e) {
          if (!st) return;
          const f = root.getBoundingClientRect(), p = { x: clamp((e.clientX - f.left) / f.width, .12, .88), y: clamp((e.clientY - f.top) / f.height, .2, .88) }, floor = Math.min(0, slack(v)) - 1e-9;
          function can(q) { const t = v.slice(); t[i] = q; return slack(t) >= floor; }
          // 손가락 쪽으로 갈 수 있는 데까지 따라가고, 막히면 옆으로 미끄러진다
          function go(q) {
            if (can(q)) { v[i] = q; return; }
            const o = v[i]; let lo = 0, hi = 1;
            for (let k = 0; k < 5; k++) { const h = (lo + hi) / 2, w = { x: o.x + (q.x - o.x) * h, y: o.y + (q.y - o.y) * h }; if (can(w)) { lo = h; v[i] = w; } else hi = h; }
          }
          go(p); go({ x: p.x, y: v[i].y }); go({ x: v[i].x, y: p.y }); layout();
          // 더 못 가면 말뚝이 버티며 떨린다
          const stop = Math.hypot(p.x - v[i].x, p.y - v[i].y) > .08; if (stop && !tight) sfx("m_wood", .5);
          tight = stop; s.el.classList.toggle("stuck", stop);
        });
        function end() {
          if (!st) return; const far = Math.hypot(v[i].x - st.x, v[i].y - st.y); st = null;
          s.el.classList.remove("held", "stuck"); sfx("pop2", .5); if (tight && far < .08) onStuck(); else if (far > .02) onMove();
        }
        s.el.addEventListener("pointerup", end); s.el.addEventListener("pointercancel", end);
      });
    };
    // 로니가 위에서 울타리 안으로 폴짝 들어온다
    F.dropIn = function () {
      const c = ronAt(pole(v)); ron.src = R.sit; ron.style.setProperty("--sx", 1); ron.classList.remove("move"); put(ron, { x: c.x, y: -.1 }); ron.classList.remove("away");
      void ron.offsetWidth; ron.classList.add("move"); put(ron, c); ronIn = true; sfx("jump", .4); return wait(520);
    };
    function pushSide(dir) { // 미는 쪽에 있는 끈
      const c = center(); let best = 0, top = -9;
      for (let i = 0; i < n; i++) { const m = mid(i), d = (m.x - c.x) * dir - Math.abs(m.y - c.y) * .3; if (sides[i].kind === "r" && d > top) { top = d; best = i; } }
      return best;
    }
    function lunge(dir) {
      // 끈에 코가 닿을 만큼만 다가간다
      const P = pole(v), c = ronAt(P), m = mid(pushSide(dir)), d = Math.hypot(m.x - P.x, m.y - P.y) || 1, k = clamp(1 - c.hs * .8 / d, 0, .7);
      ron.src = R.push; ron.style.setProperty("--sx", dir); ron.classList.add("move"); put(ron, { x: c.x + (m.x - P.x) * k, y: c.y + (m.y - P.y) * k }); return wait(420);
    }
    function settle() { ron.src = R.sit; ron.style.setProperty("--sx", 1); ron.classList.add("move"); put(ron, ronAt(pole(v))); return wait(320); }
    // 로니가 밀어도 꿈쩍하지 않는다(살짝 떨기만 한다)
    F.bump = function () {
      return lunge(1).then(function () { root.classList.remove("firm"); void root.offsetWidth; root.classList.add("firm"); sfx("thud", .6); return wait(700); }).then(settle);
    };
    // 로니가 밀면 옆으로 기운다(바닥 쪽 두 말뚝은 그대로, 위쪽 두 말뚝이 넘어간다). 늘 기운다: 여유가 모자라면 그나마 가장 나은 쪽으로
    function leaned() {
      const idx = v.map(function (p, i) { return i; }).sort(function (a, b) { return v[b].y - v[a].y; }), b0 = idx[0], b1 = idx[1];
      const adj = (b0 + 1) % n === b1 || (b1 + 1) % n === b0, list = [20, -20, 16, -16]; let best = null, top = -99;
      for (let k = 0; k < list.length; k++) {
        const th = list[k] * Math.PI / 180, t = v.map(function (p) { return { x: p.x, y: p.y }; });
        for (let i = 0; i < n; i++) {
          if (i === b0 || i === b1) continue;
          if (adj) {
            const nb = ((i + 1) % n === b0 || (i + 1) % n === b1) ? (i + 1) % n : (i + n - 1) % n, dx = v[i].x - v[nb].x, dy = v[i].y - v[nb].y;
            t[i] = { x: v[nb].x + dx * Math.cos(th) - dy * Math.sin(th), y: v[nb].y + dx * Math.sin(th) + dy * Math.cos(th) };
          } else t[i].x += Math.tan(th) * (v[b0].y - v[i].y);
        }
        const g = Math.min.apply(null, [slack(t)].concat(t.map(function (p) { return Math.min(p.x - .09, .91 - p.x, p.y - .17, .92 - p.y); }))), L = { t: t, dir: list[k] > 0 ? 1 : -1 };
        if (g >= 0) return L;
        if (g > top) { top = g; best = L; }
      }
      return best;
    }
    function morph(t, ms) {
      if (calm) { t.forEach(function (p, i) { v[i] = p; }); layout(); return Promise.resolve(); }
      const from = v.map(function (p) { return { x: p.x, y: p.y }; }), t0 = Date.now();
      return new Promise(function (res) {
        (function step() {
          const k = Math.min(1, (Date.now() - t0) / ms), e = 1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI) * .12; // 살짝 넘쳤다 돌아온다
          v.forEach(function (p, i) { p.x = from[i].x + (t[i].x - from[i].x) * e; p.y = from[i].y + (t[i].y - from[i].y) * e; });
          ronIn = false; layout(); if (k < 1) setTimeout(step, 16); else res();
        })();
      });
    }
    F.lean = function () {
      const L = leaned();
      return lunge(L.dir).then(function () { sfx("whoosh", .6); sfx("rope", .5); return morph(L.t, 650); }).then(function () { ronIn = true; return settle(); });
    };
    // 둥근 호스는 팽팽하지 않아서 로니가 기대면 더 둥글게 불룩 늘어나고, 로니가 그 위로 폴짝 넘어간다(호스는 끊기지 않고 도로 출렁인다).
    // 풀린 끈 쪽은 열려 있어서 그냥 지나간다
    F.escape = function () {
      let i = -1; sides.forEach(function (s, k) { if (s.kind !== "r") i = k; });
      const c = center(), m = mid(i), out = { x: clamp(m.x + (m.x - c.x) * 1.6, .1, .9), y: clamp(m.y + (m.y - c.y) * 1.6, .16, .96) }, s = sides[i];
      ron.src = R.run; ron.style.setProperty("--sx", out.x < c.x ? -1 : 1); ron.classList.add("move"); ronIn = false; sfx("dash", .5);
      const soft = s.kind === "h", dx = m.x - c.x, dy = m.y - c.y, d = Math.hypot(dx, dy) || 1;
      if (soft) { put(ron, { x: m.x + dx / d * .1, y: m.y + dy / d * .1 }); s.el.classList.add("bulge"); } else put(ron, m);
      return wait(soft ? 650 : 430).then(function () {
        if (soft) { s.el.classList.remove("bulge"); s.el.classList.add("boing"); ron.classList.add("leap"); sfx("jump", .4); }
        put(ron, out); return wait(480);
      }).then(function () { ron.classList.remove("leap"); sfx("bark_roni", .5); root.classList.add("out"); return wait(700); }).then(function () { ron.classList.add("away"); });
    };
    F.ronAway = function () { ron.classList.add("away"); ronIn = false; };
    return F;
  }

  function dogsRow(dPose, withRon) {
    const row = el("div", "w13-dogs"), d = img(D[dPose], "why-dog", "도우"); row.appendChild(d);
    let r = null; if (withRon) { r = img(R.sit, "why-dog small", "로니"); row.appendChild(r); }
    return { row: row, d: d, r: r };
  }
  function countEq(n, both) { const p = [["꼭짓점", "w13-k"], [String(n), "ten"]]; if (both) p.push(["변", "w13-k"], [String(n), "moved"]); setEq(p); }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    scene++; clear(-1); stage.classList.add("w13-st"); K.msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title w13-title", "왜 그럴까?");
    title.appendChild(el("b", "", "삼각형과 사각형")); box.appendChild(title);
    const dogs = el("div", "dogs w13-cover"), F = fence({ s: "up" }, { ron: true }); F.ronPose("run");
    dogs.appendChild(img(D.point, "why-dog", "도우")); dogs.appendChild(F.root); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", .6); warm(); play(); });
  }

  const ENOUGH = .11; // 이만큼 달라져야 "모양이 바뀌었다"고 한다(말뚝 하나를 울타리 너비의 1/4쯤 옮긴 만큼)
  /* 1부: 말뚝과 끈을 콕콕 세고, 로니가 밀어 보고, 말뚝을 끌어 모양을 바꾼다 */
  function play() {
    const r = cur(), n = r.n, me = enter(0);
    say("뾰족한 곳을 콕콕!", "tap");
    const wrap = el("div", "w13-play"), pals = el("div", "w13-pals"), dough = img(D.point, "why-dog", "도우"), pup = img(R.sit, "why-dog small gone", "로니"), F = fence({ s: r.play }, { tap: true, ron: true });
    pals.appendChild(pup); pals.appendChild(dough); wrap.appendChild(pals); wrap.appendChild(F.root); stage.appendChild(wrap);
    let roped = false, pushed = false, named, sided; // named·sided: 꼭짓점 줄, 변 줄이 다 나온 때(빨리 눌러도 이 두 줄은 빠지지 않는다)
    F.askStakes(function () {
      countEq(n, false);
      // 목소리가 나오는 동안에도 끈을 바로 누를 수 있다(0.6초는 말뚝을 누르던 손이 딸려 누르지 않게 비운다)
      after(600, me).then(function () { F.askSides(allRoped); });
      named = heard(me).then(function () { say("뾰족한 곳은 꼭짓점!", "vtx"); pose(dough, D.nose); return heard(me); });
      named.then(function () { if (!roped) say("곧은 끈도 콕콕!", "ropes"); });
    });
    function allRoped() {
      roped = true; countEq(n, true);
      after(500, me).then(function () { button("밀어 봐!", "primary", push); });
      sided = named.then(function () { return heard(me); }).then(function () { say("곧은 끈이 변!", "side"); return heard(me); });
      sided.then(function () { if (!pushed) { say("로니가 밀면?", "push"); pose(dough, D.think); } });
    }
    function push() {
      if (pushed) return; pushed = true; actions.textContent = "";
      (n === 3 ? F.bump() : F.lean()).then(function () { return sided; }).then(function () { return heard(me); }).then(function () {
        say(n === 3 ? "삼각형은 끄떡없어!" : "찌그러져도 사각형!", n === 3 ? "firm" : "lean"); pose(dough, D.wow); sfx("bark_roni", .5); F.ronPose("cheer", "hop");
        return after(1600, me);
      }).then(function () {
        // 로니는 밖으로 나와 구경한다(말뚝을 어디로 옮겨도 끼이지 않게)
        F.ronAway(); pup.classList.remove("gone"); pose(pup, R.run, "run"); sfx("jump", .4); pose(dough, D.point);
        heard(me).then(function () { if (!done) say("말뚝을 끌어 봐!", "drag"); }); // 말뚝은 지금부터 끌 수 있고, 말은 앞 줄이 끝나면 나온다
        let moved = 0, done = false, told = 0;
        function need() { return moved >= 4 ? ENOUGH * .4 : ENOUGH; } // 네 번째부터는 조금만 달라져도 넘어간다
        F.draggable(function () {
          if (done) return; moved++;
          if (moved < 2 || F.changed() < need()) { if (moved % 5 === 0) say("더 많이 바꿔 봐!", "shape"); return; }
          done = true;
          // 깨닫는 순간: 반 박자 멈췄다가 불이 한꺼번에 번쩍
          heard(me).then(function () { return after(500, me); }).then(function () {
            if (F.changed() < need()) { done = false; return; } // 그 사이에 처음 모양으로 되돌려 놓았다
            F.glow(); sfx("unlock", .8); sfx("sparkle", .6); burst(F.root, 12); pose(dough, D.cheer, "cheer"); pose(pup, R.cheer, "cheer");
            say("그대로 " + NAME[n] + "이야!", "keep" + n);
            nearEnd("keep" + n, me).then(function () { button("눈으로 맞히기 →", "primary", look); });
          });
        }, function () { if (!done && told++ % 2 === 0) say("다른 쪽으로 끌어 봐!", "stuck"); });
      });
    }
  }

  /* 2부: 울타리 셋 가운데 삼각형(사각형)을 눈으로 고른다. 고르면 로니가 들어가 본다 */
  function look() {
    const r = cur(), n = r.n, me = enter(1), ask = NAME[n] + " 울타리는?";
    say(ask, "look" + n);
    const row = el("div", "w13-row"), dogs = dogsRow("think", true), cards = [];
    stage.classList.add("w13-look"); stage.appendChild(row); stage.appendChild(dogs.row);
    let busy = false;
    function front(card) { cards.forEach(function (x) { x.btn.style.zIndex = x.btn === card ? 5 : ""; }); } // 빠져나가는 로니 얼굴이 옆 카드에 잘리지 않게
    function home(on) { dogs.r.classList.toggle("gone", !on); }
    // 로니가 들어갔다가 빠져나오는 것을 보여 준다
    function slip(c) {
      home(false); front(c.btn);
      return c.F.dropIn().then(function () { return after(250, me); }).then(function () { return c.F.escape(); }).then(function () {
        if (me !== scene) return new Promise(function () {});
        c.btn.classList.add("out"); c.btn.disabled = true; c.seen = true; home(true); pose(dogs.r, R.run, "run"); pose(dogs.d, D.wow);
        say(c.kind === "hose" ? "둥근 선은 변이 아니야!" : "끈이 풀려 열렸어!", c.kind === "hose" ? "round" : "open");
        return rest(400, me);
      });
    }
    r.look.forEach(function (o, i) {
      const btn = el("button", "w13-card"), F = fence(o), c = { btn: btn, F: F, kind: kindOf(o, n), seen: false };
      btn.type = "button"; btn.setAttribute("aria-label", "울타리 " + (i + 1)); btn.appendChild(F.root); row.appendChild(btn); cards.push(c);
      btn.addEventListener("click", function () {
        if (busy || c.seen) return nudge(F.root); busy = true; sfx("tap", .5); btn.classList.add("pick");
        // 고르자마자 움직인다. 앞 줄이 남아 있으면 결과 줄은 그 뒤에 이어서 나온다
        Promise.resolve().then(function () {
          if (c.kind === "ok") {
            home(false);
            return F.dropIn().then(function () { return F.bump(); }).then(function () { return F.count(); }).then(function () { return F.ropes(); }).then(function () { return rest(400, me); }).then(function () {
              c.seen = true; btn.classList.add("win"); F.glow(); F.ronPose("cheer", "hop"); pose(dogs.d, D.cheer, "cheer"); sfx("correct", .7); burst(btn, 10);
              say("맞아! 변이 " + WORD[n] + ", " + NAME[n] + "!", "right" + n);
              return nearEnd("right" + n, me);
            }).then(function () {
              // 단추는 정답 줄이 끝나기 조금 앞에 나온다. 아직 안 본 울타리는 로니가 들어가 빠져나오는 것을 이어서 보여 준다(보다가 넘어가도 된다)
              button("하나 더 →", "primary", duo);
              let p = heard(me);
              cards.forEach(function (x) { if (!x.seen && x.kind !== "count") p = p.then(function () { F.ronAway(); return slip(x); }); });
              return p;
            }).then(function () { cards.forEach(function (x) { x.btn.disabled = true; }); pose(dogs.r, R.cheer, "cheer"); });
          }
          let p;
          if (c.kind === "count") { // 말뚝 수가 다른 울타리: 도우가 하나씩 짚으며 센다
            home(false); pose(dogs.d, D.nose); say("말뚝을 세어 보자!", "count"); // 코 대는 자세는 옆으로 길어 로니가 도우 얼굴을 덮는다
            p = F.count(true).then(function () { return heard(me); }).then(function () {
              c.seen = true; btn.classList.add("out"); btn.disabled = true;
              say(WORD[F.n] + "이네! " + NAME[F.n] + "이야", "is" + F.n); return rest(300, me);
            });
          } else p = slip(c);
          return p.then(function () { busy = false; btn.classList.remove("pick"); home(true); pose(dogs.d, D.think); pose(dogs.r, R.sit); say(ask, "look" + n); });
        });
      });
    });
  }

  /* 3부: 생김새가 다른 두 울타리. 둘 다 삼각형(사각형)일까, 한쪽만일까 */
  function duo() {
    const d = cur().duo, n = d.n, me = enter(2), ask = "둘 다 " + NAME[n] + "일까?";
    say(ask, "duo" + n);
    const row = el("div", "w13-row two"), dogs = dogsRow("think", true), A = fence(d.a), B = fence(d.b);
    [A, B].forEach(function (F) { const c = el("div", "w13-card"); c.appendChild(F.root); row.appendChild(c); F.card = c; c.addEventListener("pointerdown", function () { nudge(F.root); }); });
    stage.classList.add("w13-duo"); stage.appendChild(row); stage.appendChild(dogs.row);
    let busy = false, shown = false;
    function reveal() {
      dogs.r.classList.add("gone"); pose(dogs.d, D.nose);
      if (d.both) {
        return Promise.all([A.count(), B.count()]).then(function () { return A.dropIn(); }).then(function () { return n === 4 ? A.lean() : A.bump(); }).then(function () { A.ronPose("cheer", "hop"); return after(500, me); });
      }
      const bad = kindOf(d.a, n) === "ok" ? B : A, good = bad === A ? B : A;
      return good.count().then(function () { bad.card.style.zIndex = 5; return bad.dropIn(); }).then(function () { return after(250, me); }).then(function () { return bad.escape(); }).then(function () {
        bad.card.classList.add("out"); good.card.classList.add("win"); dogs.r.classList.remove("gone"); pose(dogs.r, R.run, "run"); return after(500, me);
      });
    }
    [["둘 다", true], ["한쪽만", false]].forEach(function (c) {
      const b = button(c[0], "", function () {
        if (busy) return; busy = true;
        (shown ? heard(me) : Promise.resolve()).then(function () {
          if (shown) return;
          shown = true; say("로니가 들어가 본대!", "go"); return reveal().then(function () { return heard(me); });
        }).then(function () {
          if (c[1] !== d.both) { // 틀림: 화면이 보여 준 뒤 같은 물음을 다시
            b.disabled = true; pose(dogs.d, D.think); say(ask, "duo" + n); busy = false; return;
          }
          actions.textContent = ""; pose(dogs.d, D.cheer, "cheer"); if (d.both) { A.glow(); B.glow(); } sfx("fanfare", .6); burst(row, 12);
          say(d.both ? "달라도 둘 다 맞아!" : "한쪽만 맞아!", d.both ? "both" : "one");
          return nearEnd(d.both ? "both" : "one", me).then(function () { button("다 했다 →", "primary", tell); });
        });
      });
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = cur(), n = r.n;
    scene++; clear(3); K.eq.hidden = false; stage.classList.add("w13-st"); countEq(n, true); say("왜 그럴까? 말해 줘!", "tell");
    const box = el("div", "why-intro"), dogs = el("div", "dogs w13-cover"), F = fence({ s: r.play }, { ron: true }); F.lightAll(); F.ronPose("cheer");
    dogs.appendChild(img(D.wow, "why-dog", "도우")); dogs.appendChild(F.root); box.appendChild(dogs);
    box.appendChild(el("p", "why-note", "어른에게: “곧은 변이 " + n + "개, 꼭짓점이 " + n + "개라서 " + NAME[n] + "”이라고 말하면 성공이에요."));
    stage.appendChild(box);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; const born = Date.now();
    home.addEventListener("click", function (e) { if (!calm && Date.now() - born < 600) e.preventDefault(); }); // 앞 단추를 두 번 톡톡 눌러도 지도로 나가지 않게
    home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
