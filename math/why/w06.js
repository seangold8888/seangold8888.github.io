/* 6주: 덧셈과 뺄셈은 한 가족. 가려진 수는 전체에서 아는 수를 빼면 나온다.
   쟁반(모두 t개) = 보자기 아래 h개 + 보이는 v개. 보이는 쿠키를 접시로 치우면 전체 줄에서 그만큼 빠지고 남은 칸이 숨은 수.
   순서: 만지기 → 눈으로 맞히기 → 견주기 → 말하기. */
(function () {
  "use strict";
  const K = window.WhyKit.start({ week: 6, voice: "voice/w06/" });
  const eq = K.eq, msg = K.msg, stage = K.stage, actions = K.actions, scene = K.scene, calm = K.calm, DOG = K.DOG, RON = K.RON;
  const sfx = K.sfx, wait = K.wait, el = K.el, img = K.img, say = K.say, josa = K.josa, setEq = K.setEq, button = K.button, clear = K.clear, burst = K.burst;
  const BONE = "art/cookie-bone.webp", HEART = "art/cookie-heart.webp", ART = "art/w06-";
  // h = 가려진 수, v = 보이는 수, flip = 가려진 쪽이 오른쪽(v + □). opts = 눈으로 맞히기 보기(마지막은 더해 버린 수)
  const ROUNDS = [
    { play: { h: 8, v: 5 }, look: { h: 6, v: 5, opts: [6, 7, 16] } },
    { play: { h: 7, v: 4 }, look: { h: 8, v: 4, opts: [7, 8, 16] } },
    { play: { h: 8, v: 6 }, look: { h: 8, v: 7, opts: [7, 8, 22] } },
    { play: { h: 5, v: 7, flip: true }, look: { h: 7, v: 6, flip: true, opts: [7, 8, 19] } }
  ];
  let round = +((location.search.match(/[?&]r=(\d)/) || [])[1] || 0);   // ?r=3 처럼 주면 그 판부터(검사용)
  const PLATE_ORDER = [1, 2, 5, 6, 0, 3, 4, 7];
  const Q = ["□", "w06-q"];
  function eqAdd(p, known) {
    const hh = known ? [String(p.h), "moved"] : Q, t = String(p.h + p.v);
    return p.flip ? [String(p.v), "+", hh, "=", t] : [hh, "+", String(p.v), "=", t];
  }
  function eqSub(p, known) { return [String(p.h + p.v), "−", String(p.v), "=", known ? [String(p.h), "moved"] : Q]; }
  function eqText(parts) { return parts.map(function (x) { return typeof x === "string" ? x : x[0]; }).join(" "); }
  function fillEq(node, parts) {
    node.textContent = "";
    parts.forEach(function (x) { node.appendChild(typeof x === "string" ? el("span", "", x) : el("span", x[1], x[0])); });
  }

  /* 장면 하나: 이름표(모두 t) + 전체 줄 + 쟁반(보자기 쪽 h개, 보이는 쪽 v개) + 접시 + 강아지
     opt.mini = 견주기 카드용 작은 쟁반만, opt.bare = 보자기 없이 다 보임, opt.line = 전체 줄을 처음부터 보임 */
  function makeSet(p, opt) {
    opt = opt || {};
    const h = p.h, v = p.v, t = h + v;
    const root = el("div", "w06-set" + (p.flip ? " flip" : "") + (opt.mini ? " mini" : ""));
    const tray = el("div", "why-tray w06-tray"); tray.setAttribute("aria-label", "쿠키가 모두 " + t + "개인 쟁반");
    function zone(kind, n, src, alt) {
      const z = el("div", "w06-zone " + kind), spots = [];
      for (let i = 0; i < n; i++) { const s = el("div", "w06-spot"); s.appendChild(img(src, "why-cookie", alt)); spots.push(s); z.appendChild(s); }
      tray.appendChild(z); return { root: z, spots: spots };
    }
    const hide = zone("hide", h, BONE, "도우 쿠키"), show = zone("show", v, HEART, "로니 쿠키");
    let cloth = null;
    if (!opt.bare) {
      hide.root.classList.add("hid");
      cloth = el("button", "w06-cloth"); cloth.type = "button"; cloth.setAttribute("aria-label", "빨간 보자기");
      cloth.appendChild(img(ART + "cloth.webp", "", "")); hide.root.appendChild(cloth);
    }
    const set = { root: root, tray: tray, cloth: cloth, hideZone: hide.root };
    let sign = null, line = null, hidTok = [], visTok = [], pill = null, plate = null, pslots = [], dough = null, ronnie = null;
    if (!opt.mini) {
      const top = el("div", "w06-top");
      sign = el("p", "w06-sign", "모두 "); sign.appendChild(el("b", "", String(t))); top.appendChild(sign);
      line = el("div", "w06-line" + (opt.line ? "" : " wait")); line.setAttribute("aria-label", "쿠키 " + t + "개 줄");
      const toks = [];
      for (let i = 0; i < t; i++) {
        const hidden = p.flip ? i >= v : i < h, tk = el("i", "w06-tok " + (hidden ? "hide" : "show"));
        tk.appendChild(img(hidden ? BONE : HEART, "", "")); line.appendChild(tk); toks.push(tk);
        (hidden ? hidTok : visTok).push(tk);
      }
      if (!p.flip) visTok.reverse();   // 줄의 좌우는 쟁반과 같다. 보이는 쪽 바깥 끝에서부터 빠진다(칸은 보자기를 걷기 전까지 모두 같은 모양)
      top.appendChild(line); root.appendChild(top);
      dough = img(DOG.sit, "why-dog w06-dough", "도우"); root.appendChild(dough);
    }
    root.appendChild(tray);
    if (!opt.mini) {
      ronnie = img(RON.sit, "why-dog small w06-ron", "로니"); root.appendChild(ronnie);
      plate = el("div", "w06-plate"); plate.appendChild(img(ART + "plate.webp", "w06-plate-img", "접시"));
      const grid = el("div", "w06-pgrid"), cells = [];
      for (let i = 0; i < 8; i++) { const s = el("div", "w06-pslot"); cells.push(s); grid.appendChild(s); }
      pslots = PLATE_ORDER.map(function (i) { return cells[i]; });
      plate.appendChild(grid); root.appendChild(plate);
    }
    set.pose = function (d, r) {
      if (dough && d) { dough.src = DOG[d]; dough.classList.toggle("cheer", d === "cheer"); }
      if (ronnie && r) { ronnie.src = RON[r]; ronnie.classList.toggle("run", r === "run"); ronnie.classList.toggle("cheer", r === "cheer"); }
    };
    function replay(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
    function fly(c, from, ms) {
      if (!c.animate || calm) return Promise.resolve();
      const to = c.getBoundingClientRect();
      return c.animate([{ transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + (from.width / (to.width || 1)) + ")" }, { transform: "none" }], { duration: ms || 320, easing: "cubic-bezier(.3,.8,.4,1)" }).finished.catch(function () {});
    }
    let out = 0, movable = false, counted = false, onDone = null, opened = false;
    set.allOut = function () { return out >= v; };
    // 보이는 쿠키 하나를 접시로. 쟁반 자리에는 그림자, 전체 줄에서는 한 칸이 빠진다
    function move(spot, quiet) {
      const c = spot.querySelector(".why-cookie"); if (!c || !plate) return Promise.resolve(false);
      const from = c.getBoundingClientRect(), slot = pslots[out];
      c.style.transform = ""; c.classList.remove("dragging", "landed"); spot.classList.remove("loose"); spot.classList.add("gone");
      slot.appendChild(c); c._home = spot;
      if (visTok[out]) visTok[out].classList.add("off");
      out++; sfx("pop", quiet ? 0.4 : 0.8);
      return fly(c, from).then(function () { c.classList.add("landed"); return true; });
    }
    function count(quick) {
      if (!line || counted) return Promise.resolve();
      counted = true; let p0 = Promise.resolve();
      hidTok.forEach(function (tk) {
        p0 = p0.then(function () { tk.classList.add("lit"); if (!quick) sfx("note_marimba", 0.55); return quick ? null : wait(130); });
      });
      return p0.then(function () {
        if (!pill) { pill = el("b", "w06-count", h + "칸"); line.appendChild(pill); }
        const a = hidTok[0], b = hidTok[hidTok.length - 1];
        // 줄이 두 줄로 꺾이면 남은 칸 바로 아래(빈 둘째 줄 위), 한 줄이면 남은 칸 오른쪽(빈 칸 위)에 붙인다
        // 가려진 쪽이 오른쪽인 판: 한 줄이면 남은 칸 왼쪽(빈 칸 위), 꺾이면 마지막 칸 오른쪽(둘째 줄의 빈 자리)
        const wrap = line.children[t - 1].offsetTop > line.children[0].offsetTop + 2, under = !p.flip && wrap, left = !!p.flip && !wrap, at = left ? a : b;
        pill.classList.toggle("under", under); pill.classList.toggle("left", left);
        pill.style.left = (under ? (a.offsetLeft + b.offsetLeft + b.offsetWidth) / 2 : left ? a.offsetLeft - 8 : b.offsetLeft + b.offsetWidth + 8) + "px";
        pill.style.top = (under ? b.offsetTop + b.offsetHeight + 3 : at.offsetTop + at.offsetHeight / 2) + "px"; pill.hidden = false;
      });
    }
    set.count = count;
    function uncount() { counted = false; hidTok.forEach(function (tk) { tk.classList.remove("lit"); }); if (pill) pill.hidden = true; }
    set.moveAll = function (quiet) {
      let p0 = Promise.resolve();
      show.spots.forEach(function (s) { p0 = p0.then(function () { return s.classList.contains("gone") ? null : move(s, quiet).then(function () { return wait(110); }); }); });
      return p0;
    };
    // 접시의 쿠키가 쟁반 제자리로 돌아온다(다시 합치기)
    set.back = function () {
      uncount(); let p0 = Promise.resolve();
      show.spots.slice().reverse().forEach(function (s) {
        p0 = p0.then(function () {
          if (!s.classList.contains("gone")) return null;
          const c = pslots[out - 1].querySelector(".why-cookie"); if (!c) return null;
          const from = c.getBoundingClientRect(); c.classList.remove("landed");
          c._home.appendChild(c); c._home.classList.remove("gone"); out--;
          if (visTok[out]) visTok[out].classList.remove("off");
          sfx("pop2", 0.5);
          return fly(c, from, 260).then(function () { c.classList.add("landed"); return wait(60); });
        });
      });
      return p0;
    };
    set.showLine = function () {
      if (!line || !line.classList.contains("wait")) return Promise.resolve();
      line.classList.remove("wait");
      Array.prototype.forEach.call(line.children, function (tk, i) { tk.style.animationDelay = (i * 60) + "ms"; tk.classList.add("in"); });
      sfx("count", 0.5);
      return wait(t * 60 + 350);
    };
    set.flash = function () { if (sign) replay(sign, "flash"); };
    set.nudge = function () { if (cloth && !opened) { replay(cloth, "nope"); sfx("poke", 0.6); } set.flash(); };
    // 보이는 쿠키를 누르거나 끌어 접시로 옮길 수 있게 한다. 다 옮기면 반 박자 쉬고 남은 칸을 센 뒤 cb
    set.movable = function (cb) {
      onDone = cb; movable = true;
      show.spots.forEach(function (s) { if (!s.classList.contains("gone")) s.classList.add("loose"); });
    };
    show.spots.forEach(function (spot) {
      let start = null;
      spot.addEventListener("pointerdown", function (e) {
        if (opt.mini || spot.classList.contains("gone")) return;
        if (!movable) { replay(spot, "shake"); sfx("poke", 0.4); return; }
        start = { x: e.clientX, y: e.clientY, far: false };
        try { spot.setPointerCapture(e.pointerId); } catch (err) {}
        spot.firstChild.classList.add("dragging");
      });
      spot.addEventListener("pointermove", function (e) {
        if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.abs(dx) + Math.abs(dy) > 8) start.far = true;
        spot.firstChild.style.transform = "translate(" + dx + "px," + dy + "px)";
      });
      function end(e) {
        if (!start) return; const s0 = start; start = null;
        const c = spot.querySelector(".why-cookie"); if (!c) return; c.classList.remove("dragging");
        const f = plate.getBoundingClientRect(), pad = 30;
        const over = e.clientX > f.left - pad && e.clientX < f.right + pad && e.clientY > f.top - pad && e.clientY < f.bottom + pad;
        if (e.type === "pointercancel" || (s0.far && !over) || !movable) { c.style.transform = ""; return; }
        move(spot).then(function () {
          if (out < v || !movable) return;
          movable = false;
          wait(500).then(function () { return count(); }).then(function () { if (onDone) onDone(); });
        });
      }
      spot.addEventListener("pointerup", end); spot.addEventListener("pointercancel", end);
    });
    // 보자기를 걷는다: 숨은 쿠키가 하나씩 튀어 오른다
    set.open = function () {
      if (!cloth || opened) return Promise.resolve();
      opened = true; cloth.classList.remove("ask", "nope"); cloth.classList.add("off"); cloth.disabled = true;
      hide.root.classList.remove("hid");
      hide.spots.forEach(function (s, i) {
        s.firstChild.style.animationDelay = (i * 80) + "ms"; s.classList.add("pop");
        setTimeout(function () { sfx("pop2", 0.45); }, calm ? 0 : i * 80);
      });
      hidTok.concat(visTok).forEach(function (tk) { tk.classList.add("real"); });
      return wait(h * 80 + 450);
    };
    // (견주기) 보이는 쿠키가 날아가고 그림자만 남는다
    set.take = function () {
      show.spots.forEach(function (s, i) { s.firstChild.style.animationDelay = (i * 90) + "ms"; s.classList.add("away", "gone"); setTimeout(function () { sfx("pop", 0.35); }, calm ? 0 : i * 90); });
      return wait(v * 90 + 500);
    };
    // 더해 버린 수만큼 올리려 하면 쟁반이 넘쳐 쏟아진다
    set.overflow = function () {
      set.flash(); replay(tray, "spill"); sfx("whoosh", 0.6);
      if (calm) return wait(60);
      const s = scene.getBoundingClientRect(), tr = tray.getBoundingClientRect(), size = Math.max(30, Math.min(56, tr.width / 7));
      for (let i = 0; i < v; i++) {
        const b = img(HEART, "w06-extra"), dir = i % 2 ? 1 : -1, x = tr.left - s.left - scene.clientLeft + tr.width * (0.12 + 0.76 * (i + 0.5) / v) - size / 2;
        b.style.width = b.style.height = size + "px"; b.style.left = x + "px"; b.style.top = (tr.top - s.top - scene.clientTop + tr.height * 0.25) + "px";
        scene.appendChild(b);
        b.animate([
          { transform: "translateY(-240px) rotate(0deg)", opacity: 0 },
          { transform: "translateY(-120px) rotate(40deg)", opacity: 1, offset: 0.15 },
          { transform: "translateY(0) rotate(0deg) scale(1.2,.8)", opacity: 1, offset: 0.34 },
          { transform: "translate(" + dir * 26 + "px,-22px) rotate(" + dir * 60 + "deg)", opacity: 1, offset: 0.5 },
          { transform: "translate(" + dir * (90 + i * 12) + "px," + (tr.height + 160) + "px) rotate(" + dir * 420 + "deg)", opacity: 0 }
        ], { duration: 1700, delay: i * 130, easing: "ease-in", fill: "both" });
        setTimeout(function () { sfx("thud", 0.35); }, 580 + i * 130);
        setTimeout(function () { b.remove(); }, 1900 + i * 130);
      }
      return wait(1900 + v * 130);
    };
    return set;
  }

  /* 한 지붕 세 수: 강아지 집 아래에 세 수 딱지와 두 식이 걸린다 */
  function makeHome(p, still) {
    const a = p.flip ? p.v : p.h, b = p.flip ? p.h : p.v, t = p.h + p.v;
    const root = el("div", "w06-fam" + (still ? " still" : ""));
    const dough = img(still ? DOG.think : DOG.sit, "why-dog", "도우"), ronnie = img(RON.sit, "why-dog small", "로니");
    const home = el("div", "w06-home"); home.appendChild(img(ART + "home.webp", "w06-roof", "강아지 집"));
    const wall = el("div", "w06-wall"), tags = el("div", "w06-tags");
    [a, b, t].forEach(function (n, i) { tags.appendChild(el("span", "w06-tag" + (i === (p.flip ? 1 : 0) ? " hid" : (i === 2 ? " all" : "")), String(n))); });
    const e1 = el("p", "w06-feq"), e2 = el("p", "w06-feq"); fillEq(e1, eqAdd(p, true)); fillEq(e2, eqSub(p, true));
    wall.appendChild(tags); wall.appendChild(e1); wall.appendChild(e2); home.appendChild(wall);
    root.appendChild(dough); root.appendChild(home); root.appendChild(ronnie);
    return {
      root: root, home: home, wall: wall,
      cheer: function () { dough.src = DOG.cheer; dough.classList.add("cheer"); ronnie.src = RON.cheer; ronnie.classList.add("cheer"); },
      // 딱지 셋이 하나씩 걸리고 두 식이 뜬다
      show: function () {
        let p0 = Promise.resolve();
        Array.prototype.forEach.call(tags.children, function (tg) { p0 = p0.then(function () { tg.classList.add("in"); sfx("note_marimba", 0.6); return wait(330); }); });
        return p0.then(function () { e1.classList.add("in"); sfx("pop2", 0.5); return wait(480); }).then(function () { e2.classList.add("in"); sfx("pop2", 0.5); return wait(300); });
      }
    };
  }

  /* 0: 시작 화면(누르면 소리가 켜진다) */
  function intro() {
    const p = ROUNDS[round % ROUNDS.length].play;
    clear(-1); msg.textContent = "";
    const box = el("div", "why-intro"), title = el("p", "why-title", "왜 그럴까?");
    title.appendChild(el("b", "", eqText(eqAdd(p)))); box.appendChild(title);
    const dogs = el("div", "dogs"); dogs.appendChild(img(DOG.think, "why-dog", "도우")); dogs.appendChild(img(ART + "cloth.webp", "w06-intro-cloth", "빨간 보자기")); dogs.appendChild(img(RON.run, "why-dog small run", "로니")); box.appendChild(dogs);
    stage.appendChild(box);
    button("시작!", "primary", function () { sfx("bark_dough", 0.6); play(); });
  }

  /* 1부: 보이는 쿠키를 치워서 가려진 수 찾기 */
  function play() {
    const p = ROUNDS[round % ROUNDS.length].play, h = p.h, v = p.v, t = h + v, first = round % ROUNDS.length === 0;
    clear(0); setEq(eqAdd(p)); say("보자기를 눌러 봐!", "peek");
    const s = makeSet(p); stage.appendChild(s.root); s.pose("point", "sit");
    let phase = 0;   // 0 처음, 1 치우는 중, 2 걷어도 됨, 3 걷음
    s.cloth.classList.add("ask");
    s.cloth.addEventListener("click", function () {
      if (phase === 3) return;
      if (phase === 2) { phase = 3; reveal(); return; }
      s.nudge();
      if (phase !== 0) return;
      phase = 1; s.cloth.classList.remove("ask");
      say("안 열려! 모두 " + t + "개래", "locked"); s.pose("think", "run");
      s.showLine().then(function () { s.movable(done); return wait(2400); }).then(function () {
        if (phase === 1 && !s.allOut()) { say("보이는 쿠키를 접시로!", "move"); s.pose("point", "run"); }
      });
    });
    function done() {
      // 깨닫는 순간: 치운 만큼 빠지고 남은 칸이 숨은 수(반 박자 쉼과 칸 세기는 makeSet 안에서)
      setEq(eqSub(p)); say(v + "개 치우니 " + h + "칸 남았어!", first ? "left13" : "left");
      s.pose("think", "sit"); sfx("unlock", 0.7); phase = 2; s.cloth.classList.add("ask");
      wait(3300).then(function () { if (phase === 2) { say("이제 보자기를 걷어 봐!", "open"); s.pose("point", "run"); } });
    }
    function reveal() {
      sfx("whoosh", 0.7); s.pose("sit", "run");
      s.open().then(function () { return wait(500); }).then(function () {
        setEq(eqSub(p, true)); say("까꿍! 숨은 쿠키 " + h + "개!", first ? "found13" : "found");
        s.pose("cheer", "cheer"); sfx("sparkle", 0.6); sfx("bark_roni", 0.5); burst(s.hideZone, 12, [BONE]);
        return wait(3000);
      }).then(function () { button("다시 합치면?", "primary", join); });
    }
    function join() {
      actions.textContent = ""; say("합치면 다시 " + t + "!", "both"); s.pose("point", "run");
      s.back().then(function () { setEq(eqAdd(p, true)); s.pose("cheer", "sit"); return wait(1500); }).then(function () {
        say(v + "개를 빼면 다시 " + h + "!", "minus"); s.pose("point", "run");
        return s.moveAll(true);
      }).then(function () { setEq(eqSub(p, true)); s.count(true); s.pose("think", "sit"); return wait(2200); }).then(family);
    }
  }

  /* 1부 끝: 세 수는 한 가족 */
  function family() {
    const p = ROUNDS[round % ROUNDS.length].play, first = round % ROUNDS.length === 0, a = p.flip ? p.v : p.h, b = p.flip ? p.h : p.v;
    clear(0); say(a + ", " + b + ", " + josa(p.h + p.v, "은", "는") + " 한 가족!", first ? "fam13" : "fam");
    const f = makeHome(p); stage.appendChild(f.root);
    f.show().then(function () { return wait(500); }).then(function () {
      f.cheer(); sfx("fanfare", 0.6); burst(f.wall, 16);
      return wait(2400);
    }).then(function () { button("눈으로 맞히기 →", "primary", look); });
  }

  /* 2부: 치우지 않고 눈으로 맞히기 */
  function look() {
    const p = ROUNDS[round % ROUNDS.length].look, h = p.h, v = p.v, t = h + v;
    clear(1); setEq(eqAdd(p)); say("눈으로만! 몇 개 숨었을까?", "look");
    const s = makeSet(p, { line: true }); stage.appendChild(s.root); s.pose("think", "sit");
    s.cloth.addEventListener("click", function () { s.nudge(); });
    let shown = false, busy = false;
    p.opts.forEach(function (n) {
      const btn = button(String(n), "", function () {
        if (busy) return;
        if (n === t + v) {
          // 더해 버렸다: 그만큼 올리면 쟁반이 넘친다 → 모두 t개뿐임을 보여 주고 다시 묻는다
          btn.disabled = true; busy = true; say("넘쳐! 모두 " + t + "개뿐이야", "over"); s.pose("think", "run");
          s.overflow().then(function () { busy = false; s.pose("point", "sit"); s.flash(); return wait(2800); }).then(function () {
            if (actions.children.length && msg.textContent.indexOf("넘쳐") === 0) say("그럼 몇 개 숨었을까?", "then");
          });
          return;
        }
        if (n !== h) {
          btn.disabled = true;
          if (shown) { say("몇 칸 남았지?", "howmany"); return; }
          shown = true; busy = true; say("같이 접시로 옮겨 볼까?", "hint"); s.pose("point", "run");
          s.moveAll().then(function () { return wait(400); }).then(function () { return s.count(); }).then(function () { busy = false; setEq(eqSub(p)); say("몇 칸 남았지?", "howmany"); s.pose("think", "sit"); });
          return;
        }
        actions.textContent = ""; busy = true;
        (shown ? Promise.resolve() : s.moveAll(true).then(function () { return s.count(true); })).then(function () { sfx("whoosh", 0.7); return s.open(); }).then(function () { return wait(400); }).then(function () {
          setEq(eqSub(p, true)); say("맞아! " + t + "에서 " + josa(v, "을", "를") + " 빼면 " + h + "!", "right");
          s.pose("cheer", "cheer"); sfx("correct", 0.7); burst(eq, 10);
          return wait(2800);
        }).then(function () { button("하나 더 →", "primary", duo); });
      });
    });
  }

  /* 3부: □ + v = t 의 □ 와 t − v = □ 의 □ 견주기 */
  function duo() {
    const p = ROUNDS[round % ROUNDS.length].play, h = p.h;
    clear(2); stage.classList.add("w06-duo"); say("두 네모, 같을까 다를까?", "duo");
    const box = el("div", "w06-duobox"), dogs = el("div", "w06-duodogs"), cards = el("div", "w06-cards");
    const dough = img(DOG.think, "why-dog", "도우"), ronnie = img(RON.sit, "why-dog small", "로니");
    dogs.appendChild(dough); dogs.appendChild(ronnie); box.appendChild(dogs); box.appendChild(cards); stage.appendChild(box);
    function card(parts, opt) {
      const c = el("div", "w06-card"), label = el("p", "w06-card-eq"); fillEq(label, parts);
      const s = makeSet(p, opt); c.appendChild(label); c.appendChild(s.root); cards.appendChild(c);
      return { set: s, label: label };
    }
    const A = card(eqAdd(p), { mini: true }), B = card(eqSub(p), { mini: true, bare: true });
    [["같아", true], ["달라", false]].forEach(function (c) {
      button(c[0], "", function () {
        actions.textContent = ""; say("열어 보자!", "openit"); sfx("whoosh", 0.6);
        dough.src = DOG.point; ronnie.src = RON.run; ronnie.classList.add("run");
        Promise.all([A.set.open(), B.set.take()]).then(function () { return wait(500); }).then(function () {
          fillEq(A.label, eqAdd(p, true)); fillEq(B.label, eqSub(p, true));
          say(c[1] ? "맞아! 둘 다 " + h + ", 똑같아!" : "열어 보니 둘 다 " + h + "!", c[1] ? "yes" : "same");
          ronnie.classList.remove("run");
          if (c[1]) {
            sfx("correct", 0.7); burst(msg, 10); sfx("bark_dough", 0.5);
            dough.src = DOG.cheer; dough.classList.add("cheer"); ronnie.src = RON.cheer; ronnie.classList.add("cheer");
          } else { sfx("sparkle", 0.5); ronnie.src = RON.sit; }
          return wait(2600);
        }).then(function () { button("다 했다 →", "primary", tell); });
      });
    });
  }

  /* 끝: 말로 설명해 보기(어른이 듣고 확인) */
  function tell() {
    const p = ROUNDS[round % ROUNDS.length].play, h = p.h, v = p.v, t = h + v;
    clear(3); say("왜 " + h + "일까? 말해 줘!", "tell");
    const box = el("div", "why-intro"), f = makeHome(p, true); box.appendChild(f.root);
    box.appendChild(el("p", "why-note", "어른에게: “모두 " + t + "개인데 밖에 " + v + "개가 있으니까, " + t + "에서 " + josa(v, "을", "를") + " 빼면 " + josa(h, "이", "") + "야”라고 말하면 성공이에요."));
    stage.appendChild(box);
    actions.classList.add("w06-end");
    button("다른 수로 한 번 더", "primary", function () { actions.classList.remove("w06-end"); round++; play(); });
    K.finish();
    const home = el("a", "why-btn", "지도로"); home.href = "./"; home.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center"; actions.appendChild(home);
  }

  intro();
})();
