/* 32주: 3단과 6단. 등대 창문의 왼쪽에는 전구가 한 줄에 3개씩 M줄 켜져 있다. 오른쪽 덧문을 밀어 열고 줄마다 3개씩 더 켜면
   줄 수는 그대로인데 한 줄이 6개가 되어 3 × M 이 두 번, 곧 6 × M 이 된다. 3개만 더하면 첫 줄만 켜지고 나머지 줄은 깜깜하다.
   순서: 만지기(덧문 밀기 → 줄마다 켜기) → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w32\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 32, voice: "voice/w32/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp", peek: "art/w27-dough-peek.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", count: "art/w23-ronnie-count.webp?v=2", peek: "art/w18-ronnie-peek.webp", cheer: "art/w15-ronnie-wow.webp" };
  const ON_L = "art/w32-bulb-y.webp", ON_R = "art/w32-bulb-m.webp", OFF = "art/w32-bulb-off.webp";
  const OPEN = 95;   // 덧문이 다 열린 각도
  // 한 판: play = 줄 수, look = [줄 수, 보기], duo = 견줄 것과 답(0 앞, 1 뒤, 2 같아)
  const ROUNDS = [
    { m: 2, look: 4, opts: [15, 18, 24], duo: { kind: "miss", m: 3, right: 0 } },
    { m: 4, look: 5, opts: [18, 30, 20], duo: { kind: "miss", m: 2, right: 1 } },
    { m: 3, look: 2, opts: [9, 12, 6], duo: { kind: "split", m: 4, right: 2 } },
    { m: 5, look: 3, opts: [18, 12, 15], duo: { kind: "fold", m: 4, right: 2 } }
  ];
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), [ON_L, ON_R, OFF, "art/w32-pane-l.webp", "art/w32-pane-r.webp", "art/w32-shutter.webp", "art/w32-handle.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function glow(n) { sceneBox.dataset.w32 = n; }   // 등대 밝기: 0 어둑 1 반쯤 2 두 배
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w32-eq"; stage.classList.add("w32-stage", "w32-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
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
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  // 식 줄: 왼쪽 3단 딱지, 오른쪽 6단(또는 지금 켜진 수) 딱지
  function chips(a, b, big) { eq.textContent = ""; eq.appendChild(el("span", "w32-chip l", a)); if (b) eq.appendChild(el("span", "w32-chip r" + (big ? " big" : ""), b)); }
  function mul(k, m) { return k + " × " + m + " = " + k * m; }

  /* 등대 창문. 줄마다 왼쪽 3칸 + 오른쪽 3칸.
     opt.right: "off" 꺼진 전구, "none" 전구 없음, "on" 켜짐 · opt.doors: 덧문 · opt.tags: 줄 이름표 · opt.half: 왼쪽 반쪽만 */
  function makeWin(m, opt) {
    const root = el("div", "w32-win" + (opt.half ? " half" : "") + (opt.tags ? " tags" : "") + (opt.head ? " head" : "")), box = el("div", "w32-box"), rows = []; root.appendChild(box);
    function half(cls, pane) { const h = el("div", "w32-half " + cls); h.appendChild(img(pane, "w32-pane")); return h; }
    for (let i = 0; i < m; i++) {
      const row = el("div", "w32-row"), L = half("l", "art/w32-pane-l.webp"), rr = { root: row, L: L, l: [], r: [], n: 0 }; row.style.setProperty("--i", i);
      for (let j = 0; j < 3; j++) { const b = img(ON_L, "w32-bulb on", "켜진 전구"); L.appendChild(b); rr.l.push(b); }
      L.classList.add("lit"); row.appendChild(L);
      if (!opt.half) { rr.R = half("r", "art/w32-pane-r.webp"); for (let j = 0; j < 3; j++) { const s = el("i", "w32-spot"); rr.R.appendChild(s); if (opt.right !== "none") { const b = img(OFF, "w32-bulb", "꺼진 전구"); s.appendChild(b); rr.r.push(b); } } row.appendChild(rr.R); }
      if (opt.tags) { rr.tag = el("b", "w32-tag", "3개"); row.appendChild(rr.tag); }
      box.appendChild(row); rows.push(rr);
    }
    const W = { root: root, box: box, rows: rows, m: m, tiles: [], open: 0, h: 1.1 };
    if (opt.doors) {
      const d = el("div", "w32-doors"); W.doors = d; box.appendChild(d);
      for (let i = 0; i < m; i++) { const t = el("div", "w32-leaf"); t.appendChild(img("art/w32-shutter.webp", "w32-shut")); d.appendChild(t); W.tiles.push(t); }
      const h = el("div", "w32-leaf w32-hold"); h.appendChild(img("art/w32-handle.webp", "w32-handle", "덧문 손잡이")); d.appendChild(h); W.tiles.push(h);
    }
    W.angle = function (deg, only) { W.tiles.forEach(function (t, i) { if (only != null && i !== only) return; t.style.setProperty("--a", deg.toFixed(1) + "deg"); t.classList.toggle("open", deg > 90); }); };
    // 한 줄의 오른쪽에 전구 n개를 켠다
    W.light = function (i, n) {
      const q = rows[i]; n = n == null ? 3 : n; if (q.n >= n) return false;
      if (!q.r.length) q.R.querySelectorAll(".w32-spot").forEach(function (s) { const b = img(OFF, "w32-bulb", ""); s.appendChild(b); q.r.push(b); });
      q.r.forEach(function (b, j) { if (j >= n || j < q.n) return; b.src = ON_R; b.alt = "켜진 전구"; b.classList.add("on"); b.style.setProperty("--j", j); again(b, "pop"); });
      q.n = n; q.R.classList.add("lit"); if (q.tag) { q.tag.textContent = 3 + n + "개"; q.tag.classList.toggle("six", n === 3); again(q.tag, "w32-in"); } return true;
    };
    W.count = function () { return rows.reduce(function (s, q) { return s + q.l.length + q.n; }, 0); };
    if (opt.right === "on") rows.forEach(function (q, i) { W.light(i); });
    W.need = function () { return [(opt.half && !opt.wide ? 3.3 : 6.6) + .4 + (opt.tags ? 1.2 : 0) + (opt.doors ? .5 : 0) + (opt.split ? .6 : 0), m * W.h + .4 + (opt.head ? .95 : 0)]; };   // 가로·세로가 전구 몇 개 폭인지
    W.size = function (u) { root.style.setProperty("--u", px(u)); root.style.setProperty("--h", W.h.toFixed(3)); };
    // 줄 높이(전구 폭의 몇 배): 자리가 남으면 줄을 키운다
    W.tall = function (u, H, max) { W.h = Math.max(1.1, Math.min(max, ((H / u) - .4 - (opt.head ? .95 : 0)) / m)); return W.need(); };
    // 위쪽 이름표: 왼쪽·오른쪽 수가 가운데서 하나로 만난다
    W.head = function (a, b) { const l = el("b", "w32-sum l", a), r = el("b", "w32-sum r", b); box.appendChild(l); box.appendChild(r); return { meet: function (t) { l.classList.add("go"); r.classList.add("go"); return wait(330).then(function () { l.remove(); r.remove(); const c = el("b", "w32-sum c", t); box.appendChild(c); return c; }); } }; };
    return W;
  }
  function pose(d, set, name) { if (d.dataset.pose === name) return; d.dataset.pose = name; d.src = set[name]; d.classList.toggle("cheer", name === "cheer"); }

  // 내용물은 떠 있어서(absolute) 무대 크기를 바꾸지 않는다. 몇 px 차이로는 다시 맞추지 않는다(덜컥거림 방지)
  let last = [0, 0];
  function size() { return (last = [stage.clientWidth, stage.clientHeight]); }
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  function dogs(root) {
    const d = img(DOUGH.sit, "why-dog w32-dough", "도우"), r = img(RON.sit, "why-dog small w32-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r);
    return { dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, put: function (D, xl, xr, H) { const q = D / 1.95; d.style.width = d.style.height = px(D); r.style.width = r.style.height = px(q); d.style.left = px(xl); r.style.left = px(xr - q); d.style.top = px(H - D); r.style.top = px(H - q); } };
  }

  /* 창문 하나짜리 장면 */
  function makeRoom(m, opt) {
    const root = el("div", "w32-room"), P = makeWin(m, opt); root.appendChild(P.root); P.room = root; P.dogs = dogs(root); if (opt.title) root.appendChild(opt.title); stage.appendChild(root);
    P.fit = function () {
      P.h = 1.1; const z = size(), W = z[0], H = z[1], wide = W >= 640; let need = P.need(), u, D, x, y;
      if (wide) {
        // 아래 10px 은 비우고, 열린 덧문 끝이 내려오는 만큼(foot)도 남긴다. 눕힌 휴대폰의 긴 판(long)은 단추 자리를 오른쪽에 둔다
        const long = opt.long && H < 340, foot = opt.doors && !long ? .25 : 0, A = H - 10; D = Math.min(H * .74, W * .235, 280); const q = D / 1.95; let room = W - D - (long ? Math.max(q, 190) : q) - 36, B = A;
        u = Math.min(room / need[0], A / (need[1] + foot), 112);
        // 줄이 적으면 로니 머리 위까지 창문을 넓힌다
        const u2 = Math.min((W - D - 46) / need[0], (A - q) / (need[1] + foot), 112); let low = !long && u2 > u * 1.04; if (low) { u = u2; room = W - D - 46; B = A - q; }
        if (long && u * 1.1 < 45) u = Math.min(u, (A - 45 * m) / (need[1] - m * 1.1));   // 누르는 줄은 44px 이상
        need = P.tall(u, B - foot * u, long ? 1.6 : 1.42);
        x = D + 18 + (room - need[0] * u) / 2; y = Math.max(0, (B - (need[1] + foot) * u) * .5); P.dogs.put(D, Math.max(4, x - D - 26), Math.min(W - 4, x + need[0] * u + (low ? q * .2 : q + 34)), H);
      } else {
        const lo = Math.max(92, Math.min(H * .27, 170)); u = Math.min((W - 6) / need[0], (H - lo - 6) / need[1], 92); need = P.tall(u, H - lo - 6, 1.42); D = Math.min(H - need[1] * u - 8, W * .56, 230);
        x = (W - need[0] * u) / 2; y = Math.max(0, (H - D - need[1] * u) * .55); P.dogs.put(D, W * .04, W * .95, H);
      }
      P.size(u); P.u = u; P.root.style.left = px(x); P.root.style.top = px(y); P.root.style.width = px(need[0] * u); P.root.style.height = px(need[1] * u);
      if (opt.fit) opt.fit();
    };
    P.on = null; root.addEventListener("pointerdown", function (e) { if (P.on && e.isPrimary !== false) P.on(e); });
    P.nudge = function () { again(P.root, "w32-nudge"); sfx("poke", 0.4); };
    cur = P; P.fit(); return P;
  }
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }
  function rowAt(P, e) { return P.rows.findIndex(function (q) { return inside(q.R, e, 0) || inside(q.L, e, 0) || inside(q.tag || q.R, e, 6); }); }
  function twinkle(P, e) { const i = rowAt(P, e); if (i < 0) { P.nudge(); return; } P.rows[i].l.concat(P.rows[i].r).forEach(function (b, j) { if (b.classList.contains("on")) { b.style.setProperty("--j", j); again(b, "pop"); } }); sfx("m_glass", 0.4); }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const m = R().m, title = el("p", "why-title w32-title", "왜 그럴까?"); enter(-1, "intro"); glow(0); title.appendChild(el("b", "", "3단과 6단"));
    const P = makeRoom(m, { doors: true, right: "off", head: window.innerHeight < 480, title: title, fit: function () { const s = sceneBox.getBoundingClientRect(), g = stage.getBoundingClientRect(); title.style.top = px(s.top - g.top + 12); } });
    P.dogs.dough("point"); P.dogs.ron("count"); P.doors.classList.add("hint"); P.on = function (e) { if (inside(P.doors, e, 0)) P.nudge(); else twinkle(P, e); };
    button("시작!", "primary", function () { sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 — 덧문을 오른쪽으로 밀어 열고, 줄마다 톡 눌러 3개씩 더 켠다 */
  function play() {
    const m = R().m, tok = enter(0, "play"), long = m > 3; stage.classList.toggle("w32-long", long); const P = makeRoom(m, { doors: true, right: "off", tags: true, head: true, long: long });
    let phase = "wait", drag = null, taps = 0, sweep = false, told = 0; glow(0);
    chips(mul(3, m)); say("등대 창문에 불이 켜졌어!", "start"); sfx("light", 0.5); P.dogs.ron("peek"); P.rows.forEach(function (q, i) { q.l.forEach(function (b, j) { b.style.setProperty("--j", i * 1.5 + j); again(b, "pop"); }); });
    rest(500, tok).then(function () { if (phase !== "wait") return; phase = "door"; P.doors.classList.add("hint"); P.dogs.dough("point"); P.dogs.ron("count"); say("덧문을 옆으로 밀어 봐!", "push"); });
    function turn(dx) { const f = Math.max(0, Math.min(1, dx / (P.u * 3))); P.open = f; P.angle(f >= 1 ? OPEN : Math.acos(1 - f) * 57.3 * 1.12); }
    async function opened() {
      phase = "opening"; P.room.classList.remove("w32-hand"); P.angle(OPEN); sfx("unlock", 0.8); P.dogs.dough("wow"); P.dogs.ron("sit"); await after(600, tok);
      phase = "rows"; P.root.classList.add("w32-ask"); chips(mul(3, m), "전구 " + 3 * m + "개"); say("줄마다 3개씩 더! 톡톡 켜 봐!", "more");
    }
    function light(i) {
      if (i < 0 || !P.light(i)) return false; const n = P.count(); sfx("note_marimba", 0.8); sfx("light", 0.35); P.rows[i].root.classList.add("done"); chips(mul(3, m), "전구 " + n + "개"); P.dogs.dough("point");
      if (n === 6 * m) win(); return true;
    }
    P.on = function (e) {
      if (phase === "wait" || phase === "opening") { P.nudge(); return; }
      if (phase === "door") { if (!inside(P.doors, e, 14)) { P.nudge(); return; } e.preventDefault(); drag = { id: e.pointerId, x: e.clientX, far: 0 }; P.doors.classList.remove("hint"); P.room.classList.add("w32-hand"); sfx("tick", 0.5); try { P.room.setPointerCapture(e.pointerId); } catch (x) {} return; }
      if (phase === "rows") { sweep = true; if (!light(rowAt(P, e))) twinkle(P, e); return; }
      twinkle(P, e);
    };
    P.room.addEventListener("pointermove", function (e) { if (drag && e.pointerId === drag.id) { const dx = e.clientX - drag.x; drag.far = Math.max(drag.far, Math.abs(dx)); turn(dx); } else if (sweep && phase === "rows" && e.buttons) light(rowAt(P, e)); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) {
      P.room.addEventListener(t, function (e) {
        sweep = false; if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; if (phase !== "door") return;
        if (t === "pointerup" && P.open >= .5) { opened(); return; }
        // 덜 밀었거나 톡 눌렀을 때: 살짝 열렸다 닫힌다. 세 번이면 도와준다
        P.room.classList.remove("w32-hand"); taps++; if (taps >= 3) { opened(); return; }
        if (g.far < 8) P.angle(38); sfx("m_wood", 0.6); setTimeout(function () { if (tok === scene && phase === "door" && !drag) { P.angle(0); P.open = 0; P.doors.classList.add("hint"); } }, g.far < 8 ? 380 : 60);
        const my = ++told; heard(tok).then(function () { if (phase === "door" && !drag && my === told) say("조금만 더 밀어 봐!", "bit"); });
      });
    });
    // 깨닫는 순간: 반 박자 멈춤 → 왼쪽 수와 오른쪽 수가 가운데서 만난다 → 등대가 환해진다
    async function win() {
      phase = "done"; P.root.classList.remove("w32-ask"); P.dogs.dough("wow"); P.dogs.ron("sit"); await rest(550, tok);
      const h = P.head(3 * m + "개", 3 * m + "개"); sfx("pop", 0.7); say(3 * m + " 더하기 " + K.josa(3 * m, "은 ", "는 ") + 6 * m + "개야!", "sum" + 6 * m); await after(1000, tok);
      await h.meet(6 * m + "개"); if (tok !== scene) return; chips(mul(3, m), mul(6, m), true); glow(2); P.root.classList.add("w32-bright"); sfx("fanfare", 0.5); burst(P.box, 14, [ON_L, ON_R]); P.dogs.dough("cheer"); P.dogs.ron("cheer");
      await rest(1100, tok); say("줄 수는 그대로, 전구는 두 배!", "twice"); for (let i = 0; i < m; i++) { again(P.rows[i].tag, "w32-in"); again(P.rows[i].root, "w32-beat"); sfx("note_bell", 0.4); await after(330, tok); }
      await rest(200, tok); button("눈으로 맞히기 →", "primary", look);
    }
  }

  /* 2: 눈으로 맞히기 — 3단을 보고 6단 맞히기 */
  function look() {
    const r = R(), m = r.look, tok = enter(1, "look"), P = makeRoom(m, { doors: true, right: "off", tags: true, head: true }), ask = "6 × " + K.josa(m, "은", "는") + " 전구 몇 개?";
    let busy = false; const btns = []; glow(0); chips(mul(3, m), "6 × " + m + " = ?"); say(ask, "ask" + m); P.dogs.dough("think"); P.dogs.ron("peek");
    P.on = function (e) { if (!P.open && inside(P.doors, e, 0)) P.nudge(); else twinkle(P, e); };
    r.opts.forEach(function (v) {
      const b = button(v + "개", "", async function () {
        if (busy) return; busy = true;
        if (v !== 6 * m) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w32-dim"); }); P.dogs.dough("point"); if (P.open) reset(); await after(300, tok);
          // 고른 수만큼만 켜 본다: 3단보다 더 고른 수가 앞줄부터 켜지고 나머지 줄은 깜깜하다
          let more = v - 3 * m; for (let i = 0; i < m; i++) { P.angle(OPEN, i); if (more > 0) { sfx("whiff", 0.4); await after(420, tok); P.light(i, Math.min(3, more)); more -= 3; sfx("note_marimba", 0.7); await after(420, tok); } }
          P.tiles[m].style.setProperty("--a", OPEN + "deg"); P.tiles[m].classList.add("open"); P.open = 1; sfx("m_hollow", 0.6); P.root.classList.add("w32-ask"); P.dogs.ron("sit"); await heard(tok); say("아직 깜깜한 줄이 있어!", "dark"); await rest(1300, tok);
          say("줄마다 3개씩 더 켜야 해!", "each"); for (let i = 0; i < m; i++) { if (P.light(i)) { sfx("note_marimba", 0.7); await after(480, tok); } } P.root.classList.remove("w32-ask"); await rest(700, tok);
          busy = false; say(ask, "ask" + m); P.dogs.dough("think"); btns.forEach(function (x) { x.classList.remove("w32-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); await heard(tok);
        if (!P.open) { P.angle(OPEN); P.open = 1; sfx("unlock", 0.6); P.dogs.dough("wow"); await after(600, tok); for (let i = 0; i < m; i++) { P.light(i); sfx("note_marimba", 0.7); await after(260, tok); } }
        say("맞아! 왼쪽만큼 오른쪽에도 있어!", "right"); const h = P.head(3 * m + "개", 3 * m + "개"); await after(900, tok); await h.meet(6 * m + "개"); if (tok !== scene) return;
        chips(mul(3, m), mul(6, m), true); glow(2); P.root.classList.add("w32-bright"); P.dogs.dough("cheer"); P.dogs.ron("cheer"); sfx("sparkle", 0.7); burst(P.box, 12, [ON_L, ON_R]); await rest(1000, tok); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
    function reset() { P.rows.forEach(function (q) { q.n = 0; q.R.classList.remove("lit"); q.tag.textContent = "3개"; q.tag.classList.remove("six"); q.r.forEach(function (x) { x.src = OFF; x.classList.remove("on", "pop"); }); }); }
  }

  /* 3: 견주기 — 전구가 더 많은 쪽은? */
  function duo() {
    const q = R().duo, m = q.m, tok = enter(2, "duo"), root = el("div", "w32-room w32-two"), six = { label: "6 × " + (q.kind === "fold" ? 2 : m), win: makeWin(q.kind === "fold" ? 2 : m, { right: "on" }) }; glow(1);
    six.sum = six.win.count(); let other;
    if (q.kind === "miss") { const w = makeWin(m, { right: "none" }); w.light(0); other = { label: "3 × " + m + "에 3개 더", win: w }; }
    else if (q.kind === "split") { other = { label: 3 * m + "개와 " + 3 * m + "개", win: makeWin(m, { right: "on", split: true }) }; other.win.root.classList.add("split"); }
    else { other = { label: "3 × " + m, win: makeWin(m, { half: true, wide: true }) }; other.win.root.classList.add("fold"); }
    other.sum = other.win.count(); const L = q.right === 1 ? [other, six] : [six, other], D = dogs(root), btns = [];
    L.forEach(function (c) { c.root = el("div", "w32-card"); c.name = el("p", "w32-name", c.label); c.root.appendChild(c.name); c.root.appendChild(c.win.root); root.appendChild(c.root); });
    stage.appendChild(root); D.dough("think"); D.ron("peek"); cur = { fit: fit };
    function fit() {
      const z = size(), W = z[0], H = z[1], wide = W >= 640, nm = wide ? 44 : 30, gap = wide ? 16 : 8; let u, dH, cw, ch; L.forEach(function (c) { c.win.h = 1.1; }); let n = L.map(function (c) { return c.win.need(); });
      if (wide) {
        // 넓은 화면: 카드 둘 옆으로, 강아지는 양 끝(키가 모자라면) 또는 아래
        const side = H < 300; dH = side ? H * .62 : Math.min(H * .36, 200); const sx = side ? dH * 1.55 + 20 : 0; cw = (W - sx - gap) / 2; ch = side ? H - 2 : H - dH - 8;
        u = Math.min((cw - 20) / Math.max(n[0][0], n[1][0]), (ch - nm - 16) / Math.max(n[0][1], n[1][1]), 100); const k = Math.min.apply(null, L.map(function (c) { c.win.tall(u, ch - nm - 16, 1.42); return c.win.h; })); n = L.map(function (c) { c.win.h = k; return c.win.need(); });
        L.forEach(function (c, i) { put(c, (side ? dH + 10 : 0) + i * (cw + gap), 0, cw, ch, n[i], u, nm); }); if (side) D.put(dH, 0, W, H); else D.put(dH - 8, W * .3, W * .68, H - 8);
      } else {
        cw = W; dH = Math.max(76, Math.min(H * .2, 150)); const A = H - dH - 6 - gap - nm * 2 - 24; u = Math.min((W - 20) / Math.max(n[0][0], n[1][0]), A / (n[0][1] + n[1][1]), 64); const k = Math.max(1.1, Math.min(1.42, (A / u - .8) / (L[0].win.m + L[1].win.m))); n = L.map(function (c) { c.win.h = k; return c.win.need(); });
        dH = Math.min(150, H - (n[0][1] + n[1][1]) * u - nm * 2 - 24 - gap - 6); let y = 0; L.forEach(function (c, i) { const h = n[i][1] * u + nm + 12; put(c, 0, y, W, h, n[i], u, nm); y += h + gap; }); D.put(dH, W * .14, W * .86, H);
      }
    }
    function put(c, x, y, w, h, n, u, nm) { const s = c.root.style; s.left = px(x); s.top = px(y); s.width = px(w); s.height = px(h); const r = c.win.root.style; c.win.size(u); r.width = px(n[0] * u); r.height = px(n[1] * u); r.left = px((w - n[0] * u) / 2); r.top = px(nm + (h - nm - 6 - n[1] * u) / 2); }
    fit();
    const ask = "전구가 더 많은 쪽은?"; let busy = false; say(ask, "which");
    root.addEventListener("pointerdown", function (e) { L.forEach(function (c) { if (inside(c.root, e, 0)) { again(c.win.root, "w32-nudge"); sfx("m_glass", 0.35); } }); });
    // 여섯 개씩 짝지어 맞춰 본다
    async function pair() {
      const G = L.map(function (c) { const a = c.win.rows.map(function (r) { return r.l.concat(r.r.filter(function (b) { return b.classList.contains("on"); })); }); if (!c.win.root.classList.contains("fold")) return a; const o = []; for (let i = 0; i < a.length; i += 2) o.push(a[i].concat(a[i + 1])); return o; });
      root.classList.add("w32-pair");
      for (let i = 0; i < Math.max(G[0].length, G[1].length); i++) {
        L.forEach(function (c, k) { (G[k][i] || []).forEach(function (b) { b.classList.add("hi"); }); const rr = c.win.rows[i]; if (rr && rr.R && !rr.n) { rr.R.classList.add("miss"); } });
        const gapRow = L.some(function (c) { const x = c.win.rows[i]; return x && x.R && !x.n; }); sfx(gapRow ? "m_hollow" : "note_marimba", 0.7); await after(900, tok);
      }
      await after(500, tok); root.classList.remove("w32-pair"); root.querySelectorAll(".hi").forEach(function (b) { b.classList.remove("hi"); });
    }
    L.map(function (c) { return c.label; }).concat("같아").forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) return; busy = true;
        if (i !== q.right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w32-dim"); }); say("나란히 놓고 맞춰 보자!", "pair"); D.dough("point"); D.ron("count"); await after(500, tok); await pair(); await rest(500, tok);
          busy = false; say(ask, "which"); D.dough("think"); btns.forEach(function (x) { x.classList.remove("w32-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); await heard(tok);
        const w = other.win.root;
        if (q.kind === "miss") { other.win.rows.forEach(function (r) { if (!r.n) r.R.classList.add("miss"); }); say("줄마다 더 켜진 쪽이 많아!", "every"); six.root.classList.add("win"); }
        else if (q.kind === "split") { say("둘로 나눠도 수는 똑같아!", "split"); await after(700, tok); w.classList.add("join"); sfx("whoosh", 0.5); await after(700, tok); L.forEach(function (c) { c.root.classList.add("win"); }); }
        else { say("3개씩 두 줄은 한 줄에 6개!", "fold"); await after(600, tok); w.classList.add("join"); sfx("whoosh", 0.5); await after(900, tok); L.forEach(function (c) { c.root.classList.add("win"); }); }
        L.forEach(function (c) { const t = el("b", "w32-cnt", c.sum + "개"); c.name.appendChild(t); again(t, "w32-in"); }); glow(2); D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(q.right === 1 ? L[1].root : L[0].root, 10, [ON_L, ON_R]);
        await rest(1100, tok); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 덧문을 톡 누르면 닫혔다 열려 3단과 6단을 다시 볼 수 있다 */
  function tell() {
    const m = R().m; enter(3, "say"); glow(2); const P = makeRoom(m, { doors: true, right: "on", tags: true }); let open = true;
    P.angle(OPEN); P.root.classList.add("w32-bright"); P.dogs.dough("think"); P.dogs.ron("count"); chips(mul(3, m), mul(6, m)); say("왜 그럴까? 말해 줘!", "tell");
    P.on = function (e) {
      if (!P.rows.some(function (q) { return inside(q.R, e, 8); })) { twinkle(P, e); return; }
      open = !open; P.angle(open ? OPEN : 0); sfx(open ? "unlock" : "m_wood", 0.6); glow(open ? 2 : 0); eq.lastChild.classList.toggle("off", !open); P.rows.forEach(function (q) { q.tag.textContent = open ? "6개" : "3개"; q.tag.classList.toggle("six", open); });
    };
    actions.appendChild(el("p", "why-note w32-note", "어른에게: “줄마다 3개씩 더 있으니까 6단은 3단의 두 배야!”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const a = el("a", "why-btn w32-map", "지도로"); a.href = "./"; actions.appendChild(a); K.finish(); P.fit();
  }

  intro();
})();
