/* 36주: 곱셈표는 네모. 과자가 줄 맞춰 놓인 쟁반을 빙글 돌리면 한 줄에 몇 개씩과 몇 줄이 서로 바뀌고 과자 수는 그대로다.
   그 네모 둘이 곱셈표의 두 칸에 앉아 있고, 천 곱셈표를 모서리끼리 반으로 접으면 짝 칸이 딱 만난다.
   순서: 만지기(돌리기 → 표에서 칸 찾기 → 접기) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w36\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 36, voice: "voice/w36/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp", both: "art/w22-dough-both.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", push: "art/w24-ronnie-push.webp", count: "art/w23-ronnie-count.webp?v=2", peek: "art/w18-ronnie-peek.webp", cheer: "art/w15-ronnie-wow.webp" };
  const FLOWER = "art/w24-cookie-flower.webp", HEART = "art/cookie-heart.webp", BONE = "art/cookie-bone.webp", MINT = "art/w07-cookie-mint.webp", PAW = "art/w02-paw.webp";
  const DY = {}; DY[BONE] = -.19; DY[HEART] = DY[MINT] = -.045;   // 그림 위쪽이 비어 있는 만큼 올려서 칸 한가운데에 놓는다
  // 한 판: play = [한 줄에 몇 개, 몇 줄], look = 돌리면 몇 개?(또는 돌려도 모양이 같은 것), duo = 더 많은 쪽(right: 0 앞, 1 뒤, 2 같아)
  const ROUNDS = [
    { ck: FLOWER, play: [3, 4], look: { t: [2, 5], opts: [7, 25, 10] }, duo: { a: [5, 3], b: [5, 2], right: 0 } },
    { ck: HEART, play: [2, 5], look: { t: [5, 3], opts: [15, 8, 20] }, duo: { a: [3, 4], b: [4, 3], right: 2 } },
    { ck: MINT, play: [5, 3], look: { shapes: [[4, 3], [4, 4], [2, 4]], right: 1 }, duo: { a: [3, 5], b: [4, 4], right: 1 } },
    { ck: BONE, play: [4, 4], look: { t: [3, 4], opts: [16, 12, 7] }, duo: { a: [2, 5], b: [3, 4], right: 1 } }
  ];
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), [FLOWER, HEART, BONE, MINT, PAW, "art/w16-pan.webp", "art/w10-tile.webp", "art/w18-cloth.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function mul(t, ask) { return t[0] + " × " + t[1] + " = " + (ask ? "?" : t[0] * t[1]); }
  function swap(t) { return [t[1], t[0]]; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w36-eq"; stage.classList.add("w36-stage", "w36-" + m); return scene; }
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
  function chips(a, b, big) { eq.textContent = ""; eq.appendChild(el("span", "w36-chip l", a)); if (b) eq.appendChild(el("span", "w36-chip r" + (big ? " big" : ""), b)); }
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }
  function pose(d, set, name) { if (d.dataset.pose === name) return; d.dataset.pose = name; d.src = set[name]; d.classList.toggle("cheer", name === "cheer"); }

  // 내용물은 떠 있어서(absolute) 무대 크기를 바꾸지 않는다. 몇 px 차이로는 다시 맞추지 않는다
  let last = [0, 0];
  function size() { return (last = [stage.clientWidth, stage.clientHeight]); }
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  function flat() { return window.innerHeight <= 480 && window.innerWidth >= 640; }   // 가로로 눕힌 휴대폰: 글은 왼쪽 위, 단추는 오른쪽
  function put(n, x, y, w, h) { const s = n.style; s.left = px(x); s.top = px(y); s.width = px(w); s.height = px(h == null ? w : h); }

  /* 과자 쟁반: 한 줄에 n개씩 m줄. 돌아도 과자는 늘 바로 서 있다. 쟁반은 정사각 자리(한 변 = 긴 쪽) 한가운데에서 돈다 */
  function makeTray(t, ck, opt) {
    opt = opt || {};
    const n = t[0], m = t[1], root = el("div", "w36-spin"), pan = el("div", "w36-pan"), cks = [], T = { root: root, pan: pan, cks: cks, t: t, turned: false };
    pan.setAttribute("aria-label", "과자 쟁반, 한 줄에 " + n + "개씩 " + m + "줄"); root.appendChild(pan); root.style.setProperty("--n", n); root.style.setProperty("--m", m);
    for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) { const k = img(ck, "w36-ck", "과자"); k.style.setProperty("--dy", DY[ck] || 0); k.style.setProperty("--c", c); k.style.setProperty("--r", r); pan.appendChild(k); cks.push(k); }
    const across = el("b", "w36-lab n"), down = el("b", "w36-lab m"); if (opt.labels) { root.appendChild(across); root.appendChild(down); }
    T.side = Math.max(n, m) + .56;
    T.now = function () { return T.turned ? swap(t) : t; };
    T.name = function (pop) {
      if (!opt.labels) return; const q = T.now(); across.textContent = q[0] + "개"; down.textContent = q[1] + "줄"; root.style.setProperty("--w", q[0]); root.style.setProperty("--h", q[1]); root.classList.remove("w36-spinning");
      if (pop) { again(across, "w36-in"); again(down, "w36-in"); }
    };
    T.angle = function (deg) { root.style.setProperty("--a", deg.toFixed(1) + "deg"); root.classList.toggle("w36-spinning", deg % 90 !== 0); };
    T.size = function (u, x, y) { root.style.setProperty("--u", px(u)); put(root, x, y, T.side * u); };
    // 90도로 자리 잡는다. dir = 도는 쪽
    T.settle = function (on, dir) { T.turned = on; T.dir = dir || T.dir || 1; T.angle(on ? 90 * T.dir : 0); root.classList.add("w36-spinning"); };
    // 지금 보이는 줄대로 묶는다(돌리면 줄이 달라진다)
    T.rows = function () {
      const q = T.now(), o = []; for (let r = 0; r < q[1]; r++) o.push([]);
      cks.forEach(function (k, i) { const c = i % n, r = Math.floor(i / n); o[T.turned ? (T.dir > 0 ? c : n - 1 - c) : r].push(k); }); return o;
    };
    T.beat = async function (tok, gap) { const o = T.rows(); for (let i = 0; i < o.length; i++) { if (tok !== scene) return; o[i].forEach(function (k) { again(k, "w36-hop"); }); sfx("note_marimba", 0.6); await after(gap || 330, tok); } };
    T.count = function () { T.uncount(); const b = el("b", "w36-count", n * m + "개"); root.appendChild(b); again(b, "w36-in"); };
    T.uncount = function () { const b = root.querySelector(".w36-count"); if (b) b.remove(); };
    T.nudge = function () { again(root, "w36-nudge"); sfx("poke", 0.4); };
    T.name(); return T;
  }

  function panFit(T, w, h) { return Math.min(w / (T.t[0] + .56), h / (T.t[1] + .56)); }   // 쟁반이 w × h 에 꼭 맞는 --u

  function dogs(root) {
    const d = img(DOUGH.sit, "why-dog w36-dough", "도우"), r = img(RON.sit, "why-dog small w36-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r);
    return { dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, put: function (D, xl, xr, H) { const q = D / 1.95; put(d, xl, H - D, D); put(r, xr - q, H - q, q); }, mid: function (r) { root.classList.toggle("w36-ronleft", !!r); } };
  }
  // 강아지 자리와 물건 자리 나누기. 돌려받는 것 = 물건이 쓸 수 있는 칸 [x, y, w, h]
  function split(D, minDog) {
    const z = size(), W = z[0], H = z[1];
    if (flat()) { const L = Math.min(270, W * .35), d = Math.min(H * .5, 160); D.put(d, 6, 6 + d + d / 1.95, H); D.mid(true); return [L + 8, 4, W - L - 8 - 190, H - 8, W, H]; }
    if (W >= 640) { const d = Math.min(H * .66, W * .25, 290); D.put(d, 0, W - 4, H - 4); D.mid(false); return [d - 6, 6, W - d - d / 1.95 - 6, H - 14, W, H]; }
    const d = Math.max(minDog || 100, Math.min(H * .3, 210)); D.put(d, W * .06, W * .92, H); D.mid(false); return [0, 0, W, H - d - 4, W, H];
  }

  /* 쟁반 하나짜리 장면 */
  function makeRoom(t, ck, opt) {
    const root = el("div", "w36-room"), T = makeTray(t, ck, { labels: true }); root.appendChild(T.root); T.room = root; T.dogs = dogs(root); stage.appendChild(root);
    T.fit = function () {
      const b = split(T.dogs), top = .72, foot = .62, lead = 1.02, s = T.side, wide = b[2] >= 640 * .5 && b[4] >= 640;
      const u = Math.min((b[2] - 6) / (s + lead + (wide ? .3 : .1)), (b[3] - 6) / (s + top + foot), 118); T.u = u;
      T.size(u, b[0] + (b[2] - (s + lead) * u) / 2 + lead * u, b[1] + (b[3] - (s + top + foot) * u) / 2 + top * u); if (opt && opt.fit) opt.fit();
    };
    T.on = null; root.addEventListener("pointerdown", function (e) { if (T.on && e.isPrimary !== false) T.on(e); });
    cur = T; T.fit(); return T;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const t = R().play, title = el("p", "why-title w36-title", "왜 그럴까?"); enter(-1, "intro"); title.appendChild(el("b", "", "곱셈표는 네모"));
    const T = makeRoom(t, R().ck); sceneBox.appendChild(title);
    T.dogs.dough("point"); T.dogs.ron("sit"); T.on = function (e) { if (inside(T.root, e, 0)) T.nudge(); };
    button("시작!", "primary", function () { title.remove(); sfx("bark_roni", 0.6); play(); });
  }

  /* 1-가: 만지기 — 쟁반을 잡고 빙글 돌린다(끌거나 톡) */
  function play() {
    const t = R().play, same = t[0] === t[1], tok = enter(0, "play"), T = makeRoom(t, R().ck); let phase = "wait", drag = null, told = 0;
    const paw = img(PAW, "w36-paw", ""); chips(mul(t)); T.dogs.ron("count"); say("한 줄에 " + t[0] + "개씩, " + t[1] + "줄이야!", "row_" + t[0] + t[1]);
    after(500, tok).then(function () { return T.beat(tok, 420); }).then(function () { return heard(tok); }).then(function () {
      phase = "turn"; T.root.classList.add("hint"); T.root.appendChild(paw); T.dogs.dough("point"); T.dogs.ron("push"); say("쟁반을 빙글 돌려 봐!", "turn");
    });
    function at(e) { const r = T.root.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 57.2958; }
    T.on = function (e) {
      if (phase === "wait") { if (inside(T.root, e, 0)) T.nudge(); return; }
      if (phase !== "turn") { if (inside(T.root, e, 0)) T.nudge(); return; }
      if (!inside(T.root, e, 10)) { T.nudge(); return; }
      e.preventDefault(); drag = { id: e.pointerId, a: at(e), sum: 0, x: e.clientX, y: e.clientY, far: 0 }; T.root.classList.remove("hint"); paw.remove(); T.room.classList.add("w36-hand"); sfx("tick", 0.5); try { T.room.setPointerCapture(e.pointerId); } catch (x) {}
    };
    T.room.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return; const a = at(e); let d = a - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360; drag.a = a; drag.sum = Math.max(-100, Math.min(100, drag.sum + d)); drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); if (drag.far > 8) T.angle(drag.sum);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ty) {
      T.room.addEventListener(ty, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; T.room.classList.remove("w36-hand"); if (phase !== "turn") return;
        if (ty === "pointerup" && g.far <= 8) { turned(1); return; }
        if (ty === "pointerup" && Math.abs(g.sum) >= 40) { turned(g.sum > 0 ? 1 : -1); return; }
        T.settle(false); sfx("m_wood", 0.5); setTimeout(function () { if (tok === scene && phase === "turn" && !drag) { T.name(); T.root.classList.add("hint"); } }, calm ? 20 : 480);
        const my = ++told; heard(tok).then(function () { if (phase === "turn" && !drag && my === told) say("조금만 더 해 봐!", "bit"); });
      });
    });
    async function turned(dir) {
      phase = "done"; T.settle(true, dir); sfx("whirl", 0.6); T.dogs.dough("wow"); T.dogs.ron("sit"); await after(620, tok); sfx("m_wood", 0.7); again(T.root, "w36-land"); T.name(true); await rest(500, tok);
      const q = swap(t);
      if (same) say("우아, 돌려도 똑같은 모양이야!", "t_44"); else say("돌리니까 " + q[0] + "개씩 " + q[1] + "줄이 됐어!", "t_" + q[0] + q[1]);
      await after(500, tok); await T.beat(tok, 420); await rest(500, tok);
      // 깨닫는 순간 하나: 과자 수는 그대로
      T.count(); say("과자 수는 그대로야!", "keep"); chips(mul(t), mul(q), true); sfx("sparkle", 0.7); burst(T.pan, 12, [R().ck]); T.dogs.dough("cheer"); T.dogs.ron("cheer"); await rest(900, tok); button("곱셈표에 올리기 →", "primary", table);
    }
  }

  /* 천 곱셈표: 6 × 6 칸(첫 줄·첫 칸은 머리글). 왼쪽 아래 반쪽은 모서리끼리 접힌다 */
  function makeBoard(ck) {
    const root = el("div", "w36-board"), base = el("div", "w36-face base"), flap = el("div", "w36-flap"), front = el("div", "w36-face front"), back = el("div", "w36-face back"), line2 = el("div", "w36-face line"), B = { root: root, flap: flap, cells: {}, backs: {}, halves: {} }; let flatten = 0;
    function cloth() { return img("art/w18-cloth.webp", "w36-cloth"); }
    function cell(c, r) {
      const head = !c || !r, k = el(head ? "b" : "div", (head ? "w36-head " + (r ? "m" : c ? "n" : "x") : "w36-tile")), v = c && r ? c * r : c || r || "×"; k.textContent = v; k.style.setProperty("--c", c); k.style.setProperty("--r", r);
      if (!head) { k.dataset.c = c; k.dataset.r = r; k.setAttribute("role", "button"); k.setAttribute("aria-label", "한 줄에 " + c + "개씩 " + r + "줄, " + v); } return k;
    }
    base.appendChild(cloth()); front.appendChild(cloth()); back.appendChild(cloth());
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
      const k = cell(c, r); if (c && r) B.cells[c + "," + r] = k; (c === r ? line2 : c > r ? base : front).appendChild(k);
      if (c > r) { const b = cell(c, r); b.setAttribute("aria-hidden", "true"); b.removeAttribute("role"); back.appendChild(b); B.backs[c + "," + r] = b; }   // 접힌 뒤 (c, r) 자리에 겹쳐 앉는 뒷면
      // 접는 선 위의 칸은 접는 동안만 반쪽 셋(밑판·앞면·뒷면)으로 바뀌어 천과 함께 접힌다
      if (c === r) [base, front, back].forEach(function (f, i) { const h = cell(c, r); h.classList.add("w36-half"); if (i === 1) h.classList.add("low"); h.setAttribute("aria-hidden", "true"); h.removeAttribute("role"); delete h.dataset.c; delete h.dataset.r; f.appendChild(h); (B.halves[c] = B.halves[c] || []).push(h); if (i === 2) B.backs[c + "," + r] = h; });
    }
    flap.appendChild(front); flap.appendChild(back); root.appendChild(base); root.appendChild(flap); root.appendChild(line2);
    const over = el("div", "w36-over"); root.appendChild(over);
    B.fold = function (deg) { flap.style.setProperty("--f", deg.toFixed(1) + "deg"); root.classList.toggle("see", deg > 92 && deg < 170); clearTimeout(flatten); if (deg) root.classList.add("folding"); else flatten = setTimeout(function () { root.classList.remove("folding"); }, calm ? 20 : 690); };
    B.light = function (t) { B.at(t).classList.add("lit"); if (t[0] === t[1]) B.halves[t[0]].forEach(function (h) { h.classList.add("lit"); }); };
    B.at = function (t) { return B.cells[t[0] + "," + t[1]]; };
    B.tileAt = function (e) { return Object.values(B.cells).find(function (k) { return inside(k, e, 0); }); };
    // 그 칸이 뜻하는 네모(가로 c칸, 세로 r줄)를 과자로 채워 보인다
    B.rect = async function (t, tok, gap) {
      B.unrect(); const box = el("div", "w36-rect"); box.style.setProperty("--w", t[0]); box.style.setProperty("--h", t[1]); over.appendChild(box);
      for (let r = 1; r <= t[1]; r++) { for (let c = 1; c <= t[0]; c++) { const k = img(ck, "w36-drop", "과자"); k.style.setProperty("--dy", DY[ck] || 0); k.style.setProperty("--c", c); k.style.setProperty("--r", r); k.style.setProperty("--i", c); box.appendChild(k); } sfx("pop", 0.45); await after(gap, tok); }
      const b = el("b", "w36-tag", t[0] * t[1] + "개"); box.appendChild(b); again(b, "w36-in"); return box;
    };
    B.unrect = function () { over.textContent = ""; };
    B.nudge = function (n) { again(n || root, "w36-nudge"); sfx("poke", 0.4); };
    return B;
  }

  /* 1-나: 곱셈표에서 돌린 쟁반의 칸을 찾고, 표를 반으로 접어 본다 */
  function table() {
    const t = R().play, q = swap(t), same = t[0] === t[1], tok = enter(0, "table"), root = el("div", "w36-room"), B = makeBoard(R().ck); root.appendChild(B.root);
    const mini = makeTray(q, R().ck), sign = el("div", "w36-mini"); sign.appendChild(mini.root); root.appendChild(sign); const D = dogs(root); stage.appendChild(root);
    let phase = "wait", drag = null, miss = 0, told = 0; cur = { fit: fit };
    // 작은 쟁반을 w × h 자리 한가운데에 되도록 크게
    function putMini(x, y, w, h) { const u = Math.min(panFit(mini, w, h), 64), s = mini.side * u; mini.size(u, (w - s) / 2, (h - s) / 2); put(sign, x, y, w, h); }
    function fit() {
      const z = size(), W = z[0], H = z[1]; let S, x, y;
      if (flat()) { const b = split(D); S = Math.min(H - 4, b[2]); x = b[0] + (b[2] - S) / 2; y = (H - S) / 2; const s = Math.min(150, (W - x - S - 14)); putMini(W - s, 6, s * .95, Math.min(s * 1.2, H - 12)); }
      else if (W >= 640) { const d = Math.min(H * .6, W * .23, 270); S = Math.min(H - 8, W - d - d / 1.95 - 60, 640); x = d + (W - d - d / 1.95 - S) / 2; y = (H - S) / 2; D.put(d, Math.max(0, x - d - 10), Math.min(W, x + S + 20 + Math.max(d / 1.95, Math.min(190, W - x - S - 20))), H - 4); const s = Math.min(190, W - x - S - 20); putMini(x + S + 20, H * .1, s, s * 1.3); }
      else { S = Math.min(W, H - 96, 430); x = (W - S) / 2; const left = H - S - 6, d = Math.min(left, W * .42, 230); y = Math.max(0, (H - S - d - 6) * .4); D.put(d, 0, W, H); const l = d, r = W - d / 1.95, h = Math.min(H + 46 - y - S, d * 1.35); putMini(l, y + S + 8, r - l - 4, h - 8); }   // 이때는 단추가 없으니 단추 줄 자리까지 쓴다
      B.S = S; root.style.setProperty("--s", px(S / 6)); put(B.root, x, y, S);
    }
    fit(); chips(mul(t), mul(q, true)); D.dough("point"); D.ron("count"); sign.classList.add("off");
    const ask = "돌린 쟁반은 어느 칸일까?", home = B.at(t), pair = B.at(q), top = B.backs[Math.max(t[0], t[1]) + "," + Math.min(t[0], t[1])];   // top = 접히면 위에 오는 짝 칸의 뒷면
    (async function () {
      say("과자를 곱셈표에 올려 볼게!", "put"); await after(700, tok); await B.rect(t, tok, 330); B.light(t); sfx("stamp", 0.6); await rest(1100, tok); B.unrect(); if (same) root.querySelectorAll(".lit").forEach(function (n) { n.classList.remove("lit"); });   // 답이 같은 칸이면 물을 때 불을 끈다
      sign.classList.remove("off"); again(sign, "w36-in"); sfx("pop2", 0.6); D.dough("think"); D.ron("peek"); phase = "find"; B.root.classList.add("ask"); say(ask, "find");
    })();
    async function pick(k) {
      const p = [+k.dataset.c, +k.dataset.r], ok = p[0] === q[0] && p[1] === q[1]; phase = "show"; B.root.classList.remove("ask"); again(k, "w36-hop"); sfx("tap", 0.6); D.ron("sit"); D.dough("point"); await after(200, tok); await B.rect(p, tok, 170);
      if (!ok) {
        again(sign, "w36-nudge"); await heard(tok); say("그 네모는 모양이 달라!", "shape"); await rest(1300, tok); B.unrect(); miss++;
        if (miss >= 2) hint(); D.dough("think"); D.ron("peek"); phase = "find"; B.root.classList.add("ask"); say(ask, "find"); return;
      }
      await rest(350, tok); B.light(t); B.light(q); sfx("correct", 0.7); chips(mul(t), mul(q), true); D.dough("cheer"); D.ron("cheer"); if (same) say("찾았다! 바로 제자리야!", "self"); else say("찾았다! 둘은 짝이야!", "found");
      burst(pair, 8, [R().ck]); await rest(1200, tok); B.unrect(); sign.classList.add("off"); clearHint(); await after(250, tok);
      top.classList.add("lit"); phase = "fold"; paws(); D.dough("point"); D.ron("push"); say("곱셈표를 반으로 접어 봐!", "fold");
    }
    // 두 번 틀리면 머리글(한 줄에 몇 개, 몇 줄)이 들썩여 도와준다
    function hint() { B.root.querySelectorAll(".w36-head").forEach(function (h) { if ((h.classList.contains("n") && +h.textContent === q[0]) || (h.classList.contains("m") && +h.textContent === q[1])) h.classList.add("call"); }); }
    function clearHint() { B.root.querySelectorAll(".call").forEach(function (h) { h.classList.remove("call"); }); }
    const paw = img(PAW, "w36-foldpaw", ""); function paws() { B.root.appendChild(paw); B.root.classList.add("w36-foldhint"); } function nopaws() { paw.remove(); B.root.classList.remove("w36-foldhint"); }
    root.addEventListener("pointerdown", function (e) {
      if (e.isPrimary === false) return; const on = inside(B.root, e, 0), k = on && B.tileAt(e);
      if (phase === "find") { if (k) pick(k); else B.nudge(); return; }
      if (phase === "fold") { if (!inside(B.root, e, 12)) { B.nudge(); return; } e.preventDefault(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, f: 0, far: 0 }; nopaws(); root.classList.add("w36-hand"); sfx("tick", 0.5); try { root.setPointerCapture(e.pointerId); } catch (x) {} return; }
      if (on) B.nudge(k);
    });
    root.addEventListener("pointermove", function (e) { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); drag.f = Math.max(0, Math.min(1, (dx - dy) / (B.S * 1.5))); B.fold(Math.max(Math.acos(1 - 2 * drag.f) * 57.2958 * .75, Math.min(18, drag.far * .15))); });   // 엉뚱한 쪽으로 끌어도 모서리가 조금은 들린다
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ty) {
      root.addEventListener(ty, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; root.classList.remove("w36-hand"); if (phase !== "fold") return;
        if (ty === "pointerup" && (g.far <= 8 || g.f >= .3)) { folded(); return; }
        B.fold(0); sfx("m_paper", 0.4); paw.classList.add("big"); paws(); const my = ++told; heard(tok).then(function () { if (phase !== "fold" || drag || my !== told) return; if (g.f < .04) say("곱셈표를 반으로 접어 봐!", "fold"); else say("조금만 더 해 봐!", "bit"); });
      });
    });
    // 깨닫는 순간 둘: 접히다 말고 반 박자 멈춤(천이 비쳐 두 칸이 다 보인다) → 짝끼리 딱 만난다 → 다시 펴서 확인
    async function folded() {
      phase = "done"; B.fold(Math.abs(t[0] - t[1]) === 1 ? 112 : 120); sfx("m_paper", 0.7); D.dough("wow"); D.ron("sit"); await rest(1150, tok); B.fold(180); sfx("whoosh", 0.5); await after(480, tok);
      sfx("fanfare", 0.5); again(top, "w36-meet"); burst(top, 14, [R().ck]); D.dough("cheer"); D.ron("cheer"); if (same) say("접는 선 위라서, 자기랑 짝이야!", "onself"); else say("짝끼리 딱 만났어!", "meet"); B.root.classList.add("w36-met"); await rest(1700, tok);
      B.root.classList.remove("w36-met"); B.fold(0); sfx("m_paper", 0.6); D.dough("both"); D.ron("sit"); await after(700, tok); again(home, "w36-hop"); again(pair, "w36-hop"); sfx("note_bell", 0.5);
      if (!same) { say("돌려도 같은 수니까, 둘이 짝인 거야!", "why"); await rest(900, tok); }
      phase = "free"; button("눈으로 맞히기 →", "primary", look);
    }
  }

  /* 2: 눈으로 맞히기 — 돌리면 몇 개? / 돌려도 모양이 똑같은 것은? */
  function look() {
    const r = R().look; if (r.shapes) { lookShape(r); return; }
    const t = r.t, q = swap(t), all = t[0] * t[1], tok = enter(1, "look"), T = makeRoom(t, R().ck), ask = "돌리면 과자는 몇 개일까?", btns = []; let busy = false;
    chips(mul(t), mul(q, true)); say(ask, "ask"); T.dogs.dough("think"); T.dogs.ron("peek"); T.on = function (e) { if (inside(T.root, e, 0) && !busy) T.nudge(); };
    r.opts.forEach(function (v) {
      const b = button(v + "개", "", async function () {
        if (busy) return; busy = true;
        if (v !== all) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w36-dim"); }); T.dogs.dough("point"); T.dogs.ron("push"); T.count(); await after(700, tok); T.settle(true, 1); sfx("whirl", 0.5); await after(650, tok); T.name(true); T.dogs.ron("sit"); await heard(tok); say("돌리기만 했지, 더 넣지 않았어!", "only"); await T.beat(tok, 380); await rest(900, tok);
          T.settle(false); sfx("whirl", 0.35); await after(620, tok); T.name(); T.uncount(); busy = false; btns.forEach(function (x) { x.classList.remove("w36-dim"); }); T.dogs.dough("think"); T.dogs.ron("peek"); say(ask, "ask"); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); T.dogs.dough("wow"); T.dogs.ron("push"); T.settle(true, 1); sfx("whirl", 0.5); await after(650, tok); T.name(true); again(T.root, "w36-land"); await T.beat(tok, 260); await rest(200, tok);
        T.count(); chips(mul(t), mul(q), true); say("맞아! 돌려도 수는 똑같아!", "right"); T.dogs.dough("cheer"); T.dogs.ron("cheer"); sfx("sparkle", 0.7); burst(T.pan, 12, [R().ck]); await rest(1000, tok); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }
  function card(t, ck, tag) { const c = { t: t, root: el(tag || "div", "w36-card"), name: el("p", "w36-name", t[0] + " × " + t[1]), tray: makeTray(t, ck) }; c.root.appendChild(c.name); c.root.appendChild(c.tray.root); return c; }
  function putCard(c, x, y, w, h, u, side) {   // side: 이름을 왼쪽에
    put(c.root, x, y, w, h); const s = c.tray.side * u; c.root.classList.toggle("side", !!side);
    if (side) c.tray.size(u, (w - s) / 2 + side / 2, (h - s) / 2); else { const top = c.name.offsetHeight + 8; c.tray.size(u, (w - s) / 2, top + (h - top - s) / 2); }
  }
  // 넓은 화면: 강아지 사이에 세우기와, 강아지를 아래로 내리고 넓게 펴기 중 과자가 더 커지는 쪽
  function spread(D, L, b, whole) {
    const n = L.length, W = b[4], H = b[5], gap = 14, low = Math.min(200, H * .36); let best = null;
    [[b[0], b[2], b[3], 0], [6, W - 12, H - low - 8, low]].forEach(function (a) {
      const w = (a[1] - gap * (n - 1)) / n, u = Math.min.apply(null, L.map(function (c) { return whole ? Math.min((w - 22) / c.tray.side, (a[2] - 72) / c.tray.side) : panFit(c.tray, w - 22, a[2] - 72); }).concat(96));
      if (!best || u > best.u) best = { u: u, w: w, x: a[0], h: a[2], low: a[3] };
    });
    const tall = Math.max.apply(null, L.map(function (c) { return whole ? c.tray.side : c.t[1] + .56; })), h = Math.min(best.h, tall * best.u + 76), y = best.low ? (best.h - h) / 2 : b[1] + (b[3] - h) / 2;
    if (best.low) D.put(best.low, W * .2, W * .8, H - 4);
    L.forEach(function (c, i) { putCard(c, best.x + i * (best.w + gap), y, best.w, h, best.u); });
  }
  function lookShape(r) {
    const tok = enter(1, "shape"), root = el("div", "w36-room"), L = r.shapes.map(function (t) { return card(t, R().ck, "button"); }), born = Date.now(), ask = "돌려도 모양이 똑같은 건 뭘까?"; let busy = false;
    L.forEach(function (c) { c.root.type = "button"; root.appendChild(c.root); }); const D = dogs(root); stage.appendChild(root); D.dough("think"); D.ron("peek"); cur = { fit: fit };
    function fit() {
      const b = split(D, 110), max = Math.max.apply(null, L.map(function (c) { return c.tray.side; }));
      if (b[4] >= 640 && !flat()) spread(D, L, b, true);
      else { const w = (b[2] - 10) / 2, h = Math.min((b[3] - 10) / 2, w * 1.25), u = Math.min((w - 12) / max, (h - 42) / max), y = (b[3] - h * 2 - 10) / 2; L.forEach(function (c, i) { putCard(c, b[0] + (i === 2 ? w / 2 + 5 : i * (w + 10)), b[1] + y + (i === 2 ? h + 10 : 0), w, h, u); }); }
    }
    fit(); say(ask, "askshape");
    L.forEach(function (c, i) {
      c.root.addEventListener("click", async function () {
        if (busy || (!calm && Date.now() - born < 600) || c.root.disabled) { again(c.tray.root, "w36-nudge"); sfx("poke", 0.3); return; } busy = true; sfx("tap", 0.5); D.dough("point"); D.ron("push"); c.root.classList.add("up"); await after(250, tok);
        c.tray.settle(true, 1); sfx("whirl", 0.5); await after(900, tok); D.ron("sit");
        if (i !== r.right) {
          c.name.textContent = c.t[1] + " × " + c.t[0]; again(c.name, "w36-in"); await heard(tok); say("돌리니까 모양이 달라졌어!", "changed"); await rest(1200, tok); c.tray.settle(false); c.name.textContent = c.t[0] + " × " + c.t[1]; await after(650, tok); c.root.classList.remove("up"); c.root.classList.add("w36-dim"); c.root.disabled = true; busy = false; D.dough("think"); D.ron("peek"); say(ask, "askshape"); return;
        }
        sfx("correct", 0.7); c.root.classList.add("win"); D.dough("wow"); await rest(400, tok); say("가로도 4개, 세로도 4개라서 그래!", "square"); await c.tray.beat(tok, 330); D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(c.tray.pan, 12, [R().ck]); await rest(900, tok); button("하나 더 →", "primary", duo);
      });
    });
  }

  /* 3: 견주기 — 과자가 더 많은 쪽은? */
  function duo() {
    const q = R().duo, tok = enter(2, "duo"), root = el("div", "w36-room w36-two"), L = [card(q.a, R().ck), card(q.b, R().ck)], btns = [], ask = "과자가 더 많은 쪽은 어디일까?"; let busy = false;
    L.forEach(function (c) { root.appendChild(c.root); }); const D = dogs(root); stage.appendChild(root); D.dough("think"); D.ron("peek"); cur = { fit: fit };
    function fit() {
      const b = split(D, 92);
      if (b[4] >= 640 && !flat()) spread(D, L, b, q.right === 2);   // 겹칠 때는 쟁반이 돌 자리가 있어야 한다
      else { const h = (b[3] - 8) / 2, nw = 84, u = Math.min(panFit(L[0].tray, b[2] - nw - 16, h - 12), panFit(L[1].tray, b[2] - nw - 16, h - 12)); L.forEach(function (c, i) { putCard(c, b[0], b[1] + i * (h + 8), b[2], h, u, nw); }); }
    }
    fit(); say(ask, "which");
    root.addEventListener("pointerdown", function (e) { if (!busy) L.forEach(function (c) { if (inside(c.root, e, 0)) { again(c.tray.root, "w36-nudge"); sfx("poke", 0.3); } }); });
    const A = L[0].tray, Bt = L[1].tray;
    // 앞 쟁반을 돌려 뒤 쟁반 위에 겹친다. 비스듬히 비쳐 보이다가 딱 맞물리고, 겹친 과자에 줄마다 불이 켜진다. 있던 자리에는 옅은 자국이 남는다
    let ghost = null;
    async function lay() {
      ghost = A.root.cloneNode(true); ghost.classList.add("w36-ghost"); L[0].root.appendChild(ghost); L[0].root.classList.add("up"); A.settle(true, 1); sfx("whirl", 0.5); await after(800, tok); const a = A.root.getBoundingClientRect(), b = Bt.root.getBoundingClientRect();
      const u = a.width / A.side, x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
      A.root.classList.add("over"); A.root.style.translate = px(x - u * .5) + " " + px(y - u * .5); sfx("whoosh", 0.5); await after(1300, tok);
      A.root.classList.remove("over"); A.root.classList.add("stack"); A.root.style.translate = px(x) + " " + px(y - u * .16); await after(500, tok); sfx("m_wood", 0.7); again(A.root, "w36-land"); await after(300, tok);
      const o = A.rows(); for (let i = 0; i < o.length; i++) { o[i].forEach(function (k) { k.classList.add("pair"); again(k, "w36-hop"); }); sfx("note_marimba", 0.6); await after(260, tok); } await after(300, tok);
    }
    async function back() { A.cks.forEach(function (k) { k.classList.remove("pair"); }); A.root.classList.remove("stack"); A.root.style.translate = ""; await after(650, tok); A.settle(false); await after(600, tok); ghost.remove(); L[0].root.classList.remove("up"); }
    // 두 쟁반의 과자를 하나씩 짝지어 불을 켠다. 남는 과자는 들썩인다
    async function match() {
      root.classList.add("w36-match"); const n = Math.min(A.cks.length, Bt.cks.length);
      for (let i = 0; i < n; i++) { [A, Bt].forEach(function (x) { x.cks[i].classList.add("hi"); again(x.cks[i], "w36-hop"); }); sfx("note_marimba", 0.55); await after(210, tok); }
      await after(250, tok); [A, Bt].forEach(function (x) { x.cks.slice(n).forEach(function (k) { k.classList.add("extra"); }); }); sfx("pop2", 0.7); await after(1100, tok);
    }
    function clean() { root.classList.remove("w36-match"); root.querySelectorAll(".hi,.extra").forEach(function (k) { k.classList.remove("hi", "extra"); }); }
    L.map(function (c) { return c.t[0] + " × " + c.t[1]; }).concat("같아").forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) return; busy = true; const same = q.right === 2;
        if (i !== q.right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w36-dim"); }); D.dough("point"); D.ron("count");
          if (same) { say("돌려서 겹쳐 보자!", "over"); await after(500, tok); await lay(); await rest(500, tok); await back(); } else { say("하나씩 맞춰 보자!", "each"); await after(500, tok); await match(); await rest(400, tok); clean(); }
          busy = false; say(ask, "which"); D.dough("think"); D.ron("peek"); btns.forEach(function (x) { x.classList.remove("w36-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); D.dough("wow"); D.ron("sit"); await heard(tok);
        if (same) { await lay(); say("돌리면 딱 겹쳐! 수가 똑같아!", "same"); await rest(700, tok); await back(); }
        else { await match(); say("맞아! 과자가 남는 쪽이 더 많아!", "more"); L[q.right].root.classList.add("win"); }
        if (same) L.forEach(function (c) { c.root.classList.add("win"); });
        L.forEach(function (c) { const n = el("b", "w36-cnt", c.t[0] * c.t[1] + "개"); c.name.appendChild(n); again(n, "w36-in"); }); D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(L[same ? 0 : q.right].tray.pan, 10, [R().ck]);
        await rest(1200, tok); clean(); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 쟁반을 톡 누르면 돌아간다 */
  function tell() {
    const t = R().play, q = swap(t), a = t[0] + " × " + t[1], tok = enter(3, "say"), T = makeRoom(t, R().ck); let spin = false;
    T.dogs.dough("think"); T.dogs.ron("count"); T.count(); chips(mul(t), mul(q)); say("왜 그럴까? 말해 줘!", "tell");
    T.on = async function (e) { if (!inside(T.root, e, 0)) return; if (spin) { T.nudge(); return; } spin = true; T.settle(!T.turned, 1); sfx("whirl", 0.5); await after(620, tok); T.name(true); spin = false; };
    actions.appendChild(el("p", "why-note w36-note", "어른에게: “" + (t[0] === t[1] ? a + "는 돌려도 똑같은 모양이야!" : "돌려도 과자는 그대로니까 " + t[0] + " × " + K.josa(t[1], "이랑", "랑") + " " + q[0] + " × " + K.josa(q[1], "은", "는") + " 같아!").replace(/ × /g, "\u00a0×\u00a0") + "”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const l = el("a", "why-btn w36-map", "지도로"); l.href = "./"; actions.appendChild(l);
    // 앞 단추를 톡톡 누르던 손에 딸려 나가지 않게: kit 의 새 단추와 같은 0.6초
    const born = Date.now(); let until = born + 600; l.addEventListener("click", function (e) { const now = Date.now(); if (!calm && now < until) { e.preventDefault(); until = Math.min(now + 600, born + 1800); } });
    K.finish(); T.fit();
  }

  intro();
})();
