/* 18주: 덧셈식과 뺄셈식. 쟁반 하나(과자는 넣지도 빼지도 않는다)에서 식 네 개를 모은다.
   두 무리를 가운데로 밀어 모으면 더하기(어느 쪽부터 미느냐로 두 가지), 천으로 한쪽을 가리면 빼기(어느 쪽을 가리느냐로 두 가지).
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 18, voice: "voice/w18/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const ART = "art/w18-";
  const DOUGH = { sit: ART + "dough-sit.webp", point: ART + "dough-point.webp", think: ART + "dough-think.webp", cheer: ART + "dough-cheer.webp", wow: ART + "dough-wow.webp", cloth: ART + "dough-cloth.webp" };
  const RON = { sit: K.RON.sit, run: K.RON.run, cheer: K.RON.cheer, peek: ART + "ronnie-peek.webp", think: ART + "ronnie-think.webp" };
  const BONE = "art/cookie-bone.webp", HEART = "art/cookie-heart.webp", BOX = "art/w05-box.webp";
  eq.classList.add("w18-eq");
  Object.keys(DOUGH).forEach(function (k) { new Image().src = DOUGH[k]; }); Object.keys(RON).forEach(function (k) { new Image().src = RON[k]; });   // 자세가 바뀔 때 비지 않게 미리 받는다
  // play/look/duo.t = [뼈다귀, 하트]. look.hide = 천이 덮은 쪽(0 뼈다귀, 1 하트). duo.right = 맞는 식의 자리
  const ROUNDS = [
    { play: [8, 5], look: { t: [6, 9], hide: 1, opts: [[9, 6], [15, 9], [15, 6]] }, duo: { t: [8, 5], opts: [[13, 5], [8, 5]], right: 0 } },
    { play: [7, 9], look: { t: [8, 4], hide: 0, opts: [[12, 8], [8, 4], [12, 4]] }, duo: { t: [2, 7], opts: [[16, 7], [9, 7]], right: 1 } },
    { play: [25, 13], look: { t: [14, 23], hide: 1, opts: [[37, 14], [23, 14], [37, 23]] }, duo: { t: [13, 12], opts: [[25, 12], [13, 12]], right: 0 } }
  ];
  let round = +((location.search.match(/[?&]r=(\d)/) || [])[1] || 0), scene = 0, cur = null;   // ?r=2 처럼 주면 그 판부터(검사용)
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function S(n) { return String(n); }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function enter(step, m) { scene++; cur = null; K.clear(step); stage.classList.add("w18-stage", "w18-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 내레이션 줄 길이(초). kit 의 speak 는 앞 줄을 바로 끊으므로 앞 줄이 끝난 뒤에 다음 줄을 말한다
  const LEN = { push: 3.47, other: 2.5, same: 2.8, ask: 2.02, cover: 2.56, sub: 2.64, move: 3.06, aha: 2.52, tie: 3.68, already: 3.55, look: 2.01, hide: 2.26, whole: 3.11, right: 3.36, which: 2.62, diff: 3.22, duoEnd: 3.82, tell: 2.88 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); talkEnd = Date.now() + (LEN[name] || 4) * 1000 + 250; }
  function heard(tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, Math.max(0, talkEnd - Date.now())); }); }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }

  // 무대에 꽉 차게 한 칸(--u)을 정한다
  function fit() {
    stage.classList.toggle("w18-wide", K.scene.clientWidth >= 640);
    if (!stage.firstChild) return;
    stage.style.setProperty("--u", "4px");
    const W = stage.clientWidth - 6, H = stage.clientHeight - 10; let u = 46;
    for (let i = 0; i < 14; i++) {
      stage.style.setProperty("--u", u.toFixed(2) + "px");
      let w = 0, t = 1e9, b = -1e9;
      for (const c of stage.children) { const q = c.getBoundingClientRect(); w = Math.max(w, q.width); t = Math.min(t, q.top); b = Math.max(b, q.bottom); }
      if ((w <= W && b - t <= H) || u <= 6) break;
      u = Math.max(6, u * Math.max(0.6, Math.min(0.985, W / w, H / (b - t))));
    }
    if (cur) cur.place(true);
  }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(msg); ro.observe(actions); }

  // 식 조각: 뼈다귀 수는 파랑, 하트 수는 주황, 모두는 초록
  const P = { a: function (n) { return [S(n), "w18-a"]; }, b: function (n) { return [S(n), "w18-b"]; }, t: function (n) { return [S(n), "w18-t"]; } };
  function big(p) { return [p[0], p[1] + " w18-big"]; }
  function eqOf(k, a, b) {
    const A = P.a(a), B = P.b(b), T = P.t(a + b);
    return [[A, "+", B, "=", T], [B, "+", A, "=", T], [T, "−", B, "=", A], [T, "−", A, "=", B]][k];
  }

  /* 장면 하나: 강아지 둘 + 쟁반(뼈다귀 a개, 하트 b개) + 천 + (만지기·말하기) 식 판 넷 */
  function makeSet(a, b, opt) {
    opt = opt || {};
    const n = [a, b], root = el("div", "w18-set"), main = el("div", "w18-main");
    const dough = img(DOUGH.sit, "why-dog w18-dough", "도우"), ronnie = img(RON.sit, "why-dog small w18-ron", "로니"), restAt = el("div", "w18-rest");
    const tw = el("div", "w18-tw"), tray = el("div", "w18-tray"), halves = [], grps = [], items = [[], []], tags = [];
    tray.setAttribute("aria-label", "과자 쟁반");
    n.forEach(function (v, i) {
      const h = el("div", "w18-half" + (i ? " r" : "")), g = el("div", "w18-grp"), ones = v % 10, tens = Math.floor(v / 10);
      h.setAttribute("role", "button"); h.tabIndex = 0; h.setAttribute("aria-label", (i ? "하트 과자 " : "뼈다귀 과자 ") + v + "개");
      function item(src, cls, alt) { const it = el("div", "w18-it" + cls); it.appendChild(img(src, "", alt)); items[i].push(it); return it; }
      if (tens) { const bx = el("div", "w18-boxes"); for (let k = 0; k < tens; k++) bx.appendChild(item(BOX, " box", "과자 10개 상자")); g.appendChild(bx); }
      const o = el("div", "w18-ones"); o.style.setProperty("--cn", tens ? Math.min(3, ones) : Math.ceil(ones / 3));
      for (let k = 0; k < ones; k++) o.appendChild(item(i ? HEART : BONE, "", i ? "하트 과자" : "뼈다귀 과자"));
      g.appendChild(o); h.appendChild(g); const tag = el("span", "w18-tag", S(v)); h.appendChild(tag); tray.appendChild(h);
      halves.push(h); grps.push(g); tags.push(tag);
    });
    tw.appendChild(tray); const out = opt.out ? el("div", "w18-out") : null; if (out) tw.appendChild(out);
    main.appendChild(dough); main.appendChild(tw); main.appendChild(ronnie); main.appendChild(restAt); root.appendChild(main);
    const cloth = el("button", "w18-cloth rest" + (opt.cloth ? "" : " hide")); cloth.type = "button"; cloth.setAttribute("aria-label", "물방울 천"); root.appendChild(cloth);
    const boards = [];
    if (opt.boards) {
      const bs = el("div", "w18-boards");
      ["+", "+", "−", "−"].forEach(function (op, k) {
        const d = el("button", "w18-brd empty"); d.type = "button"; d.appendChild(el("div", "w18-rope")); d.appendChild(el("span", "line", "? " + op + " ?")); d.setAttribute("aria-label", "빈 식 판");
        d.addEventListener("click", function () { if (set.done) set.review(k); else { again(d, "nope"); sfx("poke", 0.35); } });
        bs.appendChild(d); boards.push(d);
      });
      root.appendChild(bs);
    }
    let at = -1, all = null;   // at: 천이 놓인 자리(-1 = 쉬는 자리)
    const set = { root: root, tray: tray, halves: halves, grps: grps, tags: tags, cloth: cloth, boards: boards, items: items, dough: dough, done: false, found: [false, false, false, false] };
    set.at = function () { return at; };
    // 옮겨 놓기(transform)와 관계없는 제자리
    function off(x) { let l = 0, t = 0, q = x; while (q && q !== root) { l += q.offsetLeft + (q === x ? 0 : q.clientLeft); t += q.offsetTop + (q === x ? 0 : q.clientTop); q = q.offsetParent; } return { l: l, t: t, w: x.offsetWidth, h: x.offsetHeight }; }
    set.place = function (now) {
      const r = off(at < 0 ? restAt : grps[at]), u = parseFloat(stage.style.getPropertyValue("--u")), m = at < 0 ? 0 : u * 0.36;
      cloth.classList.toggle("now", !!now); cloth.classList.toggle("rest", at < 0);
      cloth.style.left = (r.l - m) + "px"; cloth.style.top = (r.t - m) + "px"; cloth.style.width = (r.w + m * 2) + "px"; cloth.style.height = (r.h + m * 2) + "px";
    };
    set.lay = function (i, quiet) { at = i; cloth.classList.remove("call", "hide"); set.place(calm); if (!quiet) sfx("whoosh", 0.5); return wait(440).then(function () { if (i >= 0) again(cloth, "settle"); }); };
    set.pose = function (d, r) {
      if (d) { dough.src = DOUGH[d]; dough.classList.toggle("cheer", d === "cheer"); }
      if (r) { ronnie.src = RON[r]; ronnie.classList.toggle("run", r === "run"); ronnie.classList.toggle("cheer", r === "cheer"); }
    };
    set.gather = function (on) { grps.forEach(function (g) { g.classList.toggle("in", on); g.style.transform = ""; }); };
    // 과자에 번호를 붙여 센다(상자는 10씩)
    set.count = async function (list) {
      let v = 0; const chips = [], gap = list.length > 9 ? 120 : 190;
      for (const it of list) { v += it.classList.contains("box") ? 10 : 1; const c = el("span", "w18-chip", S(v)); it.appendChild(c); chips.push(c); again(it, "hop"); sfx("note_marimba", 0.45); await wait(gap); }
      return function () { chips.forEach(function (c) { c.remove(); }); };
    };
    set.total = function () { if (!all) { all = el("span", "w18-all", "모두 " + (a + b)); tw.style.position = "relative"; tray.appendChild(all); } again(all, "bump"); };
    function write(k) {
      const d = boards[k], line = d.querySelector(".line"); line.textContent = "";
      eqOf(k, a, b).forEach(function (p) { line.appendChild(typeof p === "string" ? el("i", "", p) : el("i", p[1], p[0])); });
      d.classList.remove("empty"); d.setAttribute("aria-label", line.textContent);
    }
    // 큰 식이 날아가 식 판에 적힌다
    set.toBoard = function (k) {
      const d = boards[k]; set.found[k] = true; let p = Promise.resolve();
      if (!calm && d.animate) {
        const s = K.scene.getBoundingClientRect(), f = eq.getBoundingClientRect(), g = d.getBoundingClientRect(), c = eq.cloneNode(true); c.removeAttribute("id"); c.classList.add("w18-fly"); c.style.cssText = "left:" + (f.left - s.left - K.scene.clientLeft) + "px;top:" + (f.top - s.top - K.scene.clientTop) + "px";
        K.scene.appendChild(c); const sc = Math.min(1, g.width * 0.8 / f.width);
        p = c.animate([{ transform: "none" }, { transform: "translate(" + (g.left + g.width / 2 - f.left - f.width * sc / 2) + "px," + (g.top + g.height / 2 - f.top - f.height * sc / 2) + "px) scale(" + sc + ")" }], { duration: 520, easing: "cubic-bezier(.5,0,.4,1)", fill: "forwards" }).finished.catch(function () {}).then(function () { c.remove(); });
      }
      return p.then(function () { write(k); again(d, "full"); sfx("m_wood", 0.8); sfx("pop2", 0.5); });
    };
    set.hang = function () { root.classList.add("w18-hang", "w18-done"); };
    set.fillAll = function () { [0, 1, 2, 3].forEach(function (k) { set.found[k] = true; write(k); }); set.hang(); set.done = true; };
    // 식 판 하나를 켜면 쟁반이 그 식의 모양이 된다
    let rv = 0;
    set.review = function (k) {
      const my = ++rv, tok = scene;
      boards.forEach(function (d, i) { d.classList.toggle("lit", i === k); }); sfx("note_marimba", 0.6); set.gather(false);
      let p;
      if (k < 2) { p = (at >= 0 ? set.lay(-1, true) : Promise.resolve()).then(function () { if (my !== rv) return; grps[k].classList.add("in"); sfx("pop", 0.4); return wait(260); }).then(function () { if (my !== rv) return; grps[1 - k].classList.add("in"); sfx("pop", 0.4); }); }
      else p = set.lay(k === 2 ? 1 : 0, false);
      return p.then(function () { return wait(900); }).then(function () { if (my === rv && tok === scene) boards[k].classList.remove("lit"); });
    };
    set.calmDown = function () { rv++; boards.forEach(function (d) { d.classList.remove("lit"); }); set.gather(false); return set.lay(-1, true); };

    /* 손: 반쪽을 가운데로 밀기, 천을 끌거나 톡 눌러 가리기. 받을 수 없을 때는 살짝 흔들린다 */
    let hooks = null;
    set.live = function (h) { hooks = h; root.classList.toggle("w18-live", !!h); };
    function shake(i) { again(halves[i], "nope"); sfx("poke", 0.35); }
    halves.forEach(function (h, i) {
      let st = null; const dir = i ? -1 : 1, g = grps[i];
      h.addEventListener("pointerdown", function (e) { if (st) return; st = { x: e.clientX, y: e.clientY, dx: 0, far: false, can: !!(hooks && hooks.canPush && hooks.canPush(i)) }; try { h.setPointerCapture(e.pointerId); } catch (x) {} });
      h.addEventListener("pointermove", function (e) {
        if (!st) return; const dx = e.clientX - st.x; if (Math.abs(dx) + Math.abs(e.clientY - st.y) > 8) st.far = true; st.dx = dx;
        if (st.can && st.far) { g.classList.add("drag"); g.style.transform = "translateX(" + dir * Math.max(-10, Math.min(pad(h), dx * dir)) + "px)"; }
      });
      function end(e) {
        if (!st) return; const s = st; st = null; g.classList.remove("drag"); g.style.transform = "";
        if (e.type === "pointercancel") return;
        if (!hooks) { shake(i); return; }
        if (hooks.canPush) { if (!s.can) { shake(i); return; } if (s.far && s.dx * dir < pad(h) * 0.35) return; hooks.push(i); }
        else if (hooks.cover) { if (!s.far) hooks.cover(i); }
      }
      h.addEventListener("pointerup", end); h.addEventListener("pointercancel", end);
      h.addEventListener("keydown", function (e) { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); if (hooks && hooks.canPush) { if (hooks.canPush(i)) hooks.push(i); } else if (hooks && hooks.cover) hooks.cover(i); });
    });
    function pad(h) { return parseFloat(getComputedStyle(h)[h === halves[0] ? "paddingRight" : "paddingLeft"]); }
    let cs = null;
    cloth.addEventListener("pointerdown", function (e) { if (cs) return; if (!hooks || !hooks.cover) { again(cloth, "settle"); sfx("poke", 0.35); return; } cs = { x: e.clientX, y: e.clientY, far: false }; try { cloth.setPointerCapture(e.pointerId); } catch (x) {} });
    cloth.addEventListener("pointermove", function (e) { if (!cs) return; const dx = e.clientX - cs.x, dy = e.clientY - cs.y; if (Math.abs(dx) + Math.abs(dy) > 8) { cs.far = true; cloth.classList.remove("call"); cloth.classList.add("drag"); } if (cs.far) cloth.style.transform = "translate(" + dx + "px," + dy + "px)"; });
    function cend(e) {
      if (!cs) return; const s = cs; cs = null; const c = cloth.getBoundingClientRect(), t = tray.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
      // 놓은 자리에서 이어서 움직이게 left/top 으로 바꿔 둔다
      if (s.far) { cloth.style.left = (cloth.offsetLeft + e.clientX - s.x) + "px"; cloth.style.top = (cloth.offsetTop + e.clientY - s.y) + "px"; }
      cloth.style.transform = ""; void cloth.offsetWidth; cloth.classList.remove("drag", "now");
      if (e.type === "pointercancel" || !hooks || !hooks.cover) { set.place(false); return; }
      if (!s.far) { hooks.cover(hooks.next()); return; }
      const inside = function (x, y) { return x > t.left - 20 && x < t.right + 20 && y > t.top - 20 && y < t.bottom + 20; };
      const px = inside(e.clientX, e.clientY) ? e.clientX : cx, ok = inside(e.clientX, e.clientY) || inside(cx, cy);
      if (!ok) { set.place(false); return; }
      const mid = halves[1].getBoundingClientRect().left; hooks.cover(px < mid ? 0 : 1);
    }
    cloth.addEventListener("pointerup", cend); cloth.addEventListener("pointercancel", cend);
    cloth.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && hooks && hooks.cover) { e.preventDefault(); hooks.cover(hooks.next()); } });
    cur = set; return set;
  }
  // 보이는 쪽을 세어 뺄셈식을 완성한다. i = 가린 쪽
  async function subtract(s, a, b, i, tok) {
    const T = P.t(a + b), H = i ? P.b(b) : P.a(a), L = i ? P.a(a) : P.b(b);
    setEq([T]); await after(450, tok); setEq([T, "−", H]); again(s.tags[i], "bump"); await after(500, tok);
    const un = await s.count(s.items[1 - i]); if (tok !== scene) return new Promise(function () {});
    await after(250, tok); setEq([T, "−", H, "=", big(L)]); sfx("pop2", 0.7); await after(800, tok); un();
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const r = R(); enter(-1, "intro"); msg.textContent = "";
    const title = el("p", "why-title", "왜 그럴까?"); title.appendChild(el("b", "", "한 그림, 네 가지 식")); stage.appendChild(title);
    const s = makeSet(r.play[0], r.play[1], { cloth: true }); stage.appendChild(s.root); s.pose("sit", "peek"); fit();
    button("시작!", "primary", function () { sfx("bark_roni", 0.6); play(); });
  }

  /* 1부: 쟁반 하나에서 식 네 개 모으기 */
  function play() {
    const a = R().play[0], b = R().play[1], tok = enter(0, "play"), s = makeSet(a, b, { boards: true }), N = [P.a(a), P.b(b)];
    stage.appendChild(s.root); s.pose("point", "sit"); say("한쪽을 가운데로 쭉 밀어 봐!", "push"); fit();
    let phase = "push", order = [];
    function want(i) { s.halves.forEach(function (h, k) { h.classList.toggle("want", i === 2 || i === k); }); }
    function lost(k, i) { say("그 식은 벌써 있어!", "already"); again(s.boards[k], "nope"); sfx("m_hollow", 0.5); want(i); }
    want(2);
    s.live({
      canPush: function (i) { return phase === "push" && order.indexOf(i) < 0; },
      push: async function (i) {
        order.push(i); s.grps[i].classList.add("in"); sfx("pop", 0.8); want(-1);
        if (order.length === 1) { setEq([N[i]]); want(1 - i); return; }
        phase = "busy"; const f = order[0], k = f; setEq([N[f], "+", N[i]]); await after(600, tok);
        again(s.tray, "hop"); setEq([N[f], "+", N[i], "=", big(P.t(a + b))]); sfx("unlock", 0.6); await after(900, tok);
        order = [];
        if (s.found[k]) { s.gather(false); eq.textContent = ""; phase = "push"; lost(k, 1 - k); return; }
        await s.toBoard(k); await heard(tok); s.gather(false); await after(350, tok);
        if (!s.found[1 - k]) { eq.textContent = ""; say("이번엔 반대쪽부터 밀어 봐!", "other"); s.pose("point", "run"); phase = "push"; want(1 - k); return; }
        say("순서가 달라도 모두 똑같아!", "same"); s.pose("cheer", "cheer"); sfx("sparkle", 0.5); await rest(600, tok);
        ask();
      }
    });
    // 뺄셈식도 나올까? 어느 쪽으로 생각하든 직접 해 본다
    function ask() {
      s.live(null); eq.textContent = ""; say("이대로 빼기 식도 나올까?", "ask"); s.pose("cloth", "think");
      ["응, 이대로!", "과자가 더 필요해"].forEach(function (t) { button(t, "", function () { actions.textContent = ""; coverPart(); }); });
    }
    function coverPart() {
      const d = s.dough.getBoundingClientRect(), o = s.root.getBoundingClientRect(), c = s.cloth;
      c.classList.add("now"); c.classList.remove("hide"); c.style.left = (d.left - o.left + d.width * 0.2) + "px"; c.style.top = (d.top - o.top + d.height * 0.4) + "px"; c.style.width = c.style.height = d.width * 0.5 + "px"; void c.offsetWidth;
      s.lay(-1); s.pose("point", "sit"); say("천을 끌어서 한쪽을 가려 봐!", "cover"); wait(500).then(function () { if (tok === scene && s.at() < 0) c.classList.add("call"); });
      let ready = true;
      s.live({
        next: function () { return s.found[2] ? 0 : 1; },
        cover: async function (i) {
          const k = i ? 2 : 3;
          if (!ready) { s.place(false); again(s.cloth, "settle"); sfx("poke", 0.35); return; }
          if (s.found[k]) { s.lay(i, true); lost(k, -1); s.cloth.classList.add("call"); return; }
          ready = false; s.pose("think", "peek"); await s.lay(i); if (tok !== scene) return;
          await subtract(s, a, b, i, tok); await s.toBoard(k); if (tok !== scene) return;
          if (!s.found[k === 2 ? 3 : 2]) {
            await heard(tok); say("가렸더니 빼기 식이 됐어!", "sub"); s.pose("cheer", "cheer"); sfx("correct", 0.5); await rest(500, tok);
            eq.textContent = ""; say("이번엔 천을 반대쪽으로!", "move"); s.pose("point", "run"); s.cloth.classList.add("call"); ready = true; return;
          }
          s.live(null); await heard(tok); eq.textContent = ""; await s.lay(-1); await after(500, tok);
          // 깨닫는 순간: 쟁반에서 끈이 내려와 식 판 넷이 모두 매달린다
          s.tray.classList.add("glow"); again(s.tray, "hop"); s.hang(); say("과자는 그대로, 식은 네 개!", "aha"); s.pose("cheer", "cheer"); sfx("fanfare", 0.6); sfx("bark_dough", 0.4); burst(s.tray, 16);
          await rest(700, tok); s.pose("wow", "think"); say("모두 이 쟁반에서 나왔어!", "tie");
          for (let q = 0; q < 4; q++) { await s.review(q); if (tok !== scene) return; }
          await s.calmDown(); await heard(tok); s.done = true; s.pose("sit", "run");
          button("눈으로 맞히기 →", "primary", look);
        }
      });
    }
  }

  // 보기 단추들. pick(보기, 단추) 가 돌려준 약속이 끝날 때까지 다른 단추는 흔들리기만 한다
  function choices(opts, pick) {
    let busy = false;
    opts.forEach(function (o) {
      const btn = button(o[0] + " − " + o[1], "", function () {
        if (busy) { again(btn, "w18-nope"); return; }
        busy = true; Promise.resolve(pick(o, btn)).then(function () { busy = false; });
      });
    });
  }

  /* 2부: 만지지 않고 눈으로. 천이 덮인 그림을 보고 식을 고른다 */
  function look() {
    const L = R().look, a = L.t[0], b = L.t[1], t = a + b, hid = L.t[L.hide], tok = enter(1, "look");
    const s = makeSet(a, b, { cloth: true }); stage.appendChild(s.root); s.pose("think", "peek");
    function q() { eq.textContent = ""; say("눈으로만! 어떤 식일까?", "look"); }
    q(); s.lay(L.hide, true); fit();
    choices(L.opts, async function (o, btn) {
      if (o[0] === t && o[1] === hid) {
        actions.textContent = ""; say("맞아! 모두에서 가린 쪽을 뺐어", "right"); sfx("correct", 0.7); burst(msg, 10); s.pose("cheer", "cheer");
        await subtract(s, a, b, L.hide, tok); sfx("sparkle", 0.6); burst(eq, 8); await rest(500, tok); button("하나 더 →", "primary", duo); return;
      }
      btn.disabled = true;
      if (o[0] === t) {   // 다른 쪽을 가린 식: 그 식의 그림을 보여 주고 되돌린다
        setEq([P.t(t), "−", L.hide ? P.a(o[1]) : P.b(o[1])]); say("천이 가린 쪽을 빼는 거야", "hide"); s.pose("point", "think");
        await s.lay(1 - L.hide); again(s.tags[1 - L.hide], "bump"); await after(1300, tok); eq.textContent = ""; await s.lay(L.hide); again(s.tags[L.hide], "bump"); await rest(700, tok);
      } else {            // 모두가 아닌 수에서 뺀 식: 모두를 세어 보여 준다
        say("빼기는 모두에서 시작해!", "whole"); s.pose("point", "run"); await s.lay(-1); s.gather(true); await after(400, tok);
        const un = await s.count(s.items[0].concat(s.items[1])); if (tok !== scene) return; s.total(); setEq([P.t(t), "−", ["?", "w18-q"]]); await rest(900, tok); un(); s.gather(false); await s.lay(L.hide);
      }
      if (tok !== scene) return; s.pose("think", "peek"); q();
    });
  }

  /* 3부: 두 식 견주기. 쟁반이랑 달라지면(과자가 나가거나 더 들어오면) 이 쟁반의 식이 아니다 */
  function duo() {
    const D = R().duo, a = D.t[0], b = D.t[1], t = a + b, tok = enter(2, "duo");
    const s = makeSet(a, b, { cloth: true, out: true }), out = s.root.querySelector(".w18-out"); stage.appendChild(s.root); s.pose("point", "think");
    function q() { eq.textContent = ""; say("이 쟁반의 식은 어느 쪽일까?", "which"); }
    q(); fit();
    choices(D.opts, async function (o, btn) {
      if (o === D.opts[D.right]) {
        actions.textContent = ""; sfx("correct", 0.7); burst(msg, 10); s.pose("cheer", "peek"); await s.lay(1); await subtract(s, a, b, 1, tok);
        await heard(tok); say("맞아! 과자는 그대로 두고 가렸어", "duoEnd"); s.pose("cheer", "cheer"); s.tray.classList.add("glow"); sfx("sparkle", 0.6); burst(eq, 10); await rest(500, tok); button("다 했다 →", "primary", tell); return;
      }
      btn.disabled = true; s.pose("think", "run"); const x = o[0], y = o[1];
      if (x < t) {        // 모두보다 작은 수: 하트가 쟁반 밖으로 밀려난다
        setEq([P.a(x)]); s.halves[1].classList.add("away");
        s.items[1].forEach(function (it) { const c = it.cloneNode(true); c.className = "w18-it" + (it.classList.contains("box") ? " box" : ""); c.style.animationDelay = "120ms"; out.appendChild(c); });
        sfx("whoosh", 0.6); await after(700, tok);
        let tens = Math.floor(y / 10), ones = y % 10; setEq([P.a(x), "−", S(y)]);
        for (const it of s.items[0].slice().reverse()) { const bx = it.classList.contains("box"); if (bx ? tens-- > 0 : ones-- > 0) { it.classList.add("gone"); sfx("pop", 0.4); await after(130, tok); } }
        setEq([P.a(x), "−", S(y), "=", S(x - y)]);
      } else {            // 모두보다 큰 수: 과자를 더 꺼내 와야 한다
        setEq([S(x)]); const need = x - t; out.appendChild(el("span", "w18-more", "+" + need));
        for (let i = 0; i < need; i++) { const it = el("div", "w18-it"); it.appendChild(img(HEART, "", "쟁반 밖 과자")); out.appendChild(it); sfx("pop", 0.4); await after(130, tok); }
        setEq([S(x), "−", S(y)]);
      }
      await heard(tok); again(s.tray, "off"); sfx("m_hollow", 0.6); say("어? 우리 쟁반이랑 달라졌어!", "diff"); await rest(1100, tok);
      s.halves[1].classList.remove("away"); s.items[0].forEach(function (it) { it.classList.remove("gone"); }); out.textContent = ""; sfx("pop2", 0.5); await after(500, tok);
      s.pose("point", "think"); q();
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인). 식 판을 누르면 쟁반이 그 식의 모양이 된다 */
  function tell() {
    const a = R().play[0], b = R().play[1]; enter(3, "tell"); say("왜 식이 네 개일까? 말해 줘!", "tell");
    const s = makeSet(a, b, { boards: true, cloth: true }); stage.appendChild(s.root); s.fillAll(); s.pose("think", "sit");
    stage.appendChild(el("p", "why-note", "어른에게: “과자는 그대로야. 모으면 더하기, 한쪽을 가리면 빼기야”라고 말하면 성공이에요.")); fit();
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
