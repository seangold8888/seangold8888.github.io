/* 37주: 1m는 100cm. 10cm 짧은 자를 열 번 놓은 길이가 돌돌 말린 1m 줄자를 한 번 펼친 길이와 딱 포개진다.
   남은 곳만 짧은 자(또는 1cm 과자)로 재면 1m 20cm = 100cm + 20cm = 120cm.
   모든 가로 길이는 --k(화면 속 10cm)의 배수로만 그린다. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w37\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 37, voice: "voice/w37/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp", walk: "art/w17-dough-walk.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", count: "art/w23-ronnie-count.webp?v=2", peek: "art/w18-ronnie-peek.webp", cheer: "art/w15-ronnie-wow.webp" };
  const PAW = "art/w02-paw.webp", CM = "art/w21-cm.webp", ROPE = "art/w19-rope.webp";
  // 잴 물건: 그림과 그림의 가로·세로, 늘리지 않을 양 끝(l, r), 가운데를 잇는 법
  const OBJ = {
    scarf: { name: "목도리", src: "art/w20-scarf.webp", w: 1000, h: 134, stripe: 1000 / 15 }, bench: { name: "긴 의자", src: "art/w20-bench.webp", w: 1000, h: 192, l: 130, r: 130, mode: "stretch" },
    log: { name: "통나무", src: "art/w20-log.webp", w: 1000, h: 172, l: 34, r: 34, mode: "round" }, bread: { name: "긴 빵", src: "art/w20-bread.webp", w: 1000, h: 157, l: 40, r: 40, mode: "stretch" },
    plank: { name: "널빤지", src: "art/w12-plank.webp", w: 640, h: 46, l: 40, r: 40, mode: "stretch" }, blue: { name: "파란 띠", src: "art/w21-rope-blue.webp", w: 800, h: 108, l: 30, r: 30, mode: "round" },
    cushion: { name: "긴 방석", src: "art/w20-cushion.webp", w: 1000, h: 172, l: 50, r: 50, mode: "stretch" }, rope: { name: "땋은 줄", src: "art/w37-rope.webp", w: 270, h: 61, l: 1, r: 1, mode: "round" }
  };
  // 한 판: 길이는 모두 cm. chunk = 한 번에 놓는 짧은 자 수(0 = 줄자부터), opts = 고를 답, duo = [앞, 뒤, 앞을 m로 부르나, 뒤를 m로 부르나]
  const ROUNDS = [
    { obj: "scarf", len: 120, chunk: 1, opts: [21, 120, 102], look: { obj: "plank", len: 140, opts: [14, 140, 104] }, duo: { a: 110, b: 120, ma: true, mb: false } },
    { obj: "bench", len: 150, chunk: 5, opts: [150, 51, 105], look: { obj: "blue", len: 200, opts: [20, 200, 102] }, duo: { a: 130, b: 130, ma: false, mb: true } },
    { obj: "log", len: 105, chunk: 0, opts: [150, 15, 105], look: { obj: "cushion", len: 108, opts: [180, 18, 108] }, duo: { a: 105, b: 110, ma: true, mb: false } },
    { obj: "bread", len: 230, chunk: 0, opts: [32, 230, 203], look: { obj: "rope", len: 310, opts: [310, 31, 301] }, duo: { a: 200, b: 150, ma: true, mb: false } }
  ];
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), Object.values(OBJ).map(function (o) { return o.src; }), [PAW, CM, ROPE, "art/w21-ruler.webp", "art/w20-ribbon.webp", "art/w20-ribbon-roll.webp", "art/w24-roll.webp", "art/w24-mat-tile.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  // 말이 늦게 나와 다음 말에 끊기지 않게 목소리를 미리 받아 둔다
  "short lay fast ten pull more same in again two left leftcm total upto over r120 r150 r105 r230 look ok which roll longer equal tell".split(" ").forEach(function (n) { const a = new RealAudio(); a.preload = "auto"; a.src = "voice/w37/" + n + ".mp3"; keep.push(a); });
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function cm(n) { return n + "cm"; }
  function meter(n) { const m = Math.floor(n / 100), c = n % 100; return m + "m" + (c ? " " + c + "cm" : ""); }
  function sum(n) { const m = Math.floor(n / 100), c = n % 100; return c ? cm(m * 100) + " + " + cm(c) : new Array(m).fill("100cm").join(" + "); }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w37-eq"; stage.classList.add("w37-stage", "w37-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  let talkEnd = 0;   // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  function say(text, name) { K.say(text, name); talkEnd = Date.now() + 12000; }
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
  // 식 딱지: 문자열은 그대로, [글, 모양]은 색 딱지
  function chips(list) { eq.textContent = ""; eq.classList.toggle("long", list.length > 3); list.forEach(function (p) { eq.appendChild(typeof p === "string" ? el("i", "", p) : el("span", "w37-chip " + (p[1] || ""), p[0])); }); }
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }
  function pose(d, set, name) { if (d.dataset.pose === name) return; d.dataset.pose = name; d.src = set[name]; d.classList.toggle("cheer", name === "cheer"); }

  // 내용물은 떠 있어서(absolute) 무대 크기를 바꾸지 않는다. 몇 px 차이로는 다시 맞추지 않는다
  let last = [0, 0];
  function size() { return (last = [stage.clientWidth, stage.clientHeight]); }
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  function flat() { return window.innerHeight <= 480 && window.innerWidth >= 640; }   // 가로로 눕힌 휴대폰: 글은 왼쪽 위, 식은 오른쪽 위, 단추는 아래 가운데

  function makeRoom() {
    const root = el("div", "w37-room"), d = img(DOUGH.sit, "why-dog w37-dough", "도우"), r = img(RON.sit, "why-dog small w37-ron", "로니"), V = { root: root, on: null, D: 0 }; d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r); stage.appendChild(root);
    V.dough = function (n) { pose(d, DOUGH, n); }; V.ron = function (n) { pose(r, RON, n); }; V.ronHop = function () { again(r, "w37-hop"); };
    // 강아지는 아래 양 끝. 가운데 [l, l + w]는 자 더미 자리
    V.place = function (D, W, H, in1) { const q = D / (flat() ? 1.83 : 1.95); V.D = D; V.x0 = in1; V.H = H; V.trip = W - D - q - in1 * 2 - 6; V.mid = [in1 + D, W - in1 * 2 - D - q]; [[d, in1, D], [r, W - q - in1, q]].forEach(function (a) { const s = a[0].style; s.left = px(a[1]); s.width = s.height = px(a[2]); s.top = px(H - a[2]); }); };
    V.home = function () { d.style.translate = "0 0"; };
    // 도우가 줄을 물고 말린 줄자를 끈다. 줄의 두 끝은 늘 입과 말린 줄자에 닿아 있다. 돌려주는 함수를 부르면 줄을 놓는다
    V.leash = function (roll) {
      const line = img(ROPE, "w37-leash", ""); let live = true, right = false; d.style.transition = "none"; root.insertBefore(line, d); V.dough("walk");
      (function follow() {
        if (!live || !line.isConnected) return; const b = root.getBoundingClientRect(), c = roll.getBoundingClientRect(), D = V.D, rx = c.left + c.width / 2 - b.left, ry = c.top + c.height / 2 - b.top;
        const at = function (x) { return V.x0 + Math.max(0, Math.min(V.trip, x - V.x0)); }, L = at(rx + D * .09), Q = at(rx - D * 1.1);   // 왼쪽 보고 뒷걸음 / 오른쪽 보고 걷기
        right = Q + D * .84 - rx <= Math.max(0, rx - L - D * .16) + (right ? 8 : 0);   // 줄이 얼굴을 덜 가로지르는 쪽을 본다
        const left = right ? Q : L, mx = left + D * (right ? .84 : .16), my = V.H - D * .605, dx = rx - mx, dy = ry - my, n = Math.hypot(dx, dy) || 1, s = line.style;
        d.style.translate = px(left - V.x0) + " 0"; d.style.scale = right ? "1 1" : "-1 1";
        s.left = px(mx); s.top = px(my); s.width = px(Math.max(0, n - c.width * .3)); s.rotate = (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1) + "deg"; requestAnimationFrame(follow);
      })();
      return function () { live = false; line.remove(); d.style.scale = d.style.transition = ""; };
    };
    function hit(t) { return function (e) { if (e.isPrimary !== false && V.on && V.on[t]) V.on[t](e); }; }
    root.addEventListener("pointerdown", hit("down")); root.addEventListener("pointermove", hit("move")); ["pointerup", "pointercancel"].forEach(function (t) { root.addEventListener(t, hit("up")); });
    return V;
  }

  /* 재는 줄: 위에서부터 딱지 · 줄자 · 짧은 자 · 물건 · 합친 길이. two = 줄자와 짧은 자가 위아래 두 줄 */
  function makeLane(V, key, len, max, two) {
    const o = OBJ[key], root = el("div", "w37-lane"), obj = el("div", "w37-obj"), L = { root: root, obj: obj, len: len, tapes: [], rulers: [], tags: {}, zoomed: false, rows: two ? 2 : 1 }; let H = 0, hot = null, hotIn = null, empty = null;
    root.setAttribute("aria-label", o.name + ", " + meter(len)); obj.style.setProperty("--n", len / 10); root.appendChild(obj); V.root.insertBefore(root, V.root.firstChild);
    function skin(n) {
      const s = H / o.h; if (o.stripe) { const w = L.k * len / 10, c = Math.min(15, Math.max(5, Math.round((w / (o.stripe * s) - 1) / 2) * 2 + 1)); n.style.background = "url(" + o.src + ") 0 0/" + px(w / c * 15) + " 100%"; n.style.borderRadius = px(H * .1); return; }   // 줄무늬는 늘 홀수 줄로 딱 떨어지게
      n.style.borderImage = "url(" + o.src + ") 1 " + o.r + " 1 " + o.l + " fill / " + px(s) + " " + px(o.r * s) + " " + px(s) + " " + px(o.l * s) + " / 0 " + o.mode + " stretch";
    }
    function row(name) { return "var(--y-" + name + ")"; }
    L.fit = function (W, top, t, r, h) {
      H = h; const s = root.style, k = L.zoomed ? Math.min(500, W * .64, (r + 5) * 10) : (W - 4) / (max / 10), rows = { t: 0, a: t + 5, r: t + 5 + (two ? r : 0) }; L.k = k; L.r = r; L.W = W; rows.o = rows.r + r + 2; rows.p = rows.o + h + 5;
      s.top = px(top); s.height = px(rows.p + t); s.setProperty("--k", px(k)); s.setProperty("--x0", px(L.zoomed ? W * .52 - k * 10 : Math.max(2, (W - k * max / 10) / 2))); s.setProperty("--r", px(r)); s.setProperty("--o", px(h)); s.setProperty("--t", px(t)); Object.keys(rows).forEach(function (n) { s.setProperty("--y-" + n, px(rows[n])); });
      root.classList.toggle("fine", k >= 28); skin(obj); if (hotIn) skin(hotIn); Object.values(L.tags).forEach(measure); part();
    };
    L.zoom = function (on) { L.zoomed = on; root.classList.add("ease"); setTimeout(function () { root.classList.remove("ease"); }, 1000); root.classList.toggle("zoom", on); if (cur) cur(); };
    function measure(b) { b.style.setProperty("--hw", px(b.offsetWidth / 2 + 1)); }
    L.tag = function (id, text, at, where, cls) {
      let b = L.tags[id]; const fresh = !b; if (fresh) { b = L.tags[id] = el("b", "w37-tag"); root.appendChild(b); }
      b.className = "w37-tag " + (cls || ""); b.textContent = text; b.style.setProperty("--at", at / 10); b.style.top = row(where); measure(b); if (id === "rest" || id === "all") part(); if (fresh) again(b, "w37-in"); return b;
    };
    // 'rest' 딱지가 앞 딱지와 부딪치면 앞 딱지를 왼쪽으로 비킨다
    function part() {
      const c = L.tags.rest, a = L.tags.all || L.tags["m" + (L.tapes.length - 1)]; if (a) a.style.marginLeft = ""; if (!c || !a || c.style.top !== a.style.top || L.zoomed) return;
      const mid = function (b) { const w = b.offsetWidth / 2 + 1; return Math.max(w, Math.min(L.W - w, parseFloat(root.style.getPropertyValue("--x0")) + L.k * b.style.getPropertyValue("--at"))); };
      const over = mid(a) + a.offsetWidth / 2 + 5 - (mid(c) - c.offsetWidth / 2); if (over > 0) a.style.marginLeft = px(-Math.min(over, mid(a) - a.offsetWidth / 2));
    }
    L.restRow = function (n) { return two && L.k * n / 10 > (L.tags.cnt || L.tags.all).offsetHeight * 2.6 ? "a" : "t"; };
    L.untag = function (id) { if (L.tags[id]) { L.tags[id].remove(); delete L.tags[id]; } };
    // 짧은 자 하나(끝이 모자라면 잘린 자). at, n 은 cm
    L.ruler = function (at, n, still) { const q = el("div", "w37-ruler"); q.style.setProperty("--at", at / 10); q.style.setProperty("--n", (n || 10) / 10); q.appendChild(el("i", "w37-wood")); root.appendChild(q); L.rulers.push(q); if (!still) again(q, "w37-land"); return q; };
    L.cookie = function (at) { const c = img(CM, "w37-cm", "1cm 과자"); c.style.setProperty("--at", at / 10); root.appendChild(c); again(c, "w37-land"); return c; };
    // 1m 줄자. p = 펼친 만큼(0~1)
    L.tape = function (i, p) {
      const q = el("div", "w37-tape"), belt = el("div", "w37-belt"), roll = el("div", "w37-roll"), T = { root: q, roll: roll, p: 0 }; q.style.setProperty("--at", i * 10); q.setAttribute("aria-label", "1m 줄자");
      T.light = function (j) { const m = el("i", "w37-lit"); m.style.setProperty("--j", j); q.appendChild(m); };   // j째 금에 불
      q.appendChild(belt); q.appendChild(roll); root.appendChild(q); L.tapes.push(T);
      T.set = function (v, auto) { T.p = v; q.classList.toggle("auto", !!auto); q.style.setProperty("--p", v.toFixed(3)); q.classList.toggle("open", v >= 1); };
      T.set(p || 0); return T;
    };
    // 0부터 v cm 까지만 환하게: 물건의 어디까지인지 보인다. 물건보다 길면 빈 곳까지 나간다
    L.probe = async function (v, cls, tok) {
      L.unprobe(); hot = el("div", "w37-hot"); hotIn = el("div", "w37-obj in"); hotIn.style.setProperty("--n", len / 10); skin(hotIn); hot.appendChild(hotIn); root.appendChild(hot);
      if (v > len) { empty = el("div", "w37-empty"); empty.style.setProperty("--at", len / 10); empty.style.setProperty("--n", (v - len) / 10); root.appendChild(empty); }
      root.classList.add("probing"); void hot.offsetWidth; hot.style.setProperty("--v", v / 10); sfx("whoosh", 0.4); await after(850, tok); L.tag("sum", cm(v), v, "p", cls); sfx("pop2", 0.6);
    };
    L.unprobe = function () { if (hot) hot.remove(); if (empty) empty.remove(); hot = hotIn = empty = null; root.classList.remove("probing"); L.untag("sum"); };
    L.nudge = function () { again(root, "w37-nudge"); sfx("poke", 0.4); };
    L.glow = function () { again(root, "w37-glow"); };
    return L;
  }

  // 재는 줄 하나와 강아지: 무대 크기에 맞춰 자리를 나눈다
  function laneRoom(key, len, max, two, more) {
    const V = makeRoom(), L = makeLane(V, key, len, max, two), o = OBJ[key], tellRoom = stage.classList.contains("w37-say");
    function fit() {
      const z = size(), W = z[0], H = z[1], wide = W >= 640, fl = flat(), t = fl ? 23 : wide ? 44 : W < 300 ? 25 : 33, r = fl ? 27 : wide ? 54 : Math.max(40, Math.min(52, H * .088)), rows = L.rows, ext = fl || W < 1000 ? 0 : 74;   // 넓은 화면의 강아지는 가운데 단추 양옆까지 내려앉는다
      const h = Math.max(r * 1.2, Math.min(W * (len / max) * o.h / o.w * (wide ? 1 : 1.6), H * (fl ? .145 : .24))), block = t * 2 + rows * r + h + 12, D = fl ? Math.min(H - block - 1, 132) : wide ? Math.min(H + ext - block - 14, tellRoom && ext ? 186 : 260) : Math.min(H - block - 26, W * .52, 235);
      L.fit(W, fl ? 2 : Math.max(0, (H + ext - D - block) * (wide ? .45 : .6)), t, r, h); V.place(D, W, H + ext - (fl ? 0 : 4), fl || tellRoom ? 0 : wide ? W * .04 : 0); if (V.pile) V.pile.fit(); if (more) more(W, H, D);
    }
    cur = fit; fit(); L.view = V; return L;
  }

  /* 자(또는 1cm 과자)를 이어 놓기. 줄을 톡, 더미에서 끌어오기, 줄을 쓱 훑기 모두 된다. 끝나면 알려 준다 */
  function makePile(L, cookie, count) {
    const V = L.view, box = el("div", "w37-pile" + (cookie ? " cm" : "")), sign = el("b", "w37-tag flat", cookie ? "1cm" : "10cm"), P = { root: box, left: count };
    box.appendChild(sign); V.root.appendChild(box); V.pile = P;
    function piece() { if (cookie) return img(CM, "w37-piece", ""); const q = el("div", "w37-piece"); q.appendChild(el("i", "w37-wood")); return q; }
    P.piece = piece; const list = []; for (let i = 0; i < count; i++) { const q = piece(); list.push(q); box.appendChild(q); }
    P.fit = function () {
      const w = cookie ? Math.max(24, L.k / 10) : L.k, h = cookie ? w : L.r, sh = sign.offsetHeight + 4, off = Math.min(h * .3, Math.max(3, (V.D - h - sh) / Math.max(1, count - 1))), bw = Math.max(64, w + 14), s = box.style;
      s.width = px(bw); s.height = px(V.D); s.left = px(V.mid[0] + (V.mid[1] - bw) / 2); s.top = px(V.H - V.D); s.setProperty("--w", px(w)); s.setProperty("--h", px(h)); V.root.style.setProperty("--w", px(w)); V.root.style.setProperty("--h", px(h)); V.root.classList.toggle("fine", L.k >= 28 && !cookie);
      list.forEach(function (q, i) { q.style.bottom = px(i * off); }); P.off = off; P.h = h; label();
    };
    function label() { sign.style.bottom = px(Math.max(0, P.left - 1) * P.off + P.h + 5); }
    P.take = function () { if (P.left > 0) { list[--P.left].style.visibility = "hidden"; label(); } if (!P.left) sign.style.visibility = "hidden"; };
    P.gone = function () { box.remove(); if (V.pile === P) V.pile = null; }; P.hop = function () { again(box, "w37-nudge"); }; P.fit(); return P;
  }
  function feed(L, P, o, tok) {
    const V = L.view; let asked = 0, shown = 0, pumping = false, g = null;
    return new Promise(function (done) {
      function pump() {
        if (tok !== scene) return; if (shown >= asked) { pumping = false; if (shown >= o.need) { V.on = null; stopGhost(); done(); } return; } pumping = true;
        o.add(shown); shown++; P.take(); V.ronHop(); sfx(o.need === shown ? "m_wood" : "block", 0.55); setTimeout(pump, calm ? 10 : 120);
      }
      function put() { if (asked >= o.need) return; asked = Math.min(o.need, asked + o.chunk); P.root.classList.remove("hint"); if (!pumping) pump(); }
      function stopGhost() { if (g && g.n) g.n.remove(); g = null; }
      function front() { const r = L.root.getBoundingClientRect(), x0 = parseFloat(L.root.style.getPropertyValue("--x0")); return r.left + x0 + (o.from + asked * o.size + o.size * .6) / 10 * L.k; }
      P.root.classList.add("hint");
      V.on = {
        down: function (e) {
          const pile = inside(P.root, e, 6), lane = inside(L.root, e, 10); if (!pile && !lane) { P.hop(); sfx("poke", 0.3); return; }
          e.preventDefault(); g = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, pile: pile, swept: false, n: null }; try { V.root.setPointerCapture(e.pointerId); } catch (x) {}
        },
        move: function (e) {
          if (!g || e.pointerId !== g.id) return; g.far = Math.max(g.far, Math.hypot(e.clientX - g.x, e.clientY - g.y)); if (g.far < 9) return;
          if (g.pile) { const r = V.root.getBoundingClientRect(); if (!g.n) { g.n = P.piece(); g.n.classList.add("held"); V.root.appendChild(g.n); sfx("tick", 0.4); } g.n.style.left = px(e.clientX - r.left); g.n.style.top = px(e.clientY - r.top); return; }
          if (o.chunk === 1) while (asked < o.need && e.clientX > front()) { g.swept = true; put(); }   // 쓱 훑으면 손가락을 따라 놓인다
        },
        up: function (e) {
          if (!g || e.pointerId !== g.id) return; const q = g; stopGhost(); if (e.type === "pointercancel" || q.swept) return;
          if (q.pile && q.far >= 9 && !inside(L.root, e, 24)) { P.hop(); sfx("m_wood", 0.3); return; } put();
        }
      };
    });
  }
  // 줄자 굴리기: 끌면 끈 만큼, 톡 누르면 한 번에
  function pull(L, T, i, tok) {
    const V = L.view, paw = img(PAW, "w37-paw", ""), drop = V.leash(T.roll); let g = null, told = 0; T.root.appendChild(paw); T.root.classList.add("hint");
    return new Promise(function (done) {
      async function finish() { V.on = null; paw.remove(); T.root.classList.remove("hint"); T.set(1, true); sfx("whirl", 0.6); await after(950, tok); drop(); sfx("m_wood", 0.7); done(); }
      V.on = {
        down: function (e) {
          if (!inside(L.root, e, 14)) { again(T.root, "w37-nudge"); sfx("poke", 0.3); return; }
          e.preventDefault(); g = { id: e.pointerId, x: e.clientX, p: T.p, far: 0 }; T.root.classList.remove("hint"); paw.style.visibility = "hidden"; try { V.root.setPointerCapture(e.pointerId); } catch (x) {}
        },
        move: function (e) { if (!g || e.pointerId !== g.id) return; const d = e.clientX - g.x; g.far = Math.max(g.far, Math.abs(d)); if (g.far < 9) return; T.set(Math.max(0, Math.min(1, g.p + d / (L.k * 10)))); if (T.p >= 1) { g = null; finish(); } },
        up: function (e) {
          if (!g || e.pointerId !== g.id) return; const q = g; g = null; if (q.far < 9 || T.p >= .6) { finish(); return; }
          T.root.classList.add("hint"); paw.style.visibility = ""; sfx("tick", 0.4); const my = ++told; heard(tok).then(function () { if (V.on && !g && my === told) say("조금만 더 끌어 봐!", "more"); });
        }
      };
    });
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); const title = el("p", "why-title w37-title", "왜 그럴까?"); title.appendChild(el("b", "", "1m는 100cm")); const r = R(), L = laneRoom(r.obj, r.len, r.len, false); sceneBox.appendChild(title);
    L.tape(0, .42); L.view.dough("point"); L.view.ron("count"); L.view.on = { down: function (e) { if (inside(L.root, e, 0)) L.nudge(); } };
    button("시작!", "primary", function () { title.remove(); sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 */
  async function play() {
    const r = R(), len = r.len, m = Math.floor(len / 100), left = len % 100, tok = enter(0, "play"), L = laneRoom(r.obj, len, Math.max.apply(null, r.opts.concat(len)), !!r.chunk), V = L.view; let P;
    function busy() { V.on = { down: function (e) { if (inside(L.root, e, 0)) L.nudge(); else if (V.pile && inside(V.pile.root, e, 0)) { V.pile.hop(); sfx("poke", 0.3); } } }; }
    async function open(i, text, name) { const T = L.tape(i); again(T.roll, "w37-in"); sfx("pop2", 0.5); V.ron("sit"); say(text, name); await pull(L, T, i, tok); busy(); V.dough("sit"); return T; }
    busy();
    if (r.chunk) {   // 짧은 자를 열 번 → 줄자 한 번
      P = makePile(L, false, 10); V.dough("point"); V.ron("count"); P.hop(); say("짧은 자 하나는 10cm야!", "short"); await rest(900, tok);
      if (r.chunk === 1) say("하나씩 이어서 놓아 봐!", "lay"); else say("이번엔 한 번에 다섯 개씩 놓자!", "fast"); V.ron("count");
      await feed(L, P, { need: 10, chunk: r.chunk, from: 0, size: 10, add: function (i) { L.ruler(i * 10); L.tag("cnt", cm(i * 10 + 10), i * 10 + 10, "a"); } }, tok); busy(); P.gone(); await after(350, tok); await heard(tok);
      again(L.tags.cnt, "w37-pop"); V.ron("cheer"); say("짧은 자 열 개는 100cm야!", "ten"); sfx("correct", 0.6); await rest(900, tok);
      L.tag("cnt", "100cm", 78, "t", "slide"); await after(350, tok); await open(0, "긴 줄자를 쭉 펼쳐 봐!", "pull");
      // 깨닫는 순간: 위아래로 딱 포개진다. 반 박자 뒤 1m 딱지와 100cm 딱지가 만난다
      L.tag("m0", "1m", 22, "t", "m"); V.dough("wow"); V.ron("sit"); await rest(700, tok); L.tag("m0", "1m", 42, "t", "m slide"); L.tag("cnt", "100cm", 58, "t", "slide"); await after(420, tok);
      L.untag("m0"); L.untag("cnt"); again(L.tag("all", "1m = 100cm", 50, "t", "eq"), "w37-pop"); L.glow(); chips([["1m", "m"], "=", ["100cm", "c"]]); sfx("fanfare", 0.5); burst(L.tapes[0].root, 12); V.dough("cheer"); V.ron("cheer"); say("딱 맞아! 1m는 100cm야!", "same"); await rest(1200, tok);
    } else {
      const T = await open(0, "긴 줄자를 쭉 펼쳐 봐!", "pull"); V.dough("wow"); await heard(tok);
      for (let j = 1; j <= 10; j++) { T.light(j); L.tag("cnt", cm(j * 10), j * 10, "t"); sfx("note_marimba", 0.5); await after(170, tok); }
      await rest(450, tok); L.untag("cnt"); again(L.tag("all", "1m = 100cm", 50, "t", "eq"), "w37-pop"); L.glow(); chips([["1m", "m"], "=", ["100cm", "c"]]); sfx("sparkle", 0.7); burst(T.root, 10); V.dough("cheer"); V.ron("cheer"); say("1m 안에는 100cm가 들어 있어!", "in"); await rest(1100, tok);
      if (m === 2) {
        const U = await open(1, "줄자를 한 번 더 펼쳐 봐!", "again"); await heard(tok); V.dough("wow"); for (let j = 1; j <= 10; j++) { U.light(j); sfx("note_marimba", 0.4); await after(60, tok); }
        L.tag("two", "1m = 100cm", 150, "t", "eq"); await rest(800, tok); L.untag("two"); again(L.tag("all", "2m = 200cm", 100, "t", "eq"), "w37-pop"); L.glow(); chips([["2m", "m"], "=", ["200cm", "c"]]); sfx("fanfare", 0.5); burst(U.root, 12); V.dough("cheer"); V.ron("cheer"); say("1m가 두 번이니까, 200cm야!", "two"); await rest(1100, tok);
      }
    }
    // 남은 곳
    V.home(); V.dough("point"); V.ron("count");
    if (left % 10) {   // 끝을 크게 당겨 보고 1cm 과자로 잰다
      sfx("whoosh", 0.4); L.zoom(true); await after(950, tok); P = makePile(L, true, left); say("남은 곳은 1cm씩 재 보자!", "leftcm"); const cks = [];
      await feed(L, P, { need: left, chunk: 1, from: m * 100, size: 1, add: function (i) { cks.push(L.cookie(m * 100 + i)); L.tag("rest", cm(i + 1), m * 100 + i + 1, "t"); } }, tok); busy(); P.gone(); await rest(650, tok); sfx("whoosh", 0.4); L.zoom(false); await after(950, tok); cks.forEach(function (c) { c.remove(); }); L.ruler(m * 100, left);
    } else {
      P = makePile(L, false, left / 10); say("남은 곳은 짧은 자로 재 보자!", "left");
      await feed(L, P, { need: left / 10, chunk: r.chunk || 1, from: m * 100, size: 10, add: function (i) { L.ruler(m * 100 + i * 10); L.tag("rest", cm(i * 10 + 10), m * 100 + (i * 10 + 10) / 2, L.restRow(left)); } }, tok); busy(); P.gone(); await after(500, tok);
    }
    L.tag("rest", cm(left), m * 100 + left / 2, L.restRow(left)); again(L.tags.rest, "w37-pop"); await heard(tok);
    choose(L, r.opts, tok, "그럼 모두 몇 cm일까?", "total", function () { say("맞아! " + m * 100 + "하고 " + left + ", 그래서 " + len + "cm야!", "r" + len); }, "눈으로 맞히기 →", look);
  }

  // 답 고르기. 틀리면 그 길이가 물건의 어디까지인지 보여 준 뒤 같은 물음을 다시 묻는다
  function choose(L, opts, tok, ask, voice, right, next, go) {
    const V = L.view, btns = []; let busy = false; function idle() { V.dough("think"); V.ron("peek"); say(ask, voice); }
    chips([[meter(L.len), "m"], "=", ["?cm", "q"]]); idle(); V.on = { down: function (e) { if (inside(L.root, e, 0) && !busy) L.nudge(); } };
    opts.forEach(function (v) {
      const b = button(cm(v), "", async function () {
        if (busy) return; busy = true;
        if (v !== L.len) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w37-dim"); }); V.dough("point"); V.ron("sit"); await L.probe(v, "no", tok); await heard(tok); if (v < L.len) say("여기까지밖에 안 와!", "upto"); else say("너무 멀리 가 버렸어!", "over"); await rest(1500, tok);
          L.unprobe(); btns.forEach(function (x) { x.classList.remove("w37-dim"); }); busy = false; idle(); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); V.dough("wow"); V.ron("sit"); await L.probe(v, "yes", tok); const m = Math.floor(v / 100); if (!L.tags.all) { L.tapes.forEach(function (t, i) { L.untag("m" + i); }); again(L.tag("all", m + "m = " + m * 100 + "cm", m * 50, "t", "eq"), "w37-pop"); }
        chips([[meter(v), "m"], "=", [sum(v), "c"], "=", [cm(v), "big"]]); await heard(tok); right(); V.dough("cheer"); V.ron("cheer"); sfx("sparkle", 0.7); burst(L.obj, 12); await rest(1000, tok); button(next, "primary", go);
      }); btns.push(b);
    });
  }

  // 다 잰 모습(줄자 + 남은 자)
  function measured(L, merged) {
    const m = Math.floor(L.len / 100), left = L.len % 100; for (let i = 0; i < m; i++) { L.tape(i, 1); if (!merged) L.tag("m" + i, "1m", i * 100 + 50, "t", "m"); }
    if (merged) L.tag("all", m + "m = " + m * 100 + "cm", m * 50, "t", "eq"); for (let c = 0; c < left; c += 10) L.ruler(m * 100 + c, Math.min(10, left - c), true); if (left) L.tag("rest", cm(left), m * 100 + left / 2, "t");
  }

  /* 2: 눈으로 맞히기 — 다 잰 물건을 보고 모두 몇 cm인지 고른다 */
  function look() {
    const q = R().look, tok = enter(1, "look"), L = laneRoom(q.obj, q.len, Math.max.apply(null, q.opts.concat(q.len)), false); measured(L);
    choose(L, q.opts, tok, "이건 몇 cm일까?", "look", function () { say("맞아! 1m마다 100cm씩이야!", "ok"); }, "하나 더 →", duo);
  }

  /* 3: 견주기 — 가운데에 말려 있던 두 띠를 같은 출발선으로 옮겨 펼친다 */
  function duo() {
    const q = R().duo, tok = enter(2, "duo"), V = makeRoom(), box = el("div", "w37-two"), mark = el("div", "w37-line"), markTag = el("b", "w37-tag flat c w37-linetag", "100cm"), ask = "둘 중에 더 긴 쪽은 어디일까?", want = q.a === q.b ? 2 : q.a > q.b ? 0 : 1, max = Math.max(q.a, q.b), btns = []; let busy = false;
    const S = [[q.a, q.ma, "red"], [q.b, q.mb, "check"]].map(function (a, i) {
      const s = el("div", "w37-strip show " + a[2]), belt = el("div", "w37-belt"), roll = el("div", "w37-roll"), name = el("b", "w37-tag flat w37-name", a[1] ? meter(a[0]) : cm(a[0])); s.style.setProperty("--n", a[0] / 10); s.appendChild(belt); s.appendChild(roll); s.appendChild(name); box.appendChild(s); s.style.setProperty("--i", i);
      return { root: s, belt: belt, name: name, len: a[0], m: a[1], label: a[1] ? meter(a[0]) : cm(a[0]) };
    });
    box.appendChild(mark); box.appendChild(markTag); V.root.insertBefore(box, V.root.firstChild);
    function fit() {
      const z = size(), W = z[0], H = z[1], wide = W >= 640, fl = flat(), t = fl ? 23 : wide ? 42 : 30, D = fl ? Math.min(H * .4, 112) : wide ? Math.min(H * .5, 250) : Math.min(H * .36, W * .52, 220), ext = W >= 1000 && !fl ? 74 : 0, room = H + ext - D - (fl ? 4 : 12), grass = fl ? 0 : Math.max(0, sceneBox.clientHeight * .185 - stage.offsetTop), h = Math.min((room - grass - t * 3 - 22) / 2, wide ? 115 : 84), all = h * 2 + t * 3 + 22, s = box.style, k = (W - 10) / (max / 10);
      const top = Math.max((room - all) * .5, grass), low = fl ? H - 52 : ext ? H - 6 : room, S2 = Math.min(low - grass - t - 8, W * (wide ? .32 : .43), fl ? 126 : wide ? 250 : 200), sy = (grass + low - t - 8 - S2) / 2 - top;   // S2 = 말린 띠의 처음 크기
      s.setProperty("--S", px(S2)); s.setProperty("--sy", px(sy)); S.forEach(function (x, i) { x.root.style.setProperty("--cx", px((W - 8) * (fl || ext ? .41 + i * .19 : .28 + i * .45))); });
      s.top = px(top); s.height = px(all); s.setProperty("--k", px(k)); markTag.style.left = px(Math.min(k * 10, W - 8 - markTag.offsetWidth / 2)); s.setProperty("--r", px(h)); s.setProperty("--t", px(t)); V.place(D, W, H + ext - (fl ? 0 : 4), fl ? 0 : wide ? W * .04 : 0);
    }
    cur = fit; fit(); V.dough("think"); V.ron("peek"); say(ask, "which");
    V.on = { down: function (e) { if (!busy) S.forEach(function (s) { if (inside(s.root, e, 0)) { again(s.root, "w37-nudge"); sfx("poke", 0.3); } }); } };
    async function carry(show) { S.forEach(function (s) { s.root.classList.add("mv"); s.root.classList.toggle("show", show); }); sfx("whoosh", 0.3); await after(480, tok); S.forEach(function (s) { s.root.classList.remove("mv"); }); }
    async function unroll() { await carry(false); S.forEach(function (s) { s.root.classList.add("open"); }); sfx("whirl", 0.6); await after(1500, tok); sfx("m_wood", 0.6); box.classList.add("marked"); await after(400, tok); S.forEach(function (s) { if (s.m) { s.name.textContent = s.label + " = " + cm(s.len); again(s.name, "w37-pop"); } }); sfx("pop2", 0.5); await after(500, tok); }
    async function back() { box.classList.remove("marked"); S.forEach(function (s) { s.root.classList.remove("open"); s.name.textContent = s.label; }); sfx("whirl", 0.3); await after(1300, tok); await carry(true); }
    S.map(function (s) { return s.label; }).concat("같아").forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) return; busy = true;
        if (i !== want) { b.disabled = true; btns.forEach(function (x) { x.classList.add("w37-dim"); }); V.dough("point"); V.ron("sit"); await heard(tok); say("쭉 펼쳐서 끝을 보자!", "roll"); await unroll(); await rest(1700, tok); await back(); btns.forEach(function (x) { x.classList.remove("w37-dim"); }); busy = false; V.dough("think"); V.ron("peek"); say(ask, "which"); return; }
        actions.textContent = ""; sfx("correct", 0.7); V.dough("wow"); V.ron("sit"); await unroll(); await heard(tok); if (want === 2) say("맞아! 끝이 딱 똑같아!", "equal"); else say("맞아! 더 멀리 간 쪽이 더 길어!", "longer");
        S.forEach(function (s, j) { if (want === 2 || j === want) s.root.classList.add("win"); }); V.dough("cheer"); V.ron("cheer"); sfx("sparkle", 0.7); burst(S[want === 2 ? 0 : want].belt, 10); await rest(1200, tok); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 줄자를 톡 누르면 다시 펼쳐진다 */
  function tell() {
    const r = R(), tok = enter(3, "say"), L = laneRoom(r.obj, r.len, r.len, false), V = L.view; let run = false; measured(L, true); L.tag("sum", cm(r.len), r.len / 2, "p", "yes");
    V.dough("think"); V.ron("count"); chips([[meter(r.len), "m"], "=", [sum(r.len), "c"], "=", [cm(r.len), "big"]]); say("왜 그럴까? 말해 줘!", "tell");
    V.on = { down: async function (e) { if (!inside(L.root, e, 0)) return; if (run) { L.nudge(); return; } run = true; const all = L.tags.all.style; all.visibility = "hidden"; L.tapes.forEach(function (T) { T.set(0); T.root.style.visibility = "hidden"; }); for (const T of L.tapes) { T.root.style.visibility = ""; await after(80, tok); T.set(1, true); sfx("whirl", 0.5); await after(900, tok); } all.visibility = ""; again(L.tags.all, "w37-pop"); L.glow(); sfx("m_wood", 0.6); run = false; } };
    actions.appendChild(el("p", "why-note w37-note", "어른에게: “" + (r.len === 105 ? "1m 5cm는 100하고 5라서 105cm야!" : "1m 안에는 100cm가 들어 있어!").replace("1m 5cm", "1m\u00a05cm") + "”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const l = el("a", "why-btn w37-map", "지도로"); l.href = "./"; actions.appendChild(l);
    // 앞 단추를 톡톡 누르던 손에 딸려 나가지 않게: kit 의 새 단추와 같은 0.6초
    const born = Date.now(); let until = born + 600; l.addEventListener("click", function (e) { const now = Date.now(); if (!calm && now < until) { e.preventDefault(); until = Math.min(now + 600, born + 1800); } });
    K.finish(); if (cur) cur();
  }

  intro();
})();
