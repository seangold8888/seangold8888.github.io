/* 왜 그럴까? 1~16주의 첫 장면과 마지막 "말하기" 장면을 꾸민다. 수업 진행 코드(wNN.js)는 그대로 두고,
   무대에 .why-intro 가 생기면 그날 배우는 물건(.s-hero)을 강아지 사이에 크게 놓는다. 크기는 scene.css.
   수는 첫 장면은 제목에서, 말하기 장면은 식 줄에서 읽으므로 판이 바뀌어도 맞는다. */
(function () {
  "use strict";
  const week = +((location.pathname.match(/w(\d+)\.html/) || [])[1] || 0), stage = document.getElementById("whyStage"), eq = document.getElementById("whyEq");
  if (!stage || !week) return;
  const BONE = "cookie-bone", HEART = "cookie-heart", MINT = "w07-cookie-mint", BOX = "w05-box", CRATE = "num-hundred";
  let hero, order;
  function pic(name) { const i = new Image(); i.src = "art/" + name + ".webp"; i.alt = ""; i.draggable = false; return i; }
  // 가로 100, 세로 75 칸짜리 그림판. x·y 는 왼쪽 위, w 는 너비
  function at(n, x, y, w, rot, z) {
    n.classList.add("s-p"); n.style.cssText += ";left:" + x + "%;top:" + y / .75 + "%;width:" + w + "%;--r:" + (rot || 0) + "deg;--i:" + order++ + (z ? ";z-index:" + z : "");
    hero.appendChild(n); return n;
  }
  function put(name, x, y, w, rot, z) { return at(pic(name), x, y, w, rot, z); }
  function tag(text, x, y, w, cls) { const t = document.createElement("b"); t.textContent = text; t.className = "s-tag " + (cls || ""); return at(t, x, y, w, 0, 9); }
  function rows(name, n, x, y, w, cols, dy) { for (let i = 0; i < n; i++) put(name, x + i % cols * w * 1.04, y + Math.floor(i / cols) * (dy || w), w, i % 2 ? 4 : -4); }
  // 열 칸 상자. list 는 칸마다 넣을 그림 이름(없으면 빈칸, "?"는 물음표 칸)
  function tray(list, x, y, w) {
    const t = document.createElement("div"); t.className = "s-tray";
    for (let i = 0; i < 10; i++) { const c = document.createElement("span"); if (list[i] === "?") { c.className = "ask"; c.textContent = "?"; } else if (list[i]) c.appendChild(pic(list[i])); t.appendChild(c); }
    return at(t, x, y, w);
  }
  function fill(a, na, b, nb) { const l = []; while (na--) l.push(a); while (nb-- > 0) l.push(b); return l; }
  function card(cls, x, y, w, h) { const c = document.createElement("i"); c.className = "s-card " + cls; c.style.height = h / .75 + "%"; return at(c, x, y, w); }
  // 십 상자 t개와 낱개 o개
  function tensOnes(t, o, x, y, name) { rows(BOX, t, x, y, 13, 3, 14); rows(name, o, x + 1, y + (t > 3 ? 29 : 16), 8, 5, 8); }

  const HERO = {
    1: function (n, done) {
      const T = n[0];
      if (done) { const a = Math.ceil(T / 2); card("blue", 2, 8, 45, 50); card("red", 53, 8, 45, 50); rows(BONE, a, 6, 16, 12, 3); rows(BONE, T - a, 57, 16, 12, 3); tag(a, 18, 1, 13, "blue"); tag(T - a, 69, 1, 13, "red"); return; }
      put("w01-basket", 4, 30, 92); rows(BONE, Math.min(T, 4), 19, 27, 15, 4); rows(BONE, T - 4, 27, 14, 15, 4); put("w01-basket-front", 4, 30, 92, 0, 5); tag("모두 " + T, 31, 60, 38, "gold");
    },
    2: function (n) { const l = fill("w02-acorn", n[0], "?", 10 - n[0]); tray(l, 6, 14, 88); },
    3: function (n, done) {
      const a = n[0], b = n[1], need = done ? 10 - a : 0;
      tray(fill(BONE, a, HEART, need), 8, 2, 84); rows(HEART, b - need, done ? 32 : 18, 50, 12, 5);
      if (done) tag("10", 40, -4, 20, "gold");
    },
    4: function (n, done) {
      const t = n[0], b = n[1];
      if (done) { tray(fill(BONE, t - b, "", 0), 4, 2, 70); put("w04-bowl", 64, 38, 34); rows(HEART, t - 10, 69, 43, 8, 3); rows(BONE, b - t + 10, 69, 53, 8, 3); return; }
      put("w04-lid", 4, 8, 78); tag("10", 33, 16, 20, "gold"); rows(HEART, t - 10, 12, 45, 15, 3); put("w04-bowl", 66, 40, 32); tag("−" + b, 73, 50, 18, "red");
    },
    5: function (n, done) {
      const N = n.length > 1 ? n[0] * 10 + n[1] : n[0];
      if (done) { card("green", 1, 8, 58, 54); card("yellow", 62, 8, 37, 54); rows(BOX, Math.floor(N / 10), 5, 14, 16, 3, 20); rows(BONE, N % 10, 66, 16, 13, 2); return; }
      for (let i = 0; i < N; i++) { const r = Math.sqrt((i + .5) / N), g = i * 2.39996; put(i % 3 ? BONE : HEART, 44 + r * 42 * Math.cos(g), 32 + r * 29 * Math.sin(g), 12, i * 47 % 70 - 35); }
    },
    6: function (n) { put("w06-home", 14, -4, 62); tag("?", 34, 27, 16, "gold"); rows(BONE, n[0], 60, 47, 13, 3); },
    7: function (n) {
      [[BONE, 5, -8], [HEART, 53, -8], [MINT, 29, 27]].forEach(function (p, k) { put("w15-plate", p[1], p[2], 42); const c = Math.min(3, Math.ceil(n[k] / 3)); rows(p[0], n[k], p[1] + 21 - c * 5.2, p[2] + 7, 10, c); tag(n[k], p[1] + 34, p[2] + 1, 12); });
    },
    8: function (n) {
      const h = n[0] % 12, d = 74, x = 13; put("w08-clock", x, 0, d);
      for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; tag(i, x + d / 2 + Math.sin(a) * 26 - 6, d / 2 - Math.cos(a) * 26 - 5.5, 12, "num"); }
      const s = put("w08-hand-short", x + d / 2 - 6.5, d / 2 - 16.2, 13, h * 30 + 15, 6), l = put("w08-hand-long", x + d / 2 - 5, d / 2 - 24.2, 10, 180, 7); s.style.transformOrigin = "50% 77.7%"; l.style.transformOrigin = "50% 79.8%";
    },
    9: function (n, done) { put(done ? "num-hundred-open" : CRATE, 20, done ? -8 : 0, 60); if (done) tag("100", 38, 34, 26, "gold"); else rows(BOX, 10, 8, 40, 16, 5, 15); },
    10: function (n, done) {
      const d = n.length === 1 ? String(n[0]).split("").map(Number) : n;
      put("w10-machine", 0, done ? 0 : 12, 100);
      d.forEach(function (v, i) { put("w10-tile", 8.8 + i * 31, done ? 9.5 : 21.5, 20.5); tag(v, 8.8 + i * 31, done ? 12 : 24, 20.5, "digit"); if (done) rows([CRATE, BOX, BONE][i], v, 7 + i * 32, 45, i ? 8 : 9, 3, 9); });
    },
    11: function (n, done) {
      if (done) { columns(n[n.length - 1]); return; }
      [["100씩", 0, 6], ["10씩", 33, 24], ["1씩", 66, 42]].forEach(function (p, k) { put([CRATE, BOX, BONE][k], p[1] + 9, p[2] - (k === 1 ? 7 : 4), 17); put("w11-pad", p[1], p[2] + 11, 34); tag(p[0], p[1] + 5, p[2] + 14, 24, "flat"); });
    },
    12: function (n, done) {
      const a = n[0], b = n[1], t = done ? (a > b ? -8 : 8) : 0, s = document.createElement("div"); s.className = "s-see"; const main = hero;
      put("w12-fulcrum", 36, 46, 28); at(s, 0, 0, 100, t); hero = s; put("w12-plank", 0, 44, 100); put("w12-cloth-blue", 7, 5, 31, 0, 2); put("w12-cloth-red", 62, 5, 31, 0, 2); tag(a, 9, 20, 27); tag(b, 64, 20, 27); hero = main;
    },
    14: function () { put("w14-tray-round", 22, 0, 56); put("w14-tri-big", 0, 38, 32, -8); put("w14-square", 40, 26, 21, 12, 3); put("w14-tri", 70, 42, 24, 14); },
    15: function (n) { card("green", 0, 6, 48, 58); card("yellow", 52, 6, 48, 58); tensOnes(Math.floor(n[0] / 10), n[0] % 10, 3, 19, BONE); tensOnes(Math.floor(n[1] / 10), n[1] % 10, 55, 19, HEART); tag(n[0], 13, 2, 22); tag(n[1], 65, 2, 22); },
    16: function (n, done) {
      const t = done ? n[0] - n[1] : n[0];
      card("cream", 0, 4, 58, 62); tensOnes(Math.floor(t / 10), t % 10, 6, 13, BONE); tag(t, 17, -1, 24); put("w16-basket-top", 61, 22, 39);
      if (done) tensOnes(Math.floor(n[1] / 10), n[1] % 10, 69, 29, BONE); tag("−" + n[1], 70, done ? 14 : 34, 22, "red");
    }
  };
  // 백·십·일 세 칸에 수만큼 쌓기
  function columns(v) { [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10].forEach(function (d, i) { card(["brown", "green", "yellow"][i], i * 34, 10, 32, 54); tag(d, i * 34 + 9, 3, 14); rows([CRATE, BOX, BONE][i], d, i * 34 + 3, 20, 8.4, 3, 10); }); }

  // 말하기 장면에 이미 제 그림이 있는 주는 안내 글만 크게 한다
  const OWN = [2, 6, 8, 13, 15];
  function dress(box) {
    const note = box.querySelector(".why-note"), dogs = box.querySelector(".dogs"), done = !!note;
    if (!dogs || (done && OWN.indexOf(week) >= 0)) return;
    const pair = dogs.querySelectorAll(":scope>.why-dog"), rest = [...dogs.children].filter(function (n) { return !n.classList.contains("why-dog"); });
    box.classList.add("s-on", done ? "s-tell" : "s-cover"); stage.classList.add(done ? "s-st-tell" : "s-st-cover");
    pair[0].classList.add("s-dough"); if (pair[1]) pair[1].classList.add("s-ron");
    if (!HERO[week]) { const own = document.createElement("div"); own.className = "s-hero s-own"; rest.forEach(function (n) { own.appendChild(n); }); dogs.insertBefore(own, pair[1] || null); return; }
    rest.forEach(function (n) { n.hidden = true; n.classList.add("s-hide"); }); box.querySelectorAll(":scope>img").forEach(function (n) { n.classList.add("s-hide"); });
    const nums = ((done ? eq : box.querySelector(".why-title b")).textContent.match(/\d+/g) || []).map(Number);
    hero = document.createElement("div"); hero.className = "s-hero"; hero.setAttribute("aria-hidden", "true"); order = 0;
    HERO[week](done && week === 5 ? (eq.textContent.match(/\d/g) || []).map(Number) : nums, done);
    dogs.insertBefore(hero, pair[1] || null);
  }
  new MutationObserver(function () { const b = stage.querySelector(".why-intro:not(.s-on)"); if (b) dress(b); }).observe(stage, { childList: true });
})();
