/* 22주: 분류하기. 같은 물건도 팻말(기준)을 바꾸면 다른 바구니로 갈아탄다.
   두 기준을 섞으면 둘 다 맞는 것·갈 곳 없는 것이 생기고, '예쁜 것'은 저마다 달라서 나눠지지 않는다.
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 22, voice: "voice/w22/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const DOUGH = { sit: K.DOG.sit, point: K.DOG.point, think: K.DOG.think, cheer: K.DOG.cheer, both: "art/w22-dough-both.webp" };
  const RON = { sit: K.RON.sit, run: K.RON.run, cheer: K.RON.cheer, sign: "art/w22-ronnie-sign.webp", oops: "art/w12-ronnie-oops.webp" };
  // 물건은 [모양][색] 으로 부른다. 색마다 무늬도 다르다(점 / 줄)
  const KINDS = {
    cookie: { sw: 1, s: ["뼈다귀", "하트"], c: ["하늘색", "살구색"], art: [["art/w22-bone-sky.webp", "art/w22-bone-apricot.webp"], ["art/w22-heart-sky.webp", "art/w22-heart-apricot.webp"]] },
    wear: { sw: 0, s: ["모자", "양말"], c: ["노란색", "파란색"], art: [["art/w22-hat-yellow.webp", "art/w22-hat-blue.webp"], ["art/w22-sock-yellow.webp", "art/w22-sock-blue.webp"]] }
  };
  // 한 판. n = [[모양0색0, 모양0색1], [모양1색0, 모양1색1]] 개수. mix = 섞인 팻말 둘(s=모양, c=색)
  // look.ok = 딱 나눠지는 팻말. duo.kind: basket = 두 바구니의 내용 견주기(다르다), total = 전체 개수 견주기(같다)
  const ROUNDS = [
    { kind: "cookie", n: [[3, 1], [2, 2]], mix: ["s1", "c0"], look: { n: [[1, 2], [2, 2]], ok: "c", mix: ["s0", "c1"], order: [1, 0, 2] }, duo: { kind: "basket", n: [[3, 1], [2, 2]], pair: ["s1", "c0"] } },
    { kind: "wear", n: [[3, 1], [2, 1]], mix: ["s1", "c0"], look: { n: [[2, 2], [1, 3]], ok: "s", mix: ["s0", "c0"], order: [2, 1, 0] }, duo: { kind: "total", n: [[3, 1], [2, 1]] } },
    { kind: "cookie", n: [[4, 1], [2, 2]], mix: ["s0", "c1"], look: { n: [[2, 3], [1, 2]], ok: "c", mix: ["s1", "c1"], order: [0, 2, 1] }, duo: { kind: "basket", n: [[4, 1], [1, 3]], pair: ["s0", "c0"] } },
    { kind: "wear", n: [[2, 2], [1, 3]], mix: ["s0", "c1"], look: { n: [[3, 2], [2, 1]], ok: "s", mix: ["s1", "c0"], order: [1, 2, 0] }, duo: { kind: "total", n: [[2, 2], [1, 3]] } }
  ];
  const PAIR = { s: ["s0", "s1"], c: ["c0", "c1"], pretty: ["p1", "p0"], none: ["?", "?"] };
  Object.keys(KINDS).forEach(function (k) { KINDS[k].art.forEach(function (a) { a.forEach(function (s) { new Image().src = s; }); }); });
  [DOUGH, RON].forEach(function (d) { Object.keys(d).forEach(function (k) { new Image().src = d[k]; }); });
  let round = 0, scene = 0, mode = "intro", board = null, prettySeen = false;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function S(n) { return String(n); }
  function sum(n) { return n[0][0] + n[0][1] + n[1][0] + n[1][1]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function enter(step, m) { scene++; board = null; K.clear(step); mode = m; stage.classList.add("w22-stage", "w22-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 내레이션 줄 길이(초). 화면이 스스로 잇는 줄은 앞 줄이 끝난 뒤에 말한다
  const LEN = { shape: 2.5, flip: 3.78, aha: 3.68, mix: 3.78, where: 3.22, both: 3.2, none: 2.6, fix: 3.56, one: 3.64, look: 2.66, right: 3.54, dough: 2.38, ron: 3.44, differ: 3.7, which: 2.86, diff: 2.72, count: 3.48, same: 3.36, hint: 2.36, tell: 3.98 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); if (name) talkEnd = Date.now() + (LEN[name] || 4) * 1000 + 250; }
  function heard(tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, Math.max(0, talkEnd - Date.now())); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  function total(n) { setEq(["모두 ", [S(n), "ten"], "개"]); }

  /* 크기는 모두 한 칸(--u)의 배수. 한 번 재어 보고 무대에 꼭 맞게 키운다 */
  function fit() {
    const wide = K.scene.clientWidth >= 640;
    if (stage.classList.contains("w22-wide") !== wide) { stage.classList.toggle("w22-wide", wide); if (board) board.layout(); }
    const c = stage.querySelector(".w22-fit"); if (!c) return;
    stage.style.setProperty("--u", "10px");
    const q = c.getBoundingClientRect(), W = stage.clientWidth - 2, H = stage.clientHeight - 8;
    stage.style.setProperty("--u", Math.max(6, Math.min(30, 10 * Math.min(W / q.width, H / q.height))).toFixed(2) + "px");
  }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(msg); ro.observe(actions); ro.observe(K.scene); }

  function hop(n, from, ms, lift) {
    if (calm || !n.animate) return Promise.resolve();
    const to = n.getBoundingClientRect(), s = to.width ? from.width / to.width : 1, dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2;
    return n.animate([
      { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")" },
      { transform: "translate(" + dx * 0.5 + "px," + (dy * 0.5 - lift) + "px) scale(" + (1 + s) * 0.6 + ") rotate(" + (dx > 0 ? -14 : 14) + "deg)", offset: 0.5 },
      { transform: "none" }], { duration: ms, easing: "cubic-bezier(.35,.6,.5,1)" }).finished.catch(function () {});
  }

  /* 팻말 하나. code: s0/s1 모양, c0/c1 색, p1/p0 예쁜 것, ? 빈 팻말 */
  function words(kind, code) { const k = KINDS[kind]; return code[0] === "s" ? k.s[+code[1]] : code[0] === "c" ? k.c[+code[1]] : code === "p1" ? "예쁜 것" : code === "p0" ? "안 예쁜 것" : "?"; }
  function face(kind, code) {
    const f = el("span", "w22-face"), k = KINDS[kind];
    if (code[0] === "s") { const i = el("i", "w22-shape"); i.style.setProperty("--art", "url(" + new URL(k.art[+code[1]][0], location.href).href + ")"); f.appendChild(i); }
    if (code[0] === "c") { const i = el("i", "w22-swatch"); i.style.backgroundImage = "url(" + k.art[k.sw][+code[1]] + ")"; f.appendChild(i); }
    f.appendChild(el("b", code[0] === "p" ? "long" : "", words(kind, code))); return f;
  }
  function makeSign(kind, code, tag) {
    const s = el(tag || "div", "w22-sign"); if (tag === "button") s.type = "button";
    s.put = function (c) { s.textContent = ""; s.appendChild(face(kind, c)); s.dataset.code = c; s.setAttribute("aria-label", "팻말 " + words(kind, c)); };
    s.put(code); return s;
  }
  function fits(it, code) { return code[0] === "s" ? it.s === +code[1] : code[0] === "c" ? it.c === +code[1] : false; }
  // 네 가지를 골고루 섞어 늘어놓는다
  function spread(n) {
    const left = [[0, 0, n[0][0]], [1, 1, n[1][1]], [0, 1, n[0][1]], [1, 0, n[1][0]]], out = [];
    while (left.some(function (x) { return x[2]; })) left.forEach(function (x) { if (x[2]) { x[2]--; out.push([x[0], x[1]]); } });
    return out;
  }
  function dogs(d, r) {
    const a = img(DOUGH[d], "why-dog w22-dough", "도우"), b = img(RON[r], "why-dog small w22-ron", "로니");
    return { a: a, b: b, pose: function (x, y) {
      if (x) { a.src = DOUGH[x]; a.classList.toggle("cheer", x === "cheer"); }
      if (y) { b.src = RON[y]; b.classList.toggle("run", y === "run"); b.classList.toggle("cheer", y === "cheer"); }
    } };
  }

  /* 식탁 하나: 팻말 달린 바구니 둘 + 식탁 위의 물건들 + 도우와 로니 */
  function makeBoard(kind, n, opt) {
    opt = opt || {};
    const k = KINDS[kind], root = el("div", "w22-fit w22-board" + (opt.noPile ? " nopile" : "")), mid = el("div", "w22-mid"), D = dogs("sit", "sit");
    root.appendChild(D.a); root.appendChild(mid); root.appendChild(D.b);
    const bk = [0, 1].map(function (i) {
      const b = el("div", "w22-basket w22-b" + i), t = el("span", "w22-tag"); b.setAttribute("role", "button"); b.tabIndex = 0; b.appendChild(t); mid.appendChild(b); b.tag = t; return b;
    });
    const sg = [0, 1].map(function (i) { const s = makeSign(kind, PAIR.none[i], "button"); s.classList.add("w22-s" + i); mid.appendChild(s); return s; });
    const items = spread(n).map(function (t, i) {
      const e = el("div", "w22-it"), it = { s: t[0], c: t[1], e: e, at: "pile", slot: i };
      e.appendChild(img(k.art[t[0]][t[1]], "w22-img", k.c[t[1]] + " " + k.s[t[0]])); e.dataset.t = t.join(""); e.tabIndex = 0; e.setAttribute("role", "button"); mid.appendChild(e); return it;
    });
    const B = { root: root, items: items, signs: sg, baskets: bk, pose: D.pose, pair: PAIR.none, busy: false, hooks: {}, moved: 0 };
    function side(at) { return items.filter(function (i) { return i.at === at; }); }
    B.count = function (i) { return side(i ? "R" : "L").length; };
    function pos(it) {
      const w = stage.classList.contains("w22-wide"), full = w ? 33.2 : 25.4, bw = w ? 14 : 12.4, cy = w ? 9.2 : 8.6, step = w ? 3.75 : 3.25;
      if (it.at === "L" || it.at === "R") { const x0 = it.at === "L" ? 0 : full - bw; return [x0 + bw / 2 + (it.slot % 3 - 1) * step, cy + (Math.floor(it.slot / 3) - 0.5) * (w ? 3.6 : 3.4), step - 0.1]; }
      if (it.at === "mid") return w ? [full / 2, 6.6 + it.slot * 4.8, 4.5] : [full / 2 + (it.slot - (side("mid").length - 1) / 2) * 5.2, 15.8, 4.4];
      const lone = it.lonely, cnt = lone ? side("pile").length : 0, row = lone ? (w ? 0 : 1) : Math.floor(it.slot / 5), inRow = lone ? cnt : Math.min(5, items.length - row * 5);
      return [full / 2 + ((lone ? it.slot : it.slot % 5) - (inRow - 1) / 2) * (w ? 5.4 : 5), (w ? 16.8 : 15.8) + row * 4.7, w ? 4.6 : 4.4];
    }
    function set(it) { const p = pos(it), s = it.e.style; s.left = "calc(var(--u)*" + (p[0] - p[2] / 2).toFixed(2) + ")"; s.top = "calc(var(--u)*" + (p[1] - p[2] / 2).toFixed(2) + ")"; s.width = s.height = "calc(var(--u)*" + p[2] + ")"; it.e.dataset.at = it.at; }
    B.layout = function () { items.forEach(set); };
    function free(at) { const used = side(at).map(function (i) { return i.slot; }); let i = 0; while (used.indexOf(i) >= 0) i++; return i; }
    // 물건 하나를 옮긴다(L/R 바구니, mid 가운데, pile 식탁)
    function move(it, at, o) {
      o = o || {}; const from = o.from || it.e.getBoundingClientRect();
      it.e.style.transform = ""; it.e.classList.remove("sel", "dragging", "tremble", "lonely", "glow"); it.lonely = !!o.lonely;
      it.at = "-"; it.slot = o.slot != null ? o.slot : free(at); it.at = at;
      if (at === "mid" || o.lonely) items.forEach(set); else set(it);
      root.classList.toggle("empty", !side("pile").length && !side("mid").length);
      sfx("pop", o.quiet ? 0.35 : 0.8); it.e.classList.add("fly");
      return hop(it.e, from, o.ms || 430, o.lift == null ? 40 : o.lift).then(function () { it.e.classList.remove("fly"); again(it.e, "landed"); });
    }
    B.move = move;
    B.tags = function (on) { bk.forEach(function (b, i) { b.tag.textContent = on ? B.count(i) + "개" : ""; if (on) again(b.tag, "w22-bump"); }); };
    B.lit = function (i, on) { bk[i].classList.toggle("lit", on); };
    B.call = function (on) { sg.forEach(function (s) { s.classList.toggle("calling", on); }); };
    B.bump = function (i) { again(sg[i], "w22-bump"); };
    B.tug = function (i) { again(bk[i], "w22-tug"); };
    // 팻말을 돌린다(바뀌는 것만)
    B.turn = function (pair) {
      const ch = [0, 1].filter(function (i) { return sg[i].dataset.code !== pair[i]; }); B.pair = pair; B.tags(false);
      ch.forEach(function (i) { again(sg[i], "w22-flip"); }); sfx("cardflick", 0.8);
      return wait(210).then(function () { ch.forEach(function (i) { sg[i].put(pair[i]); }); return wait(330); });
    };
    // 지금 팻말대로 모두 제자리로. 둘 다 맞으면 가운데서 떨고, 하나도 안 맞으면 식탁에 남는다
    B.settle = function (goal, quiet) {
      const pair = B.pair; goal = goal || function (it) { const a = fits(it, pair[0]), b = fits(it, pair[1]); return a && b ? "mid" : a ? "L" : b ? "R" : "pile"; };
      const go = items.filter(function (it) { return goal(it) !== it.at || it.at === "pile"; }), jobs = []; B.moved = go.length; root.dataset.moved = go.length;
      go.forEach(function (it) { it.e.classList.add("itch"); });
      return wait(go.length ? 480 : 0).then(function () {
        let p = Promise.resolve();
        go.forEach(function (it) {
          p = p.then(function () { it.e.classList.remove("itch"); const at = goal(it); jobs.push(move(it, at, { lonely: at === "pile", quiet: quiet, lift: 70, ms: 520 })); return wait(170); });
        });
        return p;
      }).then(function () { return Promise.all(jobs); }).then(tidy).then(function () {
        items.forEach(function (it) { if (it.at === "mid") it.e.classList.add("tremble"); });
      });
    };
    // 떠난 자리에 생긴 구멍을 메운다(남은 것이 차례대로 당겨 앉는다)
    function tidy() {
      const jobs = [];
      ["L", "R"].forEach(function (at) {
        side(at).sort(function (a, b) { return a.slot - b.slot; }).forEach(function (it, i) { if (it.slot === i) return; const from = it.e.getBoundingClientRect(); it.slot = i; set(it); jobs.push(hop(it.e, from, 260, 8)); });
      });
      return Promise.all(jobs);
    }
    B.lonely = function () { side("pile").forEach(function (it) { it.e.classList.add("lonely"); again(it.e, "w22-hop"); }); sfx("m_hollow", 0.6); };
    B.home = function () { let i = 0; const jobs = []; items.forEach(function (it) { jobs.push(move(it, "pile", { slot: i++, quiet: true, ms: 420 })); it.lonely = false; }); B.layout(); return Promise.all(jobs); };

    // 물건을 끌어다 놓거나, 물건을 누르고 바구니를 누른다
    let picked = null;
    function pick(it) { if (picked) picked.e.classList.remove("sel"); picked = picked === it ? null : it; if (picked) { it.e.classList.add("sel"); sfx("tap", 0.5); } bk.forEach(function (b) { b.classList.toggle("ask", !!picked); }); }
    B.back = function (it, from) { it.e.style.transform = ""; hop(it.e, from, 300, 12); sfx("poke", 0.5); };
    function drop(it, i, from) {
      if (picked) pick(picked); from = from || it.e.getBoundingClientRect(); it.e.style.transform = "";
      if (B.hooks.drop) B.hooks.drop(it, i, from);
    }
    items.forEach(function (it) {
      const e = it.e; let st = null;
      e.addEventListener("pointerdown", function (ev) {
        if (B.busy || st || !B.hooks.can || !B.hooks.can(it)) { if (it.at === "pile" || it.at === "mid") again(e, "landed"); return; }
        st = { x: ev.clientX, y: ev.clientY, far: false }; try { e.setPointerCapture(ev.pointerId); } catch (x) {}
      });
      e.addEventListener("pointermove", function (ev) {
        if (!st) return; const dx = ev.clientX - st.x, dy = ev.clientY - st.y;
        if (Math.abs(dx) + Math.abs(dy) > 8 && !st.far) { st.far = true; if (picked) pick(picked); e.classList.remove("landed"); e.classList.add("dragging"); }
        if (st.far) e.style.transform = "translate(" + dx + "px," + dy + "px)";
      });
      function end(ev) {
        if (!st) return; const far = st.far; st = null; e.classList.remove("dragging");
        if (!far) { if (ev.type === "pointerup") pick(it); return; }
        const from = e.getBoundingClientRect(); e.style.transform = "";
        const hit = ev.type === "pointercancel" || B.busy ? -1 : [0, 1].filter(function (i) { const r = bk[i].getBoundingClientRect(), t = sg[i].getBoundingClientRect(); return ev.clientX > r.left - 12 && ev.clientX < r.right + 12 && ev.clientY > t.top - 12 && ev.clientY < r.bottom + 14; })[0];
        if (hit == null || hit < 0) { hop(e, from, 280, 0); return; }
        drop(it, hit, from);
      }
      e.addEventListener("pointerup", end); e.addEventListener("pointercancel", end);
      e.addEventListener("keydown", function (ev) { if ((ev.key === "Enter" || ev.key === " ") && !B.busy && B.hooks.can && B.hooks.can(it)) { ev.preventDefault(); pick(it); } });
    });
    bk.forEach(function (b, i) {
      function hit() { if (B.busy) return; if (picked) drop(picked, i, null); else { again(b, "w22-nudge"); if (B.hooks.can) { items.forEach(function (it) { if (B.hooks.can(it)) again(it.e, "landed"); }); sfx("poke", 0.35); } } }
      b.addEventListener("click", hit); b.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); hit(); } });
    });
    sg.forEach(function (s, i) { s.addEventListener("click", function () { if (!B.busy && B.hooks.sign) B.hooks.sign(i); else { again(s, "w22-nudge"); sfx("tap", 0.3); } }); });
    board = B; B.layout(); return B;
  }
  function counts(B) { const a = B.count(0), b = B.count(1); setEq([[S(a), "moved"], "+", [S(b), "moved"], "=", [S(a + b), "ten"]]); }
  function other(code) { return code[0] + (1 - +code[1]); }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const k = KINDS[R().kind]; enter(-1, "intro"); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?"); title.appendChild(el("b", "", "어떻게 나눌까?")); box.appendChild(title);
    const heap = el("div", "w22-heap"); [[0, 0], [1, 1], [0, 1], [1, 0]].forEach(function (t) { heap.appendChild(img(k.art[t[0]][t[1]], "w22-img", "")); }); box.appendChild(heap);
    const d = el("div", "dogs"); d.appendChild(img(DOUGH.both, "why-dog", "도우")); d.appendChild(img(RON.sign, "why-dog small", "로니")); box.appendChild(d);
    stage.appendChild(box); button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 모양대로 나누고, 팻말을 돌리고, 섞인 팻말을 고친다 */
  function play() {
    const r = R(), all = sum(r.n), tok = enter(0, "set"); total(all); say("모양대로 나눠 봐!", "shape");
    const B = makeBoard(r.kind, r.n); stage.appendChild(B.root); fit(); B.pose("point", "sit");
    let phase = "sort", tried = false;
    B.turn(PAIR.s);
    B.hooks.can = function (it) { return phase === "sort" ? it.at === "pile" : phase === "try" ? it.at === "mid" || it.at === "pile" : false; };
    B.hooks.drop = function (it, i, from) {
      const ok = fits(it, B.pair[i]);
      if (!ok) { B.back(it, from); again(B.baskets[i], "w22-nudge"); B.bump(i); return; }
      if (phase === "sort") {
        B.move(it, i ? "R" : "L", { from: from, lift: 10, ms: 260 }); B.pose(null, "run");
        if (!B.items.some(function (x) { return x.at === "pile"; })) sorted();
      } else if (phase === "try") {
        // 하나를 넣으면 다른 바구니도 잡아당겨서 가운데로 돌아온다
        phase = "pull"; B.busy = true;
        B.move(it, i ? "R" : "L", { from: from, lift: 10, ms: 260 }).then(function () { return after(420, tok); }).then(function () {
          B.tug(1 - i); B.bump(1 - i); sfx("whoosh", 0.7); return B.move(it, "mid", { ms: 520, lift: 30 });
        }).then(function () {
          it.e.classList.add("tremble"); B.bump(0); B.bump(1); B.pose("both", "oops"); return heard(tok);
        }).then(function () { say("둘 다 맞아서 못 정해!", "both"); return rest(700, tok);
        }).then(function () { B.lonely(); say("갈 곳이 없는 것도 있어!", "none"); return rest(700, tok); }).then(function () {
          phase = "fix"; B.busy = false; B.call(true); B.pose("point", "oops"); say("팻말을 한 가지로 맞춰 줘!", "fix");
        });
      }
    };
    function sorted() {
      phase = "wait"; B.busy = true;
      after(420, tok).then(function () {
        B.tags(true); counts(B); sfx("correct", 0.6); B.pose("cheer", "cheer"); return heard(tok);
      }).then(function () { return after(300, tok); }).then(function () { phase = "flip"; B.busy = false; B.call(true); B.pose("point", "sit"); say("팻말을 톡! 돌려 봐", "flip"); });
    }
    let flips = 0;
    B.hooks.sign = function (i) {
      if (phase === "flip" || phase === "free") {
        // 깨닫는 순간: 팻말만 돌렸는데, 반 박자 뒤 물건들이 스스로 바구니를 갈아탄다
        const first = phase === "flip"; phase = first ? "aha" : "free"; B.busy = true; B.call(false); flips++; if (first) B.pose("think", "sit");
        B.turn(B.pair === PAIR.s ? PAIR.c : PAIR.s).then(function () { return after(first ? 350 : 60, tok); }).then(function () { return B.settle(null, !first); }).then(function () { return after(150, tok); }).then(function () {
          B.tags(true); counts(B); if (!first) { B.busy = false; sfx("pop2", 0.5); return; }
          return heard(tok); }).then(function () { if (!first) return;
          say("팻말만 바꿨는데 갈아탔어!", "aha"); B.pose("cheer", "cheer"); sfx("sparkle", 0.7); sfx("bark_dough", 0.5); burst(B.baskets[0], 8, KINDS[r.kind].art[0]); burst(B.baskets[1], 8, KINDS[r.kind].art[1]);
          return rest(700, tok).then(function () { phase = "free"; B.busy = false; button("다음 →", "primary", mixed); });
        });
      } else if (phase === "fix") {
        // 누른 팻말이 옆 팻말과 같은 기준으로 바뀐다
        phase = "fixing"; B.busy = true; B.call(false); const p = B.pair.slice(); p[i] = other(p[1 - i]);
        B.turn(p).then(function () { return after(300, tok); }).then(function () { return B.settle(); }).then(function () { return heard(tok); }).then(function () {
          B.tags(true); counts(B); say("모두 제자리를 찾았어!", "one"); B.pose("cheer", "cheer"); sfx("fanfare", 0.6); burst(eq, 16, KINDS[r.kind].art[0].concat(KINDS[r.kind].art[1])); return rest(900, tok);
        }).then(function () { button("눈으로 맞히기 →", "primary", look); });
      } else { again(B.signs[i], "w22-nudge"); }
    };
    function mixed() {
      if (B.busy) return wait(200).then(function () { if (tok === scene) mixed(); });
      phase = "mix"; B.busy = true; actions.textContent = ""; total(all); say("로니가 팻말을 섞어 놨어!", "mix"); B.pose("think", "sign"); sfx("bark_roni", 0.6);
      after(900, tok).then(function () { return B.turn(r.mix); }).then(function () { return B.settle(); }).then(function () { return rest(300, tok); }).then(function () { phase = "try"; B.busy = false; B.pose("both", "sign"); say("이건 어디로? 넣어 봐!", "where"); });
    }
  }

  /* 2부: 어느 팻말이면 딱 나눠질까. 틀린 팻말은 화면이 그대로 해 보여 준 뒤 다시 묻는다 */
  function look() {
    const r = R(), q = r.look, all = sum(q.n), tok = enter(1, "set"); total(all); say("어느 팻말이면 딱 나눠질까?", "look");
    const B = makeBoard(r.kind, q.n), art = KINDS[r.kind].art; stage.appendChild(B.root); B.pose("think", "sit");
    const list = [{ id: "ok", pair: PAIR[q.ok] }, { id: "mix", pair: q.mix }, { id: "pretty", pair: PAIR.pretty }], btns = []; let busy = false;
    function lock(on) { btns.forEach(function (b) { b.disabled = on || b.used; }); }
    function mixDemo() {
      return B.turn(q.mix).then(function () { return B.settle(); }).then(function () { return heard(tok); }).then(function () {
        B.bump(0); B.bump(1); B.pose("both", "oops"); say("둘 다 맞아서 못 정해!", "both"); return rest(500, tok);
      }).then(function () { B.lonely(); say("갈 곳이 없는 것도 있어!", "none"); return rest(500, tok); });
    }
    // '예쁜 것': 도우와 로니가 서로 다르게 나눈다
    function prettyDemo() {
      prettySeen = true;
      function like(who) { return function (it) { return (it.s === it.c) === who ? "L" : "R"; }; }
      return B.turn(PAIR.pretty).then(function () { B.pose("point", "sit"); return B.settle(like(true)); }).then(function () { return heard(tok); }).then(function () {
        B.lit(0, true); B.pose("cheer", "sit"); sfx("bark_dough", 0.5); say("도우는 이쪽이 예쁘대!", "dough"); return rest(500, tok);
      }).then(function () { B.lit(0, false); B.pose("think", "run"); return B.settle(like(false)); }).then(function () {
        B.lit(0, true); B.pose("think", "cheer"); sfx("bark_roni", 0.5); say("로니는 이쪽이 더 예쁘대!", "ron"); return rest(500, tok);
      }).then(function () { B.lit(0, false); B.pose("both", "oops"); B.bump(0); B.bump(1); say("예쁜 건 저마다 달라!", "differ"); return rest(500, tok); });
    }
    function next() { button("하나 더 →", "primary", duo); }
    q.order.forEach(function (ix) {
      const o = list[ix], b = button("", "w22-choice", function () {
        if (busy) return; busy = true;
        if (o.id !== "ok") {
          b.used = true; lock(true); say("같이 확인해 보자!", "hint"); B.pose("point", "run");
          after(500, tok).then(o.id === "mix" ? mixDemo : prettyDemo).then(function () { B.turn(PAIR.none); return B.home(); }).then(function () { return after(200, tok); }).then(function () { busy = false; lock(false); B.pose("think", "sit"); say("어느 팻말이면 딱 나눠질까?", "look"); });
          return;
        }
        actions.textContent = ""; B.pose("point", "run");
        B.turn(o.pair).then(function () { return B.settle(); }).then(function () { return rest(200, tok); }).then(function () {
          B.tags(true); counts(B); say("빠진 것도 겹친 것도 없어!", "right"); B.pose("cheer", "cheer"); sfx("correct", 0.7); burst(eq, 12, art[0].concat(art[1])); return rest(700, tok);
        }).then(function () {
          if (prettySeen) return next();
          const pb = button("‘예쁜 것’은?", "primary", function () { pb.remove(); total(all); after(100, tok).then(prettyDemo).then(next); });
        });
      });
      b.setAttribute("aria-label", words(r.kind, o.pair[0]) + ", " + words(r.kind, o.pair[1])); b.dataset.id = o.id;
      o.pair.forEach(function (c) { b.appendChild(el("span", "w22-plank", words(r.kind, c))); }); btns.push(b);
    });
    fit();
  }

  /* 3부: 견주기. basket = 두 바구니에 든 것이 똑같을까(다르다) / total = 전체 개수가 같을까(같다) */
  function duo() {
    const r = R(), q = r.duo, basket = q.kind === "basket", k = KINDS[r.kind], tok = enter(2, "duo");
    const ask = basket ? ["두 바구니, 똑같을까?", "which"] : ["모두 세면 개수가 같을까?", "count"]; say(ask[0], ask[1]);
    const root = el("div", "w22-fit w22-cmp " + q.kind), mid = el("div", "w22-cards"), D = dogs("think", "sit"); root.appendChild(D.a); root.appendChild(mid); root.appendChild(D.b);
    const list = spread(q.n);
    const cards = (basket ? [[q.pair[0]], [q.pair[1]]] : [PAIR.s, PAIR.c]).map(function (codes, i) {
      const card = el("div", "w22-card"), its = [], tag = el("span", "w22-total", basket ? "" : "모두 ?"), row = el("div", "w22-row");
      card.appendChild(el("p", "w22-how", i ? "색깔로 나눴어" : "모양으로 나눴어"));
      codes.forEach(function (code) {
        const col = el("div", "w22-col"), b = el("div", "w22-basket"), g = el("div", "w22-grid"); col.appendChild(makeSign(r.kind, code)); b.appendChild(g); col.appendChild(b);
        list.forEach(function (t) { const it = { s: t[0], c: t[1] }; if (!fits(it, code)) return; it.e = el("div", "w22-ci"); it.e.dataset.t = t.join(""); it.e.appendChild(img(k.art[t[0]][t[1]], "w22-img", k.c[t[1]] + " " + k.s[t[0]])); g.appendChild(it.e); its.push(it); });
        row.appendChild(col);
      });
      card.appendChild(row); if (!basket) card.appendChild(tag); mid.appendChild(card); return { card: card, its: its, tag: tag };
    });
    stage.appendChild(root); fit();
    let shown = false, busy = false;
    // 화면이 보여 준다: 똑같은 것끼리 짝지어 뛰고, 짝 없는 것은 고개를 젓는다 / 양쪽을 하나씩 센다
    async function reveal() {
      if (shown) return; shown = true;
      if (basket) {
        const both = function (it) { return fits(it, q.pair[0]) && fits(it, q.pair[1]); }, A = cards[0].its.filter(both), C = cards[1].its.filter(both);
        for (let i = 0; i < A.length; i++) { [A[i], C[i]].forEach(function (x) { x.e.classList.add("twin"); again(x.e, "w22-hop"); }); sfx("note_marimba", 0.7); await after(520, tok); }
        await after(250, tok);
        cards.forEach(function (c) { c.its.forEach(function (x) { if (!both(x)) { x.e.classList.add("alone"); again(x.e, "w22-no"); } }); }); sfx("m_wood", 0.7); await after(700, tok);
      } else {
        for (let i = 0; i < cards[0].its.length; i++) { cards.forEach(function (c) { const e = c.its[i].e; e.appendChild(el("span", "w22-num", S(i + 1))); again(e, "w22-hop"); c.tag.textContent = "모두 " + (i + 1); }); sfx("note_marimba", 0.6); await after(330, tok); }
        cards.forEach(function (c) { c.tag.classList.add("on"); again(c.tag, "w22-bump"); }); await after(350, tok);
      }
    }
    (basket ? ["똑같아", "달라"] : ["같아", "달라"]).forEach(function (label) {
      const right = basket ? label === "달라" : label === "같아";
      const b = button(label, "", function () {
        if (busy) return; busy = true;
        if (!right) { b.disabled = true; say("같이 확인해 보자!", "hint"); D.pose("point", "run"); reveal().then(function () { return rest(500, tok); }).then(function () { busy = false; D.pose("think", "sit"); say(ask[0], ask[1]); }); return; }
        actions.textContent = ""; D.pose("point", "run");
        const seen = shown; reveal().then(function () { return seen ? after(200, tok) : rest(200, tok); }).then(function () {
          say(basket ? "같은 것도 있지만, 똑같진 않아!" : "나누는 법이 바뀌어도 그대로!", basket ? "diff" : "same"); D.pose("cheer", "cheer"); sfx("correct", 0.7); burst(msg, 12, k.art[0].concat(k.art[1])); return rest(700, tok);
        }).then(function () { button("다 했다 →", "primary", tell); });
      });
    });
  }

  /* 끝: 말로 설명해 보기. 팻말은 여기서도 돌아간다 */
  function tell() {
    const r = R(), tok = enter(3, "tell"); say("왜 갈아탔을까? 말해 줘!", "tell");
    const B = makeBoard(r.kind, r.n, { noPile: true }); stage.appendChild(B.root);
    B.pair = PAIR.s; B.signs.forEach(function (s, i) { s.put(PAIR.s[i]); });
    const c = [0, 0]; B.items.forEach(function (it) { it.at = it.s ? "R" : "L"; it.slot = c[it.s]++; }); B.layout(); B.root.classList.add("empty"); B.tags(true); counts(B); B.pose("think", "sit"); B.call(true);
    B.hooks.sign = function () {
      B.busy = true; B.call(false); B.turn(B.pair === PAIR.s ? PAIR.c : PAIR.s).then(function () { return B.settle(null, true); }).then(function () { if (tok !== scene) return; B.tags(true); counts(B); B.busy = false; });
    };
    stage.appendChild(el("p", "why-note w22-note", "어른에게: “모양 말고 색깔로 나눠서”, “한 가지로 나눠야 안 겹쳐서”처럼 말하면 성공이에요."));
    fit();
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
