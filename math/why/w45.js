/* 45주: 모양 규칙 찾기. 무늬는 되풀이되는 한 도막을 밧줄로 묶으면 고리가 도장처럼 줄 끝까지 이어지고, 천으로 가려진 자리도 도막에서 같은 자리를 보면 안다.
   쌓기는 앞 모양을 그대로 옮겨 온 다음 늘어난 상자만 붙인다: 매번 똑같이 늘어난다. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w45\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 45, voice: "voice/w45/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp", both: "art/w22-dough-both.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", count: "art/w23-ronnie-count.webp?v=2", nose: "art/w20-ronnie-nose.webp", peek: "art/w18-ronnie-peek.webp", cheer: "art/w15-ronnie-wow.webp" };
  // 줄에 놓는 물건
  const THING = { S: ["art/shell-pink.webp", "분홍 조개"], U: ["art/shell-blue.webp", "파란 조개"], A: ["art/w02-acorn.webp", "도토리"], F: ["art/w24-cookie-flower.webp", "꽃 과자"], H: ["art/w20-heart.webp", "하트 과자"], B: ["art/w20-bone.webp", "뼈다귀 과자"] };
  const CLOTH = "art/w06-cloth.webp", DRAPE = "art/w12-cloth-red.webp", PLANK = "art/w12-plank.webp", BOX = "art/w30-shelf.webp", CART = "art/w12-cart.webp", PAW = "art/w02-paw.webp";
  /* 쌓기: m 번째 모양의 상자 자리 [x, y]. 앞 모양의 자리를 모두 품는다 */
  function cols(first, tall) { return function (m) { const o = []; for (let y = 0; y < first; y++) o.push([0, y]); for (let x = 1; x < m; x++) for (let y = 0; y < tall; y++) o.push([x, y]); return o; }; }
  function pile(n0, wide) { return function (m) { const o = []; for (let i = 0; i < n0 + m - 1; i++) o.push([i % wide, Math.floor(i / wide)]); return o; }; }
  function arms(dirs) { return function (m) { const o = [[0, 0]]; dirs.forEach(function (d) { for (let i = 1; i < m; i++) o.push([d[0] * i, d[1] * i]); }); return o; }; }
  const UP = [0, 1], RIGHT = [1, 0], LEFT = [-1, 0], EL = arms([UP, RIGHT]), TEE = arms([LEFT, UP, RIGHT]);
  function twos(m) { const o = []; for (let y = 0; y < m; y++) o.push([0, y], [1, y]); return o; }
  // 가로로 눕힌 휴대폰의 견주기: 같은 수를 두 층으로 낮게 쌓는다(2 6 10 14, 5 6 7 8)
  function lay(n) { const o = []; for (let i = 0; i < n; i++) o.push([i >> 1, i % 2]); return o; }
  function blocks(m) { return lay(m * 4 - 2); }
  function lying(m) { return lay(m + 4); }
  // 한 판. 무늬: unit = 되풀이되는 한 도막, n = 줄에 놓인 수, hide = 가려진 자리(0부터). 쌓기: shape(m), dirs = 상자가 늘어나는 쪽
  const TELL1 = "똑같은 도막이 되풀이되니까 가려져도 알 수 있어!", TELL2 = "매번 똑같이 늘어나니까 다음도 알 수 있어!";
  const ROUNDS = [
    { unit: "SSA", n: 12, hide: 7, opts: "ASU", start: ["조개랑 도토리가 줄을 섰어!", "t1"], tell: TELL1,
      look: { unit: "BHH", n: 6, hide: 5, opts: "FHB" },
      duo: { q: ["두 천 밑에는 같은 것이 숨었을까?", "w1"], rows: [["BH", 7, 6], ["BHH", 7, 6]], btns: ["달라", "같아"], right: 1, ok: ["맞아! 둘 다 뼈다귀 과자야!", "d1"] } },
    { unit: "FHFU", n: 12, hide: 11, opts: "HUF", start: ["이번에는 새로운 줄이 왔어!", "t2"], tell: TELL1,
      look: { unit: "FBBH", n: 8, hide: 6, opts: "HFB" },
      duo: { q: ["한 도막이 더 긴 쪽은 어디일까?", "w2"], rows: [["SA", 6, -1], ["SAA", 6, -1]], btns: ["위쪽", "아래쪽", "같아"], right: 1, ok: ["맞아! 도토리가 하나 더 들어 있어!", "d2"] } },
    { shape: EL, dirs: [UP, RIGHT], start: ["상자로 모양을 쌓고 있어!", "t3"], got: ["매번 두 개씩 늘어났어!", "r3"], tell: TELL2,
      look: { shape: twos, opts: [7, 10, 8], ok: ["맞아! 두 개씩 늘어나니까 여덟 개야!", "k3"] },
      duo: { q: ["한 번에 더 많이 늘어나는 쪽은 어디일까?", "w3"], towers: [cols(2, 3), pile(4, 2)], m: 3, btns: ["위쪽", "아래쪽", "같아"], right: 0, ok: ["맞아! 한 개씩보다 세 개씩이 더 많아!", "d3"] } },
    { shape: TEE, dirs: [LEFT, UP, RIGHT], start: ["이번에는 세 쪽으로 쌓고 있어!", "t4"], got: ["매번 세 개씩 늘어났어!", "r4"], tell: TELL2,
      look: { shape: cols(1, 4), opts: [13, 10, 12], ok: ["맞아! 네 개씩 늘어나니까 열세 개야!", "k4"] },
      duo: { q: ["넷째 모양에 상자가 더 많은 쪽은 어디일까?", "w4"], towers: [cols(2, 4), pile(5, 2)], low: [blocks, lying], m: 4, btns: ["위쪽", "아래쪽", "같아"], right: 0, ok: ["맞아! 네 개씩 늘어나서 더 많아졌어!", "d4"] } }
  ];
  const NTH = ["첫째", "둘째", "셋째", "넷째"];
  let round = 0, scene = 0, cur = null, turn = 0;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function put(n, x, y, w, h) { const s = n.style; s.left = px(x); s.top = px(y); s.width = px(w); s.height = px(h == null ? w : h); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m, plain) { scene++; cur = clean = null; turn++; K.clear(step); msg.textContent = ""; eq.className = "why-eq w45-eq"; stage.classList.add("w45-stage", "w45-" + m); if (plain) stage.classList.add("w45-noeq"); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  let talkEnd = 0;   // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  function say(p) { K.say(p[0], p[1]); talkEnd = Date.now() + 7500; }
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
  function hold(ms, tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, calm ? ms / 2 : ms); }); }
  // 틀린 뒤에는 바로 다시 고를 수 있게 열어 두고, 말이 끝나면 같은 물음을 다시 한다(그새 또 골랐으면 하지 않는다)
  let clean = null;   // 보여 주던 것을 치우는 일. 같은 물음을 다시 할 때나 아이가 다시 손댈 때 한다
  function tidy() { const f = clean; clean = null; if (f) f(); }
  // 틀린 뒤: 글은 바로 바꾸고 목소리는 앞 말이 끝난 뒤에. 누른 지 2초쯤이면 다시 고를 수 있다
  async function redo(tok, hint, show, open, undo, ask) {
    const my = ++turn, t0 = Date.now(); msg.textContent = hint[0];
    const told = heard(tok).then(function () { if (my !== turn) return; say(hint); return heard(tok); });
    await show(); await hold(Math.max(350, 1900 - (Date.now() - t0)), tok); clean = undo; open();
    told.then(function () { return hold(200, tok); }).then(function () { return heard(tok); }).then(function () { if (my === turn) { tidy(); ask(); } });
  }
  const TIE = ["똑같이 되풀이되는 한 도막을 묶어 봐!", "tie"], ADD = ["상자를 붙여서 넷째 모양을 만들어 봐!", "add"], ASK = ["천 밑에는 무엇이 숨었을까?", "ask"], SEAT = ["도막에서 같은 자리를 찾아봐!", "seat"], GREW = ["매번 몇 개씩 늘었는지 봐!", "many"], SAME = ["맞아! 도막에서 같은 자리야!", "k1"];

  // 내용물은 떠 있어서(absolute) 무대 크기를 바꾸지 않는다. 몇 px 차이로는 다시 맞추지 않는다
  let last = [0, 0];
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  // 화면 나누기: flat = 가로로 눕힌 휴대폰(글은 왼쪽 위, 단추는 오른쪽 아래), wide = 가로가 더 긴 화면
  function area() {
    const W = stage.clientWidth, H = stage.clientHeight; last = [W, H];
    const flat = window.innerHeight <= 480 && window.innerWidth >= 640; return { W: W, H: H, flat: flat, wide: !flat && W >= 640 && W > H * 1.1 };
  }

  /* 물건이 늘어선 선반. c = 한 칸. 고리(loop)는 물건 몇 개를 한 도막으로 묶는다 */
  function makeRow(root, list, hide) {
    const n = list.length, items = [], planks = [], loops = [], P = { n: n, c: 0, per: n, items: items, k: 0 };
    list.split("").forEach(function (t, i) { const b = el("div", "w45-item" + (t === "B" ? " bone" : "")), p = img(THING[t][0], "", i === hide ? "가려진 것" : THING[t][1]); b.appendChild(p); if (i === hide) { b.classList.add("hid"); b.cloth = img(CLOTH, "w45-cloth", "천"); b.appendChild(b.cloth); } root.appendChild(b); items.push(b); });
    P.rows = function (per) { return Math.ceil(n / per); };
    P.span = function (per, stag) { return per + (stag ? .8 : 0) + .24; };
    const RH = 1.34, SH = 1.2;   // 줄 사이, 마지막 줄 높이(칸 단위)
    P.tall = function (per) { return (P.rows(per) - 1) * RH + SH; };
    P.at = function (i) { const r = Math.floor(i / P.per); return { x: P.x + (i % P.per) * P.c + (P.stag && r % 2 ? .8 * P.c : 0), y: P.y + r * RH * P.c, r: r }; };
    P.layout = function (x, y, c, per, stag) {
      P.c = c; P.per = per; P.stag = stag; P.x = x + .12 * c; P.y = y + .07 * c; root.style.setProperty("--c", px(c));
      items.forEach(function (b, i) { const p = P.at(i); put(b, p.x, p.y, c); });
      const rows = P.rows(per); while (planks.length < rows) { const k = img(PLANK, "w45-plank"); planks.push(k); root.insertBefore(k, root.firstChild); } while (planks.length > rows) planks.pop().remove();
      planks.forEach(function (k, r) { const p = P.at(r * per), m = Math.min(per, n - r * per); put(k, p.x - .1 * c, p.y + .97 * c, (m + .2) * c, .16 * c); });
      loops.forEach(P.draw);
    };
    // 고리 하나: a 번부터 k 개. 줄이 바뀌면 두 토막으로, 줄 끝에서 도막이 모자라면 오른쪽이 열린 고리로 그린다
    P.draw = function (g) {
      let i = g.a, end = Math.min(g.a + g.k, n), s = 0;
      while (i < end) { const p = P.at(i), stop = Math.min(end, (p.r + 1) * P.per), open = stop === n && g.a + g.k > n; if (!g.el[s]) { g.el[s] = el("div", "w45-loop"); root.appendChild(g.el[s]); } g.el[s].classList.toggle("open", open); put(g.el[s], p.x + 1, p.y - .07 * P.c, (stop - i + (g.more || 0) + (open ? .12 : 0)) * P.c - 2, 1.09 * P.c); i = stop; s++; }
      g.el.splice(s).forEach(function (x) { x.remove(); });
    };
    P.loop = function (a, k, cls) { const g = { a: a, k: k, el: [] }; loops.push(g); P.draw(g); g.el.forEach(function (x) { x.classList.add(cls || "w45-stamp"); }); return g; };
    P.unloop = function (keep) { loops.splice(keep || 0).forEach(function (g) { g.el.forEach(function (x) { x.remove(); }); }); };
    P.loops = loops;
    P.light = function (i, on) { items[i].classList.toggle("lit", on !== false); if (on !== false) again(items[i], "w45-bump"); };
    P.dark = function () { items.forEach(function (b) { b.classList.remove("lit", "odd"); }); };
    P.lift = function () { const b = items[hide]; if (!b.cloth) return; b.cloth.classList.add("up"); b.classList.remove("hid"); again(b.firstChild, "w45-bump"); };
    P.drop = function () { const b = items[hide]; if (!b.cloth) return; b.cloth.classList.remove("up"); b.classList.add("hid"); };
    P.hit = function (e) { for (let i = 0; i < n; i++) if (inside(items[i], e, 2)) return i; return -1; };
    P.nudge = function (i) { again(i >= 0 ? items[i] : items[0], "w45-nudge"); sfx("poke", 0.35); };
    // 고리가 도장처럼 줄 끝까지 이어진다. 가려진 자리가 있으면 도막마다 같은 자리에 차례로 불이 켜진다
    P.stamp = async function (k, tok, from, quick) { for (let a = from; a < n; a += k) { P.loop(a, k); sfx("stamp", 0.7); await after(quick ? 210 : 380, tok); } };
    P.seats = async function (k, tok, step) { for (let i = hide % k; i <= hide; i += k) { P.light(i); sfx("note_marimba", 0.55); await after(step || 330, tok); } };
    return P;
  }
  // 한 줄에 몇 개씩 놓을지: 도막이 줄 끝에서 끊기지 않는 수 가운데 고른다
  function pickPer(P, k, w, h, tall) {   // tall = 세로로 긴 휴대폰: 네 개씩 엇갈리게 놓아 물건을 키운다
    const n = P.n, best = { c: 0 }; [n, k === 3 ? 6 : 8].filter(function (p, i, a) { return p <= n && a.indexOf(p) === i && p % k === 0 || p === n; }).forEach(function (p) { const c = Math.min(w / P.span(p), h / P.tall(p), 132); if (best.c < 80 && c > best.c + 2) { best.c = c; best.per = p; } });
    if (k === 4 && (best.c < 40 || tall)) { const c = Math.min(w / P.span(4, true), h / P.tall(4), 100); if (c > best.c) return { c: c, per: 4, stag: true }; } return best;
  }

  /* 묶은 도막을 옮겨 놓는 쟁반. 둘째 줄에는 다음 도막을 나란히 놓아 견준다 */
  function makeTray(root) {
    const T = { el: el("div", "w45-tray") }, L = [el("div", "w45-line"), el("div", "w45-line")]; root.appendChild(T.el); T.el.appendChild(L[0]);
    function fill(l, list, odd) { l.textContent = ""; list.forEach(function (p, i) { const s = el("div", "w45-small" + (odd ? odd[i] ? " odd" : " same" : "")); if (p) s.appendChild(img(p, "")); l.appendChild(s); }); }
    T.show = function (a) { L[1].remove(); fill(L[0], a); };
    T.both = function (a, b, odd) { fill(L[0], a, odd); fill(L[1], b, odd); T.el.appendChild(L[1]); };
    T.size = function (cx, cy, u) { T.el.style.setProperty("--u", px(u)); T.el.style.left = px(cx); T.el.style.top = px(cy); };
    return T;
  }

  function dogs(root) {
    const d = img(DOUGH.sit, "why-dog w45-dough", "도우"), r = img(RON.sit, "why-dog small w45-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r);
    function pose(n, set, name) { if (n.dataset.pose === name) return; n.dataset.pose = name; n.src = set[name]; n.classList.toggle("cheer", name === "cheer"); }
    return { dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, d: d, r: r,
      // 두 마리가 나란히(가운데 맞춤)
      pair: function (x, w, y, D, wide) { const q = D * .5, s = Math.min(w, wide || D * 2.4), x0 = x + (w - s) / 2; put(d, x0, y - D, D); put(r, x0 + s - q, y - q, q); } };
  }

  /* 무늬 화면: 선반 + 강아지(+ 도막 쟁반) */
  function makeRoom(p, tray) {
    const root = el("div", "w45-room"), k = p.unit.length; let list = ""; for (let i = 0; i < p.n; i++) list += p.unit[i % k];
    const P = makeRow(root, list, p.hide), T = tray ? makeTray(root) : null, D = dogs(root), O = { root: root, P: P, T: T, D: D, top: 0 }; stage.appendChild(root);
    O.fit = function () {
      const z = area(), W = z.W, top = O.top, H = z.H; let q;
      if (z.flat) {
        const dh = Math.min(H - 118, 180), x = 270, w = W - x, h = H - 60, tu = tray ? 1.55 : 0; D.pair(0, 262, H, dh, dh * 1.5);
        q = pickPer(P, k, w, h / (1 + tu / P.tall(6) * (tray ? 1 : 0))); const u = tray ? Math.min(46, (h - P.tall(q.per) * q.c - 22) / 2) : 0, all = P.tall(q.per) * q.c;
        P.layout(x + (w - P.span(q.per, q.stag) * q.c) / 2, tray ? 0 : (h - all) / 2, q.c, q.per, q.stag); if (tray) T.size(x + w / 2, all + (h - all) / 2, u);
      } else if (z.wide) {
        q = pickPer(P, k, W, H * .42); const all = P.tall(q.per) * q.c, e = W * (tray ? .02 : .06), d = Math.min(H - top - all - 20, tray ? 330 : 380); put(D.d, e, H - d, d); put(D.r, W - e - d * .5, H - d * .5, d * .5);
        P.layout((W - P.span(q.per, q.stag) * q.c) / 2, top + (H - top - all - d) * .4, q.c, q.per, q.stag); if (tray) { const bw = W - e * 2 - d * 1.5 - 20; T.size(e + d + 10 + bw / 2, H - d * .5, Math.min((bw - 40) / 5.2, (d - 40) / 2, 96)); }
      } else {
        const dMin = Math.max(H * .2, 88); let u = tray ? clamp(H * .092, 36, Math.min(90, (W - 40) / 5.7)) : 0, th = tray ? u * 2 + 30 : 0;
        q = pickPer(P, k, W, H - top - dMin - th - 12, W < 520); const all = P.tall(q.per) * q.c; let free = H - top - all - th - 12; const d = clamp(Math.min(free, W * (tray ? .5 : .56)), 70, 400); free -= d;
        D.pair(0, W, H, d); P.layout((W - P.span(q.per, q.stag) * q.c) / 2, top + free * .3, q.c, q.per, q.stag); if (tray) T.size(W / 2, top + free * .6 + all + 8 + th / 2, u);
      }
      if (O.more) O.more();
    };
    cur = O; O.fit(); return O;
  }

  /* 쌓은 모양들. fn(m) = m 번째 모양. work = 넷째 자리에 아이가 쌓는다(양쪽으로 두 개씩 더 놓을 자리를 비워 둔다) */
  function makeTowers(root, fn, N, work, field) {
    const S = [], T = { S: S, u: 0 }, G = field ? .35 : work ? .4 : .6, WD = function (s) { return Math.max(s.m === 4 && T.cover ? T.cover[0] : 0, s.w, field ? 1 : work ? 1.1 : 1.3); }, UPH = function (s) { return s.m === 4 && work ? 4 : s.h; };   // UPH = 딱지가 앉을 높이
    for (let m = 1; m <= N; m++) {
      const c = fn(m), s = { m: m, cells: c, boxes: [], plank: img(PLANK, "w45-plank"), name: el("b", "w45-nth", NTH[m - 1]), tag: el("b", "w45-tag off", "") }, big = m === 4 && work ? c.concat(work.map(function (d) { return [d[0] * 4, d[1] * 4]; })) : c, X = big.map(function (p) { return p[0]; }), Y = big.map(function (p) { return p[1]; });
      s.x0 = Math.min.apply(null, X); s.w = Math.max.apply(null, X) - s.x0 + 1; s.h = Math.max.apply(null, Y) + 1; [s.plank, s.name, s.tag].forEach(function (n) { root.appendChild(n); }); S.push(s);
    }
    function spot(s, p) { return [s.x + (p[0] - s.x0) * T.u, s.y - (p[1] + 1) * T.u]; }
    T.spot = spot;
    T.box = function (s, p, cls) { const b = img(BOX, "w45-box " + (cls || ""), "상자"); b.p = p; root.insertBefore(b, s.name); s.boxes.push(b); const q = spot(s, p); put(b, q[0], q[1], T.u); return b; };
    T.build = function (m) { const s = S[m - 1]; fn(m).forEach(function (p) { T.box(s, p); }); };
    T.wipe = function (keep) { S[3].boxes.splice(keep || 0).forEach(function (b) { b.remove(); }); };
    // m 번째에서 앞 모양에 없던 상자
    T.fresh = function (m) { const old = m > 1 ? fn(m - 1).map(String) : []; return S[m - 1].boxes.filter(function (b) { return old.indexOf(String(b.p)) < 0; }); };
    T.show = function (m, tag) { const f = T.fresh(m); f.forEach(function (b) { b.classList.add("lit"); again(b, "w45-bump"); }); if (tag !== false) { const t = S[m - 1].tag; t.textContent = tag || "+" + f.length; t.classList.remove("off"); T.tag(S[m - 1]); again(t, "w45-in"); } sfx("note_bell", 0.55); };
    // 딱지는 늘어난 상자 가운데 가장 높은 것 바로 위에(모두 몇 개인지 알리는 딱지는 모양 가운데)
    T.tag = function (s) {
      const t = s.tag, f = T.fresh(s.m), all = t.textContent.charAt(0) !== "+", use = all ? s.boxes : f; if (!use.length) return;
      const top = Math.max.apply(null, use.map(function (b) { return b.p[1]; })), X = use.filter(function (b) { return all || b.p[1] === top; }).map(function (b) { return b.p[0]; }), mid = (Math.min.apply(null, X) + Math.max.apply(null, X) + 1) / 2, half = t.offsetWidth / 2 / T.u;
      const h = s.boxes.reduce(function (a, b) { return b.p[0] + 1 > mid - half + .1 && b.p[0] < mid + half - .1 ? Math.max(a, b.p[1] + 1) : a; }, 0); t.style.left = px(s.x + (mid - s.x0) * T.u); t.style.top = px(s.y - h * T.u - 3);
    };
    T.dark = function () { S.forEach(function (s) { s.boxes.forEach(function (b) { b.classList.remove("lit"); }); s.tag.classList.add("off"); }); };
    // 셋째 모양이 넷째 자리로 그대로 옮겨 온다
    T.copy = function () { const a = S[2], b = S[3]; a.cells.forEach(function (p) { const x = T.box(b, p, "fly"), f = spot(a, p), t = spot(b, p); x.style.translate = px(f[0] - t[0]) + " " + px(f[1] - t[1]); void x.offsetWidth; x.style.translate = "0 0"; setTimeout(function () { x.classList.remove("fly"); }, calm ? 0 : 560); }); sfx("whoosh", 0.4); };
    T.grow = async function (tok, quick) { const have = S[3].boxes.map(function (b) { return String(b.p); }); for (const p of S[3].cells) if (have.indexOf(String(p)) < 0) { again(T.box(S[3], p, "lit"), "w45-land"); sfx("pop", 0.6); await after(quick ? 90 : 170, tok); } };
    if (N === 4 && !work) { T.drape = img(DRAPE, "w45-drape", "천"); root.appendChild(T.drape); }
    T.layout = function (x, y, w, h, most, mid) {
      const lab = function (u) { return u * .16 + (field ? 0 : Math.max(20, u * .62)); }, cap = function (u) { return Math.max(field && h < 150 ? 24 : 26, u * .7); }; let top = null;
      // 한 줄의 높이: 상자와 그 위 딱지. 넷째에서 더 붙일 자리는 딱지가 앉을 자리와 겹쳐 쓴다
      const rise = function (r, u) { return Math.max.apply(null, r.map(function (i) { return Math.max(S[i].h * u + 3, UPH(S[i]) * u + cap(u)); })); };
      const sum = function (A, u) { return A.reduce(function (a, r) { return a + rise(r, u) + lab(u); }, 0); }, wide = function (r) { return r.reduce(function (a, i) { return a + WD(S[i]); }, 0) + (r.length - 1) * G; };
      (N === 4 && !field ? [[[0, 1, 2, 3]], [[0, 1, 2], [3]]] : [[S.map(function (s, i) { return i; })]]).forEach(function (A) {
        let u = Math.min(w / (Math.max.apply(null, A.map(wide)) + .25), most || 80); while (u > 8 && sum(A, u) > h) u -= .5; if (!top || u > top.u + 1) top = { u: u, A: A };
      });
      const u = T.u = top.u; root.style.setProperty("--b", px(u)); let yy = 0; const all = sum(top.A, u); yy = y + (h - all) * (mid == null ? .5 : mid);
      top.A.forEach(function (r, j) {
        let xx = x + (w - wide(r) * u) / 2; const base = yy + rise(r, u);
        r.forEach(function (i) { const s = S[i], sw = WD(s); s.x = xx + (sw - s.w) * u / 2; s.y = base; put(s.plank, xx - .12 * u, base - 1, (sw + .24) * u, .17 * u); s.name.style.left = px(xx + sw * u / 2); s.name.style.top = px(base + .2 * u); s.boxes.forEach(function (b) { const q = spot(s, b.p); put(b, q[0], q[1], u); }); T.tag(s); if (i === 3 && T.drape) { const cw = T.cover ? T.cover[0] : s.w, ch = T.cover ? T.cover[1] : s.h; put(T.drape, s.x + (s.w - cw) * u / 2 - .15 * u, base - (ch + .15) * u, (cw + .3) * u, (ch + .2) * u); }; xx += (sw + G) * u; });
        yy = base + lab(u);
      });
      T.bottom = yy;
    };
    return T;
  }
  function chip(list) { eq.textContent = ""; const c = el("span", "w45-chip"); list.forEach(function (v, i) { if (i) c.appendChild(el("i", "", " · ")); c.appendChild(el("b", v === "?" ? "ask" : i === 3 ? "hot" : "", String(v))); }); eq.appendChild(c); }
  function nums(fn, end) { return [1, 2, 3].map(function (m) { return fn(m).length; }).concat(end); }

  /* 쌓기 화면: 모양 넷 + 강아지(+ 상자 수레) */
  function makeYard(fn, work) {
    const root = el("div", "w45-room"), T = makeTowers(root, fn, 4, work), D = dogs(root), O = { root: root, T: T, D: D, top: 0 }; stage.appendChild(root);
    if (work) { O.cart = el("div", "w45-cart"); O.cart.appendChild(img(CART, "", "수레")); for (let i = 0; i < 5; i++) O.cart.appendChild(img(BOX, "b" + i, "상자")); root.appendChild(O.cart); }
    [1, 2, 3].forEach(T.build);
    O.fit = function () {
      const z = area(), W = z.W, H = z.H, top = O.top;
      function cart(cx, w) { if (O.cart) { O.cart.style.setProperty("--w", px(w)); put(O.cart, cx - w / 2, H - w * .72 - 2, w, w * .72); } }
      // 상자가 주인공: 만지기에서는 강아지 자리를 줄여 상자를 키운다
      if (z.flat) { const dh = Math.min(H - 118, work ? 150 : 180), x = work ? 230 : 270, h = H - 58, cw = 78; D.pair(0, x - 6, H, dh, dh * 1.5); T.layout(x, 0, W - x, h, 60); cart(W - cw / 2, cw); }
      else if (z.wide && work && work.indexOf(LEFT) >= 0) { const d = clamp(H * .42, 120, 260), up = Math.min(70, H * .14); put(D.d, W * .06, H - d, d); put(D.r, W * .94 - d * .5, H - d * .5, d * .5); cart(W / 2, Math.min(d * 1.05, 250)); T.layout(0, top - up, W, H - d - top + up - 4, 84); }   // 옆으로 긴 모양: 높은 넷째만 식 옆으로 올라간다
      else if (z.wide && work) { const d = clamp(H * .58, 120, 300), low = clamp(H * .25, 88, 132), q = Math.min(d * .5, low - 6), x = d * .96, cw = Math.min((W - x) * .3, (low - 6) / .72); put(D.d, 4, H - d, d); put(D.r, W - q - 24, H - q, q); cart(x + (W - x) * .42, cw); T.layout(x, top, W - x, H - low - top, 84); }
      else if (z.wide) { const d = clamp(H * .37, 120, 260); put(D.d, W * .08, H - d, d); put(D.r, W * .92 - d * .5, H - d * .5, d * .5); T.layout(W * .08 + d * .86, top, W * .84 - d * 1.36 - 20, H - top - 4, 92, .6); }
      else { const d = clamp(H * .23, 88, Math.min(W * .42, 300)); D.pair(0, W, H, d); cart(work ? (W - Math.min(W, d * 2.4)) / 2 + d + (Math.min(W, d * 2.4) - d * 1.5) / 2 : 0, Math.min(W - d * 1.5, d * .92) - 8); if (work) { const s = Math.min(W, d * 1.5 + 240); D.pair(0, W, H, d, s); cart((W - s) / 2 + d + (s - d * 1.5) / 2, Math.min(s - d * 1.5 - 10, d * 1.1)); } T.layout(0, top, W, H - d - top - 6, 78); }
      if (O.more) O.more();
    };
    cur = O; O.fit(); return O;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro", true); const title = el("p", "why-title w45-title", "왜 그럴까?"); title.appendChild(el("b", "", "모양 규칙 찾기")); sceneBox.appendChild(title);
    const r = R(), O = makeRoom(r, false); O.D.dough("point"); O.top = Math.max(0, title.getBoundingClientRect().bottom - stage.getBoundingClientRect().top + 8); if (window.innerHeight <= 480) O.top = 0; O.fit();
    O.root.addEventListener("pointerdown", function (e) { const i = O.P.hit(e); if (i >= 0) O.P.nudge(i); });
    button("시작!", "primary", function () { title.remove(); sfx("bark_dough", 0.6); play(); });
  }
  function play() { if (R().unit) playRow(); else playYard(); }
  function thing(b, t) { b.classList.add("w45-pick"); b.setAttribute("aria-label", THING[t][1]); b.appendChild(img(THING[t][0], "", "")); return b; }

  /* 1-가: 만지기(무늬) — 고리 끝을 끌거나 물건을 눌러 한 도막을 묶는다 */
  function playRow() {
    const r = R(), k = r.unit.length, tok = enter(0, "play", true), O = makeRoom(r, true), P = O.P, T = O.T, D = O.D, btns = []; let size = 1, phase = "wait", drag = null, tie = null;
    const G = P.loop(0, 1, "mine"), paw = img(PAW, "w45-paw", "고리 끝"); O.root.appendChild(paw);
    const most = function () { return Math.min(P.per, 5); };
    function pics(a, n) { const o = []; for (let i = a; i < a + n; i++) o.push(i >= P.n ? null : i === r.hide ? CLOTH : THING[r.unit[i % k]][0]); return o; }
    O.more = function () { if (size > most()) set(most()); const q = Math.max(P.c * .56, 32); put(paw, P.x + (size + (G.more || 0)) * P.c - q * .5, P.y + P.c * .72, q); };
    function set(n, more) { n = clamp(n, 1, most()); const changed = n !== size; size = G.k = n; G.more = more || 0; P.draw(G); O.more(); if (changed) { T.show(pics(0, n)); sfx("rope", 0.35); } }
    O.more(); T.show(pics(0, 1)); D.dough("point"); say(r.start);
    rest(700, tok).then(function () { phase = "go"; O.root.classList.add("w45-live"); D.dough("sit"); D.ron("count"); say(TIE); tie = button("묶기!", "primary", commit); });
    async function commit() {
      if (phase !== "go") { sfx("poke", 0.3); return; } phase = "busy"; turn++; tidy(); drag = null; set(size); O.root.classList.remove("w45-live"); tie.disabled = true; tie.classList.add("w45-dim");
      const s = size;
      if (s !== k) {
        // 다음 고리를 대어 보다가 처음 어긋나는 도막에서 멈추고, 두 도막을 나란히 보여 준다
        let bad = 0, odd = null; for (let a = s; a < P.n && !odd; a += s) { const o = []; for (let i = 0; i < s; i++) o.push(a + i < P.n && a + i !== r.hide && r.unit[(a + i) % k] !== r.unit[i % k]); if (o.some(Boolean)) { odd = o; bad = a; } }
        D.ron("nose");
        redo(tok, ["어? 다음 도막은 처음이랑 달라.", "diff"], async function () {
          for (let a = s; a <= bad; a += s) { P.loop(a, s); sfx("stamp", 0.6); await after(230, tok); }
          T.both(pics(0, s), pics(bad, s), odd); odd.forEach(function (o, i) { if (o) { P.items[i].classList.add("odd"); P.items[bad + i].classList.add("odd"); } }); sfx("m_wood", 0.5); D.dough("think");
        }, function () { phase = "go"; O.root.classList.add("w45-live"); tie.disabled = false; tie.classList.remove("w45-dim"); D.dough("sit"); D.ron("count"); },
        function () { P.dark(); P.unloop(1); T.show(pics(0, size)); }, function () { say(TIE); }); return;
      }
      // 깨닫는 순간: 고리가 탕, 탕, 탕 줄 끝까지 이어진다
      actions.textContent = ""; msg.textContent = ""; phase = "ask"; paw.remove(); D.dough("wow"); await after(420, tok); await P.stamp(k, tok, k); sfx("unlock", 0.7); again(T.el, "w45-nudge2"); D.ron("cheer"); await heard(tok); say(["딱 맞아! 줄 끝까지 쭉 이어져!", "fit"]); await rest(700, tok);
      await P.seats(k, tok, 420); await after(500, tok); P.dark(); ask();
      r.opts.split("").forEach(function (t) { const b = thing(button("", "", function () { pick(t, b); }), t); btns.push(b); });
    }
    function ask() { D.dough("think"); D.ron("peek"); say(ASK); again(P.items[r.hide], "w45-nudge2"); }
    let busy = false;
    async function pick(t, b) {
      if (busy) { sfx("poke", 0.3); return; } busy = true; turn++; tidy();
      if (t !== r.unit[r.hide % k]) {
        b.disabled = true; btns.forEach(function (x) { x.classList.add("w45-dim"); }); sfx("m_wood", 0.5); D.dough("point"); D.ron("nose"); redo(tok, SEAT, function () { return P.seats(k, tok, 300); }, function () { busy = false; btns.forEach(function (x) { x.classList.remove("w45-dim"); }); }, P.dark, ask); return;
      }
      actions.textContent = ""; phase = "done"; sfx("correct", 0.7); D.dough("wow"); D.ron("nose"); await P.seats(k, tok, 300); await after(400, tok); await heard(tok);
      P.lift(); sfx("sparkle", 0.7); sfx("fanfare", 0.45); burst(P.items[r.hide], 12, [THING[t][0]]); D.dough("cheer"); D.ron("cheer"); say(["똑같은 도막이 되풀이되니까 알\u00a0수\u00a0있어!", "got"]); await rest(1200, tok); D.dough("both"); button("눈으로 맞히기 →", "primary", look);
    }
    // 고리 끝을 끌거나, 묶고 싶은 데까지 물건을 누른다
    function reach(e) { return (e.clientX - O.root.getBoundingClientRect().left - P.x + drag.off) / P.c; }
    O.root.addEventListener("pointerdown", function (e) {
      if (e.isPrimary === false) return; const i = P.hit(e), h = phase === "go" && inside(paw, e, 8); if (i < 0 && !h) return;
      if (phase !== "go" || (!h && i >= P.per)) { P.nudge(i); return; }
      e.preventDefault(); tidy(); drag = { id: e.pointerId, off: 0, held: h, x: e.clientX }; if (h) drag.off = size * P.c - (e.clientX - O.root.getBoundingClientRect().left - P.x); else set(i + 1); try { O.root.setPointerCapture(e.pointerId); } catch (x) {}
    });
    O.root.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id || phase !== "go" || Math.abs(e.clientX - drag.x) < 4) return; const v = clamp(drag.held ? reach(e) : Math.ceil(reach(e)), .7, most() + .15), n = clamp(Math.round(v), 1, most()); set(n, drag.held ? v - n : 0);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ty) { O.root.addEventListener(ty, function (e) { if (!drag || e.pointerId !== drag.id) return; drag = null; if (phase === "go") set(size); }); });
  }

  /* 1-나: 만지기(쌓기) — 셋째 모양을 넷째 자리로 옮겨 온 다음, 늘어난 상자만 붙인다 */
  function playYard() {
    const r = R(), tok = enter(0, "play"), O = makeYard(r.shape, r.dirs), T = O.T, D = O.D, base = T.S[2].cells.length, n = r.dirs.length, ghosts = [], got = r.dirs.map(function () { return 0; }), order = []; let phase = "wait", drag = null, bs = [];
    chip(nums(r.shape, "?")); D.dough("point"); say(r.start);
    rest(500, tok).then(function () { phase = "copy"; T.S[2].boxes.forEach(function (b) { b.classList.add("w45-ask"); }); D.dough("sit"); D.ron("count"); say(["셋째 모양을 콕 눌러 봐!", "copy"]); });
    const next = function (i) { const d = r.dirs[i], m = 3 + got[i]; return [d[0] * m, d[1] * m]; };
    O.more = function () { ghosts.forEach(function (g, i) { const q = T.spot(T.S[3], next(i)); put(g, q[0], q[1], T.u); g.classList.toggle("off", phase !== "add" || got[i] >= 2); }); };
    async function copy() {
      phase = "busy"; T.S[2].boxes.forEach(function (b) { b.classList.remove("w45-ask"); }); T.copy(); await after(650, tok); T.S[3].boxes.forEach(function (b) { again(b, "w45-land"); }); sfx("block", 0.6);
      r.dirs.forEach(function () { const g = el("div", "w45-ghost off"); g.appendChild(img(BOX, "", "놓을 자리")); ghosts.push(g); O.root.appendChild(g); }); phase = "add"; O.root.classList.add("w45-live"); O.more(); D.dough("point");
      bs = [button("하나 빼기", "", back), button("다 됐어!", "primary", commit)]; await heard(tok); if (phase === "add") say(ADD);
    }
    function add(i, e) {
      if (phase !== "add") return; tidy(); if (i < 0 || got[i] >= 2) { again(O.cart, "w45-nudge"); sfx("poke", 0.35); return; }
      const b = T.box(T.S[3], next(i), "mine"), a = (O.cart.lastChild).getBoundingClientRect(), t = b.getBoundingClientRect(), fx = e ? e.clientX : a.left + a.width / 2, fy = e ? e.clientY : a.top + a.height / 2; got[i]++; order.push(i); b.classList.add("fly"); b.style.translate = px(fx - t.left - t.width / 2) + " " + px(fy - t.top - t.height / 2); void b.offsetWidth; b.style.translate = "0 0"; setTimeout(function () { b.classList.remove("fly"); again(b, "w45-land"); }, calm ? 0 : 560); sfx("block", 0.7); O.more();
    }
    function back() { if (phase !== "add" || !order.length) { sfx("poke", 0.3); return; } got[order.pop()]--; T.wipe(base + order.length); sfx("tick", 0.5); O.more(); }
    // 누른 곳에서 가장 가까운 빈자리
    function near(e) { let b = -1, d = 1e9; ghosts.forEach(function (g, i) { if (got[i] >= 2) return; const q = g.getBoundingClientRect(), t = Math.hypot(q.left + q.width / 2 - e.clientX, q.top + q.height / 2 - e.clientY); if (t < d) { d = t; b = i; } }); return d < Math.max(70, T.u * 2.4) ? b : -1; }
    async function commit() {
      if (phase !== "add") { sfx("poke", 0.3); return; } phase = "busy"; turn++; tidy(); O.root.classList.remove("w45-live"); O.more(); bs.forEach(function (b) { b.disabled = true; b.classList.add("w45-dim"); });
      if (!got.every(function (g) { return g === 1; })) {
        const where = order.length === n; D.dough("think"); D.ron("nose"); sfx("m_wood", 0.5);
        redo(tok, where ? ["어디에 붙었는지 다시 봐!", "where"] : GREW, async function () { T.show(2); await after(450, tok); T.show(3); }, function () {
          T.wipe(base); order.length = 0; got.fill(0); phase = "add"; O.root.classList.add("w45-live"); O.more(); bs.forEach(function (b) { b.disabled = false; b.classList.remove("w45-dim"); }); D.dough("point"); D.ron("count");
        }, T.dark, function () { say(ADD); }); return;
      }
      // 깨닫는 순간: 둘째, 셋째, 넷째에서 늘어난 상자만 차례로 빛난다
      actions.textContent = ""; phase = "done"; sfx("correct", 0.7); D.dough("wow"); D.ron("nose"); await after(500, tok); for (let m = 2; m <= 4; m++) { T.show(m); await after(480, tok); }
      await heard(tok); chip(nums(r.shape, T.S[3].boxes.length)); sfx("sparkle", 0.7); sfx("fanfare", 0.45); burst(T.S[3].boxes[0], 12, [BOX]); D.dough("cheer"); D.ron("cheer"); say(r.got); await rest(1200, tok); D.dough("both"); button("눈으로 맞히기 →", "primary", look);
    }
    function onShape(s, e, pad) { return s.boxes.some(function (b) { return inside(b, e, pad); }); }
    O.root.addEventListener("pointerdown", function (e) {
      if (e.isPrimary === false) return;
      if (phase === "copy") { if (onShape(T.S[2], e, 14)) copy(); else { const s = T.S.find(function (x) { return onShape(x, e, 6); }); if (s) { again(s.boxes[0], "w45-nudge"); sfx("poke", 0.35); } } return; }
      const c = inside(O.cart, e, 6); if (phase !== "add") { if (c) { again(O.cart, "w45-nudge"); sfx("poke", 0.35); } return; }
      if (c) { e.preventDefault(); const g = img(BOX, "w45-box w45-drag", "상자"); put(g, 0, 0, Math.max(T.u, 40)); drag = { id: e.pointerId, g: g, x: e.clientX, y: e.clientY, far: false }; O.root.appendChild(g); move(e); try { O.root.setPointerCapture(e.pointerId); } catch (x) {} return; }
      const i = near(e); if (i >= 0) add(i); else if (T.S.some(function (s) { return onShape(s, e, 4); })) { again(ghosts[0], "w45-nudge"); sfx("poke", 0.35); }
    });
    function move(e) { const b = O.root.getBoundingClientRect(), w = drag.g.offsetWidth / 2; drag.g.style.left = px(e.clientX - b.left - w); drag.g.style.top = px(e.clientY - b.top - w); if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) drag.far = true; }
    O.root.addEventListener("pointermove", function (e) { if (drag && e.pointerId === drag.id) move(e); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ty) { O.root.addEventListener(ty, function (e) {
      if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; g.g.remove(); if (ty !== "pointerup" || phase !== "add") return;
      if (g.far) { const i = near(e); add(i, i >= 0 ? e : null); } else { let i = 0; got.forEach(function (v, j) { if (v < got[i]) i = j; }); add(i); }   // 수레를 톡 누르면 덜 붙은 쪽에 하나
    }); });
  }

  /* 2: 눈으로 맞히기 — 만지지 않고 보고 고른다 */
  function look() {
    const r = R(), q = r.look, row = !!q.unit, tok = enter(1, "look", row), O = row ? makeRoom(q, false) : makeYard(q.shape, null), D = O.D, k = row ? q.unit.length : 0, ans = row ? q.unit[q.hide % k] : q.shape(4).length, btns = []; let busy = false;
    function ask() { D.dough("think"); D.ron("peek"); if (row) say(ASK); else { chip(nums(q.shape, "?")); say(["넷째 모양은 상자가 몇 개일까?", "how"]); } } ask();
    O.root.addEventListener("pointerdown", function (e) { if (row) { const i = O.P.hit(e); if (i >= 0) O.P.nudge(i); } else { const s = O.T.S.find(function (x) { return x.boxes.some(function (b) { return inside(b, e, 4); }); }); if (s) { again(s.boxes[0], "w45-nudge"); sfx("poke", 0.35); } } });
    (row ? q.opts.split("") : q.opts).forEach(function (v) {
      const b = button(row ? "" : String(v), "", async function () {
        if (busy) { sfx("poke", 0.3); return; } busy = true; turn++; tidy();
        if (v !== ans) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w45-dim"); }); sfx("m_wood", 0.5); D.dough("point"); D.ron("nose");
          redo(tok, row ? SEAT : GREW, async function () { if (row) { await O.P.stamp(k, tok, 0, true); await O.P.seats(k, tok, 280); } else { O.T.show(2); await after(450, tok); O.T.show(3); } },
            function () { busy = false; btns.forEach(function (x) { x.classList.remove("w45-dim"); }); }, function () { if (row) { O.P.dark(); O.P.unloop(); } else O.T.dark(); }, ask); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("nose");
        if (row) { await O.P.stamp(k, tok, 0); await O.P.seats(k, tok, 300); await after(300, tok); await heard(tok); O.P.lift(); burst(O.P.items[q.hide], 10, [THING[ans][0]]); say(SAME); }
        else { O.T.show(2); await after(380, tok); O.T.show(3); await after(380, tok); O.T.drape.classList.add("up"); O.T.copy(); await after(700, tok); await O.T.grow(tok); O.T.show(4); await after(300, tok); await heard(tok); chip(nums(q.shape, ans)); burst(O.T.S[3].boxes[0], 10, [BOX]); say(q.ok); }
        sfx("sparkle", 0.7); D.dough("cheer"); D.ron("cheer"); await rest(1000, tok); D.dough("both"); button("하나 더 →", "primary", duo);
      }); if (row) thing(b, v); btns.push(b);
    });
  }

  /* 3: 견주기 — 두 줄(두 쌓기)을 위아래로 나란히 놓는다 */
  function duo() {
    const r = R(), q = r.duo, row = !!q.rows, tok = enter(2, "duo", true), root = el("div", "w45-room"), btns = []; let busy = false;
    const L = (q.rows || (area().flat && q.low) || q.towers).map(function (d) {
      const c = { root: el("div", "w45-card") }; root.appendChild(c.root);
      if (row) { let s = ""; for (let i = 0; i < d[1]; i++) s += d[0][i % d[0].length]; c.k = d[0].length; c.P = makeRow(c.root, s, d[2]); } else { c.T = makeTowers(c.root, d, q.m, null, true); c.step = d(2).length - d(1).length; c.end = d(q.m).length; [1, 2, 3].forEach(c.T.build); } return c;
    });
    if (!row && q.m === 4) { const F = L.map(function (c) { return c.T.S[3]; }), size = [Math.max(F[0].w, F[1].w), Math.max(F[0].h, F[1].h)]; L.forEach(function (c) { c.T.cover = size; }); }   // 천의 크기로 답이 드러나지 않게 두 천을 같은 크기로
    const D = dogs(root); stage.appendChild(root); D.dough("think"); D.ron("peek");
    function fit() {
      const z = area(), W = z.W, H = z.H, gap = 10; let bx = 0, bw = W, bh = H;
      if (z.flat) { const dh = Math.min(H - 118, 180); D.pair(0, 262, H, dh, dh * 1.5); bx = 270; bw = W - 270; bh = H - 58; }
      else if (z.wide) { const d = Math.min(H * .5, 280); put(D.d, 0, H - d, d); put(D.r, W - d * .5 - 4, H - d * .5, d * .5); bx = d * .95; bw = W - bx - d * .5 - 12; }
      else { const d = clamp(H * (W < 340 ? .19 : .22), 84, 300); D.pair(0, W, H, d); bh = H - d - 8; }
      const h = (bh - gap) / 2, pad = z.flat ? 3 : W < 520 ? 6 : 14, side = W < 520 ? 2 : pad;
      if (row) { const n = L[0].P.n, c = Math.min((bw - side * 2) / (n + .26), (h - pad * 2) / 1.22, 124), ch = Math.min(h, 1.22 * c + pad * 2 + 26), cw = Math.min(bw, (n + .26) * c + pad * 2 + 20); let y0 = (bh - ch * 2 - gap) / 2; if (!z.flat && !z.wide) { const d = clamp(H - ch * 2 - gap - 30, 84, Math.min(W * .5, 380)); D.pair(0, W, H, d); y0 = Math.max(0, (H - d - ch * 2 - gap) * .45); } L.forEach(function (k, i) { put(k.root, bx + (bw - cw) / 2, y0 + i * (ch + gap), cw, ch); k.P.layout((cw - (n + .24) * c) / 2, (ch - 1.2 * c) / 2, c, n); }); return; }
      const cw = Math.min(bw, 860), sx = z.flat ? 12 : W < 520 ? 9 : 16; L.forEach(function (k, i) { put(k.root, bx + (bw - cw) / 2, i * (h + gap), cw, h); k.T.layout(sx, Math.max(2, pad - 4), cw - sx * 2, h - pad * 2 + 2, 70); });
      const u = Math.min(L[0].T.u, L[1].T.u); L.forEach(function (k) { k.T.layout(sx, Math.max(2, pad - 4), cw - sx * 2, h - pad * 2 + 2, u); });   // 두 쪽의 상자는 같은 크기
    }
    cur = { fit: fit }; fit(); say(q.q);
    root.addEventListener("pointerdown", function (e) { if (!busy) L.forEach(function (c) { if (inside(c.root, e, 0)) { again(c.root, "w45-nudge"); sfx("poke", 0.35); } }); });
    async function run(quick) {   // quick = 틀린 뒤에 짧게 보여 줄 때
      if (row) { const N = L[0].P.n; await Promise.all(L.map(async function (c) { await c.P.stamp(c.k, tok, 0, true); })); if (L[0].P.items[N - 1].cloth) await Promise.all(L.map(function (c) { return c.P.seats(c.k, tok, quick ? 170 : 230); })); return; }
      for (let m = 2; m <= 3; m++) { L.forEach(function (c) { c.T.show(m); }); await after(quick ? 330 : 480, tok); }
      if (q.m === 4) { L.forEach(function (c) { c.T.drape.classList.add("up"); c.T.copy(); }); await after(quick ? 580 : 700, tok); await Promise.all(L.map(function (c) { return c.T.grow(tok, quick); })); L.forEach(function (c) { c.T.show(4); }); await after(300, tok); }
    }
    function undo() { L.forEach(function (c) { if (row) { c.P.dark(); c.P.unloop(); } else { c.T.dark(); if (q.m === 4) { c.T.wipe(); c.T.drape.classList.remove("up"); } } }); sfx("tick", 0.5); }
    q.btns.forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) { sfx("poke", 0.3); return; } busy = true; turn++; tidy();
        if (i !== q.right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w45-dim"); }); D.dough("point"); D.ron("nose"); sfx("m_wood", 0.5); 
          redo(tok, row ? ["도막을 묶어 볼게, 잘 봐!", "try"] : ["늘어난 상자를 잘 봐!", "see"], function () { return run(true); }, function () { busy = false; btns.forEach(function (x) { x.classList.remove("w45-dim"); }); D.dough("think"); D.ron("peek"); }, undo, function () { say(q.q); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("nose"); await run(); await after(300, tok); await heard(tok);
        L.forEach(function (c, j) { if (row && c.P.items[c.P.n - 1].cloth) { c.P.lift(); c.root.classList.add("win"); } else if (j === q.right) c.root.classList.add("win"); if (row && !c.P.items[c.P.n - 1].cloth) for (let i = 0; i < c.k; i++) c.P.light(i); if (q.m === 4) { c.T.S[3].tag.textContent = c.end + "개"; c.T.tag(c.T.S[3]); again(c.T.S[3].tag, "w45-in"); } });
        D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(L[row && q.btns.length === 2 ? 0 : q.right].root, 10, row ? [THING[q.rows[0][0][0]][0]] : [BOX]); say(q.ok); await rest(1200, tok); D.dough("both"); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 줄이나 상자를 톡 누르면 규칙을 다시 보여 준다 */
  function tell() {
    const r = R(), row = !!r.unit, tok = enter(3, "say", row), O = row ? makeRoom(r, false) : makeYard(r.shape, null), D = O.D; let busy = false;
    if (row) { O.P.lift(); O.P.items[r.hide].cloth.remove(); for (let a = 0; a < r.n; a += r.unit.length) O.P.loop(a, r.unit.length); } else { O.T.drape.remove(); O.T.build(4); chip(nums(r.shape, r.shape(4).length)); }
    async function show() { if (row) { O.P.unloop(); await O.P.stamp(r.unit.length, tok, 0); } else { O.T.dark(); for (let m = 2; m <= 4; m++) { O.T.show(m); await after(450, tok); } } }
    if (!row) for (let m = 2; m <= 4; m++) O.T.show(m);
    D.dough("think"); D.ron("count"); say(["왜 그럴까? 말해 줘!", "tell"]);
    O.root.addEventListener("pointerdown", async function (e) { if (row ? O.P.hit(e) < 0 : !O.T.S.some(function (s) { return s.boxes.some(function (b) { return inside(b, e, 6); }); })) return; if (busy) { sfx("poke", 0.3); return; } busy = true; await show(); busy = false; });
    actions.appendChild(el("p", "why-note w45-note", "어른에게: “" + r.tell + "”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const l = el("a", "why-btn w45-map", "지도로"); l.href = "./"; actions.appendChild(l);
    // 앞 단추를 톡톡 누르던 손에 딸려 나가지 않게: kit 의 새 단추와 같은 0.6초
    const born = Date.now(); let until = born + 600; l.addEventListener("click", function (e) { const now = Date.now(); if (!calm && now < until) { e.preventDefault(); until = Math.min(now + 600, born + 1800); } });
    K.finish(); O.fit();
  }

  intro();
})();
