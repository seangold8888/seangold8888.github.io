/* 41주: 달력. 날짜 카드가 달린 긴 줄을 당기면 토요일마다 꺾여 아래 줄 일요일로 내려온다(한 줄에 일곱 칸).
   하루씩 일곱 걸음을 걸으면 한 바퀴 돌아 바로 아래 칸에 온다 = 7일 뒤, 같은 요일. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w41\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 41, voice: "voice/w41/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", run: "art/ronnie-run.webp", count: "art/w23-ronnie-count.webp?v=2", peek: "art/w18-ronnie-peek.webp", oops: "art/w12-ronnie-oops.webp", cheer: "art/w15-ronnie-wow.webp" };
  const PAW = "art/w02-paw.webp", BITS = [PAW, "art/w24-cookie-flower.webp"], DAY = ["일", "월", "화", "수", "목", "금", "토"];
  const COUNT_AT = [0.12, 1.24, 2.3, 3.48, 4.62, 5.96, 7.14];   // count.mp3 에서 하나…일곱이 시작하는 초
  // 한 판. start = 1일의 요일(0 일요일), days = 그 달의 날 수. from 에서 step 일 뒤(전)를 누른다. col 이 있으면 그 요일을 모두 찾는다
  // look: "date" = 바로 아래·위의 날짜, "day" = 두 주(한 주) 뒤의 요일. duo.right: 0 위(왼)쪽, 1 아래(오른)쪽, 2 둘 다
  const ROUNDS = [
    { start: 0, days: 31, from: 3, step: 7, ask: "3일에서 일주일 뒤를 눌러 봐!", land: "한 바퀴 돌아서 바로 아래에 왔어!", look: { kind: "date", from: 6, to: 13, ask: "6일 바로 아래는 며칠일까?", opts: ["12일", "13일", "16일"] },
      duo: { kind: "same", names: ["4일과 11일", "4일과 14일"], both: "둘 다", right: 0, ask: "같은 요일끼리 모인 쪽은?", yes: "맞아! 딱 7일 차이라서 같은 요일이야!" } },
    { start: 3, days: 31, from: 2, step: 14, ask: "2일에서 2주 뒤를 눌러 봐!", land: "두 바퀴 돌아서 두 칸 아래에 왔어!", look: { kind: "day", from: 8, to: 22, ask: "8일이 수요일이면 22일은?", opts: ["목요일", "화요일", "수요일"] },
      duo: { kind: "fold", names: ["로니 달력", "도우 달력"], both: "둘 다", right: 1, ask: "같은 요일이 위아래로 서는 달력은?", yes: "맞아! 일주일이 7일이라서 일곱 칸이야!" } },
    { start: 5, days: 30, from: 20, step: -7, ask: "20일에서 일주일 전을 눌러 봐!", land: "거꾸로 한 바퀴 돌아서 바로 위에 왔어!", look: { kind: "date", from: 25, to: 18, ask: "25일 바로 위는 며칠일까?", opts: ["15일", "24일", "18일"] },
      duo: { kind: "far", names: ["2주 뒤", "10일 뒤"], far: [14, 10], both: "같아", right: 0, ask: "더 먼 날은 어느 쪽일까?", yes: "맞아! 2주는 14일이라서 더 멀어!" } },
    { start: 1, days: 30, col: 6, ask: "토요일을 모두 찾아 봐!", land: "토요일은 7일마다 돌아와!", look: { kind: "day", from: 1, to: 15, ask: "1일이 월요일이면 15일은?", opts: ["화요일", "월요일", "일요일"] },
      duo: { kind: "far", names: ["일주일 뒤", "7일 뒤"], far: [7, 7], both: "같아", right: 2, ask: "더 먼 날은 어느 쪽일까?", yes: "맞아! 일주일이 바로 7일이야!" } }
  ];
  const keep = []; Object.keys(DOUGH).map(function (k) { return DOUGH[k]; }).concat(Object.keys(RON).map(function (k) { return RON[k]; }), BITS, ["art/w10-tile.webp", "art/w18-tray.webp", "art/w37-rope.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w41-eq"; stage.classList.add("w41-stage", "w41-" + m); return scene; }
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
  // 식 딱지: "=", "+" 같은 기호는 바탕 없이. 앞에 ! 가 붙은 것은 답(크게)
  function chips(list) { eq.textContent = ""; list.forEach(function (t) { const big = t[0] === "!", s = big ? t.slice(1) : t; eq.appendChild(el("span", /^[=+−→]$/.test(s) ? "w41-is" : "w41-chip" + (big ? " big" : ""), s)); }); }
  function sum(from, n, big) { chips([from + "일", n < 0 ? "−" : "+", Math.abs(n) + "일", "=", (big ? "!" : "") + (from + n) + "일"]); }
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

  /* 달력. 한 주 = 카드 일곱이 달린 줄 한 토막(.w41-row). f 번 꺾인 상태에서 아직 안 꺾인 줄은 f 번째 줄 오른쪽으로 길게 이어진다.
     칸 하나 = --c × --h. o: start 1일의 자리, days, cols 한 줄 칸 수, head 요일 줄, blank 숫자를 가림 */
  function pad(c) { return window.innerWidth <= 350 ? 5 : window.innerHeight <= 480 ? 6 : Math.max(8, c * .18); }   // 나무 틀 두께
  function outer(c, h, rows) { return h * rows + Math.max(24, h * .5) + pad(c) * 2.6; }
  function makeCal(o) {
    const cols = o.cols || 7, start = o.start || 0, rows = Math.ceil((start + o.days) / cols), root = el("div", "w41-cal" + (o.mini ? " mini" : "")), body = el("div", "w41-body"), cards = [], weeks = [], heads = [];
    const C = { root: root, body: body, cards: cards, heads: heads, rows: rows, cols: cols, f: rows - 1, q: 0, pan: 0, base: o };
    if (!o.mini) root.appendChild(el("div", "w41-tray"));
    root.appendChild(body); const link = el("div", "w41-rope link"), turn = el("div", "w41-rope link turn"); body.appendChild(link); body.appendChild(turn);
    if (o.head) DAY.forEach(function (d, i) { const h = el("b", "w41-head" + (i === 0 ? " sun" : i === 6 ? " sat" : ""), d); h.style.setProperty("--x", i); heads.push(h); body.appendChild(h); });
    for (let r = 0; r < rows; r++) { const w = el("div", "w41-row"), a = r ? 0 : start, b = Math.min(cols, start + o.days - r * cols), rope = el("div", "w41-rope"); rope.style.setProperty("--x", a); rope.style.setProperty("--n", b - a); weeks.push(w); body.appendChild(w); w.appendChild(rope); }
    for (let d = 1; d <= o.days; d++) { const i = start + d - 1, k = el("div", "w41-card" + (o.blank ? " blank" : "")); k.style.setProperty("--x", i % cols); k.appendChild(el("b", "", String(d))); cards[d] = k; weeks[Math.floor(i / cols)].appendChild(k); }
    C.col = function (d) { return (start + d - 1) % cols; }; C.row = function (d) { return Math.floor((start + d - 1) / cols); };
    C.place = function () {
      const q = C.q, drop = Math.min(1, q / .16), slide = Math.max(0, (q - .12) / .88);
      root.style.setProperty("--f", C.f); weeks.forEach(function (w, r) { let x = 0, y = r; if (r > C.f) { x = cols * (r - C.f) - cols * slide; y = C.f + drop; } w.style.transform = "translate(" + px((x - C.pan) * C.c) + "," + px(y * C.h) + ")"; });
      // 꺾인 자리: 윗줄 토요일 끝에서 오른쪽 가장자리를 타고 내려와, 두 줄 사이를 지나 아랫줄 첫 카드까지(숫자를 가로지르지 않는다)
      const on = q > 0 && q < 1; link.style.opacity = on && slide > 0 ? 1 : 0; turn.style.opacity = on ? 1 : 0; if (on) { const x0 = cols * C.c, y0 = C.hh + (C.f + .03) * C.h, th = C.h * .13, down = drop * C.h * .93; link.style.left = px(x0 * (1 - slide)); link.style.top = px(y0 + down); link.style.width = px(x0 * slide); turn.style.left = px(x0 + th / 2); turn.style.top = px(y0); turn.style.width = px(down + th); }
    };
    C.size = function (x, y, c, h) {   // x, y = 바깥 왼쪽 위
      C.c = c; C.h = h; C.hh = o.head ? (o.mini ? Math.max(19, h * .5) : Math.max(24, h * .5) + pad(c) * .6) : 0; const p = o.mini ? 0 : pad(c), s = root.style; C.p = p; s.setProperty("--c", px(c)); s.setProperty("--h", px(h)); s.setProperty("--hh", px(C.hh)); s.setProperty("--p", px(p)); put(root, x, y, c * cols + p * 2, h * rows + C.hh + p * 2); C.place();
    };
    C.at = function (d) { return [root.offsetLeft + C.p + (C.col(d) + .5) * C.c, root.offsetTop + C.p + C.hh + (C.row(d) + 1) * C.h]; };   // 카드 아래 가운데
    C.hit = function (e) { const b = body.getBoundingClientRect(), u = (e.clientX - b.left) / C.c, m = C.p / C.c, x = u < 0 && u >= -m ? 0 : u >= cols && u <= cols + m ? cols - 1 : Math.floor(u), y = Math.floor((e.clientY - b.top - C.hh) / C.h); if (x < 0 || x >= cols || y < 0 || y >= rows) return 0; const d = y * cols + x - start + 1; return d >= 1 && d <= o.days ? d : 0; };
    C.show = function (d, on) { const k = cards[d]; if (k.classList.contains("blank") === !on) return; k.classList.toggle("blank", !on); if (on) again(k, "w41-flip"); };
    C.paw = function (d) { const k = cards[d], w = img(PAW, "w41-paw"); k.appendChild(w); return w; };
    C.clean = function () { root.querySelectorAll(".w41-paw").forEach(function (n) { n.remove(); }); cards.forEach(function (k) { k.classList.remove("on", "past"); }); heads.forEach(function (h) { h.classList.remove("on"); }); };
    C.nudge = function (d) { again(d ? cards[d] : root, "w41-nudge"); sfx("poke", 0.35); };
    C.column = function (col) { const l = []; for (let d = 1; d <= o.days; d++) if (C.col(d) === col) l.push(d); return l; };
    return C;
  }

  function dogs(root) {
    const d = img(DOUGH.sit, "why-dog w41-dough", "도우"), r = img(RON.sit, "why-dog small w41-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r); let home = [0, 0, 0], where = null;
    function pose(n, set, name) { if (n.dataset.pose === name) return; n.dataset.pose = name; n.src = set[name]; n.classList.toggle("cheer", name === "cheer"); n.classList.toggle("run", name === "run" && !where); }
    function seat() { if (!where) { put(r, home[0], home[1], home[2]); return; } const c = where[0], p = c.at(where[1]), s = Math.max(40, c.c * 1.02); put(r, p[0] - s / 2, p[1] - s * .97, s); }
    return {
      dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, r: r, seat: seat,
      // 도우는 x 에서, 로니는 rx 에서 시작하고 바닥이 y
      put: function (x, rx, y, D) { put(d, x, y - D, D); home = [rx, y - D * .5, D * .5]; seat(); },
      // 달력 위 d일 칸으로 폴짝. ms 뒤에 닿는다
      go: function (cal, day, ms, left) { where = [cal, day]; r.classList.add("walk"); r.classList.toggle("back", !!left); pose(r, RON, "run"); r.classList.remove("run"); r.style.setProperty("--t", ms + "ms"); seat(); again(r, "w41-step"); },
      home: function (name) { where = null; r.classList.remove("back", "w41-step"); r.style.setProperty("--t", "380ms"); seat(); pose(r, RON, name || "sit"); setTimeout(function () { if (!where) r.classList.remove("walk"); }, 420); }
    };
  }

  /* 큰 달력 하나 + 강아지 */
  function makeRoom(cal) {
    const root = el("div", "w41-room"); root.appendChild(cal.root); const D = dogs(root), O = { root: root, D: D, cal: cal }; stage.appendChild(root);
    O.fit = function () {
      const z = area(), W = z.W, H = z.H; let c, h;
      function sizes(w, hh, cap) { c = Math.min(w / 7.38, (w - 16) / 7, cap); h = Math.min(hh / (cal.rows + .97), (hh - 45) / cal.rows); h = Math.min(h, c * 1.12); if (h < 44) h = 44; c = Math.min(c, h * 1.35); }
      if (z.flat) { const x = 268, w = W - x; sizes(w, H - 60, 80);  cal.size(x + (w - c * 7.3) / 2, 0, c, h); const d = Math.min(H - 118, 170); D.put(4, 4 + d + 4, H, d); }
      else if (z.wide) { sizes(W * (stage.classList.contains("w41-intro") ? .62 : .69), H, 110); const w = c * 7.3, th = outer(c, h, cal.rows), x = (W - w) / 2; cal.size(x, Math.max(0, (H - th) / 2), c, h); const d = Math.min(x - 8, 250); D.put((x - d) / 2, x + w + (x - d * .5) / 2 - 4, H - 4, d); }
      else { const dh = Math.min(Math.max(H * .27, 100), 250); sizes(W, H - dh - 8, 116); if (window.innerWidth <= 350) { c = W / 7; h = Math.max(44, h); } const th = outer(c, h, cal.rows), rest = H - th, d = Math.max(96, Math.min(rest - 14, W * .5, 270)); cal.size((W - c * 7 - 2 * pad(c)) / 2, Math.max(0, (rest - d) / 3), c, h); const g = W * .06, x = (W - d * 1.5 - g) / 2; D.put(x, x + d + g, H, d); }
    };
    cur = O; O.fit(); return O;
  }

  /* 로니가 from 에서 n 칸을 하루씩 걷는다. o.count 면 하나…일곱 소리에 맞춘다, o.sum 이면 식도 한 걸음씩, o.flip 이면 밟은 카드가 뒤집힌다 */
  async function walk(O, from, n, tok, o) {
    o = o || {}; const D = O.D, cal = O.cal, dir = n < 0 ? -1 : 1, N = Math.abs(n), ms = o.count ? 260 : Math.min(300, Math.max(120, 3000 / N)); O.busy = true;
    D.go(cal, from, 320); await after(380, tok);
    for (let k = 1; k <= N; k++) {
      const d = from + dir * k;
      if (o.count) { const i = (k - 1) % 7; if (i === 0) { await heard(tok); say("하나 둘 셋 넷 다섯 여섯 일곱!", "count"); } await beat(COUNT_AT[i], tok); }
      D.go(cal, d, ms * .8, dir < 0); if (!o.count) sfx("note_marimba", 0.45); else sfx("step", 0.4);
      if (o.count) await after(ms * .8, tok); else await after(ms, tok);
      if (o.flip) cal.show(d, true); cal.paw(d); if (o.sum) sum(from, dir * k);
    }
    O.busy = false; return from + n;
  }
  // 세는 소리가 at 초에 닿을 때까지(소리가 안 나면 시간으로)
  function beat(at, tok) { if (!talking()) return after(260, tok); const a = line, t0 = Date.now(); return new Promise(function (res) { (function f() { if (tok !== scene) return; if (a.currentTime >= at - .1 || a.ended || a !== line || a.paused || Date.now() - t0 > 2600) res(); else setTimeout(f, 25); })(); }); }
  // 같은 요일이 위에서 아래로 차례로 빛난다
  async function column(cal, col, tok) { if (cal.heads[col]) { cal.heads[col].classList.add("on"); again(cal.heads[col], "w41-hop"); } for (const d of cal.column(col)) { cal.cards[d].classList.add("on"); again(cal.cards[d], "w41-hop"); sfx("note_bell", 0.4); await after(170, tok); } }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); const title = el("p", "why-title w41-title", "왜 그럴까?"); title.appendChild(el("b", "", "달력"));
    const O = makeRoom(makeCal({ start: 0, days: 31, head: true })); sceneBox.appendChild(title); O.D.ron("cheer");
    O.root.addEventListener("pointerdown", function (e) { const d = O.cal.hit(e); if (d) O.cal.nudge(d); });
    button("시작!", "primary", function () { title.remove(); sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 — 줄을 당겨 접고, 며칠 뒤(전)를 눌러 걸어가 본다 */
  function play() {
    const r = R(), tok = enter(0, "play"), first = round % ROUNDS.length === 0, cal = makeCal({ start: r.start, days: r.days, head: true }), O = makeRoom(cal), D = O.D, last = cal.rows - 1, found = [];
    let phase = "wait", drag = null, askAt = 0, told = false; cal.f = 0; cal.place();
    const hint = img(PAW, "w41-hand", ""); cal.body.appendChild(hint);
    function ready() { phase = "pull"; O.root.classList.add("live"); }
    function slideTo(p, ms) { cal.root.style.setProperty("--t", ms + "ms"); cal.root.classList.add("glide"); cal.pan = p; cal.place(); return after(ms + 60, tok).then(function () { cal.root.classList.remove("glide"); }); }
    (async function () {
      if (first) {   // 로니가 줄을 따라 끝까지 달려갔다 온다
        say("날짜 줄이 끝도 없이 길어!", "long"); D.ron("run"); await after(500, tok); sfx("dash", 0.4); await slideTo(r.start + r.days - 7, 2300); await after(500, tok); await slideTo(0, 1100); await heard(tok); D.ron("oops");
      }
      D.dough("point"); ready(); say("줄을 왼쪽으로 당겨 봐!", "pull");
    })();
    // 남은 q 를 끝까지 움직인다
    function tween(to, ms) {
      if (calm) { cal.q = to; cal.place(); return Promise.resolve(); }
      const a = cal.q, t0 = performance.now(); return new Promise(function (res) { (function f() { if (tok !== scene) return; const k = Math.min(1, (performance.now() - t0) / ms); cal.q = a + (to - a) * (1 - (1 - k) * (1 - k)); cal.place(); if (k < 1) requestAnimationFrame(f); else res(); })(); });
    }
    function snap() {   // 한 줄이 딱 맞았다: 토요일에서 꺾여 일요일로
      cal.f++; cal.q = 0; cal.place(); sfx(cal.f === last ? "unlock" : "m_wood", 0.6); const a = cal.f * 7 - r.start, c = cal.cards[a]; again(c, "w41-hop"); again(cal.cards[a + 1], "w41-hop"); again(cal.heads[6], "w41-hop"); again(cal.heads[0], "w41-hop");
      if (first && !told) { told = true; heard(tok).then(function () { if (phase === "pull" || phase === "auto") say("토요일 다음은 아래 줄로 내려와!", "fold"); }); }
    }
    async function finish(all) {   // 한 줄(all 이면 끝까지) 접기
      phase = "auto"; O.root.classList.remove("live"); D.ron("run");
      do { sfx("rope", 0.4); await tween(1, all ? 380 : 420 * (1 - cal.q) + 60); snap(); if (all) await after(110, tok); } while (all && cal.f < last);
      if (cal.f < last) { D.ron("sit"); ready(); return; } folded();
    }
    async function folded() {
      phase = "lock"; O.root.classList.remove("live"); D.dough("wow"); D.ron("cheer"); await heard(tok); if (first && !told) return;
      sfx("sparkle", 0.6); again(cal.root, "w41-pop"); say("이제 달력이 다 만들어졌어!", "done"); await rest(700, tok); ask();
    }
    function ask() { cal.clean(); D.dough("think"); D.ron("sit"); if (r.col == null) { cal.cards[r.from].classList.add("on"); chips([r.from + "일", r.step < 0 ? "−" : "+", r.step === -7 || r.step === 7 ? "일주일" : "2주", "=", "?"]); } else chips(["토요일", "=", "?"]); say(r.ask, "q" + (round % ROUNDS.length + 1)); phase = "ask"; askAt = Date.now(); }
    async function tapped(d) {
      if (Date.now() - askAt < 450) return; if (!d) { cal.nudge(0); return; } if (r.col != null) { find(d); return; } if (d === r.from) { cal.nudge(d); return; }
      phase = "lock"; const n = d - r.from; sfx("tap", 0.5); again(cal.cards[d], "w41-hop"); D.go(cal, r.from, 320); await heard(tok);
      if (n !== r.step) {
        D.dough("sit"); say("하루씩 걸어서 세어 보자!", "walk"); await after(300, tok); await walk(O, r.from, n, tok, { sum: true }); cal.cards[d].classList.add("on"); if (cal.heads[cal.col(d)]) { cal.heads[cal.col(d)].classList.add("on"); again(cal.heads[cal.col(d)], "w41-hop"); } D.r.src = RON.oops; D.r.dataset.pose = "oops"; sfx("m_hollow", 0.5);
        await hold(700, tok); D.home("count"); if (n * r.step < 0) say("이번에는 반대쪽으로 걸어 보자!", "back"); else { say("일주일은 딱 일곱 걸음이야!", "seven"); await seventh(r.from, n, tok); } await hold(1300, tok); ask(); return;
      }
      if (Math.abs(n) > 7) { say("하루씩 걸어서 세어 보자!", "walk"); await after(200, tok); }   // 두 바퀴는 소리로 세면 너무 길다: 식으로 센다
      await walk(O, r.from, n, tok, { count: Math.abs(n) === 7, sum: true }); cal.cards[d].classList.add("on"); await rest(550, tok);
      D.home("cheer"); D.dough("cheer"); sum(r.from, n, true); sfx("correct", 0.7); burst(cal.cards[d], 12, BITS); say(r.land, "land" + (round % ROUNDS.length + 1)); await rest(900, tok);
      if (first) await near(); finale(cal.col(d));
    }
    // 말한 "일곱 걸음"을 달력에서 보여 준다: 덜 걸었으면 일곱째까지 발자국을 더 찍고, 더 걸었으면 넘친 발자국을 흐리게 한 뒤 일곱째 칸에 불을 켠다
    async function seventh(from, n, tok) {
      const dir = n < 0 ? -1 : 1, N = Math.abs(n), to = from + dir * 7, c = cal.col(to); if (N !== 7) { cal.cards[from + n].classList.remove("on"); cal.heads[cal.col(from + n)].classList.remove("on"); }
      for (let k = 8; k <= N; k++) cal.cards[from + dir * k].classList.add("past"); for (let k = N + 1; k <= 7; k++) { cal.paw(from + dir * k); sfx("step", 0.4); sum(from, dir * k); await after(200, tok); }
      sum(from, dir * 7); cal.cards[to].classList.add("on"); again(cal.cards[to], "w41-hop"); cal.heads[c].classList.add("on"); again(cal.heads[c], "w41-hop"); sfx("note_bell", 0.5);
    }
    // 접기 전에는 멀리 있던 날들이 위아래로 붙는다
    async function near() {
      cal.root.querySelectorAll(".w41-paw").forEach(function (n) { n.remove(); }); D.dough("sit"); D.ron("count"); [3, 10, 17].forEach(function (d) { cal.cards[d].classList.add("on"); }); cal.f = 0; cal.root.style.setProperty("--t", "600ms"); cal.root.classList.add("glide"); cal.place(); sfx("whoosh", 0.4); await after(700, tok); await slideTo(14, 1300); await after(350, tok); await slideTo(0, 700);
      while (cal.f < last) { await tween(1, 300); cal.f++; cal.q = 0; cal.place(); sfx("m_wood", 0.5); } [3, 10, 17].forEach(function (d) { again(cal.cards[d], "w41-hop"); }); sfx("sparkle", 0.5); say("멀리 있던 날이 위아래로 딱 붙었어!", "near"); await rest(900, tok);
    }
    function find(d) {
      if (cal.col(d) !== r.col) { cal.nudge(d); again(cal.heads[cal.col(d)], "w41-hop"); if (!talking()) say("여기는 토요일이 아니야!", "other"); return; }
      if (found.indexOf(d) >= 0) { again(cal.cards[d], "w41-hop"); return; } found.push(d); cal.cards[d].classList.add("on"); again(cal.cards[d], "w41-hop"); sfx("pop", 0.6); burst(cal.cards[d], 5, BITS);
      const all = cal.column(r.col); chips(["토요일", "=", found.length + "번"]); if (found.length === all.length) weekly(all);
    }
    async function weekly(all) {   // 6 → 13 → 20 → 27: 한 바퀴에 한 칸씩 아래로
      phase = "lock"; D.dough("wow"); await rest(350, tok); D.go(cal, all[0], 350); await after(450, tok); const list = [all[0] + "일"]; chips(list);
      for (let i = 1; i < all.length; i++) { for (let d = all[i - 1] + 1; d <= all[i]; d++) { D.go(cal, d, 95); if (d < all[i]) cal.paw(d); await after(105, tok); } sfx("note_bell", 0.5); again(cal.cards[all[i]], "w41-hop"); list.push("→", all[i] + "일"); chips(list); await after(260, tok); }
      D.home("cheer"); D.dough("cheer"); sfx("correct", 0.7); burst(cal.cards[all[1]], 12, BITS); say(r.land, "land4"); await rest(900, tok); finale(r.col);
    }
    async function finale(col) { phase = "done"; cal.root.querySelectorAll(".w41-paw").forEach(function (n) { n.remove(); }); sfx("fanfare", 0.45); D.ron("cheer"); D.dough("cheer"); say("일주일이 7일이라서 같은 요일이야!", "why"); await column(cal, col, tok); await rest(600, tok); D.dough("wow"); D.ron("sit"); button("눈으로 맞히기 →", "primary", look); }

    O.root.addEventListener("pointerdown", function (e) {
      if (e.isPrimary === false) return; if (phase === "ask") { if (inside(cal.root, e, 0)) tapped(cal.hit(e)); return; }
      if (phase !== "pull") { const d = cal.hit(e); if (d && !O.busy && phase !== "auto" && cal.f === last) { cal.nudge(d); } else if (inside(cal.root, e, 0)) sfx("poke", 0.25); return; }
      drag = { id: e.pointerId, x: e.clientX, far: 0 }; try { O.root.setPointerCapture(e.pointerId); } catch (x) {}
    });
    O.root.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id || phase !== "pull") return; const dx = drag.x - e.clientX; drag.far = Math.max(drag.far, Math.abs(dx)); if (drag.far < 7) return; O.root.classList.remove("live"); D.ron("run");
      if (dx < -30 && !drag.no) { drag.no = true; cal.nudge(0); }
      cal.q = Math.max(0, Math.min(1, dx / (cal.c * 3.6))); cal.place();
      if (cal.q >= 1) { drag.x = e.clientX; if (!first) { finish(true); drag = null; return; } snap(); if (cal.f === last) { drag = null; folded(); } }
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ty) {
      O.root.addEventListener(ty, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; if (phase !== "pull") return;
        if (ty === "pointerup" && (g.far < 7 || cal.q > .16)) { finish(!first); return; }
        phase = "auto"; tween(0, 200).then(function () { D.ron("sit"); ready(); });
      });
    });
  }

  /* 2: 눈으로 맞히기 — 숫자를 가린 달력. 틀리면 로니가 고른 날까지 실제로 걸어 본다 */
  function look() {
    const r = R(), q = r.look, tok = enter(1, "look"), cal = makeCal({ start: r.start, days: r.days, head: true, blank: true }), O = makeRoom(cal), D = O.D, btns = [], date = q.kind === "date", n = q.to - q.from, right = date ? q.to + "일" : DAY[cal.col(q.to)] + "요일"; let busy = false;
    if (date) { const t = cal.cards[q.to]; t.classList.add("ask"); t.appendChild(el("i", "", "?")); }
    function reset() { cal.clean(); cal.cards.forEach(function (k, d) { cal.show(d, d === q.from); }); cal.cards[q.from].classList.add("on"); }
    function askNow() { reset(); chips(date ? [q.from + "일", n < 0 ? "↑" : "↓", "?"] : [q.to + "일", "=", "?"]); say(q.ask, "lq" + (round % ROUNDS.length + 1)); D.dough("think"); D.ron("peek"); } askNow();
    O.root.addEventListener("pointerdown", function (e) { if (!busy && inside(cal.root, e, 0)) cal.nudge(cal.hit(e)); });
    q.opts.forEach(function (v) {
      const b = button(v, "", async function () {
        if (busy) { sfx("poke", 0.3); return; } busy = true;
        if (v !== right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w41-dim"); }); D.dough("sit"); sfx("m_wood", 0.5); D.go(cal, q.from, 320); await heard(tok);
          if (date) { const d = parseInt(v, 10); say("하루씩 걸어서 세어 보자!", "walk"); await after(250, tok); await walk(O, q.from, d - q.from, tok, { flip: true, sum: true }); D.r.src = RON.oops; D.r.dataset.pose = "oops"; sfx("m_hollow", 0.5); again(cal.cards[q.to], "w41-hop"); await hold(500, tok); D.home("count"); say("여기는 물음표 칸이 아니야!", "notq"); await hold(1300, tok); }
          else { const slow = !b.parentNode.dataset.told41; b.parentNode.dataset.told41 = 1; if (!slow) say("하루씩 걸어서 세어 보자!", "walk"); await walk(O, q.from, 7, tok, { flip: true, sum: true, count: slow }); await heard(tok); D.home("count"); const c = cal.col(q.from); cal.cards[q.from + 7].classList.add("on"); cal.heads[c].classList.add("on"); again(cal.heads[c], "w41-hop"); sfx("note_bell", 0.5); say("일주일 뒤는 같은 요일이네!", "same7"); await hold(1500, tok); }
          busy = false; btns.forEach(function (x) { x.classList.remove("w41-dim"); }); askNow(); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); await heard(tok); await walk(O, q.from, n, tok, { flip: true, sum: true }); await after(400, tok); D.home("cheer"); D.dough("cheer"); cal.cards[q.to].classList.remove("ask"); cal.cards[q.to].classList.add("on"); cal.heads[cal.col(q.to)].classList.add("on"); again(cal.heads[cal.col(q.to)], "w41-hop");
        if (date) sum(q.from, n, true); else chips([q.to + "일", "=", "!" + right]); sfx("sparkle", 0.7); burst(cal.cards[q.to], 12, BITS); say("맞아! 일주일은 7일이니까!", "right"); await rest(1000, tok); D.dough("wow"); D.ron("sit"); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3: 견주기 */
  function duo() {
    const r = R(), q = r.duo, tok = enter(2, "duo"), root = el("div", "w41-room"), btns = []; let busy = false;
    const cals = q.kind === "same" ? [0, 1].map(function () { return makeCal({ mini: true, start: r.start, days: 14, head: true, blank: true }); }) : q.kind === "fold" ? [makeCal({ mini: true, cols: 5, days: 15 }), makeCal({ mini: true, days: 21 })] : [0, 1].map(function () { return makeCal({ mini: true, days: 14, blank: true }); });
    const L = cals.map(function (c, i) { const x = { cal: c, root: el("div", "w41-panel"), name: el("p", "w41-name", q.names[i]) }; x.root.appendChild(x.name); x.root.appendChild(c.root); root.appendChild(x.root); return x; });
    const D = dogs(root); stage.appendChild(root); cur = { fit: fit };
    function fit() {
      const z = area(), W = z.W, H = z.H, rows = cals[0].rows, u = rows + (q.kind === "same" ? .55 : 0);
      function lay(x, y, w, h, side, top) { const c = Math.min((w - side - 20) / 7, (h - top - 10) / u, 96), hh = Math.min((h - top - 10) / u, c * 1.15); return function (p, i) { put(p.root, x[i], y[i], w, h); p.root.classList.toggle("side", !!side); p.cal.size(side + (w - side - c * p.cal.cols) / 2, top + (h - top - 8 - hh * u) / 2, c, hh); }; }
      if (z.wide) { const w = (W - 20) / 2, d = Math.min(H * .44, 250), c = Math.min((w - 20) / 7, (H - d - 80) / u, 96), h = c * u + 78, y = Math.max(0, (H - h - d) / 2.4); L.forEach(lay([0, w + 20], [y, y], w, h, 0, 58)); D.put(W * .5 - d * 1.15, W * .5 + d * .4, H - 2, d); return; }
      let x = 0, w = W, h0 = H, side = 0, top = W >= 700 ? 54 : 34; if (z.flat) { x = 268; w = W - x; h0 = H - 58; side = 112; top = 6; const d = Math.min(H - 118, 170); D.put(4, d + 8, H, d); } else { const d = Math.min(Math.max(H * .25, 98), 250); h0 = H - d - 6; const g = W * .06, dx = (W - d * 1.5 - g) / 2; D.put(dx, dx + d + g, H, d); }
      const most = (h0 - 10) / 2, c = Math.min((w - side - 20) / 7, (most - top - 10) / u, 96), h = Math.min(most, c * 1.15 * u + top + 10), y = (h0 - h * 2 - 10) / 2; L.forEach(lay([x, x], [y, y + h + 10], w, h, side, top));
    }
    function reset() { L.forEach(function (p, i) { p.cal.clean(); p.cal.cards.forEach(function (k, d) { k.firstChild.textContent = d; if (q.kind !== "fold") p.cal.show(d, q.kind === "same" && d === 4); }); }); }
    function askNow() { reset(); say(q.ask, "dq" + (q.kind === "same" ? 1 : q.kind === "fold" ? 2 : 3)); D.dough("think"); D.ron("peek"); }
    fit(); askNow(); D.seat();
    root.addEventListener("pointerdown", function (e) { if (!busy) L.forEach(function (p) { if (inside(p.root, e, 0)) p.cal.nudge(0); }); });
    // 똑같은 방법으로 두 쪽을 나란히 보여 준다
    async function reveal() {
      if (q.kind === "same") for (let i = 0; i < 2; i++) { const c = cals[i], to = [11, 14][i]; c.cards[4].classList.add("on"); again(c.cards[4], "w41-hop"); await after(250, tok); c.show(to, true); c.cards[to].classList.add("on"); sfx("carddraw", 0.6); [4, to].forEach(function (d) { c.heads[c.col(d)].classList.add("on"); again(c.heads[c.col(d)], "w41-hop"); }); await after(700, tok); }
      else if (q.kind === "fold") for (let i = 0; i < 2; i++) { const c = cals[i]; for (let k = 0; k < 3; k++) { const d = 1 + k * c.cols, n = c.cards[d]; n.firstChild.textContent = DAY[(r.start + d - 1) % 7]; n.classList.add("on"); again(n, "w41-flip"); sfx("carddraw", 0.6); await after(330, tok); } }
      else for (let d = 1; d <= 14; d++) { let any = false; cals.forEach(function (c, i) { if (d <= q.far[i]) { c.paw(d); again(c.cards[d], "w41-hop"); any = true; } }); if (!any) break; sfx("step", 0.5); await after(170, tok); }
    }
    const words = q.kind === "same" ? ["달력에 놓아 보자!", "lay"] : q.kind === "fold" ? ["요일을 적어 보자!", "week"] : ["하루씩 발자국을 찍어 보자!", "stamp"];
    q.names.concat(q.both).forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) { sfx("poke", 0.3); return; } busy = true;
        if (i !== q.right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w41-dim"); }); D.dough("sit"); D.ron("count"); sfx("m_wood", 0.5); await heard(tok); say(words[0], words[1]); await after(200, tok); await reveal(); await hold(1700, tok); busy = false; btns.forEach(function (x) { x.classList.remove("w41-dim"); }); askNow(); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("count"); await heard(tok); await reveal(); await after(450, tok); L.forEach(function (p, k) { if (q.right === 2 || q.right === k) p.root.classList.add("win"); if (q.far) p.name.textContent = q.names[k] + " = " + q.far[k] + "걸음"; });
        D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(L[q.right % 2].root, 10, BITS); say(q.yes, "dr" + (round % ROUNDS.length + 1)); await rest(1200, tok); D.dough("wow"); D.ron("sit"); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 날짜를 톡 누르면 같은 요일이 차례로 빛난다 */
  function tell() {
    const r = R(), tok = enter(3, "say"), cal = makeCal({ start: r.start, days: r.days, head: true }), O = makeRoom(cal); let busy = false; O.D.dough("think"); O.D.ron("count"); say("왜 그럴까? 말해 줘!", "tell");
    O.root.addEventListener("pointerdown", async function (e) { const d = cal.hit(e); if (!d) return; if (busy) { sfx("poke", 0.3); return; } busy = true; cal.clean(); await column(cal, cal.col(d), tok); busy = false; });
    actions.appendChild(el("p", "why-note w41-note", "어른에게: “일주일이 7일이라서 바로 아래는 7일 뒤 같은 요일이야!”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const l = el("a", "why-btn w41-map", "지도로"); l.href = "./"; actions.appendChild(l);
    // 앞 단추를 톡톡 누르던 손에 딸려 나가지 않게: kit 의 새 단추와 같은 0.6초
    const born = Date.now(); let until = born + 600; l.addEventListener("click", function (e) { const now = Date.now(); if (!calm && now < until) { e.preventDefault(); until = Math.min(now + 600, born + 1800); } });
    K.finish(); O.fit();
  }

  intro();
})();
