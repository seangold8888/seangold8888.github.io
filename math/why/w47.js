/* 47주: 2학년 돌아보기 2 · 도형과 재기. 길이도, 넓이도, 시간도 '같은 크기의 한 칸이 몇 번 들어가나'를 세는 같은 일이다.
   작은 칸으로는 여러 번, 큰 칸으로는 적게. 재는 물건은 그대로다. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w47\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 47, voice: "voice/w47/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp", both: "art/w22-dough-both.webp", walk: "art/w17-dough-walk.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", count: "art/w23-ronnie-count.webp?v=2", nose: "art/w20-ronnie-nose.webp", peek: "art/w18-ronnie-peek.webp", cheer: "art/w15-ronnie-wow.webp", walk: "art/ronnie-run.webp" };
  const PAW = "art/w02-paw.webp";
  // 재는 칸. s = 작은 칸 몇 개 길이인가, h = 높이(작은 칸 폭을 1 로), c = 세는 말
  const U = {
    shell: { s: 1, h: .895, name: "조개", c: "번", art: "art/shell-pink.webp" }, bone: { s: 2, h: .808, name: "뼈다귀", c: "번", art: "art/w21-bone.webp" },
    sq: { s: 1, h: 1, name: "네모", c: "장", art: "art/w14-square.webp" }, tri: { s: 1, h: 1, name: "세모", c: "장", art: "art/w14-tri.webp" },
    small: { s: 1, h: 1.4, name: "작은 칸", c: "칸", art: "art/w20-scarf.webp" }, big: { s: 5, h: 1.4, name: "큰 칸", c: "칸", art: "art/w21-rope-red.webp" },
    ron: { s: 1, h: 1, name: "로니", c: "걸음", art: PAW }, dough: { s: 3, h: 1.25, name: "도우", c: "걸음", art: PAW }
  };
  const OBJ = { log: { art: "art/w20-log.webp", r: .172 }, train: { art: "art/w20-train.webp", r: .235 } };
  // 한 판. order = 먼저 재는 칸, 나중에 재는 칸. k = 큰 칸 하나에 작은 칸 몇. n = 작은 칸으로 몇
  // duo.right: 0 위, 1 아래, 2 같아
  const ROUNDS = [
    { kind: "line", obj: "log", n: 8, k: 2, order: ["shell", "bone"], start: ["조개를 통나무 끝부터 놓아 봐!", "t1"], one: ["조개로는 여덟 번 들어갔어!", "b1"], turn: ["이번에는 뼈다귀로 재 봐!", "u1"], two: ["뼈다귀로는 네 번 들어갔어!", "c1"], claim: ["로니는 여덟 번이 더 길대. 정말일까?", "l1"], no: "더 길어", show: ["두 줄을 나란히 맞대 볼게!", "w1"], got: ["뼈다귀 하나에 조개 두 개! 길이는 그대로야!", "g1"], tell: "뼈다귀 하나가 조개 두 개라서 조개는 8번이야!",
      look: { kind: "line", obj: "train", n: 6, k: 2, order: ["shell", "bone"], opts: [12, 3, 6], ans: 3, q: ["조개로 여섯 번이면 뼈다귀로는?", "q1"], hint: ["뼈다귀 하나에 조개가 두 개야!", "h1"], ok: ["맞아! 두 개씩 묶으니까 세 번이야!", "k1"] },
      duo: { a: ["bone", 5], b: ["shell", 8], right: 0, q: ["어느 쪽이 더 길까?", "e1"], ok: ["맞아! 뼈다귀 다섯은 조개 열 개야!", "d1"] } },
    { kind: "area", cols: 3, rows: 2, n: 6, k: 2, order: ["sq", "tri"], start: ["네모로 쟁반을 빈틈없이 덮어 봐!", "t2"], one: ["네모 여섯 장으로 다 덮었어!", "b2"], turn: ["이번에는 세모로 덮어 봐!", "u2"], two: ["세모로는 열두 장이 들었어!", "c2"], claim: ["로니는 열두 장이 더 넓대. 정말일까?", "l2"], no: "더 넓어", show: ["세모 밑에 뭐가 있나 볼게!", "w2"], got: ["네모 하나에 세모 두 장! 넓이는 그대로야!", "g2"], tell: "네모 하나가 세모 두 장이라서 세모는 12장이야!",
      look: { kind: "area", cols: 2, rows: 2, n: 4, k: 2, order: ["sq", "tri"], opts: [4, 2, 8], ans: 8, q: ["네모 네 장이면 세모로는 몇 장?", "q2"], hint: ["네모 하나에 세모가 두 장이야!", "h2"], ok: ["맞아! 두 장씩 네 번이라서 여덟 장이야!", "k2"] },
      duo: { a: ["sq", 3], b: ["tri", 6], right: 2, q: ["어느 쪽이 더 넓을까?", "e2"], ok: ["맞아! 네모 하나가 세모 두 장이라서 같아!", "d2"] } },
    { kind: "time", n: 20, k: 5, order: ["big", "small"], start: ["긴바늘이 12에서 4까지 갔어!", "t3"], open: ["지나온 길을 쭉 펴 볼게!", "o3"], go: ["큰 칸을 길 끝부터 놓아 봐!", "n3"], one: ["큰 칸으로는 네 칸이야!", "b3"], turn: ["이번에는 작은 칸으로 재 봐!", "u3"], two: ["작은 칸으로는 스무 칸, 20분이야!", "c3"], claim: ["로니는 스무 칸이 더 긴 시간이래. 정말일까?", "l3"], no: "더 길어", show: ["두 줄을 나란히 맞대 볼게!", "w1"], got: ["큰 칸 하나에 작은 칸 다섯! 시간은 그대로야!", "g3"], roll: ["재던 줄을 시계에 감아 볼게!", "r3"], tell: "큰 칸 하나에 작은 칸이 다섯이라서 20분이야!",
      look: { kind: "time", n: 10, k: 5, order: ["big", "small"], opts: ["2분", "12분", "10분"], ans: "10분", q: ["긴바늘이 2에 왔어. 몇 분일까?", "q3"], hint: ["큰 칸 하나에 작은 칸이 다섯이야!", "h3"], ok: ["맞아! 다섯 칸씩 두 번이라서 10분이야!", "k3"] },
      duo: { a: ["small", 25], b: ["big", 6], right: 1, q: ["어느 쪽이 더 오래 지났을까?", "e3"], ok: ["맞아! 큰 칸이 여섯 개라서 30분이야!", "d3"] } },
    { kind: "walk", n: 12, k: 3, order: ["ron", "dough"], start: ["로니랑 산책길을 걸어 봐!", "t4"], one: ["로니는 열두 걸음 걸었어!", "b4"], turn: ["이번에는 도우랑 걸어 봐!", "u4"], two: ["우리 도우는 네 걸음 만에 왔어!", "c4"], claim: ["로니는 열두 걸음이 더 멀다고 해. 정말일까?", "l4"], no: "더 멀어", show: ["두 줄을 나란히 맞대 볼게!", "w1"], got: ["도우의 한 걸음에 로니는 세 걸음! 길은 그대로야!", "g4"], tell: "도우 한 걸음이 로니 세 걸음이라서 로니는 12걸음이야!",
      look: { kind: "walk", n: 15, k: 3, order: ["dough", "ron"], opts: [5, 15, 8], ans: 15, q: ["우리 도우가 다섯 걸음이면 로니는?", "q4"], hint: ["도우 한 걸음에 로니는 세 걸음이야!", "h4"], ok: ["맞아! 세 걸음씩 다섯 번, 열다섯 걸음이야!", "k4"] },
      duo: { a: ["dough", 3], b: ["ron", 8], right: 0, q: ["누가 더 멀리 갔을까?", "e4"], ok: ["맞아! 도우 세 걸음은 로니 아홉 걸음이야!", "d4"] } }
  ];
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(2) + "px"; }
  function put(n, x, y, w, h) { const s = n.style; s.left = px(x); s.top = px(y); s.width = px(w); s.height = px(h == null ? w : h); }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w47-eq"; stage.classList.add("w47-stage", "w47-" + m); sceneBox.dataset.k = R().kind; return scene; }
  // 틀린 답을 보여 주는 동안에도 다시 고를 수 있다: 새로 고르면(fresh) 앞에서 보여 주던 일은 그 자리에서 멈춘다
  let turn = 0;
  function fresh(tok) { return { s: tok, t: ++turn }; }
  function ok(tok) { return typeof tok === "object" ? tok.s === scene && tok.t === turn : tok === scene; }
  function reopen(tok, fn) { setTimeout(function () { if (ok(tok)) fn(); }, calm ? 850 : 1700); }
  function dim(btns, on) { btns.forEach(function (x) { x.classList.toggle("w47-dim", on); }); }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (ok(tok)) res(); }); }); }
  let talkEnd = 0;   // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  // "두 개" 같은 짧은 말이 줄 끝에서 갈라지지 않게 묶는다
  const TIE = /(한|두|세|네|다섯|여섯|여덟|아홉|열|열두|열다섯|스무|큰|작은|몇) (?=(개|장|번|칸|걸음|분))/g;
  function say(p) { msg.classList.toggle("w47-long", p[0].length > 23); K.say(p[0].replace(TIE, "$1\u00a0"), p[1]); talkEnd = Date.now() + 7500; }
  function talking() { return !!(line && !line.paused && !line.ended && !line.error); }
  function heard(tok) {
    return new Promise(function (res) {
      (function look() {
        if (!ok(tok)) return;
        if (talking() && Date.now() < talkEnd + (line.currentTime > 0 ? 8000 : 0)) { setTimeout(look, 60); return; }
        setTimeout(function () { if (!ok(tok)) return; if (talking() && line.currentTime > 0 && Date.now() < talkEnd + 8000) look(); else res(); }, 160);
      })();
    });
  }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  // 보여 준 것을 볼 시간: 움직임 줄임 화면에서도 정말로 기다린다
  function hold(ms, tok) { return new Promise(function (res) { setTimeout(function () { if (ok(tok)) res(); }, calm ? ms / 2 : ms); }).then(function () { return heard(tok); }); }
  function tween(ms, tok, fn) {
    return new Promise(function (res) {
      if (calm) { fn(1); if (ok(tok)) res(); return; } const t0 = performance.now();
      (function f() { if (!ok(tok)) return; const p = Math.min(1, (performance.now() - t0) / ms); fn(p < .5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p)); if (p < 1) requestAnimationFrame(f); else res(); })();
    });
  }
  function within(n, x, y, pad) { const r = n.getBoundingClientRect(); return x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad; }
  // 잰 수: "조개 8번 · 뼈다귀 4번"
  function chip(parts, hot) {
    eq.textContent = ""; const c = el("span", "w47-chip"); parts.forEach(function (p, i) { if (i) c.appendChild(el("i", "", "·")); const b = el("b", "w47-v" + (hot === i ? " hot" : ""), U[p[0]].name + " "); b.appendChild(el("em", "", p[1])); b.appendChild(document.createTextNode(U[p[0]].c)); c.appendChild(b); }); eq.appendChild(c);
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

  // 칸 하나. 그림의 투명한 가장자리를 빼고 폭이 딱 s 칸이 되게 한다. i = 몇 번째인가(세모는 둘이 한 네모, 작은 칸은 진하고 옅은 무늬가 번갈아)
  function cell(kind, i) {
    const u = U[kind], c = el("div", "w47-cell " + kind + (i % 2 ? " odd" : "")); c.dataset.i = i;
    if (kind === "ron" || kind === "dough") c.appendChild(img(PAW, "", "발자국")); else if (kind === "tri") c.appendChild(img(i % 2 ? "art/w14-tri-big.webp" : u.art, "", u.name)); else if (kind !== "big" && kind !== "small") c.appendChild(img(u.art, "", u.name)); return c;
  }
  // 큰 칸 하나와 작은 칸 k 개를 맞댄 작은 판(눈으로 맞히기에서 크기 관계를 보여 준다)
  function makeKey(big, small, k) {
    const root = el("div", "w47-key"), b = cell(big, 0), S = []; root.appendChild(b); for (let i = 0; i < k; i++) { const c = cell(small, i); S.push(c); root.appendChild(c); }
    const sq = big === "sq"; let w = U[big].s, h = U[big].h + U[small].h;
    return { root: root, b: b, size: function (x, y, bw, bh) {
      if (sq) { const tall = bh > bw * .8; w = tall ? 1 : 2.15; h = tall ? 2.15 : 1; } const p = 14, u = Math.min((bw - p * 2) / w, (bh - p * 2) / h), W = w * u + p * 2, H = h * u + p * 2; put(root, x + (bw - W) / 2, y + (bh - H) / 2, W, H); put(b, p, p, U[big].s * u, U[big].h * u);
      S.forEach(function (c, i) { if (sq) put(c, p + (w - 1) * u, p + (h - 1) * u, u, u); else put(c, p + i * u, p + U[big].h * u, u, U[small].h * u); });
    }, bump: function () { [b].concat(S).forEach(function (c) { again(c, "w47-bump"); }); } };
  }

  /* 시계와, 시계 둘레로 휘는 줄. 줄은 곧은 그림을 잘게 잘라 휘어 그린다: t = 0 곧게, t = 1 시계에 감긴다. 한 칸은 늘 6도 */
  function makeClock() {
    const root = el("div", "w47-clock"), nums = [], S = el("i", "w47-arm short"), L = el("i", "w47-arm long"); root.appendChild(img("art/w08-clock.webp", "w47-face", "시계"));
    for (let i = 1; i <= 12; i++) { const b = el("b", "w47-n" + (i % 3 ? "" : " main"), i), a = i * Math.PI / 6; b.style.left = (50 + 32.5 * Math.sin(a)).toFixed(2) + "%"; b.style.top = (50 - 32.5 * Math.cos(a)).toFixed(2) + "%"; root.appendChild(b); nums.push(b); }
    S.appendChild(img("art/w08-hand-short.webp", "", "짧은바늘")); L.appendChild(img("art/w08-hand-long.webp", "", "긴바늘")); root.appendChild(S); root.appendChild(L);
    const C = { root: root, m: 0, set: function (m) { C.m = m; L.style.rotate = m * 6 + "deg"; S.style.rotate = 240 + m / 2 + "deg"; root.dataset.m = Math.round(m); nums.forEach(function (b, i) { b.classList.toggle("on", Math.abs((i + 1) % 12 * 5 - m) < .5); }); },
      at: function (x, y, d) { put(root, x - d / 2, y - d / 2, d); root.style.setProperty("--d", px(d)); } };
    C.set(0); return C;
  }
  const TEX = { big: "art/w21-rope-red.webp", small: "art/w20-scarf.webp", path: "art/w21-ruler.webp" }, texImg = {};
  Object.keys(TEX).forEach(function (k) { const i = new Image(); i.src = TEX[k]; texImg[k] = i; });
  // 곧은 줄 하나를 미리 그려 둔다. 한 작은 칸 = 40, 높이 = 56
  function strip(kind, n) {
    const c = document.createElement("canvas"), g = c.getContext("2d"), t = texImg[kind]; c.width = n * 40; c.height = 56; if (!t.complete || !t.naturalWidth) return null;
    if (kind === "path") g.drawImage(t, 0, 0, c.width, 56);
    else if (kind === "big") for (let i = 0; i < n / 5; i++) { const x = i * 200; g.drawImage(t, 0, 0, 30, 108, x, 0, 16, 56); g.drawImage(t, 30, 0, 370, 108, x + 16, 0, 168, 56); g.drawImage(t, 770, 0, 30, 108, x + 184, 0, 16, 56); }
    else for (let i = 0; i < n; i++) g.drawImage(t, i % 2 ? 72 : 138, 2, 62, 130, i * 40, 0, 40, 56);
    return c;
  }
  function makeBend(n) {
    const cv = el("canvas", "w47-bend"), g = cv.getContext("2d"), src = {}, B = { cv: cv, n: n, show: {}, t: 1 };
    function get(k) { return src[k] || (src[k] = strip(k, n)); }
    // p = { x, y, L } 곧은 줄의 왼쪽 아래 끝과 길이, rows = { 이름: [바닥에서 얼마나 위, 높이] }. q = 감긴 자리 { cx, cy, R, rows }
    B.draw = function (t, p, q) {
      B.t = t; cv.dataset.t = t; const W = stage.clientWidth, H = stage.clientHeight, D = Math.min(window.devicePixelRatio || 1, 2); if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); } g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.shadowColor = "transparent";
      const TH = n * Math.PI / 30, f3 = 1 - Math.pow(1 - t, 3), mix = function (a, b) { return a + (b - a) * f3; }, Lg = mix(p.L, TH * q.R), rho = t > .002 ? Lg / (t * TH) : 1e6, y0 = mix(p.y, q.cy - q.R), top = mix(p.rows.big[0] + p.rows.big[1], q.rows.big[0] + q.rows.big[1]);
      // 휘는 동안에도 줄 끝이 화면 밖이나 로니 얼굴에 닿지 않게 왼쪽으로 비킨다
      const reach = t > .002 ? (rho + top) * Math.sin(Math.min(TH * t, Math.PI / 2)) : p.L, x0 = Math.min(mix(p.x, q.cx), mix(p.lim, q.lim) - reach);
      Object.keys(B.show).forEach(function (k) {
        const s = get(k), m = B.show[k]; if (!s || !m) return; const v = mix(p.rows[k][0], q.rows[k][0]), h = mix(p.rows[k][1], q.rows[k][1]), len = Lg * m / n, st = Math.max(1, len / Math.ceil(len / 2)), wide = 1 + (v + h) / rho;
        for (let a = 0; a < len - .01; a += st) { const w = Math.min(st, len - a), f = (a + w / 2) / rho; g.save(); if (t > .002) { g.translate(x0 + rho * Math.sin(f), y0 + rho - rho * Math.cos(f)); g.rotate(f); } else g.translate(x0 + a + w / 2, y0); const dw = w * wide + (a + w < len - .01 ? .7 : 0); g.drawImage(s, a / Lg * s.width, 0, Math.max(.5, w / Lg * s.width), 56, -w * wide / 2, -v - h, dw, h); g.restore(); }
      });
    };
    return B;
  }

  function dogs(root) {
    const d = img(DOUGH.sit, "why-dog w47-dough", "도우"), r = img(RON.sit, "why-dog small w47-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r);
    function pose(n, set, name) { if (n.dataset.pose === name) return; n.dataset.pose = name; n.src = set[name]; n.classList.toggle("cheer", name === "cheer"); }
    return { dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, d: d, r: r };
  }

  /* 재는 자리. q = 판 또는 눈으로 맞히기의 한 문제. 위에서부터 물건 · 먼저 잰 줄 · 나중에 잰 줄(넓이는 쟁반 위에 겹쳐 놓는다)
     o.done = 두 줄 다 놓인 채로, o.key = 크기 관계 판을 둔다 */
  function makeRoom(q, o) {
    o = o || {}; const root = el("div", "w47-room"), kind = q.kind, isT = kind === "time", isA = kind === "area", isW = kind === "walk", kinds = q.order, rows = [[], []], O = { root: root, rows: rows, u: 0, joined: false, wx: 0 };
    const lane = el("div", "w47-lane"); root.appendChild(lane);
    const obj = isA ? el("div", "w47-tray") : isW ? el("div", "w47-road") : isT ? img(TEX.path, "w47-obj", "긴바늘이 지나온 길") : img(OBJ[q.obj].art, "w47-obj", "재는 물건"); lane.appendChild(obj);
    const home = isW && !o.key ? img("art/w06-home.webp", "w47-home", "집") : null; if (home) root.insertBefore(home, lane);
    const ghost = el("div", "w47-ghost"); lane.appendChild(ghost); const e1 = el("i", "w47-end"), e2 = el("i", "w47-end"); if (!isA) { lane.appendChild(e1); lane.appendChild(e2); }
    const clock = isT ? makeClock() : null, bend = isT ? makeBend(q.n) : null; if (isT) { root.appendChild(clock.root); root.appendChild(bend.cv); }
    const sup = isW || o.key || o.done ? null : el("div", "w47-sup"); if (sup) root.appendChild(sup);
    const small = U[kinds[0]].s > U[kinds[1]].s || kinds[0] === "sq" ? 1 : 0, key = o.key ? makeKey(kinds[1 - small], kinds[small], q.k) : null; if (key) root.appendChild(key.root);
    const D = dogs(root); stage.appendChild(root); O.D = D; O.clock = clock; O.bend = bend; O.obj = obj; O.sup = sup; O.key = key; O.lane = lane; O.small = small;
    O.total = function (p) { return p === small ? (isA ? q.n * q.k : q.n) : (isA ? q.n : q.n / q.k); };
    O.count = function (p) { return rows[p].filter(Boolean).length; };
    // 칸 자리(lane 안 좌표)
    let G = null;
    O.slot = function (p, i) {
      const u = O.u, k = kinds[p]; if (isA) { const c = k === "tri" ? i >> 1 : i; return { x: G.bx + (c % q.cols) * u, y: G.by + Math.floor(c / q.cols) * u, w: u, h: u }; }
      return { x: i * U[k].s * u, y: G.ry[p] - (p && O.joined ? G.gap : 0), w: U[k].s * u, h: G.rh[p] };
    };
    function seat(c, s) { put(c, s.x, s.y, s.w, s.h); }
    O.next = function (p) { const n = O.total(p); for (let i = 0; i < n; i++) if (!rows[p][i]) return i; return -1; };
    O.place = function (p, i, quiet) { const c = cell(kinds[p], i); rows[p][i] = c; seat(c, O.slot(p, i)); if (p) c.classList.add("two"); lane.appendChild(c); if (!quiet) again(c, "w47-land"); return c; };
    O.take = function (p) { rows[p].forEach(function (c) { if (c) c.remove(); }); rows[p] = []; };
    O.ghost = function (p) { const i = p == null ? -1 : O.next(p); ghost.textContent = ""; if (i < 0) { ghost.classList.remove("on"); return; } ghost.appendChild(cell(kinds[p], i)); seat(ghost, O.slot(p, i)); ghost.classList.add("on"); };
    O.join = function (on) { O.joined = on; rows[1].forEach(function (c, i) { if (c) seat(c, O.slot(1, i)); }); lane.classList.toggle("met", on); };
    // 큰 칸 i 와 그 밑의 작은 칸들
    O.group = function (i) { const a = [rows[1 - small][i]]; for (let j = 0; j < q.k; j++) a.push(rows[small][i * q.k + j]); return a.filter(Boolean); };
    O.gid = 0; O.hush = function () { lane.querySelectorAll(".up,.lit").forEach(function (c) { c.classList.remove("up", "lit"); }); return ++O.gid; };
    O.groups = async function (tok, ms, most) {
      const n = most || O.total(1 - small), id = O.hush();
      for (let i = 0; i < n; i++) {
        if (O.gid !== id) return;
        const g = O.group(i); sfx("note_marimba", .55);
        if (isA) { g[0].classList.add("lit"); g.slice(1).forEach(function (c) { c.classList.add("up"); }); await after(ms * 1.3, tok); if (O.gid !== id) return; g.slice(1).forEach(function (c) { c.classList.remove("up"); }); g[0].classList.remove("lit"); await after(ms * .3, tok); }
        else { g.forEach(function (c) { again(c, "w47-bump"); }); await after(ms, tok); }
      }
    };
    O.supply = function (p) {
      if (!sup) return; sup.textContent = ""; sup.classList.toggle("off", p == null); if (p == null) return; const k = kinds[p]; sup.appendChild(img("art/w02-basket.webp", "w47-bk", "바구니")); sup.k = k; const n = k === "big" ? 1 : k === "bone" || k === "sq" ? 2 : 3; for (let i = 0; i < n; i++) { const c = cell(k, i); c.pn = n; sup.appendChild(c); } sup.appendChild(img("art/w02-basket-front.webp", "w47-bk", "")); O.stock();
    };
    // 바구니 속 칸은 놓일 칸과 같은 크기(너무 크면 바구니에 맞춘다)
    O.stock = function () { if (!sup || !sup.k) return; const k = sup.k, w0 = U[k].s * O.u, h0 = (isT ? G.rh[0] : U[k].h * O.u), W = sup.clientWidth, H = sup.clientHeight, bh = W * .452, f = Math.min(1, W * .78 / w0, (H - bh * .35) / h0), w = w0 * f, h = h0 * f; sup.querySelectorAll(".w47-cell").forEach(function (c, i) { const span = Math.min(W * .74 - w, (c.pn - 1) * w * .8); put(c, W / 2 - w / 2 + (c.pn > 1 ? (i / (c.pn - 1) - .5) * span : 0), Math.max(0, H - bh * .62 - h * .72), w, h); }); };
    // 걷는 강아지: 방금 디딘 칸 위에 선다
    O.walker = null; O.walk = function (p) { O.walker = p; if (p != null) { const n = kinds[p]; (n === "ron" ? D.ron : D.dough)("walk"); } D.r.classList.toggle("front", p != null && kinds[p] === "ron"); D.d.classList.toggle("front", p != null && kinds[p] === "dough"); O.fit(); };
    function seatWalker() { const k = kinds[O.walker], n = k === "ron" ? D.r : D.d, s = k === "ron" ? G.wd * .5 : G.wd, c = O.count(O.walker), sz = U[k].s * O.u, N = q.n * O.u / sz, a = Math.max(G.flat ? s * .42 : s * .5 - G.lx, -.5 * sz), b = Math.min(q.n * O.u - s * .42, (N - .5) * sz), x = a + (b - a) * c / N;   // 길 앞에서 떠나 걸음마다 똑같이 나아간다
      put(n, G.lx + x - s / 2, G.ly + G.oy + G.oh * .55 - s, s); }
    O.stepTo = seatWalker;

    function rowsAt(u, f) {   // f = 세로 휴대폰에서 산책길 칸을 위아래로 늘이는 배   // 줄 배치. 반환: 물건 높이, 줄 높이, 틈
      const tm = isT ? function (v) { return Math.max(v, stage.clientHeight > 420 ? 26 : 20); } : function (v) { return v; }; return { oh: isW ? u * 1.1 * Math.min(f, 1.4) : isT ? tm(u * 1.2) : q.n * u * OBJ[q.obj].r, rh: [tm(U[kinds[0]].h * u * f), tm(U[kinds[1]].h * u * f)], gap: Math.max(12, u * .22) };
    }
    O.fit = function () {
      const z = area(), W = z.W, H = z.H; let x = 0, y = 0, w = W, h = H, sx, sy, sw, sh, full, dh;   // 재는 자리(x, y, w, h), 바구니나 관계 판 자리(s*), 시계가 다 차지할 자리(full)
      if (z.flat) {
        dh = Math.min(H - 118, isW && !key ? 148 : 166); const q2 = dh * .5; put(D.d, 2, H - dh, dh); put(D.r, 2 + dh, H - q2, q2); x = 262; w = W - x - 4; h = H - 58; full = [x, 0, w, h]; sw = 126; sh = 58; sx = x + w / 2 - sw / 2; sy = H - 60;
        if (key) { sw = isW ? 128 : Math.min(160, w * .32); sh = isA ? 110 : 130; sx = x + w - sw; sy = (h - sh) / 2; w -= sw + 10; full = [x, 0, w, h]; }
      } else if (z.wide) {
        dh = isW ? Math.min(H * .44, 230) : Math.min(H * .52, 270); const q2 = dh * .5;
        if (isW && !key) { put(D.d, 0, H - dh, dh); put(D.r, dh, H - q2, q2); x = dh * 1.5 + 12; w = W - x - 6; h = H - 8; }
        else { put(D.d, 0, H - dh, dh); put(D.r, W - q2, H - q2, q2); x = dh * .94 + 8; w = W - x - (o.done || isA ? q2 + 6 : 6); sh = key ? 150 : Math.max(122, q2); h = o.done ? H - 6 : H - sh - 8; sw = key ? 300 : 236; sx = x + (w - sw) / 2; sy = H - sh; }
        full = [x, 0, W - x - q2 - 4, o.done || !key ? H : h];
      } else {
        dh = Math.min(Math.max(H * (isA || isT ? .26 : isW && !key ? .36 : .33), 84), W * (isW && !key ? .5 : .43), isW && !key ? 250 : 300); const q2 = Math.max(dh * .5, 42); put(D.d, 0, H - dh, dh); put(D.r, W - q2, H - q2, q2); h = H - dh - 8; sw = Math.min(W - dh - q2 - 4, key ? 280 : 200); sh = Math.min(dh, key ? 150 : 128); sx = dh + (W - dh - q2 - sw) / 2; sy = H - sh; full = [0, 0, W, h];
        // 길이 재기: 바구니를 줄과 강아지 사이에 크게 둔다
        const band = q.kind === "line" && sup && H >= 380; if (band) { dh = Math.min(H * .36, W * .5, 300); sw = Math.min(W * .6, 260); sh = Math.min(H * .23, 170); sx = (W - sw) / 2; sy = H - dh - sh - 4; h = (O.off ? H - dh : sy) - 6; }
        if (o.done || band || (isW && !key)) { const s = Math.min(W, dh * 2), q2 = dh * .5, x0 = (W - s) / 2; put(D.d, x0, H - dh, dh); put(D.r, x0 + s - q2, H - q2, q2); }
      }
      G = { wd: 0, flat: z.flat };
      if (isA) { const b = Math.min(h * .07, 20), u = O.u = Math.min((w - b * 2) / q.cols, (h - b * 2) / q.rows, 190); G.bx = G.by = b; G.lx = x + (w - u * q.cols) / 2 - b; G.ly = y + (h - u * q.rows) / 2 - b; put(lane, G.lx, G.ly, u * q.cols + b * 2, u * q.rows + b * 2); put(obj, 0, 0, u * q.cols + b * 2, u * q.rows + b * 2); obj.style.setProperty("--b", px(b)); }
      else {
        w -= 14; x += 7; let u = w / q.n, m, need, ld = 0; const top = isT ? Math.min(h * .42, 120) : isW && !key ? Math.min(dh, h * (z.flat ? .56 : .42)) : 0;
        const cap = isT ? 60 : 130, tall = function () { m = rowsAt(u, f); need = m.oh + m.rh[0] + m.rh[1] + m.gap; return need + (isW && top ? top - m.oh * .55 : top ? top + 8 : 0) <= h; }; let f = 1; u = Math.min(u, cap);
        if (isW && !z.flat && !z.wide) for (f = 1.7; f > 1 && !tall();) f = Math.max(1, f - .1);
        while (!tall() && u >= 6) u -= .25;
        O.u = u; G.oh = m.oh; G.rh = m.rh; G.gap = m.gap; G.lx = x + (w - q.n * u) / 2;
        let oy = 0; if (isW && top) { G.wd = Math.min(dh, h - need + m.oh * .5, 250); oy = 0; G.ly = y + G.wd - m.oh * .55 + Math.max(0, (h - need - G.wd + m.oh * .55) / 2); } else if (isT) G.ly = y + h - need; else G.ly = y + (h - need) / 2;
        G.oy = oy; G.ry = [oy + m.oh, oy + m.oh + m.rh[0] + m.gap]; put(lane, G.lx, G.ly, q.n * u, need); put(obj, 0, oy, q.n * u, m.oh); [e1, e2].forEach(function (e, i) { put(e, i ? q.n * u + 2 : -6, G.ry[0] - 6, 4, m.rh[0] + m.rh[1] + 12); });
        if (home) { const s = Math.min(G.wd * 1.15, 210, G.ly + m.oh * .1); put(home, Math.min(W - s, G.lx + q.n * u - G.wd * .21 - s * .8), G.ly + m.oh * .1 - s, s); }
        if (isT) {
          const d0 = Math.min(h - need - 8, w * .6, 300), th = .17, fx = full[0], fw = full[2], fh = full[3], R1 = Math.min((fw - 8) / 2.36, (fh - 6) / 2.36);
          O.p0 = { cx: x + w / 2, cy: y + (h - need - 8) / 2, d: d0 }; O.p1 = { cx: fx + (fw - 2.34 * R1) / 2 + R1, cy: (fh - 2.34 * R1) / 2 + 1.34 * R1, d: 2 * R1 };
          O.P = { lim: Math.min(W - 2, G.lx + q.n * u + 1), x: G.lx, y: G.ly + need, L: q.n * u, rows: { path: [need - m.oh, m.oh], big: [m.rh[1] + m.gap, m.rh[0]], small: [0, m.rh[1]] } }; O.PJ = { lim: O.P.lim, x: G.lx, y: G.ly + need - m.gap, L: q.n * u, rows: { path: [need - m.oh - m.gap, m.oh], big: [m.rh[1], m.rh[0]], small: [0, m.rh[1]] } };
          O.Q = { lim: Math.min(W - 2, fx + fw - 6), cx: O.p1.cx, cy: O.p1.cy, R: R1, rows: { path: [0, th * R1], small: [0, th * R1], big: [th * R1, th * R1] } }; O.bendTo(O.t);
        }
      }
      rows.forEach(function (r, p) { r.forEach(function (c, i) { if (c) seat(c, O.slot(p, i)); }); }); if (ghost.classList.contains("on")) O.ghost(O.pass); if (sup) { put(sup, sx, sy, sw, sh); O.stock(); } if (key) key.size(sx, sy, sw, sh); if (O.walker != null && G.wd) seatWalker();
    };
    // 시간: t = 1 이면 줄이 시계에 감긴 큰 시계, 0 이면 시계는 위에 작게, 줄은 곧게
    O.t = 1; O.bendTo = function (t) { O.t = t; const a = O.p0, b = O.p1, m = function (k) { return a[k] + (b[k] - a[k]) * t; }; clock.at(m("cx"), m("cy"), m("d")); bend.draw(t, O.joined ? O.PJ : O.P, O.Q); lane.classList.toggle("hide", t > 0); bend.cv.classList.toggle("hide", t === 0); };
    cur = O; O.fit(); return O;
  }
  // place 는 자리 계산(G)이 끝난 뒤에만 쓸 수 있다: 채워 둔 채 시작하는 방은 빈 방을 만들고 나서 채운다
  function filled(q, o) { const O = makeRoom(q, { key: o.key, done: o.done }); if (!(q.kind === "time" && o.key)) for (let i = 0; i < O.total(0); i++) O.place(0, i, true); if (o.done) { for (let i = 0; i < O.total(1); i++) O.place(1, i, true); } return O; }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); const title = el("p", "why-title w47-title", "왜 그럴까?"); title.appendChild(el("b", "", "도형과 재기")); const O = makeRoom(R()); if (R().kind !== "time") O.supply(0); sceneBox.appendChild(title);
    O.root.addEventListener("pointerdown", function (e) { if (within(O.sup, e.clientX, e.clientY, 0)) { again(O.sup, "w47-nudge"); sfx("poke", .35); } });
    button("시작!", "primary", function () { title.remove(); sfx("bark_roni", .6); play(); });
  }

  /* 1: 만지기 — 바구니의 칸을 끌어다 놓거나 톡 누르면 끝에서부터 착 붙는다. 다 재면 다른 칸으로 다시 잰다 */
  function play() {
    const r = R(), tok = enter(0, "play"), O = makeRoom(r), D = O.D, isT = r.kind === "time", isW = r.kind === "walk", isA = r.kind === "area"; let phase = "wait", pass = 0, drag = null, held = null, bitAt = 0, bit = false; O.pass = 0;
    function count() { const a = [[r.order[0], O.count(0)]]; if (pass) a.push([r.order[1], O.count(1)]); chip(a, pass); }
    function open(p) { pass = O.pass = p; phase = "go"; O.supply(p); O.ghost(p); O.root.classList.add("w47-live"); count(); }
    (async function () {
      if (isT) {
        D.dough("point"); O.bend.show = { path: 0 }; O.bendTo(1); say(r.start); await after(500, tok); await tween(1900, tok, function (v) { O.clock.set(20 * v); O.bend.show.path = 20 * v; O.bendTo(1); }); sfx("note_bell", .5); await rest(300, tok);
        say(r.open); await after(300, tok); sfx("whoosh", .4); await tween(1500, tok, function (v) { O.bendTo(1 - v); }); await rest(200, tok); D.dough("sit"); O.clock.set(0); open(0); say(r.go);
      } else { D.dough("point"); if (isW) O.walk(0); open(0); say(r.start); }
    })();
    // 한 칸 놓기
    function lay(i) {
      if (phase !== "go") return false; if (i == null) i = O.next(pass); if (i < 0 || O.rows[pass][i]) return false; O.place(pass, i); if (bit) { bit = false; msg.textContent = (pass ? r.turn : r.go || r.start)[0]; } if (!(isW && pass)) D.dough("sit"); sfx(isW ? (pass ? "tap" : "pop2") : "pop", .55); if (isT) O.clock.set(O.count(pass) * U[r.order[pass]].s); if (isW) O.stepTo(); count();
      if (O.next(pass) < 0) { phase = "wait"; O.ghost(null); drop(); O.root.classList.remove("w47-live"); full(); } else O.ghost(pass); return true;
    }
    async function full() {
      await after(350, tok); sfx("sparkle", .6); O.supply(null); if (pass && r.kind === "line") { O.off = true; O.fit(); } if (isW) { (pass ? D.dough : D.ron)("cheer"); } else D.dough("wow"); await heard(tok);
      if (!pass) { say(r.one); await rest(900, tok); D.dough("point"); if (isW) { D.ron("sit"); O.walk(1); } if (isT) O.clock.set(0); say(r.turn); open(1); }
      else { say(r.two); await rest(900, tok); if (isW) { D.dough("sit"); O.walk(null); } ask(); }
    }
    let busy = false, btns = [];
    function ask() {
      D.dough("think"); D.ron("count"); say(r.claim); if (btns.length) return;
      btns = [button(r.no, "", function () { pick(true, btns[0]); }), button("똑같아", "", function () { pick(false); })];
    }
    async function pick(wrong, b) {
      if (busy) { sfx("poke", .3); return; } busy = true; const tk = fresh(tok); O.hush(); if (!isA) O.join(false); D.ron("nose");
      if (wrong) {
        // 누르자마자 보여 주고, 물음이 끝나면 말하면서 한 번 더 보여 준다. 그사이에도 곧 다시 고를 수 있다
        b.disabled = true; dim(btns, true); sfx("m_wood", .5); D.dough("point"); reopen(tk, function () { busy = false; dim(btns, false); }); const late = talking(), ms = isA ? 330 : 260;
        if (late) { if (!isA) O.join(true); O.groups(tk, ms); await heard(tk); O.hush(); if (!isA) { O.join(false); await after(250, tk); } }
        say(r.show); if (!isA) O.join(true); await O.groups(tk, ms); await hold(700, tk); O.join(false); ask(); return;
      }
      // 깨닫는 순간: 두 줄이 맞닿아 끝이 똑같고, 큰 칸 하나 밑에 작은 칸들이 딱 들어앉는다
      actions.textContent = ""; sfx("correct", .7); D.dough("wow"); await after(450, tk); await heard(tk); O.join(true); if (!isA) sfx("m_wood", .6); await after(500, tk); say(r.got); await O.groups(tk, Math.max(150, 1900 / O.total(1 - O.small)));
      if (isT) { await rest(200, tk); say(r.roll); await after(300, tk); O.bend.show = { big: 20, small: 20 }; sfx("whoosh", .45); O.clock.set(0); await tween(1900, tk, function (v) { O.clock.set(20 * v); O.bendTo(v || .001); }); O.bendTo(1); O.clock.set(20); }
      sfx("sparkle", .7); sfx("fanfare", .45); burst(isT ? O.clock.root : O.lane, 12, ["art/w20-heart.webp", "art/w20-bone.webp"]); D.dough("cheer"); D.ron("cheer"); await rest(800, tk); D.dough("both"); button("눈으로 맞히기 →", "primary", look);
    }
    function drop() { if (held) { held.remove(); held = null; } drag = null; }
    function hot(x, y) { return within(O.lane, x, y, 14) || (O.sup && within(O.sup, x, y, 8)) || (isW && within(pass ? D.d : D.r, x, y, 6)); }
    // 끄는 손이 지나간 자리: 다음 칸 자리에 들어오면 착 붙는다(넓이는 빈자리 어디든)
    const G2 = 26;
    function over(x, y) {
      const b = O.lane.getBoundingClientRect(), px0 = x - b.left, py = y - b.top;
      if (isA) { const n = O.total(pass); for (let i = 0; i < n; i++) { if (O.rows[pass][i]) continue; const s = O.slot(pass, i), dx = px0 - s.x, dy = py - s.y; if (dx > 0 && dy > 0 && dx < s.w && dy < s.h && (r.order[pass] !== "tri" || (i % 2 ? dx > dy : dx <= dy))) return i; } return -1; }
      const i = O.next(pass); if (i < 0) return -1; const s = O.slot(pass, i); return px0 > (i ? s.x : -s.w * .3) && px0 < s.x + s.w && py > s.y - G2 && py < s.y + s.h + G2 ? i : -1;
    }
    O.root.addEventListener("pointerdown", function (e) {
      if (e.isPrimary === false || drag) return; const h = hot(e.clientX, e.clientY); if (phase !== "go") { if (h) { again(O.lane, "w47-nudge"); sfx("poke", .35); } return; } if (!h) return;
      e.preventDefault(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, base: e.clientX, far: 0, n: 0, one: isA && within(O.sup, e.clientX, e.clientY, 8) };   // 쟁반: 바구니에서 끌면 한 장, 쟁반 위를 쓸면 여러 장
      try { O.root.setPointerCapture(e.pointerId); } catch (x) {}
    });
    O.root.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); if (drag.far <= 8 || phase !== "go") return;
      if (isW) { const th = Math.max(20, U[r.order[pass]].s * O.u * .8); while (drag && phase === "go" && e.clientX - drag.base > th) { drag.base += th; drag.n++; lay(); } return; }
      const s = O.slot(pass, Math.max(0, O.next(pass))); if (!held) { held = cell(r.order[pass], 0); held.classList.add("held"); O.root.appendChild(held); } const b = O.root.getBoundingClientRect(); put(held, e.clientX - b.left - s.w / 2, e.clientY - b.top - s.h * .7, s.w, s.h);
      const n = Math.ceil(Math.hypot(e.clientX - drag.lx, e.clientY - drag.ly) / 6), ax = drag.lx, ay = drag.ly; drag.lx = e.clientX; drag.ly = e.clientY;
      for (let k = 1; k <= n && drag && !drag.one && phase === "go"; k++) { const i = over(ax + (e.clientX - ax) * k / n, ay + (e.clientY - ay) * k / n); if (i >= 0) { drag.n++; lay(i); } }
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ty) {
      O.root.addEventListener(ty, async function (e) {
        if (!drag || e.pointerId !== drag.id) return; const g = drag; drop(); if (phase !== "go" || ty !== "pointerup") return;
        if (g.far <= 8) { const i = isA ? over(e.clientX, e.clientY) : -1; if (r.order[pass] === "small" && O.count(1) >= 5) { const p = pass; for (let k = 0; k < 5 && pass === p && phase === "go"; k++) { lay(); await after(70, tok); } } else lay(i < 0 ? null : i); return; }   // 작은 칸은 한 묶음을 손으로 놓은 뒤에는 다섯씩
        if (g.n) return; if (!(isW && e.clientX <= g.x) && within(O.lane, e.clientX, e.clientY, 20)) { const i = isA ? over(e.clientX, e.clientY) : -1; lay(i < 0 ? null : i); return; }
        again(isW ? O.lane : O.sup, "w47-nudge"); sfx("poke", .35); if (Date.now() - bitAt > 4000 && !isW) { bitAt = Date.now(); await heard(tok); if (phase === "go" && !drag) { say(["조금만 더 가까이 놓아 봐!", "bit"]); bit = true; } }
      });
    });
  }

  /* 2: 눈으로 맞히기 — 한쪽 칸으로 잰 수와, 큰 칸·작은 칸의 크기 관계만 보고 다른 칸으로 잰 수를 고른다 */
  function look() {
    const r = R(), q = r.look, tok = enter(1, "look"), isT = q.kind === "time", isA = q.kind === "area", O = filled(q, { key: true }), D = O.D, btns = [], big = 1 - O.small, k = q.k; let busy = false, shown = false;
    function askNow() { if (isT) O.clock.set(q.n); else chip([[q.order[0], O.total(0)], [q.order[1], "?"]], 1); say(q.q); D.dough("think"); D.ron("peek"); }
    // 한 묶음(큰 칸 하나 = 작은 칸 k 개)을 보여 준다
    function pack(i) {
      sfx("pop", .55); O.key.bump(); if (isT) { O.bend.show = { big: (i + 1) * 5, small: (i + 1) * 5 }; O.bendTo(1); return; }
      if (big === 1) O.place(1, i); else for (let j = 0; j < k; j++) O.place(1, i * k + j); if (!isA) O.group(i).forEach(function (c) { again(c, "w47-bump"); });
    }
    function clearPack(quiet) { shown = false; if (isT) { O.bend.show = {}; O.bendTo(1); } else { O.take(1); } if (!quiet) sfx("tick", .4); }
    askNow();
    O.root.addEventListener("pointerdown", function (e) { if (within(O.key.root, e.clientX, e.clientY, 0) || within(O.lane, e.clientX, e.clientY, 0)) { O.key.bump(); sfx("poke", .35); } });
    q.opts.forEach(function (v) {
      const b = button(String(v), "", async function () {
        if (busy) { sfx("poke", .3); return; } busy = true; const tk = fresh(tok); if (shown) clearPack(true);
        if (v !== q.ans) { b.disabled = true; dim(btns, true); sfx("m_wood", .5); D.dough("point"); D.ron("nose"); shown = true; pack(0); reopen(tk, function () { busy = false; dim(btns, false); }); if (talking()) { await heard(tk); O.key.bump(); } say(q.hint); await hold(1400, tk); clearPack(); askNow(); return; }
        actions.textContent = ""; sfx("correct", .7); D.dough("wow"); D.ron("nose"); await after(300, tk); const n = q.n / (isA ? 1 : k); for (let i = 0; i < n; i++) { pack(i); await after(480, tk); }
        await heard(tk); if (!isT) chip([[q.order[0], O.total(0)], [q.order[1], O.total(1)]], 1); else chip([["big", 2], ["small", 10]], 1); O.join(!isA && !isT); sfx("sparkle", .7); burst(isT ? O.clock.root : O.lane, 10, ["art/w20-heart.webp", "art/w20-bone.webp"]); D.dough("cheer"); D.ron("cheer"); say(q.ok); await rest(1000, tk); D.dough("both"); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3: 견주기 — 처음에는 칸 하나씩만 보인다. 놓아 보면 두 줄이 같은 자리에서 시작해 어디까지 가는지 보인다 */
  function duo() {
    const r = R(), q = r.duo, tok = enter(2, "duo"), root = el("div", "w47-room"), btns = [], isT = r.kind === "time", isA = r.kind === "area", max = Math.max(units(q.a), units(q.b)); let busy = false, runId = 0;
    function units(d) { return isA ? (d[0] === "tri" ? d[1] / 2 : d[1]) : U[d[0]].s * d[1]; }
    const L = [q.a, q.b].map(function (d) { const c = { k: d[0], n: d[1], big: U[d[0]].s > 1 || d[0] === "sq", root: el("div", "w47-card"), name: el("p", "w47-name", U[d[0]].name + " " + d[1] + U[d[0]].c), lane: el("div", "w47-run"), clock: isT ? makeClock() : null, main: [], sub: [] }; c.root.appendChild(c.name); c.track = el("div", isA ? "w47-tray" : "w47-road"); c.root.appendChild(c.track); if (isT) c.root.appendChild(c.clock.root); c.root.appendChild(c.lane); root.appendChild(c.root); c.s = c.big ? (L0(d[0])) : null; return c; });
    function L0(k) { return r.order[0] === k ? r.order[1] : r.order[0]; }
    const D = dogs(root); stage.appendChild(root);
    function seat(c, n, i, sub) { const kd = sub ? c.s : c.k, w = U[kd].s * c.u, h = c.hh[sub ? 1 : 0]; put(n, (kd === "tri" ? i >> 1 : i) * w, sub ? (isA ? c.off : c.hh[0] + 3) : c.off, w, h); }   // 넓이는 밑에 덧놓지 않고 네모 위에 세모를 겹쳐 덮는다
    function fit() {
      const z = area(), W = z.W, H = z.H, gap = 10; let bx = 0, bw = W, bh = H;
      const sit = function (d) { const s = Math.min(W, d * 2), x0 = (W - s) / 2; put(D.d, x0, H - d, d); put(D.r, x0 + s - d / 2, H - d / 2, d / 2); };
      if (z.flat) { const dh = Math.min(H - 118, 166); put(D.d, 2, H - dh, dh); put(D.r, 2 + dh, H - dh / 2, dh / 2); bx = 262; bw = W - 266; bh = H - 58; }
      else if (z.wide) { const d = Math.min(H * .42, 226); put(D.d, 0, H - d, d); put(D.r, W - d / 2, H - d / 2, d / 2); bx = d * .92; bw = W - bx - d / 2 - 4; }
      else { const d = Math.min(Math.max(H * .27, 84), W * .45, 300); sit(d); bh = H - d - 12; }
      // 이름 자리: 위(보통), 왼쪽(넓은 카드의 넓이 견주기), 시계 옆(좁은 화면의 시간). 두 줄(칸과 그 밑에 맞댄 작은 칸)이 카드를 채우게 한다
      let h = (bh - gap) / 2; const nm = z.flat ? 26 : W > 640 ? 46 : W < 330 ? 28 : 32, side = isT && bw >= 480, by = isT && !side, left = isA && bw >= 440, kd = L.map(function (c) { return U[c.k].h + (c.big && !isA ? U[c.s].h : 0); }), kmax = Math.max(kd[0], kd[1]), pad = z.flat || W < 330 ? 8 : 12;
      const tm = isT ? Math.max(16, Math.min(h * (by ? .15 : .2), 60)) : 0, cd = !isT ? 0 : side ? Math.min(h - 14, 210) : h - tm * 2 - 3 - pad * 2 - 14, ln = left ? nm * 3.6 : 0, lw = bw - 32 - (side ? cd + 8 : 0) - ln, top = left ? 0 : by ? cd + 8 : nm;
      const u = isT ? lw / max : Math.min(lw / max, (h - top - 3 - pad * 2 - (left ? 6 : 4)) / kmax, 170), tall = isT ? tm * 2 + 3 : kmax * u + 3; let y0 = 0;
      // 길이로만 정해지는 줄은 카드 높이를 줄 높이에 맞추고, 남는 자리는 강아지에게 준다
      if (!isT) { const h1 = Math.min(h, top + tall + pad * 2 + (z.wide ? 44 : 22)); if (!z.flat && !z.wide) sit(Math.min(H - h1 * 2 - gap - 14, W * .5, 300)); else y0 = Math.max(0, bh - h1 * 2 - gap) / 2; h = h1; }
      L.forEach(function (c, i) {
        put(c.root, bx, y0 + i * (h + gap), bw, h); c.root.style.setProperty("--nm", px(nm)); c.u = u; c.hh = isT ? [tm, tm] : [U[c.k].h * u, c.big ? U[c.s].h * u : 0]; c.off = c.big && !isA ? 0 : (tall - c.hh[0]) / 2;
        if (isT) c.clock.at(8 + cd / 2, side ? h / 2 : 6 + cd / 2, cd);
        const lx = side ? cd + 18 : left ? ln + (bw - ln - max * u) / 2 : (bw - max * u) / 2, ly = top + (h - top - tall) / 2 + (left || by ? 0 : 2), b = isA ? pad : 8; put(c.lane, lx, ly, max * u, tall); put(c.track, lx - b, ly - b, max * u + b * 2, tall + b * 2); if (isA) c.track.style.setProperty("--b", px(pad));
        c.name.style.left = left ? px(ln / 2 + 8) : side ? px(cd + 18 + lw / 2) : by ? px(cd + 8 + (bw - cd - 8) / 2) : "50%"; c.name.style.top = left ? px((h - nm) / 2) : by ? px(6 + (cd - nm) / 2) : "4px";
        c.main.forEach(function (n, j) { seat(c, n, j, false); }); c.sub.forEach(function (n, j) { seat(c, n, j, true); });
      });
    }
    function add(c, sub) { const a = sub ? c.sub : c.main, n = cell(sub ? c.s : c.k, a.length); a.push(n); seat(c, n, a.length - 1, sub); if (sub) n.classList.add("sub"); c.lane.appendChild(n); again(n, "w47-land"); }
    cur = { fit: fit }; fit(); L.forEach(function (c) { add(c); }); function askNow() { say(q.q); D.dough("think"); D.ron("peek"); } askNow();
    root.addEventListener("pointerdown", function (e) { if (!busy) L.forEach(function (c) { if (within(c.root, e.clientX, e.clientY, 0)) { again(c.root, "w47-nudge"); sfx("poke", .35); } }); });
    // 두 줄을 끝까지 놓고, 큰 칸 밑에는 작은 칸을 맞대 놓는다
    async function run(ms, tok) {
      const id = ++runId, n = Math.max(L[0].n, L[1].n), st = ms / n; for (let i = 1; i < n; i++) { L.forEach(function (c) { if (c.main.length < c.n && i <= Math.ceil(c.n * i / n)) { if (i >= n * c.main.length / c.n) add(c); if (isT) c.clock.set(c.main.length * U[c.k].s); } }); if (i % (isT ? 3 : 1) === 0) sfx("pop", .4); await after(st, tok); if (runId !== id) return; }
      L.forEach(function (c) { while (c.main.length < c.n) add(c); if (isT) c.clock.set(units([c.k, c.n]) % 60); }); await after(120, tok); if (runId !== id) return; const c = L[0].big ? L[0] : L[1], m = isA ? c.n * 2 : units([c.k, c.n]); for (let i = 0; i < m; i++) { add(c, true); if (isA) { sfx("pop", .4); await after(ms / 9, tok); if (runId !== id) return; } } sfx("note_marimba", .55);
    }
    function back(quiet) { runId++; L.forEach(function (c) { c.main.splice(1).concat(c.sub.splice(0)).forEach(function (n) { n.remove(); }); if (isT) c.clock.set(0); }); if (!quiet) sfx("tick", .5); }
    [U[q.a[0]].name, U[q.b[0]].name, "같아"].forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) { sfx("poke", .3); return; } busy = true; const tk = fresh(tok); if (L[0].main.length + L[1].main.length > 2) back(true); D.ron("nose");
        if (i !== q.right) {
          b.disabled = true; dim(btns, true); D.dough("point"); sfx("m_wood", .5); reopen(tk, function () { busy = false; dim(btns, false); }); if (talking()) { run(900, tk); await heard(tk); back(true); }
          say(["하나씩 놓아 볼게, 잘 봐!", "try"]); await run(1300, tk); await hold(900, tk); back(); askNow(); return;
        }
        actions.textContent = ""; sfx("correct", .7); D.dough("wow"); await run(1500, tk); await rest(300, tk);
        L.forEach(function (c, j) { if (q.right === 2 || q.right === j) c.root.classList.add("win"); if (isT) { const t = el("b", "w47-cnt", units([c.k, c.n]) + "분"); c.name.appendChild(t); } }); D.dough("cheer"); D.ron("cheer"); sfx("sparkle", .7); burst(L[q.right % 2].lane, 10, ["art/w20-heart.webp", "art/w20-bone.webp"]); say(q.ok); await rest(1200, tk); D.dough("both"); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 물건을 톡 누르면 큰 칸 하나에 작은 칸 몇 개인지 다시 보여 준다 */
  function tell() {
    const r = R(), tok = enter(3, "say"), isT = r.kind === "time", O = filled(r, { done: true }); let busy = false; if (isT) { O.bend.show = { big: 20, small: 20 }; O.clock.set(20); }
    O.join(r.kind !== "area"); if (isT) O.bendTo(1); chip([[r.order[0], O.total(0)], [r.order[1], O.total(1)]], -1); O.D.dough("think"); O.D.ron("count"); say(["왜 그럴까? 말해 줘!", "tell"]);
    O.root.addEventListener("pointerdown", async function (e) { if (!within(isT ? O.clock.root : O.lane, e.clientX, e.clientY, 10)) return; if (busy) { sfx("poke", .3); return; } busy = true; if (isT) { sfx("whoosh", .4); await tween(900, tok, function (v) { O.bendTo(1 - v); }); await O.groups(tok, 260); await tween(1100, tok, function (v) { O.bendTo(v || .001); }); O.bendTo(1); } else await O.groups(tok, 280); busy = false; });
    actions.appendChild(el("p", "why-note w47-note", "어른에게: “" + r.tell + "”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const l = el("a", "why-btn w47-map", "지도로"); l.href = "./"; actions.appendChild(l);
    // 앞 단추를 톡톡 누르던 손에 딸려 나가지 않게: kit 의 새 단추와 같은 0.6초
    const born = Date.now(); let until = born + 600; l.addEventListener("click", function (e) { const now = Date.now(); if (!calm && now < until) { e.preventDefault(); until = Math.min(now + 600, born + 1800); } });
    K.finish(); O.fit();
  }

  intro();
})();
