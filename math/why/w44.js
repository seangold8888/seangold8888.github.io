/* 44주: 수 규칙 찾기. 과자 수레가 덧셈표·곱셈표의 길을 한 칸씩 간다. 한 칸 갈 때마다 늘 똑같은 만큼 실리니까, 천으로 덮인 칸도 바로 앞 칸에서 그만큼만 더하면 안다.
   덧셈표에서 비스듬히 위로 가면 과자가 빨간 쟁반에서 파란 쟁반으로 옮겨 갈 뿐이라 합이 그대로다. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w44\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 44, voice: "voice/w44/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp", both: "art/w22-dough-both.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", push: "art/w24-ronnie-push.webp", count: "art/w23-ronnie-count.webp?v=2", nose: "art/w20-ronnie-nose.webp", peek: "art/w18-ronnie-peek.webp", cheer: "art/w15-ronnie-wow.webp" };
  const HEART = "art/w20-heart.webp", BONE = "art/w20-bone.webp", FLOWER = "art/w24-cookie-flower.webp", APRI = "art/w22-heart-apricot.webp", PAW = "art/w02-paw.webp", CLOTH = "art/w06-cloth.webp", CART = "art/w12-cart.webp";
  // 한 판. op: + 덧셈표, × 곱셈표. L = 왼쪽 수들, T = 위 수들. path = 수레가 가는 칸 [줄, 칸], ask = 여기 닿으면 다음 칸(천)을 묻는다
  // look 도 같은 꼴(at 에 서 있고 다음 칸이 천). duo 는 두 쪽의 길, right: 0 앞, 1 뒤, 2 같아
  const ROUNDS = [
    { op: "+", ck: HEART, L: [3], T: [2, 3, 4, 5], path: [[0, 0], [0, 1], [0, 2], [0, 3]], ask: 2, opts: [9, 8, 10], start: ["더하기 표에 과자 수레가 왔어!", "t1"], step: ["과자가 하나 더 실렸어!", "s1"], got: ["한 칸 갈 때마다 1씩 커져!", "r1"], tell: "한 칸 갈 때마다 1씩 커져!",
      look: { L: [6], T: [1, 2, 3], path: [[0, 0], [0, 1], [0, 2]], opts: [8, 9, 10], q: ["8의 오른쪽 칸은 얼마일까?", "q1"], ok: ["맞아! 하나만 더 실으면 돼!", "k1"] },
      duo: { a: { name: "오른쪽 한 칸", btn: "오른쪽", L: [4], T: [2, 3], path: [[0, 0], [0, 1]], add: [1] }, b: { name: "아래 한 칸", btn: "아래쪽", L: [4, 5], T: [2], path: [[0, 0], [1, 0]], add: [1] }, right: 2, ok: ["맞아! 둘 다 하나씩 커져!", "d1"] } },
    { op: "+", ck: BONE, L: [3, 4, 5], T: [2, 3, 4], path: [[2, 0], [1, 1], [0, 2]], ask: 1, opts: [8, 9, 7], start: ["이번에는 오른쪽 위로 가 보자!", "t2"], step: ["과자 하나가 파란 쟁반으로 갔어!", "s2"], got: ["하나 늘고 하나 줄어서 그대로야!", "r2"], tell: "하나 늘고 하나 줄어서 그대로야!",
      look: { L: [5, 6], T: [2, 3], path: [[1, 0], [0, 1]], opts: [9, 7, 8], q: ["8의 오른쪽 위 칸은 얼마일까?", "q2"], ok: ["맞아! 과자가 옮겨 갔을 뿐이야!", "k2"] },
      duo: { a: { name: "비스듬히 아래 한 칸", btn: "비스듬히", L: [5, 6], T: [3, 4], path: [[0, 0], [1, 1]], add: [1, 1] }, b: { name: "오른쪽 한 칸", btn: "오른쪽", L: [5], T: [3, 4], path: [[0, 0], [0, 1]], add: [1] }, right: 0, ok: ["맞아! 옆으로 하나, 아래로 하나 커져!", "d2"] } },
    { op: "×", ck: FLOWER, L: [3], T: [1, 2, 3, 4], path: [[0, 0], [0, 1], [0, 2], [0, 3]], ask: 2, opts: [10, 15, 12], start: ["이번에는 곱하기 3단이야!", "t3"], step: ["세 개 한 묶음이 실렸어!", "s3"], got: ["한 칸 갈 때마다 세 개씩 커져!", "r3"], tell: "한 칸 갈 때마다 한 묶음, 3씩 커져!",
      look: { L: [3], T: [4, 5, 6], path: [[0, 0], [0, 1], [0, 2]], opts: [18, 16, 20], q: ["15의 다음 칸은 얼마일까?", "q3"], ok: ["맞아! 한 묶음만 더 실으면 돼!", "k3"] },
      duo: { a: { name: "2단 한 칸", btn: "2단", L: [2], T: [3, 4], path: [[0, 0], [0, 1]], add: [2] }, b: { name: "5단 한 칸", btn: "5단", L: [5], T: [3, 4], path: [[0, 0], [0, 1]], add: [5] }, right: 1, ok: ["맞아! 묶음이 큰 쪽이 더 커져!", "d3"] } },
    { op: "×", ck: APRI, L: [4], T: [1, 2, 3, 4], path: [[0, 0], [0, 1], [0, 2], [0, 3]], ask: 2, opts: [13, 16, 18], start: ["이번에는 곱하기 4단이야!", "t4"], step: ["네 개 한 묶음이 실렸어!", "s4"], got: ["한 칸 갈 때마다 네 개씩 커져!", "r4"], tell: "한 칸 갈 때마다 한 묶음, 4씩 커져!",
      look: { L: [5], T: [4, 5, 6], path: [[0, 0], [0, 1], [0, 2]], opts: [26, 30, 35], q: ["25의 다음 칸은 얼마일까?", "q4"], ok: ["맞아! 한 묶음만 더 실으면 돼!", "k3"] },
      duo: { a: { name: "3단 두 칸", btn: "3단 두 칸", L: [3], T: [4, 5, 6], path: [[0, 0], [0, 1], [0, 2]], add: [3, 3] }, b: { name: "5단 한 칸", btn: "5단 한 칸", L: [5], T: [4, 5], path: [[0, 0], [0, 1]], add: [5] }, right: 0, ok: ["맞아! 세 개씩 두 번이면 여섯 개야!", "d4"] } }
  ];
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function val(op, a, b) { return op === "+" ? a + b : a * b; }
  function diag(r) { return r.path[0][0] !== r.path[1][0]; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w44-eq"; stage.classList.add("w44-stage", "w44-" + m); return scene; }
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
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }
  function put(n, x, y, w, h) { const s = n.style; s.left = px(x); s.top = px(y); s.width = px(w); s.height = px(h == null ? w : h); }
  // 식: 왼쪽 수는 빨강, 위 수는 파랑(표의 이름 칸·쟁반과 같은 색)
  function sum(op, a, b, v, big) {
    eq.textContent = ""; const c = el("span", "w44-chip"); c.appendChild(el("b", "w44-l", a)); c.appendChild(el("i", "", " " + op + " ")); c.appendChild(el("b", "w44-t", b)); c.appendChild(el("i", "", " = ")); c.appendChild(el("b", "w44-v" + (big ? " hot" : ""), v)); eq.appendChild(c);
  }

  // 내용물은 떠 있어서(absolute) 무대 크기를 바꾸지 않는다. 몇 px 차이로는 다시 맞추지 않는다
  let last = [0, 0];
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  // 화면 나누기: flat = 가로로 눕힌 휴대폰(글은 왼쪽 위, 단추는 오른쪽 아래), wide = 가로가 더 긴 화면
  function area() {
    const W = stage.clientWidth, H = stage.clientHeight; last = [W, H];
    const flat = window.innerHeight <= 480 && window.innerWidth >= 640; return { W: W, H: H, flat: flat, wide: !flat && W >= 640 && W > H * 1.1 };
  }

  /* 표의 한 부분. 이름 칸은 왼쪽이 빨강, 위가 파랑. w·h = 칸 하나를 1 로 본 크기. chips 가 있으면 칸 사이 아래에 "+얼마" 딱지 자리 */
  function makeTable(op, L, T, chips) {
    const root = el("div", "w44-table"), cells = [], lh = [], th = [], tags = [], M = { root: root, cells: cells, w: T.length + 1.3, h: L.length + 1.3 + (chips ? .42 : 0), c: 0 };
    function add(cls, r, c, text) { const n = el("div", "w44-cell " + cls); n.style.setProperty("--r", r); n.style.setProperty("--c", c); n.appendChild(el("b", "", text)); root.appendChild(n); return n; }
    add("corner", 0, 0, op); T.forEach(function (t, i) { th.push(add("top", 0, i + 1, t)); }); L.forEach(function (l, i) { lh.push(add("left", i + 1, 0, l)); });
    L.forEach(function (l, i) { cells.push(T.map(function (t, j) { const n = add("num", i + 1, j + 1, val(op, l, t)); n.v = val(op, l, t); return n; })); });
    if (chips) for (let j = 0; j < T.length - 1; j++) { const g = el("b", "w44-plus off", ""); g.style.setProperty("--c", j + 2); root.appendChild(g); tags.push(g); }
    M.tags = tags;
    M.at = function (p) { return cells[p[0]][p[1]]; };
    M.size = function (c, x, y) { M.c = c; root.style.setProperty("--c1", px(c)); put(root, x, y, M.w * c, M.h * c); };
    M.cover = function (p) { const n = M.at(p); n.firstChild.textContent = ""; n.classList.add("hid"); n.cloth = img(CLOTH, "w44-cloth", "천"); n.appendChild(n.cloth); };
    M.reveal = function (p, back) { const n = M.at(p); if (!n.cloth) return; if (back) { n.firstChild.textContent = ""; n.cloth.classList.remove("up"); n.classList.add("hid"); return; } n.firstChild.textContent = n.v; n.classList.remove("hid"); n.cloth.classList.add("up"); again(n.firstChild, "w44-bump"); };
    // 지금 서 있는 칸과 지나온 칸, 그 줄의 이름 칸에 불을 켠다
    M.light = function (path, i, seen) { cells.forEach(function (r) { r.forEach(function (n) { n.classList.remove("on", "been", "next"); }); }); lh.concat(th).forEach(function (n) { n.classList.remove("on"); }); for (let k = 0; k <= i; k++) if (seen !== false) M.at(path[k]).classList.add("been"); M.at(path[i]).classList.add("on"); lh[path[i][0]].classList.add("on"); th[path[i][1]].classList.add("on"); };
    M.next = function (p) { cells.forEach(function (r) { r.forEach(function (n) { n.classList.remove("next"); }); }); if (p) M.at(p).classList.add("next"); };
    M.tag = function (j, n) { const g = tags[j]; if (!g) return; if (n) { g.textContent = "+" + n; g.classList.remove("off"); again(g, "w44-in"); } else g.classList.add("off"); };
    M.hit = function (e) { for (let i = 0; i < cells.length; i++) for (let j = 0; j < cells[i].length; j++) if (inside(cells[i][j], e, 1)) return [i, j]; return null; };
    M.nudge = function (p) { again(p ? M.at(p) : root, "w44-nudge"); sfx("poke", 0.35); };
    return M;
  }

  /* 과자 짐. 크기 단위 --u = 과자 한 칸.
     pair: 빨간 쟁반(왼쪽 수)과 파란 쟁반(위 수). cols: 한 묶음(k개)이 세로 쟁반 하나, 많아야 most 묶음 */
  function makeLoad(o) {
    const root = el("div", "w44-load"), P = { root: root, u: 0 }, trays = []; let g = 2, rows = 1, bottom = 0, sets = [[], []];
    const cart = o.cart ? img(CART, "w44-cart", "수레") : null; if (cart) root.appendChild(cart);
    function pan(cls) { const n = el("div", "w44-pan " + cls); root.appendChild(n); trays.push(n); return n; }
    function box(n, x, y, w, h) { n.style.setProperty("--x", x.toFixed(3)); n.style.setProperty("--y", y.toFixed(3)); n.style.setProperty("--w", w.toFixed(3)); n.style.setProperty("--h", h.toFixed(3)); }
    function at(c, p) { c.style.setProperty("--x", p[0].toFixed(3)); c.style.setProperty("--y", p[1].toFixed(3)); }
    function cookie(p) { const c = img(o.ck, "w44-ck", "과자"); at(c, p); root.appendChild(c); return c; }
    function from(cell) { const a = cell.getBoundingClientRect(), b = root.getBoundingClientRect(); return [(a.left + a.width / 2 - b.left) / P.u, (a.top + a.height / 2 - b.top) / P.u]; }
    function fly(c, p) { c.classList.add("fly"); void c.offsetWidth; at(c, p); setTimeout(function () { c.classList.remove("fly"); again(c, "w44-land"); }, calm ? 0 : 440); }
    const side = cart ? .3 : 0;
    function slot(s, i) { const w = g + .5, x0 = side + (s ? w + .2 : 0) + .25, r = Math.floor(i / g); return [x0 + .5 + i % g, bottom - .25 - .5 - r]; }
    function cslot(j, i) { return [side + j * 1.42 + .7, bottom - .25 - .5 - i]; }
    P.count = function () { return sets[0].length + sets[1].length; };
    P.grid = function (cols) {
      g = cols; const top = o.k ? 0 : .5; if (o.k) { P.w = o.most * 1.42 - .02 + side * 2; rows = o.k; } else { rows = Math.ceil(o.cap / g); P.w = 2 * (g + .5) + .2 + side * 2; }
      bottom = top + rows + .5; P.h = bottom + (cart ? P.w * .1846 - .06 : 0); if (cart) box(cart, 0, bottom - .06, P.w, P.w * .1846);
      if (!o.k) trays.forEach(function (t, s) { box(t, side + s * (g + .7), top, g + .5, rows + .5); }); else trays.forEach(function (t, j) { box(t, side + j * 1.42, 0, 1.4, rows + .5); });
      sets.forEach(function (S, s) { S.forEach(function (c, i) { at(c, o.k ? cslot(s, i) : slot(s, i)); }); });
    };
    P.size = function (u, x, y) { P.u = u; root.style.setProperty("--u", px(u)); put(root, x, y, P.w * u, P.h * u); };
    P.nudge = function () { again(root, "w44-nudge"); sfx("poke", 0.35); };
    if (!o.k) {
      const tg = [pan("l"), pan("t")].map(function (t, s) { const b = el("b", "w44-num" + (s ? " t" : " l"), ""); t.appendChild(b); return b; });
      function names() { tg.forEach(function (b, s) { if (b.textContent !== String(sets[s].length)) { b.textContent = sets[s].length; again(b, "w44-bump"); } }); }
      P.grid(2); for (let s = 0; s < 2; s++) for (let i = 0; i < o.n[s]; i++) sets[s].push(cookie(slot(s, i))); names();
      P.add = function (cell) { const c = cookie(from(cell)); sets[1].push(c); fly(c, slot(1, sets[1].length - 1)); names(); };
      P.drop = function () { const c = sets[1].pop(); if (c) c.remove(); names(); };
      P.hop = function (a, b) { const c = sets[a].pop(); sets[b].push(c); root.appendChild(c); fly(c, slot(b, sets[b].length - 1)); names(); };
    } else {
      sets = []; P.count = function () { return sets.reduce(function (a, s) { return a + s.length; }, 0); };
      P.grid(1);
      function tray(j, cls) { const t = pan("y " + (cls || "")); box(t, side + j * 1.42, 0, 1.4, o.k + .5); for (let i = 0; i < o.k; i++) { const s = img(o.ck, "w44-ghost"); s.style.setProperty("--i", i); t.appendChild(s); } return t; }
      for (let j = 0; j < o.n; j++) { tray(j); sets.push([]); for (let i = 0; i < o.k; i++) sets[j].push(cookie(cslot(j, i))); }
      // 쟁반 하나가 과자를 다 담은 채 통째로 온다
      P.add = function (cell) {
        const j = sets.length, t = tray(j, "fly"), f = from(cell), S = []; sets.push(S); const dx = f[0] - (side + j * 1.42 + .7), dy = f[1] - (o.k + .5) / 2;
        for (let i = 0; i < o.k; i++) { const c = cookie(cslot(j, i)); c.classList.add("fly"); S.push(c); }
        S.concat(t).forEach(function (n) { n.style.translate = px(dx * P.u) + " " + px(dy * P.u); }); void root.offsetWidth; S.concat(t).forEach(function (n) { n.style.translate = ""; });
        setTimeout(function () { t.classList.remove("fly"); again(t, "w44-land"); S.forEach(function (c) { c.classList.remove("fly"); again(c, "w44-land"); }); }, calm ? 0 : 440);
      };
      P.drop = function () { const S = sets.pop(); if (!S) return; S.forEach(function (c) { c.remove(); }); trays.pop().remove(); };
      // 하나만 실린 모습: 묶음의 나머지 자리가 비어 있다
      P.partial = function (cell) { const j = sets.length; tray(j, "less"); const c = cookie(from(cell)); sets.push([c]); fly(c, cslot(j, 0)); };
    }
    return P;
  }

  function dogs(root, train) {
    const d = img(DOUGH.sit, "why-dog w44-dough", "도우"), r = img(RON.sit, "why-dog small w44-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); (train || root).appendChild(r);
    function pose(n, set, name) { if (n.dataset.pose === name) return; n.dataset.pose = name; n.src = set[name]; n.classList.toggle("cheer", name === "cheer"); }
    return { dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, d: d, r: r,
      // 두 마리가 나란히(가운데 맞춤)
      pair: function (x, w, y, D, wide) { const q = D * .5, s = Math.min(w, wide || D * 2.4), x0 = x + (w - s) / 2; put(d, x0, y - D, D); put(r, x0 + s - q, y - q, q); } };
  }
  // 짐의 쟁반 모양 가운데 과자가 가장 커지는 것을 고른다
  function best(P, o, w, h, most) { let u = 0, gg = 2; (o.k ? [1] : [2, 3]).forEach(function (g) { P.grid(g); const t = Math.min(w / P.w, h / P.h, most || 76); if (t > u + .5) { u = t; gg = g; } }); P.grid(gg); return u; }

  /* 표 + 과자 수레(로니가 민다) + 도우: 만지기·시작·말하기 화면 */
  function makeRoom(r, i0) {
    const root = el("div", "w44-room"), D2 = diag(r), M = makeTable(r.op, r.L, r.T, !D2), train = el("div", "w44-train"), n = r.path.length, stop = r.ask + 1;
    const p0 = r.path[i0], o = r.op === "+" ? { ck: r.ck, cart: true, n: [r.L[p0[0]], r.T[p0[1]]], cap: Math.max(r.L[r.L.length - 1], r.T[r.T.length - 1]) } : { ck: r.ck, cart: true, k: r.L[0], n: r.T[p0[1]], most: r.T[r.path[stop][1]] }, P = makeLoad(o);
    root.appendChild(M.root); root.appendChild(train); train.appendChild(P.root); const paw = img(PAW, "w44-paw", ""); if (!D2) P.root.appendChild(paw); const D = dogs(root, train); stage.appendChild(root);
    const O = { root: root, M: M, P: P, D: D, train: train, i: i0, pitch: 0 };
    O.go = function (i, pull) { O.i = i; train.style.translate = px(i * O.pitch + (pull || 0)) + " 0"; };
    O.fit = function () {
      const z = area(), W = z.W, H = z.H, foot = stage.classList.contains("w44-say") && z.flat ? 62 : z.flat ? 58 : 0;
      // 수레 자리(x, w, 바닥 y, 쓸 높이): 로니 q + 수레 + 앞으로 갈 길
      function lay(x, w, y, h, q, most) { const u = best(P, o, (w - q - 10 * stop) / 1, h, most), cw = P.w * u; O.pitch = Math.min((w - q - cw) / stop, M.c * .9, 90); const x0 = x + (w - q - cw - O.pitch * stop) / 2; put(train, x0, y - Math.max(q, P.h * u), q + cw, Math.max(q, P.h * u)); put(D.r, 0, Math.max(q, P.h * u) - q, q); P.size(u, q - 2, Math.max(q, P.h * u) - P.h * u); }
      if (z.flat) {
        const h = H - foot, x = 270, w = W - x, dh = Math.min(H - 118, 180), q = 70, need = (w - q - 10 * stop); put(D.d, 40, H - dh, dh);
        const c1 = Math.min(D2 ? h / M.h : 60, w * (D2 ? .44 : .5) / M.w), u1 = best(P, o, need - M.w * c1 - 6, h - 4), c2 = Math.min(48, w / M.w), u2 = D2 ? 0 : best(P, o, need, h - M.h * c2 - 6);
        if (u2 > u1) { M.size(c2, x + (w - M.w * c2) / 2, 0); lay(x, w, h, h - M.h * c2 - 6, q); } else { M.size(c1, x, (h - M.h * c1) / 2); lay(x + M.w * c1 + 6, w - M.w * c1 - 6, h - 2, h - 4, q); }
      }
      else if (z.wide) {
        const dw = Math.min(H * .56, 290); put(D.d, 0, H - dw, dw); const x = dw + 14, w = W - x, q = Math.min(dw * .5, 135);
        if (D2) { const c = Math.min((H - 10) / M.h, w * .41 / M.w); M.size(c, x, (H - M.h * c) / 2); lay(x + M.w * c + 10, w - M.w * c - 10, H - 4, H - 20, Math.min(q, 96)); }
        else { const c = Math.min(H * .47 / M.h, w * .8 / M.w, 120); M.size(c, x + (w - M.w * c) / 2 - dw * .12, 4); lay(x, w, H - 4, H - M.h * c - 18, q); }
      } else {
        const big = W > 520;
        if (D2) { const d = Math.min(W * .32, 230), q = d * .5, c = Math.min((W - d - 6) / M.w, H * .53 / M.h, 104); const bx = Math.max(0, (W - d - 10 - M.w * c) / 2); put(D.d, bx, M.h * c - d, d); M.size(c, bx + d + 8, 0); lay(0, W, H - 4 - (H - M.h * c > W * .8 ? (H - M.h * c - W * .8) * .4 : 0), H - M.h * c - 14, q); }
        else { const d = Math.min(Math.max(H * .22, 88), 250), q = Math.max(d * .5, 44), c = Math.min(W / M.w, H * .35 / M.h, 124); M.size(c, (W - M.w * c) / 2, 0); lay(0, W, H - d - 16, H - d - 16 - M.h * c - 8, q, big ? 70 : 60); put(D.d, (W - d) / 2, H - d, d); }
      }
      O.go(O.i);
    };
    cur = O; O.fit(); M.light(r.path, i0); return O;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); const title = el("p", "why-title w44-title", "왜 그럴까?"); title.appendChild(el("b", "", "수 규칙 찾기"));
    const r = R(), O = makeRoom(r, 0); O.M.cover(r.path[r.ask + 1]); sceneBox.appendChild(title);
    O.root.addEventListener("pointerdown", function (e) { if (inside(O.train, e, 0)) O.P.nudge(); else if (inside(O.M.root, e, 0)) O.M.nudge(); });
    button("시작!", "primary", function () { title.remove(); sfx("bark_roni", 0.6); play(); });
  }

  // 한 칸 움직이기(앞으로 +1, 뒤로 -1). 수레가 가고, 과자가 실리고(내려지고), 표의 불이 옮겨 간다
  async function hopTo(O, r, dir, tok, quick) {
    const a = O.i, b = a + dir, p = r.path[b], cell = O.M.at(p), D2 = diag(r), l = r.L[p[0]], t = r.T[p[1]]; O.D.ron("push"); O.train.classList.add("roll"); sfx("whoosh", 0.3); O.go(b); O.M.light(r.path, b); await after(quick ? 180 : 300, tok);
    if (D2) { if (dir > 0) O.P.hop(0, 1); else O.P.hop(1, 0); sfx("pop2", 0.6); }
    else if (dir > 0) { O.P.add(cell); sfx("pop", 0.6); } else { O.P.drop(); sfx("tick", 0.5); }
    await after(460, tok); if (dir > 0) { sfx("note_marimba", 0.5); if (!D2) O.M.tag(a, r.op === "+" ? 1 : r.L[0]); } else if (!D2) O.M.tag(b, 0);
    O.train.classList.remove("roll"); O.D.ron("sit"); if (!cell.classList.contains("hid")) { sum(r.op, l, t, cell.v); again(cell.firstChild, "w44-bump"); }
    await after(180, tok);
  }

  /* 1: 만지기 — 수레를 끌거나 옆 칸을 눌러 한 칸씩 간다. 천 앞에 서면 천 밑의 수를 맞힌다 */
  function play() {
    const r = R(), tok = enter(0, "play"), O = makeRoom(r, 0), M = O.M, P = O.P, D = O.D, D2 = diag(r), goal = r.path[r.ask + 1], btns = []; let phase = "wait", drag = null, said = false, told = 0;
    M.cover(goal); const p0 = r.path[0]; sum(r.op, r.L[p0[0]], r.T[p0[1]], M.at(p0).v);
    say(r.start[0], r.start[1]); D.dough("point"); rest(900, tok).then(function () { ready(); if (D2) say("반짝이는 칸을 눌러 봐!", "tap"); else say("수레를 오른쪽으로 끌어 봐!", "go"); });
    function ready() { phase = "go"; O.root.classList.add("w44-live"); M.next(r.path[O.i + 1]); D.dough("sit"); }
    async function step(dir) {
      if (phase !== "go" || O.i + dir < 0) { O.go(O.i); P.nudge(); return; }
      phase = "move"; told++; O.root.classList.remove("w44-live"); M.next(null); await hopTo(O, r, dir, tok); if (drag) drag.x = drag.now;
      if (dir > 0 && !said) { said = true; const my = told; await heard(tok); say(r.step[0], r.step[1]); if (my !== told) return; }
      if (O.i === r.ask) { phase = "ask"; drag = null; D.dough("wow"); await rest(500, tok); ask(); } else ready();
    }
    function ask() {
      const c = r.path[r.ask + 1]; D.dough("think"); D.ron("peek"); sum(r.op, r.L[c[0]], r.T[c[1]], "?"); again(M.at(goal), "w44-in"); say("숨은 칸에는 무슨 수가 있을까?", "ask"); if (btns.length) return;
      r.opts.forEach(function (v) { const b = button(String(v), "", function () { pick(v, b); }); btns.push(b); });
    }
    let busy = false;
    async function pick(v, b) {
      if (busy) { sfx("poke", 0.3); return; } busy = true; const now = M.at(r.path[r.ask]).v, good = v === M.at(goal).v;
      if (!good) {
        b.disabled = true; btns.forEach(function (x) { x.classList.add("w44-dim"); }); sfx("m_wood", 0.5); again(M.at(goal), "w44-nudge"); D.dough("sit"); D.ron("count");
        if (r.op === "×" && v === now + 1) { P.partial(M.at(goal)); sfx("pop", 0.5); await after(500, tok); await heard(tok); say("어? 한 묶음이 다 안 실렸어!", "part"); await hold(2200, tok); P.drop(); await after(300, tok); }
        else { await hopTo(O, r, -1, tok, true); await heard(tok); if (D2) say("과자는 자리만 옮겼어!", "moved"); else say("방금 간 한 칸을 다시 봐!", "again"); await after(500, tok); await hopTo(O, r, 1, tok); await hold(900, tok); }
        busy = false; btns.forEach(function (x) { x.classList.remove("w44-dim"); }); ask(); return;
      }
      // 깨닫는 순간: 똑같은 만큼 한 번 더 실리고, 천이 걷힌다
      actions.textContent = ""; phase = "done"; sfx("correct", 0.7); D.dough("wow"); await hopTo(O, r, 1, tok); await after(500, tok); await heard(tok);
      M.reveal(goal); sfx("sparkle", 0.7); sfx("fanfare", 0.45); sum(r.op, r.L[goal[0]], r.T[goal[1]], v, true); burst(M.at(goal), 12, [r.ck]); D.dough("cheer"); D.ron("cheer"); say(r.got[0], r.got[1]);
      if (!D2) { for (let j = 0; j < r.T.length - 1; j++) { await after(380, tok); M.tag(j, r.op === "+" ? 1 : r.L[0]); sfx("note_bell", 0.5); } } else for (let j = 0; j < 3; j++) { await after(380, tok); again(M.at(r.path[j]).firstChild, "w44-bump"); sfx("note_bell", 0.5); }
      await rest(700, tok); D.dough("both"); button("눈으로 맞히기 →", "primary", look);
    }
    const need = 44;
    O.root.addEventListener("pointerdown", function (e) {
      if (e.isPrimary === false) return; const c = M.hit(e), t = inside(O.train, e, 8); if (!c && !t) { if (inside(M.root, e, 0)) M.nudge(); return; }
      if (phase === "wait" || phase === "ask" || phase === "done") { if (c) M.nudge(c); else P.nudge(); return; }
      e.preventDefault(); drag = { id: e.pointerId, x: e.clientX, now: e.clientX, y: e.clientY, far: 0, c: c }; try { O.root.setPointerCapture(e.pointerId); } catch (x) {}
    });
    O.root.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return; drag.now = e.clientX; const dx = e.clientX - drag.x; drag.far = Math.max(drag.far, Math.hypot(dx, e.clientY - drag.y)); if (phase !== "go" || (D2 && drag.c)) return;
      if (drag.far > 6) { D.ron(dx >= 0 ? "push" : "sit"); O.train.classList.add("held"); O.go(O.i, Math.max(O.i ? -O.pitch * .6 : 0, Math.min(O.pitch, dx / need * O.pitch * .8))); }
      if (dx > need) { drag.x = e.clientX; drag.went = true; O.train.classList.remove("held"); step(1); } else if (dx < -need && O.i > 0) { drag.x = e.clientX; drag.went = true; O.train.classList.remove("held"); step(-1); }
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ty) {
      O.root.addEventListener(ty, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; O.train.classList.remove("held"); if (phase !== "go") { if (g.far <= 6 && phase === "move") P.nudge(); return; }
        O.go(O.i); D.ron("sit"); if (ty !== "pointerup" || g.went) return;
        const c = M.hit(e), nx = r.path[O.i + 1], pv = r.path[O.i - 1]; if (c && nx && c[0] === nx[0] && c[1] === nx[1]) { step(1); return; } if (c && pv && c[0] === pv[0] && c[1] === pv[1]) { step(-1); return; }
        if (c) { M.nudge(c); return; } if (g.far <= 6) { step(1); return; }
        if (e.clientX > g.x + 6 && !D2) { const my = ++told; heard(tok).then(function () { if (phase === "go" && !drag && my === told) say("조금만 더 끌어 봐!", "bit"); }); } else P.nudge();
      });
    });
  }

  /* 2: 눈으로 맞히기 — 표의 한 부분만 보고 천 밑의 수를 고른다. 짐은 '한 칸에 실린 것'만 보여 준다 */
  function look() {
    const r = R(), q = r.look, tok = enter(1, "look"), D2 = diag(q), n = q.path.length - 1, M = makeTable(r.op, q.L, q.T, !D2), root = el("div", "w44-room"), k = r.op === "+" ? 1 : q.L[0], at = n - 1, goal = q.path[n], ans = M.at(goal).v, btns = []; let busy = false;
    root.appendChild(M.root); const oP = { ck: r.ck, cap: 6, n: [q.L[1], q.T[0]] }, P = D2 ? makeLoad(oP) : null, G = []; if (P) root.appendChild(P.root);
    const cart = D2 ? null : img(CART, "w44-wagon", "수레"); if (cart) root.appendChild(cart); const D = dogs(root); stage.appendChild(root); M.cover(goal); M.light(q.path, at, false);
    function gift(j, part) { const g = makeLoad({ ck: r.ck, k: k, n: 0, most: 1 }); G[j] = g; root.appendChild(g.root); fit(); if (part) g.partial(M.at(q.path[j + 1])); else g.add(M.at(q.path[j + 1])); sfx("pop", 0.6); return g; }
    function toss(j) { if (G[j]) { G[j].root.remove(); G[j] = null; M.tag(j, 0); } }
    function fit() {
      const z = area(), W = z.W, H = z.H; let x = 0, w = W, h = H, side = z.flat;
      if (z.flat) { x = 270; w = W - x; h = H - 58; const dh = Math.min(H - 118, 180); D.pair(0, 262, H, dh, dh * 1.5); }
      else if (z.wide) { const d = Math.min(H * .6, 330); put(D.d, 0, H - d, d); put(D.r, W - d * .5 - 6, H - d * .5, d * .5); x = d + 10; w = W - d * 1.5 - 30; side = D2; }
      else { const d = Math.min(Math.max(H * .24, 88), 300); D.pair(0, W, H, d); h = H - d - 10; }
      if (D2) {
        if (side) { const c = Math.min(h / M.h, w * .46 / M.w, 112); M.size(c, x, (h - M.h * c) / 2); const lw = w - M.w * c - 16, u = best(P, oP, lw, h * .8, 62); P.size(u, x + M.w * c + 16 + (lw - P.w * u) / 2, (h - P.h * u) / 2); }
        else { const c = Math.min(w / M.w, h * .6 / M.h, 112); M.size(c, x + (w - M.w * c) / 2, 0); const u = best(P, oP, w, h - M.h * c - 8, 66); P.size(u, x + (w - P.w * u) / 2, M.h * c + 8 + (h - M.h * c - 8 - P.h * u) / 2); }
      } else {
        if (z.flat && k > 1) {   // 가로 휴대폰: 묶음은 표 오른쪽에 크게
          const c = Math.min(w * .54 / M.w, 64), u = Math.min((h - 12) / (k + .5), (w - M.w * c - 30) / (n * 1.6), 46), gx = x + M.w * c + (w - M.w * c - n * 1.6 * u) / 2; M.size(c, x, (h - M.h * c) / 2); cart.style.display = "none";
          G.forEach(function (g, j) { if (g) { g.grid(1); g.size(u, gx + j * 1.6 * u, (h - g.h * u) / 2); } }); return;
        }
        // 표 한 칸이 c 일 때 과자가 가장 커지는 자리: 칸이 너무 작아지지 않는 선에서 과자를 키운다
        const big = !z.flat && W > 640, kh = k + .5, cw = n * 1.12 + .5, ch = z.flat ? .1 : cw * .1846, c = Math.min(w / M.w, h * (k > 3 ? .5 : k > 1 ? .54 : .56) / M.h, big ? 170 : 128), u = Math.min((h - M.h * c - 8 - ch * c) / kh, c * .98 / 1.42, 104);
        const all = M.h * c + 8 + Math.max(u * kh, big ? c * 1.2 : 0) + ch * c, tx = x + (w - M.w * c) / 2, ty = z.flat ? 0 : Math.max(0, (h - all) / 2), floor = ty + all - ch * c; M.size(c, tx, ty);
        put(cart, tx + c * (2.15 + (n - 1) / 2 - cw / 2), floor - 2, cw * c, cw * c * .1846); cart.style.display = z.flat ? "none" : "";
        G.forEach(function (g, j) { if (g) { g.grid(1); g.size(u, tx + c * (j + 2.15) - g.w * u / 2, floor - g.h * u); } });
      }
    }
    fit(); cur = { fit: fit };
    function askNow() { sum(r.op, q.L[goal[0]], q.T[goal[1]], "?"); say(q.q[0], q.q[1]); D.dough("think"); D.ron("peek"); } askNow();
    root.addEventListener("pointerdown", function (e) { const c = M.hit(e); if (c) M.nudge(c); });
    q.opts.forEach(function (v) {
      const b = button(String(v), "", async function () {
        if (busy) { sfx("poke", 0.3); return; } busy = true;
        if (v !== ans) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w44-dim"); }); sfx("m_wood", 0.5); again(M.at(goal), "w44-nudge"); D.dough("sit"); D.ron("nose");
          if (D2) { P.hop(0, 1); sfx("pop2", 0.6); await after(500, tok); await heard(tok); say("과자는 자리만 옮겼어!", "moved"); await hold(1700, tok); P.hop(1, 0); await after(500, tok); }
          else if (k > 1 && v === M.at(q.path[at]).v + 1) { gift(at, true); await after(500, tok); await heard(tok); say("어? 한 묶음이 다 안 실렸어!", "part"); await hold(2200, tok); toss(at); await after(200, tok); }
          else { toss(0); M.light(q.path, 0, false); await heard(tok); say("앞 칸에서 얼마나 커졌는지 봐!", "see"); await after(450, tok); M.light(q.path, 1, false); gift(0); await after(480, tok); M.tag(0, k); await hold(1500, tok); }
          busy = false; btns.forEach(function (x) { x.classList.remove("w44-dim"); }); askNow(); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("nose"); await heard(tok);
        if (D2) { M.light(q.path, n, false); P.hop(0, 1); sfx("pop2", 0.6); await after(750, tok); }
        else { if (!G[0]) { gift(0); await after(480, tok); M.tag(0, k); await after(350, tok); } M.light(q.path, n, false); gift(at); await after(480, tok); M.tag(at, k); sfx("note_marimba", 0.5); await after(420, tok); }
        M.reveal(goal); sum(r.op, q.L[goal[0]], q.T[goal[1]], ans, true); sfx("sparkle", 0.7); burst(M.at(goal), 10, [r.ck]); D.dough("cheer"); D.ron("cheer"); say(q.ok[0], q.ok[1]); await rest(1000, tok); D.dough("both"); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3: 견주기 — 두 길에서 실리는 과자를 나란히 놓는다 */
  function duo() {
    const r = R(), q = r.duo, tok = enter(2, "duo"), root = el("div", "w44-room"), btns = [], ask = "더 많이 커지는 쪽은 어디일까?"; let busy = false;
    const L = [q.a, q.b].map(function (d) {
      const c = { d: d, root: el("div", "w44-card"), name: el("p", "w44-name", d.name), M: makeTable(r.op, d.L, d.T, false), lane: el("div", "w44-lane"), cart: img(CART, "w44-wagon", "수레"), n: d.add.reduce(function (a, b) { return a + b; }, 0) }; c.root.appendChild(c.name); c.root.appendChild(c.M.root); c.root.appendChild(c.cart); c.root.appendChild(c.lane); root.appendChild(c.root);
      d.path.slice(1).forEach(function (p) { c.M.cover(p); }); if (d.L.length > 1 && d.T.length > 1) { c.M.at([0, 1]).firstChild.textContent = ""; c.M.at([1, 0]).firstChild.textContent = ""; } c.M.light(d.path, 0, false); return c;
    });
    const D = dogs(root); stage.appendChild(root); D.dough("think"); D.ron("peek");
    const cols = Math.max(L[0].M.w, L[1].M.w), rows = Math.max(L[0].M.h, L[1].M.h), wideN = Math.max.apply(null, q.a.add.concat(q.b.add)), trays = Math.max(q.a.add.length, q.b.add.length);
    function fit() {
      const z = area(), W = z.W, H = z.H, gap = 10; let bx = 0, by = 0, bw = W, bh = H, sideBy = z.wide || z.flat || W > 640;
      if (z.flat) { const dh = Math.min(H - 118, 180); D.pair(0, 262, H, dh, dh * 1.5); bx = 270; bw = W - 270; bh = H - 58; }
      else if (z.wide) { const d = Math.min(H * .44, 250); put(D.d, 0, H - d, d); put(D.r, W - d * .5 - 4, H - d * .5, d * .5); bx = d * .94; bw = W - bx - d * .5 - 8; }
      else { const d = Math.min(Math.max(H * .2, 84), 270); D.pair(0, W, H, d); bh = H - d - 12; }
      // 짐 크기(과자 한 칸 = 1): 쟁반 여백까지. 여러 쟁반은 수레 위에 나란히
      const w = sideBy ? (bw - gap) / 2 : bw, h = sideBy ? bh : (bh - gap) / 2, nm = z.wide || (W > 640 && !z.flat) ? 44 : 28, ih = h - nm - 10, per = Math.min(wideN, 3), pile = trays > 1 && per > 2 && !z.flat, lw1 = Math.max((pile ? 1 : trays) * (per + .6), 2.6), lh1 = pile ? trays * 1.55 : Math.ceil(wideN / 3) + .5, cartH = .1846;
      // 나란한 표는 그 아래에 수레, 위아래로 놓인 표는 그 옆에 수레. 표 칸과 과자가 고루 커지는 크기를 고른다
      const under = sideBy; let c = 28, u = 0, top = 0;
      for (let t = 28; t <= 124; t += 2) { const v = under ? Math.min((w - 12) / lw1, (ih - rows * t - 8) / (lh1 + lw1 * cartH), 96) : Math.min((w - cols * t - 26) / lw1, ih / (lh1 + lw1 * cartH), 96), sc = Math.min(t * .62, v); if (cols * t <= w - 12 && rows * t <= ih && sc > top) { top = sc; c = t; u = v; } }
      const lw = lw1 * u, lh = lh1 * u, ch = lw * cartH;
      L.forEach(function (k, i) {
        put(k.root, bx + (sideBy ? i * (w + gap) : 0), by + (sideBy ? 0 : i * (h + gap)), w, h); k.root.style.setProperty("--nm", px(nm)); k.lane.style.setProperty("--u", px(u));
        const tw = k.M.w * c, th = k.M.h * c, sp = under ? 0 : Math.max(8, (w - cols * c - lw) / 3), lx = under ? (w - lw) / 2 : w - sp - lw, floor = under ? h - ch - 2 : nm + (ih + Math.max(rows * c, lh + ch)) / 2 - ch;
        k.M.size(c, under ? (w - tw) / 2 : sp + (cols * c - tw) / 2, under ? nm + 4 + (rows * c - th) / 2 : nm + 4 + (ih - th) / 2); k.lane.classList.toggle("pile", pile); put(k.lane, lx, floor - lh, lw, lh); put(k.cart, lx, floor - 2, lw, ch);
      });
    }
    cur = { fit: fit }; fit(); say(ask, "which");
    root.addEventListener("pointerdown", function (e) { if (!busy) L.forEach(function (c) { if (inside(c.root, e, 0)) c.M.nudge(); }); });
    async function ride() {
      const n = Math.max(q.a.add.length, q.b.add.length);
      for (let i = 0; i < n; i++) {
        const two = diag(q.a) && q.a.add.length === 2;   // 비스듬히 = 옆으로 하나 + 아래로 하나, 한 번에 간다
        L.forEach(function (c) { const k = c.d.add[i]; if (!k) return; c.M.light(c.d.path, two ? 1 : i + 1, false); const t = el("div", "w44-gift"); for (let j = 0; j < k; j++) t.appendChild(img(r.ck, "", "과자")); c.lane.appendChild(t); const a = c.M.at(c.d.path[two ? 1 : i + 1]).getBoundingClientRect(), b = t.getBoundingClientRect(); t.style.translate = px(a.left + a.width / 2 - b.left - b.width / 2) + " " + px(a.top + a.height / 2 - b.top - b.height / 2); void t.offsetWidth; t.classList.add("go"); t.style.translate = "0 0"; });
        sfx("pop", 0.6); await after(800, tok); sfx("note_marimba", 0.5);
      }
    }
    function back() { L.forEach(function (c) { c.lane.textContent = ""; c.M.light(c.d.path, 0, false); }); sfx("tick", 0.5); }
    [q.a.btn, q.b.btn, "같아"].forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) { sfx("poke", 0.3); return; } busy = true;
        if (i !== q.right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w44-dim"); }); D.dough("sit"); D.ron("nose"); sfx("m_wood", 0.5); L.forEach(function (c) { again(c.cart, "w44-nudge"); }); await heard(tok); say("과자를 실어 볼게, 잘 봐!", "try"); await after(400, tok); await ride(); await hold(1700, tok); back(); busy = false; btns.forEach(function (x) { x.classList.remove("w44-dim"); }); say(ask, "which"); D.dough("think"); D.ron("peek"); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("nose"); await heard(tok); await ride(); await after(300, tok);
        L.forEach(function (c, j) { if (q.right === 2 || q.right === j) c.root.classList.add("win"); c.d.path.slice(1).forEach(function (p) { c.M.reveal(p); }); const t = el("b", "w44-cnt", "+" + c.n); c.name.appendChild(t); again(t, "w44-in"); });
        D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(L[q.right % 2].lane, 10, [r.ck]); say(q.ok[0], q.ok[1]); await rest(1200, tok); D.dough("both"); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 표나 수레를 톡 누르면 마지막 한 칸을 다시 간다 */
  function tell() {
    const r = R(), tok = enter(3, "say"), end = r.ask + 1, O = makeRoom(r, end), g = r.path[end]; let busy = false; sum(r.op, r.L[g[0]], r.T[g[1]], O.M.at(g).v); if (!diag(r)) for (let j = 0; j < r.T.length - 1; j++) O.M.tag(j, r.op === "+" ? 1 : r.L[0]);
    O.D.dough("think"); O.D.ron("count"); say("왜 그럴까? 말해 줘!", "tell");
    O.root.addEventListener("pointerdown", async function (e) { if (!inside(O.train, e, 6) && !inside(O.M.root, e, 0)) return; if (busy) { sfx("poke", 0.3); return; } busy = true; await hopTo(O, r, -1, tok, true); await after(400, tok); await hopTo(O, r, 1, tok); O.D.ron("count"); busy = false; });
    actions.appendChild(el("p", "why-note w44-note", "어른에게: “" + r.tell + "”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const l = el("a", "why-btn w44-map", "지도로"); l.href = "./"; actions.appendChild(l);
    // 앞 단추를 톡톡 누르던 손에 딸려 나가지 않게: kit 의 새 단추와 같은 0.6초
    const born = Date.now(); let until = born + 600; l.addEventListener("click", function (e) { const now = Date.now(); if (!calm && now < until) { e.preventDefault(); until = Math.min(now + 600, born + 1800); } });
    K.finish(); O.fit();
  }

  intro();
})();
