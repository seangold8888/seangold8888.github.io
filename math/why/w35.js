/* 35주: 1단과 0의 곱. 덮개를 하나씩 열어 접시 안을 본다. 순서는 한 접시에 몇 개 × 몇 접시.
   1 × 5 접시 수만큼 · 0 × 4 접시는 있는데 담긴 것이 없음 · 5 × 3 → 5 × 0 담을 접시가 없음 · 6 × 1 한 접시면 그대로.
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w35\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 35, voice: "voice/w35/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", count: "art/w23-ronnie-count.webp?v=2", look: "art/w18-ronnie-think.webp", oops: "art/w12-ronnie-oops.webp", cheer: "art/w15-ronnie-wow.webp" };
  const PLATE = "art/w06-plate.webp", LIDS = ["art/w06-cloth.webp", "art/w01-cover.webp"], HEART = "art/cookie-heart.webp", BONE = "art/w20-bone.webp", PAW = "art/w02-paw.webp";
  const NUM = ["", "하나!", "둘!", "셋!", "넷!", "다섯!", "여섯!", "일곱!", "여덟!"];
  // 화면 글과 목소리는 이름 하나로 묶는다
  const TXT = {
    start: "접시에 뭐가 들어 있을까?", open: "덮개를 톡 열어 봐!", win1: "접시 5개, 과자도 5개야!",
    e1: "어, 텅 비어 있어!", e2: "이 접시도 비었어!", e4: "접시가 모두 텅 비었어!", win2: "접시는 4개인데 과자는 0개야!",
    start3: "5개씩 세 접시, 과자 15개야!", send: "도우에게 한 접시씩 보내 보자!", left10: "이제 과자가 10개 남아 있어!", left5: "이제 과자가 5개 남아 있어!", none: "상 위에 접시가 하나도 없어!", win3: "접시가 없으니까 과자도 0개야!",
    start4: "접시가 딱 하나 있어. 열어 봐!", win4: "한 접시니까 6개 그대로야!", more4: "이번에는 여섯 접시야. 열어 봐!", both: "둘 다 과자가 6개로 똑같아!",
    ask0: "1 × 7은 과자가 몇 개일까?", ask1: "0 × 6은 과자가 몇 개일까?", ask2: "4 × 0은 과자가 몇 개일까?", ask3: "8 × 1은 과자가 몇 개일까?",
    count: "과자를 하나씩 세어 보자!", tilt: "기울여도 과자가 안 나와!",
    right0: "맞아! 접시 수만큼 과자가 있어!", right1: "맞아! 빈 접시만 있으니까 0개야!", right2: "맞아! 접시가 없으니까 0개야!", right3: "맞아! 한 접시면 그대로야!",
    which: "과자가 더 많은 쪽은?", one4: "접시가 하나면 과자는 4개야!",
    duo0: "하나씩이면 접시가 많은 쪽!", duo1: "빈 접시는 아무리 많아도 0개야!", duo2: "접시가 비어도, 없어도 과자 0개!", duo3: "3개보다 4개가 더 많아!", tell: "왜 그럴까? 말해 줘!"
  };
  for (let i = 1; i < NUM.length; i++) TXT["n" + i] = NUM[i];
  const HINT = ["open", "send", "start4", "more4"];   // 아이가 이미 하고 있으면 끊어도 되는 안내
  // 한 판: play [한 접시에 몇 개, 몇 접시], look [몇 개, 몇 접시, 보기], duo [왼쪽, 오른쪽, 답(0 왼쪽, 1 오른쪽, 2 같아)]
  const ROUNDS = [
    { play: [1, 5], look: [1, 7, [8, 7, 1]], duo: [[1, 6], [1, 4], 0], note: "하나씩 담으면 접시 수랑 똑같아!" },
    { play: [0, 4], look: [0, 6, [0, 6, 1]], duo: [[0, 9], [1, 1], 1], note: "빈 접시는 아무리 많아도 0개야!" },
    { play: [5, 3], look: [4, 0, [4, 1, 0]], duo: [[5, 0], [0, 5], 2], note: "접시가 하나도 없으니까 0개야!", pic: BONE },
    { play: [6, 1], look: [8, 1, [9, 8, 1]], duo: [[3, 1], [1, 4], 1], note: "한 접시면 담긴 만큼 그대로야!" }
  ];
  // 과자 자리: 접시 폭·접시 높이에 대한 비율, 과자 크기
  const SPOT = {
    0: [0, []], 1: [.42, [[.5, .47]]], 3: [.24, [[.26, .43], [.5, .5], [.74, .43]]], 4: [.215, [[.35, .3], [.65, .3], [.35, .67], [.65, .67]]],
    5: [.225, [[.22, .34], [.5, .26], [.78, .34], [.35, .69], [.65, .69]]], 6: [.205, [[.26, .32], [.5, .27], [.74, .32], [.26, .66], [.5, .71], [.74, .66]]],
    8: [.18, [[.2, .36], [.4, .27], [.6, .27], [.8, .36], [.2, .66], [.4, .74], [.6, .74], [.8, .66]]]
  };
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), LIDS, [PLATE, HEART, BONE, PAW, "art/w24-mat.webp", "art/w24-mat-tile.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  let round = 0, scene = 0, cur = null, lastName = "";
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w35-eq"; stage.classList.add("w35-stage", "w35-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  let talkEnd = 0;   // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  function say(name) { lastName = name; K.say(TXT[name], name); talkEnd = Date.now() + 7500; }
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
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  // 빨리 눌러도 세는 소리가 빠지지 않게 차례로 말한다. soft 줄은 밀리면 가장 새것만 남긴다. fn 은 그 줄을 말하는 순간에 부른다(식·딱지를 소리에 맞추기). 밀려 있으면 조금 빨리 센다
  function caller(tok) {
    let q = [], run = null; function x2() { return run && /^n\d$/.test(lastName); }
    async function go() { do { while (q.length) { if (HINT.indexOf(lastName) < 0) await heard(tok, 20); const x = q.shift(); say(x.n); if (x.fn) x.fn(); if (q.length && line && x2()) line.playbackRate = 1.35; } await heard(tok, 20); } while (q.length); run = null; }
    return { add: function (n, soft, fn) { if (soft) q = q.filter(function (x) { return !x.soft; }); q.push({ n: n, soft: soft, fn: fn }); if (x2() && line) line.playbackRate = 1.35; if (!run) run = go(); }, done: function () { return run || Promise.resolve(); } };
  }
  /* 식 딱지. 하나뿐일 때는 수 아래에 무엇을 센 수인지 적는다 */
  function eqs(list, cls) {
    eq.textContent = ""; eq.className = "why-eq w35-eq" + (list.length > 1 ? " many" : "") + (cls ? " " + cls : "");
    list.forEach(function (q) {
      const c = el("span", "w35-chip" + (q[3] ? " " + q[3] : ""));
      [[q[0], "한 접시에"], [" × ", ""], [q[1], "접시 수"], [" = ", ""], [q[2], "과자"]].forEach(function (x, i) { const s = el("i", i % 2 ? "op" : "num", String(x[0])); if (x[1]) s.dataset.cap = x[1]; c.appendChild(s); }); eq.appendChild(c);
    });
  }

  /* 접시 하나: 접시 그림 + 과자 + 덮개 + 센 수 딱지 */
  function makeDish(k, i, opt) {
    const root = el("div", "w35-dish" + (k > 2 ? " full" : "")), body = el("div", "w35-body"), sp = SPOT[k], D = { root: root, body: body, k: k, open: !opt.cover, bits: [], gone: false };
    body.appendChild(img(PLATE, "w35-plate", k ? "과자 접시" : "빈 접시"));
    sp[1].forEach(function (s, j) { const b = img(opt.pic || HEART, "w35-bit", "과자"); b.style.setProperty("--x", s[0]); b.style.setProperty("--y", s[1]); b.style.setProperty("--s", opt.pic ? sp[0] * 1.16 : sp[0]); b.style.setProperty("--j", j); body.appendChild(b); D.bits.push(b); });
    root.appendChild(body); root.classList.toggle("shut", !D.open);
    if (opt.cover != null) { D.lid = img(LIDS[i % 2], "w35-lid", "덮개"); D.lid.style.setProperty("--d", (i % 3) * .23 + "s"); root.appendChild(D.lid); }
    D.tag = el("b", "w35-tag"); root.appendChild(D.tag);
    D.set = function (open) { D.open = open; root.classList.toggle("shut", !open); if (open) { root.classList.add("fly"); setTimeout(function () { root.classList.remove("fly"); }, 600); D.bits.forEach(function (b) { again(b, "pop"); }); } };
    D.mark = function (n) { D.tag.textContent = n; again(D.tag, "w35-in"); };
    D.hop = function () { again(body, "w35-hop"); };
    return D;
  }
  /* 상보 위에 접시 n개. slots = 접시가 적거나 없어도 상보 크기를 지킬 자리 수 */
  function makeMat(k, n, opt) {
    const M = { root: el("div", "w35-mat"), list: [], n: n, k: k, slots: opt.slots || n || 3 };
    for (let i = 0; i < n; i++) { const d = makeDish(k, i, opt); M.root.appendChild(d.root); M.list.push(d); }
    // 상자(w×h)에 접시가 가장 크게 들어가는 줄 수를 고른다
    M.best = function (w, h, max) { let b = [0, 1]; for (let c = 1; c <= M.slots; c++) { const r = Math.ceil(M.slots / c), u = Math.min(w / (c * 1.05 + .24), h / (r * .84 + .3), max || 330); if (u > b[0] + .5) b = [u, c]; } return b; };
    M.place = function (x, y, w, h, u, c) {
      const r = Math.ceil(M.slots / c), W = Math.min(w, (c * 1.05 + .24) * u * 1.12), H = Math.min(h, (r * .84 + .3) * u * 1.1), s = M.root.style, rows = M.slots === M.n ? r : 1;
      M.box = [x + (w - W) / 2, y + (h - H) / 2, W, H]; s.left = px(M.box[0]); s.top = px(M.box[1]); s.width = px(W); s.height = px(H); s.setProperty("--u", px(u)); M.u = u; M.root.classList.toggle("mini", u < 72);
      M.list.forEach(function (d, i) { const row = Math.floor(i / c), inRow = Math.min(c, M.n - row * c), q = d.root.style; d.c = [W / 2 + (i % c - (inRow - 1) / 2) * 1.05 * u, H / 2 + (row - (rows - 1) / 2) * .84 * u - .05 * u]; q.left = px(W / 2 + (i % c - (inRow - 1) / 2) * 1.05 * u - u / 2); q.top = px(H / 2 + (row - (rows - 1) / 2) * .84 * u - .44 * u); });
    };
    return M;
  }
  function pose(d, set, name) { if (d.dataset.pose === name) return; d.dataset.pose = name; d.src = set[name]; d.classList.toggle("cheer", name === "cheer"); }
  // 내용물은 떠 있어서(absolute) 무대 크기를 바꾸지 않는다
  let last = [0, 0];
  function size() { return (last = [stage.clientWidth, stage.clientHeight]); }
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  function dogs(root) {
    const d = img(DOUGH.sit, "why-dog w35-dough", "도우"), r = img(RON.sit, "why-dog small w35-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r);
    return { d: d, dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, put: function (D, xl, xr, H) { const q = D / 1.95; d.style.width = d.style.height = px(D); r.style.width = r.style.height = px(q); d.style.left = px(xl); r.style.left = px(xr - q); d.style.top = px(H - D); r.style.top = px(H - q); } };
  }
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }

  /* 상보 하나(또는 둘)와 강아지 둘 */
  function makeRoom(mats, title) {
    const root = el("div", "w35-room"), P = { root: root, mats: mats }; mats.forEach(function (M) { root.appendChild(M.root); }); P.dogs = dogs(root); if (title) root.appendChild(title); stage.appendChild(root);
    P.fit = function () {
      const z = size(), W = z[0], H = z[1], two = P.mats.length > 1; let D, x, y, w, h; const top = title && W < 640 ? 6 : 0;
      if (W >= 640) { D = Math.min(H * .74, W * .235, 280); const q = D / 1.95; x = D + 14; y = 0; w = W - D - q - 30; h = H - 8; P.dogs.put(D, 4, W - 4, H); }
      else { const lo = Math.max(92, Math.min(H * .29, 180)); x = 0; y = top; w = W; h = H - lo - 6 - top; D = lo; }
      const boxes = !two ? [[x, y, w, h]] : W >= 640 ? [[x, y, w * .38 - 5, h], [x + w * .38 + 5, y, w * .62 - 5, h]] : [[x, y, w, h * .38 - 4], [x, y + h * .38 + 4, w, h * .62 - 4]];
      P.mats.forEach(function (M, i) { const b = boxes[i], f = M.best(b[2], b[3]); M.place(b[0], b[1], b[2], b[3], f[0], f[1]); });
      if (W < 640) { const m = P.mats[P.mats.length - 1].box, end = m[1] + m[3]; D = Math.max(D, Math.min(H - end - 6, W * .56, 240)); if (!two) { const s = Math.max(0, (H - D - end) / 2 - 2); P.mats[0].root.style.top = px(m[1] + s); m[1] += s; } P.dogs.put(D, W * .04, W * .95, H); }
      // 도우가 받은 접시(덮개를 덮은 채)를 놓는 곳: 넓으면 도우 머리 위쪽 식탁, 휴대폰이면 도우 옆·로니 위쪽
      const m = P.mats[0].box, A = W >= 640 ? [4, 0, D, H - D * .97] : [W * .04 + D * .96, m[1] + m[3] + 4, W * .96 - D * .96, H - D / 1.95 - m[1] - m[3] - 4], a = Math.min(A[2] / 3.1, A[3] / .8), b = Math.min(A[2] / 2.05, A[3] / 1.3), row = a > b, s = Math.min(row ? a : b, 150), cx = A[0] + A[2] / 2, cy = A[1] + A[3] / 2;
      P.pile = [0, 1, 2].map(function (j) { return row ? [cx + (j - 1) * s * 1.03, cy, s] : [cx + [-.51, .51, 0][j] * s, cy + (j < 2 ? .25 : -.25) * s, s]; }); P.stow();
    };
    // 보낸 접시를 제자리(slot)에 놓는다. 화면 크기가 바뀌어도 다시 맞춘다
    P.stow = function () { const M = P.mats[0]; M.list.forEach(function (d) { if (!d.gone) return; const t = P.pile[d.slot], q = d.root.style; q.setProperty("--dx", px(t[0] - M.box[0] - d.c[0])); q.setProperty("--dy", px(t[1] - M.box[1] - d.c[1])); q.setProperty("--sc", (t[2] / M.u).toFixed(3)); }); };
    P.all = function () { return P.mats.reduce(function (a, M) { return a.concat(M.list); }, []); };
    P.at = function (e) { return P.all().find(function (d) { return !d.gone && inside(d.root, e, 2); }); };
    P.nudge = function (d) { again(d ? d.root : P.mats[P.mats.length - 1].root, "w35-nudge"); sfx("poke", 0.4); };
    P.on = null; P.move = null; root.addEventListener("pointerdown", function (e) { if (P.on && e.isPrimary !== false) P.on(e); }); root.addEventListener("pointermove", function (e) { if (P.move && e.isPrimary !== false) P.move(e); });
    cur = P; P.fit(); return P;
  }
  // 접시들을 차례로 기울인다. 담긴 것이 없으니 아무것도 안 나온다
  async function tiltAll(list, tok) { for (let i = 0; i < list.length; i++) { again(list[i].body, "w35-tilt"); sfx("m_hollow", 0.45); await after(260, tok); } await after(500, tok); }
  function paws(n) { burst(n, 12, [PAW]); }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const title = el("p", "why-title w35-title", "왜 그럴까?"); enter(-1, "intro"); title.appendChild(el("b", "", "1단과 0의 곱"));
    const P = makeRoom([makeMat(1, 5, { cover: true })]); sceneBox.appendChild(title); P.dogs.dough("point"); P.dogs.ron("count"); P.mats[0].root.classList.add("ask"); P.on = function (e) { P.nudge(P.at(e)); };
    button("시작!", "primary", function () { title.remove(); sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 */
  function play() { const r = R(); if (r.play[1] === 3) playSend(r); else if (r.play[1] === 1) playOne(r); else playOpen(r); }
  function next(tok) { return rest(300, tok).then(function () { button("눈으로 맞히기 →", "primary", look); }); }

  // 덮개를 하나씩 연다(훑어도 된다). each(몇 번째) 를 부르고, 다 열고 말이 끝나면 돌아온다
  function openAll(P, M, tok, call, each) {
    return new Promise(function (res) {
      let n = 0; M.root.classList.add("ask");
      function tryOpen(e) { const d = P.at(e); if (!d || d.open || M.list.indexOf(d) < 0) return d; d.set(true); n++; sfx("whiff", 0.5); each(d, n); if (n === M.n) { P.move = null; P.on = function (e) { P.nudge(P.at(e)); }; M.root.classList.remove("ask"); call.done().then(function () { return after(0, tok); }).then(res); } return null; }
      P.on = function (e) { const d = tryOpen(e); if (d !== null) P.nudge(d); }; P.move = function (e) { if (e.buttons) tryOpen(e); };
    });
  }

  // 1 × 5 와 0 × 4
  async function playOpen(r) {
    const k = r.play[0], n = r.play[1], tok = enter(0, "play"), M = makeMat(k, n, { cover: true }), P = makeRoom([M]), call = caller(tok);
    P.on = function (e) { P.nudge(P.at(e)); }; P.dogs.dough("think"); P.dogs.ron("sit"); say("start"); await rest(400, tok); say("open"); P.dogs.dough("point"); P.dogs.ron("count");
    await openAll(P, M, tok, call, function (d, i) {
      if (k) { call.add("n" + i, false, function () { eqs([[k, i, k * i]]); d.mark(i); d.hop(); sfx("note_marimba", 0.7); }); P.dogs.ron("sit"); }
      else { eqs([[k, i, 0]]); sfx("m_hollow", 0.6); d.mark(0); call.add(i === 1 ? "e1" : i === n ? "e4" : "e2", i > 1 && i < n); P.dogs.ron(i % 2 ? "look" : "oops"); P.dogs.dough("think"); }
    });
    if (k) {
      P.dogs.dough("wow"); await after(500, tok); eqs([[k, n, k * n, "big"]]); say("win1"); sfx("fanfare", 0.5); burst(M.root, 14, [HEART]); P.dogs.dough("cheer"); P.dogs.ron("cheer");
      for (let i = 0; i < n; i++) { M.list[i].hop(); await after(240, tok); }
    } else {
      await after(300, tok); say("tilt"); P.dogs.ron("look"); P.dogs.dough("wow"); await tiltAll(M.list, tok); await rest(500, tok); eqs([[k, n, 0, "big"]]); say("win2"); sfx("fanfare", 0.5); paws(M.root); P.dogs.dough("cheer"); P.dogs.ron("oops");
    }
    next(tok);
  }

  // 접시를 도우에게 보낸다: 덮개를 덮고 도우 곁으로 날아간다. 상 위의 접시가 하나 준다
  function sendDish(P, d) {
    const used = P.all().filter(function (x) { return x.gone; }).map(function (x) { return x.slot; }); d.slot = [0, 1, 2].find(function (j) { return used.indexOf(j) < 0; });
    d.gone = true; d.root.classList.remove("held"); d.root.classList.add("sent", "shut", "s" + d.slot); P.stow(); sfx("whoosh", 0.5); setTimeout(function () { sfx("m_wood", 0.45); }, 430);
  }
  function backDish(d) { d.gone = false; d.root.classList.remove("sent", "shut", "s0", "s1", "s2"); d.root.style.setProperty("--dx", "0px"); d.root.style.setProperty("--dy", "0px"); }
  // 처음부터 도우 곁에 놓여 있는 접시(날아가는 움직임 없음)
  function startSent(P, k) { const q = P.mats[0].root.classList; q.add("still"); setTimeout(function () { q.remove("still"); }, 120); P.mats[0].list.forEach(function (d, i) { d.slot = i; d.gone = true; d.mark(k); d.root.classList.add("sent", "shut", "s" + i); }); P.stow(); }
  // 5 × 3 에서 한 접시씩 줄어드는 식이 차례로 쌓인다
  function ladder(k, n, sent, tail) { const a = []; for (let i = 0; i <= sent; i++) a.push([k, n - i, i === n && tail != null ? tail : k * (n - i), i === sent ? "now" + (i === n && tail == null ? " big" : "") : ""]); eqs(a, "ladder"); }
  async function playSend(r) {
    const k = r.play[0], n = r.play[1], tok = enter(0, "play"), M = makeMat(k, n, { cover: false, pic: r.pic }), P = makeRoom([M]); let sent = 0, ready = false, drag = null;
    M.list.forEach(function (d) { d.mark(k); }); P.on = function (e) { P.nudge(P.at(e)); }; ladder(k, n, 0); P.dogs.ron("count"); say("start3"); M.list.forEach(function (d, i) { setTimeout(function () { if (tok === scene) d.hop(); }, 250 * i); }); await rest(400, tok);
    say("send"); P.dogs.dough("cheer"); M.root.classList.add("ask"); ready = true;
    await new Promise(function (res) {
      function go(d) {
        sendDish(P, d); sent++; P.dogs.dough(sent % 2 ? "wow" : "cheer"); P.dogs.ron(sent % 2 ? "sit" : "count"); ladder(k, n, sent, "?"); sfx("note_box", 0.6);
        // 말은 늘 지금 상 위에 남은 수. 앞 수를 말하던 줄은 끊는다
        if (sent < n) { say("left" + k * (n - sent)); return; }
        // 마지막 접시: 지난 수를 지우고 반 박자 조용히, 바로 "하나도 없어"
        if (line) line.pause(); msg.textContent = ""; ready = false; M.root.classList.remove("ask"); P.on = function () { P.nudge(); }; after(650, tok).then(res);
      }
      P.on = function (e) { const d = P.at(e); if (!ready || !d) { P.nudge(); return; } e.preventDefault(); drag = { d: d, id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; d.root.classList.add("held"); sfx("tick", 0.5); try { P.root.setPointerCapture(e.pointerId); } catch (x) {} };
      P.root.addEventListener("pointermove", function (e) { if (!drag || e.pointerId !== drag.id) return; const x = e.clientX - drag.x, y = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(x, y)); drag.d.root.style.setProperty("--dx", px(x)); drag.d.root.style.setProperty("--dy", px(y)); });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) {
        P.root.addEventListener(t, function (e) {
          if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; g.d.root.classList.remove("held");
          // 톡 누르거나, 도우 쪽(상 밖)으로 끌어 놓으면 보낸다. 상 위에 놓으면 제자리로
          if (t === "pointerup" && (g.far < 10 || !inside(M.root, e, -8) || inside(P.dogs.d, e, 10))) go(g.d); else { backDish(g.d); P.nudge(g.d); }
        });
      });
    });
    // 깨닫는 순간: 상 위가 텅 비었다
    P.dogs.dough("sit"); P.dogs.ron("look"); again(M.root, "w35-glow"); say("none"); await rest(700, tok);
    ladder(k, n, n); say("win3"); sfx("fanfare", 0.5); paws(M.root); P.dogs.dough("cheer"); P.dogs.ron("oops"); next(tok);
  }

  // 6 × 1 을 열고, 이어서 1 × 6 을 나란히 연다
  async function playOne(r) {
    const k = r.play[0], tok = enter(0, "play"), A = makeMat(k, 1, { cover: true }), P = makeRoom([A]), call = caller(tok); P.on = function (e) { P.nudge(P.at(e)); };
    P.dogs.dough("point"); P.dogs.ron("count"); say("start4"); await after(600, tok);
    await openAll(P, A, tok, call, function (d) { sfx("note_harp", 0.7); d.mark(k); P.dogs.dough("wow"); P.dogs.ron("cheer"); });
    if (lastName === "start4") await after(500, tok); eqs([[k, 1, k, "big"]]); say("win4"); sfx("sparkle", 0.6); burst(A.root, 10, [HEART]); P.dogs.dough("cheer"); await rest(900, tok);
    const B = makeMat(1, k, { cover: true }); P.root.insertBefore(B.root, P.dogs.d); P.mats.push(B); P.fit(); B.root.classList.add("come"); sfx("whoosh", 0.5); P.dogs.dough("point"); P.dogs.ron("sit"); eqs([[k, 1, k]]); say("more4"); await after(600, tok);
    await openAll(P, B, tok, call, function (d, i) { call.add("n" + i, false, function () { eqs([[k, 1, k], [1, i, i, "now"]]); d.mark(i); d.hop(); sfx("note_marimba", 0.7); }); });
    P.dogs.dough("wow"); await after(500, tok); eqs([[k, 1, k, "big"], [1, k, k, "big"]]); say("both"); sfx("fanfare", 0.5); burst(P.root, 14, [HEART]); P.dogs.dough("cheer"); P.dogs.ron("cheer"); again(A.root, "w35-glow"); again(B.root, "w35-glow"); next(tok);
  }

  // 덮개를 연 뒤 과자를 하나씩 센다(여러 접시면 접시마다, 한 접시면 과자마다)
  async function countAll(list, tok) {
    const one = list.length === 1; let c = 0; list.forEach(function (d) { d.tag.textContent = ""; });
    for (const d of list) for (const b of d.bits) { c++; again(b, "pop"); if (!one) d.hop(); b.classList.add("hi"); d.mark(c); sfx("note_marimba", 0.6); say("n" + c); await after(420, tok); await heard(tok, 60); }
    list.forEach(function (d) { d.bits.forEach(function (b) { b.classList.remove("hi"); }); });
  }

  /* 2: 눈으로 맞히기 */
  function look() {
    const r = R(), i = round % ROUNDS.length, k = r.look[0], n = r.look[1], ans = k * n, tok = enter(1, "look"), none = n === 0, ask = "ask" + i;
    const M = makeMat(k, n || 1, { cover: !none, slots: none ? 3 : 0, pic: r.pic }), P = makeRoom([M]), btns = []; let busy = false;
    if (none) startSent(P, k); else if (n > 1) { M.list[0].set(true); }
    eqs([[k, n, "?"]]); say(ask); P.dogs.dough("think"); P.dogs.ron(none ? "look" : "sit"); P.on = function (e) { P.nudge(P.at(e)); };
    async function show() { for (const d of M.list) { if (!d.open && !d.gone) { d.set(true); sfx("whiff", 0.4); await after(130, tok); } } }
    r.look[2].forEach(function (v) {
      const b = button(v + "개", "", async function () {
        if (busy) return; busy = true;
        if (v !== ans) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w35-dim"); }); P.dogs.dough("point"); P.dogs.ron("count");
          if (none) {
            // 접시가 하나 있을 때(4 × 1)와 견줘 보인다: 도우가 가져가면 상 위에 아무것도 없다
            const d = M.list[0]; backDish(d); d.mark(k); eqs([[k, 1, k, "now"]]); sfx("pop", 0.6); say("one4"); await rest(900, tok);
            P.dogs.dough("wow"); msg.textContent = ""; eqs([[k, 0, "?"]]); sendDish(P, d); await after(650, tok); again(M.root, "w35-glow"); P.dogs.dough("sit"); P.dogs.ron("look"); say("none"); await rest(1200, tok);
          } else if (k === 0) { await show(); M.list.forEach(function (d) { d.mark(0); }); P.dogs.ron("look"); await heard(tok); say("tilt"); await tiltAll(M.list, tok); await rest(500, tok); }
          else { await heard(tok); say("count"); await show(); await rest(400, tok); await countAll(M.list, tok); await rest(500, tok); }
          busy = false; say(ask); P.dogs.dough("think"); btns.forEach(function (x) { x.classList.remove("w35-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); await show(); if (k && n > 1) M.list.forEach(function (d, j) { d.mark(j + 1); d.hop(); }); else if (!none) M.list.forEach(function (d) { d.mark(k); }); await rest(300, tok);
        eqs([[k, n, ans, "big"]]); say("right" + i); P.dogs.dough("cheer"); P.dogs.ron(ans ? "cheer" : "oops"); sfx("sparkle", 0.7); if (ans) burst(M.root, 12, [HEART]); else { paws(M.root); if (!none) tiltAll(M.list, tok); else again(M.root, "w35-glow"); }
        await rest(1000, tok); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3: 견주기 */
  function duo() {
    const r = R(), i = round % ROUNDS.length, right = r.duo[2], tok = enter(2, "duo"), root = el("div", "w35-room w35-two"), D = dogs(root), btns = [];
    const L = r.duo.slice(0, 2).map(function (q) { const c = { k: q[0], n: q[1], sum: q[0] * q[1], label: q[0] + " × " + q[1], root: el("div", "w35-card") }; c.mat = makeMat(q[0], q[1], { cover: true }); c.name = el("p", "w35-name", c.label); c.root.appendChild(c.name); c.root.appendChild(c.mat.root); root.appendChild(c.root); return c; });
    stage.appendChild(root); D.dough("think"); D.ron("sit"); cur = { fit: fit };
    function fit() {
      const z = size(), W = z[0], H = z[1], wide = W >= 640, nm = wide ? 46 : 32, gap = wide ? 16 : 8, side = wide && H < 300; let cw, ch, dH, B;
      if (wide) { dH = side ? H * .62 : Math.min(H * .38, 210); const sx = side ? dH * 1.55 + 20 : 0; cw = (W - sx - gap) / 2; ch = side ? H - 2 : H - dH - 8; B = [0, 1].map(function (j) { return [(side ? dH + 10 : 0) + j * (cw + gap), 0]; }); if (side) D.put(dH, 0, W, H); else D.put(dH, W * .3, W * .7, H); }
      else { dH = Math.max(84, Math.min(H * .23, 150)); cw = W; ch = (H - dH - gap - 6) / 2; B = [[0, 0], [0, ch + gap]]; D.put(dH, W * .12, W * .88, H); }
      const w = cw - 16, h = ch - nm - 8, f = L.map(function (c) { return c.mat.best(w, h, 230); }), u = Math.min(f[0][0], f[1][0]) * 1.0;
      L.forEach(function (c, j) { const s = c.root.style; s.left = px(B[j][0]); s.top = px(B[j][1]); s.width = px(cw); s.height = px(ch); c.mat.place(8, nm, w, h, Math.min(f[j][0], u * 1.6), f[j][1]); });
    }
    fit(); let busy = false, seen = false; say("which");
    root.addEventListener("pointerdown", function (e) { L.forEach(function (c) { if (inside(c.root, e, 0)) { again(c.mat.root, "w35-nudge"); sfx("poke", 0.35); } }); });
    async function show(slow) { if (seen) return; seen = true; for (let j = 0; j < 9; j++) { let any = false; L.forEach(function (c) { const d = c.mat.list[j]; if (d) { any = true; d.set(true); if (!slow) d.mark(c.k ? (c.n > 1 ? j + 1 : c.k) : 0); } }); if (any) { sfx("whiff", 0.4); await after(170, tok); } }
      if (slow) { await after(300, tok); for (const c of L) { if (c.sum) { await countAll(c.mat.list, tok); await after(250, tok); } else c.mat.list.forEach(function (d) { d.mark(0); }); } }
      L.forEach(function (c) { const t = el("b", "w35-cnt", c.sum + "개"); c.name.appendChild(t); again(t, "w35-in"); }); sfx("pop2", 0.6); }
    L.map(function (c) { return c.label; }).concat("같아").forEach(function (label, j) {
      const b = button(label, "", async function () {
        if (busy) return; busy = true;
        if (j !== right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w35-dim"); }); await heard(tok); say(L[0].sum || L[1].sum ? "count" : "tilt"); D.dough("point"); D.ron("count"); await rest(500, tok); await show(true); L.forEach(function (c) { c.mat.list.forEach(function (d) { d.hop(); }); }); if (r.duo.some(function (q) { return q[0] === 0; })) { D.ron("look"); L.forEach(function (c) { if (!c.k) tiltAll(c.mat.list, tok); }); } await rest(1500, tok);
          busy = false; say("which"); D.dough("think"); btns.forEach(function (x) { x.classList.remove("w35-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); await show(); await rest(500, tok); say("duo" + i); L.forEach(function (c, j) { if (right === 2 || right === j) c.root.classList.add("win"); });
        D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); if (right === 2) paws(root); else burst(L[right].root, 10, [HEART]); await rest(1100, tok); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 덮개를 덮었다 열거나, 접시를 다시 올렸다 보낼 수 있다 */
  function tell() {
    const r = R(), k = r.play[0], n = r.play[1], tok = enter(3, "say"), send = n === 3, two = n === 1, mats = [makeMat(k, n, { cover: !send, pic: r.pic })]; if (two) mats.push(makeMat(1, k, { cover: true }));
    const P = makeRoom(mats); P.dogs.dough("think"); P.dogs.ron("count"); let sent = n;
    if (send) { startSent(P, k); P.mats[0].root.classList.add("call"); ladder(k, n, n); }
    else { P.mats.forEach(function (M) { M.list.forEach(function (d, i) { d.set(true); d.mark(M.k ? (M.n > 1 ? i + 1 : M.k) : 0); }); }); eqs(two ? [[k, 1, k, "big"], [1, k, k, "big"]] : [[k, n, k * n, "big"]]); }
    say("tell");
    P.on = function (e) {
      const d = P.at(e);
      if (send) {
        if (d) { sendDish(P, d); sent++; } else {
          // 도우 곁의 접시나 상을 누르면 접시가 상으로 돌아온다
          const G = P.all().filter(function (x) { return x.gone; }), g = G.find(function (x) { return inside(x.root, e, 2); }) || (inside(P.mats[0].root, e, 0) ? G[G.length - 1] : null); if (!g) { P.nudge(); return; } P.mats[0].root.classList.remove("call"); backDish(g); sent--; sfx("pop", 0.6); }
        ladder(k, n, sent); return;
      }
      if (!d) { P.nudge(); return; } d.set(!d.open); sfx(d.open ? "whiff" : "m_wood", 0.5);
    };
    actions.appendChild(el("p", "why-note w35-note", "어른에게: “" + r.note + "”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const a = el("a", "why-btn w35-map", "지도로"); a.href = "./"; actions.appendChild(a); K.finish(); P.fit(); return tok;
  }

  intro();
})();
