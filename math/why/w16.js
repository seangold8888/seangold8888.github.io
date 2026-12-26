/* 16주: 두 자리 받아내림. 낱개가 모자라면 십 상자 하나의 리본을 풀어 낱개 10개로 바꾼 다음 덜어 낸다.
   상자를 풀어도 저울 숫자는 그대로(42 = 상자 3 + 낱개 12).
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 16, voice: "voice/w16/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w16-dough-sit.webp", point: "art/w16-dough-point.webp", think: "art/w16-dough-think.webp", cheer: "art/w16-dough-cheer.webp" };
  const RON = { sit: K.RON.sit, run: K.RON.run, cheer: K.RON.cheer, basket: "art/w16-ronnie-basket.webp", flip: "art/w16-ronnie-flip.webp", full: "art/w16-ronnie-full.webp" };
  const BOX = "art/w05-box.webp", OPEN = "art/w16-box-open.webp", CK = "art/cookie-bone.webp";
  eq.classList.add("w16-eq");
  // 한 판: [모두, 줄 개수]. 직접 해 볼 식, 눈으로 맞힐 식, 견줄 두 식(한쪽만 상자를 푼다. 푸는 쪽은 판마다 자리가 바뀐다)
  const ROUNDS = [
    { play: [42, 17], look: [52, 27], duo: [[52, 27], [52, 21]] },
    { play: [63, 28], look: [41, 15], duo: [[45, 13], [45, 18]] },
    { play: [52, 27], look: [34, 16], duo: [[36, 17], [36, 14]] }
  ];
  let round = 0, scene = 0, mode = "intro";
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function S(n) { return String(n); }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; K.clear(step); mode = m; stage.classList.add("w16-stage", "w16-" + m); fit(); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 내레이션 줄 길이(초). kit 의 speak 는 앞 줄을 바로 끊으므로, 화면이 스스로 잇는 줄은 앞 줄이 끝난 뒤에 말한다
  const LEN = { start: 4.18, short: 3.0, open: 2.48, aha: 3.71, same: 3.69, give: 3.02, done: 3.65, match: 3.59, look: 3.43, back: 3.76, differ: 3.56, redo: 3.94, left: 2.62, right: 3.36, which: 2.28, hint: 2.44, duoEnd: 2.88, tell: 3.12 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); if (name) talkEnd = Date.now() + (LEN[name] || 4) * 1000 + 250; }
  function heard(tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, Math.max(0, talkEnd - Date.now())); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }

  /* 무대 크기에 맞춰 한 칸 크기(--u)를 정한다. 좁으면 세로로 쌓고, 넓으면 옆으로 편다.
     크게 놓아 보고, 무대(kit 의 #whyStage)를 넘친 만큼 줄인다 */
  function fit() {
    const wide = K.scene.clientWidth >= 640;
    stage.classList.toggle("w16-wide", wide);
    if (mode === "intro" || !stage.firstChild) return;
    stage.style.setProperty("--u", "4px");
    const W = stage.clientWidth - 2, H = stage.clientHeight - 8;   // 단추가 생기면 무대가 몇 px 줄어든다
    if (mode === "duo") stage.classList.toggle("w16-dogrow", wide && H >= 400);
    let u = 34;
    for (let i = 0; i < 6; i++) {
      stage.style.setProperty("--u", u.toFixed(2) + "px");
      let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
      for (const c of stage.children) { const q = c.getBoundingClientRect(); if (!q.width) continue; l = Math.min(l, q.left); r = Math.max(r, q.right); t = Math.min(t, q.top); b = Math.max(b, q.bottom); }
      const cw = r - l, ch = b - t;
      if ((cw <= W && ch <= H) || u <= 7) break;
      u = Math.max(7, u * Math.min(1, W / cw, H / ch) * 0.99);
    }
  }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(msg); ro.observe(actions); }

  // 자리를 옮긴 조각이 옛 자리에서 새 자리로 날아온다
  function fly(n, from, ms) {
    if (calm || !n.animate || !from) return Promise.resolve();
    const to = n.getBoundingClientRect(), s = to.width ? from.width / to.width : 1;
    return n.animate([{ transformOrigin: "0 0", transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + s.toFixed(3) + ")" }, { transformOrigin: "0 0", transform: "none" }], { duration: ms, easing: "cubic-bezier(.3,.8,.4,1)" }).finished.catch(function () {});
  }
  function cookie() { return img(CK, "w16-ck", "낱개 과자"); }

  /* 장면 하나: 저울 위의 십 상자들과 낱개 + 로니 바구니(상자 자리 t칸, 낱개 자리 k칸) */
  function makeSet(total, take, opt) {
    opt = opt || {};
    const T = Math.floor(total / 10), o = total % 10, t = Math.floor(take / 10), k = take % 10, borrow = k > o;
    const root = el("div", "w16-set" + (opt.mini ? " w16-mini" : ""));
    let dough = null, ronnie = null;
    const basket = el("div", "w16-basket"), bslots = [], cups = [], cupGrid = el("div", "w16-cups");
    basket.setAttribute("aria-label", opt.mini ? "로니 바구니, 낱개 " + k + "칸" : "로니 바구니, " + take + "개 자리");
    basket.appendChild(el("span", "w16-btag", opt.mini ? "낱개 " + k + "개" : take + "개"));
    if (!opt.mini) for (let i = 0; i < t; i++) { const b = el("div", "w16-bslot"); bslots.push(b); basket.appendChild(b); }
    cupGrid.style.setProperty("--cols", opt.mini ? k : Math.min(4, k)); cupGrid.style.setProperty("--cols2", Math.min(4, k));
    for (let i = 0; i < k; i++) { const c = el("div", "w16-cup"); cups.push(c); cupGrid.appendChild(c); }
    basket.appendChild(cupGrid);
    if (opt.mini) {
      const head = el("div", "w16-head");
      const d = img(opt.dog === "ronnie" ? RON.basket : DOUGH.think, "why-dog w16-peek" + (opt.dog === "ronnie" ? " small" : ""), opt.dog === "ronnie" ? "로니" : "도우");
      if (opt.dog === "ronnie") ronnie = d; else dough = d;
      head.appendChild(d); head.appendChild(el("p", "why-set-label", total + " − " + take)); root.appendChild(head);
    } else {
      const top = el("div", "w16-top"), rcol = el("div", "w16-rcol");
      dough = img(DOUGH.sit, "why-dog w16-dough", "도우"); ronnie = img(RON.basket, "why-dog small w16-ron", "로니");
      rcol.appendChild(ronnie); rcol.appendChild(basket); top.appendChild(dough); top.appendChild(rcol); root.appendChild(top);
    }
    const scale = el("div", "w16-scale"), pan = el("div", "w16-pan");
    const zb = el("div", "w16-zone w16-boxes"), zl = el("div", "w16-zone w16-loose");
    const tagB = el("span", "w16-ztag"), tagL = el("span", "w16-ztag");
    zb.setAttribute("role", "button"); zl.setAttribute("role", "button"); zb.tabIndex = 0; zl.tabIndex = 0;
    const boxes = [], plate = [], origCells = [], pourCells = [];
    for (let i = 0; i < T; i++) { const w = el("div", "w16-bw"); w.appendChild(img(BOX, "w16-bx", "과자 10개 상자")); zb.appendChild(w); boxes.push({ w: w, st: "closed" }); }
    const orig = el("div", "w16-orig"), pour = el("div", "w16-pour"); if (o > 4) orig.style.setProperty("--ocols", 3);
    for (let i = 0; i < o; i++) { const c = el("div", "w16-cell"), ck = cookie(); c.appendChild(ck); orig.appendChild(c); origCells.push(c); plate.push(ck); }
    for (let i = 0; i < 10; i++) { const c = el("div", "w16-cell"); pour.appendChild(c); pourCells.push(c); }
    zb.appendChild(tagB); zl.appendChild(orig); zl.appendChild(pour); zl.appendChild(tagL);
    const read = el("div", "w16-read"), num = el("b", "", S(total)); read.appendChild(num); read.setAttribute("aria-label", "저울 숫자");
    pan.appendChild(zb); pan.appendChild(zl); scale.appendChild(pan); if (!opt.mini) scale.appendChild(read);
    root.appendChild(scale); if (opt.mini) root.appendChild(basket);

    let gb = 0, gl = 0, busy = false, live = false, opened = false, doneFired = false, hooks = {};
    const set = { root: root, basket: basket, read: read, borrow: borrow };
    function closed() { return boxes.filter(function (b) { return b.st === "closed"; }); }
    function update(bump) {
      const n = closed().length * 10 + plate.length;
      num.textContent = S(n); tagB.textContent = "상자 " + closed().length; tagL.textContent = "낱개 " + plate.length;
      zb.setAttribute("aria-label", "십 상자 " + closed().length + "개"); zl.setAttribute("aria-label", "낱개 " + plate.length + "개");
      if (bump) { again(read, "w16-bump"); again(tagB, "w16-bump"); again(tagL, "w16-bump"); }
    }
    update();
    set.value = function () { return closed().length * 10 + plate.length; };
    set.pulse = function () { again(read, "w16-bump"); };
    set.pose = function (d, r) {
      if (dough && d) { dough.src = DOUGH[d]; dough.classList.toggle("cheer", d === "cheer"); }
      if (ronnie && r) {
        const a = r === "want" ? "basket" : r; ronnie.src = RON[a];
        ronnie.classList.toggle("run", r === "run"); ronnie.classList.toggle("cheer", r === "cheer" || r === "full"); ronnie.classList.toggle("w16-want", r === "want" || r === "flip");
      }
    };
    set.short = function (on) { basket.classList.toggle("short", on); };
    function rattle() { again(zb, "w16-rattle"); sfx("m_wood", 0.7); }
    set.rattle = rattle;
    // 상자가 "나를 풀어 줘" 하고 달그락거린다
    set.call = function () { if (opened) return; rattle(); zb.classList.add("calling"); };
    function nope(z) { again(z, "w16-nope"); sfx("poke", 0.5); }
    set.nope = function (which) { nope(which === "box" ? zb : zl); };
    function checkDone() { if (!doneFired && gl >= k && gb >= t) { doneFired = true; basket.classList.remove("short"); again(basket, "full"); if (hooks.onDone) hooks.onDone(); } }

    // 다음에 줄 낱개: 처음부터 있던 낱개 먼저, 그다음은 쏟아진 열 개의 끝에서부터(남는 것이 앞줄부터 가지런하게)
    function nextLoose() { return plate.length ? (origCells.indexOf(plate[0].parentNode) >= 0 ? plate[0] : plate[plate.length - 1]) : null; }
    // 낱개 하나를 바구니의 다음 빈칸으로
    function giveLoose(quiet, from) {
      if (gl >= k || !plate.length) return Promise.resolve(false);
      const c = nextLoose(); plate.splice(plate.indexOf(c), 1); from = from || c.getBoundingClientRect();
      c.style.transform = ""; c.classList.remove("dragging"); c.parentNode.classList.add("out");
      cups[gl++].appendChild(c); update(); sfx("pop", quiet ? 0.35 : 0.8);
      return fly(c, from, 300).then(function () { again(c, "landed"); checkDone(); return true; });
    }
    // 닫힌 상자 하나를 통째로 바구니로
    function giveBox(quiet, from) {
      const b = closed().pop(); if (gb >= t || !b) return Promise.resolve(false);
      const c = b.w.firstChild; from = from || c.getBoundingClientRect();
      c.style.transform = ""; c.classList.remove("dragging"); b.st = "given"; b.w.classList.add("out");
      bslots[gb++].appendChild(c); update(); sfx("pop", quiet ? 0.4 : 0.8); sfx("m_wood", quiet ? 0.25 : 0.5);
      return fly(c, from, 360).then(function () { again(c, "landed"); checkDone(); return true; });
    }
    set.giveLoose = giveLoose; set.giveBox = giveBox;
    set.canLoose = function () { return gl < k; }; set.canBox = function () { return gb < t; };

    // 낱개에 1, 2, 3… 번호를 붙여 센다(바구니 낱개 칸과 견주려고)
    let counted = null;
    set.countLoose = function () {
      if (counted) return counted;
      let p = Promise.resolve();
      origCells.forEach(function (c, i) {
        p = p.then(function () { c.appendChild(el("span", "w16-num", S(i + 1))); again(c.firstChild, "landed"); sfx("note_marimba", 0.6); return wait(300); });
      });
      counted = p; return p;
    };
    // 깨닫는 순간: 반 박자 숨을 참았다가 리본이 풀리고, 낱개 10개가 와르르 쏟아진다. 저울 숫자는 그대로다
    function open(quiet) {
      const b = closed().pop(); if (opened || !b) return Promise.resolve();
      opened = true; busy = true; zb.classList.remove("calling", "w16-rattle"); b.w.classList.add("hold");
      return wait(500).then(function () {
        const im = b.w.firstChild, from = im.getBoundingClientRect();
        b.st = "open"; im.src = OPEN; im.alt = "리본을 푼 빈 상자"; b.w.classList.remove("hold"); b.w.classList.add("opened");
        origCells.forEach(function (c) { const n = c.querySelector(".w16-num"); if (n) n.remove(); });
        sfx("unlock", quiet ? 0.4 : 0.8);
        if (!quiet) { sfx("sparkle", 0.6); burst(b.w, 12, [CK]); }
        if (hooks.onOpen) hooks.onOpen();
        pourCells.forEach(function (cell, i) {
          const c = cookie(); cell.appendChild(c); plate.push(c);
          if (!calm && c.animate) {
            const to = c.getBoundingClientRect();
            c.animate([{ transform: "translate(" + (from.left + from.width / 2 - to.left - to.width / 2) + "px," + (from.top + from.height / 3 - to.top) + "px) scale(.3) rotate(-90deg)", opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: "translateY(-18%) scale(1.15)", offset: 0.75 }, { transform: "none", opacity: 1 }], { duration: 440, delay: i * 85, easing: "ease-out", fill: "backwards" });
            if (!quiet) setTimeout(function () { sfx("pop2", 0.22); }, i * 85);
          }
        });
        zl.classList.add("poured");
        return wait(10 * 85 + 480);
      }).then(function () { b.w.classList.add("spent"); busy = false; update(true); });
    }
    set.open = open;
    // 남은 것을 센다: 상자는 10, 20…, 낱개는 이어서 하나씩
    let counting = null;
    set.countLeft = function () {
      if (counting) return counting;
      counting = (async function () {
        let n = 0;
        for (const b of closed()) { n += 10; b.w.appendChild(el("span", "w16-chip", S(n))); again(b.w, "w16-hop"); sfx("note_marimba", 0.6); await wait(430); }
        const run = el("span", "w16-chip w16-run", S(n)); zl.appendChild(run);
        for (const c of plate) { n++; run.textContent = S(n); again(c, "landed"); sfx("tick", 0.7); await wait(250); }
        again(run, "w16-bump");
      })();
      return counting;
    };

    // 끌어다 놓거나 톡 누른다. 누르는 곳은 상자 더미·낱개 더미 전체(작은 화면에서도 44px 이상)
    function arm(zone, pick, act) {
      let start = null, c = null;
      zone.addEventListener("pointerdown", function (e) {
        if (!live || busy || start) return;
        c = pick(); start = { x: e.clientX, y: e.clientY, far: false };
        try { zone.setPointerCapture(e.pointerId); } catch (x) {}
      });
      zone.addEventListener("pointermove", function (e) {
        if (!start || !c) return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.abs(dx) + Math.abs(dy) > 8 && !start.far) { start.far = true; c.classList.add("dragging"); }
        if (start.far) c.style.transform = "translate(" + dx + "px," + dy + "px)";
      });
      function end(e) {
        if (!start) return; const s = start, it = c; start = null; c = null;
        const f = basket.getBoundingClientRect(), pad = 40;
        const over = e.clientX > f.left - pad && e.clientX < f.right + pad && e.clientY > f.top - pad && e.clientY < f.bottom + pad;
        const from = it && s.far ? it.getBoundingClientRect() : null;
        if (it) { it.classList.remove("dragging"); it.style.transform = ""; }
        if (e.type === "pointercancel" || (s.far && !over) || busy) return;
        act(from);
      }
      zone.addEventListener("pointerup", end); zone.addEventListener("pointercancel", end);
      zone.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && live && !busy) { e.preventDefault(); act(null); } });
    }
    arm(zl, nextLoose, function (from) { if (hooks.onLoose) hooks.onLoose(from); });
    arm(zb, function () { const b = closed().pop(); return b ? b.w.firstChild : null; }, function (from) { if (hooks.onBox) hooks.onBox(from); });
    set.interactive = function (h) { hooks = h || {}; live = true; root.classList.add("live"); };

    // 화면이 스스로 해 보인다: 낱개를 세고, 모자라면 상자를 풀고, 바구니를 채운다
    set.demo = async function (h) {
      h = h || {};
      await set.countLoose(); set.short(true); await wait(350);
      if (borrow) {
        if (h.onShort) await h.onShort();
        rattle(); await wait(450); await open(true);
        if (h.onOpen) await h.onOpen();
        await wait(300);
      } else { again(basket, "full"); await wait(300); }
      if (h.noGive) { if (!borrow) set.short(false); return; }
      for (let i = 0; i < k; i++) { await giveLoose(true); await wait(130); }
      for (let i = 0; i < t; i++) { await giveBox(true); await wait(200); }
    };

    // 되돌려 보기: "n개가 남았다"면 준 것(take)과 다시 합쳐 저울에 올렸을 때 처음 숫자가 나와야 한다
    set.check = async function (n) {
      const card = el("div", "w16-check"), row = el("div", "w16-crow"), foot = el("div", "w16-cfoot");
      function pile(v, label) {
        const p = el("div", "w16-pile"), items = el("div", "w16-pitems");
        for (let i = 0; i < Math.floor(v / 10); i++) items.appendChild(img(BOX, "w16-pbx", "상자"));
        const cs = el("div", "w16-pcs"); for (let i = 0; i < v % 10; i++) cs.appendChild(img(CK, "w16-pck", "낱개")); items.appendChild(cs);
        p.appendChild(items); p.appendChild(el("span", "w16-plabel", label + " " + v)); return p;
      }
      const A = pile(n, "남은 것"), B = pile(take, "준 것"), cread = el("div", "w16-read"), cnum = el("b", "", S(n));
      row.appendChild(A); row.appendChild(el("span", "w16-plus", "+")); row.appendChild(B);
      cread.appendChild(cnum); foot.appendChild(cread); foot.appendChild(el("span", "w16-first", "처음 " + total));
      card.appendChild(row); card.appendChild(foot); scale.appendChild(card);
      B.classList.add("wait"); await wait(900);
      B.classList.remove("wait"); let v = n;
      for (let i = 0; i < t; i++) { v += 10; cnum.textContent = S(v); again(cread, "w16-bump"); sfx("note_marimba", 0.6); await wait(400); }
      for (let i = 0; i < k; i++) { v++; cnum.textContent = S(v); sfx("tick", 0.6); await wait(170); }
      await wait(350); card.classList.add("off"); again(cread, "w16-wobble"); sfx("m_hollow", 0.6);
      return card;
    };
    return set;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const r = R(); enter(-1, "intro"); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", r.play[0] + " − " + r.play[1])); box.appendChild(title);
    const dogs = el("div", "dogs w16-idogs");
    dogs.appendChild(img(DOUGH.think, "why-dog", "도우")); dogs.appendChild(img(BOX, "w16-ibox", "리본 묶인 십 상자")); dogs.appendChild(img(RON.basket, "why-dog small", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_roni", 0.6); play(); });
  }

  /* 1부: 직접 풀고 덜어 주기 */
  function play() {
    const r = R(), total = r.play[0], take = r.play[1], o = total % 10, left = total - take;
    const tok = enter(0, "set"); setEq([S(total), "−", S(take)]); say("낱개부터 콕 눌러 봐!", "start");
    const s = makeSet(total, take); stage.appendChild(s.root); fit(); s.pose("point", "basket");
    let phase = "ask", knocked = false;
    s.interactive({
      onLoose: function (from) {
        if (phase === "ask") {
          // 낱개를 세어 보니 바구니 낱개 칸보다 적다 → 로니가 빈 바구니를 뒤집어 보인다
          phase = "counting";
          s.short(true); s.countLoose().then(function () { return rest(350, tok); }).then(function () {
            phase = "short"; setEq([S(Math.floor(total / 10)), [S(o), "moved"], "−", S(Math.floor(take / 10)), [S(take % 10), "moved"]]);
            say("어? 낱개가 모자라!", "short"); s.pose("think", "flip"); s.short(true); sfx("m_hollow", 0.5);
            return rest(500, tok);
          }).then(function () { if (phase === "short") { say("상자 리본을 톡! 풀어 봐", "open"); s.pose("point", "want"); s.call(); } });
        } else if (phase === "give") { if (s.canLoose()) s.giveLoose(false, from); else s.nope("loose"); }
        else if (phase === "short") s.nope("loose");
      },
      onBox: function (from) {
        if (phase === "ask") { s.rattle(); if (!knocked) { knocked = true; say("낱개부터 콕 눌러 봐!", "start"); } }
        else if (phase === "short") { phase = "opening"; s.open(false).then(function () { return rest(350, tok); }).then(function () {
          // 풀기 전과 뒤, 저울 숫자는 그대로
          setEq([S(total), "=", [S(total - o - 10), "ten"], "+", [S(o + 10), "moved"]]); say("저울 숫자는 그대로야!", "same"); s.pulse(); s.pose("cheer", "basket"); sfx("sparkle", 0.5); burst(s.read, 8);
          return rest(900, tok);
        }).then(function () { phase = "give"; setEq([S(total), "−", S(take)]); say("이제 바구니를 채워 줘!", "give"); s.pose("point", "want"); s.short(true); }); }
        else if (phase === "give") { if (s.canBox()) s.giveBox(false, from); else s.nope("box"); }
      },
      onOpen: function () { say("와르르! 낱개 열 개!", "aha"); s.short(false); s.pose("cheer", "run"); sfx("bark_dough", 0.5); },
      onDone: function () {
        phase = "done"; say("다 줬다! 같이 세어 보자", "done"); s.pose("cheer", "full"); sfx("bark_roni", 0.6); sfx("correct", 0.5); burst(s.basket, 8);
        rest(600, tok).then(function () {
          button("세어 보기", "primary", function () {
            actions.textContent = ""; s.pose("point", "full");
            s.countLeft().then(function () { return after(450, tok); }).then(function () {
              setEq([S(total), "−", S(take), "=", [S(left), "big"]]); say("저울 숫자랑 똑같아!", "match");
              s.pulse(); s.pose("cheer", "cheer"); sfx("fanfare", 0.6); burst(eq, 16);
              return rest(900, tok);
            }).then(function () { button("눈으로 맞히기 →", "primary", look); });
          });
        });
      }
    });
  }

  /* 2부: 만지지 않고 눈으로 맞히기. 보기에는 '큰 수에서 작은 수 빼기'(7−2)로 틀린 답이 있다 */
  function look() {
    const r = R(), total = r.look[0], take = r.look[1], left = total - take;
    const rev = (Math.floor(total / 10) - Math.floor(take / 10)) * 10 + (take % 10 - total % 10), third = left + 10 === rev ? left - 10 : left + 10;
    const tok = enter(1, "set"); setEq([S(total), "−", S(take)]); say("눈으로만! 몇 개 남을까?", "look");
    const s = makeSet(total, take); stage.appendChild(s.root); fit(); s.pose("think", "basket");
    let shown = false, showing = false; const btns = [], wrong = [];
    [left, rev, third].sort(function (x, y) { return x - y; }).forEach(function (n) {
      const btn = button(S(n), "", function () {
        if (showing) return;
        if (n !== left) {
          btn.disabled = true; wrong.push(btn);
          if (shown) { say("이제 몇 개가 남았지?", "left"); s.pulse(); return; }
          shown = true; showing = true; btns.forEach(function (x) { x.disabled = true; });
          // 틀린 답을 그대로 믿고 되돌려 본다: 남은 것 + 준 것 = 처음 숫자여야 하는데…
          say("다시 합쳐서 확인해 보자", "back"); s.pose("think", "basket"); let card = null;
          s.check(n).then(function (c) { card = c; return heard(tok); }).then(function () {
            say("어? 처음 숫자랑 달라!", "differ"); s.pose("think", "flip"); return rest(700, tok);
          }).then(function () {
            card.remove(); say("모자라면 상자를 풀어!", "redo"); s.pose("point", "want");
            return s.demo();
          }).then(function () { return rest(400, tok); }).then(function () {
            showing = false; say("이제 몇 개가 남았지?", "left"); s.pose("think", "full"); s.pulse();
            btns.forEach(function (x) { if (wrong.indexOf(x) < 0) x.disabled = false; });
          });
          return;
        }
        showing = true; actions.textContent = "";
        say("맞아! 상자를 풀어서 덜었어", "right"); s.pose("cheer", shown ? "full" : "cheer"); sfx("correct", 0.7); burst(msg, 10);
        (shown ? Promise.resolve() : after(900, tok).then(function () { s.pose("point", "want"); return s.demo(); })).then(function () {
          setEq([S(total), "−", S(take), "=", [S(left), "ten"]]); s.pulse(); s.pose("cheer", "full"); if (!shown) sfx("sparkle", 0.6); burst(eq, 10);
          return rest(1200, tok);
        }).then(function () { button("하나 더 →", "primary", duo); });
      });
      btns.push(btn);
    });
  }

  /* 3부: 두 식 견주기. 어느 쪽이 상자를 풀어야 할까(낱개가 모자란 쪽) */
  function duo() {
    const pair = R().duo, tok = enter(2, "duo"); say("어느 쪽이 상자를 풀까?", "which");
    const sets = pair.map(function (p, i) { const s = makeSet(p[0], p[1], { mini: true, dog: i ? "ronnie" : "dough" }); stage.appendChild(s.root); return s; });
    const dogs = el("div", "w16-duodogs"); dogs.appendChild(img(DOUGH.think, "why-dog", "도우")); dogs.appendChild(img(RON.basket, "why-dog small", "로니")); stage.appendChild(dogs); fit();
    const right = sets[0].borrow ? 0 : 1; let busy = false;
    pair.forEach(function (p, i) {
      const btn = button(p[0] + " − " + p[1], "", function () {
        if (busy) return;
        if (i !== right) {
          // 틀리면 두 쪽의 낱개를 세어 바구니 칸과 견줘 보인 뒤, 같은 물음을 다시 묻는다
          busy = true; btn.disabled = true; say("낱개가 모자란 쪽을 찾아봐", "hint");
          Promise.all(sets.map(function (s) { return s.countLoose().then(function () { s.short(true); }); })).then(function () { return rest(500, tok); })
            .then(function () { busy = false; say("어느 쪽이 상자를 풀까?", "which"); });
          return;
        }
        busy = true; actions.textContent = ""; say("맞아! 같이 해 보자"); sfx("correct", 0.7); burst(msg, 10);
        heard(tok).then(function () { return Promise.all(sets.map(function (s) { return s.demo({ noGive: true }); })); }).then(function () { return after(400, tok); }).then(function () {
          say("낱개가 모자란 쪽만 풀었어!", "duoEnd"); sets[right].root.classList.add("w16-pick"); sets[0].pose("cheer"); sets[1].pose(null, "cheer");
          dogs.firstChild.src = DOUGH.cheer; dogs.firstChild.classList.add("cheer"); dogs.lastChild.src = RON.cheer; dogs.lastChild.classList.add("cheer"); sfx("sparkle", 0.5);
          return rest(700, tok);
        }).then(function () { button("다 했다 →", "primary", tell); });
      });
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R(), total = r.play[0], take = r.play[1], o = total % 10, k = take % 10, left = total - take;
    enter(3, "intro"); setEq([S(total), "−", S(take), "=", [S(left), "ten"]]); say("왜 그럴까? 말해 줘!", "tell");
    const box = el("div", "why-intro"), dogs = el("div", "dogs w16-idogs");
    dogs.appendChild(img(DOUGH.point, "why-dog", "도우")); dogs.appendChild(img(OPEN, "w16-ibox", "리본을 푼 상자")); dogs.appendChild(img(RON.full, "why-dog small", "로니")); box.appendChild(dogs);
    box.appendChild(el("p", "why-note", "어른에게: “낱개가 " + o + "개뿐이라 상자 하나를 풀어서 낱개 " + (o + 10) + "개로 만들고, " + k + "개를 덜어 냈어”라고 말하면 성공이에요."));
    stage.appendChild(box);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
