/* 26주: 곱셈 놀이. 튜브마다 과자가 똑같이 들어야 튜브 기차가 수평을 잡고 떠나고, 3 + 3 + 3 + 3 이 3 × 4 하나로 바뀐다.
   한 튜브만 달라도 그 튜브가 기울어 기차가 못 떠난다(3 + 3 + 3 + 2 는 이대로는 3 × 4 하나로 못 쓴다).
   순서: 만지기(과자 끌어 맞추기) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w26\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 26, voice: "voice/w26/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w16-dough-point.webp", think: "art/w16-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w18-dough-wow.webp" };
  const RON = { wait: "art/w26-ronnie-wait.webp", pull: "art/w26-ronnie-pull.webp", sit: "art/w23-ronnie-count.webp?v=2", cheer: "art/w15-ronnie-wow.webp" };
  const HEART = "art/cookie-heart.webp", MINT = "art/w07-cookie-mint.webp", FLOWER = "art/w24-cookie-flower.webp";
  // 그림 속 자리(그림 크기에 대한 비율): 튜브의 나무 쟁반 가운데와 반지름, 로니가 문 줄의 끝
  const TUBE = { asp: 0.7016, cx: 0.5, cy: 0.445, rx: 0.35, ry: 0.33, loop: 0.47 };
  const RP = { asp: 0.618, pull: { asp: 0.596, y: 0.449 }, wait: { asp: 0.618, y: 0.451 } };
  const FLAG = { asp: 0.983 };
  // 자리: 쟁반 가운데에서 [가로, 세로](반지름 비율)와 과자 크기(튜브 폭 비율). 맨 뒤 줄부터
  const SEAT = {
    2: { s: 0.33, at: [[-0.48, 0.05], [0.48, 0.05]] },
    3: { s: 0.265, at: [[0, -0.52], [-0.45, 0.4], [0.45, 0.4]] },
    4: { s: 0.25, at: [[-0.4, -0.52], [0.4, -0.52], [-0.4, 0.45], [0.4, 0.45]] },
    5: { s: 0.225, at: [[-0.35, -0.6], [0.35, -0.6], [-0.66, 0.36], [0, 0.46], [0.66, 0.36]] }
  };
  const OVER = [[0, 1.42], [-0.62, 1.3], [0.62, 1.3]];   // 자리가 다 차면 튜브 테두리에 얹힌다
  // 한 판: k개씩. play 는 처음에 담긴 수, look 은 k개씩 되려면(fix = 고를 답), duo 는 두 줄(two = 두 줄로 놓기)과 답(0 위쪽, 1 아래쪽, 2 둘 다)
  const ROUNDS = [
    { ck: HEART, k: 3, play: [3, 3, 3, 2], look: { k: 4, t: [4, 4, 5], fix: 2 }, duo: { k: 4, a: [4, 3, 4], b: [4, 4, 4], right: 1, why: "short" } },
    { ck: MINT, k: 4, play: [4, 5, 4], look: { k: 3, t: [3, 2, 3, 3], fix: 1 }, duo: { k: 3, a: [3, 3, 3, 3], b: [3, 3, 4, 2], right: 0, why: "total" } },
    { ck: FLOWER, k: 5, play: [5, 4, 6], look: { k: 2, t: [2, 2, 2, 2], fix: 0 }, duo: { k: 2, a: [2, 2, 2, 2], b: [2, 2, 2, 2], two: true, right: 2, why: "both" } },
    { ck: HEART, k: 2, play: [2, 2, 1, 2, 2], look: { k: 5, t: [5, 4, 5], fix: 1 }, duo: { k: 5, a: [5, 6, 4], b: [5, 5, 5], right: 1, why: "total" } }
  ];
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), ["art/w26-tube.webp", "art/w26-flag.webp", "art/w02-basket.webp", "art/w02-basket-front.webp", HEART, MINT, FLOWER]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function even(a) { return a.every(function (v) { return v === a[0]; }); }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w26-eq"; stage.classList.add("w26-stage", "w26-" + m); return scene; }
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
  // 식 줄: 더하기로 늘어놓은 식(다른 수만 주황) 또는 곱셈
  function eqSum(a, k) { const p = []; a.forEach(function (v, i) { if (i) p.push("+"); p.push(v === k ? String(v) : [String(v), "moved"]); }); K.setEq(p); eq.classList.toggle("w26-long", a.length > 3); }
  function eqMul(k, n) { K.setEq([String(k), "×", [String(n), "ten"]]); eq.classList.remove("w26-long"); }

  /* 튜브 하나. seats[i] = 그 자리의 과자. 자리 수 k 는 고정이고, 넘친 과자는 테두리에 얹힌다 */
  function makeTube(k, n, ck) {
    const root = el("div", "w26-tube"), bob = el("div", "w26-bob"), tilt = el("div", "w26-tilt"), S = SEAT[k]; bob.appendChild(tilt); root.appendChild(bob);
    tilt.appendChild(img("art/w26-tube.webp", "w26-timg", ""));
    const T = { root: root, tilt: tilt, k: k, seats: [], holes: [], x: 0, y: 0 };
    function spot(i) { const q = i < k ? S.at[i] : OVER[i - k]; return [TUBE.cx + q[0] * TUBE.rx, (TUBE.cy + q[1] * TUBE.ry)]; }
    function pin(c, i) { const q = spot(i); c.style.left = q[0] * 100 + "%"; c.style.top = q[1] * 100 + "%"; c.style.zIndex = 2 + Math.round(q[1] * 20); }
    root.style.setProperty("--ck", S.s);
    for (let i = 0; i < k; i++) { const h = img(ck, "w26-hole", ""); pin(h, i); h.style.zIndex = 1; tilt.appendChild(h); T.holes.push(h); }
    T.count = function () { return T.seats.filter(Boolean).length; };
    T.full = function () { return T.count() >= k + OVER.length; };
    // 과자를 넣는다. from 이 있으면 그 화면 자리에서 날아온다
    T.put = function (c, from) {
      let i = 0; while (T.seats[i]) i++; T.seats[i] = c; c.tube = T; c.className = "w26-ck"; c.style.transform = ""; pin(c, i); tilt.appendChild(c);
      if (from) fly(c, from); T.mark(); return i;
    };
    T.take = function (c) {
      T.seats[T.seats.indexOf(c)] = null; c.tube = null;
      // 빈자리가 생기면 테두리에 얹혀 있던 과자가 내려앉는다
      for (let i = k; i < k + OVER.length; i++) if (T.seats[i]) { let j = 0; while (T.seats[j]) j++; if (j < i) { const o = T.seats[i], r = o.getBoundingClientRect(); T.seats[i] = null; T.seats[j] = o; pin(o, j); fly(o, r); } }
      T.mark();
    };
    T.last = function () { let b = null; T.seats.forEach(function (c) { if (c) b = c; }); return b; };
    T.mark = function () { T.holes.forEach(function (h, i) { h.classList.toggle("open", !T.seats[i]); }); root.classList.toggle("w26-over", T.seats.slice(k).some(Boolean)); root.setAttribute("aria-label", "튜브, 과자 " + T.count() + "개"); };
    T.lean = function (d) { tilt.classList.toggle("lack", d < 0); tilt.classList.toggle("more", d > 0); };
    for (let i = 0; i < n; i++) T.put(img(ck, "w26-ck", "과자"));
    return T;
  }
  function fly(c, r) {
    if (calm || !c.animate) return; const t = c.getBoundingClientRect(); if (!t.width) return;
    c.animate([{ transform: "translate(-50%,-50%) translate(" + (r.left + r.width / 2 - t.left - t.width / 2) + "px," + (r.top + r.height / 2 - t.top - t.height / 2) + "px) scale(1.2)" }, { transform: "translate(-50%,-50%)" }], { duration: 330, easing: "cubic-bezier(.3,.8,.4,1)" });
  }
  function counts(ts) { return ts.map(function (t) { return t.count(); }); }
  // 다른 튜브만 기울인다. 가장 많은 쪽이 기준이고, 비기면 이 판의 k 가 기준이다
  function lean(ts, k) {
    const a = counts(ts), f = {}; a.forEach(function (v) { f[v] = (f[v] || 0) + 1; });
    let ref = k, best = f[k] || 0; Object.keys(f).forEach(function (v) { if (f[v] > best) { best = f[v]; ref = +v; } }); if (best < 2) ref = k;
    ts.forEach(function (t, i) { t.lean(a[i] - ref); }); return ref;
  }

  /* 깃발 부표: 닫혀 있다가 펴지며 곱셈이 보인다 */
  function makeFlag() {
    const root = el("div", "w26-flag"), cloth = img("art/w26-flag.webp", "w26-cloth", ""), t = el("b", "w26-ftext"); root.appendChild(cloth); root.appendChild(t);
    return { root: root, open: function (text) { t.textContent = text; root.classList.add("open"); sfx("page", 0.8); }, box: function (x, y, w) { root.style.left = px(x); root.style.top = px(y); root.style.width = px(w); root.style.height = px(w * FLAG.asp); root.style.setProperty("--fw", px(w)); } };
  }
  function pose(d, name) { if (d.dataset.pose === name) return; d.dataset.pose = name; d.src = DOUGH[name]; d.classList.toggle("cheer", name === "cheer"); }

  // 물놀이장 배경: 물가 돌이 도우 발밑에 오도록 그림을 키워 맞춘다
  function pool(bankY) {
    const s = sceneBox.getBoundingClientRect(), g = stage.getBoundingClientRect(), H = Math.max((g.top - s.top + bankY) / 0.248, s.height, s.width * 9 / 16);
    sceneBox.style.setProperty("--w26-bg", px(H * 16 / 9) + " " + px(H)); return (0.275 * H) - (g.top - s.top);   // 돌 아래, 물이 시작하는 높이
  }
  // 무대 크기는 내용물을 숨기고 잰다
  function size() { const c = stage.firstChild; if (c) c.style.display = "none"; const r = [stage.clientWidth, stage.clientHeight]; if (c) c.style.display = ""; return r; }
  function refit() { if (cur) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);

  /* 튜브 기차 한 장면: 물가의 도우와 바구니, 물 위의 로니·튜브·깃발. opt.title = 시작 화면 제목 */
  function makeTrain(list, k, ck, opt) {
    opt = opt || {};
    const root = el("div", "w26-pool"), dough = img(DOUGH.sit, "why-dog w26-dough", "도우"), basket = el("div", "w26-basket"), heap = el("div", "w26-heap"), flag = makeFlag();
    basket.appendChild(img("art/w02-basket.webp", "w26-bimg", "과자 바구니")); basket.appendChild(heap); basket.appendChild(img("art/w02-basket-front.webp", "w26-bimg w26-bfront", ""));
    const ron = el("div", "w26-ron"), rimg = img(RON.wait, "w26-rimg", "로니"); ron.appendChild(rimg);
    const ts = list.map(function (n) { return makeTube(k, n, ck); }), ropes = ts.map(function () { return el("i", "w26-rope"); });
    ropes.forEach(function (r) { root.appendChild(r); }); root.appendChild(dough); root.appendChild(basket); root.appendChild(flag.root); root.appendChild(ron); ts.forEach(function (t, i) { root.appendChild(t.root); t.root.style.setProperty("--i", i); });
    if (opt.title) root.appendChild(opt.title);
    stage.appendChild(root);
    const P = { root: root, ts: ts, dough: dough, basket: basket, flag: flag, k: k, ck: ck, d: 0, stock: [] };
    let path = [], at = [], t = 100, rw = 100, rpose = "wait", slack = 0;
    P.dog = function (n) { pose(dough, n); };
    P.ron = function (n) { rpose = n; rimg.src = RON[n]; ron.classList.toggle("swim", n === "pull"); place(P.d); };
    P.store = function (c, from) { P.stock.push(c); c.tube = null; c.className = "w26-ck w26-inb"; const i = P.stock.length - 1; c.style.zIndex = 1; c.style.left = [50, 28, 72, 40, 62][i % 5] + "%"; c.style.top = (46 - Math.floor(i / 5) * 16 - (i % 2) * 6) + "%"; heap.appendChild(c); if (from) fly(c, from); };
    // 기차 길 위의 점: 0 = 로니 자리. 앞(음수)은 화면 밖으로 나가고, 뒤는 마지막 선을 늘인다
    function on(s) {
      let i = 1; while (i < path.length - 1 && s > path[i].s) i++; const a = path[i - 1], b = path[i], u = (s - a.s) / (b.s - a.s || 1); return [a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u];
    }
    // 꺾인 길에서는 앞 칸부터 차례로 떠나고, 돌아올 때는 뒤 칸이 사이를 벌려 오다 붙는다(튜브끼리 겹치지 않게)
    function lag(i, d) { return !slack ? d : d > 0 ? Math.max(0, d - i * slack) : d * (1 + i * .45); }
    function place(d) {
      P.d = d; const q = on(at[0] - d), e = RP[rpose === "pull" ? "pull" : "wait"], rh = rw * e.asp;
      // 로니는 왼쪽을 보고 끈다(그림은 오른쪽을 보므로 뒤집는다). 그래서 튜브 순서가 식의 순서와 같다
      ron.style.transform = "translate(" + px(q[0] - rw / 2) + "," + px(q[1] - rh * e.y) + ") scaleX(-1)";
      ron.style.height = px(rh); let px0 = q[0] + 0.49 * rw, py0 = q[1];
      ts.forEach(function (T, i) {
        const c = on(at[i + 1] - lag(i + 1, d)); T.x = c[0]; T.y = c[1]; T.root.style.transform = "translate(" + px(c[0] - t / 2) + "," + px(c[1] - t * TUBE.asp * TUBE.loop) + ")";
        const dx = c[0] - px0, dy = c[1] - py0, r = ropes[i]; r.style.width = px(Math.hypot(dx, dy)); r.style.transform = "translate(" + px(px0) + "," + px(py0) + ") rotate(" + Math.atan2(dy, dx).toFixed(4) + "rad) translateY(-50%)"; px0 = c[0]; py0 = c[1];
      });
    }
    P.fit = function () {
      const z = size(), W = z[0], H = z[1], n = ts.length, short = H < 260, wide = W >= 640, n1 = n + 1; P.W = W; P.H = H;
      const D = short ? H * .5 : wide ? Math.min(H * .46, 230) : Math.min(H * .235, W * .34), up = short || opt.low ? 0 : wide ? Math.min(90, D * .4) : 0, bank = D - up, B = pool(bank), A = H - B;
      dough.style.width = dough.style.height = px(D); dough.style.left = px(wide ? W * .02 : 0); dough.style.top = px(-up);
      const bw = wide ? D * .72 : Math.min(D * .8, W * .25); basket.style.width = px(bw); basket.style.height = px(bw * .445); basket.style.left = px((wide ? W * .02 : 0) + D * .97); basket.style.top = px(bank - bw * .4); basket.style.setProperty("--bc", px(bw * .36));
      const fw = short ? D * 1.05 : wide ? Math.min(D * .98, W * .22) : Math.min(W - D - bw - 6, D * 1.12); flag.box(W - fw - (wide ? W * .03 : 0), B + (short ? 2 : fw * .12) - fw * FLAG.asp, fw);
      slack = 0; let cols = 2, one = false; const rmax = D / 1.85 / RP.asp;
      if (wide) {
        // 넓은 화면: 한 줄이 기본이고, 꺾어 놓는 편이 튜브가 더 크면 꺾는다
        const t1 = Math.min((W - 24 - rmax) / (n * 1.04 + .04), A * .9 / TUBE.asp, 300); let best = t1 * 1.08; one = true;
        [2, 3].forEach(function (c) { const v = Math.min((W - 24) / (c * 1.1), A / (Math.ceil(n1 / c) * .8 + .04), 300); if (n1 > c && v > best) { best = v; cols = c; one = false; } }); t = one ? t1 : best;
      }
      if (one) {
        rw = Math.min(rmax, t * 1.25); const th = t * TUBE.asp;
        const gap = Math.min((W - 24 - rw - n * t) / n, t * .35), y = B + Math.max(A * .56, Math.min(A * .62, A - th * .62), th * .5 + 6), x0 = (W - n * (t + gap) - rw) / 2 + rw / 2; path = [{ x: x0 - W * 2, y: y, s: -W * 2 }, { x: x0, y: y, s: 0 }, { x: x0 + 1000, y: y, s: 1000 }]; at = [0]; for (let i = 0; i < n; i++) at.push(rw / 2 + gap + t / 2 + i * (t + gap));
      } else {
        const rows = Math.ceil(n1 / cols); if (!wide) t = Math.min(W * .485, A / (rows * .8 + .04)); slack = t * .75; rw = Math.min(rmax, W * .44);
        const sx = wide ? Math.min((W - 24) / cols, t * 1.3) : t * 1.06, xl = W / 2 - sx * (cols - 1) / 2, dy = Math.min(A / rows, t * .95), y0 = B + dy * .54, cell = [];
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cell.push([xl + sx * (r % 2 ? cols - 1 - c : c), y0 + dy * r]);
        // 로니가 문 줄이 첫 튜브에 닿게 로니를 왼쪽 끝에 붙인다
        cell[0][0] = wide ? cell[1][0] - Math.min(sx, t * .62 + rw * .5) : Math.max(rw * .5, xl - t * .06); path = [{ x: cell[0][0] - W * 2, y: y0, s: -W * 2 }]; let s = 0; cell.slice(0, n1).forEach(function (c, i, a) { if (i) s += Math.hypot(c[0] - a[i - 1][0], c[1] - a[i - 1][1]); path.push({ x: c[0], y: c[1], s: s }); });
        at = path.slice(1).map(function (q) { return q.s; }); const e = path[path.length - 1]; path.push({ x: e.x, y: e.y + 1000, s: e.s + 1000 });
      }
      ron.style.width = px(rw); root.style.setProperty("--t", px(t)); root.style.setProperty("--th", px(t * TUBE.asp)); place(P.d);
      if (opt.fit) opt.fit(W, H, D);
    };
    // 시간 ms 동안 d 를 f(0~1) 로 움직인다
    function run(ms, f, tok) {
      if (calm) { place(f(1)); return wait(60); }
      return new Promise(function (res) { const t0 = performance.now(); (function step() { if (tok !== scene) return; const u = Math.min(1, (performance.now() - t0) / ms); place(f(u)); if (u < 1) requestAnimationFrame(step); else res(); })(); });
    }
    P.tug = function (tok) { return run(1500, function (u) { return Math.abs(Math.sin(u * Math.PI * 3)) * 13 * (u < 1 ? 1 : 0); }, tok); };
    P.leave = async function (tok) {
      const far = at[at.length - 1] + P.W * .8 + slack * ts.length; root.classList.add("moving"); sfx("whoosh", 0.7); sfx("splash", 0.6);
      await run(2300, function (u) { return far * u * u; }, tok); P.gone = far; sfx("splash", 0.4);
      const back = at[at.length - 1] + Math.max(P.W, P.H) * .75; await run(2000, function (u) { return -back * (1 - u) * (1 - u); }, tok); root.classList.remove("moving");
    };
    P.lean = function () { return lean(ts, k); };
    P.shake = function () { again(root, "w26-shake"); sfx("poke", 0.4); };
    P.on = null; root.addEventListener("pointerdown", function (e) { if (P.on && e.isPrimary !== false) P.on(e); });
    for (let i = 0; i < 3; i++) P.store(img(ck, "w26-ck", "과자"));
    cur = P; P.fit(); return P;
  }
  // 튜브를 누르면 출렁인다
  function bump(P, e) { const T = P.ts.find(function (q) { return inside(q.root, e, 4); }); if (T) { again(T.root, "w26-dip"); sfx("splash", 0.35); } else P.shake(); }
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const r = R(), n = r.play.length; enter(-1, "intro");
    const title = el("p", "why-title w26-title", "왜 그럴까?"); title.appendChild(el("b", "", r.k + " × " + n));
    const P = makeTrain(r.play.map(function () { return r.k; }), r.k, r.ck, { title: title, fit: function () { const s = sceneBox.getBoundingClientRect(), g = stage.getBoundingClientRect(); title.style.top = px(s.top - g.top + 12); } });
    P.dog("point"); P.ron("pull"); P.on = function (e) { bump(P, e); };
    button("시작!", "primary", function () { sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 — 과자를 끌어(또는 톡 누르고 갈 곳을 눌러) 튜브마다 똑같이 만든다 */
  function play() {
    const r = R(), n = r.play.length, tok = enter(0, "play"), P = makeTrain(r.play, r.k, r.ck);
    root0(P); P.lean(); eqSum(r.play, r.k); say("기차가 왜 못 떠날까?", "start"); P.dog("think"); sfx("whiff", 0.4);
    let phase = "wait", held = null, drag = null, told = false, tries = 0;
    P.tug(tok).then(function () { if (tok !== scene) return; phase = "go"; P.root.classList.add("w26-live"); return heard(tok); }).then(function () { return after(150, tok); }).then(function () { if (phase === "go" && !told) { say("튜브마다 똑같이 담아 봐!", "make"); P.dog("point"); } });
    function all() { const a = []; P.ts.forEach(function (T) { T.seats.forEach(function (c) { if (c) a.push(c); }); }); return a.concat(P.stock); }
    function near(e) {
      if (inside(P.basket, e, 14)) return P.stock[P.stock.length - 1] || null;
      let b = null, bd = 0; all().forEach(function (c) { if (!c.tube) return; const q = c.getBoundingClientRect(), d = Math.hypot(q.left + q.width / 2 - e.clientX, q.top + q.height / 2 - e.clientY); if (d < Math.max(30, q.width * .75) && (!b || d < bd)) { b = c; bd = d; } }); return b;
    }
    function hold(c) { if (held) held.classList.remove("held"); held = c; if (c) c.classList.add("held"); P.root.classList.toggle("w26-aim", !!c); }
    // 놓을 곳: 가장 가까운 튜브 또는 바구니
    function where(e) {
      if (inside(P.basket, e, 22)) return "basket";
      let b = null, bd = 0; P.ts.forEach(function (T) { if (!inside(T.root, e, 26)) return; const q = T.root.getBoundingClientRect(), d = Math.hypot(q.left + q.width / 2 - e.clientX, (q.top + q.height / 2 - e.clientY) * 1.4); if (!b || d < bd) { b = T; bd = d; } }); return b;
    }
    function moveTo(c, to, from) {
      const src = c.tube;
      if (!to || to === src || (to === "basket" && !src) || (to !== "basket" && to.full())) { if (from) fly(c, from); if (!to || (to !== "basket" && to !== src && to.full())) P.shake(); return false; }
      if (src) src.take(c); else P.stock.splice(P.stock.indexOf(c), 1);
      if (to === "basket") { P.store(c, from); sfx("m_wood", 0.6); } else { to.put(c, from); again(to.root, "w26-dip"); sfx("pop", 0.8); }
      check(); return true;
    }
    function check() {
      const a = counts(P.ts); eqSum(a, P.lean());
      if (even(a) && a[0] > 0) return win(a[0]);
      told = true; const my = ++tries; heard(tok).then(function () { if (phase === "go" && my === tries && !drag) { say("아직 똑같지 않아. 다시 맞춰 봐!", "still"); P.dog("think"); } });
    }
    // 골라 둔 과자가 있으면 누른 튜브(바구니)로 보낸다
    function drop(e) { if (!held) return false; const c = held, to = where(e), f = c.getBoundingClientRect(); hold(null); return !!to && to !== (c.tube || "basket") && (moveTo(c, to, f), true); }
    P.on = function (e) {
      if (phase === "wait") { P.shake(); return; } if (phase !== "go") { bump(P, e); return; }
      const c = near(e); if (!c) { if (!drop(e)) bump(P, e); return; }
      e.preventDefault(); const z = c.getBoundingClientRect(); drag = { c: c, id: e.pointerId, x: e.clientX, y: e.clientY, far: false, ghost: null, z: z }; sfx("tick", 0.4);
      try { P.root.setPointerCapture(e.pointerId); } catch (x) {}
    };
    P.root.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.far && Math.hypot(dx, dy) > 8) { drag.far = true; hold(null); const g = img(r.ck, "w26-drag", ""), b = P.root.getBoundingClientRect(); g.style.width = g.style.height = px(drag.z.width); g.style.left = px(drag.z.left - b.left); g.style.top = px(drag.z.top - b.top); P.root.appendChild(g); drag.ghost = g; drag.c.classList.add("away"); P.root.classList.add("w26-aim"); }
      if (drag.far) { drag.ghost.style.transform = "translate(" + px(dx) + "," + px(dy) + ") scale(1.25)"; const to = where(e); P.ts.forEach(function (T) { T.root.classList.toggle("over", T === to && T !== drag.c.tube); }); }
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) {
      P.root.addEventListener(t, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; P.ts.forEach(function (T) { T.root.classList.remove("over"); }); P.root.classList.remove("w26-aim");
        if (!g.far) { if (t === "pointerup" && phase === "go") { const same = held === g.c; if (!drop(e) && !same) hold(g.c); } return; }
        const f = g.ghost.getBoundingClientRect(); g.ghost.remove(); g.c.classList.remove("away");
        moveTo(g.c, t === "pointerup" && phase === "go" ? where(e) : g.c.tube || "basket", f);
      });
    });
    // 깨닫는 순간: 반 박자 멈춤 → 튜브가 나란히 수평 → 깃발이 펴지고 기차가 떠난다
    async function win(a) {
      phase = "done"; hold(null); P.root.classList.remove("w26-live"); P.dog("wow"); await after(650, tok);
      if (talking()) line.pause();
      P.root.classList.add("w26-flat"); eqMul(a, n); P.flag.open(a + " × " + n); sfx("unlock", 0.8); burst(P.flag.root, 12, [r.ck]);
      if (a === r.k) say(a + "개씩 " + n + "묶음! " + a + " × " + K.josa(n, "이야!", "야!"), "go" + a + n); else say("모두 똑같아! 곱셈 하나로 써!", "goany");
      P.ron("pull"); P.dog("cheer"); sfx("whistle", 0.35); await after(700, tok); await P.leave(tok); if (tok !== scene) return;
      sfx("sparkle", 0.6); await rest(200, tok); button("눈으로 맞히기 →", "primary", look);
    }
  }
  function root0(P) { P.root.classList.add("w26-seats"); }

  /* 2: 눈으로 맞히기 — 모두 k개씩 만들려면? */
  function look() {
    const q = R().look, k = q.k, n = q.t.length, tok = enter(1, "look"), P = makeTrain(q.t, k, R().ck);
    const ask = "모두 " + k + "개씩 만들려면?"; let busy = false; const btns = [];
    say(ask, "ask" + k); P.dog("think"); P.on = function (e) { bump(P, e); };
    ["그대로", "1개 더", "1개 빼기"].forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) return; busy = true;
        if (i !== q.fix) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w26-dim"); });
          say("자리에 하나씩 맞춰 보자!", "fit"); P.dog("point"); sfx("m_wood", 0.4); await after(500, tok);
          await showSeats(P, tok); await rest(700, tok);
          busy = false; say(ask, "ask" + k); P.dog("think"); btns.forEach(function (x) { x.classList.remove("w26-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7);
        const T = P.ts.find(function (x) { return x.count() !== k; });
        if (T) {
          P.root.classList.add("w26-seats"); P.lean(); await after(700, tok);
          const from = i === 1 ? P.stock.pop() : T.last(), f = from.getBoundingClientRect();
          if (i === 1) T.put(from, f); else { T.take(from); P.store(from, f); } again(T.root, "w26-dip"); sfx("pop", 0.8); await after(450, tok); P.lean(); await after(350, tok);
        }
        await heard(tok); P.root.classList.add("w26-flat"); say("맞아! 모두 똑같이 들었어!", "right"); eqMul(k, n); P.flag.open(k + " × " + n); P.dog("cheer"); P.ron("pull"); sfx("sparkle", 0.6); burst(P.flag.root, 12, [R().ck]);
        await rest(1100, tok); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }
  // 튜브마다 k칸 자리를 겹쳐 보인다. 빈칸은 반짝이고 넘친 과자는 들썩인다
  async function showSeats(P, tok) {
    P.root.classList.add("w26-seats", "w26-tell");
    for (const T of P.ts) { again(T.root, "w26-dip"); sfx("note_marimba", 0.6); await after(330, tok); }
    lean(P.ts, P.k); P.ts.forEach(function (T) { if (T.count() > T.k) T.last().classList.add("extra"); }); if (!even(counts(P.ts))) sfx("m_hollow", 0.6); await after(700, tok);
  }

  /* 3: 견주기 — 곱셈 하나로 쓸 수 있는 줄은? 위쪽·아래쪽 두 줄(눕힌 휴대폰은 왼쪽·오른쪽) */
  function duo() {
    const q = R().duo, k = q.k, n = q.a.length, tok = enter(2, "duo"), ck = R().ck, root = el("div", "w26-pool w26-two"), ex = k + " × " + n;
    const dough = img(DOUGH.think, "why-dog w26-dough", "도우"), ron = img(RON.sit, "why-dog small w26-dron", "로니"); root.appendChild(dough); root.appendChild(ron);
    const L = [q.a, q.b].map(function (list, i) {
      const card = el("div", "w26-lane"), ts = list.map(function (v) { return makeTube(k, v, ck); }), flag = makeFlag(), ropes = ts.slice(1).map(function () { return el("i", "w26-rope"); });
      const name = el("span", "w26-lname"); card.appendChild(name); ropes.forEach(function (x) { card.appendChild(x); }); card.appendChild(flag.root); ts.forEach(function (T, j) { card.appendChild(T.root); T.root.style.setProperty("--i", j); }); root.appendChild(card);
      return { root: card, name: name, ts: ts, flag: flag, ropes: ropes, k: k };
    });
    stage.appendChild(root); const btns = []; cur = { fit: fit };
    function fit() {
      const z = size(), W = z[0], H = z[1], wide = W >= 640, short = H < 260, D = short ? H * .42 : wide ? Math.min(H * .4, 200) : Math.min(H * .21, W * .32), up = short ? 0 : wide ? Math.min(100, D * .55) : 0, bank = D - up, B = short ? 0 : pool(bank) + (wide ? 6 : 4); if (short) pool(D);
      dough.style.width = dough.style.height = px(D); dough.style.top = px(-up); dough.style.left = px(short ? 0 : wide ? W * .02 : W * .1); const rd = D / 1.85; ron.style.width = ron.style.height = px(rd); ron.style.top = px(bank - rd + 2); ron.style.left = px(short ? D * .85 : wide ? W * .02 + D * 1.02 : W * .9 - rd);
      const lx = short ? D * .85 + rd + 6 : 0, LW = W - lx, side = short, gap = wide ? 10 : 8, A = H - B - (side ? 0 : gap);
      // 줄마다 몇 개씩 놓을지(rows)와 튜브 크기 t
      const oneRow = (wide && !short) || q.two, rows = [0, 1].map(function (i) { return oneRow ? (q.two && i ? [2, 2] : [n]) : (n === 3 ? [2, 1] : [2, 2]); }), wave = !wide && q.two, tall = wave ? 1.4 : 1;   // 휴대폰의 한 줄은 물결처럼 살짝 엇갈려 튜브를 키운다
      let head = 0; const m = wide ? 16 : 6;
      const lw = side ? (LW - gap) / 2 : LW, nr = rows[0].length + rows[1].length, TA = TUBE.asp * 1.06, max = Math.max(rows[0][0], rows[1][0]);
      let fw, t; if (wide) { fw = side ? lw * .2 : Math.min(lw * .17, 170); t = Math.min((lw - m * 2 - fw) / (max * 1.06), side ? (H - 34) / (Math.max(rows[0].length, rows[1].length) * TA) : (A - 20) / (nr * TA), 250); }
      else if (q.two) { t = Math.min((lw - m * 2) / ((max - 1) * .87 + 1), (A - 128) / ((tall + 2) * TA)); head = Math.min(92, (A - 16 - t * TA * (tall + 2)) / 2); fw = head + 2; }
      else { fw = n === 3 ? 0 : Math.min(lw * .27, 100); t = Math.min((lw - m * 2 - fw) / 2.08, (A - 16) / (nr * TA), 200); if (!fw) fw = Math.min(t * .95, A / 4); }
      const names = side ? ["왼쪽", "오른쪽"] : ["위쪽", "아래쪽"]; root.classList.toggle("side", side); L.forEach(function (c, i) { c.name.textContent = names[i]; if (btns[i]) btns[i].textContent = names[i]; });
      const base = H - 12; let y = side ? 12 : B;
      const tallOf = function (i) { return side ? base : (oneRow && nr === 3 ? head + 8 + (A - head * 2 - 16) * (i ? 2 : tall) / (tall + 2) : A / 2); };
      if (wide) fw = Math.min(fw, (Math.min(tallOf(0), tallOf(1)) - 16) / FLAG.asp);   // 깃발이 카드 밖으로 나가지 않게
      L.forEach(function (c, i) {
        const rr = rows[i], lh = tallOf(i), th = t * TUBE.asp, pitch = Math.min((lh - head - 6) / rr.length, th * 1.22), yy = head + (lh - head) / 2 - pitch * (rr.length - 1) / 2; let j = 0;
        c.root.style.left = px(side ? lx + i * (lw + gap) : 0); c.root.style.top = px(y); c.root.style.width = px(lw); c.root.style.height = px(lh); if (!side) y += lh + gap; c.root.style.setProperty("--t", px(t)); c.root.style.setProperty("--th", px(th));
        const free = lw - m * 2 - ((!wide && q.two) || (n === 3 && !oneRow) ? 0 : fw), up1 = wave && !i, step = up1 ? (free - t) / (rr[0] - 1) : Math.min(free / rr[0], t * 1.3), x0 = m + (free - step * (rr[0] - 1)) / 2, pts = [];
        rr.forEach(function (cnt, a) { for (let b = 0; b < cnt; b++) { const T = c.ts[j++], X = x0 + (a % 2 && cnt > 1 ? cnt - 1 - b : b) * step, Y = yy + a * pitch + (up1 ? (b % 2 ? .19 : -.19) * th : 0); pts.push([X, Y]); T.root.style.transform = "translate(" + px(X - t / 2) + "," + px(Y - th * TUBE.loop) + ")"; } });
        c.ropes.forEach(function (o, b) { const p = pts[b], v = pts[b + 1]; o.style.width = px(Math.hypot(v[0] - p[0], v[1] - p[1])); o.style.transform = "translate(" + px(p[0]) + "," + px(p[1]) + ") rotate(" + Math.atan2(v[1] - p[1], v[0] - p[0]).toFixed(4) + "rad) translateY(-50%)"; });
        if (!wide && q.two) c.flag.box(lw - fw - 8, head + 5 - fw * FLAG.asp, fw); else if (n === 3 && !oneRow) c.flag.box(Math.min(x0 + step - fw * .3, lw - fw - 5), yy + pitch + th * .5 - fw * FLAG.asp, fw); else c.flag.box(lw - fw - m * .6, (lh - fw * FLAG.asp) / 2, fw);
      });
    }
    fit();
    const which = ex + (n === 4 ? "로" : "으로") + " 쓸 수 있는 쪽은?"; let busy = false;
    eqMul(k, n); say(which, "which" + k + n);
    root.addEventListener("pointerdown", function (e) { bump({ ts: L[0].ts.concat(L[1].ts), shake: function () { sfx("poke", 0.3); } }, e); });
    [L[0].name.textContent, L[1].name.textContent, "둘 다"].forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) return; busy = true;
        if (i !== q.right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w26-dim"); }); say("자리에 하나씩 맞춰 보자!", "fit"); pose(dough, "point"); await after(400, tok);
          for (const c of L) await showSeats(c, tok); await rest(700, tok);
          busy = false; say(which, "which" + k + n); pose(dough, "think"); btns.forEach(function (x) { x.classList.remove("w26-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); L.forEach(function (c) { c.root.classList.add("w26-seats"); lean(c.ts, k); });
        const win = q.right === 2 ? L : [L[q.right]], lose = q.right === 2 ? null : L[1 - q.right];
        await heard(tok); win.forEach(function (c) { c.root.classList.add("win", "w26-flat"); c.flag.open(ex); burst(c.flag.root, 9, [ck]); }); pose(dough, "cheer"); ron.src = RON.cheer; ron.classList.add("cheer"); sfx("sparkle", 0.6);
        if (!lose) { say("두 줄로 놓아도 똑같이 들었어!", "both"); await rest(1100, tok); }
        else {
          const few = lose.ts.find(function (T) { return T.count() < k; }), many = lose.ts.find(function (T) { return T.count() > k; });
          await after(700, tok); if (many) say("전체 수는 같아도 이대로는 못 써!", "total"); else say("하나가 모자라서 이대로는 못 써!", "short"); pose(dough, "point"); await rest(900, tok);
          // 보여 주기: 하나만 옮기거나 채우면 그 줄도 같아진다
          let c, f; if (many) { say("하나만 옮기면 똑같아져!", "move1"); await after(700, tok); c = many.last(); f = c.getBoundingClientRect(); many.take(c); } else { say("하나만 채우면 똑같아져!", "fill1"); await after(700, tok); c = img(ck, "w26-ck", "과자"); f = ron.getBoundingClientRect(); }
          few.put(c, f); again(few.root, "w26-dip"); sfx("pop", 0.8); await after(450, tok); lean(lose.ts, k); await after(400, tok);
          lose.root.classList.add("w26-flat", "win"); lose.flag.open(ex); sfx("sparkle", 0.5); pose(dough, "cheer"); await rest(900, tok);
        }
        button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R(), n = r.play.length; enter(3, "say"); const P = makeTrain(r.play.map(function () { return r.k; }), r.k, r.ck, { low: true });
    root0(P); P.root.classList.add("w26-flat"); P.flag.open(r.k + " × " + n); P.dog("think"); P.ron("pull");
    const sum = r.play.map(function () { return r.k; }).join(" + "); K.setEq([sum, "=", [r.k + " × " + n, "ten"]]); eq.classList.add(n > 4 ? "w26-xlong" : "w26-longer"); say("왜 그럴까? 말해 줘!", "tell");
    P.on = function (e) { bump(P, e); };
    actions.appendChild(el("p", "why-note w26-note", "어른에게: “똑같이 들어 있어야 곱셈 하나로 쓸 수 있어!”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const a = el("a", "why-btn w26-map", "지도로"); a.href = "./"; actions.appendChild(a); K.finish(); P.fit();
  }

  intro();
})();
