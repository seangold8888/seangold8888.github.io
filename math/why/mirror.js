/* 물에 비친 그림: 반쪽 그림의 꼭짓점을 거울선 건너편에 찍어 온전한 그림을 깨운다. 좌우 → 위아래 → 고르기 → 네 쪽.
   점은 [t, d]: t 는 거울선을 따라간 자리(0~8), d 는 거울선까지 칸 수(0~4). 거울선은 판 한가운데다. 기록은 why_mirror_v1 에만 남긴다. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 0, voice: "voice/mirror/" }), stage = K.stage, el = K.el, img = K.img, main = document.querySelector("main.why");
  const NS = "http://www.w3.org/2000/svg", PIC = function (n) { return "art/m-" + n + ".webp"; };
  const SHAPE = {
    butterfly: { ax: "v", p: [[3, 0], [1, 4], [4, 3], [6, 3], [7, 1], [5, 0]] },
    rocket: { ax: "v", p: [[0, 0], [2, 2], [5, 2], [7, 3], [7, 1], [8, 0]] },
    fish: { ax: "h", p: [[1, 0], [0, 2], [2, 1], [4, 3], [6, 2], [8, 0]] },
    candy: { ax: "h", p: [[1, 0], [0, 2], [2, 1], [3, 3], [5, 3], [6, 1], [8, 2], [7, 0]] },
    turtle: { ax: "h", p: [[0, 0], [1, 1], [1, 3], [3, 2], [5, 2], [6, 4], [6, 1], [8, 1], [8, 0]] },
    plane: { ax: "h", p: [[0, 0], [0, 2], [2, 1], [3, 1], [2, 4], [4, 4], [6, 1], [8, 0]] },
    // 네 쪽 그림은 한가운데에서 [오른쪽으로 몇 칸, 위로 몇 칸]
    flower: { q: [[0, 4], [2, 3], [1, 1], [3, 2], [4, 0]] },
    snow: { q: [[0, 4], [1, 2], [3, 3], [2, 1], [4, 0]] }
  };
  const PICK = [[[0, 1], [0, 4], [1, 4], [1, 2], [3, 2], [3, 1]], [[0, 1], [0, 2], [1, 4], [3, 2], [2, 1]], [[0, 1], [0, 3], [1, 4], [1, 3], [3, 3], [2, 1]]];
  let turn = 0, gen = 0, board = null; const woke = [];
  try { turn = +localStorage.getItem("why_mirror_v1") || 0; } catch (e) {}

  function svg(tag, at, box) { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); if (box) box.appendChild(n); return n; }
  // 판 위 자리(칸 단위, 가장자리 여백 0.5칸). far=true 면 거울 건너편
  function pos(ax, t, d, far) { const s = far ? 4.5 + d : 4.5 - d; return ax === "h" ? [t + .5, s] : [s, t + .5]; }
  function line(ax, pts, far, shut) {
    const a = pts.map(function (p) { return pos(ax, p[0], p[1], far); }); if (shut) { a.push(pos(ax, pts[pts.length - 1][0], 0)); a.push(pos(ax, pts[0][0], 0)); }
    return "M" + a.map(function (q) { return q.join(" "); }).join("L") + (shut ? "Z" : "");
  }

  /* 크기: 판은 무대에 꽉 차는 정사각형, 강아지는 남는 자리에. 물가 배경은 물 선을 판의 거울선에 맞춘다 */
  function fit() {
    const cards = stage.querySelector(".m-cards"), W = (cards || stage).clientWidth, H = stage.clientHeight; if (!W || !H) return;
    let u, top = H / 2;
    if (cards) { const col = W < 640 && H > W; u = col ? Math.min((W - 60) / 10.6, (H - 50) / 18.8) : Math.min((W - 90) / 15.8, (H - 24) / 9.6); stage.style.setProperty("--gap", col ? "26px" : Math.min(60, (W - 15 * u) / 4) + "px"); }
    else {
      u = Math.min((W - 12) / 9.4, (H - 14) / 9.6); const side = (W - 9.4 * u) / 2, under = H - 9.6 * u;
      let dw = 0, dl = 0; if (side > 90) { dw = Math.min(side - 14, H * .5, 250); dl = Math.max(0, (side - dw) / 2 - 6); } else if (under > 74) { dw = Math.min(under, 190); dl = W * .12; top = 4.8 * u; }
      stage.classList.toggle("nodog", !dw); stage.style.setProperty("--dw", dw + "px"); stage.style.setProperty("--dl", dl + "px");
      if (board) board.root.style.top = top + "px";
    }
    stage.style.setProperty("--u", u + "px");
    const s = K.scene, line = stage.offsetTop + s.clientTop + top, h = Math.max(s.offsetWidth * 9 / 16, line / LAKE, (s.offsetHeight - line) / (1 - LAKE));
    s.style.setProperty("--lake", "auto " + h + "px"); s.style.setProperty("--lakey", (line - h * LAKE) + "px");
  }
  const LAKE = .5; // 배경 그림에서 물 선의 높이
  addEventListener("resize", fit); if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);

  function enter(step, hill) { gen++; board = null; K.clear(step); stage.classList.add("m-stage"); main.classList.toggle("m-hill", !!hill); return gen; }
  function dogs(a, b) { const d = img(K.DOG[a || "point"], "why-dog m-d", "도우"), r = img(K.RON[b || "sit"], "why-dog m-r", "로니"); stage.append(d, r); return { d: d, r: r }; }

  /* 한 판. half = 주어진 쪽 점들. 다 찍으면 접어서 겹쳐 보인 뒤 끝난다 */
  function play(o) {
    return new Promise(function (done) {
      const my = gen, ax = o.ax, pts = o.p, root = el("div", "m-board m-" + ax), put = {}, need = []; let busy = true, misses = 0, shown = null;
      root.setAttribute("role", "application"); root.setAttribute("aria-label", "점을 찍는 모눈판"); root.appendChild(el("i", "m-water"));
      const g = svg("svg", { viewBox: "0 0 9 9", "aria-hidden": "true" }, root), grid = svg("g", { class: "m-grid" }, g); let d = "";
      for (let i = 0; i < 9; i++) d += "M" + (i + .5) + " .5V8.5M.5 " + (i + .5) + "H8.5"; svg("path", { d: d }, grid);
      for (let x = 0; x < 9; x++) for (let y = 0; y < 9; y++) svg("circle", { cx: x + .5, cy: y + .5, r: .06 }, grid);
      if (o.back) o.back(g);
      const fill = svg("path", { d: line(ax, pts, false, true), class: "m-gold", style: "stroke:none" }, g); svg("path", { d: line(ax, pts), class: "m-gold m-none" }, g);
      const wire = svg("g", {}, g), guide = svg("g", {}, g), axis = ax === "h" ? { x1: .1, x2: 8.9, y1: 4.5, y2: 4.5 } : { y1: .1, y2: 8.9, x1: 4.5, x2: 4.5 };
      svg("line", Object.assign({ class: "m-axis" }, axis), g); svg("line", Object.assign({ class: "m-axis2" }, axis), g);
      function at(n, x, y) { n.classList.add("m-at"); n.style.setProperty("--x", x); n.style.setProperty("--y", y); root.appendChild(n); return n; }
      function gem(kind, p, far) { const q = pos(ax, p[0], p[1], far); return at(img(PIC(kind), "m-gem"), q[0], q[1]); }
      const gold = pts.map(function (p, i) { const n = gem("gold", p); if (p[1]) need.push(i); else put[i] = 1; return n; });
      stage.appendChild(root); const dog = dogs("point"); board = { root: root }; fit();
      function now() { const i = need[0]; gold.forEach(function (n, k) { n.classList.toggle("now", k === i); }); return i; }
      function wipe() { guide.textContent = ""; root.querySelectorAll(".m-num,.m-hop").forEach(function (n) { n.remove(); }); shown = null; }
      // 로니가 금색 점에서 거울선까지 한 칸씩 뛰며 센다
      async function count(i) {
        wipe(); shown = i; const p = pts[i], a = pos(ax, p[0], p[1]), b = pos(ax, p[0], 0); svg("line", { class: "m-guide", x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, guide);
        const hop = at(img(K.RON.run, "m-hop"), a[0], a[1]);
        for (let k = 1; k <= p[1]; k++) {
          await K.wait(k === 1 ? 260 : 330); if (my !== gen || shown !== i) return; const q = pos(ax, p[0], p[1] - k), m = pos(ax, p[0], p[1] - k + .5);
          hop.style.setProperty("--x", q[0]); hop.style.setProperty("--y", q[1]); hop.classList.remove("up"); void hop.offsetWidth; hop.classList.add("up"); K.sfx("tick", .6); at(el("b", "m-num", String(k)), m[0], m[1]);
        }
        await K.wait(260);
      }
      function wires() { wire.textContent = ""; for (let i = 0; i + 1 < pts.length; i++) if (put[i] && put[i + 1]) { const a = pos(ax, pts[i][0], pts[i][1], true), b = pos(ax, pts[i + 1][0], pts[i + 1][1], true); svg("line", { class: "m-line", x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, wire); } }
      async function next() { const i = now(); if (o.guide) { busy = true; await count(i); if (my !== gen) return; } busy = false; }
      async function tap(x, y) {
        const t = ax === "h" ? x : y, d = (ax === "h" ? y : x) - 4; if (d <= 0) { if (need.length) { busy = true; await count(need[0]); busy = false; } return; }
        const hit = need.findIndex(function (i) { return pts[i][0] === t && pts[i][1] === d; });
        if (hit >= 0) {
          const i = need.splice(hit, 1)[0]; put[i] = 1; wipe(); const n = gem("aqua", pts[i], true); n.classList.add("new"); K.sfx("orb", .6); wires();
          if (need.length) next(); else { busy = true; await fold(); } return;
        }
        if (put[pts.findIndex(function (p) { return p[0] === t && p[1] === d; })]) return;
        busy = true; misses++; const i = need[0], b = gem("aqua", [t, d], true); b.classList.add("bad"); K.sfx("splash", .4); setTimeout(function () { b.remove(); }, 720);
        K.say.apply(null, pts[i][0] === t ? ["어? 칸 수가 달라. 다시 세어 봐!", "diff"] : ["옆으로 가지 말고, 똑바로 건너가!", "side"]);
        await count(i); if (my === gen) { busy = false; if (misses === 2 && ax === "h" && !root.dataset.turned) offerTurn(true); }
      }
      // 도와주기: 판을 옆으로 돌리면 익숙한 좌우 그림이 된다
      let tb = null; function offerTurn(loud) {
        if (!tb) tb = K.button("판 돌리기", "", function () { const on = root.dataset.turned = root.dataset.turned === "1" ? "0" : "1"; root.style.setProperty("--rot", on === "1" ? "-90deg" : "0deg"); K.sfx("whirl", .4); });
        if (loud) K.say("판을 옆으로 돌리면 더 쉬워!", "turn");
      }
      if (ax === "h") offerTurn(false);
      async function fold() {
        wipe(); now(); await K.wait(450); if (my !== gen) return; actions(false); K.say("접으니까 딱 겹쳐!", "fold");
        const f = svg("g", { class: "m-fold" }, g); svg("path", { d: line(ax, pts, false, true), class: "m-gold" }, f); K.sfx("page", .8);
        const T = K.calm ? 1 : 1100, t0 = performance.now();
        await new Promise(function (r) { (function step(n) { const k = Math.min(1, (n - t0) / T), e = k * k * (3 - 2 * k), s = Math.cos(Math.PI * e), w = 1 + Math.sin(Math.PI * e) * .12; f.setAttribute("transform", ax === "h" ? "translate(4.5 4.5) scale(" + w + " " + s + ") translate(-4.5 -4.5)" : "translate(4.5 4.5) scale(" + s + " " + w + ") translate(-4.5 -4.5)"); if (k < 1) requestAnimationFrame(step); else r(); })(performance.now()); });
        if (my !== gen) return; K.sfx("stamp", .6); svg("path", { d: line(ax, pts, true, true), class: "m-aqua" }, g); f.remove(); await K.wait(650); if (my !== gen) return;
        if (o.pic) {
          const all = pts.map(function (p) { return pos(ax, p[0], p[1]); }).concat(pts.map(function (p) { return pos(ax, p[0], p[1], true); })), xs = all.map(function (q) { return q[0]; }), ys = all.map(function (q) { return q[1]; }), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
          root.classList.add("done"); const im = at(img(PIC(o.pic), "m-live"), (x0 + x1) / 2, (y0 + y1) / 2); im.style.width = "calc(var(--u)*" + (x1 - x0 + .5) + ")"; im.style.height = "calc(var(--u)*" + (y1 - y0 + .5) + ")";
          if (woke.indexOf(o.pic) < 0) woke.push(o.pic); K.sfx("sparkle", .6); K.sfx("correct", .6); K.burst(root, 14, [PIC("gold"), PIC("aqua")]);
          dog.d.src = K.DOG.cheer; dog.d.classList.add("cheer"); dog.r.src = K.RON.cheer; dog.r.classList.add("cheer");
        }
        await K.wait(o.pic ? 700 : 200); if (my === gen) done();
      }
      function actions() { K.actions.textContent = ""; tb = null; }
      root.addEventListener("pointerdown", function (e) {
        if (busy) return; const r = root.getBoundingClientRect(), u = root.offsetWidth / 9; let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        if (root.dataset.turned === "1") { const q = x; x = -y; y = q; }   // 돌린 판(-90도)에서 누른 자리를 되돌린다
        x = Math.round(x / u) + 4; y = Math.round(y / u) + 4; if (x < 0 || x > 8 || y < 0 || y > 8) return; tap(x, y);
      });
      next();
    });
  }
  function ok(label, fn) { K.button(label, "primary", fn); }

  function intro() {
    enter(-1, false); K.msg.textContent = ""; const box = el("div", "why-intro"), title = el("p", "why-title", "점을 찍어 깨우자"); title.appendChild(el("b", "", "물에 비친 그림")); box.appendChild(title);
    const pool = el("div", "m-pool"); [["fish", 30, 52, 30], ["turtle", 58, 62, 24], ["butterfly", 64, 24, 20], ["flower", 14, 34, 17]].forEach(function (a, i) { const n = img(PIC(a[0])); n.style.cssText = "left:" + a[1] + "%;top:" + a[2] + "%;width:" + a[3] + "%;height:" + a[3] * 1.1 + "%;--t:" + (1.6 + i * .3) + "s"; pool.appendChild(n); });
    stage.append(pool, box); dogs("point", "run"); fit(); ok("시작!", function () { K.sfx("bark_dough", .6); sides(); });
  }
  // 1. 좌우
  async function sides() {
    const my = enter(0, true), n = turn % 2 ? "rocket" : "butterfly"; K.say(n === "rocket" ? "물까지 몇 칸인지 세어 봐!" : "반쪽을 찍어서 나비를 깨워 줘!", n === "rocket" ? "count" : "start");
    await play({ ax: "v", p: SHAPE[n].p, pic: n, guide: true }); if (my === gen) ok("물가로 가자 →", function () { lake(0); });
  }
  // 2. 위아래: 처음에는 세어 주고, 다음부터는 스스로
  async function lake(k) {
    const list = ["fish", "candy", turn % 2 ? "plane" : "turtle"], n = list[k], my = enter(1); K.say.apply(null, [["이번엔 물에 비친 반쪽이야!", "water"], ["아래로도 똑같이 세면 돼!", "same"], ["물까지 몇 칸인지 세어 봐!", "count"]][k]);
    await play({ ax: "h", p: SHAPE[n].p, pic: n, guide: !k }); if (my === gen) ok(k < 2 ? "다음 친구 →" : "맞는 그림 찾기 →", function () { if (k < 2) lake(k + 1); else pick(0); });
  }
  // 3. 고르기: 뒤집힌 것, 그대로 옮긴 것, 옆으로도 뒤집은 것
  function pick(k) {
    const my = enter(2), p = PICK[(turn + k) % PICK.length], wrap = el("div", "m-cards"), w = 3, kinds = [["ok", 0], ["slide", 1], ["side", 2]], r = (turn * 2 + k + 1) % 3; kinds.push.apply(kinds, kinds.splice(0, r)); let end = false;
    K.say("물에 비친 그림은 어느 쪽일까?", "which");
    kinds.forEach(function (q, i) {
      const b = el("button", "m-card"); b.type = "button"; b.setAttribute("aria-label", (i + 1) + "번 그림"); b.dataset.kind = q[0]; const g = svg("svg", { viewBox: "0 0 5 9", "aria-hidden": "true" }, b); let d = "";
      for (let x = 0; x < 5; x++) d += "M" + (x + .5) + " .5V8.5"; for (let y = 0; y < 9; y++) d += "M.5 " + (y + .5) + "H4.5"; svg("path", { d: d }, svg("g", { class: "m-grid" }, g));
      const path = function (f) { return "M" + p.map(function (a) { const c = f(a); return (c[0] + .5) + " " + c[1]; }).join("L") + "Z"; };
      const top = path(function (a) { return [a[0] + .5, 4.5 - a[1]]; }); svg("path", { d: top, class: "m-gold" }, g);
      const low = function (a) { return q[0] === "ok" ? [a[0] + .5, 4.5 + a[1]] : q[0] === "slide" ? [a[0] + .5, 9.5 - a[1]] : [w - a[0] + .5, 4.5 + a[1]]; };
      svg("path", { d: path(low), class: "m-aqua" }, g);
      p.forEach(function (a) { [["gold", [a[0] + .5, 4.5 - a[1]]], ["aqua", low(a)]].forEach(function (z) { svg("image", { href: PIC(z[0]), x: z[1][0] + .5 - .27, y: z[1][1] - .27, width: .54, height: .54 }, g); }); });
      svg("line", { class: "m-axis", x1: .1, x2: 4.9, y1: 4.5, y2: 4.5 }, g); svg("line", { class: "m-axis2", x1: .1, x2: 4.9, y1: 4.5, y2: 4.5 }, g);
      b.addEventListener("click", async function () {
        if (end) return;
        if (q[0] !== "ok") { b.classList.add("out"); K.sfx("splash", .4); K.say.apply(null, q[0] === "slide" ? ["그건 그대로 옮긴 거야. 뒤집혀야 해!", "slide"] : ["옆으로 가지 말고, 똑바로 건너가!", "side"]); return; }
        end = true; b.classList.add("win"); K.sfx("correct", .7); K.say("맞아! 물에 가까운 건, 비쳐도 가까워!", "near"); const f = svg("path", { d: top, class: "m-gold" }, g), T = K.calm ? 1 : 1000, t0 = performance.now();
        (function step(n) { const z = Math.min(1, (n - t0) / T); f.setAttribute("transform", "translate(0 4.5) scale(1 " + Math.cos(Math.PI * z) + ") translate(0 -4.5)"); if (z < 1) requestAnimationFrame(step); })(performance.now());
        K.burst(b, 10, [PIC("gold"), PIC("aqua")]); await K.wait(1500); if (my === gen) ok(k ? "네 쪽 그림 →" : "하나 더 →", function () { if (k) four(); else pick(1); });
      });
      wrap.appendChild(b);
    });
    stage.appendChild(wrap); fit();
  }
  // 4. 네 쪽: 한 쪽을 옆으로 비추고, 그 둘을 다시 아래로 비춘다
  async function four() {
    const n = turn % 2 ? "snow" : "flower", q = SHAPE[n].q, L = q.map(function (a) { return [4 - a[1], a[0]]; }); let my = enter(3, true); K.say("이제 네 쪽을 다 채워 봐!", "four");
    await play({ ax: "v", p: L }); if (my !== gen) return;
    const left = q.slice().reverse().map(function (a) { return [4 - a[0], a[1]]; }), right = q.slice(1).map(function (a) { return [4 + a[0], a[1]]; }); my = enter(3); K.say("이번엔 물에 비친 반쪽이야!", "water");
    await play({ ax: "h", p: left.concat(right), pic: n }); if (my === gen) ok("다 깨웠다 →", tell);
  }
  function tell() {
    enter(4); K.say("어떻게 찾았어? 말해 줘!", "tell"); const pool = el("div", "m-pool"); woke.slice(-6).forEach(function (n, i) { const m = img(PIC(n)); m.style.cssText = "left:" + (4 + i % 3 * 32) + "%;top:" + (i < 3 ? 2 : 38) + "%;width:27%;height:32%;--t:" + (1.5 + i * .23) + "s"; pool.appendChild(m); });
    stage.appendChild(pool); dogs("think", "sit"); stage.appendChild(el("p", "why-note", "어른에게: “물까지 칸 수를 세고, 건너편으로 똑같이 갔어”라고 말하면 성공이에요.")); fit();
    turn++; try { localStorage.setItem("why_mirror_v1", turn); } catch (e) {}
    document.dispatchEvent(new CustomEvent("why-clear"));
    ok("다른 그림 깨우기", function () { woke.length = 0; sides(); }); const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; K.actions.appendChild(home);
  }
  intro();
})();
