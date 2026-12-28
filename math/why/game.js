/* 수업 48주 공통 게임 연출(game.css 와 한 짝): 배경 음악, 단계 간판, 한 주 성공 보물상자, 떠다니는 빛.
   수업 진행 코드는 그대로다. 순서 표시(#whyDots)가 바뀌는 것과 kit.js 가 보내는 why-voice·why-clear 만 듣는다. */
(function () {
  "use strict";
  const main = document.querySelector("main.why"), scene = document.getElementById("whyScene"), dots = document.getElementById("whyDots"), hear = document.getElementById("whyHear");
  if (!main || !scene || !dots || !hear) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, week = +((location.pathname.match(/w(\d+)/) || [])[1] || 1);
  function el(tag, cls) { const n = document.createElement(tag); n.className = cls; return n; }
  function pic(name, cls) { const i = new Image(); i.src = "art/" + name + ".webp"; i.alt = ""; i.draggable = false; if (cls) i.className = cls; return i; }

  /* 배경 음악: 처음 손댄 뒤에만 켜고, 말소리가 나오는 동안은 거의 안 들리게 줄인다 */
  const KEY = "why_music_v1", LEVEL = 0.2, LOW = 0.045, TUNE = main.matches(".g-snow") ? "why-winter" : main.matches(".g-town,.g-shop,.g-bake") ? "why-town" : ["why-day", "why-town", "why-winter"][week % 3];
  let on = true, ctx = null, song = null, talking = null, touched = false;
  try { on = localStorage.getItem(KEY) !== "off"; } catch (e) {}
  const toggle = el("button", "g-music"), right = el("div", "g-right"); toggle.type = "button"; toggle.id = "gMusic";
  hear.parentNode.insertBefore(right, hear); right.append(toggle, hear);
  function paint() { toggle.setAttribute("aria-pressed", String(on)); toggle.setAttribute("aria-label", on ? "음악 끄기" : "음악 켜기"); }
  function level(sec) { if (song) song.volume(!on || document.hidden ? 0 : talking ? LOW : LEVEL, sec || 0.4); }
  function music() {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!on || !touched || !A || !window.GameSfx) return;
    if (!ctx) { ctx = new A(); song = window.GameSfx.loop(ctx, ctx.destination, "../../assets/bgm/" + TUNE + ".mp3?v=1", 37.854, talking ? LOW : LEVEL, 1.5); song.ready.then(function () { level(1); }, function () {}); }
    if (ctx.state === "suspended") ctx.resume();
    level();
  }
  toggle.addEventListener("click", function () { on = !on; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {} paint(); if (on) music(); else level(0.2); });
  addEventListener("pointerdown", function () { if (!touched) { touched = true; music(); } else if (ctx && ctx.state === "suspended" && !document.hidden) ctx.resume(); }, true);
  document.addEventListener("visibilitychange", function () { if (!ctx) return; if (document.hidden) ctx.suspend(); else { ctx.resume(); level(); } });
  document.addEventListener("why-voice", function (e) {
    const a = e.detail; talking = a; level(0.15);
    function end() { if (talking === a) { talking = null; level(0.8); } }
    a.addEventListener("ended", end); a.addEventListener("error", end); a.addEventListener("pause", end);
  });
  paint();
  function sfx(name, vol) { if (!touched) return; try { const a = new Audio("../../assets/sfx/" + name + ".mp3"); a.volume = vol; const p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }

  /* 단계가 바뀌면 나무 간판이 내려왔다 올라간다. 누르는 것을 막지 않는다 */
  let at = -1, board = null;
  function step() {
    const i = [...dots.children].findIndex(function (n) { return n.classList.contains("on"); });
    if (i === at) return;
    const before = at; at = i; if (i < 0 || i === 3) return;
    sfx(i > before && i ? "g_paw" : "g_sign", 0.45);
    if (board) board.remove(); if (calm) return;
    const b = board = el("p", "g-step"); b.setAttribute("aria-hidden", "true"); b.append(pic("g-paw1"), dots.children[i].textContent);
    main.appendChild(b); setTimeout(function () { b.remove(); if (board === b) board = null; }, 1250);
  }
  new MutationObserver(step).observe(dots, { subtree: true, attributes: true, attributeFilter: ["class"] });

  /* 한 주를 마치면 보물상자. 그림이 늦게 뜨지 않게 화면이 다 뜬 뒤 미리 받아 둔다 */
  const ready = []; if (!calm) addEventListener("load", function () { ["g-paw1", "g-paw2", "g-chest", "g-star", "g-ribbon"].forEach(function (n) { ready.push(pic(n)); }); });
  document.addEventListener("why-clear", function () {
    sfx("g_clear", 0.4); if (calm) return;
    const c = el("div", "g-clear"), box = el("div", ""), t = document.createElement("b"); c.setAttribute("aria-hidden", "true"); t.textContent = "성공!";
    box.append(pic("g-chest", "chest"));
    [[-190, -120, -20], [0, -190, 8], [190, -120, 22]].forEach(function (p) { const s = pic("g-star", "star"); s.style.cssText = "--a:" + p[0] + "%;--b:" + p[1] + "%;--c:" + p[2] + "deg"; box.append(s); });
    box.append(t); c.append(box); main.appendChild(c); setTimeout(function () { c.remove(); }, 2700);
  });

  if (!calm) {
    const air = el("div", "g-air"); air.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 14; i++) { const d = document.createElement("i"); d.style.cssText = "--x:" + (i * 37 % 100) + "%;--w:" + (6 + i * 5 % 11) + "px;--t:" + (11 + i * 7 % 9) + "s;--d:-" + (i * 3.7 % 17).toFixed(1) + "s"; air.appendChild(d); }
    scene.appendChild(air);
  }
})();
