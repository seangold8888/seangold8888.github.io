/* 21주: 1cm와 자. 뼈다귀(4cm)로 재고 하트(2cm)로 재면 수가 다르지만, 같은 자로 재면 같다.
   자는 0부터: 1에 맞추면 앞의 안 잰 한 칸이 톡 떨어진다. 자의 한 칸 = 1cm 과자 하나.
   모든 길이는 한 칸(--u = 화면 속 1cm)의 배수로 그린다. 순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 21, voice: "voice/w21/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w16-dough-sit.webp", point: "art/w16-dough-point.webp", think: "art/w16-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w10-dough-wow.webp", bone: "art/w21-dough-bone.webp" };
  const RON = { sit: K.RON.sit, run: K.RON.run, cheer: K.RON.cheer, wow: "art/w12-ronnie-oops.webp", heart: "art/w21-ronnie-heart.webp" };
  const BONE = "art/w21-bone.webp", HEART = "art/w21-heart.webp", CM = "art/w21-cm.webp";
  const BIT = [BONE, HEART];
  // 물건: 그림과 화면에서의 키(칸)
  const T = {
    door: { name: "문", src: "art/w21-door.webp", h: 5.3 }, window: { name: "창문", src: "art/w21-window.webp", h: 4.5 }, plate: { name: "문패", src: "art/w21-plate.webp", h: 3 },
    tray: { name: "쟁반", src: "art/w05-board.webp", h: 3.72 }, bowl: { name: "그릇", src: "art/w04-bowl.webp", h: 4.8 }, lid: { name: "뚜껑", src: "art/w04-lid.webp", h: 3.65 }
  };
  const ROPE = [{ name: "빨간 끈", src: "art/w21-rope-red.webp" }, { name: "파란 끈", src: "art/w21-rope-blue.webp" }];
  // 한 판: 잴 물건과 길이(cm), 처음 자가 놓인 자리(-1 = 물건 앞이 눈금 1, 1 = 자가 한 칸 늦게 시작), 눈으로 맞힐 물건 [눈금 처음, 끝]과 보기, 견줄 두 끈
  const ROUNDS = [
    { play: "door", n: 12, off: -1, look: "tray", at: [1, 8], opts: [7, 8, 9], duo: [[0, 7], [1, 8]] },
    { play: "window", n: 8, off: 1, look: "bowl", at: [2, 7], opts: [4, 5, 7], duo: [[0, 7], [1, 7]] },
    { play: "plate", n: 6, off: -1, look: "lid", at: [0, 9], opts: [8, 9, 10], duo: [[2, 7], [0, 6]] }
  ];
  let round = 0, scene = 0, box = null, view = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function U(x) { return "calc(var(--u)*" + x + ")"; }
  function put(n, x, y, w, h) { n.style.left = U(x); n.style.top = U(y); if (w != null) n.style.width = U(w); if (h != null) n.style.height = U(h); return n; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; view = null; K.clear(step); stage.classList.add("w21-stage", "w21-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 내레이션 줄 길이(초). 화면이 스스로 잇는 줄은 앞 줄이 끝난 뒤에 말한다
  const LEN = { bone: 1.88, heart: 2.48, half: 2.44, differ: 2.48, ruler: 3.28, gap: 3.12, zero: 4.24, cookie: 2.92, aha12: 3.79, aha8: 3.78, aha6: 3.68, look: 2.62, hint: 2.68, right: 3.22, right0: 3.74, which: 1.74, duohint: 3.52, same: 4.1, diff: 3.66, tell: 3.22 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); if (name) talkEnd = Date.now() + (LEN[name] || 4) * 1000 + 200; }
  function heard(tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, Math.max(0, talkEnd - Date.now())); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }

  /* 크기: 한 칸(--u)과 강아지 키(--d)를 무대에 맞춘다. 강아지를 양옆에 세울 때와 위에 세울 때 가운데 물건이 더 커지는 쪽을 쓴다 */
  function fit() {
    if (!view) return;
    const W = stage.clientWidth, H = stage.clientHeight - 6; let u, d;
    if (view.home) return fitHome(W, H);
    const big = K.scene.clientWidth >= 620, wide = big && Math.min(H / view.h, (W - 20) / (view.w + 10.5)) >= Math.min((W + 16) / view.w, H / (view.h + 5.4));
    stage.classList.toggle("w21-wide", wide); stage.classList.toggle("w21-tall", big && !wide);
    if (wide) { u = Math.min(H / view.h, (W - 20) / (view.w + 10.5), 58); d = Math.min(H * .8, (H - 64) / 1.09, (W - 20 - view.w * u) / 1.32, 400); }
    else { u = Math.min((W + 16) / view.w, H / (view.h + 5.4), big ? 58 : 40); d = Math.min((H - view.h * u - 8) / 1.08, W * (view.big ? .66 : .52), 460); }
    stage.style.setProperty("--u", u.toFixed(2) + "px"); stage.style.setProperty("--d", d.toFixed(1) + "px");
  }
  // 시작·말하기: 세로로 긴 화면에서는 개집을 위에, 강아지 둘을 그 앞 아래에 크게 세워 화면을 채운다
  function fitHome(W, H) {
    const b = view.home, box = b.parentNode, tall = W < H * 1.1; b.classList.toggle("tall", tall); if (!tall) return;
    let rest = H - 6; Array.prototype.forEach.call(box.children, function (n) { if (n !== b) rest -= n.offsetHeight + 10; });
    const d = Math.min(rest * .54, W * .6, 440);
    b.style.setProperty("--d", d.toFixed(1) + "px"); b.style.setProperty("--h", Math.min(rest - d * .9, W * .86).toFixed(1) + "px");
  }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(msg); ro.observe(actions); ro.observe(stage); }

  /* 무대: 도우 · 재는 판(w×h 칸) · 로니. ox = 판의 왼쪽 끝에서 물건 왼쪽 끝까지 */
  function build(w, h, ox) {
    const D = el("div", "w21-side w21-left"), Rn = el("div", "w21-side w21-right"), bd = el("div", "w21-board");
    const dough = img(DOUGH.sit, "why-dog w21-dough", "도우"), ron = img(RON.sit, "why-dog w21-ron", "로니"), db = el("p", "w21-bub"), rb = el("p", "w21-bub red");
    D.appendChild(db); D.appendChild(dough); Rn.appendChild(rb); Rn.appendChild(ron);
    bd.style.width = U(w); bd.style.height = U(h); const in_ = el("div", "w21-in"); in_.style.left = U(ox); bd.appendChild(in_);
    stage.appendChild(D); stage.appendChild(bd); stage.appendChild(Rn);
    const v = { w: w, h: h, board: bd, root: in_, dough: dough, ron: ron, db: db, rb: rb };
    v.pose = function (d, r) {
      if (d) { dough.src = DOUGH[d]; dough.classList.toggle("cheer", d === "cheer"); }
      if (r) { ron.src = RON[r]; ron.classList.toggle("cheer", r === "cheer"); ron.classList.toggle("run", r === "run"); }
    };
    view = v; fit(); return v;
  }

  /* 자: 0부터 last 까지. 한 칸이 한 조각이라 안 잰 앞 칸이 톡 떨어질 수 있다. 양 끝에 0.5칸 나무가 더 있다 */
  const CAP = 0.5, RH = 1.95;
  function makeRuler(last) {
    const r = el("div", "w21-ruler"), segs = []; r.setAttribute("aria-label", "0부터 " + last + "까지 있는 자");
    r.style.setProperty("--len", last + CAP * 2);
    for (let i = 0; i < last; i++) {
      const l = i ? 0 : CAP, e = i === last - 1 ? CAP : 0, s = el("div", "w21-seg"), wood = el("i", "w21-wood");
      put(s, i - l, 0, 1 + l + e, RH); wood.style.backgroundPositionX = U(-(i ? i + CAP : 0)); s.appendChild(wood);
      [[l, i]].concat(e ? [[l + 1, last]] : []).forEach(function (m) {
        const k = el("b", "w21-tick" + (m[1] ? "" : " zero")); k.style.left = U(m[0]); s.appendChild(k);
        const g = el("span", "w21-dig" + (m[1] ? "" : " zero") + (m[1] > 9 ? " two" : ""), String(m[1])); g.style.left = U(m[0]); g.dataset.n = m[1]; s.appendChild(g);
      });
      const half = el("b", "w21-tick half"); half.style.left = U(l + .5); s.appendChild(half);
      segs.push(s); r.appendChild(s);
    }
    return { root: r, segs: segs, dig: function (n) { return r.querySelector('.w21-dig[data-n="' + n + '"]'); } };
  }
  // 앞 칸이 떨어진 뒤 맨 앞에 온 눈금과 숫자가 자 밖으로 삐져나오지 않게 나무를 조금(0.4칸) 남긴다. 0 앞에 나무가 더 있는 것과 같다
  function edge(ruler, k, on) { const w = ruler.segs[k].firstChild, x = on ? .4 : 0; w.style.left = U(-x); w.style.backgroundPositionX = U(x - k - CAP); }
  // 안 잰 앞 칸 k개가 톡 떨어진다
  function dropFront(ruler, k) {
    if (!k) return Promise.resolve();
    ruler.segs.slice(0, k).forEach(function (s, i) { s.style.animationDelay = (calm ? 0 : i * 90) + "ms"; s.classList.add("fall"); });
    edge(ruler, k, true); sfx("m_wood", 0.8); return wait(750);
  }
  // 1cm 과자가 한 칸에 하나씩 줄을 선다
  async function cookies(root, x, y, n, tok, vol) {
    const list = [];
    for (let i = 0; i < n; i++) {
      if (tok !== scene) return list;
      const c = el("div", "w21-cm"); c.appendChild(img(CM, "", "1cm 과자")); c.appendChild(el("span", "", String(i + 1))); put(c, x + i, y, 1, 1);
      root.appendChild(c); list.push(c); sfx("note_marimba", vol); await wait(170);
    }
    return list;
  }

  /* 손 자리: 끌거나 톡 누른다. pick() 은 끌려올 것, drop(끌었나, dx칸, 처음 자리) 이 놓았을 때 할 일 */
  function arm(zone, h) {
    let s = null; const born = Date.now();
    // 앞 화면의 단추를 두 번 톡톡 누를 때 둘째 누름이 새 화면에 떨어지지 않게 처음 0.45초는 받지 않는다
    function early() { return !calm && Date.now() - born < 450; }
    zone.addEventListener("pointerdown", function (e) {
      if (s || early()) return; const it = h.pick(); if (!it) { h.idle(); return; }
      s = { x: e.clientX, y: e.clientY, far: false, it: it }; try { zone.setPointerCapture(e.pointerId); } catch (x) {}
    });
    zone.addEventListener("pointermove", function (e) {
      if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (!s.far && Math.abs(dx) + Math.abs(dy) > 8) { s.far = true; s.it.classList.add("dragging"); }
      if (s.far) h.move(s.it, dx, dy);
    });
    function end(e) {
      if (!s) return; const q = s; s = null; q.it.classList.remove("dragging");
      h.drop(q.it, q.far, e.clientX - q.x, e.clientY - q.y, e.type === "pointercancel");
    }
    zone.addEventListener("pointerup", end); zone.addEventListener("pointercancel", end);
    zone.addEventListener("keydown", function (e) { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); if (early()) return; const it = h.pick(); if (it) h.drop(it, false, 0, 0, false); else h.idle(); });
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); msg.textContent = "";
    const b = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", "1cm와 자")); b.appendChild(title); const h = home("bone", "heart"); b.appendChild(h); stage.appendChild(b); view = { home: h }; fit();
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }
  function home(d, r) {
    const dogs = el("div", "dogs w21-home");
    dogs.appendChild(img(DOUGH[d], "why-dog", "도우")); dogs.appendChild(img("art/w21-house.webp", "w21-house", "장난감 개집")); dogs.appendChild(img(RON[r], "why-dog small", "로니")); return dogs;
  }

  /* 1부: 뼈다귀로, 하트로, 그리고 똑같은 자로 재 보기 */
  function play() {
    const r = R(), n = r.n, th = T[r.play], tok = enter(0, "set"), nb = n / 4, nh = n / 2, half = nb % 1 !== 0;
    setEq([th.name, ["? cm", "moved"]]);
    const yB = th.h + .12, yH = yB + 1.8, yR = yH + 1.85, H = yR + 1.05 + RH + .15, right = n + 2.55;
    const v = build(1.55 + right, H, 1.55), root = v.root;
    root.appendChild(put(img(th.src, "w21-thing", th.name), 0, 0, n, th.h));
    [0, n].forEach(function (x) { root.appendChild(put(el("i", "w21-guide"), x, th.h * .5, null, yR - th.h * .5)); });
    const zone = el("div", "w21-hand"); zone.setAttribute("role", "button"); zone.tabIndex = 0; put(zone, -1.55, yR - .1, 1.55 + right, H - yR + .1); root.appendChild(zone);
    const pile = el("div", "w21-pile"); zone.appendChild(pile);
    let phase = "", live = false, placed = 0, off = r.off, tries = 0, ruler = null;

    function idle() { again(zone, "w21-nope"); sfx("poke", 0.4); }
    // 뼈다귀·하트를 다음 자리에 이어 붙인다
    const KIND = { bone: { src: BONE, w: 4, h: 1.62, y: yB, n: Math.ceil(nb) }, heart: { src: HEART, w: 2, h: 1.78, y: yH, n: nh } };
    function supply(kind) {
      phase = kind; placed = 0; pile.textContent = ""; pile.className = "w21-pile " + kind; const k = KIND[kind];
      zone.setAttribute("aria-label", kind === "bone" ? "도우 뼈다귀. 누르거나 끌어서 대 보기" : "로니 하트. 누르거나 끌어서 대 보기");
      for (let i = 0; i < k.n; i++) { const c = img(k.src, "w21-unit loose", ""); c.style.width = U(k.w); c.style.height = U(k.h); pile.appendChild(c); }
      live = true;
    }
    function place(c, from) {
      const kind = phase, k = KIND[kind], i = placed++, slot = put(el("div", "w21-slot " + kind), i * k.w, k.y, k.w, k.h);
      c.classList.remove("loose"); c.style.transform = ""; slot.appendChild(c); root.appendChild(slot);
      const over = (i + 1) * k.w - n;
      if (over > 0) { slot.classList.add("over"); const g = img(k.src, "w21-ghost", ""); g.style.width = U(k.w); g.style.height = U(k.h); slot.insertBefore(g, c); }
      slot.appendChild(el("span", "w21-num", over > 0 ? "반" : String(i + 1))); if (over > 0) slot.lastChild.style.left = U((k.w - over) / 2);
      const to = slot.getBoundingClientRect(); sfx("pop", 0.8);
      const fly = c.animate && !calm ? c.animate([{ transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) rotate(-8deg)" }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.3,.8,.4,1)" }).finished.catch(function () {}) : Promise.resolve();
      fly.then(function () { again(c, "landed"); });
      if (over > 0) setTimeout(function () { slot.classList.add("cut"); }, calm ? 0 : 420);
      if (placed === k.n) { live = false; fly.then(function () { return after(250, tok); }).then(kind === "bone" ? boneDone : heartDone); }
    }
    function boneDone() {
      v.db.textContent = "뼈다귀 " + (half ? Math.floor(nb) + "개 반" : nb + "개"); again(v.db, "on"); sfx("bark_dough", 0.5); v.pose("bone", "sit");
      heard(tok).then(function () { if (half) { say("아하, 하나하고 반이구나", "half"); v.pose("wow", "sit"); return rest(400, tok); } return after(500, tok); })
        .then(function () { say("이번엔 로니의 하트로 재 보자!", "heart"); v.pose("sit", "heart"); supply("heart"); });
    }
    function heartDone() {
      v.rb.textContent = "하트 " + nh + "개"; again(v.rb, "on"); sfx("bark_roni", 0.5);
      rest(500, tok).then(function () { say("같은 걸 쟀는데 개수가 다르네!", "differ"); v.pose("think", "wow"); again(v.db, "bump"); again(v.rb, "bump"); return rest(500, tok); })
        .then(function () { say("이번엔 둘 다 똑같은 자로 재 보자!", "ruler"); v.pose("point", "run"); giveRuler(); });
    }
    function giveRuler() {
      phase = "ruler"; pile.textContent = ""; ruler = makeRuler(n + 1); ruler.root.classList.add("tilt", "come"); root.insertBefore(ruler.root, zone); put(ruler.root, off, yR); sfx("whoosh", 0.4);
      zone.setAttribute("aria-label", "자. 끌거나 눌러서 왼쪽 끝에 맞추기"); live = true;
    }
    function setOff(x) { off = x; ruler.root.style.left = U(x); }
    // 놓은 자리를 본다: 0 이 왼쪽 끝이면 재기, 아니면 어디를 안 쟀는지 보여 준 뒤 다시
    async function judge() {
      live = false; ruler.root.classList.remove("tilt", "come"); sfx("m_wood", 0.6); await after(260, tok); await heard(tok);
      if (off === 0) return measure();
      tries++;
      if (off < 0) {
        const d = ruler.dig(n + 1); d.classList.add("hot"); v.pose("think", "wow"); await after(500, tok);
        const gap = put(el("div", "w21-gap"), -1, yR, 1, RH); root.appendChild(gap);
        say("비어 있는 앞 칸은 톡 떼고 보자", "duohint"); await dropFront(ruler, 1); await rest(700, tok);
        gap.remove(); d.classList.remove("hot"); ruler.segs[0].classList.remove("fall"); edge(ruler, 1, false); ruler.segs[0].classList.add("back");
      } else {
        const gap = put(el("div", "w21-gap miss"), 0, th.h * .5, 1, yR + RH - th.h * .5); root.appendChild(gap); v.pose("wow", "wow"); sfx("poke", 0.6);
        say("이런! 앞쪽을 빼먹고 재 버렸네", "gap"); await rest(700, tok); gap.remove();
      }
      say("빨간 숫자 0을 왼쪽 끝에 딱 맞춰 봐!", "zero"); v.pose("point", "sit"); ruler.dig(0).classList.add("hot"); ruler.root.classList.add("ask"); live = true;
    }
    async function measure() {
      phase = "done"; v.pose("point", "run"); ruler.root.classList.remove("ask"); ruler.dig(0).classList.remove("hot"); sfx("unlock", 0.7); zone.classList.add("off");
      ruler.root.style.top = U(yR + 1.05); await after(350, tok);
      say("1cm 과자가 한 칸에 하나씩!", "cookie"); const cs = await cookies(root, 0, yR + .02, n, tok, 0.45);
      ruler.dig(n).classList.add("hot"); await rest(500, tok);
      // 깨닫는 순간: 뼈다귀 줄에도 하트 줄에도 똑같은 1cm 칸이 차르륵 겹친다
      for (let i = 1; i < n; i++) { root.appendChild(put(el("i", "w21-line"), i, yB, null, yR - yB)); if (i % 2) sfx("tick", 0.4); await wait(45); }
      [yB, yH].forEach(function (y, i) { root.appendChild(put(el("div", "w21-frame"), 0, y - .03, n, i ? 1.83 : 1.79)); });
      await after(420, tok);
      setEq([th.name, [n + "cm", "big"]]); say("둘 다 " + n + "cm야. 길이는 똑같아!", "aha" + n);
      v.db.textContent = n + "cm!"; v.rb.textContent = n + "cm!"; again(v.db, "bump"); again(v.rb, "bump");
      v.pose("cheer", "cheer"); sfx("fanfare", 0.6); sfx("sparkle", 0.5); burst(eq, 16, BIT); cs.forEach(function (c) { again(c, "hop"); });
      await rest(700, tok); button("눈으로 맞히기 →", "primary", look);
    }
    arm(zone, {
      idle: idle,
      pick: function () { return !live ? null : (phase === "ruler" ? ruler.root : pile.lastChild); },
      move: function (it, dx, dy) {
        if (phase !== "ruler") { it.style.transform = "translate(" + dx + "px," + dy + "px)"; return; }
        const u = parseFloat(getComputedStyle(stage).getPropertyValue("--u")); it.classList.remove("tilt", "come");
        it.style.left = U(Math.max(-1, Math.min(1, off + dx / u)).toFixed(3));
      },
      drop: function (it, far, dx, dy, cancel) {
        if (!live) return;
        if (phase !== "ruler") {
          const from = it.getBoundingClientRect(); it.style.transform = "";
          if (cancel || (far && dy > -12)) { if (!cancel) sfx("poke", 0.3); return; }
          place(it, from); return;
        }
        if (cancel) { setOff(off); return; }
        const u = parseFloat(getComputedStyle(stage).getPropertyValue("--u"));
        // 톡 누르면: 처음엔 지금 자리를 재 보고, 그다음부터는 0 쪽으로 한 칸 간다
        setOff(far ? Math.max(-1, Math.min(1, Math.round(off + dx / u))) : (tries ? off - Math.sign(off) : off)); judge();
      }
    });
    say("도우의 뼈다귀로 재 보자!", "bone"); v.pose("bone", "sit"); supply("bone");
  }

  /* 2부: 자가 0에서 시작하지 않는 물건을 눈으로 재기. 보기에는 끝 숫자만 읽은 답이 있다 */
  function look() {
    const r = R(), a = r.at[0], b = r.at[1], n = b - a, th = T[r.look], tok = enter(1, "set");
    setEq([th.name, ["? cm", "moved"]]); say("눈으로만 봐! 몇 cm일까?", "look");
    const last = 10, H = th.h + 1.05 + RH + .15, v = build(last + 1.2, H, .6), root = v.root; v.big = true; fit();
    const thing = put(img(th.src, "w21-thing", th.name), a, 1.05, n, th.h); root.appendChild(thing);
    [a, b].forEach(function (x) { root.appendChild(put(el("i", "w21-guide on"), x, 1.05 + th.h * .6, null, th.h * .4 + .5)); });
    const ruler = makeRuler(last); root.appendChild(put(ruler.root, 0, th.h + 1.05)); v.pose("think", "sit");
    let shown = false, busy = false; const btns = [];
    async function reveal() {
      shown = true; await dropFront(ruler, a);
      thing.style.top = "0"; await wait(300); await cookies(root, a, th.h + .02, n, tok, 0.5);
    }
    r.opts.forEach(function (x) {
      const btn = button(x + "cm", "", async function () {
        if (busy) return; busy = true;
        if (x !== n) {
          btn.disabled = true;
          if (shown) { again(root, "w21-nope"); sfx("poke", 0.4); say("눈으로만 봐! 몇 cm일까?", "look"); busy = false; return; }
          btns.forEach(function (q) { q.classList.add("dim"); }); say("과자를 한 칸에 하나씩 놓아 보자", "hint"); v.pose("point", "run");
          await rest(300, tok); await reveal(); await rest(500, tok);
          say("눈으로만 봐! 몇 cm일까?", "look"); v.pose("think", "sit"); btns.forEach(function (q) { q.classList.remove("dim"); }); busy = false; return;
        }
        actions.textContent = ""; sfx("correct", 0.7); burst(msg, 10, BIT); v.pose("cheer", "cheer");
        if (a) say("맞아! 끝 숫자 말고 칸을 세는 거야", "right"); else say("맞아! 0부터 재면 끝 숫자가 길이야", "right0");
        if (!shown) { await after(500, tok); await reveal(); }
        setEq([th.name, [n + "cm", "ten"]]); sfx("sparkle", 0.5); await rest(900, tok); button("하나 더 →", "primary", duo);
      });
      btns.push(btn);
    });
  }

  /* 3부: 두 끈 견주기. 끝 숫자가 아니라 잰 칸 수가 길이다 */
  function duo() {
    const r = R(), tok = enter(2, "set"), last = 9; say("어느 끈이 더 길까?", "which"); stage.classList.add("w21-duo");
    const LH = 1.45 + 1.05 + RH, GAP = .75, v = build(last + 1.7, LH * 2 + GAP + .7, .85), len = r.duo.map(function (p) { return p[1] - p[0]; });
    v.pose("think", "sit");
    const lanes = r.duo.map(function (p, i) {
      const card = put(el("div", "w21-card"), -.72, i * (LH + GAP), last + 1.44, LH + .45), g = el("div", "w21-lane"), ruler = makeRuler(last); v.root.appendChild(card);
      put(g, 0, .25 + i * (LH + GAP)); v.root.appendChild(g);
      const rope = put(img(ROPE[i].src, "w21-thing", ROPE[i].name), p[0], 1.05, p[1] - p[0], 1.35); g.appendChild(rope); g.appendChild(put(ruler.root, 0, 1.45 + 1.05));
      return { g: g, rope: rope, ruler: ruler, a: p[0], n: p[1] - p[0] };
    });
    const right = len[0] === len[1] ? 1 : (len[0] > len[1] ? 0 : 2); let shown = false, busy = false; const btns = [];
    async function reveal() {
      shown = true; await Promise.all(lanes.map(function (l) { return dropFront(l.ruler, l.a); }));
      lanes.forEach(function (l) { l.g.style.left = U(-l.a); }); if (lanes[0].a + lanes[1].a) sfx("whoosh", 0.4); await wait(500);
      lanes.forEach(function (l) { l.rope.style.top = U(0); }); await wait(300);
      await Promise.all(lanes.map(function (l, i) { return cookies(l.g, l.a, 1.42, l.n, tok, i ? 0 : 0.5); }));
      lanes.forEach(function (l) { l.g.appendChild(put(el("span", "w21-len", l.n + "cm"), l.a + l.n + .15, 1.42)); });
    }
    [ROPE[0].name, "똑같아", ROPE[1].name].forEach(function (name, i) {
      const btn = button(name, i === 0 ? "w21-red" : i === 2 ? "w21-blue" : "", async function () {
        if (busy) return; busy = true;
        if (i !== right) {
          btn.disabled = true;
          if (shown) { again(v.board, "w21-nope"); sfx("poke", 0.4); say("어느 끈이 더 길까?", "which"); busy = false; return; }
          btns.forEach(function (q) { q.classList.add("dim"); }); say("비어 있는 앞 칸은 톡 떼고 보자", "duohint"); v.pose("point", "run");
          await rest(200, tok); await reveal(); await rest(600, tok);
          say("어느 끈이 더 길까?", "which"); v.pose("think", "sit"); btns.forEach(function (q) { q.classList.remove("dim"); }); busy = false; return;
        }
        actions.textContent = ""; sfx("correct", 0.7);
        if (!shown) { v.pose("point", "run"); await heard(tok); await reveal(); await after(300, tok); }
        say(right === 1 ? "맞아! 칸 수가 같으니까 길이도 같아" : "맞아! 칸 수가 다르니까 길이도 달라", right === 1 ? "same" : "diff");
        v.pose("cheer", "cheer"); sfx("sparkle", 0.5); burst(msg, 12, BIT); await rest(700, tok); button("다 했다 →", "primary", tell);
      });
      btns.push(btn);
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R(); enter(3, "intro"); setEq([T[r.play].name, [r.n + "cm", "ten"]]); say("왜 똑같은 자로 재야 할까? 말해 줘!", "tell");
    const b = el("div", "why-intro"), hm = home("think", "sit"); b.appendChild(hm);
    b.appendChild(el("p", "why-note", "어른에게: “재는 물건이 다르면 개수가 달라져서, 모두 똑같은 자로 0부터 재야 해”라고 말하면 성공이에요. 화면 속 자라서 1cm가 진짜 1cm와 크기가 다를 수 있어요."));
    stage.appendChild(b); view = { home: hm }; fit();
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const h = el("a", "why-btn", "지도로"); h.href = "./"; h.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(h);
  }

  intro();
})();
