/* 42주: 표로 정리하기. 뒤섞인 물건을 제자리에서 하나씩 눌러 발자국 도장을 찍으면 그 물건은 얌전히 멈추고 표의 칸이 1 커진다.
   안 센 것만 폴짝 뛰니까 빠뜨리지 않고, 표의 세 수를 더하면 도장 수와 딱 맞는다. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w42\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 42, voice: "voice/w42/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", count: "art/w23-ronnie-count.webp?v=2", peek: "art/w18-ronnie-peek.webp", oops: "art/w12-ronnie-oops.webp", cheer: "art/w15-ronnie-wow.webp" };
  const PAW = "art/w02-paw.webp", BONE = "art/cookie-bone.webp", HEART = "art/cookie-heart.webp", FLOWER = "art/w24-cookie-flower.webp", MINT = "art/w07-cookie-mint.webp";
  const NAME = {}; NAME[BONE] = "뼈다귀 과자"; NAME[HEART] = NAME[MINT] = "하트 과자"; NAME[FLOWER] = "꽃 과자"; NAME["art/shell-pink.webp"] = "분홍 조개"; NAME["art/shell-blue.webp"] = "파란 조개"; NAME["art/w02-acorn.webp"] = "도토리"; NAME["art/w22-hat-yellow.webp"] = "모자"; NAME["art/w22-sock-blue.webp"] = "양말";
  const DY = {}; DY[BONE] = "-17%"; DY[HEART] = DY[MINT] = "-4%";   // 그림 위쪽이 비어 있는 만큼 올린다
  // 한 판: n = 물건 수. guess = 로니가 눈으로 센 두 수 / wrote = 로니가 먼저 적은 표 / done = 이미 도장이 찍힌 종류
  // look: sum 모두 몇 개, blank 빈칸, check 표가 맞나(table = 적힌 표). duo: tables 둘 가운데 맞는 표, 또는 깔개 둘(same). right: 0 왼쪽, 1 오른쪽, 2 같아
  const ROUNDS = [
    { bg: "kitchen", mat: "tray", kinds: [BONE, HEART, FLOWER], n: [4, 3, 5], guess: [11, 13], say: ["로니가 11개랬다가 13개라고 했어!", "g1"], look: { t: "sum", n: [3, 4, 2], opts: ["7개", "10개", "9개"], right: "9개" }, duo: { n: [4, 3, 3], tables: [[4, 3, 3], [4, 4, 3]], right: 0 } },
    { bg: "beach", mat: "mat", kinds: ["art/shell-pink.webp", "art/shell-blue.webp", "art/w02-acorn.webp"], n: [5, 2, 6], guess: [12, 14], say: ["로니가 12개랬다가 14개라고 했어!", "g2"], look: { t: "blank", n: [5, 4, 2], opts: ["2개", "9개", "3개"], right: "2개" }, duo: { n: [5, 2, 5], tables: [[5, 3, 5], [5, 2, 5]], right: 1 } },
    { bg: "yard", mat: "cloth", kinds: ["art/w22-hat-yellow.webp", "art/w22-sock-blue.webp", "art/w02-acorn.webp"], n: [5, 4, 5], wrote: [5, 5, 5], bad: 1, look: { t: "check", n: [5, 4, 4], table: [5, 4, 3], opts: ["딱 맞아", "하나 빠졌어", "하나 더 셌어"], right: "하나 빠졌어" }, duo: { n: [4, 4, 3], same: true, right: 2 } },
    { bg: "room", mat: "pan", kinds: [MINT, BONE, FLOWER], n: [6, 4, 5], done: [0, 1], look: { t: "sum", n: [4, 6, 4], opts: ["13개", "14개", "15개"], right: "14개" }, duo: { n: [6, 3, 4], tables: [[3, 6, 4], [6, 3, 4]], right: 1, swap: true } }
  ];
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), Object.keys(NAME), [PAW, "art/w05-board.webp", "art/w10-tile.webp", "art/w18-tray.webp", "art/w23-mat.webp", "art/w18-cloth.webp", "art/w16-pan.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function sum(a) { return a[0] + a[1] + a[2]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function put(n, x, y, w, h) { const s = n.style; s.left = px(x); s.top = px(y); s.width = px(w); s.height = px(h == null ? w : h); }
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w42-eq"; actions.style.left = ""; stage.classList.add("w42-stage", "w42-" + m); sceneBox.dataset.bg = R().bg; return scene; }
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
  // 식 줄: 조각 = "글" 또는 [그림, 글]. cls 로 초록·크게
  function chips() { eq.textContent = ""; for (const c of arguments) { if (!c) continue; const s = el("span", "w42-chip" + (c.cls ? " " + c.cls : "")); if (c.pic) s.appendChild(img(c.pic, "")); s.appendChild(el("b", "", c.t)); eq.appendChild(s); } }
  function T(t, cls) { return { t: t, cls: cls }; }
  function P(n, cls) { return { t: String(n), pic: PAW, cls: cls }; }
  function plus(a, r) { return a.join(" + ") + " = " + r; }

  // 내용물은 떠 있어서(absolute) 무대 크기를 바꾸지 않는다. 몇 px 차이로는 다시 맞추지 않는다
  let last = [0, 0];
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);

  /* 깔개 위에 뒤섞인 물건. 보이지 않는 칸에 하나씩 놓여 폴짝 뛰어도 겹치지 않는다. tight = 가운데로 모인 모습 */
  function makeMat(kinds, n, seed, tight) {
    const root = el("div", "w42-mat"), its = [], M = { root: root, its: its }; root.appendChild(el("div", "w42-cloth " + R().mat));
    let s = seed; function rnd() { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; } for (let i = 0; i < 5; i++) rnd();
    n.forEach(function (c, k) { for (let i = 0; i < c; i++) { const b = el("div", "w42-it"), q = el("div", "w42-pic"), g = img(kinds[k], "", NAME[kinds[k]]); if (DY[kinds[k]]) g.style.setProperty("--dy", DY[kinds[k]]); q.appendChild(g); b.appendChild(q); b.appendChild(img(PAW, "w42-paw", "")); b.setAttribute("role", "button"); b.setAttribute("aria-label", NAME[kinds[k]]); b.style.setProperty("--r", ((rnd() - .5) * 24).toFixed(0) + "deg"); b.style.setProperty("--d", (-rnd() * 1.9).toFixed(2) + "s"); root.appendChild(b); its.push({ k: k, node: b, on: false, jx: rnd() - .5, jy: rnd() - .5 }); } });
    const all = its.length, order = its.map(function (_, i) { return i; }); for (let i = all - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    let grid = null;
    M.place = function () { its.forEach(function (t, i) { const g = grid, o = order[i], r = Math.floor(o / g.cols), rowN = r === g.rows - 1 ? all - r * g.cols : g.cols, x = g.x0 + (o % g.cols + (g.cols - rowN) / 2) * g.px, y = g.y0 + r * g.py, m = tight ? 0 : 1; t.node.style.left = px(x + (g.px - g.s) * (.5 + t.jx * m * .75)); t.node.style.top = px(y + (g.py - g.s) * (.5 + t.jy * m * .5)); }); };
    M.size = function (x, y, w, h) {
      const f = Math.max(11, Math.min(w, h) * .07), iw = w - f * 2, ih = h - f * 2; put(root, x, y, w, h); root.style.setProperty("--f", px(f)); let best = null;
      for (let cols = 2; cols <= 8; cols++) { const rows = Math.ceil(all / cols), c = Math.min(iw / cols, ih / rows, 132); if (!best || c > best.c) best = { c: c, cols: cols, rows: rows }; }
      const g = best; g.s = g.c * .8; g.px = tight ? g.c * .86 : Math.min(iw / g.cols, g.c * 1.3); g.py = tight ? g.c * .92 : Math.min(ih / g.rows, g.c * 1.3); g.x0 = f + (iw - g.px * g.cols) / 2; g.y0 = f + (ih - g.py * g.rows) / 2 + g.s * .03; grid = g; M.cell = g.c; root.style.setProperty("--s", px(g.s)); M.place();
    };
    M.swap = function (a, b) { [order[a], order[b]] = [order[b], order[a]]; M.place(); };
    M.at = function (e) { let b = null, bd = M.cell * .62; its.forEach(function (t) { const r = t.node.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); if (d < bd) { bd = d; b = t; } }); return b; };
    M.of = function (k) { return its.filter(function (t) { return t.k === k; }); };
    M.on = function (t, v) { t.on = v; t.node.classList.toggle("on", v); };
    M.live = function (v) { root.classList.toggle("w42-live", v); }; M.yet = function (v) { root.classList.toggle("w42-yet", v); };
    M.left = function () { return its.filter(function (t) { return !t.on; }).length; };
    M.live(true); return M;
  }

  /* 나무 표. 위 = 종류 그림, 아래 = 수 */
  function makeTable(kinds, vals, name) {
    const root = el("div", "w42-table"), cols = el("div", "w42-cols"), B = { root: root, cols: [], tiles: [], vals: vals.slice() }, nm = name ? el("p", "w42-name", name) : null; if (nm) root.appendChild(nm);
    kinds.forEach(function (k, i) { const c = el("div", "w42-col"), t = el("b", "w42-tile"); c.appendChild(img(k, k === BONE ? "low" : "", NAME[k])); c.appendChild(t); cols.appendChild(c); B.cols.push(c); B.tiles.push(t); }); root.appendChild(cols);
    B.set = function (i, v, pop) { B.vals[i] = v; B.tiles[i].textContent = v; B.tiles[i].classList.toggle("ask", v === "?"); if (pop) again(B.tiles[i], "pop"); };
    B.name = function (t) { nm.textContent = t; };
    B.lit = function (i, cls) { B.tiles.forEach(function (t, j) { t.classList.toggle(cls || "lit", i === j || i === "all"); }); };
    B.clean = function () { B.tiles.forEach(function (t) { t.classList.remove("lit", "miss"); }); };
    B.colAt = function (e) { if (!inside(root, e, 6)) return -1; const r = root.getBoundingClientRect(); return Math.max(0, Math.min(2, Math.floor((e.clientX - r.left) / r.width * 3))); };
    // w × h 안에서 되도록 크게. 높이가 남으면 줄인다. 돌려주는 값 = 쓴 높이
    B.size = function (x, y, w, h) {
      const f = Math.max(8, Math.min(16, w * .04)), cw = (w - f * 2) / 3, nh = nm ? Math.max(20, Math.min(38, h * .17)) : 0; let ih = h - f * 2 - nh; const row = ih < cw * 1.05;
      const ti = row ? Math.min(cw * .5, ih) : Math.min(cw * .86, ih * .54), ic = row ? Math.min(cw * .42, ih * .94) : Math.min(cw * .84, ih * .4, ti * .95); if (!row) ih = Math.min(ih, (ti + ic) * 1.08); else ih = Math.min(ih, ti * 1.15);
      root.classList.toggle("w42-row", row); const s = root.style; s.setProperty("--f", px(f)); s.setProperty("--nh", px(nh)); s.setProperty("--nf", px(Math.min(nh * .76, (w - f * 2) * .118))); s.setProperty("--ti", px(ti)); s.setProperty("--ic", px(ic)); put(root, x, y, w, ih + nh + f * 2); return ih + nh + f * 2;
    };
    vals.forEach(function (v, i) { B.set(i, v); }); return B;
  }

  function dogs(root) {
    const d = img(DOUGH.sit, "why-dog w42-dough", "도우"), r = img(RON.sit, "why-dog small w42-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r);
    function pose(n, set, name) { if (n.dataset.pose === name) return; n.dataset.pose = name; n.src = set[name]; n.classList.toggle("cheer", name === "cheer"); }
    return { dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, put: function (D, xl, xr, y) { const q = D / 1.95; put(d, xl, y - D, D); put(r, xr - q, y - q, q); } };
  }

  /* 무대 하나: 깔개 하나 + 표 하나나 둘, 또는 깔개 둘 + 표 둘 */
  // open = 만지는 동안(단추가 없을 때): 무대가 단추 줄 자리까지 내려와 강아지가 크게 앉고, 단추가 나올 때 O.settle() 로 비켜 준다
  function makeRoom(mats, tables, foot, open) {
    const root = el("div", "w42-room"), O = { root: root, mats: mats, tables: tables }, play = open; mats.concat(tables).forEach(function (m) { root.appendChild(m.root); }); const D = O.D = dogs(root); stage.appendChild(root);
    O.fit = function () {
      const W = stage.clientWidth, full = stage.clientHeight; last = [W, full]; const flat = window.innerHeight <= 480 && window.innerWidth >= 640, wide0 = !flat && W >= 640 && W > (full - (play ? 86 : 0)) * 1.1, wide = wide0, nt = tables.length, pairs = mats.length === 2, H = play && !flat ? full - (wide0 ? 86 : W < 330 ? 64 : W < 500 ? 70 : 78) : full, floor = open ? full : H;
      if (flat) {
        const x = 272, w = W - x, h = H - (foot || 56), d = Math.min(H - 112, 168); D.put(d, 4, 262, H);
        if (pairs) { const m = (w - 10) / 2; mats.forEach(function (M, i) { const th = tables[i].size(x + i * (m + 10), 0, m, 82); M.size(x + i * (m + 10), 0, m, h - th - 5); tables[i].size(x + i * (m + 10), h - th, m, 82); }); return; }
        const mw = w * (nt === 2 ? .45 : .57), tw = (w - mw - 8 - (nt - 1) * 6) / nt; mats[0].size(x, 0, mw, play ? H - 2 : h); if (play) actions.style.left = px(stage.offsetLeft + x + mw + 8); tables.forEach(function (B, i) { const t = B.size(0, 0, tw, Math.min(h, 170)); B.size(x + mw + 8 + i * (tw + 6), (h - t) / 2, tw, Math.min(h, 170)); }); return;
      }
      if (wide && pairs) {
        const d = Math.min(H * .56, W * .2, 260), q = d / 1.95, m = (W - d - q - 26) / 2; D.put(d, 0, W, H - 4);
        mats.forEach(function (M, i) { const x = d + 8 + i * (m + 10), th = tables[i].size(x, 0, m, H * .34); M.size(x, 0, m, H - th - 12); tables[i].size(x, H - th - 4, m, H * .34); }); return;
      }
      if (wide) {
        const mw = W * .55, rx = mw + 16, rw = W - rx, tw = (rw - (nt - 1) * 10) / nt; mats[0].size(0, 0, mw, (play ? full : H) - 4); if (play) actions.style.left = px(stage.offsetLeft + rx); let th = 0; tables.forEach(function (B, i) { th = B.size(rx + i * (tw + 10), 4, tw, H * .43); });
        const d = Math.min(floor - th - 18, rw * .62, 340); D.put(d, rx + rw * .02, W - rw * .03, floor - 4); return;
      }
      const dh = Math.min(Math.max(H * .21, 98), 250), top = H - dh - 5; if (play) actions.style.left = ""; D.put(Math.min(floor - top - 5, W * .58), W * .05, W * .95, floor);
      if (pairs) { const m = (W - 8) / 2; mats.forEach(function (M, i) { const x = i * (m + 8), th = tables[i].size(x, 0, m, Math.max(94, H * .2)); M.size(x, 0, m, top - th - 5); tables[i].size(x, top - th, m, Math.max(94, H * .2)); }); return; }
      const want = nt === 2 ? Math.max(98, H * .25) : H > 400 ? H * .24 : 60, tw = (W - (nt - 1) * 8) / nt; let th = 0; tables.forEach(function (B, i) { th = B.size(i * (tw + 8), 0, tw, want); }); tables.forEach(function (B, i) { B.size(i * (tw + 8), top - th, tw, want); }); mats[0].size(0, 0, W, top - th - 6);
    };
    O.settle = function () { open = false; root.classList.add("w42-settle"); O.fit(); return after(380, scene); };
    // 도장 자국이 물건에서 표 칸으로 날아간다
    O.fly = function (t, B) {
      if (calm) return; const b = root.getBoundingClientRect(), a = t.node.getBoundingClientRect(), z = B.tiles[t.k].getBoundingClientRect(), f = img(PAW, "w42-fly", ""), s = a.width * .5; put(f, a.right - b.left - s, a.bottom - b.top - s, s); root.appendChild(f); void f.offsetWidth; f.style.left = px(z.left - b.left + (z.width - s) / 2); f.style.top = px(z.top - b.top + (z.height - s) / 2); f.style.scale = .6; f.style.opacity = .3; setTimeout(function () { f.remove(); }, 360);
    };
    cur = O; O.fit(); return O;
  }
  // 물건을 하나씩 폴짝(도장이 찍혀 있으면 도장도 반짝)
  async function hops(list, tok, gap, each) { for (let i = 0; i < list.length; i++) { again(list[i].node, "hop"); if (list[i].on) again(list[i].node, "glow"); if (each) each(i + 1); sfx("note_marimba", 0.45); await after(gap, tok); } }
  // 화면이 스스로 도장을 찍어 보인다
  async function stamps(M, list, tok, gap, each) { for (let i = 0; i < list.length; i++) { M.on(list[i], true); sfx("stamp", 0.4); if (each) each(i + 1); await after(gap, tok); } }
  function wipe(M) { M.its.forEach(function (t) { M.on(t, false); t.node.classList.remove("hop", "glow"); }); M.yet(false); }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); const r = R(), title = el("p", "why-title w42-title", "왜 그럴까?"); title.appendChild(el("b", "", "표로 정리하기"));
    const M = makeMat(r.kinds, r.n, 7), O = makeRoom([M], [makeTable(r.kinds, ["", "", ""])]); sceneBox.appendChild(title); O.D.dough("point"); O.D.ron("count");
    O.root.addEventListener("pointerdown", function (e) { const t = M.at(e); if (t) { again(t.node, "hop"); sfx("poke", 0.4); } });
    button("시작!", "primary", function () { title.remove(); sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 — 하나씩 눌러 도장을 찍는다 */
  function play() {
    const r = R(), tok = enter(0, "play"), all = sum(r.n), first = round % ROUNDS.length === 0, M = makeMat(r.kinds, r.n, 7 + round * 31), done = r.done || [];
    const mine = makeTable(r.kinds, r.n.map(function (v, i) { return r.done ? (done.indexOf(i) >= 0 ? v : "?") : 0; }), r.wrote ? "도장 표" : ""), theirs = r.wrote ? makeTable(r.kinds, r.wrote, "로니 표") : null;
    if (theirs) theirs.tiles.forEach(function (t) { t.classList.add("ron"); });
    const O = makeRoom([M], theirs ? [theirs, mine] : [mine], 0, true), D = O.D; let phase = "wait", idle = 0, yet = false, stay = !first, oneAt = 0, lock = false, chain = Promise.resolve(), told = !first;
    M.its.forEach(function (t) { if (done.indexOf(t.k) >= 0) M.on(t, true); });
    function tally(cls) { chips(r.done ? T(plus([r.n[0], r.n[1], phase === "done" ? r.n[2] : "?"], all)) : null, P(all - M.left(), cls)); }
    // 기다리는 말은 한 줄로 서서 하나씩 나온다(두 줄이 같은 순간에 풀려 서로 지우지 않게)
    function later(text, name, ok) { chain = chain.then(function () { return heard(tok); }).then(function () { if (phase === "stamp" && ok()) { if (name === "stay") told = true; say(text, name); } }); }
    // 안 센 것만 더 높이 뛰며 알려 준다
    function call() { M.yet(true); D.ron("count"); if (yet) return; yet = true; later("나는 아직이야!", "yet", function () { return M.left() > 0; }); }
    function poke() { clearTimeout(idle); idle = setTimeout(function () { if (tok === scene && phase === "stamp") { yet = false; call(); } }, 6500); }
    function ready() { phase = "stamp"; tally(); D.dough("point"); D.ron("sit"); poke(); }

    async function start() {
      if (r.guess) {   // 눈으로만 세면 셀 때마다 다르다
        say(r.say[0], r.say[1]); D.dough("think"); D.ron("count"); let at = 0;
        for (let g = 0; g < 2; g++) { for (let i = 1; i <= r.guess[g]; i++) { const t = M.its[at = (at + 5) % all]; again(t.node, "hop"); t.node.classList.add("look"); chips(T(i + "개")); sfx("tick", 0.4); if (i % 3 === 0) M.swap((at + 2) % all, (at + 7) % all); await after(120, tok); t.node.classList.remove("look"); } chips(T(r.guess[g] + (g ? "개?" : "개"), "big")); D.ron(g ? "oops" : "count"); await after(650, tok); }
        await rest(200, tok); ready(); say("하나씩 눌러서 도장을 찍어 봐!", "tap");
      } else if (r.wrote) {
        say("로니가 벌써 표를 다 적어 놓았어!", "wrote"); D.ron("cheer"); for (let i = 0; i < 3; i++) { again(theirs.tiles[i], "pop"); sfx("pop", 0.4); await after(260, tok); } await rest(500, tok); ready(); say("정말 맞는지 도장을 찍어 보자!", "really");
      } else {
        tally(); say("모두 15개인데, 한 칸이 비었어!", "empty"); D.dough("think"); D.ron("oops"); again(mine.tiles[2], "ask"); await rest(900, tok); ready(); say("도장 없는 것만 골라서 세어 봐!", "only");
      }
    }
    start();

    O.root.addEventListener("pointerdown", function (e) {
      if (e.isPrimary === false) return;
      if (phase === "pick") { let i = -1; [theirs, mine].forEach(function (B) { const c = B.colAt(e); if (c >= 0) i = c; }); if (i >= 0) { pick(i); return; } }
      const t = M.at(e); if (!t) { const B = O.tables.find(function (B) { return inside(B.root, e, 0); }); if (B) { again(B.root, "w42-nudge"); sfx("poke", 0.3); } return; }
      e.preventDefault(); if (phase !== "stamp") { again(t.node, t.on ? "glow" : "hop"); sfx("poke", 0.35); return; }
      poke(); if (t.on) { again(t.node, "glow"); sfx("sparkle", 0.35); if (Date.now() - oneAt > 3000) { oneAt = Date.now(); later("이건 벌써 도장을 찍었어!", "one", function () { return M.left() > 0; }); } return; }
      M.on(t, true); again(t.node, "glow"); sfx("stamp", 0.65); O.fly(t, mine); mine.set(t.k, (+mine.vals[t.k] || 0) + 1, true); tally(); const left = M.left();
      if (!left) { phase = "full"; clearTimeout(idle); M.yet(false); finale(); return; }
      if (left <= 3) call(); else if (M.root.classList.contains("w42-yet")) { M.yet(false); D.ron("sit"); }
      if (!stay && left <= all - 2) { stay = true; later("도장을 찍으니까 얌전히 멈췄어!", "stay", function () { return true; }); }
    });

    // 로니가 잘못 적은 칸을 아이가 찾는다
    function askPick() { phase = "pick"; theirs.root.classList.add("w42-pick"); say("로니가 잘못 적은 칸은 어디일까?", "where"); D.dough("think"); D.ron("oops"); }
    async function pick(i) {
      if (lock) { sfx("poke", 0.3); return; } lock = true; theirs.root.classList.remove("w42-pick");
      if (i !== r.bad) { sfx("m_wood", 0.5); theirs.lit(i); mine.lit(i); hops(M.of(i), tok, 170); await heard(tok); say("이 칸은 딱 맞게 적었어!", "okcell"); await rest(900, tok); theirs.clean(); mine.clean(); lock = false; askPick(); return; }
      phase = "full"; sfx("correct", 0.7); theirs.lit(i); mine.lit(i); D.dough("wow"); await heard(tok);
      const s = M.of(i); await hops(s.concat(s[s.length - 1]), tok, 330, function (k) { theirs.set(i, k, true); }); await after(200, tok); say("맞아! 로니가 하나를 두 번 셌어!", "twice"); again(s[s.length - 1].node, "hop"); await rest(900, tok); theirs.set(i, r.n[i], true); sfx("unlock", 0.6); await after(700, tok); theirs.clean(); mine.clean(); add();
    }
    async function finale() { D.dough("wow"); D.ron("sit"); await rest(550, tok);
      if (!told) { told = true; say("도장을 찍으니까 얌전히 멈췄어!", "stay"); M.its.forEach(function (t) { again(t.node, "glow"); }); sfx("sparkle", 0.4); await rest(700, tok); }   // 너무 빨리 찍어서 못 들은 핵심 말
      if (theirs) askPick(); else add(); }
    // 깨닫는 순간: 표의 세 수를 더한 것과 도장 수가 딱 맞는다
    async function add() {
      phase = "done"; say("다 찍었어! 세 칸을 더해 보자!", "all"); await after(500, tok); const got = [];
      for (let k = 0; k < 3; k++) { got.push(r.n[k]); mine.lit(k); chips(T(got.join(" + ")), P(all)); await hops(M.of(k), tok, 110); await after(330, tok); }
      mine.lit("all"); await rest(300, tok); chips(T(plus(r.n, all), "big"), P(all)); sfx("unlock", 0.6); say("더하니까 모두 " + all + "개야!", "t" + all); D.dough("point"); await rest(700, tok);
      M.its.forEach(function (t) { again(t.node, "glow"); }); await after(420, tok); chips(T(plus(r.n, all), "good"), P(all, "good big")); D.dough("cheer"); D.ron("cheer"); sfx("fanfare", 0.5); sfx("bark_roni", 0.5); burst(mine.root, 14, [PAW, r.kinds[0], r.kinds[2]]); say("도장 수랑 딱 맞아! 빠진 게 없어!", "match"); await rest(900, tok); mine.clean(); D.dough("wow"); await O.settle(); button("눈으로 맞히기 →", "primary", look);
    }
  }

  function dim(btns, on) { btns.forEach(function (x) { x.classList.toggle("w42-dim", on); }); }

  /* 2: 눈으로 맞히기 */
  function look() {
    const r = R(), q = r.look, all = sum(q.n), tok = enter(1, "look"), M = makeMat(r.kinds, q.n, 91 + round * 17), vals = q.table || (q.t === "blank" ? [q.n[0], q.n[1], "?"] : q.n), B = makeTable(r.kinds, vals), O = makeRoom([M], [B]), D = O.D, btns = []; let busy = false;
    const ask = { sum: ["세 칸을 더하면 모두 몇 개일까?", "qsum"], blank: ["모두 11개야. 빈칸은 몇 개일까?", "qblank"], check: ["모두 13개야. 표는 맞게 적었을까?", "qcheck"] }[q.t];
    function askNow() { chips(q.t === "check" ? T("모두 " + all + "개") : T(plus(vals, q.t === "sum" ? "?" : all))); say(ask[0], ask[1]); D.dough("think"); D.ron("peek"); } askNow();
    // 표에 적힌 수만큼 도장을 찍어 본다. 남은 것은 폴짝 뛴다
    async function show() {
      let c = 0; for (let k = 0; k < 3; k++) { if (vals[k] === "?") break; B.lit(k); await stamps(M, M.of(k).slice(0, vals[k]), tok, 150, function () { c++; chips(q.t === "check" ? T("모두 " + all + "개") : q.t === "blank" ? T(plus(vals, all)) : null, P(c)); }); await after(260, tok); } B.clean();
      if (M.left()) { M.yet(true); if (q.t === "blank") await hops(M.of(2), tok, 380); else sfx("pop2", 0.6); }
    }
    q.opts.forEach(function (v) {
      const b = button(v, "", async function () {
        if (busy) { again(M.root, "w42-nudge"); return; } busy = true;   // 누르자마자 화면이 답하고, 말은 앞 말이 끝난 뒤에
        if (v !== q.right) {
          b.disabled = true; dim(btns, true); D.dough("sit"); D.ron("count"); sfx("m_wood", 0.5); again(B.root, "w42-nudge"); await heard(tok); if (q.t === "blank") say("도장 없는 것만 골라서 세어 봐!", "only"); else say("도장을 찍으면서 세어 보자!", "count"); await after(300, tok);
          await show(); await hold(1500, tok); wipe(M); await after(250, tok); busy = false; dim(btns, false); askNow(); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("count"); await heard(tok); await show(); await after(350, tok);
        if (q.t === "blank") B.set(2, q.n[2], true); if (q.t === "check") { chips(T(plus(vals, sum(vals))), T("모두 " + all + "개", "big")); } else chips(T(plus(q.n, all), "good big"));
        D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(B.root, 12, [PAW, r.kinds[1]]); if (q.t === "sum") say("맞아! 세 칸을 더하면 전체 수가 나와!", "ysum"); else if (q.t === "blank") say("맞아! 도장 없는 게 2개 남았어!", "yblank"); else say("맞아! 하나가 빠져서 도장이 없어!", "ycheck");
        await hold(calm ? 2400 : 1000, tok);
        if (q.t === "check") {   // 빠진 하나에 도장을 찍고 표를 고친다
          const k = r.kinds.findIndex(function (_, i) { return q.table[i] !== q.n[i]; }), t = M.its.find(function (t) { return !t.on; });
          M.yet(false); M.on(t, true); again(t.node, "glow"); sfx("stamp", 0.65); O.fly(t, B); B.lit(k); B.set(k, q.n[k], true); await after(500, tok);
          chips(T(plus(q.n, all), "good big"), P(all, "good")); sfx("unlock", 0.6); say("도장 수랑 딱 맞아! 빠진 게 없어!", "match"); await rest(900, tok); B.clean();
        }
        D.dough("wow"); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3: 견주기 — 물건과 맞는 표 고르기 / 흩어진 모습만 다른 두 깔개 */
  function duo() {
    const r = R(), q = r.duo, tok = enter(2, "duo"), names = q.same ? ["왼쪽", "오른쪽", "같아"] : ["왼쪽 표", "오른쪽 표"], btns = []; let busy = false;
    const mats = q.same ? [makeMat(r.kinds, q.n, 55 + round * 13), makeMat(r.kinds, q.n, 20 + round * 13, true)] : [makeMat(r.kinds, q.n, 55 + round * 13)];
    const tabs = [0, 1].map(function (i) { return makeTable(r.kinds, q.same ? ["", "", ""] : q.tables[i], names[i]); }), O = makeRoom(mats, tabs), D = O.D;
    function askNow() { chips(); tabs.forEach(function (B, i) { B.name(names[i]); }); if (q.same) say("물건이 더 많은 쪽은 어디일까?", "more"); else say("물건이랑 딱 맞는 표는 어느 쪽일까?", "which"); D.dough("think"); D.ron("peek"); } askNow();
    // 종류마다 도장을 찍어 센 수를 두 표와 맞춰 본다
    async function show() {
      const got = []; for (let k = 0; k < 3; k++) {
        if (q.same) { tabs.forEach(function (B) { B.lit(k); }); const a = mats[0].of(k), b = mats[1].of(k); for (let i = 0; i < a.length; i++) { mats[0].on(a[i], true); mats[1].on(b[i], true); sfx("stamp", 0.4); tabs.forEach(function (B) { B.set(k, i + 1, true); }); await after(200, tok); } tabs.forEach(function (B) { B.clean(); }); continue; }
        await stamps(mats[0], mats[0].of(k), tok, 170, function (c) { chips.apply(null, got.concat({ pic: r.kinds[k], t: String(c) })); }); got.push({ pic: r.kinds[k], t: String(q.n[k]) }); let ok = true; tabs.forEach(function (B) { const good = B.vals[k] === q.n[k]; B.tiles[k].classList.add(good ? "lit" : "miss"); ok = ok && good; }); sfx(ok ? "note_marimba" : "m_wood", 0.5); await after(420, tok);
      }
    }
    function undo() { mats.forEach(wipe); tabs.forEach(function (B, i) { B.clean(); if (q.same) [0, 1, 2].forEach(function (k) { B.set(k, ""); }); }); }
    names.forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) { sfx("poke", 0.3); return; } busy = true;
        if (i !== q.right) { b.disabled = true; dim(btns, true); D.dough("sit"); D.ron("count"); sfx("m_wood", 0.5); again((tabs[i] || tabs[0]).root, "w42-nudge"); await heard(tok); say("도장을 찍으면서 세어 보자!", "count"); await after(300, tok); await show(); await hold(1500, tok); undo(); await after(250, tok); busy = false; dim(btns, false); askNow(); return; }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("count"); await heard(tok); await show(); await after(300, tok);
        tabs.forEach(function (B, j) { B.name(plus(B.vals, sum(B.vals))); if (q.right === 2 || q.right === j) B.root.classList.add("win"); }); D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(tabs[q.right % 2].root, 10, [PAW, r.kinds[0]]);
        if (q.same) say("맞아! 흩어진 모습만 다르고 수는 똑같아!", "same"); else if (q.swap) say("맞아! 더한 수가 같아도 칸이 바뀌면 틀려!", "swap"); else say("맞아! 세 칸이 모두 딱 맞아!", "fit"); await rest(1200, tok); D.dough("wow"); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
    O.root.addEventListener("pointerdown", function (e) { if (busy) return; mats.forEach(function (M) { const t = M.at(e); if (t) { again(t.node, "hop"); sfx("poke", 0.3); } }); });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 물건이나 칸을 톡 누르면 그 종류를 하나씩 다시 세어 준다 */
  function tell() {
    const r = R(), tok = enter(3, "say"), M = makeMat(r.kinds, r.n, 7 + round * 31), B = makeTable(r.kinds, r.n), O = makeRoom([M], [B], 116); let busy = false; M.its.forEach(function (t) { M.on(t, true); }); O.D.dough("think"); O.D.ron("count"); chips(T(plus(r.n, sum(r.n)), "good"), P(sum(r.n), "good")); say("왜 그럴까? 말해 줘!", "tell");
    O.root.addEventListener("pointerdown", async function (e) { const t = M.at(e), k = t ? t.k : B.colAt(e); if (k < 0) return; if (busy) { sfx("poke", 0.3); return; } busy = true; B.lit(k); await hops(M.of(k), tok, 230, function (i) { B.set(k, i, true); }); await after(200, tok); B.clean(); busy = false; });
    const note = el("p", "why-note w42-note"); note.appendChild(el("span", "", "어른에게: “하나 셀 때마다 표시하니까 빠뜨리지 않고, 다 더하면 맞는지 알 수 있어!”라고 말하면 성공이에요.")); actions.appendChild(note);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const l = el("a", "why-btn w42-map", "지도로"); l.href = "./"; actions.appendChild(l);
    // 앞 단추를 톡톡 누르던 손에 딸려 나가지 않게: kit 의 새 단추와 같은 0.6초
    const born = Date.now(); let until = born + 600; l.addEventListener("click", function (e) { const now = Date.now(); if (!calm && now < until) { e.preventDefault(); until = Math.min(now + 600, born + 1800); } });
    K.finish(); O.fit();
  }

  intro();
})();
