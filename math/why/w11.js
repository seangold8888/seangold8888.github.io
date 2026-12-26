/* 11주: 뛰어 세기. 1씩·10씩·100씩 뛰면 그 자리(칸) 물건만 하나 늘고, 열 개가 차면 큰 것 하나가 되어 앞 칸으로 넘어간다.
   세 칸 창고(백 상자 · 십 상자 · 낱개)와 발판 셋. 로니는 발판마다 뛰는 높이가 다르다.
   순서: 만지기(발판 누르기) → 눈으로 맞히기(9에서 한 번 더) → 견주기(누구 간식이 더 많아질까) → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 11, voice: "voice/w11/" });
  const msg = K.msg, stage = K.stage, actions = K.actions, calm = K.calm, DOG = K.DOG, RON = K.RON;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, setEq = K.setEq, button = K.button, burst = K.burst;
  const WOW = "art/w11-dough-wow.webp", JUMP = "art/w11-ronnie-jump.webp", DJUMP = "art/w11-dough-jump.webp";
  const PLACES = [100, 10, 1];
  const ART = { 100: "art/num-hundred.webp", 10: "art/w05-box.webp" }, OPEN = "art/num-hundred-open.webp";
  const CKS = ["art/cookie-bone.webp", "art/cookie-heart.webp"]; // 판마다 낱개 과자 모양을 바꾼다
  const NAME = { 100: "백 상자", 10: "십 상자", 1: "낱개" };
  const TIMES = { 1: "한", 2: "두", 3: "세", 5: "다섯", 10: "열" };
  // 로니가 뛰는 높이(창고 한 칸 너비의 몇 배)와 걸리는 시간, 소리
  const HOP = { 1: { h: 0.14, ms: 300, s: "step" }, 10: { h: 0.5, ms: 460, s: "jump" }, 100: { h: 1.35, ms: 720, s: "bigjump" } };
  const LAND = { 1: "pop", 10: "pop2", 100: "m_wood" };
  /* 한 판: 발판을 눌러 볼 수 / 눈으로 맞힐 [수, 몇씩](그 자리가 9) / 견줄 것 {처음 수, 도우 [몇씩, 몇 번], 로니 [몇씩, 몇 번]}
     어느 판도 999를 넘지 않는다. 견주기의 답은 로니 · 똑같아 · 도우 · 똑같아. */
  const ROUNDS = [
    { play: 234, look: [294, 10], duo: { n: 245, a: [10, 3], b: [100, 3] } },
    { play: 352, look: [493, 10], duo: { n: 320, a: [10, 10], b: [100, 1] } },
    { play: 416, look: [159, 1], duo: { n: 130, a: [100, 2], b: [10, 5] } },
    { play: 521, look: [392, 10], duo: { n: 150, a: [100, 1], b: [10, 10] } }
  ];
  let round = 0;
  function R() { return ROUNDS[round % ROUNDS.length]; }

  // 내레이션 줄 길이(초). kit 의 speak 는 앞 줄을 바로 끊으므로, 화면이 스스로 잇는 줄은 앞 줄이 끝난 뒤에 말한다
  const LEN = { p1: 2.99, r1: 2.68, p10: 2.98, r10: 3.1, p100: 3.22, r100: 4.18, rule: 3.3, look10: 3.31, look1: 3.39, nofit: 4.18, stay: 3.13, ten1: 3.46, again: 2.42, right: 5.27, which: 2.32, which2: 2.55, diff: 3.52, same10: 4.66, tell: 1.99 };
  let talkEnd = 0;
  function say(text, name) { K.say(text, name); if (name) talkEnd = Date.now() + (LEN[name] || 3.5) * 1000 + 250; }
  // 말이 끝나기를 기다릴 때는 kit 의 wait 를 쓰지 않는다(움직임 줄임 화면에서 0.06초로 줄어 말이 끊긴다)
  function quiet() { const d = talkEnd - Date.now(); return d > 0 ? new Promise(function (r) { setTimeout(r, d); }) : Promise.resolve(); }
  // 아이가 눌러서 나오는 말: 글은 바로 바꾸고, 목소리는 앞 줄이 끝난 뒤에(앞 줄을 끊지 않는다)
  let after = 0;
  function sayAfter(text, name) { const id = ++after; msg.textContent = text; return quiet().then(function () { if (id === after && msg.textContent === text) say(text, name); }); }

  // 화면이 낮아 세로로 넘치면 무대의 물건을 조금씩 줄여 한 화면에 맞춘다(단계가 바뀌면 처음 크기로)
  let fitK = 1;
  function fit() { const de = document.documentElement; let n = 0; while (de.scrollHeight > window.innerHeight && fitK > 0.45 && n++ < 14) { fitK = Math.max(0.45, fitK - 0.05); stage.style.setProperty("--k", fitK); } }
  function unfit() { fitK = 1; stage.style.setProperty("--k", 1); }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(K.scene.parentNode);
  window.addEventListener("resize", function () { unfit(); fit(); });
  function clear(step, eqOn) { K.clear(step); unfit(); stage.classList.add("w11-stage"); K.eq.classList.toggle("w11-off", !eqOn); }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function pose(d, src, anim) { d.src = src; d.classList.remove("run", "cheer"); if (anim) again(d, anim); }
  function digits(n) { return { 100: Math.floor(n / 100), 10: Math.floor(n / 10) % 10, 1: n % 10 }; }
  // 자리를 옮긴 조각이 옛 자리에서 새 자리로 날아온다
  function flip(n, from, ms) {
    if (calm || !n.animate) return Promise.resolve();
    const to = n.getBoundingClientRect(), s = to.width ? from.width / to.width : 1;
    return n.animate([{ transformOrigin: "0 0", transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + s + ")" }, { transformOrigin: "0 0", transform: "none" }], { duration: ms, easing: "cubic-bezier(.3,.8,.4,1)" }).finished.catch(function () {});
  }

  /* 도우와 말풍선. 말풍선에는 뛰어 센 수가 차례로 적힌다: 234 → 244 → 254 */
  function makeHost(src) {
    const root = el("div", "w11-host"), d = img(src, "why-dog w11-dough", "도우"), bub = el("p", "w11-bub");
    bub.setAttribute("aria-live", "polite"); root.appendChild(d); root.appendChild(bub);
    let list = [];
    function draw(ask) {
      bub.textContent = "";
      list.slice(-4).forEach(function (v, i, a) { if (i) bub.appendChild(el("i", "", "→")); bub.appendChild(el("b", i === a.length - 1 && !ask ? "now" : "", String(v))); });
      if (ask) { bub.appendChild(el("i", "", "→")); bub.appendChild(el("b", "now ask", "?")); }
    }
    return { root: root, d: d, bub: bub, start: function (v, ask) { list = [v]; draw(ask); }, push: function (v) { list.push(v); draw(false); } };
  }

  /* 세 칸 창고. 칸마다 물건이 아래에서부터 세 개씩 쌓이고(열 번째는 칸 위로 삐죽 올라온다), 지붕의 간판 세 장이 그 수를 적는다.
     opt.pads: 발판 셋과 로니가 함께 선다. opt.mini: 견주기용 작은 창고(지붕 없이 딱지가 칸 아래) */
  function makeHouse(n, opt) {
    opt = opt || {};
    const root = el("div", "w11-house" + (opt.mini ? " w11-mini" : "")), sign = el("div", "w11-sign"), row = el("div", "w11-bays"), bays = {}, d0 = digits(n);
    if (!opt.mini) { const top = el("div", "w11-top"); top.appendChild(img("art/w11-roof.webp", "w11-roof")); top.appendChild(sign); root.appendChild(top); }
    PLACES.forEach(function (p) {
      const b = el("div", "w11-bay w11-b" + p), items = el("div", "w11-items"), tag = el("b", "w11-tag w11-t" + p);
      b.appendChild(items); row.appendChild(b); sign.appendChild(tag); bays[p] = { el: b, items: items, tag: tag, list: [] };
    });
    root.appendChild(row); if (opt.mini) root.appendChild(sign);
    const h = { root: root, bays: bays, hidden: false, pads: {}, ron: null, onPad: null };
    function item(p) { return img(p === 1 ? CKS[round % CKS.length] : ART[p], "w11-it w11-i" + p); }
    function put(p, from, ms) { const b = bays[p], it = item(p); b.items.appendChild(it); b.list.push(it); if (from) flip(it, from, ms || 260); else again(it, "w11-pop"); return it; }
    h.value = function () { return bays[100].list.length * 100 + bays[10].list.length * 10 + bays[1].list.length; };
    // 간판: 칸에 든 개수 그대로. 열 개가 되면 한 장에 "10"이 끼어 흔들린다. hidden 이면 물음표
    h.tags = function () {
      PLACES.forEach(function (p) {
        const c = bays[p].list.length, t = bays[p].tag;
        t.textContent = h.hidden && c < 10 ? "?" : String(c); t.classList.toggle("w11-over", c >= 10);
      });
      root.setAttribute("aria-label", h.hidden ? "간식 창고" : "간식 창고, " + NAME[100] + " " + bays[100].list.length + "개, " + NAME[10] + " " + bays[10].list.length + "개, " + NAME[1] + " " + bays[1].list.length + "개");
    };
    PLACES.forEach(function (p) { for (let i = 0; i < d0[p]; i++) { bays[p].list.push(bays[p].items.appendChild(item(p))); } });
    h.tags();
    // 그 자리 물건이 하나 는다
    h.add = function (p, from) { put(p, from); sfx(LAND[p], 0.6); h.tags(); again(bays[p].tag, "w11-bump"); again(bays[p].el, "w11-thump"); };
    h.full = function (p) { return bays[p].list.length >= 10; };
    // 어느 칸이 움직이는 중인지: 그 칸만 밝고 나머지는 잠잠하다(0 이면 모두 보통)
    h.focus = function (p) {
      PLACES.forEach(function (q) { bays[q].el.classList.toggle("w11-live", q === p); bays[q].el.classList.toggle("w11-still", !!p && q !== p); bays[q].tag.classList.toggle("w11-still", !!p && q !== p); if (h.pads[q]) { h.pads[q].classList.toggle("w11-on", q === p); h.pads[q].classList.toggle("w11-rest", !!p && q !== p); } });
    };
    /* 열 개가 찼다: 반 박자 멈춘 뒤 열 개가 한데 모여 큰 것 하나로 바뀌고('펑!'), 앞 칸으로 넘어간다.
       십 상자 10개는 궤짝이 열려 담긴 뒤 닫히고, 낱개 10개는 십 상자 하나가 된다 */
    h.carry = async function (p, soft) {
      const b = bays[p], up = p * 10;
      b.el.classList.add("w11-full");
      await wait(soft ? 300 : 650);
      const pack = img(p === 10 ? OPEN : ART[10], "w11-pack"); b.el.appendChild(pack);
      const c = pack.getBoundingClientRect(), moves = [];
      b.list.forEach(function (it) {
        const r = it.getBoundingClientRect();
        if (!calm && it.animate) moves.push(it.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + (c.left + c.width / 2 - r.left - r.width / 2) + "px," + (c.top + c.height / 2 - r.top - r.height / 2) + "px) scale(.3)", opacity: 0.2 }], { duration: 380, easing: "ease-in", fill: "forwards" }).finished.catch(function () {}));
      });
      sfx("whoosh", soft ? 0.3 : 0.5);
      await Promise.all(moves); await wait(soft ? 60 : 160);
      b.list.forEach(function (it) { it.remove(); }); b.list = [];
      pack.src = ART[up]; again(pack, "w11-bang"); b.el.classList.remove("w11-full");
      sfx("unlock", soft ? 0.5 : 0.85); if (!soft) { sfx("sparkle", 0.6); burst(pack, 12, [ART[p] || CKS[round % CKS.length], ART[up]]); }
      await wait(soft ? 420 : 760);
      const from = pack.getBoundingClientRect(); pack.remove();
      put(up, from, 460); sfx("whoosh", 0.4);
      await wait(calm ? 0 : 470);
      sfx(LAND[up], 0.7); h.tags(); again(bays[up].tag, "w11-bump"); again(bays[up].el, "w11-thump"); again(b.tag, "w11-bump");
    };
    if (opt.pads) {
      const padRow = el("div", "w11-pads"), ron = img(RON.sit, "why-dog small w11-ron", "로니");
      PLACES.forEach(function (p, i) {
        const b = el("button", "w11-pad w11-p" + p); b.type = "button"; b.setAttribute("aria-label", p + "씩 발판");
        b.appendChild(img("art/w11-pad.webp", "w11-padimg")); b.appendChild(el("span", "w11-padname", p + "씩"));
        b.addEventListener("click", function () { if (h.onPad) h.onPad(p); });
        padRow.appendChild(b); h.pads[p] = b; b.dataset.i = i;
      });
      padRow.appendChild(ron); root.appendChild(padRow); h.ron = ron;
      h.stand = function (p) { ron.style.setProperty("--i", h.pads[p].dataset.i); };
      h.stand(1);
      // 로니가 그 발판으로 뛴다. 1씩은 폴짝, 10씩은 껑충, 100씩은 창고 지붕까지 훌쩍. 꼭대기에서 물건이 칸으로 날아간다
      h.jump = async function (p) {
        const hop = HOP[p]; h.stand(p);
        ron.style.setProperty("--hop", hop.h); ron.style.setProperty("--ms", hop.ms + "ms");
        ron.src = JUMP; ron.classList.remove("run", "cheer"); again(ron, "w11-hop"); sfx(hop.s, 0.55);
        await wait(hop.ms * 0.5);
        h.add(p, ron.getBoundingClientRect());
        await wait(hop.ms * 0.5);
        ron.classList.remove("w11-hop"); ron.src = RON.sit; again(h.pads[p], "w11-squish");
      };
    }
    return h;
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    clear(-1); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", "뛰어 세기")); box.appendChild(title);
    const dogs = el("div", "dogs"); dogs.appendChild(img(DOG.point, "why-dog w11-dough", "도우")); dogs.appendChild(img(JUMP, "why-dog small w11-pup", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  function yard(host, h) { const y = el("div", "w11-yard"); y.appendChild(host.root); y.appendChild(h.root); stage.appendChild(y); return y; }

  /* 1부: 발판을 눌러 뛰어 세기. 1씩 세 번 → 10씩 세 번 → 100씩 세 번. 누른 발판의 칸만 하나씩 는다 */
  function play() {
    const N = R().play;
    clear(0);
    const host = makeHost(DOG.point), h = makeHouse(N, { pads: true }); yard(host, h);
    const STEPS = [
      { p: 1, ask: "1씩 발판을 꾹꾹 눌러 봐!", askV: "p1", done: "낱개 칸만 늘어났어!", doneV: "r1" },
      { p: 10, ask: "이번엔 10씩 발판!", askV: "p10", done: "십 상자 칸만 늘어났어!", doneV: "r10" },
      { p: 100, ask: "마지막은 100씩 발판!", askV: "p100", done: "백 상자만 늘고 뒤는 그대로!", doneV: "r100" }
    ];
    let step = 0, count = 0, busy = false, jumping = false, queued = false;
    function begin() { const s = STEPS[step]; count = 0; host.start(h.value()); h.focus(s.p); pose(host.d, DOG.point); say(s.ask, s.askV); busy = false; }
    h.onPad = async function (p) {
      if (busy && !jumping) return;
      const s = STEPS[step];
      if (p !== s.p) { again(h.pads[p], "w11-nope"); sfx("poke", 0.4); return; } // 쉬는 발판: 살짝 흔들리고 만다
      if (jumping) { queued = true; return; } // 뛰는 중에 또 누르면 한 번은 기억해 두었다가 이어서 뛴다
      busy = true; jumping = true;
      await h.jump(p); host.push(h.value()); jumping = false;
      if (++count < 3) { busy = false; if (queued) { queued = false; h.onPad(p); } return; }
      queued = false;
      h.focus(0); h.pads[p].classList.add("w11-rest");
      await quiet(); await wait(350);
      if (step < 2) {
        say(s.done, s.doneV); pose(host.d, DOG.think); again(h.bays[p].el, "w11-thump");
        await quiet(); await wait(300);
        step++; begin(); return;
      }
      // 깨닫는 순간: 반 박자 멈춘 뒤, 뒤의 두 칸은 그대로인데 백 상자만 셋이 늘어난 것을 크게 보여 준다
      await wait(500);
      h.focus(100); h.pads[100].classList.remove("w11-on"); say(s.done, s.doneV); pose(host.d, WOW); pose(h.ron, RON.cheer, "cheer");
      sfx("fanfare", 0.6); sfx("bark_roni", 0.5); burst(h.bays[100].el, 14, [ART[100], ART[10]]);
      await quiet(); await wait(300);
      h.focus(0); PLACES.forEach(function (q) { h.pads[q].classList.add("w11-rest"); });
      say("몇씩 뛰는지에 따라 칸이 달라!", "rule"); pose(host.d, DOG.cheer, "cheer"); pose(h.ron, RON.sit);
      await quiet();
      button("눈으로 맞히기 →", "primary", look);
    };
    begin();
  }

  /* 2부: 눈으로 맞히기. 그 자리가 9인데 한 번 더 뛰면? 틀리면 화면이 보여 준 뒤 다시 묻는다
     보기: 맞는 수 / 다른 칸이 는 수(294 → 295) / 한 칸에 10을 그대로 적은 수(294 → 2104) */
  function look() {
    const n = R().look[0], p = R().look[1], right = n + p, d = digits(n), other = p === 10 ? 1 : 10;
    const wrongPlace = n + other, glued = p === 10 ? Number(String(d[100]) + "10" + d[1]) : Number(String(d[100]) + d[10] + "10");
    clear(1);
    const host = makeHost(DOG.think), h = makeHouse(n, { pads: true }); yard(host, h);
    host.start(n, true); h.focus(p); h.stand(p);
    h.pads[p].classList.remove("w11-on"); h.pads[p].classList.add("w11-mark"); // 여기서는 누르는 발판이 아니라 "이 발판으로 뛴다"는 표시만
    say(p + "씩 한 번 더! 몇이 될까?", p === 10 ? "look10" : "look1");
    let shown = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (b) { b.disabled = on || b.dataset.wrong === "1"; }); }
    // 한 번 더 뛴다: 열 번째가 칸 위로 삐죽 → 멈춤 → 펑! 앞 칸으로
    async function demo(loud) {
      await h.jump(p);
      msg.textContent = "열 개가 꽉 찼어!"; pose(host.d, WOW);
      await wait(loud ? 500 : 900);
      h.hidden = !loud; // 다시 물을 때는 넘어간 뒤의 간판을 가린다(그림을 보고 답하게)
      await h.carry(p, false);
    }
    const order = [[wrongPlace, right, glued], [right, glued, wrongPlace], [glued, wrongPlace, right], [wrongPlace, glued, right]][round % 4];
    order.forEach(function (v) {
      const btn = button(String(v), "w11-opt", async function () {
        if (busy) return;
        if (v !== right) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (shown) { sayAfter("자, 이제 몇이 됐을까?", "again"); return; }
          shown = true; busy = true; lock(true);
          if (v === glued) {
            // 네 칸짜리 간판은 세 칸 창고에 걸리지 않는다: 내려오다 통 튕겨 나간다
            const big = el("div", "w11-big4"); String(v).split("").forEach(function (ch) { big.appendChild(el("b", "", ch)); });
            h.root.appendChild(big); sfx("whoosh", 0.4); setTimeout(function () { sfx("poke", 0.7); }, calm ? 0 : 420); setTimeout(function () { big.remove(); }, calm ? 0 : 1900);
            pose(host.d, DOG.think); await sayAfter("칸은 세 개인데 숫자가 네 개!", "nofit");
          } else if (p === 1) {
            // 1씩인데 십 상자가 는 수를 골랐다(159 → 169): 낱개 칸을 가리킨다. 아홉 개에 하나가 더 오면 열 개
            again(h.bays[1].el, "w11-thump"); again(h.bays[1].tag, "w11-bump"); sfx("poke", 0.6);
            pose(host.d, DOG.point); await sayAfter("낱개가 열 개가 되면?", "ten1");
          } else {
            // 10씩인데 낱개가 는 수를 골랐다(294 → 295): 낱개 칸은 꼼짝하지 않는다
            again(h.bays[other].el, "w11-nope"); again(h.bays[other].tag, "w11-nope"); sfx("poke", 0.6);
            pose(host.d, DOG.think); await sayAfter("어? 그 칸은 꼼짝 안 했어!", "stay");
          }
          await quiet(); await wait(250);
          await demo(false); host.start(n, true);
          await wait(300);
          say("자, 이제 몇이 됐을까?", "again"); pose(host.d, DOG.point); busy = false; lock(false);
          return;
        }
        busy = true; actions.textContent = ""; after++; // 기다리던 "다시 묻는 말"은 버린다(정답 말과 겹치지 않게)
        await quiet();
        if (!shown) await demo(true);
        h.hidden = false; h.tags(); h.focus(0); host.push(right);
        PLACES.forEach(function (q) { again(h.bays[q].tag, "w11-bump"); });
        say("맞아! 열 개가 차면 앞 칸으로!", "right"); sfx("correct", 0.7); sfx("bark_dough", 0.4); burst(host.bub, 10);
        pose(host.d, DOG.cheer, "cheer"); pose(h.ron, RON.cheer, "cheer");
        await quiet();
        button("하나 더 →", "primary", duo);
      });
      btns.push(btn);
    });
  }

  /* 3부: 견주기. 같은 수에서 도우와 로니가 서로 다르게 뛴다. 누구 간식이 더 많아질까? */
  function duo() {
    const D = R().duo, va = D.n + D.a[0] * D.a[1], vb = D.n + D.b[0] * D.b[1], right = va === vb ? 0 : (va > vb ? -1 : 1);
    clear(2); stage.classList.add("w11-duo"); say("누구 간식이 더 많아질까?", "which");
    function side(isDough, spec) {
      const root = el("div", "w11-side"), head = el("div", "w11-head"), d = img(isDough ? DOG.sit : RON.sit, "why-dog " + (isDough ? "w11-dough" : "small w11-pup"), isDough ? "도우" : "로니");
      const plan = el("p", "w11-plan"), total = el("b", "w11-total"), h = makeHouse(D.n, { mini: true });
      plan.appendChild(el("b", "", spec[0] + "씩")); plan.appendChild(el("span", "", TIMES[spec[1]] + " 번"));
      head.appendChild(d); head.appendChild(plan); head.appendChild(total); root.appendChild(head); root.appendChild(h.root); stage.appendChild(root);
      return {
        root: root, d: d, h: h,
        // 정해진 만큼 뛴다(열 번이면 빠르게). 뛰는 자세로 바뀌고, 100씩은 10씩보다 높이 뛴다. 열 개가 차면 앞 칸으로 넘어간다
        run: async function () {
          const ms = spec[1] > 5 ? 260 : 480;
          h.hidden = true; h.focus(spec[0]);
          d.src = isDough ? DJUMP : JUMP; d.style.setProperty("--up", spec[0] === 100 ? 0.34 : 0.16); d.style.setProperty("--ms", (ms - 30) + "ms");
          for (let i = 0; i < spec[1]; i++) {
            again(d, "w11-bob"); h.add(spec[0]); sfx(HOP[spec[0]].s, 0.3);
            await wait(ms);
            if (h.full(spec[0])) await h.carry(spec[0], true);
          }
          d.classList.remove("w11-bob"); d.src = isDough ? DOG.sit : RON.sit; h.focus(0);
        },
        show: function (v) { h.hidden = false; h.tags(); total.textContent = String(v); again(total, "w11-bump"); }
      };
    }
    const A = side(true, D.a), B = side(false, D.b);
    new Image().src = DJUMP; // 뛰는 자세 그림을 미리 받아 둔다
    let ran = false, busy = false; const btns = [];
    function lock(on) { btns.forEach(function (b) { b.disabled = on || b.dataset.wrong === "1"; }); }
    async function run() { ran = true; msg.textContent = "같이 뛰어 보자!"; await wait(500); await Promise.all([A.run(), B.run()]); await wait(400); }
    [["도우", -1], ["똑같아", 0], ["로니", 1]].forEach(function (c) {
      const btn = button(c[0], "w11-opt", async function () {
        if (busy) return;
        if (c[1] !== right) {
          btn.dataset.wrong = "1"; btn.disabled = true;
          if (ran) { sayAfter("뛰어 보니 누가 더 많아?", "which2"); return; }
          // 틀리면 둘 다 뛰어 보인 뒤(수는 가린 채) 다시 묻는다
          busy = true; lock(true); await quiet(); await run();
          say("뛰어 보니 누가 더 많아?", "which2"); busy = false; lock(false);
          return;
        }
        busy = true; actions.textContent = ""; after++;
        await quiet();
        if (!ran) await run();
        await wait(500); // 반 박자
        A.show(va); B.show(vb); sfx("pop", 0.7);
        if (right <= 0) { A.root.classList.add("win"); pose(A.d, DOG.cheer, "cheer"); }
        if (right >= 0) { B.root.classList.add("win"); pose(B.d, RON.cheer, "cheer"); }
        // 똑같은 판은 둘 다 "10씩 열 번 = 100씩 한 번"(목소리 줄이 그 수를 말한다)
        say(right === 0 ? "10씩 열 번 = 100씩 한 번!" : "맞아! 100씩 뛴 쪽이 훨씬 많아!", right === 0 ? "same10" : "diff");
        sfx("correct", 0.7); sfx(right > 0 ? "bark_roni" : "bark_dough", 0.5); burst(msg, 10);
        await quiet();
        button("다 했다 →", "primary", tell);
      });
      btns.push(btn);
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const n = R().look[0], p = R().look[1];
    clear(3, true); setEq([String(n), "→", [String(n + p), "ten"]]); say("왜 그럴까? 말해 줘!", "tell");
    const box = el("div", "why-intro"), dogs = el("div", "dogs");
    dogs.appendChild(img(DOG.think, "why-dog w11-dough", "도우")); dogs.appendChild(img(RON.sit, "why-dog small w11-pup", "로니")); box.appendChild(dogs);
    box.appendChild(el("p", "why-note", "어른에게: “" + p + "씩 뛰면 그 칸만 하나 늘고, 열 개가 차면 큰 것 하나가 되어 앞 칸으로 넘어가서”라고 말하면 성공이에요."));
    stage.appendChild(box);
    button("다른 수로 한 번 더", "primary", function () { round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
