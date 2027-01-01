/* 33주: 4단과 8단. 부엌 구이판에 과자가 한 줄에 2개씩 M줄 놓여 있다. 똑같은 판을 옆에 찰칵 붙이면 한 줄이 4개,
   이번에는 '붙은 판 전체'와 똑같은 판을 통째로 하나 더 붙여 한 줄이 8개가 된다. 줄 수는 그대로다. 두 배를 두 번 = 네 판.
   2개짜리 판을 세 개까지만 붙이면 한 줄이 6개뿐이고 빈자리가 남는다(두 배 두 번은 세 배가 아니다).
   순서: 만지기(판 붙이기 두 번) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w33\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 33, voice: "voice/w33/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", count: "art/w23-ronnie-count.webp?v=2", push: "art/w24-ronnie-push.webp", cheer: "art/w15-ronnie-wow.webp", peek: "art/w18-ronnie-peek.webp" };
  const COOKIE = { flower: "art/w24-cookie-flower.webp", heart: "art/cookie-heart.webp", bone: "art/cookie-bone.webp", mint: "art/w07-cookie-mint.webp" };
  // 한 판: m = 줄 수, tin·c = 판과 과자, look = 처음 붙어 있는 판 수(n)·줄 수·보기, duo = 견줄 것 둘과 답(0 앞, 1 뒤, 2 같아)
  // look 의 줄 수는 m 과 다르다: 방금 본 식을 외워서가 아니라 두 배를 생각해서 맞힌다
  // 견줄 것: 이름, 판을 묶은 모양(g: 2개짜리 판이 몇 장씩 붙어 있나), 줄 수
  const ROUNDS = [
    { m: 3, tin: "g", c: "flower", look: { n: 2, m: 2, opts: [16, 10, 12] }, duo: { kind: "more", right: 0, a: { t: "4 × 5", g: [2], m: 5 }, b: { t: "8 × 2", g: [4], m: 2 } } },
    { m: 2, tin: "b", c: "heart", look: { n: 2, m: 5, opts: [25, 40, 24] }, duo: { kind: "join", right: 2, a: { t: "8 × 3", g: [4], m: 3 }, b: { t: "4 × 3 두 판", g: [2, 2], m: 3 } } },
    { m: 4, tin: "y", c: "bone", look: { n: 2, m: 3, opts: [24, 16, 18] }, duo: { kind: "three", right: 1, a: { t: "2 × 4 세 판", g: [1, 1, 1], m: 4 }, b: { t: "8 × 4", g: [4], m: 4 } } },
    { m: 5, tin: "g", c: "heart", look: { n: 1, m: 4, opts: [10, 12, 16] }, duo: { kind: "more", right: 0, a: { t: "8 × 2", g: [4], m: 2 }, b: { t: "4 × 3", g: [2], m: 3 } } }
  ];
  const PW = 2.2, GAP = .4;   // 판 한 장의 폭, 떨어진 판 사이(과자 한 칸 = 1)
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), Object.values(COOKIE), ["art/w16-pan.webp", "art/w25-plate-d.webp", "art/w25-plate-y.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function ip(n) { return Math.round(n) + "px"; }   // 판은 정수 자리에 놓아 실금이 안 보이게 한다
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w33-eq"; stage.classList.add("w33-stage", "w33-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  let talkEnd = 0;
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
  function mul(k, m) { return k + " × " + m + " = " + k * m; }
  // 식 줄: 2단·4단·8단 딱지. 마지막이 big 이면 크게 나타난다
  function chips(list, big) { eq.textContent = ""; list.forEach(function (t, i) { eq.appendChild(el("span", "w33-chip c" + t[0] + (big && i === list.length - 1 ? " big" : ""), t)); }); }

  // 2개짜리 구이판 한 장(m줄). filled 가 아니면 빈 판
  function makePan(m, look, i, filled) {
    const p = el("div", "w33-pan tin-" + look.tin); p.style.setProperty("--i", i); p.style.setProperty("--m", m);
    for (let k = 0; k < m * 2; k++) { const s = el("i", "w33-cell"); if (filled) s.appendChild(img(COOKIE[look.c], "w33-cookie", "과자")); p.appendChild(s); }
    return p;
  }
  function fill(p, look, n) { const s = Array.from(p.children).filter(function (x) { return !x.firstChild; }).slice(0, n); s.forEach(function (x, j) { const c = img(COOKIE[look.c], "w33-cookie pop", "과자"); c.style.setProperty("--j", j); x.appendChild(c); }); }
  function pose(d, set, name) { if (d.dataset.pose === name) return; d.dataset.pose = name; d.src = set[name]; d.classList.toggle("cheer", name === "cheer"); }
  function dogs(root) {
    const d = img(DOUGH.sit, "why-dog w33-dough", "도우"), r = img(RON.sit, "why-dog small w33-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r);
    // xl = 도우 왼쪽, xr = 로니 오른쪽. left = 로니도 판 왼쪽에 있어 오른쪽을 본다
    return { dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, put: function (D, xl, xr, H, left, rb) { const q = D / 1.95; d.style.width = d.style.height = px(D); r.style.width = r.style.height = px(q); d.style.left = px(xl); r.style.left = px(xr - q); d.style.top = px(H - D); r.style.top = px((rb || H) - q); root.classList.toggle("w33-rl", !!left); } };
  }

  // 내용물은 떠 있어서(absolute) 무대 크기를 바꾸지 않는다. 몇 px 차이로는 다시 맞추지 않는다(덜컥거림 방지)
  let last = [0, 0];
  function size() { table(); return (last = [stage.clientWidth, stage.clientHeight]); }
  // 배경 그림의 식탁 끝선(위에서 LINE)을 무대 위쪽에 맞춘다: 구이판이 벽·창문 앞에 떠 보이지 않는다
  const LINE = .27;
  function table() { const W = sceneBox.offsetWidth, H = sceneBox.offsetHeight, to = stage.offsetTop + sceneBox.clientTop - 4, h = Math.max(H, W / 1.5 + 1, (H - to) / (1 - LINE)); sceneBox.style.backgroundSize = "auto " + px(h); sceneBox.style.backgroundPosition = "50% " + px(Math.min(0, to - h * LINE)); }
  function refit() { if (cur && !cur.held && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }

  /* 판을 붙이는 자리 하나. n = 붙은 판 수, T = 자리 수(빈자리 포함), park = 옆에 놓인 '하나 더' 판이 있나, head = 위 이름표 자리 */
  function makeRoom(m, look, o) {
    const root = el("div", "w33-room"), base = el("div", "w33-base"), tag = el("b", "w33-tag"), P = { room: root, base: base, m: m, n: o.n, T: o.T || o.n, park: false, head: !!o.head, cap: o.cap || 96, pans: [], ghosts: [], mover: null, held: false };
    root.appendChild(base); base.appendChild(tag); if (o.title) root.appendChild(o.title);
    for (let i = 0; i < o.n; i++) { const p = makePan(m, look, i, true); base.appendChild(p); P.pans.push(p); }
    P.dogs = dogs(root); stage.appendChild(root);
    P.tag = function (k) { tag.textContent = "한 줄에 " + k + "개"; tag.className = "w33-tag c" + k; tag.style.left = k / P.T * 25 + "%"; again(tag, "w33-in"); };
    // 빈자리: 옅은 빈 판
    P.slots = function (k) { for (let i = 0; i < k; i++) { const p = makePan(m, look, P.n + i, false); p.classList.add("ghost"); base.appendChild(p); P.ghosts.push(p); } P.T = P.n + k; tag.style.left = P.n / P.T * 50 + "%"; };
    P.noSlots = function () { P.ghosts.forEach(function (p) { p.remove(); }); P.ghosts = []; };
    // 붙은 판 전체와 똑같은 판: 붙은 판 위에 겹쳐 태어난다
    P.copy = function () { const c = el("div", "w33-mover"); for (let i = 0; i < P.n; i++) c.appendChild(makePan(m, look, i, true)); root.appendChild(c); P.mover = c; c.style.left = base.style.left; c.style.top = px(P.y + P.u * P.top); void c.offsetWidth; return c; };
    // 빈자리의 왼쪽 위(방 좌표)
    P.slotAt = function () { return [P.x + P.n * PW * P.u, P.y + P.top * P.u]; };
    // 옮겨 온 판을 붙은 판으로 삼는다
    P.merge = function () { Array.from(P.mover.children).forEach(function (p) { p.style.setProperty("--i", P.pans.length); base.appendChild(p); P.pans.push(p); }); P.mover.remove(); P.mover = null; P.noSlots(); P.n = P.T = P.pans.length; base.classList.toggle("mid", P.n === 4); };
    // 위쪽 이름표: 같은 두 수가 가운데서 하나로 만난다
    P.sums = function (list, cls) { base.querySelectorAll(".w33-sum").forEach(function (x) { x.remove(); }); return list.map(function (v, i) { const b = el("b", "w33-sum" + (cls ? " " + cls : ""), v + "개"); b.style.left = (i + .5) / list.length * 100 + "%"; base.appendChild(b); return b; }); };
    P.meet = function (v) { P.sums([v, v]).forEach(function (b) { b.dataset.go = 1; }); return { go: function () { base.querySelectorAll(".w33-sum").forEach(function (b) { b.style.left = "50%"; b.classList.add("go"); }); return wait(330).then(function () { P.sums([v * 2], "big"); }); } }; };
    P.beat = function () { P.pans.forEach(function (p) { Array.from(p.children).forEach(function (s, k) { s.firstChild.style.setProperty("--j", (k >> 1) * 2); again(s.firstChild, "pop"); }); }); };
    P.nudge = function () { again(base, "w33-nudge"); sfx("poke", 0.4); };
    P.fit = function () {
      const z = size(), W = z[0], H = z[1], wide = W >= 640, w0 = P.T * PW + (o.split ? .8 : 0), pw = P.park ? P.n * PW : 0, top = P.top = P.park || !P.head ? .05 : 1; let h = 1, best = null;
      function ph(u) { return (m * h + .2 + top + .78) * u; }   // 이름표 + 판 + 아래 '한 줄에' 딱지
      function pc(u) { return (m * h + .3) * u; }
      // row = 도우 · 붙은 판 · 하나 더 판 · 로니가 한 줄. low = 도우 옆에 붙은 판, 하나 더 판은 빈자리 바로 아래(그 왼쪽에서 로니가 민다)
      function tryAt(u, mode) {
        const side = (w0 + (pw ? pw + .5 : 0)) * u, full = ph(u), low = H - full - 4;
        if (mode === "row") { const D = Math.min(250, H * .75, (W - side - 40) / 1.52); return full <= H && D >= Math.min(170, H * .5) ? { k: "row", D: D } : null; }
        if (mode === "low") { const D = Math.min(250, H * .6, (W - w0 * u - 24) / 1.05); return full + pc(u) + 14 <= H && D >= 170 && pc(u) >= D / 1.95 - 6 ? { k: "low", D: D } : null; }
        if (wide) {
          const D1 = Math.min(low - 22, 250); if (side <= W - 12 && D1 >= Math.min(150, H * .4)) return { k: "under", D: D1 };
          const D2 = Math.min(W * .21, H * .8, 250); if (side <= W - D2 - 24 && low >= D2 / 1.95) return { k: "left", D: D2 };
          const D3 = Math.min(W * .19, H * .72, 230); if (side <= W - D3 * 1.52 - 20 && low >= 0) return { k: "both", D: D3 };
          return null;
        }
        if (pw) {
          const all = full + pc(u) + 8; if (w0 * u <= W - 4 && all <= H) {
            // 로니가 판 왼쪽에서 민다(belowL). 그 자리가 좁을 때만 로니는 판 아래
            const room = W - pw * u - 10, q = H - all, D = Math.min(room, low, 210), E = Math.min(room / 1.53, low - 30, 170); if (E >= 110) return { k: "belowL", D: E };
            if (D >= 92 && q >= D / 1.95) return { k: "below", D: D };
            if (E >= 72) return { k: "belowL", D: E };
          }
        }
        const D = Math.min(low - 46, 230, W * .58); if (side <= W - 4 && D >= Math.min(150, H * .26)) return { k: "under", D: D };
        return null;
      }
      function most(mode) { for (let v = P.cap; v > 14; v--) if (tryAt(v, mode)) return v; return 0; }
      let mode = "", u = most(""); if (wide && pw) { const t = P.n === 1 ? "row" : "low", v = most(t); if (v && v >= u * .75) { mode = t; u = v; } }
      best = tryAt(u, mode);
      for (let t = 1.04; t <= (wide ? 1.2 : 1.34); t += .02) { h = t; const b = tryAt(u, mode); if (!b || b.D < Math.min(best.D, wide ? 170 : 150)) { h = t - .02; break; } best = b; }
      best = tryAt(u, mode) || best;
      const k = best.k, D = best.D, q = D / 1.95, side = (w0 + (pw ? pw + .5 : 0)) * u, foot = pw && k.slice(0, 5) === "below" ? pc(u) + 8 : 0; let x, y, free;
      if (k === "row") { x = (W - side - D * 1.52 - 24) / 2 + D + 14; free = H - ph(u); y = free * .5; }
      else if (k === "low") { x = (W - w0 * u - D * 1.05 - 10) / 2 + D * 1.05 + 10; free = H - ph(u) - pc(u) - 14; y = free * .3; }
      else if (k === "under" || foot) { x = (W - (foot ? w0 * u : side)) / 2; free = H - ph(u) - foot - (k === "belowL" ? 0 : k === "below" ? q : D); y = Math.max(0, free * .45); }
      else { const col = k === "both" ? D * 1.52 : D; x = col + 14 + (W - col - 14 - side) / 2; free = H - ph(u) - (k === "left" ? q : 0); y = Math.max(0, free * .5); }
      P.u = u; P.x = x + (o.split ? .4 * u : 0); P.y = y; P.w = P.T * PW * u; P.ph = (m * h + .2) * u;
      root.style.setProperty("--w33u", px(u)); root.style.setProperty("--w33h", h.toFixed(3)); root.style.setProperty("--w33t", top);
      base.style.left = ip(P.x); base.style.top = ip(y); base.style.width = px(P.w); base.style.height = px(ph(u));
      if (k === "under") { const e = Math.max(4, (wide ? Math.max(0, x - 40) : W * .03)); P.dogs.put(D, e, wide ? W - e : W * .97, H); }
      else if (k === "row") { const b = Math.min(H, y + (top + m * h + .2) * u + D * .12); P.dogs.put(D, x - D - 14, x + side + 10 + q, b); }
      else if (k === "low") P.dogs.put(D, x - D * 1.05 - 10, x + w0 * u / 2 + D * .03, H, true, H - free * .2);
      else if (k === "below") P.dogs.put(D, 2, W - 6, H);
      else if (k === "belowL") { const b = H - Math.max(0, H - y - ph(u) - 8 - pc(u)) * .25; P.dogs.put(D, 0, Math.max(D * 1.5, W - pw * u - 4 + D * .03), b, true); }
      else if (k === "left") P.dogs.put(D, 4, Math.min(W - 6, x + side), H);
      else P.dogs.put(D, 0, D * 1.5, H, true);
      if (o.title) { const s = sceneBox.getBoundingClientRect(), g = stage.getBoundingClientRect(); o.title.style.top = px(s.top - g.top + 12); }
      if (pw) { P.home = k === "low" ? [x + w0 * u / 2, H - pc(u) - free * .2] : foot ? [W - pw * u - 4, y + ph(u) + 8 + (k === "below" ? Math.max(0, free * .2) : Math.max(0, H - y - ph(u) - 8 - pc(u)) * .75)] : [x + (w0 + .5) * u, y + top * u]; if (P.mover && !P.held) P.place(P.home); }
    };
    P.place = function (at) { P.mover.style.left = ip(at[0]); P.mover.style.top = ip(at[1]); };
    P.on = null; root.addEventListener("pointerdown", function (e) { if (P.on && e.isPrimary !== false) P.on(e); });
    cur = P; P.fit(); P.tag(P.n * 2); base.classList.toggle("mid", P.n === 4); return P;
  }
  // 아무 때나 과자를 톡 누르면 통통 튄다
  function twinkle(P, e) { const p = P.pans.find(function (q) { return inside(q, e, 0); }); if (!p) { P.nudge(); return; } Array.from(p.children).forEach(function (s, j) { if (s.firstChild) { s.firstChild.style.setProperty("--j", j >> 1); again(s.firstChild, "pop"); } }); sfx("pop2", 0.4); }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const r = R(), title = el("p", "why-title w33-title", "왜 그럴까?"); enter(-1, "intro"); title.appendChild(el("b", "", "4단과 8단"));
    const P = makeRoom(r.m, r, { n: 2, title: title, cap: 112 });
    P.dogs.dough("point"); P.dogs.ron("push"); P.on = function (e) { twinkle(P, e); };
    button("시작!", "primary", function () { sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 — 똑같은 판을 옆으로 끌어다 붙인다. 두 번째는 붙은 판 전체가 통째로 하나 더 온다 */
  function play() {
    const r = R(), m = r.m, tok = enter(0, "play"), P = makeRoom(m, r, { n: 1, head: true });
    let phase = "wait", drag = null, taps = 0, told = 0;
    chips([mul(2, m)]); say("과자가 한 줄에 2개씩 있어!", "start"); sfx("pop", 0.6); P.beat(); P.dogs.ron("count");
    step("똑같은 판을 옆에 붙여 봐!", "copy1");
    // '하나 더' 판이 붙은 판에서 미끄러져 나온다
    async function step(text, name) {
      const big = P.n > 1; await rest(500, tok); taps = 0; P.sums([]); P.slots(P.n); P.park = true; const c = P.copy(); P.fit(); P.place(P.home); sfx("whoosh", 0.5); P.dogs.ron("push"); P.dogs.dough("point"); c.classList.add("out");
      say(text, name); await after(620, tok); phase = "drag"; c.classList.add("hint"); if (big) P.ghosts.forEach(function (g) { g.classList.add("call"); });
    }
    function near() { const s = P.slotAt(), a = [P.mover.offsetLeft, P.mover.offsetTop], w = P.n * PW * P.u, h = P.ph; return Math.max(0, w - Math.abs(a[0] - s[0])) * Math.max(0, h - Math.abs(a[1] - s[1])) / (w * h); }
    async function snap() {
      const c = P.mover, v = P.n * 2 * m, first = P.n === 1; phase = "snap"; c.classList.remove("hint", "hold"); P.place(P.slotAt()); await after(200, tok);
      sfx("unlock", 0.9); sfx("m_metal", 0.4); P.merge(); P.park = false; P.tag(P.n * 2); again(P.base, "w33-snap"); P.dogs.dough("wow"); P.dogs.ron("sit"); await after(380, tok); P.fit(); await heard(tok);
      if (first) { say("딱 붙었다! 한 줄에 4개가 됐어!", "four"); await rest(1000, tok); }
      else await after(500, tok);
      // 깨닫는 순간: 똑같은 두 수가 가운데서 만난다
      const h = P.meet(v); sfx("pop", 0.7); await after(700, tok); await h.go(); if (tok !== scene) return; say(v + " 더하기 " + K.josa(v, "은 ", "는 ") + v * 2 + "개야!", "sum" + v * 2); P.beat();
      if (first) { chips([mul(2, m), mul(4, m)], true); sfx("correct", 0.6); P.dogs.dough("cheer"); await rest(700, tok); step("이번엔 붙은 판을 통째로 하나 더!", "copy2"); return; }
      phase = "done"; chips([mul(2, m), mul(4, m), mul(8, m)], true); sfx("fanfare", 0.5); burst(P.base, 16, [COOKIE[r.c]]); P.base.classList.add("bright"); P.dogs.dough("cheer"); P.dogs.ron("cheer"); await rest(1000, tok);
      say("두 배, 또 두 배! 한 줄에 8개!", "eight"); for (let i = 0; i < 3; i++) { again(eq.children[i], "w33-in"); sfx("note_bell", 0.4); P.pans.slice(0, 1 << i).forEach(function (p) { again(p, "lift"); }); await after(480, tok); }
      await rest(200, tok); button("눈으로 맞히기 →", "primary", look);
    }
    P.on = function (e) {
      if (phase !== "drag") { twinkle(P, e); return; }
      if (!Array.from(P.mover.children).some(function (p) { return inside(p, e, 8); })) { if (P.pans.some(function (p) { return inside(p, e, 0); })) twinkle(P, e); else P.nudge(); return; }
      e.preventDefault(); const c = P.mover; drag = { id: e.pointerId, x: e.clientX - c.offsetLeft, y: e.clientY - c.offsetTop, sx: e.clientX, sy: e.clientY, far: 0 }; P.held = true; c.classList.remove("hint"); c.classList.add("hold"); sfx("poke", 0.5); try { P.room.setPointerCapture(e.pointerId); } catch (x) {}
    };
    P.room.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy));
      const w = P.n * PW * P.u; P.place([Math.max(-w * .3, Math.min(stage.clientWidth - w * .7, e.clientX - drag.x)), Math.max(-20, Math.min(stage.clientHeight - P.ph * .6, e.clientY - drag.y))]);
      P.ghosts.forEach(function (g) { g.classList.toggle("near", near() > .3); });
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) {
      P.room.addEventListener(t, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; P.held = false; if (phase !== "drag") return;
        if (t === "pointerup" && g.far > 8 && near() > .3) { snap(); return; }
        // 다른 데 놓았거나 톡 눌렀을 때: 제자리로 돌아온다. 세 번이면 스스로 가서 붙는다
        taps++; P.mover.classList.remove("hold"); P.ghosts.forEach(function (x) { x.classList.remove("near"); }); if (taps >= 3) { snap(); return; }
        sfx("m_wood", 0.6); P.fit(); P.mover.classList.add("hint"); P.ghosts.forEach(function (x) { x.classList.add("call"); });
        const my = ++told; heard(tok).then(function () { if (phase === "drag" && !drag && my === told) say("빈자리에 딱 맞춰 봐!", "near"); });
      });
    });
  }

  /* 2: 눈으로 맞히기 — 절반이 놓인 판을 보고 두 배를 맞힌다 */
  function look() {
    const r = R(), q = r.look, m = q.m, n = q.n, small = n * 2, bigK = n * 4, base = small * m, tok = enter(1, "look"), P = makeRoom(m, r, { n: n, T: n * 2, head: true }), ask = bigK + " × " + K.josa(m, "은", "는") + " 과자 몇 개?";
    let busy = false; const btns = []; P.slots(n); P.fit(); chips([mul(small, m), bigK + " × " + m + " = ?"]); say(ask, "ask" + bigK + m); P.dogs.dough("think"); P.dogs.ron("peek"); P.sums([base]); P.base.querySelector(".w33-sum").style.left = "25%";
    P.on = function (e) { twinkle(P, e); };
    async function whole() { P.ghosts.forEach(function (g) { Array.from(g.children).forEach(function (s) { s.textContent = ""; }); g.classList.remove("on", "miss"); }); const c = P.copy(); c.classList.add("out"); await after(120, tok); P.place(P.slotAt()); sfx("whoosh", 0.5); await after(600, tok); sfx("unlock", 0.9); }
    q.opts.forEach(function (v) {
      const b = button(v + "개", "", async function () {
        if (busy) return; busy = true;
        if (v !== base * 2) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w33-dim"); }); P.dogs.dough("point"); await after(250, tok);
          // 고른 수만큼만 놓아 본다: 빈자리가 남는다(세 판까지만 붙이면 한 줄이 6개뿐)
          let more = v - base; for (let i = 0; i < n && more > 0; i++) { const k = Math.min(more, m * 2); fill(P.ghosts[i], r, k); P.ghosts[i].classList.add("on"); more -= k; sfx("note_marimba", 0.7); await after(650, tok); }
          if (v - base === m * 2 && n === 2) P.tag(6); else P.base.classList.add("notag");
          P.ghosts.forEach(function (g) { if (Array.from(g.children).some(function (s) { return !s.firstChild; })) g.classList.add("miss"); }); sfx("m_hollow", 0.6); P.dogs.ron("sit"); await heard(tok); say("아직 빈자리가 남았어!", "gap"); await rest(1400, tok);
          say("똑같은 판을 통째로 붙이자!", "whole"); await whole(); P.base.classList.remove("notag"); P.tag(bigK); await rest(900, tok);
          // 답을 본 뒤 다시 처음 모습으로 돌아가 같은 물음을 묻는다
          P.mover.remove(); P.mover = null; P.tag(small); busy = false; say(ask, "ask" + bigK + m); P.dogs.dough("think"); P.dogs.ron("peek"); btns.forEach(function (x) { x.classList.remove("w33-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); await heard(tok); say("맞아! 똑같은 판이 하나 더 있어!", "right"); P.dogs.dough("wow"); P.dogs.ron("push"); await whole(); P.merge(); P.tag(bigK); again(P.base, "w33-snap");
        const h = P.meet(base); await after(900, tok); await h.go(); if (tok !== scene) return;
        chips([mul(small, m), mul(bigK, m)], true); P.base.classList.add("bright"); P.dogs.dough("cheer"); P.dogs.ron("cheer"); sfx("sparkle", 0.7); burst(P.base, 12, [COOKIE[r.c]]); await rest(1000, tok); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3: 견주기 — 과자가 더 많은 쪽은? */
  function duo() {
    const r = R(), q = r.duo, tok = enter(2, "duo"), root = el("div", "w33-room w33-two"), D = dogs(root), btns = [], L = [q.a, q.b].map(function (c) {
      const card = el("div", "w33-card"), win = el("div", "w33-base"), n = c.g.reduce(function (s, v) { return s + v; }, 0), o = { t: c.t, m: c.m, n: n, card: card, win: win, pans: [], name: el("p", "w33-name", c.t), w: n * PW + (c.g.length - 1) * GAP, sum: n * 2 * c.m }; let i = 0;
      c.g.forEach(function (k, gi) { for (let j = 0; j < k; j++, i++) { const p = makePan(c.m, r, i, true); p.style.setProperty("--g", gi * GAP); win.appendChild(p); o.pans.push(p); } });
      card.appendChild(o.name); card.appendChild(win); root.appendChild(card); return o;
    });
    stage.appendChild(root); D.dough("think"); D.ron("peek"); cur = { fit: fit };
    const wmax = q.kind === "three" ? 4 * PW + .15 : Math.max(L[0].w, L[1].w); root.style.setProperty("--w33t", 0);
    function fit() {
      const z = size(), W = z[0], H = z[1], wide = W >= 640 && W > H, nm = W >= 640 && H > 300 ? 46 : 32, gap = W >= 640 ? 16 : 8; let u, h = 1, dH, cw;
      if (wide) {
        const side = H < 300; dH = side ? Math.max(72, H * .3) : Math.min(H * .36, 200); const sx = side ? dH * 1.52 + 12 : 0; cw = (W - sx - gap) / 2; const ch = side ? H - 2 : H - dH - 8, mm = Math.max(L[0].m, L[1].m);
        u = Math.min((cw - (side ? 6 : 16)) / wmax, (ch - nm - 12) / (mm + .2), 100); h = Math.min(1.3, (ch - nm - 14) / u / mm - .2 / mm);
        L.forEach(function (c, i) { put(c, sx + i * (cw + gap), 0, cw, ch, u, h, nm); }); if (side) D.put(dH, 0, dH * 1.5, H, true); else D.put(dH - 6, W * .3, W * .68, H - 6);
      } else {
        const mm = L[0].m + L[1].m; dH = Math.max(92, Math.min(H * .22, 160)); const A = H - dH - 6 - gap - nm * 2 - 20; u = Math.min((W - 12) / wmax, A / (mm + .4), W >= 640 ? 100 : 60); h = Math.max(1, Math.min(1.3, (A / u - .4) / mm));
        const used = (mm * h + .4) * u + nm * 2 + 20 + gap; dH = Math.min(180, H - used - 4); let y = 0; L.forEach(function (c) { const k = (c.m * h + .2) * u + nm + 10; put(c, 0, y, W, k, u, h, nm); y += k + gap; }); D.put(dH, W * .1, W * .9, H);
      }
      root.style.setProperty("--w33u", px(u)); root.style.setProperty("--w33h", h.toFixed(3));
    }
    function put(c, x, y, w, ch, u, h, nm) { const s = c.card.style, b = c.win.style, k = (c.m * h + .2) * u; s.left = ip(x); s.top = ip(y); s.width = px(w); s.height = px(ch); b.width = px(c.w * u); b.height = px(k); b.left = ip((w - c.w * u) / 2); b.top = ip(nm + (ch - nm - 4 - k) / 2); }
    fit();
    const ask = "과자가 더 많은 쪽은?"; let busy = false; say(ask, "which");
    root.addEventListener("pointerdown", function (e) { L.forEach(function (c) { if (inside(c.card, e, 0)) { again(c.win, "w33-nudge"); sfx("pop2", 0.35); } }); });
    // 과자 4개 묶음: 한 줄씩, 왼쪽부터
    function fours(c) { const a = []; for (let y = 0; y < c.m; y++) for (let x = 0; x < c.n * 2; x++) a.push(c.pans[x >> 1].children[y * 2 + x % 2].firstChild); const g = []; while (a.length) g.push(a.splice(0, 4)); return g; }
    // 양쪽에서 4개씩 짝지으며 지워 나간다. 짝이 없는 과자만 밝게 남는다
    async function pair(ms) {
      const G = L.map(fours), k = Math.min(G[0].length, G[1].length); root.classList.add("w33-pair");
      for (let i = 0; i < k; i++) { G.forEach(function (g) { g[i].forEach(function (c, j) { c.style.setProperty("--j", j); again(c, "pop"); c.classList.add("used"); }); }); sfx("note_marimba", 0.6); await after(ms, tok); }
      G.forEach(function (g) { g.slice(k).forEach(function (x) { x.forEach(function (c) { c.classList.add("left"); }); }); }); if (G[0].length !== G[1].length) sfx("ooh", 0.4); await after(700, tok);
    }
    function clean() { root.classList.remove("w33-pair"); root.querySelectorAll(".used,.left").forEach(function (c) { c.classList.remove("used", "left", "pop"); }); }
    L.map(function (c) { return c.t; }).concat("같아").forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) return; busy = true;
        if (i !== q.right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w33-dim"); }); await heard(tok); say("4개씩 짝지어 보자!", "pair"); D.dough("point"); D.ron("count"); await after(700, tok); await pair(620); await rest(700, tok); clean();
          busy = false; say(ask, "which"); D.dough("think"); D.ron("peek"); btns.forEach(function (x) { x.classList.remove("w33-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); await heard(tok);
        if (q.kind === "more") { await pair(230); say("짝지으니까 이쪽이 남았어!", "left"); L[i].card.classList.add("win"); }
        else {
          const w = L[q.kind === "join" ? 1 : 0]; if (q.kind === "join") say("4단 두 판을 붙이면 8단이야!", "join"); w.win.classList.add("join"); sfx("whoosh", 0.5); await after(620, tok); sfx("unlock", 0.8);
          if (q.kind === "join") L.forEach(function (c) { c.card.classList.add("win"); });
          else { const g = makePan(w.m, r, 3, false); g.classList.add("ghost", "miss"); w.win.appendChild(g); w.win.classList.add("room"); say("세 판은 모자라! 네 판이어야 8단이야!", "three"); await after(900, tok); L[1].card.classList.add("win"); }
        }
        L.forEach(function (c) { const t = el("b", "w33-cnt", c.sum + "개"); c.name.appendChild(t); again(t, "w33-in"); }); D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(q.right === 2 ? L[0].card : L[q.right].card, 10, [COOKIE[r.c]]);
        await rest(1100, tok); clean(); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 판을 톡 누르면 두 판 → 네 판으로 잠깐 갈라졌다 다시 붙는다 */
  function tell() {
    const r = R(), m = r.m, tok = enter(3, "say"), P = makeRoom(m, r, { n: 4, head: true, split: true }); let busy = false, seen = false;
    P.base.classList.add("bright"); P.sums([8 * m], "big"); P.dogs.dough("think"); P.dogs.ron("count"); chips([mul(2, m), mul(4, m), mul(8, m)]); say("왜 그럴까? 말해 줘!", "tell");
    async function open() {
      if (busy) return; busy = seen = true; P.base.classList.add("s2"); P.sums([4 * m, 4 * m]); sfx("split", 0.5); await after(1300, tok);
      P.base.classList.add("s4"); P.sums([2 * m, 2 * m, 2 * m, 2 * m]); sfx("split", 0.5); await after(1300, tok);
      P.base.classList.remove("s4"); P.sums([4 * m, 4 * m]); sfx("m_wood", 0.6); await after(800, tok); P.base.classList.remove("s2"); P.sums([8 * m], "big"); sfx("unlock", 0.8); await after(300, tok); busy = false;
    }
    P.on = function (e) { if (P.pans.some(function (p) { return inside(p, e, 10); })) { if (busy) sfx("pop2", 0.3); else open(); } else P.nudge(); };
    rest(700, tok).then(function () { if (!seen) open(); });
    actions.appendChild(el("p", "why-note w33-note", "어른에게: “4단은 2단의 두 배, 8단은 4단의 두 배야!”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const a = el("a", "why-btn w33-map", "지도로"); a.href = "./"; actions.appendChild(a); K.finish(); P.fit();
  }

  intro();
})();
