/* 39주: 몇 시 몇 분. 긴바늘이 지나온 작은 눈금(발자국)을 다섯 개씩 세면 숫자 3은 3분이 아니라 15분이다.
   짧은바늘도 늘 정확한 자리에 있다(시 × 30도 + 분 × 0.5도). 시각은 모두 '0시부터 몇 분째(t)' 하나로 다룬다.
   순서: 만지기(돌리기 → 진짜 3분 / 짧은바늘) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w39\//.test(src)) { line = a; whole(a); } return a; };
  // 컴퓨터가 바쁠 때 브라우저가 소리를 제멋대로 멈추는 일이 있다. 우리가 멈춘 것이 아니면 이어서 들려준다
  function whole(a) { let ours = false, n = 0; const stop = a.pause.bind(a); a.pause = function () { ours = true; stop(); }; a.addEventListener("pause", function () { if (!ours && !a.ended && !document.hidden && n++ < 3) { const p = a.play(); if (p && p.catch) p.catch(function () {}); } }); }
  const K = window.WhyKit.start({ week: 39, voice: "voice/w39/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp", both: "art/w22-dough-both.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", run: "art/ronnie-run.webp", count: "art/w23-ronnie-count.webp?v=2", peek: "art/w18-ronnie-peek.webp", cheer: "art/w15-ronnie-wow.webp" };
  const PAW = "art/w02-paw.webp", BITS = [PAW, "art/cookie-bone.webp"];
  // 한 판: h시 m분. to = 먼저 돌릴 숫자, one = 그 뒤 더 갈 작은 눈금. look = 바늘만 보고 맞히기. duo = 견줄 두 시각(from 에서 함께 출발)
  const ROUNDS = [
    { h: 4, m: 15, to: 3, one: 0, look: { h: 1, m: 30, ask: "긴바늘이 6을 가리키면 몇 분일까?", opts: [6, 30, 12], ok: "맞아! 다섯 칸씩 여섯 묶음, 30분이야!" }, duo: { a: [4, 15], b: [4, 3], from: [4, 0], right: 0 } },
    { h: 2, m: 10, to: 2, one: 0, look: { h: 7, m: 25, ask: "긴바늘이 5를 가리키면 몇 분일까?", opts: [25, 5, 20], ok: "맞아! 다섯 칸씩 다섯 묶음, 25분이야!" }, duo: { a: [7, 20], b: [7, 25], from: [7, 15], right: 1 } },
    { h: 8, m: 40, to: 8, one: 0, look: { h: 3, m: 45, ask: "긴바늘이 9를 가리키면 몇 분일까?", opts: [9, 40, 45], ok: "맞아! 다섯 칸씩 아홉 묶음, 45분이야!" }, duo: { a: [9, 50], b: [10, 5], from: [9, 45], right: 1 } },
    { h: 10, m: 23, to: 4, one: 3, look: { h: 5, m: 21, ask: "4에서 작은 눈금 한 칸 더, 몇 분일까?", opts: [5, 21, 41], ok: "맞아! 20분에서 한 칸 더, 21분이야!" }, duo: { a: [3, 30], b: [3, 30], names: ["3시 30분", "3시 반"], from: [3, 0], right: 2 } }
  ];
  const N = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟"];
  const NUM_R = 27.5, TAP_R = 36, PAW_R = 38.75, BADGE_R = 45.5, BIG_R = 48.5;   // 시계 지름에 대한 %: 숫자, 숫자 누르는 자리, 작은 눈금, 분 딱지(나무 테두리 위)
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), [PAW, "art/w08-clock.webp", "art/w08-hand-long.webp", "art/w08-hand-short.webp", "art/w20-cushion.webp", "art/w18-bg.webp", "art/w19-bg.webp", "art/w24-bg.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  for (let k = 5; k < 60; k += 5) { const a = new RealAudio("voice/w39/c" + k + ".mp3"); a.preload = "auto"; keep.push(a); }   // 세는 소리는 미리 받아 둔다
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function T(q) { return q[0] * 60 + q[1]; }
  function name(q) { return q[0] + "시 " + q[1] + "분"; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w39-eq"; stage.classList.add("w39-stage", "w39-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  let talkEnd = 0;   // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  function say(text, voice) { msg.classList.toggle("w39-long", text.length > 19); K.say(text, voice); talkEnd = Date.now() + 9500; }
  function talking() { return !!(line && !line.paused && !line.ended && !line.error); }
  function heard(tok, tail) {
    return new Promise(function (res) {
      (function look() {
        if (tok !== scene) return;
        if (talking() && Date.now() < talkEnd + (line.currentTime > 0 ? 8000 : 0)) { setTimeout(look, 40); return; }
        setTimeout(function () { if (tok !== scene) return; if (talking() && line.currentTime > 0 && Date.now() < talkEnd + 8000) look(); else res(); }, tail == null ? 200 : tail);
      })();
    });
  }
  // 말소리가 거의 끝났는지. 다음 숫자까지 바늘이 가는 동안 남은 소리가 끝난다
  function ending() { return !talking() || Date.now() > talkEnd || (line.currentTime > 0 && line.duration - line.currentTime < .3); }
  function soon(tok) { return new Promise(function (res) { (function look() { if (tok !== scene) return; if (ending()) res(); else setTimeout(look, 30); })(); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  // 시(빨강, 짧은바늘) · 분(파랑, 긴바늘). m 이 없으면 '몇 시'까지만
  function time(h, m, pop) {
    eq.textContent = ""; eq.appendChild(el("span", "w39-h", h + "시"));
    if (m != null) { const s = el("span", "w39-m", m + "분"); eq.appendChild(s); if (pop) again(s, "w39-pop"); }
  }
  // 바늘을 따라가는 시각 글. 바뀐 글자만 갈아 끼워 깜빡이지 않는다
  function follow(h, m) { const a = eq.querySelector(".w39-h"), b = eq.querySelector(".w39-m"); if (!a || !b || !m) { if (!a || a.textContent !== h + "시" || b) time(h, m || null); else if (m) time(h, m); return; } if (a.textContent !== h + "시") a.textContent = h + "시"; if (b.textContent !== m + "분") b.textContent = m + "분"; }
  function sum(left, right) { eq.textContent = ""; eq.appendChild(el("span", "w39-l", left + " =")); const s = el("span", "w39-m", right); eq.appendChild(s); again(s, "w39-pop"); }
  function pose(d, set, n) { if (d.dataset.pose === n) return; d.dataset.pose = n; d.src = set[n]; d.classList.toggle("cheer", n === "cheer"); }

  // 내용물은 떠 있어서(absolute) 무대 크기를 바꾸지 않는다. 몇 px 차이로는 다시 맞추지 않는다
  let last = [0, 0];
  function size() { return (last = [stage.clientWidth, stage.clientHeight]); }
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  function flat() { return window.innerHeight <= 480 && window.innerWidth >= 640; }   // 가로로 눕힌 휴대폰: 글은 왼쪽 위, 단추는 오른쪽
  function put(n, x, y, w, h) { const s = n.style; s.left = px(x); s.top = px(y); s.width = px(w); s.height = px(h == null ? w : h); }

  /* 시계 하나. 시계판·바늘·발자국은 그림, 숫자는 각도대로 얹은 글자 */
  function makeClock(t) {
    const root = el("div", "w39-clock"), ring = el("i", "w39-ring"), arc = el("i", "w39-arc"), paws = [], nums = [], badges = {}, C = { root: root, t: t, trail: true };
    root.setAttribute("role", "img"); root.appendChild(img("art/w08-clock.webp", "w39-face")); root.appendChild(img("art/w20-cushion.webp", "w39-cushion")); root.appendChild(ring); root.appendChild(arc);
    function spot(n, deg, r) { const a = deg * Math.PI / 180; n.style.left = (50 + r * Math.sin(a)) + "%"; n.style.top = (50 - r * Math.cos(a)) + "%"; }
    function at(n, deg, r) { spot(n, deg, r); root.appendChild(n); return n; }
    for (let k = 1; k <= 60; k++) { const p = at(img(PAW, "w39-paw" + (k % 5 ? "" : " five")), k * 6, PAW_R); p.style.setProperty("--a", (k * 6 + 90) + "deg"); paws[k] = p; }
    const sArm = el("div", "w39-arm short"), lArm = el("div", "w39-arm long"); sArm.appendChild(img("art/w08-hand-short.webp", "w39-hand short")); lArm.appendChild(img("art/w08-hand-long.webp", "w39-hand long")); lArm.appendChild(el("i", "w39-grip")); root.appendChild(sArm); root.appendChild(lArm);
    for (let n = 1; n <= 12; n++) nums[n] = at(el("span", "w39-num", String(n)), n * 30, NUM_R);
    function minute() { return ((C.t % 60) + 60) % 60; }
    C.minute = minute;
    C.set = function (v) {
      const was = Math.round(C.t), now = Math.round(v); C.t = v; const m = minute(), lit = now % 60;
      if (now > was) sfx("tick", Math.floor(now / 5) > Math.floor(was / 5) ? .5 : .2);
      sArm.style.transform = "rotate(" + (v * .5).toFixed(2) + "deg)"; lArm.style.transform = "rotate(" + (v * 6).toFixed(2) + "deg)";
      for (let k = 1; k <= 60; k++) paws[k].classList.toggle("on", C.trail && k <= lit);
      const near = Math.round(m / 5) || 12; nums.forEach(function (n, i) { n.classList.toggle("here", i === near && Math.abs((m + 2) % 5 - 2) < 1.2); });   // 바늘이 가리키는 숫자는 바늘 위로 떠올라 가려지지 않는다
      const off = Math.abs(((v * .5 - v * 6) % 360 + 540) % 360 - 180); root.classList.toggle("near", off < 14);   // 두 바늘이 겹치면 짧은바늘을 위로
      const h = Math.floor(now / 60) % 12 || 12; root.setAttribute("aria-label", "시계, " + h + "시 " + lit + "분"); C.h = h; C.m = lit;
    };
    C.mark = function (map) { nums.forEach(function (n, i) { n.classList.remove("pair", "aim", "far"); if (map && map[i]) n.classList.add(map[i]); }); };
    C.badge = function (m, on, text) { let b = badges[m]; if (!b) { if (!on) return; b = badges[m] = at(el("b", "w39-badge"), m * 6, BADGE_R); } b.textContent = text || m; if (on && !b.classList.contains("on")) { b.classList.add("on"); again(b, "w39-in"); } if (!on) b.classList.remove("on"); return b; };
    // 다 간 자리의 큰 딱지. 조금 바깥에 달아 마지막 발자국을 가리지 않는다
    C.big = function (m) { const b = C.badge(m, true, m + "분"); b.classList.add("big"); spot(b, m * 6, BIG_R); };
    C.badges = function (max) { Object.keys(badges).forEach(function (m) { if (+m > max) C.badge(+m, false); else badges[m].textContent = m; }); };
    C.hop = function (a, b) { for (let k = a; k <= b; k++) again(paws[k], "w39-hop"); };
    // 눈금 다섯 개씩 띠 두 색을 번갈아 두른다
    C.bands = function (list) { ring.className = "w39-ring" + (list.length ? " on" : ""); ring.style.background = list.length ? "conic-gradient(" + list.map(function (b, i) { return ["#ffd34d", "#ffac6b"][i % 2] + " " + (b[0] * 6 + 3) + "deg " + (b[1] * 6 + 3) + "deg"; }).join(",") + ",#0000 0)" : ""; if (list.length) ring.style.setProperty("--from", "0deg"); };
    C.travel = function (from, to) { ring.className = "w39-ring on"; ring.style.background = "conic-gradient(from " + (from * 6 % 360) + "deg,#ffb52e 0 " + ((to - from) * 6).toFixed(1) + "deg,#0000 0)"; };
    C.noring = function () { ring.className = "w39-ring"; };
    // 짧은바늘이 '몇 시'에서 지금까지 온 길
    C.hourArc = function (on) { const h = Math.floor(C.t / 60) * 30 % 360; arc.style.background = "conic-gradient(from " + h + "deg,#ff7a5c 0 " + (C.minute() * .5) + "deg,#ffdccf 0 30deg,#0000 0)"; root.classList.toggle("short", !!on); };
    // 진짜 n분 자리: 12 바로 뒤 작은 눈금 n개
    C.real = function (n) { for (let k = 1; k <= 60; k++) paws[k].classList.toggle("real", !!n && k <= n); root.classList.toggle("seereal", !!n); const old = root.querySelector(".w39-real"); if (old) old.remove(); if (n) again(at(el("b", "w39-badge w39-real on", n + "분"), n * 6, BIG_R), "w39-in"); };
    C.want = function (a, b) { for (let k = 1; k <= 60; k++) paws[k].classList.toggle("want", k >= a && k <= b); };
    C.nudge = function () { again(root, "w39-nudge"); sfx("poke", 0.4); };
    C.size = function (d, x, y) { C.d = d; root.style.setProperty("--d", px(d)); put(root, x, y, d); };
    C.set(t); return C;
  }
  // 바늘이 to 까지 스스로 돈다
  function tween(C, to, ms, tok, each) {
    if (calm) { C.set(to); if (each) each(); return after(0, tok); }
    const from = C.t, t0 = performance.now();
    return new Promise(function (res) { (function step() { if (tok !== scene) return; const k = Math.min(1, (performance.now() - t0) / ms); C.set(k < 1 ? from + (to - from) * k : to); if (each) each(); if (k < 1) requestAnimationFrame(step); else res(); })(); });
  }
  // 숫자를 하나씩 지나며 소리 내어 센다: marks = [5, 10, …]
  async function countTo(C, base, marks, tok, show) { for (const m of marks) { await tween(C, base + m, 380, tok); await heard(tok, 0); if (m % 5 && m % 5 < 3) C.badge(m - m % 5, false); C.badge(m, m % 5 === 0 || m === marks[marks.length - 1]); K.speak("c" + m); talkEnd = Date.now() + 9500; if (show) show(m); await soon(tok); } }
  function fives(m) { const o = []; for (let k = 5; k <= m; k += 5) o.push(k); return o; }
  // 다섯 칸 묶음이 하나씩 반짝인다. 남는 작은 눈금은 따로 한 번
  async function flash(C, m, tok, gap) {
    const g = Math.floor(m / 5), list = [];
    for (let i = 0; i < g; i++) { list.push([i * 5, i * 5 + 5]); C.bands(list); C.hop(i * 5 + 1, i * 5 + 5); sfx("note_marimba", 0.65); await after(gap, tok); }
    if (m % 5) { list.push([g * 5, m]); C.bands(list); C.hop(g * 5 + 1, m); sfx("note_bell", 0.6); await after(gap + 150, tok); }
  }

  function dogs(root) {
    const d = img(DOUGH.sit, "why-dog w39-dough", "도우"), r = img(RON.sit, "why-dog small w39-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r);
    return { dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, put: function (D, xl, xr, H) { const q = D / 1.95; put(d, xl, H - D, D); put(r, xr - q, H - q, q); }, mid: function (r) { root.classList.toggle("w39-ronleft", !!r); } };
  }
  function wide() { return stage.clientWidth >= 640 && window.innerWidth > window.innerHeight; }
  // 강아지 자리와 물건 자리 나누기. 돌려받는 것 = 물건이 쓸 수 있는 칸 [x, y, w, h]
  function split(D, low, max, tight) {
    const z = size(), W = z[0], H = z[1];
    if (flat()) { const L = tight ? 190 : Math.min(250, W * .33), d = tight ? 122 : Math.min(H * .5, 160); D.put(d, 2, 2 + d + d / 1.95, H); D.mid(true); return [L + 8, 2, W - L - 8 - 180, H - 4, W, H]; }
    if (wide()) { const d = Math.min(H * .68, W * .27, max || 330); D.put(d, 0, W - 4, H - 4); D.mid(false); return [d - 10, 0, W - d - d / 1.95 + 10, H - 4, W, H]; }
    D.put(low, W * .02, W * .98, H); D.mid(false); return [0, 0, W, H - low - 4, W, H];
  }
  /* 시계 하나짜리 장면 */
  function makeRoom(t) {
    const root = el("div", "w39-room"), C = makeClock(t), D = dogs(root); root.appendChild(C.root); C.room = root; C.dogs = D; stage.appendChild(root);
    C.fit = function () {
      const z = size(), W = z[0], H = z[1];
      if (flat() || wide()) { const b = split(D), d = Math.min(b[2] - 8, b[3] * .94, 640); C.size(d, Math.max(b[0], Math.min((flat() ? b[0] * 2 + b[2] : W) / 2 - d / 2, b[0] + b[2] - d)), b[1] + b[3] - d * 1.055); return; }
      // 세로 화면: 강아지 둘은 아래 양 모서리, 둥근 시계는 그 사이로 내려온다
      const g = Math.max(104, Math.min(H * .3, W * .46, 260)), q = g / 1.95; split(D, g); let d = Math.min(W * .905, H * .96);
      function clear(d) { const r = d / 2 + 2, cx = W / 2, cy = d / 2; return Math.hypot(cx - (W * .02 + g * .8), cy - (H - g)) >= r && Math.hypot(W * .98 - q * .95 - cx, cy - (H - q)) >= r; }
      while (d > 150 && !clear(d)) d -= 2;
      let y = 0; while (y + d + 2 < H && (function () { const r = d / 2 + 2, cy = y + 2 + d / 2; return Math.hypot(W / 2 - (W * .02 + g * .8), cy - (H - g)) >= r; })() && y < H * .06) y += 2;
      C.size(d, (W - d) / 2, y);
    };
    cur = C; C.fit(); return C;
  }

  /* 긴바늘 돌리기: 바늘을 잡아 돌리거나, 숫자를 톡 누른다. 지나온 눈금이 켜지고 숫자를 지날 때마다 소리 내어 센다.
     o.want = 멈출 분(없으면 마음대로), o.marks = 셀 분, o.done / o.miss, o.fine = 한 칸씩 가는 때, o.min = 이보다 뒤로는 못 간다, o.off = 다 돌렸을 때(세는 소리가 남아 있어도 바로) */
  function turning(C, base, tok, o) {
    const root = C.root; let drag = null, moving = false, pumping = false, i = 0, live = true, goal = null; const me = {}; C.owner = me;
    function m() { return C.t - base; }
    i = o.marks.filter(function (k) { return k <= m() + .01; }).length;
    function show() { follow(C.h, C.m); }   // 글은 늘 바늘과 같은 분. 5마다 소리와 딱지가 따라온다
    async function pump() {
      while (i > 0 && o.marks[i - 1] > m() + .01) { i--; C.badge(o.marks[i], false); }
      if (pumping) return; pumping = true;
      while (i < o.marks.length && o.marks[i] <= m() + .01) { const k = o.marks[i++]; if (k % 5 === 0) C.badge(k, true); else C.hop(k, k); K.speak("c" + k); talkEnd = Date.now() + 9500; await heard(tok, 40); }
      pumping = false;
    }
    me.idle = function () { return new Promise(function (res) { (function look() { if (tok !== scene) return; if (pumping || (i < o.marks.length && o.marks[i] <= m() + .01)) { pump(); setTimeout(look, 30); } else res(); })(); }); };
    // 지나온 숫자를 다 부르기 시작했고 마지막 소리도 거의 끝났을 때
    function called() { return new Promise(function (res) { (function look() { if (tok !== scene) return; if ((i < o.marks.length && o.marks[i] <= m() + .01) || !ending()) setTimeout(look, 30); else res(); })(); }); }
    function finish() { live = false; drag = null; C.set(base + o.want); root.classList.remove("live", "grab"); C.room.classList.remove("w39-hand"); sfx("stamp", 0.6); show(); if (o.off) o.off(); pump(); me.idle().then(o.done); }
    async function go(v) {
      moving = true; goal = v; if (v === o.want && !o.fine && o.off) o.off(); root.classList.remove("live"); C.dogs.ron("run");
      if (v < m()) { await tween(C, base + v, 420, tok, show); await pump(); } else while (m() < goal - .01) { const s = o.fine ? Math.floor(m() + 1.01) : Math.min(goal, Math.floor(m() / 5 + .01) * 5 + 5); await tween(C, base + s, o.fine ? 200 : 380, tok, show); pump(); if (s === o.want && goal === s) break; await (o.fine ? me.idle() : called()); }
      moving = false; if (o.want != null && Math.abs(m() - o.want) < .01) { finish(); return; } await me.idle(); if (!live || moving || drag) return; root.classList.add("live"); C.dogs.ron("sit"); if (o.miss) o.miss();
    }
    me.tap = function (n) { if (live && moving && o.fine) { goal = Math.min(o.want, goal + 1); return; } if (!live || moving) { C.nudge(); return; } const v = o.fine ? Math.round(m()) + 1 : n * 5 % 60; if (Math.abs(v - m()) < .01) { C.nudge(); return; } sfx("tap", 0.4); go(v); };
    function polar(e) { const r = root.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return { a: (Math.atan2(x, -y) * 57.29578 + 360) % 360, r: Math.hypot(x, y) / r.width }; }
    function turn(a, b) { let d = a - b; if (d > 180) d -= 360; if (d < -180) d += 360; return d; }
    root.addEventListener("pointerdown", function (e) {
      if (tok !== scene || e.isPrimary === false) return; const p = polar(e); if (p.r > .53) return; e.preventDefault(); if (C.owner !== me) return; if (!live || (moving && !o.fine)) { C.nudge(); return; } if (moving) { me.tap(); return; }
      drag = { id: e.pointerId, a: p.a, raw: m(), x: e.clientX, y: e.clientY, far: 0, on: p.r > .06 && Math.abs(turn(p.a, m() * 6)) <= 40 }; if (drag.on) { root.classList.add("grab"); C.room.classList.add("w39-hand"); } try { root.setPointerCapture(e.pointerId); } catch (x) {}
    });
    root.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); if (!drag.on || drag.far <= 8) return;
      const p = polar(e); if (p.r < .05) return; const was = m(); drag.raw = Math.max(o.min || 0, Math.min(59, drag.raw + turn(p.a, drag.a) / 6)); drag.a = p.a; C.dogs.ron("run");
      if (o.want != null && Math.abs(was - o.want) > .01 && (was < o.want ? drag.raw >= o.want - .3 : drag.raw <= o.want + .3)) { finish(); return; }
      C.set(base + drag.raw); show(); pump();
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ty) {
      root.addEventListener(ty, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; root.classList.remove("grab"); C.room.classList.remove("w39-hand"); if (!live) return;
        if (ty === "pointerup" && g.far <= 8 && polar(e).r < .13) { C.nudge(); return; }
        if (ty === "pointerup" && g.far <= 8) { me.tap(Math.round(polar(e).a / 30) || 12); return; }
        if (!g.on) { C.nudge(); if (o.miss) me.idle().then(function () { if (live && !drag && !moving) o.miss(); }); return; }
        const v = Math.round(m()); if (o.want != null && Math.abs(v - o.want) <= 1 && !o.fine) { finish(); return; }
        C.set(base + v); show(); pump(); C.dogs.ron("sit"); me.idle().then(function () { if (live && !drag && !moving && o.miss) o.miss(); });
      });
    });
    // 글자를 읽어 주는 도구와 자판으로도 숫자를 고를 수 있다(손가락·마우스는 위의 pointer 길로 간다)
    for (let n = 1; n <= 12; n++) { const b = el("button", "w39-tap"), a = n * 30 * Math.PI / 180; b.type = "button"; b.setAttribute("aria-label", "긴바늘을 " + n + "까지"); b.style.left = (50 + TAP_R * Math.sin(a)) + "%"; b.style.top = (50 - TAP_R * Math.cos(a)) + "%"; b.addEventListener("click", function (e) { if (e.detail === 0 && tok === scene) me.tap(n); }); root.appendChild(b); }
    root.classList.add("live"); return me;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const r = R(), title = el("p", "why-title w39-title", "왜 그럴까?"); enter(-1, "intro"); title.appendChild(el("b", "", "몇 시 몇 분"));
    const C = makeRoom(T([r.h, 0])); sceneBox.appendChild(title); C.dogs.dough("point"); C.dogs.ron("sit"); C.root.addEventListener("pointerdown", C.nudge);
    button("시작!", "primary", function () { title.remove(); sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 */
  function play() {
    const r = R(), base = r.h * 60, tok = enter(0, "play"), C = makeRoom(base); let turnOf = null;
    const early = function () { if (!turnOf) C.nudge(); }; C.root.addEventListener("pointerdown", early);
    time(r.h); C.dogs.ron("sit"); say("지금은 " + r.h + "시야!", "now_" + r.h);
    function ask() { say("긴바늘을 " + r.to + "까지 돌려 봐!", "to_" + r.to); C.dogs.dough("point"); }
    rest(500, tok).then(function () {
      const aim = {}; aim[r.to] = "aim"; C.mark(aim); ask();
      turnOf = turning(C, base, tok, { want: r.to * 5, marks: fives(55), miss: ask, off: count, done: r.one ? fine : aha });
    });
    // 다 돌린 뒤에는 할 일이 남은 것처럼 보이지 않게 글을 지운다(소리는 이미 5, 10, 15 를 세고 있다)
    function count() { msg.textContent = ""; C.dogs.dough("sit"); }
    // 4판: 숫자를 지나 작은 눈금으로 세 칸 더
    async function fine() {
      C.root.querySelectorAll(".w39-tap").forEach(function (b) { b.remove(); }); C.mark(null); const s = r.to * 5; await after(250, tok);
      function more() { say("이제 작은 눈금 " + N[r.one] + " 칸 더!", "more3"); C.dogs.dough("point"); }
      C.want(s + 1, r.m); more(); const marks = []; for (let k = s + 1; k <= r.m; k++) marks.push(k);
      const t = turning(C, base, tok, { want: r.m, marks: marks, fine: true, min: s, miss: function () {}, off: function () { b.remove(); msg.textContent = ""; }, done: aha });
      const b = button("한 칸 더", "", function () { t.tap(); });
    }
    // 깨닫는 순간: 반 박자 멈춘 뒤 켜진 발자국이 다섯 개씩 묶여 반짝인다
    async function aha() {
      actions.textContent = ""; C.mark(null); C.want(0, -1); C.dogs.dough("wow"); C.dogs.ron("count"); await after(550, tok);
      const g = Math.floor(r.m / 5); await flash(C, r.m, tok, g > 5 ? 240 : 420); await after(200, tok);
      if (r.one) { sum(r.to * 5 + " + " + r.one, r.m + "분"); say("20분에서 세 칸 더, 그래서 23분이야!", "g_23"); } else { sum("5 × " + g, r.m + "분"); say("다섯 칸씩 " + N[g] + " 묶음, 그래서 " + r.m + "분이야!", "g_" + r.m); }
      C.big(r.m); sfx("sparkle", 0.7); burst(C.root, 14, BITS); C.dogs.dough("cheer"); C.dogs.ron("cheer"); await rest(900, tok);
      const plain = !r.one && r.m < 30; button(plain ? "그럼 " + r.to + "분은 어디?" : "짧은바늘도 볼까?", "primary", plain ? real : hour);
    }
    // 숫자 3이 가리키는 곳과 진짜 3분 자리를 함께 비춘다
    async function real() {
      actions.textContent = ""; C.badges(0); C.big(r.m); C.noring(); C.real(r.to); C.hop(1, r.to); sfx("pop2", 0.6); C.dogs.dough("point"); C.dogs.ron("peek");
      say("진짜 " + r.to + "분은 여기, 작은 눈금 " + N[r.to] + " 칸이야!", "real_" + r.to); await rest(1500, tok); C.real(0); hour();
    }
    async function hour() {
      actions.textContent = ""; const next = r.h % 12 + 1, map = {}; map[r.h] = "pair"; map[next] = "far"; C.noring(); C.badges(0); C.big(r.m); C.mark(map); C.hourArc(true); time(r.h, null); sfx("pop2", 0.6); C.dogs.dough("point"); C.dogs.ron("sit");
      if (r.m === 40) say("짧은바늘은 아직 9까지 못 갔어!", "notyet"); else say("짧은바늘도 함께 조금 갔어!", "also");
      await rest(1500, tok); time(r.h, r.m, true); say("그래서 " + r.h + "시 " + r.m + "분이야!", "read_" + r.h + r.m); sfx("fanfare", 0.45); burst(eq, 12, BITS); C.dogs.dough("both"); C.dogs.ron("cheer"); await rest(900, tok);
      button("눈으로 맞히기 →", "primary", look);
    }
  }

  /* 2: 눈으로 맞히기. 바늘만 보고 몇 분인지 고른다 */
  function look() {
    const q = R().look, base = q.h * 60, tok = enter(1, "look"), C = makeRoom(base + q.m), near = Math.floor(q.m / 5), aim = {}, btns = []; let busy = false; aim[near] = "pair";
    C.root.addEventListener("pointerdown", function () { if (!busy) C.nudge(); });
    function ask() { C.trail = false; C.set(base + q.m); C.badges(0); C.mark(aim); time(q.h, "?"); say(q.ask, "ask_" + q.m); C.dogs.dough("think"); C.dogs.ron("peek"); }
    ask();
    q.opts.forEach(function (v) {
      const b = button(v + "분", "", async function () {
        if (busy) return; busy = true; C.mark(null); C.trail = true;
        if (v !== q.m) {
          // 틀리면 12에서부터 다시 돌며 함께 센다. 그리고 같은 물음을 다시 묻는다
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w39-dim"); }); C.dogs.dough("point"); C.dogs.ron("run"); await tween(C, base, 450, tok); time(q.h); await heard(tok); say("숫자마다 5씩 세어 보자!", "count"); await rest(400, tok);
          const marks = fives(q.m); if (q.m % 5) marks.push(q.m); await countTo(C, base, marks, tok, function (m) { time(q.h, m); }); C.dogs.ron("sit"); await rest(1100, tok); busy = false; btns.forEach(function (x) { x.classList.remove("w39-dim"); }); ask(); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); C.set(base + q.m); C.dogs.dough("wow"); C.dogs.ron("count"); await flash(C, q.m, tok, 230); await heard(tok); fives(q.m).forEach(function (m) { C.badge(m, q.m === m || q.m - m > 2); }); C.big(q.m);
        time(q.h, q.m, true); say(q.ok, "ok_" + q.m); C.dogs.dough("cheer"); C.dogs.ron("cheer"); sfx("sparkle", 0.6); burst(C.root, 12, BITS); await rest(900, tok); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3: 견주기. 더 늦은 시각은 어느 쪽? */
  function duo() {
    const q = R().duo, tok = enter(2, "duo"), root = el("div", "w39-room w39-two"), D = dogs(root), ask = "더 늦은 시각은 어느 쪽일까?"; let busy = true, btns = [];
    const L = [q.a, q.b].map(function (t, i) { const c = { root: el("button", "w39-card"), name: el("b", "w39-name"), clock: makeClock(T(t)) }; c.root.type = "button"; c.root.appendChild(c.name); c.root.appendChild(c.clock.root); c.clock.trail = false; c.clock.set(T(t)); c.root.addEventListener("click", function () { if (busy || !btns.length || btns[i].disabled) c.clock.nudge(); else choose(i); }); root.appendChild(c.root); return c; });
    stage.appendChild(root); D.dough("think"); D.ron("peek"); cur = { fit: fit };
    function fit() {
      const z = size(), b = split(D, Math.max(104, Math.min(z[0] * .62, z[1] * .46, z[1] - (z[0] / 2 + 50) - 6, 360)), 240, true), gap = flat() ? 8 : wide() ? 18 : 8, w = (b[2] - gap) / 2, top = L[0].name.offsetHeight + 10, d = Math.min(w - (w < 190 ? 6 : 12), b[3] - top - 12), cw = Math.min(w, d + 40), h = d + top + 8, y = wide() || flat() ? b[1] + b[3] - h : b[1] + (b[3] - h) / 2;
      L.forEach(function (c, i) { put(c.root, b[0] + (b[2] - cw * 2 - gap) / 2 + i * (cw + gap), y, cw, h); c.clock.size(d, (cw - d) / 2, top); });
    }
    function tag(names) { L.forEach(function (c, i) { c.name.textContent = names[i]; c.root.setAttribute("aria-label", ["왼쪽", "오른쪽"][i] + " 시계 " + names[i]); }); }
    // 두 시계가 같은 때에 출발해 똑같은 빠르기로 간다. 먼저 멈춘 쪽이 더 이른 시각이다
    async function race(from, ts) {
      L.forEach(function (c) { c.clock.set(from); c.clock.travel(from, from); }); await after(450, tok); const far = Math.max(ts[0], ts[1]), stop = [0, 0], run = { t: from, set: function (v) { run.t = v; L.forEach(function (c, i) { const t = Math.min(v, ts[i]); c.clock.set(t); c.clock.travel(from, t); if (v >= ts[i] && !stop[i]) { stop[i] = 1; sfx("m_wood", 0.6); again(c.clock.root, "w39-nudge"); } }); } };
      await tween(run, far, 900 + (far - from) * 75, tok);
    }
    const goal = [T(q.a), T(q.b)], names = q.names || [name(q.a), name(q.b)];
    function home() { L.forEach(function (c, i) { c.clock.noring(); c.clock.set(goal[i]); }); }
    function ready() { busy = false; tag(names); home(); fit(); btns = ["왼쪽", "오른쪽", "같아"].map(function (t, i) { return button(t, "", function () { choose(i); }); }); D.dough("think"); D.ron("peek"); say(ask, "which"); }
    // 첫 판에서만: '늦은 시각'이 무슨 뜻인지 먼저 보인다(묻는 시각과 다른 시각으로)
    async function meaning() { tag(["2시 5분", "2시 30분"]); fit(); D.dough("point"); D.ron("count"); L.forEach(function (c) { c.clock.set(120); }); say("시간이 더 많이 간 쪽이 더 늦은 시각이야!", "later"); await race(120, [125, 150]); L[1].root.classList.add("win"); sfx("pop2", 0.6); await rest(1100, tok); L[1].root.classList.remove("win"); sfx("whoosh", 0.4); ready(); }
    async function choose(i) {
      if (busy) return; busy = true; const same = q.right === 2, from = T(q.from);
      if (i !== q.right) {
        btns[i].disabled = true; btns.forEach(function (x) { x.classList.add("w39-dim"); }); D.dough("point"); D.ron("count"); await heard(tok); say("같은 때에 출발해 보자!", "run"); await after(900, tok); await race(from, goal); await heard(tok);
        if (same) say("둘이 똑같이 멈췄어!", "both"); else say("더 오래 간 쪽이 더 늦은 거야!", "longer"); await rest(1200, tok); home(); busy = false; btns.forEach(function (x) { x.classList.remove("w39-dim"); }); D.dough("think"); D.ron("peek"); say(ask, "which"); return;
      }
      actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("sit"); await race(from, goal); await heard(tok);
      L.forEach(function (c, k) { if (same || k === i) c.root.classList.add("win"); });
      if (same) say("맞아! 30분은 반 바퀴라서 3시 반이야!", "ok_half"); else if (q.b[0] !== q.a[0]) say("맞아! 10시가 9시보다 더 늦어!", "ok_ten"); else say("맞아! 더 오래 간 쪽이 더 늦은 시각이야!", "longest");
      D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.6); burst(L[same ? 0 : i].root, 12, BITS); await rest(1000, tok); button("다 했다 →", "primary", tell);
    }
    if (round === 0) meaning(); else ready();
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 긴바늘은 마음대로 돌려 볼 수 있다 */
  function tell() {
    const r = R(), base = r.h * 60, tok = enter(3, "say"), C = makeRoom(base + r.m); C.dogs.dough("think"); C.dogs.ron("count"); time(r.h, r.m); say("왜 " + r.m + "분일까? 말해 줘!", "tell_" + r.m);
    fives(r.m).forEach(function (m) { C.badge(m, true); }); turning(C, base, tok, { want: null, marks: fives(55) });
    actions.appendChild(el("p", "why-note w39-note", "어른에게: “" + (r.one ? "20분에서 작은 눈금 세 칸 더 갔어!" : "숫자 하나에 5분씩, " + N[r.m / 5] + " 번 가서 " + r.m + "분이야!") + "”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const l = el("a", "why-btn w39-map", "지도로"); l.href = "./"; actions.appendChild(l);
    // 앞 단추를 톡톡 누르던 손에 딸려 나가지 않게: kit 의 새 단추와 같은 0.6초
    const born = Date.now(); let until = born + 600; l.addEventListener("click", function (e) { const now = Date.now(); if (!calm && now < until) { e.preventDefault(); until = Math.min(now + 600, born + 1800); } });
    K.finish(); C.fit();
  }

  intro();
})();
