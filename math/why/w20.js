/* 20주: 길이 재기(뼈다귀 몇 개만큼). 띄엄띄엄 놓으면 적게, 겹치면 많게 나온다. 왼쪽 끝부터 빈틈없이 붙이면 딱 맞는다.
   마지막에 재는 물건(뼈다귀·하트)이 다르면 개수만 보고는 모른다는 것을 보여 21주(cm 자)로 잇는다.
   길이의 단위는 모두 뼈다귀 하나(--u). 하트 하나 = 뼈다귀의 5/7 이라서 하트 7개 = 뼈다귀 5개. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 20, voice: "voice/w20/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const A = "art/", BONE = A + "w20-bone.webp", HEART = A + "w20-heart.webp", HW = 5 / 7;
  const DOUGH = { lie: A + "w20-dough-lie.webp", wow: A + "w20-dough-liewow.webp", think: A + "w20-dough-liethink.webp" };
  const SIT = { think: A + "w14-dough-think.webp", point: A + "w14-dough-point.webp", cheer: A + "w14-dough-cheer.webp" };
  const RON = { sit: K.RON.sit, run: K.RON.run, cheer: K.RON.cheer, nose: A + "w20-ronnie-nose.webp", bone: A + "w14-ronnie-bone.webp" };
  const NOSE = 0.15;           // 코 그림에서 코끝의 가로 자리(왼쪽 0 ~ 오른쪽 1)
  const RW = 1.2;            // 로니 그림 한 변(뼈다귀 단위)
  eq.classList.add("w20-eq");
  const THING = {
    cushion: { src: A + "w20-cushion.webp", box: "1000 / 172", name: "방석", len: 5 }, bench: { src: A + "w20-bench.webp", box: "1000 / 192", name: "벤치", len: 4 }, scarf: { src: A + "w20-scarf.webp", box: "1000 / 134", name: "목도리", len: 6 },
    bread: { src: A + "w20-bread.webp", box: "1000 / 157", name: "빵", len: 6 }, log: { src: A + "w20-log.webp", box: "1000 / 172", name: "통나무", len: 5 }, train: { src: A + "w20-train.webp", box: "1000 / 235", name: "기차", len: 4 }
  };
  // 자세·물건이 바뀔 때 그림이 늦게 뜨지 않게 미리 받아 둔다
  [DOUGH, SIT, RON].forEach(function (o) { Object.keys(o).forEach(function (k) { new Image().src = o[k]; }); });
  Object.keys(THING).forEach(function (k) { new Image().src = THING[k].src; }); [HEART, A + "w20-ribbon.webp", A + "w20-ribbon-roll.webp"].forEach(function (u) { new Image().src = u; });
  function row(n, from) { const a = []; for (let i = 0; i < n; i++) a.push((from || 0) + i); return a; }
  function lap(L, n) { const a = []; for (let i = 0; i < n; i++) a.push((L - 1) * i / (n - 1)); return a; }
  // 한 판: 직접 잴 물건(띄엄띄엄 자리, 겹친 개수) / 눈으로 맞힐 물건 / 바르게 잰 쪽 / 리본 둘
  const ROUNDS = [
    { play: "cushion", gap: [0.4, 1.9, 3.6], lap: 7, aha: "aha5", look: "bread", at: [0, 2, 3, 5], opts: [4, 6, 7], duo: [[0.4, 1.8, 3.4], row(5)], right: 1, rib: [["bone", 5], ["heart", 7]], end: "endSame" },
    { play: "bench", gap: [0.2, 1.5, 2.9], lap: 6, aha: "aha4", look: "log", at: [1, 2, 4], opts: [3, 4, 5], duo: [row(4), lap(4, 6)], right: 0, rib: [["bone", 4], ["bone", 6]], end: "endKnow" },
    { play: "scarf", gap: [0.4, 1.9, 3.3, 4.7], lap: 9, aha: "aha6", look: "train", at: lap(4, 7), opts: [4, 5, 7], duo: [row(5, 0.5), row(6)], right: 1, rib: [["heart", 5], ["bone", 4]], end: "endLess" }
  ];
  const ENDS = { endSame: "길이는 같은데 개수가 달라!", endLess: "개수는 적은데 더 길어!", endKnow: "같은 걸로 재면 바로 알아!" };
  let round = 0, scene = 0;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function enter(step, m) { scene++; K.clear(step); stage.classList.add("w20-stage", "w20-" + m); fit(); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 내레이션 줄 길이(초). kit 의 speak 는 앞 줄을 바로 끊으므로 앞 줄이 끝난 뒤에 다음 줄을 말한다
  const LEN = { start: 5.06, gap: 3.97, lap: 2.54, differ: 3.24, push: 3.24, nose: 2.36, add: 3.22, aha5: 4.17, aha4: 4.66, aha6: 4.92, look: 3.82, hintGap: 2.34, hintLap: 2.1, right: 4.02, which: 2.64, whichHint: 2.9, whichEnd: 3.48, ribbon: 1.74, diffTool: 3.26, sameTool: 3.62, unroll: 3.43, endSame: 3.08, endLess: 3.38, endKnow: 3.64, tell: 2.76 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); if (name) talkEnd = Date.now() + (LEN[name] || 4) * 1000 + 250; }
  function heard(tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, Math.max(0, talkEnd - Date.now())); }); }
  // 앞 줄이 끝난 뒤에 말한다. 기다리는 사이 새 말이 생기면 마지막 것만 말한다
  let queued = 0;
  function sayLater(tok, still, text, name) { const q = ++queued; (function go() { heard(tok).then(function () { if (q !== queued || !still()) return; if (Date.now() < talkEnd) go(); else say(text, name); }); })(); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }

  /* 뼈다귀 하나의 크기(--u)를 무대에 꼭 차게 정한다 */
  function fit() {
    stage.classList.toggle("w20-wide", K.scene.clientWidth >= 640);
    if (!stage.firstChild) return;
    stage.style.setProperty("--u", "4px");
    const W = stage.clientWidth - 4, H = stage.clientHeight - 8; let u = 175;
    // 견주기: 화면 모양에 따라 카드를 나란히 두고, 남는 자리만큼 도우(--dog, 뼈다귀 단위)를 키운다
    const L = parseFloat(stage.dataset.len) || 5, q = W / H, duoS = stage.classList.contains("w20-duo"), side = q > 1.4, low = side && H < 300;
    stage.classList.toggle("w20-side", duoS && side); stage.classList.toggle("w20-low", duoS && low);
    const dog = low && duoS ? 2.3 : duoS && side ? (2 * L + 1.5) / q - 3.1 : !duoS && stage.classList.contains("w20-wide") ? (q * 5.3 - L - 1.1) / 1.5 : Math.max(2.6, Math.min(L / 1.5, (L + 0.7) / q - (duoS ? 5.8 : 5.4)));
    stage.style.setProperty("--dog", Math.max(2.3, Math.min(4, dog)).toFixed(3));
    for (let i = 0; i < 8; i++) {
      stage.style.setProperty("--u", u.toFixed(2) + "px");
      let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
      for (const c of stage.children) { const q = c.getBoundingClientRect(); if (!q.width) continue; l = Math.min(l, q.left); r = Math.max(r, q.right); t = Math.min(t, q.top); b = Math.max(b, q.bottom); }
      const cw = r - l, ch = b - t;
      if ((cw <= W && ch <= H) || u <= 18) break;
      u = Math.max(18, u * Math.min(1, W / cw, H / ch) * 0.99);
    }
  }
  function U() { return parseFloat(stage.style.getPropertyValue("--u")) || 40; }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(msg); ro.observe(actions); ro.observe(eq); ro.observe(K.scene); }

  function setX(b, x) { b.x = x; b.n.style.setProperty("--x", x.toFixed(4)); }
  function number(b, i) { if (!b.num) { b.num = el("span", "w20-num", ""); b.n.appendChild(b.num); } b.num.textContent = String(i); }

  /* 재는 자리: 물건 + 그 아래 뼈다귀를 놓는 널빤지. opt.dough 누운 도우, opt.ron 로니, opt.pile 남은 뼈다귀 접시 */
  function makeRig(key, opt) {
    opt = opt || {};
    const T = THING[key], L = T.len, root = el("div", "w20-set"), rig = el("div", "w20-rig"); rig.style.setProperty("--L", L);
    let dough = null, ron = null, rimg = null, pile = null, live = false;
    const thing = el("div", "w20-thing w20-t-" + key), ti = img(T.src, "w20-timg", T.name); ti.style.aspectRatio = T.box;
    if (opt.dough) { dough = img(DOUGH.lie, "why-dog w20-lie", "도우"); rig.appendChild(dough); }
    thing.appendChild(ti); rig.appendChild(thing);
    const lane = el("div", "w20-lane"); lane.setAttribute("aria-label", T.name + " 길이를 재는 자리"); rig.appendChild(lane);
    lane.appendChild(el("i", "w20-guide")); lane.appendChild(el("i", "w20-guide end"));
    if (opt.ron) {
      const floor = el("div", "w20-floor"); ron = el("button", "w20-ron"); ron.type = "button"; ron.setAttribute("aria-label", "로니");
      rimg = img(RON.sit, "why-dog small", ""); ron.appendChild(rimg); floor.appendChild(ron); rig.appendChild(floor);
    }
    root.appendChild(rig);
    if (opt.pile) { pile = el("div", "w20-pile"); root.appendChild(pile); }
    const set = { root: root, rig: rig, lane: lane, ron: ron, pile: pile, bones: [], L: L, thing: thing };
    set.pose = function (d, r) {
      if (dough && d) { dough.src = DOUGH[d]; dough.classList.toggle("w20-hop", d === "wow"); }
      if (rimg && r) { rimg.src = RON[r]; rimg.classList.toggle("run", r === "run"); rimg.classList.toggle("cheer", r === "cheer"); if (r !== "nose") ron.classList.remove("sniff"); }
    };
    // 로니의 가운데를 x(뼈다귀 단위)로. 코 자세에서는 코끝이 x 에 온다(오른쪽 절반이면 뒤집는다)
    set.go = function (x, nose) {
      const flip = !!nose && x > L / 2; ron.classList.toggle("flip", flip);
      let rx = nose ? x - (flip ? 1 - NOSE : NOSE) * RW : x - RW / 2; if (!nose) rx = Math.max(0, Math.min(L - RW, rx));
      ron.style.setProperty("--rx", rx.toFixed(3)); if (nose) { set.pose(null, "nose"); ron.classList.add("sniff"); }
    };
    if (ron) set.go(L / 2);
    set.put = function (x, up) {
      const n = el("div", "w20-bone"); n.appendChild(img(BONE, "w20-bimg", "뼈다귀")); const b = { n: n, x: 0 }; setX(b, x);
      if (up) n.classList.add(up > 0 ? "hi" : "lo"); lane.appendChild(n); set.bones.push(b); set.bones.sort(function (p, q) { return p.x - q.x; }); return b;
    };
    set.empty = function () { set.bones.forEach(function (b) { b.n.remove(); }); set.bones = []; set.marks(false); };
    // 로니가 달리며 하나씩 놓는다(번호를 붙여 센다)
    set.lay = async function (xs, over, tok) {
      set.empty(); set.pose(null, "run");
      for (let i = 0; i < xs.length; i++) {
        set.go(xs[i] + 0.5); const b = set.put(xs[i], over ? (i % 2 ? -1 : 1) : 0); number(b, i + 1); again(b.n, "landed"); sfx("pop", 0.6);
        await after(over ? 260 : 420, tok);
      }
    };
    // 빈틈 목록 [{a, w}]
    set.gaps = function () {
      const g = []; let p = 0; set.bones.forEach(function (b) { if (b.x - p > 0.02) g.push({ a: p, w: b.x - p }); p = Math.max(p, b.x + 1); }); if (L - p > 0.02) g.push({ a: p, w: L - p }); return g;
    };
    set.marks = function (on) {
      lane.querySelectorAll(".w20-gap").forEach(function (n) { n.remove(); });
      if (on) set.gaps().forEach(function (g) { const n = el("i", "w20-gap"); n.style.setProperty("--x", g.a); n.style.setProperty("--w", g.w); lane.insertBefore(n, lane.firstChild); });
    };
    // 끝까지 딱 맞은 뒤 처음부터 하나씩 센다
    set.count = async function (tok) {
      set.marks(false);
      for (let i = 0; i < set.bones.length; i++) { const b = set.bones[i]; number(b, i + 1); again(b.n, "hop"); sfx("note_marimba", 0.7); await after(330, tok); }
    };
    // 빈틈마다 뼈다귀가 쏙 들어가거나, 겹친 뼈다귀가 빠진다
    set.fix = async function (tok) {
      const hi = set.bones.filter(function (b) { return b.n.classList.contains("lo"); });
      if (hi.length) {
        hi.forEach(function (b) { b.n.classList.add("blink"); }); await after(900, tok);
        for (const b of hi) { b.n.classList.add("off"); sfx("pop2", 0.5); set.bones.splice(set.bones.indexOf(b), 1); await after(260, tok); b.n.remove(); }
        set.bones.forEach(function (b) { b.n.classList.remove("hi"); if (b.num) { b.num.remove(); b.num = null; } });
      } else {
        set.marks(true); await after(500, tok); set.bones.forEach(function (b) { if (b.num) { b.num.remove(); b.num = null; } });
        for (const g of set.gaps()) for (let k = 0; k < Math.round(g.w); k++) {
          if (ron) set.go(g.a + k + 0.5, true); await after(750, tok); const b = set.put(g.a + k); again(b.n, "landed"); sfx("pop", 0.7); set.marks(true); await after(300, tok);
        }
      }
    };

    /* 손으로 밀어 붙이기. 옆 뼈다귀에 닿으면 함께 밀린다 */
    let hooks = {};
    function done() { return set.bones.length === L && set.bones.every(function (b, i) { return Math.abs(b.x - i) < 0.02; }); }
    function moved() {
      set.marks(true);
      if (done()) { live = false; lane.classList.remove("live"); set.marks(false); set.bones.forEach(function (b, i) { setX(b, i); }); hooks.onDone(); return; }
      hooks.onMove();
    }
    function pushTo(i, x) {
      const B = set.bones, n = B.length; setX(B[i], Math.max(i, Math.min(L - n + i, x)));
      for (let j = i - 1; j >= 0; j--) if (B[j].x > B[j + 1].x - 1) setX(B[j], B[j + 1].x - 1);
      for (let j = i + 1; j < n; j++) if (B[j].x < B[j - 1].x + 1) setX(B[j], B[j - 1].x + 1);
    }
    function settle(b) {
      const i = set.bones.indexOf(b), lo = i ? set.bones[i - 1].x + 1 : 0, hi = i < set.bones.length - 1 ? set.bones[i + 1].x - 1 : L - 1;
      if (b.x - lo < 0.32) setX(b, lo); else if (hi - b.x < 0.15) setX(b, hi);
      // 민 뼈다귀 앞쪽도 끝에 거의 닿았으면 딱 붙는다
      let p = 0; set.bones.forEach(function (c) { if (c.x - p > 0 && c.x - p < 0.12) setX(c, p); p = c.x + 1; });
    }
    function drag(node, down, move, up) {
      let s = null;
      node.addEventListener("pointerdown", function (e) { if (s || !live) { if (!live && hooks.onEarly) hooks.onEarly(); return; } e.preventDefault(); s = { x: e.clientX, y: e.clientY, far: false }; try { node.setPointerCapture(e.pointerId); } catch (x) {} down(); });
      node.addEventListener("pointermove", function (e) { if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (Math.abs(dx) + Math.abs(dy) > 8) s.far = true; if (s.far) move(dx, dy); });
      function end(e) { if (!s) return; const f = s.far; s = null; up(e, f, e.type === "pointercancel"); }
      node.addEventListener("pointerup", end); node.addEventListener("pointercancel", end);
    }
    function arm(b) {
      let x0 = 0; b.n.classList.add("grab");
      drag(b.n, function () { x0 = b.x; b.n.classList.add("held"); }, function (dx) { if (live) pushTo(set.bones.indexOf(b), x0 + dx / U()); }, function (e, far) {
        b.n.classList.remove("held"); if (!live) return;
        if (!far) { const i = set.bones.indexOf(b), lo = i ? set.bones[i - 1].x + 1 : 0; if (b.x - lo < 0.02) again(b.n, "hop"); setX(b, lo); }
        settle(b); sfx(set.gaps().length ? "m_wood" : "pop", 0.6); moved();
      });
    }
    function spare() {
      const n = el("div", "w20-spare"), im = img(BONE, "w20-bimg", "남은 뼈다귀"); n.appendChild(im); pile.appendChild(n);
      drag(n, function () { n.classList.add("held"); }, function (dx, dy) { im.style.transform = "translate(" + dx + "px," + dy + "px)"; }, function (e, far, cancel) {
        n.classList.remove("held"); const from = im.getBoundingClientRect(); im.style.transform = ""; if (!live || cancel) return;
        const f = lane.getBoundingClientRect(), over = e.clientX > f.left - 40 && e.clientX < f.right + 40 && e.clientY > f.top - 50 && e.clientY < f.bottom + 50;
        if (far && !over) { again(n, "nope"); sfx("poke", 0.4); return; }
        const want = far ? (from.left - f.left) / U() : 0, big = set.gaps().filter(function (g) { return g.w > 0.98; });
        if (!big.length) { again(n, "nope"); sfx("poke", 0.5); hooks.onTight(); return; }
        const g = big.reduce(function (p, q) { const d = function (o) { return Math.max(0, o.a - want, want - (o.a + o.w - 1)); }; return d(q) < d(p) - 0.01 ? q : p; });
        const b = set.put(Math.max(g.a, Math.min(g.a + g.w - 1, want))); arm(b); settle(b); n.remove(); again(b.n, "landed"); sfx("pop", 0.8); moved();
      });
    }
    set.interactive = function (h, extra) { hooks = h; live = true; lane.classList.add("live"); set.bones.forEach(arm); for (let i = 0; i < extra; i++) spare(); set.marks(true); };
    return set;
  }
  function chips(list) { setEq(list.map(function (c) { return [c[0] + " " + c[1] + "개", "w20-chip" + (c[2] ? " " + c[2] : "")]; })); }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); msg.textContent = "";
    const title = el("p", "why-title", "왜 그럴까?"); title.appendChild(el("b", "", "길이 재기")); stage.appendChild(title);
    const s = makeRig("cushion", { dough: true, ron: true }); R().gap.forEach(function (x) { s.put(x); }); s.pose("lie", "bone"); stage.appendChild(s.root); fit();
    button("시작!", "primary", function () { sfx("bark_roni", 0.6); play(); });
  }

  /* 1부: 로니가 두 번 재 보고(띄엄띄엄·겹쳐서), 아이가 손으로 밀어 딱 붙인다 */
  function play() {
    const r = R(), T = THING[r.play], tok = enter(0, "play"), s = makeRig(r.play, { dough: true, ron: true, pile: true }); stage.appendChild(s.root); fit();
    const list = []; chips(list); say("로니를 콕 눌러 봐!", "start"); s.pose("lie", "bone"); s.ron.classList.add("ask");
    let phase = "gap", added = false, nagged = 0;
    function poke() { if (phase === "slide" || phase === "done") return; again(s.ron, "nope"); }
    s.root.addEventListener("pointerdown", function (e) { if (phase === "slide" && e.target.closest(".w20-floor")) { again(s.ron, "nope"); sfx("bark_roni", 0.4); return; } if (!s.ron.contains(e.target) && phase !== "slide" && phase !== "done") { poke(); sfx("poke", 0.3); } });
    s.ron.addEventListener("click", async function () {
      if (phase !== "gap" && phase !== "lap") { again(s.ron, "nope"); sfx("bark_roni", 0.4); return; }
      const over = phase === "lap"; phase = "busy"; s.ron.classList.remove("ask"); sfx("bark_roni", 0.6);
      await s.lay(over ? lap(s.L, r.lap) : r.gap, over, tok); await heard(tok);
      s.pose(over ? "think" : "lie", "sit"); s.go(s.L / 2); sfx("pop2", 0.6);
      if (!over) { list.push(["띄엄띄엄", r.gap.length]); chips(list); say("띄엄띄엄! 한 번 더 콕!", "gap"); s.marks(true); phase = "lap"; s.ron.classList.add("ask"); return; }
      list.push(["겹쳐서", r.lap]); chips(list); say("이번엔 겹쳐 놓았어!", "lap");
      await rest(500, tok); say("어? 잴 때마다 달라!", "differ"); s.pose("think", "sit"); eq.classList.add("shaky"); await rest(700, tok); eq.classList.remove("shaky");
      s.empty(); r.gap.forEach(function (x) { again(s.put(x).n, "landed"); }); sfx("whoosh", 0.4); phase = "slide";
      say("왼쪽 끝부터 딱 붙여 봐!", "push"); s.pose("lie"); sniff();
      s.interactive({ onMove: onMove, onTight: onTight, onDone: onDone }, s.L - r.gap.length + 1); fit();
    });
    function sniff(big) { const g = s.gaps(); if (!g.length) return; const p = big ? g.reduce(function (a, b) { return b.w > a.w ? b : a; }) : g[0]; s.go(p.a + p.w / 2, true); }
    function onMove() {
      sniff(); const g = s.gaps();
      if (!added && g.length === 1 && Math.abs(g[0].a - s.bones.length) < 0.02) { added = true; sayLater(tok, function () { return phase === "slide"; }, "남은 자리에도 놓아 줘!", "add"); }
    }
    function onTight() { sniff(true); if (Date.now() - nagged < 3500) return; nagged = Date.now(); { sayLater(tok, function () { return phase === "slide" && s.gaps().every(function (g) { return g.w < 0.98; }); }, "킁킁, 여기 빈틈이 있어!", "nose"); } }
    async function onDone() {
      phase = "done"; s.pose("lie", "sit"); s.go(s.L / 2); await heard(tok); await after(500, tok);
      s.lane.classList.add("fit"); s.rig.classList.add("fit"); sfx("unlock", 0.8); await s.count(tok); await after(300, tok);
      list.push(["딱 붙여", s.L, "best"]); chips(list); say(T.name + (r.play === "cushion" ? "은" : "는") + " 뼈다귀 " + s.L + "개만큼!", r.aha);
      s.pose("wow", "cheer"); sfx("fanfare", 0.6); sfx("bark_dough", 0.5); burst(s.lane, 16, [BONE]); again(s.thing, "w20-boing");
      await rest(900, tok); button("눈으로 맞히기 →", "primary", look);
    }
  }

  /* 2부: 잘못 놓은 것을 보고, 바르게 재면 몇 개일지 눈으로 맞히기 */
  function look() {
    const r = R(), tok = enter(1, "look"), s = makeRig(r.look, { dough: true, ron: true }), over = r.at.length > THING[r.look].len; stage.appendChild(s.root); fit();
    r.at.forEach(function (x, i) { s.put(x, over ? (i % 2 ? -1 : 1) : 0); }); s.pose("think", "sit"); s.go(s.L / 2);
    chips([["로니는", r.at.length]]); say("바르게 재면 몇 개일까?", "look");
    let shown = false, busy = false; const btns = [];
    async function show() { if (over) s.pose(null, "run"); await s.fix(tok); s.marks(false); s.pose(null, "sit"); s.go(s.L / 2); }
    r.opts.forEach(function (n) {
      const btn = button(n + "개", "", async function () {
        if (busy) { again(btn, "w20-nope"); sfx("poke", 0.3); return; } busy = true;
        if (n !== s.L) {
          btn.disabled = true; btns.forEach(function (x) { x.classList.add("w20-hold"); });
          if (!shown) { shown = true; say(over ? "겹친 뼈다귀는 빼 보자!" : "빈틈에도 넣어 보자!", over ? "hintLap" : "hintGap"); await show(); await rest(400, tok); }
          else s.bones.forEach(function (b) { again(b.n, "hop"); });
          say("바르게 재면 몇 개일까?", "look"); s.pose("think", "sit"); busy = false; btns.forEach(function (x) { x.classList.remove("w20-hold"); }); return;
        }
        actions.textContent = ""; say("맞아! 빈틈없이, 안 겹치게!", "right"); s.pose("wow", "cheer"); sfx("correct", 0.7); burst(msg, 10, [BONE]);
        if (!shown) { await after(900, tok); await show(); }
        s.lane.classList.add("fit"); await s.count(tok); chips([["로니는", r.at.length], ["바르게", s.L, "best"]]); s.pose("wow", "cheer"); sfx("sparkle", 0.6); burst(s.lane, 10, [BONE]);
        await rest(900, tok); button("하나 더 →", "primary", duo);
      });
      btns.push(btn);
    });
  }

  function duoDogs() {
    const d = el("div", "w20-dogs"), a = img(SIT.think, "why-dog", "도우"), b = img(RON.sit, "why-dog small", "로니"); d.appendChild(a); d.appendChild(b); stage.appendChild(d);
    return { box: d, cheer: function () { a.src = SIT.cheer; a.classList.add("cheer"); b.src = RON.cheer; b.classList.add("cheer"); }, point: function () { a.src = SIT.point; } };
  }

  /* 3부-1: 바르게 잰 쪽 고르기(그림 카드를 바로 누른다) */
  function duo() {
    const r = R(), tok = enter(2, "duo"), col = el("div", "w20-cards"); say("바르게 잰 쪽은 어디?", "which"); stage.appendChild(col); stage.dataset.len = THING[r.play].len; let busy = false;
    const born = Date.now(), sets = r.duo.map(function (xs, i) {
      const card = el("button", "w20-card"); card.type = "button"; const s = makeRig(r.play), over = xs.length > s.L;
      xs.forEach(function (x, k) { number(s.put(x, over ? (k % 2 ? -1 : 1) : 0), k + 1); });
      card.appendChild(el("span", "w20-label", xs.length + "개")); card.appendChild(s.root); card.setAttribute("aria-label", (i ? "둘째" : "첫째") + " 카드, 뼈다귀 " + xs.length + "개로 쟀어"); col.appendChild(card); s.card = card;
      card.addEventListener("click", async function () {
        if (busy) { again(card, "nope"); return; } if (!calm && Date.now() - born < 350) return; busy = true; sfx("tap", 0.5);
        if (i !== r.right) {
          card.disabled = true; say("빈틈이나 겹친 곳을 봐!", "whichHint"); dogs.point(); s.marks(true); if (over) s.bones.forEach(function (b) { if (b.n.classList.contains("lo")) b.n.classList.add("blink"); }); sfx("m_wood", 0.5);
          await rest(900, tok); busy = false; say("바르게 잰 쪽은 어디?", "which"); return;
        }
        sets[1 - i].card.disabled = true; card.classList.add("pick"); s.lane.classList.add("fit"); say("맞아! 끝에서 끝까지 딱!", "whichEnd"); sfx("correct", 0.7); dogs.cheer(); burst(card, 12, [BONE]);
        await after(500, tok); await s.count(tok); await rest(700, tok); button("리본도 재 보자 →", "primary", ribbons);
      });
      return s;
    });
    const dogs = duoDogs(); fit();
  }

  /* 3부-2: 돌돌 말린 리본 둘. 개수만 보고 어느 쪽이 긴지 알 수 있을까? */
  function ribbons() {
    const r = R(), tok = enter(2, "rib"), same = r.rib[0][0] === r.rib[1][0], NAME = { bone: "뼈다귀", heart: "하트" }; say("어느 리본이 더 길까?", "ribbon");
    const lens = r.rib.map(function (q) { return q[1] * (q[0] === "bone" ? 1 : HW); }), max = Math.max(lens[0], lens[1]);
    const board = el("div", "w20-board"); board.style.setProperty("--L", max.toFixed(4)); stage.dataset.len = max; stage.appendChild(board);
    const rows = r.rib.map(function (q, i) {
      const box = el("div", "w20-rrow"), lab = el("p", "w20-rlabel"), src = q[0] === "bone" ? BONE : HEART, icon = img(src, "w20-ricon " + q[0], NAME[q[0]]);
      lab.appendChild(icon); lab.appendChild(el("b", "", q[1] + "개만큼")); box.appendChild(lab);
      const line = el("div", "w20-rline"), rib = el("div", "w20-ribbon"), roll = img(A + "w20-ribbon-roll.webp", "w20-roll", "돌돌 만 리본"); line.appendChild(rib); line.appendChild(roll); box.appendChild(line);
      const ck = el("div", "w20-rcks"); line.appendChild(ck); board.appendChild(box);
      return { box: box, icon: icon, rib: rib, roll: roll, ck: ck, src: src, kind: q[0], n: q[1], len: lens[i] };
    });
    const dogs = duoDogs(); fit(); let busy = false;
    const right = same ? (lens[0] > lens[1] ? 0 : 1) : 2;
    const btns = r.rib.map(function (q) { return NAME[q[0]] + " " + q[1] + "개"; }).concat(["아직 몰라"]).map(function (t, i) {
      const btn = button(t, "", async function () {
        if (busy) { again(btn, "w20-nope"); sfx("poke", 0.3); return; } busy = true;
        if (i !== right) {
          btn.disabled = true; dogs.point(); say(same ? "둘 다 뼈다귀로 쟀어!" : "재는 물건의 크기가 달라!", same ? "sameTool" : "diffTool"); sfx("m_wood", 0.5);
          rows.forEach(function (w) { again(w.icon, "w20-iconpulse"); }); await rest(900, tok); busy = false; say("어느 리본이 더 길까?", "ribbon"); return;
        }
        actions.textContent = ""; say("맞아! 나란히 대 보자!", "unroll"); sfx("correct", 0.7); burst(msg, 8, [BONE, HEART]); await after(700, tok); sfx("whoosh", 0.6);
        rows.forEach(function (w) { w.rib.style.setProperty("--w", w.len.toFixed(4)); w.roll.style.setProperty("--w", w.len.toFixed(4)); w.box.classList.add("open"); }); await after(1300, tok);
        await Promise.all(rows.map(async function (w) { for (let k = 0; k < w.n; k++) { const c = el("span", "w20-rck " + w.kind); c.appendChild(img(w.src, "w20-bimg", "")); c.appendChild(el("span", "w20-num", String(k + 1))); w.ck.appendChild(c); again(c, "landed"); sfx("pop", 0.35); await after(230, tok); } }));
        await rest(500, tok); say(ENDS[r.end], r.end); dogs.cheer(); board.classList.add("fit"); sfx("sparkle", 0.7); burst(board, 12, [BONE, HEART]);
        await rest(900, tok); button("다 했다 →", "primary", tell);
      });
      return btn;
    });
    void btns;
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R(); enter(3, "tell"); chips([["딱 붙여", THING[r.play].len, "best"]]); say("왜 딱 붙여야 할까? 말해 줘!", "tell");
    const s = makeRig(r.play, { dough: true, ron: true }); row(s.L).forEach(function (x) { number(s.put(x), x + 1); }); s.pose("think", "cheer"); s.go(s.L / 2); stage.appendChild(s.root);
    stage.appendChild(el("p", "why-note", "어른에게: “빈틈이 있으면 적게, 겹치면 많게 나와서”라고 말하면 성공이에요.")); fit();
    button("다른 물건으로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
