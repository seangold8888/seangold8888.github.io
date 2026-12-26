/* 25주: 받아올림·받아내림 다시. 로니 쟁반(과자 낱개)과 도우 쟁반(십 상자)이 똑같은 박자로 똑같이 움직인다.
   과자 10개가 십 상자로 닫히는 순간 십 상자 10개도 백 상자로 닫힌다. 세는 것이 바뀌어도 하는 일은 같다.
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w25\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 25, voice: "voice/w25/" });
  const msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm, sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w16-dough-sit.webp", point: "art/w16-dough-point.webp", think: "art/w16-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w10-dough-wow.webp" };
  const RON = { sit: "art/w23-ronnie-count.webp?v=2", think: "art/w18-ronnie-peek.webp", run: K.RON.run, cheer: K.RON.cheer, wow: "art/w12-ronnie-oops.webp" };
  // 낱개·묶음·연 묶음 그림. 앞 주들과 같은 그림이다
  const TEN = "art/w05-box.webp", TENO = "art/w09-tenbox-open.webp", BONE = "art/cookie-bone.webp", HEART = "art/cookie-heart.webp";
  const UNIT = {
    one: { v: 1, art: BONE, alt: "과자", box: TEN, open: TENO, boxAlt: "십 상자", size: 0.86, bw: 1.75 },
    ten: { v: 10, art: TEN, alt: "십 상자", box: "art/num-hundred.webp", open: "art/num-hundred-open.webp", boxAlt: "백 상자", size: 0.82, bw: 2.5 }
  };
  // 쟁반 그림에서 홈 가운데의 자리(그림 폭·높이에 대한 비율)
  const TRAY = { asp: 0.42, x: [0.137, 0.318, 0.5, 0.682, 0.863], y: [0.302, 0.701] }, PITCH = TRAY.x[1] - TRAY.x[0];
  // 한 판: 만지는 식, 눈으로 맞힐 식과 보기, 견줄 두 쪽(add = 십 상자로 더하기, big = 백 상자와 십 상자, un = 십 상자만, ck = 과자 낱개만)
  const ROUNDS = [
    { op: "+", a: 8, b: 5, lead: "start", look: { op: "+", a: 9, b: 3, opts: [12, 110, 120] }, duo: [{ add: [6, 7], name: "60 + 70" }, { big: 3, name: "130" }], how: "fill" },
    { op: "+", a: 7, b: 6, lead: "start", look: { op: "+", a: 8, b: 5, opts: [13, 120, 130] }, duo: [{ un: 7, name: "상자 7개" }, { ck: 7, name: "과자 7개" }], how: "lid" },
    { op: "-", a: 13, b: 6, lead: "sub", look: { op: "-", a: 12, b: 5, opts: [7, 70, 80] }, duo: [{ big: 2, name: "120" }, { add: [8, 5], name: "80 + 50" }], how: "fill" },
    { op: "+", a: 9, b: 3, lead: "startd", look: { op: "+", a: 8, b: 6, opts: [14, 130, 140] }, duo: [{ add: [9, 4], name: "90 + 40" }, { big: 3, name: "100 + 30" }], how: "fill" }
  ];
  const keep = Object.values(DOUGH).concat(Object.values(RON), [UNIT.one.open, UNIT.ten.box, UNIT.ten.open, "art/w25-tray-r.webp", "art/w25-tray-d.webp"]).map(function (s) { const i = new Image(); i.src = s; return i; }); void keep;
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function expr(op, a, b, v) { return a * v + (op === "+" ? " + " : " − ") + b * v; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; if (cur) cur.off(); cur = null; K.clear(step); stage.classList.add("w25-stage", "w25-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); talkEnd = Date.now() + 7500; }
  // 앞 줄이 끝까지 나왔으면(또는 못 나오게 막혔으면) 숨 한 번 쉬고 넘어간다
  function heard(tok) {
    return new Promise(function (res) {
      (function look() {
        if (tok !== scene) return;
        if (line && !line.paused && !line.ended && !line.error && Date.now() < talkEnd + (line.currentTime > 0 ? 8000 : 0)) { setTimeout(look, 60); return; }
        setTimeout(function () { if (tok !== scene) return; if (line && !line.paused && !line.ended && line.currentTime > 0 && Date.now() < talkEnd + 8000) look(); else res(); }, 200);
      })();
    });
  }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }

  /* 물건이 어디에 있는지(그림과 따로). 두 쟁반이 같은 model 을 보면 늘 똑같이 움직인다.
     p: tray 쟁반 홈, loose 옆 접시, out 덜어 낸 접시, in 닫힌 큰 상자 속 */
  function model(tray, loose, box, out) {
    const m = { items: [], box: !!box, cols: loose ? Math.ceil(loose / 2) : 0, out: out || 0 }; let i;
    for (i = 0; i < (box ? 10 : tray); i++) m.items.push({ p: box ? "in" : "tray", s: i });
    for (i = 0; i < loose; i++) m.items.push({ p: "loose", s: i });
    m.at = function (p) { return m.items.filter(function (o) { return o.p === p; }); };
    m.put = function (o, p) { const used = m.at(p).map(function (x) { return x.s; }); let s = 0; while (used.indexOf(s) >= 0) s++; o.p = p; o.s = s; };
    m.close = function () { m.at("tray").forEach(function (o) { o.p = "in"; }); m.box = true; };
    m.open = function () { m.at("in").forEach(function (o) { o.p = "tray"; }); m.box = false; };
    return m;
  }

  /* 한 줄: 강아지 + 열 칸 쟁반 + 옆 접시(+ 덜어 낼 접시) + 식 딱지 */
  function makeRow(who, unit, m, k, tag) {
    const U = UNIT[unit], c = who === "dough" ? "d" : "r", n = { panel: el("div", "w25-panel"), tray: img("art/w25-tray-" + c + ".webp", "w25-tray", (who === "dough" ? "도우" : "로니") + "의 열 칸 쟁반"), dog: img((who === "dough" ? DOUGH : RON).sit, "why-dog w25-" + who, who === "dough" ? "도우" : "로니"), tag: el("span", "w25-tag " + c, tag) };
    const r = { who: who, unit: unit, U: U, m: m, k: k, n: n, all: [n.panel, n.tray] };
    if (m.cols) r.all.push(n.loose = el("div", "w25-plate " + c));
    if (m.out) r.all.push(n.out = el("div", "w25-plate y"));
    r.rings = [];
    function ring(p, s) { const x = el("span", "w25-ring"); r.rings.push({ n: x, p: p, s: s }); r.all.push(x); }
    if (m.out) for (let i = 0; i < m.out; i++) ring("out", i);
    else if (!m.box) for (let i = m.at("tray").length; i < 10; i++) ring("tray", i);
    n.box = img(U.box, "w25-box", U.boxAlt); r.all.push(n.box);
    r.els = m.items.map(function () { const x = el("div", "w25-it" + (unit === "one" ? " one" : "")), i = img(U.art, "w25-img", U.alt); x.appendChild(i); r.all.push(x); return x; });
    n.chip = el("span", "w25-chip", String(U.v * 10)); r.all.push(n.chip, n.dog, n.tag);
    r.setTag = function (t, big) { n.tag.textContent = t; n.tag.classList.toggle("big", !!big); again(n.tag, "pop"); };
    r.pose = function (p) { n.dog.src = (who === "dough" ? DOUGH : RON)[p]; n.dog.classList.toggle("cheer", p === "cheer"); n.dog.classList.toggle("run", p === "run"); };
    // 자리 하나의 가운데
    r.spot = function (o) {
      const g = r.g; if (o.p === "tray") return [g.tx + g.tw * TRAY.x[o.s % 5], g.ty + g.th * TRAY.y[Math.floor(o.s / 5)]];
      if (o.p === "in") return [g.tx + g.tw / 2, g.ty + g.th / 2];
      const out = o.p === "out", cols = out ? 3 : m.cols, x = out ? g.ox : g.lx, w = out ? g.ow : g.lw, y = out ? g.oy : g.ly;
      return [x + w / 2 + (o.s % cols - (cols - 1) / 2) * g.c, y + g.ph / 2 + (Math.floor(o.s / cols) - 0.5) * g.c];
    };
    r.draw = function (now) {
      const g = r.g, s = g.c * U.size; if (!g) return;
      function put(x, l, t, w, h) { x.style.left = l + "px"; x.style.top = t + "px"; x.style.width = w + "px"; x.style.height = h + "px"; }
      put(n.panel, g.x - 8, g.py - 6, g.w + 16, g.pn + 12); put(n.tray, g.tx, g.ty, g.tw, g.th); put(n.dog, g.dx, g.dy, g.d, g.d);
      if (n.loose) put(n.loose, g.lx, g.ly, g.lw, g.ph); if (n.out) put(n.out, g.ox, g.oy, g.ow, g.ph);
      n.tag.style.fontSize = g.tf + "px"; if (g.tagX) { const room = g.tw * 0.98 - g.dw - 8, tw = n.tag.offsetWidth; if (tw > room) n.tag.style.fontSize = Math.max(15, g.tf * room / tw) + "px"; } n.tag.style.top = (g.tagY || g.y) + "px"; n.tag.style.left = Math.min(g.tagX || g.tx + g.tw / 2, n.tag.parentNode.clientWidth - n.tag.offsetWidth / 2 - 4) + "px";
      const bw = g.c * U.bw, bh = g.c * 2.25; put(n.box, g.tx + g.tw / 2 - bw / 2, g.ty + g.th / 2 - bh / 2, bw, bh); n.box.classList.toggle("hide", !m.box);
      n.chip.style.left = g.tx + g.tw / 2 + "px"; n.chip.style.top = g.ty + g.th * 0.96 + "px"; n.chip.style.fontSize = Math.max(14, Math.min(34, g.c * 0.42)) + "px"; n.chip.classList.toggle("hide", !m.box);
      r.rings.forEach(function (o) { const q = r.spot(o), z = g.c * 0.76; put(o.n, q[0] - z / 2, q[1] - z / 2, z, z); o.n.classList.toggle("hide", (o.p === "tray" && m.box) || m.items.some(function (i) { return i.p === o.p && i.s === o.s; })); });
      m.items.forEach(function (o, i) {
        const x = r.els[i], q = r.spot(o); x.classList.toggle("now", !!now); x.style.width = x.style.height = s + "px"; x.style.setProperty("--s", s + "px");
        x.style.transform = "translate(" + (q[0] - s / 2).toFixed(1) + "px," + (q[1] - s / 2).toFixed(1) + "px)" + (o.p === "in" ? " scale(.2)" : ""); x.style.opacity = o.p === "in" ? 0 : 1; x.style.zIndex = o.p === "in" ? 1 : 3;
      });
    };
    r.vis = function () { return m.items.map(function (o, i) { return { o: o, n: r.els[i] }; }).filter(function (x) { return x.o.p === "tray" || x.o.p === "loose"; }); };
    r.unnum = function () { r.els.forEach(function (x) { x.querySelectorAll(".w25-num").forEach(function (q) { q.remove(); }); }); n.chip.textContent = String(U.v * 10); };
    // 남은 것을 차례로 세어 보인다: 10 11 12 13 / 100 110 120 130
    r.count = async function (tok, step) {
      r.unnum(); let v = 0;
      if (m.box) { v = U.v * 10; again(n.box, "hop"); again(n.chip, "pop"); sfx("note_bell", 0.6); await after(step, tok); }
      for (const x of r.vis()) { v += U.v; x.n.appendChild(el("span", "w25-num", String(v))); again(x.n, "hop"); sfx("note_marimba", 0.6); await after(step, tok); }
      return v;
    };
    // 십 상자 뚜껑이 차례로 열려 속의 과자 10개가 보인다
    r.lids = async function (tok) {
      r.unnum(); if (unit !== "ten") return;
      for (const x of r.vis()) { x.n.firstChild.src = TENO; x.n.classList.add("lid"); x.n.appendChild(el("span", "w25-num", "10")); again(x.n, "hop"); sfx("pop2", 0.5); await after(130, tok); }
    };
    r.shut = function () { r.els.forEach(function (x) { x.firstChild.src = U.art; x.classList.remove("lid"); }); r.unnum(); };
    return r;
  }

  /* 무대: 줄 하나나 둘을 칸이 가장 커지는 모양으로 놓는다(위아래/좌우, 옆 접시를 옆에/아래에) */
  function makeBoard(rows) {
    const root = el("div", "w25-board"), b = { root: root, rows: rows, on: {} }; let last = "";
    rows.forEach(function (r) { r.all.forEach(function (x) { root.appendChild(x); }); }); stage.appendChild(root);
    function dims(r, c0, D, mode) {
      const c = c0 * r.k, d = r.who === "dough" ? D : D / 1.95, g = { c: c, d: d, dw: d * (r.who === "dough" ? 0.8 : 0.96), tw: c / PITCH, ph: c * 2.66, gap: Math.max(5, c * 0.16) };
      g.th = g.tw * TRAY.asp; g.lw = r.m.cols ? (r.m.cols + 0.66) * c : 0; g.ow = r.m.out ? 3.66 * c : 0; g.tf = Math.max(19, Math.min(46, c0 * 0.5)); g.tagH = g.tf * 1.4 + 5;
      const sides = (g.lw ? g.gap + g.lw : 0) + (g.ow ? g.gap + g.ow : 0), ph = sides ? g.ph : 0;
      if (mode === "line") { g.w = g.dw + g.gap + g.tw + sides; g.h = Math.max(d, g.tagH + Math.max(g.th, ph)); }
      else if (mode === "top") { g.head = Math.max(d, g.tagH); g.w = Math.max(g.tw, sides - g.gap); g.h = g.head + g.th + (ph ? g.gap + ph : 0); }
      else { g.w = Math.max(g.tw, g.dw + sides); g.h = g.tagH + g.th + g.gap + Math.max(d, ph); }
      return g;
    }
    function tryFit(W, H, c, D, v, mode) {
      const gs = rows.map(function (r) { return dims(r, c, D, mode); }), gap = rows.length > 1 ? (b.cards ? 24 : 10) : 0;
      if (mode === "line" && v) { const dw = Math.max.apply(null, gs.map(function (g) { return g.dw; })); gs.forEach(function (g) { g.w += dw - g.dw; g.dcol = dw; }); }
      const w = v ? Math.max.apply(null, gs.map(function (g) { return g.w; })) : gs.reduce(function (s, g) { return s + g.w; }, gap * 1.6 * (rows.length - 1));
      const h = v ? gs.reduce(function (s, g) { return s + g.h; }, gap * (rows.length - 1)) : Math.max.apply(null, gs.map(function (g) { return g.h; }));
      return w <= W && h <= H ? { gs: gs, w: w, h: h, gap: gap, v: v, mode: mode } : null;
    }
    b.fit = function (now) {
      const p = b.cards ? 10 : 0, W = root.clientWidth - p * 2, H = root.clientHeight - p * 2; if (W < 50 || H < 50) return;
      let f = null, c, D; const forms = rows.length > 1 ? [[true, "line"], [true, "stack"], [false, "stack"], [false, "line"], [true, "top"], [false, "top"]] : [[true, "line"], [true, "stack"], [true, "top"]];
      for (c = 140; c > 12 && !f; c--) { D = Math.max(H < 300 ? 60 : 82, Math.min(250, c * 2.3)); for (const q of forms) { f = tryFit(W, H, c, D, q[0], q[1]); if (f) break; } }
      if (!f) return; c++;
      // 자리가 남으면 강아지를 키운다
      for (let e = D; e < Math.min(310, D * 1.6); e += 4) { const z = tryFit(W, H, c, e, f.v, f.mode); if (z) f = z; else break; }
      const free = H - f.h, sp = f.v && rows.length > 1 ? Math.min(free / 3, 26) : 0; let x = p + (W - f.w) / 2, y = p + (free - sp) / 2;
      rows.forEach(function (r, i) {
        const g = f.gs[i]; r.g = g; g.x = f.v ? p + (W - f.w) / 2 : x; g.y = f.v ? y : p + (H - f.h) / 2 + (b.cards ? 0 : (f.h - g.h) / 2); if (f.v) g.w = f.w; else if (b.cards && f.mode === "stack") g.h = f.h; g.py = f.v ? g.y : p + (H - f.h) / 2; g.pn = f.v ? g.h : f.h;
        if (f.mode === "line") {
          const col = g.dcol || g.dw, mid = g.y + g.tagH + (g.h - g.tagH) / 2; g.dx = g.x + (col - g.d) / 2; g.dy = g.y + g.h - g.d;
          g.tx = g.x + col + g.gap; g.ty = mid - g.th / 2; g.lx = g.tx + g.tw + g.gap; g.ly = g.oy = mid - g.ph / 2; g.ox = g.lx + (g.lw ? g.lw + g.gap : 0);
        } else if (f.mode === "top") {
          // 강아지가 쟁반 위쪽 왼편에 앉고 식은 그 오른쪽에
          const sides = (g.lw ? g.gap + g.lw : 0) + (g.ow ? g.gap + g.ow : 0) - g.gap; g.tx = g.x + (g.w - g.tw) / 2; g.ty = g.y + g.head; g.dx = g.tx + g.tw * 0.02 + (g.dw - g.d) / 2; g.dy = g.ty - g.d + g.c * 0.06;
          g.tagX = g.tx + g.tw * 0.02 + g.dw + (g.tw - g.dw) / 2; g.tagY = g.ty - g.tagH - 2; g.lx = g.x + (g.w - sides) / 2; g.ox = g.lx + (g.lw ? g.lw + g.gap : 0); g.ly = g.oy = g.ty + g.th + g.gap;
        } else {
          const by = g.y + g.tagH + g.th + g.gap, bh = g.h - g.tagH - g.th - g.gap; g.tx = g.x + (g.w - g.tw) / 2; g.ty = g.y + g.tagH;
          const sides = (g.lw ? g.gap + g.lw : 0) + (g.ow ? g.gap + g.ow : 0), sx = g.x + Math.max(0, (g.w - g.dw - sides) / 2);
          g.dx = sx + (g.dw - g.d) / 2; g.dy = by + bh - g.d; g.lx = sx + g.dw + g.gap; g.ox = g.lx + (g.lw ? g.lw + g.gap : 0); g.ly = g.oy = by + (bh - g.ph) / 2;
        }
        x += g.w + f.gap * 1.6; y += g.h + f.gap + sp;
      });
      b.draw(now);
      const k = f.mode + f.v; if (k !== last) { last = k; root.dataset.form = f.mode + (f.v ? "-v" : "-h"); }
    };
    b.draw = function (now) { rows.forEach(function (r) { r.draw(now); }); };
    b.pose = function (d, r) { rows.forEach(function (q) { q.pose(q.who === "dough" ? d : r); }); };
    b.shake = function () { again(root, "w25-shake"); sfx("poke", 0.4); };
    // 끌기·누르기. 한쪽 물건을 끌면 다른 쪽 같은 자리의 물건도 나란히 따라온다
    let drag = null;
    function at(e) { const q = root.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; }
    function inside(x, y, l, t, w, h, pad) { return x > l - pad && x < l + w + pad && y > t - pad && y < t + h + pad; }
    root.addEventListener("pointerdown", function (e) {
      if (e.isPrimary === false || drag || (!calm && Date.now() - born < 600)) return; const a = at(e); let hit = null, best = 1e9;
      rows.forEach(function (r) {
        const g = r.g; if (!g) return;
        if (b.on.box && r.m.box && inside(a[0], a[1], g.tx, g.ty, g.tw, g.th, 6)) hit = { box: true };
        if (!b.on.ok) return;
        const pad = Math.max(8, 24 - g.c * 0.3), near = inside(a[0], a[1], g.tx, g.ty, g.tw, g.th, pad) || (g.lw && inside(a[0], a[1], g.lx, g.ly, g.lw, g.ph, pad)); if (!near) return;
        r.m.items.forEach(function (o, i) { if (!b.on.ok(o)) return; const q = r.spot(o), d = Math.hypot(q[0] - a[0], q[1] - a[1]); if (d < best && d < Math.max(44, g.c * 1.5)) { best = d; if (!hit || !hit.box) hit = { r: r, i: i, o: o }; } });
      });
      if (!hit) { b.shake(); return; }
      if (hit.box) { b.on.box(); return; }
      drag = hit; drag.x = a[0]; drag.y = a[1]; try { root.setPointerCapture(e.pointerId); } catch (x) {}
      rows.forEach(function (r) { r.els[hit.i].classList.add("drag"); }); sfx("tap", 0.4);
    });
    root.addEventListener("pointermove", function (e) {
      if (!drag) return; const a = at(e), dx = a[0] - drag.x, dy = a[1] - drag.y; if (Math.abs(dx) + Math.abs(dy) > 9) drag.far = true; if (!drag.far) return;
      rows.forEach(function (r) { const z = r.g.c / drag.r.g.c; r.els[drag.i].style.translate = dx * z + "px " + dy * z + "px"; });
    });
    function end(e) {
      if (!drag) return; const h = drag, a = at(e), g = h.r.g, out = h.r.m.out; drag = null;
      rows.forEach(function (r) { const x = r.els[h.i]; x.classList.remove("drag"); x.style.translate = ""; });
      const over = out ? inside(a[0], a[1], g.ox, g.oy, g.ow, g.ph, 26) : inside(a[0], a[1], g.tx, g.ty, g.tw, g.th, 26);
      if (e.type === "pointercancel" || (h.far && !over) || !b.on.ok || !b.on.ok(h.o)) return;
      b.on.go(h.o);
    }
    root.addEventListener("pointerup", end); root.addEventListener("pointercancel", end);
    root.tabIndex = 0; root.setAttribute("role", "group"); root.setAttribute("aria-label", "쟁반");
    root.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault();
      const o = b.on.ok && (rows[0].m.at("loose").concat(rows[0].m.at("tray"))).filter(b.on.ok)[0]; if (o) b.on.go(o); else if (b.on.box && rows[0].m.box) b.on.box(); else b.shake();
    });
    // 열 개가 모인 줄이 한꺼번에 닫힌다. 열려 있던 것도 한꺼번에 풀린다
    b.close = async function (tok, list, loud) {
      list.forEach(function (r) { r.shut(); again(r.n.tray, "hop"); r.m.close(); r.draw(); again(r.n.box, "in"); again(r.n.chip, "pop"); });
      sfx("unlock", 0.8); if (loud) { sfx("sparkle", 0.6); list.forEach(function (r) { burst(r.n.box, 9, [r.U.art, HEART]); }); } await after(520, tok);
    };
    b.open = async function (tok, list) {
      list.forEach(function (r) { r.n.box.src = r.U.open; again(r.n.box, "hop"); }); sfx("whoosh", 0.5); await after(620, tok);
      list.forEach(function (r) { r.m.open(); }); list.forEach(function (r) { r.draw(); }); sfx("unlock", 0.7); await after(480, tok); list.forEach(function (r) { r.n.box.src = r.U.box; });
    };
    // 화면이 스스로 옮겨 보인다: 빈칸 채우기 / 덜어 내기
    b.auto = async function (tok, r) {
      const m = r.m;
      if (m.out) {
        while (m.at("out").length < m.out) { let o = m.at("loose").pop(); if (!o) { if (m.box) await b.open(tok, [r]); o = m.at("tray").pop(); } m.put(o, "out"); r.draw(); sfx("pop", 0.5); await after(330, tok); }
      } else if (!m.box) {
        while (m.at("tray").length < 10) { m.put(m.at("loose")[0], "tray"); r.draw(); sfx("pop", 0.5); await after(330, tok); }
        await after(420, tok); await b.close(tok, [r], false);
      }
    };
    const born = Date.now(), ro = window.ResizeObserver ? new ResizeObserver(function () { b.fit(Date.now() - born < 250); }) : null; if (ro) ro.observe(root);
    b.off = function () { if (ro) ro.disconnect(); };
    cur = b; b.fit(true); return b;
  }
  window.addEventListener("resize", function () { if (cur) cur.fit(true); });

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?"), dogs = el("div", "dogs w25-idogs"), a = el("div", "w25-ipile"), c = el("div", "w25-ipile ck");
    title.appendChild(el("b", "", "큰 수도 똑같이")); box.appendChild(title);
    for (let i = 0; i < 3; i++) { a.appendChild(img(TEN, "")); c.appendChild(img(BONE, "")); }
    dogs.appendChild(img(DOUGH.point, "why-dog", "도우")); const mid = el("div", "w25-mid"); mid.appendChild(a); mid.appendChild(c); dogs.appendChild(mid); dogs.appendChild(img(K.RON.run, "why-dog w25-small run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 한쪽을 만지면 두 쟁반이 똑같이 움직인다 */
  async function play() {
    const r = R(), sub = r.op === "-", tok = enter(0, "play"), m = sub ? model(0, r.a - 10, true, r.b) : model(r.a, r.b);
    const ro = makeRow("ronnie", "one", m, 0.88, expr(r.op, r.a, r.b, 1)), dg = makeRow("dough", "ten", m, 1, expr(r.op, r.a, r.b, 10)), b = makeBoard([ro, dg]);
    let phase = "move", told = false, both = false, stuck = false;
    if (sub) say("로니 과자 " + r.b + "개를 덜어 내자!", "sub"); else if (r.lead === "startd") say("이번엔 도우 상자로 채워 봐!", "startd"); else say("로니 과자로 빈칸을 채워 봐!", "start");
    b.pose(r.lead === "startd" ? "point" : "sit", "sit"); b.root.classList.add("ask");
    async function push() {   // 덜어 낼 낱개가 떨어졌다 → 큰 상자를 풀 차례
      if (stuck) return; stuck = true; b.pose("think", "think"); await heard(tok); if (!m.box) return;
      say("낱개가 모자라, 큰 상자를 콕!", "stuck"); [ro, dg].forEach(function (q) { q.n.box.classList.add("ask"); });
    }
    b.on = {
      ok: function (o) { return phase === "move" && (sub ? (o.p === "loose" || o.p === "tray") && m.at("out").length < m.out : o.p === "loose" && m.at("tray").length < 10); },
      go: async function (o) {
        m.put(o, sub ? "out" : "tray"); b.draw(); const i = m.items.indexOf(o); [ro, dg].forEach(function (q) { again(q.els[i], "hop"); }); sfx("pop", 0.8); sfx("m_wood", 0.5);
        const left = sub ? m.out - m.at("out").length : 10 - m.at("tray").length;
        if (!left) { phase = "wait"; b.root.classList.remove("ask"); (sub ? doneSub : doneAdd)(); return; }
        if (sub && m.box && !m.at("loose").length) { push(); return; }
        if (!told && !sub) { told = true; b.pose("wow", "wow"); await rest(350, tok); if (phase === "move") { both = true; say("도우 상자도 똑같이 움직였어!", "both"); } }
      },
      box: sub ? async function () {
        if (phase !== "move") { b.shake(); return; } phase = "open"; [ro, dg].forEach(function (q) { q.n.box.classList.remove("ask"); }); b.pose("wow", "wow");
        await b.open(tok, [ro, dg]); b.on.box = null; phase = "move"; await heard(tok); if (phase === "move") { say("큰 상자를 풀었더니 10개!", "open"); b.pose("point", "sit"); }
      } : null
    };
    async function doneAdd() {
      // 깨닫는 순간: 반 박자 멈춘 뒤 두 쪽이 한꺼번에 닫힌다
      if (!both && r.lead === "start") { b.pose("wow", "wow"); await heard(tok); say("도우 상자도 똑같이 움직였어!", "both"); await rest(200, tok); } // 빨리 옮겨도 이 줄은 빠지지 않는다
      await after(850, tok); b.pose("cheer", "cheer"); ro.setTag("10 + " + (r.a + r.b - 10)); dg.setTag("100 + " + (r.a + r.b - 10) * 10);
      await b.close(tok, [ro, dg], true); await heard(tok); say("10개가 모여 큰 상자 하나!", "close"); await rest(900, tok);
      const k = r.a + r.b - 10; answers("10이랑 " + k + ", 로니 과자는 1" + k + "개!", "r1" + k, "도우 과자는 모두 몇 개일까?", "dq", "100이랑 " + k + "0, 도우 과자는 1" + k + "0개!", "d1" + k + "0");
    }
    async function doneSub() { await after(500, tok); await heard(tok); answers("로니 과자는 7개가 남았어.", "r7", "도우 과자는 몇 개 남았을까?", "dq2", "도우 과자는 70개가 남았어.", "d70"); }
    async function answers(t1, v1, t2, v2, t3, v3) {
      b.pose("sit", "sit"); ro.setTag(String(await ro.count(tok, 330)), true); sfx("correct", 0.6); ro.pose("cheer"); say(t1, v1); await rest(700, tok);
      say(t2, v2); b.pose("think", "sit"); await rest(300, tok);
      button("세어 보기", "primary", async function () {
        actions.textContent = ""; b.pose("point", "sit"); dg.setTag(String(await dg.count(tok, 330)), true); b.pose("cheer", "cheer"); sfx("fanfare", 0.6); burst(dg.n.tag, 16, [TEN, BONE]); say(t3, v3); await rest(800, tok);
        say("과자도 상자도 하는 일은 똑같아!", "same"); sfx("sparkle", 0.5); [ro, dg].forEach(function (q) { again(q.n.tag, "pop"); }); await rest(500, tok);
        button("눈으로 맞히기 →", "primary", look);
      });
    }
  }

  /* 2부: 눈으로 맞히기. 상자 수만 센 답을 고르면 뚜껑이 열려 한 상자마다 10개가 보인다 */
  function look() {
    const q = R().look, sub = q.op === "-", tok = enter(1, "look"), m = sub ? model(0, q.a - 10, true, q.b) : model(q.a, q.b), n = (sub ? q.a - q.b : q.a + q.b), ans = n * 10;
    const dg = makeRow("dough", "ten", m, 1, expr(q.op, q.a, q.b, 10)), b = makeBoard([dg]); let shown = false, busy = false; const btns = [], wrong = [];
    say(sub ? "다섯 상자를 빼면 과자는 몇 개?" : "눈으로만! 과자는 모두 몇 개?", sub ? "look2" : "look"); b.pose("think");
    async function demo(talk) {
      dg.shut(); if (talk) { say(sub ? "큰 상자를 풀어서 빼 보자!" : "빈칸부터 같이 채워 보자!", sub ? "take" : "fill"); await after(500, tok); }
      await b.auto(tok, dg); shown = true; if (!sub) dg.setTag("100 + " + (n * 10 - 100)); await after(350, tok);
    }
    q.opts.forEach(function (v) {
      const x = button(v + "개", "", async function () {
        if (busy) return; busy = true;
        if (v !== ans) {
          x.disabled = true; wrong.push(x); btns.forEach(function (y) { y.disabled = true; }); b.pose("point");
          if (v === n) { if (sub && !shown) { await demo(true); await heard(tok); } if (sub || !shown) { say("상자 하나에 과자가 10개씩!", "lid"); await dg.lids(tok); b.pose("wow"); } else { say("상자 하나에 과자가 10개씩!", "lid"); await b.open(tok, [dg]); await dg.lids(tok); } await rest(1200, tok); }
          else if (!shown) { await demo(true); await rest(500, tok); } else { await dg.count(tok, 260); await rest(400, tok); }
          busy = false; say(sub ? "그럼 과자는 몇 개가 남을까?" : "그럼 과자는 모두 몇 개일까?", sub ? "again2" : "again"); b.pose("think"); btns.forEach(function (y) { if (wrong.indexOf(y) < 0) y.disabled = false; }); return;
        }
        actions.textContent = ""; say("맞아! 눈으로도 척척!", "right"); sfx("correct", 0.7); burst(msg, 10); b.pose("cheer"); await after(600, tok);
        dg.shut(); if (!shown || (!sub && !m.box)) await demo(false);
        await dg.count(tok, 200); dg.setTag(ans + "개", true); sfx("sparkle", 0.6); burst(dg.n.tag, 10, [TEN, BONE]); await rest(900, tok);
        button("하나 더 →", "primary", duo);
      });
      btns.push(x);
    });
  }

  /* 3부: 견주기 */
  function side(d, who) {
    if (d.add) return [makeRow(who, "ten", model(d.add[0], d.add[1]), 1, d.name), (d.add[0] + d.add[1]) * 10];
    if (d.big) return [makeRow(who, "ten", model(0, d.big, true), 1, d.name), 100 + d.big * 10];
    return [makeRow(who, d.un ? "ten" : "one", model(d.un || d.ck, 0), 1, d.name), d.un ? d.un * 10 : d.ck];
  }
  function duo() {
    const r = R(), tok = enter(2, "duo"), A = side(r.duo[0], "dough"), B = side(r.duo[1], "ronnie"), two = [A[0], B[0]];
    const root = makeBoard(two); root.cards = true; root.root.classList.add("cards"); root.fit(true);
    const right = A[1] === B[1] ? 1 : (A[1] > B[1] ? 0 : 2); let shown = false, busy = false; const btns = [], wrong = [];
    say("어느 쪽 과자가 더 많을까?", "which"); root.pose("think", "think");
    async function reveal() {
      if (shown) return; shown = true; const lid = r.how === "lid"; say(lid ? "뚜껑을 열어서 비교해 보자!" : "빈칸을 채워서 비교해 보자!", lid ? "clid" : "cfill"); root.pose("point", "sit"); await after(500, tok);
      if (lid) await two[0].lids(tok); else for (const x of two) await root.auto(tok, x);
      await after(300, tok); A[0].setTag(A[1] + "개", true); B[0].setTag(B[1] + "개", true); sfx("pop2", 0.6); await rest(900, tok);
    }
    [r.duo[0].name, "똑같아", r.duo[1].name].forEach(function (label, i) {
      const x = button(label, "", async function () {
        if (busy) return; busy = true;
        if (i !== right) {
          x.disabled = true; wrong.push(x); btns.forEach(function (y) { y.disabled = true; });
          if (shown) { two.forEach(function (q) { again(q.n.tag, "pop"); }); sfx("pop2", 0.5); await rest(500, tok); } else await reveal();
          busy = false; say("어느 쪽 과자가 더 많을까?", "which"); root.pose("think", "think"); btns.forEach(function (y) { if (wrong.indexOf(y) < 0) y.disabled = false; }); return;
        }
        actions.textContent = ""; await reveal(); sfx("correct", 0.7); root.pose("cheer", "cheer"); burst(msg, 10);
        if (right === 1) { say("맞아! 양쪽 과자 수가 똑같아!", "eqs"); two.forEach(function (q) { q.n.panel.classList.add("win"); }); } else { say("맞아! 이쪽 과자가 더 많아!", "more"); two[right ? 1 : 0].n.panel.classList.add("win"); }
        await rest(900, tok); button("다 했다 →", "primary", tell);
      });
      btns.push(x);
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R(), sub = r.op === "-", n = sub ? r.a - r.b : r.a + r.b; enter(3, "tell"); const m = sub ? model(n, 0) : model(0, n - 10, true);
    const b = makeBoard([makeRow("ronnie", "one", m, 0.88, expr(r.op, r.a, r.b, 1) + " = " + n), makeRow("dough", "ten", m, 1, expr(r.op, r.a, r.b, 10) + " = " + n * 10)]);
    b.rows.forEach(function (q) { q.rings.forEach(function (o) { o.n.remove(); }); q.rings = []; }); b.pose("think", "sit"); say("왜 똑같이 움직였을까? 말해 줘!", "tell");
    actions.appendChild(el("p", "why-note w25-note", sub ? "어른에게: “큰 상자를 풀면 열 개가 나오는 건 똑같아!”라고 말하면 성공이에요." : "어른에게: “열 개가 모이면 큰 상자 하나가 되는 건 똑같아!”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
