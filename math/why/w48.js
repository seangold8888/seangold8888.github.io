/* 48주: 나눗셈 맛보기(똑같이 나눠 주기). 접시마다 하나씩 돌리면 한 바퀴에 발자국 도장이 하나. 쟁반이 비면 도장 수(바퀴 수)가 곧 한 접시 개수다.
   한 바퀴씩 거꾸로 걷으면 곱셈으로 되돌아온다. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기(처음과 넷째 판은 잔치). */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w48\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 48, voice: "voice/w48/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp", both: "art/w22-dough-both.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", run: "art/ronnie-run.webp", oops: "art/w12-ronnie-oops.webp", cookie: "art/w21-ronnie-heart.webp", count: "art/w23-ronnie-count.webp?v=2", nose: "art/w20-ronnie-nose.webp", peek: "art/w18-ronnie-peek.webp", cheer: "art/w15-ronnie-wow.webp" };
  const HEART = "art/w20-heart.webp", FLOWER = "art/w24-cookie-flower.webp", BONE = "art/w20-bone.webp", MINT = "art/w07-cookie-mint.webp", PAW = "art/w02-paw.webp";
  const PASS = ["", "한 바퀴", "두 바퀴", "세 바퀴", "네 바퀴", "다섯 바퀴", "여섯 바퀴"];
  // 한 판: 과자 n 개를 접시 p 개에 k 개씩(n = p × k). look 의 grow = 접시를 p0 개에서 p 개로 늘린다. duo right: 0 왼쪽, 1 오른쪽, 2 같아. 견주기의 식은 그 판의 만지기·눈으로에서 답을 본 식과 겹치지 않게 한다
  const ROUNDS = [
    { ck: HEART, n: 10, p: 2, k: 5, start: ["마당에 과자 잔치가 열렸어!", "t1"], got: ["도장 5개, 과자도 5개씩!", "r1"], back: ["2개씩 5번, 다시 10개!", "b1"], tell: "한 바퀴에 하나씩 돌리니까 똑같아. 몇 바퀴 돌았는지가 한 접시 개수야!",
      look: { ck: HEART, n: 6, p: 2, k: 3, opts: [2, 3, 4], q: ["과자 6개를 접시 2개에 나누면?", "q1"], ok: ["맞아! 3개씩 똑같이 나눴어!", "k1"] },
      duo: { a: { n: 8, p: 2, k: 4 }, b: { n: 8, p: 4, k: 2 }, right: 0, ok: ["맞아! 접시가 적으니까 한 접시에 많아!", "d1"] } },
    { ck: FLOWER, n: 12, p: 3, k: 4, start: ["과자 12개를 접시 3개에 나누자!", "t2"], got: ["도장 4개, 과자도 4개씩!", "r2"], back: ["3개씩 4번, 다시 12개!", "b2"], tell: "한 바퀴에 하나씩 돌리니까 똑같아. 몇 바퀴 돌았는지가 한 접시 개수야!",
      look: { ck: MINT, n: 15, p: 3, k: 5, opts: [5, 3, 12], q: ["과자 15개를 접시 3개에 나누면?", "q2"], ok: ["맞아! 5개씩 똑같이 나눴어!", "k2"] },
      duo: { fair: true, a: { p: 3, put: [5, 1, 3] }, b: { p: 3, put: [3, 3, 3] }, right: 1, ok: ["맞아! 모두 3개씩 똑같아!", "d2"] } },
    { ck: FLOWER, n: 12, p: 4, k: 3, was: { p: 3, k: 4 }, start: ["접시가 하나 더 왔어! 다시 나누자!", "t3"], got: ["도장 3개, 과자도 3개씩!", "r3"], back: ["4개씩 3번, 다시 12개!", "b3"], tell: "접시가 많아지니까 한 접시는 줄어들어!",
      look: { ck: BONE, n: 16, p: 4, k: 4, opts: [12, 8, 4], q: ["과자 16개를 접시 4개에 나누면?", "q3"], ok: ["맞아! 4개씩 똑같이 나눴어!", "k3"] },
      duo: { a: { n: 6, p: 3, k: 2 }, b: { n: 10, p: 5, k: 2 }, right: 2, ok: ["맞아! 둘 다 2개씩이야!", "d3"] } },
    { ck: BONE, n: 30, p: 5, k: 6, start: ["과자 30개를 접시 5개에 나누자!", "t4"], got: ["도장 6개, 과자도 6개씩!", "r4"], back: ["5개씩 6번, 다시 30개!", "b4"], tell: "한 바퀴에 하나씩 돌리니까 똑같아. 몇 바퀴 돌았는지가 한 접시 개수야!",
      look: { ck: MINT, n: 12, p: 6, k: 2, grow: 2, opts: ["늘어", "줄어", "그대로"], right: "줄어", q: ["접시를 6개로 늘리면, 한 접시는?", "q4"], ok: ["맞아! 접시가 늘면 한 접시는 줄어!", "k4"] },
      duo: { a: { n: 12, p: 4, k: 3 }, b: { n: 12, p: 3, k: 4 }, right: 1, ok: ["맞아! 접시가 적으니까 4개씩이야!", "d4"] } }
  ];
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w48-eq"; stage.classList.add("w48-stage", "w48-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  let talkEnd = 0;   // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  let spoke = "";
  function say(l) { spoke = l[1]; K.say(l[0].replace(/개를 /g, "개를\u00a0").replace(/ 똑같아/, "\u00a0똑같아"), l[1]); talkEnd = Date.now() + 7500; }
  function talking() { return !!(line && !line.paused && !line.ended && !line.error); }
  function heard(tok) {
    return new Promise(function (res) {
      (function look() {
        if (tok !== scene) return;
        if (talking() && Date.now() < talkEnd + (line.currentTime > 0 ? 8000 : 0)) { setTimeout(look, 60); return; }
        setTimeout(function () { if (tok !== scene) return; if (talking() && line.currentTime > 0 && Date.now() < talkEnd + 8000) look(); else res(); }, 160);
      })();
    });
  }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  // 보여 준 것을 볼 시간: 움직임 줄임 화면에서도 정말로 기다린다
  function hold(ms, tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, calm ? ms / 2 : ms); }).then(function () { return heard(tok); }); }
  // 볼 시간만 주고, 말이 끝나기를 기다리지는 않는다(틀린 뒤 빨리 다시 고르게)
  function peep(ms, tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, calm ? ms / 2 : ms); }); }
  // 틀린 답을 고르면 하던 물음을 짧게 줄여 끊는다(물음은 보여 준 뒤 처음부터 다시 한다)
  function hush(tok) { const a = line; if (!talking()) return after(0, tok); return new Promise(function (res) { let v = 1; (function down() { v -= .25; if (v <= 0 || a !== line) { a.pause(); if (tok === scene) res(); return; } a.volume = v; setTimeout(down, 30); })(); }); }
  // 방금 시작한 말이 정말로 들리기 시작할 때까지(길어야 0.35초). 말보다 화면이 먼저 움직이지 않게 한다
  function lead(tok) { const t = Date.now(), a = line; return new Promise(function (res) { (function look() { if (tok !== scene) return; if ((a && a.currentTime > .05) || Date.now() - t > (calm ? 100 : 350)) res(); else setTimeout(look, 30); })(); }); }
  // 틀린 뒤: 단추는 먼저 풀어 주고, 보여 준 모습은 말이 끝날 때까지 그대로 둔다. 그 뒤 되돌리고 같은 물음을 다시 한다. 그 사이에 또 고르면(still 이 거짓) 그만둔다
  function later(tok, ms, still, tidy, ask) { peep(ms, tok).then(function () { return heard(tok); }).then(function () { if (still()) tidy().then(function () { if (still()) ask(); }); }); }
  // 강아지를 되도록 크게: 과자가 거의 작아지지 않는(또는 이미 넉넉히 큰) 가장 큰 키를 고른다. size(키) = 그때의 과자 크기
  function tall(lo, hi, size) { const m = size(lo), u = Math.min(m * .95, Math.max(40, m * .8)); for (let d = hi; d > lo; d -= 4) if (size(d) >= u) return d; return lo; }
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }
  function put(n, x, y, w, h) { const s = n.style; s.left = px(x); s.top = px(y); s.width = px(w); s.height = px(h == null ? w : h); }
  function sum(text, label) { eq.textContent = ""; if (!text) return; const c = el("span", "w48-chip"); if (label) c.appendChild(el("small", "", label)); c.appendChild(el("b", "", text)); eq.appendChild(c); again(c, "w48-in"); }

  let last = [0, 0];
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  // flat = 가로로 눕힌 휴대폰(글은 왼쪽 위, 단추는 오른쪽 아래), wide = 가로가 더 긴 화면
  function area() {
    const W = stage.clientWidth, H = stage.clientHeight; last = [W, H];
    const flat = window.innerHeight <= 480 && window.innerWidth >= 640; return { W: W, H: H, flat: flat, wide: !flat && W >= 640 && W > H * 1.1 };
  }

  /* 쟁반·접시·도장판·과자 한 벌. o = {n, p, k, cap(접시 자리), ck, tray, card}. 크기 단위 u = 과자 한 칸.
     과자마다 어디 있는지(at)만 기억하고 자리는 sync 가 계산한다. at: ["t", 몇째] ["g", 묶음, 묶음 안 몇째] ["p", 접시, 몇째] */
  const EDGE = .72, GAP = .3, FORMS = [[1], [1], [2, 1], [3, 2], [2], [3, 2], [3, 2]];   // FORMS[자리 수] = 접시 한 줄에 놓을 수 있는 개수
  function makeSet(o) {
    const PE = o.edge || EDGE, root = el("div", "w48-set"), S = { root: root, o: o, plates: [], cks: [], stamps: [], got: [], fill: [], away: {}, u: 0 }; let L = null, U = 0;
    const tray = o.tray ? el("div", "w48-tray") : null, card = o.card ? el("div", "w48-card") : null; if (tray) root.appendChild(tray); if (card) root.appendChild(card); S.tray = tray; S.card = card;
    for (let j = 0; j < o.p; j++) { const q = el("div", "w48-plate c" + j % 6); root.appendChild(q); S.plates.push(q); S.fill.push(0); }
    for (let i = 0; i < o.n; i++) { const c = img(o.ck, "w48-ck", "과자"); c.at = ["t", i]; root.appendChild(c); S.cks.push(c); }
    // 가장 크게 놓이는 모양을 고른다
    function best(w, h, most) {
      let b = null; const cap = o.cap, gs = []; for (let g = 1; g <= (o.tray ? o.k || 1 : 1); g++) gs.push(g);
      const n = o.n;
      gs.forEach(function (g) {
        const tc = o.tray ? o.p * g : 0, tr = o.tray ? Math.ceil(n / (o.p * g)) : 0, tw = o.tray ? tc + .4 * (g - 1) + EDGE : 0, th = o.tray ? tr + EDGE : 0; if (tr > 6) return;
        for (const gc of S.cols ? [S.cols] : FORMS[cap]) {
          const gr = Math.ceil(cap / gc), pw = Math.max(gc + PE, 1.6 + PE / 2), ph = Math.max(gr + PE, 1.6 + PE / 2);
          for (let per = 1; per <= o.p; per++) {
            const rows = Math.ceil(o.p / per); if ((rows > 1 && o.p % per === 1 && o.p !== 5) || (per === 1 && o.p > 3)) continue;
            (o.card ? ["top", "cell"] : ["none"]).forEach(function (cp) {
              if (cp === "cell" && per * rows <= o.p) return;
              const pw2 = per * pw + (per - 1) * GAP, ph2 = rows * ph + (rows - 1) * GAP, topw = cp === "top" ? tw + GAP * 2 + pw : tw, toph = cp === "top" ? Math.max(th, ph) : th;
              const forms = [[Math.max(topw, pw2), toph + (o.tray ? GAP * 1.4 : 0) + ph2, "down"]]; if (o.tray && !o.card) forms.push([tw + GAP * 2 + pw2, Math.max(th, ph2), "side"]);
              forms.forEach(function (f) { const u = Math.min(w / f[0], h / f[1], most || 72); const off = Math.abs(Math.log((f[0] / f[1]) / (w / h))) + (o.edge && f[2] === "side" ? 2 : 0); if (!b || u > b.u + .4 || (u > b.u - .4 && off < b.off - .05)) b = { off: off, u: u, g: g, tc: tc, tr: tr, tw: tw, th: th, gc: gc, gr: gr, pw: pw, ph: ph, per: per, rows: rows, cp: cp, W: f[0], H: f[1], topw: topw, toph: toph, dir: f[2], pw2: pw2, ph2: ph2 }; });
            });
          }
        }
      });
      return b;
    }
    S.best = function (w, h, most) { return best(w, h, most).u; };
    S.place = function (x, y, w, h, most, fromTop) {
      L = best(w, h, most); U = S.u = L.u; put(root, x, y, w, h); root.style.setProperty("--u", px(U)); const sx = w / U, sy = h / U;
      if (L.dir === "side") {
        const free = sx - L.W, e = Math.min(free / 3, 1.4), x0 = (free - e) / 2; L.tx = x0; L.ty = (sy - L.th) / 2; const px0 = x0 + L.tw + GAP * 2 + e; S.spots = spots(px0, (sy - L.ph2) / 2, L.pw2, 0, 0);
      } else {
        // 남는 자리는 사이로 나눠 넓게 벌린다
        const nGapY = L.rows + (o.tray ? 0 : -1), ey = Math.min((sy - L.H) / (nGapY + 2), .9), used = L.H + ey * nGapY, y0 = fromTop ? 0 : (sy - used) / 2, ex = L.per > 1 ? Math.min((sx - L.pw2) / (L.per + 1), 1.5) : 0;
        const tgap = L.cp === "top" ? GAP * 2 + Math.min((sx - L.topw) / 3, 1.5) : 0, tw = L.tw + (L.cp === "top" ? tgap + L.pw : 0); L.tx = (sx - tw) / 2; L.ty = y0 + (L.toph - L.th) / 2; L.cx = L.tx + L.tw + tgap; L.cy = y0 + (L.toph - L.ph) / 2;
        S.spots = spots((sx - L.pw2 - ex * (L.per - 1)) / 2, y0 + (o.tray ? L.toph + GAP * 1.4 + ey : 0), L.pw2 + ex * (L.per - 1), ex, ey);
        if (L.cp === "cell") { const t = S.spots.pop(); L.cx = t[0]; L.cy = t[1]; }
      }
      if (tray) put(tray, L.tx * U, L.ty * U, L.tw * U, L.th * U); if (card) put(card, L.cx * U, L.cy * U, L.pw * U, L.ph * U);
      S.plates.forEach(function (q, j) { put(q, S.spots[j][0] * U, S.spots[j][1] * U, L.pw * U, L.ph * U); }); S.sync(); return U;
    };
    function spots(x, y, w, ex, ey) {
      const out = [], total = o.p + (L.cp === "cell" ? 1 : 0);
      for (let i = 0; i < total; i++) { const r = Math.floor(i / L.per), c = i % L.per, inRow = Math.min(L.per, total - r * L.per), rw = inRow * L.pw + (inRow - 1) * (GAP + ex); out.push([x + (w - rw) / 2 + c * (L.pw + GAP + ex), y + r * (L.ph + GAP + ey)]); }
      return out;
    }
    // 칸 i 의 가운데(그릇 왼쪽 위에서)와 크기. 자리보다 많이 쌓이면 하나하나 세어지게 줄여서 늘어놓는다
    function inGrid(i, count) {
      if (count > o.cap) {
        const iw = L.pw - PE, ih = L.ph - PE; let c = 1, m = 0; for (let k = 1; k <= count; k++) { const v = Math.min(iw / k, ih / Math.ceil(count / k), 1); if (v > m + .001) { m = v; c = k; } }
        const r = Math.ceil(count / c), z = Math.max(m, .55), dx = c > 1 ? Math.min(z, (iw - z) / (c - 1)) : 0, dy = r > 1 ? Math.min(z, (ih - z) / (r - 1)) : 0; return [L.pw / 2 + (i % c - (c - 1) / 2) * dx, L.ph / 2 + (Math.floor(i / c) - (r - 1) / 2) * dy, z];
      }
      const g = L.gc, r = Math.floor(i / g); return [(L.pw - g) / 2 + .5 + i % g, (L.ph - L.gr) / 2 + .5 + r];
    }
    S.sync = function () {
      if (!L) return;
      S.cks.concat(S.ghosts || []).forEach(function (c) {
        const a = c.at; let x, y, z = 1;
        if (a[0] === "p") { const s = S.spots[a[1]], q = inGrid(a[2], c.ghost ? 0 : S.fill[a[1]]); x = s[0] + q[0]; y = s[1] + q[1]; z = q[2] || 1; }
        else if (a[0] === "g") { const r = Math.floor(a[1] / L.g), g = a[1] % L.g; x = L.tx + EDGE / 2 + .5 + g * (o.p + .4) + a[2]; y = L.ty + EDGE / 2 + .5 + r; }
        else { const r = Math.floor(a[1] / L.tc), cc = a[1] % L.tc, full = L.tw - EDGE; x = L.tx + EDGE / 2 + (cc + .5) * full / L.tc; y = L.ty + EDGE / 2 + .5 + r; }
        c.style.left = px((x - .46) * U); c.style.top = px((y - .46) * U); c.style.scale = z;
      });
      S.stamps.forEach(function (s, i) { const q = inGrid(i, 0); s.style.left = px((L.cx + q[0] - .46) * U); s.style.top = px((L.cy + q[1] - .46) * U); });
    };
    S.left = function () { return S.cks.filter(function (c) { return c.at[0] !== "p"; }); };
    S.on = function (j) { return S.cks.filter(function (c) { return c.at[0] === "p" && c.at[1] === j; }).sort(function (a, b) { return a.at[2] - b.at[2]; }); };
    function hop(c) { c.classList.add("fly"); setTimeout(function () { c.classList.remove("fly"); again(c, "w48-land"); }, calm ? 0 : 430); }
    // 접시 j 에 하나. 쟁반이 비었으면 false
    S.give = function (j, quiet) { const t = S.left(); if (!t.length) return false; const c = t[t.length - 1]; c.at = ["p", j, S.fill[j]++]; hop(c); S.sync(); again(S.plates[j], "w48-dip"); if (!quiet) sfx("pop", 0.55); return true; };
    S.home = function () { S.cks.forEach(function (c, i) { if (c.at[0] !== "t") hop(c); c.at = ["t", i]; }); S.fill = S.fill.map(function () { return 0; }); S.got = []; S.sync(); };
    S.stamp = function () { const s = img(PAW, "w48-paw", "발자국 도장"); root.appendChild(s); S.stamps.push(s); S.sync(); again(s, "w48-stamp"); };
    S.fillAll = function (put0) { let i = 0; S.fill = put0.slice(); put0.forEach(function (m, j) { for (let q = 0; q < m; q++) S.cks[i++].at = ["p", j, q]; }); S.sync(); };
    S.hit = function (e) { for (let j = 0; j < S.plates.length; j++) if (inside(S.plates[j], e, 3)) return j; return -1; };
    S.nudge = function (n) { again(n || root, "w48-nudge"); sfx("poke", 0.35); };
    // 같은 번째 도장과 과자가 함께 빛난다
    S.lit = function (i, on) { const a = [S.stamps[i]]; S.plates.forEach(function (q, j) { a.push(S.on(j)[i]); }); a.forEach(function (n) { if (n) { n.classList.toggle("lit", on !== false); if (on !== false) again(n, "w48-hop"); } }); };
    S.dim = function () { root.querySelectorAll(".lit").forEach(function (n) { n.classList.remove("lit"); }); };
    // 한 바퀴를 거꾸로 걷는다: 접시마다 맨 나중 것 하나씩, 쟁반에는 한 묶음으로
    S.takeBack = function (m) { S.plates.forEach(function (q, j) { const t = S.on(j).pop(); if (!t) return; t.at = ["g", m, j]; S.fill[j]--; hop(t); again(q, "w48-dip"); }); const s = S.stamps[S.stamps.length - 1 - m]; if (s) s.classList.add("gone"); S.sync(); };
    return S;
  }

  function makeDogs(root) {
    const d = img(DOUGH.sit, "why-dog w48-dough", "도우"), r = img(RON.sit, "why-dog small w48-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r);
    function pose(n, set, name) { if (n.dataset.pose === name) return; n.dataset.pose = name; n.src = set[name]; n.classList.toggle("cheer", name === "cheer"); }
    return { dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, d: d, r: r,
      pair: function (x, w, y, D, wide) { const q = D * .5, s = Math.min(w, wide || D * 2.2), x0 = x + (w - s) / 2; put(d, x0, y - D, D); put(r, x0 + s - q, y - q, q); } };
  }

  /* 한 벌 + 강아지 둘. 만지기·눈으로·말하기 화면. root.fit 이 화면마다 자리를 정한다 */
  function makeRoom(o) {
    const root = el("div", "w48-room"), S = makeSet(o), D = makeDogs(root); root.appendChild(S.root); stage.appendChild(root); const O = { root: root, S: S, D: D };
    O.fit = function () {
      const z = area(), W = z.W, H = z.H;
      if (z.flat) { const dh = Math.min(H - 112, 190), foot = stage.classList.contains("w48-say") ? 62 : 56; D.pair(0, 262, H, dh, dh * 1.5); S.place(272, 0, W - 272, H - foot); }
      else if (z.wide) { const d = Math.min(H * .56, W * .24, 300), q = d * .5; put(D.d, 0, H - d, d); put(D.r, W - q, H - q, q); S.place(d + 4, 4, W - d - q - 12, H - 8, 84); }
      else {
        const top = O.top || 0, most = W > 640 ? 96 : 72, lo0 = Math.min(Math.max(H * .2, 84), 200), lo = tall(lo0, Math.min(H * .4, W * .56, 330), function (d) { return S.best(W, H - d - 8 - top, most); }); S.place(0, O.top || 0, W, H - lo - 8 - (O.top || 0), W > 640 ? 96 : 72, true);
        // 물건 아래 남는 자리만큼 강아지를 키운다
        let b = 0; S.root.childNodes.forEach(function (n) { if (/w48-(plate|tray|card)/.test(n.className)) b = Math.max(b, (O.top || 0) + n.offsetTop + n.offsetHeight); }); const d = Math.min(Math.max(lo, H - b - 14), W * .56, 330); D.pair(0, W, H, d);
      }
    };
    cur = O; O.fit(); return O;
  }
  function cfg(r, card) { return { n: r.n, p: r.p, k: r.k, cap: r.was ? Math.max(r.k, r.was.k) : r.k, ck: r.ck, tray: true, card: card !== false }; }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); const title = el("p", "why-title w48-title", "왜 그럴까?"); title.appendChild(el("b", "", "나눗셈 맛보기")); title.appendChild(el("span", "", "똑같이 나눠 주기"));
    const O = makeRoom(cfg(R())); O.D.ron("cookie"); sceneBox.appendChild(title); O.top = Math.max(0, title.getBoundingClientRect().bottom - stage.getBoundingClientRect().top + 8); O.fit();
    O.root.addEventListener("pointerdown", function (e) { const j = O.S.hit(e); O.S.nudge(j < 0 ? O.S.tray : O.S.plates[j]); });
    button("시작!", "primary", function () { title.remove(); sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 — 접시를 눌러 하나씩 나눠 준다. 한 바퀴에 도장 하나 */
  function play() {
    const r = R(), tok = enter(0, "play"), O = makeRoom(cfg(r)), S = O.S, D = O.D; let phase = "wait", drag = null, pass = 0, more = null, queue = Promise.resolve(), waiting = 0, auto = false;
    // 앞 말이 끝난 뒤 차례로 말한다. still 이 거짓이 됐으면(이미 지나간 이야기) 건너뛴다
    function line2(l, still) { waiting++; queue = queue.then(function () { return heard(tok); }).then(function () { waiting--; if (!still || still()) say(l); }); }
    (async function () {
      if (round % ROUNDS.length === 0) {   // 로니가 급하게 한 접시에 왕창 담는다
        say(r.start); D.ron("cookie"); await rest(500, tok); D.ron("run"); sfx("bark_roni", 0.5);
        for (let i = 0; i < 8; i++) { S.give(0, i % 2); await after(95, tok); } await after(450, tok); D.ron("oops"); D.dough("wow"); S.plates[1].classList.add("w48-need"); say(["앗! 한 접시에만 왕창 담겼어!", "oops"]); await hold(1500, tok); S.plates[1].classList.remove("w48-need"); S.home(); sfx("whoosh", 0.35); await after(500, tok);
      } else if (r.was) {   // 앞 판의 모습에서 접시가 하나 더 온다
        const nu = S.plates[r.p - 1]; nu.classList.add("away"); S.fillAll([4, 4, 4, 0]); await after(500, tok); nu.classList.remove("away"); again(nu, "w48-come"); sfx("unlock", 0.6); D.dough("wow"); say(r.start); await hold(1300, tok); S.home(); sfx("whoosh", 0.35); await after(500, tok);
      } else { D.dough("wow"); say(r.start); await rest(500, tok); }
      phase = "go"; O.root.classList.add("w48-live"); D.dough("point"); D.ron("count"); say(["접시를 하나씩 눌러 봐!", "go"]);
    })();
    function need() { return S.plates.filter(function (q, j) { return !S.got[j]; }); }
    function deal(j) {
      if (phase !== "go") return false;
      if (S.got[j]) return false;
      S.got[j] = true; S.give(j); S.plates[j].classList.add("has"); D.ron("sit");
      if (need().length) return true;
      // 한 바퀴 끝: 도장
      pass++; S.got = []; const n = pass, end = !S.left().length; if (end) phase = "done"; setTimeout(function () { if (tok === scene) S.plates.forEach(function (q) { q.classList.remove("has"); }); }, calm ? 0 : 260);
      setTimeout(function () { if (tok !== scene) return; S.stamp(); sfx("m_wood", 0.6); sfx("note_marimba", 0.35); }, calm ? 0 : 330);
      line2([PASS[n] + (n === 5 ? " 돌았어!" : "를 다 돌았어!"), "p" + n]);
      if (n === 1) line2(["이제 한 바퀴 더 돌려 보자!", "more"]);
      if (n === 1 && !end) { more = button("한 바퀴 더!", "", spin); }
      if (end) { actions.textContent = ""; O.root.classList.remove("w48-live"); aha(); }
      return true;
    }
    async function spin() {
      if (phase !== "go" || auto) { sfx("poke", 0.3); return; } auto = true; D.dough("point");
      const todo = []; S.plates.forEach(function (q, j) { if (!S.got[j]) todo.push(j); }); const at = pass;
      for (let i = 0; i < todo.length; i++) { if (pass !== at || phase !== "go") break; deal(todo[i]); if (i < todo.length - 1) await after(S.plates.length > 3 ? 95 : 130, tok); }
      auto = false;
    }
    async function aha() {
      await queue; await after(300, tok); await heard(tok); D.dough("wow"); D.ron("nose"); again(S.tray, "w48-hop"); say(["쟁반이 텅 비었어!", "empty"]); await rest(600, tok); await after(500, tok);
      // 깨닫는 순간: 도장 하나 = 접시마다 과자 하나
      for (let i = 0; i < r.k; i++) { S.lit(i); sfx("note_bell", 0.55); await after(430, tok); }
      sfx("sparkle", 0.7); sfx("fanfare", 0.4); burst(S.card, 12, [r.ck, PAW]); D.dough("cheer"); D.ron("cheer"); say(r.got); await rest(900, tok);
      if (r.was) { S.ghosts = [0, 1, 2].map(function (j) { const g = img(r.ck, "w48-ck w48-ghost"); g.ghost = true; g.at = ["p", j, 3]; S.root.appendChild(g); return g; }); S.sync(); sfx("pop2", 0.5); D.dough("both"); say(["접시가 늘어서 한 접시는 줄었어!", "less"]); await hold(1200, tok); }
      sum(r.n + " ÷ " + r.p + " = " + r.k, round % ROUNDS.length === 0 ? "똑같이 나누기" : ""); sfx("correct", 0.5); if (round % ROUNDS.length === 0) { D.dough("point"); say(["똑같이 나누기는 이렇게 써!", "sign"]); } await rest(700, tok); S.dim(); D.dough("point"); D.ron("count");
      say(["이제 거꾸로 한 바퀴씩 걷어 보자!", "back"]); button("거꾸로 걷기", "primary", back);
    }
    async function back() {
      actions.textContent = ""; if (S.ghosts) { S.ghosts.forEach(function (g) { g.remove(); }); S.ghosts = null; } D.ron("run"); await heard(tok); sum("");
      for (let m = 0; m < r.k; m++) { S.takeBack(m); sfx("whoosh", 0.25); sfx("note_marimba", 0.5); await after(r.k > 4 ? 520 : 640, tok); }
      await after(250, tok); sum(r.p + " × " + r.k + " = " + r.n); sfx("sparkle", 0.6); again(S.tray, "w48-hop"); D.dough("cheer"); D.ron("cheer"); say(r.back); await rest(900, tok); D.dough("both"); D.ron("sit"); button("눈으로 맞히기 →", "primary", look);
    }
    O.root.addEventListener("pointerdown", function (e) {
      if (e.isPrimary === false) return; const j = S.hit(e); if (phase !== "go") { if (j >= 0) S.nudge(S.plates[j]); else if (inside(S.tray, e, 0)) S.nudge(S.tray); return; }
      e.preventDefault(); drag = { id: e.pointerId, j: j }; try { O.root.setPointerCapture(e.pointerId); } catch (x) {}
      if (j < 0) { if (inside(S.tray, e, 4)) { need().forEach(function (q) { again(q, "w48-need1"); }); sfx("poke", 0.35); } return; }
      if (!deal(j)) { need().forEach(function (q) { again(q, "w48-need1"); }); sfx("poke", 0.4); if (!waiting) { const at = pass; line2(["아직 못 받은 접시가 있어!", "got"], function () { return phase === "go" && pass === at; }); } }
    });
    O.root.addEventListener("pointermove", function (e) { if (!drag || e.pointerId !== drag.id) return; const j = S.hit(e); if (j === drag.j) return; drag.j = j; if (j >= 0) deal(j); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { O.root.addEventListener(t, function (e) { if (drag && e.pointerId === drag.id) drag = null; }); });
  }

  /* 2: 눈으로 맞히기 — 아직 나누지 않은 쟁반을 보고 고른다. 틀리면 고른 수대로 나눠 준다(남거나 모자란다) */
  function look() {
    const r = R(), q = r.look, tok = enter(1, "look"), G = q.grow, O = makeRoom({ n: q.n, p: q.p, k: q.k, cap: G ? q.n / G : Math.max.apply(null, q.opts.filter(function (v) { return v <= q.k + 1; })), ck: q.ck, tray: !G, card: false }), S = O.S, D = O.D, btns = []; let busy = false, dirty = false, turn = 0;
    function begin() { if (G) { S.fillAll(S.plates.map(function (p, j) { return j < G ? q.n / G : 0; })); S.plates.forEach(function (p, j) { p.classList.toggle("away", j >= G); }); } }
    begin(); function askNow() { say(q.q); D.dough("think"); D.ron("peek"); } askNow();
    async function tidy() { if (!dirty) return; dirty = false; S.plates.forEach(function (p) { p.classList.remove("w48-need"); }); if (G) begin(); else S.home(); await after(300, tok); }
    O.root.addEventListener("pointerdown", function (e) { if (busy) return; const j = S.hit(e); if (j >= 0) S.nudge(S.plates[j]); else if (S.tray && inside(S.tray, e, 0)) S.nudge(S.tray); });
    // 접시가 늘어난다: 있던 접시에서 하나씩 번갈아 새 접시로
    async function grow() { for (let j = G; j < q.p; j++) { S.plates[j].classList.remove("away"); again(S.plates[j], "w48-come"); sfx("pop2", 0.5); await after(110, tok); } await after(150, tok); for (let i = 0; i < q.n - G * q.k; i++) { const j = i % G, to = G + i % (q.p - G), c = S.on(j).pop(); S.fill[j]--; c.at = ["p", to, S.fill[to]++]; c.classList.add("fly"); S.sync(); setTimeout(function () { c.classList.remove("fly"); }, 430); sfx("pop", 0.5); await after(65, tok); } await after(420, tok); }
    q.opts.forEach(function (v) {
      const good = v === (q.right || q.k), b = button(typeof v === "number" ? v + "개씩" : v, "", async function () {
        if (busy) { sfx("poke", 0.3); return; } busy = true; const my = ++turn;
        if (!good) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w48-dim"); }); D.dough("sit"); D.ron("nose"); await hush(tok); await tidy(); dirty = true;
          if (G) { say(["접시를 늘려 볼게, 잘 봐!", "grow"]); await lead(tok); await grow(); }
          else {
            // 고른 수대로 접시마다 담는다
            for (let j = 0; j < q.p; j++) { for (let i = 0; i < v; i++) { if (!S.give(j, i % 3)) break; if (v < 6) await after(35, tok); } await after(70, tok); }
            const rest1 = S.left().length; if (rest1) { S.left().forEach(function (c) { again(c, "w48-hop"); }); } else S.plates.forEach(function (p, j) { if (S.fill[j] < v) p.classList.add("w48-need"); });
            sfx("m_wood", 0.5); D.ron("oops"); say(rest1 ? ["어! 쟁반에 과자가 아직 남았어!", "left"] : ["어? 과자가 모자라!", "short"]); await peep(1000, tok);
          }
          busy = false; btns.forEach(function (x) { x.classList.remove("w48-dim"); }); later(tok, 900, function () { return my === turn; }, tidy, askNow); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("nose"); if (dirty) await hush(tok); else await heard(tok); await tidy();
        if (G) await grow(); else for (let i = 0; i < q.k; i++) { for (let j = 0; j < q.p; j++) { S.give(j, j); await after(55, tok); } await after(230, tok); }
        await after(300, tok); S.plates.forEach(function (p) { again(p, "w48-hop"); }); sum(q.n + " ÷ " + q.p + " = " + q.k); sfx("sparkle", 0.7); burst(S.plates[0], 10, [q.ck]); D.dough("cheer"); D.ron("cheer"); say(q.ok); await rest(1000, tok); D.dough("both"); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3: 견주기 — 두 잔칫상을 나란히. 고른 뒤에 나눠 보인다 */
  function duo() {
    const r = R(), q = r.duo, tok = enter(2, "duo"), root = el("div", "w48-room"), btns = [], ask = q.fair ? ["똑같이 나눠 준 쪽은 어디일까?", "fair"] : ["한 접시에 더 많은 쪽은 어디일까?", "which"]; let busy = false, dirty = false, turn = 0;
    const L = [q.a, q.b].map(function (d) {
      const n = d.n || d.put.reduce(function (a, b) { return a + b; }, 0), c = { d: d, root: el("div", "w48-table"), name: el("p", "w48-name"), S: makeSet({ n: n, p: d.p, k: d.k || 1, cap: q.fair ? 5 : Math.max(q.a.k, q.b.k), ck: r.ck, tray: !q.fair, card: false, edge: .54 }) };
      c.label = function (a, b) { c.name.textContent = ""; c.name.appendChild(el("span", "", a)); if (b) { c.name.appendChild(document.createTextNode(" ")); c.name.appendChild(el("span", "", b)); } };
      c.base = function () { if (q.fair) c.label("접시 " + d.p + "개"); else c.label("과자 " + n + "개,", "접시 " + d.p + "개"); }; c.done = function () { if (q.fair) c.label(d.put.join("개, ") + "개"); else c.label("한 접시에", d.k + "개씩"); again(c.name, "w48-in"); };
      c.base(); c.root.appendChild(c.name); c.root.appendChild(c.S.root); root.appendChild(c.root); return c;
    });
    const D = makeDogs(root); stage.appendChild(root); D.dough("think"); D.ron("peek");
    function fit() {
      const z = area(), W = z.W, H = z.H, gap = W < 400 ? 6 : 12; let bx = 0, bw = W;
      if (z.flat) { const dh = Math.max(142, Math.min(H - 150, 160)); D.pair(0, dh * 1.5, H, dh, dh * 1.5); bx = dh * 1.5 + 4; bw = W - bx; }
      else if (z.wide) { const d = Math.min(H * .5, W * .2, 250); put(D.d, 0, H - d, d); put(D.r, W - d * .5, H - d * .5, d * .5); bx = d - 6; bw = W - bx - d * .5 - 4; }
      const w = (bw - gap) / 2, two = w < 230 && !q.fair, nm = two ? 44 : w < 230 || z.flat ? 30 : 42, pad = w < 230 ? 5 : z.flat ? 6 : 18, iw = w - pad * 2, u = function (h) { let m = 0, g0 = 0; FORMS[L[0].S.o.cap].forEach(function (g) { L[0].S.cols = L[1].S.cols = g; const v = Math.min(L[0].S.best(iw, h), L[1].S.best(iw, h)); if (v > m) { m = v; g0 = g; } }); L[0].S.cols = L[1].S.cols = g0; return m; }   /* 두 상의 접시는 같은 모양 */,
        room = function (d) { return H - d - 10 - nm - pad * 2 - 4; };
      let bh = z.flat ? H - 56 : H; if (!z.flat && !z.wide) { const d = tall(Math.min(Math.max(H * .2, 84), 270), Math.min(H * .4, W * .56, 330), function (d) { return u(room(d)); }); D.pair(0, W, H, d); bh = H - d - 10; }
      const h0 = bh - nm - pad * 2 - 4, U = u(h0); let need = 0; L.forEach(function (c) { c.S.place(pad, nm + pad, iw, h0, U); let lo = 1e4, hi = 0; c.S.root.childNodes.forEach(function (n) { if (/w48-(plate|tray)/.test(n.className)) { lo = Math.min(lo, n.offsetTop); hi = Math.max(hi, n.offsetTop + n.offsetHeight); } }); need = Math.max(need, hi - lo); });
      const ih = Math.min(h0, need + 8), h = ih + nm + pad * 2 + 4, y = z.flat || z.wide ? (bh - h) / 2 : Math.max(0, (bh - h) * .6);
      L.forEach(function (c, i) { put(c.root, bx + i * (w + gap), y, w, h); c.root.style.setProperty("--nm", px(nm)); c.root.classList.toggle("two", two); c.S.place(pad, nm + pad, iw, ih, U); });
    }
    if (q.fair) L.forEach(function (c) { c.S.fillAll(c.d.put); }); cur = { fit: fit }; fit(); say(ask);
    function askNow() { say(ask); D.dough("think"); D.ron("peek"); }
    async function tidy() { if (!dirty) return; dirty = false; reset(); await after(300, tok); }
    root.addEventListener("pointerdown", function (e) { if (!busy) L.forEach(function (c) { if (inside(c.root, e, 0)) c.S.nudge(); }); });
    async function show(quick) {
      if (q.fair) { for (let j = 0; j < 3; j++) { L.forEach(function (c) { again(c.S.plates[j], "w48-hop"); }); sfx("note_marimba", 0.5); await after(quick ? 200 : 330, tok); } }
      else { const m = Math.max(q.a.k, q.b.k); for (let i = 0; i < m; i++) { L.forEach(function (c) { if (i < c.d.k) for (let j = 0; j < c.d.p; j++) c.S.give(j, true); }); sfx("pop", 0.55); await after(quick ? 180 : m > 4 ? 270 : 340, tok); } await after(200, tok); }
      L.forEach(function (c) { c.done(); });
    }
    function reset() { L.forEach(function (c) { c.base(); if (!q.fair) c.S.home(); }); }
    ["왼쪽", "오른쪽", q.fair ? "둘 다" : "같아"].forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) { sfx("poke", 0.3); return; } busy = true; const my = ++turn;
        if (i !== q.right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w48-dim"); }); D.dough("sit"); D.ron("nose"); sfx("m_wood", 0.5); await hush(tok); await tidy(); dirty = true;
          say(q.fair ? ["접시마다 몇 개인지 잘 봐!", "count"] : ["과자를 나눠 볼게, 잘 봐!", "try"]); await lead(tok); await show(true); await peep(500, tok);
          busy = false; btns.forEach(function (x) { x.classList.remove("w48-dim"); }); later(tok, 900, function () { return my === turn; }, tidy, askNow); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("nose"); if (dirty) await hush(tok); else await heard(tok); await tidy(); await show(); await after(200, tok);
        L.forEach(function (c, j) { if (q.right === 2 || q.right === j) c.root.classList.add("win"); }); D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(L[q.right % 2].S.root, 10, [r.ck]); say(q.ok); await rest(1200, tok); D.dough("both"); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  function lastButtons() {
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const l = el("a", "why-btn w48-map", "지도로"); l.href = "./"; actions.appendChild(l);
    // 앞 단추를 톡톡 누르던 손에 딸려 나가지 않게: kit 의 새 단추와 같은 0.6초
    const born = Date.now(); let until = born + 600; l.addEventListener("click", function (e) { const now = Date.now(); if (!calm && now < until) { e.preventDefault(); until = Math.min(now + 600, born + 1800); } });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 접시를 톡 누르면 도장과 과자의 짝을 다시 보여 준다 */
  function tell() {
    const r = R(), tok = enter(3, "say"), O = makeRoom(cfg(r)), S = O.S, i4 = round % ROUNDS.length; let busy = false;
    const f = []; for (let j = 0; j < r.p; j++) f.push(r.k); S.fillAll(f); for (let i = 0; i < r.k; i++) S.stamp(); sum(r.n + " ÷ " + r.p + " = " + r.k); O.D.dough("think"); O.D.ron("count"); say(["왜 그럴까? 말해 줘!", "tell"]);
    O.root.addEventListener("pointerdown", async function (e) { if (S.hit(e) < 0 && !inside(S.card, e, 0) && !inside(S.tray, e, 0)) return; if (busy) { sfx("poke", 0.3); return; } busy = true; for (let i = 0; i < r.k; i++) { S.lit(i); sfx("note_bell", 0.5); await after(330, tok); } await after(500, tok); S.dim(); busy = false; });
    actions.appendChild(el("p", "why-note w48-note", "어른에게: “" + r.tell + "”라고 말하면 성공이에요."));
    if (i4 === 0 || i4 === 3) button("말했어! →", "primary", party); else lastButtons();
    K.finish(); O.fit();
  }

  /* 잔치: 도우와 로니가 풍선과 잔치 가게 앞에서 축하하고, 수업에서 쓰던 물건들이 함께 나온다. 물건을 누르면 폴짝 뛴다 */
  function party() {
    const tok = enter(3, "party"), root = el("div", "w48-room"), D = makeDogs(root), things = [], balloons = [], flags = [];
    for (let i = 0; i < 6; i++) { const b = img("art/w19-balloon.webp", "w48-balloon", "풍선"); b.style.animationDelay = (-i * .7) + "s"; root.appendChild(b); balloons.push(b); }
    for (let i = 0; i < 2; i++) { const f = el("div", "w48-flag"); f.appendChild(img(i ? "art/w19-shop-red.webp" : "art/w19-shop-green.webp", "", "잔치 가게")); f.appendChild(img(PAW, "w48-fpaw")); root.appendChild(f); flags.push(f); }
    function thing(cls, ratio) { const t = el("div", "w48-thing " + cls); t.ratio = ratio; root.appendChild(t); things.push(t); return t; }
    thing("box", .855).appendChild(img("art/w09-tenbox-open.webp", "", "십 상자"));
    const c = thing("clock", 1); c.appendChild(img("art/w08-clock.webp", "", "시계")); c.appendChild(img("art/w08-hand-short.webp", "short")); c.appendChild(img("art/w08-hand-long.webp", "long"));
    const p = thing("mult", .996); p.appendChild(img("art/w23-plate4.webp", "", "곱셈 쟁반")); for (let i = 0; i < 8; i++) { const k = img(HEART, "ck"); k.style.left = [14, 30, 64, 80][i % 4] - 1 + "%"; k.style.top = (i < 4 ? 20 : 68) + "%"; p.appendChild(k); }
    const l = thing("ruler", .42); for (let i = 0; i < 4; i++) l.appendChild(img("art/w21-cm.webp", "cm")); const w = el("div", "wood"); for (let i = 0; i < 5; i++) w.appendChild(el("b", "", i)); l.appendChild(w);
    stage.appendChild(root);
    function fit() {
      const z = area(), W = z.W, H = z.H, x0 = 0, w = W, h = z.flat ? H - 54 : H, row = z.wide || z.flat, m = 8;
      if (row) {
        // 가운데 강아지 둘, 양옆에 물건 둘씩과 가게
        const d = Math.min(h * .72, w * .3), q = d * .5, mid = x0 + w / 2, side = (w - d * 1.42) / 2; put(D.d, mid - d * .71, h - d, d); put(D.r, mid + d * .71 - q, h - q, q);
        const t = Math.min((side - m * 2) / 2, h * .42, 170); [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(function (a, i) { const n = things[i], hh = t * n.ratio; n.style.fontSize = px(t * .125); put(n, (a[0] ? x0 + w - side + m : x0) + a[1] * (t + m) + (side - m - t * 2 - m) / 2, (z.flat && !a[0] ? H : h) - hh - 4, t, hh); });
        const fh = Math.min(h * .46, side * .72, z.flat ? H - t - 86 : 999); flags.forEach(function (f, i) { if (z.flat && i) put(f, things[3].offsetLeft + t / 2 - fh / 2, h - t * .42 - fh - 12, fh, fh * .98); else put(f, i ? x0 + w - side * .5 - fh / 2 : x0 + side * .5 - fh / 2, (z.flat && !i ? H : h) - t - fh - 10, fh, fh * .98); });
        const bh = Math.min(h * .3, 130); balloons.forEach(function (b, i) { const a = i / 5; const cx = x0 + w * (.2 + a * .6), over = Math.abs(cx - (mid - d * .21)) < d * .3 + bh * .4; put(b, cx - bh * .4, over ? Math.max(0, h - d - bh - 12) : Math.max(0, h - d - bh * .62 - (i % 2 ? bh * .25 : 0)) * (i > 0 && i < 5 ? 1 : .55), bh * .79, bh); b.style.display = (z.flat && i < 4) || (over && h - d < bh + 12) ? "none" : ""; });
      } else {
        const t = Math.min((w - m * 3) / 4 * 1.0, 170), big = t * 1.0, d = Math.min(w * .52, (h - big) * .56, 380), y = h - big - 14; D.pair(0, w, y, d, d * 1.6);
        things.forEach(function (n, i) { n.style.fontSize = px(Math.max(10, big * .125)); const hh = big * n.ratio; put(n, (w - big * 4 - m * 3) / 2 + i * (big + m), h - hh - 2, big, hh); });
        const fh = Math.min(w * .3, d * .8), top = y - d; flags.forEach(function (f, i) { put(f, i ? w - fh : 0, top - fh * .45, fh, fh * .97); });
        const bh = Math.min(top * .62, 170, w * .23), bw = bh * .79; balloons.forEach(function (b, i) { put(b, 4 + i * (w - bw - 8) / 5, (i % 2 ? .02 : .3) * top, bw, bh); });
      }
    }
    cur = { fit: fit }; fit(); D.dough("cheer"); D.ron("cheer"); sfx("fanfare", 0.6); say(["드디어 나눗셈까지 왔어! 정말 멋지다!", "party"]);
    things.forEach(function (t, i) { setTimeout(function () { if (tok !== scene) return; again(t, "w48-come"); sfx("pop", 0.4); }, calm ? 0 : 250 + i * 220); });
    burst(D.d, 14, [HEART, FLOWER, BONE, PAW]); after(900, tok).then(function () { sfx("bark_dough", 0.5); burst(D.r, 12, [HEART, FLOWER, MINT, PAW]); });
    root.addEventListener("pointerdown", function (e) {
      const t = things.concat(balloons).filter(function (n) { return inside(n, e, 0); })[0];
      if (t) { again(t, t.className.indexOf("balloon") > 0 ? "up" : "w48-hop"); sfx(t.className.indexOf("balloon") > 0 ? "whoosh" : "pop2", 0.5); } else if (inside(D.r, e, 0)) { D.ron("cheer"); again(D.r, "cheer"); sfx("bark_roni", 0.5); } else if (inside(D.d, e, 0)) { again(D.d, "cheer"); sfx("bark_dough", 0.5); }
    });
    lastButtons();
  }

  intro();
})();
