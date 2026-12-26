/* 27주: 어림하기. 조개 열 개가 딱 들어가는 그물을 대 보고, 그물이 몇 번쯤 들어가는지로 '몇십쯤'을 고른다.
   정답은 실제 수와 차이가 가장 작은 보기 하나. 조개 자리는 열 자리 묶음(가로 5.35칸 × 세로 2.6칸)으로 미리 짜고
   묶음 안에서 흩뜨려, 어디에 놓아도 그물에는 정확히 10개가 들어간다. 크기는 한 칸(--c)의 배수.
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 27, voice: "voice/w27/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const DOUGH = { net: "art/w27-dough-net.webp", peek: "art/w27-dough-peek.webp", sit: "art/w16-dough-sit.webp", point: "art/w16-dough-point.webp", think: "art/w16-dough-think.webp", cheer: "art/w16-dough-cheer.webp" };
  const RON = { sit: K.RON.sit, shell: "art/w27-ronnie-shell.webp", run: K.RON.run, cheer: K.RON.cheer, wow: "art/w12-ronnie-oops.webp", think: "art/w18-ronnie-think.webp" };
  const NET = "art/w27-net.webp", DENT = "art/w27-dent.webp", SHELL = ["art/shell-pink.webp", "art/shell-blue.webp"];
  // 한 판: 그물로 어림할 조개 수와 보기, 눈으로 어림할 수와 보기, 30에 견줄 두 수(28·32 는 똑같이 가깝다)
  const ROUNDS = [
    { play: 38, opts: [20, 30, 40], look: 29, lopts: [20, 30, 40], duo: [29, 21] },
    { play: 21, opts: [20, 30, 40], look: 42, lopts: [30, 40, 50], duo: [28, 32] },
    { play: 32, opts: [20, 30, 40], look: 48, lopts: [30, 40, 50], duo: [38, 31] },
    { play: 49, opts: [30, 40, 50], look: 22, lopts: [20, 30, 40], duo: [32, 24] }
  ];
  const TIMES = { 20: "두", 30: "세", 40: "네", 50: "다섯" };
  function best(n, opts) { return opts.slice().sort(function (a, b) { return Math.abs(a - n) - Math.abs(b - n); })[0]; }
  // 어림한 수 k 와 실제 수 n 의 차이를 눈에 보이는 말로
  function gap(k, n) { return k > n ? (k - n) + "자리 비어" : (n - k) + "개 남아"; }
  let round = 0, scene = 0, view = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function U(x) { return "calc(var(--c)*" + x + ")"; }
  function put(n, x, y, w, h) { n.style.left = U(x); n.style.top = U(y); if (w != null) n.style.width = U(w); if (h != null) n.style.height = U(h); return n; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; view = null; K.clear(step); K.scene.classList.add("w27-scene"); stage.classList.add("w27-stage", "w27-" + m); actions.className = "why-actions w27-act-" + m; return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 내레이션 줄 길이(초). 화면이 스스로 잇는 줄은 앞 줄이 끝난 뒤에 말한다
  const LEN = { net: 2.76, ten: 3.42, last: 2.54, lost: 3.42, full: 1.96, empty: 1.9, ask: 2.1, lo: 2.62, hi: 2.8, near: 2.96, aha38: 3.46, aha21: 3.32, aha32: 3.14, aha49: 3.52, real38: 3.08, real21: 3.1, real32: 3.1, real49: 3.32, look: 3.2, right: 3.25, which: 2.9, duohint: 2.32, same: 4.14, diff: 3.62, tell: 2.36 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); if (name) talkEnd = Date.now() + (LEN[name] || 3) * 1000 + 200; }
  function heard(tok) { return new Promise(function (res) { (function look() { const left = talkEnd - Date.now(); if (left > 0) setTimeout(look, left); else if (tok === scene) res(); })(); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }

  /* ---------- 조개밭 ---------- */
  const PW = 5.35, PH = 2.6, SW = .84, SH = .75;
  function seeded(s) { return function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }
  // 열 자리: 다섯씩 두 줄에서 시작해 흔들고, 서로 겹치지 않을 때까지 밀어낸다
  function slots(rnd) {
    const p = []; for (let i = 0; i < 10; i++) p.push({ x: .62 + (i % 5) * 1.03 + (rnd() - .5) * .8, y: .72 + (i / 5 | 0) * 1.16 + (rnd() - .5) * .9, r: Math.round((rnd() - .5) * 70) });
    for (let k = 0; k < 400; k++) {
      for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) {
        const a = p[i], b = p[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, m = (.95 - d) / 2; if (m <= 0) continue;
        a.x -= dx / d * m; a.y -= dy / d * m; b.x += dx / d * m; b.y += dy / d * m;
      }
      p.forEach(function (q) { q.x = Math.max(.6, Math.min(PW - .6, q.x)); q.y = Math.max(.72, Math.min(PH - .6, q.y)); });
    }
    return p;
  }
  // 마지막 묶음에서 조개가 놓이는 자리 순서(남은 자리가 흩어져 보이게)
  const FILL = [7, 1, 4, 0, 8, 3, 5, 9, 2, 6];
  /* n 개를 열 자리 묶음 many 개에 놓는다. straight 는 견주기 상자(위에서부터 차례로) */
  function makeField(n, many, straight) {
    const root = el("div", "w27-field"), rnd = seeded(n * 97 + many), P = []; root.setAttribute("aria-label", "모래밭의 조개");
    const at = []; for (let i = 0; i < many; i++) at.push(i);
    if (!straight) for (let i = many - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0, t = at[i]; at[i] = at[j]; at[j] = t; }
    for (let i = 0; i < many; i++) {
      const g = el("div", "w27-patch"), have = Math.max(0, Math.min(10, n - i * 10)), full = have === 10, S = slots(rnd), order = straight ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : FILL, shells = [];
      g.style.width = U(PW); g.style.height = U(PH);
      order.forEach(function (k, m) {
        const q = S[k], dent = put(img(DENT, "w27-dent"), q.x - SW / 2, q.y - SH / 2, SW, SH); dent.style.setProperty("--r", q.r + "deg");
        if (m >= have) { dent.classList.add("blank"); g.appendChild(dent); return; }
        const s = put(el("div", "w27-shell"), q.x - SW / 2, q.y - SH / 2, SW, SH); s.style.setProperty("--r", q.r + "deg"); s.appendChild(img(SHELL[rnd() < .5 ? 0 : 1], "", "")); g.appendChild(s); shells.push(s);
      });
      const net = put(img(NET, "w27-net"), .04, .04, PW - .08, PH - .08); g.appendChild(net);
      const tag = el("b", "w27-tag", String(have)); g.appendChild(tag); root.appendChild(g);
      P.push({ tag: tag, pos: order.slice(0, have).map(function (k) { return S[k]; }), el: g, net: net, shells: shells, have: have, full: full, on: false, at: at[i] });
    }
    const F = { root: root, P: P, n: n, w: 0, h: 0 };
    F.layout = function (cols) {
      const rows = Math.ceil(many / cols), lastN = many - (rows - 1) * cols; F.w = cols * PW; F.h = rows * PH; root.style.width = U(F.w); root.style.height = U(F.h);
      P.forEach(function (p) { const r = p.at / cols | 0, c = p.at % cols + (r === rows - 1 ? (cols - lastN) / 2 : 0); p.el.style.left = U(c * PW); p.el.style.top = U(r * PH); p.el.style.zIndex = r + 1; });
    };
    // 그물 하나를 얹거나 걷는다
    F.net = function (p, on, quiet) {
      if (p.on === on) return; p.on = on; p.el.classList.toggle("on", on); if (!on) { p.el.classList.remove("tagged"); return; }
      again(p.el, "drop"); if (!quiet) sfx("swishnet", 0.6); p.shells.forEach(function (s, i) { s.style.animationDelay = i * 25 + "ms"; again(s, "hop"); }); if (p.full) p.el.classList.add("tagged");
    };
    // k 개 자리만큼만 그물을 대 본 모습. 남은 조개는 반짝이고 빈자리는 움푹하게 보인다
    F.show = async function (k, tok) {
      P.forEach(function (p) { p.shells.forEach(function (s) { s.classList.remove("left"); }); });
      for (let i = many - 1; i >= 0; i--) if (i * 10 >= k && P[i].on) { F.net(P[i], false); sfx("whoosh", 0.25); }
      for (let i = 0; i < many; i++) if (i * 10 < k && !P[i].on) { F.net(P[i], true); await wait(230); if (tok !== scene) return; }
      P.forEach(function (p) { p.el.classList.toggle("dents", p.on); });
      let left = 0; P.forEach(function (p) { if (!p.on) p.shells.forEach(function (s) { s.classList.add("left"); left++; }); }); if (left) sfx("note_marimba", 0.5);
      await wait(260);
    };
    // 처음 모습으로: 그물 list 만 남긴다
    F.only = function (keep) { P.forEach(function (p, i) { F.net(p, keep(p, i), true); p.el.classList.toggle("dents", p.on); p.shells.forEach(function (s) { s.classList.remove("left"); }); }); };
    F.tagAll = function () { P.forEach(function (p) {
      if (!p.have) return; const t = p.tag; t.style.left = t.style.top = "";
      // 그물을 걷은 낱개는 이름표를 조개 바로 옆에 붙인다
      if (!p.on) { let x = 0, y = 0; p.pos.forEach(function (q) { x += q.x / p.have; y += q.y / p.have; }); t.style.left = U((x + 1.25).toFixed(2)); t.style.top = U(y.toFixed(2)); }
      p.el.classList.add("tagged");
    }); };
    F.bump = function () { P.forEach(function (p) { p.shells.forEach(function (s, i) { s.style.animationDelay = i * 40 + "ms"; again(s, "hop"); }); }); };
    return F;
  }

  /* ---------- 무대 크기: 강아지를 양옆에 세울 때와 위에 세울 때, 묶음을 몇 줄로 놓을 때 조개가 가장 커지는지 고른다 ---------- */
  function fit() {
    if (!view) return; const W = stage.clientWidth, H = stage.clientHeight; if (view.home) return fitHome(W, H);
    const big = K.scene.clientWidth >= 620; let bestC = null;
    const key = window.innerWidth + "x" + window.innerHeight, keep = view.key === key ? view.pick : null;   // 글이 바뀌어 무대 높이가 조금 달라져도 놓는 모양은 그대로
    view.shapes.forEach(function (s) {
      if (keep && keep.s !== s) return;
      const pad = view.padY || 0, d1 = H * (!big ? .32 : view.padY ? .34 : .46), c1 = Math.min(W / s.w, (H - d1 - pad - 6) / s.h), d2 = H * .6, c2 = Math.min((H - pad - 4) / s.h, (W - d2 * 1.5 - 24) / s.w);
      [[c1, false], [c2, true]].forEach(function (q) { if (keep && keep.wide !== q[1]) return; const c = Math.min(q[0], 66); if (!bestC || c > bestC.c + .2) bestC = { c: c, wide: q[1], s: s }; });
    });
    view.key = key; view.pick = bestC;
    const c = bestC.c, s = bestC.s, wide = bestC.wide, hh = c * s.h + (view.padY || 0);
    view.lay(s.cols); stage.classList.toggle("w27-wide", wide);
    const d = wide ? Math.min(H * .86, (W - c * s.w - 20) / 1.5, 400) : Math.min((H - hh - 6) / 1.02, W * .64, 420);
    stage.style.setProperty("--c", c.toFixed(2) + "px"); stage.style.setProperty("--d", d.toFixed(1) + "px");
    if (view.dock) { const k = Math.min(1, (parseFloat(getComputedStyle(actions).minHeight) - 4) / (PH * c)); view.dock.style.setProperty("--c", c.toFixed(2) + "px"); view.dock.style.setProperty("--k", k.toFixed(3)); }
    sand(view.body, wide ? -14 : -d * .45);
  }
  // 바다와 모래가 만나는 줄을 조개밭보다 위에 둔다(조개가 바다에 떠 있지 않게)
  function sand(body, dy) {
    const s = K.scene, S = s.getBoundingClientRect(), y = Math.max(20, body.getBoundingClientRect().top - S.top + dy), h = Math.max(y / .4, (S.height - y) / .58, S.width * 9 / 16), w = h * 16 / 9;
    s.style.backgroundSize = w.toFixed(0) + "px " + h.toFixed(0) + "px"; s.style.backgroundPosition = (S.width < 620 ? 0 : (S.width - w) / 2).toFixed(0) + "px " + (y - .41 * h).toFixed(0) + "px";
  }
  function fitHome(W) {
    const b = view.home, box = b.parentNode; let rh = stage.clientHeight - 8; Array.prototype.forEach.call(box.children, function (n) { if (n !== b) rh -= n.offsetHeight + 10; });
    const tall = W < rh * 1.25, d = tall ? Math.min(rh * .56, W * .62) : Math.min(rh, W * .36), bk = tall ? Math.min(rh - d * .9, W * .62) : d * .72;
    b.classList.toggle("tall", tall); b.style.height = rh + "px"; b.style.setProperty("--d", d.toFixed(1) + "px"); b.style.setProperty("--b", bk.toFixed(1) + "px"); sand(b, rh * (tall ? .3 : .25));
  }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(msg); ro.observe(actions); ro.observe(stage); }

  /* 무대: 도우 · 가운데(조개밭이나 상자 둘) · 로니 */
  function build(body, shapes, lay, padY) {
    const dough = img(DOUGH.sit, "why-dog w27-dough", "도우"), ron = img(RON.sit, "why-dog w27-ron", "로니");
    stage.appendChild(dough); stage.appendChild(body); stage.appendChild(ron);
    const v = { body: body, shapes: shapes, lay: lay, padY: padY, dough: dough, ron: ron };
    v.pose = function (d, r) {
      if (d) { dough.src = DOUGH[d]; dough.classList.toggle("cheer", d === "cheer"); }
      if (r) { ron.src = RON[r]; ron.classList.toggle("cheer", r === "cheer"); ron.classList.toggle("run", r === "run"); }
    };
    view = v; fit(); return v;
  }
  function fieldView(n, many) {
    const F = makeField(n, many), shapes = [2, 3].map(function (c) { return { cols: c, w: c * PW, h: Math.ceil(many / c) * PH }; });
    const v = build(F.root, shapes, F.layout); v.F = F; return v;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); msg.textContent = "";
    const b = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", "몇 개쯤일까")); b.appendChild(title); const h = home("net", "shell"); b.appendChild(h); stage.appendChild(b); view = { home: h }; fit();
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }
  function home(d, r) {
    const h = el("div", "w27-home"); h.appendChild(img("art/w27-bucket.webp", "w27-bucket", "조개 양동이")); h.appendChild(img(DOUGH[d], "why-dog", "도우")); h.appendChild(img(RON[r], "why-dog small", "로니")); return h;
  }

  /* 보기 셋. 가장 가까운 수가 아니면 그 수와 가장 가까운 수를 차례로 대 보고, 같은 물음을 다시 묻는다 */
  function choose(v, n, opts, tok, h) {
    const a = best(n, opts), F = v.F, btns = []; let busy = false;
    opts.forEach(function (x) {
      const b = button(x + "쯤", "", async function () {
        if (busy) return; busy = true;
        if (x === a) { actions.textContent = ""; sfx("correct", 0.7); return h.right(a); }
        b.disabled = true; btns.forEach(function (q) { q.classList.add("dim"); }); v.pose("point", "think"); await heard(tok);
        setEq([x + "쯤", [gap(x, n), "moved"]]); say(x > n ? "이 수라면 빈자리가 이만큼 생겨" : "이 수라면 조개가 이만큼 남아", x > n ? "hi" : "lo"); await F.show(x, tok); await rest(900, tok);
        setEq([a + "쯤", [gap(a, n), "moved"]]); say("이 수라면 차이가 요만큼밖에 안 나!", "near"); await F.show(a, tok); await rest(1100, tok);
        F.only(h.keep); setEq(["조개", ["? 개쯤", "moved"]]); v.pose("think", "sit"); say("어느 수에 가장 가까울까?", "ask"); btns.forEach(function (q) { q.classList.remove("dim"); }); busy = false;
      });
      btns.push(b);
    });
  }

  /* 1부: 열 개짜리 그물을 대 보기 */
  function play() {
    const r = R(), n = r.play, many = r.opts[2] / 10, tok = enter(0, "play"); setEq(["조개", ["? 개쯤", "moved"]]);
    const dock = el("button", "w27-dock"); dock.type = "button"; dock.setAttribute("aria-label", "조개 열 개가 들어가는 그물. 끌거나 눌러서 대 보기"); dock.appendChild(img(NET, "", "")); actions.appendChild(dock);
    const v = fieldView(n, many), F = v.F, born = Date.now(); v.dock = dock; fit();
    const fulls = F.P.filter(function (p) { return p.full; }), part = F.P.find(function (p) { return p.have > 0 && !p.full; });
    let tenSaid = false, phase = "net", counted = [], losing = false;
    function early() { return !calm && Date.now() - born < 600; }
    function open() { const f = fulls.filter(function (p) { return !p.on; }); return f.length ? f : (part.on ? [] : [part]); }
    function place(p, from) {
      if (phase !== "net" || !p) return; clearCount(); F.net(p, true); again(dock, "fresh");
      if (from && p.net.animate && !calm) { const to = p.net.getBoundingClientRect(); p.net.animate([{ transform: "translate(" + (from.left + from.width / 2 - to.left - to.width / 2) + "px," + (from.top + from.height / 2 - to.top - to.height / 2) + "px) scale(" + from.width / to.width + ")" }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.3,.8,.4,1)" }); }
      const left = fulls.filter(function (q) { return !q.on; }).length;
      if (p === part) { phase = "look"; dock.classList.add("away"); p.el.classList.add("dents"); return finishNets(); }
      if (left === fulls.length - 1) { v.pose("cheer", "cheer"); heard(tok).then(function () { if (phase === "net") { tenSaid = true; say("우아, 한 번에 열 개가 쏙 들어왔어!", "ten"); if (!open()[0].full) lastHint(); } }); }
      else if (!left) lastHint();
    }
    function lastHint() { heard(tok).then(function () { if (phase === "net") { v.pose("point", "sit"); say("남은 조개에도 그물을 대 봐!", "last"); } }); }
    async function finishNets() {
      v.pose("think", "wow"); await heard(tok);
      if (!tenSaid) { say("우아, 한 번에 열 개가 쏙 들어왔어!", "ten"); await rest(300, tok); } // 그물을 빨리 다 대도 이 줄은 빠지지 않는다
      await after(600, tok);
      if (part.have >= 5) say("그물이 거의 다 찼어!", "full"); else say("그물이 거의 비어 있어!", "empty");
      again(part.el, "nudge"); await rest(500, tok); say("어느 수에 가장 가까울까?", "ask"); v.pose("think", "sit"); actions.textContent = ""; v.dock = null;
      choose(v, n, r.opts, tok, { keep: function (p) { return p.have > 0; }, right: aha });
    }
    // 깨닫는 순간: 그물 수가 곧 몇십쯤
    async function aha(a) {
      v.pose("point", "think"); await F.show(a, tok); await heard(tok); await after(500, tok);
      setEq([[a + "쯤", "big"]]); say("열 개가 " + TIMES[a] + " 번쯤이니까 " + a + "쯤!", "aha" + n); v.pose("cheer", "cheer"); sfx("fanfare", 0.6); sfx("sparkle", 0.5); burst(eq, 16, SHELL);
      F.P.forEach(function (p) { if (p.on) again(p.el, "nudge"); }); await rest(900, tok);
      F.tagAll(); F.bump(); sfx("pop2", 0.6); setEq([n + "개는", [a + "쯤", "ten"]]); say("하나씩 딱 세어 보면 " + n + "개야", "real" + n); v.pose("sit", "sit"); await rest(700, tok);
      button("눈으로 맞히기 →", "primary", look);
    }
    // 하나씩 세려고 콕콕 누르면: 다섯까지 세다가 파도 소리에 로니가 뛰어다녀 잊어버린다
    function clearCount() { counted.forEach(function (s) { const b = s.querySelector("b"); if (b) b.remove(); }); counted = []; }
    async function lose() {
      losing = true; await after(350, tok); await heard(tok); sfx("splashbig", 0.7); clearCount();
      const run = img(RON.run, "w27-dash"); F.root.appendChild(run); v.ron.style.visibility = "hidden"; sfx("bark_roni", 0.5);
      if (phase === "net") { say("앗, 어디까지 셌는지 잊어버렸어", "lost"); v.pose("think"); }
      await wait(1500); run.remove(); v.ron.style.visibility = ""; await heard(tok); losing = false; if (phase === "net" && !F.P.some(function (p) { return p.on; })) { say("그물을 끌어서 조개 위에 대 봐!", "net"); v.pose("net", "sit"); }
    }
    F.root.addEventListener("pointerdown", function (e) {
      if (phase !== "net" || losing || early()) return; let hit = null, dist = 1e9; const c = parseFloat(getComputedStyle(stage).getPropertyValue("--c"));
      F.P.forEach(function (p) { if (!p.on) p.shells.forEach(function (s) { const q = s.getBoundingClientRect(), d = Math.hypot(q.left + q.width / 2 - e.clientX, q.top + q.height / 2 - e.clientY); if (d < dist) { dist = d; hit = s; } }); });
      if (!hit || dist > Math.max(22, c * .8) || counted.indexOf(hit) >= 0) return;
      counted.push(hit); hit.appendChild(el("b", "", String(counted.length))); sfx("note_marimba", 0.5); if (counted.length === 5) lose();
    });
    // 그물 끌기. 놓은 자리에서 가장 가까운 열 개 자리에 붙고, 톡 누르면 다음 자리로 간다
    let s = null;
    dock.addEventListener("pointerdown", function (e) { if (s || phase !== "net" || early()) return; s = { x: e.clientX, y: e.clientY, far: false }; try { dock.setPointerCapture(e.pointerId); } catch (x) {} });
    dock.addEventListener("pointermove", function (e) { if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (Math.abs(dx) + Math.abs(dy) > 8) { s.far = true; dock.classList.add("dragging"); } if (s.far) dock.firstChild.style.translate = dx + "px " + dy + "px"; });
    function end(e) {
      if (!s) return; const q = s, from = dock.firstChild.getBoundingClientRect(); s = null; dock.classList.remove("dragging"); dock.firstChild.style.translate = ""; if (e.type === "pointercancel" || phase !== "net") return;
      if (!q.far) return place(open()[0], from);
      const f = F.root.getBoundingClientRect(), x = from.left + from.width / 2, y = from.top + from.height / 2;
      if (x < f.left - 30 || x > f.right + 30 || y < f.top - 30 || y > f.bottom + 6) { sfx("poke", 0.4); return; }
      place(open().map(function (p) { const g = p.el.getBoundingClientRect(); return { p: p, d: Math.hypot(g.left + g.width / 2 - x, g.top + g.height / 2 - y) }; }).sort(function (a, b) { return a.d - b.d; })[0].p, from);
    }
    dock.addEventListener("pointerup", end); dock.addEventListener("pointercancel", end);
    dock.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && !early()) { e.preventDefault(); place(open()[0]); } });
    say("그물을 끌어서 조개 위에 대 봐!", "net"); v.pose("net", "shell");
  }

  /* 2부: 그물은 본보기로 하나만. 나머지는 눈으로 */
  function look() {
    const r = R(), n = r.look, tok = enter(1, "look"); setEq(["조개", ["? 개쯤", "moved"]]);
    const v = fieldView(n, r.lopts[2] / 10), F = v.F; F.net(F.P[0], true, true); v.pose("peek", "think");
    F.root.addEventListener("pointerdown", function () { again(F.P[0].el, "nudge"); sfx("poke", 0.3); });
    say("이번엔 눈으로만 봐! 몇 개쯤일까?", "look");
    choose(v, n, r.lopts, tok, { keep: function (p, i) { return i === 0; }, right: async function (a) {
      v.pose("point", "run"); await F.show(a, tok); await heard(tok); await after(300, tok); F.tagAll(); setEq([n + "개는", [a + "쯤", "ten"]]); say("맞아! 열 개를 알면 몇 개쯤인지 보여", "right"); v.pose("cheer", "cheer"); sfx("sparkle", 0.5); burst(eq, 12, SHELL); F.bump();
      await rest(900, tok); button("하나 더 →", "primary", duo);
    } });
  }

  /* 3부: 30에 더 가까운 쪽. 30자리(그물 셋)를 겹치면 모자란 자리와 남은 조개가 보인다 */
  function duo() {
    const r = R(), tok = enter(2, "duo"), body = el("div", "w27-duo-body"), Q = r.duo.map(function (n) { return Math.abs(30 - n); }), right = Q[0] === Q[1] ? 1 : (Q[0] < Q[1] ? 0 : 2);
    const cards = r.duo.map(function (n, i) { const F = makeField(n, 4, true), box = el("div", "w27-box"), tr = el("div", "w27-tray"), lab = el("p", "w27-lab"); tr.appendChild(F.root); box.appendChild(tr); box.appendChild(lab); body.appendChild(box); box.setAttribute("aria-label", i ? "오른쪽 모래 상자" : "왼쪽 모래 상자"); return { F: F, box: box, lab: lab }; });
    const M = 1.1, v = build(body, [1, 2].map(function (c) { return { cols: c, w: 2 * (c * PW + M) + .5, h: 4 / c * PH + M }; }), function (c) { cards.forEach(function (k) { k.F.layout(c); }); }, 40);
    let shown = false, busy = false; const btns = [], born = Date.now(); say("30에 더 가까운 쪽은 어디일까?", "which"); v.pose("peek", "think");
    async function reveal() { shown = true; await Promise.all(cards.map(function (k) { return k.F.show(30, tok); })); await wait(300); cards.forEach(function (k) { k.lab.textContent = k.F.n + "개, " + gap(30, k.F.n); k.box.classList.add("told"); }); sfx("pop2", 0.6); }
    async function pick(i, b) {
      if (busy || b.disabled) return; busy = true;
      if (i !== right) {
        b.disabled = true;
        if (shown) { again(body, "w27-nope"); sfx("poke", 0.4); say("30에 더 가까운 쪽은 어디일까?", "which"); busy = false; return; }
        btns.forEach(function (q) { q.classList.add("dim"); }); v.pose("point", "run"); await heard(tok); say("이제 30개 자리를 겹쳐 보자!", "duohint"); await rest(300, tok); await reveal(); await rest(1600, tok);
        say("30에 더 가까운 쪽은 어디일까?", "which"); v.pose("think", "sit"); btns.forEach(function (q) { q.classList.remove("dim"); }); busy = false; return;
      }
      actions.textContent = ""; sfx("correct", 0.7);
      if (!shown) { v.pose("point", "run"); await heard(tok); say("이제 30개 자리를 겹쳐 보자!", "duohint"); await rest(200, tok); await reveal(); await after(900, tok); } else await heard(tok);
      cards.forEach(function (k, j) { if (right === 1 || right === j * 2) k.box.classList.add("win"); });
      if (right === 1) say("맞아! 모자라도 남아도 2개 차이!", "same"); else say("맞아! 차이가 작은 쪽이 가까워!", "diff");
      v.pose("cheer", "cheer"); sfx("sparkle", 0.5); burst(msg, 12, SHELL); await rest(800, tok); button("다 했다 →", "primary", tell);
    }
    ["왼쪽", "똑같아", "오른쪽"].forEach(function (t, i) { const b = button(t, "", function () { pick(i, b); }); btns.push(b); });
    // 상자를 직접 눌러도 고를 수 있다
    cards.forEach(function (k, j) { k.box.addEventListener("click", function () { if (!calm && Date.now() - born < 600) return; if (actions.contains(btns[j * 2])) pick(j * 2, btns[j * 2]); }); });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R(), a = best(r.play, r.opts); enter(3, "intro"); setEq([r.play + "개는", [a + "쯤", "ten"]]); say("왜 그렇게 어림했을까? 말해 줘!", "tell");
    const b = el("div", "why-intro"), hm = home("think", "sit"); b.appendChild(hm);
    b.appendChild(el("p", "why-note", "어른에게: “열 개가 " + TIMES[a] + " 번쯤 들어가니까 " + a + "쯤이야”라고 말하면 성공이에요."));
    stage.appendChild(b); view = { home: hm }; fit();
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const h = el("a", "why-btn", "지도로"); h.href = "./"; h.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(h);
  }

  intro();
})();
