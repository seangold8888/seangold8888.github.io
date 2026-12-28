/* 38주: 길이 더하기와 빼기. 긴 통나무 하나가 1m, 짧은 널빤지 하나가 10cm(통나무 하나 = 널빤지 열 개 길이).
   통나무는 통나무 자리에, 널빤지는 널빤지 자리에 모여 다리가 되고, m 와 cm 가 따로 더해져 하나로 만난다. 빼기는 다리에서 도로 가져오기.
   순서: 만지기(끌어다 놓기 / 돌려주기) → 눈으로 맞히기 → 견주기 → 말하기. 길이는 모두 10cm 를 1 로 센다(13 = 1m 30cm). */
(function () {
  "use strict";
  // 지금 나오는 내레이션을 붙잡아 둔다. 다음 줄은 이 소리가 실제로 끝난 뒤에 말한다
  const RealAudio = window.Audio; let line = null;
  window.Audio = function (src) { const a = new RealAudio(src); if (/voice\/w38\//.test(src)) line = a; return a; };
  const K = window.WhyKit.start({ week: 38, voice: "voice/w38/" });
  const msg = K.msg, eq = K.eq, stage = K.stage, actions = K.actions, sceneBox = K.scene, calm = K.calm;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, button = K.button, burst = K.burst;
  const DOUGH = { sit: "art/w18-dough-sit.webp", point: "art/w18-dough-point.webp", think: "art/w18-dough-think.webp", cheer: "art/w16-dough-cheer.webp", wow: "art/w15-dough-wow.webp" };
  const RON = { sit: "art/w17-ronnie-sniff.webp", count: "art/w23-ronnie-count.webp?v=2", run: "art/ronnie-run.webp", cheer: "art/w15-ronnie-wow.webp" };
  const LOG = "art/w20-log.webp", BOARD = "art/w38-board.webp", THICK = 1.72;   // 통나무 굵기(널빤지 폭의 몇 배)
  // 한 판: 만지기(a op b), 눈으로(보기와, 틀린 보기마다 보여 줄 것), 견주기 둘(right: 0 위쪽, 1 아래쪽, 2 같아)
  // 다리는 모두 3m 가 안 된다: 작은 휴대폰에서도 널빤지 수가 눈에 보이게
  const ROUNDS = [
    { op: "+", a: 13, b: 14, look: { op: "+", a: 12, b: 13, opts: [43, 25, 22], demo: { 43: "short", 22: "gap" } }, duo: { list: [["+", 12, 14], ["+", 21, 4]], right: 0 } },
    { op: "+", a: 12, b: 4, look: { op: "+", a: 21, b: 5, opts: [71, 21.5, 26], demo: { 71: "short", 21.5: "ten" } }, duo: { list: [["+", 11, 5], ["+", 15, 2]], right: 1 } },
    { op: "-", a: 27, b: 13, look: { op: "-", a: 28, b: 12, opts: [16, 18, 26], demo: { 18: "nob", 26: "nol" } }, duo: { list: [["-", 26, 11], ["+", 11, 4]], right: 2 } },
    { op: "-", a: 25, b: 12, look: { op: "-", a: 19, b: 4, opts: [19, 15, 5], demo: { 19: "nob", 5: "keepl" } }, duo: { list: [["-", 26, 13], ["+", 11, 1]], right: 0 } }
  ];
  const SAY = {
    m0: "1m 더하기 1m는 2m야!", c0: "30cm 더하기 40cm는 70cm야!", t0: "모두 2m 70cm야!",
    m1: "통나무는 하나니까 1m야!", c1: "20cm 더하기 40cm는 60cm야!", t1: "모두 1m 60cm야!",
    m2: "2m에서 1m를 빼면 1m야!", c2: "70cm에서 30cm를 빼면 40cm야!", t2: "이제 1m 40cm가 남았어!",
    m3: "2m에서 1m를 빼면 1m야!", c3: "50cm에서 20cm를 빼면 30cm야!", t3: "이제 1m 30cm가 남았어!",
    start: "물을 건널 다리를 놓아 보자!", drag: "하나씩 끌어다가 다리에 놓아 봐!", short: "널빤지는 통나무보다 훨씬 짧아!", short0: "널빤지 두 개는 2m가 아니라 20cm야!", short1: "널빤지 다섯 개는 5m가 아니라 50cm야!", long: "통나무는 너무 길어서 여기 안 들어가!",
    ruleadd: "m는 m끼리, cm는 cm끼리 더해!", rulesub: "m는 m에서, cm는 cm에서 빼!", give: "도우한테 돌려줄 만큼만 빼 보자!", enough: "그건 벌써 다 돌려줬어!",
    askadd: "모두 더하면 길이가 얼마일까?", asksub: "빼고 나면 길이가 얼마나 남을까?", gap: "다리에 아직 빈 곳이 남아 있어!", ten: "짧은 널빤지 하나는 10cm야!",
    nob: "널빤지를 아직 안 돌려줬어!", nol: "아직 통나무를 안 돌려줬어!", keepl: "통나무는 그대로 두어야 해!", rightadd: "맞아! 따로따로 더하면 쉬워!", rightsub: "맞아! 따로따로 빼면 쉬워!",
    which: "어느 쪽이 더 길까?", align: "나란히 놓고 끝을 맞춰 보자!", longer: "맞아! 끝이 더 멀리 나간 쪽이 길어!", same: "맞아! 끝이 딱 맞으니까 길이가 똑같아!", tell: "왜 그럴까? 말해 줘!"
  };
  const keep = []; Object.values(DOUGH).concat(Object.values(RON), [LOG, BOARD, "art/w24-mat-tile.webp", "art/w38-stone.webp", "art/w38-curb.webp", "art/w38-curb-v.webp"]).forEach(function (s) { const i = new Image(); i.src = s; keep.push(i); });
  let round = 0, scene = 0, cur = null;
  function idx() { return round % ROUNDS.length; }
  function R() { return ROUNDS[idx()]; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function px(n) { return n.toFixed(1) + "px"; }
  function mOf(v) { return Math.floor(v / 10); }
  function cOf(v) { return Math.round((v % 10) * 10); }
  function len(v) { const m = mOf(v), c = cOf(v); return (m ? m + "m" : "") + (m && c ? " " : "") + (c ? c + "cm" : ""); }
  function calc(q) { return q.op === "+" ? q.a + q.b : q.a - q.b; }
  // 장면이 바뀌면 앞 장면에서 예약한 일은 일어나지 않는다
  function enter(step, m) { scene++; cur = null; K.clear(step); msg.textContent = ""; eq.className = "why-eq w38-eq"; eq.style.fontSize = ""; stage.classList.add("w38-stage", "w38-" + m); return scene; }
  function after(ms, tok) { return new Promise(function (res) { wait(ms).then(function () { if (tok === scene) res(); }); }); }
  // 소리가 아예 안 나올 때 언제까지 기다릴지에만 쓴다
  let talkEnd = 0;
  function say(name) { K.say(SAY[name], name); talkEnd = Date.now() + 7500; }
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

  // 길이 글: m 는 밤색, cm 는 청록. 식 줄과 카드 이름이 같은 색을 쓴다
  function lenInto(n, v) { const m = mOf(v), c = cOf(v); if (m) n.appendChild(el("span", "w38-tm", m + "m")); if (c) n.appendChild(el("span", "w38-tc", c + "cm")); }
  function exprInto(n, q, end) { n.textContent = ""; lenInto(n, q.a); n.appendChild(el("i", "", q.op === "+" ? "+" : "−")); lenInto(n, q.b); if (end) { n.appendChild(el("i", "", "=")); if (end === "?") n.appendChild(el("i", "", "?")); else lenInto(n, end); } }
  function setEq(q, end) { exprInto(eq, q, end); fitEq(); }
  function fitEq() { eq.style.fontSize = ""; if (!eq.firstChild) return; const max = window.innerHeight < 480 ? sceneBox.clientWidth * .5 : sceneBox.clientWidth - 28; let s = parseFloat(getComputedStyle(eq).fontSize), w = eq.scrollWidth; eq.style.width = "max-content"; w = eq.offsetWidth; eq.style.width = ""; if (w > max) eq.style.fontSize = px(s * max / w); }

  // 물건 하나: 통나무(k = m, 길이 10) 또는 널빤지 n개 묶음(k = c)
  function piece(k, n, who) {
    const root = el("div", "w38-piece " + k); for (let i = 0; i < n; i++) root.appendChild(img(k === "m" ? LOG : BOARD, "w38-wood", k === "m" ? "통나무" : "널빤지"));
    const lab = el("b", "w38-lab", k === "m" ? "1m" : n * 10 + "cm"); root.appendChild(lab); return { k: k, n: n, w: k === "m" ? 10 : n, root: root, lab: lab, who: who, at: "pile" };
  }
  function split(v, who) { const o = []; for (let i = 0; i < mOf(v); i++) o.push(piece("m", 1, who)); if (v % 10) o.push(piece("c", v % 10, who)); return o; }
  function pose(d, set, name) { if (d.dataset.pose === name) return; d.dataset.pose = name; d.src = set[name]; d.classList.toggle("cheer", name === "cheer"); }

  // 무대 크기. 내용물은 떠 있어서(absolute) 무대를 밀지 않는다. 몇 px 차이로는 다시 맞추지 않는다
  let last = [0, 0];
  function size() { return (last = [stage.clientWidth, stage.clientHeight]); }
  function refit() { if (cur && (Math.abs(stage.clientWidth - last[0]) > 4 || Math.abs(stage.clientHeight - last[1]) > 4)) { cur.fit(); fitEq(); } }
  window.addEventListener("resize", refit); if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
  // 물놀이장 배경: 뒤쪽 물가가 top 보다 위에 오게 맞추고, 물이 시작하는 높이(무대 기준)를 돌려준다
  function pool(top) {
    const s = sceneBox.getBoundingClientRect(), g = stage.getBoundingClientRect(), up = g.top - s.top, H = Math.max(up / .248, s.height, s.width * 9 / 16), B = .27 * H - up, shift = Math.min(0, top - B);
    sceneBox.style.setProperty("--w38-bg", px(H * 16 / 9) + " " + px(H)); sceneBox.style.setProperty("--w38-by", px(shift)); return B + shift;
  }
  function inside(n, e, pad) { const r = n.getBoundingClientRect(); return e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad; }

  /* 물놀이장 한 장면. q = {op, a, b}
     더하기: 다리 자리는 비어 있고 물건은 앞마당에 있다. 빼기: 다리가 놓여 있고 걷어 낸 것이 앞마당(도우 옆)으로 온다. */
  function makeSite(q, opt) {
    opt = opt || {}; const add = q.op === "+", T = add ? q.a + q.b : q.a, M = mOf(T), root = el("div", "w38-room");
    const deckL = el("i", "w38-deck l"), deckR = el("i", "w38-deck r"), yard = el("i", "w38-yard"), mat = el("i", "w38-mat"), zm = el("div", "w38-zone m"), zc = el("div", "w38-zone c");
    const cm = el("b", "w38-chip m"), cc = el("b", "w38-chip c"), cs = el("b", "w38-chip s"), dough = img(DOUGH.sit, "why-dog w38-dough", "도우"), ron = img(RON.sit, "why-dog small w38-ron", "로니"), gm = el("b", "w38-lab w38-glab"), gc = el("b", "w38-lab w38-glab");
    dough.dataset.pose = ron.dataset.pose = "sit"; const td = el("b", "w38-tag", len(add ? q.a : q.b)), tr = el("b", "w38-tag", len(q.b));
    [yard, deckL, deckR, zm, zc, dough, td].concat(add ? [tr] : [], [ron, cm, cc, cs, gm, gc]).forEach(function (n) { root.appendChild(n); });
    let ps = [], rows; const ghosts = [];
    if (add) {
      rows = [split(q.a, 0), split(q.b, 1)]; ps = rows[0].concat(rows[1]);   // 첫 줄은 도우 것, 둘째 줄은 로니 것(식과 같은 차례)
    } else { for (let i = 0; i < mOf(q.a); i++) ps.push(piece("m", 1)); for (let i = 0; i < q.a % 10; i++) ps.push(piece("c", 1)); ps.forEach(function (p) { p.at = "bridge"; }); }
    if (add) ps.forEach(function (p) { p.mark = el("div", "w38-piece w38-mark " + p.k); for (let i = 0; i < p.n; i++) p.mark.appendChild(img(p.k === "m" ? LOG : BOARD, "w38-wood", "")); p.mark.appendChild(el("b", "w38-lab", p.lab.textContent)); root.appendChild(p.mark); });
    ps.forEach(function (p, i) { p.i = i; root.appendChild(p.root); p.root.style.setProperty("--i", i); });
    if (!add) root.insertBefore(mat, dough);   // 돌려줄 것을 놓는 도우 자리
    if (opt.title) root.appendChild(opt.title); stage.appendChild(root);
    const P = { root: root, ps: ps, dough: dough, ron: ron, cm: cm, cc: cc, cs: cs, zm: zm, zc: zc, T: T, M: M, joined: false, ronAt: opt.ron || "home", need: { m: mOf(q.b), c: q.b % 10 } };
    P.dog = function (n) { pose(dough, DOUGH, n); };
    P.pup = function (n) { pose(ron, RON, n); };
    P.on = null; root.addEventListener("pointerdown", function (e) { if (P.on && e.isPrimary !== false) P.on(e); });
    P.nudge = function () { again(root, "w38-nudge"); sfx("poke", 0.4); };
    P.list = function (at, k) { return ps.filter(function (p) { return p.at === at && (!k || p.k === k); }).sort(function (a, b) { return (a.o || 0) - (b.o || 0) || a.i - b.i; }); };
    function sum(l) { return l.reduce(function (s, p) { return s + p.w; }, 0); }
    P.sum = function (at, k) { return sum(P.list(at, k)); };
    let g = null, ord = 1;
    P.seat = function (p) { p.at = "bridge"; p.o = ord++; };

    P.fit = function () {
      const z = size(), W = z[0], H = z[1], wide = W >= 640 && W > H, short = H < 280, one = wide && short, flat = one || (!wide && !add), tiny = W < 300, lab = short ? 19 : tiny ? 20 : 23, chip = short ? 26 : tiny ? 31 : 36, tagH = short ? 20 : 27, gap = short ? 12 : 18, sep = 34, pad = short ? 24 : 50;
      // flat: 앞마당 물건을 한 줄에 놓고 그만큼 크게 그린다(가로 휴대폰, 세로 화면의 빼기)
      const rw = add ? rows.map(function (r) { return { u: sum(r), g: (r.length - 1) * gap }; }) : [{ u: 10, g: 0 }], nr = flat ? 1 : 2, best = { u: 0 }, line = add ? { u: T, g: rw[0].g + rw[1].g + sep } : { u: q.b, g: sep };
      function fits(D) {
        const q = D / 1.95, room = wide ? W - D - q - 44 : W - 10, dk = wide ? Math.max(46, q * .5) : Math.max(14, W * .05); let u = (W - dk * 2) / T;
        (flat ? [line] : rw).forEach(function (r) { u = Math.min(u, (room - r.g) / r.u); });
        if (wide) {
          const hm = Math.min((H - q - pad - chip - nr * (lab + 10)) / (1 + nr), H - D - tagH - q - 14); u = Math.min(u, hm / (one ? 1.3 : THICK));
          const h = one ? Math.min(hm, u * 2.3) : u * THICK; return { u: u, h: h, D: D, q: q, val: one ? u + Math.min(h, 48) + D * .1 : u + D * .075, used: q + pad + h + chip + nr * (h + lab + 10) };
        }
        const h = W >= 640 ? u * 2.2 : Math.max(u * THICK, Math.min(u * 2.5, 27)); return { u: u, h: h, D: D, q: q, used: q + 8 + h + chip + (tiny ? 14 : 18) + nr * (h + lab + (tiny ? 7 : 10)) + D + tagH };
      }
      if (wide) { best.val = -1; for (let D = Math.min(H * .5, W * .25, 290), low = short ? Math.min(D, 88) : Math.min(D, H * .36); D >= low; D -= 3) { const f = fits(D); if (f.u > 0 && f.val > best.val) Object.assign(best, f); } }
      else {
        let D = Math.min(W * .56, H * .4, 400); for (; D > 70; D -= 3) { const f = fits(D); Object.assign(best, f); if (f.used <= H) break; }
        const more = Math.max(0, Math.min((H - best.used) / (nr + 1), best.u * 2.4 - best.h)); best.h += more; best.used += more * (nr + 1);   // 남는 높이는 물건을 도톰하게 하는 데 쓴다
      }
      const u = best.u, h = best.h, D = best.D, r = best.q, free = Math.max(0, H - best.used), by = r + 6 + (wide ? free * .3 : free * .38), x0 = (W - T * u) / 2, gy = by + h + chip + (wide ? 6 : 10) + (wide ? 0 : free * .12);
      g = { W: W, H: H, u: u, h: h, D: D, r: r, x0: x0, by: by, gy: gy, wide: wide, lab: lab, gap: gap }; P.g = g;
      root.style.setProperty("--u", px(u)); root.style.setProperty("--h", px(h)); root.style.setProperty("--cw", px(Math.max(8, Math.min(u * .55, 16)))); root.style.setProperty("--lf", px(lab - 5)); root.style.setProperty("--cf", px(short ? 18 : wide ? 25 : 20)); root.style.setProperty("--tf", px(tagH - 8));
      const B = pool(by - 10), cw = Math.max(8, Math.min(u * .55, 16));
      deckL.style.cssText = "left:calc(-1*var(--side) - 16px);width:calc(var(--side) + " + px(x0 + 16 + 3) + ")" + ";top:" + px(B) + ";height:" + px(gy + cw - B); deckR.style.cssText = "left:" + px(W - x0 - 3) + ";width:calc(var(--side) + " + px(x0 + 19) + ");top:" + px(B) + ";height:" + px(gy + cw - B); yard.style.top = px(gy);
      dough.style.width = dough.style.height = px(D); dough.style.left = px(wide ? 0 : W * .04); dough.style.top = px(H - tagH - D);
      td.style.left = px((wide ? 0 : W * .04) + D * .5); tr.style.left = px(Math.min(W - (wide ? 6 : W * .05) - r * .5, W - tr.offsetWidth / 2 + 4)); td.style.top = tr.style.top = px(H - tagH + 2); if (opt.title) td.style.display = tr.style.display = "none";
      // 물건이 놓이는 앞마당: 도우 것은 도우 쪽(왼쪽), 로니 것은 로니 쪽(오른쪽). 줄 두 개, 가로 휴대폰은 한 줄
      const px0 = wide ? D + 22 : 5, px1 = wide ? W - r - 22 : W - 5, bot = wide ? H - 2 : H - tagH - D, top = gy + (wide ? (short ? 8 : cw + 10) : cw + (tiny ? 2 : 6)), pitch = (bot - top) / nr, rowY = function (i) { return top + pitch * i + (pitch - h - lab) / 2; };
      if (add) {
        let x = px0 + (px1 - px0 - line.u * u - line.g) / 2;
        rows.forEach(function (l, i) { if (!one) { const slack = px1 - px0 - rw[i].u * u - rw[i].g; x = px0 + slack * (wide ? (i ? .85 : .15) : i ? .97 : .03); } l.forEach(function (p) { p.px = x; p.py = rowY(one ? 0 : i); x += p.w * u + gap; }); x += sep - gap; });
      }
      const mw = Math.min(px1 - px0, (flat ? q.b : 10) * u + (flat ? sep : 0) + 24), gx = wide ? px0 + mw / 2 : (px0 + px1) / 2; if (!add) { const s = mat.style; s.left = px(gx - mw / 2); s.width = px(mw); s.top = px(rowY(0) - 5); s.height = px(rowY(nr - 1) - rowY(0) + h + lab + 11); }
      g.give = { x: gx, m: rowY(0), c: rowY(flat ? 0 : 1), sep: flat ? sep : 0 };
      ron.style.width = ron.style.height = px(r); P.ronTo(P.ronAt); P.place(); if (opt.fit) opt.fit(); if (P.refit) P.refit();
    };
    P.ronTo = function (at) { P.ronAt = at; tr.classList.toggle("off", at !== "home"); const s = ron.style, G = g, home = [G.W - G.r - (G.wide ? 6 : G.W * .05), G.H - (add ? (G.H < 280 ? 20 : 27) : 0) - G.r]; const p = at === "L" ? [Math.max(-6, G.x0 - G.r * .75), G.by - G.r] : at === "R" ? [Math.min(G.W - G.r + 6, G.W - G.x0 - G.r * .25), G.by - G.r] : home; s.left = px(p[0]); s.top = px(p[1]); };
    // 물건마다 지금 있어야 할 자리로
    P.place = function () {
      const G = g, u = G.u; function set(n, x, y) { n.style.left = px(x); n.style.top = px(y); }
      const bm = P.list("bridge", "m"), bc = P.list("bridge", "c"); let x = G.x0;
      bm.forEach(function (p, i) { set(p.root, G.x0 + i * 10 * u, G.by); }); x = G.x0 + (P.joined ? bm.length : M) * 10 * u; bc.forEach(function (p) { set(p.root, x, G.by); x += p.w * u; });
      const nm = bm.length, nc = sum(bc); let km = 0, kc = 0;
      ghosts.forEach(function (o) { const q = o.k === "m" ? (P.joined ? nm * 10 + nc + 10 * km : (nm + km) * 10) : (P.joined ? nm * 10 + nc + ghosts.filter(function (t) { return t.k === "m"; }).length * 10 + kc : M * 10 + nc + kc); if (o.k === "m") km++; else kc++; set(o.n, G.x0 + q * u, G.by); });
      const v = { m: P.list("give", "m"), c: P.list("give", "c") };
      // 한 줄일 때는 통나무 묶음과 널빤지 묶음을 나란히(더 돌려준 것까지 재서 겹치지 않게)
      const um = Math.max(add ? 0 : P.need.m * 10, sum(v.m)) * u, uc = Math.max(add ? 0 : P.need.c, sum(v.c)) * u, sp = um && uc ? G.give.sep : 0, gvx = { m: G.give.x - (sp ? (uc + sp) / 2 : 0), c: G.give.x + (sp ? (um + sp) / 2 : 0) };
      ["m", "c"].forEach(function (k) { const l = v[k], n = k === "m" ? gm : gc; let gx = gvx[k] - sum(l) * u / 2; l.forEach(function (p) { set(p.root, gx, G.give[k]); gx += p.w * u; }); const t = l.length ? (k === "m" ? l.length + "m" : l.length * 10 + "cm") : ""; if (n.textContent !== t) { n.textContent = t; again(n, "w38-in"); } n.style.left = px(gvx[k]); n.style.top = px(G.give[k] + G.h + 3); });
      ps.forEach(function (p) { p.root.dataset.at = p.at; if (p.mark) { set(p.mark, p.px, p.py); p.mark.classList.toggle("on", p.at !== "pile" && !opt.title); } if (p.at === "pile") set(p.root, p.px, p.py); if (p.at === "try") set(p.root, G.x0 + p.tx * u, G.by + p.ty * G.h); });
      zm.style.cssText = "left:" + px(G.x0) + ";top:" + px(G.by) + ";width:" + px(M * 10 * u) + ";height:" + px(G.h); zc.style.cssText = "left:" + px(G.x0 + M * 10 * u) + ";top:" + px(G.by) + ";width:" + px((T - M * 10) * u) + ";height:" + px(G.h);
      zm.classList.toggle("off", !add || nm >= M); zc.classList.toggle("off", !add || nc >= T - M * 10); P.chips();
    };
    // 자리 위·아래 딱지. 글을 안 주면 지금 놓인 길이
    let txt = {};
    P.chips = function (t) { if (t !== undefined) txt = t || {}; const G = g, n = P.list("bridge", "m").length, c = P.sum("bridge", "c"), mw = P.joined ? n : M, cw = P.joined ? c : T - M * 10;
      put(cm, txt.m != null ? txt.m : n ? n + "m" : add ? "m" : "", G.x0 + mw * 5 * G.u, false); put(cc, txt.c != null ? txt.c : c ? c * 10 + "cm" : add ? "cm" : "", G.x0 + (mw * 10 + cw / 2) * G.u, true);
    };
    function put(n, t, x, low) { if (n.textContent !== t) { n.textContent = t; if (t) again(n, "w38-in"); } n.classList.toggle("off", !t || !!P.hide); const w = n.offsetWidth / 2; n.style.left = px(Math.max(w - 4, Math.min(g.W - w + 4, x))); if (low) n.style.top = px(g.by + g.h + 5); else n.style.top = px(g.by - 5 - n.offsetHeight); }
    P.tip = function (t, at) { P.hide = false; put(cc, t, g.x0 + at * g.u, false); P.hide = true; };   // 다리 위쪽 딱지 하나만
    P.beat = function (k, at) { ps.forEach(function (p) { if (p.k === k && p.at === (at || "bridge")) again(p.root, "w38-beat"); }); ghosts.forEach(function (o) { if (o.k === k) again(o.n, "w38-beat"); }); };
    // 하나를 도우에게 돌려준다. 걷어 낸 자리에는 자국이 남는다
    P.give = function (p) { p.at = "give"; p.o = ord++; const n = el("div", "w38-piece w38-ghost " + p.k); n.appendChild(img(p.k === "m" ? LOG : BOARD, "w38-wood", "")); root.insertBefore(n, ps[0].root); ghosts.push({ k: p.k, n: n }); P.place(); };
    P.back = function () { ps.forEach(function (p) { p.at = add ? "pile" : "bridge"; p.o = 0; p.root.classList.remove("w38-beat"); }); ghosts.splice(0).forEach(function (o) { o.n.remove(); }); P.joined = false; P.place(); };
    P.zoneAt = function (e) { const b = root.getBoundingClientRect(), x = e.clientX - b.left - g.x0, y = e.clientY - b.top; if (y < g.by - Math.max(44, g.r * .8) || y > Math.max(g.by + g.h + 26, g.gy) || x < -g.x0 || x > g.W) return null; return x < M * 10 * g.u ? "m" : "c"; };
    P.total = function (t) { P.hide = true; P.chips(); cs.textContent = t; cs.style.left = px(P.mid()); cs.style.top = px(g.by + g.h + 5); cs.classList.add("on"); again(cs, "w38-in"); };
    P.mid = function () { return P.joined ? Math.max(g.wide ? g.D + 80 : 78, g.x0 + (P.sum("bridge")) * g.u / 2) : g.W / 2; };   // 이어 붙인 다리의 가운데
    P.reveal = function () { P.hide = false; cs.classList.remove("on"); P.chips(); };
    // 로니가 다리를 달려 건넌다: 왼쪽 물가로 폴짝 → 오른쪽 물가까지
    P.cross = async function (tok) {
      P.pup("run"); ron.classList.add("w38-hop"); P.ronTo("L"); sfx("jump", 0.35); await after(480, tok); ron.classList.remove("w38-hop"); ron.classList.add("w38-dash"); P.ronTo("R");
      for (let i = 0; i < 6; i++) { sfx("m_wood", 0.35); await after(230, tok); } await after(120, tok); ron.classList.remove("w38-dash"); P.pup("cheer"); sfx("bark_roni", 0.5);
    };
    cur = P; P.fit(); return P;
  }

  // 따로 모인 것에 불이 켜지고(m, cm) 하나로 만난다. key 가 있으면 수를 소리로 말한다
  function parts(q) { const am = mOf(q.a), bm = mOf(q.b), ac = cOf(q.a), bc = cOf(q.b), s = q.op === "+" ? " + " : " − ", r = calc(q); return { m: bm ? am + "m" + s + bm + "m = " + mOf(r) + "m" : am + "m", c: ac && bc ? ac + "cm" + s + bc + "cm = " + cOf(r) + "cm" : cOf(r) + "cm" }; }
  async function meet(P, q, tok, key) {
    const t = parts(q), txt = {}; P.root.classList.remove("w38-live");
    for (const k of ["m", "c"]) { txt[k] = t[k]; P.chips(txt); P.beat(k); P.beat(k, "give"); sfx(k === "m" ? "note_bell" : "note_marimba", 0.6); P[k === "m" ? "cm" : "cc"].classList.add("lit"); if (key != null) { say(k + key); await rest(900, tok); } else await after(850, tok); }
    if (key == null) await heard(tok);
    if (q.op === "-") { P.joined = true; P.place(); sfx("whoosh", 0.4); await after(650, tok); }
    P.cm.classList.add("go"); P.cc.classList.add("go"); [P.cm, P.cc].forEach(function (n) { n.style.left = px(P.mid()); n.style.top = px(P.g.by + P.g.h + 5); }); await after(340, tok);
    P.cm.classList.remove("go", "lit"); P.cc.classList.remove("go", "lit"); P.total(len(calc(q))); setEq(q, calc(q)); sfx("fanfare", 0.5); burst(P.cs, 12); P.dog("cheer"); if (key != null) say("t" + key);
    if (q.op === "+") await P.cross(tok); else { P.pup("cheer"); await after(700, tok); }
    await heard(tok);
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const q = R(), title = el("p", "why-title w38-title", "왜 그럴까?"); enter(-1, "intro"); title.appendChild(el("b", "", "길이 더하기와 빼기"));
    const P = makeSite(q, { title: title, ron: "L", fit: function () { const s = sceneBox.getBoundingClientRect(), g = stage.getBoundingClientRect(); title.style.top = px(s.top - g.top + 12); } });
    P.ps.forEach(P.seat); P.hide = true; P.place(); P.dog("point"); P.pup("run"); let busy = false;
    P.on = function () { if (busy) return; busy = true; P.cross(scene).then(function () { busy = false; }); };
    button("시작!", "primary", function () { sfx("bark_roni", 0.6); play(); });
  }

  /* 1: 만지기 */
  function play() { if (R().op === "+") build(); else giveBack(); }
  // 더하기: 끌어다(또는 톡 고르고 자리를 눌러) 다리에 놓는다
  function build() {
    const q = R(), key = idx(), tok = enter(0, "play"), P = makeSite(q); let phase = "wait", held = null, drag = null, lock = false; const ghost = el("div", "w38-piece w38-ghost m"); ghost.appendChild(img(LOG, "w38-wood", ""));
    setEq(q); say("start"); P.dog("point"); P.pup("count");
    rest(400, tok).then(function () { phase = "go"; P.root.classList.add("w38-live"); say("drag"); });
    function near(e) { let b = null, bd = 0; P.list("pile").forEach(function (p) { const r = p.root.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom - P.g.lab)); if (d < 20 && (!b || d < bd)) { b = p; bd = d; } }); return b; }
    function hold(p) { if (held) held.root.classList.remove("held"); held = p; if (p) p.root.classList.add("held"); P.root.classList.toggle("w38-aim", !!p); }
    async function wrong(p, zone) {
      lock = true; p.at = "try"; const n = P.list("bridge", "m").length;
      if (zone === "m") { const free = n < P.M; p.tx = (free ? n : P.M - 1) * 10; p.ty = free ? 0 : -1; if (free) { P.refit = function () { ghost.style.left = px(P.g.x0 + n * 10 * P.g.u); ghost.style.top = px(P.g.by); }; P.refit(); P.root.insertBefore(ghost, P.ps[0].root); } } else { p.tx = P.M * 10; p.ty = 0; }
      P.place(); sfx("m_hollow", 0.6); P.dog("think"); await rest(250, tok); say(zone === "m" ? "short" : "long"); await rest(1300, tok); P.refit = null; ghost.remove();
      // 널빤지는 제자리로 미끄러져 가고, 통나무는 앞마당으로 돌아가 다시 고른다
      if (zone === "m") { P.seat(p); sfx("pop", 0.8); } else { p.at = "pile"; sfx("whiff", 0.4); } P.place(); P.dog("point"); lock = false; full();
    }
    function full() { if (P.sum("bridge") === P.T) win(); }
    function drop(p, e) { const zn = P.zoneAt(e); if (!zn) { P.place(); return false; } if (zn !== p.k) { wrong(p, zn); return true; } P.seat(p); P.place(); again(p.root, "w38-land"); sfx(p.k === "m" ? "m_wood" : "pop", 0.8); full(); return true; }
    P.on = function (e) {
      if (phase === "done") { P.nudge(); return; } if (phase === "wait" || lock) { P.nudge(); return; }
      const p = near(e); if (!p) { const h = held; if (h && P.zoneAt(e)) { hold(null); drop(h, e); } else P.nudge(); return; }
      e.preventDefault(); drag = { p: p, id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; sfx("tick", 0.4); try { P.root.setPointerCapture(e.pointerId); } catch (x) {}
    };
    P.root.addEventListener("pointermove", function (e) { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.far && Math.hypot(dx, dy) > 8) { drag.far = true; hold(null); drag.p.root.classList.add("dragging"); P.root.classList.add("w38-aim"); } if (drag.far) drag.p.root.style.translate = px(dx) + " " + px(dy); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) {
      P.root.addEventListener(t, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
        if (!d.far) { if (t === "pointerup") hold(held === d.p ? null : d.p); return; }
        const s = d.p.root.style, r = d.p.root.getBoundingClientRect(), b = P.root.getBoundingClientRect(); P.root.classList.remove("w38-aim"); s.translate = ""; s.left = px(r.left - b.left); s.top = px(r.top - b.top); void d.p.root.offsetWidth; d.p.root.classList.remove("dragging");
        if (t === "pointerup" && !lock) drop(d.p, e); else P.place();
      });
    });
    async function win() {
      phase = "done"; hold(null); P.dog("wow"); await rest(600, tok); await meet(P, q, tok, key); say("ruleadd"); P.reveal(); P.chips(parts(q)); P.beat("m"); await after(500, tok); P.beat("c"); await rest(700, tok); button("눈으로 맞히기 →", "primary", look);
    }
  }
  // 빼기: 다리를 톡 누르거나 끌어 도우에게 돌려준다
  function giveBack() {
    const q = R(), key = idx(), tok = enter(0, "play"), P = makeSite(q), told = {}, born = Date.now(); let phase = "go", drag = null, tries = 0; setEq(q); say("give"); P.dog("point"); P.pup("count"); P.root.classList.add("w38-live");
    function left(k) { return P.need[k] - P.list("give", k).length; }
    function pay(p) {
      if (left(p.k) <= 0) { again(p.root, "w38-no"); sfx("poke", 0.5); const my = ++tries; heard(tok).then(function () { if (phase === "go" && my === tries) say("enough"); }); return false; }
      P.give(p); sfx(p.k === "m" ? "m_wood" : "note_marimba", 0.7); tries++;
      if (!left("m") && !left("c")) { win(); return true; }
      const o = p.k === "m" ? "c" : "m"; if (!left(p.k) && !told[o] && left(o) === P.need[o]) { const my = tries; heard(tok).then(function () { return after(1500, tok); }).then(function () { if (phase === "go" && my === tries && !drag && left(o)) { told[o] = 1; say(o === "c" ? "nob" : "nol"); } }); }
      return true;
    }
    P.on = function (e) {
      if (phase !== "go" || (!calm && Date.now() - born < 600)) { P.nudge(); return; }
      const y = e.clientY - P.root.getBoundingClientRect().top, k = y > P.g.by - 16 && y < Math.max(P.g.by + P.g.h + 16, P.g.by + 44) ? P.zoneAt(e) : null, p = k && P.list("bridge", k).pop(); if (!p) { P.nudge(); return; }
      e.preventDefault(); drag = { p: p, id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; try { P.root.setPointerCapture(e.pointerId); } catch (x) {}
    };
    P.root.addEventListener("pointermove", function (e) { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.far && Math.hypot(dx, dy) > 8) { drag.far = true; drag.p.root.classList.add("dragging"); sfx("tick", 0.4); } if (drag.far) drag.p.root.style.translate = px(dx) + " " + px(dy); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) {
      P.root.addEventListener(t, function (e) {
        if (!drag || e.pointerId !== drag.id) return; const d = drag, s = d.p.root.style; drag = null;
        if (d.far) { const r = d.p.root.getBoundingClientRect(), b = P.root.getBoundingClientRect(); s.translate = ""; s.left = px(r.left - b.left); s.top = px(r.top - b.top); void d.p.root.offsetWidth; d.p.root.classList.remove("dragging"); }
        const y = e.clientY - P.root.getBoundingClientRect().top; if (t === "pointerup" && phase === "go" && (!d.far || y > P.g.by + P.g.h + 10)) { if (!pay(d.p)) P.place(); } else P.place();
      });
    });
    async function win() {
      phase = "done"; P.dog("wow"); await rest(700, tok); await meet(P, q, tok, key); say("rulesub"); P.reveal(); P.chips(parts(q)); P.beat("m"); P.beat("m", "give"); await after(500, tok); P.beat("c"); P.beat("c", "give"); await rest(700, tok); button("눈으로 맞히기 →", "primary", look);
    }
  }

  /* 2: 눈으로 맞히기 */
  function look() {
    const q = R().look, add = q.op === "+", tok = enter(1, "look"), P = makeSite(q), ask = add ? "askadd" : "asksub"; let busy = false; const btns = [];
    P.hide = true; P.chips(); setEq(q, "?"); say(ask); P.dog("think"); P.pup("count"); P.on = function (e) { const p = P.ps.find(function (x) { return inside(x.root, e, 6); }); if (p && !busy) { again(p.root, "w38-no"); sfx("m_wood", 0.4); } else P.nudge(); };
    function lastOf(k) { return P.list("bridge", k).pop(); }
    async function show(kind) {
      if (kind === "short") {   // 널빤지를 m 로 센 실수: 통나무 자리에 놓고 10cm 씩 세면 몇 m 가 아니라 몇십 cm
        const p = add && P.ps.filter(function (x) { return x.k === "c"; }).find(function (x) { return x.n === (mOf(q.b) ? q.a : q.b) % 10; }), gh = el("div", "w38-piece w38-ghost m"); gh.appendChild(img(LOG, "w38-wood", "")); P.root.insertBefore(gh, P.ps[0].root);
        const one = el("b", "w38-lab w38-log1", "1m"); P.root.appendChild(one); let tip = "";
        P.refit = function () { const G = P.g; gh.style.left = px(G.x0); gh.style.top = px(G.by); one.style.top = px(G.by + G.h + 4); one.style.left = px(Math.max(G.x0 + 5 * G.u, G.wide ? G.D + 30 : 0)); if (tip) P.tip(tip, p.n / 2); }; P.refit();
        p.at = "try"; p.tx = p.ty = 0; P.place(); sfx("m_hollow", 0.6); await rest(450, tok); const w = p.root.querySelectorAll(".w38-wood");
        for (let i = 0; i < w.length; i++) { tip = (i + 1) * 10 + "cm"; P.refit(); again(w[i], "w38-hop1"); sfx("note_marimba", 0.7); await after(420, tok); }
        tip = "널빤지 " + p.n + "개 = " + p.n * 10 + "cm"; P.refit(); say("short" + idx()); await rest(1700, tok); P.refit = null; gh.remove(); one.remove();
      } else if (kind === "gap") {   // 30cm 를 빼먹으면 다리가 건너편에 안 닿는다
        const miss = P.ps.filter(function (x) { return x.k === "c"; }).pop(); for (const p of P.ps) if (p !== miss) { P.seat(p); P.place(); sfx("pop", 0.6); await after(330, tok); }
        await heard(tok); P.root.classList.add("w38-hole"); say("gap"); again(miss.root, "w38-beat"); await rest(1700, tok); P.root.classList.remove("w38-hole");
      } else if (kind === "ten") {   // 널빤지를 하나씩 세어 본다
        const p = P.ps.filter(function (x) { return x.k === "c"; }).pop(), w = p.root.querySelectorAll(".w38-wood"); await heard(tok); say("ten"); for (let i = 0; i < w.length; i++) { p.lab.textContent = (i + 1) * 10 + "cm"; again(w[i], "w38-hop1"); again(p.lab, "w38-in"); sfx("note_marimba", 0.7); await after(520, tok); } await rest(900, tok);
      } else {   // 덜 돌려주거나 더 돌려준 다리
        const n = kind === "nob" ? { m: P.need.m, c: 0 } : kind === "nol" ? { m: 0, c: P.need.c } : { m: 1, c: P.need.c };
        for (const k of ["m", "c"]) for (let i = 0; i < n[k]; i++) { P.give(lastOf(k)); sfx(k === "m" ? "m_wood" : "note_marimba", 0.6); await after(300, tok); }
        await rest(200, tok); say(kind); if (kind === "keepl") P.beat("m", "give"); else P.list("bridge", kind === "nob" ? "c" : "m").slice(-P.need[kind === "nob" ? "c" : "m"]).forEach(function (p) { again(p.root, "w38-beat"); }); await rest(1500, tok);
      }
      P.back(); await after(350, tok);
    }
    q.opts.forEach(function (v) {
      const b = button(len(v), "", async function () {
        if (busy) return; busy = true;
        if (v !== calc(q)) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w38-dim"); }); P.dog("point"); await show(q.demo[v]);
          busy = false; say(ask); P.dog("think"); btns.forEach(function (x) { x.classList.remove("w38-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); P.dog("wow"); await heard(tok);
        if (add) { for (const p of P.ps.slice().sort(function (a, c) { return a.k === c.k ? 0 : a.k === "m" ? -1 : 1; })) { P.seat(p); P.place(); sfx(p.k === "m" ? "m_wood" : "pop", 0.7); await after(330, tok); } }
        else for (const k of ["m", "c"]) for (let i = 0; i < P.need[k]; i++) { P.give(lastOf(k)); sfx(k === "m" ? "m_wood" : "note_marimba", 0.7); await after(280, tok); }
        P.hide = false; say(add ? "rightadd" : "rightsub"); await meet(P, q, tok); await after(300, tok); button("하나 더 →", "primary", duo);
      }); btns.push(b);
    });
  }

  /* 3: 견주기 — 어느 쪽이 더 길까? 두 줄을 위아래로 놓고 끝을 맞춰 본다 */
  function duo() {
    const d = R().duo, tok = enter(2, "duo"), root = el("div", "w38-room w38-two"), yard = el("i", "w38-yard"), dough = img(DOUGH.think, "why-dog w38-dough", "도우"), ron = img(RON.count, "why-dog small w38-ron", "로니"); dough.dataset.pose = "think"; ron.dataset.pose = "count";
    root.appendChild(yard); root.appendChild(dough); root.appendChild(ron); let packed = false, busy = false; const btns = [];
    const L = d.list.map(function (x) {
      const q = { op: x[0], a: x[1], b: x[2] }, card = el("div", "w38-card"), name = el("p", "w38-name"), edge = el("i", "w38-edge"); card.appendChild(name); card.appendChild(edge); exprInto(name, q); let ps;
      if (q.op === "+") ps = split(q.a, 0).concat(split(q.b, 1)); else { ps = []; for (let i = 0; i < mOf(q.a); i++) { const p = piece("m", 1); p.out = i >= mOf(q.a) - mOf(q.b); ps.push(p); } for (let i = 0; i < q.a % 10; i++) { const p = piece("c", 1); p.out = i >= q.a % 10 - q.b % 10; ps.push(p); } }
      ps.forEach(function (p) { if (p.out) p.root.classList.add("out"); card.appendChild(p.root); }); root.appendChild(card); return { q: q, root: card, name: name, ps: ps, edge: edge, v: calc(q), pre: q.op === "+" ? q.a + q.b + 1.2 : q.a };
    });
    stage.appendChild(root);
    function fit() {
      const z = size(), W = z[0], H = z[1], wide = W >= 640 && W > H, side = H < 300, nm = side ? 27 : wide ? 44 : 34, gap = side ? 8 : 12, D0 = side ? Math.min(H * .62, 150) : wide ? Math.min(H * .38, 200) : Math.min(H * .26, W * .4), lx = side ? D0 * 1.62 + 6 : 0, cw = W - lx, room = side ? H : H - D0 - 10, mx = Math.max(L[0].pre, L[1].pre);
      const u = Math.min((cw - 26) / mx, ((room - gap) / 2 - nm - 14) / (THICK * 1.32)), h = wide ? u * THICK : Math.min(u * 2.3, ((room - gap) / 2 - nm - 14) / 1.32), lift = h * .3, ch = Math.min((room - gap) / 2, nm + 16 + h + lift + (side ? 0 : wide ? 26 : W >= 640 ? 60 : 34)), all = ch * 2 + gap, D = side ? D0 : Math.min(H - all - 10, W * .58, wide ? 260 : 400), y0 = side ? (H - all) / 2 : Math.max(0, (H - all - D - 10) * .5);
      root.style.setProperty("--u", px(u)); root.style.setProperty("--h", px(h)); root.style.setProperty("--nm", px(nm)); root.style.setProperty("--cw", "12px"); root.style.setProperty("--lf", "14px"); pool(-6);
      L.forEach(function (c, i) {
        const s = c.root.style; s.left = px(lx); s.width = px(cw); s.top = px(y0 + i * (ch + gap)); s.height = px(ch); const y = nm + 6 + lift + (ch - nm - 12 - lift - h) / 2; let x = 13;
        const set = function (p, px0, py) { p.root.style.left = px(px0); p.root.style.top = px(py); };
        if (!packed) c.ps.forEach(function (p, j) { if (p.who === 1 && c.ps[j - 1].who === 0) x += u * 1.2; set(p, x, p.out ? y - lift : y); x += p.w * u; });
        else { ["m", "c"].forEach(function (k) { c.ps.forEach(function (p) { if (p.k === k && !p.out) { set(p, x, y); x += p.w * u; } }); }); c.ps.forEach(function (p) { if (p.out) p.root.classList.add("gone"); }); }
      });
      L.forEach(function (c) { c.name.style.fontSize = ""; const w = c.name.offsetWidth, f = parseFloat(getComputedStyle(c.name).fontSize); if (w > cw - 20) c.name.style.fontSize = px(f * (cw - 20) / w); });
      L.forEach(function (c) { const s = c.edge.style; s.left = px(13 + Math.min(L[0].v, L[1].v) * u); s.top = px(nm + 5); s.height = px(ch - nm - 11); });
      const r = D / 1.95; [[dough, D, side ? 0 : W * (wide ? .1 : .03)], [ron, r, side ? D * 1.04 : W * (wide ? .9 : .97) - r]].forEach(function (t) { const s = t[0].style; s.width = s.height = px(t[1]); s.left = px(t[2]); s.top = px(H - t[1]); }); yard.style.top = px(side ? H - D * .3 : H - D * .45);
    }
    cur = { fit: fit }; fit(); say("which");
    root.addEventListener("pointerdown", function (e) { L.forEach(function (c) { if (inside(c.root, e, 0)) { c.ps.forEach(function (p) { if (inside(p.root, e, 4)) again(p.root, "w38-no"); }); sfx("m_wood", 0.35); } }); });
    // 뺄 것은 빠지고 통나무, 널빤지 차례로 붙는다 → 두 줄의 끝을 견준다
    async function pack() { packed = true; fit(); sfx("whoosh", 0.5); await after(750, tok); L.forEach(function (c) { c.edge.classList.add("on"); }); sfx("note_bell", 0.5); await after(500, tok); }
    ["위쪽", "아래쪽", "같아"].forEach(function (label, i) {
      const b = button(label, "", async function () {
        if (busy) return; busy = true;
        if (i !== d.right) {
          b.disabled = true; btns.forEach(function (x) { x.classList.add("w38-dim"); }); pose(dough, DOUGH, "point"); await heard(tok); say("align"); await after(500, tok); if (!packed) await pack(); L.forEach(function (c) { again(c.edge, "w38-flash"); }); await rest(1100, tok);
          busy = false; say("which"); pose(dough, DOUGH, "think"); btns.forEach(function (x) { x.classList.remove("w38-dim"); }); return;
        }
        actions.textContent = ""; sfx("correct", 0.7); await heard(tok); if (!packed) await pack();
        L.forEach(function (c, j) { exprInto(c.name, c.q, c.v); if (d.right === 2 || d.right === j) c.root.classList.add("win"); }); fit(); say(d.right === 2 ? "same" : "longer"); pose(dough, DOUGH, "cheer"); pose(ron, RON, "cheer"); sfx("sparkle", 0.7); burst(L[d.right === 1 ? 1 : 0].root, 10);
        await rest(1200, tok); button("다 했다 →", "primary", tell);
      }); btns.push(b);
    });
  }

  /* 4: 말로 설명해 보기(어른이 듣고 확인). 다리를 톡 누르면 m 와 cm 가 어떻게 모였는지 다시 보인다 */
  function tell() {
    const q = R(), add = q.op === "+"; enter(3, "say"); const P = makeSite(q, { ron: add ? "R" : "home" }), t = parts(q);
    if (add) P.ps.forEach(P.seat); else { for (const k of ["m", "c"]) for (let i = 0; i < P.need[k]; i++) P.give(P.list("bridge", k).pop()); P.joined = true; }
    P.place(); P.chips(t); setEq(q, calc(q)); say("tell"); P.dog("think"); P.pup(add ? "sit" : "count");
    P.on = function (e) { const k = P.zoneAt(e); if (!k) { P.nudge(); return; } const j = P.joined ? (e.clientX - P.root.getBoundingClientRect().left - P.g.x0 < P.list("bridge", "m").length * 10 * P.g.u ? "m" : "c") : k; P.beat(j); P.beat(j, "give"); again(j === "m" ? P.cm : P.cc, "w38-in"); sfx(j === "m" ? "note_bell" : "note_marimba", 0.6); };
    actions.appendChild(el("p", "why-note w38-note", add ? "어른에게: “m는 m끼리, cm는 cm끼리 더하면 돼!”라고 말하면 성공이에요." : "어른에게: “m는 m에서, cm는 cm에서 빼면 돼!”라고 말하면 성공이에요."));
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    const a = el("a", "why-btn w38-map", "지도로"); a.href = "./"; actions.appendChild(a); K.finish(); P.fit();
  }

  intro();
})();
