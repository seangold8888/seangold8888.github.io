/* 31주: 2단과 5단. 도우는 한 번에 5개씩, 로니는 2개씩 똑같은 조개를 모래 길에 놓는다. 길은 한 칸에 조개 하나, 10칸마다 깃발.
   식의 순서는 24주와 같다: a개씩 b번 = a × b. 몇 번 갔는지(횟수)와 몇 개인지(양)를 따로 적는다.
   놓인 자리는 칸 번호 0,1,2… 이고 크기는 한 칸(--c)의 배수. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 31, voice: "voice/w31/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const DOUGH = { walk: "art/w31-dough-bucket.webp", shell: "art/w31-dough-shell.webp", peek: "art/w27-dough-peek.webp", sit: "art/w16-dough-sit.webp", point: "art/w16-dough-point.webp", think: "art/w16-dough-think.webp", cheer: "art/w16-dough-cheer.webp" };
  const RON = { walk: "art/w28-ronnie-bucket.webp", sit: K.RON.sit, up: "art/w17-ronnie-sniff.webp", run: K.RON.run, cheer: K.RON.cheer, wow: "art/w12-ronnie-oops.webp", think: "art/w18-ronnie-think.webp" };
  const SHELL = "art/shell-blue.webp", DENT = "art/w27-dent.webp";
  // 한 판: go = 5개씩·2개씩 몇 번(0이면 구경), from = 이미 놓인 수, look = [몇 개씩, 지금까지 몇 번, 보기], duo = [로니 횟수, 도우 횟수]
  const ROUNDS = [
    { go: { 5: 2, 2: 5 }, from: 0, look: [2, 4, [9, 10, 12]], duo: [5, 2] },
    { go: { 5: 4 }, from: 0, look: [5, 3, [20, 16, 25]], duo: [6, 2] },
    { go: { 2: 7 }, from: 0, look: [2, 6, [13, 16, 14]], duo: [4, 2] },
    { go: { 5: 4, 2: 10 }, from: 10, look: [5, 4, [21, 25, 30]], duo: [10, 3] }
  ];
  const TIMES = { 2: "두", 3: "세", 4: "네", 5: "다섯", 6: "여섯", 7: "일곱", 10: "열" }, MANY = { 10: "열", 14: "열네", 20: "스무" }, BY = { 2: "둘씩", 5: "다섯씩" };
  let round = 0, scene = 0, view = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function U(x) { return "calc(var(--c)*" + x + ")"; }
  function put(n, x, y, w, h) { n.style.left = U(x); n.style.top = U(y); if (w != null) n.style.width = U(w); if (h != null) n.style.height = U(h); return n; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; view = null; K.clear(step); K.scene.classList.add("w31-scene"); stage.classList.add("w31-stage", "w31-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 내레이션 줄 길이(초). 화면이 스스로 잇는 줄은 앞 줄이 끝난 뒤에 말한다
  const LEN = { dfew: 3.3, diff: 3.58, dmore: 3.44, dsame: 2.86, e210: 3.24, e25: 3.08, e27: 3.64, e52: 3.08, e54: 3.38, fix: 2.8, go20: 2.6, go4: 3.34, go7: 3.74, high: 2.4, lay: 1.58, look: 3.08, low: 2.52, n10: 0.88, n12: 0.92, n14: 1.02, n15: 0.95, n16: 1.04, n18: 1.14, n2: 0.86, n20: 0.96, n4: 0.78, n5: 0.7, n6: 0.82, n8: 0.8, plus2: 2.94, plus5: 3.06, r2: 2.6, r5: 2.54, same10: 2.88, same20: 3.26, tap: 3.84, tell14: 2.39, tell20: 2.24, tellsame: 2.36, wait: 3.56, who: 2.1 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); if (name) talkEnd = Date.now() + (LEN[name] || 3) * 1000 + 200; }
  // 놓을 때마다 부르는 수. 하나도 빠지지 않게, 앞 수를 다 부른 뒤에 이번 묶음을 끝맺는다(free)
  // 소리가 늦게 시작되는 기기에서도 끝이 잘리지 않게, 시계가 아니라 그 소리가 실제로 끝났는지를 본다(많아야 1초 더)
  let numEnd = 0, num = null;
  function count(n) {
    const A = window.Audio; num = null; window.Audio = function (src) { return (num = new A(src)); };
    try { K.speak("n" + n); } finally { window.Audio = A; }
    numEnd = Date.now() + (LEN["n" + n] || .9) * 1000; talkEnd = numEnd + 150;
  }
  function counting() { const now = Date.now(); return now < numEnd || (now < numEnd + 1000 && !!num && !num.paused && !num.ended); }
  function free() { return new Promise(function (res) { (function look() { if (counting()) setTimeout(look, 30); else res(); })(); }); }
  function heard(tok) { return new Promise(function (res) { (function look() { const left = talkEnd - Date.now(); if (left > 0) setTimeout(look, left); else if (counting()) setTimeout(look, 30); else if (tok === scene) res(); })(); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  function mul(u, t, n, cls) { return [[String(u), "u" + u], "×", [String(t), "moved"], "="].concat([[String(n), cls || "ten"]]); }

  /* ---------- 모래 길 하나 ---------- */
  const SEG = 12.3, RH = 1.98, ROAD = 1.4, PADX = .2, SMALL = .54; // SMALL = 도우에 견준 로니 키
  // u 개씩 놓는 길. cap 칸(10의 배수)
  function makeLane(u, cap) {
    const root = el("div", "w31-lane w31-u" + u), lab = el("p", "w31-lab"), walk = el("button", "w31-walk"), field = el("div", "w31-field"), who = u === 5 ? "도우" : "로니", P = u === 5 ? DOUGH : RON;
    const dog = img(P.walk, "why-dog", who); walk.type = "button"; walk.setAttribute("aria-label", who + ". 조개를 " + u + "개씩 놓기"); walk.appendChild(dog);
    root.appendChild(lab); root.appendChild(field); root.appendChild(walk);
    const L = { u: u, cap: cap, root: root, walk: walk, field: field, n: 0, t: 0, G: [], S: [], lone: [], flags: [], segs: cap / 10, x: 0 };
    const roads = [], dents = [];
    for (let s = 0; s < L.segs; s++) {
      const r = el("div", "w31-road"); field.appendChild(r); roads.push(r);
      const f = el("div", "w31-flag"); f.appendChild(img("art/w31-flag.webp", "", "")); f.appendChild(el("b", "", String((s + 1) * 10))); field.appendChild(f); L.flags.push(f);
    }
    for (let i = 0; i < cap; i++) { const d = img(DENT, "w31-dent", ""); field.appendChild(d); dents.push(d); }
    // 칸 i 의 왼쪽 위 자리(칸 단위)
    function at(i) { const s = i / 10 | 0, per = L.per || 1; return { x: (s % per) * SEG + PADX + i % 10, y: (s / per | 0) * RH + RH - ROAD - .42 }; }
    function place(n, i) { const p = at(i); return put(n, p.x + .06, p.y + .22, .88, .88 * .92); }
    function loopAt(n, g) { const p = at(g * u); return put(n, p.x + .02, p.y + .05, u - .04, ROAD - .1); }
    function tagAt(n, g) { const p = at(g * u + u - 1); n.style.left = U(p.x + .5); n.style.top = U(p.y + ROAD + .02); return n; }
    L.at = at;
    // 길을 한 줄에 per 토막씩 놓는다
    L.layout = function (per) {
      L.per = per; root.style.setProperty("--rows", Math.ceil(L.segs / per)); root.style.setProperty("--rh", RH);
      roads.forEach(function (r, s) { const p = at(s * 10); put(r, p.x - PADX, p.y, 10 + PADX * 2, ROAD); put(L.flags[s], p.x + 10 + PADX - .08, p.y + ROAD - 1.86, 1.94, 1.88); });
      dents.forEach(place); L.S.forEach(function (n, i) { if (n) place(n, i); }); L.G.forEach(function (g, i) { loopAt(g.loop, i); if (g.tag) tagAt(g.tag, i); }); L.stand();
    };
    // 강아지 자리: 마지막 묶음의 끝 조개 위. 깃발은 가리지 않는다
    L.stand = function () {
      const c = L.c || 26, k = L.k || 100, last = L.t * u - 1; if (last < 0) L.x = 0;
      else { const p = at(last), s = last % 10 === 9 ? 0 : 0, end = ((last / 10 | 0) % (L.per || 1)) * SEG + 10 + PADX * 2 - .1; L.x = Math.max(s, Math.min((p.x + .5) * c - k / 2, end * c - k)); }
      walk.style.setProperty("--x", L.x.toFixed(1) + "px");
    };
    L.label = function (extra, hide) {
      lab.textContent = ""; lab.classList.toggle("more", !!extra); const a = el("span"); a.appendChild(el("i", "u" + u, u + "개씩")); a.firstChild.style.fontStyle = "normal"; a.appendChild(document.createTextNode(" ")); a.appendChild(el("b", extra || hide ? "" : "pop", (hide || L.t) + "번")); if (extra) a.appendChild(document.createTextNode(" + " + extra + "개"));
      lab.appendChild(a); lab.appendChild(el("span", "n", hide ? "?개" : L.n + "개"));
    };
    L.pose = function (p) { if (p === L.p) return; L.p = p; dog.src = P[p]; dog.classList.toggle("w31-flip", u === 2 && p === "walk"); dog.classList.toggle("cheer", p === "cheer"); dog.classList.toggle("run", p === "run"); };
    function loop(g) { const l = loopAt(img("art/w31-loop" + u + ".webp", "w31-loop", ""), g); field.appendChild(l); return l; }
    function shell(i, fly) {
      const s = place(img(SHELL, "w31-shell", ""), i); field.appendChild(s); L.S[i] = s;
      if (fly && s.animate && !calm) { // 양동이에서 포물선으로 튀어나온다
        const a = walk.getBoundingClientRect(), b = s.getBoundingClientRect(), q = a.width / walk.offsetWidth || 1, dx = (a.left + a.width * .82 - b.left - b.width / 2) / q, dy = (a.top + a.height * .55 - b.top - b.height / 2) / q;
        s.animate([{ transform: "translate(" + dx + "px," + dy + "px) scale(.5)" }, { transform: "translate(" + dx * .45 + "px," + (dy * .75 - 26) + "px) scale(1.15) rotate(140deg)", offset: .5 }, { transform: "scale(1.2,.75) rotate(360deg)", offset: .85 }, { transform: "rotate(360deg)" }], { duration: 300, easing: "ease-in-out" });
      }
      return s;
    }
    function tag(g) { const t = tagAt(el("b", "w31-tag" + ((g + 1) * u % 10 === 0 ? " end" : ""), String((g + 1) * u)), g); field.appendChild(t); return t; }
    // 바로 놓기(이미 놓인 만큼)
    L.set = function (t) { while (L.t < t) { const g = L.t; for (let j = 0; j < u; j++) shell(g * u + j); L.G.push({ loop: loop(g), tag: tag(g) }); L.t++; } L.n = L.t * u; L.label(); L.stand(); };
    // 한 번 가기: 걸어가서 u 개를 차례로 놓고, 고리로 묶고, 이제까지의 수를 적는다
    L.step = async function (o) {
      o = o || {}; const g = L.t, tok = scene; L.pose("walk"); walk.classList.add("go"); L.t++; L.stand(); sfx("step", 0.4); await wait(o.fast ? 160 : 280); walk.classList.remove("go"); if (tok !== scene) return;
      for (let j = 0; j < u; j++) { if (!L.S[g * u + j]) { shell(g * u + j, true); if (!o.fast || j === u - 1) sfx("pop", 0.35); await wait(o.fast ? 45 : 85); if (tok !== scene) return; } }
      await wait(o.fast ? 60 : 200); if (o.count) await free(); if (tok !== scene) return;
      if (L.G[g]) { L.G[g].loop.classList.remove("gap"); L.G[g].tag = tag(g); } else L.G.push({ loop: loop(g), tag: tag(g) });
      L.n = L.t * u; L.label(); sfx("note_marimba", 0.55);
    };
    // 하나만 더 놓아 보기: 고리 안이 비어 보인다
    L.one = async function () { const g = L.t; L.pose("walk"); L.t++; L.stand(); L.t--; await wait(300); shell(g * u, true); sfx("pop", 0.4); await wait(320); const l = loop(g); l.classList.add("gap"); L.G.push({ loop: l }); L.n = g * u + 1; L.label(1); };
    L.back = function (t) { L.S.forEach(function (s, i) { if (s && i >= t * u) { s.remove(); L.S[i] = null; } }); L.G.splice(t).forEach(function (g) { g.loop.remove(); if (g.tag) g.tag.remove(); }); L.t = t; L.n = t * u; L.label(); L.stand(); };
    L.hop = function (gap) { L.S.forEach(function (s, i) { if (s) { s.style.animationDelay = i * (gap || 30) + "ms"; again(s, "hop"); } }); };
    // 한 묶음씩 짚어 준다: 한 번 더 갈 때마다 +u
    L.walkPlus = async function (tok, plus) {
      for (let g = 0; g < L.t; g++) {
        for (let j = 0; j < u; j++) { const s = L.S[g * u + j]; s.style.animationDelay = j * 30 + "ms"; again(s, "hop"); } again(L.G[g].tag, "hop"); sfx("note_marimba", 0.45);
        if (plus) { const p = at(g * u), q = put(el("b", "w31-plus", "+" + u), p.x + u / 2, p.y + .5); field.appendChild(q); setTimeout(function () { q.remove(); }, 1100); }
        await after(plus ? 330 : Math.min(260, 1300 / L.t), tok);
      }
    };
    L.light = function () { L.flags.forEach(function (f, i) { if ((i + 1) * 10 === L.n) f.classList.add("lit"); }); };
    // 누름을 받을 수 없을 때도 강아지가 도리도리로 대답한다
    L.nope = function () { again(walk, "w31-nope"); };
    walk.addEventListener("animationend", function (e) { if (e.animationName === "nope") walk.classList.remove("w31-nope"); });
    L.label(); return L;
  }

  /* ---------- 무대 크기: 길을 한 줄에 몇 토막 놓을 때 조개가 가장 커지는지 고른다 ---------- */
  function fit() {
    if (!view) return; const W = stage.clientWidth, v = view; let H = stage.clientHeight; if (v.home) return fitHome();
    const Ls = v.lanes, n = Ls.length, F = Ls.reduce(function (a, L) { return a + (L.u === 5 ? 1 : SMALL); }, 0), Fw = v.watch ? 1 + SMALL - F : 0, side = H < 262, big = W >= 1000 && !side, play = stage.classList.contains("w31-play");
    if (v.note && !(side && n === 1)) H -= v.note.offsetHeight + 8;
    if (big && n === 1) return fitWide(Ls[0], W, H, play);
    const S = big && play ? BIG : 1, tag = !side && W >= 700 ? 172 : 0, tuck = !!v.note && n === 2 && !side && !tag, gap = side ? 0 : tag ? 18 : H < 360 && n * Ls[0].segs > 2 ? 5 : 13, lh = side ? 24 : tag ? 0 : Math.max(26, Math.min(40, H * .075)), top = tuck ? 0 : lh + gap, foot = v.watch && !side ? 14 : 0, dmin = big ? H * .34 : tuck ? 78 : H < 360 && n > 1 ? 84 : Math.max(66, Math.min(150, H * .27)); let best = null;
    // tag = 넓은 화면에서 길 왼쪽에 세우는 이름표 폭, tuck = 말하기에서 강아지가 이름표 오른쪽에 나란히 서는 모양, top = 강아지 머리 위 높이
    [1, 2].forEach(function (per) {
      const segs = Ls[0].segs; if (per > segs) return; const rows = Math.ceil(segs / per), w = per * SEG;
      let c, d;
      if (side) { d = Math.min(H * .96 / n, 130); const gx = (n > 1 || Ls[0].u === 5 ? d : d * SMALL) + 6; c = Math.min((H / n - lh) / (rows * RH), (W - gx - (v.watch ? d * Fw : 0) - (v.note && n === 1 ? 160 : 0) - 8) / w); }
      else c = Math.min((W / S - tag - 2) / w, (H - foot - n * top - (F + Fw) * dmin) / (n * rows * RH), 68);
      if (!best || c > best.c * .88) best = { c: c, d: d, per: per, rows: rows };
    });
    const c = best.c, rows = best.rows; stage.classList.toggle("w31-side", side); stage.classList.toggle("w31-one", n === 1); stage.classList.toggle("w31-wide", tag > 0); stage.classList.toggle("w31-big", S > 1); stage.classList.remove("w31-col");
    let d = side ? best.d : Math.min((H - foot - n * (top + rows * RH * c)) / (F + Fw), W * (n > 1 ? .5 : .6), 330);
    stage.style.setProperty("--c", c.toFixed(2) + "px"); stage.style.setProperty("--d", d.toFixed(1) + "px"); stage.style.setProperty("--l", (lh || 34) + "px");
    if (tuck) { d = Math.min(d, (10.3 * c - Ls[0].root.firstChild.offsetWidth) / .9); stage.style.setProperty("--d", d.toFixed(1) + "px"); }
    const gx = side ? (n > 1 || Ls[0].u === 5 ? d : d * SMALL) + 6 : tag, wide = best.per * SEG * c;
    Ls.forEach(function (L) {
      L.c = c; L.k = L.u === 5 ? d : d * SMALL; const s = L.root.style; s.setProperty("--k", L.k.toFixed(1) + "px"); s.setProperty("--gx", gx + "px"); s.width = (gx + wide) + "px";
      s.height = (side ? lh + rows * RH * c : tuck ? rows * RH * c + Math.max(lh, L.k * .97) : top + rows * RH * c + L.k * .97 - .1 * c).toFixed(1) + "px"; L.layout(best.per);
    });
    if (v.watch) v.watch.style.setProperty("--w", (d * Fw).toFixed(1) + "px");
    sand(Ls[0].field, side ? -20 : -Math.min(Ls[0].k * .45, 90));
  }
  // 아이패드에서 길이 하나일 때: 구경하는 강아지가 이름표 위(길 왼쪽)에 앉아 셋 다 커진다
  const BIG = 1.15; // 만지기에서는 비어 있는 단추 줄까지 무대를 키운다(단추가 나오면 제 크기로)
  function fitWide(L, W, H, play) {
    const u = L.u, S = play ? BIG : 1, rows = L.segs, d0 = Math.min(230, H * (rows > 2 ? .4 : .47)), gx = u === 5 ? 172 : d0 + 14, k0 = u === 5 ? d0 : d0 * SMALL;
    const c = Math.min((W / S - gx - 2) / SEG, (H - k0) / (rows * RH), 68), d = u === 5 ? Math.min(H - rows * RH * c, 250) : d0, w = u === 5 ? d * SMALL : d, s = L.root.style, st = stage.style, wide = gx + SEG * c, h = rows * RH * c + (u === 5 ? d : d * SMALL) * .97;
    stage.classList.remove("w31-side"); stage.classList.add("w31-one", "w31-wide", "w31-col"); stage.classList.toggle("w31-big", play);
    st.setProperty("--c", c.toFixed(2) + "px"); st.setProperty("--d", d.toFixed(1) + "px"); st.setProperty("--l", "34px");
    L.c = c; L.k = u === 5 ? d : d * SMALL; s.setProperty("--k", L.k.toFixed(1) + "px"); s.setProperty("--gx", gx + "px"); s.width = wide + "px"; s.height = h.toFixed(1) + "px"; L.layout(1);
    const x = view.watch.style; x.setProperty("--w", w.toFixed(1) + "px"); x.left = ((W - wide) / 2 + (gx - 12 - w) / 2).toFixed(1) + "px"; x.top = (L.root.offsetTop + h - c * .42 - L.root.firstChild.offsetHeight - 6 - w).toFixed(1) + "px";
    sand(L.field, -Math.min(L.k * .45, 90));
  }
  // 바다와 모래가 만나는 줄을 길보다 위에 둔다(길이 바다에 떠 있지 않게)
  function sand(body, dy) {
    const s = K.scene, S = s.getBoundingClientRect(), y = Math.max(20, body.getBoundingClientRect().top - S.top + dy), h = Math.max(y / .4, (S.height - y) / .58, S.width * 9 / 16), w = h * 16 / 9;
    s.style.backgroundSize = w.toFixed(0) + "px " + h.toFixed(0) + "px"; s.style.backgroundPosition = (S.width < 620 && view.home ? 0 : // 좁은 화면은 야자수가 식 뒤에 오지 않게 가운데 하늘을 보여 준다(시작 화면만 야자수)
      (S.width - w) / 2).toFixed(0) + "px " + (y - .41 * h).toFixed(0) + "px";
  }
  function fitHome() {
    const b = view.home, box = b.parentNode, W = stage.clientWidth; let rh = stage.clientHeight - 8; Array.prototype.forEach.call(box.children, function (n) { if (n !== b) rh -= n.offsetHeight + 10; });
    const tall = W < rh * 1.35, d = tall ? Math.min(rh * .6, W * .64) : Math.min(rh, W * .4), f = tall ? Math.min(rh - d * 1.06, W * .56) : d * .58;
    b.classList.toggle("tall", tall); b.style.height = rh + "px"; b.style.setProperty("--d", d.toFixed(1) + "px"); b.style.setProperty("--f", f.toFixed(1) + "px"); sand(b, rh * (tall ? .42 : .3));
  }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(msg); ro.observe(actions); ro.observe(stage); }

  /* 무대: 길 하나나 둘(위 도우, 아래 로니). 길이 하나면 다른 강아지는 아래에서 구경한다 */
  function build(units, cap, note) {
    const v = { lanes: units.map(function (u) { return makeLane(u, cap); }) }; v.lanes.forEach(function (L) { stage.appendChild(L.root); v[L.u] = L; });
    if (units.length === 1) { const small = units[0] === 5; v.watch = img(small ? RON.sit : DOUGH.sit, "why-dog w31-watch", small ? "로니" : "도우"); stage.appendChild(v.watch); }
    if (note) { v.note = el("p", "why-note", note); stage.appendChild(v.note); }
    // d = 도우 자세, r = 로니 자세. 양동이를 문 자세(walk)는 길 위의 강아지만
    v.pose = function (d, r) { [[5, d, DOUGH], [2, r, RON]].forEach(function (q) { if (!q[1]) return; if (v[q[0]]) v[q[0]].pose(q[1]); else { v.watch.src = q[2][q[1]]; v.watch.classList.toggle("cheer", q[1] === "cheer"); v.watch.classList.toggle("run", q[1] === "run"); } }); };
    return v;
  }
  function show(v) { view = v; fit(); requestAnimationFrame(function () { if (view === v) fit(); }); }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); msg.textContent = "";
    const b = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?"), h = el("div", "w31-home");
    title.appendChild(el("b", "", "2단과 5단")); b.appendChild(title);
    const f = el("div", "w31-flag"); f.appendChild(img("art/w31-flag.webp", "", "깃발")); f.appendChild(el("b", "", "10")); h.appendChild(f);
    h.appendChild(img(DOUGH.walk, "why-dog", "도우")); h.appendChild(img(RON.walk, "why-dog small", "로니")); b.appendChild(h); stage.appendChild(b); view = { home: h }; fit();
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 강아지를 눌러 길을 채운다 */
  function play() {
    const r = R(), units = [5, 2].filter(function (u) { return r.go[u]; }), both = units.length === 2, tok = enter(0, "play"), max = Math.max.apply(null, units.map(function (u) { return u * r.go[u]; }));
    const v = build(units, Math.ceil(max / 10) * 10), born = Date.now(); let open = true;
    units.forEach(function (u, i) { if (i) eq.appendChild(el("span", "w31-who", "·")); eq.appendChild(el("span", "w31-who u" + u, (u === 5 ? "도우 " : "로니 ") + u + "개씩")); });
    v.lanes.forEach(function (L) {
      L.goal = r.go[L.u]; L.set(r.from / L.u); L.pose("walk"); L.root.classList.add("ask"); L.pend = 0; L.sent = L.t; // sent = 이제까지 받은 누름
      L.root.addEventListener("click", function () {
        if (!open || (!calm && Date.now() - born < 600)) return;
        if (L.done) { L.nope(); sfx(L.u === 5 ? "bark_dough" : "bark_roni", 0.4); return; }
        if (L.sent >= L.goal || L.pend > 2) { L.nope(); sfx("poke", 0.3); return; } L.sent++; L.pend++; if (!L.on) run(L);
      });
    });
    if (window.fetch) units.forEach(function (u) { for (let t = r.from / u + 1; t <= r.go[u]; t++) fetch("voice/w31/n" + u * t + ".mp3").catch(function () {}); }); // 수 부르는 소리를 미리 받아 둔다
    show(v); if (both) v.pose("walk", "walk"); else v.pose(units[0] === 5 ? "walk" : "peek", units[0] === 2 ? "walk" : "sit");
    if (r.from) say("이번에는 20개까지 가 보자!", "go20"); else if (both) say("강아지를 콕콕 눌러 봐!", "tap"); else if (units[0] === 5) say("도우를 눌러 4번 가 보자!", "go4"); else say("로니를 눌러 7번 가 보자!", "go7");
    async function run(L) {
      L.on = true; L.root.classList.add("busy");
      while (L.pend && L.t < L.goal) { await L.step({ count: true }); if (tok !== scene) return; L.pend--; setEq(mul(L.u, L.t, L.n)); count(L.n); await after(120, tok); }
      L.on = false; L.root.classList.remove("busy"); if (L.t < L.goal) return;
      L.done = true; L.pend = 0; L.root.classList.remove("ask"); sfx(L.u === 5 ? "bark_dough" : "bark_roni", 0.45); L.pose(L.u === 5 ? "sit" : "up"); L.light();
      if (v.lanes.every(function (x) { return x.done; })) { open = false; return both ? meet() : alone(L); }
      await heard(tok); if (open && v.lanes.some(function (x) { return !x.done && !x.on; })) { if (L.u === 5) L.pose("peek"); say("깃발까지 왔다! 다른 친구도 눌러 봐!", "wait"); }
    }
    // 깨닫는 순간: 횟수는 다른데 조개는 똑같다
    async function meet() {
      const D = v[5], N = v[2], n = D.n; await heard(tok); D.pose("think"); N.pose("think"); await after(700, tok);
      D.light(); N.light(); D.hop(40); N.hop(40); setEq([[n + "개", "big"]]); say(n === 10 ? "우아, 둘 다 똑같이 10개야!" : "우아, 또 만났어! 둘 다 20개야!", "same" + n); v.pose("cheer", "cheer"); sfx("fanfare", 0.6); sfx("sparkle", 0.5); burst(eq, 16, [SHELL]); await rest(900, tok);
      v.pose("sit", "run"); setEq(mul(2, N.t, n)); say("2개씩 " + N.t + "번, 2 곱하기 " + K.josa(N.t, "은", "는") + " " + n + "!", "e2" + N.t); await N.walkPlus(tok); await rest(200, tok);
      v.pose("point", "sit"); setEq(mul(5, D.t, n)); say("5개씩 " + D.t + "번, 5 곱하기 " + K.josa(D.t, "은", "는") + " " + n + "!", "e5" + D.t); await D.walkPlus(tok); await rest(200, tok);
      v.pose("shell", "cheer"); setEq([["2", "u2"], "×", [String(N.t), "moved"], "=", ["5", "u5"], "×", [String(D.t), "moved"]]); say("몇 번 갔는지는 달라도 조개 수는 똑같아!", "diff"); sfx("sparkle", 0.4); await rest(600, tok);
      button("눈으로 맞히기 →", "primary", look);
    }
    async function alone(L) {
      const u = L.u; await heard(tok); await after(500, tok); v.pose("point", "sit"); say("한 번 더 갈 때마다 " + u + "개씩 늘어나!", "plus" + u); await L.walkPlus(tok, true); await rest(400, tok);
      setEq(mul(u, L.t, L.n, "big")); say(u + "개씩 " + L.t + "번, " + u + " 곱하기 " + K.josa(L.t, "은", "는") + " " + L.n + "!", "e" + u + L.t); v.pose("cheer", "cheer"); sfx("fanfare", 0.6); burst(eq, 16, [SHELL]); L.hop(40); await rest(900, tok);
      button("눈으로 맞히기 →", "primary", look);
    }
  }

  /* 2부: 한 번 더 가면 몇 개? */
  function look() {
    const r = R(), u = r.look[0], t = r.look[1], opts = r.look[2], ans = u * (t + 1), tok = enter(1, "look"), v = build([u], Math.ceil(Math.max.apply(null, opts) / 10) * 10), L = v[u], btns = []; let busy = false;
    L.set(t); L.pose("walk"); show(v);
    function ask() { setEq(mul(u, t + 1, "?", "moved")); say("한 번 더 가면 조개는 모두 몇 개일까?", "look"); if (u === 5) v.pose("walk", "think"); else v.pose("think", "walk"); }
    ask(); L.root.addEventListener("click", function () { L.nope(); sfx("poke", 0.3); });
    opts.forEach(function (x) {
      const b = button(x + "개", "", async function () {
        if (busy) return; busy = true;
        if (x === ans) {
          actions.textContent = ""; sfx("correct", 0.7); await heard(tok); await L.step(); if (tok !== scene) return; await after(350, tok); L.light();
          setEq(mul(u, L.t, L.n)); say("맞아! 딱 " + u + "개가 늘었어!", "r" + u); v.pose("cheer", "cheer"); sfx("sparkle", 0.5); burst(eq, 12, [SHELL]); L.S.slice(t * u, L.n).forEach(function (s) { again(s, "hop"); }); await rest(900, tok);
          button("하나 더 →", "primary", duo); return;
        }
        b.disabled = true; btns.forEach(function (q) { q.classList.add("dim"); }); await heard(tok); setEq([[L.n + "개", ""], "→", [x + "개", "moved"]]);
        if (x < ans) { // 하나만 는 것으로 본 때: 묶음 자리가 비어 보이고, 강아지가 나머지를 마저 놓는다
          await L.one(); if (tok !== scene) return; say("하나만 더 놓으면 자리가 비어!", "low"); v.pose(u === 5 ? "" : "point", u === 2 ? "" : "wow"); await rest(700, tok);
          await L.step(); if (tok !== scene) return; say("한 번 더 가면 한 묶음이 꽉 차!", "fix"); L.S.slice(t * u, L.n).forEach(function (s) { again(s, "hop"); }); await rest(900, tok);
        } else {
          await L.step(); await L.step(); if (tok !== scene) return; L.S.slice((t + 1) * u, L.n).forEach(function (s) { s.classList.add("left"); }); say("이건 두 번이나 더 간 거야!", "high"); v.pose(u === 5 ? "" : "point", u === 2 ? "" : "wow"); await rest(1300, tok);
        }
        sfx("whoosh", 0.35); L.back(t); await after(350, tok); ask(); btns.forEach(function (q) { q.classList.remove("dim"); }); busy = false;
      }); btns.push(b);
    });
  }

  /* 3부: 누구 조개가 더 많을까. 고르기 전에는 몇 개씩 몇 번인지만 보인다 */
  function duo() {
    const r = R(), T = { 2: r.duo[0], 5: r.duo[1] }, n2 = 2 * T[2], n5 = 5 * T[5], right = n2 === n5 ? 1 : (n5 > n2 ? 0 : 2), tok = enter(2, "duo"), v = build([5, 2], Math.ceil(Math.max(n2, n5) / 10) * 10), btns = [], born = Date.now(); let shown = false, busy = false;
    setEq([["2", "u2"], "×", [String(T[2]), "moved"], "?", ["5", "u5"], "×", [String(T[5]), "moved"]]); eq.children[3].className = "w31-q";
    v.lanes.forEach(function (L) { L.pose("walk"); L.label(0, T[L.u]); L.root.classList.add("ask"); }); show(v); say("누구 조개가 더 많을까?", "who");
    async function reveal() {
      shown = true; say("조개를 놓아 보자!", "lay"); await Promise.all(v.lanes.map(async function (L) { while (L.t < T[L.u] && tok === scene) await L.step({ fast: true }); })); if (tok !== scene) return;
      const lo = Math.min(n2, n5); await wait(250); v.lanes.forEach(function (L) { L.light(); L.S.slice(lo).forEach(function (s) { if (s) s.classList.add("left"); }); }); await rest(700, tok);
    }
    async function pick(i, b) {
      if (busy || b.disabled) return; busy = true; v.lanes.forEach(function (L) { L.root.classList.add("busy"); });
      if (i !== right) {
        b.disabled = true; btns.forEach(function (q) { q.classList.add("dim"); }); await heard(tok);
        if (!shown) await reveal(); else { v.lanes.forEach(function (L) { L.hop(30); }); sfx("poke", 0.4); await after(700, tok); }
        v.pose("think", "sit"); say("누구 조개가 더 많을까?", "who"); btns.forEach(function (q) { q.classList.remove("dim"); }); v.lanes.forEach(function (L) { L.root.classList.remove("busy"); }); busy = false; return;
      }
      actions.textContent = ""; sfx("correct", 0.7); await heard(tok); if (!shown) await reveal();
      v.lanes.forEach(function (L) { L.root.classList.remove("ask"); if (right === 1 || right === (L.u === 5 ? 0 : 2)) L.root.classList.add("win"); });
      setEq([["2", "u2"], "×", [String(T[2]), "moved"], n2 === n5 ? "=" : (n2 > n5 ? ">" : "<"), ["5", "u5"], "×", [String(T[5]), "moved"]]);
      if (right === 1) say("맞아! 조개가 10개로 똑같아!", "dsame"); else if (T[2] > T[5] && n2 < n5) say("맞아! 여러 번 갔어도 더 적을 수 있어!", "dfew"); else say("맞아! 더 멀리까지 놓은 쪽이 더 많아!", "dmore");
      if (right === 1) v.pose("cheer", "cheer"); else if (right === 0) v.pose("cheer", "sit"); else v.pose("sit", "cheer"); sfx("sparkle", 0.5); burst(msg, 12, [SHELL]); await rest(800, tok); button("다 했다 →", "primary", tell);
    }
    ["도우", "똑같아", "로니"].forEach(function (t, i) { const b = button(t, "", function () { pick(i, b); }); btns.push(b); });
    // 길을 직접 눌러도 고를 수 있다
    v.lanes.forEach(function (L) { L.root.addEventListener("click", function () { if (!calm && Date.now() - born < 600) return; const i = L.u === 5 ? 0 : 2; if (actions.contains(btns[i])) pick(i, btns[i]); }); });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R(), units = [5, 2].filter(function (u) { return r.go[u]; }), both = units.length === 2, n = units[0] * r.go[units[0]]; enter(3, "tell");
    const line = both ? "둘씩 " + TIMES[r.go[2]] + " 번이랑 다섯씩 " + TIMES[r.go[5]] + " 번은 둘 다 " + MANY[n] + " 개야!" : BY[units[0]] + " " + TIMES[r.go[units[0]]] + " 번이니까 " + MANY[n] + " 개야!";
    const v = build(units, Math.ceil(n / 10) * 10, "어른에게: “" + line + "”라고 말하면 성공이에요.");
    v.lanes.forEach(function (L) { L.set(r.go[L.u]); }); if (both) { setEq([["2", "u2"], "×", [String(r.go[2]), "moved"], "=", ["5", "u5"], "×", [String(r.go[5]), "moved"]]); v.pose("shell", "up"); } else { setEq(mul(units[0], r.go[units[0]], n)); v.pose("think", "up"); }
    say(both ? "왜 둘 다 똑같을까? 말해 줘!" : "왜 " + n + "개일까? 말해 줘!", both ? "tellsame" : "tell" + n);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const h = el("a", "why-btn", "지도로"); h.href = "./"; h.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(h);
    show(v);
  }

  intro();
})();
