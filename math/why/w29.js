/* 29주: 천은 백이 열 개. 저녁 바닷가 등대 창고의 네 칸 선반(천·백·십·일). 999에 과자 하나를 더 넣으면
   일 칸 열 개 → 십 상자 하나 → 십 칸 열 개 → 백 상자 하나 → 백 칸 열 개 → 천 상자 하나로 끝까지 번지고 등대에 불이 켜진다.
   일 = 과자, 십 = 십 상자(w05-box), 백 = 백 상자(num-hundred), 천 = 천 상자(num-thousand). 모두 과자 수다.
   순서: 만지기(넣고, 꽉 찬 칸을 눌러 묶기) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w29\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 29, voice: "voice/w29/" });
  const msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w16-dough-point.webp", think: "art/w16-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w18-dough-wow.webp" };
  const RON = { bring: "art/w29-ronnie-cookie.webp", run: "art/ronnie-run.webp", count: "art/w23-ronnie-count.webp", cheer: "art/ronnie-cheer.webp" };
  const ART = ["art/num-thousand.webp", "art/num-hundred.webp", "art/w05-box.webp", "art/cookie-heart.webp"], PLACE = ["천", "백", "십", "일"], THING = ["천 상자", "백 상자", "십 상자", "과자"], KIND = ["th", "hu", "te", "on"];
  // 선반 그림 속 네 칸의 자리(그림 크기에 대한 %)
  const PANEL = { asp: 1200 / 771, x: [4.82, 27.85, 50.8, 73.93], y: 27.75, w: 21.12, h: 64.55 };
  /* 한 판. n = 처음 [천, 백, 십, 일], put = 더 넣는 칸, times = 몇 번, supply = 쟁반에 놓이는 수(하나씩 물어 오면 1)
     look: 처음 수, 더 넣는 칸, 물음, 보기(첫째가 정답이 아닐 수 있다), over = 한 칸에 두 숫자를 쓴 보기
     duo: 두 카드의 [딱지, 더미, 펼친 뒤 딱지], win -1 왼쪽 · 0 같다 · 1 오른쪽 */
  const ROUNDS = [
    { n: [0, 9, 9, 9], put: 3, times: 1, go: ["과자 하나를 더 넣으면 어떻게 될까?", "go1"], title: "999 + 1", eq: ["999", "+", "1", "=", "1,000"],
      why: "999에 하나를 더하면 백이 열 개가 돼서 천이 돼!",
      look: { n: [0, 9, 9, 8], put: 3, q: ["998 다음 수는 뭘까?", "q998"], a: "999", opts: ["1,000", "999", "990"], ok: ["맞아! 아직 열 개가 안 찼어!", "r999"] },
      duo: { L: ["백 10개", [0, 10, 0, 0], "1,000"], R: ["999", [0, 9, 9, 9], "999"], win: -1, say: ["백 10개는 천! 과자 하나가 더 많아!", "d1"] } },
    { n: [0, 7, 0, 0], put: 1, times: 3, pile: 5, go: ["백 상자를 열 개까지 채워 봐!", "go2"], title: "백이 열 개", eq: ["백 10개", "=", "1,000"],
      why: "백 상자가 열 개 모이면 천이 돼!",
      look: { n: [0, 9, 9, 9], put: 3, q: ["999 다음 수는 뭘까?", "q999"], a: "1,000", opts: ["9,910", "990", "1,000"], over: "9,910", ok: ["맞아! 열 개씩 묶여 천이 됐어!", "r1000"] },
      duo: { L: ["990", [0, 9, 9, 0], "990"], R: ["천 1개", [1, 0, 0, 0], "1,000"], win: 1, ghost: ["L", 2, 1], say: ["990은 천보다 10개가 모자라!", "d2"] } },
    { n: [0, 9, 9, 8], put: 3, times: 2, go: ["과자 두 개를 하나씩 넣어 봐!", "go3"], title: "998 + 2", eq: ["998", "+", "2", "=", "1,000"],
      why: "998에 둘을 더하면 백이 열 개가 돼서 천이 돼!",
      look: { n: [1, 0, 0, 0], put: 3, q: ["1,000 다음 수는 뭘까?", "q1000"], a: "1,001", opts: ["1,001", "1,100", "1,010"], ok: ["맞아! 일 칸만 하나 커졌어!", "r1001"] },
      duo: { L: ["백 10개", [0, 10, 0, 0], "1,000"], R: ["천 1개", [1, 0, 0, 0], "1,000"], win: 0, say: ["백 상자 10개가 천 상자 하나야!", "d3"] } },
    { n: [0, 9, 9, 0], put: 2, times: 1, go: ["십 상자 하나를 더 넣어 봐!", "go4"], title: "990 + 10", eq: ["990", "+", "10", "=", "1,000"],
      why: "990에 십을 더하면 백이 열 개가 돼서 천이 돼!",
      look: { n: [0, 9, 9, 0], put: 2, q: ["990에 10을 더하면 뭘까?", "q990"], a: "1,000", opts: ["991", "1,000", "9,100"], over: "9,100", ok: ["맞아! 열 개씩 묶여 천이 됐어!", "r1000"] },
      duo: { L: ["999", [0, 9, 9, 9], "999"], R: ["990", [0, 9, 9, 0], "990"], win: -1, ghost: ["R", 3, 9], glow: ["L", 3], say: ["과자가 아홉 개 더 많아!", "d4"] } }
  ];
  const FULL = [null, ["백 칸이 열 개야! 톡 눌러 묶어 봐!", "full100"], ["십 칸이 열 개야! 톡 눌러 묶어 봐!", "full10"], ["일 칸이 열 개야! 톡 눌러 묶어 봐!", "full1"]];
  const ALSO = [null, ["백 칸도 열 개! 한 번 더 묶어 봐!", "hun2"], ["십 칸도 열 개! 또 묶어 봐!", "ten2"], null];
  let round = (parseInt(new URLSearchParams(location.search).get("r"), 10) || 1) - 1; // ?r=3 이면 셋째 판부터(검사용)
  if (!(round >= 0 && round < ROUNDS.length)) round = 0;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function px(v) { return Math.round(v * 10) / 10 + "px"; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }

  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다(after·heard 가 돌아오지 않는다)
  let scene = 0, cur = null;
  function enter(step, name) { scene++; cur = null; K.clear(step); msg.textContent = ""; K.scene.dataset.w29 = name; stage.classList.add("w29-stage", "w29-" + name); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 보여 준 결과를 읽을 시간. 움직임 줄임 화면에서도 그대로 준다
  function hold(ms, tok) { return new Promise(function (res) { setTimeout(function () { if (tok === scene) res(); }, ms); }); }
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); talkEnd = Date.now() + 7500; }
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
  // from 자리에서 지금 자리로 날아온다. base = 원래 transform
  function fly(n, from, ms, base) {
    if (calm || !n.animate) return wait(ms); const t = n.getBoundingClientRect(); if (!t.width) return wait(ms); base = base || "";
    return n.animate([{ transform: "translate(" + (from.left + from.width / 2 - t.left - t.width / 2) + "px," + (from.top + from.height / 2 - t.top - t.height / 2) + "px) " + base + " scale(" + from.width / t.width + ")" }, { transform: base || "none" }], { duration: ms, easing: "cubic-bezier(.35,.7,.4,1)" }).finished.catch(function () {});
  }

  /* 선반: 칸마다 물건이 두 개씩 다섯 줄로 아래부터 쌓이고, 위 띠에 그 칸의 수가 보인다 */
  function makePanel(n0) {
    const root = el("div", "w29-panel"), P = { root: root, items: [[], [], [], []], wins: [], digs: [], opened: false, tap: null };
    root.appendChild(img("art/w29-panel.webp", "w29-pimg", "등대 창고 선반"));
    const shutter = img("art/w29-shutter.webp", "w29-shutter", "");
    PLACE.forEach(function (p, i) {
      const cell = el("div", "w29-dig w29-c" + i), d = el("b", "", ""), w = el("div", "w29-win"); cell.style.left = PANEL.x[i] + "%"; cell.appendChild(el("span", "w29-lab", p)); cell.appendChild(d); root.appendChild(cell);
      w.style.left = PANEL.x[i] + "%"; w.setAttribute("role", "button"); w.tabIndex = 0; w.setAttribute("aria-label", p + " 칸");
      w.addEventListener("click", function () { if (P.tap) P.tap(i); }); w.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && P.tap) { e.preventDefault(); P.tap(i); } });
      if (i === 0) { const b = el("div", "w29-shut"); b.appendChild(shutter); w.appendChild(b); }
      root.appendChild(w); P.wins.push(w); P.digs.push(d);
    });
    function spot(node, i, k) { node.style.left = i === 0 ? "50%" : (k % 2 ? 74 : 26) + "%"; node.style.top = i === 0 ? "70%" : 100 - (Math.floor(k / 2) + 0.5) * 20 + "%"; node.style.zIndex = 2 + Math.floor(k / 2); }
    P.count = function (i) { return P.items[i].length; };
    P.write = function (i) {
      const c = P.count(i), d = P.digs[i]; d.textContent = i === 0 && !P.opened ? "" : String(c); d.parentNode.classList.toggle("w29-over", c > 9); again(d, "w29-bump");
      P.wins[i].classList.toggle("w29-full", c > 9); P.wins[i].setAttribute("aria-label", PLACE[i] + " 칸, " + THING[i] + " " + c + "개");
    };
    P.open = function () { P.opened = true; root.classList.add("w29-open"); };
    P.add = function (i, from, node) {
      const it = node || img(ART[i], "w29-it w29-" + KIND[i], ""); it.className = "w29-it w29-" + KIND[i]; it.removeAttribute("style"); spot(it, i, P.count(i)); P.items[i].push(it); P.wins[i].appendChild(it);
      P.wins[i].classList.add("w29-top"); const done = from ? fly(it, from, 340, "translate(-50%,-50%)") : Promise.resolve(); P.write(i);
      return done.then(function () { P.wins[i].classList.remove("w29-top"); if (from) again(it, "w29-land"); });
    };
    // 꽉 찬 칸 i 의 열 개가 가운데로 모여 윗자리 물건 하나가 되고, 왼쪽 칸으로 넘어간다. 넘어가기 전까지 그 자리에 남아 있다
    P.bundle = async function (i, tok, slow) {
      const w = P.wins[i], its = P.items[i], box = w.getBoundingClientRect(), up = img(ART[i - 1], "w29-it w29-up w29-" + KIND[i - 1], ""); w.classList.remove("w29-full"); w.classList.add("w29-top"); sfx("whirl", 0.5);
      if (!calm) its.forEach(function (n, k) { const r = n.getBoundingClientRect(); if (n.animate) n.animate([{ transform: "translate(-50%,-50%)" }, { transform: "translate(-50%,-50%) translate(" + (box.left + box.width / 2 - r.left - r.width / 2) + "px," + (box.top + box.height / 2 - r.top - r.height / 2) + "px) scale(.55)" }], { duration: 480, delay: k * 18, easing: "cubic-bezier(.5,0,.7,.4)", fill: "forwards" }); });
      await after(650, tok);
      its.forEach(function (n) { n.remove(); }); P.items[i] = []; up.style.left = "50%"; up.style.top = "50%"; w.appendChild(up); again(up, "w29-born"); sfx(i === 1 ? "thud" : "stamp", 0.8); sfx("note_marimba", 0.6); P.write(i);
      await after(slow ? 900 : 620, tok);
      if (i === 1) { P.open(); sfx("m_wood", 0.8); sfx("whooshbig", 0.45); await after(560, tok); }
      const from = up.getBoundingClientRect(); w.classList.remove("w29-top"); sfx("whoosh", 0.5);
      await P.add(i - 1, from, up); if (tok !== scene) return new Promise(function () {});
      sfx(i === 1 ? "boom" : "pop", i === 1 ? 0.5 : 0.8); if (i === 1) again(root, "w29-quake");
    };
    n0.forEach(function (c, i) { if (i === 0 && c) P.open(); for (let k = 0; k < c; k++) P.add(i); P.write(i); });
    return P;
  }

  /* 한 장면: 등대·선반·도우·로니·쟁반. 자리와 크기는 fit() 이 무대 크기로 정한다 */
  function makeRoom(n0, kind) {
    const root = el("div", "w29-room"), P = makePanel(n0), D = img(DOUGH.point, "why-dog w29-dough", "도우"), Rn = img(RON.run, "why-dog w29-ron", "로니"), tray = el("div", "w29-tray w29-k" + KIND[kind]);
    const L = makeLight(); root.appendChild(L.root); root.appendChild(P.root); root.appendChild(tray); root.appendChild(D); root.appendChild(Rn); stage.appendChild(root);
    const S = { P: P, D: D, Rn: Rn, tray: tray, L: L };
    S.fit = function () {
      const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
      const wide = W >= 640 || W > H * 1.7; let pw, dog, t, pxl, pyt;
      if (wide) {
        pw = Math.min(W * 0.62, H * PANEL.asp * 0.985); const side = (W - pw) / 2; dog = Math.min(side * 0.98, H * 0.66, 260); t = Math.min(side - dog * 0.5 - 14, H * 0.34, 128); pxl = side; pyt = (H - pw / PANEL.asp) / 2;
        put(D, side - dog - 2, H - dog, dog); const rw = dog * 0.5; put(Rn, W - rw - 2, H - rw, rw); put(tray, pxl + pw + (side - rw - t) / 2, H - t * 0.92 - 4, t, t * 0.92);
        const lh = Math.min(H * 0.98, side * 0.98 / 0.472); L.box(W - side / 2 - lh * 0.236, H - lh, lh, W);
      } else {
        dog = Math.min(W * 0.42, H * 0.31, 176); pw = Math.min(W, (H - dog - 70) * PANEL.asp); const ph = pw / PANEL.asp, rw = dog * 0.52; pxl = (W - pw) / 2; pyt = H - dog - ph - Math.min(10, H * 0.015);
        t = Math.min(W - dog - rw - 14, dog * 0.86, 116); put(D, 0, H - dog, dog); put(Rn, W - rw, H - rw, rw); put(tray, dog + (W - dog - rw - t) / 2, H - t * 0.92 - 4, t, t * 0.92);
        const lh = Math.min(pyt + ph * 0.4, W * 0.9); L.box(W * 0.76 - lh * 0.236, pyt + ph * 0.4 - lh, lh, W);
      }
      put(P.root, pxl, pyt, pw, pw / PANEL.asp); P.root.style.setProperty("--ww", px(pw * PANEL.w / 100)); P.root.style.setProperty("--wh", px(pw / PANEL.asp * PANEL.h / 100)); P.root.style.setProperty("--pw", px(pw)); tray.style.setProperty("--t", px(t));
    };
    S.dough = function (n) { D.src = DOUGH[n]; D.classList.toggle("cheer", n === "cheer"); };
    S.ron = function (n) { Rn.src = RON[n]; Rn.classList.toggle("cheer", n === "cheer"); Rn.classList.toggle("run", n === "run"); };
    cur = S; S.fit(); return S;
  }
  function put(n, x, y, w, h) { n.style.left = px(x); n.style.top = px(y); n.style.width = px(w); n.style.height = px(h || w); }
  function makeLight() {
    const root = el("div", "w29-light"), on = img("art/w29-light-on.webp", "w29-limg w29-lon", ""), b1 = img("art/w29-beam.webp", "w29-beam w29-b1", ""), b2 = img("art/w29-beam.webp", "w29-beam w29-b2", "");
    root.appendChild(img("art/w29-light-off.webp", "w29-limg", "등대")); root.appendChild(on); root.appendChild(b1); root.appendChild(b2);
    return { root: root, on: function () { root.classList.add("w29-lit"); K.scene.classList.add("w29-bright"); }, box: function (x, y, h, W) { put(root, x, y, h * 0.4724, h); root.style.setProperty("--beam", px(Math.max(h * 1.1, W * 0.75))); } };
  }
  function refit() { if (cur) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);

  /* 시작 화면과 말하기 화면: 등대가 뒤에 서고 앞에 도우·물건·로니 */
  function poster(lit, thing, dSrc, rSrc) {
    const root = el("div", "w29-room"), L = makeLight(), D = img(dSrc, "why-dog w29-dough", "도우"), Rn = img(rSrc, "why-dog w29-ron", "로니"), T = thing ? img(thing, "w29-thing", "천 상자 안에 백 상자 열 개") : null;
    root.appendChild(L.root); root.appendChild(D); if (T) root.appendChild(T); root.appendChild(Rn); stage.appendChild(root); if (lit) L.on();
    cur = { fit: function () {
      const W = root.clientWidth, H = root.clientHeight, gap = W >= 640 ? W * 0.03 : 2; if (!W || !H) return;
      const dog = Math.min(H * (T ? 0.62 : 0.6), W * (T ? 0.37 : 0.42), 300), rw = dog * 0.52, lh = Math.min(H, W * 1.1), tw = T ? Math.min(dog * 1.02, W - dog - rw - gap * 2) : lh * 0.36, all = dog + tw + rw + gap * 2, x = (W - all) / 2;
      put(D, x, H - dog, dog); put(Rn, x + dog + tw + gap * 2, H - rw, rw); if (T) { const th = Math.min(tw / 0.839, dog); put(T, x + dog + gap + (tw - th * 0.839) / 2, H - th - 2, th * 0.839, th); }
      const lx = T ? (W >= 640 ? Math.min(W - lh * 0.48, x + all + gap) : W * 0.72 - lh * 0.236) : x + dog + gap + tw / 2 - lh * 0.236; L.box(lx, H - lh, lh, W);
    } }; cur.fit();
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); K.scene.classList.remove("w29-bright"); const t = el("p", "why-title w29-title", "왜 그럴까?"); t.appendChild(el("b", "", R().title)); stage.appendChild(t);
    poster(false, null, DOUGH.point, RON.bring);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 물건을 제 칸에 넣고, 열 개가 된 칸을 눌러 묶는다. 묶음이 왼쪽으로 끝까지 번진다 */
  async function play() {
    const r = R(), tok = enter(0, "play"); K.scene.classList.remove("w29-bright"); const S = makeRoom(r.n, r.put), P = S.P, want = r.put;
    let left = r.times, held = null, ready = false, fullAt = 0, full = -1, chain = false, drag = null;
    function ask(i) { P.wins.forEach(function (w, k) { w.classList.toggle("w29-ask", k === i); }); }
    // 로니가 물건을 쟁반에 내려놓는다. 백 상자는 다섯 개가 한꺼번에 쌓여 있다
    async function deliver(first) {
      ready = false; const cookie = want === 3; S.ron(cookie ? "bring" : "run"); Rin(S.Rn); if (first) sfx("bark_roni", 0.5);
      await after(720, tok);
      for (let k = 0; k < (r.pile || 1); k++) { const b = img(ART[want], "w29-sup w29-" + KIND[want], THING[want]); b.draggable = false; S.tray.appendChild(b); bind(b); }
      if (cookie) fly(S.tray.lastChild, mouth(S.Rn), 260); S.ron("count"); sfx("pop2", 0.6); next();
    }
    function next() { held = S.tray.lastElementChild; if (held) held.classList.add("w29-live"); ready = !!held; ask(ready ? want : -1); }
    function nope() { if (held) again(held, "w29-nope"); sfx("poke", 0.5); }
    async function drop() {
      if (!ready || !held) return; ready = false; const b = held, from = b.getBoundingClientRect(); held = null; left--; ask(-1); b.remove();
      sfx("pop", 0.8); await P.add(want, from); if (tok !== scene) return;
      if (P.count(want) >= 10) { S.tray.classList.add("w29-done"); await after(260, tok); fill(want); return; }
      if (left > 0 && !r.pile) { const now = P.count(1) * 100 + P.count(2) * 10 + P.count(3); S.dough("point"); await deliver(false); say("이제 " + now + "! 하나 더 넣어 봐!", "nine"); return; }
      next();
    }
    // 칸 i 가 열 개. 숫자 자리에 10 이 들어가지 못해 삐져나오고, 아이가 그 칸을 눌러 묶는다
    function fill(i) {
      full = i; fullAt = Date.now(); S.dough("wow"); sfx("trampoline", 0.4); ask(i); const t = chain ? ALSO[i] : FULL[i]; say(t[0], t[1]); chain = true;
    }
    async function pack() {
      const i = full; full = -1; ask(-1); S.dough("point"); await P.bundle(i, tok);
      if (i > 1) { await after(240, tok); if (P.count(i - 1) >= 10) fill(i - 1); return; }
      // 깨닫는 순간: 반 박자 멈춘 뒤 새 칸의 천이 튄다
      await after(500, tok); P.wins[0].classList.add("w29-win-on"); again(P.items[0][0], "w29-born"); sfx("unlock", 0.8); sfx("fanfare", 0.55); burst(P.wins[0], 16, ART.slice(1)); S.dough("cheer"); S.ron("cheer");
      await heard(tok); say("백이 열 개라서 천이야!", "thousand"); await heard(tok);
      S.L.on(); sfx("light", 0.8); sfx("sparkle", 0.6); say("우와, 등대에 불이 켜졌어!", "light"); await heard(tok);
      button("눈으로 맞히기 →", "primary", look);
    }
    P.tap = function (i) {
      if (full >= 0) { if (i === full && (calm || Date.now() - fullAt > 600)) pack(); else { again(P.wins[full], "w29-hey"); sfx("poke", 0.4); } return; }
      if (ready && i === want) { drop(); return; }
      if (ready) { nope(); again(P.wins[want], "w29-hey"); } else { again(P.wins[i], "w29-hey"); sfx("poke", 0.3); }
    };
    function bind(b) {
      b.addEventListener("pointerdown", function (e) { if (b !== held || !ready) { again(b, "w29-nope"); sfx("poke", 0.4); return; } if (drag) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; try { b.setPointerCapture(e.pointerId); } catch (err) {} });
      b.addEventListener("pointermove", function (e) { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 9) return; drag.moved = true; b.classList.add("w29-drag"); b.style.translate = dx + "px " + dy + "px"; });
      function end(e, cancel) {
        if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; b.classList.remove("w29-drag");
        if (!g.moved) { if (!cancel) drop(); return; }
        const q = P.root.getBoundingClientRect(), i = Math.max(0, Math.min(3, Math.floor((e.clientX - q.left - q.width * 0.035) / (q.width * 0.2325)))), on = !cancel && e.clientX > q.left - 14 && e.clientX < q.right + 14 && e.clientY > q.top - 14 && e.clientY < q.bottom + 14;
        if (on && i === want) { drop(); return; }
        // 다른 칸이나 엉뚱한 곳: 통 하고 돌아오고, 제 칸이 손짓한다
        const from = b.getBoundingClientRect(); b.style.translate = ""; fly(b, from, 300); sfx("poke", 0.5); again(P.wins[want], "w29-hey");
      }
      b.addEventListener("pointerup", function (e) { end(e, false); }); b.addEventListener("pointercancel", function (e) { end(e, true); });
    }
    say(r.go[0], r.go[1]); await deliver(true);
  }
  function Rin(d) { again(d, "w29-in"); }
  // 로니가 문 과자의 자리(w29-ronnie-cookie.webp 안의 비율)
  function mouth(d) { const q = d.getBoundingClientRect(); return { left: q.left + q.width * 0.03, top: q.top + q.height * 0.49, width: q.width * 0.28, height: q.width * 0.26 }; }

  /* 2부: 넣어 보기 전에 눈으로. 틀리면 실제로 하나 넣어 넘치는 것을 보여 준 뒤 같은 물음을 다시 묻는다 */
  function look() {
    const r = R().look, tok = enter(1, "look"); K.scene.classList.remove("w29-bright"); let S = makeRoom(r.n, r.put), busy = false; const btns = [];
    function dress() { S.dough("think"); S.ron("count"); const b = img(ART[r.put], "w29-sup w29-" + KIND[r.put], THING[r.put]); S.tray.appendChild(b); S.P.tap = function () { btns.forEach(function (x) { if (!x.disabled) again(x, "w29-hey"); }); sfx("poke", 0.3); }; }
    async function demo(over) {
      const b = S.tray.firstElementChild, from = b.getBoundingClientRect(); b.remove(); S.tray.classList.add("w29-done"); sfx("pop", 0.8); await S.P.add(r.put, from); await after(500, tok);
      let first = true;
      for (let i = r.put; i > 0 && S.P.count(i) >= 10; i--) { S.dough("wow"); await hold(450, tok); if (first && over) { await heard(tok); say("한 칸에는 숫자를 딱 하나만!", "over"); await heard(tok); } first = false; await S.P.bundle(i, tok); await after(300, tok); }
    }
    dress(); say(r.q[0], r.q[1]);
    r.opts.forEach(function (o) {
      const b = button(o, "w29-opt", async function () {
        if (busy) return; busy = true; btns.forEach(function (x) { x.disabled = true; });
        if (o !== r.a) {
          b.dataset.wrong = "1"; S.dough("point"); say("하나 더 넣어서 같이 보자!", "hint"); await heard(tok); await demo(o === r.over); await heard(tok); await hold(1300, tok);
          stage.textContent = ""; S = makeRoom(r.n, r.put); dress(); say(r.q[0], r.q[1]); busy = false; btns.forEach(function (x) { x.disabled = x.dataset.wrong === "1"; }); return;
        }
        b.classList.add("w29-yes"); await demo(false); await after(350, tok); actions.textContent = "";
        S.dough("cheer"); S.ron("cheer"); sfx("correct", 0.7); burst(S.P.root, 12, ART.slice(1)); await heard(tok); say(r.ok[0], r.ok[1]); await heard(tok);
        button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3부: 두 더미 견주기 */
  function duo() {
    const r = R().duo, q = "누구 과자가 더 많을까?", tok = enter(2, "duo"); let A, B, busy = false; const btns = [];
    function card(c, dough) {
      const root = el("div", "w29-card"), head = el("div", "w29-head"), dog = img(dough ? DOUGH.sit : RON.count, "why-dog " + (dough ? "w29-dough" : "w29-ron"), dough ? "도우" : "로니"), tag = el("b", "w29-tag", c[0]), pile = el("div", "w29-pile"), g = [];
      head.appendChild(dog); head.appendChild(tag); root.appendChild(head); root.appendChild(pile);
      c[1].forEach(function (n, i) { const row = el("div", "w29-row w29-r" + i); g.push(row); if (!n) { row.classList.add("w29-none"); } for (let k = 0; k < n; k++) row.appendChild(img(ART[i], "w29-pc", "")); pile.appendChild(row); });
      return { root: root, dog: dog, tag: tag, g: g, c: c };
    }
    function build() { stage.textContent = ""; A = card(r.L, true); B = card(r.R, false); stage.appendChild(A.root); stage.appendChild(B.root); }
    // 백 상자 열 개는 천 상자 하나로 모이고, 모자란 만큼은 빈자리로 보인다
    async function show() {
      const m = [A, B].filter(function (x) { return x.c[1][1] === 10; });
      if (m.length) {
        const x = m[0], row = x.g[1], q = row.getBoundingClientRect(); sfx("whirl", 0.5);
        if (!calm) Array.prototype.forEach.call(row.children, function (n) { const t = n.getBoundingClientRect(); n.animate([{ transform: "none" }, { transform: "translate(" + (q.left + q.width / 2 - t.left - t.width / 2) + "px," + (q.top + q.height / 2 - t.top - t.height / 2) + "px) scale(.5)" }], { duration: 560, easing: "ease-in", fill: "forwards" }); });
        await after(620, tok); row.textContent = ""; row.classList.add("w29-none"); x.g[0].classList.remove("w29-none"); const b = img(ART[0], "w29-pc", ""); x.g[0].appendChild(b); again(b, "w29-pop"); sfx("thud", 0.8); sfx("note_marimba", 0.6);
      }
      if (r.ghost) { const c = r.ghost[0] === "L" ? A : B, row = c.g[r.ghost[1]]; row.classList.remove("w29-none"); for (let k = 0; k < r.ghost[2]; k++) row.appendChild(img(ART[r.ghost[1]], "w29-pc w29-ghost", "")); sfx("note_bell", 0.5); }
      if (r.glow) (r.glow[0] === "L" ? A : B).g[r.glow[1]].classList.add("w29-glow");
      [A, B].forEach(function (x) { if (x.tag.textContent !== x.c[2]) { x.tag.textContent = x.c[2]; again(x.tag, "w29-pop"); } });
      await hold(700, tok);
    }
    build(); say(q, "which");
    [["도우", -1], ["똑같아", 0], ["로니", 1]].forEach(function (c) {
      const b = button(c[0], "w29-opt", async function () {
        if (busy) return; busy = true; btns.forEach(function (x) { x.disabled = true; });
        if (c[1] !== r.win) {
          b.dataset.wrong = "1"; A.dog.src = DOUGH.think; say("둘 다 펼쳐서 같이 보자!", "show"); await heard(tok); await show(); await hold(1700, tok);
          build(); say(q, "which"); busy = false; btns.forEach(function (x) { x.disabled = x.dataset.wrong === "1"; }); return;
        }
        actions.textContent = ""; await show();
        if (r.win <= 0) { A.root.classList.add("win"); A.dog.src = DOUGH.cheer; A.dog.classList.add("cheer"); } if (r.win >= 0) { B.root.classList.add("win"); B.dog.src = RON.cheer; B.dog.classList.add("cheer"); }
        sfx("correct", 0.7); burst(r.win > 0 ? B.root : A.root, 10, ART.slice(1)); await heard(tok); say(r.say[0], r.say[1]); await heard(tok);
        button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R(); enter(3, "tell"); K.setEq(r.eq.map(function (t, i) { return i === r.eq.length - 1 ? [t, "ten"] : t; })); say("왜 천이 됐을까? 말해 줘!", "tell");
    poster(true, "art/num-thousand-open.webp", DOUGH.think, RON.count);
    const nw = el("div", "w29-nwrap"); nw.appendChild(el("p", "why-note w29-note", "어른에게: “" + r.why + "”라고 말하면 성공이에요.")); actions.appendChild(nw);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn w29-home", "지도로"); home.href = "./"; actions.appendChild(home);
  }

  intro();
})();
