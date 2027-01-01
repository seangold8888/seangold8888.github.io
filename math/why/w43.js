/* 43주: 그래프. 똑같은 나무 상자 하나 = 간식 하나. 바닥부터 붙여 쌓으면 높이만 봐도 많고 적음이 보인다.
   로니는 큰 상자·용수철 틈·받침으로 기둥을 높여 놓고 우긴다. 아이가 바르게 고치면 기둥이 내려앉으며 진짜 순서가 드러난다.
   고친 뒤의 답은 판마다 다르다: 둘째 판 도우가 많음, 셋째 판 같음, 넷째 판 그래도 로니가 많음.
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. 높이와 자리는 모두 상자 한 칸(u)으로 센다. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w43\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 43, voice: "voice/w43/" });
  const msg = K.msg, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", proud: "art/w20-ronnie-nose.webp", oops: "art/w12-ronnie-oops.webp", peek: "art/w18-ronnie-peek.webp", cheer: "art/w15-ronnie-wow.webp" };
  const SNACK = { bone: ["art/w20-bone.webp", "뼈다귀"], heart: ["art/w20-heart.webp", "하트"], flower: ["art/w24-cookie-flower.webp", "꽃"] }, BITS = [SNACK.bone[0], SNACK.heart[0], SNACK.flower[0]];
  const SHELF = "art/w30-shelf.webp", SPRING = "art/w15-spring.webp", CLOTH = "art/w12-cloth-red.webp";
  // 기둥 하나: 간식 s, 상자 수 n, big = 두 칸짜리 큰 상자, gap = 사이마다 띄운 칸, base = 받침 높이(칸)
  const ROUNDS = [
    { cols: [{ s: "bone", n: 3 }, { s: "heart", n: 5 }, { s: "flower", n: 2 }],
      look: { kind: "most", cols: [{ s: "bone", n: 4 }, { s: "heart", n: 3 }, { s: "flower", n: 6 }], right: 2 },
      duo: { cols: [{ s: "bone", n: 3, big: 1 }, { s: "heart", n: 4 }], right: 1 } },
    { cols: [{ s: "bone", n: 3, big: 1 }, { s: "heart", n: 5 }], fix: "fixbig", why: "whybig",
      look: { kind: "least", cols: [{ s: "bone", n: 6 }, { s: "heart", n: 2 }, { s: "flower", n: 4 }], right: 1 },
      duo: { cols: [{ s: "flower", n: 5, gap: .5 }, { s: "bone", n: 5 }], right: 2 } },
    { cols: [{ s: "flower", n: 4, gap: .6 }, { s: "bone", n: 4 }], fix: "fixgap", why: "whygap",
      look: { kind: "match", table: [2, 5, 4], opts: [[5, 2, 4], [2, 4, 5], [2, 5, 4]], right: 2 },
      duo: { cols: [{ s: "heart", n: 6, base: 1.5 }, { s: "flower", n: 7 }], right: 1 } },
    { cols: [{ s: "heart", n: 4, base: 1.5 }, { s: "flower", n: 3 }], fix: "fixbase", why: "whybase",
      look: { kind: "diff", cols: [{ s: "heart", n: 5 }, { s: "bone", n: 3 }], opts: [3, 2, 5], right: 1 },
      duo: { cols: [{ s: "bone", n: 6 }, { s: "heart", n: 4, gap: 1 }], right: 0 } }
  ];
  const SAY = {
    start: "표를 보고 상자를 하나씩 쌓아 보자!", full: "그 기둥은 이제 다 쌓았어!", top: "높이만 봐도 하트가 가장 많아!", table: "몇 개인지는 표에서 볼 수 있어!",
    claim: "로니 기둥이 더 높으니까 더 많을까?", fixbig: "큰 상자를 눌러서 같은 상자로 바꿔 보자!", fixgap: "꼬불꼬불 용수철을 눌러서 딱 붙여 보자!", fixbase: "받침을 눌러서 밑에서 빼 보자!",
    done: "이제 보니까 도우 간식이 더 많아!", donesame: "이제 보니까 간식 수가 똑같아!", doneron: "바르게 쌓아도 로니 간식이 더 많아!", whybig: "큰 상자라서 높아 보였던 거야!", whygap: "사이를 띄워서 높아 보였던 거야!", whybase: "밑에 받침이 있어서 더 높아 보였던 거야!",
    askmost: "어느 간식이 가장 많을까?", askleast: "어느 간식이 가장 적을까?", askdiff: "하트가 뼈다귀보다 몇 개 더 많을까?", askmatch: "이 표에 딱 맞는 그래프는 어느 걸까?",
    hintmost: "꼭대기가 가장 높은 기둥을 찾아봐!", hintleast: "꼭대기가 가장 낮은 기둥을 찾아봐!", hintdiff: "뼈다귀보다 높은 상자만 세어 봐!", hintmatch: "하나씩 세어서 표하고 맞춰 보자!",
    rightmost: "맞아! 가장 높은 기둥이 가장 많아!", rightleast: "맞아! 가장 낮은 기둥이 가장 적어!", rightdiff: "맞아! 하트가 두 개 더 많아!", rightmatch: "맞아! 표의 수하고 높이가 딱 맞아!",
    which: "어느 쪽에 간식이 더 많을까?", align: "같은 상자로 바닥부터 붙여 보자!", more: "맞아! 바르게 쌓으면 많은 쪽이 더 높아!", same: "맞아! 바르게 쌓으니까 높이가 똑같아!", tell: "왜 그럴까? 말해 줘!"
  };
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), BITS, [SHELF, SPRING, CLOTH, "art/w12-plank.webp", "art/w21-rope-blue.webp", "art/w18-board.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function pos(n, x, y, w, h) { const s = n.style; s.left = px(x); s.top = px(y); if (w != null) s.width = px(w); if (h != null) s.height = px(h); }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; stage.classList.add("w43-stage", "w43-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  let talkEnd = 0;   // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  function say(name) { K.say(SAY[name], name); talkEnd = Date.now() + 7500; }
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
  function pose(d, set, name) { if (d.dataset.pose === name) return; d.dataset.pose = name; d.src = set[name]; d.classList.toggle("cheer", name === "cheer"); }
  function dist(n, e) { const r = n.getBoundingClientRect(); return Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); }

  let last = [0, 0];
  function size() { return (last = [stage.clientWidth, stage.clientHeight]); }
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) { cur.root.classList.add("w43-still"); cur.fit(); void cur.root.offsetWidth; cur.root.classList.remove("w43-still"); } }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);

  function crate(s) { const b = el("div", "w43-box"); b.appendChild(img(SHELF, "w43-shelf", "상자")); b.appendChild(img(SNACK[s][0], "w43-snack", SNACK[s][1])); return b; }
  /* 기둥. root 안에 떠 있고, 바닥(by)과 왼쪽(x)을 받아 스스로 쌓인 모양을 만든다 */
  function tower(root, c, empty) {
    const T = { c: c, boxes: [], gaps: [], base: null, w: c.big ? 2 : 1, wrap: el("div", "w43-tower") }; root.appendChild(T.wrap);
    if (c.base) { T.base = { n: img(CLOTH, "w43-base", "받침"), h: c.base }; T.wrap.appendChild(T.base.n); }
    T.add = function (n) { const b = { n: n || crate(c.s), big: !!c.big }; T.wrap.appendChild(b.n); T.boxes.push(b); return b; };
    if (!empty) for (let i = 0; i < c.n; i++) T.add();
    if (c.gap) for (let i = 1; i < c.n; i++) { const g = { n: img(SPRING, "w43-spring", "용수철"), h: c.gap, i: i }; T.gaps.push(g); T.wrap.appendChild(g.n); }
    T.high = function () { return (T.base ? T.base.h : 0) + T.gaps.reduce(function (s, g) { return s + g.h; }, 0) + T.boxes.reduce(function (s, b) { return s + (b.big ? 2 : 1); }, 0); };
    T.place = function (u, x, by) {
      if (u != null) T.at = [u, x, by]; else { u = T.at[0]; x = T.at[1]; by = T.at[2]; } const cx = x + T.w * u / 2; let y = by; T.cx = cx;
      if (T.base) { y -= T.base.h * u; pos(T.base.n, cx - u * .72, y, u * 1.44, T.base.h * u); }
      T.boxes.forEach(function (b, i) { const g = T.gaps.find(function (q) { return q.i === i; }); if (g) { y -= g.h * u; pos(g.n, cx - u * .32, y, u * .64, g.h * u); } const s = (b.big ? 2 : 1) * u; y -= s; pos(b.n, cx - s / 2, y, s, s); });
      T.wrap.style.setProperty("--u", px(u)); return y;
    };
    T.left = function () { return T.base ? [T.base] : T.gaps.concat(T.boxes.filter(function (b) { return b.big; })); };   // 아직 안 고친 것
    // 하나를 바르게 고친다. 위에 있던 것은 모두 내려앉는다
    T.fix = function (t) {
      if (t === T.base) { T.base = null; t.n.classList.add("w43-out", "l"); sfx("whoosh", 0.7); }
      else if (T.gaps.indexOf(t) >= 0) { T.gaps.splice(T.gaps.indexOf(t), 1); t.n.classList.add("w43-out", "r"); sfx("trampoline", 0.7); }
      else { const old = el("div", "w43-box w43-old"); old.appendChild(img(SHELF, "w43-shelf", "")); old.style.cssText = t.n.style.cssText; T.wrap.appendChild(old); void old.offsetWidth; old.classList.add("w43-out", "l"); t.big = false; again(t.n, "w43-swap"); sfx("pop2", 0.8); t = { n: old }; }
      setTimeout(function () { t.n.remove(); }, calm ? 0 : 620); T.place(); setTimeout(function () { sfx("m_wood", 0.6); T.beat("w43-land"); }, calm ? 0 : 400);
    };
    T.beat = function (cls) { T.boxes.forEach(function (b) { again(b.n, cls || "w43-beat"); }); };
    return T;
  }
  function table(vals, hide) {
    const n = el("div", "w43-table" + (hide ? " ask" : "")); n.setAttribute("aria-label", "표"); n.cells = vals.map(function (v) { const c = el("span", "w43-cell"); c.appendChild(img(SNACK[v[0]][0], "", SNACK[v[0]][1])); c.num = el("b", "", hide ? "?" : String(v[1])); c.appendChild(c.num); n.appendChild(c); return c; });
    n.show = function () { n.classList.remove("ask"); vals.forEach(function (v, i) { n.cells[i].num.textContent = v[1]; }); };
    n.size = function (x, y, w, h) { pos(n, x, y, w, h); const f = Math.min(h * .4, w * .82 / vals.length * .42); n.style.setProperty("--f", px(f)); }; return n;
  }

  /* 부엌 식탁 위의 한 장면. o = {cols, kind: cols|own|look|duo|match, table, stock, empty, ron: 로니가 올라설 기둥(-1 이면 옆), title} */
  function site(o) {
    const root = el("div", "w43-room"), plank = el("i", "w43-plank"), rib = el("i", "w43-rib off"), dough = img(DOUGH.sit, "why-dog w43-dough", "도우"), ron = img(RON.sit, "why-dog small w43-ron", "로니"), P = { root: root, dough: dough, ron: ron, ronAt: o.ron == null ? -1 : o.ron, on: null };
    dough.dataset.pose = ron.dataset.pose = "sit"; root.appendChild(plank); root.appendChild(dough);
    P.T = (o.cols || []).map(function (c) { return tower(root, c, o.empty); }); P.max = Math.max.apply(null, (o.cols || []).map(function (c, i) { return o.empty ? c.n : P.T[i].high(); }));
    P.tags = (o.tags || []).map(function (t) { const n = el("b", "w43-tag", t); root.appendChild(n); return n; });
    P.tiles = o.stock ? o.cols.map(function (c) { const n = crate(c.s); n.classList.add("w43-tile"); root.appendChild(n); return n; }) : [];
    if (o.table) root.appendChild(o.table); root.appendChild(rib); root.appendChild(ron); if (o.title) root.appendChild(o.title); stage.appendChild(root);
    P.dog = function (n) { pose(dough, DOUGH, n); }; P.pup = function (n) { pose(ron, RON, n); };
    root.addEventListener("pointerdown", function (e) { if (P.on && e.isPrimary !== false) P.on(e); });
    P.poke = function (e) { const b = Array.from(root.querySelectorAll(".w43-box")).find(function (n) { return dist(n, e) < 2; }); if (b) again(b, "w43-no"); else again(root, "w43-nudge"); sfx("poke", 0.4); };
    let g = null, ribAt = null;
    P.fit = function () {
      const z = size(), W = z[0], H = z[1], short = window.innerHeight < 480, wide = !short && W >= 640 && W > H, own = o.kind === "own", three = o.kind === "cols", n = P.T.length, gapc = own ? (wide ? 1.9 : short ? 1.6 : .5) : o.kind === "duo" ? (wide || short ? 1.5 : 1.2) : (wide ? .6 : short ? .5 : .3);
      const cells = P.T.reduce(function (s, t) { return s + t.w; }, 0) + gapc * (n - 1), up = P.ronAt >= 0 || o.hop, tagH = short ? 25 : 34, ph = short ? 9 : wide ? 18 : 13, cap = 116, tk = o.stock ? 1.2 : 0;
      let D, r, u, x0, by, dx, dy, rx, ry, top = short || up ? 3 : 16, pl = 0, pr = W; root.classList.toggle("short", short);
      if (o.title) { const s = sceneBox.getBoundingClientRect(), q = stage.getBoundingClientRect(), ty = s.top - q.top + (short ? 6 : 12); o.title.style.top = px(ty); o.title.style.left = px(short ? W * .24 : W / 2); if (!short) top = ty + o.title.offsetHeight + 6; }
      if (short) {
        const X = W * .47, foot = Math.max(actions.offsetHeight, 48) + 4; D = Math.min(138, H - 44 - foot); r = D / 1.9; const side = P.ronAt < 0 || o.stock ? r + 8 : 0;
        u = Math.min((H - top - (up && !o.stock ? r + 2 : 0) - ph - (o.stock ? 6 : tagH)) / (P.max + tk), (W - X - side - 8) / cells); if (o.stock) u = Math.min(u, (H - top - r - 2 - ph - 6) / P.max);   // 다 쌓으면 상자 줄이 사라지고 그만큼 내려앉아 로니가 올라설 자리가 난다
         x0 = X + (W - X - side - cells * u) / 2; by = H - ph - (o.stock ? (P.sunk ? 0 : tk * u) + 6 : tagH);
        dx = 6; dy = H - foot - D; rx = W - r - 2; ry = by - r; pl = X - 14; if (o.table) { const tw = Math.min(190, X - D - 30); o.table.size(D + 12, dy + D * .3, tw, tw / 2.7); }
      } else if (wide) {
        D = Math.min(H * .46, W * .25, own ? 260 : 290); r = D / 1.9; u = Math.min((H - top - (up ? r + 2 : 0) - ph - (o.stock ? 8 : tagH)) / (P.max + tk), (W - 2 * (D + 24)) / cells, cap); x0 = (W - cells * u) / 2; by = H - ph - (o.stock ? tk * u + 8 : tagH);
        const x1 = x0 + cells * u, tw = Math.min(340, x0 - 34);
        if (own) { dx = Math.min(W - D, x1 + (W - x1 - D) * .3); rx = x0 - r - 40; if (o.table) { const room = x0 - Math.max(0, (r - P.T[0].w * u) / 2), w = Math.min(340, room - 24); o.table.size((room - w) / 2, by - (by - top) * .62, w, w / 2.7); } }
        else { dx = (x0 - D) * .5; rx = x1 + (W - x1 - r) * .42; if (o.table) { const th = tw / 2.7; o.table.size((x0 - tw) / 2, Math.max(0, (by - D - th) * .45), tw, th); } }
        dy = by - D; ry = by - r;
      } else if (own || three) {
        D = Math.min(W * (own ? .36 : .34), H * .28, 320); r = D / 1.9; const tw = three ? Math.min(W * .84, 460) : 0, th = tw / 3.3, low = o.stock ? 0 : Math.max(tagH, three && P.ronAt < 0 ? r + 6 : 0);
        u = Math.min((H - top - (o.table ? th + 4 : 0) - (up ? r + 2 : 0) - ph - low - (o.stock ? 8 : 0)) / (P.max + tk), (W - D - 22) / cells, cap); if (o.stock && tk * u + 8 < r + 4) u = Math.min(u, (H - top - th - 4 - r - 2 - ph - r - 8) / P.max);
        const all = cells * u + 8 + D, s = Math.max(0, (W - all) / 2), below = o.stock ? Math.max(tk * u + 8, r + 6) : low, spare = Math.max(0, H - top - th - 4 - (up ? r + 2 : 0) - P.max * u - ph - below); by = H - ph - below - spare * .45;
        x0 = own ? s : s + D + 8; dx = own ? s + cells * u + 8 : s; dy = by - D; rx = dx + (D - r) / 2; ry = by + ph + 4;
        if (o.table) { if (three) o.table.size((W - tw) / 2, spare * .2, tw, th); else { const lx = x0 + P.T[0].w * u / 2 + r / 2 + 6, w = Math.min(W - lx, 330), roof = by - P.max * u - Math.max(8, u * .15) - 4, h = Math.min(w / 2.7, roof); o.table.size(lx + (W - lx - w) / 2, (roof - h) * .7, w, h); } }
      } else {
        D = Math.min(W * .42, H * .24); u = Math.min((H - top - ph - tagH - D - 4) / P.max, (W - 24) / cells, cap); D = Math.min(W * .56, H - top - ph - tagH - 8 - P.max * u, 340); r = D / 1.9; x0 = (W - cells * u) / 2; const spare = Math.max(0, H - top - P.max * u - ph - tagH - D - 4); by = top + P.max * u + spare * .5; dx = W * .06; dy = H - D; rx = W * .94 - r; ry = H - r;
      }
      let x = x0; P.T.forEach(function (t, i) { t.place(u, x, by); if (P.tags[i]) pos(P.tags[i], t.cx, by + ph + 3); if (P.tiles[i]) pos(P.tiles[i], t.cx - u / 2, by + ph + (tk - 1) * u * .5 + 3, u, u); x += (t.w + gapc) * u; });
      pos(plank, pl - 14, by, pr - pl + 28, ph); pos(dough, dx, dy, D, D); g = { W: W, H: H, u: u, by: by, r: r, D: D, x0: x0, x1: x0 + cells * u, rx: rx, ry: ry, short: short, wide: wide }; P.g = g; root.style.setProperty("--u", px(u)); root.classList.toggle("flip", !own || short);
      ron.style.width = ron.style.height = px(r); P.seat(); if (ribAt != null) P.ribbon(ribAt); if (P.more) P.more();
    };
    // 로니는 자기 기둥 꼭대기에 서 있다. 기둥이 낮아지면 같이 내려온다
    P.seat = function (i) { if (i != null) P.ronAt = i; const t = P.T[P.ronAt]; if (t) pos(ron, t.cx - g.r / 2, g.by - t.high() * g.u - g.r); else pos(ron, g.rx, g.ry); };
    // 파란 띠: 그 높이(칸)에 맞춰 기둥 꼭대기에 닿는다
    P.ribbon = function (h) { ribAt = h; rib.classList.toggle("off", h == null); if (h == null) return; const t = Math.max(7, g.u * .14); const l = Math.max(0, g.x0 - g.u * .25); pos(rib, l, g.by - h * g.u - t, Math.min(g.W, g.x1 + g.u * .25) - l, t); };
    P.drop = async function (h, tok, from) { rib.classList.add("w43-still"); P.ribbon(from == null ? P.max + .6 : from); rib.classList.add("off"); void rib.offsetWidth; rib.classList.remove("w43-still"); P.ribbon(h); sfx("whoosh", 0.4); await after(620, tok); sfx("note_bell", 0.6); };
    P.top = function (i) { const b = P.T[i].boxes; return b[b.length - 1].n; };
    if (o.kind !== "match") { cur = P; P.fit(); } return P;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다). 로니가 큰 상자 기둥 위에서 뽐낸다 */
  function intro() {
    enter(-1, "intro"); const title = el("p", "why-title w43-title", "왜 그럴까?"); title.appendChild(el("b", "", "그래프"));
    const P = site({ kind: "own", cols: ROUNDS[1].cols, tags: ["로니", "도우"], ron: 0, title: title }); P.dog("think"); P.pup("proud"); P.on = P.poke;
    button("시작!", "primary", function () { sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 */
  function play() { if (R().fix) mend(); else build(); }
  // 첫 판: 표를 보고 상자를 끌거나 눌러 쌓는다
  function build() {
    const q = R(), tok = enter(0, "play"), tb = table(q.cols.map(function (c) { return [c.s, c.n]; })), P = site({ kind: "cols", cols: q.cols, table: tb, stock: true, empty: true, hop: true }), born = Date.now(); let phase = "go", drag = null, tries = 0;
    say("start"); P.dog("point"); P.pup("sit");
    function put(i, n) {
      const t = P.T[i]; tries++; const b = t.add(n); if (!n) { b.n.style.cssText = P.tiles[i].style.cssText; void b.n.offsetWidth; } t.place(); sfx("m_wood", 0.7); setTimeout(function () { again(b.n, "w43-land"); }, calm ? 0 : 380);
      if (t.boxes.length === t.c.n) { tb.cells[i].classList.add("ok"); P.tiles[i].classList.add("spent"); sfx("pop", 0.6); } if (P.T.every(function (v) { return v.boxes.length === v.c.n; })) win();
    }
    function refuse(i) { again(P.tiles[i], "w43-no"); again(tb.cells[i], "w43-in"); sfx("poke", 0.5); const my = ++tries; heard(tok).then(function () { if (phase === "go" && my === tries) say("full"); }); }
    P.on = function (e) {
      if (phase !== "go" || drag || (!calm && Date.now() - born < 600)) { P.poke(e); return; }
      let i = P.tiles.findIndex(function (n) { return dist(n, e) < 8; }); const col = P.root.getBoundingClientRect(), x = e.clientX - col.left, y = e.clientY - col.top;
      if (i < 0 && y < P.g.by + 20 && y > P.g.by - 5.4 * P.g.u) { i = P.T.findIndex(function (t) { return Math.abs(t.cx - x) < Math.max(P.g.u * .64, 22); }); if (i >= 0) { if (P.T[i].boxes.length >= P.T[i].c.n) refuse(i); else put(i); return; } }
      if (i < 0) { P.poke(e); return; } if (P.T[i].boxes.length >= P.T[i].c.n) { refuse(i); return; }
      e.preventDefault(); const n = crate(P.T[i].c.s); n.style.cssText = P.tiles[i].style.cssText; n.classList.add("dragging"); P.root.appendChild(n); drag = { i: i, n: n, id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; sfx("tick", 0.4); try { P.root.setPointerCapture(e.pointerId); } catch (x) {}
    };
    P.root.addEventListener("pointermove", function (e) { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 8) drag.far = true; if (drag.far) drag.n.style.translate = px(dx) + " " + px(dy); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (k) {
      P.root.addEventListener(k, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; const r = d.n.getBoundingClientRect(), b = P.root.getBoundingClientRect(); d.n.style.translate = ""; pos(d.n, r.left - b.left, r.top - b.top); void d.n.offsetWidth; d.n.classList.remove("dragging");
        const px0 = e.clientX - b.left, py0 = e.clientY - b.top, near = px0 > P.g.x0 - P.g.u && px0 < P.g.x1 + P.g.u && py0 < P.g.by && py0 > P.g.by - (P.max + 1) * P.g.u;
        if (k === "pointerup" && phase === "go" && (!d.far || near)) { put(d.i, d.n); return; }
        d.n.style.cssText = P.tiles[d.i].style.cssText; sfx("whiff", 0.4); setTimeout(function () { d.n.remove(); }, calm ? 0 : 420);   // 기둥 둘레가 아니면 제자리로
      });
    });
    async function win() {
      phase = "done"; await rest(650, tok); P.tiles.forEach(function (n) { n.classList.add("gone"); }); if (P.g.short) { P.root.classList.add("w43-sink"); P.sunk = true; P.fit(); } tb.classList.add("dim"); P.dog("wow"); await after(500, tok);
      // 수를 가리고 높이만: 띠가 내려와 가장 높은 꼭대기에 걸린다
      await P.drop(5, tok); say("top"); P.T[1].beat(); K.burst(P.top(1), 12, BITS); sfx("fanfare", 0.5); P.dog("cheer"); await after(500, tok); P.ron.classList.add("hop"); P.pup("cheer"); P.seat(1); sfx("jump", 0.4); await after(620, tok); P.ron.classList.remove("hop"); sfx("bark_roni", 0.45); await rest(500, tok);
      tb.classList.remove("dim"); say("table"); P.pup("sit"); for (let i = 0; i < 3; i++) { again(tb.cells[i], "w43-in"); P.T[i].beat(); sfx("note_marimba", 0.6); await after(520, tok); } await rest(300, tok); button("눈으로 맞히기 →", "primary", look);
    }
  }
  // 둘째 판부터: 로니의 높은 기둥을 바르게 고친다
  function mend() {
    const q = R(), tok = enter(0, "play"), tb = table(q.cols.map(function (c) { return [c.s, c.n]; }), true), hi = Math.sign(q.cols[1].n - q.cols[0].n); stage.classList.add("w43-own"); const P = site({ kind: "own", cols: q.cols, table: tb, tags: ["로니", "도우"], ron: 0 }), t = P.T[0], born = Date.now(); let phase = "go";
    P.ribbon(t.high()); say("claim"); P.dog("think"); P.pup("proud"); sfx("bark_roni", 0.3);
    rest(300, tok).then(function () { if (phase !== "go") return; P.dog("point"); say(q.fix); t.wrap.classList.add("live"); });
    P.on = function (e) {
      if (phase !== "go" || (!calm && Date.now() - born < 600)) { P.poke(e); return; }
      let best = null, bd = 15; t.left().forEach(function (v) { const d = dist(v.n, e); if (d < bd) { bd = d; best = v; } }); if (!best) { P.poke(e); return; }
      t.fix(best); P.seat(); P.pup("oops"); if (!t.left().length) win();
    };
    async function win() {
      phase = "done"; t.wrap.classList.remove("live"); await rest(700, tok); P.dog("wow"); await after(450, tok);
      P.ribbon(Math.max(P.T[0].high(), P.T[1].high())); sfx("whoosh", 0.4); await after(560, tok); sfx("fanfare", 0.5); if (hi <= 0) P.T[0].beat(); if (hi >= 0) P.T[1].beat(); K.burst(P.top(hi < 0 ? 0 : 1), 12, BITS); P.dog("cheer"); if (hi <= 0) P.pup("cheer"); say(hi > 0 ? "done" : hi ? "doneron" : "donesame"); await rest(700, tok);
      tb.show(); if (hi > 0) P.pup("peek"); say(q.why); [0, 1].forEach(function (i) { again(tb.cells[i], "w43-in"); }); sfx("sparkle", 0.5); t.beat(); await rest(900, tok); button("눈으로 맞히기 →", "primary", look);
    }
  }

  /* 2: 눈으로 맞히기 */
  function look() { if (R().look.kind === "match") return match(); const q = R().look, k = q.kind, tok = enter(1, "look"), P = site({ kind: "look", cols: q.cols, tags: q.cols.map(function (c) { return SNACK[c.s][1]; }) }), hs = q.cols.map(function (c) { return c.n; }), mark = k === "most" ? Math.max.apply(null, hs) : Math.min.apply(null, hs); let busy = false; const btns = [];
    say("ask" + k); P.dog("think"); P.on = P.poke;
    async function extra() { for (const b of P.T[0].boxes.slice(3)) { again(b.n, "w43-beat"); sfx("note_marimba", 0.7); await after(620, tok); } }
    (q.opts || q.cols).forEach(function (v, i) {
      const b = button(q.opts ? v + "개" : SNACK[v.s][1], "w43-pick", async function () {
        if (busy) return; busy = true;
        if (i !== q.right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w43-dim"); }); P.dog("point"); await heard(tok); say("hint" + k); await P.drop(mark, tok, k === "most" ? null : 0); if (k === "diff") { await extra(); await extra(); } else for (const t of P.T) { again(t.boxes[t.boxes.length - 1].n, "w43-beat"); sfx("note_marimba", 0.6); await after(420, tok); }
          await rest(700, tok); P.ribbon(null); busy = false; say("ask" + k); P.dog("think"); btns.forEach(function (x) { x.classList.remove("w43-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); P.dog("wow"); await heard(tok); await P.drop(mark, tok, k === "most" ? null : 0); say("right" + k); if (k === "diff") await extra(); else P.T[i].beat();
        P.dog("cheer"); P.pup("cheer"); K.burst(P.top(k === "diff" ? 0 : i), 10, BITS); sfx("sparkle", 0.6); await rest(900, tok); button("하나 더 →", "primary", duo);
      });
      if (!q.opts) b.insertBefore(img(SNACK[v.s][0], "", ""), b.firstChild); btns.push(b);
    });
  }
  // 표와 똑같은 그래프 고르기: 그래프 카드 셋이 곧 단추다
  function match() {
    const q = R().look, kinds = ["bone", "heart", "flower"], tok = enter(1, "look"), tb = table(q.table.map(function (n, i) { return [kinds[i], n]; })), P = site({ kind: "match", table: tb }); let busy = false; P.root.classList.add("w43-match");
    const cards = q.opts.map(function (hs, j) {
      const c = button("", "w43-card", function () { pick(j); }); c.setAttribute("aria-label", (j + 1) + "번 그래프"); P.root.appendChild(c); c.plank = el("i", "w43-plank"); c.appendChild(c.plank); c.T = hs.map(function (n, i) { return tower(c, { s: kinds[i], n: n }); }); c.chip = el("b", "w43-chip off"); c.appendChild(c.chip); return c;
    });
    P.fit = function () {
      const z = size(), W = z[0], H = z[1], short = window.innerHeight < 480, wide = !short && W >= 640 && W > H; let two = false, D, r, cw, ch, x0, y0, tw, th, gap = W < 330 ? 6 : 10, dx, dy, rx, ry, tx, ty = 2; P.root.classList.toggle("short", short); P.root.classList.add("flip");
      function u() { return Math.min((cw - 14) / 3.3, (ch - 44) / 5.1); }
      if (short) { const X = W * .4; const foot = 58; D = Math.min(145, H - 46 - foot); r = D / 1.9; tw = 210; th = 66; cw = (W - X - gap * 2) / 3; ch = Math.min(H - th - 12, cw * 1.6); x0 = X; tx = X + (W - X - tw) / 2; y0 = th + 8; dx = 4; dy = H - D - foot; rx = D + 14; ry = H - r - foot; }
      else if (wide) { D = Math.min(H * .42, W * .21, 240); r = D / 1.9; tw = Math.min(W * .4, 420); th = tw / 3.1; cw = Math.min((W - D - r - 50 - gap * 2) / 3, 240); ch = Math.min(H - th - 16, cw * 1.68); x0 = D + 20 + (W - D - r - 40 - cw * 3 - gap * 2) / 2; tx = x0 + (cw * 3 + gap * 2 - tw) / 2; y0 = th + 12 + (H - th - 16 - ch) / 2; dx = 0; dy = y0 + ch - D; rx = W - r; ry = y0 + ch - r; }
      else if (W < 640) { two = true; tw = W * .76; th = tw / 3.3; ty = 0; tx = (W - tw) / 2; y0 = th + 6; ch = (H - y0 - gap - 6) / 2; const q = Math.min((ch - 44) / 5.1, ((W - gap) / 2 - 14) / 3.3); cw = q * 3.3 + 14; ch = q * 5.1 + 44; x0 = (W - cw * 2 - gap) / 2; const left = x0 + cw + 6; D = Math.min((W - left) / 1.55, ch); r = D / 1.9; dx = left; dy = y0 + ch * 2 + gap - D; rx = W - r; ry = y0 + ch * 2 + gap - r; }   // 휴대폰: 카드 둘 + 하나, 남은 자리에 강아지
      else { tw = Math.min(W * .84, 460); th = tw / 3.3; cw = (W - gap * 2) / 3; ch = cw * 1.5 + 32; D = Math.min(W * .58, H - th - ch - 26, 360); r = D / 1.9; const sp = Math.max(0, H - th - ch - D - 24) / 3; ty = sp; tx = (W - tw) / 2; x0 = 0; y0 = th + 10 + sp * 2; dx = W * .05; dy = H - D; rx = W * .95 - r; ry = H - r; }
      tb.size(tx, ty, tw, th); const v = u(), by = ch - 18; cards.forEach(function (c, i) { pos(c, x0 + (two ? i % 2 : i) * (cw + gap), y0 + (two && i > 1 ? ch + gap : 0), cw, ch); pos(c.plank, 5, by, cw - 10, 8); let x = (cw - v * 3.3) / 2; c.T.forEach(function (t) { t.place(v, x, by); x += v * 1.15; }); }); pos(P.dough, dx, dy, D, D); pos(P.ron, rx, ry, r, r);
    };
    cur = P; P.fit(); say("askmatch"); P.dog("think"); P.on = function (e) { if (!e.target.closest(".w43-card")) P.poke(e); };
    async function pick(j) {
      if (busy) return; busy = true; const c = cards[j];
      if (j !== q.right) {
        c.disabled = true; cards.forEach(function (x) { if (x !== c) x.classList.add("w43-dim"); }); P.dog("point"); await heard(tok); say("hintmatch");
        // 표와 다른 기둥을 하나씩 세어 보인다
        const i = q.opts[j].findIndex(function (n, k) { return n !== q.table[k]; }), t = c.T[i]; tb.cells[i].classList.add("ok"); again(tb.cells[i], "w43-in"); await after(500, tok);
        for (let k = 0; k < t.boxes.length; k++) { const b = t.boxes[k].n; c.chip.classList.remove("off"); c.chip.textContent = k + 1; pos(c.chip, t.cx, parseFloat(t.boxes[t.boxes.length - 1].n.style.top) - 3); again(b, "w43-beat"); sfx("note_marimba", 0.7); await after(520, tok); }
        again(tb.cells[i], "w43-in"); await rest(1100, tok); c.chip.classList.add("off"); tb.cells[i].classList.remove("ok"); cards.forEach(function (x) { x.classList.remove("w43-dim"); }); busy = false; say("askmatch"); P.dog("think"); return;
      }
      sfx("correct", 0.7); P.dog("wow"); cards.forEach(function (x) { x.classList.add(x === c ? "win" : "w43-dim"); }); await heard(tok); say("rightmatch"); for (let i = 0; i < 3; i++) { again(tb.cells[i], "w43-in"); c.T[i].beat(); sfx("note_marimba", 0.6); await after(420, tok); }
      P.dog("cheer"); P.pup("cheer"); K.burst(c, 10, BITS); sfx("sparkle", 0.6); await rest(700, tok); button("하나 더 →", "primary", duo);
    }
  }

  /* 3: 견주기 — 어느 쪽에 간식이 더 많을까? 바르게 쌓은 뒤 높이를 본다 */
  function duo() {
    const d = R().duo, tok = enter(2, "duo"), P = site({ kind: "duo", cols: d.cols, tags: ["왼쪽", "오른쪽"] }); let busy = false; const btns = [];
    say("which"); P.dog("think"); P.pup("proud"); P.on = P.poke;
    async function level() { for (const t of P.T) while (t.left().length) { t.fix(t.left()[0]); await after(480, tok); } await after(250, tok); await P.drop(Math.max(P.T[0].high(), P.T[1].high()), tok); }
    ["왼쪽", "오른쪽", "같아"].forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) return; busy = true;
        if (i !== d.right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w43-dim"); }); P.dog("point"); await heard(tok); say("align"); await after(500, tok); P.ribbon(null); P.pup("oops"); await level(); await rest(900, tok);
          busy = false; say("which"); P.dog("think"); btns.forEach(function (x) { x.classList.remove("w43-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); P.dog("wow"); await heard(tok); await level();
        P.T.forEach(function (t, j) { P.tags[j].textContent = (j ? "오른쪽 " : "왼쪽 ") + t.c.n + "개"; again(P.tags[j], "w43-in"); if (d.right === 2 || d.right === j) { t.wrap.classList.add("win"); t.beat(); } }); say(d.right === 2 ? "same" : "more"); P.dog("cheer"); P.pup("cheer"); sfx("sparkle", 0.7); K.burst(P.top(d.right === 1 ? 1 : 0), 10, BITS);
        await rest(1200, tok); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 기둥을 누르면 통통 튄다 */
  function tell() {
    const q = R(), own = !!q.fix; enter(3, "say"); const cols = q.cols.map(function (c) { return { s: c.s, n: c.n }; });
    const P = site({ kind: own ? "own" : "cols", cols: cols, table: table(cols.map(function (c) { return [c.s, c.n]; })), tags: own ? ["로니", "도우"] : cols.map(function (c) { return SNACK[c.s][1]; }), ron: own ? 0 : 1 });
    P.ribbon(P.max); say("tell"); P.dog("think"); P.pup("sit"); P.on = function (e) { const t = P.T.find(function (v) { return v.boxes.some(function (b) { return dist(b.n, e) < 6; }); }); if (t) { t.beat(); sfx("note_marimba", 0.6); } else P.poke(e); };
    actions.appendChild(el("p", "why-note w43-note", "어른에게: “같은 상자를 바닥부터 붙여 쌓아야 높이로 견줄 수 있어!”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const a = el("a", "why-btn w43-map", "지도로"); a.href = "./"; actions.appendChild(a); K.finish(); P.fit();
  }

  intro();
})();
