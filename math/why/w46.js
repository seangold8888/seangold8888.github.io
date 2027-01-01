/* 46주: 2학년 돌아보기 1(수와 계산). 받아올림·받아내림·백·천은 모두 같은 약속 하나다: 열 개가 모이면 상자 하나로 닫고, 모자라면 상자 하나를 열어 열 개로.
   자리마다 열 칸 쟁반이 하나씩 있다. 낱개든 십이든 백이든 닫는 일(shut)과 여는 일(open)은 똑같은 함수, 똑같은 움직임, 똑같은 소리다.
   닫고 나서 한 걸음 물러나면 방금 만든 상자가 또 다른 열 칸 쟁반의 한 칸이다. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w46\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 46, voice: "voice/w46/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp", both: "art/w22-dough-both.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", oops: "art/w12-ronnie-oops.webp", count: "art/w23-ronnie-count.webp?v=2", peek: "art/w18-ronnie-peek.webp", cheer: "art/w15-ronnie-wow.webp" };
  // 자리(0 낱개, 1 십, 2 백, 3 천)마다: 물건 그림, 열린 상자 그림, 쟁반 칸 안의 폭(쟁반 폭에 대한 비율), 견주기에서의 폭·높이, 쟁반 크기
  const UNIT = [
    { name: "낱개", alt: "과자", art: "art/w20-bone.webp", w: .148, dw: .95, dh: .6, s: 1 },
    { name: "십", alt: "십 상자", art: "art/w05-box.webp", open: "art/w09-tenbox-open.webp", w: .134, dw: 1.02, dh: 1.09, s: 1.2 },
    { name: "백", alt: "백 상자", art: "art/num-hundred.webp", open: "art/num-hundred-open.webp", w: .172, dw: 1.62, dh: 1.22, s: 1.4 },
    { name: "천", alt: "천 상자", art: "art/num-thousand.webp", open: "art/num-thousand-open.webp", w: .178, dw: 2.5, dh: 2.57, s: 1.6 }
  ];
  const TRAY = ["art/w25-tray-r.webp", "art/w25-tray-d.webp"], ASP = .42, CX = [.137, .318, .5, .682, .863], CY = [.302, .701], PAW = "art/w02-paw.webp";
  Object.values(DOUGH).concat(Object.values(RON), UNIT.map(function (u) { return u.open || u.art; })).forEach(function (s) { new Image().src = s; });
  // n = 쟁반에 놓인 것 [낱개, 십, 백, 천], plate = 접시에 놓인 것(자리 번호), want = 접시로 꺼낼 것. view = 보이는 쟁반
  const ROUNDS = [
    { op: "add", k: 0, eq: "27 + 16", ans: "43", n: [7, 2], plate: [1, 0, 0, 0, 0, 0, 0], view: [1, 0], start: ["과자 열여섯 개가 더 왔어!", "t1"], got: ["열 개가 모이면 상자 하나가 돼!", "r1"], tell: { n: [10, 3], plate: [0, 0, 0], why: "열 개가 모이면 상자 하나로 묶어!" },
      look: { kind: "box", n: [0, 10], view: [1], opts: ["십 상자", "백 상자", "천 상자"], pics: [1, 2, 3], ok: 1, q: ["십 상자 열 개를 모으면 무엇이 될까?", "q1"], hint: ["열 개가 모이면 더 큰 상자 하나야!", "h1"], good: ["맞아! 더 큰 상자 하나가 됐어!", "k1"] },
      duo: { a: { n: [12, 3], ops: [["shut", 0]] }, b: { n: [1, 4], ops: [] }, right: 0, good: ["맞아! 낱개 열 개도 상자 하나야!", "d1"] } },
    { op: "add", k: 1, eq: "80 + 50", ans: "130", n: [0, 8, 0], plate: [1, 1, 1, 1, 1], view: [2, 1], start: ["이번에는 십 상자가 더 왔어!", "t2"], got: ["상자 열 개도 모이면 큰 상자 하나가 돼!", "r2"], tell: { n: [0, 10, 0], plate: [1, 1, 1], why: "상자도 열 개가 모이면 큰 상자 하나로 묶어!" },
      look: { kind: "sum", n: [5, 4], plate: [0, 0, 0, 0, 0, 0, 0, 0], view: [1, 0], eq: "45 + 8", ans: "53", opts: ["43", "53", "413"], ok: 1, q: ["과자는 모두 몇 개가 될까?", "q2"], hint: ["열 개가 모이면 더 큰 상자 하나야!", "h1"], good: ["맞아! 열 개를 묶고 세 개가 남았어!", "k2"] },
      duo: { a: { n: [0, 0, 0, 1], ops: [] }, b: { n: [0, 10, 9], ops: [["shut", 1], ["shut", 2]] }, right: 2, good: ["맞아! 열 개씩 묶으면 똑같은 천이야!", "d2"] } },
    { op: "sub", eq: "302 − 15", ans: "287", n: [2, 0, 3], want: [1, 0, 0, 0, 0, 0], view: [2, 1, 0], start: ["과자 열다섯 개를 꺼내야 해!", "t3"], got: ["상자 하나를 열어서 열 개로 만들었어!", "r3"], tell: { n: [7, 8, 2], why: "모자라면 상자 하나를 열어서 열 개로 만들어!" },
      look: { kind: "open", n: [2, 5, 3], want: [1, 1, 1, 1, 1, 1, 1], view: [2, 1, 0], eq: "352 − 70", ans: "282", opts: ["천 상자", "십 상자", "백 상자"], pics: [3, 1, 2], ok: 2, q: ["일흔 개를 꺼내려면 무엇을 열까?", "q3"], hint: ["십 상자가 두 개 모자라!", "h3"], good: ["맞아! 백 상자를 열면 십 상자가 열 개야!", "k3"] },
      duo: { a: { n: [9, 9], ops: [] }, b: { n: [0, 0, 1], ops: [["open", 1], ["open", 0]] }, right: 1, good: ["맞아! 구십구는 백보다 하나 모자라!", "d3"] } },
    { op: "add", k: 0, chain: true, eq: "999 + 1", ans: "1000", n: [9, 9, 9], plate: [0], view: [2, 1, 0], start: ["구백구십구 개야! 하나만 더 넣어 봐!", "t4"], got: ["딸깍, 딸깍, 딸깍! 천\u00a0상자 하나가 됐어!", "r4"], tell: { n: [10, 9, 9], plate: null, why: "열 개가 될 때마다 또 묶어서 천이 됐어!" },
      look: { kind: "last", n: [0, 0, 0, 1], want: [1], view: [3, 2], eq: "1000 − 10", ans: "990", opts: ["999", "990", "900"], ok: 1, q: ["과자 열\u00a0개를 꺼내면 몇\u00a0개가 남을까?", "q4"], hint: ["백 상자만 열 개야! 또 열어야 해!", "h4"], good: ["맞아! 두\u00a0번 열어서 열\u00a0개를 꺼냈어!", "k4"] },
      duo: { a: { n: [0, 3, 2], ops: [] }, b: { n: [0, 14, 1], ops: [["shut", 1]] }, right: 1, good: ["맞아! 묶어 보니 십 상자가 하나 더 많아!", "d4"] } }
  ];
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; waiting = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w46-eq"; stage.classList.add("w46-stage", "w46-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  let waiting = null;   // 앞 말이 끝나기를 기다리는 한 줄. 새 줄이 오면 그 줄이 대신한다
  let talkEnd = 0;   // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  function say(p) { waiting = null; K.say(p[0], p[1]); talkEnd = Date.now() + 7500; }
  function talking() { return !!(line && !line.paused && !line.ended && !line.error); }
  // 소리가 끝날 때까지. me = 기다리는 줄(차례를 빼앗기면 바로 끝난다). me 가 없으면 기다리는 줄까지 다 말한 뒤에 풀린다
  function heard(tok, me) {
    return new Promise(function (res) {
      (function look() {
        if (tok !== scene) return;
        if (me && waiting !== me) { res(); return; }
        if (!me && waiting) { setTimeout(look, 60); return; }
        if (talking() && Date.now() < talkEnd + (line.currentTime > 0 ? 8000 : 0)) { setTimeout(look, 60); return; }
        setTimeout(function () { if (tok !== scene) return; if ((!me && waiting) || (talking() && Date.now() < talkEnd + (line.currentTime > 0 ? 8000 : 0))) look(); else res(); }, 200);
      })();
    });
  }
  async function tellLine(p, tok) { const me = waiting = {}; await heard(tok, me); if (waiting === me) say(p); }
  // 보여 준 것을 볼 시간: 움직임 줄임 화면에서도 정말로 기다린다
  function hold(ms, tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, calm ? ms / 2 : ms); }).then(function () { return heard(tok); }); }
  function pause(ms, tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, calm ? ms / 2 : ms); }); }
  function box(n) { return n.getBoundingClientRect(); }
  function inside(n, e, pad) { const r = box(n); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }
  function put(n, x, y, w, h) { const s = n.style; s.left = px(x); s.top = px(y); s.width = px(w); s.height = px(h == null ? w : h); }
  // 앞 자리(from)에서 지금 자리로 날아온다
  function fly(n, from, ms, delay) {
    if (calm) return; const b = box(n), k = from.width / Math.max(1, b.width);
    n.animate([{ transform: "translate(" + (from.left + from.width / 2 - b.left - b.width / 2) + "px," + (from.top + from.height / 2 - b.top - b.height / 2) + "px) scale(" + k + ")" }, { transform: "none" }], { duration: ms, delay: delay || 0, easing: "cubic-bezier(.35,.8,.4,1)", fill: "backwards" });
  }
  // 식 한 줄: v 가 있으면 답까지, big 이면 튀어나온다
  function sum(q, v, big) { eq.textContent = ""; const c = el("span", "w46-chip"); c.appendChild(el("i", "", q + (v == null ? "" : " = "))); if (v != null) c.appendChild(el("b", big ? "hot" : "", v)); eq.appendChild(c); }

  let last = [0, 0];
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  // 화면 나누기: flat = 가로로 눕힌 휴대폰(글은 왼쪽 위, 단추는 오른쪽 아래), wide = 가로가 더 긴 화면
  function area() {
    const W = stage.clientWidth, H = stage.clientHeight; last = [W, H];
    const flat = window.innerHeight <= 480 && window.innerWidth >= 640; return { W: W, H: H, flat: flat, wide: !flat && W >= 640 && W > H * 1.1 };
  }
  function dogs(root) {
    const d = img(DOUGH.sit, "why-dog w46-dough", "도우"), r = img(RON.sit, "why-dog small w46-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r);
    let next = null;   // 달리는 동안 바뀐 자세는 자리에 돌아온 뒤에
    function pose(n, set, name) { if (n === r && next) { next = name; return; } if (n.dataset.pose === name) return; n.dataset.pose = name; n.src = set[name]; n.classList.toggle("cheer", name === "cheer"); }
    // 로니가 달린다. steps = 지금 자리에서 가로로 얼마나 떨어진 곳들(px)을 차례로 지나는지
    async function run(steps) {
      if (calm || next) return; next = r.dataset.pose; r.dataset.pose = "run"; r.src = "art/ronnie-run.webp"; r.classList.remove("cheer"); r.classList.add("run"); r.style.zIndex = 8;
      for (let i = 1; i < steps.length; i++) { const a = steps[i - 1], b = steps[i], f = (b < a ? "-1" : "1") + " 1"; if (!r.isConnected) return; try { await r.animate([{ translate: a + "px 0", scale: f }, { translate: b + "px 0", scale: f }], { duration: Math.max(420, Math.abs(b - a) * 1.7), easing: "ease-in-out", fill: "backwards" }).finished; } catch (e) {} }
      r.style.zIndex = ""; r.classList.remove("run"); const n = next; next = null; pose(r, RON, n);
    }
    return { dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, d: d, r: r,
      // 달려서 들어온다 / 넓은 쪽으로 신나게 다녀온다
      enter: function () { run([stage.clientWidth - r.offsetLeft + 30, 0]); }, lap: function () { const W = stage.clientWidth, x = r.offsetLeft, w = r.offsetWidth, L = d.offsetLeft + d.offsetWidth * .85 - x, Q = W - w - x; run([0, -L > Q ? L : Q, 0]); },
      pair: function (x, w, y, D) { const q = D * .5, s = Math.min(w, D * 2.2), x0 = x + (w - s) / 2; put(d, x0, y - D, D); put(r, x0 + s - q, y - q, q); } };
  }
  function thing(k) { const n = img(UNIT[k].art, "w46-it k" + k, UNIT[k].alt); n.k = k; return n; }

  /* 쟁반들 + 접시 + 강아지: 만지기·눈으로·말하기 화면. o = { n, plate 또는 want, view } */
  function makeRoom(o) {
    const root = el("div", "w46-room"), T = []; stage.appendChild(root);
    const hasPlate = !!(o.plate || o.want), P = { root: el("div", "w46-plate"), slots: [] }, D = dogs(root), O = { root: root, T: T, P: P, D: D, u: 200, view: o.view.slice(), zoom: false };
    if (hasPlate) root.appendChild(P.root);
    for (let k = 0; k < 4; k++) { const t = { k: k, root: el("div", "w46-tray"), items: [], tag: el("p", "w46-tag") }; t.root.appendChild(img(TRAY[k % 2], "w46-pan", "열 칸 쟁반")); t.root.appendChild(t.tag); t.root.appendChild(img(PAW, "w46-paw", "")); T.push(t); root.appendChild(t.root); }
    function seat(it, k, i) { const t = T[k]; t.items[i] = it; it.tray = k; it.spot = i; it.nest = null; const s = it.style; s.left = CX[i % 5] * 100 + "%"; s.top = CY[Math.floor(i / 5)] * 100 + "%"; s.width = UNIT[it.k].w * 100 + "%"; s.height = ""; t.root.appendChild(it); }
    function list(k) { return T[k].items.filter(Boolean); }
    function free(k) { for (let i = 0; i < 10; i++) if (!T[k].items[i]) return i; return -1; }
    function names() { T.forEach(function (t) { const c = String(list(t.k).length); if (t.tag.dataset.n === c) return; const first = t.tag.dataset.n == null; t.tag.dataset.n = c; t.tag.textContent = ""; t.tag.appendChild(el("span", "", UNIT[t.k].name)); const b = el("b", "", c); t.tag.appendChild(b); if (!first) again(b, "w46-bump"); }); }
    O.count = function (k) { return list(k).length; };
    O.load = function (n, plate, want, have) {
      const left = (have || []).slice();
      T.forEach(function (t) { t.items.forEach(function (x) { if (x) x.remove(); }); t.items = []; for (let i = 0; i < (n[t.k] || 0); i++) seat(thing(t.k), t.k, i); }); names();
      P.root.textContent = ""; P.slots = (plate || want || []).map(function (k) { const s = { k: k, it: null, ghost: null }; if (want) { s.ghost = thing(k); s.ghost.classList.add("ghost"); s.ghost.alt = ""; P.root.appendChild(s.ghost); if (left[k]) { left[k]--; s.it = thing(k); s.it.nest = s; P.root.appendChild(s.it); } } else { s.it = thing(k); s.it.nest = s; P.root.appendChild(s.it); } return s; });
      plateFit();
    };
    let pw = 100, ph = 60;
    function plateFit() {
      const n = P.slots.length; if (!n) return; const w = pw * .9, h = ph * .84; let g = 0, c = 1; const cap = Math.max(34, O.u * .36);
      for (let t = 1; t <= n; t++) { const v = Math.min(w / t, h / Math.ceil(n / t), cap); if (v > g + .5) { g = v; c = t; } }
      const rows = Math.ceil(n / c); P.slots.forEach(function (s, i) { const r = Math.floor(i / c), m = r === rows - 1 ? n - c * r : c; s.x = pw / 2 + (i % c - (m - 1) / 2) * g; s.y = ph / 2 + (r - (rows - 1) / 2) * g; s.w = g * (s.k ? .88 : .8); [s.it, s.ghost].forEach(function (x) { if (x) lay(x, s); }); });
    }
    function lay(it, s) { it.style.left = px(s.x); it.style.top = px(s.y); it.style.width = px(s.w); }
    // 쟁반 자리 잡기: rows = 줄마다 놓을 쟁반. side = 이름표가 왼쪽
    function sizes() { return O.end ? { 0: .62, 1: .74, 2: .9, 3: 2.1 } : O.view.length === 3 ? { 0: 1.16, 1: 1.2, 2: 1.3 } : { 0: 1, 1: 1.2, 2: 1.4, 3: 1.6 }; }
    function plan(rows, w, h, side, tg) { const s = sizes(), g = 8; let ws = 0, hs = 0, most = 1; rows.forEach(function (r) { ws = Math.max(ws, r.reduce(function (a, k) { return a + s[k]; }, 0)); hs += Math.max.apply(null, r.map(function (k) { return s[k]; })); most = Math.max(most, r.length); });
      return { rows: rows, u: Math.min((w - g * (most - 1) - (side ? tg + 4 : 0)) / ws, (h - g * (rows.length - 1) - (side ? 0 : tg * rows.length)) / (hs * ASP)), s: s, side: side, tg: tg, g: g }; }
    function apply(p, x, y, w, h, top) {
      const hh = p.rows.reduce(function (a, r) { return a + Math.max.apply(null, r.map(function (k) { return p.s[k]; })) * p.u * ASP + (p.side ? 0 : p.tg); }, 0) + p.g * (p.rows.length - 1); let yy = y + (top ? 0 : Math.max(0, (h - hh) / 2));
      root.classList.toggle("side", p.side); root.style.setProperty("--tg", px(p.tg)); const spots = {};
      p.rows.forEach(function (r) {
        const rh = Math.max.apply(null, r.map(function (k) { return p.s[k]; })) * p.u * ASP, rw = r.reduce(function (a, k) { return a + p.s[k] * p.u; }, 0) + p.g * (r.length - 1) + (p.side ? p.tg + 4 : 0); let xx = x + (w - rw) / 2 + (p.side ? p.tg + 4 : 0); if (p.left) xx = x; yy += p.side ? 0 : p.tg;
        r.forEach(function (k) { const tw = p.s[k] * p.u; spots[k] = [xx, yy + rh - tw * ASP, tw]; xx += tw + p.g; }); yy += rh + p.g;
      });
      const W = stage.clientWidth; O.u = p.u;
      T.forEach(function (t) { const q = spots[t.k], big = t.k > O.view[0], n = t.root; n.classList.toggle("off", !q); if (q) put(n, q[0], q[1], q[2], q[2] * ASP); else if (big) put(n, -W * .5, -W * .5, W * .9, W * .9 * ASP); else put(n, W * .6, y + h, W * .3, W * .3 * ASP); });
      return { h: hh, spots: spots };
    }
    O.fit = function () {
      const z = area(), W = z.W, H = z.H, v = O.view, col = v.map(function (k) { return [k]; }); let px0, py0;
      P.root.classList.toggle("off", !hasPlate || O.zoom || !!O.end);
      if (z.flat) {
        const x = 270, w = W - x, h = H - 58, dh = Math.min(H - 118, 160); D.pair(0, 262, H, dh, dh);
        if (O.end) apply(plan([[3], [2, 1, 0]], w, h, false, 22), x, 0, w, h);
        else if (v.length === 1) { const p = plan([v], w, h, false, 24); apply(p, x, 0, w, h); if (!O.zoom && hasPlate) { const q = plan([v], w, h - 84, false, 24), a = apply(q, x, 0, w, h - 84); py0 = a.h + 6; ph = h - py0; pw = Math.min(w * .7, 340); px0 = x + (w - pw) / 2; } }
        else if (v.length === 2) { const low = hasPlate && !O.end, a = apply(plan([v], w, h - (low ? 84 : 0), false, 24), x, 0, w, h - (low ? 84 : 0), low); py0 = a.h + 6; ph = h - py0; pw = Math.min(w * .7, 340); px0 = x + (w - pw) / 2; }
        else { const rows = v.length === 3 ? [[v[0], v[1]], [v[2]]] : [[v[0], v[1]], [v[2], v[3]]], p = plan(rows, w, h, false, 22); p.left = v.length === 3 && hasPlate; const a = apply(p, x, 0, w, h), q = a.spots[v[2]]; px0 = q[0] + q[2] + 12; py0 = q[1] - 14; pw = Math.min(W - px0, 260); ph = q[2] * ASP + 14; }
      } else if (z.wide) {
        const low = H * .42, top = H - low - 12, p = plan([v], W, top, false, 34);
        if (O.zoom || O.end || !hasPlate) {   // 접시가 없으면 강아지 사이 빈 자리까지 써서 가장 크게
          const d = Math.min(low, 290), x = d * .98, w = W - d * 1.56, opts = O.end ? [[[3], [2, 1, 0]]] : v.length < 2 ? [[v]] : [[v], v.length === 3 ? [[v[0], v[1]], [v[2]]] : v.length === 2 ? [[v[0]], [v[1]]] : [[v[0], v[1]], [v[2], v[3]]]];
          put(D.d, 0, H - d, d); put(D.r, W - d * .5, H - d * .5, d * .5); let b = O.zoom || O.end ? null : p, mid = false; opts.forEach(function (o) { const q = plan(o, w, H - 8, false, 38); if (!b || q.u > b.u) { b = q; mid = true; } }); if (mid) apply(b, x, 0, w, H); else apply(b, 0, 0, W, top); }
        else { const a = apply(p, 0, 0, W, top, true), d = Math.max(low, Math.min(H - a.h - 16, 300)); put(D.d, 0, H - d, d); put(D.r, W - d * .5, H - d * .5, d * .5); py0 = a.h + 14; ph = Math.min(H - py0 - 4, 230); py0 = H - ph - 4 - Math.max(0, (H - 4 - py0 - ph) / 2);
          // 접시는 담을 것만큼만 넓게, 강아지는 그 곁에
          const m = P.slots.length; pw = Math.min(W - d * 1.56, m < 2 ? ph * 1.3 : m < 5 ? ph * 1.9 : 600); const x = Math.max(0, (W - pw - d * 1.6) / 2); put(D.d, x, H - d, d); px0 = x + d + 6; put(D.r, Math.min(W - d * .5, px0 + pw + 10), H - d * .5, d * .5); }
      } else {
        const small = W < 350, d = Math.min(Math.max(H * .23, small ? 84 : 90), 270), h = H - d - 8, tg = W > 520 ? 60 : small ? 36 : 40;
        // 쟁반이 둘 이하이고 세로가 남으면: 쟁반, 넓은 접시, 큰 강아지를 위에서 아래로 쌓는다
        const th = O.end || v.length > 2 ? H : apply(plan(col, W, H, true, tg), 0, 0, W, H).h, one = v.length === 1, room = H - th - (one ? 16 : 24), pl = one || !hasPlate ? 0 : Math.min(Math.max(room * .42, 84), 170), big = Math.min(room - pl, W * (one ? .62 : .5), 330);
        if (o.view.length < 3 && big >= Math.max(100, d * .9)) { apply(plan(col, W, H, true, tg), 0, 0, W, H - big - pl - (pl ? 16 : 8)); D.pair(0, W, H, big); if (hasPlate) { px0 = 0; pw = W; ph = pl || 84; py0 = H - big - ph - 8; put(P.root, px0, py0, pw, ph); plateFit(); } return; }
        if (O.end) apply(plan([[3], [2, 1, 0]], W, h, false, W > 520 ? 40 : 26), 0, 0, W, h); else apply(plan(col, W, h, true, tg), 0, 0, W, h);
        if (hasPlate) { put(D.d, -d * .1, H - d, d); put(D.r, d * .78, H - d * .5, d * .5); px0 = d * 1.3; pw = W - px0; ph = d * .96; py0 = H - ph; } else D.pair(0, W, H, d);
      }
      if (hasPlate && py0 != null) { put(P.root, px0, py0, pw, ph); plateFit(); }
    };
    O.look = async function (v, zoom, tok, end) { O.view = v; O.zoom = !!zoom; O.end = !!end; O.fit(); await after(720, tok); };
    O.cue = function (k) { T.forEach(function (t) { t.root.classList.toggle("ask", t.k === k); }); P.root.classList.toggle("ask", k === "plate"); };
    O.nudge = function (n) { again(n, "w46-nudge"); sfx("poke", 0.35); };

    // 옮기기: 접시 → 쟁반 빈칸, 쟁반 → 접시 빈자리
    O.toTray = function (it) { const k = it.k, i = free(k), r = box(it); if (it.nest) it.nest.it = null; seat(it, k, i); it.style.translate = ""; T[k].root.style.zIndex = 6; fly(it, r, 380); sfx("pop", 0.6); names(); };
    O.toPlate = function (it) { const s = P.slots.find(function (x) { return x.k === it.k && !x.it; }), r = box(it); const from = it.tray; T[from].items[it.spot] = null; it.tray = null; s.it = it; it.nest = s; it.style.translate = ""; P.root.appendChild(it); lay(it, s); fly(it, r, 380); close(from); sfx("pop", 0.6); names(); };
    // 빈 자리가 가운데 남지 않게 앞으로 당긴다
    function close(k) { list(k).forEach(function (it, i) { if (it.spot === i) return; const r = box(it); T[k].items[it.spot] = null; seat(it, k, i); fly(it, r, 260); }); }
    O.tidy = function () { P.slots = P.slots.filter(function (s) { return s.it; }); plateFit(); };
    O.need = function (k) { return P.slots.filter(function (s) { return s.k === k && !s.it; }).length; };
    O.onPlate = function () { return P.slots.filter(function (s) { return s.it; }).map(function (s) { return s.it; }); };

    /* 딸깍: 쟁반의 열 개가 상자 하나로. 자리가 달라도 똑같다. 닫힌 상자는 쟁반 가운데에 남는다 */
    O.shut = async function (k, tok) {
      const t = T[k], b = img(UNIT[k + 1].open, "w46-big", UNIT[k + 1].alt), a = list(k); t.root.classList.remove("ask"); t.root.classList.add("busy"); t.root.style.zIndex = 6; t.root.appendChild(b); again(b, "w46-in"); sfx("whoosh", 0.4); await after(200, tok);
      a.forEach(function (it, i) { it.style.setProperty("--d", i * 26 + "ms"); it.classList.add("pack"); it.style.left = "50%"; it.style.top = "46%"; }); await after(560, tok);
      a.forEach(function (it) { it.remove(); }); t.items = []; names(); b.src = UNIT[k + 1].art; b.classList.add("shut"); again(b, "w46-clack"); sfx("unlock", 0.8); await after(420, tok); t.big = b;
    };
    // 닫힌 상자가 옆 쟁반의 빈칸으로 간다
    O.land = async function (k, tok) { const t = T[k], r = box(t.big), it = thing(k + 1); t.big.remove(); t.big = null; t.root.classList.remove("busy"); seat(it, k + 1, free(k + 1)); T[k + 1].root.style.zIndex = 7; fly(it, r, 520); names(); await after(500, tok); again(it, "w46-hop"); sfx("pop2", 0.6); await after(180, tok); };
    /* 와르르: 상자 하나가 열 개로. 상자는 아래 자리 쟁반 가운데로 가서 열린다 */
    O.open = async function (it, tok) {
      const k = it.k - 1, t = T[k], r = box(it), b = img(UNIT[k + 1].art, "w46-big shut", UNIT[k + 1].alt); T[k + 1].items[it.spot] = null; it.remove(); close(k + 1); names(); T[k + 1].root.classList.remove("ask"); t.root.classList.add("busy"); T[k + 1].root.style.zIndex = 5; t.root.style.zIndex = 7; t.root.appendChild(b); fly(b, r, 460); await after(480, tok);
      b.src = UNIT[k + 1].open; b.classList.remove("shut"); again(b, "w46-clack"); sfx("unlock", 0.8); await after(420, tok); const c = box(b); sfx("whoosh", 0.4);
      for (let i = 0; i < 10; i++) { const x = thing(k); seat(x, k, i); const q = { left: c.left + c.width * .3, top: c.top + c.height * .3, width: c.width * .3, height: c.height * .3 }; fly(x, q, 420, i * 26); } names(); b.classList.add("gone"); await after(700, tok); b.remove(); t.root.classList.remove("busy"); sfx("pop2", 0.6);
    };
    O.near = function (k, e) { let best = null, m = 1e9; (k === "plate" ? O.onPlate() : list(k)).forEach(function (it) { const r = box(it), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); if (d < m) { m = d; best = it; } }); return best; };
    O.hit = function (e) { if (!P.root.classList.contains("off") && inside(P.root, e, 2)) return "plate"; for (let i = 0; i < 4; i++) if (!T[i].root.classList.contains("off") && inside(T[i].root, e, 2)) return i; return null; };
    O.where = function (k) { return k === "plate" ? P.root : T[k].root; };
    O.list = list; O.load(o.n, o.plate, o.want, o.have); cur = O; O.fit(); void root.offsetWidth; root.classList.add("cam"); return O;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); const title = el("p", "why-title w46-title", "왜 그럴까?"); title.appendChild(el("b", "", "2학년 돌아보기 1")); const r = R(), O = makeRoom(r); sceneBox.appendChild(title);
    O.root.addEventListener("pointerdown", function (e) { const h = O.hit(e); if (h != null) O.nudge(O.where(h)); });
    button("시작!", "primary", function () { title.remove(); sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기. phase = 지금 할 일: add 접시→쟁반, take 쟁반(k)→접시, shut 쟁반(k) 닫기, open 쟁반(k)의 상자 열기 */
  function play() {
    const r = R(), tok = enter(0, "play"), O = makeRoom(r), D = O.D; let phase = "wait", at = null, done = null, drag = null;
    sum(r.eq); say(r.start); D.dough("point"); D.ron("count"); D.enter();
    // 할 일 하나를 맡기고 끝날 때까지 기다린다
    function task(p, k, cue) { phase = p; at = k; O.cue(cue == null ? k : cue); return new Promise(function (res) { done = res; }); }
    function end() { const f = done; phase = "wait"; done = null; O.cue(null); if (f && tok === scene) f(); }
    (r.op === "add" ? adding : taking)();

    async function adding() {
      const k = r.k; if (!r.chain) { await after(900, tok); await tellLine(["접시에서 쟁반으로 옮겨 줘!", "put"], tok); }
      D.dough("sit"); D.ron("sit"); await task("add", k, "plate");
      D.dough("wow"); await after(420, tok); await O.look([k], true, tok);
      if (r.chain) { await chain(); return; }
      D.ron("oops"); await tellLine(["열 칸이 꽉 찼어! 톡 눌러 줘!", "full"], tok); D.dough("point"); await task("shut", k);
      await O.shut(k, tok); await after(300, tok);
      // 한 걸음 물러나면: 방금 만든 상자가 또 다른 열 칸 쟁반의 한 칸
      D.dough("wow"); O.tidy(); await O.look(r.view, false, tok); await O.land(k, tok); await tellLine(["여기도 열 칸이네! 아까랑 똑같아!", "ten"], tok); again(O.T[k + 1].root, "w46-glow"); again(O.T[k].root, "w46-glow"); sfx("note_bell", 0.5); await hold(900, tok);
      if (O.onPlate().length) { say(["남은 것도 마저 옮겨 줘!", "left"]); D.dough("sit"); D.ron("count"); await task("add", k, "plate"); await after(400, tok); }
      finish(r.view[0]);
    }
    async function chain() {
      await heard(tok); await O.shut(0, tok); D.ron("oops"); await O.look([1, 0], false, tok); await O.land(0, tok); await after(200, tok); await O.shut(1, tok);
      await O.look([2, 1, 0], false, tok); await O.land(1, tok); await after(200, tok); await O.shut(2, tok); await after(500, tok); burst(O.T[2].big, 12, [UNIT[0].art]); sfx("sparkle", 0.6);
      await O.look([3, 2, 1, 0], false, tok, true); await O.land(2, tok); finish(3);
    }
    async function taking() {
      await after(900, tok); await tellLine(["낱개부터 접시로 옮겨 줘!", "take"], tok); D.dough("sit"); D.ron("sit"); await task("take", 0);
      D.dough("think"); D.ron("oops"); await after(400, tok); await tellLine(["낱개가 모자라! 백\u00a0상자를 톡 열어 봐!", "lack"], tok); await task("open", 2);
      D.dough("wow"); await O.open(picked, tok); await tellLine(["어? 십 상자만 열 개 들어 있네!", "hund"], tok); await hold(700, tok);
      D.dough("point"); D.ron("peek"); say(["그럼 십 상자를 하나 열어 봐!", "open1"]); await task("open", 1); D.dough("wow"); await O.open(picked, tok);
      await tellLine(["상자를 열어도 과자\u00a0수는 그대로야!", "same"], tok); D.ron("count"); await hold(700, tok);
      say(["이제 모자란 과자를 마저 꺼내 줘!", "more"]); D.dough("sit"); await task("take", 0); await after(300, tok);
      await tellLine(["십 상자도 하나 꺼내 줘!", "box"], tok); await task("take", 1); await after(400, tok); finish(1);
    }
    async function finish(k) {
      await heard(tok); await after(500, tok); sfx("correct", 0.6); sfx("fanfare", 0.45); sum(r.eq, r.ans, true); if (!r.chain) burst(O.T[k].root, 12, [UNIT[0].art]); D.dough("cheer"); D.ron("cheer"); D.lap(); say(r.got);
      for (let i = 0; i < O.view.length; i++) { await after(320, tok); again(O.T[O.view[i]].tag, "w46-bump"); sfx("note_marimba", 0.45); }
      await heard(tok); await after(300, tok); D.dough("both"); D.ron("sit"); button("눈으로 맞히기 →", "primary", look);
    }
    let picked = null;
    function send(it) {
      if (phase === "add") { const full = O.count(it.k) + 1; O.toTray(it); if (full === 10 && it.k === at) end(); else if (!O.onPlate().length) end(); }
      else if (phase === "take") { O.toPlate(it); if (!O.need(at) || !O.count(at)) end(); }
    }
    const root = O.root;
    root.addEventListener("pointerdown", function (e) {
      if (e.isPrimary === false || drag) return; const h = O.hit(e); if (h == null) return; const src = phase === "add" ? "plate" : at;
      if (phase === "wait" || h !== src) { O.nudge(O.where(h)); return; } e.preventDefault();
      if (phase === "shut") { end(); return; } const it = O.near(h, e); if (!it) { O.nudge(O.where(h)); return; }
      if (phase === "open") { picked = it; end(); return; }
      drag = { id: e.pointerId, it: it, x: e.clientX, y: e.clientY, far: 0, from: h }; it.classList.add("held"); O.where(h).style.zIndex = 8; try { root.setPointerCapture(e.pointerId); } catch (x) {}
    });
    root.addEventListener("pointermove", function (e) { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); drag.it.style.translate = "calc(-50% + " + px(dx) + ") calc(-50% + " + px(dy) + ")"; });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ty) {
      root.addEventListener(ty, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; g.it.classList.remove("held"); O.where(g.from).style.zIndex = "";
        const goal = phase === "add" ? g.it.k : "plate", h = O.hit(e), ok = ty !== "pointercancel" && (g.far < 12 || (h != null && h === goal)); if (ok && phase !== "wait") { send(g.it); return; }
        // 다른 자리 쟁반이나 빈 곳에 놓으면 제자리로
        const a = box(g.it); g.it.style.translate = ""; fly(g.it, a, 260); if (h != null && h !== g.from) O.nudge(O.where(h)); else sfx("poke", 0.3);
      });
    });
  }

  function choices(opts, pics, pick) {
    actions.classList.toggle("pics", !!pics); return opts.map(function (t, i) { const b = button(t, "", function () { pick(i, b); }); if (pics) b.insertBefore(img(UNIT[pics[i]].art, "", ""), b.firstChild); return b; });
  }
  function dim(btns, on) { btns.forEach(function (b) { b.classList.toggle("w46-dim", on); }); }

  /* 2: 눈으로 맞히기 */
  function look() {
    const r = R(), q = r.look, tok = enter(1, "look"), O = makeRoom(q), D = O.D, T = O.T; let busy = false, turn = 0, seen = false; if (q.pics) stage.classList.add("w46-pics"); if (!q.eq) stage.classList.add("w46-noeq"); O.fit();
    function ask() { if (q.eq) sum(q.eq, q.kind === "open" ? null : "?"); say(q.q); D.dough("think"); D.ron("peek"); } ask();
    // 2.5초 안에 다시 고를 수 있다. 말이 끝날 때까지 안 고르면 같은 물음을 다시 묻는다
    function reask(t) { D.dough("think"); D.ron("peek"); after(300, tok).then(function () { return heard(tok); }).then(function () { if (t === turn && !busy) ask(); }); }
    O.root.addEventListener("pointerdown", function (e) { const h = O.hit(e); if (h != null) O.nudge(O.where(h)); });
    async function fill(m) { const a = O.onPlate().slice(0, m); for (let i = 0; i < a.length; i++) { O.toTray(a[i]); await after(70, tok); } await after(360, tok); }
    async function drain(k, m) { for (let i = 0; i < m; i++) { O.toPlate(O.list(k).pop()); await after(70, tok); } await after(360, tok); }
    // 틀렸을 때 답은 말하지 않고 볼 곳을 보여 준다. 보여 준 모습은 그대로 둔다: 말이 늦게 나와도 화면과 맞고, 다시 고를 때 보고 고른다
    async function hint(beat) {
      tellLine(q.hint, tok); const first = !seen; seen = true;
      if (first && q.kind === "sum") await fill(5); else if (first && q.kind === "open") await drain(1, 5); else if (first && q.kind === "last") await O.open(O.list(3)[0], tok);
      again(T[{ box: 1, sum: 0, open: 1, last: 2 }[q.kind]].root, "w46-squeeze"); await beat;
    }
    async function show() {
      if (q.kind === "box") { await O.shut(1, tok); await O.look([2, 1], false, tok); await O.land(1, tok); }
      else if (q.kind === "sum") { if (!seen) await fill(5); await O.shut(0, tok); await O.land(0, tok); await fill(3); }
      else if (q.kind === "open") { if (!seen) await drain(1, 5); await O.open(O.list(2).pop(), tok); await drain(1, 2); }
      else { if (!seen) await O.open(O.list(3)[0], tok); await O.look([2, 1], false, tok); await O.open(O.list(2).pop(), tok); await drain(1, 1); await O.look([2, 1, 0], false, tok); }
    }
    const btns = choices(q.opts, q.pics, async function (i, b) {
      if (busy) { sfx("poke", 0.3); return; } busy = true;
      if (i !== q.ok) { b.disabled = true; dim(btns, true); sfx("m_wood", 0.5); D.dough("sit"); D.ron("oops"); await hint(pause(2000, tok)); busy = false; dim(btns, false); reask(++turn); return; }
      actions.textContent = ""; actions.classList.remove("pics"); sfx("correct", 0.7); D.dough("wow"); D.ron("count"); waiting = null; await show(); await after(350, tok); await heard(tok);
      if (q.eq) sum(q.eq, q.ans, true); sfx("sparkle", 0.7); burst(T[O.view[0]].root, 10, [UNIT[0].art]); D.dough("cheer"); D.ron("cheer"); say(q.good); await hold(900, tok); D.dough("both"); button("하나 더 →", "primary", duo);
    });
  }

  /* 견주기의 한 쪽: 상자와 과자를 다섯씩 줄 세운다. 묶거나 열면 그 자리에서 바뀐다 */
  function makeSide(d, cls) {
    const S = { root: el("div", "w46-card " + cls), n: [0, 1, 2, 3].map(function (k) { return d.n[k] || 0; }), items: [[], [], [], []], u: 0 }, name = el("p", "w46-name"), pad = el("div", "w46-pad"); S.root.appendChild(name); S.root.appendChild(pad); S.name = name; let w = 100, h = 100;
    function mk(k) { const n = thing(k); pad.appendChild(n); S.items[k].push(n); return n; }
    S.reset = function () { pad.textContent = ""; S.items = [[], [], [], []]; S.n.forEach(function (c, k) { for (let i = 0; i < c; i++) mk(k); }); S.lay(); };
    // 이 모습(자리마다 몇 개)이 가장 크게 들어가는 줄 세우기
    function plan(n) {
      const g = [3, 2, 1, 0].filter(function (k) { return n[k]; }), opt = [3, 4, 5, 7, 10]; let best = { u: 0 };
      function tryIt(cols) { [0, 1].forEach(function (down) { let a = 0, b = 0; g.forEach(function (k, i) { const c = Math.min(cols[i], n[k]), W = c * UNIT[k].dw * 1.08, H = Math.ceil(n[k] / c) * UNIT[k].dh * 1.08; if (down) { a = Math.max(a, W); b += H + (i ? .35 : 0); } else { a += W + (i ? .5 : 0); b = Math.max(b, H); } }); const u = Math.min(w / a, h / b); if (u > best.u + .2) best = { u: u, g: g, cols: cols.slice(), down: down, a: a, b: b }; }); }
      (function go(i, cols) { if (i === g.length) { tryIt(cols); return; } opt.forEach(function (c) { go(i + 1, cols.concat(c)); }); })(0, []); return best;
    }
    function step(n, op) { const m = n.slice(), k = op[1]; if (op[0] === "shut") { m[k] -= 10; m[k + 1]++; } else { m[k + 1]--; m[k] += 10; } return m; }
    S.want = function (W, H) { w = W; h = H; let n = S.n, u = plan(n).u; d.ops.forEach(function (o) { n = step(n, o); u = Math.min(u, plan(n).u); }); return u; };
    S.lay = function () {
      const n = S.items.map(function (a) { return a.length; }), p = plan(n), u = Math.min(S.u, p.u); let x = (w - p.a * u) / 2, y = (h - p.b * u) / 2;
      p.g.forEach(function (k, i) { const q = UNIT[k], cw = q.dw * 1.08 * u, ch = q.dh * 1.08 * u, c = Math.min(p.cols[i], n[k]), rows = Math.ceil(n[k] / c), gx = p.down ? (w - c * cw) / 2 : x, gy = p.down ? y : (h - rows * ch) / 2; S.items[k].forEach(function (it, j) { it.style.left = px(gx + (j % c + .5) * cw); it.style.top = px(gy + (Math.floor(j / c) + .5) * ch); it.style.width = px(q.dw * u); }); if (p.down) y += rows * ch + .35 * u; else x += c * cw + .5 * u; });
      name.textContent = ""; p.g.forEach(function (k, i) { name.appendChild(el("span", "", (i ? " · " : "") + UNIT[k].name + "\u00a0")); name.appendChild(el("b", "", n[k])); });
    };
    S.set = function (x, y, W, H, nm) { put(S.root, x, y, W, H); put(pad, 10, nm + 4, W - 20, H - nm - 14); S.root.style.setProperty("--nm", px(nm)); };
    S.run = async function (tok) {
      for (const o of d.ops) {
        const k = o[1];
        if (o[0] === "shut") { const a = S.items[k].splice(0, 10); let X = 0, Y = 0; a.forEach(function (it) { X += parseFloat(it.style.left) / 10; Y += parseFloat(it.style.top) / 10; }); a.forEach(function (it) { it.classList.add("pack"); it.style.left = px(X); it.style.top = px(Y); }); await after(420, tok); a.forEach(function (it) { it.remove(); }); const b = mk(k + 1); b.style.left = px(X); b.style.top = px(Y); b.style.width = px(UNIT[k + 1].dw * S.u); sfx("unlock", 0.8); void b.offsetWidth; again(b, "w46-hop"); await after(160, tok); S.lay(); }
        else { const b = S.items[k + 1].pop(), X = b.style.left, Y = b.style.top; b.src = UNIT[k + 1].open; again(b, "w46-hop"); sfx("unlock", 0.8); await after(320, tok); b.remove(); for (let i = 0; i < 10; i++) { const it = mk(k); it.style.left = X; it.style.top = Y; it.style.width = px(UNIT[k].dw * S.u); } void pad.offsetWidth; S.lay(); }
        await after(480, tok);
      }
    };
    return S;
  }

  /* 3: 견주기 — 빨간 접시와 파란 접시. 열 개를 묶거나 상자를 열어 같은 상자로 맞춰 본다 */
  function duo() {
    const q = R().duo, tok = enter(2, "duo"), root = el("div", "w46-room"), A = makeSide(q.a, "red"), B = makeSide(q.b, "blue"), S = [A, B]; let busy = false, turn = 0, seen = false; root.appendChild(A.root); root.appendChild(B.root); stage.appendChild(root); const D = dogs(root);
    function fit() {
      const z = area(), W = z.W, H = z.H, g = 10; let x = 0, w = W, h = H, side = z.wide || z.flat, nm = z.flat ? 28 : W > 520 ? 46 : 30;
      if (z.flat) { D.pair(0, 262, H, Math.min(H - 118, 160)); x = 270; w = W - x; h = H - 58; }
      else if (z.wide) { const d = Math.min(H * .44, 240); D.pair(0, W, H, d); h = H - d * .62; put(D.d, 0, H - d, d); put(D.r, W - d * .5, H - d * .5, d * .5); x = d * .82; w = W - x - d * .5 - 6; h = H; }
      else { const d = Math.min(Math.max(H * .2, 84), 250); D.pair(0, W, H, d); h = H - d - 8; }
      const cw = side ? (w - g) / 2 : w, ch = side ? h : (h - g) / 2; S.forEach(function (s, i) { s.set(x + (side ? i * (cw + g) : 0), side ? 0 : i * (ch + g), cw, ch, nm); });
      const u = Math.min(A.want(cw - 20, ch - nm - 14), B.want(cw - 20, ch - nm - 14), 84); S.forEach(function (s) { s.u = u; s.lay(); });
    }
    A.reset(); B.reset(); cur = { fit: fit }; fit(); void root.offsetWidth; root.classList.add("cam");
    function ask() { say(["과자가 더 많은 쪽은 어디일까?", "which"]); D.dough("think"); D.ron("peek"); } ask();
    function reask(t) { D.dough("think"); D.ron("peek"); after(300, tok).then(function () { return heard(tok); }).then(function () { if (t === turn && !busy) ask(); }); }
    root.addEventListener("pointerdown", function (e) { if (!busy) S.forEach(function (s) { if (inside(s.root, e, 0)) { again(s.root, "w46-nudge"); sfx("poke", 0.35); } }); });
    const btns = choices(["빨간 쪽", "파란 쪽", "똑같아"], null, async function (i, b) {
      if (busy) { sfx("poke", 0.3); return; } busy = true;
      if (i !== q.right) { b.disabled = true; dim(btns, true); sfx("m_wood", 0.5); D.dough("sit"); D.ron("count"); const late = seen || talking();
        // 앞 말이 아직 나오는 중이면 바꾸는 움직임보다 말이 늦으므로 "바꿔 봤어!" 라고 한다. 바꾼 모습은 그대로 둔다
        tellLine(late ? ["똑같은 상자로 바꿔\u00a0봤어! 다시\u00a0봐!", "try2"] : ["똑같은 상자로 바꿔 볼게!", "try"], tok); const go = seen ? S.forEach(function (s) { again(s.root, "w46-glow"); }) : Promise.all([A.run(tok), B.run(tok)]); seen = true; await Promise.all([go, pause(2000, tok)]); busy = false; dim(btns, false); reask(++turn); return; }
      actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("count"); waiting = null; if (!seen) await Promise.all([A.run(tok), B.run(tok)]); await after(300, tok); await heard(tok);
      S.forEach(function (s, j) { if (q.right === 2 || q.right === j) s.root.classList.add("win"); }); sfx("sparkle", 0.7); burst(S[q.right % 2].root, 10, [UNIT[0].art]); D.dough("cheer"); D.ron("cheer"); say(q.good); await hold(900, tok); D.dough("both"); button("다 했다 →", "primary", tell);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 쟁반을 톡 누르면 닫혔다가 다시 열린다 */
  function tell() {
    const r = R(), tok = enter(3, "say"), sub = r.op === "sub", k = sub ? 2 : r.k, O = makeRoom({ n: r.tell.n, plate: r.tell.plate, want: r.want, have: [5, 1], view: r.view }); let busy = false; sum(r.eq, r.ans); O.D.dough("think"); O.D.ron("count"); say(["왜 그럴까? 말해 줘!", "tell"]); O.cue(k);
    O.root.addEventListener("pointerdown", async function (e) {
      const h = O.hit(e); if (h == null) return; if (busy || h === "plate") { O.nudge(O.where(h)); return; } busy = true; O.cue(null);
      if (sub) {   // 처음으로 되감아(낱개 둘만 꺼낸 때) 백 상자 열기 → 십 상자 열기 → 마저 꺼내기를 다시 보여 준다
        sfx("whoosh", 0.4); O.load([0, 0, 3], null, r.want, [2]); again(O.T[2].root, "w46-glow"); await pause(800, tok); await O.open(O.list(2).pop(), tok); await pause(500, tok); await O.open(O.list(1).pop(), tok); await pause(500, tok);
        for (let i = 0; i < 4; i++) { O.toPlate(O.list(i < 3 ? 0 : 1).pop()); await after(160, tok); } await pause(600, tok); busy = false; O.cue(k); return;
      }
      await O.shut(k, tok); await O.land(k, tok);
      if (r.chain) { await O.shut(1, tok); await O.land(1, tok); await O.shut(2, tok); await O.look([3, 2, 1, 0], false, tok, true); await O.land(2, tok); await after(900, tok); await O.look(r.view.concat(3).sort().reverse(), false, tok); await O.open(O.list(3).pop(), tok); await O.open(O.list(2).pop(), tok); await O.open(O.list(1).pop(), tok); await O.look(r.view, false, tok); }
      else { await after(900, tok); await O.open(O.list(k + 1).pop(), tok); }
      busy = false; O.cue(k);
    });
    actions.appendChild(el("p", "why-note w46-note", "어른에게: “" + r.tell.why + "”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const l = el("a", "why-btn w46-map", "지도로"); l.href = "./"; actions.appendChild(l);
    // 앞 단추를 톡톡 누르던 손에 딸려 나가지 않게: kit 의 새 단추와 같은 0.6초
    const born = Date.now(); let until = born + 600; l.addEventListener("click", function (e) { const now = Date.now(); if (!calm && now < until) { e.preventDefault(); until = Math.min(now + 600, born + 1800); } });
    K.finish(); O.fit();
  }

  intro();
})();
