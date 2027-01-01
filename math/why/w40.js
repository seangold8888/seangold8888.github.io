/* 40주: 1시간은 60분. 긴바늘을 돌리면 10분마다 하트 과자가 쟁반에 하나씩 쌓이고, 여섯 개(60분)가 차면 한 바퀴를 돌아 상자 하나(1시간)로 뭉친다.
   더 가면 상자 하나와 남은 과자 = 1시간 몇 분. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w40\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 40, voice: "voice/w40/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w20-dough-lie.webp", think: "art/w20-dough-liethink.webp", wow: "art/w20-dough-liewow.webp", cheer: "art/w16-dough-cheer.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", run: "art/w11-ronnie-jump.webp", count: "art/w23-ronnie-count.webp?v=2", peek: "art/w18-ronnie-peek.webp", cheer: "art/w15-ronnie-wow.webp" };
  const HEART = "art/w20-heart.webp", BOX = "art/w05-box.webp", OPEN = "art/w15-box-open.webp", PAW = "art/w02-paw.webp", BELL = "art/w08-bell.webp", TEN = "art/w09-tenbox-open.webp";
  // 한 판: start시부터 play분. look·duo 의 boxed = 처음에 상자로 보이나(시간으로 말한 수), 낱개로 흩어져 있나(분으로 말한 수). right: 0 산책, 1 놀이, 2 같아
  const ROUNDS = [
    { start: 2, play: 70, look: { m: 65, boxed: true, opts: ["105분", "65분", "15분"] }, duo: { a: [75, true], b: [70, false], right: 0 } },
    { start: 4, play: 90, look: { m: 100, boxed: false, opts: ["1시간", "1시간 10분", "1시간 40분"] }, duo: { a: [80, true], b: [90, false], right: 1 } },
    { start: 1, play: 80, look: { m: 75, boxed: true, opts: ["75분", "115분", "16분"] }, duo: { a: [100, false], b: [60, true], right: 0 } },
    { start: 5, play: 120, look: { m: 130, boxed: true, opts: ["210분", "70분", "130분"] }, duo: { a: [110, false], b: [110, true], right: 2 } }
  ];
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), [HEART, BOX, OPEN, PAW, BELL, TEN, "art/w16-pan.webp", "art/w08-clock.webp", "art/w08-hand-long.webp", "art/w08-hand-short.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function mins(m) { return m + "분"; }
  function hours(m) { return Math.floor(m / 60) + "시간" + (m % 60 ? " " + m % 60 + "분" : ""); }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w40-eq"; stage.classList.add("w40-stage", "w40-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  let talkEnd = 0;   // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  function say(text, name) { K.say(text, name); talkEnd = Date.now() + 7500; }
  function talking() { return !!(line && !line.paused && !line.ended && !line.error); }
  function heard(tok) {
    return new Promise(function (res) {
      (function look() {
        if (tok !== scene) return;
        if (talking() && Date.now() < talkEnd + (line.currentTime > 0 ? 8000 : 0)) { setTimeout(look, 60); return; }
        setTimeout(function () { if (tok !== scene) return; if (talking() && line.currentTime > 0 && Date.now() < talkEnd + 8000) look(); else res(); }, 200);
      })();
    });
  }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  // 보여 준 것을 볼 시간: 움직임 줄임 화면에서도 정말로 기다린다
  function hold(ms, tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, calm ? ms / 2 : ms); }).then(function () { return heard(tok); }); }
  function chips(a, b, big) { eq.textContent = ""; eq.appendChild(el("span", "w40-chip l", a)); if (b) { eq.appendChild(el("span", "w40-is", "=")); eq.appendChild(el("span", "w40-chip r" + (big ? " big" : ""), b)); } }
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }
  function put(n, x, y, w, h) { const s = n.style; s.left = px(x); s.top = px(y); s.width = px(w); s.height = px(h == null ? w : h); }

  // 내용물은 떠 있어서(absolute) 무대 크기를 바꾸지 않는다. 몇 px 차이로는 다시 맞추지 않는다
  let last = [0, 0];
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  // 화면 나누기: flat = 가로로 눕힌 휴대폰(글은 왼쪽 위, 단추는 오른쪽 아래), wide = 가로가 더 긴 화면
  function area() {
    const W = stage.clientWidth, H = stage.clientHeight; last = [W, H];
    const flat = window.innerHeight <= 480 && window.innerWidth >= 640; return { W: W, H: H, flat: flat, wide: !flat && W >= 640 && W > H * 1.1 };
  }

  /* 과자와 상자. 크기 단위 --u = 과자 한 칸. 칸(cell)은 과자 여섯이 앉는 쟁반이고, 다 차면 그 자리에서 상자가 된다 */
  const STEP = 3.45, CW = 3.2, PH = 2.92;   // 칸 사이 거리, 칸 너비, 딱지까지 넣은 높이
  function slot(i) { const c = Math.floor(i / 6), k = i % 6; return [c * STEP + .6 + k % 3, .6 + Math.floor(k / 3)]; }
  function makePack(m, boxed) {
    const root = el("div", "w40-pack"), nb = Math.floor(m / 60), rem = m % 60, five = rem % 10 ? 1 : 0, nt = Math.floor(m / 10), left = (rem - five * 5) / 10 + five;
    const P = { root: root, cells: [], ck: [], m: m, state: boxed ? "box" : "loose" };
    P.w = nb ? nb * STEP + (left ? Math.ceil(left / 2) : -.25) : CW;
    const ltag = el("b", "w40-tag off"); root.appendChild(ltag);
    P.at = function (c, x, y) { c.style.setProperty("--x", x.toFixed(3)); c.style.setProperty("--y", y.toFixed(3)); };
    P.cookie = function (v, x, y) { const c = el("div", "w40-ck" + (v === 5 ? " five" : "")); c.appendChild(img(HEART, "", "과자")); c.appendChild(el("b", "", v + "분")); P.at(c, x, y); root.appendChild(c); return c; };
    P.cell = function (i, mode) {
      const n = el("div", "w40-cell " + mode); n.style.setProperty("--i", i); n.appendChild(el("div", "w40-pan"));
      for (let k = 0; k < 6; k++) { const g = img(HEART, "w40-ghost"); g.style.setProperty("--x", .6 + k % 3); g.style.setProperty("--y", .6 + Math.floor(k / 3)); n.appendChild(g); }
      const b = img(OPEN, "w40-box open", ""), s = img(BOX, "w40-box shut", "1시간 상자"); n.appendChild(b); n.appendChild(s);
      n.tag = el("b", "w40-tag", "1시간"); n.appendChild(n.tag); n.mode = function (x) { n.className = "w40-cell " + x; }; n.label = function (t) { n.tag.textContent = t; n.tag.classList.toggle("off", !t); again(n.tag, "w40-in"); };
      root.appendChild(n); P.cells[i] = n; return n;
    };
    P.size = function (u, x, y) { P.u = u; root.style.setProperty("--u", px(u)); put(root, x, y, P.w * u, PH * u); };
    // 남은 과자 자리(상자 오른쪽, 위아래 둘씩)
    function leftAt(j) { const one = left === 1; return [nb * STEP + .5 + Math.floor(j / 2), one ? 1.1 : .6 + j % 2]; }
    // 흩어진 자리: 두 줄로 나란히
    // 자리가 남으면(room) 두 줄·세 줄 가운데 과자가 더 커지는 쪽으로 키운다. k = 과자 한 칸의 배수, 돌려주는 값 = 쓴 높이
    const all = nt + five; let k = 1, cols = Math.ceil(all / 2), top = .1;
    function looseAt(i) { return [(P.w - cols * k) / 2 + k * (.5 + i % cols), top + k * (.5 + Math.floor(i / cols))]; }
    function big(on) { root.style.setProperty("--k", on ? k.toFixed(3) : 1); }
    P.room = function (u, w, h, two) {
      if (boxed) return 0; k = 0; (two ? [2] : [2, 3]).forEach(function (rows) { const c = Math.ceil(all / rows), t = Math.min(w / c / u, h / rows / u, 1.3); if (t > k * 1.08) { k = t; cols = c; } }); return Math.ceil(all / cols) * k * u;
    };
    P.settle = function () { if (boxed) return; top = (PH - Math.ceil(all / cols) * k) / 2; if (P.state === "loose") { big(true); P.ck.forEach(function (c, i) { const p = looseAt(i); P.at(c, p[0], p[1]); }); } };
    P.leftName = function (on) { if (!left || !nb) return; ltag.textContent = rem + "분"; ltag.style.setProperty("--x", Math.min(nb * STEP + Math.ceil(left / 2) / 2, P.w - ltag.offsetWidth / 2 / P.u).toFixed(3)); ltag.classList.toggle("off", !on); if (on) again(ltag, "w40-in"); };
    const extras = [];
    P.extras = extras;
    // 과자 여섯이 상자로 뭉친다 / 상자가 열려 여섯이 나온다
    P.shut = async function (i, six, tok) {
      const c = P.cells[i]; c.mode("closing"); sfx("m_paper", 0.5); await after(260, tok); six.forEach(function (k, j) { k.style.transitionDelay = calm ? "" : j * 45 + "ms"; k.classList.add("in"); P.at(k, i * STEP + 1.5, .95); }); await after(640, tok);
      c.mode("box"); again(c.lastChild.previousSibling, "w40-land"); six.forEach(function (k) { k.remove(); }); c.label("1시간"); sfx("unlock", 0.7);
    };
    P.unbox = async function (i, tok, n) {
      const c = P.cells[i], six = []; c.mode("closing"); c.label(""); sfx("m_paper", 0.6); for (let k = 0; k < (n || 6); k++) { const q = P.cookie(10, i * STEP + 1.5, .95); q.classList.add("in"); six.push(q); } await after(300, tok);
      six.forEach(function (q, k) { const s = slot(i * 6 + k); void q.offsetWidth; q.classList.remove("in"); P.at(q, s[0], s[1]); }); sfx("pop2", 0.6); await after(380, tok); c.mode("tray"); return six;
    };
    P.hop = async function (list, tok, gap) { for (let i = 0; i < list.length; i++) { again(list[i], "w40-hop"); sfx("note_marimba", 0.55); await after(gap, tok); } };
    if (m) {
      if (boxed) { for (let i = 0; i < nb; i++) P.cell(i, "box"); for (let j = 0; j < left; j++) { const p = leftAt(j); extras.push(P.cookie(five && j === left - 1 ? 5 : 10, p[0], p[1])); } }
      else for (let i = 0; i < all; i++) { const p = looseAt(i); P.ck.push(P.cookie(five && i === all - 1 ? 5 : 10, p[0], p[1])); }
    }
    // 상자로 말한 것 → 열어 보기, 다시 닫기
    let out = [];
    P.open = async function (tok) { out = []; for (let i = 0; i < nb; i++) { out.push(await P.unbox(i, tok)); await P.hop(out[i], tok, 130); } P.cells.forEach(function (c) { c.label("60분"); }); P.leftName(true); P.state = "open"; };
    P.close = async function (tok) { P.leftName(false); for (let i = 0; i < nb; i++) await P.shut(i, out[i], tok); P.state = "box"; };
    // 낱개로 말한 것 → 여섯씩 상자에 담기, 다시 풀기
    P.gather = async function (tok) {
      for (let i = 0; i < nb; i++) { P.cell(i, "tray").tag.classList.add("off"); }
      big(false); P.ck.forEach(function (c, i) { const p = i < nb * 6 ? slot(i) : leftAt(i - nb * 6); P.at(c, p[0], p[1]); }); sfx("whoosh", 0.45); await after(650, tok);
      for (let i = 0; i < nb; i++) { const six = P.ck.slice(i * 6, i * 6 + 6); await P.hop(six, tok, 130); await P.shut(i, six, tok); await after(300, tok); }
      extras.length = 0; P.ck.slice(nb * 6).forEach(function (c) { extras.push(c); }); P.leftName(true); P.state = "box";
    };
    P.scatter = async function (tok) {
      P.leftName(false); const back = []; for (let i = 0; i < nb; i++) back.push.apply(back, await P.unbox(i, tok)); P.ck = back.concat(extras);
      P.cells.forEach(function (c) { c.mode("gone"); }); big(true); P.ck.forEach(function (c, i) { const p = looseAt(i); P.at(c, p[0], p[1]); }); await after(550, tok); P.cells.forEach(function (c) { c.remove(); }); P.cells = []; P.state = "loose";
    };
    return P;
  }

  /* 큰 시계. 긴바늘 = 분×6도, 짧은바늘 = 시×30도 + 분×0.5도. 바늘 중심 값은 8주 그림과 같다 */
  function makeClock(start) {
    const root = el("div", "w40-clock"), nums = []; root.setAttribute("role", "img"); root.appendChild(img("art/w08-clock.webp", "w40-face")); root.appendChild(el("div", "w40-sweep"));
    for (let n = 1; n <= 12; n++) { const s = el("span", "w40-num", String(n)), a = n * Math.PI / 6; s.style.left = 50 + 32.5 * Math.sin(a) + "%"; s.style.top = 50 - 32.5 * Math.cos(a) + "%"; nums[n] = s; root.appendChild(s); }
    function arm(cls, src) { const a = el("div", "w40-arm " + cls); if (src) a.appendChild(img(src, "w40-hand")); root.appendChild(a); return a; }
    const L = arm("long", "art/w08-hand-long.webp"), S = arm("short", "art/w08-hand-short.webp"), H = arm("hint"); H.appendChild(img(PAW, "w40-paw", ""));
    const bell = img(BELL, "w40-bell", "종"); root.appendChild(bell);
    const C = { root: root, bell: bell, T: 0 };
    C.set = function (T) {
      C.T = T; L.style.transform = "rotate(" + (T * 6).toFixed(2) + "deg)"; H.style.transform = "rotate(" + (T * 6).toFixed(2) + "deg)"; S.style.transform = "rotate(" + (start * 30 + T * .5).toFixed(2) + "deg)";
      root.classList.toggle("lap2", T > 60); const lap = T ? (T - .001) % 60 + .001 : 0; root.style.setProperty("--sweep", (lap * 6).toFixed(1) + "deg"); root.setAttribute("aria-label", "시계, " + Math.floor(T) + "분 지났어요");
    };
    C.mark = function (n, cls) { nums.forEach(function (s, i) { s.className = "w40-num" + (i === n ? " " + cls : ""); }); };
    C.hint = function (on) { root.classList.toggle("live", on); };
    C.tip = function () { const r = root.getBoundingClientRect(), a = C.T * Math.PI / 30; return [r.left + r.width * (.5 + .3 * Math.sin(a)), r.top + r.height * (.5 - .3 * Math.cos(a))]; };
    C.nudge = function () { again(root, "w40-nudge"); sfx("poke", 0.4); };
    C.ring = function () { again(bell, "w40-ring"); sfx("bell", 0.8); };
    C.set(0); return C;
  }

  function dogs(root) {
    const d = img(DOUGH.sit, "why-dog w40-dough", "도우"), r = img(RON.sit, "why-dog small w40-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r); let range = 0, was = 0;
    function pose(n, set, name) { if (n.dataset.pose === name) return; n.dataset.pose = name; n.src = set[name]; n.classList.toggle("cheer", name === "cheer"); n.classList.toggle("run", name === "run"); }
    return {
      dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); if (n !== "run") r.classList.remove("back"); },
      hide: function (on) { d.classList.toggle("gone", on); r.classList.toggle("gone", on); }, rect: null,
      // x, 폭, 바닥, 높이 안에 누운 도우와 그 옆에서 노는 로니
      put: function (x, w, y, h, most) { const D = Math.min(h / .784, w / 1.5, most || 340), full = Math.min(w, D * 2.05), q = D * .37, x0 = x + (w - full) / 2; put(d, x0, y - D * .784, D, D * .784); put(r, x0 + full - q, y - q, q); range = full - D - q; this.rect = [x, y - D * .784, w, D * .784]; r.style.setProperty("--run", px(-range)); },
      // 도우는 왼쪽 끝, 로니는 오른쪽 끝. 가운데(돌려주는 [x, 폭])는 상자와 과자 자리
      sides: function (W, H, D) { const q = D * .37; put(d, 6, H - 4 - D * .784, D, D * .784); put(r, W - q - 14, H - 4 - q, q); return [D + 14, W - D - q - 36]; },
      // 긴바늘이 가는 동안 로니는 이리저리 뛰어논다
      play: function (T) { const k = T % 40 / 20, p = k < 1 ? k : 2 - k; r.style.translate = px(-range * (1 - p)) + " 0"; r.classList.toggle("back", (k >= 1) !== (T < was)); was = T; }
    };
  }

  /* 시계 + 과자 쟁반 + 강아지(만지기·시작·말하기 화면) */
  function makeRoom(P, units, foot) {
    const root = el("div", "w40-room"), C = makeClock(R().start), O = { root: root, C: C, P: P }; root.appendChild(C.root); root.appendChild(P.root); O.D = dogs(root); stage.appendChild(root);
    O.fit = function () {
      const z = area(), W = z.W, H = z.H, uw = units + .1; let S, u;
      if (z.flat) { const h = H - (foot || 60); S = Math.min(h, 176); u = Math.min((W - 272 - S - 20) / uw, h / PH, 60); C.size(272, (h - S) / 2, S); P.size(u, 272 + S + 14 + (W - 272 - S - 14 - units * u) / 2, (h - PH * u) / 2); O.D.put(2, 262, H, H - 118); }
      else if (z.wide) { S = Math.min(H - 6, W * .45); const x = S + S * .06 + 14, w = W - x; u = Math.min(w / uw, H * .52 / PH, 112); C.size(0, (H - S) / 2, S); P.size(u, x + (w - units * u) / 2, H * .02); const h = H - H * .02 - PH * u - 8; O.D.put(x + 4, w - 8, H - 4, Math.min(h, 250)); }
      else { u = Math.min(W / uw, H * .3 / PH, 100); const dh = Math.min(Math.max(H * .22, 99), 230); S = Math.min(H - PH * u - dh - 16, W * .86); const gap = Math.max(4, (H - S - PH * u - dh) / 3); C.size((W - S) / 2 - S * .02, 0, S); P.size(u, (W - units * u) / 2, S + gap); O.D.put(W * .02, W * .96, H, dh); }
    };
    C.size = function (x, y, S) { put(C.root, x, y, S); C.root.style.setProperty("--d", px(S)); };
    cur = O; O.fit(); return O;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); const title = el("p", "why-title w40-title", "왜 그럴까?"); title.appendChild(el("b", "", "1시간은 60분"));
    const O = makeRoom(makePack(70, true), STEP + 1); sceneBox.appendChild(title); O.D.ron("cheer");
    O.root.addEventListener("pointerdown", function (e) { if (inside(O.C.root, e, 0)) O.C.nudge(); });
    button("시작!", "primary", function () { title.remove(); sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 — 긴바늘을 돌린다(끌거나 톡). 10분마다 과자 하나, 여섯이면 상자 하나 */
  function play() {
    const r = R(), end = r.play, tok = enter(0, "play"), P = makePack(0), first = round % ROUNDS.length === 0; P.w = STEP + CW;
    const O = makeRoom(P, STEP + CW), C = O.C, D = O.D, cks = []; let phase = "wait", drag = null, goal = null, T = 0, closed = 0, moving = false, told = 0, backAt = 0, rung = [false, false];
    P.cell(0, "tray").tag.classList.add("off"); P.root.classList.add("one");
    function cap() { return Math.min(end, 60 * (closed + 1)); }
    function count() { return Math.max(closed * 6, Math.floor((T + .01) / 10)); }
    function sync() {
      const n = count(); if (n === cks.length) return; const up = n > cks.length;
      while (cks.length < n) {
        const i = cks.length, s = slot(i), tip = C.tip(), b = P.root.getBoundingClientRect(), k = P.cookie(10, (tip[0] - b.left) / P.u, (tip[1] - b.top) / P.u); k.classList.add("fly"); cks.push(k); void k.offsetWidth; P.at(k, s[0], s[1]); (function (q) { setTimeout(function () { q.classList.remove("fly"); again(q, "w40-hop"); }, calm ? 0 : 430); })(k);
      }
      while (cks.length > n) cks.pop().remove();
      const c = Math.floor((n - 1) / 6), tray = P.cells[Math.max(c, closed)] || P.cells[c]; if (tray && n > closed * 6) tray.label((n - closed * 6) * 10 + "분"); else if (P.cells[closed]) P.cells[closed].label("");
      sfx(up ? "pop" : "tick", up ? 0.6 : 0.4); chips(mins(n * 10));
    }
    function reopen() {   // 거꾸로 감으면 상자가 다시 열려 과자로 돌아온다
      closed--; const c = P.cells[closed]; if (P.cells[closed + 1]) { P.cells[closed + 1].remove(); P.cells.length = closed + 1; } if (!closed) P.root.classList.add("one"); c.mode("tray"); sfx("m_paper", 0.5);
      for (let k = 0; k < 6; k++) { const s = slot(closed * 6 + k); cks[closed * 6 + k] = P.cookie(10, s[0], s[1]); again(cks[closed * 6 + k], "w40-hop"); }
    }
    function setT(v) {
      if (v < 0) v = 0; if (v > cap() - .6) v = cap(); const a = Math.floor(T / 5), b = Math.floor(v / 5); if (a !== b) sfx("tick", 0.35); T = v; C.set(T); D.play(T); if (closed && T < closed * 60 - 3) reopen(); sync(); if (T >= cap()) arrive();
    }
    function run() {
      if (calm) { while (goal != null && phase === "turn") { const g = goal, n = T < g ? Math.min(g, Math.floor(T / 10) * 10 + 10) : Math.max(g, T - 10); setT(n); if (T === g) goal = null; } return; }
      if (moving) return; moving = true; let t0 = performance.now();
      requestAnimationFrame(function step(now) {
        if (tok !== scene || goal == null || phase !== "turn") { moving = false; return; }
        const d = Math.min(3, Math.max(.05, (now - t0) / 1000 * 24)); t0 = now; const v = Math.abs(goal - T) <= d ? goal : T + (goal > T ? d : -d), g = goal; setT(v); if (goal === g && Math.abs(T - g) < .01) { goal = null; idle(); }
        if (goal != null) requestAnimationFrame(step); else moving = false;
      });
      }
    function idle() { D.ron("sit"); if (phase === "turn" && !drag) C.hint(true); }
    function ready() { phase = "turn"; C.hint(true); D.dough("sit"); D.ron("sit"); }
    // 긴바늘이 12 나 끝나는 자리에 닿았다
    async function arrive() {
      if (phase !== "turn") return; phase = "lock"; drag = null; goal = null; O.root.classList.remove("w40-hold"); C.hint(false); D.ron("sit"); await after(520, tok);
      if (T % 60 === 0) await hour(T / 60 - 1);
      if (T === end) { finale(); return; }
      if (!P.cells[closed]) P.cell(closed, "tray").tag.classList.add("off"); P.root.classList.remove("one"); sfx("pop2", 0.4); await after(350, tok); ready(); say("로니가 아직 놀고 있어. 더 돌려 봐!", "more");
    }
    // 깨닫는 순간: 여섯 과자(60분)가 상자 하나(1시간)로 뭉치고, 짧은바늘은 다음 숫자에 닿는다
    async function hour(k) {
      const six = cks.slice(k * 6, k * 6 + 6), seen = rung[k]; rung[k] = true; await P.hop(six, tok, seen ? 60 : 170); await rest(seen ? 100 : 420, tok); C.ring(); await P.shut(k, six, tok); closed = k + 1;
      chips(mins(closed * 60), closed + "시간", true); sfx("sparkle", 0.6); burst(P.cells[k], 12, [HEART, BELL]); D.dough("wow"); D.ron("cheer"); say(k ? "땡! 한 바퀴 더 돌아서 1시간이 또 모였어!" : "땡! 60분이 모여서 1시간이 됐어!", k ? "hour2" : "hour"); await rest(700, tok);
      if (seen || k) return;
      D.dough("sit"); D.ron("count"); C.mark(r.start % 12 + 1, "hit"); again(C.root, "w40-tick"); sfx("note_bell", 0.6); say("짧은바늘은 딱 한 칸 갔어!", "short"); await rest(900, tok); C.mark(0, "");
      if (first) await versus();
    }
    // 수는 열 개가 한 상자(5주), 시간은 여섯 개가 한 상자
    async function versus() {
      const v = el("div", "w40-vs"), a = el("div", "w40-side"), b = el("div", "w40-side now"), g = el("div", "w40-six"); a.appendChild(img(TEN, "", "열 개 상자")); a.appendChild(el("p", "", "수는 10개씩")); for (let i = 0; i < 6; i++) g.appendChild(img(HEART, "", "")); b.appendChild(g); b.appendChild(el("p", "", "시간은 6개씩")); v.appendChild(a); v.appendChild(b);
      const q = D.rect; put(v, q[0], q[1], q[2], q[3]); v.style.setProperty("--h", px(q[3])); D.hide(true); O.root.appendChild(v); say("시간은 여섯 개가 모이면 한 상자야!", "six"); await after(500, tok); for (let i = 0; i < 6; i++) { again(g.children[i], "w40-hop"); sfx("note_marimba", 0.5); await after(170, tok); } await rest(1200, tok); v.remove(); D.hide(false);
    }
    async function finale() {
      phase = "done"; D.dough("wow"); await heard(tok); D.dough("cheer"); D.ron("cheer"); sfx("fanfare", 0.5); sfx("bark_roni", 0.5); chips(mins(end), hours(end), true); say(end + "분은 " + (end % 60 ? "" : "딱 ") + hours(end) + "이야!", "t" + end); burst(eq, 12, [HEART]);
      for (let i = 0; i < closed; i++) { again(P.cells[i], "w40-hop"); sfx("note_bell", 0.5); await after(480, tok); } await P.hop(cks.slice(closed * 6), tok, 260); await rest(700, tok); D.dough("wow"); button("눈으로 맞히기 →", "primary", look);
    }
    say("로니가 " + r.start + "시부터 놀기 시작했어!", "s" + r.start); chips(mins(0)); D.ron("run"); C.mark(r.start, "hit");
    rest(900, tok).then(function () { C.mark(0, ""); ready(); say("긴바늘을 빙글 돌려 봐!", "turn"); });

    function at(e) { const b = C.root.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; return { a: Math.atan2(x, -y) * 57.29578, r: Math.hypot(x, y) / b.width }; }
    O.root.addEventListener("pointerdown", function (e) {
      if (e.isPrimary === false) return; const p = at(e), on = p.r < .53;
      if (!on) { if (inside(P.root, e, 0)) { again(P.root, "w40-nudge"); sfx("poke", 0.3); } return; }
      if (phase !== "turn") { C.nudge(); return; }
      e.preventDefault(); drag = { id: e.pointerId, a: p.a, x: e.clientX, y: e.clientY, far: 0, from: T }; C.hint(false); try { O.root.setPointerCapture(e.pointerId); } catch (x) {}
    });
    O.root.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return; const p = at(e); let d = p.a - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360; drag.a = p.a; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
      if (drag.far <= 8) { drag.pend = (drag.pend || 0) + d; return; } if (drag.pend) { d += drag.pend; drag.pend = 0; }
      if (p.r < .07 || Math.abs(d) > 100) return;   // 한가운데를 가로지르면 각도가 튄다
      goal = null; O.root.classList.add("w40-hold"); D.ron("run");
      if (d < 0 && T <= 0) { if (d < -.5 && Date.now() - backAt > 3500) { backAt = Date.now(); C.nudge(); C.hint(true); const my = ++told; heard(tok).then(function () { if (phase === "turn" && T <= 0 && my === told) say("시계는 이쪽으로 돌아가!", "back"); }); } return; }
      setT(T + d / 6);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ty) {
      O.root.addEventListener(ty, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; O.root.classList.remove("w40-hold"); if (phase !== "turn") return;
        if (ty === "pointerup" && g.far <= 8) { tap(at(e)); return; }
        // 놓으면 가까운 10분 자리로 맞춘다
        const to = Math.round(T / 10) * 10; if (to <= T && to === Math.round(g.from / 10) * 10 && T > g.from + .5 && T - to >= .5) { const my = ++told; heard(tok).then(function () { if (phase === "turn" && !drag && goal == null && my === told) say("조금만 더 돌려 봐!", "bit"); }); }
        goal = Math.min(to, cap()); run();
      });
    });
    // 톡: 앞쪽 짝수 숫자(2·4·6…12)면 거기까지, 아니면 10분
    function tap(p) {
      told++; const now = goal == null ? T : Math.max(goal, T), n = Math.round(((p.a + 360) % 360) / 30) || 12, base = Math.floor((now + .01) / 60) * 60, to = base + n * 5; D.ron("run"); sfx("tap", 0.5);
      goal = Math.min(cap(), p.r > .22 && n % 2 === 0 && to > now + .5 ? to : Math.floor((now + .01) / 10) * 10 + 10); run();
    }
  }

  /* 과자와 상자를 크게 보여 주는 장면 */
  function board(P) {
    const root = el("div", "w40-room"); root.appendChild(P.root); const D = dogs(root); stage.appendChild(root);
    const O = { D: D, fit: function () {
      const z = area(), W = z.W, H = z.H; let x = 0, w = W, h = H; if (z.flat) { x = 272; w = W - x; h = H - 60; D.put(2, 262, H, H - 118); } else if (z.wide) { const m = D.sides(W, H, Math.min(W * .32, 360)); x = m[0]; w = m[1]; } else { const d = Math.min(H * .34, 260); h = H - d - 6; D.put(0, W, H, d); }
      const u = Math.min(w / (P.w + .3), h / PH, 140); P.room(u, w - 12, h - 8, true); P.size(u, x + (w - P.w * u) / 2, (h - PH * u) / 2); P.settle();
    } }; cur = O; O.fit();
    root.addEventListener("pointerdown", function (e) { if (inside(P.root, e, 0)) { again(P.root, "w40-nudge"); sfx("poke", 0.3); } }); return O;
  }

  /* 2: 눈으로 맞히기 */
  function look() {
    const q = R().look, tok = enter(1, "look"), P = makePack(q.m, q.boxed), O = board(P), D = O.D, from = q.boxed ? hours(q.m) : mins(q.m), to = q.boxed ? mins(q.m) : hours(q.m), ask = from + "은 " + (q.boxed ? "몇 분일까?" : "몇 시간 몇 분일까?"), btns = []; let busy = false;
    function askNow() { chips(from, "?"); say(ask, "q" + q.m); D.dough("think"); D.ron("peek"); } askNow();
    function show() { return q.boxed ? P.open(tok) : P.gather(tok); } function undo() { return q.boxed ? P.close(tok) : P.scatter(tok); }
    q.opts.forEach(function (v) {
      const b = button(v, "", async function () {
        if (busy) { again(P.root, "w40-nudge"); return; } busy = true;   // 누르자마자 화면이 답하고, 말은 앞 말이 끝난 뒤에
        if (v !== to) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w40-dim"); }); D.dough("sit"); D.ron("count"); sfx("m_wood", 0.5); again(P.root, "w40-nudge"); await heard(tok); if (q.boxed) say("상자를 열면 60분이 나와!", "open"); else say("여섯 개가 모이면 상자가 닫혀!", "close");
          await show(); await hold(1400, tok); await undo(); await after(200, tok); busy = false; btns.forEach(function (x) { x.classList.remove("w40-dim"); }); askNow(); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("count"); await heard(tok); await show(); await after(350, tok); chips(from, to, true); D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(P.root, 12, [HEART]); say("맞아! 1시간은 60분이니까!", "right"); await rest(1000, tok); D.dough("wow"); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3: 견주기 — 산책과 놀이, 더 오래 걸린 것은? 똑같이 상자에 담으면 남은 과자가 말해 준다 */
  function duo() {
    const q = R().duo, tok = enter(2, "duo"), root = el("div", "w40-room"), names = ["산책", "놀이"], btns = [], ask = "더 오래 걸린 건 뭘까?"; let busy = false;
    const L = [q.a, q.b].map(function (d, i) { const c = { m: d[0], boxed: d[1], P: makePack(d[0], d[1]), root: el("div", "w40-card"), name: el("p", "w40-name") }; c.name.appendChild(el("i", "", names[i])); c.name.appendChild(el("span", "", d[1] ? hours(d[0]) : mins(d[0]))); c.root.appendChild(c.name); c.root.appendChild(c.P.root); root.appendChild(c.root); return c; });
    const D = dogs(root); stage.appendChild(root); D.dough("think"); D.ron("peek"); cur = { fit: fit };
    function fit() {
      const z = area(), W = z.W, H = z.H, most = Math.max(L[0].P.w, L[1].P.w) + .1;
      if (z.wide) {
        // 카드가 쓰고 남은 높이는 강아지가 채운다
        const w = (W - 16) / 2, free = H - Math.min(H * .4, 220) - 10 - 62, u = Math.min((w - 28) / most, free / PH, 105), in0 = Math.max(PH * u, L[0].P.room(u, w - 28, free), L[1].P.room(u, w - 28, free)), h = in0 + 62, d = Math.min(H - h - 18, 300), y = Math.max(0, (H - h - d) / 3);
        D.put(W * .06, W * .88, H - 4, d, 380); L.forEach(function (c, i) { put(c.root, i * (w + 16), y, w, h); c.P.size(u, (w - c.P.w * u) / 2, 54 + (in0 - PH * u) / 2); c.P.settle(); }); return;
      }
      let x = 0, w = W, h0 = H, side = 0, top = 34; if (z.flat) { x = 272; w = W - x; h0 = H - 58; side = 118; top = 4; D.put(2, 262, H, H - 118); } else { const d = Math.min(Math.max(H * .24, 99), 230); h0 = H - d - 4; D.put(W * .02, W * .96, H, d); }
      if (W >= 700 && !z.flat) top = 54; const cap = (h0 - 8) / 2, u = Math.min((w - side - (W > 500 ? 30 : 8)) / most, (cap - top - 2) / PH, 105), aw = w - side - 14, ah = cap - top - 8, in0 = Math.max(PH * u, L[0].P.room(u, aw, ah), L[1].P.room(u, aw, ah)), h = Math.min(cap, in0 + top + 8), y = (h0 - h * 2 - 8) / 2;
      L.forEach(function (c, i) { c.root.classList.toggle("side", !!side); put(c.root, x, y + i * (h + 8), w, h); c.P.size(u, side + (w - side - c.P.w * u) / 2, top + (h - top - 8 - PH * u) / 2); c.P.settle(); });
    }
    fit(); say(ask, "which");
    root.addEventListener("pointerdown", function (e) { if (!busy) L.forEach(function (c) { if (inside(c.root, e, 0)) { again(c.P.root, "w40-nudge"); sfx("poke", 0.3); } }); });
    const free = L.filter(function (c) { return !c.boxed; });
    async function pack() { for (const c of free) await c.P.gather(tok); L.forEach(function (c) { c.P.leftName(true); }); const far = L.map(function (c) { return c.P.extras; }), n = Math.max(far[0].length, far[1].length); for (let i = 0; i < n; i++) { far.forEach(function (f) { if (f[i]) again(f[i], "w40-hop"); }); sfx("note_marimba", 0.55); await after(200, tok); } }
    async function undo() { L.forEach(function (c) { c.P.leftName(false); }); for (const c of free) await c.P.scatter(tok); }
    names.concat("같아").forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) { sfx("poke", 0.3); return; } busy = true;
        if (i !== q.right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w40-dim"); }); D.dough("sit"); D.ron("count"); sfx("m_wood", 0.5); free.forEach(function (c) { again(c.P.root, "w40-nudge"); }); await heard(tok); say("똑같이 상자에 담아 보자!", "pack"); await after(500, tok); await pack(); await hold(1500, tok); await undo(); busy = false; btns.forEach(function (x) { x.classList.remove("w40-dim"); }); say(ask, "which"); D.dough("think"); D.ron("peek"); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("count"); await heard(tok); await pack(); await after(300, tok); if (q.right === 2) L.forEach(function (c) { c.root.classList.add("win"); }); else L[q.right].root.classList.add("win");
        L.forEach(function (c) { const t = el("b", "w40-cnt", "= " + (c.boxed ? mins(c.m) : hours(c.m))); c.name.appendChild(t); again(t, "w40-in"); }); D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(L[q.right % 2].P.root, 10, [HEART]);
        if (q.right === 2) say("맞아! 상자도 과자도 똑같아!", "same"); else say("맞아! 상자에 담고 남은 과자가 더 많아!", "left"); await rest(1200, tok); D.dough("wow"); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 상자를 톡 누르면 열리고 닫힌다 */
  function tell() {
    const r = R(), tok = enter(3, "say"), P = makePack(r.play, true), O = makeRoom(P, P.w, 104); let busy = false; O.C.set(r.play); O.D.dough("think"); O.D.ron("count"); P.leftName(true); chips(mins(r.play), hours(r.play)); say("왜 그럴까? 말해 줘!", "tell");
    O.root.addEventListener("pointerdown", async function (e) { if (inside(O.C.root, e, 0)) { O.C.nudge(); return; } if (!inside(P.root, e, 6)) return; if (busy) { sfx("poke", 0.3); return; } busy = true; if (P.state === "box") await P.open(tok); else { await P.close(tok); P.leftName(true); } busy = false; });
    actions.appendChild(el("p", "why-note w40-note", "어른에게: “긴바늘이 한 바퀴 돌면 60분, 그게 1시간이야!”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const l = el("a", "why-btn w40-map", "지도로"); l.href = "./"; actions.appendChild(l);
    // 앞 단추를 톡톡 누르던 손에 딸려 나가지 않게: kit 의 새 단추와 같은 0.6초
    const born = Date.now(); let until = born + 600; l.addEventListener("click", function (e) { const now = Date.now(); if (!calm && now < until) { e.preventDefault(); until = Math.min(now + 600, born + 1800); } });
    K.finish(); O.fit();
  }

  intro();
})();
