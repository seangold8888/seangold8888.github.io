/* 28주: 문제 만들기. 팻말의 식(8 − 3)을 보고 그림 카드를 모래밭에 놓아 이야기를 만든다.
   파도가 데려가기와 견주기는 전혀 다른 이야기인데 같은 빼기로 모이고, 더 줍기를 놓으면 식이 더하기로 바뀐다.
   길이는 모두 한 칸(--u)의 배수. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 두고, 정말 끝났는지 본다(kit 은 재생이 끝난 때를 알려 주지 않는다)
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w28\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 28, voice: "voice/w28/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w16-dough-sit.webp", point: "art/w16-dough-point.webp", think: "art/w16-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w10-dough-wow.webp" };
  const RON = { sit: K.RON.sit, run: K.RON.run, cheer: K.RON.cheer, oops: "art/w12-ronnie-oops.webp", think: "art/w18-ronnie-think.webp", bucket: "art/w28-ronnie-bucket.webp" };
  const PINK = "art/shell-pink.webp", BLUE = "art/shell-blue.webp", SHELLS = [PINK, BLUE];
  const CARD = { wave: { src: "art/w28-card-wave.webp", name: "떠내려가기", op: "−" }, cmp: { src: "art/w28-card-compare.webp", name: "견주기", op: "−" }, more: { src: "art/w28-card-more.webp", name: "더 줍기", op: "+" } };
  Object.keys(DOUGH).forEach(function (k) { new Image().src = DOUGH[k]; }); Object.keys(RON).forEach(function (k) { new Image().src = RON[k]; });
  eq.classList.add("w28-eq");
  // goal = 팻말에 차례로 적히는 식. look = [이야기, 수, 수, 보기 셋]. duo = 두 이야기. tell = 말하기 식
  const ROUNDS = [
    { n: [8, 3], goal: ["−", "−"], look: [["more", 7, 2, ["7 − 2", "7 + 2", "7 + 7"]], ["cmp", 9, 4, ["9 + 4", "9 − 5", "9 − 4"]]], duo: [["wave", 8, 3], ["cmp", 8, 3]], tell: [7, 2, "−"] },
    { n: [7, 2], goal: ["+", "−"], look: [["wave", 8, 3, ["8 + 3", "8 − 3", "8 − 5"]], ["cmp", 6, 5, ["6 − 5", "6 + 5", "6 − 1"]]], duo: [["more", 7, 2], ["cmp", 7, 2]], tell: [6, 3, "+"] },
    { n: [9, 4], goal: ["−", "−"], look: [["cmp", 8, 3, ["8 + 3", "8 − 3", "8 − 5"]], ["more", 6, 5, ["6 + 5", "6 − 5", "6 + 6"]]], duo: [["wave", 9, 4], ["cmp", 9, 4]], tell: [8, 5, "−"] },
    { n: [6, 5], goal: ["+", "−"], look: [["cmp", 7, 2, ["7 − 2", "7 − 5", "7 + 2"]], ["wave", 9, 4, ["9 − 5", "9 + 4", "9 − 4"]]], duo: [["wave", 6, 5], ["more", 6, 5]], tell: [5, 4, "+"] }
  ];
  let round = +((location.search.match(/[?&]r=(\d)/) || [])[1] || 0), scene = 0, relayout = null;   // ?r=2 처럼 주면 그 판부터(검사용)
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function S(n) { return String(n); }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function enter(step, m) { scene++; relayout = null; K.clear(step); stage.classList.add("w28-stage", "w28-" + m); return scene; }
  // 장면이 바뀌었으면 이어지지 않는다
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 내레이션 줄 길이(초). 소리가 막혔거나 안 올 때 얼마나 기다릴지에만 쓴다. 소리가 나면 실제로 끝난 것을 보고 넘어간다
  const LEN = { make: 2.34, wave83: 5.47, cmp83: 5.68, more83: 6.21, wave72: 5.49, cmp72: 5.54, more72: 6.11, wave94: 5.41, cmp94: 5.82, more94: 5.97, wave65: 5.51, cmp65: 5.84, more65: 6.15, tapWave: 2.0, tapPair: 3.86, tapMore: 2.28, left5: 3.06, left1: 2.86, solo5: 2.52, solo1: 2.46, grow: 3.48, other: 2.96, minus: 3.2, flip: 3.98, back: 1.44, aha: 2.86, aha2: 3.48, which: 2.54, down: 2.68, up: 2.7, pairs: 3.3, recount: 1.86, right: 3.16, duo: 2.2, same: 3.78, diff: 3.84, watch: 2.74, tell: 2.33 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); talkEnd = Date.now() + (LEN[name] || 4) * 1000; }
  // kit 의 speak 는 앞 줄을 바로 끊으므로, 앞 줄이 정말 끝난 뒤 0.2초 쉬고 다음 줄을 말한다
  function talking() {
    const now = Date.now(); if (!line || line.error) return now < talkEnd;
    if (line.ended) return false;
    if (line.currentTime > 0) return !line.paused && now < talkEnd + 8000;   // 나오는 중
    return now < talkEnd + (line.paused ? 0 : 4000);                         // 아직 시작 전(받는 중)이거나 막힘
  }
  function heard(tok) {
    return new Promise(function (res) {
      (function look() { if (tok !== scene) return; if (talking()) { setTimeout(look, 60); return; } setTimeout(function () { if (talking()) look(); else if (tok === scene) res(); }, 200); })();
    });
  }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  function story(kind, a, b) {
    say(kind === "wave" ? b + "개가 떠내려가면 몇 개 남을까?" : kind === "cmp" ? "도우 조개가 몇 개 더 많을까?" : b + "개를 더 주우면 모두 몇 개일까?", kind + a + b);
  }
  function result(kind, a, b) { return kind === "more" ? a + b : a - b; }
  function opCls(op) { return op === "+" ? "w28-plus" : "w28-minus"; }
  function showEq(a, op, b, r) { const p = [S(a), [op, opCls(op)], S(b)]; if (r != null) p.push("=", [S(r), "w28-res"]); setEq(p); }

  /* 무대: 한 칸(--u)을 정하고, 배경 그림의 물가를 모래밭 위쪽에 맞춘다 */
  const SHORE = 4;
  function wide() { return K.scene.clientWidth >= 640 && K.scene.clientWidth > K.scene.clientHeight * 0.95; }   // 세로로 세운 아이패드는 휴대폰 배치를 크게 쓴다
  function fit() {
    stage.classList.toggle("w28-wide", wide()); stage.classList.toggle("w28-land", K.scene.clientHeight < 420 && wide());
    if (!stage.firstChild) return;
    if (relayout) relayout();
    stage.style.setProperty("--u", "4px"); const W = stage.clientWidth - 2, H = stage.clientHeight - 6; let u = 16;
    for (let i = 0; i < 14; i++) {
      stage.style.setProperty("--u", u.toFixed(2) + "px");
      let w = 0, t = 1e9, b = -1e9;
      for (const c of stage.children) { const q = c.getBoundingClientRect(); w = Math.max(w, c.offsetWidth); t = Math.min(t, q.top); b = Math.max(b, q.top + c.offsetHeight); }
      if ((w <= W && b - t <= H && (w > W * 0.985 || b - t > H * 0.985)) || u <= 4) break;
      u = Math.max(4, u * Math.max(0.5, Math.min(1.6, 0.995 * Math.min(W / w, H / (b - t)))));
    }
    const s = K.scene, bc = stage.querySelector(".w28-beach.main"); if (!bc) { s.style.backgroundSize = ""; s.style.backgroundPosition = ""; return; }
    const br = bc.getBoundingClientRect(), sr = s.getBoundingClientRect(); bc.style.setProperty("--wl", (sr.left - br.left - 12).toFixed(1) + "px"); bc.style.setProperty("--ww", (sr.width + 24).toFixed(1) + "px");   // 파도는 화면 끝에서 끝까지
    const y = br.top - sr.top + SHORE * u, k = Math.max(s.clientWidth / 1600, y / 362, (s.clientHeight - y) / 538);
    s.style.backgroundSize = Math.ceil(1600 * k) + "px " + Math.ceil(900 * k) + "px"; s.style.backgroundPosition = "50% " + (y - 362 * k).toFixed(1) + "px";
  }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(msg); ro.observe(actions); }

  // 자리(한 칸 단위). main = 만지기·눈으로·말하기, mini = 견주기의 판
  const LAY = {
    main: { w: { W: 76, H: 25, cx: 40, s: 5.2, p: 6.1, ys: [5, 11.4, 17.8], cs: 4.7, cp: 5.15, c0: 17.2, cy: [7, 12.6], ls: 5, lp: 6.2, ly: 19, sea: 0.6, ss: 2.6, sp: 3.6, dough: [0, 10, 15], ron: [67, 17, 8], buck: [58.5, 14], wave: [-8, -1, 92, 12.4], tagA: [10.5, 6.8], tagB: [69.4, 13], tagM: [59.2, 10.7], tagW: [37.6, 0.7] },
            n: { W: 35, H: 37, cx: 17.5, s: 4.8, p: 5.7, ys: [4.6, 10, 15.4], cs: 3.6, cp: 3.86, c0: 0.2, cy: [7.4, 11.6], ls: 4.8, lp: 5.6, ly: 16.6, sea: 0.7, ss: 2.4, sp: 3.4, dough: [0, 22.6, 14.4], ron: [27.2, 29.2, 7.8], buck: [22.5, 25], wave: [-4, -1, 43, 11.4], tagA: [0.4, 4.2], tagB: [28, 25], tagM: [23.4, 21.3], tagW: [15.3, 0.8] } },
    // 견주기의 판. yw = 파도 이야기일 때 조개 줄(위쪽은 바다), wait = 더 줍기에서 아직 안 옮긴 파란 조개 무리 [왼쪽, 위, 크기, 사이, 줄 사이]
    mini: { w: { W: 36, H: 26, cx: 23.8, s: 4.5, p: 4.65, ys: [1.5, 7.2, 12.9], yw: [8, 14], cs: 3.8, cp: 3.82, c0: 0.8, cy: [12.1, 16.3], ls: 4.6, lp: 4.8, ly: 4, sea: 1, ss: 3.8, sp: 4.6, wait: [0.9, 12.6, 3.7, 3.4, 3.7], wave: [-1, -0.5, 38, 13.4] },
            n: { W: 35, H: 20.4, cx: 22.6, s: 4.2, p: 4.6, ys: [0.6, 5.4, 10.2], yw: [6, 10.6], cs: 3.6, cp: 3.7, c0: 0.8, cy: [9.3, 13], ls: 4, lp: 4.4, ly: 2.6, sea: 0.7, ss: 3, sp: 4, wait: [0.7, 9.8, 3.2, 2.9, 3.1], wave: [-1, -0.4, 37, 10.6] } }
  };

  /* 모래밭 하나: 도우의 분홍 조개 a개로 이야기(파도·견주기·더 줍기)를 실제로 일으킨다 */
  function makeBeach(a, b, type) {
    const root = el("div", "w28-beach " + type), main = type === "main", pink = [], dents = [], links = []; let blue = [], tags = [], kind = null, paired = 0, live = null;
    const L = function () { return LAY[type][wide() ? "w" : "n"]; };
    function put(n, x, y, s, h) { n.style.left = "calc(var(--u)*" + x + ")"; n.style.top = "calc(var(--u)*" + y + ")"; if (s != null) { n.style.width = "calc(var(--u)*" + s + ")"; n.style.height = "calc(var(--u)*" + (h == null ? s : h) + ")"; } }
    function shell(src, cls) { const n = el("div", "w28-shell " + cls); n.appendChild(img(src, "", "조개")); root.appendChild(n); return { n: n, st: "pile" }; }
    function spread(l, i, n, p) { return l.cx + (i - (n - 1) / 2) * p; }
    function rows(l) { return kind === "wave" && l.yw || l.ys; }
    function place(q, i) {   // [왼쪽, 위, 크기]
      const l = L(), at = function (x, y, s) { return [x - s / 2, y, s]; };
      if (q.st === "pile") { const top = i < b; return top ? at(spread(l, i, b, l.p), rows(l)[0], l.s) : at(spread(l, i - b, a - b, l.p), rows(l)[1], l.s); }
      if (q.st === "sea") return at(spread(l, i, q.sn || b, l.sp), l.sea, l.ss);
      if (q.st === "row") return [l.c0 + i * l.cp, l.cy[0], l.cs];
      if (q.st === "pair") return [l.c0 + q.k * l.cp, l.cy[1], l.cs];
      if (q.st === "loose") return at(spread(l, i, b, l.lp), l.ly + (i % 2 ? 0.5 : 0), l.ls);
      if (q.st === "add") return at(spread(l, i, b, l.p), l.ys[2], l.s);
      if (main) return [l.buck[0] + 1, l.buck[1] + 4, 2.6];   // 양동이 안
      const g = l.wait, low = i > 2; return [g[0] + (low ? i - 3 + (b === 5 ? 0.5 : 0) : i) * g[3], g[1] + (low ? g[4] : 0), g[2]];   // 판의 그림 아래에 모여 기다린다
    }
    const wave = el("div", "w28-wave"); root.appendChild(wave);
    for (let i = 0; i < b; i++) { const d = el("div", "w28-dent"); root.appendChild(d); dents.push(d); const k = el("div", "w28-link"); root.appendChild(k); links.push(k); }
    for (let i = 0; i < a; i++) pink.push(shell(PINK, "a"));
    let dough = null, ronnie = null;
    if (main) { dough = img(DOUGH.point, "why-dog w28-dough", "도우"); ronnie = img(RON.sit, "why-dog w28-ron", "로니"); root.appendChild(dough); root.appendChild(ronnie); }
    const set = { root: root, pink: pink, dough: dough, ronnie: ronnie, pose: function (d, r) {
      if (!main) return; if (d) { dough.src = DOUGH[d]; dough.classList.toggle("cheer", d === "cheer"); }
      if (r) { ronnie.src = RON[r]; ronnie.classList.toggle("run", r === "run"); ronnie.classList.toggle("cheer", r === "cheer"); ronnie.classList.toggle("buck", r === "bucket"); set.apply(); }
    } };
    set.apply = function () {
      const l = L(); root.style.width = "calc(var(--u)*" + l.W + ")"; root.style.height = "calc(var(--u)*" + l.H + ")";
      pink.forEach(function (q, i) { const p = place(q, i); put(q.n, p[0], p[1], p[2]); }); blue.forEach(function (q, i) { if (q.hold) return; const p = place(q, i); put(q.n, p[0], p[1], p[2]); });
      dents.forEach(function (d, i) { const x = spread(l, i, b, l.p); put(d, x - l.s * 0.42, rows(l)[0] + l.s * 0.5, l.s * 0.84, l.s * 0.42); });
      links.forEach(function (k, i) { put(k, l.c0 + i * l.cp - l.cp * 0.02, l.cy[0] - 0.35, l.cs + l.cp * 0.04, l.cy[1] - l.cy[0] + l.cs + 0.7); });
      put(wave, l.wave[0], l.wave[1], l.wave[2], l.wave[3]); if (main) { wave.style.left = "var(--wl)"; wave.style.width = "var(--ww)"; }
      if (main) { put(dough, l.dough[0], l.dough[1], l.dough[2]); if (ronnie.classList.contains("buck")) put(ronnie, l.buck[0], l.buck[1], l.ron[2] + 1); else put(ronnie, l.ron[0], l.ron[1], l.ron[2]); }
      tags.forEach(function (t) { const p = l["tag" + t.dataset.at]; put(t, p[0], p[1]); });
    };
    // 처음 모습(분홍 조개만 모여 있다)
    set.reset = function () {
      live = null; kind = null; paired = 0; blue.forEach(function (q) { q.n.remove(); }); blue = []; set.untag();
      root.classList.remove("live"); wave.className = "w28-wave"; dents.concat(links).forEach(function (d) { d.classList.remove("on"); }); set.clean();
      pink.forEach(function (q) { q.st = "pile"; q.n.classList.remove("afloat", "solo"); }); set.pose("point", "sit"); set.apply();
    };
    set.clean = function () { root.querySelectorAll(".w28-chip").forEach(function (c) { c.remove(); }); };
    // 수 딱지: 도우·로니의 조개 수, 양동이나 파도에 달린 수
    set.tag = function (at, text) { if (!main) return; const t = el("span", "w28-tag " + (at === "A" ? "a" : "b"), text); t.dataset.at = at; root.appendChild(t); tags.push(t); };
    set.untag = function () { tags.forEach(function (t) { t.remove(); }); tags = []; };
    // 이야기의 첫 장면. 아직 일은 일어나지 않았다
    set.start = function (k) {
      set.reset(); kind = k;
      if (k === "wave") { wave.classList.add("peek"); set.pose("wow", "oops"); set.tag("W", b + "개"); sfx("splash", 0.45); }
      if (k !== "wave") for (let i = 0; i < b; i++) { const q = shell(BLUE, "b"); q.st = k === "cmp" ? "loose" : "buck"; if (k === "more" && main) q.n.classList.add("hid"); q.i = i; blue.push(q); if (main && k === "cmp") hold(q); }
      if (k === "cmp") {
        pink.forEach(function (q) { q.st = "row"; }); set.pose("think", "think");
        set.tag("A", "도우 " + a); set.tag("B", "로니 " + b);
        blue.forEach(function (q) { if (!calm) again(q.n, "drop"); });
      }
      if (k === "more") { set.pose("sit", "bucket"); set.tag("M", b + "개"); if (main) sfx("bark_roni", 0.45); }
      set.apply();
    };
    function link(q) {   // 로니 조개 하나가 도우 조개 하나와 짝이 된다
      if (q.st !== "loose") return; q.st = "pair"; q.k = paired++; q.hold = false; q.n.classList.remove("drag"); set.apply(); sfx("pop", 0.7);
      const k = q.k; wait(330).then(function () { if (kind === "cmp" && links[k]) { links[k].classList.add("on"); again(pink[k].n, "hop"); again(q.n, "hop"); } });
    }
    async function washed() {
      set.untag(); wave.classList.add("full"); sfx("splashbig", 0.7); await wait(850);
      pink.forEach(function (q, i) { if (i < b) { q.st = "sea"; q.n.classList.add("afloat"); } }); dents.forEach(function (d) { d.classList.add("on"); });
      set.apply(); wave.classList.remove("full"); wave.classList.add("back"); sfx("whoosh", 0.4); await wait(1050);
    }
    async function poured() {
      set.untag(); for (const q of blue) { if (!root.isConnected) return; q.st = "add"; q.n.classList.remove("hid"); set.apply(); again(q.n, "drop"); sfx("pop", 0.6); await wait(260); }
      set.pose(null, "sit"); await wait(350);   // 다 쏟았으니 양동이는 이제 없다
    }
    // 저절로 끝까지 일어난다(보여 주기)
    set.run = async function () {
      if (kind === "wave") return washed(); if (kind === "more") return poured();
      for (const q of blue) if (q.st === "loose") { link(q); await wait(main ? 420 : 300); } await wait(400);
    };
    // 아이가 직접 일으킨다. 파도·양동이는 한 번, 견주기는 로니 조개를 하나씩
    set.play = function () {
      root.classList.add("live");
      return new Promise(function (done) {
        live = async function (q) {
          if (kind === "cmp") { q = q && q.st === "loose" ? q : blue.find(function (x) { return x.st === "loose" && !x.hold; }); if (!q) return; link(q); if (paired < b) return; }
          live = null; root.classList.remove("live"); if (kind === "wave") await washed(); else if (kind === "more") await poured(); else await wait(750);
          done();
        };
      });
    };
    set.idle = null; set.acted = function () { return !live || paired > 0; };
    // 로니 조개는 끌어도 되고 톡 눌러도 된다
    function hold(q) {
      let s = null; const n = q.n;
      n.addEventListener("pointerdown", function (e) { if (s || !live || q.st !== "loose") return; e.stopPropagation(); s = { x: e.clientX, y: e.clientY, l: n.offsetLeft, t: n.offsetTop }; q.hold = true; n.classList.add("drag"); try { n.setPointerCapture(e.pointerId); } catch (x) {} });
      n.addEventListener("pointermove", function (e) { if (s) { n.style.left = s.l + e.clientX - s.x + "px"; n.style.top = s.t + e.clientY - s.y + "px"; } });
      n.addEventListener("pointerup", function (e) { if (!s) return; e.stopPropagation(); s = null; void n.offsetWidth; q.hold = false; if (live) live(q); });
      n.addEventListener("pointercancel", function () { if (!s) return; s = null; q.hold = false; n.classList.remove("drag"); set.apply(); });
    }
    root.addEventListener("pointerup", function (e) { if (live) live(null); else if (set.idle) set.idle(e); });
    // 답을 센다: 남은 것 / 짝 없는 것 / 늘어난 것까지 모두
    set.count = async function (moved) {
      let list = [], from = 0;
      if (moved) list = kind === "wave" ? pink.slice(0, b) : blue; else if (kind === "more") { list = blue; from = a; again(root, "all"); } else list = pink.slice(b);
      if (!moved && kind === "more" && main) for (const q of pink) again(q.n, "hop");
      let v = from; for (const q of list) { v++; q.n.appendChild(el("span", "w28-chip", S(v))); if (kind === "cmp" && !moved) q.n.classList.add("solo"); again(q.n, "hop"); sfx("note_marimba", 0.45); await wait(200); }
      await wait(200);
    };
    set.reset(); return set;
  }

  // 팻말 줄: [이야기 자리] [팻말] [이야기 자리]
  function makeTop(slots) {
    const top = el("div", "w28-top"), s = [];
    function slot() { const d = el("div", "w28-slot"); s.push(d); top.appendChild(d); }
    if (slots > 0) slot(); top.appendChild(eq); if (slots > 1) slot();
    return { root: top, slots: s, fill: function (i, kind) { s[i].textContent = ""; s[i].appendChild(img(CARD[kind].src, "", CARD[kind].name)); s[i].className = "w28-slot in"; }, tag: function (i, t) { s[i].appendChild(el("span", "w28-stag", t)); s[i].classList.add("done"); }, drop: function (i) { s[i].textContent = ""; s[i].className = "w28-slot"; } };
  }
  function makeSet(top, beach) { const r = el("div", "w28-set"); r.appendChild(top.root); r.appendChild(beach.root); stage.appendChild(r); relayout = beach.apply; return r; }

  // 그림 카드 석 장. 끌어서 모래밭에 놓거나 톡 누른다
  function makeCards(beach, pick) {
    const row = el("div", "w28-cards"), cards = {}, born = Date.now();
    ["wave", "more", "cmp"].forEach(function (k, i) {
      const c = el("button", "w28-card"); c.type = "button"; c.style.setProperty("--i", i); c.appendChild(img(CARD[k].src, "", "")); c.appendChild(el("span", "", CARD[k].name)); c.dataset.kind = k; let s = null, skip = 0;
      function go() { if (row.busy || c.classList.contains("used")) { again(c, "nope"); sfx("poke", 0.35); return false; } pick(k, c); return true; }
      c.addEventListener("pointerdown", function (e) { if (s) return; if (!calm && Date.now() - born < 600) return; s = { x: e.clientX, y: e.clientY, far: false }; try { c.setPointerCapture(e.pointerId); } catch (x) {} });
      c.addEventListener("pointermove", function (e) { if (!s || row.busy) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (Math.abs(dx) + Math.abs(dy) > 9) s.far = true; if (s.far) { c.classList.add("drag"); c.style.transform = "translate(" + dx + "px," + dy + "px)"; beach.root.classList.toggle("over", over(e)); } });
      function over(e) { const r = beach.root.getBoundingClientRect(), q = c.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2, f = function (x, y) { return x > r.left && x < r.right && y > r.top && y < r.bottom; }; return f(e.clientX, e.clientY) || f(cx, cy); }
      function end(e) {
        if (!s) return; const q = s; s = null; skip = Date.now(); const ok = !q.far || over(e); beach.root.classList.remove("over"); c.classList.remove("drag"); if (!(e.type === "pointerup" && ok && go())) sfx(q.far ? "whiff" : "poke", 0.3); c.style.transform = "";
      }
      c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end);
      c.addEventListener("click", function () { if (Date.now() - skip > 400 && Date.now() - born > 600) go(); });   // 자판으로 고를 때
      row.appendChild(c); cards[k] = c;
    });
    row.cards = cards; row.free = function (on) { row.busy = !on; row.classList.toggle("off", !on); };
    return row;
  }

  /* 0: 시작 화면 */
  function intro() {
    enter(-1, "intro"); msg.textContent = "";
    const title = el("p", "why-title", "왜 그럴까?"); title.appendChild(el("b", "", "내가 만드는 문제")); stage.appendChild(title);
    const fan = el("div", "w28-fan"); ["wave", "more", "cmp"].forEach(function (k) { const c = el("div", "w28-card"); c.appendChild(img(CARD[k].src, "", CARD[k].name)); fan.appendChild(c); }); stage.appendChild(fan);
    const d = el("div", "w28-dogs"); d.appendChild(img(DOUGH.cheer, "why-dog w28-dough", "도우")); d.appendChild(img(RON.run, "why-dog run w28-ron", "로니")); stage.appendChild(d); fit();
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 식 하나로 이야기 만들기 */
  function play() {
    const a = R().n[0], b = R().n[1], goal = R().goal, tok = enter(0, "play"), beach = makeBeach(a, b, "main"), top = makeTop(2), set = makeSet(top, beach), made = []; let tried = false;
    const row = makeCards(beach, pick); set.appendChild(row); beach.idle = function () { if (!row.busy) { row.childNodes.forEach(function (c) { again(c, "nope"); }); sfx("poke", 0.35); } else sfx("poke", 0.2); };
    function ask() { row.free(true); showEq(a, goal[made.length], b); beach.pose("point", "sit"); }
    ask(); say("이 식으로 이야기를 만들어 줘!", "tell"); fit();
    heard(tok).then(function () { if (!row.busy && !made.length && !tried) { say("카드를 모래밭에 놓아 봐!", "make"); row.childNodes.forEach(function (c) { again(c, "nope"); }); } });
    async function pick(kind, card) {
      const i = made.length, op = CARD[kind].op, ok = op === goal[i]; tried = true; row.free(false); card.classList.add("used"); top.fill(i, kind); sfx("m_paper", 0.8); beach.start(kind); story(kind, a, b);
      let hint = true; heard(tok).then(function () { return after(150, tok); }).then(function () {
        if (!hint || beach.acted()) return; const h = { wave: ["파도를 톡 눌러 봐!", "tapWave"], cmp: ["로니 조개를 도우 조개랑 짝지어 봐!", "tapPair"], more: ["양동이를 톡 눌러 봐!", "tapMore"] }[kind]; say(h[0], h[1]);
      });
      await after(350, tok); await beach.play(); hint = false; if (tok !== scene) return;
      const r = result(kind, a, b);
      if (!ok) { again(eq, "flip"); sfx("turn", 0.7); }
      showEq(a, op, b); await beach.count(); if (tok !== scene) return; await heard(tok);
      showEq(a, op, b, r); sfx("unlock", 0.6); beach.pose("cheer", "cheer");
      if (kind === "wave") say("파도가 지나가고 " + r + "개가 남았어", "left" + r); else if (kind === "cmp") say("짝이 없는 조개가 " + r + "개야", "solo" + r); else say("조개가 늘었어. 그래서 더하기!", "grow");
      await rest(700, tok);
      if (!ok) {   // 팻말과 다른 이야기: 식이 바뀐 것을 보고, 처음 식으로 돌아간다
        say("이야기가 달라져서 식이 바뀌었어!", "flip"); again(eq, "flip"); beach.pose("wow", "cheer"); await rest(700, tok);
        top.drop(i); card.classList.remove("used"); again(card, "back"); beach.reset(); ask(); again(eq, "flip"); say("다시 만들어 보자!", "back"); return;
      }
      top.tag(i, a + op + b + "=" + r); sfx("stamp", 0.6); made.push(kind); await after(500, tok);
      if (made.length < 2) {
        beach.reset(); ask(); if (goal[1] === goal[0]) say("같은 식으로 다른 이야기도 만들어 봐!", "other"); else { again(eq, "flip"); sfx("turn", 0.6); say("이번엔 빼기 이야기를 만들어 봐!", "minus"); } return;
      }
      // 깨닫는 순간: 두 이야기가 팻말 하나로 모인다
      const same = goal[0] === goal[1]; beach.clean(); row.remove(); await after(600, tok); set.classList.add("w28-aha"); again(eq, "bump"); beach.pose("cheer", "cheer"); sfx("fanfare", 0.6); burst(eq, 16, SHELLS);
      say(same ? "이야기는 다른데, 식은 똑같아!" : "하는 일이 달라서, 이번엔 식도 달라!", same ? "aha" : "aha2"); fit();
      if (!same) for (let k = 0; k < 2; k++) { showEq(a, goal[k], b, result(made[k], a, b)); again(eq, "flip"); again(top.slots[k], "ping"); sfx("turn", 0.6); await after(1200, tok); }   // 이야기를 따라 식이 바뀐다
      await rest(700, tok);
      button("눈으로 맞히기 →", "primary", function () { look(0); });
    }
  }

  // 보기 단추들. pick 이 돌려준 약속이 끝날 때까지 다른 단추는 흔들리기만 한다
  function choices(opts, pick) {
    let busy = false;
    opts.forEach(function (o) { const btn = button(o, "", function () { if (busy) { again(btn, "w28-nope"); return; } busy = true; Promise.resolve(pick(o, btn)).then(function () { busy = false; }); }); });
  }

  /* 2부: 이야기를 보고 식 고르기(두 문제) */
  function look(i) {
    const Q = R().look[i], kind = Q[0], a = Q[1], b = Q[2], op = CARD[kind].op, right = a + " " + op + " " + b, tok = enter(1, "look"), beach = makeBeach(a, b, "main"), top = makeTop(1);
    makeSet(top, beach); top.fill(0, kind); let turn = 0;
    function q() { const my = ++turn; beach.start(kind); setEq([["?", "w28-q"]]); story(kind, a, b); heard(tok).then(function () { if (my === turn) say("어떤 식이 맞을까?", "which"); }); }
    q(); beach.idle = function () { beach.pink.forEach(function (s) { again(s.n, "hop"); }); sfx("poke", 0.3); }; 
    choices(Q[3], async function (o, btn) {
      turn++; const p = o.split(" ");
      if (o === right) {
        actions.textContent = ""; showEq(a, op, b); say("맞아! 이야기에 딱 맞는 식이야!", "right"); sfx("correct", 0.7); burst(eq, 10, SHELLS); await beach.run(); await beach.count(); if (tok !== scene) return;
        showEq(a, op, b, result(kind, a, b)); beach.pose("cheer", "cheer"); sfx("sparkle", 0.6); await rest(500, tok);
        button(i ? "두 이야기 견주기 →" : "하나 더 →", "primary", function () { if (i) duo(); else look(1); }); return;
      }
      btn.disabled = true; setEq([p[0], [p[1], opCls(p[1])], p[2]]);
      if (p[1] !== op) {   // 더하기·빼기를 바꿔 고름: 조개가 어떻게 되는지 보여 준다
        const h = { wave: ["떠내려가면 조개가 줄어들어", "down"], more: ["더 주워 오면 조개가 늘어나", "up"], cmp: ["짝 짓고 남은 조개를 찾으면 빼기야", "pairs"] }[kind]; say(h[0], h[1]); await beach.run(); if (kind !== "wave") await beach.count();
      } else { say("조개를 다시 세어 보자!", "recount"); await beach.run(); await beach.count(true); }
      if (tok !== scene) return; await rest(900, tok); q();
    });
    fit();
  }

  /* 3부: 두 이야기의 식이 같을까? */
  function duo() {
    const D = R().duo, same = CARD[D[0][0]].op === CARD[D[1][0]].op, tok = enter(2, "duo"), pans = el("div", "w28-pans"), ps = [];
    D.forEach(function (d) {
      const b = makeBeach(d[1], d[2], "mini"); b.root.appendChild(img(CARD[d[0]].src, "w28-pic " + d[0], CARD[d[0]].name)); const line = el("p", "w28-line"); b.root.appendChild(line); b.line = line;
      b.first = function () { b.start(d[0]); line.className = "w28-line"; line.textContent = d[0] === "wave" ? d[1] + "개 중 " + d[2] + "개 떠내려감" : d[0] === "cmp" ? "도우 " + d[1] + "개, 로니 " + d[2] + "개" : d[1] + "개에 " + d[2] + "개 더"; };
      b.show = async function () {
        b.root.classList.add("lit"); await b.run(); await b.count(); const op = CARD[d[0]].op; line.textContent = ""; line.className = "w28-line eq"; again(line, "pop");
        [S(d[1]), [op, opCls(op)], S(d[2]), "=", [S(result(d[0], d[1], d[2])), "w28-res"]].forEach(function (x) { line.appendChild(typeof x === "string" ? el("span", "", x) : el("span", x[1], x[0])); }); sfx("pop2", 0.6); await wait(350); b.root.classList.remove("lit");
      };
      b.root.addEventListener("pointerup", function () { again(b.root, "bump"); sfx("poke", 0.3); }); pans.appendChild(b.root); ps.push(b);
    });
    const dogs = el("div", "w28-dogs"), dough = img(DOUGH.think, "why-dog w28-dough", "도우"), ron = img(RON.sit, "why-dog w28-ron", "로니"); dogs.appendChild(dough); dogs.appendChild(ron);
    stage.appendChild(pans); stage.appendChild(dogs); relayout = function () { ps.forEach(function (b) { b.apply(); }); }; let turn = 0;
    function pose(d, r) { dough.src = DOUGH[d]; ron.src = RON[r]; dough.classList.toggle("cheer", d === "cheer"); ron.classList.toggle("cheer", r === "cheer"); }
    async function q(tellAll) {
      const my = ++turn; ps.forEach(function (b) { b.first(); }); pose("think", "sit");
      if (tellAll) for (let i = 0; i < 2; i++) { ps[i].root.classList.add("lit"); story(D[i][0], D[i][1], D[i][2]); await heard(tok); ps[i].root.classList.remove("lit"); if (my !== turn) return; }
      say("두 이야기의 식이 같을까?", "duo");
    }
    q(true);
    choices(["같아!", "달라!"], async function (o, btn) {
      turn++; ps.forEach(function (b) { b.root.classList.remove("lit"); }); const ok = (o === "같아!") === same;
      if (!ok) { btn.disabled = true; pose("point", "think"); say("조개가 어떻게 되는지 같이 보자!", "watch"); for (const b of ps) { await b.show(); if (tok !== scene) return; } await rest(1300, tok); q(false); return; }
      actions.textContent = ""; sfx("correct", 0.7); pose("cheer", "sit"); for (const b of ps) { await b.show(); if (tok !== scene) return; }
      await rest(500, tok); ps.forEach(function (b) { b.root.classList.add("glow"); again(b.root, "bump"); burst(b.line, 7, SHELLS); }); pose("cheer", "cheer"); sfx("sparkle", 0.6);
      say(same ? "맞아! 둘 다 똑같은 빼기야!" : "맞아! 하나는 더하기, 하나는 빼기!", same ? "same" : "diff"); await rest(600, tok); button("다 했다 →", "primary", tell);
    });
    fit();
  }

  /* 끝: 식 하나로 내 이야기를 만들어 말한다. 빼기는 조개가 바다로, 더하기는 양동이 조개가 모래밭으로 와서 이야기를 도와준다 */
  function tell() {
    const T = R().tell, a = T[0], b = T[1]; enter(3, "tell"); const beach = makeBeach(a, b, "main"), top = makeTop(0); makeSet(top, beach);
    showEq(a, T[2], b); say("이 식으로 이야기를 만들어 줘!", "tell");
    if (T[2] === "+") {   // 더하기: 누르면 로니가 양동이를 쏟고, 한 번 더 누르면 다시 담는다
      let busy = false, out = false; const fill = function () { beach.start("more"); beach.pose("think"); beach.root.classList.add("live"); }; fill();
      beach.idle = async function () {
        if (busy) { sfx("poke", 0.2); return; } if (out) { out = false; fill(); return; }
        busy = true; beach.root.classList.remove("live"); await beach.run(); busy = false; out = true;
      };
    } else {   // 빼기: 조개를 누르면 바다로 갔다가, 다시 누르면 돌아온다
      beach.pose("think", "sit"); beach.idle = function () { beach.pink.forEach(function (s) { again(s.n, "hop"); }); sfx("pop2", 0.4); };
      beach.pink.forEach(function (q) { q.n.classList.add("free"); q.sn = a; q.n.addEventListener("pointerup", function (e) { e.stopPropagation(); const out = q.st === "pile"; q.st = out ? "sea" : "pile"; q.n.classList.toggle("afloat", out); beach.apply(); sfx(out ? "splash" : "pop", 0.5); }); });
    }
    stage.appendChild(el("p", "why-note", "어른에게: 무엇이 있었고, 무슨 일이 일어났고, 무엇을 묻는지 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); }); K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home); fit();
  }

  intro();
})();
