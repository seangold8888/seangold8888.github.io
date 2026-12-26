/* 30주: 네 자리 수의 자리값. 여름 축제 입구의 나무 숫자판. 천·백·십·일 자리(의자)는 고정이고 위 칸에 실제 물건이 있다.
   숫자 카드를 자기 자리에 앉히고, 물건이 없는 자리에는 로니가 물고 온 0 을 앉힌다.
   0 없이 떼어 쓰면 맨 앞 숫자가 다른 자리로 밀리는 것을 일의 자리부터 맞춰 아래 줄에 놓아 보인다(물건은 줄지 않는다).
   순서: 만지기(카드 앉히기 → 0 → 맨 앞 숫자 꺼내 보기) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w30\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 30, voice: "voice/w30/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w16-dough-point.webp", think: "art/w16-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w18-dough-wow.webp" };
  const RON = { sit: "art/w23-ronnie-count.webp?v=2", card: "art/w30-ronnie-card.webp", cheer: "art/w15-ronnie-wow.webp", think: "art/w17-ronnie-sniff.webp" };
  const PLACE = ["천", "백", "십", "일"], MUL = [1000, 100, 10, 1];
  // 자리마다의 물건: 그림, 높이/폭
  const THING = [{ src: "art/num-thousand.webp", asp: 1.026, name: "천 상자" }, { src: "art/num-hundred.webp", asp: 0.742, name: "백 상자" }, { src: "art/w05-box.webp", asp: 1.063, name: "십 상자" }, { src: "art/cookie-bone.webp", asp: 0.615, name: "낱개 과자" }];
  const MOUTH = { x: 0.165, y: 0.616, s: 0.333 };   // 로니가 문 카드의 가운데와 크기(그림 폭 비율)
  // 한 판: n = 자리마다의 물건 수, deal = 쟁반에 놓이는 카드 순서, look = 물건과 보기, duo = 위·아래 두 줄(items = 물건만 보이는 줄)과 답(0 위, 1 똑같아, 2 아래), at = 갈리는 자리
  const ROUNDS = [
    { n: [2, 0, 4, 5], deal: [5, 2, 4], bare: "245", bad: "bad1", big: "big2", read: "read1", look: { n: [2, 0, 4, 5], opts: ["245", "2045", "2405"] }, duo: { a: "2045", b: "245", right: 0, at: 0, why: "thou" }, tell: "백이 없어도 0을 써야 2가 천의 자리에 있어!" },
    { n: [3, 6, 0, 2], deal: [6, 2, 3], bare: "362", bad: "bad2", big: "big3", read: "read2", look: { n: [3, 6, 0, 2], opts: ["3602", "362", "3062"] }, duo: { a: "3006", items: true, b: "3006", right: 1, at: -1, why: "same" }, tell: "십이 없어도 0을 써야 3이 천의 자리에 있어!" },
    { n: [4, 0, 0, 7], deal: [7, 4], bare: "47", bad: "bad3", big: "big4", read: "read3", look: { n: [4, 0, 0, 7], opts: ["407", "47", "4007"] }, duo: { a: "507", b: "5007", right: 2, at: 0, why: "thou" }, tell: "백이랑 십이 없어도 0을 써야 4가 천의 자리에 있어!" },
    { n: [2, 3, 4, 5], deal: [4, 5, 2, 3], read: "read4", look: { n: [5, 3, 0, 0], opts: ["53", "5300", "5030"] }, duo: { a: "2300", b: "2030", right: 0, at: 1, why: "hund" }, tell: "맨 앞의 2는 천 상자 2개라서 2,000이야!" }
  ];
  const TXT = {
    start: "몇 개인지 보고 카드를 앉혀 줘!", again: "그 자리 물건을 다시 세어 볼까?", none: "거기는 물건이 하나도 없어!", ask: "빈자리는 어떻게 쓸까?",
    why: "0이 없으면 엉뚱한 자리에 앉아!", zero: "0 카드를 빈자리에 앉혀 줘!", more: "거기에도 0 카드를 놓아 줘!", press: "맨 앞 숫자를 콕 눌러 봐!", each: "숫자를 하나씩 콕콕 눌러 봐!",
    look: "숫자로 어떻게 쓸까?", "try": "자리에 하나씩 앉혀 보자!", right: "맞아! 빈자리에는 0이 앉는 거야!", which: "어느 쪽이 더 클까?", line: "일의 자리부터 줄을 맞춰 보자!",
    thou: "천 상자가 있는 쪽이 더 커!", same: "둘 다 3,006이야. 똑같아!", hund: "백 상자가 있는 쪽이 더 커!", tell: "0을 왜 써야 할까? 말해 줘!", tell4: "맨 앞 숫자는 왜 2,000일까?"
  };
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), THING.map(function (t) { return t.src; }), ["art/w30-chair.webp", "art/w30-shelf.webp", "art/w18-board.webp", "art/w05-board.webp", "art/w10-tile.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function comma(s) { s = String(s); return s.length > 3 ? s.slice(0, -3) + "," + s.slice(-3) : s; }
  function digits(s) { const a = [null, null, null, null]; for (let i = 0; i < s.length; i++) a[4 - s.length + i] = +s[i]; return a; }   // 일의 자리부터 맞춘 네 칸
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w30-sign"; stage.classList.add("w30-stage", "w30-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  let talkEnd = 0;   // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  function say(name, text) { K.say(text || TXT[name], name); talkEnd = Date.now() + 7500; }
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
  function sign(text, cls) { K.setEq(text === "?" ? [["?", "w30-q"]] : typeof text === "string" ? [[text, cls || ""]] : text); }
  function pose(d, name) { if (d.dataset.pose === name) return; d.dataset.pose = name; d.src = DOUGH[name]; d.classList.toggle("cheer", name === "cheer"); }

  /* 물건 n개를 폭 w 높이 h 안에 쌓을 때 한 개의 폭. 뒤에서부터 겹쳐 쌓는다 */
  const OV = 0.8;
  function pack(n, w, h, asp) {
    let best = { s: 0, cols: 1 }; if (!n) return best;
    for (let c = 1; c <= Math.min(n, 4); c++) { const rows = Math.ceil(n / c), s = Math.min(w / c, h / ((1 + (rows - 1) * OV) * asp)); if (s > best.s * 1.02) best = { s: s, cols: c }; }
    return best;
  }
  // 큰 자리의 물건이 늘 더 크게 보이도록 자리마다의 크기를 정한다
  function sizes(ns, w, h) { let cap = w * 0.96; return ns.map(function (n, i) { const p = pack(n || 0, w, h, THING[i].asp), s = n ? Math.min(p.s, cap) : cap * 0.85; cap = Math.min(cap, s) * [0.9, 0.82, 1.15, 1][i]; return s; }); }
  function lay(box, w, h, s, asp) {
    const its = box.children, n = its.length; if (!n) return; let cols = 1;
    while (cols < n && s * asp * (1 + (Math.ceil(n / cols) - 1) * OV) > h + 0.5) cols++;
    while (cols < n && cols < 3 && s * (cols + 1) <= w * 0.9 && n > cols * 2) cols++;
    const rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols), inRow = row === rows - 1 ? n - row * cols : cols, col = i % cols, it = its[i].style;   // row 0 = 맨 아래
      it.width = px(s); it.height = px(s * asp); it.left = px(w / 2 - inRow * s / 2 + col * s); it.top = px(h - s * asp - row * s * asp * OV); it.zIndex = String(rows - row);
    }
  }
  function fillBox(box, i, n) { box.textContent = ""; for (let k = 0; k < n; k++) box.appendChild(img(THING[i].src, "w30-it")); box.setAttribute("aria-label", THING[i].name + " " + n + "개"); }

  function refit() { if (cur) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  function box(n, x, y, w, h) { n.style.left = px(x); n.style.top = px(y); n.style.width = px(w); n.style.height = px(h); }
  // 강아지 자리: 넓으면 양옆, 좁으면 아래. 남은 자리(판이 들어갈 네모)를 돌려준다
  function dogs(P, W, H, big) {
    const wide = W >= 560 && W > H * 1.05, D = wide ? Math.min(H * (big ? 0.62 : 0.52), W * (big ? 0.26 : 0.21), big ? 310 : 250) : Math.min(H * (big || (H > 440 ? 0.27 : 0.23)), W * (big ? 0.46 : 0.38)), Rn = D / 1.95; P.D = D;
    box(P.dough, wide ? 0 : W * 0.03, H - D, D, D); box(P.ron, W - Rn - (wide ? 4 : W * 0.05), H - Rn, Rn, Rn);
    if (!wide) return { x: 0, y: 0, w: W, h: H - D - 4 };
    const w = Math.min(W - D - Rn - 28, H * 2.2); return { x: D + 10 + (W - D - Rn - 28 - w) / 2, y: 0, w: w, h: H - 2 };
  }
  function addDogs(P, d, r) {
    P.dough = img(DOUGH[d], "why-dog w30-dough", "도우"); P.dough.dataset.pose = d; P.ron = el("div", "w30-ron"); P.rimg = img(RON[r], "w30-rimg", "로니"); P.ron.appendChild(P.rimg);
    P.root.appendChild(P.dough); P.root.appendChild(P.ron);
    P.dog = function (n) { pose(P.dough, n); }; P.rdog = function (n) { P.rimg.src = RON[n]; P.ron.classList.toggle("hop", n === "cheer"); };
  }

  /* 나무 숫자판: 자리 네 칸(위 칸의 물건 + 자리 이름 + 의자), 아래에 카드 쟁반(또는 견줘 볼 아래 줄) */
  function makeBoard(n, opt) {
    opt = opt || {};
    const root = el("div", "w30-root"); stage.appendChild(root); const P = { root: root, n: n, cols: [], cards: [], seats: [null, null, null, null], mode: "wait", tray: null }; addDogs(P, opt.dog || "sit", opt.ron || "sit");
    if (opt.tray) { P.tray = el("div", "w30-tray"); root.appendChild(P.tray); }
    for (let i = 0; i < 4; i++) {
      const c = { shelf: opt.bare ? null : el("div", "w30-shelf"), items: el("div", "w30-items"), lab: el("span", "w30-lab w30-p" + i, PLACE[i]), chair: img("art/w30-chair.webp", "w30-chair", PLACE[i] + "의 자리"), two: el("div", "w30-items w30-two") };
      if (c.shelf) { fillBox(c.items, i, n[i]); c.shelf.appendChild(c.items); root.appendChild(c.shelf); } root.appendChild(c.chair); root.appendChild(c.lab); if (opt.tray) root.appendChild(c.two);
      P.cols.push(c);
    }
    let G = null;
    function spot(c) {
      const h = c.home, k = G.k, cx = h.i == null ? 0 : G.x + (h.i + 0.5) * G.c;
      if (h.t === "seat") return [cx, G.cardY, k]; if (h.t === "two") return [cx - G.c * 0.22, G.trayY + G.trayH / 2, G.k2];
      if (h.t === "tray") return [G.x + G.w / 2 + (h.j - (h.of - 1) / 2) * Math.min(G.c, k * 1.5), G.trayY + G.trayH / 2, k];
      const w = parseFloat(P.ron.style.width); const s = Math.max(w * MOUTH.s, 44);   // 작은 화면에서는 0이 읽히게 카드만 키운다(오른쪽 끝은 입에 그대로)
      c.root.classList.toggle("grow", s > w * MOUTH.s); return [parseFloat(P.ron.style.left) + w * (MOUTH.x + MOUTH.s / 2) - s / 2, parseFloat(P.ron.style.top) + w * MOUTH.y, s];
    }
    function place(c) { const s = spot(c); box(c.root, s[0] - s[2] / 2, s[1] - s[2] / 2, s[2], s[2]); c.root.style.setProperty("--k", px(s[2])); }
    P.fit = function () {
      const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return; const a = dogs(P, W, H, opt.big), g = {};
      g.x = a.x; g.w = a.w; g.c = a.w / 4;
      const lab = Math.max(20, Math.min(34, H * 0.065)), gap = Math.max(4, H * 0.012);
      const S = Math.min(g.c * 0.98, a.h * (opt.bare ? 0.5 : opt.tray ? 0.27 : 0.33)); g.k = Math.max(S * 0.62, 38); g.trayH = opt.tray ? Math.max(S * 0.74, 48) : 0;
      const room = opt.bare ? 0 : a.h - S - lab - g.trayH - gap * (opt.tray ? 2 : 1), sh = Math.min(room, g.c * 2.1); let y = opt.bare ? Math.max(0, (a.h - S) * 0.75) : (room - sh) / 2;
      g.sy = y; g.sh = sh;
      if (!opt.bare) { const pad = g.c * 0.085, iw = g.c - 2 - pad * 2, ih = sh - pad * 1.7, z = sizes(n, iw, ih); P.cols.forEach(function (c, i) { box(c.shelf, g.x + i * g.c + 1, y, g.c - 2, sh); c.shelf.style.setProperty("--b", px(g.c * 0.09)); box(c.items, pad, pad * 0.7, iw, ih); lay(c.items, iw, ih, z[i], THING[i].asp); }); y += sh; }
      P.cols.forEach(function (c, i) { box(c.lab, g.x + i * g.c + g.c * 0.16, y + 1, g.c * 0.68, lab - 2); c.lab.style.fontSize = px(lab * 0.72); }); y += lab;
      P.cols.forEach(function (c, i) { box(c.chair, g.x + (i + 0.5) * g.c - S / 2, y, S, S); }); g.cardY = y + S * 0.34; g.chairY = y; g.S = S; y += S + gap;
      g.trayY = y; g.k2 = Math.min(g.trayH * 0.8, g.c * 0.48);
      if (opt.tray) { box(P.tray, g.x, y, g.w, g.trayH); P.tray.style.setProperty("--b", px(g.trayH * 0.16)); P.cols.forEach(function (c, i) { const w = g.c * 0.44, h = g.trayH * 0.76; box(c.two, g.x + (i + 0.52) * g.c, y + g.trayH * 0.1, w, h); }); }
      P.G = G = g; P.cards.forEach(place); if (opt.tray) twos(); if (P.pull) layPull(); if (opt.fit) opt.fit(W, H);
    };
    function twos() { const w = G.c * 0.44, h = G.trayH * 0.76, z = sizes(P.cols.map(function (c) { return c.two.children.length; }), w, h); P.cols.forEach(function (c, i) { lay(c.two, w, h, z[i], THING[i].asp); }); }
    P.twos = twos;
    // 카드 한 장. home 이 놓인 자리
    P.card = function (d, home) { const c = { d: d, root: el("div", "w30-card", String(d)), home: home }; root.appendChild(c.root); P.cards.push(c); if (G) place(c); return c; };
    P.drop = function (c) { P.cards.splice(P.cards.indexOf(c), 1); c.root.remove(); };
    P.move = function (c, home, from, ms) { from = from || c.root.getBoundingClientRect(); c.root.style.translate = ""; c.home = home; c.root.classList.toggle("mouth", home.t === "mouth"); place(c); return fly(c.root, from, ms || 320); };
    P.seat = function (c, i, from) { P.seats[i] = c; sfx("m_wood", 0.8); return P.move(c, { t: "seat", i: i }, from).then(function () { again(c.root, "land"); again(P.cols[i].chair, "squash"); }); };
    P.bounce = function (i) { Array.prototype.forEach.call(P.cols[i].items.children, function (it, k) { it.style.setProperty("--i", k); again(it, "hop"); }); if (!n[i]) again(P.cols[i].chair, "wob"); };
    P.nudge = function (c) { sfx("poke", 0.4); again((c && c.root) || P.dough, "nudge"); };
    P.colAt = function (e, pad) { const b = root.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (!G || y < -20 || y > G.chairY + G.S + (pad || 0) || x < G.x - 12 || x > G.x + G.w + 12) return -1; return Math.max(0, Math.min(3, Math.floor((x - G.x) / G.c))); };
    // 자리의 물건을 앞으로 꺼내 보인다
    function layPull() { const q = P.pull, w = G.w, h = G.sh + 2; box(q.root, G.x, G.sy, w, h); q.root.style.setProperty("--b", px(Math.min(h * 0.1, 22))); const iw = w * 0.92, th = Math.min(h * 0.3, 74), ih = h * 0.9 - th; box(q.items, w * 0.04, h * 0.05, iw, ih); const s = Math.min(pack(q.n, iw, ih, THING[q.i].asp).s, G.c * [1.5, 1.35, 1.05, 1.1][q.i]); lay(q.items, iw, ih, s, THING[q.i].asp); q.tag.style.fontSize = px(th * 0.72); q.tag.style.bottom = px(h * 0.045); }
    P.unpull = function () { if (!P.pull) return; P.cols[P.pull.i].items.classList.remove("out"); P.pull.root.remove(); P.pull = null; P.cards.forEach(function (c) { c.root.classList.remove("lit"); }); };
    P.takeOut = async function (i, tok) {
      P.unpull(); const src = Array.prototype.map.call(P.cols[i].items.children, function (x) { return x.getBoundingClientRect(); });
      const q = P.pull = { i: i, n: n[i], root: el("div", "w30-pull"), items: el("div", "w30-items"), tag: el("b", "w30-val w30-p" + i, "") }; q.root.appendChild(q.items); q.root.appendChild(q.tag); fillBox(q.items, i, n[i]); root.appendChild(q.root); layPull();
      P.cols[i].items.classList.add("out"); P.seats[i].root.classList.add("lit"); sfx("whoosh", 0.6);
      for (let k = 0; k < q.n; k++) q.items.children[k].style.visibility = "hidden";
      for (let k = 0; k < q.n; k++) { const it = q.items.children[k]; it.style.visibility = ""; fly(it, src[k], 380, true); sfx(i === 0 ? "thud" : i === 1 ? "pop" : "pop2", 0.7); q.tag.textContent = comma((k + 1) * MUL[i]); again(q.tag, "bump"); await after(i === 0 ? 460 : 280, tok); }
    };
    // 0 없이 떼어 쓰면: 숫자가 팻말에 딱 붙고, 일의 자리부터 맞춰 아래 줄에 놓으면 맨 앞 숫자가 다른 자리에 온다
    P.demo = async function (r, tok) {
      P.unpull(); P.dog("think"); const back = P.seats.every(Boolean) ? comma(r.n.join("")) : "?", sg = eq.getBoundingClientRect(), m = r.bare.length, flew = []; sfx("page", 0.7); K.setEq([]);
      P.seats.forEach(function (c, i) { if (!c || !c.d) return; const g = el("div", "w30-card fly", String(c.d)), f = c.root.getBoundingClientRect(), b = root.getBoundingClientRect(); box(g, f.left - b.left, f.top - b.top, f.width, f.height); g.style.setProperty("--k", px(f.width)); root.appendChild(g); flew.push(g); const j = flew.length - 1, tx = sg.left + sg.width / 2 + (j - (m - 1) / 2) * f.width * 0.6 - f.left - f.width / 2, ty = sg.top + sg.height / 2 - f.top - f.height / 2; g.style.transition = calm ? "none" : "translate .5s cubic-bezier(.3,.9,.4,1),scale .5s"; void g.offsetWidth; g.style.translate = px(tx) + " " + px(ty); g.style.scale = "0.75"; });
      await after(560, tok); flew.forEach(function (g) { g.remove(); }); sign(r.bare, "moved"); sfx("stamp", 0.7); say(r.bad, "그냥 붙이니까 " + r.bare + "!"); await rest(700, tok);
      const d = digits(r.bare), put = []; P.tray.classList.add("row"); msg.textContent = "";
      for (let i = 3; i >= 0; i--) { if (d[i] == null) continue; const c = P.card(d[i], { t: "two", i: i }); c.root.classList.add("low"); put.push(c); fly(c.root, eq.getBoundingClientRect(), 360); sfx("m_hollow", 0.6); await after(330, tok); fillBox(P.cols[i].two, i, d[i]); twos(); Array.prototype.forEach.call(P.cols[i].two.children, function (it) { again(it, "land"); }); sfx("pop2", 0.4); await after(170, tok); }
      const lead = 4 - m, v1 = el("b", "w30-val w30-tag w30-p0", comma(d[lead] * 1000)), v2 = el("b", "w30-val w30-tag w30-p" + lead, comma(d[lead] * MUL[lead]));
      P.seats[0].root.classList.add("lit"); put[put.length - 1].root.classList.add("lit"); P.seats[0].root.appendChild(v1); put[put.length - 1].root.appendChild(v2); P.bounce(0); Array.prototype.forEach.call(P.cols[lead].two.children, function (it) { again(it, "hop"); }); sfx("ooh", 0.5); say("why");
      await rest(1700, tok); await after(500, tok);
      v1.remove(); P.seats[0].root.classList.remove("lit"); put.forEach(P.drop); P.cols.forEach(function (c) { c.two.textContent = ""; }); P.tray.classList.remove("row"); sign(back, back === "?" ? "" : "ten"); P.told = true;
    };
    P.on = null; root.addEventListener("pointerdown", function (e) { if (e.isPrimary === false) return; if (P.on) P.on(e); else { const i = P.colAt(e); if (i >= 0) { P.bounce(i); sfx("tick", 0.4); } } });
    cur = P; P.fit(); return P;
  }
  function fly(n, r, ms, bottom) {
    if (calm || !n.animate) return Promise.resolve(); const t = n.getBoundingClientRect(); if (!t.width) return Promise.resolve();
    return n.animate([{ transform: "translate(" + px(r.left + r.width / 2 - t.left - t.width / 2) + "," + px(r.top + r.height / 2 - t.top - t.height / 2) + ") scale(" + (bottom ? r.width / t.width : 1.15).toFixed(2) + ")" }, { transform: "none" }], { duration: ms, easing: "cubic-bezier(.3,.8,.4,1)" }).finished.catch(function () {});
  }

  /* 0: 시작 화면(누르면 소리가 켜진다). 빈 의자 하나와 0 을 물고 온 로니 */
  function intro() {
    const r = R(); enter(-1, "intro"); eq.classList.add("off");
    const title = el("p", "why-title w30-title", "왜 그럴까?"); title.appendChild(el("b", "", comma(r.n.join(""))));
    const P = makeBoard(r.n, { bare: true, dog: "point", ron: "card", big: 0.38 }); stage.insertBefore(title, P.root);
    r.n.forEach(function (d, i) { if (d) P.card(d, { t: "seat", i: i }); }); P.card(0, { t: "mouth" }).root.classList.add("mouth"); P.cols[1].chair.classList.add("ask");
    button("시작!", "primary", function () { sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 — 숫자 카드를 끌어(또는 톡 누르고 자리를 눌러) 앉힌다 */
  function play() {
    const r = R(), n = r.n, tok = enter(0, "play"), P = makeBoard(n, { tray: true, dog: "point", ron: "sit" }), zeros = n.filter(function (d) { return !d; }).length;
    sign("?"); say("start"); r.deal.forEach(function (d, j) { P.card(d, { t: "tray", j: j, of: r.deal.length }); });
    let mode = "seat", held = null, drag = null, fb = 0; const opened = [false, false, false, false];
    function loose() { return P.cards.filter(function (c) { return c.home.t === "tray" || c.home.t === "mouth"; }); }
    function near(e) { let b = null, bd = 0; loose().forEach(function (c) { const q = c.root.getBoundingClientRect(), d = Math.hypot(q.left + q.width / 2 - e.clientX, q.top + q.height / 2 - e.clientY); if (d < Math.max(30, q.width * 0.75) && (!b || d < bd)) { b = c; bd = d; } }); return b; }
    function hold(c) { if (held) held.root.classList.remove("held"); held = c; if (c) c.root.classList.add("held"); P.root.classList.toggle("w30-aim", !!c); }
    // 앞 말이 끝난 뒤에 되돌려 주는 말을 한다. 그 사이 새로 놓으면 앞의 것은 버린다
    function tell2(name) { const my = ++fb; heard(tok).then(function () { if (my === fb && mode === "seat" && !drag) say(name); }); }
    function put(c, i, from) {
      const home = c.home;
      if (i < 0 || P.seats[i] || n[i] !== c.d) {
        const f = from || c.root.getBoundingClientRect(); P.move(c, home, f, 380); if (home.t === "mouth") P.rdog("card"); sfx("poke", 0.5);
        if (i >= 0 && !P.seats[i]) { P.bounce(i); if (mode === "seat") { for (let k = 0; k < n[i]; k++) setTimeout(function () { sfx("note_marimba", 0.5); }, calm ? 0 : 120 * k); P.dog("think"); tell2(n[i] ? "again" : "none"); } }
        else if (i >= 0) again(P.seats[i].root, "nudge");
        return;
      }
      fb++; if (home.t === "mouth") P.rdog("cheer"); P.seat(c, i, from); P.dog("point");
      if (mode === "zero") { mode = "busy"; if (P.seats.every(Boolean)) read(); else bring("more"); return; }
      if (!loose().length) { mode = "busy"; heard(tok).then(function () { return after(450, tok); }).then(function () { if (zeros) ask(); else read(); }); }
    }
    P.on = function (e) {
      const c = near(e), i = P.colAt(e);
      if (mode === "press") { if (i >= 0) press(i); return; }
      if (mode !== "seat" && mode !== "zero") { if (i >= 0) { P.bounce(i); sfx("tick", 0.4); } else P.nudge(); return; }
      if (!c) { if (mode === "zero" && i >= 0 && !P.seats[i] && !held) hold(loose()[0]); if (held && i >= 0) { const h = held; hold(null); put(h, i); } else if (i >= 0) { P.bounce(i); sfx("tick", 0.4); } return; }
      e.preventDefault(); drag = { c: c, id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; sfx("tick", 0.4); try { P.root.setPointerCapture(e.pointerId); } catch (x) {}
    };
    P.root.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.far && Math.hypot(dx, dy) > 8) { drag.far = true; hold(null); drag.c.root.classList.add("drag"); if (drag.c.home.t === "mouth") { drag.c.root.classList.remove("mouth"); P.rdog("sit"); } P.root.classList.add("w30-aim"); }
      if (drag.far) { drag.c.root.style.translate = px(dx) + " " + px(dy); const i = P.colAt(e, 30); P.cols.forEach(function (c, k) { c.chair.classList.toggle("over", k === i && !P.seats[k]); }); }
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) {
      P.root.addEventListener(t, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; P.cols.forEach(function (c) { c.chair.classList.remove("over"); }); P.root.classList.remove("w30-aim");
        if (!g.far) { if (t === "pointerup") hold(held === g.c ? null : g.c); return; }
        const f = g.c.root.getBoundingClientRect(); g.c.root.classList.remove("drag"); put(g.c, t === "pointerup" ? P.colAt(e, 30) : -1, f);
      });
    });
    function blink(on) { P.cols.forEach(function (c, i) { c.chair.classList.toggle("ask", on && !P.seats[i]); }); }
    // 빈자리를 어떻게 쓸까: 그냥 붙이면 무슨 일이 나는지 보여 주고 다시 묻는다
    function ask() {
      actions.textContent = ""; blink(true); say("ask"); P.dog("think"); P.rdog("think"); let busy = false;
      const a = button("그냥 붙이기", "", function () { if (busy) return; busy = true; actions.textContent = ""; blink(false); P.demo(r, tok).then(ask); });
      if (P.told) a.disabled = true;
      button("0 앉히기", "", function () { if (busy) return; busy = true; actions.textContent = ""; bring("zero"); });
    }
    async function bring(name) {
      mode = "busy"; blink(true); await after(name === "more" ? 500 : 50, tok); P.rdog("card"); const c = P.card(0, { t: "mouth" }); c.root.classList.add("mouth"); again(P.ron, "come"); again(c.root, "come"); sfx("bark_roni", 0.5); P.dog("point");
      await after(650, tok); P.ron.classList.remove("come"); c.root.classList.remove("come"); mode = "zero"; say(name);
    }
    // 깨닫는 순간: 반 박자 멈춤 → 네 자리가 차례로 튀고 팻말에 수가 나온다
    async function read() {
      mode = "busy"; blink(false); await heard(tok); await after(550, tok); P.dog("wow"); P.rdog("cheer");
      const s = comma(n.join("")); P.seats.forEach(function (c, i) { setTimeout(function () { again(c.root, "land"); }, calm ? 0 : i * 130); }); await after(480, tok);
      sign(s, "big"); sfx("unlock", 0.8); sfx("sparkle", 0.5); burst(eq, 12); say(r.read, zeros === 0 ? "이제 다 앉았어. " + s + "야!" : (zeros > 1 ? "0 두 개가 앉으니까 " : "0이 앉으니까 ") + s + "!");
      await rest(900, tok); P.rdog("sit"); P.dog("point"); say(zeros ? "press" : "each"); mode = "press"; P.seats.forEach(function (c, i) { c.root.classList.toggle("ask", zeros ? i === 0 : true); });
    }
    // 숫자를 누르면 그 자리의 물건이 앞으로 나온다
    async function press(i) {
      if (zeros ? i !== 0 : opened[i]) { P.bounce(i); again(P.seats[i].root, "nudge"); sfx("poke", 0.4); return; }
      mode = "busy"; opened[i] = true; P.seats[i].root.classList.remove("ask"); await P.takeOut(i, tok); const v = comma(n[i] * MUL[i]);
      if (i === 0) { sfx("sparkle", 0.6); burst(P.pull.root, 12); P.dog("wow"); } else P.dog("point");
      if (!zeros) { const p = []; n.forEach(function (d, k) { if (opened[k]) { if (p.length) p.push("+"); p.push([comma(d * MUL[k]), "w30-t" + k]); } }); sign(p); eq.classList.add("long"); }
      say(i === 0 ? "big" + n[0] : "p" + n[i] * MUL[i], THING[i].name.replace("낱개 과자", "낱개") + " " + n[i] + "개, 그래서 " + K.josa(+n[i] * MUL[i], "이야!", "야!").replace(/^\d+/, v));
      await rest(500, tok);
      if (!zeros && !opened.every(Boolean)) { mode = "press"; return; }
      if (!zeros) { P.unpull(); eq.classList.remove("long"); sign("2,345", "big"); sfx("fanfare", 0.5); burst(eq, 14); P.seats.forEach(function (c) { again(c.root, "land"); }); P.dog("cheer"); P.rdog("cheer"); say("sum", "다 모으면 2,345야!"); await rest(600, tok); }
      else if (!P.told) { button("0을 빼 보면?", "primary", function () { actions.textContent = ""; P.demo(r, tok).then(done); }); return; }
      done();
    }
    function done() { P.dog("cheer"); P.rdog("cheer"); sfx("bark_dough", 0.4); button("눈으로 맞히기 →", "primary", look); }
  }

  /* 2: 눈으로 맞히기 — 물건을 보고 어떻게 쓸지 고른다 */
  function look() {
    const q = R().look, n = q.n, good = n.join(""), tok = enter(1, "look"), P = makeBoard(n, { dog: "think", ron: "think" }), btns = []; let busy = false; sign("?"); say("look");
    q.opts.forEach(function (o) {
      const b = button(comma(o), "", async function () {
        if (busy) return; busy = true; const d = digits(o), ok = o === good;
        btns.forEach(function (x) { x.classList.add("w30-dim"); }); sign(comma(o), ok ? "" : "moved");
        if (ok) actions.textContent = ""; else { b.disabled = true; P.dog("point"); say("try"); await after(500, tok); }
        for (let i = 3; i >= 0; i--) {
          if (d[i] == null) { P.cols[i].items.classList.add("odd"); P.cols[i].chair.classList.add("miss"); sfx("m_hollow", 0.6); await after(300, tok); continue; }
          const c = P.card(d[i], { t: "seat", i: i }); P.seats[i] = c; fly(c.root, eq.getBoundingClientRect(), 340); sfx("m_wood", 0.6); await after(ok ? 260 : 380, tok);
          if (d[i] !== n[i]) { c.root.classList.add("odd"); P.bounce(i); sfx("m_hollow", 0.6); await after(260, tok); }
        }
        if (!ok) {
          await rest(1500, tok); P.seats.forEach(function (c, i) { if (c) P.drop(c); P.seats[i] = null; }); P.cols.forEach(function (c) { c.chair.classList.remove("miss"); c.items.classList.remove("odd"); }); sfx("whoosh", 0.4);
          sign("?"); P.dog("think"); say("look"); btns.forEach(function (x) { x.classList.remove("w30-dim"); }); busy = false; return;
        }
        await heard(tok); await after(300, tok); sign(comma(good), "big"); sfx("correct", 0.7); burst(eq, 10); P.dog("cheer"); P.rdog("cheer"); say("right"); P.seats.forEach(function (c) { if (!c.d) c.root.classList.add("lit"); });
        await rest(900, tok); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3: 견주기 — 두 줄을 일의 자리부터 맞춰 놓고 물건으로 본다 */
  function duo() {
    const q = R().duo, tok = enter(2, "duo"), root = el("div", "w30-root"), P = { root: root }; eq.classList.add("off"); stage.appendChild(root); addDogs(P, "think", "think");
    const heads = PLACE.map(function (p, i) { const h = el("span", "w30-lab w30-p" + i, p); root.appendChild(h); return h; });
    const rows = [[q.a, !!q.items], [q.b, false]].map(function (a) {
      const L = { root: el("div", "w30-lane"), run: el("div", "w30-run"), d: digits(a[0]), len: a[0].length, items: a[1], cells: [] }; L.root.appendChild(L.run); root.appendChild(L.root);
      L.d.forEach(function (d, i) { const c = { box: el("div", "w30-items") , card: null }; L.run.appendChild(c.box); if (d != null) { fillBox(c.box, i, d); c.card = el("div", "w30-card", String(d)); if (i === 0) c.card.classList.add("comma"); L.run.appendChild(c.card); } L.cells.push(c); }); return L;
    });
    let lined = false, busy = false; const btns = [];
    P.fit = function () {
      const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return; const a = dogs(P, W, H), m = a.w * 0.025, c = (a.w - m * 2) / 4, hd = Math.max(20, Math.min(34, H * 0.07)), g = Math.max(5, H * 0.015), rh = Math.min((a.h - hd - g) / 2, c * 1.75), y0 = (a.h - hd - g - rh * 2) / 2;
      heads.forEach(function (h, i) { box(h, a.x + m + i * c + c * 0.16, y0, c * 0.68, hd - 2); h.style.fontSize = px(hd * 0.72); });
      const k = Math.min(c * 0.56, rh * 0.44), iw = c * 0.9, ih = rh - k - rh * 0.14, z = sizes([0, 1, 2, 3].map(function (i) { return Math.max(rows[0].d[i] || 0, rows[1].d[i] || 0); }), iw, ih);
      rows.forEach(function (L, j) { box(L.root, a.x, y0 + hd + j * (rh + g), a.w, rh); L.root.style.setProperty("--b", px(Math.min(rh * 0.12, 20))); L.run.style.translate = lined ? "0px" : px(-(4 - L.len) * c); L.cells.forEach(function (e, i) { box(e.box, m + i * c + c * 0.05, rh * 0.06, iw, ih); lay(e.box, iw, ih, z[i], THING[i].asp); if (e.card) { const kk = lined ? k : Math.min(c * 0.72, rh * 0.62); box(e.card, m + (i + 0.5) * c - kk / 2, lined ? rh - k - rh * 0.05 : (rh - kk) / 2, kk, kk); e.card.style.setProperty("--k", px(kk)); } }); });
    };
    rows.forEach(function (L) { L.root.classList.toggle("only", L.items); }); cur = P; P.fit(); say("which");
    root.addEventListener("pointerdown", function (e) { const L = rows.find(function (x) { const b = x.root.getBoundingClientRect(); return e.clientY > b.top && e.clientY < b.bottom && e.clientX > b.left && e.clientX < b.right; }); if (L) again(L.root, "nudge"); else again(P.dough, "nudge"); sfx("tick", 0.4); });
    async function lineUp() {
      say("line"); P.dog("point"); await after(500, tok); lined = true; root.classList.add("lined"); P.fit(); sfx("whoosh", 0.6); await after(650, tok); sfx("m_wood", 0.7);
      for (let i = 3; i >= 0; i--) { rows.forEach(function (L) { L.cells[i].box.classList.add("on"); if (L.cells[i].card) L.cells[i].card.classList.add("on"); }); heads[i].classList.add("on"); sfx("note_marimba", 0.5); await after(330, tok); }
      if (q.at >= 0) rows.forEach(function (L) { L.cells[q.at].box.classList.add("key"); if (L.cells[q.at].card) again(L.cells[q.at].card, "land"); }); await rest(500, tok);
    }
    [["위쪽", 0], ["똑같아", 1], ["아래쪽", 2]].forEach(function (o) {
      const b = button(o[0], "", async function () {
        if (busy) return; busy = true; const ok = o[1] === q.right; if (ok) actions.textContent = ""; else { b.disabled = true; btns.forEach(function (x) { x.classList.add("w30-dim"); }); }
        if (!lined) await lineUp(); else if (!ok) { rows.forEach(function (L) { again(L.root, "nudge"); }); sfx("m_hollow", 0.5); await after(500, tok); }
        if (!ok) { await after(500, tok); P.dog("think"); say("which"); btns.forEach(function (x) { x.classList.remove("w30-dim"); }); busy = false; return; }
        await heard(tok); say(q.why); sfx("correct", 0.7); rows.forEach(function (L, j) { if (q.right === 1 || j === q.right / 2) L.root.classList.add("win"); }); burst(rows[q.right === 2 ? 1 : 0].root, 12); P.dog("cheer"); P.rdog("cheer");
        await rest(900, tok); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R(), n = r.n, tok = enter(3, "tell"), P = makeBoard(n, { dog: "think", ron: "sit" }), has = n.indexOf(0) >= 0; sign(comma(n.join("")), "ten");
    n.forEach(function (d, i) { const c = P.card(d, { t: "seat", i: i }); P.seats[i] = c; if (has ? !d : i === 0) c.root.classList.add("lit"); }); say(has ? "tell" : "tell4"); void tok;
    actions.appendChild(el("p", "why-note w30-note", "어른에게: “" + r.tell + "”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const a = el("a", "why-btn w30-map", "지도로"); a.href = "./"; actions.appendChild(a); K.finish();
  }

  intro();
})();
