/* 23주: 묶어 세기. 흩어진 과자를 하나씩 세다 재채기 한 번에 어디까지 셌는지 잊지만,
   접시에 똑같이 묶어 두면 재채기 뒤에도 바로 이어 센다. 묶음 수와 과자 수는 딱지를 따로 붙인다.
   순서: 만지기 → 눈으로 맞히기(빈칸 있는 접시) → 견주기 → 말하기. */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w23\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 23, voice: "voice/w23/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w16-dough-sit.webp", point: "art/w16-dough-point.webp", think: "art/w16-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w10-dough-wow.webp" };
  const RON = { count: "art/w23-ronnie-count.webp?v=2", sneeze: "art/w23-ronnie-sneeze.webp", oops: "art/w12-ronnie-oops.webp", run: K.RON.run, cheer: K.RON.cheer };
  const BY = { 2: "둘씩", 3: "셋씩", 4: "넷씩", 5: "다섯씩" };
  const HOLD = { 2: "두", 3: "세", 4: "네", 5: "다섯" };
  // 접시 그림에서 칸의 자리(그림 폭·높이에 대한 비율)와 칸에 담는 과자 크기(그림 폭에 대한 비율)
  const PLATE = {
    2: { asp: 0.523, size: 0.38, at: [[0.268, 0.5], [0.73, 0.5]] },
    3: { asp: 0.975, size: 0.35, at: [[0.498, 0.29], [0.278, 0.7], [0.73, 0.7]] },
    4: { asp: 0.996, size: 0.35, at: [[0.27, 0.272], [0.73, 0.272], [0.27, 0.722], [0.73, 0.722]] },
    5: { asp: 0.988, size: 0.31, at: [[0.495, 0.23], [0.77, 0.44], [0.67, 0.77], [0.325, 0.77], [0.217, 0.44]] }
  };
  const keep = [];
  const BONE = "art/cookie-bone.webp", HEART = "art/cookie-heart.webp", MINT = "art/w07-cookie-mint.webp";
  // 뼈다귀 그림은 정사각형 아래쪽에 붙어 있어 가운데로 끌어올린다(w23.css .w23-low)
  function low(ck) { return ck === BONE ? " w23-low" : ""; }
  // 한 판: 과자 n개를 by 가운데 골라 묶는다. sneeze = 하나씩 셀 때 재채기가 나오는 수.
  // look = 접시마다 담긴 수(빈칸이 있는 접시가 섞인다), opts 에는 접시 수·꽉 찬 셈의 함정이 있다. duo = [몇씩, 몇 묶음] 둘
  const ROUNDS = [
    { n: 20, by: [2, 5], ck: BONE, sneeze: 8, look: { k: 5, fills: [5, 4, 5, 5], opts: [4, 19, 20] }, duo: [[2, 6], [5, 2]] },
    { n: 12, by: [2, 3, 4], ck: HEART, sneeze: 5, look: { k: 3, fills: [3, 3, 3, 2, 3], opts: [5, 14, 15] }, duo: [[2, 10], [5, 4]] },
    { n: 15, by: [3, 5], ck: MINT, sneeze: 6, look: { k: 4, fills: [4, 4, 4, 4], opts: [4, 15, 16] }, duo: [[2, 4], [5, 2]] }
  ];
  // 자세·접시 그림을 미리 받아 둔다(처음 바뀔 때 빈 그림이 깜빡이지 않게)
  Object.values(DOUGH).concat(Object.values(RON), [2, 3, 4, 5].map(function (k) { return "art/w23-plate" + k + ".webp"; }), ["art/w23-puff.webp", BONE, HEART, MINT]).forEach(function (src) { const i = new Image(); i.src = src; keep.push(i); });
  let round = 0, scene = 0, cur = null;
  function R() { return ROUNDS[round % ROUNDS.length]; }
  function S(n) { return String(n); }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function fill(m, k) { const a = []; for (let i = 0; i < m; i++) a.push(k); return a; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); eq.className = "why-eq w23-eq"; stage.classList.add("w23-stage", "w23-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 내레이션 줄 길이(초). 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  const LEN = { start: 2.42, lost: 3.63, pick: 1.59, sweep: 3.56, full: 4.48, keep: 3.01, quick: 2.64, other: 2.13, same: 2.72, look: 2.48, plates: 3.18, first: 2.18, hole: 3.09, askn: 2.37, right: 2.36, which: 2.26, count2: 2.12, diff: 2.88, more: 2.62, tell: 2.94 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); talkEnd = Date.now() + (LEN[name] || 3) * 1000 + 4000; }
  // 앞 줄이 끝까지 나왔으면(또는 못 나오게 막혔으면) 숨 한 번 쉬고 넘어간다. 늦게 나오기 시작해도 꼬리가 잘리지 않는다
  function heard(tok) {
    return new Promise(function (res) {
      (function look() {
        if (tok !== scene) return;
        // 나오기 시작한 줄은 끝까지 기다리고, 아예 안 나오는 줄만 talkEnd 에서 포기한다
        if (line && !line.paused && !line.ended && !line.error && Date.now() < talkEnd + (line.currentTime > 0 ? 8000 : 0)) { setTimeout(look, 60); return; }
        // 막 포기하려는 참에 소리가 나오기 시작했으면 다시 기다린다
        setTimeout(function () { if (tok !== scene) return; if (line && !line.paused && line.currentTime > 0 && Date.now() < talkEnd + 8000) look(); else res(); }, 200);
      })();
    });
  }
  function rest(ms, tok) { return after(ms, tok).then(function () { return heard(tok); }); }
  // 식 줄: 세어 온 수를 차례로(5 10 15 20). 줄이 길면 글자를 줄인다
  function showSeq(list, done) {
    eq.className = "why-eq w23-eq" + (list.length > 6 ? " long" : list.length > 4 ? " mid" : "");
    K.setEq(list.map(function (v, i) { return i === list.length - 1 ? [S(v), done ? "ten w23-end" : "moved"] : S(v); }));
  }

  /* 접시 한 개(시작·말하기 화면 장식용. 과자를 얹은 그림) */
  function dish(k, ck, n) {
    const P = PLATE[k], d = el("div", "w23-dish"); d.style.aspectRatio = "1 / " + P.asp;
    d.appendChild(img("art/w23-plate" + k + ".webp", "w23-pimg", BY[k] + " 담는 접시"));
    P.at.slice(0, n).forEach(function (q) { const c = img(ck, "w23-dck" + low(ck)); c.style.left = q[0] * 100 + "%"; c.style.top = q[1] * 100 + "%"; c.style.width = P.size * 100 + "%"; d.appendChild(c); });
    return d;
  }

  /* 돗자리 한 장: 과자와 접시가 놓인 자리를 숫자로 갖고, 바뀔 때마다 새 자리로 미끄러진다 */
  function makeField(n, ck) {
    const root = el("div", "w23-field"), items = [], f = { root: root, items: items, plates: [], k: 0, mode: "loose" };
    root.tabIndex = 0; root.setAttribute("role", "group");
    let slots = [];
    function shuffle() {
      slots = []; for (let i = 0; i < n; i++) slots.push(i);
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = slots[i]; slots[i] = slots[j]; slots[j] = t; }
      items.forEach(function (it, i) { it.slot = slots[i]; it.jx = Math.random() - 0.5; it.jy = Math.random() - 0.5; it.rot = Math.random() * 70 - 35; });
    }
    for (let i = 0; i < n; i++) {
      const box = el("div", "w23-ck"), im = img(ck, "w23-cimg" + low(ck), "과자"); box.appendChild(im); root.appendChild(box);
      items.push({ n: box, im: im, p: -1, c: -1 });
    }
    shuffle(); f.shuffle = shuffle;
    // 접시를 새로 놓는다. fills = 접시마다 담을 수
    f.setPlates = function (k, m, visible) {
      f.plates.forEach(function (q) { q.n.remove(); });
      f.k = k; f.plates = [];
      for (let i = 0; i < m; i++) {
        const box = el("div", "w23-plate"), im = img("art/w23-plate" + k + ".webp", "w23-pimg", BY[k] + " 담는 접시"), chip = el("span", "w23-chip");
        box.appendChild(im); box.appendChild(chip); if (!visible) box.classList.add("hide"); root.insertBefore(box, items[0].n);
        f.plates.push({ n: box, chip: chip, has: 0, counted: false });
      }
    };
    f.put = function (it, p) { it.p = p; it.c = f.plates[p].has++; };
    // fills 대로 과자를 앞에서부터 접시에 담는다
    f.deal = function (fills) { let i = 0; fills.forEach(function (c, p) { for (let j = 0; j < c; j++) f.put(items[i++], p); }); f.mode = "plates"; };
    f.layout = function (now) {
      const W = f.W || root.clientWidth, H = f.H || root.clientHeight; if (!W || !H) return;
      const pad = Math.max(f.card ? 14 : 17, Math.min(W, H) * 0.066), w = W - pad * 2, h = H - pad * 2, wideF = w > h * 1.15;
      let L = null, P = null;
      if (f.mode === "loose") L = { x: pad, y: pad, w: w, h: h };
      else if (f.mode === "plates") P = { x: pad, y: pad, w: w, h: h };
      else if (wideF) { L = { x: pad, y: pad, w: w * 0.4, h: h }; P = { x: pad + w * 0.42, y: pad, w: w * 0.58, h: h }; }
      else { L = { x: pad, y: pad, w: w, h: h * 0.38 }; P = { x: pad, y: pad + h * 0.43, w: w, h: h * 0.57 }; }
      f.L = L; root.classList.toggle("now", !!now);
      let pw = 0, pos = [];
      if (P && f.plates.length) {
        const m = f.plates.length, asp = PLATE[f.k].asp, chipR = f.k === 2 ? 0.24 : 0.26; let best = 0, bc = 1, even = 0, ec = 0, two = 0;
        for (let c = 1; c <= m; c++) {
          const rows = Math.ceil(m / c), a = P.w / c * 0.95, rh = P.h / rows * 0.97, s = Math.min(a, rh / (asp + chipR), (rh - 19) / asp);
          if (s > best + 0.5) { best = s; bc = c; }
          if (c === 2) two = s;
          if (m % c === 0 && s > even + 0.5) { even = s; ec = c; }
        }
        // 줄마다 접시 수가 같은 배치가 크게 작아지지 않으면 그쪽을 고른다
        if (even >= best * 0.8) { best = even; bc = ec; }
        // 셋은 한 줄로 늘어놓기보다 위에 둘, 아래 하나로 놓아 돗자리를 채운다
        if (m === 3 && two >= best * 0.8) { best = two; bc = 2; }
        f.fitS = best * PLATE[f.k].size; pw = Math.min(best, 250, (f.capS || 1e9) / PLATE[f.k].size); const rows = Math.ceil(m / bc), cw = Math.min(P.w / bc, pw * 1.4), ch = Math.min(P.h / rows, (pw * asp + Math.max(19, pw * chipR)) * 1.35);
        f.plates.forEach(function (q, i) {
          const r = Math.floor(i / bc), inRow = r === rows - 1 ? m - bc * (rows - 1) : bc;
          const cx = P.x + P.w / 2 + (i % bc - (inRow - 1) / 2) * cw, chipH = Math.max(19, pw * chipR);
          const y = P.y + P.h / 2 + (r - (rows - 1) / 2) * ch - (pw * asp + chipH) / 2, x = cx - pw / 2;
          pos.push({ x: x, y: y }); q.x = x; q.y = y; q.w = pw; q.h = pw * asp + chipH;
          q.n.style.width = pw + "px"; q.n.style.height = pw * asp + "px"; q.n.style.setProperty("--pw", pw + "px");
          q.n.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
        });
      }
      let lc = 1, lr = n, ls = 0;
      if (L) {
        for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min(L.w / c, L.h / r); if (s > ls + 0.1) { ls = s; lc = c; lr = r; } }
      }
      const size = Math.min(ls * 0.86, 92);
      items.forEach(function (it) {
        let x, y, s, rot;
        if (it.p >= 0) { const q = PLATE[f.k], o = pos[it.p]; s = pw * q.size; x = o.x + pw * q.at[it.c][0]; y = o.y + pw * q.asp * q.at[it.c][1]; rot = 0; }
        else {
          const c = it.slot % lc, r = Math.floor(it.slot / lc), sw = L.w / lc, sh = L.h / lr, fx = Math.max(0, sw - size) * 0.8 + size * 0.08, fy = Math.max(0, sh - size) * 0.8 + size * 0.08;
          s = size; x = L.x + sw * (c + 0.5) + it.jx * fx; y = L.y + sh * (r + 0.5) + it.jy * fy; rot = it.rot;
        }
        it.x = x; it.y = y; it.s = s;
        it.n.style.width = it.n.style.height = s.toFixed(1) + "px"; it.n.style.setProperty("--s", s.toFixed(1) + "px");
        it.n.style.transform = "translate(" + (x - s / 2).toFixed(1) + "px," + (y - s / 2).toFixed(1) + "px)"; it.im.style.transform = "rotate(" + rot.toFixed(0) + "deg)";
      });
    };
    f.nearItem = function (x, y, far, ok) {
      let b = null, bd = 1e9;
      items.forEach(function (it) { if (!ok(it)) return; const d = Math.hypot(it.x - x, it.y - y); if (d < bd) { bd = d; b = it; } });
      return b && bd <= Math.max(far, b.s * 0.62) ? b : null;
    };
    f.nearPlate = function (x, y, ok) {
      let b = null, bd = 1e9;
      f.plates.forEach(function (q) { if (!ok(q)) return; const dx = Math.max(q.x - x, 0, x - q.x - q.w), dy = Math.max(q.y - y, 0, y - q.y - q.h), d = Math.hypot(dx, dy); if (d < bd) { bd = d; b = q; } });
      return bd <= 14 ? b : null;
    };
    f.countPlate = function (q, v) { q.counted = true; q.chip.textContent = S(v); q.n.classList.add("counted"); again(q.n, "hop"); };
    f.clearCount = function () { f.plates.forEach(function (q) { q.counted = false; q.n.classList.remove("counted", "tilt"); q.chip.textContent = ""; }); root.querySelectorAll(".w23-num,.w23-hole").forEach(function (x) { x.remove(); }); };
    f.shake = function () { again(root, "w23-shake"); };
    // 누르기·쓸기: 자리를 돗자리 안 좌표로 바꿔 넘긴다
    f.on = {};
    let down = false;
    function at(e) { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    root.addEventListener("pointerdown", function (e) { if (e.isPrimary === false) return; down = true; try { root.setPointerCapture(e.pointerId); } catch (x) {} const a = at(e); if (f.on.down) f.on.down(a[0], a[1]); else sfx("poke", 0.3); });
    root.addEventListener("pointermove", function (e) {
      if (!down || !f.on.move) return;
      const r = root.getBoundingClientRect(), list = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (list.length ? list : [e]).forEach(function (v) { f.on.move(v.clientX - r.left, v.clientY - r.top); });
    });
    ["pointerup", "pointercancel"].forEach(function (t) { root.addEventListener(t, function () { down = false; }); });
    root.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && f.on.key) { e.preventDefault(); f.on.key(); } });
    return f;
  }

  /* 무대 한 벌: 도우 | 돗자리 | 딱지·로니 (좁으면 도우·딱지·로니가 위, 돗자리가 아래) */
  function makeSet(fields) {
    const root = el("div", "w23-set"), dough = img(DOUGH.sit, "why-dog w23-dough", "도우"), ronnie = img(RON.count, "why-dog w23-ron", "로니"), tags = el("div", "w23-tags");
    root.appendChild(dough); root.appendChild(tags); root.appendChild(ronnie); fields.forEach(function (f) { root.appendChild(f.card || f.root); });
    stage.appendChild(root);
    const s = { root: root, tags: tags, ronnie: ronnie, dough: dough, born: Date.now() };
    s.pose = function (d, r) {
      if (d) { dough.src = DOUGH[d]; dough.classList.toggle("cheer", d === "cheer"); }
      if (r) { ronnie.src = RON[r]; ronnie.classList.toggle("run", r === "run"); ronnie.classList.toggle("cheer", r === "cheer"); ronnie.classList.toggle("w23-achoo", r === "sneeze"); }
    };
    // 딱지 한 줄: "다섯씩 4묶음" + (다 센 뒤) "20개"
    s.row = function (text) {
      const r = el("div", "w23-row"); r.appendChild(el("span", "w23-tag", text)); tags.appendChild(r);
      return { n: r, total: function (v) { const t = el("span", "w23-tag total", v + "개"); r.appendChild(t); return t; } };
    };
    s.fit = function (now) {
      const W = stage.clientWidth, H = stage.clientHeight, wide = W >= 640, two = fields.length > 1;
      root.classList.toggle("wide", wide);
      let dh, fw, fh, fy, fx;
      if (wide) {
        dh = Math.min(H * 0.6, W * 0.2, 300); const side = two ? dh * 0.86 : Math.max(dh * 0.86, Math.min(150, W * 0.17)), gap = 10;
        fw = W - side * 2 - gap * 2; fh = H - 6; fx = side + gap; fy = 0; if (fh > fw * 0.86) { fy = (fh - fw * 0.86) / 2; fh = fw * 0.86; }
        put(dough, 0, fy + fh - dh, dh); put(ronnie, W - side + (side - dh * 0.54) / 2, fy + fh - dh * 0.54, dh * 0.54);
        tags.style.cssText = "right:0;top:" + (fy + 4) + "px;width:" + side + "px";
      } else {
        dh = Math.max(64, Math.min(H * 0.27, W * 0.36, 150)); fx = 0; fw = W; fy = dh + 6; fh = H - fy - 6;
        put(dough, 0, 0, dh); put(ronnie, W - dh * 0.52, dh * 0.5, dh * 0.5);
        tags.style.cssText = "left:" + (dh * 0.94) + "px;top:0;height:" + dh + "px;width:" + (W - dh * 1.48) + "px";
      }
      const g = wide ? 10 : 4;
      // t = 왼쪽 돗자리가 차지하는 몫. 견줄 때는 두 쪽 과자 크기를 같게 맞춘다
      function lay(t) {
        fields.forEach(function (f, i) {
          const b = f.card || f.root, w = two ? (fw - g) * (i ? 1 - t : t) : fw;
          b.style.left = fx + (i ? (fw - g) * t + g : 0) + "px"; b.style.top = fy + "px"; b.style.width = w + "px"; b.style.height = fh + "px";
          if (!two) { f.W = w; f.H = fh; }
          f.capS = 0; f.layout(now);
        });
        return two ? Math.min(fields[0].fitS, fields[1].fitS) : 0;
      }
      let t = 0.5, top = lay(t);
      if (!two) return;
      // 접시가 작아지는 쪽에 자리를 더 주어 과자를 키운다(눈에 띄게 커질 때만)
      [0.45, 0.47, 0.53, 0.55].forEach(function (v) { const z = lay(v); if (z > top * 1.03) { top = z; t = v; } });
      lay(t); fields.forEach(function (f) { f.capS = top; f.layout(now); });
    };
    function put(n, x, y, s0) { n.style.left = x + "px"; n.style.top = y + "px"; n.style.width = n.style.height = s0 + "px"; }
    // 에취! 로니의 재채기 바람이 돗자리로 휙 분다
    s.sneeze = function (target) {
      s.pose("wow", "sneeze"); sfx("whooshbig", 0.7); sfx("bark_roni", 0.35);
      const p = img("art/w23-puff.webp", "w23-puff"), a = ronnie.getBoundingClientRect(), b = target.getBoundingClientRect(), o = root.getBoundingClientRect();
      p.style.left = (a.left - o.left - a.width * 0.85) + "px"; p.style.top = (a.top - o.top) + "px"; p.style.width = a.width + "px"; root.appendChild(p);
      if (!calm && p.animate) p.animate([{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: 0.2 }, { transform: "translate(" + (b.left + b.width * 0.25 - a.left) + "px," + (b.top + b.height * 0.45 - a.top) + "px) scale(2.6)", opacity: 0 }], { duration: 1100, easing: "ease-out" });
      setTimeout(function () { p.remove(); }, calm ? 60 : 1080);
    };
    cur = s; s.fit(true);
    // 이 뒤에 붙는 단추까지 놓인 다음 한 번 더 맞춘다(앞 장면과 무대 높이가 같으면 ResizeObserver 가 부르지 않는다)
    requestAnimationFrame(function () { if (cur === s) s.fit(true); });
    return s;
  }
  window.addEventListener("resize", function () { if (cur) cur.fit(true); });
  // 단추가 생기거나 없어져 무대 높이가 바뀌면 돗자리와 과자가 새 자리로 미끄러진다(장면이 막 열릴 때는 바로)
  if (window.ResizeObserver) new ResizeObserver(function () { if (cur) cur.fit(Date.now() - cur.born < 200); }).observe(stage);

  // 접시를 차례로 세어 보인다. 꽉 찬 접시부터, 빈칸 있는 접시는 맨 나중에(기우뚱 + 빈칸이 빛남 + 과자를 하나씩)
  async function countShow(f, k, step, h) {
    h = h || {}; let v = 0; const seq = [];
    f.clearCount();
    for (const q of f.plates.filter(function (x) { return x.has === k; })) { v += k; seq.push(v); f.countPlate(q, v); if (h.seq) showSeq(seq); sfx("note_marimba", 0.6); await wait(step); }
    for (const q of f.plates.filter(function (x) { return x.has < k; })) {
      q.n.classList.add("tilt"); sfx("m_hollow", 0.6);
      for (let c = q.has; c < k; c++) { const o = el("span", "w23-hole"), at = PLATE[k].at[c]; o.style.left = at[0] * 100 + "%"; o.style.top = at[1] * 100 + "%"; o.style.width = PLATE[k].size * 112 + "%"; q.n.appendChild(o); }
      if (h.hole) await h.hole(); else await wait(700);
      const p = f.plates.indexOf(q);
      for (const it of f.items.filter(function (x) { return x.p === p; })) { v++; it.n.appendChild(el("span", "w23-num", S(v))); again(it.n, "hop"); sfx("tick", 0.7); await wait(Math.min(step, 380)); }
      seq.push(v); f.countPlate(q, v); if (h.seq) showSeq(seq); await wait(200);
    }
    return v;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    enter(-1, "intro"); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?"), dogs = el("div", "dogs w23-idogs");
    title.appendChild(el("b", "", "묶어 세기")); box.appendChild(title);
    dogs.appendChild(img(DOUGH.point, "why-dog", "도우")); dogs.appendChild(dish(5, BONE, 5)); dogs.appendChild(img(K.RON.run, "why-dog w23-small run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_roni", 0.6); play(); });
  }

  /* 1부: 하나씩 세다 에취! → 접시에 쓸어 담아 묶고 → 다시 센다 */
  function play() {
    const r = R(), n = r.n, tok = enter(0, "set"), f = makeField(n, r.ck), s = makeSet([f]);
    let phase = "one", cnt = 0, sneezed = false; const left = r.by.slice();
    K.setEq(["?개"]); say("하나씩 콕콕 세어 봐!", "start"); s.pose("point", "count");
    function nope() { f.shake(); sfx("poke", 0.4); }

    // 하나씩 세기: 누를 때마다 번호가 붙는다
    function one(it) {
      cnt++; it.num = el("span", "w23-num", S(cnt)); it.n.appendChild(it.num); again(it.n, "hop"); again(s.ronnie, "w23-nod"); sfx("note_marimba", 0.6); K.setEq([[S(cnt), "moved"]]);
      if (cnt < r.sneeze) return;
      phase = "wait";
      heard(tok).then(function () { return after(300, tok); }).then(function () {
        s.sneeze(f.root); say("에취! 어디까지 셌더라?", "lost"); K.setEq(["?개"]);
        f.items.forEach(function (it) {
          if (!it.num) return; const x = it.num; it.num = null;
          if (calm || !x.animate) { x.remove(); return; }
          x.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + (-120 - Math.random() * 160) + "px," + (-60 - Math.random() * 120) + "px) rotate(-200deg)", opacity: 0 }], { duration: 800, easing: "ease-in", fill: "forwards" }).finished.then(function () { x.remove(); }, function () {});
        });
        f.shuffle(); f.layout();
        return after(1300, tok);
      }).then(function () { s.pose("think", "oops"); return rest(500, tok); }).then(choose);
    }
    function choose() {
      phase = "pick"; say("몇 개씩 묶어 볼까?", "pick"); s.pose("think", "count");
      r.by.forEach(function (k) {
        const b = button(BY[k], "w23-pick", function () { actions.textContent = ""; gather(k); });
        b.insertBefore(img("art/w23-plate" + k + ".webp", "w23-bimg"), b.firstChild);
      });
    }

    // 쓸어 담기: 손가락이 지나간 과자가 접시 칸으로 쏙쏙 들어간다
    function gather(k) {
      const m = n / k; let i = 0; left.splice(left.indexOf(k), 1);
      phase = "gather"; f.setPlates(k, m, false); f.mode = "gather"; f.layout(); f.plates[0].n.classList.remove("hide"); f.plates[0].n.classList.add("ask");
      say("쓱쓱 쓸어 접시에 담아!", "sweep"); s.pose("point", "run");
      function take(it) {
        const p = Math.floor(i / k); i++; f.put(it, p); f.layout(); again(it.n, "hop"); sfx("pop", 0.7);
        if (i % k) return;
        const q = f.plates[p]; q.n.classList.remove("ask");
        after(280, tok).then(function () { again(q.n, "hop"); sfx("m_wood", 0.6); });
        if (p + 1 < m) { f.plates[p + 1].n.classList.remove("hide"); f.plates[p + 1].n.classList.add("ask"); return; }
        phase = "wait";
        after(500, tok).then(function () { return heard(tok); }).then(function () {
          f.mode = "plates"; f.layout(); s.pose("cheer", "cheer"); sfx("unlock", 0.7); burst(f.root, 8, [r.ck]);
          s.last = s.row(BY[k] + " " + m + "묶음"); say("이제 접시를 콕콕 세어 봐!", "full"); phase = "count"; count(k, m);
          return after(1600, tok);
        }).then(function () { if (phase === "count") s.pose("point", "count"); });
      }
      const loose = function (it) { return it.p < 0; };
      f.on = {
        down: function (x, y) { if (phase !== "gather") return nope(); const it = f.nearItem(x, y, 34, loose); if (it) take(it); else nope(); },
        move: function (x, y) { if (phase !== "gather") return; const it = f.nearItem(x, y, 14, loose); if (it) take(it); },
        key: function () { const it = f.items.filter(loose)[0]; if (phase === "gather" && it) take(it); }
      };
    }

    // 접시를 눌러 세기. 가운데쯤에서 또 에취! 하지만 접시도 숫자도 그대로라 이어서 센다
    function count(k, m) {
      const seq = [], half = Math.ceil(m / 2), open = function (q) { return !q.counted; };
      function tapPlate(q) {
        const v = (seq.length + 1) * k; seq.push(v); f.countPlate(q, v); again(s.ronnie, "w23-nod"); sfx("note_bell", 0.6); showSeq(seq);
        if (seq.length === m) {
          phase = "wait";
          // 깨닫는 순간: 반 박자 멈춘 뒤 크게
          after(550, tok).then(function () { return heard(tok); }).then(function () {
            showSeq(seq, true); s.last.total(n); say("묶어서 세니까 금방 셌어!", "quick"); s.pose("cheer", "cheer"); sfx("fanfare", 0.6); burst(f.root, 16, [r.ck]);
            return rest(1200, tok);
          }).then(next);
        } else if (!sneezed && seq.length === half) {
          sneezed = true; phase = "wait";
          after(350, tok).then(function () { return heard(tok); }).then(function () {
            s.sneeze(f.root); say("에취! 괜찮아, 이어서 세면 돼", "keep"); f.root.classList.add("gust"); return after(1300, tok);
          }).then(function () { f.root.classList.remove("gust"); f.root.classList.add("glow"); s.pose("point", "count"); sfx("sparkle", 0.5); phase = "count"; return after(1600, tok); })
            .then(function () { f.root.classList.remove("glow"); });
        }
      }
      f.on = {
        down: function (x, y) { if (phase !== "count") return nope(); const q = f.nearPlate(x, y, open); if (q) tapPlate(q); else nope(); },
        key: function () { const q = f.plates.filter(open)[0]; if (phase === "count" && q) tapPlate(q); }
      };
    }

    // 같은 과자를 다른 수로 다시 묶어 본다(화면이 옮기고 세어 보인다)
    function next() {
      if (!left.length) {
        say("묶음은 달라도 과자 수는 똑같아!", "same"); s.pose("cheer", "cheer"); s.tags.classList.add("w23-equal"); sfx("sparkle", 0.6); burst(s.tags, 12, [r.ck]);
        rest(1000, tok).then(function () { button("눈으로 맞히기 →", "primary", look); });
        return;
      }
      const k = left.shift(), m = n / k;
      button(BY[k] + " 묶어 보기", "primary", function () {
        actions.textContent = ""; say("이번엔 다르게 묶어 보자!", "other"); s.pose("point", "run"); eq.textContent = ""; sfx("whoosh", 0.5);
        f.clearCount(); f.items.forEach(function (it) { it.p = -1; }); f.mode = "loose"; f.plates.forEach(function (q) { q.n.classList.add("hide"); }); f.layout();
        after(650, tok).then(function () {
          f.setPlates(k, m, true); f.deal(fill(m, k)); f.layout(); sfx("pop2", 0.6); s.last = s.row(BY[k] + " " + m + "묶음"); return rest(700, tok);
        }).then(function () { return countShow(f, k, m > 6 ? 330 : 460, { seq: true }); }).then(function () { return after(450, tok); }).then(function () {
          eq.lastChild.className = "ten w23-end"; s.last.total(n); s.pose("cheer", "cheer"); sfx("correct", 0.6); return after(900, tok);
        }).then(next);
      });
    }

    const fresh = function (it) { return !it.num; };
    f.on = {
      down: function (x, y) { if (phase !== "one") return nope(); const it = f.nearItem(x, y, 34, fresh); if (it) one(it); else nope(); },
      key: function () { const it = f.items.filter(fresh)[0]; if (phase === "one" && it) one(it); }
    };
  }

  /* 2부: 눈으로 맞히기. 빈칸 있는 접시를 꽉 찬 것으로 세거나, 접시 수를 답하는 함정이 있다 */
  function look() {
    const r = R(), q = r.look, n = sum(q.fills), m = q.fills.length, tok = enter(1, "set"), f = makeField(n, r.ck);
    f.setPlates(q.k, m, true); f.deal(q.fills);
    const s = makeSet([f]), row = s.row("접시 " + m + "개"); let shown = false, busy = false; const btns = [], wrong = [];
    K.setEq(["?개"]); say("눈으로만! 모두 몇 개일까?", "look"); s.pose("think", "count");
    f.on = { down: function () { f.shake(); sfx("poke", 0.4); } };
    function demo(talk) { shown = true; return countShow(f, q.k, 620, { seq: true, hole: talk ? function () { return heard(tok).then(function () { say("빈칸은 세지 않아!", "hole"); return rest(300, tok); }); } : null }); }
    q.opts.forEach(function (v) {
      const b = button(v + "개", "", function () {
        if (busy) return; busy = true;
        if (v !== n) {
          // 틀리면 꽉 찬 접시부터 세어 보인 뒤 같은 물음을 다시 묻는다
          b.disabled = true; wrong.push(b); btns.forEach(function (x) { x.disabled = true; }); const plates = v === m;
          if (plates) { say("그건 접시 수야. 과자를 세자!", "plates"); again(row.n, "w23-bump"); f.plates.forEach(function (x) { again(x.n, "hop"); }); s.pose("point", "count"); }
          (plates ? rest(400, tok) : Promise.resolve()).then(function () { say("꽉 찬 접시부터 세어 보자!", "first"); s.pose("point", "run"); return after(700, tok); })
            .then(function () { return demo(true); }).then(function () { return rest(600, tok); }).then(function () {
              busy = false; say("그럼 과자는 모두 몇 개일까?", "askn"); s.pose("think", "count"); btns.forEach(function (x) { if (wrong.indexOf(x) < 0) x.disabled = false; });
            });
          return;
        }
        actions.textContent = ""; say("맞아! 딱 맞게 셌어!", "right"); s.pose("cheer", "cheer"); sfx("correct", 0.7); burst(msg, 10, [r.ck]);
        (shown ? Promise.resolve() : after(700, tok).then(function () { return demo(false); })).then(function () {
          row.total(n); K.setEq([[n + "개", "big"]]); sfx("sparkle", 0.6); burst(eq, 8, [r.ck]); return rest(1100, tok);
        }).then(function () { button("하나 더 →", "primary", duo); });
      });
      btns.push(b);
    });
  }

  /* 3부: 견주기. 접시가 많은 쪽이 과자도 많을까? */
  function duo() {
    const r = R(), tok = enter(2, "duo"), tot = r.duo.map(function (d) { return d[0] * d[1]; });
    const fs = r.duo.map(function (d, i) {
      const f = makeField(tot[i], r.ck), c = el("div", "w23-card"), h = el("p", "w23-ctitle"); f.setPlates(d[0], d[1], true); f.deal(fill(d[1], d[0]));
      h.appendChild(el("span", "w23-tag", BY[d[0]] + " " + d[1] + "묶음")); c.appendChild(h); c.appendChild(f.root); f.card = c; f.head = h;
      f.on = { down: function () { f.shake(); sfx("poke", 0.4); } }; return f;
    });
    const s = makeSet(fs), right = tot[0] === tot[1] ? 1 : (tot[0] > tot[1] ? 0 : 2); let shown = false, busy = false; const btns = [], wrong = [];
    say("어느 쪽 과자가 더 많을까?", "which"); s.pose("think", "count");
    function show() {
      shown = true;
      return Promise.all(fs.map(function (f, i) { return countShow(f, r.duo[i][0], r.duo[i][1] > 6 ? 380 : 560); })).then(function () { return after(350, tok); }).then(function () {
        fs.forEach(function (f, i) { f.head.appendChild(el("span", "w23-tag total", tot[i] + "개")); }); sfx("pop2", 0.6);
      });
    }
    ["왼쪽", "똑같아", "오른쪽"].forEach(function (label, i) {
      const b = button(label, "", function () {
        if (busy) return; busy = true;
        if (i !== right) {
          b.disabled = true; wrong.push(b); btns.forEach(function (x) { x.disabled = true; });
          (shown ? Promise.resolve() : (say("접시를 하나씩 세어 보자!", "count2"), s.pose("point", "run"), after(500, tok).then(show))).then(function () { return rest(300, tok); }).then(function () {
            say("접시 수 말고 과자 수를 봐!", "diff"); s.pose("point", "count"); fs.forEach(function (f) { again(f.head, "w23-bump"); }); return rest(500, tok);
          }).then(function () { busy = false; say("어느 쪽 과자가 더 많을까?", "which"); s.pose("think", "count"); btns.forEach(function (x) { if (wrong.indexOf(x) < 0) x.disabled = false; }); });
          return;
        }
        actions.textContent = ""; sfx("correct", 0.7); burst(fs[right === 2 ? 1 : 0].root, 8, [r.ck]); s.pose("cheer", "cheer");
        (shown ? Promise.resolve() : (say("접시를 하나씩 세어 보자!", "count2"), after(700, tok).then(show))).then(function () { return rest(300, tok); }).then(function () {
          if (right === 1) { say("묶음은 달라도 과자 수는 똑같아!", "same"); fs.forEach(function (f) { f.card.classList.add("win"); }); }
          else { say("맞아! 이쪽 과자가 더 많아!", "more"); fs[right ? 1 : 0].card.classList.add("win"); }
          s.pose("cheer", "cheer"); sfx("sparkle", 0.5); return rest(900, tok);
        }).then(function () { button("다 했다 →", "primary", tell); });
      });
      btns.push(b);
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const r = R(), n = r.n, k = r.by[r.by.length - 1], m = n / k, seq = [], tok = enter(3, "set"), f = makeField(n, r.ck);
    for (let i = 1; i <= m; i++) seq.push(i * k);
    f.setPlates(k, m, true); f.deal(fill(m, k));
    const s = makeSet([f]); showSeq(seq, true); say("묶어 세면 뭐가 좋을까? 말해 줘!", "tell"); s.pose("think", "count");
    f.plates.forEach(function (q, i) { f.countPlate(q, seq[i]); });
    r.by.slice().reverse().forEach(function (b) { s.row(BY[b] + " " + n / b + "묶음").total(n); });
    f.on = { down: function (x, y) { const q = f.nearPlate(x, y, function () { return true; }); if (q) { again(q.n, "hop"); sfx("note_bell", 0.5); } else sfx("poke", 0.3); } };
    actions.appendChild(el("p", "why-note w23-note", "어른에게: “" + BY[k] + " 묶으면 빨리 세고, 잊어도 이어서 셀 수 있어. 어떻게 묶어도 모두 " + n + "개야”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
    void tok;
  }

  intro();
})();
