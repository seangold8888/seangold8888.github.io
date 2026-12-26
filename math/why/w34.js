/* 34주: 7단과 9단. 앞의 두 판은 9단: 한 줄에 10개씩 놓인 과자에서 줄마다 로니가 맨 끝 하나를 물고 간다. 빠진 과자 수 = 줄 수.
   뒤의 두 판은 7단: 도우가 한 줄에 5개, 로니가 같은 줄에 2개. 줄마다 로니의 2개를 붙이면 한 줄이 7개.
   틀리면 고른 수가 되는 모습(한 줄만 뺀 것, 너무 많이 뺀 것, 덜 붙인 것)을 보여 주고 나머지 줄이 "나도!" 하고 부른다.
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w34\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 34, voice: "voice/w34/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp", shell: "art/w31-dough-shell.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", count: "art/w23-ronnie-count.webp?v=2", peek: "art/w18-ronnie-peek.webp", cheer: "art/w15-ronnie-wow.webp", run: "art/ronnie-run.webp", bite: "art/w29-ronnie-cookie.webp", push: "art/w24-ronnie-push.webp" };
  const COOKIE = "art/w20-heart.webp", BLUE = "art/shell-blue.webp", PINK = "art/shell-pink.webp", DENT = "art/w27-dent.webp";
  /* 두 무대의 다른 점. 9단(c)은 10개에서 하나씩 빼고, 7단(s)은 5개에 두 개씩 붙인다 */
  const KIND = {
    c: { name: "c", item: "과자", cols: 10, from: 10, to: 9, step: 1, bits: [COOKIE], who: "과자가", start: ["과자가 한 줄에 10개씩 있어!", "c_start"], tap: ["줄을 톡 누르면 로니가 하나 가져가!", "c_tap"], me: ["나도! 줄마다 하나씩 빼야 해!", "c_me"], far: ["너무 많이 뺐어! 줄마다 하나만!", "c_many"], why: ["줄마다 하나씩 빼면 9단이야!", "c_why"], right: ["맞아! 줄마다 하나씩 뺐어!", "c_right"],
      sum: function (m) { return 10 * m + "개에서 " + m + "개를 빼면 " + 9 * m + "개야!"; }, heads: function (m) { return [10 * m + "개", "−" + m + "개", 9 * m + "개"]; }, note: "10개에서 줄마다 하나씩 빼면 9단이야!" },
    s: { name: "s", item: "조개", cols: 7, from: 5, to: 7, step: 2, bits: [BLUE, PINK], who: "조개가", start: ["도우가 조개를 5개씩 놓았어!", "s_start"], tap: ["줄마다 로니의 조개를 2개씩 붙여 줘!", "s_tap"], me: ["나도! 줄마다 2개씩 붙여야 해!", "s_me"], far: ["아직 빈자리가 있어! 2개씩이야!", "s_few"], why: ["5단이랑 2단을 더하면 7단이야!", "s_why"], right: ["맞아! 줄마다 2개씩 붙였어!", "s_right"],
      sum: function (m) { return 5 * m + "개에 " + 2 * m + "개를 더하면 " + 7 * m + "개야!"; }, heads: function (m) { return [5 * m + "개", "+" + 2 * m + "개", 7 * m + "개"]; }, note: "5단이랑 2단을 더하면 7단이야!" }
  };
  /* 한 판: m = 만지는 줄 수, look = 눈으로 볼 줄 수, duo = 견줄 두 쪽(한 줄에 cols 자리, 줄마다 몇 개)과 답(0 앞, 1 뒤, 2 같아) */
  const ROUNDS = [
    { k: "c", m: 3, look: 5, opts: [49, 45, 40], duo: { L: ["9 × 3", 9, [9, 9, 9]], R: ["7 × 4", 7, [7, 7, 7, 7]], right: 1 } },
    { k: "c", m: 5, look: 3, opts: [21, 29, 27], duo: { L: ["9 × 5", 9, [9, 9, 9, 9, 9]], R: ["50개에서 5개 빼기", 10, [10, 10, 10, 10, 5]], right: 2 } },
    { k: "s", m: 3, look: 4, opts: [28, 22, 24], duo: { L: ["7 × 3", 7, [7, 7, 7]], R: ["5 × 4", 5, [5, 5, 5, 5]], right: 0 } },
    { k: "s", m: 4, look: 3, opts: [17, 21, 18], duo: { L: ["7 × 4", 7, [7, 7, 7, 7]], R: ["20개에 2개 더", 7, [7, 5, 5, 5]], right: 0 } }
  ];
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), [COOKIE, BLUE, PINK, DENT, "art/w31-loop5.webp", "art/w31-loop2.webp", "art/w05-board.webp", "art/w31-road.webp", "art/w25-plate-r.webp", "art/bg-beach.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  const MID = { c: .3, s: 0 };   // 과자는 다섯 개마다 조금 띄운다(5개와 5개가 한눈에 보이게)
  function px(n) { return n.toFixed(1) + "px"; }
  function mul(k, m) { return k + " × " + m + " = " + k * m; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w34-eq"; sceneBox.dataset.w34 = R().k; stage.classList.add("w34-stage", "w34-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  let talkEnd = 0;   // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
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
  function chips(a, b, big) {
    // 수만 바뀌면 딱지를 새로 만들지 않고 글만 바꾼다(셀 때마다 깜박이지 않게)
    const c = eq.children; if (b && !big && c.length === 2 && c[0].textContent === a && !c[1].classList.contains("big")) { if (c[1].textContent !== b) { c[1].textContent = b; again(c[1], "w34-in"); } return; }
    eq.textContent = ""; eq.appendChild(el("span", "w34-chip l", a)); if (b) eq.appendChild(el("span", "w34-chip r" + (big ? " big" : ""), b));
  }
  function center(n) { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; }
  // 물건이 앞자리에서 새 자리로 날아온다
  function fly(n, from) {
    if (calm || !n.animate) return; const to = center(n), dx = from[0] - to[0], dy = from[1] - to[1], z = from[2] / (to[2] || 1);
    n.classList.add("fly"); n.animate([{ translate: px(dx) + " " + px(dy), scale: z }, { translate: px(dx * .45) + " " + px(dy * .45 - 26), scale: 1.12, offset: .55 }, { translate: "0 0", scale: 1 }], { duration: 380, easing: "ease-in-out" }).onfinish = function () { n.classList.remove("fly"); };
  }
  function pose(d, set, name) { if (d.dataset.pose === name) return; d.dataset.pose = name; d.src = set[name]; d.classList.toggle("cheer", name === "cheer"); }

  /* 줄 하나. have = 놓인 수. 과자는 칸마다 하나, 조개는 파란 5개(파란 줄) + 분홍 2개(빨간 줄) */
  function makeRow(kind, cols, have) {
    const row = el("div", "w34-row" + (MID[kind] ? " w34-five" : "")), cells = [], q = { root: row, cells: cells, items: [], pair: null, done: false };
    for (let j = 0; j < cols; j++) {
      const c = el("i", "w34-cell"); if (kind === "s") c.appendChild(img(DENT, "w34-dent"));
      if (j < have && (kind === "c" || j < 5)) { const it = img(kind === "c" ? COOKIE : BLUE, "w34-it", kind === "c" ? "과자" : "조개"); c.appendChild(it); q.items.push(it); }
      row.appendChild(c); cells.push(c);
    }
    if (kind === "s") { row.appendChild(img("art/w31-loop5.webp", "w34-loop5")); if (have > 5) setPair(q, makePair()); }
    return q;
  }
  function makePair() { const p = el("div", "w34-pair"); p.appendChild(img(PINK, "w34-it", "조개")); p.appendChild(img(PINK, "w34-it", "조개")); p.appendChild(img("art/w31-loop2.webp", "w34-loop2")); return p; }
  function setPair(q, p) { q.pair = p; q.root.appendChild(p); }
  function rowItems(q) { return q.items.filter(function (n) { return q.root.contains(n); }).concat(q.pair ? Array.from(q.pair.querySelectorAll(".w34-it")).filter(function (n, i) { return !(i && q.pair.classList.contains("half")); }) : []); }

  // 내용물은 떠 있어서(absolute) 무대 크기를 바꾸지 않는다. 몇 px 차이로는 다시 맞추지 않는다(덜컥거림 방지)
  let last = [0, 0];
  function size() { return (last = [stage.clientWidth, stage.clientHeight]); }
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) cur.fit(); }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  function dogs(root) {
    const d = img(DOUGH.sit, "why-dog w34-dough", "도우"), r = img(RON.sit, "why-dog small w34-ron", "로니"); d.dataset.pose = r.dataset.pose = "sit"; root.appendChild(d); root.appendChild(r);
    return { r: r, dough: function (n) { pose(d, DOUGH, n); }, ron: function (n) { pose(r, RON, n); }, put: function (D, xl, yl, xr, yr) { const q = D / 1.95; d.style.width = d.style.height = px(D); r.style.width = r.style.height = px(q); d.style.left = px(xl); r.style.left = px(xr - q); d.style.top = px(yl - D); r.style.top = px(yr - q); r.dataset.q = q; root.style.setProperty("--q", px(q)); } };
  }
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }

  /* 무대: 줄 m개 + 로니 접시 + 강아지 둘 */
  function makeRoom(m, opt) {
    const k = KIND[R().k], root = el("div", "w34-room"), box = el("div", "w34-box"), tray = el("div", "w34-tray"), P = { k: k, m: m, root: root, box: box, rows: [], room: root }; opt = opt || {};
    for (let i = 0; i < m; i++) { const q = makeRow(k.name, k.cols, k.from); q.tag = el("b", "w34-tag", k.from + "개"); q.root.appendChild(q.tag); box.appendChild(q.root); P.rows.push(q); if (k.name === "s") tray.appendChild(makePair()); }
    root.appendChild(box); root.appendChild(tray); P.tray = tray; P.dogs = dogs(root); if (opt.title) root.appendChild(opt.title); stage.appendChild(root); if (k.name === "c") tray.classList.add("none");
    let deep = 1;   // 접시에 과자가 몇 층인지
    // 조개 접시가 낮아지면 접시 위의 로니도 같이 내려온다
    let perch = 0;
    P.stand = function () { P.dogs.r.style.setProperty("--sink", px(k.name === "s" && perch ? perch * (Math.ceil(m / 2) - Math.max(1, Math.ceil(tray.children.length / 2))) : 0)); };
    P.fit = function () {
      perch = 0;
      const z = size(), W = z[0], H = z[1], wide = W >= 640, land = wide && H < 300, C = k.cols + MID[k.name], tagW = 1.35, head = land ? (m > 4 ? 29 : 34) : wide ? 56 : 30, n = k.name === "c" ? m : (wide && !land ? m * 2 : 4), layers = k.name === "c" ? deep : (wide && !land ? 1 : Math.ceil(m / 2));
      let D, q, u, h, x, y, t, bw;
      if (land) {
        D = Math.min(H * .66, 150); q = D / 1.95; const col = Math.max(q, 170); u = Math.min((W - D - col - 26) / (C + tagW), (H - head) / (m * 1.02), 60); h = Math.min((H - head - 2) / m, u * 1.5);
        t = Math.min((col - 14) / n, 30, (H - q - 24) / layers - 4); P.dogs.put(D, 4, H, W - (col - q) / 2, H - t * layers - 18); perch = t; place(tray, W - col / 2, H - 3);
        x = D + 12 + (W - D - col - 24 - u * (C + tagW)) / 2; y = head + Math.max(0, (H - head - h * m) * .5);
      } else if (wide) {
        D = Math.min(H * .56, W * .25, m > 4 ? 236 : 290); q = D / 1.95; t = Math.min(58, W * .055); const th = t * 1.1 + 20; let room = W - D - q - 34; u = Math.min(room / (C + tagW), (H - head - th - 12) / (m * 1.04), 92); let B = H - head - th - 12;
        // 줄이 적으면 로니 머리 위까지 줄을 넓힌다
        const u2 = Math.min((W - D - 24) / (C + tagW), (H - head - Math.max(q, th) - 8) / (m * 1.04), 92); if (u2 > u * 1.04) { u = u2; room = W - D - 24; B = H - head - Math.max(q, th) - 8; }
        h = Math.min(B / m, u * 1.4); x = D + 14 + (room - u * (C + tagW)) / 2; y = head + (B - h * m) * .55; t = Math.min(t, ((W - D - q - 40) * .9) / n, (th - 20) / layers); P.dogs.put(D, 4, H - 2, W - 4, H - 2); place(tray, W - q - 20 - (t * n + 24) / 2, H - 3);
      } else {
        /* tw = 꼬리표("나도!") 자리 */ const tw = Math.max(40, W * .115); u = Math.min((W - 4 - tw) / C, (W - 4) / (C + tagW), 60); const low = Math.max(118, Math.min(H * (k.name === "s" && m > 3 ? .42 : .34), 250)); h = Math.min((H - head - low - 6) / m, Math.max(u * 1.62, 46)); u = Math.min(u, h * .95);
        D = Math.min(H - head - h * m - 10, W * .56, 240); const right = W - D * .96 - 6; q = D / 1.95; t = Math.min((right - 16) / n, 46, D * .4 / layers, (H - head - h * m - q - 34) / layers); P.dogs.put(D, 0, H, W - Math.max(2, (right - q) / 2), H - t * layers - 20); perch = t; place(tray, W - right / 2, H - 2);
        x = (W - u * C - Math.max(tw, u * tagW)) / 2 + 1; y = head + Math.max(0, (H - head - h * m - D) * .5);
      }
      bw = u * C; root.style.setProperty("--u", px(u)); root.style.setProperty("--h", px(h)); root.style.setProperty("--t", px(t)); root.style.setProperty("--hf", px(land ? (m > 4 ? 16 : 18) : Math.max(17, Math.min(28, u * .62))));
      tray.style.gridTemplateColumns = "repeat(" + (k.name === "c" ? n : n / 2) + "," + px(k.name === "c" ? t : t * 2) + ")"; tray.style.gridAutoRows = px(t);
      box.style.left = px(x); box.style.top = px(y); box.style.width = px(bw); box.style.height = px(h * m); P.u = u; P.h = h; P.stand(); if (opt.fit) opt.fit();
    };
    function place(n, cx, bottom) { n.style.left = px(cx); n.style.top = px(bottom); }
    P.count = function () { return P.rows.reduce(function (s, q) { return s + rowItems(q).length; }, 0); };
    P.rowAt = function (e) { const b = box.getBoundingClientRect(); if (e.clientX < b.left - 10 || e.clientX > b.right + P.u * 1.5 || e.clientY < b.top || e.clientY >= b.bottom) return -1; return Math.min(m - 1, Math.floor((e.clientY - b.top) / (b.height / m))); };
    P.nudge = function () { again(box, "w34-nudge"); sfx("poke", 0.4); };
    P.twinkle = function (e) { const i = P.rowAt(e); if (i < 0) { P.nudge(); return; } hop(i); sfx(k.name === "c" ? "m_wood" : "m_glass", 0.4); };
    function hop(i) { rowItems(P.rows[i]).forEach(function (b, j) { b.style.setProperty("--j", j); again(b, "pop"); }); }
    P.hop = hop;
    function tag(i, t) { const q = P.rows[i], n = rowItems(q).length; q.tag.textContent = t || n + "개"; q.tag.classList.toggle("ok", n === k.to); q.tag.classList.toggle("me", !!t); again(q.tag, "w34-in"); }
    P.tag = tag;
    // 로니가 줄 끝으로 달려가 과자 하나를 물고 돌아와 접시에 놓는다
    let ronBusy = Promise.resolve();
    P.take = function (i, tok, onBite) {
      const q = P.rows[i], r = P.dogs.r; if (q.called) return null; q.called = true; q.root.classList.add("called");
      return (ronBusy = ronBusy.then(async function () {
        if (tok !== scene) return; const it = q.items.filter(function (n) { return q.root.contains(n); }).pop(), c = center(it), rr = root.getBoundingClientRect(), s = +r.dataset.q; P.dogs.ron("run"); r.classList.add("trip");
        // 좁은 화면에서는 몸이 화면 끝에서 잘리지 않을 만큼 작아진 채 문다
        const z = Math.max(.55, Math.min(1, (rr.right + 5 - c[0]) / (s * .86))); r.style.setProperty("--w34z", z.toFixed(3));
        r.style.translate = px(c[0] - rr.left - parseFloat(r.style.left) - s * (1 - z) / 2 - s * z * .14) + " " + px(c[1] - rr.top - parseFloat(r.style.top) - s * (1 - z) - s * z * .62); await after(230, tok);
        P.dogs.ron("bite"); it.remove(); q.gone = (q.gone || []).concat(it); it.parent = q.cells[q.items.indexOf(it)]; q.done = true; it.parent.classList.add("empty"); tag(i); sfx("pop2", 0.8); if (onBite) onBite(i); await after(130, tok);
        r.style.translate = "0 0"; r.style.setProperty("--w34z", 1); await after(230, tok); r.classList.remove("trip"); P.dogs.ron("sit"); drop(it, i); sfx("m_wood", 0.5);
      }));
    };
    function drop(it, i) { tray.classList.remove("none"); it.dataset.row = i; let next = Array.from(tray.children).find(function (n) { return deep === 1 && +n.dataset.row > i; }); tray.insertBefore(it, next || null); again(it, "landed"); }
    // 접시로 한꺼번에(로니가 가지 않고 날아가는 짧은 길). n = 줄마다 몇 개
    P.takeMany = function (n) { deep = n; P.fit(); for (let c = 0; c < n; c++) P.rows.forEach(function (q, i) { const it = q.items.filter(function (x) { return q.root.contains(x); }).pop(), f = center(it); it.parent = q.cells[q.items.indexOf(it)]; it.parent.classList.add("empty"); drop(it, i); fly(it, f); q.gone = (q.gone || []).concat(it); }); P.rows.forEach(function (q, i) { q.done = q.called = true; tag(i); }); };
    // 접시의 과자를 줄로 돌려놓는다. left = 접시에 남길 수
    P.give = function (i, left) { const q = P.rows[i]; while ((q.gone || []).length > left) { const it = q.gone.pop(), f = center(it); delete it.dataset.row; it.classList.remove("landed"); it.parent.classList.remove("empty"); it.parent.appendChild(it); fly(it, f); } q.done = q.called = left > 0; if (!q.done) q.root.classList.remove("called"); tag(i); };
    P.settle = function () { deep = 1; P.fit(); if (k.name === "c") tray.classList.toggle("none", !tray.children.length); };
    // 로니 조개 두 개를 줄에 붙인다. half = 한 개만
    P.join = function (i, p, half) {
      const q = P.rows[i]; if (q.done) return false; p = p || tray.querySelector(".w34-pair:not(.rest)"); if (!p) return false; const f = center(p); if (half) { const h = p.cloneNode(true); h.classList.add("rest"); tray.insertBefore(h, p); p.classList.add("half"); }
      p.style.translate = ""; p.classList.remove("held"); setPair(q, p); fly(p, f); q.done = true; q.root.classList.add("called"); tag(i); tray.classList.toggle("none", !tray.children.length); P.stand(); return true;
    };
    P.fill = function (i) { const q = P.rows[i], h = tray.querySelector(".rest"); if (!h || !q.pair) return; h.remove(); q.pair.classList.remove("half"); fly(q.pair.children[1], center(tray)); tag(i); tray.classList.toggle("none", !tray.children.length); P.stand(); };
    P.part = function (i) { const q = P.rows[i], p = q.pair; if (!p) return; const f = center(p); q.pair = null; tray.classList.remove("none"); tray.appendChild(p); fly(p, f); q.done = false; q.root.classList.remove("called"); tag(i); P.stand(); };
    P.all = function () { return P.rows.every(function (q) { return q.done; }); };
    // 위쪽 이름표 두 개가 가운데서 하나로 만난다
    P.meet = async function (tok) {
      const t = k.heads(m), a = el("b", "w34-sum l", t[0]), b = el("b", "w34-sum r", t[1]); box.appendChild(a); sfx("pop", 0.7); await after(700, tok); box.appendChild(b); sfx("pop2", 0.7); await after(1100, tok);
      a.classList.add("go"); b.classList.add("go"); await after(330, tok); a.remove(); b.remove(); box.appendChild(el("b", "w34-sum c", t[2]));
    };
    P.on = null; root.addEventListener("pointerdown", function (e) { if (P.on && e.isPrimary !== false) P.on(e); });
    cur = P; P.fit(); return P;
  }
  function base(P) { return mul(P.k.from, P.m); }
  function goal(P) { return mul(P.k.to, P.m); }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const title = el("p", "why-title w34-title", "왜 그럴까?"); enter(-1, "intro"); title.appendChild(el("b", "", "7단과 9단"));
    const P = makeRoom(R().m, { title: title, fit: function () { const s = sceneBox.getBoundingClientRect(), g = stage.getBoundingClientRect(); title.style.top = px(s.top - g.top + 12); } });
    P.dogs.dough("point"); P.dogs.ron("count"); P.on = P.twinkle;
    button("시작!", "primary", function () { sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 — 줄을 톡 누른다. 9단은 로니가 하나 물고 가고, 7단은 로니의 두 개가 붙는다(끌어다 놓아도 된다) */
  function play() {
    const r = R(), tok = enter(0, "play"); stage.classList.toggle("w34-long", r.m > 4); const P = makeRoom(r.m), k = P.k, m = r.m; let phase = "wait", sweep = false, drag = null;
    chips(base(P)); say(k.start[0], k.start[1]); P.dogs.dough(k.name === "s" ? "shell" : "sit"); sfx("pop", 0.5); P.rows.forEach(function (q, i) { q.items.forEach(function (b, j) { b.style.setProperty("--j", i * 2 + j); again(b, "pop"); }); });
    rest(400, tok).then(function () { phase = "tap"; box().classList.add("w34-ask"); P.dogs.dough("point"); P.dogs.ron("count"); say(k.tap[0], k.tap[1]); });
    function box() { return P.box; }
    function changed() { chips(base(P), k.item + " " + P.count() + "개"); if (P.all() && phase === "tap") win(); }
    function go(i, p) {
      if (i < 0 || P.rows[i].called || P.rows[i].done) return false;
      if (k.name === "c") { sfx("tap", 0.5); P.take(i, tok, function () { P.dogs.dough("sit"); changed(); }); return true; }
      P.join(i, p); sfx("note_marimba", 0.8); P.dogs.ron("push"); changed(); return true;
    }
    P.on = function (e) {
      if (phase === "wait") { P.nudge(); return; }
      if (phase !== "tap") { P.twinkle(e); return; }
      if (k.name === "s" && inside(P.tray, e, 12)) {
        const L = Array.from(P.tray.querySelectorAll(".w34-pair")); if (!L.length) return; L.sort(function (a, b) { return far(a, e) - far(b, e); });
        e.preventDefault(); drag = { p: L[0], id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; L[0].classList.add("held"); sfx("tick", 0.5); try { P.root.setPointerCapture(e.pointerId); } catch (x) {} return;
      }
      sweep = true; if (!go(P.rowAt(e))) P.twinkle(e);
    };
    function far(n, e) { const c = center(n); return Math.hypot(c[0] - e.clientX, c[1] - e.clientY); }
    P.root.addEventListener("pointermove", function (e) {
      if (drag && e.pointerId === drag.id) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); drag.p.style.translate = px(dx) + " " + px(dy); }
      else if (sweep && phase === "tap" && e.buttons) go(P.rowAt(e));
    });
    ["pointerup", "pointercancel"].forEach(function (t) {
      P.root.addEventListener(t, function (e) {
        sweep = false; if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; let i = P.rowAt(e);
        if (t === "pointerup" && g.far < 10) i = P.rows.findIndex(function (q) { return !q.done; });   // 톡 누르면 빈 첫 줄로
        if (t === "pointerup" && i >= 0 && go(i, g.p)) return;
        const f = center(g.p); g.p.style.translate = ""; g.p.classList.remove("held"); fly(g.p, f); sfx("whiff", 0.4);
      });
    });
    // 깨닫는 순간: 반 박자 멈춤 → 두 수가 만난다 → 줄마다 하나씩(두 개씩)임을 짝지어 보여 준다
    async function win() {
      phase = "done"; box().classList.remove("w34-ask"); P.dogs.dough("wow"); await after(k.name === "c" ? 650 : 450, tok); await rest(450, tok); P.dogs.ron("sit"); P.root.classList.add("w34-show");
      say(k.sum(m), k.name + "_sum" + k.to * m); await P.meet(tok); chips(base(P), goal(P), true); sfx("fanfare", 0.5); burst(P.box, 14, k.bits); P.dogs.dough("cheer"); P.dogs.ron("cheer");
      await rest(1100, tok); say(k.why[0], k.why[1]); P.dogs.ron("count");
      for (let i = 0; i < m; i++) { P.hop(i); again(P.rows[i].tag, "w34-in"); (k.name === "c" ? P.rows[i].gone : [P.rows[i].pair]).forEach(function (n) { again(n, "landed"); }); sfx("note_bell", 0.4); await after(420, tok); }
      await rest(200, tok); button("눈으로 맞히기 →", "primary", look);
    }
  }

  /* 2: 눈으로 맞히기 — 10단을 보고 9단, 5단을 보고 7단 */
  function look() {
    const r = R(), m = r.look, tok = enter(1, "look"), P = makeRoom(m), k = P.k, ans = k.to * m, ask = k.to + " × " + K.josa(m, "은", "는") + " " + k.item + " 몇 개?", name = k.name + "_ask" + m, btns = []; let busy = false;
    function q0() { chips(base(P), k.to + " × " + m + " = ?"); say(ask, name); P.dogs.dough("think"); P.dogs.ron("peek"); }
    q0(); P.on = P.twinkle;
    function reset() { P.root.classList.remove("w34-show"); P.rows.forEach(function (q, i) { if (k.name === "c") P.give(i, 0); else P.part(i); }); P.settle(); }
    async function finish1(i) { if (k.name === "c") { await P.take(i, tok); } else { P.join(i); sfx("note_marimba", 0.7); await after(380, tok); } }
    r.opts.forEach(function (v) {
      const b = button(v + "개", "", async function () {
        if (busy) return; busy = true;
        if (v !== ans) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w34-dim"); }); P.dogs.dough("point"); await heard(tok);
          // 고른 수가 되는 모습을 그대로 보여 준다
          const one = Math.abs(v - k.from * m) === k.step;
          if (one) {
            await finish1(0); chips(base(P), k.item + " " + P.count() + "개"); P.dogs.ron("sit"); await after(600, tok); say(k.me[0], k.me[1]); P.box.classList.add("w34-ask"); for (let i = 1; i < m; i++) { P.tag(i, "나도!"); }
            await rest(1200, tok); P.box.classList.remove("w34-ask"); for (let i = 1; i < m; i++) { await finish1(i); chips(base(P), k.item + " " + P.count() + "개"); }
          } else {
            if (k.name === "c") P.takeMany(Math.round((10 * m - v) / m)); else for (let i = 0; i < m; i++) { P.join(i, null, true); sfx("tick", 0.6); await after(260, tok); }
            sfx("whoosh", 0.5); chips(base(P), k.item + " " + P.count() + "개"); P.dogs.ron("sit"); await after(700, tok); say(k.far[0], k.far[1]); await rest(1000, tok);
            for (let i = 0; i < m; i++) { if (k.name === "c") P.give(i, 1); else P.fill(i); sfx("note_marimba", 0.7); chips(base(P), k.item + " " + P.count() + "개"); await after(420, tok); } P.settle();
          }
          await rest(1100, tok); reset(); await after(420, tok); busy = false; q0(); btns.forEach(function (x) { x.classList.remove("w34-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); await heard(tok); P.dogs.dough("wow"); for (let i = 0; i < m; i++) await finish1(i);
        say(k.right[0], k.right[1]); P.root.classList.add("w34-show"); await P.meet(tok); chips(base(P), goal(P), true); P.dogs.dough("cheer"); P.dogs.ron("cheer"); sfx("sparkle", 0.7); burst(P.box, 12, k.bits); await rest(1000, tok); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3: 견주기 — 양쪽을 하나씩 짝지어 보면 남는 쪽이 더 많다 */
  function duo() {
    const r = R(), q = r.duo, k = KIND[r.k], tok = enter(2, "duo"), root = el("div", "w34-room w34-two"), born = Date.now(), D = dogs(root), btns = []; let busy = false;
    const S = [q.L, q.R].map(function (s) {
      const c = { label: s[0], cols: s[1], root: el("div", "w34-card"), name: el("p", "w34-name", s[0]), box: el("div", "w34-box"), rows: s[2].map(function (n) { return makeRow(k.name, s[1], n); }) };
      c.cnt = el("b", "w34-cnt"); c.name.appendChild(c.cnt); c.root.appendChild(c.name); c.root.appendChild(c.box); c.rows.forEach(function (w) { c.box.appendChild(w.root); }); root.appendChild(c.root); c.items = [].slice.call(c.box.querySelectorAll(".w34-it")); return c;
    });
    stage.appendChild(root); D.dough("think"); D.ron("peek"); cur = { fit: fit };
    function fit() {
      const z = size(), W = z[0], H = z[1], wide = W >= 640, side = wide && H < 300, nm = wide && !side ? 48 : 30, gap = wide ? 14 : 8, G = MID[k.name], C = Math.max(S[0].cols, S[1].cols) + G, M = Math.max(S[0].rows.length, S[1].rows.length), A = S[0].rows.length + S[1].rows.length; let u, h, dH, cw;
      if (wide) {
        dH = side ? H * .52 : Math.min(H * .38, 210); const sx = side ? dH + dH / 1.95 - 14 : 0, ch = side ? H - 2 : H - dH - 6; cw = (W - sx - gap) / 2; u = Math.min((cw - 28) / C, (ch - nm - 16) / (M * 1.06), 84); h = Math.min((ch - nm - 16) / M, u * 1.35);
        S.forEach(function (c, i) { put(c, sx + i * (cw + gap), 0, cw, ch, u, h, nm); }); /* 눕힌 휴대폰: 둘 다 잔디 위에, 도우는 뒤 로니는 앞 */ if (side) { D.put(dH, -4, H - 8, sx - 4, H); } else D.put(dH, W * .27, H, W * .7, H);
      } else {
        dH = Math.max(80, Math.min(H * .2, 160)); const free = H - dH - 6 - gap - nm * 2 - 20; u = Math.min((W - 20) / C, free / (A * 1.04), 56); h = Math.min(free / A, u * 1.45); let y = 0; dH = Math.min(170, H - h * A - nm * 2 - 20 - gap - 6);
        S.forEach(function (c) { const b = h * c.rows.length + nm + 10; put(c, 0, y, W, b, u, h, nm); y += b + gap; }); D.put(dH, W * .14, H, W * .86, H);
      }
    }
    function put(c, x, y, w, b, u, h, nm) { const s = c.root.style, t = c.box.style; s.left = px(x); s.top = px(y); s.width = px(w); s.height = px(b); s.setProperty("--u", px(u)); s.setProperty("--h", px(h)); t.width = px(u * (c.cols + MID[k.name])); t.height = px(h * c.rows.length); t.left = px((w - u * (c.cols + MID[k.name])) / 2); t.top = px(nm + (b - nm - 6 - h * c.rows.length) / 2); }
    fit();
    const ask = k.who + " 더 많은 쪽은 어느 쪽일까?", n = Math.min(S[0].items.length, S[1].items.length), more = S[0].items.length - S[1].items.length; say(ask, k.name + "_which");
    // 양쪽에서 똑같은 수만큼 함께 불이 켜진다. 짝이 없는 것만 남는다
    async function pair() {
      root.classList.add("w34-pairing"); const step = Math.ceil(n / 9);
      for (let i = 0; i < n; i += step) { S.forEach(function (c) { c.items.slice(i, Math.min(n, i + step)).forEach(function (b) { b.classList.add("hi"); }); c.cnt.textContent = Math.min(n, i + step) + "개"; }); sfx("note_marimba", 0.45); await after(230, tok); }
      await after(400, tok); if (more) { const c = S[more > 0 ? 0 : 1]; c.items.slice(n).forEach(function (b) { b.classList.add("left"); }); c.cnt.textContent = c.items.length + "개"; sfx("note_bell", 0.7); } await after(700, tok);
    }
    function unpair() { root.classList.remove("w34-pairing"); S.forEach(function (c) { c.cnt.textContent = ""; c.items.forEach(function (b) { b.classList.remove("hi", "left"); }); }); }
    async function choose(i) {
      if (busy || (!calm && Date.now() - born < 600) || (btns[i] && btns[i].disabled)) return; busy = true; const ok = i === q.right; if (!ok) { btns[i].disabled = true; btns.forEach(function (x) { x.classList.add("w34-dim"); }); } else { actions.textContent = ""; sfx("correct", 0.7); }
      await heard(tok); say("하나씩 짝지어 보자!", "pair"); D.dough("point"); D.ron("count"); await after(500, tok); await pair(); await heard(tok);
      if (!ok) { await after(500, tok); unpair(); busy = false; say(ask, k.name + "_which"); D.dough("think"); D.ron("peek"); btns.forEach(function (x) { x.classList.remove("w34-dim"); }); return; }
      if (more) say("남은 쪽이 더 많아!", "more"); else say("남는 게 없으니까 둘이 똑같아!", "same");
      S.forEach(function (c, j) { if (!more || j === q.right) c.root.classList.add("win"); again(c.cnt, "w34-in"); }); D.dough("cheer"); D.ron("cheer"); sfx("sparkle", 0.7); burst(S[q.right === 1 ? 1 : 0].root, 10, k.bits);
      await rest(1100, tok); button("다 했다 →", "primary", tell);
    }
    root.addEventListener("pointerdown", function (e) { S.forEach(function (c, i) { if (!inside(c.root, e, 0)) return; again(c.box, "w34-nudge"); if (!busy) choose(i); else sfx("poke", 0.35); }); });
    S.map(function (c) { return c.label; }).concat("같아").forEach(function (label, i) { btns.push(button(label, "", function () { choose(i); })); });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 줄을 누르면 뺀 것을 되돌리거나(9단) 붙인 것을 떼어(7단) 다시 볼 수 있다 */
  function tell() {
    const m = R().m, tok = enter(3, "say"), P = makeRoom(m), k = P.k;
    for (let i = 0; i < m; i++) { if (k.name === "c") { const q = P.rows[i], it = q.items[9]; it.parent = q.cells[9]; q.cells[9].classList.add("empty"); it.remove(); q.gone = [it]; q.done = q.called = true; it.dataset.row = i; P.tray.classList.remove("none"); P.tray.appendChild(it); P.tag(i); } else P.join(i); }
    P.root.classList.add("w34-show"); P.dogs.dough("think"); P.dogs.ron("count"); chips(base(P), goal(P)); say("왜 그럴까? 말해 줘!", "tell");
    function redo() { eq.lastChild.classList.toggle("off", !P.all()); }
    P.on = function (e) {
      const i = P.rowAt(e); if (i < 0) { P.nudge(); return; } const q = P.rows[i]; if (q.moving) return;
      if (k.name === "s") { if (q.done) P.part(i); else P.join(i); sfx(q.done ? "note_marimba" : "whiff", 0.6); redo(); return; }
      if (q.done) { P.give(i, 0); sfx("whiff", 0.6); redo(); return; }
      q.moving = true; P.take(i, tok, redo).then(function () { q.moving = false; P.dogs.ron("count"); });
    };
    actions.appendChild(el("p", "why-note w34-note", "어른에게: “" + k.note + "”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const a = el("a", "why-btn w34-map", "지도로"); a.href = "./"; actions.appendChild(a); K.finish(); P.fit();
  }

  intro();
})();
