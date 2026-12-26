/* 17주: 쪼개서 더하기. 갈림길 둘이 같은 집에 닿는다.
   빈칸 채우기 길: 로니 낱개를 떼어 도우의 빈칸을 채우면 상자가 닫힌다(28+15 = 30+13).
   끼리끼리 길: 상자끼리·낱개끼리 모으고, 낱개 열 개는 상자에 담는다.
   순서: 만지기(두 길을 모두 가 보고 끝을 나란히) → 눈으로 맞히기 → 견주기(쪼갠 두 쟁반) → 말하기.
   십 상자는 5주(art/w05-box.webp), 낱개는 3주 과자 그림 그대로. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 17, voice: "voice/w17/" });
  const msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const DOUGH = { sit: K.DOG.sit, point: K.DOG.point, think: K.DOG.think, cheer: K.DOG.cheer, wow: "art/w15-dough-wow.webp", walk: "art/w17-dough-walk.webp" };
  const RON = { sit: K.RON.sit, run: K.RON.run, cheer: K.RON.cheer, wow: "art/w15-ronnie-wow.webp", sniff: "art/w17-ronnie-sniff.webp" };
  const BOX = "art/w05-box.webp", OPEN = "art/w15-box-open.webp", BONE = "art/cookie-bone.webp", HEART = "art/cookie-heart.webp", HOME = "art/w06-home.webp", SIGN = "art/w17-sign.webp";
  // 그림을 미리 불러 둔다(장면이 바뀔 때 강아지·배경이 늦게 뜨지 않게)
  K.ready = Object.values(DOUGH).concat(Object.values(RON), [BOX, OPEN, BONE, HEART, HOME, SIGN, "art/w17-ground.webp", "art/w05-board.webp", "art/w05-mat-g.webp", "art/w05-mat-y.webp", "art/wood.webp"]).map(function (src) { const i = new Image(); i.src = src; return i; });
  // 한 판: 두 길로 더할 식, 눈으로 맞힐 식과 보기 셋, 견줄 두 쟁반([수, 과자 종류])과 쪼개기 전의 식(whole). bad = 잘못 쪼갠 쟁반, mark = 눈여겨볼 조각, lost = 빠뜨린 조각
  const ROUNDS = [
    { play: [28, 15], look: [38, 25], opts: ["40 + 25", "40 + 23", "30 + 23"], whole: [28, 15], duo: [[[28, 0], [2, 1], [13, 1]], [[28, 0], [2, 1], [15, 1]]], end: "twice", bad: 1, mark: [1, 2] },
    { play: [37, 26], look: [47, 35], opts: ["50 + 32", "50 + 35", "40 + 32"], whole: [46, 37], duo: [[[46, 0], [30, 1], [7, 1]], [[40, 0], [30, 1], [6, 0], [7, 1]]], end: "duoSame" },
    { play: [46, 37], look: [59, 24], opts: ["50 + 23", "60 + 24", "60 + 23"], whole: [37, 26], duo: [[[30, 0], [20, 1], [6, 1]], [[37, 0], [3, 1], [23, 1]]], end: "miss", bad: 0, lost: [7, 0] }
  ];
  let round = Math.max(0, parseInt(new URLSearchParams(location.search).get("r"), 10) || 0), scene = 0, mode = "intro", firstRoad = ""; // ?r=1 이면 둘째 판부터(검사용)
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function S(n) { return String(n); }

  // 내레이션: [화면 글, 줄 길이(초)]. kit 의 speak 는 앞 줄을 바로 끊으므로, 화면이 스스로 잇는 줄은 앞 줄이 끝난 뒤에 말한다
  const LINE = {
    fork: ["두 갈래 길! 어느 길로 갈까?", 3.5], fill: ["빈칸에 과자를 쏙쏙 넣어 봐!", 3.01], full: ["꽉 찼다! 상자 하나 완성!", 3.28],
    sort: ["상자끼리, 낱개끼리 모아 봐!", 4.34], pack: ["열 개를 상자에 담아 봐!", 2.61], packed: ["뿅! 상자가 하나 더 생겼어!", 3.18],
    arr43: ["집에 도착! 모두 43개야!", 3.48], arr63: ["집에 도착! 모두 63개야!", 3.67], arr83: ["집에 도착! 모두 83개야!", 3.63],
    other: ["이 길로 가도 똑같을까?", 2.37], meet: ["두 길의 간식을 나란히!", 2.92], same: ["길은 달라도, 수는 똑같아!", 4.59],
    look: ["빈칸을 채우면 어떤 식이 될까?", 4.09], hint: ["같이 한번 해 보자!", 1.64], reask: ["자, 어떤 식이 됐을까?", 3.22], lookR: ["맞아! 떼어 준 만큼 줄었어!", 3.15],
    duo: ["두 쟁반의 간식 수가 같을까?", 2.65], twice: ["같은 조각을 두 번 넣었어!", 3.1], miss: ["한 조각을 빠뜨렸어!", 2.54], duoSame: ["맞아! 쪼개도 수는 똑같아!", 3.18], tell: ["왜 그럴까? 말해 줘!", 3.17]
  };
  let talkEnd = 0;
  function line(name) { K.say(LINE[name][0], name); talkEnd = Date.now() + LINE[name][1] * 1000 + 250; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  function heard(tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, Math.max(0, talkEnd - Date.now())); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function nope(n) { again(n, "w17-nope"); sfx("poke", 0.45); }

  /* 화면 크기: 과자 한 개 크기(--u)를 정해 두고, 무대를 넘친 만큼 줄인다. 넓은 화면은 옆으로, 좁은 화면은 위아래로 편다.
     half = 도우와 로니를 나란히 두고 집 앞 깔개를 아래에(눕힌 휴대폰은 오른쪽에) 편 판 */
  function isLow() { return K.scene.clientHeight < K.scene.clientWidth * 0.55; } // 눕힌 휴대폰
  function fit() {
    const sc = K.scene, low = isLow(), tall = sc.clientWidth < sc.clientHeight * 0.9, wide = sc.clientWidth >= 640 && !(tall && (mode === "duo" || mode === "meet")); // 세운 태블릿은 두 쟁반을 위아래로
    sc.classList.toggle("w17-tall", tall); sc.classList.toggle("w17-low", low);
    stage.classList.toggle("w17-wide", wide);
    const root = stage.firstElementChild; if (!root) return;
    stage.classList.toggle("w17-half", wide && (low || !root.classList.contains("w17-nohome")));
    stage.style.setProperty("--u", "4px"); stage.style.setProperty("--mu", "3px");
    const W = stage.clientWidth - 2, H = stage.clientHeight - 8;
    if (mode === "fork") { stage.style.setProperty("--u", Math.max(8, Math.min(W / (wide ? 27 : 14.2), H / (low ? 9.4 : wide ? 14.5 : 17))).toFixed(2) + "px"); return; }
    let u = 58; const small = mode === "duo" && (tall || low) ? 0.82 : !wide && mode === "work" && !root.classList.contains("w17-done") ? 0.76 : 1; // 좁은 화면의 판은 집 앞 깔개만 조금 작게(--mu) 해서 만질 것을 키운다
    for (let i = 0; i < 7; i++) {
      stage.style.setProperty("--u", u.toFixed(2) + "px"); stage.style.setProperty("--mu", (u * small).toFixed(2) + "px");
      const w = root.offsetWidth, h = root.offsetHeight;
      if ((w <= W && h <= H) || u <= 8) break;
      u = Math.max(8, u * Math.min(1, W / w, H / h) * 0.995);
    }
  }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(msg); ro.observe(K.eq); ro.observe(actions); }
  function enter(step, m) {
    scene++; mode = m; K.clear(step); stage.classList.add("w17-stage", "w17-" + m);
    K.scene.classList.toggle("w17-garden", m === "fork" || m === "intro"); K.eq.classList.toggle("w17-off", m === "duo" || m === "intro"); K.eq.classList.remove("w17-long");
    return scene;
  }

  // 자리를 옮긴 조각이 옛 자리에서 새 자리로 날아온다
  function fly(n, from, ms) {
    if (calm || !n.animate) return Promise.resolve();
    const to = n.getBoundingClientRect(), s = to.width ? from.width / to.width : 1;
    return n.animate([{ transformOrigin: "0 0", transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + s.toFixed(3) + ")" }, { transformOrigin: "0 0", transform: "none" }], { duration: ms, easing: "cubic-bezier(.3,.8,.4,1)" }).finished.catch(function () {});
  }
  function pose(d, src, anim) { if (!d) return; d.src = src; d.classList.remove("run", "cheer"); if (anim) again(d, anim); }
  function dogs(d, r) { return [img(DOUGH[d], "why-dog w17-dough", "도우"), img(RON[r], "why-dog small w17-ron" + (r === "run" ? " run" : ""), "로니")]; }
  // 조각을 떼어 낸 자리에 빈 자국을 남기고 새 집으로 옮긴다
  function leave(n, ghost) {
    const from = n.getBoundingClientRect(), gap = el("span", "w17-gap" + (n.classList.contains("w17-box") ? " w17-gbx" : ""));
    if (ghost) gap.appendChild(img(n.getAttribute("src"), "")); // 견주기 쟁반에는 있던 자리가 흐리게 남는다
    n.parentNode.replaceChild(gap, n); return from;
  }

  /* 집 앞 깔개 둘: 상자 자리(초록)와 낱개 자리(노랑). 어느 길로 와도 여기에 놓인다 */
  function makeMats(boxes) {
    const g = el("div", "w17-col w17-gcol"), y = el("div", "w17-col w17-ycol"), green = el("div", "w17-mat w17-g"), yellow = el("div", "w17-mat w17-y");
    if (boxes > 4) green.classList.add("w17-two");
    function tag(name, cls) { const p = el("p", "w17-tag " + cls), b = el("b", "", "0"); p.appendChild(el("span", "", name)); p.appendChild(b); p.num = b; return p; }
    const tg = tag("상자", "w17-tg"), ty = tag("낱개", "w17-ty");
    g.appendChild(green); g.appendChild(tg); y.appendChild(yellow); y.appendChild(ty);
    const m = { g: g, y: y, green: green, yellow: yellow, box: [], loose: [] };
    m.count = function () { tg.num.textContent = m.box.length; ty.num.textContent = m.loose.length; };
    m.bump = function () { again(tg, "w17-bump"); again(ty, "w17-bump"); };
    m.put = function (n, from, ms) {
      const isBox = n.classList.contains("w17-box"), to = isBox ? green : yellow; n.classList.remove("w17-set");
      (isBox ? m.box : m.loose).push(n); to.appendChild(n); m.count(); return from ? fly(n, from, ms || 360) : Promise.resolve();
    };
    // 낱개 열 개를 빈 상자(open)에 하나씩 담는다. 반 박자 멈춘 뒤 뚜껑이 닫히고, 새 상자가 상자 자리로 간다
    m.pack = async function (holder, open, quiet, onShut) {
      m.loose.sort(function (p, q) { return (p.getAttribute("src") === HEART) - (q.getAttribute("src") === HEART); }); // 뼈다귀부터 담아, 어느 길로 와도 하트가 남는다
      const vol = quiet ? 0.35 : 0.8, ten = m.loose.slice(0, 10), chip = el("span", "w17-chip", ""); holder.appendChild(chip);
      for (let i = 0; i < ten.length; i++) {
        const c = ten[i], a = c.getBoundingClientRect(), t = open.getBoundingClientRect();
        if (!calm && c.animate) c.animate([{ transform: "none" }, { transform: "translate(" + ((t.left + t.width / 2 - a.left - a.width / 2) * 0.6) + "px," + (t.top - a.top - a.height) + "px) rotate(90deg)", offset: 0.6 }, { transform: "translate(" + (t.left + t.width * 0.42 - a.left - a.width / 2) + "px," + (t.top + t.height * 0.4 - a.top - a.height / 2) + "px) rotate(180deg) scale(.5)", opacity: 0 }], { duration: 330, easing: "ease-in", fill: "forwards" });
        else c.style.visibility = "hidden";
        chip.textContent = S(i + 1); again(chip, "w17-bump"); sfx("pop2", vol * 0.6);
        await wait(quiet ? 50 : 100);
      }
      await wait(300);
      ten.forEach(function (c) { c.remove(); }); m.loose = m.loose.slice(10); m.count();
      await wait(quiet ? 200 : 450); // 깨닫기 직전의 반 박자
      const bx = img(BOX, "w17-box w17-shut", "과자 10개 상자"); holder.replaceChild(bx, open); chip.remove();
      sfx("unlock", vol); if (!quiet) { sfx("sparkle", 0.6); burst(holder, 12); }
      if (onShut) onShut();
      await wait(quiet ? 400 : 800);
      const from = bx.getBoundingClientRect(); bx.classList.remove("w17-shut"); bx.classList.add("w17-new"); holder.remove(); sfx("whoosh", vol * 0.6);
      await m.put(bx, from, 460); m.bump(); sfx("note_marimba", vol);
    };
    return m;
  }
  function openBox() { const h = el("div", "w17-pack"), o = img(OPEN, "w17-open", "빈 상자"); h.appendChild(o); h.open = o; return h; }

  /* 판 하나: 도우 줄(상자 + 열 칸 상자), 로니 줄(상자 + 낱개), 집 앞 깔개. opt.noHome 은 눈으로 맞히기용 */
  function makeBoard(a, b, opt) {
    opt = opt || {};
    const N = a + b, la = a % 10, lb = b % 10, need = 10 - la;
    const root = el("div", "w17-board" + (opt.noHome ? " w17-nohome" : "")), from = el("div", "w17-from"), D = dogs("sit", "sit");
    root.setAttribute("aria-label", a + " + " + b);
    function who(d, n) { const w = el("div", "w17-who"); w.appendChild(d); w.appendChild(el("span", "w17-num", S(n))); return w; }
    function zone(cls, label) { const z = el("div", "w17-zone " + cls); z.setAttribute("role", "button"); z.tabIndex = 0; z.setAttribute("aria-label", label); return z; }
    function tens(n, name) { const z = zone("w17-tens" + (n >= 40 ? " w17-n4" : ""), name + " 상자 " + Math.floor(n / 10) + "개"); for (let i = 0; i < Math.floor(n / 10); i++) z.appendChild(img(BOX, "w17-box", "과자 10개 상자")); return z; }
    const za = tens(a, "도우"), zb = tens(b, "로니"), dock = zone("w17-dock", "도우의 열 칸 상자, 빈칸 " + need + "개"), ones = zone("w17-ones", "로니 낱개 " + lb + "개");
    const tray = el("div", "why-tray w17-tray"), cells = [];
    for (let i = 0; i < 10; i++) { const c = el("div", "why-cell"); if (i < la) c.appendChild(img(BONE, "w17-ck", "뼈다귀 과자")); cells.push(c); tray.appendChild(c); }
    dock.appendChild(tray);
    for (let i = 0; i < lb; i++) { const s = el("span", "w17-slot"); s.appendChild(img(HEART, "w17-ck", "하트 과자")); ones.appendChild(s); }
    [who(D[0], a), za, dock, who(D[1], b), zb, ones].forEach(function (n) { from.appendChild(n); });
    const spot = el("div", "w17-spot"); from.insertBefore(spot, from.children[3]); // 열 개를 담을 빈 상자가 놓이는 가운데 자리
    root.appendChild(from);
    const mats = makeMats(Math.floor(N / 10)), home = el("div", "w17-home");
    if (!opt.noHome) { home.appendChild(img(HOME, "w17-house", "강아지 집")); home.appendChild(mats.g); home.appendChild(mats.y); root.appendChild(home); }

    const B = { root: root, mats: mats, home: home, dock: dock, ones: ones, live: "", need: need };
    let filled = la, moving = false;
    B.pose = function (d, r) { if (d) pose(D[0], DOUGH[d], d === "cheer" ? "cheer" : ""); if (r) pose(D[1], RON[r], r === "run" || r === "cheer" ? r : ""); };
    function hearts() { return Array.prototype.slice.call(ones.querySelectorAll(".w17-ck")); }
    function hint() {
      cells.forEach(function (c) { c.classList.toggle("w17-ask", B.live === "fill" && !c.firstChild); });
      [za, zb, dock, ones].forEach(function (z) { z.classList.toggle("w17-glow", B.live === "sort" && !!z.querySelector(".w17-box,.w17-ck")); });
      if (B.live === "fill") ones.classList.add("w17-glow");
    }
    B.arm = function (kind) { B.live = kind; hint(); };

    /* 빈칸 채우기: 하트 하나를 다음 빈칸으로. 꽉 차면 상자가 닫힌다 */
    function moveHeart(c, quiet) {
      if (filled >= 10 || !c) return Promise.resolve();
      const from = c.getBoundingClientRect(), slot = c.parentNode, cell = cells[filled++];
      c.style.translate = ""; c.classList.remove("w17-drag"); slot.classList.add("w17-gone"); cell.appendChild(c); cell.classList.remove("w17-ask"); sfx("pop", quiet ? 0.4 : 0.8);
      if (filled === 10) { B.live = ""; hint(); }
      return fly(c, from, 300).then(function () { if (filled === 10 && !moving) { moving = true; return shut(quiet); } });
    }
    // 깨닫는 순간: 반 박자 멈췄다가 열 칸 상자의 뚜껑이 닫힌다
    async function shut(quiet) {
      tray.classList.add("w17-ready"); await wait(quiet ? 350 : 600);
      const bx = img(BOX, "w17-box w17-shut", "과자 10개 상자"); dock.replaceChild(bx, tray); dock.setAttribute("aria-label", "꽉 차서 닫힌 상자");
      sfx("unlock", quiet ? 0.5 : 0.9); sfx("sparkle", 0.5); if (!quiet) burst(dock, 12);
      if (B.onFull) B.onFull();
      await wait(500);
    }
    B.autoFill = async function () { while (filled < 10) { await moveHeart(hearts()[0], true); await wait(180); } await wait(300); };
    // 과자가 다 집 앞으로 간 뒤: 빈 열 칸 상자와 빈 자국을 치우고, 강아지들과 깔개를 화면 가득 키운다
    B.settle = function (packing) {
      const ns = [D[0], D[1], home], old = ns.map(function (n) { return n.getBoundingClientRect(); });
      root.classList.add("w17-done"); root.classList.toggle("w17-packing", !!packing); fit();
      ns.forEach(function (n, i) { fly(n, old[i], 420); });
    };
    // 모두 집 앞으로: 상자는 상자 자리, 낱개는 낱개 자리
    B.goHome = async function () {
      B.live = ""; hint();
      const all = Array.prototype.slice.call(from.querySelectorAll(".w17-box")).concat(hearts()); let last = null;
      for (const n of all) { n.classList.remove("w17-shut"); last = send(n); sfx(n.classList.contains("w17-box") ? "m_wood" : "pop", 0.5); await wait(110); }
      await last; await wait(150);
    };
    function send(n) {
      const f = n.getBoundingClientRect(), p = n.parentNode;
      n.style.translate = ""; n.classList.remove("w17-drag");
      if (p.classList.contains("w17-slot")) { p.classList.add("w17-out"); n.remove(); } else if (p.classList.contains("why-cell")) n.remove(); else leave(n);
      return mats.put(n, f, 380);
    }

    /* 끼리끼리: 한 무더기를 누르거나 끌면 그 무더기가 통째로 제자리로 간다. 순서는 아무래도 좋다 */
    let groups = 4;
    async function moveGroup(z) {
      const all = Array.prototype.slice.call(z.querySelectorAll(".w17-box,.w17-ck")); if (!all.length || z.busy) return;
      z.busy = true; z.classList.remove("w17-glow"); let last = null;
      for (const n of all) { last = send(n); sfx(n.classList.contains("w17-box") ? "m_wood" : "pop", 0.5); await wait(65); }
      await last; if (--groups === 0) { B.live = ""; if (B.onSorted) B.onSorted(); }
    }
    // 빈 상자가 나온다. 상자나 낱개 자리를 누르면 열 개가 담긴다
    B.askPack = function () {
      const h = openBox(); h.classList.add("w17-ask-pack"); h.setAttribute("role", "button"); h.tabIndex = 0; h.setAttribute("aria-label", "빈 상자에 열 개 담기"); spot.appendChild(h); B.settle(true); sfx("pop2", 0.6);
      let done = false; mats.yellow.classList.add("w17-glow"); B.live = "pack";
      function go() { if (done) return; done = true; B.live = ""; h.classList.remove("w17-ask-pack"); mats.yellow.classList.remove("w17-glow"); mats.pack(h, h.open, false, B.onPack).then(function () { if (B.onPacked) B.onPacked(); }); }
      [h, mats.yellow].forEach(function (n) { n.addEventListener("click", go); });
      h.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    };

    // 손: 누르거나 끌어다 놓기. 놓는 곳은 채우기면 열 칸 상자, 끼리끼리면 집 앞
    [za, zb, dock, ones].forEach(function (z) {
      let d = null;
      function act(c) {
        if (B.live === "fill" && (z === ones || z === dock)) moveHeart(c && z === ones ? c : hearts()[0]);
        else if (B.live === "sort") { if (z.querySelector(".w17-box,.w17-ck")) moveGroup(z); }
        else if (B.live !== "pack") nope(z);
      }
      z.addEventListener("pointerdown", function (e) {
        if (d || B.live === "pack") return; let c = null, bd = 1e9;
        z.querySelectorAll(".w17-box,.w17-ck").forEach(function (n) { const q = n.getBoundingClientRect(), v = Math.hypot(e.clientX - q.left - q.width / 2, e.clientY - q.top - q.height / 2); if (v < bd) { bd = v; c = n; } });
        const can = B.live === "sort" || (B.live === "fill" && z === ones);
        d = { c: can ? c : null, x: e.clientX, y: e.clientY, id: e.pointerId, far: false }; try { z.setPointerCapture(e.pointerId); } catch (x) {}
      });
      z.addEventListener("pointermove", function (e) {
        if (!d || e.pointerId !== d.id || !d.c) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.far) { if (Math.hypot(dx, dy) < 10) return; d.far = true; d.c.classList.add("w17-drag"); sfx("tap", 0.3); }
        d.c.style.translate = dx + "px " + dy + "px";
      });
      function up(e) {
        if (!d || e.pointerId !== d.id) return; const q = d, c = q.c; d = null;
        if (!q.far) { if (e.type === "pointerup") act(c); return; }
        c.classList.remove("w17-drag");
        const t = (B.live === "fill" ? dock : home).getBoundingClientRect(), p = 30;
        if (e.type === "pointerup" && B.live && e.clientX > t.left - p && e.clientX < t.right + p && e.clientY > t.top - p && e.clientY < t.bottom + p) { act(c); return; }
        const f = c.getBoundingClientRect(); c.style.translate = ""; fly(c, f, 300); sfx("poke", 0.5);
      }
      z.addEventListener("pointerup", up); z.addEventListener("pointercancel", up);
      z.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(null); } });
    });
    mats.count(); return B;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const r = R(); enter(-1, "intro"); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", r.play[0] + " + " + r.play[1])); box.appendChild(title);
    const d = el("div", "dogs"); dogs("point", "run").forEach(function (n) { d.appendChild(n); }); box.appendChild(d); stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); firstRoad = ""; fork(); });
  }

  // 갈림길의 표지판. road = fill | sort
  function makeSign(road, tag) {
    const s = el(tag || "button", "w17-sign w17-s-" + road), face = el("span", "w17-face"), pic = el("span", "w17-pic"); if (!tag) s.type = "button";
    s.appendChild(img(SIGN, "w17-board-img")); s.appendChild(face);
    if (road === "fill") { [BONE, BONE, BONE, ""].forEach(function (c) { const q = el("span", "why-cell" + (c ? "" : " w17-hole")); if (c) q.appendChild(img(c, "")); pic.appendChild(q); }); pic.appendChild(img(HEART, "w17-in")); }
    else [BOX, BOX, BONE, HEART].forEach(function (c, i) { pic.appendChild(img(c, i < 2 ? "w17-pb" : "w17-pc")); });
    s.face = face; s.pic = pic; return s;
  }
  // 정원 그림 위의 두 길(그림의 가로·세로 비율로 적은 점). 화면을 덮도록 잘린 그림에 맞춰 화면 자리로 바꾼다
  const PATH = {
    wide: { iw: 1536, ih: 1024, left: [[0.5, 0.88], [0.36, 0.83], [0.17, 0.77], [0.065, 0.6], [0.12, 0.43], [0.3, 0.335], [0.47, 0.35]] },
    tall: { iw: 900, ih: 1800, left: [[0.5, 0.9], [0.34, 0.86], [0.12, 0.77], [0.07, 0.65], [0.12, 0.54], [0.3, 0.48], [0.47, 0.475]] }
  };
  function pathPoints(road) {
    const p = PATH[K.scene.classList.contains("w17-tall") ? "tall" : "wide"], W = K.scene.clientWidth, H = K.scene.clientHeight, s = Math.max(W / p.iw, H / p.ih), ox = (W - p.iw * s) / 2, oy = isLow() ? 0 : (H - p.ih * s) / 2; // 눕힌 휴대폰은 집 지붕이 보이게 그림의 위쪽을 쓴다
    return p.left.map(function (q) { const x = road === "fill" ? q[0] : 1 - q[0]; return [ox + x * p.iw * s, Math.min(H - 8, oy + q[1] * p.ih * s)]; });
  }

  /* 1부 가: 갈림길. 처음에는 아이가 길을 고르고, 두 번째에는 안 가 본 길이 똑같을지 먼저 짐작해 본다 */
  function fork() {
    const r = R(), a = r.play[0], b = r.play[1], tok = enter(0, "fork"), second = !!firstRoad; let going = false;
    setEq([S(a), "+", S(b)]);
    const root = el("div", "w17-forkbox"), pack = el("div", "w17-walkers"), D = dogs(second ? "think" : "point", second ? "sniff" : "sit"), signs = {};
    ["fill", "sort"].forEach(function (road) {
      const s = makeSign(road); s.face.appendChild(el("b", "", road === "fill" ? "빈칸 채우기" : "끼리끼리")); s.face.appendChild(s.pic); signs[road] = s;
      if (road === firstRoad) { s.classList.add("w17-been"); s.appendChild(el("span", "w17-flag", (a + b) + "개")); s.setAttribute("aria-label", "가 본 길, " + (a + b) + "개"); }
      s.addEventListener("click", function () {
        if (going || tok !== scene) return;
        if (second) { if (road === firstRoad) nope(s); else { nope(actions); } return; } // 두 번째에는 아래 단추로 짐작부터
        go(road);
      });
      root.appendChild(s);
    });
    D.forEach(function (d) { pack.appendChild(d); }); root.appendChild(pack); stage.appendChild(root); fit();
    async function go(road) {
      going = true; actions.textContent = ""; sfx("bark_dough", 0.5); again(signs[road], "w17-picked"); for (const k in signs) if (k !== road) signs[k].classList.add("w17-dim");
      pose(D[0], DOUGH.walk, ""); pose(D[1], RON.run, "run"); if (road === "fill") pack.classList.add("w17-flip"); sfx("whoosh", 0.4);
      if (!calm && pack.animate) {
        const o = pack.getBoundingClientRect(), sc = K.scene.getBoundingClientRect(), base = [o.left - sc.left + o.width / 2, o.bottom - sc.top], pts = pathPoints(road);
        const frames = [{ transform: "none" }].concat(pts.map(function (q, i) {
          const k = 1 - 0.09 * i, half = o.width * k / 2 + 6, x = Math.max(half, Math.min(sc.width - half, q[0])); // 좁은 화면에서도 둘이 화면 안에 있게
          return { transform: "translate(" + (x - base[0]).toFixed(1) + "px," + (q[1] - base[1]).toFixed(1) + "px) scale(" + k.toFixed(2) + ")" };
        }));
        setTimeout(function () { pack.classList.toggle("w17-flip"); }, second ? 975 : 1200); // 바깥쪽으로 돌아 나갔다가 집 쪽으로 몸을 돌린다
        const ms = second ? 1700 : 2100, an = pack.animate(frames, { duration: ms, easing: "linear", fill: "forwards" });
        for (let i = 0; i < 6; i++) setTimeout(function () { if (tok === scene) sfx("step", 0.4); }, i * (second ? 270 : 330));
        await an.finished.catch(function () {});
      }
      await rest(100, tok); if (!second) firstRoad = road; walk(road, second);
    }
    if (second) {
      signs[firstRoad === "fill" ? "sort" : "fill"].classList.add("w17-call"); line("other");
      const other = firstRoad === "fill" ? "sort" : "fill";
      ["똑같아", "달라져"].forEach(function (t) { button(t, "", function () { if (!going && tok === scene) go(other); }); }); // 짐작일 뿐, 맞았는지는 가 보면 안다
    } else { signs.fill.classList.add("w17-call"); signs.sort.classList.add("w17-call"); line("fork"); }
    fit();
  }

  /* 1부 나: 고른 길로 더해 집에 닿는다 */
  function walk(road, second) {
    const r = R(), a = r.play[0], b = r.play[1], N = a + b, tok = enter(0, "work"), B = makeBoard(a, b);
    setEq([S(a), "+", S(b)]); stage.appendChild(B.root); fit(); B.pose("point", "run");
    async function arrive() {
      B.settle(false); B.mats.bump(); await after(450, tok);
      setEq([S(a), "+", S(b), "=", [S(Math.floor(N / 10)), "w17-eg"], [S(N % 10), "w17-ey"]]); again(K.eq, "w17-big");
      line("arr" + N); sfx("fanfare", 0.6); burst(K.eq, 14); B.pose("cheer", "cheer");
      await rest(600, tok);
      if (second) button("두 길 견주기 →", "primary", meet); else button("다른 길로도 가 보기 →", "primary", fork);
    }
    if (road === "fill") {
      line("fill"); B.arm("fill");
      B.onFull = async function () {
        setEq([S(a), "+", [S(B.need), "moved"], "+", [S(b - B.need), "moved"]]); line("full"); B.pose("wow", "wow"); sfx("bark_roni", 0.5);
        await after(1500, tok); setEq([[S(a + B.need), "ten"], "+", [S(b - B.need), "moved"]]); again(K.eq, "w17-big"); sfx("note_marimba", 0.7); B.pose("cheer", "cheer");
        await rest(500, tok); button("집으로!", "primary", async function () { actions.textContent = ""; B.pose("point", "run"); await B.goHome(); if (tok === scene) arrive(); });
      };
    } else {
      const ta = a - a % 10, tb = b - b % 10;
      line("sort"); B.arm("sort");
      B.onSorted = async function () {
        setEq([[S(ta), "w17-cg"], "+", [S(tb), "w17-cg"], "+", [S(a % 10), "moved"], "+", [S(b % 10), "moved"]]); K.eq.classList.add("w17-long"); B.mats.bump(); sfx("note_marimba", 0.7);
        await rest(1300, tok); K.eq.classList.remove("w17-long"); setEq([[S(ta + tb), "w17-cg"], "+", [S(a % 10 + b % 10), "moved"]]); again(K.eq, "w17-big");
        line("pack"); B.pose("think", "sniff"); B.askPack();
      };
      B.onPack = function () { line("packed"); B.pose("wow", "wow"); sfx("bark_roni", 0.5); };
      B.onPacked = async function () { await heard(tok); arrive(); };
    }
  }

  // 두 깔개의 상자는 상자끼리, 낱개는 낱개끼리 하나씩 짝지어 불을 켠다. 짝이 없는 것은 따로 빛난다
  async function pair(A, C, tok) {
    for (const k of ["box", "loose"]) {
      const x = A[k], y = C[k];
      for (let i = 0; i < Math.max(x.length, y.length); i++) {
        const two = x[i] && y[i]; [x[i], y[i]].forEach(function (n) { if (n) again(n, two ? "w17-hop" : "w17-extra"); });
        sfx(two ? "note_marimba" : "poke", 0.5); await after(two ? 170 : 260, tok);
      }
    }
  }
  function makeCard(text) { const c = el("div", "w17-card"); if (text) c.appendChild(el("p", "w17-way", text)); return c; }
  function fillMats(m, boxes, loose) { for (let i = 0; i < boxes; i++) m.put(img(BOX, "w17-box", "과자 10개 상자")); for (let i = 0; i < loose; i++) m.put(img(HEART, "w17-ck", "낱개 과자")); }

  /* 1부 다: 두 길의 끝을 나란히. 하나씩 짝지어 보면 남는 것이 없다 */
  async function meet() {
    const r = R(), a = r.play[0], b = r.play[1], N = a + b, need = 10 - a % 10, tok = enter(0, "meet");
    setEq([S(a), "+", S(b)]);
    const root = el("div", "w17-meetbox"), top = el("div", "w17-top"), D = dogs("think", "sniff"), row = el("div", "w17-cards");
    top.appendChild(D[0]); top.appendChild(img(HOME, "w17-house", "강아지 집")); top.appendChild(D[1]);
    const M = [[S(a), S(need), S(b - need)], [S(a - a % 10), S(b - b % 10), S(a % 10), S(b % 10)]].map(function (t) {
      const c = makeCard(t.join(" + ")), m = makeMats(Math.floor(N / 10)), in2 = el("div", "w17-pairmats"); in2.appendChild(m.g); in2.appendChild(m.y); c.appendChild(in2); fillMats(m, Math.floor(N / 10), N % 10); m.card = c; row.appendChild(c); return m;
    });
    root.appendChild(top); root.appendChild(row); stage.appendChild(root); fit(); line("meet"); sfx("whoosh", 0.5);
    await after(900, tok); await pair(M[0], M[1], tok); await heard(tok); // 말하는 동안 짝을 짓는다
    await after(450, tok); // 반 박자 멈춤
    M.forEach(function (m) { m.card.classList.add("w17-win"); m.bump(); });
    setEq([S(a), "+", S(b), "=", [S(Math.floor(N / 10)), "w17-eg"], [S(N % 10), "w17-ey"]]); again(K.eq, "w17-big");
    line("same"); sfx("fanfare", 0.7); burst(top, 16); pose(D[0], DOUGH.cheer, "cheer"); pose(D[1], RON.cheer, "cheer");
    await rest(600, tok); button("눈으로 맞히기 →", "primary", look);
  }

  /* 2부: 만지지 않고 눈으로. 빈칸을 채우면 어떤 식이 될까. 떼어 준 것을 안 뺀 식, 안 닫힌 식이 함께 나온다 */
  function look() {
    const r = R(), a = r.look[0], b = r.look[1], need = 10 - a % 10, ans = (a + need) + " + " + (b - need), tok = enter(1, "work");
    setEq([S(a), "+", S(b)]); const B = makeBoard(a, b, { noHome: true }); stage.appendChild(B.root); B.pose("think", "sniff"); line("look");
    let shown = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (x) { x.disabled = on || x.dataset.wrong === "1"; }); }
    r.opts.forEach(function (t) {
      const btn = button(t, "w17-opt", async function () {
        if (busy || tok !== scene) return;
        if (t !== ans) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (shown) { line("reask"); again(B.dock, "w17-bump"); again(B.ones, "w17-bump"); return; }
          shown = true; busy = true; lock(true); line("hint"); B.pose("point", "run");
          await after(600, tok); await B.autoFill(); await heard(tok);
          line("reask"); B.pose("think", "sniff"); busy = false; lock(false); return;
        }
        busy = true; actions.textContent = "";
        if (!shown) { B.pose("point", "run"); await B.autoFill(); if (tok !== scene) return; }
        await after(400, tok);
        setEq([S(a), "+", S(b), "=", [S(a + need), "ten"], "+", [S(b - need), "moved"]]); K.eq.classList.add("w17-long"); again(K.eq, "w17-big");
        line("lookR"); B.pose("cheer", "cheer"); sfx("correct", 0.7); burst(K.eq, 10);
        await rest(700, tok); button("하나 더 →", "primary", duo);
      });
      btns.push(btn);
    });
    fit();
  }

  /* 3부: 견주기. 쪼개 놓은 두 쟁반의 간식 수가 같을까. 모아 보면 짝이 맞거나, 남거나, 모자란다 */
  function makeTray(parts, most) {
    const c = makeCard(""), row = el("div", "w17-parts"), clusters = [];
    parts.forEach(function (p, i) {
      if (i) row.appendChild(el("span", "w17-plus", "+"));
      const q = el("div", "w17-part"), body = el("div", "w17-pbody"), t = Math.floor(p[0] / 10), o = p[0] % 10;
      if (t) { const bs = el("div", "w17-pboxes" + (t > 1 ? " w17-c2" : "")); for (let k = 0; k < t; k++) bs.appendChild(img(BOX, "w17-box", "과자 10개 상자")); body.appendChild(bs); }
      if (o) { const cs = el("div", "w17-pones"); cs.style.setProperty("--cols", Math.min(3, o)); for (let k = 0; k < o; k++) cs.appendChild(img(p[1] ? HEART : BONE, "w17-ck", "낱개 과자")); body.appendChild(cs); }
      q.appendChild(body); q.appendChild(el("b", "w17-pnum", S(p[0]))); row.appendChild(q); clusters.push(q);
    });
    const m = makeMats(most), in2 = el("div", "w17-pairmats"); in2.appendChild(m.g); in2.appendChild(m.y); c.appendChild(row); c.appendChild(in2);
    return {
      root: c, mats: m, clusters: clusters, row: row,
      gather: async function () {
        const all = Array.prototype.slice.call(row.querySelectorAll(".w17-box")).concat(Array.prototype.slice.call(row.querySelectorAll(".w17-ck"))); let last = null;
        for (const n of all) { last = m.put(n, leave(n, true), 380); sfx("pop", 0.25); await wait(55); }
        await last; await wait(200);
        if (m.loose.length >= 10) { const h = openBox(); h.classList.add("w17-onmat"); m.yellow.appendChild(h); await wait(200); await m.pack(h, h.open, true); }
      }
    };
  }
  function duo() {
    const r = R(), tok = enter(2, "duo"), sums = r.duo.map(function (x) { return x.reduce(function (s, p) { return s + p[0]; }, 0); }), isSame = sums[0] === sums[1];
    const root = el("div", "w17-meetbox"), top = el("div", "w17-top"), D = dogs("think", "sniff"), row = el("div", "w17-cards"), most = Math.floor(Math.max(sums[0], sums[1]) / 10);
    const whole = el("p", "w17-way w17-whole", r.whole.join(" + ")); [D[0], whole, D[1]].forEach(function (n) { top.appendChild(n); }); const T = r.duo.map(function (x) { const t = makeTray(x, most); row.appendChild(t.root); return t; });
    root.appendChild(top); root.appendChild(row); stage.appendChild(root); line("duo");
    let shown = false, busy = false; const btns = [];
    async function show() { shown = true; line("hint"); pose(D[0], DOUGH.point, ""); pose(D[1], RON.run, "run"); await after(900, tok); await Promise.all([T[0].gather(), T[1].gather()]); await after(300, tok); await pair(T[0].mats, T[1].mats, tok); await heard(tok); }
    [["같아", true], ["달라", false]].forEach(function (c) {
      const btn = button(c[0], "", async function () {
        if (busy || tok !== scene) return;
        if (c[1] !== isSame) {
          busy = true; btns.forEach(function (x) { x.disabled = true; }); btn.dataset.wrong = "1";
          await show(); line("duo"); pose(D[0], DOUGH.think, ""); pose(D[1], RON.sniff, ""); busy = false; btns.forEach(function (x) { x.disabled = x.dataset.wrong === "1"; });
          return;
        }
        busy = true; actions.textContent = ""; if (!shown) await show();
        await after(450, tok);
        // 다르면 어느 조각 때문인지 짚어 준다
        if (isSame) T.forEach(function (t) { t.root.classList.add("w17-win"); });
        else {
          const t = T[r.bad]; t.root.classList.add("w17-odd");
          // 두 번 들어간 조각: 따로 뗀 2개와, 큰 조각 안에 그대로 남은 2개
          (r.mark || []).forEach(function (i) { t.clusters[i].classList.add("w17-mark"); Array.prototype.slice.call(t.clusters[i].querySelectorAll(".w17-pones .w17-gap"), 0, r.duo[r.bad][r.mark[0]][0]).forEach(function (g) { g.classList.add("w17-seen"); }); });
          if (r.lost) { const g = el("div", "w17-part w17-lost w17-mark"), bd = el("div", "w17-pbody"), cs = el("div", "w17-pones"); cs.style.setProperty("--cols", 3); for (let k = 0; k < r.lost[0]; k++) cs.appendChild(img(r.lost[1] ? HEART : BONE, "w17-ck", "빠뜨린 과자")); bd.appendChild(cs); g.appendChild(bd); g.appendChild(el("b", "w17-pnum", S(r.lost[0]))); t.row.appendChild(el("span", "w17-plus", "+")); t.row.appendChild(g); fit(); }
        }
        again(whole, "w17-bump"); line(r.end); sfx("correct", 0.7); burst(msg, 10); pose(D[0], DOUGH.cheer, "cheer"); pose(D[1], RON.cheer, "cheer");
        await rest(700, tok); button("다 했다 →", "primary", tell);
      });
      btns.push(btn);
    });
    fit();
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인). 다시 갈림길, 이번에는 표지판에 두 가지 식이 적혀 있다 */
  function tell() {
    const r = R(), a = r.play[0], b = r.play[1], N = a + b, need = 10 - a % 10, tok = enter(3, "fork");
    setEq([S(a), "+", S(b), "=", [S(Math.floor(N / 10)), "w17-eg"], [S(N % 10), "w17-ey"]]); line("tell");
    const root = el("div", "w17-forkbox w17-tellbox"), pack = el("div", "w17-walkers"), D = dogs("cheer", "cheer");
    [["fill", [a, need, b - need]], ["sort", [a - a % 10, b - b % 10, a % 10, b % 10]]].forEach(function (x) { const s = makeSign(x[0], "div"); s.face.appendChild(s.pic); s.face.appendChild(el("b", "w17-expr", x[1].join(" + "))); root.appendChild(s); });
    D.forEach(function (d) { pack.appendChild(d); }); root.appendChild(pack);
    root.appendChild(el("p", "why-note", "어른에게: “" + K.josa(need, "을", "를") + " 먼저 떼어 채워도, 상자끼리·낱개끼리 모아도 과자는 그대로니까 똑같이 " + N + "개”라고 말하면 성공이에요."));
    stage.appendChild(root); fit();
    button("다른 수로 한 번 더", "primary", function () { if (tok !== scene) return; round++; firstRoad = ""; fork(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home); fit();
  }

  intro();
})();
