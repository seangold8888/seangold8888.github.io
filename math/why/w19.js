/* 19주: 세 수 계산(앞에서부터 차례로). 뼈다귀 수레가 앞 가게부터 차례로 지난다(빨간 가게 = 내리기, 초록 가게 = 싣기).
   지금 수는 수레에 매단 풍선에 남아 다음 가게로 이어진다.
   뒤의 두 수를 먼저 묶으면 싣는 가게까지 내리는 가게로 뒤집혀 답이 틀어지는 것을 보여 주고 되감는다.
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 19, voice: "voice/w19/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const DOUGH = { walk: "art/w19-dough-pull.webp", sit: "art/w16-dough-sit.webp", point: "art/w16-dough-point.webp", think: "art/w16-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp" };
  const RON = { sit: K.RON.sit, run: K.RON.run, cheer: K.RON.cheer, push: "art/w19-ronnie-push.webp", oops: "art/w12-ronnie-oops.webp" };
  const SHOP = { "-": "art/w19-shop-red.webp", "+": "art/w19-shop-green.webp" }, BONE = "art/cookie-bone.webp";
  eq.classList.add("w19-eq");
  // 식 = [처음 수, [부호, 수], [부호, 수]]. duo 의 tie 는 뒤의 두 수를 먼저 묶은 쪽
  const ROUNDS = [
    { play: [12, ["-", 5], ["+", 3]], trap: true, look: [13, ["-", 4], ["+", 2]], duo: [[12, ["-", 5], ["+", 3]], [12, ["+", 3], ["-", 5]]], same: true, end: "same" },
    { play: [24, ["-", 9], ["+", 5]], trap: true, look: [21, ["-", 6], ["+", 4]], duo: [[12, ["-", 5], ["+", 3]], [12, ["-", 5], ["+", 3], "tie"]], same: false, end: "diff" },
    { play: [23, ["+", 6], ["-", 8]], trap: false, look: [22, ["+", 7], ["-", 5]], duo: [[11, ["+", 4], ["-", 3]], [11, ["-", 4], ["+", 3]]], same: false, end: "diff2" }
  ];
  let round = 0, scene = 0, worlds = [];
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function S(n) { return String(n); }
  function sg(o) { return o === "-" ? "−" : "+"; }
  function op(x) { return sg(x[0]) + " " + x[1]; }
  function ap(n, x) { return x[0] === "-" ? n - x[1] : n + x[1]; }
  function mid(q) { return ap(q[0], q[1]); }
  function ans(q) { return ap(mid(q), q[2]); }
  // 뒤를 먼저 묶어 버린 틀린 값: 두 가게가 모두 앞 가게의 부호를 따른다
  function tied(q) { return ap(ap(q[0], q[1]), [q[1][0], q[2][1]]); }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function enter(step) { scene++; worlds = []; K.clear(step); stage.classList.add("w19-stage"); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  /* 내레이션: 파일을 미리 받아 두고, 소리가 "실제로 끝났을 때"(ended)를 기다린다. 늦게 시작돼도 꼬리가 잘리지 않는다.
     소리 요소는 하나만 쓴다(시작 단추로 한 번 켜지면 아이패드에서도 계속 난다). LEN 은 소리를 못 낼 때 글을 보여 줄 시간(초) */
  const LEN = { start: 3.46, front: 2.58, drop: 2.43, load: 2.39, mid: 2.76, next: 2.77, arrive: 3.16, bundle: 3.61, trap: 3.54, less: 2.66, rewind: 3, yes: 2.54, look: 3.16, roll: 2.6, count: 3.38, right: 2.94, which: 3.5, both: 2.8, same: 4.2, diff: 2.66, diff2: 4.8, tell: 3 };
  const voice = new Audio(), files = {}; let line = null;
  Object.keys(LEN).forEach(function (n) {
    files[n] = "voice/w19/" + n + ".mp3";
    try { fetch(files[n]).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (b) files[n] = URL.createObjectURL(b); }).catch(function () {}); } catch (e) {}
  });
  function speak(name) {
    if (line) line.stop();
    const my = line = { name: name, done: false }; let timer = 0;
    function off() { clearTimeout(timer); voice.removeEventListener("ended", end); voice.removeEventListener("error", mute); }
    function end() { off(); timer = setTimeout(function () { my.done = true; }, 200); }
    function mute() { if (my.done || my !== line) return; off(); timer = setTimeout(function () { my.done = true; }, LEN[name] * 1000); }
    my.stop = function () { off(); my.done = true; voice.pause(); };
    voice.dataset.line = name; voice.src = files[name]; voice.addEventListener("ended", end); voice.addEventListener("error", mute);
    // 끝났다는 알림이 안 와도 수업이 멈추지 않게: 오래 지났는데 소리가 나아가지도 않을 때만 넘어간다
    let last = 0; (function watch(ms) { timer = setTimeout(function () { if (voice.currentTime > last) { last = voice.currentTime; watch(2000); } else end(); }, ms); })(LEN[name] * 1000 + 6000);
    try { const p = voice.play(); if (p && p.catch) p.catch(mute); } catch (e) { mute(); }
  }
  function say(text, name) { K.say(text); speak(name); }
  // "다시 듣기"는 이 수업의 소리로
  document.addEventListener("click", function (e) { if (!e.target.closest || !e.target.closest("#whyHear")) return; e.stopPropagation(); if (line) speak(line.name); }, true);
  function heard(tok) { return new Promise(function (res) { (function look() { if (tok !== scene) return; if (!line || line.done) res(); else setTimeout(look, 50); })(); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }

  /* 길 하나: 가게 둘 + 수레(풍선·뼈다귀) + 강아지.  q = 식, o.card = 견주기 카드(강아지 하나만), o.dog = 카드의 강아지 */
  function makeWorld(q, o) {
    o = o || {};
    const root = el("div", "w19-world"), cam = el("div", "w19-cam"), ops = [q[1], q[2]], most = Math.max(q[0], mid(q), ans(q)), big = most > 16; let C = 5;
    const shops = ops.map(function (x, i) {
      const n = el("div", "w19-shop"), pic = img(SHOP[x[0]], "w19-shop-img"), sign = el("b", "w19-sign"), goods = el("div", "w19-goods");
      n.setAttribute("role", "button"); n.tabIndex = 0;
      n.appendChild(pic); n.appendChild(sign); n.appendChild(goods); cam.appendChild(n);
      const cells = []; goods.classList.toggle("few", x[1] <= 4); for (let k = 0; k < x[1]; k++) { const c = el("div", "w19-cell"); cells.push(c); goods.appendChild(c); }
      return { n: n, pic: pic, sign: sign, cells: cells, op: x[0], num: x[1], i: i };
    });
    const ribbon = el("div", "w19-ribbon"), tag = el("b", ""); ribbon.appendChild(img("art/w19-ribbon.webp", "", "두 가게를 묶은 리본")); ribbon.appendChild(tag); cam.appendChild(ribbon);
    const rig = el("div", "w19-rig"); rig.setAttribute("role", "button"); rig.tabIndex = 0;
    const cart = el("div", "w19-cart"), stack = el("div", "w19-stack"), balloon = el("div", "w19-balloon"), bnum = el("b", ""), wheels = [img("art/w19-wheel.webp", "w19-wheel a"), img("art/w19-wheel.webp", "w19-wheel b")];
    balloon.appendChild(img("art/w19-balloon.webp", "", "수가 적힌 풍선")); balloon.appendChild(bnum);
    const ron = o.card ? null : img(RON.sit, "why-dog small w19-ron", "로니"), dog = o.dog === "ronnie" ? img(RON.sit, "why-dog small w19-lead half", "로니") : img(DOUGH.sit, "why-dog w19-lead", "도우");
    if (ron) rig.appendChild(ron);
    cart.appendChild(balloon); cart.appendChild(stack); const wagon = el("div", "w19-wagon"); wagon.setAttribute("role", "img"); wagon.setAttribute("aria-label", "수레"); cart.appendChild(wagon); wheels.forEach(function (x) { cart.appendChild(x); });
    if (o.dog === "ronnie") cart.appendChild(img("art/w19-rope.webp", "w19-rope")); // 도우 그림에는 입에 문 줄이 그려져 있고, 로니는 줄을 따로 잇는다
    rig.appendChild(cart); rig.appendChild(dog); cam.appendChild(rig); root.appendChild(cam);
    let items = [], pos = 0, isTied = false, spin = 0, g = null, view = 1, all = false;
    const w = { root: root, rig: rig, shops: shops, balloon: balloon, cart: cart };

    /* 자리 재기: 넓으면 수레가 가게 사이를 움직이고, 좁으면(휴대폰) 카메라가 수레를 따라간다. 견주기 카드는 늘 둘 다 보이게 카메라를 세워 둔다.
       짐이 많은 판은 넓은 화면에서 수레를 늘려 한 줄에 열 개, 휴대폰에서 다섯 개씩 두 줄마다 틈을 두어 열 개를 묶어 보인다 */
    function measure() {
      const W = root.clientWidth, H = root.clientHeight; if (!W || !H || (g && Math.abs(g.W - W) < 5 && Math.abs(g.H - H) < 7)) return;
      const wide = o.card || W > H * 1.25, long = big && wide, cw = long ? 2.2 : 1.75, half = o.card ? 0.47 : 0.5, bone = long ? (cw - 0.25) / 10.35 : big ? 0.25 : 0.29; C = long ? 10 : 5;
      const rows = Math.ceil(most / C), lift = Math.max(1.12, 0.58 + bone * (rows * 0.64 + (big && !long ? Math.floor((rows - 1) / 2) * 0.3 : 0))), sum = half + cw + 0.96;
      const d = o.card ? Math.min(W * 0.26, H * 0.4) : wide ? Math.min(H * 0.44, W * 0.2) : Math.min(W / (sum + 0.2), H * 0.29);
      const sh = Math.min(H - d * lift - (o.card ? 12 : 4), W * (wide && !o.card ? 0.27 : 0.46) / 0.844), sw = sh * 0.844, yb = wide && !o.card ? 0 : Math.max(0, H - d * lift - sh) * 0.3, total = d * sum, c = d * (half + (cw - 0.2) / 2);
      let x, s;
      if (o.card) {
        const x2 = W - total - 4, x1 = 8 + (x2 - 8) * 0.2, gap = Math.max(sw * 1.04, x2 - x1), a = Math.min(Math.max((x1 + x2) / 2 + c - gap / 2, sw / 2 + 2), W - sw / 2 - 2 - gap); x = [8, x1, x2]; s = [a, a + gap];
      } else if (wide) { const x2 = W - total - 2, s2 = x2 + c, gap = Math.max(sw * 1.14, Math.min((s2 - c) * 0.55, sw * 1.35)); x = [0, s2 - gap - c, x2]; s = [s2 - gap, s2]; }
      else { const x1 = d * 0.3; x = [0, x1, x1 + sw * 1.02]; s = [x1 + c, x1 + c + sw * 1.02]; }
      g = { W: W, H: H, d: d, sw: sw, sh: sh, x: x, s: s, wide: wide, total: total, c: c };
      root.style.setProperty("--d", d.toFixed(1) + "px"); root.style.setProperty("--sh", sh.toFixed(1) + "px"); root.style.setProperty("--cw", cw);
      root.classList.toggle("long", long);
      root.style.setProperty("--bw", (d * bone).toFixed(2) + "px"); root.style.setProperty("--cols", C + (long ? 0.35 : 0)); items.forEach(slotAt);
      shops.forEach(function (n) { n.n.style.bottom = (yb * 1.4 + d * lift) + "px"; }); rig.style.bottom = yb + "px";
      ribbon.style.bottom = (yb * 1.4 + d * lift + sh * 0.255) + "px"; ribbon.style.width = (sw * 1.96) + "px";
      place(!rig.classList.contains("rolling"));
    }
    function rigX(p) { return p === "b" ? Math.min((g.s[0] + g.s[1]) / 2 - g.c, g.wide ? g.W - g.total - 2 : 1e4) : g.x[p] - (all && !g.wide ? g.d * 0.3 : 0); }
    // 좁은 화면에서 카메라가 담을 왼쪽·오른쪽 끝
    function frame() {
      const right = rigX(pos) + g.total, end = g.s[1] + g.sw / 2;
      if (all) return [Math.min(g.s[0] - g.sw / 2, rigX(pos)) - 4, Math.max(right, end) + 4];
      if (pos === 1) { const l = Math.max(0, g.x[1] - Math.max(0, g.W - g.total) / 2); return [l, l + g.W]; }
      if (pos === 2) return [g.s[0] - g.sh * 0.16, right + 2]; // 앞 가게 간판(부호까지)은 남긴다
      return [0, Math.max(right, end) + 4];
    }
    function place(now) {
      if (!g) return; root.classList.toggle("still", !!now);
      const pull = isTied ? (g.s[1] - g.s[0] - g.sw * 0.98) / 2 : 0;
      shops.forEach(function (n, i) { n.n.style.transform = "translateX(" + (g.s[i] - g.sw / 2 + (i ? -pull : pull)).toFixed(1) + "px)"; });
      ribbon.style.left = ((g.s[0] + g.s[1]) / 2 - g.sw * 0.98) + "px";
      rig.style.transform = "translateX(" + rigX(pos).toFixed(1) + "px)";
      const f = g.wide ? [0, g.W] : frame(); view = Math.min(1, g.W / (f[1] - f[0]));
      cam.style.transform = "scale(" + view.toFixed(4) + ") translateX(" + (-f[0]).toFixed(1) + "px)";
      if (!o.card) K.scene.style.setProperty("--w19bg", g.wide ? "50%" : (pos === 0 ? 20 : pos === "b" ? 45 : pos * 35) + "%");
      wheels.forEach(function (x) { x.style.transform = "rotate(" + spin + "deg)"; });
      if (now) void root.offsetWidth; root.classList.remove("still");
    }
    w.measure = measure;
    w.go = function (p, back) {
      pos = p; all = false; spin += back ? -900 : 540; rig.classList.add("rolling"); root.classList.toggle("back", !!back); place();
      return wait(1050).then(function () { rig.classList.remove("rolling"); root.classList.remove("back"); });
    };
    // 두 가게와 수레가 모두 보이게 물러서기(도착한 뒤 결론·정답·말하기)
    w.zoomOut = function () { all = true; place(); };
    w.count = function () { return items.length; };
    w.label = function (t) { bnum.textContent = t; };
    w.bump = function () { again(balloon, "pop"); };
    w.pose = function (d, r) {
      if (d) { const lead = o.dog === "ronnie"; dog.src = lead ? RON[d] : DOUGH[d]; dog.classList.toggle("cheer", d === "cheer"); dog.classList.toggle("run", lead && d === "run"); dog.classList.toggle("walk", d === "walk"); }
      if (ron && r) { ron.src = RON[r]; ron.classList.toggle("cheer", r === "cheer"); ron.classList.toggle("run", r === "run"); }
    };
    function shake(n) { again(n, "w19-nope"); sfx("poke", 0.45); }
    w.nope = function (which) { shake(which === "rig" ? cart : shops[which].n); };
    w.call = function (list) { [cart].concat(shops.map(function (x) { return x.n; })).forEach(function (n) { n.classList.remove("call"); }); (list || []).forEach(function (k) { (k === "rig" ? cart : shops[k].n).classList.add("call"); });  };
    function slotAt(n, k) { const five = C === 10 && k % C > 4 ? 0.35 : 0; const row = Math.floor(k / C); n.style.left = "calc(var(--bw)*" + (k % C + five) + ")"; n.style.bottom = "calc(var(--bw)*" + (row * 0.64 + (big && C === 5 ? Math.floor(row / 2) * 0.3 : 0)).toFixed(2) + ")"; }
    function bone() { return img(BONE, "w19-bone", "뼈다귀"); }
    function face(n, o2) { n.op = o2; n.sign.textContent = sg(o2) + n.num; n.pic.src = SHOP[o2]; n.n.setAttribute("aria-label", n.num + (o2 === "-" ? "개 내리는 가게" : "개 싣는 가게")); }
    // 처음 모습으로 채우기
    w.fill = function () {
      stack.textContent = ""; items = [];
      for (let i = 0; i < q[0]; i++) { const b = bone(); slotAt(b, i); stack.appendChild(b); items.push(b); }
      shops.forEach(function (n, i) { face(n, ops[i][0]); n.cells.forEach(function (c) { c.textContent = ""; c.className = "w19-cell"; if (n.op === "+") c.appendChild(bone()); }); });
      w.label(S(items.length)); stack.setAttribute("aria-label", "수레에 뼈다귀 " + items.length + "개");
    };
    function fly(n, from) {
      if (calm || w.mute || !n.animate || !from) return Promise.resolve();
      const to = n.getBoundingClientRect(), s = to.width ? from.width / to.width : 1, dx = (from.left - to.left) / view, dy = (from.top - to.top) / view;
      return n.animate([{ transformOrigin: "0 0", transform: "translate(" + dx + "px," + dy + "px) scale(" + s.toFixed(3) + ")" }, { transformOrigin: "0 0", transform: "translate(" + dx * 0.45 + "px," + (dy * 0.45 - 34) + "px) scale(" + ((s + 1) / 2 * 1.2).toFixed(3) + ")", offset: 0.5 }, { transformOrigin: "0 0", transform: "none" }], { duration: 360, easing: "ease-in-out" }).finished.catch(function () {});
    }
    w.left = function (i) { return shops[i].cells.filter(function (c) { return shops[i].op === "-" ? !c.firstChild : !!c.firstChild; }).length; };
    // 다음에 옮길 뼈다귀 하나
    w.pick = function (i) { const n = shops[i]; if (!w.left(i)) return null; if (n.op === "-") return items[items.length - 1] || null; const c = n.cells.filter(function (x) { return x.firstChild; }); return c[c.length - 1].firstChild; };
    w.step = function (i, quiet, from) {
      const n = shops[i], b = w.pick(i); if (!b) return Promise.resolve(false);
      from = from || b.getBoundingClientRect(); b.style.transform = ""; b.classList.remove("dragging");
      if (n.op === "-") { items.pop(); const c = n.cells.find(function (x) { return !x.firstChild; }); b.style.left = b.style.bottom = ""; c.appendChild(b); c.classList.add("got"); }
      else { b.parentNode.classList.add("gone"); slotAt(b, items.length); stack.appendChild(b); items.push(b); }
      w.label(S(items.length)); again(balloon, "tick"); if (!w.mute) sfx(n.op === "-" ? "pop" : "pop2", quiet ? 0.4 : 0.75);
      return fly(b, from).then(function () { again(b, "landed"); return true; });
    };
    w.run = async function (i, gap) { while (w.left(i)) { w.step(i, true); await wait(gap || 190); } await wait(330); };
    // 다 옮긴 모습으로 바로 두기(말하기 화면)
    w.settle = function () { w.mute = true; for (let i = 0; i < 2; i++) while (w.left(i)) w.step(i, true); w.mute = false; };
    // 뒤의 두 가게를 묶기: 리본이 둘을 당겨 붙이고, 뒤 가게가 앞 가게의 부호로 뒤집힌다
    w.tie = async function (on) {
      isTied = on; root.classList.toggle("tied", on); ribbon.classList.toggle("on", on); tag.textContent = ""; tag.className = ""; place();
      if (!on) return; sfx("rope", 0.7); await wait(900);
    };
    w.flip = async function () {
      const n = shops[1], o2 = shops[0].op; if (n.op === o2) return;
      const bones = n.cells.map(function (c) { return c.firstChild; }).filter(Boolean); n.n.classList.add("flip"); sfx("turn", 0.7); await wait(260);
      face(n, o2); bones.forEach(function (b) { b.remove(); }); n.cells.forEach(function (c) { c.className = "w19-cell"; });
      tag.textContent = sg(o2) + (shops[0].num + n.num); tag.className = "on"; await wait(420); n.n.classList.remove("flip");
    };

    // 누르거나 끌기. hook(대상: "rig"|0|1, 끌어 온 자리)
    w.on = function (h) {
      function arm(node, key) {
        let st = null, it = null;
        node.addEventListener("pointerdown", function (e) { if (st) return; st = { x: e.clientX, y: e.clientY, far: false }; it = h.pick ? h.pick(key) : null; try { node.setPointerCapture(e.pointerId); } catch (x) {} });
        node.addEventListener("pointermove", function (e) {
          if (!st) return; const dx = e.clientX - st.x, dy = e.clientY - st.y; if (Math.abs(dx) + Math.abs(dy) > 8) st.far = true; if (!st.far) return;
          if (it) { it.classList.add("dragging"); it.style.transform = "translate(" + dx / view + "px," + dy / view + "px)"; }
          else if (key === "rig" && h.roll && h.roll()) cart.style.translate = Math.max(0, Math.min(26, dx / 3)) + "px";
        });
        function end(e) {
          if (!st) return; const s = st, b = it; st = it = null; cart.style.translate = "";
          const from = b && s.far ? b.getBoundingClientRect() : null; if (b) { b.classList.remove("dragging"); b.style.transform = ""; }
          if (e.type === "pointercancel") return;
          if (s.far) {
            if (b) { const t = h.target(key).getBoundingClientRect(), p = 30; if (!(e.clientX > t.left - p && e.clientX < t.right + p && e.clientY > t.top - p && e.clientY < t.bottom + p)) return; }
            else if (key === "rig" && h.roll && h.roll() && e.clientX - s.x < 24) return;
          }
          h.tap(key, from);
        }
        node.addEventListener("pointerup", end); node.addEventListener("pointercancel", end);
        node.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); h.tap(key, null); } });
      }
      arm(rig, "rig"); arm(shops[0].n, 0); arm(shops[1].n, 1);
    };
    w.start = function (p) { w.fill(); measure(); if (p) { pos = p; all = true; place(true); } };
    worlds.push(w); return w;
  }
  function refit() { worlds.forEach(function (w) { w.measure(); }); }
  window.addEventListener("resize", refit);
  if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);

  function eqAll(q, hot, res) {
    const p = [S(q[0]), hot === 1 ? [op(q[1]), "moved"] : op(q[1]), hot === 2 ? [op(q[2]), "moved"] : op(q[2])]; if (res != null) p.push("=", [S(res), "ten"]); setEq(p);
  }
  // 앞에서부터 저절로 달려 보이기. hide 면 마지막 풍선은 ? 로 둔다
  async function autoRun(w, q, tok, hide) {
    for (let i = 0; i < 2; i++) {
      w.pose("walk", "push"); await w.go(i + 1); if (tok !== scene) return; w.pose("point", "sit");
      if (hide && i) w.label("?");
      if (hide && i) { while (w.left(1)) { w.step(1, true); w.label("?"); await wait(190); } await wait(330); } else await w.run(i, q[i + 1][1] > 6 ? 130 : 190);
      if (tok !== scene) return; if (i) w.zoomOut(); w.bump(); sfx("bubble", 0.6); await wait(500);
    }
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const q = R().play; enter(-1); stage.classList.add("w19-intro"); msg.textContent = "";
    const title = el("p", "why-title", "왜 그럴까?"); title.appendChild(el("b", "", q[0] + " " + op(q[1]) + " " + op(q[2]))); stage.appendChild(title);
    const w = makeWorld(q); stage.appendChild(w.root); w.start(); w.pose("walk", "push");
    w.on({ tap: function (k) { w.nope(k); } });
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 수레를 끌고 앞 가게부터 */
  function play() {
    const r = R(), q = r.play, tok = enter(0); let phase = "choose", cur = 0;
    eqAll(q); const w = makeWorld(q); stage.appendChild(w.root); w.start(); w.pose("point", "sit"); w.call([0, 1]);
    say("어느 가게부터 갈까?", "start");
    async function visit(i) {
      phase = "move"; cur = i; w.call(); w.pose("walk", "push"); sfx("step", 0.6); if (i) w.bump();
      await w.go(i + 1); await heard(tok); eqAll(q, i + 1); if (i) setEq([[S(mid(q)), "ten"], [op(q[2]), "moved"]]);
      phase = "work"; w.pose("point", "sit"); w.call(q[i + 1][0] === "-" ? ["rig"] : [i]);
      if (q[i + 1][0] === "-") say("뼈다귀를 콕콕 내려 줘!", "drop"); else say("뼈다귀를 콕콕 실어 줘!", "load");
    }
    async function workDone() {
      phase = "wait"; w.call(); await rest(400, tok);
      w.bump(); sfx("bubble", 0.8); sfx("sparkle", 0.5); burst(w.balloon, 8, ["art/w19-balloon.webp"]);
      if (cur === 0) {
        w.pose("cheer", "cheer"); setEq([[S(mid(q)), "ten"], op(q[2])]); say("풍선에 지금 수가 적혔어!", "mid"); await rest(700, tok);
        say("이제 다음 가게로 가자!", "next"); w.pose("point", "run"); w.call([1]); phase = "next"; return;
      }
      w.zoomOut(); w.pose("cheer", "cheer"); eqAll(q, 0, ans(q)); sfx("correct", 0.7); burst(eq, 10); say("도착! 앞에서부터 차례로!", "arrive"); await rest(900, tok);
      if (r.trap) button("뒤부터 묶으면?", "primary", function () { actions.textContent = ""; trap(); });
      else { eqAll(q, 0, ans(q)); say("앞에서 일어난 일부터!", "yes"); w.pose("cheer", "cheer"); sfx("fanfare", 0.6); burst(eq, 16); await rest(900, tok); button("눈으로 맞히기 →", "primary", look); }
    }
    async function trap() {
      sfx("whirl", 0.5); eqAll(q); await w.go(0, true); if (tok !== scene) return; w.fill(); w.pose("think", "sit");
      say("뒤의 두 수를 먼저 묶으면?", "bundle"); w.call([0, 1]); phase = "tie";
    }
    async function tie() {
      phase = "move"; w.call(); await w.tie(true); await heard(tok);
      setEq([S(q[0]), sg(q[1][0]), [q[1][1] + " + " + q[2][1], "w19-grp"]]); await after(600, tok);
      await w.flip(); setEq([S(q[0]), sg(q[1][0]), [S(q[1][1] + q[2][1]), "moved"]]); w.pose("wow", "oops"); say("어라? 주는 가게까지 가져간대!", "trap"); await rest(300, tok);
      w.pose("walk", "push"); await w.go("b"); if (tok !== scene) return; w.pose("wow", "oops");
      await w.run(0, 130); await w.run(1, 130); if (tok !== scene) return;
      // 깨닫는 순간 앞의 반 박자
      await after(500, tok); w.bump(); sfx("m_hollow", 0.6); setEq([S(q[0]), sg(q[1][0]), S(q[1][1] + q[2][1]), "=", [S(tied(q)), "moved"]]);
      say("아까는 " + ans(q) + "개, 지금은 " + tied(q) + "개뿐!", "less"); await rest(900, tok);
      button("되감기", "primary", function () { actions.textContent = ""; back(); });
    }
    async function back() {
      say("되감아서 앞에서부터 다시!", "rewind"); sfx("whirl", 0.5); w.tie(false); await w.go(0, true); if (tok !== scene) return; w.fill(); sfx("rope", 0.4); eqAll(q); await heard(tok);
      await autoRun(w, q, tok); if (tok !== scene) return; await after(400, tok);
      eqAll(q, 0, ans(q)); say("앞에서 일어난 일부터!", "yes"); w.pose("cheer", "cheer"); sfx("fanfare", 0.6); burst(eq, 16); burst(w.balloon, 10); await rest(900, tok);
      button("눈으로 맞히기 →", "primary", look);
    }
    let toldFront = 0;
    w.on({
      roll: function () { return phase === "choose" || phase === "next"; },
      pick: function (k) { return phase === "work" && k === (q[cur + 1][0] === "-" ? "rig" : cur) ? w.pick(cur) : null; },
      target: function (k) { return k === "rig" ? w.shops[cur].n : w.cart; },
      tap: function (k, from) {
        if (phase === "choose") { if (k === 1) { w.nope(1); w.call([0]); if (Date.now() - toldFront > 2600) { toldFront = Date.now(); say("앞 가게를 먼저 만나!", "front"); } } else visit(0); }
        else if (phase === "next") { if (k === 0) w.nope(0); else visit(1); }
        else if (phase === "work" && (k === "rig" || k === cur)) { w.step(cur, false, from).then(function () {}); if (!w.left(cur)) workDone(); }
        else if (phase === "tie" && k !== "rig") tie();
        else w.nope(k);
      }
    });
  }

  /* 2부: 만지지 않고 눈으로 맞히기. 보기에는 뒤를 먼저 묶은 답과 가운데에서 멈춘 답이 있다 */
  function look() {
    const q = R().look, right = ans(q), tok = enter(1); let shown = false, busy = false; const btns = [];
    eqAll(q); const w = makeWorld(q); stage.appendChild(w.root); w.start(); w.pose("think", "sit"); w.on({ tap: function (k) { w.nope(k); } });
    say("눈으로만! 도착하면 몇 개?", "look");
    [right, mid(q), tied(q)].sort(function (a, b) { return a - b; }).forEach(function (n) {
      const b = button(S(n), "", async function () {
        if (busy) return;
        if (n !== right) {
          b.disabled = true; b.dataset.no = "1";
          if (shown) { say("도착한 뼈다귀는 몇 개지?", "count"); w.nope("rig"); return; }
          shown = busy = true; btns.forEach(function (x) { x.disabled = true; }); say("앞 가게부터 굴려 보자!", "roll"); await rest(200, tok);
          await autoRun(w, q, tok, true); await heard(tok); say("도착한 뼈다귀는 몇 개지?", "count"); w.pose("think", "sit"); busy = false;
          btns.forEach(function (x) { if (!x.dataset.no) x.disabled = false; }); return;
        }
        busy = true; actions.textContent = ""; say("맞아! 앞에서부터 차례로!", "right"); sfx("correct", 0.7); burst(msg, 10); w.pose("cheer", "cheer");
        if (!shown) { await after(900, tok); await autoRun(w, q, tok); if (tok !== scene) return; }
        w.label(S(right)); w.bump(); w.pose("cheer", "cheer"); sfx("sparkle", 0.6); eqAll(q, 0, right); burst(eq, 10); await rest(1000, tok);
        button("하나 더 →", "primary", duo);
      });
      btns.push(b);
    });
  }

  /* 3부: 두 수레 견주기 */
  function duo() {
    const r = R(), tok = enter(2); let shown = false, busy = false; const btns = []; stage.classList.add("w19-duo");
    const ws = r.duo.map(function (q, i) {
      const card = el("div", "w19-card"), lab = el("p", "w19-lab"); lab.appendChild(el("span", "", S(q[0]) + (q[3] ? " " + sg(q[1][0]) : "")));
      if (q[3]) lab.appendChild(el("span", "w19-grp", q[1][1] + " " + op(q[2]))); else { lab.appendChild(el("span", "", op(q[1]))); lab.appendChild(el("span", "", op(q[2]))); }
      const w = makeWorld(q, { card: true, dog: i ? "ronnie" : "dough" }); card.appendChild(lab); card.appendChild(w.root); stage.appendChild(card); w.card = card; w.q = q; w.on({ tap: function (k) { w.nope(k); } }); return w;
    });
    ws.forEach(function (w) { w.start(); if (w.q[3]) w.tie(true); }); refit();
    say("도착하면 같을까, 다를까?", "which");
    async function one(w, i) {
      const go = i ? "run" : "walk", idle = i ? "sit" : "point";
      if (w.q[3]) { await w.flip(); await wait(500); w.pose(go); await w.go("b"); w.pose(idle); w.call([0, 1]); await w.run(0); await w.run(1); }
      else for (let k = 0; k < 2; k++) { w.pose(go); w.call([k]); await w.go(k + 1); w.pose(idle); await w.run(k); await wait(300); }
      w.call(); w.bump(); sfx("bubble", 0.5);
    }
    [["같아", true], ["달라", false]].forEach(function (c) {
      const b = button(c[0], "", async function () {
        if (busy) return; busy = true;
        if (!shown) { btns.forEach(function (x) { x.disabled = true; }); say("두 수레를 굴려 보자!", "both"); await Promise.all(ws.map(one)); await rest(400, tok); shown = true; }
        if (c[1] !== r.same) { say("도착하면 같을까, 다를까?", "which"); ws.forEach(function (w) { w.bump(); }); btns.forEach(function (x) { x.disabled = x === b; }); busy = false; return; }
        actions.textContent = ""; say({ same: "더하고 뺀 수가 같아서 똑같아!", diff: "뒤를 먼저 묶으면 달라져!", diff2: "하나는 더 싣고, 하나는 더 내려서 달라!" }[r.end], r.end);
        ws.forEach(function (w) { w.bump(); w.pose("cheer"); }); sfx("correct", 0.7); burst(msg, 12); await rest(900, tok);
        button("다 했다 →", "primary", tell);
      });
      btns.push(b);
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R(), q = r.play; enter(3); stage.classList.add("w19-tell"); eqAll(q, 0, ans(q)); say("왜 앞에서부터 할까? 말해 줘!", "tell");
    const w = makeWorld(q); stage.appendChild(w.root);
    const what = function (x) { return x[1] + "개를 " + (x[0] === "-" ? "내리고" : "싣고"); }, last = q[2][1] + "개를 " + (q[2][0] === "-" ? "내렸으니까" : "실었으니까");
    stage.appendChild(el("p", "why-note", "어른에게: “" + what(q[1]) + " 나서 " + last + ", 앞에서부터!”라고 말하면 성공이에요."));
    w.start(2); w.settle(); w.pose("think", "cheer"); w.on({ tap: function (k) { w.nope(k); } });
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
