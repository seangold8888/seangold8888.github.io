// 재이와 태오의 멀티버스 2 — 90초 히어로 미션.
// 혼자 하는 게임: 고른 아이가 주인공, 다른 아이는 컴퓨터 동료. 깨면 별, 별로 캡슐, 캡슐로 꾸미기.
import { createFamilySkillPlayer, familySkillLine } from '../assets/audio/family-skill-voices.js?v=4';
(function () {
  "use strict";

  var D = window.MV_DATA;
  var Save = window.MVSave, Dr = window.MVDragon;
  var W = 1280, H = 720;
  var GROUND_TOP = 560, GROUND_BOTTOM = 705;
  var HERO_H = 236;
  var state = Save.load(D);

  // ---------- 공통 도구 ----------
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function popIn(k) { k = Math.min(1, k) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; }   // 살짝 넘쳤다 돌아오는 등장
  function replay(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }   // CSS 애니메이션 다시 틀기
  var calmMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function calm() { return !!(calmMQ && calmMQ.matches); }
  function depthScale(y) { return 0.82 + 0.28 * (y - GROUND_TOP) / (GROUND_BOTTOM - GROUND_TOP); }
  function itemById(id) { return D.ITEMS.filter(function (it) { return it.id === id; })[0] || null; }
  function wearing(kid, slot) { var o = state.outfit[kid]; return o && o[slot] ? itemById(o[slot]) : null; }
  function persist() { Save.save(state); }
  function other(kid) { return state.buddy && state.buddy !== kid ? state.buddy : D.BUDDY[kid]; }
  function heroHeight(kid) { return HERO_H * (D.HEROES[kid].scale || 1); }
  // 세계마다 미션 이름·목표를 바꿀 수 있다(공룡 화산섬: 아기 공룡 구출, 화산 보석).
  function missionInfo(world, mission) {
    var o = world.missionText && world.missionText[mission.id];
    return { name: (o && o.name) || mission.name, goal: (o && o.goal) || mission.goal };
  }
  function nestMode() { return !!(game && game.nest); }
  function lavaWorld() { return game && game.world.gimmick === "lava"; }

  var images = {};
  function image(src) {
    if (!images[src]) { var im = new Image(); im.decoding = "async"; im.src = src; images[src] = im; }
    return images[src];
  }
  function ready(im) { return im && im.complete && im.naturalWidth > 0; }
  // 한 줄 시트: 친구 9칸 · 아이콘 8칸(열린·잠긴 자물쇠, 별, 왕관, 보석, 훈장, 알, 물음표). 그림이 안 오면 이모지를 그대로 쓴다.
  var PALS = ["🐶", "🐱", "🐰", "🐼", "🦊", "🐹", "🦕", "🐣", "🦖"], ICONS = ["🔓", "🔒", "⭐", "👑", "💎", "🏅", "🥚", "❓"];
  function drawCell(g, emoji, cx, cy, size) {
    var pal = PALS.indexOf(emoji), i = pal < 0 ? ICONS.indexOf(emoji) : pal, n = pal < 0 ? ICONS.length : PALS.length;
    var im = image(pal < 0 ? "art/icons-v1.webp?v=1" : "art/pals-v1.webp?v=1");
    if (i < 0 || !ready(im)) return false;
    var w = im.naturalWidth / n;
    g.drawImage(im, w * i, 0, w, im.naturalHeight, cx - size / 2, cy - size / 2, size, size);
    return true;
  }
  function drawPal(g, emoji, x, y, size) { if (!drawCell(g, emoji, x, y + 8 - size * 0.62, size * 1.24)) g.fillText(emoji, x, y); }   // y = 이모지 글자 줄
  function iconSpan(emoji, cls) {
    var s = document.createElement("span"); s.className = "ico k" + ICONS.indexOf(emoji) + (cls ? " " + cls : ""); s.setAttribute("aria-hidden", "true"); return s;
  }
  // 꾸미기 시트(12-25): 망토 4칸(늘어진·날리는 회색 천, 무지개, 용암) · 무기 6칸 · 가슴 마크 13칸(data.js 순서). 못 받으면 예전 도형 그대로.
  var GEAR = { cape: ["art/capes-v1.webp?v=1", 4], weapon: ["art/weapons-v1.webp?v=1", 6], emblem: ["art/emblems-v1.webp?v=1", 13] };
  var WEAPONS = ["shield", "hammer", "blade", "web", "net", "ball"];
  function gearIndex(it) { return it.slot === "weapon" ? WEAPONS.indexOf(it.kind) : D.ITEMS.filter(function (o) { return o.slot === it.slot; }).indexOf(it); }
  function gearCell(g, slot, i, x, y, w, h) {
    var im = image(GEAR[slot][0]), cw;
    if (i < 0 || !ready(im)) return false;
    cw = im.naturalWidth / GEAR[slot][1];
    g.drawImage(im, cw * i, 0, cw, im.naturalHeight, x, y, w, h);
    return true;
  }
  // 망토 한 벌: 회색 천에 색을 곱해 색·모양마다 한 번만 만들어 둔다.
  var capeCache = {};
  function capeArt(cape, fly) {
    var im = image(GEAR.cape[0]), own = cape.color === "rainbow" ? 2 : cape.color === "lava" ? 3 : 0, key = cape.id + (fly && !own ? "~" : "");
    if (!ready(im)) return null;
    if (capeCache[key]) return capeCache[key];
    var c = document.createElement("canvas"), g = c.getContext("2d"), i = own || (fly ? 1 : 0), n;
    c.width = im.naturalWidth / 4; c.height = im.naturalHeight;
    gearCell(g, "cape", i, 0, 0, c.width, c.height);
    if (!own) {
      g.globalCompositeOperation = "multiply"; g.fillStyle = cape.color; g.fillRect(0, 0, c.width, c.height);
      if (cape.stars) { g.globalCompositeOperation = "source-over"; for (n = 0; n < 16; n++) star(g, c.width * (0.12 + (n * 0.37) % 0.76), c.height * (0.16 + (n * 0.23) % 0.78), 3.5 + n % 3 * 2.5, cape.color === "#c9d3e6" ? "#ffffff" : "#fff3a8"); }
      g.globalCompositeOperation = "destination-in"; gearCell(g, "cape", i, 0, 0, c.width, c.height);
    }
    capeCache[key] = c;
    return c;
  }
  // 입는 그림(01-02 뮤즈): [시트 x, 폭, 높이]. 가면·깃은 회색 천에 아이템 색을 곱한다(단추는 금색 그대로).
  var WEAR_SRC = "art/wear-v1.webp?v=1";
  var WEAR = { mask: [0, 188, 102], goggle: [192, 190, 94], cat: [386, 172, 137], bug: [562, 192, 142], dino: [758, 178, 151], collar: [940, 251, 152], web: [1195, 239, 124], shield: [1438, 158, 174] };
  var wearCache = {};
  function wearArt(name, color) {
    var im = image(WEAR_SRC), key = name + (color || ""), o = WEAR[name];
    if (!ready(im)) return null;
    if (wearCache[key]) return wearCache[key];
    var c = document.createElement("canvas"), g = c.getContext("2d");
    function put() { g.drawImage(im, o[0], 0, o[1], o[2], 0, 0, o[1], o[2]); }
    c.width = o[1]; c.height = o[2]; put();
    if (color) {
      g.globalCompositeOperation = "multiply"; g.fillStyle = color; g.fillRect(0, 0, o[1], o[2]);
      g.globalCompositeOperation = "destination-in"; put(); g.globalCompositeOperation = "source-over";
      if (name === "collar") { g.beginPath(); g.arc(95.5, 88, 22, 0, Math.PI * 2); g.clip(); put(); }
    }
    wearCache[key] = c;
    return c;
  }
  // 맞았을 때 번쩍이는 흰 그림을 한 번만 만들어 둔다(사파리 캔버스는 filter를 못 쓴다).
  var whiteCache = {};
  function whiteOf(im) {
    if (!ready(im)) return null;
    if (whiteCache[im.src]) return whiteCache[im.src];
    var c = document.createElement("canvas");
    c.width = im.naturalWidth; c.height = im.naturalHeight;
    var g = c.getContext("2d");
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, c.width, c.height);
    whiteCache[im.src] = c;
    return c;
  }
  function preload() {
    Object.keys(D.HEROES).forEach(function (kid) {
      Object.keys(D.HEROES[kid].poses).forEach(function (p) { image(D.HEROES[kid].poses[p].src); });
    });
    Object.keys(D.ENEMIES).forEach(function (k) { image(D.ENEMIES[k].src); });
    Object.keys(D.BOSSES).forEach(function (k) { image(D.BOSSES[k].src); });
    D.WORLDS.forEach(function (w) { image(w.bg); });
    image("art/cage.webp?v=1"); image("art/cage-open.webp?v=1"); image("art/pals-v1.webp?v=1"); image("art/icons-v1.webp?v=1");
    Object.keys(GEAR).forEach(function (k) { image(GEAR[k][0]); }); image(WEAR_SRC);
    D.HERO_ORDER.forEach(function (kid) { image("art/" + kid + "-run2.webp?v=1"); image("art/" + kid + "-run3.webp?v=1"); });
  }

  // ---------- 소리 ----------
  var muted = false;
  try { muted = localStorage.getItem("mv2_muted") === "1"; } catch (e) {}
  var skillVoices = createFamilySkillPlayer(window, '../', { muted: function () { return muted || !game || !game.running || game.paused; } });
  document.addEventListener('visibilitychange', function () { if (document.hidden) skillVoices.stop(); });
  window.addEventListener('pagehide', function () { skillVoices.stop(); });
  var nestTrack = "../../multiverse/audio/nest";   // 둥지 전용 곡(basePath 기준 상대 경로)
  var bgm = window.HubBgm ? window.HubBgm.create({ basePath: "../assets/bgm/", volume: 0.55 }) : null;
  if (bgm) {
    // 아이패드 사파리는 <audio> 의 volume 이 늘 1 로 읽혀 앞 곡이 안 멈추고 겹친다: 값을 여기서 기억하고 거의 다 줄면 muted 로 끈다(카드·오디세이와 같은 방식).
    var rawTrack = bgm.setTrack;
    bgm.setTrack = function (name) {
      var RealAudio = window.Audio;
      window.Audio = function (src) { return tameVolume(new RealAudio(src)); };
      try { return rawTrack(name); } finally { window.Audio = RealAudio; }
    };
    bgm.onChange(function (s) { if (s.failed && s.track === nestTrack && nestTrack !== "cards-battle") { nestTrack = "cards-battle"; bgm.setTrack(nestTrack); } });   // 둥지 곡을 못 받으면 공용 곡으로
    bgm.setMuted(muted); bgm.setTrack("avengers");
  }
  function tameVolume(audio) {
    var real = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "volume"), vol = 0;
    if (!real) return audio;
    Object.defineProperty(audio, "volume", { configurable: true, get: function () { return vol; },
      set: function (next) { audio.muted = next < vol && next < 0.2; vol = next; real.set.call(audio, next); } });
    return audio;
  }
  var Sfx = (function () {
    var ac = null, CRY = "../../multiverse/audio/dragon-cry", CAW = "../../multiverse/audio/crow-caw";   // 이 게임 소리(assets/sfx 기준 상대 경로)
    function ctx() {
      if (!ac) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
      }
      if (ac.state === "suspended") ac.resume();
      return ac;
    }
    var kit = window.GameSfx ? window.GameSfx.create({ ctx: function () { return ac; }, out: function () { return ac.destination; },
      names: ["hit", "hitbig", "block", "coin", "hurt", "charge", "unlock", "winbig", "lose", "warn",
        "whiff", "hit2", "boom", "boombig", "thud", "cheer", "note_harp", "combo", "gem", "bossin", "tick", "press", "count", "go", "whooshbig", CRY, CAW] }) : null;
    // 소리 하나(녹음 파일). 한꺼번에 너무 크게 겹치지 않게 같은 소리는 45ms 간격
    var last = {};
    function p(name, vol, rate) {
      if (muted || !kit || !ctx()) return;
      var t = Date.now(); if (t - (last[name] || 0) < 45) return; last[name] = t;
      kit.play(name, { vol: vol, rate: rate || 1 });
    }
    return {
      unlock: function () { if (ctx() && kit && !last.ready) { last.ready = 1; kit.load(); } },
      hit: function () { p("hit", 0.35, 0.93 + Math.random() * 0.14); },
      big: function () { p("hitbig", 0.5); },
      block: function () { p("block", 0.35); },
      coin: function () { p("coin", 0.3); },
      hurt: function () { p("hurt", 0.4); },
      special: function () { p("charge", 0.5); },
      free: function () { p("unlock", 0.5); },
      win: function () { p("winbig", 0.6); },
      lose: function () { p("lose", 0.5); },
      warn: function () { p("warn", 0.3); },
      swing: function (step) { p("whiff", 0.2, [1, 1.1, 0.85][step]); },
      strike: function (step) { if (step === 2) p("hitbig", 0.5); else if (step) p("hit2", 0.35, 1.12); else p("hit", 0.35); },
      blast: function () { p("boombig", 0.45); },
      note: function (semi) { p("note_harp", 0.45, Math.pow(2, semi / 12)); },
      thud: function (vol) { p("thud", vol || 0.5); },
      boom: function () { p("boom", 0.3); },
      cheer: function () { p("cheer", 0.4); },
      combo: function () { p("combo", 0.4); },
      gem: function () { p("gem", 0.45); },
      bossIn: function () { p("bossin", 0.5); },
      tick: function (fast) { p("tick", 0.35, fast ? 1.15 : 1); },
      press: function () { p("press", 0.4); },
      count: function () { p("count", 0.4); },
      go: function () { p("go", 0.45); },
      whoosh: function () { p("whooshbig", 0.4); },
      cry: function (stage) { p(CRY, 0.55, [1.2, 1.2, 1.05, 0.9, 0.76, 0.64][stage]); },   // 클수록 낮은 울음
      caw: function () { p(CAW, 0.5); }
    };
  })();

  // ---------- 캔버스 ----------
  var canvas = $("stage"), ctx = canvas.getContext("2d");
  var view = { scale: 1, ox: 0, oy: 0, dpr: 1, cw: 0, ch: 0, phone: false, portrait: false, camX: 0, camGame: null };
  // 폰(세로 폭 540 이하·가로 키 500 이하, style.css의 폰 규칙과 같은 조건)만 따로 배치한다. 아이패드·PC는 예전 그대로.
  var phoneMQ = window.matchMedia ? window.matchMedia("(max-width: 540px), (max-height: 500px)") : null;
  var safeProbe = document.createElement("div");   // 노치·홈 막대 여백(env(safe-area-inset-*))을 숫자로 읽는 빈 상자
  safeProbe.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;" +
    "padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
  document.body.appendChild(safeProbe);
  function resize() {
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.cw = window.innerWidth; view.ch = window.innerHeight;
    canvas.width = Math.round(view.cw * view.dpr);
    canvas.height = Math.round(view.ch * view.dpr);
    view.scale = Math.min(view.cw / W, view.ch / H);
    view.ox = (view.cw - W * view.scale) / 2;
    // 배경 그림의 땅이 화면 아래에 붙어 있으니 싸움터도 아래에 맞춘다. 윗부분 글자는 따로 화면 위에 붙인다.
    view.oy = view.ch - H * view.scale;
    view.btn = null;
    view.phone = !!(phoneMQ && phoneMQ.matches);
    view.portrait = view.phone && view.ch > view.cw;
    if (view.phone) phoneLayout();
    else if ($("controls").style.getPropertyValue("--mv-ctrl-h")) $("controls").style.removeProperty("--mv-ctrl-h");
  }
  // 폰 배치. 글자 판(HUD)은 화면 짧은 변에 맞춘 배율 hudU로 노치 안쪽에 그린다.
  // 세로: 위 글자 판 / 가운데 싸움터 / 아래 조작 띠. 싸움터 전체(1280)는 너무 작아지니 폭 600만 보이게 키우고
  //       카메라가 주인공을 따라간다(camX). 가로: 싸움터는 예전처럼 화면 전체.
  function phoneLayout() {
    var cs = getComputedStyle(safeProbe);
    var sa = view.safe = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    view.hudU = clamp(Math.min(view.cw, view.ch) / 600, 0.6, 0.75);
    view.pauseL = view.cw - sa.r - 10 - 46;   // 멈춤 버튼 왼쪽 끝(style.css 폰 규칙과 같은 값)
    if (view.portrait) {
      view.ctrlH = Math.round(clamp(view.ch * 0.27, 160, 230) + sa.b);
      var playTop = sa.t + 120 * view.hudU;
      view.scale = Math.min(view.cw / 600, (view.ch - view.ctrlH - playTop) / 560);
      view.visW = Math.min(W, view.cw / view.scale);
      view.oy = view.ch - view.ctrlH - H * view.scale;
      view.camX = clamp(view.camX, 0, W - view.visW);
      view.ox = -view.camX * view.scale;
      $("controls").style.setProperty("--mv-ctrl-h", view.ctrlH + "px");
    } else {
      view.ctrlH = 0; view.visW = W;
      $("controls").style.removeProperty("--mv-ctrl-h");
    }
  }
  window.addEventListener("resize", resize);
  resize();

  // ---------- 입력 ----------
  var keys = {};
  var input = { mx: 0, my: 0, attack: false, special: false };
  window.addEventListener("keydown", function (e) {
    keys[e.code] = true;
    if (!game || game.paused) return;
    if (e.code === "KeyJ" || e.code === "Space" || e.code === "KeyZ") { input.attack = true; e.preventDefault(); }
    if (e.code === "KeyK" || e.code === "KeyX") input.special = true;
    if (e.code === "Escape" || e.code === "KeyP") pauseGame();
  });
  window.addEventListener("keyup", function (e) { keys[e.code] = false; });
  function keyAxis() {
    var x = 0, y = 0;
    if (keys.ArrowLeft || keys.KeyA) x -= 1;
    if (keys.ArrowRight || keys.KeyD) x += 1;
    if (keys.ArrowUp || keys.KeyW) y -= 1;
    if (keys.ArrowDown || keys.KeyS) y += 1;
    return { x: x, y: y };
  }
  var stick = { id: null, sx: 0, sy: 0, x: 0, y: 0 };
  var zone = $("stickZone"), base = $("stickBase"), knob = $("stickKnob");
  zone.addEventListener("pointerdown", function (e) {
    Sfx.unlock();
    if (game && game.quizOpen) return;   // 문제 푸는 중에는 막대기를 잡지 않는다
    base.classList.add("is-held");
    stick.id = e.pointerId; stick.sx = e.clientX; stick.sy = e.clientY; stick.x = 0; stick.y = 0;
    var r = zone.getBoundingClientRect();
    base.style.left = (e.clientX - r.left) + "px"; base.style.top = (e.clientY - r.top) + "px";
    try { zone.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  });
  zone.addEventListener("pointermove", function (e) {
    if (e.pointerId !== stick.id) return;
    var dx = e.clientX - stick.sx, dy = e.clientY - stick.sy, len = Math.hypot(dx, dy), max = 60;
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    stick.x = dx / max; stick.y = dy / max;
    knob.style.transform = "translate(" + dx + "px," + dy + "px)";
  });
  function stickEnd(e) {
    if (e.pointerId !== stick.id) return;
    stick.id = null; stick.x = 0; stick.y = 0; knob.style.transform = ""; base.classList.remove("is-held");
  }
  zone.addEventListener("pointerup", stickEnd);
  zone.addEventListener("pointercancel", stickEnd);
  zone.addEventListener("lostpointercapture", stickEnd);
  // 아이패드는 손가락이 화면 모서리로 미끄러지면(홈 제스처 등) 뗀 신호를 안 보낼 때가 있다.
  // 케데헌에서 그 때문에 주인공이 혼자 걸어갔다(2026-09-25). 막대기가 끌린 채 남지 않게 두 겹으로 막는다.
  function resetStick() {
    stick.id = null; stick.x = 0; stick.y = 0; knob.style.transform = ""; base.classList.remove("is-held");
    // 손가락이 다 떨어졌으면 눌린 버튼 모양도 모두 푼다.
    document.querySelectorAll("#controls .is-down").forEach(function (el) { el.classList.remove("is-down"); });
  }
  window.addEventListener("pointerup", stickEnd);
  window.addEventListener("pointercancel", stickEnd);
  var fingers = 0;
  document.addEventListener("touchstart", function (e) { fingers = e.touches.length; }, { capture: true, passive: true });
  ["touchend", "touchcancel"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      fingers = e.touches.length;
      if (fingers === 0) setTimeout(function () { if (fingers === 0) resetStick(); }, 60);
    }, { capture: true, passive: true });
  });
  // 창을 벗어나면 눌린 키도 잊는다.
  window.addEventListener("blur", function () { keys = {}; resetStick(); });
  function holdButton(el, onPress) {
    el.addEventListener("pointerdown", function (e) {
      Sfx.unlock(); e.preventDefault();
      if (el.disabled || (game && game.quizOpen)) return;
      el.classList.add("is-down"); replay(el, "ring"); onPress();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (t) { el.addEventListener(t, function () { el.classList.remove("is-down"); }); });
  }
  holdButton($("attackBtn"), function () { input.attack = true; });
  holdButton($("specialBtn"), function () { input.special = true; });
  $("pauseBtn").addEventListener("click", function () { pauseGame(); });
  document.addEventListener("pointerdown", function () { Sfx.unlock(); }, { passive: true });

  // ---------- 전투 ----------
  var game = null;

  function attackProfile(kid) {
    var w = wearing(kid, "weapon"), kind = w ? w.kind : null;
    var p = { reach: 118, dur: 0.26, hitAt: 0.09, dmg: 1, kb: 200, kind: kind };
    if (kind === "shield") { p.reach = 112; p.dmg = 1.1; p.kb = 380; }
    if (kind === "hammer") { p.reach = 128; p.dur = 0.32; p.hitAt = 0.14; p.dmg = 1.35; p.kb = 280; }
    if (kind === "blade") { p.reach = 180; p.dmg = 1.15; p.kb = 220; }
    if (kind === "web") { p.reach = 620; p.dmg = 0.9; p.kb = 90; p.ranged = true; }
    if (kind === "net") { p.reach = 160; p.dmg = 1.05; p.kb = 140; p.slow = 1.2; }
    if (kind === "ball") { p.reach = 700; p.dur = 0.3; p.hitAt = 0.12; p.dmg = 1.2; p.kb = 260; p.ranged = true; p.shot = "ball"; }
    return p;
  }

  function makeHero(kid, isPlayer, x, y) {
    var def = D.HEROES[kid];
    return { kind: "hero", kid: kid, isPlayer: isPlayer, x: x, y: y, z: 0, vx: 0, vy: 0, facing: 1,
      hp: def.hp, maxHp: def.hp, st: "idle", t: 0, combo: 0, comboT: 0, hitDone: false, invul: 0, flash: 0,
      meter: isPlayer ? 30 : 0, aiCd: 0, restT: 0, bob: Math.random() * 6 };
  }

  function worldLevel() { return game ? game.worldIndex : 0; }

  function spawnEnemy(type, side) {
    var def = D.ENEMIES[type], lv = worldLevel();
    var fromLeft = side === undefined ? Math.random() < 0.5 : side < 0;
    var e = { kind: "enemy", type: type, def: def, x: fromLeft ? -70 : W + 70, y: rand(GROUND_TOP + 10, GROUND_BOTTOM - 5),
      z: def.fly || 0, vx: 0, facing: fromLeft ? 1 : -1, hp: Math.round(def.hp * (1 + 0.22 * lv)), st: "walk", t: 0,
      cd: rand(0.8, 1.6), flash: 0, slow: 0, kbx: 0, dmg: Math.round(def.damage * (1 + 0.15 * lv)), dead: 0 };
    e.maxHp = e.hp;
    game.enemies.push(e);
    return e;
  }

  function makeBoss(id) {
    var def = D.BOSSES[id] || D.NEST.crow;
    return { kind: "boss", id: id, def: def, x: W - 280, y: (GROUND_TOP + GROUND_BOTTOM) / 2, z: def.fly || 0, facing: -1,
      hp: def.hp, maxHp: def.hp, st: "enter", t: 0, flash: 0, move: null, moveIdx: 0, vx: 0, tx: 0, ty: 0, hitSet: [],
      phase: 0, used: {}, landed: false };
  }

  function startMission(worldIndex, missionIndex) {
    cancelQuiz();
    var nest = worldIndex === "nest";                    // 둥지 지키기: 판 단계만큼 적이 단단해진다(worldIndex 자리에 foe)
    var world = nest ? D.NEST.world : D.WORLDS[worldIndex], mission = nest ? D.NEST.mission : D.MISSIONS[missionIndex];
    if (nest) { worldIndex = D.NEST.levels[nestLevel(state.hero) - 1].foe; missionIndex = 0; }
    var buddyKid = other(state.hero);
    game = { worldIndex: worldIndex, missionIndex: missionIndex, world: world, mission: mission,
      time: D.MISSION_SECONDS, running: false, paused: false, over: false, endT: 0, stars: 0,
      heroes: [], enemies: [], boss: null, cages: [], sparks: [], shots: [], hazards: [], parts: [],
      freed: 0, collected: 0, goal: mission.id === "treasure" ? 50 : 3, spawnT: 1.2, sparkT: 0.5,
      hitstop: 0, shake: 0, banner: null, clock: 0, won: false, ventT: 2.5, callout: null, prize: null,
      // ? 별(수학 문제): 미션당 2개. 배지는 한 번에 맞힌 수(최대 3), 3개면 이 판 필살기가 강화판.
      quizStars: [], quizMade: 0, quizOpen: false, quizBadges: 0, quizBossHalf: null, quizBonus: 0,
      quizCharge: false, quizReward: null, quizWave: null, quizFirsts: 0,
      // 누름 예약(초, 게임 시간)·연속 타격 수·가운데 큰 글씨·똑딱 박자·승리 장면의 구한 동물
      bufAttack: 0, bufSpecial: 0, chain: 0, chainAt: 0, title: null, beat: 99, ended: false, pals: [] };
    input.attack = false; input.special = false; showChain();
    var player = makeHero(state.hero, true, 360, 660);
    var buddy = makeHero(buddyKid, false, 240, 600);
    player.maxHp = player.hp; buddy.maxHp = buddy.hp;
    game.heroes.push(player, buddy);
    game.player = player; game.buddy = buddy;
    // 별 배지는 같은 영웅으로 계속 하는 동안 다음 미션에도 이어진다(미션당 ? 별이 2개라 한 판만으론 3개가 안 된다). 저장은 안 한다.
    game.quizBadges = quizKept.kid === state.hero ? quizKept.n : 0;
    game.dragon = makeDragon(state.hero, player);
    if (nest) setupNest();
    else if (mission.id === "rescue") {
      var animals = world.animals || ["🐶", "🐱", "🐰", "🐼", "🦊", "🐹"];
      [[540, 610], [800, 690], [1070, 620]].forEach(function (p, i) {
        game.cages.push({ kind: "cage", x: p[0], y: p[1], hp: 310 + worldIndex * 40, maxHp: 310 + worldIndex * 40, animal: animals[(i + worldIndex * 2) % animals.length], freed: false, flash: 0, t: 0 });
      });
      game.maxEnemies = 3;
    } else if (mission.id === "treasure") {
      game.maxEnemies = 3;
    } else {
      game.boss = makeBoss(world.boss);
      game.maxEnemies = 0;
    }
    if (bgm) bgm.setTrack(nest ? nestTrack : missionTrack(missionIndex));
    $("controls").hidden = false;
    updateSpecialBtn();
    showScreen(null);
    runIntro();
  }

  function missionTrack(mi) { return D.MISSIONS[mi].id === "boss" ? "cards-boss" : "avengers"; }

  // 세계 입장: 누른 단추 자리에서 세계 색 원이 화면을 덮었다가 걷히면 인트로가 떠 있다. 덮개가 두 번째 탭도 막는다.
  var warping = false;
  function enterMission(wi, mi, btn) {
    if (warping) return;
    if (bgm) bgm.setTrack(wi === "nest" ? nestTrack : missionTrack(mi));   // 아이패드는 손가락 입력 안에서 틀어야 새 곡이 막히지 않는다
    if (calm()) { startMission(wi, mi); return; }
    warping = true; Sfx.whoosh();
    var el = $("warp"), b = btn.getBoundingClientRect(), w = wi === "nest" ? D.NEST.world : D.WORLDS[wi];
    el.style.setProperty("--x", (b.left + b.width / 2) + "px"); el.style.setProperty("--y", (b.top + b.height / 2) + "px");
    el.style.backgroundColor = w.tint; el.textContent = w.icon;
    el.className = ""; el.hidden = false;
    setTimeout(function () {
      startMission(wi, mi);
      el.className = "is-out";
      setTimeout(function () { el.hidden = true; warping = false; }, 240);
    }, 360);
  }

  function runIntro() {
    var m = game.mission, info = missionInfo(game.world, m);
    $("introIcon").replaceChildren(iconSpan(m.icon));
    $("introTitle").textContent = game.world.name + " · " + info.name;
    $("introGoal").textContent = game.boss ? game.boss.def.name + "을(를) 물리쳐요!" : info.goal;
    if (game.world.tip) {
      var tip = document.createElement("small"); tip.className = "intro-tip"; tip.textContent = game.world.tip;
      $("introGoal").appendChild(tip);
    }
    $("introCount").textContent = "";
    showScreen("intro", true);
    var steps = ["3", "2", "1", "출동!"], i = 0;
    var timer = setInterval(function () {
      if (!game) { clearInterval(timer); return; }
      if (i < steps.length) { $("introCount").textContent = steps[i]; replay($("introCount"), "pop"); if (i < 3) Sfx.count(); else Sfx.go(); i++; return; }
      clearInterval(timer);
      showScreen(null);
      game.running = true;
    }, 650);
  }

  function heroesAlive() { return game.heroes.filter(function (h) { return h.st !== "down" && h.st !== "rest"; }); }
  function nearestHero(x, y) {
    var best = null, bd = 1e9;
    heroesAlive().forEach(function (h) { var d = Math.hypot(h.x - x, (h.y - y) * 1.6); if (d < bd) { bd = d; best = h; } });
    return best;
  }
  function targetsFor() {
    var list = game.enemies.filter(function (e) { return e.st !== "dead"; });
    if (game.boss && game.boss.st !== "dead" && game.boss.st !== "enter") list.push(game.boss);
    game.cages.forEach(function (c) { if (!c.freed) list.push(c); });
    game.shots.forEach(function (s) { if (s.owner === "enemy" && s.poppable) list.push(s); });
    return list;
  }
  function bodyWidth(t) {
    if (t.kind === "boss") return t.def.size * 0.34;
    if (t.kind === "enemy") return t.def.size * 0.3;
    if (t.kind === "cage") return 70;
    return 30;
  }

  // ---------- ? 별 수학 문제 (공통 모듈 GameQuiz) ----------
  // 별을 먹으면 game.paused 로 모든 것(90초 타이머·적·보스)이 멈추고 문제 패널이 뜬다.
  // 한 번에 맞힘: 필살기 +50, 배지 +1(최대 3). 고쳐 맞힘: 필살기 +20(배지 그대로). 틀려도 벌 없음.
  // GameQuiz 가 없거나 자동 검사(navigator.webdriver)면 별을 만들지 않는다. __MV.quiz(true/false) 로 바꿀 수 있다.
  var QUIZ_LIFE = 20;
  var quizForce = null;
  var quizKept = { kid: null, n: 0 };   // 이 페이지를 연 동안만 기억하는 별 배지
  function quizReady() {
    var has = !!(window.GameQuiz && typeof window.GameQuiz.ask === "function");
    if (quizForce !== null) return quizForce && has;
    return has && !navigator.webdriver;
  }
  function spawnQuizStar(x, y) {
    if (!game || game.over || !quizReady() || game.quizMade >= 2) return null;
    game.quizMade++;
    var q = { kind: "quiz", x: clamp(x, 100, W - 100), y: clamp(y, GROUND_TOP + 15, GROUND_BOTTOM - 10), z: 40, vz: 420, t: 0 };
    game.quizStars.push(q);
    burst(q.x, q.y - 60, "#ffe45c", 12, 260);
    Sfx.coin();
    if (game.quizMade === 1) game.callout = { text: "❓별을 먹고 맞히면 필살기 가득!", t: 0 };
    return q;
  }
  // 문제 패널 윗자리: 폰 가로는 키가 낮아 맨 위부터(글자 판은 멈춘 동안 가려도 된다).
  function quizTop() { return view.phone && !view.portrait ? Math.round(view.safe.t + 6) : 70; }
  function quizInputReset() { resetStick(); keys = {}; input.attack = false; input.special = false; if (game) game.bufAttack = game.bufSpecial = 0; }
  function openQuiz(q) {
    if (!game || game.over || !game.running || game.quizOpen || game.resultShown || !quizReady()) return;
    var g = game, p = g.player, kid = state.hero;
    g.quizOpen = true; g.paused = true;
    if (g.callout && g.callout.text.charAt(0) === "❓") g.callout = null;   // "별을 먹고…" 안내는 할 일을 다 했다
    quizInputReset();
    Sfx.coin();
    burst(q.x, q.y - 60, "#ffe45c", 16, 300);
    var Q = window.GameQuiz, req, full = p.meter >= 100;
    try {
      if (Q.setKid) Q.setKid(kid);
      req = Q.ask({
        kid: kid, voice: !muted, title: g.nest ? "맞히면 둥지 보호막 8초!" : full ? "맞히면 다음 필살기 +50%!" : "맞히면 필살기 가득!",
        hint: g.nest ? "용 먹이도 받고, 이기면 훈장까지! 한 번에 맞히면 큰 불꽃" : "한 번에 맞히면 " + (full ? "다음 필살기 +50%" : "필살기 가득") + " · 체력 +40% · 별 배지",
        theme: { bg: "rgba(27,22,64,.96)", accent: "#ffd84a", button: "#fff6d6", buttonText: "#2a1a5c", top: quizTop() },
        onCorrect: function (r) {
          if (game !== g || !g.quizOpen) return "";
          var lines = giveQuizReward(g, !!r.firstTry);
          return lines.join(" · ");
        }
      });
    } catch (e) { resumeFromQuiz(g); return; }
    Promise.resolve(req).then(function (r) {
      if (game !== g || !g.quizOpen) return;              // 그사이 미션을 나갔다
      resumeFromQuiz(g);
      quizWave(g, !!(r && r.firstTry));                    // 파동은 다시 움직일 때 퍼진다(멈춘 채로 피해만 들어가지 않게)
    }, function () { if (game === g) resumeFromQuiz(g); });
  }
  // 정답 순간의 보상. 한 번에: 필살기 가득(이미 가득이면 다음 필살기 +50% 한 번) · 체력 +40% · 배지 +1.
  // 고쳐서: 필살기 +30 · 체력 +20%. 화면 가운데 큰 글씨는 다시 움직인 뒤 1.5초 보인다(멈춘 동안엔 그대로 떠 있다).
  function giveQuizReward(g, first) {
    var p = g.player, lines = [];
    if (first) {
      if (p.meter >= 100) { g.quizCharge = true; lines.push("다음 필살기 +50%!"); }
      else { addMeter(p, 100); lines.push("필살기 가득!"); }
      lines.push(healLine(p, 0.4));
      g.quizBadges = Math.min(3, g.quizBadges + 1); g.quizFirsts++;
      quizKept = { kid: state.hero, n: g.quizBadges };
      lines.push("별 배지 " + g.quizBadges + "개" + (g.quizBadges >= 3 ? " · 강화 필살기!" : ""));
    } else {
      addMeter(p, 30); lines.push("필살기 +30");
      lines.push(healLine(p, 0.2));
    }
    dragonQuizReward(g, first, lines);
    g.quizReward = { lines: lines, first: first, t: 0 };
    floatText(p.x, view.portrait ? p.y - HERO_H * 0.45 : nameY(p) - 40, first ? "최고!" : "잘 고쳤어!", "#ffd84a", 38);
    burst(p.x, p.y - HERO_H * 0.6, "#ffd84a", first ? 30 : 16, 340);
    Sfx.free();
    updateSpecialBtn();
    return lines;
  }
  function healLine(h, k) { var up = healHero(h, k); return up > 0 ? "체력 +" + up + " (" + Math.round(k * 100) + "%)" : "체력 가득!"; }
  function healHero(h, k) {
    var before = h.hp;
    h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * k));
    return h.hp - before;
  }
  // 정답 파동. 한 번에: 화면 안 일반 적 모두에게 금빛 피해(보스는 작게). 고쳐서: 가까운 적을 밀어내기만.
  var QUIZ_WAVE_ENEMY = 4, QUIZ_WAVE_BOSS = 1.5;   // 영웅 power 배수
  function quizWave(g, first) {
    var p = g.player, pw = D.HEROES[p.kid].power;
    var radius = first ? 2000 : 380, color = first ? "#ffd84a" : "#bff3ff";
    g.hazards.push({ kind: "ring", owner: "fx", x: p.x, y: p.y, r: 20, maxR: first ? 1100 : 380, t: 0, dur: 0.55, dmg: 0, hit: [], color: color, wide: first });
    shake(first ? 12 : 6);
    g.enemies.forEach(function (e) {
      if (e.st === "dead" || e.x < 0 || e.x > W || Math.hypot(e.x - p.x, (e.y - p.y) * 2) > radius) return;   // 화면 안 적만
      if (first) hurtTarget(e, Math.round(pw * QUIZ_WAVE_ENEMY), p, { big: true, kb: 520, breakGuard: true, color: color });
      else { e.st = "hurt"; e.t = 0; e.kbx = 520 * (Math.sign(e.x - p.x) || 1); burst(e.x, e.y - 60, color, 6, 200); }
    });
    g.shots.forEach(function (s) { if (s.owner === "enemy" && Math.hypot(s.x - p.x, (s.y - p.y) * 2) < radius) { s.life = 0; burst(s.x, s.y - s.z, color, 6, 200); } });
    var b = g.boss;
    if (first && b && b.st !== "dead" && b.st !== "enter") hurtTarget(b, Math.round(pw * QUIZ_WAVE_BOSS), p, { color: color });
    g.quizWave = { first: first, at: g.clock };
  }
  function resumeFromQuiz(g) {
    g.quizOpen = false;
    if (game !== g) return;
    g.paused = false; last = performance.now();
    quizInputReset();
    g.player.invul = Math.max(g.player.invul, 1.5);      // 다시 움직이자마자 맞지 않게
    updateSpecialBtn();
  }
  // 미션이 끝나거나 나갈 때: 패널을 닫고(약속은 버려진다) 상태를 되돌린다.
  function cancelQuiz() {
    if (game && game.quizOpen) { game.quizOpen = false; if (!game.over) game.paused = false; }
    try { if (window.GameQuiz && window.GameQuiz.isOpen && window.GameQuiz.isOpen()) window.GameQuiz.close(); } catch (e) {}
    dragonBusy = false;   // 알·용 문제가 뜬 채 다른 화면으로 가면 약속이 안 끝난다: 잠금을 여기서 푼다
  }

  // ---------- 효과 ----------
  function burst(x, y, color, n, speed) {
    for (var i = 0; i < n && game.parts.length < 320; i++) {
      var a = Math.random() * Math.PI * 2, s = rand(0.3, 1) * (speed || 360);
      game.parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: rand(0.35, 0.7), max: 0.7,
        color: color || "#fff3b0", size: rand(4, 10), kind: Math.random() < 0.4 ? "star" : "dot" });
    }
  }
  function floatText(x, y, text, color, size) {
    game.parts.push({ x: x, y: y, vx: rand(-30, 30), vy: -170, life: 0.9, max: 0.9, color: color || "#fff", size: size || 30, kind: "text", text: text });
  }
  function shake(power) { if (calm()) return; game.shake = Math.max(game.shake, power); }

  // ---------- 피해 ----------
  function hurtTarget(t, dmg, from, opt) {
    opt = opt || {};
    if (t.kind === "shot") { t.life = 0; burst(t.x, t.y - t.z, "#bfefff", 8, 200); Sfx.coin(); return; }
    var fromFront = from && ((from.x - t.x) * (t.facing || 1) > 0);
    if (t.kind === "enemy" && t.def.guard && fromFront && t.st !== "windup" && !opt.breakGuard) {
      dmg = Math.round(dmg * 0.25);
      floatText(t.x, t.y - t.def.size, "막았다!", "#9fd8ff", 26);
      Sfx.block();
    } else if (opt.step === undefined) {
      Sfx.hit();
    } else {
      Sfx.strike(opt.step);   // 주인공의 1·2·3타는 소리가 다르다
    }
    if (t.kind === "boss" && t.st === "dizzy") dmg = Math.round(dmg * 1.5);
    if (t.id === "crow" && from && from.isPlayer) staggerCrow(t);
    t.hp -= dmg;
    if (t.kind === "boss" && t.hp > 0 && t.hp <= t.maxHp / 2 && !game.quizBossHalf && quizReady()) game.quizBossHalf = "pending";
    t.flash = 0.1;
    var hy = t.y - (t.kind === "cage" ? 80 : t.kind === "boss" ? t.def.size * 0.5 : t.def ? t.def.size * 0.5 : 100) - (t.z || 0);
    floatText(t.x + rand(-20, 20), hy, String(dmg), opt.big ? "#ffd84a" : "#ffffff", opt.big ? 40 : 30);
    burst(t.x, hy, opt.color || "#fff3b0", opt.big ? 16 : 8);
    game.hitstop = Math.max(game.hitstop, opt.big ? 0.09 : 0.045);
    if (opt.big) shake(10);
    if (from && from.isPlayer) addMeter(from, opt.big ? 4 : 8);
    if (t.kind === "enemy") {
      if (t.st !== "windup" || opt.big) { t.st = "hurt"; t.t = 0; }
      t.kbx = (opt.kb || 200) * (from ? Math.sign(t.x - from.x) || 1 : 1);
      if (opt.slow) t.slow = opt.slow;
      if (t.hp <= 0) killEnemy(t);
    } else if (t.kind === "cage") {
      t.t = 0.15;
      if (t.hp <= 0) freeCage(t);
    } else if (t.kind === "boss" && t.hp <= 0) {
      t.hp = 0; t.st = "dead"; t.t = 0;
      burst(t.x, t.y - t.def.size * 0.5, "#ffd84a", 60, 600); shake(18); Sfx.big();
      game.enemies.forEach(function (e) { if (e.st !== "dead") killEnemy(e); });
      winMission();
    }
  }
  function killEnemy(e) {
    e.st = "dead"; e.t = 0; e.dead = 0.5;
    burst(e.x, e.y - e.def.size * 0.4 - e.z, "#ffd84a", 18, 420);
    if (game.mission.id === "treasure") { dropSpark(e.x - 20, e.y, 260); dropSpark(e.x + 20, e.y, 260); }
  }
  function freeCage(c) {
    c.freed = true; c.t = 1.4;
    game.freed++;
    Sfx.free(); shake(6);
    burst(c.x, c.y - 90, "#ff9fd6", 30, 420);
    var py = c.y - 180, ly = nameY(game.player);          // 주인공 이름표를 지나가지 않게 그 위에서 시작
    if (Math.abs(c.x - game.player.x) < 130 && py > ly - 24 && py < ly + 100) py = ly - 40;
    floatText(c.x, py, "고마워! 💖", "#ffd1ec", 34);
    if (game.freed >= 3) winMission();
    else spawnQuizStar(c.x + (c.x < W / 2 ? 140 : -140), c.y + 18);
  }
  function dropSpark(x, y, pop) {
    game.sparks.push({ kind: "spark", x: clamp(x, 60, W - 60), y: clamp(y, GROUND_TOP + 10, GROUND_BOTTOM), z: pop ? 40 : 520, vz: pop ? pop : 0, t: 0 });
  }
  function hurtHero(h, dmg, from) {
    if (h.invul > 0 || h.st === "down" || h.st === "rest" || game.over) return;
    if (wearing(h.kid, "weapon") && wearing(h.kid, "weapon").kind === "shield") dmg = Math.round(dmg * 0.6);
    if (!h.isPlayer) dmg = Math.round(dmg * 0.7);
    h.hp -= dmg; h.flash = 0.12; h.invul = 0.6;
    floatText(h.x, h.y - HERO_H, "-" + dmg, "#ff8a8a", 28);
    Sfx.hurt();
    if (h.isPlayer) skillVoices.play(h.kid, 'hurt', 1);
    if (h.hp <= 0) {
      h.hp = 0; h.st = h.isPlayer ? "down" : "rest"; h.t = 0;
      h.restT = h.isPlayer ? 2.2 : 4;
      floatText(h.x, h.y - HERO_H - 30, h.isPlayer ? "으악!" : "잠깐 쉴게 💤", "#fff", 30);
      if (h.isPlayer) game.bufAttack = game.bufSpecial = 0;
    } else if (h.st !== "attack" && h.st !== "special") {
      if (h.isPlayer) game.bufAttack = game.bufSpecial = 0;
      h.st = "hurt"; h.t = 0;
      h.vx = (from ? Math.sign(h.x - from.x) || 1 : 1) * 260;
    }
  }
  function addMeter(h, n) {
    h.meter = clamp(h.meter + n, 0, 100);
    if (h.isPlayer) updateSpecialBtn();
  }
  function updateSpecialBtn() {
    var full = game && game.player && game.player.meter >= 100;
    $("specialBtn").disabled = !full;
  }

  // ---------- 영웅 행동 ----------
  // 공격 중이나 멈칫 중에 누른 것은 0.2초 동안 한 번만 기억했다가(update) 몸이 풀리는 프레임에 쓴다. 필살기가 먼저.
  function useBuffer(h) {
    if (h.st === "special") return;
    if (game.bufSpecial > 0) { game.bufSpecial = game.bufAttack = 0; doSpecial(h); }
    else if (game.bufAttack > 0 && h.st !== "attack") { game.bufAttack = 0; startAttack(h); }
  }
  // 1.5초 안에 이어 맞힌 휘두름 수(맞은 대상 수가 아니라 휘두름 1번 = 1). 보여 주기만 하고 보상은 없다.
  function addChain() {
    game.chain = game.clock - game.chainAt < 1.5 ? game.chain + 1 : 1;
    game.chainAt = game.clock;
    showChain();
    var step = [5, 10, 20].indexOf(game.chain);
    if (step >= 0) Sfx.note([0, 4, 7][step]);
  }
  function showChain() {
    var el = $("chainText"), n = game && !game.over ? game.chain : 0;
    el.textContent = n > 1 ? n + "연타!" : "";
    el.className = n >= 10 ? "hot" : n >= 5 ? "warm" : "";
    if (n > 1) replay(el, "pop");
  }
  function startAttack(h) {
    if (h.st === "attack" || h.st === "special" || h.st === "down" || h.st === "rest") return;
    var prof = attackProfile(h.kid);
    // 가까운 적 쪽으로 저절로 돌아선다. 다섯 살도 맞힐 수 있게.
    var best = null, bd = prof.ranged ? 900 : 320;
    targetsFor().forEach(function (t) {
      var d = Math.abs(t.x - h.x) + Math.abs(t.y - h.y) * 1.4;
      if (d < bd) { bd = d; best = t; }
    });
    if (h.isPlayer && inCrowLane(game.boss, h) && Math.abs(game.boss.x - h.x) < 420) best = game.boss;   // 길목에서는 졸개보다 달려오는 까악 쪽으로
    if (best) {
      h.facing = best.x >= h.x ? 1 : -1;
      if (!prof.ranged) {
        var gap = Math.abs(best.x - h.x) - prof.reach * 0.7;
        if (gap > 0 && !(h.isPlayer && game.nest && (stick.x + keyAxis().x) * h.facing < -0.4)) h.x += h.facing * Math.min(gap, 60);
        h.y += clamp(best.y - h.y, -26, 26);
      }
    }
    h.combo = h.comboT > 0 ? (h.combo + 1) % 3 : 0;
    h.st = "attack"; h.t = 0; h.hitDone = false; h.prof = prof; h.comboT = 0.7;
    if (h.isPlayer) Sfx.swing(h.combo);
    if (h.isPlayer) skillVoices.play(h.kid, h.combo === 2 ? 'finisher' : h.combo === 1 ? 'combo' : 'attack', 1);
  }
  function doHit(h) {
    var prof = h.prof, third = h.combo === 2;
    var power = D.HEROES[h.kid].power * prof.dmg * (h.isPlayer ? 1 : 0.6) * (third ? 1.8 : 1);
    var fx = wearing(h.kid, "fx"), step = h.isPlayer ? h.combo : undefined;
    if (prof.ranged) {
      var ball = prof.shot === "ball";
      game.shots.push({ owner: "hero", from: h, x: h.x + h.facing * 60, y: h.y, z: ball ? 40 : 120, vx: h.facing * (ball ? 1100 : 950), vy: 0,
        dmg: Math.round(power), life: 0.8, r: 40, kind: "shot", type: ball ? "ball" : "web", big: third, slow: ball ? 0 : 1.5, step: step });
      return;
    }
    var hits = 0;
    targetsFor().forEach(function (t) {
      var dx = (t.x - h.x) * h.facing, bw = bodyWidth(t);
      var dy = Math.abs(t.y - h.y), yr = t.kind === "boss" ? 110 : 70;
      if (dx > -30 && dx < prof.reach + bw && dy < yr) {
        hits++;
        hurtTarget(t, Math.round(power), h, { big: third, kb: prof.kb * (third ? 1.8 : 1), breakGuard: third || prof.kind === "hammer",
          slow: prof.slow || 0, color: fx ? fx.color : null, step: step });
      }
    });
    if (hits && h.isPlayer) addChain();
    if (prof.kind === "hammer" && third) {
      game.hazards.push({ kind: "ring", owner: "hero", x: h.x + h.facing * 70, y: h.y, r: 10, maxR: 230, t: 0, dur: 0.35, color: "#ffe45c", hit: [] , dmg: Math.round(power * 0.6) });
      shake(8);
    }
    if (hits && third) Sfx.big();
  }
  function doSpecial(h) {
    if (h.meter < 100 || h.st === "down" || h.st === "rest" || h.st === "special") return;
    h.meter = 0; h.st = "special"; h.t = 0; h.hitDone = false;
    // 문제 배지: 1개 x1.15, 2개 x1.3, 3개 x1.5(강화판, 금빛 고리). 넘친 보상(다음 필살기 +50%)은 여기서 한 번 쓴다.
    h.badgeLv = h.isPlayer ? game.quizBadges : 0;
    h.powered = h.badgeLv >= 3;
    h.charged = !!(h.isPlayer && game.quizCharge);
    if (h.charged) game.quizCharge = false;
    if (h.isPlayer) updateSpecialBtn();
    Sfx.special(); shake(14);
    if (h.isPlayer) skillVoices.play(h.kid, 'special', 3);
    var fx = wearing(h.kid, "fx");
    game.flash = { color: h.powered ? "#ffe45c" : fx ? fx.color : "#ffffff", t: h.powered ? 0.5 : 0.35 };
    var cry = familySkillLine(h.kid, 'special');
    floatText(h.x, h.y - HERO_H - 40, cry ? cry.phrase : D.HEROES[h.kid].name + " 필살기!", fx ? fx.color : "#fff", 40);
    if (h.powered) { floatText(h.x, h.y - HERO_H - 86, "⭐⭐⭐ 강화 필살기!", "#ffe45c", 44); shake(20); }
    else if (h.badgeLv > 0) floatText(h.x, h.y - HERO_H - 86, "⭐".repeat(h.badgeLv) + " 필살기 x" + BADGE_MULT[h.badgeLv], "#ffe9a0", 36);
    if (h.charged) floatText(h.x, h.y - HERO_H - 128, "문제 보너스 +50%!", "#7dffb0", 36);
    var chants = D.HEROES[h.kid].chants;
    if (chants) floatText(h.x, h.y - HERO_H - 4, chants[Math.floor(Math.random() * chants.length)], "#fff3c4", 30);
  }
  function specialBlast(h) {
    var fx = wearing(h.kid, "fx");
    var power = specialPower(h);
    var lv = h.badgeLv || 0;
    game.hazards.push({ kind: "ring", owner: "hero", x: h.x, y: h.y, r: 20, maxR: BADGE_RING[lv], t: 0, dur: 0.6, color: lv ? BADGE_COLOR[lv] : fx ? fx.color : "#fff", hit: [], dmg: 0, wide: lv > 0, thick: 24 });
    if (h.isPlayer) Sfx.blast();
    if (h.charged) game.hazards.push({ kind: "ring", owner: "hero", x: h.x, y: h.y, r: 10, maxR: 520, t: 0, dur: 0.5, color: "#7dffb0", hit: [], dmg: 0, wide: true });
    if (h.powered) game.hazards.push({ kind: "ring", owner: "hero", x: h.x, y: h.y, r: 10, maxR: 700, t: 0, dur: 0.75, color: "#ff7ec8", hit: [], dmg: 0, wide: true });
    targetsFor().forEach(function (t) {
      hurtTarget(t, Math.round(t.kind === "boss" ? power * 0.8 : power), h, { big: true, kb: h.powered ? 760 : 520, breakGuard: true, color: h.powered ? "#ffd84a" : fx ? fx.color : null });
    });
    for (var i = 0; i < 40; i++) burst(rand(80, W - 80), rand(GROUND_TOP - 200, GROUND_BOTTOM - 40), fx ? fx.color : "#fff", 1, 200);
  }

  var BADGE_MULT = [1, 1.15, 1.3, 1.5], BADGE_RING = [900, 1000, 1150, 1300], BADGE_COLOR = ["#ffffff", "#fff0a0", "#ffe066", "#ffd84a"];
  function specialPower(h) {
    return D.HEROES[h.kid].power * (h.isPlayer ? 5 : 3) * BADGE_MULT[h.badgeLv || 0] * (h.charged ? 1.5 : 1);
  }

  function updateHero(h, dt) {
    h.t += dt; h.comboT -= dt; h.invul -= dt; h.flash -= dt;
    if (h.st === "down" || h.st === "rest") {
      h.restT -= dt;
      if (h.restT <= 0) {
        h.st = "idle"; h.hp = Math.round(h.maxHp * (h.isPlayer ? 0.6 : 1)); h.invul = 2;
        floatText(h.x, h.y - HERO_H - 20, "다시 일어났다!", "#b7ffcb", 28);
      }
      return;
    }
    var mx = 0, my = 0;
    if (h.isPlayer) {
      var k = keyAxis();
      mx = clamp(stick.x + k.x, -1, 1); my = clamp(stick.y + k.y, -1, 1);
      if (game.nest) game.nest.walk += Math.abs(mx) * dt;
      useBuffer(h);
      game.bufAttack -= dt; game.bufSpecial -= dt;
    } else {
      var move = buddyBrain(h, dt); mx = move.x; my = move.y;
    }
    if (h.st === "attack") {
      if (!h.hitDone && h.t >= h.prof.hitAt) { h.hitDone = true; doHit(h); }
      if (h.t >= h.prof.dur) { h.st = "idle"; if (h.isPlayer) useBuffer(h); }
      var drag = h.isPlayer && game.nest ? 0.75 : 0.2; mx *= drag; my *= drag;   // 둥지에서는 때리면서도 길목으로 뛰어갈 수 있다
    } else if (h.st === "special") {
      if (!h.hitDone && h.t >= 0.35) { h.hitDone = true; specialBlast(h); }
      if (h.t >= 0.9) { h.st = "idle"; if (h.isPlayer) useBuffer(h); }
      mx = 0; my = 0;
    } else if (h.st === "hurt") {
      if (h.t >= 0.3) h.st = "idle";
      mx = 0; my = 0;
    }
    var sp = D.HEROES[h.kid].speed;
    h.x += (mx * sp + h.vx) * dt;
    h.y += my * sp * 0.62 * dt;
    h.vx *= Math.pow(0.02, dt);
    h.x = clamp(h.x, 50, W - 50); h.y = clamp(h.y, GROUND_TOP, GROUND_BOTTOM);
    if (h.st === "idle" || h.st === "run") {
      h.st = Math.abs(mx) + Math.abs(my) > 0.15 ? "run" : "idle";
      if (Math.abs(mx) > 0.15) h.facing = mx > 0 ? 1 : -1;
    }
    // 반짝이 줍기
    for (var i = game.sparks.length - 1; i >= 0; i--) {
      var s = game.sparks[i];
      if (s.z > 30) continue;
      var d = Math.hypot(s.x - h.x, (s.y - h.y) * 1.5);
      if (d < 150) { s.x += (h.x - s.x) * Math.min(1, dt * 8); s.y += (h.y - s.y) * Math.min(1, dt * 8); }
      if (d < 60) {
        game.sparks.splice(i, 1); game.collected++; addMeter(h.isPlayer ? h : game.player, 3); Sfx.coin();
        if (h.isPlayer && game.collected % 5 === 0) skillVoices.play(h.kid, 'pickup', 1);
        burst(s.x, s.y - 30, "#fff3b0", 6, 220);
        if (game.collected >= game.goal && game.mission.id === "treasure") winMission();
        else if (game.mission.id === "treasure" && game.quizMade < 2 && game.collected >= Math.ceil(game.goal * (game.quizMade ? 0.65 : 0.3))) {
          var side = h.x < W / 2 ? 1 : -1;
          spawnQuizStar(h.x + side * 250, h.y + rand(-30, 30));
        }
      }
    }
    // ? 별: 주인공만 먹는다(끌려오지 않으니 피하고 싶으면 안 먹어도 된다).
    if (h.isPlayer && !game.over) {
      for (var qi = game.quizStars.length - 1; qi >= 0; qi--) {
        var q = game.quizStars[qi];
        if (q.z > 30) continue;
        if (Math.hypot(q.x - h.x, (q.y - h.y) * 1.5) < 70) { game.quizStars.splice(qi, 1); openQuiz(q); break; }
      }
    }
  }

  // 동료: 가까운 적(구출이면 철창도)에게 가서 때리고, 없으면 주인공 뒤를 따라간다.
  function buddyBrain(h, dt) {
    h.aiCd -= dt;
    var p = game.player;
    var targets = targetsFor().filter(function (t) { return t.kind !== "shot"; });
    var best = null, bd = 1e9;
    targets.forEach(function (t) {
      var d = Math.hypot(t.x - h.x, (t.y - h.y) * 1.5) + (t.kind === "cage" ? 120 : 0);
      if (d < bd) { bd = d; best = t; }
    });
    if (h.meter >= 100 && best && bd < 500) { doSpecial(h); return { x: 0, y: 0 }; }
    if (best && bd < 700) {
      var reach = attackProfile(h.kid).reach;
      var side = h.x < best.x ? -1 : 1;
      var gx = best.x + side * (reach * 0.6 + bodyWidth(best)), gy = best.y;
      var dx = gx - h.x, dy = gy - h.y;
      if (Math.abs(dx) < 40 && Math.abs(dy) < 30) {
        h.facing = best.x >= h.x ? 1 : -1;
        if (h.aiCd <= 0) { startAttack(h); h.aiCd = rand(0.35, 0.6); }
        return { x: 0, y: 0 };
      }
      return { x: clamp(dx / 60, -1, 1) * 0.85, y: clamp(dy / 40, -1, 1) * 0.85 };
    }
    var fx = p.x - 140 * p.facing, fy = p.y - 30;
    var ddx = fx - h.x, ddy = fy - h.y;
    if (Math.abs(ddx) < 30 && Math.abs(ddy) < 20) return { x: 0, y: 0 };
    return { x: clamp(ddx / 80, -1, 1) * 0.8, y: clamp(ddy / 50, -1, 1) * 0.8 };
  }

  // ---------- 적 ----------
  function updateEnemy(e, dt) {
    e.t += dt; e.flash -= dt; e.slow -= dt;
    if (e.st === "dead") { e.dead -= dt; return; }
    e.x += e.kbx * dt; e.kbx *= Math.pow(0.01, dt);
    if (e.st === "hurt") { if (e.t > 0.28) { e.st = "walk"; e.t = 0; } return; }
    var target = (game.nest && nestTarget(e)) || nearestHero(e.x, e.y);
    if (!target) return;
    var slow = e.slow > 0 ? 0.45 : 1;
    if (e.def.ranged) {
      e.z = e.def.fly + Math.sin(game.clock * 3 + e.x) * 14;
      var want = target.x + (e.x < target.x ? -340 : 340);
      e.x += clamp(want - e.x, -1, 1) * e.def.speed * slow * dt * (Math.abs(want - e.x) > 20 ? 1 : 0);
      e.y += clamp(target.y - e.y, -1, 1) * e.def.speed * 0.5 * slow * dt;
      e.facing = target.x < e.x ? -1 : 1;
      e.cd -= dt;
      if (e.st === "walk" && e.cd <= 0 && e.x > 20 && e.x < W - 20) { e.st = "windup"; e.t = 0; }
      if (e.st === "windup" && e.t > 0.6) {
        var ang = Math.atan2((target.y - e.y) * 0.6, target.x - e.x);
        game.shots.push({ owner: "enemy", x: e.x + e.facing * 50, y: e.y, z: e.z - 20, vx: Math.cos(ang) * 260, vy: Math.sin(ang) * 160,
          dmg: e.dmg, life: 3, r: 26, kind: "shot", type: "bubble", poppable: true, facing: 1 });
        e.st = "walk"; e.t = 0; e.cd = rand(2.2, 3);
      }
    } else {
      var dx = target.x - e.x, dy = target.y - e.y;
      e.facing = dx < 0 ? -1 : 1;
      e.cd -= dt;
      if (e.st === "walk") {
        var gx = target.x - Math.sign(dx || 1) * (e.def.reach + 20);
        var mx = gx - e.x;
        if (Math.abs(mx) > 12) e.x += Math.sign(mx) * e.def.speed * slow * dt;
        if (Math.abs(dy) > 8) e.y += Math.sign(dy) * e.def.speed * 0.6 * slow * dt;
        if (Math.abs(dx) < e.def.reach + 50 && Math.abs(dy) < 40 && e.cd <= 0) { e.st = "windup"; e.t = 0; }
      } else if (e.st === "windup" && e.t > 0.55) {
        e.x += e.facing * 36;
        heroesAlive().forEach(function (h) {
          if (Math.abs(h.x - e.x) < e.def.reach + 40 && Math.abs(h.y - e.y) < 50) hurtHero(h, e.dmg, e);
        });
        if (target.nest && Math.abs(target.x - e.x) < e.def.reach + 50) hitNest(Math.round(e.dmg * game.nest.rule.bite), e.x);
        e.st = "walk"; e.t = 0; e.cd = rand(1.2, 1.9);
      }
    }
    e.y = clamp(e.y, GROUND_TOP, GROUND_BOTTOM);
  }

  // ---------- 보스 ----------
  var BOSS_LAND = 0.5, BOSS_ENTER = 1.6;
  function entering() { return !!(game.boss && game.boss.st === "enter"); }
  // 등장할 때 땅(나는 보스는 떠 있는 자리)에서 얼마나 위에 있는지. 나는 보스도 한 번 땅을 찍고 떠오른다.
  function bossDrop(b) {
    if (b.st !== "enter") return 0;
    var fly = b.def.fly || 0, k = clamp((b.t - 0.1) / (BOSS_LAND - 0.1), 0, 1);
    return k < 1 ? 760 * (1 - k * k) - fly * k : -fly * (1 - ease((b.t - 0.8) / 0.4));
  }
  function updateBoss(b, dt) {
    b.t += dt; b.flash -= dt;
    var target = nearestHero(b.x, b.y) || game.player;
    var def = b.def;
    if (b.st === "dead") return;
    if (b.id === "crow" && b.st !== "enter") { updateCrow(b, dt); return; }
    if (b.st === "enter") {
      // 등장 장면 1.6초: 90초 시계는 멈춰 있고(updateMission), 하늘에서 쿵 내려앉는다(높이는 bossDrop).
      if (b.t - dt <= 0) Sfx.bossIn();
      if (!b.landed && b.t >= BOSS_LAND) {
        b.landed = true; Sfx.thud(0.6); shake(12);
        burst(b.x - 90, b.y - 10, "#e8d3b0", 12, 300); burst(b.x + 90, b.y - 10, "#e8d3b0", 12, 300);
        game.hazards.push({ kind: "ring", owner: "fx", x: b.x, y: b.y, r: 20, maxR: 330, t: 0, dur: 0.5, dmg: 0, hit: [], color: "#ffe9c4" });
        game.title = { text: def.name + (b.raid ? "이 기습!" : " 등장!"), t: 0, life: 1.5 }; if (b.id === "crow") Sfx.caw();
      }
      if (b.t > BOSS_ENTER) { b.st = "idle"; b.t = 0; }
      return;
    }
    // 단계 보스: 체력이 줄을 넘으면 크게 울부짖고(잠깐 멈춤) 기술이 바뀐다.
    if (def.phases && (b.st === "idle" || b.st === "dizzy")) {
      var ph = bossPhase(b);
      if (ph > b.phase) {
        b.phase = ph; b.moveIdx = 0; b.st = "roar"; b.t = 0;
        game.callout = { text: def.phases[ph].roar || "크아앙!", t: 0 };
        game.hazards.push({ kind: "ring", owner: "fx", x: b.x, y: b.y, r: 20, maxR: 520, t: 0, dur: 0.7, dmg: 0, hit: [], color: "#ff7a2f" });
        shake(16); Sfx.big(); Sfx.warn();
      }
    }
    // 체력 절반: 보스가 잠깐 물러나고, 그 틈에 주인공 쪽에 ? 별이 하나 뜬다.
    if (b.st === "idle" && game.quizBossHalf === "pending") startRetreat(b);
    if (b.st === "retreat") {
      b.x += clamp(b.rx - b.x, -1, 1) * Math.min(Math.abs(b.rx - b.x) * 3, def.speed * 1.4) * dt;
      b.facing = game.player.x < b.x ? -1 : 1;
      if (b.t > 1.8) { b.st = "idle"; b.t = 0; }
    } else if (b.st === "roar") {
      if (b.t > 1.3) { b.st = "idle"; b.t = 0; }
    } else if (b.st === "idle") {
      var keep = target.x + (b.x < target.x ? -260 : 260);
      b.x += clamp(keep - b.x, -1, 1) * def.speed * 0.6 * dt;
      b.y += clamp(target.y - b.y, -1, 1) * def.speed * 0.4 * dt;
      b.facing = target.x < b.x ? -1 : 1;
      var wait = (b.hp < b.maxHp / 2 ? 1.1 : 1.7) / bossFast(b);
      if (b.t > wait) {
        var moves = def.phases ? def.phases[b.phase].moves : def.moves;
        b.move = moves[b.moveIdx % moves.length]; b.moveIdx++;
        b.used[b.move] = (b.used[b.move] || 0) + 1;
        b.st = "tele"; b.t = 0; b.hitSet = [];
        b.tx = target.x; b.ty = target.y;
        Sfx.warn();
        if (b.move === "rain" || b.move === "meteor") {
          var rocks = b.move === "meteor" ? (b.phase >= 2 ? 7 : 5) : 5;
          for (var i = 0; i < rocks; i++) {
            var h = pick(heroesAlive()) || game.player;
            game.hazards.push({ kind: "drop", owner: "boss", x: clamp(h.x + rand(-160, 160), 60, W - 60), y: clamp(h.y + rand(-50, 50), GROUND_TOP, GROUND_BOTTOM),
              r: 70, t: -i * 0.18, dur: 1.2, dmg: def.damage, hit: [], color: game.world.tint, style: b.move === "meteor" ? "rock" : null });
          }
        }
        if (b.move === "tail") {
          floatText(b.x, b.y - def.size - 10, b.used.tail === 1 ? "꼬리 조심! 위아래로 피해요!" : "꼬리 휘두르기!", "#ffb0a0", 30);
        }
      }
    } else if (b.st === "tele") {
      var teleTime = b.move === "charge" ? 0.8 : b.move === "dive" ? 0.7 : b.move === "stomp" ? 0.9 : b.move === "tail" ? 0.95 : 0.6;
      if (b.t > teleTime) { b.st = "act"; b.t = 0; startBossMove(b, target); }
    } else if (b.st === "act") {
      actBoss(b, dt);
    } else if (b.st === "dizzy") {
      if (b.t > 1.8) { b.st = "idle"; b.t = 0; }
    }
    b.y = clamp(b.y, GROUND_TOP + 10, GROUND_BOTTOM - 10);
    b.x = clamp(b.x, 90, W - 90);
  }
  function startRetreat(b) {
    var p = game.player;
    game.quizBossHalf = "done";
    b.st = "retreat"; b.t = 0;
    var away = p.x <= b.x ? -1 : 1;                     // 보스에게서 멀어지는 쪽
    b.rx = away < 0 ? W - 150 : 150;                   // 보스는 주인공 반대쪽 끝으로 물러난다
    floatText(b.x, b.y - b.def.size - 10, "으윽… 잠깐 후퇴!", "#ffe1a0", 32);
    var sx = p.x + away * 210;                          // 별은 주인공 등 뒤(보스 반대쪽) 조금 떨어진 곳
    if (sx < 110 || sx > W - 110) sx = p.x - away * 210;
    spawnQuizStar(sx, p.y + rand(-25, 25));
  }
  function bossPhase(b) {
    var ps = b.def.phases, k = b.hp / b.maxHp;
    for (var i = ps.length - 1; i > 0; i--) if (k <= ps[i].at) return i;
    return 0;
  }
  function bossFast(b) { return b.def.phases ? b.def.phases[b.phase].fast || 1 : 1; }
  var TAIL_W = 430, TAIL_H = 46;
  function startBossMove(b, target) {
    var def = b.def;
    if (b.move === "stomp") {
      game.hazards.push({ kind: "ring", owner: "boss", x: b.x, y: b.y, r: 30, maxR: 330, t: 0, dur: 0.5, dmg: def.damage, hit: [], color: "#ff6b5b" });
      shake(14); Sfx.big();
    } else if (b.move === "charge") {
      b.vx = (target.x < b.x ? -1 : 1) * 820 * bossFast(b); b.facing = b.vx < 0 ? -1 : 1;
    } else if (b.move === "summon") {
      spawnEnemy(def.minion, -1); spawnEnemy(def.minion, 1);
      floatText(b.x, b.y - def.size - 10, def.summonLine || "부하들아 나와라!", "#fff", 30);
    } else if (b.move === "erupt") {
      // 화산 폭발: 영웅들 발밑마다 하나씩, 그리고 아무 데나 두 개 더.
      heroesAlive().forEach(function (h) { spawnVent(h.x, h.y, 1.2); });
      spawnVent(rand(120, W - 120), rand(GROUND_TOP + 10, GROUND_BOTTOM - 10), 1.2);
      spawnVent(rand(120, W - 120), rand(GROUND_TOP + 10, GROUND_BOTTOM - 10), 1.2);
      floatText(b.x, b.y - def.size - 10, "화산 폭발! 부글부글 피해요!", "#ffd0a0", 32);
      shake(10); Sfx.big();
    } else if (b.move === "tail") {
      Sfx.big(); shake(8);
    } else if (b.move === "dive") {
      b.sx = b.x; b.sy = b.y;
    }
  }
  function actBoss(b, dt) {
    var def = b.def;
    if (b.move === "charge") {
      b.x += b.vx * dt;
      heroesAlive().forEach(function (h) {
        if (b.hitSet.indexOf(h) < 0 && Math.abs(h.x - b.x) < def.size * 0.3 && Math.abs(h.y - b.y) < 70) { b.hitSet.push(h); hurtHero(h, def.damage, b); }
      });
      if (b.x < 110 || b.x > W - 110) { b.st = "dizzy"; b.t = 0; shake(12); Sfx.big(); floatText(b.x, b.y - def.size, "어지러워~ 지금이야!", "#ffe45c", 32); }
    } else if (b.move === "dive") {
      var k = Math.min(1, b.t / 0.45);
      b.x = b.sx + (b.tx - b.sx) * k; b.y = b.sy + (b.ty - b.sy) * k;
      b.z = def.fly * (1 - k) + 10;
      if (k >= 1 && b.hitSet.length === 0) {
        b.hitSet.push("done");
        heroesAlive().forEach(function (h) { if (Math.hypot(h.x - b.x, (h.y - b.y) * 1.5) < 120) hurtHero(h, def.damage, b); });
        shake(10); burst(b.x, b.y - 40, "#c69bff", 20);
      }
      if (b.t > 1.2) { b.z = def.fly; b.st = "dizzy"; b.t = 0.9; }
    } else if (b.move === "tail") {
      // 꼬리는 보스 높이의 띠 안만 친다. 위아래로 비켜서면 안 맞는다.
      if (b.t < 0.4) heroesAlive().forEach(function (h) {
        if (b.hitSet.indexOf(h) < 0 && Math.abs(h.x - b.x) < TAIL_W && Math.abs(h.y - b.y) < TAIL_H) { b.hitSet.push(h); hurtHero(h, def.damage, b); }
      });
      if (b.t > 0.85) { b.st = "idle"; b.t = 0; }
    } else if (b.t > 0.7) {
      b.st = "idle"; b.t = 0;
    }
  }

  // ---------- 용암 분수(공룡 화산섬) ----------
  // 바닥이 부글부글(경고) → 펑 솟음. 영웅은 아프고, 적은 크게 다치고, 보스도 "앗 뜨거!" 한다.
  function spawnVent(x, y, warn) {
    warn = warn || 1.4;
    game.hazards.push({ kind: "vent", x: clamp(x, 80, W - 80), y: clamp(y, GROUND_TOP + 8, GROUND_BOTTOM - 8), r: 82, t: 0,
      warn: warn, dur: warn + 0.8, dmg: 8 + worldLevel(), hit: [], erupted: false });
  }
  function updateVent(z) {
    if (z.t < z.warn || z.t >= z.dur) return;
    if (!z.erupted) {
      z.erupted = true; shake(5); Sfx.big();
      burst(z.x, z.y - 60, "#ff9a3c", 16, 380);
      if (game.mission.id === "treasure") for (var i = 0; i < 3; i++) dropSpark(z.x + rand(-90, 90), z.y + rand(-30, 30), rand(380, 520));
    }
    function inside(o, pad) { return Math.hypot(o.x - z.x, (o.y - z.y) * 2.2) < z.r + pad; }
    heroesAlive().forEach(function (h) {
      if (z.hit.indexOf(h) < 0 && inside(h, 16)) { z.hit.push(h); hurtHero(h, z.dmg, z); }
    });
    game.enemies.forEach(function (e) {
      if (e.st !== "dead" && z.hit.indexOf(e) < 0 && inside(e, 30)) { z.hit.push(e); hurtTarget(e, 60, null, { kb: 160, color: "#ff9a3c" }); }
    });
    var b = game.boss;
    if (b && b.st !== "dead" && b.st !== "enter" && z.hit.indexOf(b) < 0 && inside(b, 70)) {
      z.hit.push(b); floatText(b.x, b.y - b.def.size - 30, "앗 뜨거!", "#ffb347", 36);
      hurtTarget(b, 150, null, { big: true, color: "#ff9a3c" });
    }
  }

  // ---------- 미션 진행 ----------
  function winMission() {
    if (game.over) return;
    game.won = true; endMission();
  }
  function starsFor() {
    var m = game.mission.id;
    if (game.nest) return game.nest.hp > 0 ? 1 : 0;
    if (m === "rescue") return game.freed;
    if (m === "treasure") return game.collected >= 50 ? 3 : game.collected >= 35 ? 2 : game.collected >= 20 ? 1 : 0;
    if (!game.won) return 0;
    return game.time >= 25 ? 3 : game.time >= 10 ? 2 : 1;
  }
  function endMission() {
    cancelQuiz();
    game.quizStars = [];
    game.over = true; game.endT = 0;
    game.stars = starsFor();
    stopHeat(); showChain();
    if (game.nest) endNest();
    if ((game.boss || game.nest) && bgm) bgm.setTrack("avengers");
    if (game.stars > 0) {   // 이긴 장면은 updateEnding 이 이어서 보여 준다
      var at = game.boss || game.player;
      game.hazards.push({ kind: "ring", owner: "fx", x: at.x, y: at.y, r: 20, maxR: 420, t: 0, dur: 0.55, dmg: 0, hit: [], color: "#ffd84a", wide: true });
      Sfx.big();
    } else { game.banner = { text: game.nest ? "알을 빼앗겼다!" : "시간 끝!", t: 0 }; Sfx.lose(); }
  }
  // 끝난 뒤: 판정(피해·시간·생성)은 꺼 두고 그림 시간만 흐른다. 이겼으면 2.4초짜리 승리 장면, 아니면 "시간 끝!".
  function updateEnding(dt) {
    var was = game.endT, now = game.endT = was + dt, win = game.stars > 0, p = game.player, b = game.boss;
    function at(sec) { return was < sec && now >= sec; }
    if (game.banner) game.banner.t += dt;
    game.hazards.forEach(function (z) {
      z.t += dt;
      if (z.kind === "ring") z.r = z.maxR * Math.min(1, z.t / z.dur);
      if (z.kind === "drop" && z.t >= z.dur) z.done = true;
    });
    game.hazards = game.hazards.filter(function (z) { return z.kind === "ring" ? z.t < z.dur + 0.15 : !win && z.t < z.dur + 0.3; });
    if (win && now < 0.12) return;                       // 마지막 한 방의 멈칫
    if (!game.ended) { game.ended = true; setupEnding(win); }
    game.enemies.forEach(function (e) { if (e.st === "dead") e.dead -= dt; });
    game.enemies = game.enemies.filter(function (e) { return e.st !== "dead" || e.dead > 0; });
    game.cages.forEach(function (c) { c.t -= dt; });
    for (var i = game.sparks.length - 1; i >= 0; i--) {
      var s = game.sparks[i];
      if (win) {                                         // 남은 반짝이는 주인공에게 빨려 든다(모은 수는 그대로)
        var k = Math.min(1, dt * (4 + now * 8));
        s.x += (p.x - s.x) * k; s.y += (p.y - s.y) * k; s.z += (HERO_H * 0.45 - s.z) * k;
        if (Math.abs(s.x - p.x) < 30) { game.sparks.splice(i, 1); burst(s.x, s.y - s.z, "#fff3b0", 3, 200); Sfx.coin(); }
      } else if (s.z > 0) { s.vz -= 1100 * dt; s.z = Math.max(0, s.z + s.vz * dt); }
    }
    if (win) {
      if (b) {
        if (at(0.2) || at(0.45) || at(0.7)) burst(b.x + rand(-60, 60) + koPose(b).dx, b.y - b.def.size * rand(0.25, 0.6), "#ffd84a", 14, 420);
        if (at(0.5)) { Sfx.thud(); shake(8); }
        if (at(0.74)) Sfx.boom();
      }
      game.heroes.forEach(function (h) { cheerHero(h, now); });
      if (at(0.7)) Sfx.cheer();
      if (at(0.8)) { game.banner = { text: game.nest ? "둥지를 지켰다!" : "미션 성공!", t: 0 }; Sfx.win(); confetti(); }
    }
    if (now > (win ? 2.45 : 2.2) && !game.resultShown) { game.resultShown = true; showResult(); }
  }
  // 멈칫이 풀리는 순간 한 번: 번쩍임·공격 자세를 풀고, 이겼으면 누가 어디로 갈지 정한다.
  function setupEnding(win) {
    var p = game.player, b = game.boss;
    game.shots = [];
    game.heroes.forEach(function (h) {
      h.flash = 0; h.invul = 0; h.x0 = h.x1 = h.x; h.y0 = h.y1 = h.y;
      if (win || (h.st !== "down" && h.st !== "rest")) h.st = "idle";
    });
    game.enemies.forEach(function (e) {
      e.flash = 0;
      if (win && e.st !== "dead") { e.st = "dead"; e.dead = 0.5; burst(e.x, e.y - e.def.size * 0.4 - e.z, "#ffd84a", 6, 300); }
      else if (!win) e.st = "walk";
    });
    game.cages.forEach(function (c) { c.flash = 0; });
    if (b) b.flash = 0;
    if (!win) { if (b) b.st = "idle"; return; }
    var side = b ? (b.x >= p.x ? 1 : -1) : p.facing;     // 보스·철창이 있는 쪽
    function inside(off) { var x = p.x1 + off; return x > 70 && x < W - 70 ? x : clamp(p.x1 - off, 70, W - 70); }
    if (b) { b.koDir = side; if (Math.abs(b.x - p.x) < 260) p.x1 = clamp(p.x - side * 90, 60, W - 60); }   // 보스와 겹치지 않게 비켜 선다
    p.facing = side;
    var q = game.buddy, gap = Math.abs(q.x - p.x1);
    if (gap < 110 || gap > 220 || (b && (q.x - p.x1) * side > 0)) { q.x1 = inside(-side * 140); q.y1 = clamp(p.y - 24, GROUND_TOP, GROUND_BOTTOM); }
    if (game.mission.id === "rescue") game.cages.filter(function (c) { return c.freed; }).reverse().forEach(function (c, i) {
      game.pals.push({ kind: "pal", icon: c.animal, x0: c.x, y0: c.y, x1: inside(side * [130, -265, 235][i]), y1: clamp(p.y + 16, GROUND_TOP, GROUND_BOTTOM + 6), y: c.y, i: i });
    });
  }
  function cheerHero(h, now) {
    var k = ease((now - 0.12) / 0.55), late = h.isPlayer ? 0 : 0.1, t = now - 0.7 - late;
    h.x = h.x0 + (h.x1 - h.x0) * k; h.y = h.y0 + (h.y1 - h.y0) * k;
    if (t < 0) {
      if (!h.isPlayer && Math.abs(h.x1 - h.x0) > 20) { h.st = "run"; h.facing = h.x1 > h.x0 ? 1 : -1; }
      h.z = h.isPlayer && h.x1 !== h.x0 ? Math.sin(k * Math.PI) * 26 : 0;
      return;
    }
    h.st = "cheer"; h.facing = game.player.facing;
    h.z = t < 0.9 ? Math.abs(Math.sin(t / 0.45 * Math.PI)) * 62 : Math.abs(Math.sin(t * 5)) * 8;   // 크게 두 번, 그 뒤엔 살짝
  }
  // 쓰러지는 보스의 모양: 밀려나며 기우뚱 → 통통 두 번 → 납작해지며 옅어짐(0.12~0.9초)
  function koPose(b) {
    var k = clamp((game.endT - 0.12) / 0.78, 0, 1), d = b.koDir || 0, q = clamp((k - 0.64) / 0.36, 0, 1);
    var hop = k < 0.49 ? Math.sin(k / 0.49 * Math.PI) * 64 : k < 0.8 ? Math.sin((k - 0.49) / 0.31 * Math.PI) * 24 : 0;
    return { dx: d * 72 * (1 - (1 - k) * (1 - k)), up: hop - b.z * ease(k / 0.45), tilt: d * 0.42 * ease(k / 0.35), sx: 1 + 0.28 * q, sy: 1 - 0.6 * q, a: 1 - q };
  }
  function confetti() {
    if (calm()) return;
    var w = view.portrait ? view.visW : W, x0 = view.portrait ? view.camX : 0, colors = ["#ff5e7a", "#ffd84a", "#5ee07a", "#58b8ff", "#ff7ec8"];
    for (var i = 0; i < (view.phone ? 28 : 40); i++) {
      var life = rand(1.3, 2);
      game.parts.push({ x: x0 + rand(0, w), y: rand(-160, 160), vx: rand(-60, 60), vy: rand(60, 200), life: life, max: life, color: colors[i % 5], size: rand(14, 24), kind: "paper", spin: rand(4, 10) });
    }
  }
  // 마지막 10초: 똑딱 소리(5초부터 두 배 빠르게), 가장자리 주황빛 숨쉬기, 큰 글씨 한 번. 게임 시간으로 세니 멈춤·문제·앱 전환 때는 저절로 멎는다.
  function finalSeconds() {
    var left = game.time, beat = left > 5 ? Math.ceil(left) : Math.ceil(left * 2) / 2;
    if (left > 10 || left <= 0 || beat === game.beat) return;
    if (game.beat === 99) {
      var b = game.boss, one = game.mission.id === "rescue" && game.freed === 2;
      game.title = { text: b && b.hp <= b.maxHp * 0.25 ? "거의 다 이겼다!" : one ? "하나 남았다!" : "조금만 더!", t: 0, life: 1.4 };
    }
    game.beat = beat;
    Sfx.tick(left <= 5);
    if (beat === Math.ceil(beat)) replay($("heat"), "beat");
  }
  function stopHeat() { $("heat").classList.remove("beat"); }
  function updateMission(dt) {
    if (!game.over) {
      if (!entering()) game.time -= dt;   // 보스가 등장하는 동안 시계는 기다린다
      if (game.time <= 0) { game.time = 0; endMission(); }
      else finalSeconds();
    }
    var m = game.mission.id;
    if (m !== "boss") {
      var alive = game.enemies.filter(function (e) { return e.st !== "dead"; }).length;
      game.spawnT -= dt;
      if (game.nest) updateNest(dt);
      var cap = game.maxEnemies + (game.time < 45 ? 1 : 0);
      if (!game.over && alive < cap && game.spawnT <= 0) {
        spawnEnemy(pick(game.world.enemies));
        game.spawnT = game.nest ? rand(0.7, 1.3) : rand(1.2, 2.4);
      }
    }
    if (lavaWorld() && !game.over && !entering()) {
      game.ventT -= dt;
      if (game.ventT <= 0) {
        var near = Math.random() < 0.5 ? pick(heroesAlive()) : null;
        spawnVent(near ? near.x + rand(-120, 120) : rand(120, W - 120), near ? near.y + rand(-30, 30) : rand(GROUND_TOP + 10, GROUND_BOTTOM - 10));
        game.ventT = m === "boss" ? rand(5.5, 7.5) : rand(3.2, 4.6);
        if (!game.ventTold) { game.ventTold = true; game.callout = { text: "부글부글! 끓는 바닥을 피해요 🌋", t: 0 }; }
      }
    }
    if (m === "treasure" && !game.over) {
      game.sparkT -= dt;
      if (game.sparkT <= 0) { dropSpark(rand(80, W - 80), rand(GROUND_TOP + 10, GROUND_BOTTOM - 10)); game.sparkT = rand(0.9, 1.3); }
    }
  }

  function update(dt) {
    game.clock += dt;
    game.shake = Math.max(0, game.shake - dt * 40);
    if (game.flash) { game.flash.t -= dt; if (game.flash.t <= 0) game.flash = null; }
    if (game.callout) { game.callout.t += dt; if (game.callout.t > 2.2) game.callout = null; }
    if (game.quizReward) { game.quizReward.t += dt; if (game.quizReward.t > 1.5) game.quizReward = null; }
    if (game.title) { game.title.t += dt; if (game.title.t > game.title.life) game.title = null; }
    if (game.chain && game.clock - game.chainAt > 1.5) { game.chain = 0; showChain(); }
    updateParts(dt);
    if (input.attack) game.bufAttack = 0.2;              // 누름 예약: 멈칫 중에는 줄지 않는다
    if (input.special && game.player.meter >= 100) game.bufSpecial = 0.2;
    input.attack = false; input.special = false;
    if (game.dragon) updateDragon(game.dragon, dt);
    if (game.over) { updateEnding(dt); return; }
    if (game.hitstop > 0) { game.hitstop -= dt; return; }
    game.heroes.forEach(function (h) { if (!game.paused) updateHero(h, dt); });
    if (game.paused) return;   // ? 별을 먹어 문제가 떴다: 이 프레임의 나머지도 멈춘다
    if (game.boss && !game.nest && game.quizMade === 0 && !entering()) spawnQuizStar(640, (GROUND_TOP + GROUND_BOTTOM) / 2 + 20);
    game.enemies.forEach(function (e) { updateEnemy(e, dt); });
    game.enemies = game.enemies.filter(function (e) { return e.st !== "dead" || e.dead > 0; });
    if (game.boss) updateBoss(game.boss, dt);
    game.cages.forEach(function (c) { c.flash -= dt; c.t -= dt; });
    updateShots(dt);
    updateHazards(dt);
    game.sparks.forEach(function (s) {
      s.t += dt;
      if (s.z > 0 || s.vz) { s.vz -= 1100 * dt; s.z += s.vz * dt; if (s.z <= 0) { s.z = 0; s.vz = s.vz < -200 ? -s.vz * 0.35 : 0; } }
    });
    game.quizStars.forEach(function (q) {
      q.t += dt;
      if (q.z > 0 || q.vz) { q.vz -= 1100 * dt; q.z += q.vz * dt; if (q.z <= 0) { q.z = 0; q.vz = q.vz < -200 ? -q.vz * 0.35 : 0; } }
    });
    game.quizStars = game.quizStars.filter(function (q) { return q.t < QUIZ_LIFE; });
    updateMission(dt);
  }
  function updateShots(dt) {
    game.shots.forEach(function (s) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      s.y = clamp(s.y, GROUND_TOP, GROUND_BOTTOM);
      if (s.owner === "enemy") {
        if (game.nest && s.life > 0 && Math.abs(s.x - game.nest.x) < 80 && Math.abs(s.y - game.nest.y) < 60) { s.life = 0; hitNest(s.dmg, s.x); burst(s.x, s.y - s.z, "#bfefff", 6, 200); }
        heroesAlive().forEach(function (h) {
          if (s.life > 0 && Math.abs(h.x - s.x) < 50 && Math.abs(h.y - s.y) < 45) { s.life = 0; hurtHero(h, s.dmg, s); burst(s.x, s.y - s.z, "#bfefff", 10, 200); }
        });
      } else {
        targetsFor().forEach(function (t) {
          if (s.life > 0 && t.kind !== "shot" && Math.abs(t.x - s.x) < bodyWidth(t) + 30 && Math.abs(t.y - s.y) < (t.kind === "boss" ? 110 : 70)) {
            s.life = 0; hurtTarget(t, s.dmg, s.from, { big: s.big, kb: s.type === "ball" ? 320 : 120, slow: s.slow, color: s.type === "ball" ? "#ff9a3c" : "#ffffff", step: s.step });
            if (s.from.isPlayer) addChain();
          }
        });
      }
      if (s.x < -80 || s.x > W + 80) s.life = 0;
    });
    game.shots = game.shots.filter(function (s) { return s.life > 0; });
  }
  function updateHazards(dt) {
    game.hazards.forEach(function (z) {
      z.t += dt;
      if (z.kind === "ring") {
        z.r = z.maxR * Math.min(1, z.t / z.dur);
        var victims = z.owner === "boss" ? heroesAlive() : targetsFor().filter(function (t) { return t.kind === "enemy"; });
        if (z.dmg) victims.forEach(function (v) {
          if (z.hit.indexOf(v) >= 0) return;
          var d = Math.hypot(v.x - z.x, (v.y - z.y) * 2);
          if (d < z.r + 10 && d > z.r - 70) {
            z.hit.push(v);
            if (z.owner === "boss") hurtHero(v, z.dmg, z); else hurtTarget(v, z.dmg, game.player, { kb: 300 });
          }
        });
      } else if (z.kind === "vent") {
        updateVent(z);
      } else if (z.kind === "drop" && z.t >= z.dur && !z.done) {
        z.done = true; shake(6); burst(z.x, z.y - 10, z.color, 12, 260);
        heroesAlive().forEach(function (h) { if (Math.hypot(h.x - z.x, (h.y - z.y) * 1.8) < z.r + 20) hurtHero(h, z.dmg, z); });
      }
    });
    game.hazards = game.hazards.filter(function (z) { return z.kind === "ring" ? z.t < z.dur + 0.15 : z.t < z.dur + 0.3; });
  }
  function updateParts(dt) {
    game.parts.forEach(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind === "paper") p.vx += Math.sin(p.life * p.spin) * 260 * dt; else if (p.kind !== "text") p.vy += 700 * dt; else p.vy *= Math.pow(0.1, dt); });
    game.parts = game.parts.filter(function (p) { return p.life > 0; });
  }

  // ---------- 그리기 ----------
  // 영웅 한 명: 망토(뒤) → 그림 → 망토 깃·가슴 마크 → 얼굴과 주먹을 한 번 더(깃이 턱·손을 안 덮게) → 가면 → 무기. 그림은 오른쪽을 본다.
  function drawHero(g, kid, pose, x, y, h, facing, outfit, t, opt) {
    opt = opt || {};
    var def = D.HEROES[kid], pd = def.poses[pose] || def.poses.idle;
    var weapon = outfit && outfit.weapon ? itemById(outfit.weapon) : null;
    if (pose === "attack" && weapon && def.poses.armed) { if (weapon.kind === def.own) weapon = null; else if (ready(image(def.poses.armed.src))) pd = def.poses.armed; }   // 그림 속에 이미 든 무기와 겹치지 않게
    var im = image(pd.src);
    var ok = ready(im);
    var w = ok ? h * im.naturalWidth / im.naturalHeight : h * 0.5;
    function at(a) { return [-w / 2 + a[0] * w, -h + a[1] * h]; }
    g.save();
    g.translate(x, y);
    g.scale(facing, 1);
    if (opt.mv) { g.translate(opt.mv.dx, 0); g.rotate(opt.mv.rot); g.scale(2 - opt.mv.sy, opt.mv.sy); }   // 발 기준 기울임·눌림(그리기만)
    if (opt.alpha !== undefined) g.globalAlpha = opt.alpha;
    var cape = outfit && outfit.cape ? itemById(outfit.cape) : null;
    if (cape) drawCape(g, cape, at(pd.neck), h, t, pose);
    if (opt.aura) {
      var grd = g.createRadialGradient(0, -h * 0.5, 10, 0, -h * 0.5, h * 0.75);
      grd.addColorStop(0, opt.aura + "cc"); grd.addColorStop(1, opt.aura + "00");
      g.fillStyle = grd; g.beginPath(); g.arc(0, -h * 0.5, h * 0.75, 0, Math.PI * 2); g.fill();
    }
    if (ok) {
      // 달리기는 그림 네 박자(내딛기 → 모으기 → 반대 발 → 모으기). 윗몸은 같은 그림이라 얼굴이 그대로다.
      var step = opt.frame ? image("art/" + kid + (opt.frame === 2 ? "-run2" : "-run3") + ".webp?v=1") : null;
      if (ready(step)) im = step;
      var iw = h * im.naturalWidth / im.naturalHeight;
      g.drawImage(im, -iw / 2, -h, iw, h);
      if (opt.flash > 0) { g.globalAlpha = Math.min(1, opt.flash * 8) * (opt.alpha === undefined ? 1 : opt.alpha); g.drawImage(whiteOf(im), -iw / 2, -h, iw, h); g.globalAlpha = opt.alpha === undefined ? 1 : opt.alpha; }
    } else {
      g.fillStyle = def.color; g.beginPath(); g.ellipse(0, -h * 0.5, w * 0.35, h * 0.48, 0, 0, Math.PI * 2); g.fill();
    }
    function again(x, y, rx, ry, turn) { if (!ok) return; g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, turn || 0, 0, Math.PI * 2); g.clip(); g.drawImage(im, -iw / 2, -h, iw, h); g.restore(); }
    g.imageSmoothingQuality = "high";
    var eye = at(pd.eyes), far = at(pd.eyes.slice(2)), unit = Math.hypot(far[0] - eye[0], far[1] - eye[1]), tilt = Math.atan2(far[1] - eye[1], far[0] - eye[0]);
    var hand = at(pd.hand), arm = (pd.hand[2] || 0) * Math.PI / 180;
    var collar = cape && wearArt("collar", CAPE_TOP[cape.color] || cape.color);
    if (collar) {
      var n = at(pd.neck), cs = h * 0.29 / collar.width;
      g.save(); g.translate(n[0], n[1]); g.rotate(pd.neck[2] * Math.PI / 180); g.scale(cs, cs * 0.92); g.drawImage(collar, -113, -35); g.restore();
      again(n[0] + h * 0.004, n[1] - h * 0.014, h * 0.05, h * 0.03);   // 목은 깃 뒤쪽보다 앞
    }
    var emblem = outfit && outfit.emblem ? itemById(outfit.emblem) : null;
    if (emblem) {
      var c = at(pd.chest), r = h * (collar ? 0.042 : 0.046);
      if (collar) c[1] += h * 0.045;
      g.save(); g.translate(c[0], c[1]); g.scale(facing, 1);
      var badge = gearCell(g, "emblem", gearIndex(emblem), -r * 1.35, -r * 1.35, r * 2.7, r * 2.7);
      g.restore();
      if (!badge) {
      g.fillStyle = "#fffdf4"; g.strokeStyle = def.color; g.lineWidth = r * 0.28;
      g.beginPath(); g.arc(c[0], c[1], r, 0, Math.PI * 2); g.fill(); g.stroke();
      g.save(); g.translate(c[0], c[1]); g.scale(facing, 1);
      g.font = Math.round(r * 1.25) + "px PlayNunito, PlayRound, system-ui, 'Apple Color Emoji'"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(emblem.icon, 0, r * 0.08); g.restore();
      }
    }
    if (collar) again(eye[0] + Math.sin(tilt) * unit * 0.45, eye[1] - Math.cos(tilt) * unit * 0.45, unit * 1.72, unit * 1.66, tilt);
    if (pd.fist && (collar || emblem)) { var f = at(pd.fist); again(f[0], f[1], h * 0.037, h * 0.042, 0.5); }
    var mask = outfit && outfit.mask ? itemById(outfit.mask) : null;
    if (mask) { g.save(); g.translate(eye[0], eye[1]); g.rotate(tilt); drawMask(g, mask, unit); g.restore(); }
    if (weapon && !weaponArt(g, weapon, hand, arm, h, pose, w, function () { again(hand[0], hand[1], h * 0.052, h * 0.052); })) drawWeapon(g, weapon, hand, h, pose, t);
    g.restore();
  }
  // 무기 그림. 자루가 있는 것은 [시트 칸, 크기(키 비율), 쥐는 곳 x·y(칸 비율)] — 주먹을 자루 위에 다시 그려 쥔 것처럼 보인다.
  // 방패·발사기는 팔뚝에 차고, 불꽃 축구공은 발 앞에서 굴린다(공격 때는 찬 공이 손 앞으로).
  var HOLD = { hammer: [1, 0.35, 0.5, 0.8], blade: [2, 0.42, 0.5, 0.84], net: [4, 0.42, 0.5, 0.84] };
  function weaponArt(g, weapon, p, arm, h, pose, w, fist) {
    var o = HOLD[weapon.kind], ok, a, s, act = pose === "attack";
    g.save();
    if (o) {
      s = h * o[1]; g.translate(p[0], p[1]); g.rotate(act ? Math.max(1, arm + 1.9) : pose === "hurt" ? 0.5 : 0.3);
      ok = gearCell(g, "weapon", o[0], -s * o[2], -s * o[3], s, s);
    } else if (weapon.kind === "web") {
      if ((ok = a = wearArt("web"))) { s = h * 0.155 / a.width; g.translate(p[0], p[1]); g.rotate(arm); g.scale(s, s); g.drawImage(a, -a.width - h * 0.012 / s, -61); }
    } else if (weapon.kind === "shield") {
      if ((ok = a = wearArt("shield"))) { s = h * 0.27 / a.height; g.translate(p[0] - Math.cos(arm) * h * 0.035 + h * 0.03, p[1] - Math.sin(arm) * h * 0.05); g.rotate(act ? 0.05 : 0); g.scale(s, s); g.drawImage(a, -a.width / 2, -a.height / 2); }
    } else { s = h * 0.24; if (act) g.translate(p[0], p[1]); else g.translate(w / 2 + h * 0.03, -h * 0.09); ok = gearCell(g, "weapon", 5, -s * 0.6, -s * 0.5, s, s); }
    g.restore();
    if (ok && fist && (o || weapon.kind === "web")) fist();
    return !!ok;
  }
  // 망토 그림: 어깨(칸 위쪽 매듭)를 축으로 흔들린다. 달리기·공격은 날리는 칸, 무지개·용암은 늘어진 칸을 눕힌다.
  var CAPE_TOP = { rainbow: "#f0323c", lava: "#c22a22" };   // 깃 색 = 그 망토의 어깨 쪽 색
  var CAPE_AT = [[0.82, 0.06], [0.93, 0.04], [0.81, 0.06], [0.81, 0.06]];
  function drawCape(g, cape, p, h, t, pose) {
    var fly = pose === "run" || pose === "attack", art = capeArt(cape, fly);
    if (art) {
      var own = cape.color === "rainbow" ? 2 : cape.color === "lava" ? 3 : 0, a = CAPE_AT[own || (fly ? 1 : 0)];
      var ch = h * (pose === "hurt" ? 0.5 : fly && !own ? 0.6 : 0.62), cw = ch * art.width / art.height;
      g.save(); g.translate(p[0] + h * 0.02, p[1] + h * 0.005);
      g.rotate((own && fly ? 0.5 : pose === "hurt" ? 0.2 : fly ? 0.06 : 0.07) + Math.sin(t * (fly ? 9 : 2.4)) * (fly ? 0.07 : 0.03));
      g.transform(1, 0, Math.sin(t * (fly ? 9 : 2.4) - 1) * 0.05, 1, 0, 0);
      g.drawImage(art, -cw * a[0], -ch * a[1], cw, ch);
      g.restore();
      return;
    }
    var sway = Math.sin(t * 5) * h * 0.03 + (pose === "run" ? h * 0.08 : 0) + (pose === "attack" ? h * 0.05 : 0);
    var len = h * (pose === "hurt" ? 0.45 : 0.56);
    var x0 = p[0] - h * 0.06, y0 = p[1];
    g.beginPath();
    g.moveTo(x0 + h * 0.07, y0 - h * 0.01);
    g.quadraticCurveTo(x0 - h * 0.05, y0 + len * 0.5, x0 - h * 0.14 - sway, y0 + len);
    g.quadraticCurveTo(x0 - h * 0.02 - sway * 0.5, y0 + len + h * 0.04, x0 + h * 0.12 - sway * 0.3, y0 + len * 0.96);
    g.quadraticCurveTo(x0 + h * 0.09, y0 + len * 0.45, x0 + h * 0.07, y0 - h * 0.01);
    g.closePath();
    if (cape.color === "lava") {
      var lgr = g.createLinearGradient(0, y0, 0, y0 + len);
      lgr.addColorStop(0, "#ffd84a"); lgr.addColorStop(0.45, "#ff7a2f"); lgr.addColorStop(1, "#b8231a");
      g.fillStyle = lgr;
    } else if (cape.color === "rainbow") {
      var grd = g.createLinearGradient(0, y0, 0, y0 + len);
      ["#ff5e7a", "#ffb347", "#ffe45c", "#5ee07a", "#58b8ff", "#9b5cff"].forEach(function (c, i) { grd.addColorStop(i / 5, c); });
      g.fillStyle = grd;
    } else {
      g.fillStyle = cape.color;
    }
    g.fill();
    g.lineWidth = h * 0.012; g.strokeStyle = "rgba(0,0,0,0.35)"; g.stroke();
    if (cape.color === "lava") {
      // 용암 망토: 반짝이는 불씨가 깜빡인다.
      for (var e = 0; e < 5; e++) {
        g.fillStyle = "rgba(255,240,150," + (0.45 + 0.55 * Math.abs(Math.sin(t * 4 + e * 1.7))) + ")";
        g.beginPath(); g.arc(x0 - h * 0.03 - sway * (e / 5) + Math.sin(e * 5) * h * 0.04, y0 + len * (0.25 + e * 0.15), h * 0.011, 0, Math.PI * 2); g.fill();
      }
    }
    if (cape.stars) {
      g.fillStyle = "#fff6b0";
      for (var i = 0; i < 6; i++) { var sx = x0 - h * 0.02 - sway * (i / 6) + Math.sin(i * 7) * h * 0.04, sy = y0 + len * (0.2 + i * 0.13); g.beginPath(); g.arc(sx, sy, h * 0.008, 0, Math.PI * 2); g.fill(); }
    }
  }
  // 얼굴에 쓰는 것: 원점 = 왼쪽(가까운) 눈동자, u = 두 눈 사이. 눈구멍 둘이 두 눈에 딱 맞는다. 머리띠는 [가운데 x, 띠 위 y, 띠 폭].
  var BAND = { cat: [90, 32, 133], bug: [95, 47, 121], dino: [92, 68, 130] };
  function drawMask(g, mask, u) {
    var band = mask.ears ? "cat" : mask.antenna ? "bug" : mask.crest ? "dino" : "", e = mask.goggle ? [94, 56.5, 162, 44.5] : [87, 56, 158, 47.5], a, s;
    if (!mask.antenna && !mask.crest && (a = wearArt(mask.goggle ? "goggle" : "mask", mask.goggle ? "" : MASK_TINT[mask.color] || mask.color))) {
      g.save(); s = u / Math.hypot(e[2] - e[0], e[3] - e[1]); g.rotate(-Math.atan2(e[3] - e[1], e[2] - e[0])); g.scale(s, s); g.drawImage(a, -e[0], -e[1]); g.restore();
    }
    if (band && (a = wearArt(band))) {   // 띠 끝은 귀 위 머리카락 속으로
      g.save(); g.beginPath(); g.rect(-u * 4, -u * 5, u * 8, u * (band === "cat" ? 4.4 : 4.15)); g.clip();
      s = u * 2.95 / BAND[band][2]; g.translate(u * 0.02, -u * 2.0); g.scale(s, s); g.drawImage(a, -BAND[band][0], -BAND[band][1]); g.restore(); }
  }
  var MASK_TINT = { "#1d2440": "#3a4680" };   // 남색은 천에 곱하면 새까매져서 조금 밝게
  function drawWeapon(g, weapon, p, h, pose, t) {
    var x = p[0], y = p[1];
    g.save(); g.translate(x, y);
    if (weapon.kind === "shield") {
      var r = h * 0.12;
      g.fillStyle = "#3f7cff"; g.beginPath(); g.arc(r * 0.3, 0, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ff4d5e"; g.beginPath(); g.arc(r * 0.3, 0, r * 0.72, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(r * 0.3, 0, r * 0.45, 0, Math.PI * 2); g.fill();
      star(g, r * 0.3, 0, r * 0.32, "#ffc93c");
    } else if (weapon.kind === "hammer") {
      var ang = pose === "attack" ? -0.2 : -1.1;
      g.rotate(ang);
      g.fillStyle = "#8a5a2b"; g.fillRect(-h * 0.015, -h * 0.02, h * 0.03, h * 0.3);
      g.fillStyle = "#b9c3d6"; g.fillRect(-h * 0.08, h * 0.24, h * 0.16, h * 0.1);
      g.strokeStyle = "#ffe45c"; g.lineWidth = h * 0.008; g.strokeRect(-h * 0.08, h * 0.24, h * 0.16, h * 0.1);
    } else if (weapon.kind === "blade") {
      var a2 = pose === "attack" ? 0 : -1.2;
      g.rotate(a2);
      g.shadowColor = "#7fe3ff"; g.shadowBlur = h * 0.05;
      g.strokeStyle = "#e9fbff"; g.lineWidth = h * 0.028; g.lineCap = "round";
      g.beginPath(); g.moveTo(0, 0); g.lineTo(h * 0.42, 0); g.stroke();
      g.shadowBlur = 0; g.fillStyle = "#555"; g.fillRect(-h * 0.05, -h * 0.02, h * 0.06, h * 0.04);
    } else if (weapon.kind === "net") {
      var an = pose === "attack" ? -0.3 : -1.2;
      g.rotate(an);
      g.strokeStyle = "#b07a3c"; g.lineWidth = h * 0.014; g.lineCap = "round";
      g.beginPath(); g.moveTo(0, 0); g.lineTo(h * 0.36, 0); g.stroke();
      g.strokeStyle = "#e8f6ff"; g.lineWidth = h * 0.01;
      g.beginPath(); g.ellipse(h * 0.44, 0, h * 0.08, h * 0.06, 0, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "rgba(200,235,255,0.35)"; g.fill();
    } else if (weapon.kind === "ball") {
      g.fillStyle = "#ffffff"; g.strokeStyle = "#2a2140"; g.lineWidth = h * 0.008;
      g.beginPath(); g.arc(h * 0.03, h * 0.05, h * 0.045, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = "#2a2140"; g.beginPath(); g.arc(h * 0.03, h * 0.05, h * 0.015, 0, Math.PI * 2); g.fill();
    } else if (weapon.kind === "web") {
      g.fillStyle = "#e2344a"; g.beginPath(); g.arc(0, 0, h * 0.03, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#ffffff"; g.lineWidth = h * 0.006; g.beginPath(); g.arc(0, 0, h * 0.02, 0, Math.PI * 2); g.stroke();
    }
    g.restore();
  }
  function star(g, x, y, r, color) {
    g.fillStyle = color; g.beginPath();
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill();
  }

  // 화산 돌(티라노의 돌 비)과 화산 보석(반짝이 대신).
  function rock(g, x, y, r, t) {
    g.save(); g.translate(x, y); g.rotate(t * 3);
    g.fillStyle = "rgba(255,140,40,0.45)"; g.beginPath(); g.arc(0, 0, r * 1.35, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#6b4636"; g.strokeStyle = "#ff8a2f"; g.lineWidth = 4;
    g.beginPath();
    for (var i = 0; i < 7; i++) { var a = i / 7 * Math.PI * 2, rr = r * (0.8 + 0.2 * Math.sin(i * 2.3)); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  function gem(g, x, y, r, tw) {
    g.fillStyle = "#ff6b3d"; g.strokeStyle = "#fff1c2"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.8, y - r * 0.2); g.lineTo(x, y + r); g.lineTo(x - r * 0.8, y - r * 0.2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#ffd36b"; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.8, y - r * 0.2); g.lineTo(x, y - r * 0.05); g.lineTo(x - r * 0.8, y - r * 0.2); g.closePath(); g.fill();
    g.fillStyle = "rgba(255,255,255," + (0.5 + 0.5 * tw) + ")"; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.45, r * 0.12, 0, Math.PI * 2); g.fill();
  }

  var tintCache = {};
  function tintOf(im, color) {
    if (!ready(im)) return null;
    var key = im.src + "|" + color;
    if (tintCache[key]) return tintCache[key];
    var c = document.createElement("canvas");
    c.width = im.naturalWidth; c.height = im.naturalHeight;
    var g = c.getContext("2d");
    g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    tintCache[key] = c;
    return c;
  }
  function drawSprite(g, src, x, y, h, facing, flash, alpha, wobble, tint) {
    var im = image(src);
    if (!ready(im)) { g.fillStyle = "#999"; g.beginPath(); g.arc(x, y - h / 2, h / 3, 0, Math.PI * 2); g.fill(); return; }
    var w = h * im.naturalWidth / im.naturalHeight;
    g.save(); g.translate(x, y);
    // 그림은 왼쪽을 본다. 오른쪽으로 갈 때 뒤집는다.
    g.scale(facing > 0 ? -1 : 1, 1);
    if (wobble) g.rotate(wobble);
    if (alpha !== undefined) g.globalAlpha = alpha;
    g.drawImage(im, -w / 2, -h, w, h);
    if (tint) { g.globalAlpha = Math.max(0, tint.a) * (alpha === undefined ? 1 : alpha); g.drawImage(tintOf(im, tint.color), -w / 2, -h, w, h); }
    if (flash > 0) { g.globalAlpha = Math.min(1, flash * 8); g.drawImage(whiteOf(im), -w / 2, -h, w, h); }
    g.restore();
  }
  function shadow(g, x, y, w) {
    g.fillStyle = "rgba(0,0,0,0.28)"; g.beginPath(); g.ellipse(x, y, w, w * 0.22, 0, 0, Math.PI * 2); g.fill();
  }

  function drawBackground(g, src) {
    var im = image(src);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (view.portrait && game && ready(im)) { drawPortraitBackground(g, im); return; }
    if (ready(im)) {
      var s = Math.max(canvas.width / im.naturalWidth, canvas.height / im.naturalHeight);
      var dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      // 발 딛는 땅이 화면 아래에 오도록 그림 아래쪽을 맞춘다.
      g.drawImage(im, (canvas.width - dw) / 2, canvas.height - dh, dw, dh);
    } else {
      g.fillStyle = "#241c5c"; g.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  // 폰 세로: 배경을 싸움터 좌표에 그대로 맞춰 그린다(그림 속 땅 = 싸움터 땅, 카메라와 함께 움직임).
  // 싸움터 위로 남는 하늘에는 그림 위쪽을 뒤집어 잇고, 땅 아래 조작 띠에는 바닥을 뒤집어 어둡게 깐다.
  function drawPortraitBackground(g, im) {
    var d = view.dpr, s = view.scale, bx = view.ox, bw = W * s, top = view.oy, groundY = view.oy + H * s;
    g.fillStyle = "#120e2c"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(im, d * bx, d * top, d * bw, d * H * s);
    if (top > 0) {
      var th = im.naturalHeight * Math.min(0.5, top / (H * s));
      g.save(); g.translate(0, d * top); g.scale(1, -1);
      g.drawImage(im, 0, 0, im.naturalWidth, th, d * bx, 0, d * bw, d * top);
      g.restore();
    }
    // 조작 띠: 그림 아래쪽 20%를 뒤집어 깔고 어둡게
    var band = view.ch - groundY;
    if (band > 0) {
      var sh = im.naturalHeight * 0.2;
      g.save(); g.translate(0, d * groundY); g.scale(1, -1);
      g.drawImage(im, 0, im.naturalHeight - sh, im.naturalWidth, sh, d * bx, -d * band, d * bw, d * band);
      g.restore();
      var gr = g.createLinearGradient(0, d * groundY, 0, canvas.height);
      gr.addColorStop(0, "rgba(14,10,36,0.45)"); gr.addColorStop(1, "rgba(14,10,36,0.88)");
      g.fillStyle = gr; g.fillRect(0, d * groundY, canvas.width, d * band);
    }
  }
  // 폰 세로 카메라: 주인공을 화면 가운데쯤에 두고 부드럽게 따라간다.
  function updateCamera() {
    if (!view.portrait || !game) return;
    var focus = game.player.x;
    if (game.ended && game.stars > 0 && game.boss) focus += game.player.facing * (game.endT < 0.9 ? 120 : -50);   // 쓰러지는 보스까지 보이게, 그 뒤엔 만세하는 둘을 가운데로
    var target = clamp(focus - view.visW / 2, 0, W - view.visW), crow = game.nest && game.boss;
    if (crow && (crow.st === "tele" || crow.st === "charge")) {   // 까악이 반대쪽에서 돌진할 때: 주인공은 가장자리에 남기고 빨간 길과 까악 쪽을 보여 준다
      target = crow.side > 0 ? Math.max(target, Math.min(crow.x + 130 - view.visW, focus - 90)) : Math.min(target, Math.max(crow.x - 130, focus + 90 - view.visW));
      target = clamp(target, 0, W - view.visW);
    }
    if (view.camGame !== game) { view.camGame = game; view.camX = target; }
    else view.camX += (target - view.camX) * 0.12;
    if (entering() && game.running && !calm()) {   // 보스 등장: 0.5초에 보스로 미끄러졌다가 0.4초에 돌아온다
      var bt = game.boss.t, w = bt < 1.2 ? ease(bt / 0.5) : 1 - ease((bt - 1.2) / 0.4);
      view.camX = target + (clamp(game.boss.x - view.visW / 2, 0, W - view.visW) - target) * w;
    }
    view.ox = -view.camX * view.scale;
  }

  // 바닥 예고: 가운데가 밝고 가장자리로 갈수록 사라지는 빛 + 바깥에서 조여 드는 고리(k=1 이면 진짜 범위에 딱 맞는다). shadowBlur 없이.
  function groundSign(g, x, y, r, flat, k, rgb, a) {
    g.save(); g.translate(x, y); g.scale(1, flat);
    var gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, "rgba(255,238,150," + a + ")"); gr.addColorStop(0.35, "rgba(" + rgb + "," + a * 0.95 + ")");
    gr.addColorStop(0.8, "rgba(" + rgb + "," + a * 0.66 + ")"); gr.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    if (k < 1) {
      g.strokeStyle = "rgba(255,226,120," + (0.35 + 0.6 * k) + ")"; g.lineWidth = 5 + 3 * k;
      g.beginPath(); g.arc(0, 0, r * (1.6 - 0.6 * k), 0, Math.PI * 2); g.stroke();
    }
    g.restore();
  }
  // 가로 띠 색: 양 끝(폭의 l·r 만큼)만 투명하게 풀린다.
  function endFade(g, x0, x1, rgb, a, l, r) {
    var gr = g.createLinearGradient(x0, 0, x1, 0), c = "rgba(" + rgb + ",";
    gr.addColorStop(0, c + (l ? 0 : a) + ")"); if (l) gr.addColorStop(l, c + a + ")");
    gr.addColorStop(1 - r, c + a + ")"); gr.addColorStop(1, c + "0)");
    return gr;
  }
  // 용암 줄기 한 겹: 가장자리가 출렁이는 기둥(위가 좁고 둥글다)
  function lavaShape(g, x, y, h, top, base, t) {
    var n = 8, i;
    function side(d, i) { var q = i / n; return x + d * (top + (base - top) * Math.pow(1 - q, 1.8) + Math.sin(t * 12 - i * 1.25 + d) * top * 0.26 * q); }
    function up(i) { return y - h * i / n; }
    g.beginPath(); g.moveTo(side(-1, 0), y);
    for (i = 1; i < n; i++) g.quadraticCurveTo(side(-1, i), up(i), (side(-1, i) + side(-1, i + 1)) / 2, up(i + 0.5));
    g.bezierCurveTo(side(-1, n), up(n) - top * 1.3, side(1, n), up(n) - top * 1.3, (side(1, n) + side(1, n - 1)) / 2, up(n - 0.5));
    for (i = n - 1; i > 0; i--) g.quadraticCurveTo(side(1, i), up(i), (side(1, i) + side(1, i - 1)) / 2, up(i - 0.5));
    g.lineTo(side(1, 0), y); g.closePath(); g.fill();
  }

  function render() {
    var g = ctx;
    updateCamera();
    drawBackground(g, game ? game.world.bg : D.WORLDS[0].bg);
    if (!game) return;
    var sx = game.shake ? rand(-game.shake, game.shake) : 0, sy = game.shake ? rand(-game.shake, game.shake) : 0;
    g.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, view.dpr * (view.ox + sx * view.scale), view.dpr * (view.oy + sy * view.scale));
    var t = game.clock;
    // 땅 위 경고 표시
    game.hazards.forEach(function (z) { if (z.kind === "ring" && z.owner !== "boss") drawBloomRing(g, z); });   // 우리 쪽 고리는 빨간 예고보다 아래
    game.hazards.forEach(function (z) {
      if (z.kind === "drop") {
        var k = clamp(z.t / z.dur, 0, 1);
        if (z.t < 0) return;
        groundSign(g, z.x, z.y, z.r, 0.3, k, "255,70,60", 0.45 + 0.4 * k);
        if (!z.done) { var fy = z.y - 600 * (1 - k); if (z.style === "rock") rock(g, z.x, fy - 30, 30, t); else star(g, z.x, fy - 30, 30, z.color); }
      } else if (z.kind === "vent") {
        var wk = clamp(z.t / z.warn, 0, 1), on = z.t >= z.warn;
        groundSign(g, z.x, z.y, z.r, 0.32, on ? 1 : wk, "255,96,30", on ? 1 : 0.68 + 0.32 * wk * (0.65 + 0.35 * Math.sin(t * 18)));
        if (!on) {
          g.fillStyle = "#ffd36b";
          for (var bi = 0; bi < 5; bi++) {
            var by = ((t * 50 + bi * 9) % 22);
            g.beginPath(); g.arc(z.x + Math.cos(bi * 1.9) * z.r * 0.6, z.y + Math.sin(bi * 2.7) * z.r * 0.14 - by, 3 + bi % 3 * 2 + 3 * wk, 0, Math.PI * 2); g.fill();
          }
        }
      }
    });
    if (game.nest && game.boss) drawCrowLane(g, game.boss, t);
    if (game.boss && game.boss.st === "tele") {
      var b = game.boss;
      g.strokeStyle = "rgba(255,80,80," + (0.5 + 0.5 * Math.sin(t * 20)) + ")"; g.lineWidth = 6;
      if (b.move === "stomp") { g.beginPath(); g.ellipse(b.x, b.y, 330, 70, 0, 0, Math.PI * 2); g.stroke(); }
      if (b.move === "charge") { g.strokeStyle = endFade(g, b.x, b.tx < b.x ? 60 : W - 60, "255,80,80", 0.5 + 0.5 * Math.sin(t * 20), 0, 0.2); g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.tx < b.x ? 60 : W - 60, b.y); g.stroke(); }
      if (b.move === "dive") groundSign(g, b.tx, b.ty, 110, 0.31, 1, "255,70,60", 0.7);
      if (b.move === "tail") {
        // 꼬리 띠: 이 높이에 서 있으면 맞는다. 위나 아래로 비키면 된다.
        g.fillStyle = endFade(g, b.x - TAIL_W, b.x + TAIL_W, "255,60,60", 0.34 + 0.12 * Math.sin(t * 20), 0.08, 0.08);
        g.strokeStyle = endFade(g, b.x - TAIL_W, b.x + TAIL_W, "255,90,80", 0.75 + 0.25 * Math.sin(t * 20), 0.08, 0.08);
        roundRect(g, b.x - TAIL_W, b.y - TAIL_H, TAIL_W * 2, TAIL_H * 2, TAIL_H); g.fill(); g.stroke();
      }
    }
    // 그림자와 캐릭터를 앞뒤 순서로
    var list = [];
    game.heroes.forEach(function (h) { list.push(h); });
    game.enemies.forEach(function (e) { list.push(e); });
    if (game.boss) list.push(game.boss);
    game.cages.forEach(function (c) { list.push(c); });
    if (game.nest) list.push(game.nest);
    if (game.dragon) list.push(game.dragon);
    game.sparks.forEach(function (s) { list.push(s); });
    game.quizStars.forEach(function (q) { list.push(q); });
    game.pals.forEach(function (o) { list.push(o); });
    game.shots.forEach(function (s) { list.push(s); });
    game.hazards.forEach(function (z) { if (z.kind === "vent" && z.t >= z.warn && z.t < z.dur) list.push(z); });
    list.sort(function (a, b) { return (a.sortY || a.y) - (b.sortY || b.y); });   // 까악은 커서 맨 뒤에 그린다(주인공을 가리지 않게)
    // 동료가 주인공을 덮으면 주인공을 그 위에 그린다(순서만).
    var me = game.player, front = -1;
    list.forEach(function (o, i) { if (o.kind === "hero" && o !== me && Math.abs(o.x - me.x) * view.scale < 80 && Math.abs(o.y - me.y) * view.scale < 40) front = i; });
    if (front > list.indexOf(me)) { list.splice(front + 1, 0, me); list.splice(list.indexOf(me), 1); }
    shiftBuddy(t); drawDust(g, t);
    list.forEach(function (o) { drawThing(g, o, t); });
    game.heroes.forEach(function (h) { drawName(g, h); });
    drawCageTip(g);
    game.hazards.forEach(function (z) {
      if (z.kind !== "ring" || z.owner !== "boss") return;
      var a = 1 - z.t / (z.dur + 0.15);
      g.strokeStyle = z.color; g.globalAlpha = Math.max(0, a); g.lineWidth = 14;
      g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * 0.32, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
    });
    if (game.boss && game.boss.st === "tele" && game.boss.move === "tail") {
      // 피하는 방향 화살표는 캐릭터 위에 크게 그린다.
      var ab = game.boss, ax = ab.x + ab.facing * TAIL_W * 0.72, bounce = Math.sin(t * 14) * 6;
      g.font = "900 44px PlayNunito, PlayRound, system-ui"; g.textAlign = "center"; g.lineWidth = 7; g.strokeStyle = "#5a0d0d"; g.fillStyle = "#fff0e8";
      // 비킬 자리가 있는 쪽만 화살표를 보여 준다.
      if (ab.y - TAIL_H > GROUND_TOP + 6) { g.strokeText("⬆", ax, ab.y - TAIL_H - 14 - bounce); g.fillText("⬆", ax, ab.y - TAIL_H - 14 - bounce); }
      if (ab.y + TAIL_H < GROUND_BOTTOM - 6) { var dy2 = Math.min(ab.y + TAIL_H + 44, H - 4) + bounce; g.strokeText("⬇", ax, dy2); g.fillText("⬇", ax, dy2); }
    }
    if (game.boss && game.boss.st === "act" && game.boss.move === "tail" && game.boss.t < 0.5) {
      var tb = game.boss, tk = tb.t / 0.4;
      g.strokeStyle = "rgba(255,170,60," + Math.max(0, 1 - tb.t * 2) + ")"; g.lineWidth = 22; g.lineCap = "round";
      g.beginPath(); g.ellipse(tb.x, tb.y - 30, TAIL_W, 58, 0, -0.2, -0.2 + Math.PI * 2 * Math.min(1, tk)); g.stroke();
    }
    if (game.dragon) drawFlames(g, game.dragon);
    drawParts(g);
    if (game.flash) { g.fillStyle = game.flash.color; g.globalAlpha = game.flash.t * 1.4; g.fillRect(-200, -900, W + 400, H + 1200); g.globalAlpha = 1; }
    if (view.portrait) drawEdgeMarks(g, t);
    if (view.phone) g.setTransform(view.dpr * view.hudU, 0, 0, view.dpr * view.hudU, view.dpr * view.safe.l, view.dpr * view.safe.t);
    else g.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, view.dpr * view.ox, view.dpr * Math.min(view.oy, 0));
    drawHud(g, t);
  }
  // 폰 세로: 화면 밖에 있는 철창·보스·? 별을 화면 가장자리 화살표로 알려 준다.
  function drawEdgeMarks(g, t) {
    var marks = [];
    game.cages.forEach(function (c) { if (!c.freed) marks.push({ x: c.x, y: c.y - 70, icon: c.animal }); });
    if (game.nest) marks.push({ x: game.nest.x, y: game.nest.y - 60, icon: "🥚" });
    if (game.boss && game.boss.st !== "dead") marks.push({ x: game.boss.x, y: game.boss.y - 120, icon: "👑" });
    game.quizStars.forEach(function (q) { marks.push({ x: q.x, y: q.y - 40, icon: "❓" }); });
    if (!marks.length) return;
    var s = view.scale, d = view.dpr, top = view.safe.t + 130 * view.hudU, bottom = view.ch - view.ctrlH - 30;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.font = "26px PlayNunito, PlayRound, system-ui"; g.textAlign = "center"; g.textBaseline = "middle";
    marks.forEach(function (m) {
      var sx = view.ox + m.x * s;
      if (sx > 6 && sx < view.cw - 6) return;
      var left = sx <= 6, y = clamp(view.oy + m.y * s, top, bottom), bob = Math.sin(t * 6) * 3;
      var ax = left ? view.safe.l + 8 + bob : view.cw - view.safe.r - 8 - bob, dir = left ? -1 : 1;
      g.globalAlpha = 0.9;
      g.fillStyle = "rgba(20,14,50,0.72)"; g.beginPath(); g.arc(ax - dir * 30, y, 22, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffe45c"; g.beginPath(); g.moveTo(ax, y); g.lineTo(ax - dir * 12, y - 11); g.lineTo(ax - dir * 12, y + 11); g.closePath(); g.fill();
      g.fillStyle = "#fff"; if (!drawCell(g, m.icon, ax - dir * 30, y, 36)) g.fillText(m.icon, ax - dir * 30, y + 1);
      g.globalAlpha = 1;
    });
    g.textBaseline = "alphabetic";
  }
  function nameY(h) { return h.y - h.z - heroHeight(h.kid) * depthScale(h.y) - 14; }
  // 동료 이름표는 주인공 이름표와 화면에서 70px 안으로 겹치면 그리지 않는다(주인공 ▼ 표시는 항상).
  function nameShown(h) { var p = game.player; return h === p || Math.hypot(h.x - p.x, nameY(h) - nameY(p)) * view.scale > 70; }
  // 이름표는 캐릭터를 다 그린 뒤에 얹는다(큰 보스가 주인공 ▼ 표시를 덮지 않게).
  function drawName(g, h) {
    if (!nameShown(h)) return;
    g.font = "800 " + Math.round(20 * depthScale(h.y)) + "px PlayNunito, PlayRound, system-ui"; g.textAlign = "center";
    g.fillStyle = h.isPlayer ? "#ffd84a" : "#ffffff"; g.strokeStyle = "rgba(0,0,0,0.6)"; g.lineWidth = 5;
    var label = h.isPlayer ? "▼ " + D.HEROES[h.kid].name : D.HEROES[h.kid].name + (h.st === "rest" ? " 💤" : ""), ly = nameY(h);
    g.strokeText(label, h.x + (h.shift || 0), ly); g.fillText(label, h.x + (h.shift || 0), ly);
  }
  // 우리 쪽 고리(필살기·승리·문제 보상): 양 가장자리가 풀리는 빛 고리. 0.4초에 퍼지며 사라진다(판정은 z.r 그대로).
  function drawBloomRing(g, z) {
    var k = clamp(z.t / 0.4, 0, 1), R = z.maxR * (1 - (1 - k) * (1 - k)), w = z.wide ? 0.34 : 0.28, a = Math.pow(1 - k, 1.2), gr;
    if (R < 4 || a <= 0) return;
    g.save(); g.globalCompositeOperation = "lighter"; g.translate(z.x, z.y); g.scale(1, 0.3); g.globalAlpha = a;
    gr = g.createRadialGradient(0, 0, R * (1 - w), 0, 0, R);
    gr.addColorStop(0, tone(z.color, 0)); gr.addColorStop(0.55, tone(z.color, 0.5)); gr.addColorStop(0.8, "rgba(255,255,255,0.95)"); gr.addColorStop(0.9, tone(z.color, 0.7)); gr.addColorStop(1, tone(z.color, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.arc(0, 0, R * (1 - w), 0, Math.PI * 2, true); g.fill();
    g.restore();
  }
  function tone(hex, a) { if (hex.length < 7) hex = "#" + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]; return "rgba(" + parseInt(hex.slice(1, 3), 16) + "," + parseInt(hex.slice(3, 5), 16) + "," + parseInt(hex.slice(5, 7), 16) + "," + a + ")"; }
  // 필살기 빛: 영웅 뒤에서 끝이 뾰족한 빛살이 터진다.
  function drawBurstRays(g, o, h, color) {
    var k = (o.t - 0.3) / 0.45;
    if (k <= 0 || k >= 1) return;
    var R = h * (0.7 + 1.5 * ease(k)), i, a, w, gr = g.createRadialGradient(0, 0, 0, 0, 0, R);
    gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.3, tone(color, 0.75)); gr.addColorStop(1, tone(color, 0));
    g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 1 - k * k; g.translate(o.x, o.y - o.z - h * 0.5); g.fillStyle = gr;
    for (i = 0; i < 14; i++) {
      a = i * Math.PI / 7 + (calm() ? 0 : k * 0.25); w = i % 2 ? 0.055 : 0.1;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * R * 0.45, Math.sin(a - w) * R * 0.45); g.lineTo(Math.cos(a) * R * (i % 2 ? 0.7 : 1), Math.sin(a) * R * (i % 2 ? 0.7 : 1)); g.lineTo(Math.cos(a + w) * R * 0.45, Math.sin(a + w) * R * 0.45); g.closePath(); g.fill();
    }
    g.restore();
  }
  // 주인공과 겹친 동료는 그릴 때만 등 쪽으로 74 옮긴다(자리·판정 그대로, 0.15초에 부드럽게).
  function shiftBuddy(t) {
    var p = game.player, b = game.buddy, dt = clamp(t - (b.shiftT || 0), 0, 0.05), near = Math.abs(b.x - p.x) * view.scale < 80 && Math.abs(b.y - p.y) * view.scale < 40;
    b.shiftT = t;
    if (!near) b.side = 0; else if (!b.side) { b.side = Math.abs(b.x - p.x) > 24 ? Math.sign(b.x - p.x) : -p.facing; if (b.x + b.side * 74 < 40 || b.x + b.side * 74 > W - 40) b.side = -b.side; }
    b.shift = (b.shift || 0) + ((b.side || 0) * 74 - (b.shift || 0)) * Math.min(1, dt / 0.05);
  }
  // 발밑 먼지: 걸음마다 하나, 한꺼번에 여섯까지.
  function drawDust(g, t) {
    game.dust = (game.dust || []).filter(function (d) { return t - d.t < 0.42; });
    game.dust.forEach(function (d) {
      var k = (t - d.t) / 0.42, r = (10 + 17 * k) * d.s, x = d.x + d.dir * 26 * k, y = d.y - 7 - 12 * k, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(255,240,214," + 0.75 * (1 - k) + ")"); gr.addColorStop(0.6, "rgba(240,216,182," + 0.42 * (1 - k) + ")"); gr.addColorStop(1, "rgba(230,200,165,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    });
  }
  // 영웅 몸짓(그리기만): 달리기 기울임·눌림, 숨쉬기, 공격 준비→뻗기→돌아오기, 맞으면 뒤로.
  var STEP = Math.PI * 4.5;
  function heroMove(o, t, s) {
    var m = { dx: 0, rot: 0, sy: 1 }, ph = t * STEP + o.bob;
    if (calm()) return m;
    if (o.st === "run") {
      m.rot = 0.03 + Math.sin(ph) * 0.07; m.sy = 0.96 + 0.08 * Math.abs(Math.sin(ph));
      var n = Math.floor(ph / Math.PI);
      if (o.stepN !== n && !game.paused) { o.stepN = n; if (game.dust.length < 6 && o.z < 5) game.dust.push({ x: o.x - o.facing * 20 * s, y: o.y, t: t, s: s, dir: -o.facing }); }
    } else if (o.st === "idle") m.sy = 1.0075 + 0.0075 * Math.sin(t * Math.PI + o.bob);
    else if (o.st === "hurt") m.rot = -0.14 * (1 - clamp(o.t / 0.3, 0, 1));
    else if (o.st === "attack") {
      var d = o.prof ? o.prof.dur : 0.26;
      if (o.t < 0.05) { m.dx = -6 * ease(o.t / 0.05); m.sy = 1 - 0.03 * ease(o.t / 0.05); }
      else if (o.t < 0.13) { var q = ease((o.t - 0.05) / 0.08); m.dx = -6 + 20 * q; m.rot = 0.06 * q; m.sy = 0.97 + 0.03 * q; }
      else { var b = 1 - ease((o.t - 0.13) / Math.max(0.05, d - 0.13)); m.dx = 14 * b; m.rot = 0.06 * b; }
      m.dx *= s;
    }
    return m;
  }
  // "때려서 열어요!": 가장 가까운 철창 하나에만, 영웅 위 층에. 화면 좌우 12px 안으로 조이고 주인공 이름표·얼굴과 만나면 그 위로.
  function drawCageTip(g) {
    var p = game.player, near = null, nd = 1e9, text = "때려서 열어요!";
    game.cages.forEach(function (c) { var d = Math.hypot(c.x - p.x, c.y - p.y); if (!c.freed && d < nd) { nd = d; near = c; } });
    if (!near) return;
    var left = -view.ox / view.scale, right = (view.cw - view.ox) / view.scale, pad = 12 / view.scale;
    if (near.x < left || near.x > right) return;          // 화면 밖 철창은 가장자리 화살표가 알려 준다
    var im = image("art/cage.webp?v=1"), top = ready(im) ? 118 * im.naturalHeight / im.naturalWidth - 164 : 0, y = near.y - 196 - top, ny = nameY(p);
    g.font = "900 22px PlayNunito, PlayRound, system-ui"; g.textAlign = "center"; g.fillStyle = "#fff"; g.lineWidth = 5; g.strokeStyle = "rgba(0,0,0,0.6)";
    var half = g.measureText(text).width / 2 + 3, x = clamp(near.x, left + pad + half, right - pad - half);
    game.heroes.forEach(function (h) {
      var hy = nameY(h);
      if (nameShown(h) && Math.abs(h.x + (h.shift || 0) - x) < half + 45 && y > hy - 26 && y < hy + (h === p ? 95 : 26)) y = Math.min(hy, Math.abs(ny - hy) < 26 ? ny : hy) - 27;
    });
    g.strokeText(text, x, y); g.fillText(text, x, y);
  }
  function drawThing(g, o, t) {
    var s = depthScale(o.y);
    if (o.kind === "hero") {
      var hx = o.x + (o.shift || 0);
      shadow(g, hx, o.y, 58 * s);
      var pose = o.st === "down" || o.st === "rest" || o.st === "hurt" ? "hurt" : o.st === "attack" ? "attack" : o.st === "special" || o.st === "cheer" ? "special" : o.st === "run" ? "run" : "idle";
      var bob = o.st === "idle" ? (calm() ? 0 : Math.sin(t * Math.PI + o.bob) * 1) : o.st === "run" ? Math.abs(Math.sin(t * STEP + o.bob)) * -4 : 0;
      bob -= o.z;                                          // 승리 장면에서 뛰는 높이
      var alpha = o.st === "rest" ? 0.55 : o.invul > 0 && Math.floor(t * 20) % 2 ? 0.55 : 1;
      var fx = wearing(o.kid, "fx");
      if (o.st === "special") drawBurstRays(g, o, heroHeight(o.kid) * s, fx ? fx.color : "#fff0a0");
      drawHero(g, o.kid, pose, hx, o.y + bob, heroHeight(o.kid) * s, o.facing, state.outfit[o.kid], t,
        { mv: heroMove(o, t, s), frame: o.st === "run" ? Math.floor((t * STEP + o.bob) / Math.PI * 2) % 4 : 0, flash: o.flash, alpha: alpha, aura: o.st === "special" ? (fx ? fx.color : "#ffffff") : o.st === "cheer" ? "#ffd84a" : o.meter >= 100 && o.isPlayer ? "#ffd84a" : null });
      if (o.st === "attack") drawSwing(g, o, s);
    } else if (o.kind === "enemy") {
      var hgt = o.def.size * s;
      shadow(g, o.x, o.y, hgt * 0.3);
      var wob = o.st === "windup" ? Math.sin(t * 40) * 0.08 : o.st === "hurt" ? -0.15 * o.facing : 0;
      var a = o.st === "dead" ? Math.max(0, o.dead / 0.5) : 1;
      var hop = o.def.hop && o.st === "walk" ? Math.abs(Math.sin(t * 11 + o.x * 0.01)) * 18 : 0;
      drawSprite(g, o.def.src, o.x, o.y - o.z - hop + (o.st === "dead" ? (1 - a) * 40 : 0), hgt, o.facing, o.flash, a, wob);
      if (o.st === "windup") { g.font = "900 34px PlayNunito, PlayRound, system-ui"; g.textAlign = "center"; g.fillStyle = "#ff5a5a"; g.fillText("!", o.x, o.y - o.z - hgt - 8); }
      if (o.st !== "dead" && o.hp < o.maxHp) bar(g, o.x - 40, o.y - o.z - hgt - 18, 80, 9, o.hp / o.maxHp, "#ff6b5b");
      if (o.slow > 0) { g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 2; for (var i = 0; i < 4; i++) { g.beginPath(); g.moveTo(o.x - 40, o.y - o.z - hgt * (0.2 + i * 0.2)); g.lineTo(o.x + 40, o.y - o.z - hgt * (0.3 + i * 0.15)); g.stroke(); } }
    } else if (o.kind === "boss") {
      var bh = o.def.size * s;
      if (o.st === "dead") {                               // 쓰러지는 장면
        var ko = koPose(o); if (ko.a <= 0) return;
        g.globalAlpha = ko.a; shadow(g, o.x + ko.dx, o.y, bh * 0.36); g.globalAlpha = 1;
        g.save(); g.translate(o.x + ko.dx, o.y - o.z - ko.up); g.scale(ko.sx, ko.sy);
        drawSprite(g, o.def.src, 0, 0, bh, o.facing, o.flash, ko.a, o.facing > 0 ? -ko.tilt : ko.tilt);
        g.restore();
        return;
      }
      var drop = bossDrop(o), land = o.st === "enter" ? clamp((o.t - BOSS_LAND) / 0.25, 0, 1) : 1;
      shadow(g, o.x, o.y, bh * 0.36 * (drop > 0 ? 1 - 0.6 * drop / 760 : 1));
      var bw = o.st === "tele" ? Math.sin(t * 36) * 0.05 : o.st === "dizzy" ? Math.sin(t * 6) * 0.1 : 0;
      if (o.st === "roar") bw = Math.sin(t * 50) * 0.04;
      if (o.st === "act" && o.move === "tail") bw = Math.sin(o.t * 24) * 0.14;
      // 화난 단계일수록 몸이 붉게 달아올라 깜빡인다(배경이 주황이라 빛무리 대신 몸 색을 바꾼다).
      var heat = o.phase > 0 ? { color: o.phase > 1 ? "#ff1e00" : "#ff6a00", a: (o.phase > 1 ? 0.3 : 0.16) + 0.12 * Math.sin(t * (o.phase > 1 ? 9 : 5)) } : null;
      var sq = o.st === "enter" && o.landed ? Math.sin(land * Math.PI) * 0.2 : 0;   // 착지 순간 납작했다 펴짐
      g.save(); g.translate(o.x, o.y - o.z - drop); g.scale(1 + sq * 0.6, 1 - sq);
      drawSprite(g, o.def.src, 0, 0, bh, o.facing, o.flash, 1, bw, heat);
      g.restore();
      if (o.st === "dizzy") { for (var j = 0; j < 3; j++) star(g, o.x + Math.cos(t * 5 + j * 2.1) * 60, o.y - o.z - bh - 10 + Math.sin(t * 5 + j * 2.1) * 12, 14, "#ffe45c"); }
    } else if (o.kind === "cage") {
      shadow(g, o.x, o.y, 70);
      if (o.freed) {
        var openIm = image("art/cage-open.webp?v=1");
        if (o.t > 0 && ready(openIm)) { var oh = 128 * openIm.naturalHeight / openIm.naturalWidth; g.globalAlpha = Math.min(1, o.t); g.drawImage(openIm, o.x - 64, o.y + 8 - oh, 128, oh); g.globalAlpha = 1; }
        if (o.t > 0 && !game.pals.length) { var up = (1.4 - o.t) * 160; g.font = "64px PlayNunito, PlayRound, system-ui"; g.textAlign = "center"; g.globalAlpha = Math.min(1, o.t); drawPal(g, o.animal, o.x + (1.4 - o.t) * 140, o.y - 40 - up, 64); g.globalAlpha = 1; }
        return;
      }
      var shakeX = o.t > 0 ? Math.sin(t * 60) * 5 : 0;
      var cageLook = game.world.cage || {}, cageIm = image("art/cage.webp?v=1"), cageTop = 0;
      if (ready(cageIm)) {   // 12-22 철창 그림: 동물을 먼저 그리고 그 앞에 창살
        var cw = 118, chh = cw * cageIm.naturalHeight / cageIm.naturalWidth;
        g.fillStyle = "rgba(255,244,214,0.92)"; g.fillRect(o.x - 46 + shakeX, o.y - 134, 92, 130);
        g.fillStyle = "#fff"; g.font = "68px PlayNunito, PlayRound, system-ui"; g.textAlign = "center"; drawPal(g, o.animal, o.x + shakeX, o.y - 22, 68);
        g.drawImage(o.flash > 0 ? whiteOf(cageIm) : cageIm, o.x - cw / 2 + shakeX, o.y + 8 - chh, cw, chh);
        g.globalAlpha = 0.6; drawPal(g, o.animal, o.x + shakeX, o.y - 22, 68); g.globalAlpha = 1;   // 창살에 가려도 어떤 동물인지 보이게
        cageTop = chh - 164;
      } else {
      if (cageLook.bar) { g.fillStyle = "rgba(255,240,210,0.75)"; g.beginPath(); g.arc(o.x + shakeX, o.y - 62, 40, 0, Math.PI * 2); g.fill(); }
      g.font = "64px PlayNunito, PlayRound, system-ui"; g.textAlign = "center"; drawPal(g, o.animal, o.x + shakeX, o.y - 40, 64);
      g.strokeStyle = o.flash > 0 ? "#ffffff" : cageLook.bar || "#8e96ad"; g.lineWidth = 8;
      g.strokeRect(o.x - 60 + shakeX, o.y - 150, 120, 150);
      for (var k2 = 1; k2 < 5; k2++) { g.beginPath(); g.moveTo(o.x - 60 + k2 * 24 + shakeX, o.y - 150); g.lineTo(o.x - 60 + k2 * 24 + shakeX, o.y); g.stroke(); }
      g.fillStyle = cageLook.top || "#5d6479"; g.fillRect(o.x - 70 + shakeX, o.y - 164, 140, 18);
      }
      bar(g, o.x - 55, o.y - 186 - cageTop, 110, 12, o.hp / o.maxHp, "#58d6ff");
    } else if (o.kind === "spark") {
      var glow = 0.6 + 0.4 * Math.sin(t * 8 + o.x);
      if (o.z < 30) { g.fillStyle = "rgba(255,230,120,0.25)"; g.beginPath(); g.ellipse(o.x, o.y, 26, 8, 0, 0, Math.PI * 2); g.fill(); }
      g.save(); g.translate(o.x, o.y - 26 - o.z);
      if (lavaWorld()) { g.globalAlpha = glow; gem(g, 0, 0, 24, Math.sin(t * 3 + o.x)); }
      else { g.rotate(t * 2); g.globalAlpha = glow; star(g, 0, 0, 24, "#ffe45c"); }
      g.restore(); g.globalAlpha = 1;
    } else if (o.kind === "pal") {
      // 구한 동물: 철창에서 튀어나와 주인공 옆으로 달려와 통통 뛴다.
      var pk = ease((game.endT - 0.12) / 0.7), px = o.x0 + (o.x1 - o.x0) * pk; o.y = o.y0 + (o.y1 - o.y0) * pk;
      var hopUp = Math.sin(pk * Math.PI) * 90 + Math.abs(Math.sin(game.endT * 6.5 + o.i)) * 44;
      shadow(g, px, o.y, 30);
      g.font = "68px PlayNunito, PlayRound, system-ui"; g.textAlign = "center"; g.fillStyle = "#fff"; drawPal(g, o.icon, px, o.y - 8 - hopUp, 68);
    } else if (o.kind === "nest") {
      drawNest(g, o, t);
    } else if (o.kind === "dragon") {
      drawDragon(g, o, t);
    } else if (o.kind === "quiz") {
      drawQuizStar(g, o, t);
    } else if (o.kind === "vent") {
      // 솟는 용암 기둥: 올라갔다가 내려온다.
      var vk = clamp((o.t - o.warn) / (o.dur - o.warn), 0, 1), vh = 280 * Math.sin(vk * Math.PI) + 20;
      g.save(); g.globalCompositeOperation = "lighter";      // 밑동의 납작한 빛
      groundSign(g, o.x, o.y, o.r * 1.25, 0.34, 1, "255,110,30", 0.75);
      g.restore();
      var side = g.createLinearGradient(o.x - 66, 0, o.x + 66, 0);   // 바깥 겹: 좌우가 투명하게 풀린다
      side.addColorStop(0, "rgba(235,60,15,0)"); side.addColorStop(0.3, "rgba(245,84,20,0.9)"); side.addColorStop(0.7, "rgba(245,84,20,0.9)"); side.addColorStop(1, "rgba(235,60,15,0)");
      g.fillStyle = side; lavaShape(g, o.x, o.y + 4, vh, 36, 70, t);
      var lg = g.createLinearGradient(0, o.y - vh, 0, o.y);
      lg.addColorStop(0, "rgba(255,206,84,0.95)"); lg.addColorStop(0.6, "rgba(255,158,40,0.95)"); lg.addColorStop(0.88, "rgba(255,130,34,0.9)"); lg.addColorStop(1, "rgba(255,120,30,0)");
      g.fillStyle = lg; lavaShape(g, o.x, o.y + 4, vh * 0.95, 23, 46, t + 0.7);
      var core = g.createLinearGradient(0, o.y - vh, 0, o.y);   // 흰노랑 속심(폭 40%)
      core.addColorStop(0, "rgba(255,255,236,0.98)"); core.addColorStop(0.55, "rgba(255,240,150,0.95)"); core.addColorStop(0.86, "rgba(255,226,120,0.85)"); core.addColorStop(1, "rgba(255,224,110,0)");
      g.fillStyle = core; lavaShape(g, o.x, o.y + 2, vh * 0.86, 10, 27, t + 1.9);
      for (var vb = 0; vb < 8; vb++) {                       // 꼭대기 방울: 큰 것·작은 것이 위로 흩어진다
        var vq = (t * 1.5 + vb * 0.37) % 1, vr = [11, 6, 8, 4][vb % 4] * (1 - vq * 0.6), vx = o.x + Math.sin(vb * 2.4) * (14 + 58 * vq), vy = o.y - vh + 4 - Math.sin(vq * 2.3) * 62;
        g.globalAlpha = 1 - vq * vq; g.fillStyle = "#ff7a22"; g.beginPath(); g.arc(vx, vy, vr, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#ffe48a"; g.beginPath(); g.arc(vx - vr * 0.15, vy - vr * 0.15, vr * 0.6, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
    } else if (o.kind === "shot") {
      // 총알: bubble(드론 비눗방울, 때려서 터뜨림) · web(거미줄) · ball(불꽃 축구공)
      if (o.type === "bubble") {
        g.fillStyle = "rgba(170,235,255,0.55)"; g.strokeStyle = "#ffffff"; g.lineWidth = 3;
        g.beginPath(); g.arc(o.x, o.y - o.z, o.r, 0, Math.PI * 2); g.fill(); g.stroke();
      } else if (o.type === "ball") {
        // 불꽃 축구공: 흰 공 + 주황 꼬리
        var tail = g.createLinearGradient(o.x - Math.sign(o.vx) * 110, 0, o.x, 0);
        tail.addColorStop(0, "rgba(255,120,40,0)"); tail.addColorStop(1, "rgba(255,150,50,0.9)");
        g.fillStyle = tail; g.beginPath(); g.ellipse(o.x - Math.sign(o.vx) * 55, o.y - o.z, 60, 14, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#ffffff"; g.strokeStyle = "#2a2140"; g.lineWidth = 3;
        g.beginPath(); g.arc(o.x, o.y - o.z, 18, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = "#2a2140"; g.beginPath(); g.arc(o.x, o.y - o.z, 6, 0, Math.PI * 2); g.fill();
      } else {
        g.strokeStyle = "#ffffff"; g.lineWidth = 3;
        g.beginPath(); g.moveTo(o.x - Math.sign(o.vx) * 80, o.y - o.z); g.lineTo(o.x, o.y - o.z); g.stroke();
        for (var q = 0; q < 6; q++) { var an = q * Math.PI / 3; g.beginPath(); g.moveTo(o.x, o.y - o.z); g.lineTo(o.x + Math.cos(an) * 26, o.y - o.z + Math.sin(an) * 26); g.stroke(); }
      }
    }
  }
  // ? 별: 큰 금색 별 + 가운데 큰 "?". shadowBlur 없이 테두리와 고리로만 눈에 띄게.
  function drawQuizStar(g, o, t) {
    var left = QUIZ_LIFE - o.t;
    if (left < 4 && Math.floor(t * 8) % 2) return;          // 사라지기 4초 전부터 깜빡
    var pulse = 1 + 0.08 * Math.sin(t * 6), r = 46 * pulse, cy = o.y - 64 - o.z + Math.sin(t * 3) * 6;
    g.fillStyle = "rgba(255,220,90,0.3)"; g.beginPath(); g.ellipse(o.x, o.y, 44, 12, 0, 0, Math.PI * 2); g.fill();
    var ring = (t * 1.2) % 1;
    g.globalAlpha = 1 - ring; g.strokeStyle = "#fff4a8"; g.lineWidth = 5;
    g.beginPath(); g.arc(o.x, cy, r * (1 + ring * 0.8), 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
    g.beginPath();
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.55 : r; g.lineTo(o.x + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    g.closePath(); g.fillStyle = "#ffcf2e"; g.fill();
    g.lineWidth = 6; g.strokeStyle = "#7a3b00"; g.stroke();
    g.font = "900 50px PlayNunito, PlayRound, system-ui"; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 7; g.strokeStyle = "#3a1a5c"; g.strokeText("?", o.x, cy + 3);
    g.fillStyle = "#ffffff"; g.fillText("?", o.x, cy + 3);
    g.textBaseline = "alphabetic";
  }
  // 휘두르는 궤적: 앞쪽이 두껍고 꼬리로 갈수록 가늘어지는 초승달. 안쪽 흰빛 → 바깥 꾸미기 색, 빛 한 겹 더.
  function drawSwing(g, h, s) {
    var p = h.prof; if (!p || p.ranged || h.t < 0.04) return;
    var k = clamp((h.t - 0.04) / (p.dur - 0.04), 0, 1), third = h.combo === 2, fx = wearing(h.kid, "fx"), color = fx ? fx.color : D.HEROES[h.kid].color;
    var R = p.reach * (third ? 0.92 : 0.8), head = -0.5 + 1.75 * ease(k * 1.8), tail = head - (third ? 2.5 : 2.1) * (1 - 0.35 * k), n = 18, i, q, a, w = third ? 64 : 46;
    g.save(); g.translate(h.x + (h.shift || 0), h.y - h.z - HERO_H * s * 0.5); g.scale(h.facing, h.combo === 1 ? -1 : 1);
    function moon(R, w) {
      var gr = g.createRadialGradient(20, 0, R - w, 20, 0, R + 4);
      gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.3, "rgba(255,255,255,0.95)"); gr.addColorStop(0.6, tone(color, 0.9)); gr.addColorStop(1, tone(color, 0));
      g.fillStyle = gr; g.beginPath();
      for (i = 0; i <= n; i++) { a = tail + (head - tail) * i / n; g.lineTo(20 + Math.cos(a) * (R + 4), Math.sin(a) * (R + 4)); }
      for (i = n; i >= 0; i--) { q = i / n; a = tail + (head - tail) * q; q = R + 4 - (w + 4) * Math.pow(q, 1.3) * (q > 0.9 ? (1 - q) * 10 : 1); g.lineTo(20 + Math.cos(a) * q, Math.sin(a) * q); }
      g.closePath(); g.fill();
    }
    g.globalAlpha = 1 - k * k; moon(R, w);
    g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.65 * (1 - k); moon(R - 3, w * 0.6);
    g.restore();
  }
  function drawParts(g) {
    var left = -view.ox / view.scale, right = (view.cw - view.ox) / view.scale;   // 지금 화면에 보이는 폭
    game.parts.forEach(function (p) {
      var a = clamp(p.life / p.max, 0, 1);
      g.globalAlpha = a;
      if (p.kind === "text") {
        g.font = "900 " + p.size + "px PlayNunito, PlayRound, system-ui"; g.textAlign = "center"; g.lineWidth = 6; g.strokeStyle = "rgba(0,0,0,0.6)";
        var tx = p.x, half = g.measureText(p.text).width / 2 + 10;
        if (tx > left - half && tx < right + half && half * 2 < right - left) tx = clamp(tx, left + half, right - half);   // 벽 옆 글씨가 화면 끝에서 잘리지 않게
        g.strokeText(p.text, tx, p.y); g.fillStyle = p.color; g.fillText(p.text, tx, p.y);
      } else if (p.kind === "star") star(g, p.x, p.y, p.size, p.color);
      else if (p.kind === "paper") { g.save(); g.translate(p.x, p.y); g.rotate(p.life * p.spin); g.fillStyle = p.color; g.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6); g.restore(); }
      else { g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2); g.fill(); }
    });
    g.globalAlpha = 1;
  }
  function bar(g, x, y, w, h, k, color) {
    g.fillStyle = "rgba(0,0,0,0.5)"; roundRect(g, x - 2, y - 2, w + 4, h + 4, h); g.fill();
    g.fillStyle = color; roundRect(g, x, y, Math.max(0, w * clamp(k, 0, 1)), h, h / 2); g.fill();
  }
  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r, h / 2, w / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  // 글자 판 자리. 아이패드·PC는 예전 숫자 그대로(1280x720 기준), 폰은 화면 폭(hw)에 맞춰 다시 놓는다.
  function hudLayout() {
    if (!view.phone) return { hw: W, cx: W / 2, cy: H / 2, tx: W / 2, ty: 62, gx: W / 2, gy: 104, bny: 100, bby: 110, bw: 440, tagX: 440, tagY: 61, callY: 182, fit: false };
    var u = view.hudU, sa = view.safe, hw = (view.cw - sa.l - sa.r) / u, hh = (view.ch - sa.t - sa.b) / u;
    if (view.portrait) {
      var tx = (view.pauseL - sa.l) / u - 48;
      return { hw: hw, cx: hw / 2, cy: ((view.ch - view.ctrlH) / 2 - sa.t) / u + 30, tx: tx, ty: 62, gx: tx, gy: 118,
        bny: 146, bby: 156, bw: Math.min(440, hw - 48), tagX: 24, tagY: 120, callY: 236, fit: true };
    }
    return { hw: hw, cx: hw / 2, cy: hh / 2, tx: hw / 2, ty: 62, gx: hw / 2, gy: 104, bny: 100, bby: 110, bw: 440, tagX: 24, tagY: 120, callY: 182, fit: true };
  }
  // 폰에서 큰 글씨가 화면 폭을 넘으면 줄인다.
  function fitScale(g, text, L, max) { if (!L.fit) return 1; var w = g.measureText(text).width; return w > max ? max / w : 1; }
  // 목표 한 줄: [아이콘] 숫자 [훈장]. left 면 x 가 왼쪽 끝, 아니면 가운데.
  function drawGoal(g, icon, text, tail, x, y, px, left) {
    var ic = px + 4, w;
    g.font = "900 " + px + "px PlayNunito, PlayRound, system-ui"; w = g.measureText(text).width;
    if (!left) x -= (ic + 8 + w + (tail ? ic + 8 : 0)) / 2;
    g.save(); g.textAlign = "left"; g.lineWidth = 6; g.strokeStyle = "rgba(0,0,0,0.55)"; g.fillStyle = "#ffe45c";
    if (icon === "🥚") { var ey = y - px * 0.36, eg = g.createRadialGradient(x + ic / 2, ey, ic * 0.2, x + ic / 2, ey, ic * 0.78); eg.addColorStop(0, "rgba(255,252,235,1)"); eg.addColorStop(0.72, "rgba(255,244,200,0.9)"); eg.addColorStop(1, "rgba(255,244,200,0)"); g.fillStyle = eg; g.beginPath(); g.arc(x + ic / 2, ey, ic * 0.78, 0, Math.PI * 2); g.fill(); g.fillStyle = "#ffe45c"; }   // 어두운 알은 밝은 바탕 위에
    if (!drawCell(g, icon, x + ic / 2, y - px * 0.36, ic)) g.fillText(icon, x, y);
    g.strokeText(text, x + ic + 8, y); g.fillText(text, x + ic + 8, y);
    if (tail && !drawCell(g, tail, x + ic + 16 + w + ic / 2, y - px * 0.36, ic)) g.fillText(tail, x + ic + 16 + w, y);
    g.restore();
  }
  function drawHud(g, t) {
    var p = game.player, b = game.buddy, L = hudLayout();
    if (view.portrait) {   // 폰 세로: 글자 판 뒤를 살짝 어둡게 해서 하늘 그림 위에서도 읽히게
      var u0 = view.hudU, hb = (game.boss ? L.bby + 40 : L.gy + 24), gr = g.createLinearGradient(0, -view.safe.t / u0, 0, hb);
      gr.addColorStop(0, "rgba(14,10,36,0.55)"); gr.addColorStop(1, "rgba(14,10,36,0)");
      g.fillStyle = gr; g.fillRect(-view.safe.l / u0, -view.safe.t / u0, L.hw + (view.safe.l + view.safe.r) / u0, hb + view.safe.t / u0);
    }
    g.font = "900 22px PlayNunito, PlayRound, system-ui"; g.textAlign = "left"; g.fillStyle = "#fff";
    g.lineWidth = 5; g.strokeStyle = "rgba(0,0,0,0.55)";
    g.strokeText(D.HEROES[p.kid].name, 24, 40); g.fillText(D.HEROES[p.kid].name, 24, 40);
    bar(g, 90, 24, 240, 20, p.hp / p.maxHp, "#5ee07a");
    bar(g, 90, 50, 240, 10, p.meter / 100, p.meter >= 100 ? (game.quizBadges >= 3 ? "#ffd84a" : "#ff7ec8") : "#c69bff");
    // 문제 배지: 필살기 줄 옆 별 세 칸. 채운 별은 금색, 빈 칸은 흐린 별. 3개면 "강화" 글씨.
    if (quizReady()) {
      for (var qb = 0; qb < 3; qb++) {
        var on = qb < game.quizBadges, bx = 350 + qb * 30;
        if (on) { star(g, bx, 54, 14, "#7a3b00"); star(g, bx, 54, 11, "#ffd84a"); }
        else { g.globalAlpha = 0.45; star(g, bx, 54, 11, "#ffffff"); g.globalAlpha = 1; }
      }
      var tagX = L.tagX;
      if (game.quizBadges >= 3) {
        g.font = "900 18px PlayNunito, PlayRound, system-ui"; g.textAlign = "left"; g.lineWidth = 5; g.strokeStyle = "rgba(0,0,0,0.6)";
        g.strokeText("강화!", tagX, L.tagY); g.fillStyle = "#ffd84a"; g.fillText("강화!", tagX, L.tagY); tagX += 54;
      }
      if (game.quizCharge) {
        g.font = "900 18px PlayNunito, PlayRound, system-ui"; g.textAlign = "left"; g.lineWidth = 5; g.strokeStyle = "rgba(0,0,0,0.6)";
        g.strokeText("다음 필살기 +50%", tagX, L.tagY); g.fillStyle = "#7dffb0"; g.fillText("다음 필살기 +50%", tagX, L.tagY);
      }
      g.font = "800 17px PlayNunito, PlayRound, system-ui"; g.textAlign = "left"; g.fillStyle = "#fff"; g.strokeStyle = "rgba(0,0,0,0.55)";
    }
    g.font = "800 17px PlayNunito, PlayRound, system-ui"; g.strokeText(D.HEROES[b.kid].name, 24, 88); g.fillText(D.HEROES[b.kid].name, 24, 88);
    bar(g, 90, 76, 160, 12, b.hp / b.maxHp, "#8fe6ff");
    // 시간
    var sec = Math.ceil(game.time), warn = sec <= 10 && !game.over;
    g.textAlign = "center"; g.font = "900 " + (warn ? 58 + Math.sin(t * 12) * 4 : 52) + "px PlayNunito, PlayRound, system-ui";
    g.fillStyle = warn ? "#ff6b6b" : "#ffffff"; g.lineWidth = 7;
    g.strokeText(String(sec), L.tx, L.ty); g.fillText(String(sec), L.tx, L.ty);
    // 목표
    var m = game.mission.id;
    if (!game.quizOpen) {                                 // 문제 창이 이 자리를 덮는 동안은 그리지 않는다
      if (m === "rescue") drawGoal(g, "🔓", game.freed + " / 3", "", L.gx, L.gy, 30);
      if (m === "treasure") drawGoal(g, lavaWorld() ? "💎" : "⭐", Math.min(50, game.collected) + " / 50", "", L.gx, L.gy, 30);
      if (m === "nest") {                                // 둥지 힘 % · 문제를 맞혀 훈장 자격이 생기면 훈장. 까악 체력 줄이 가운데를 쓰는 동안은 왼쪽으로
        var side = game.boss && game.boss.st !== "enter", ny = view.portrait ? 143 : view.phone ? 156 : 124;
        drawGoal(g, "🥚", nestLeft() + "%", game.nest.right ? "🏅" : "", side ? 24 : L.gx, side ? ny : L.gy, side ? 28 : 30, side);
      }
    }
    if (game.boss && game.boss.st !== "enter") {
      var bx0 = L.cx - L.bw / 2;
      g.font = "900 22px PlayNunito, PlayRound, system-ui"; g.fillStyle = "#fff"; g.lineWidth = 5;
      g.strokeText(game.boss.def.name, L.cx, L.bny); g.fillText(game.boss.def.name, L.cx, L.bny);
      bar(g, bx0, L.bby, L.bw, 20, game.boss.hp / game.boss.maxHp, game.boss.phase > 1 ? "#ff3b1f" : "#ff5a78");
      // 단계 보스는 체력 줄에 금을 그어 "여기까지 깎으면 화낸다"를 보여 준다.
      if (game.boss.def.phases) game.boss.def.phases.forEach(function (ph, i) {
        if (!i) return;
        var nx = bx0 + L.bw * ph.at;
        g.fillStyle = "#ffffff"; g.fillRect(nx - 2, L.bby - 4, 4, 28);
      });
    }
    // 가운데 큰 글씨는 한 번에 하나: 문제 보상 > 보스 등장 > 안내. 문제 창이 열린 동안은 모두 쉰다.
    if (game.callout && !game.over && !game.quizOpen && !game.quizReward && !game.title) {
      var ck = Math.min(1, game.callout.t * 5), ca = game.callout.t > 1.8 ? Math.max(0, (2.2 - game.callout.t) / 0.4) : 1;
      g.save(); g.globalAlpha = ca; g.translate(L.cx, L.callY); g.font = "900 46px PlayNunito, PlayRound, system-ui";
      var cf = fitScale(g, game.callout.text, L, L.hw - 30) * (0.6 + 0.4 * ck); g.scale(cf, cf);
      g.textAlign = "center"; g.lineWidth = 9; g.strokeStyle = "#2a1408";
      g.strokeText(game.callout.text, 0, 0); g.fillStyle = "#ffb347"; g.fillText(game.callout.text, 0, 0);
      g.restore();
    }
    if (game.quizReward && !game.over && !game.quizOpen) {
      var qr = game.quizReward, qk = Math.min(1, qr.t * 6 + (game.paused ? 1 : 0)), qa = qr.t > 1.2 ? Math.max(0, (1.5 - qr.t) / 0.3) : 1;
      g.save(); g.globalAlpha = qa; g.translate(L.cx, L.cy - 20);
      var rest = qr.lines.slice(1).join(" · ");
      g.font = "900 38px PlayNunito, PlayRound, system-ui"; var qf = rest ? fitScale(g, rest, L, L.hw - 30) : 1;
      g.font = "900 72px PlayNunito, PlayRound, system-ui"; qf = Math.min(qf, fitScale(g, qr.lines[0], L, L.hw - 30)) * (0.7 + 0.3 * qk); g.scale(qf, qf);
      g.textAlign = "center"; g.lineWidth = 12; g.strokeStyle = "#2a1408";
      g.strokeText(qr.lines[0], 0, 0); g.fillStyle = qr.first ? "#ffd84a" : "#bff3ff"; g.fillText(qr.lines[0], 0, 0);
      if (rest) { g.font = "900 38px PlayNunito, PlayRound, system-ui"; g.lineWidth = 8; g.strokeText(rest, 0, 56); g.fillStyle = "#ffffff"; g.fillText(rest, 0, 56); }
      g.restore();
    }
    if (game.title && !game.over && !game.quizOpen && !game.quizReward) {   // 보스 등장·막판 큰 글씨
      var tt = game.title, tl = tt.life - tt.t;
      g.save(); g.globalAlpha = clamp(tl / 0.3, 0, 1); g.translate(L.cx, L.cy - 90); g.font = "900 84px PlayNunito, PlayRound, system-ui";
      var tf = fitScale(g, tt.text, L, L.hw - 40) * popIn(tt.t / 0.28); g.scale(tf, tf);
      g.textAlign = "center"; g.lineWidth = 13; g.strokeStyle = "#2a1408";
      g.strokeText(tt.text, 0, 0); g.fillStyle = "#ffd84a"; g.fillText(tt.text, 0, 0);
      g.restore();
    }
    if (game.banner) {
      var k = Math.min(1, game.banner.t * 4); if (game.stars > 0) k = popIn(game.banner.t / 0.35) * 2 - 1;
      g.save(); g.translate(L.cx, L.cy - 60); g.font = "900 96px PlayNunito, PlayRound, system-ui";
      var bf = fitScale(g, game.banner.text, L, L.hw - 30) * (0.5 + 0.5 * k); g.scale(bf, bf);
      g.lineWidth = 12; g.strokeStyle = "#2a2140";
      g.strokeText(game.banner.text, 0, 0); g.fillStyle = game.stars > 0 ? "#ffd84a" : "#ffffff"; g.fillText(game.banner.text, 0, 0);
      g.restore();
    }
  }

  // ---------- 내 용(차원 알) · 둥지 지키기 ----------
  // 저장은 dragon.js 의 새 키 하나. 보통 미션에서 용은 그림만(난수·피해·별에 손대지 않음), 둥지에서만 진짜로 싸운다.
  var dragons = Dr.load(), dragonBusy = false;
  function dragonStage(kid) { return Dr.stage(Dr.of(dragons, kid).fed); }
  function makeDragon(kid, p) {
    var st = dragonStage(kid);
    return st ? { kind: "dragon", kid: kid, stage: st, def: D.NEST.dragon[st - 1], src: petSrc(st, kid), x: p.x - 130, y: p.y - 10, z: 170, facing: 1, t: 0,
      cd: 1.5, puff: 0, recoil: 0, big: false, shots: 0, flames: [], trail: [] } : null;
  }
  // 이번 판 단계: 용 단계 안에서 아직 훈장이 없는 가장 낮은 것(다 있으면 용 단계). 늦게 시작해도 훈장 5개를 다 모을 수 있다.
  function nestLevel(kid) {
    var st = Math.max(1, dragonStage(kid)), m = Dr.of(dragons, kid).medals;
    for (var i = 1; i <= st; i++) if (m.indexOf(i) < 0) return i;
    return st;
  }
  var nestLost = {};   // 이 페이지에서 진 횟수(영웅+단계). 다시 하면 둥지가 조금 튼튼해진다(두 번까지)
  function setupNest() {
    var lv = nestLevel(state.hero), rule = D.NEST.levels[lv - 1], k = Dr.of(dragons, state.hero), full = k.day === Dr.dayKey() && k.today > 0, lost = Math.min(2, nestLost[state.hero + lv] || 0);
    var hp = Math.round(D.NEST.hp * (1 + 0.2 * lost));
    game.nest = { kind: "nest", lv: lv, rule: rule, x: W / 2, y: 632, hp: hp, maxHp: hp, shield: 0, flash: 0, slotN: 0, walk: 0, right: 0, blocks: 0, low: false, t: 0, raid: 0, crowHp: rule.hp };
    game.maxEnemies = rule.cap; game.spawnT = 0.4;
    game.player.x = 470; game.buddy.x = 820; game.buddy.facing = -1;
    if (!game.dragon) game.dragon = makeDragon(state.hero, game.player);
    game.dragon.big = full;                              // 오늘 먹이를 먹었으면 첫 불꽃이 큰 불꽃
    game.world = Object.assign({}, game.world, { name: lv + "단계 " + game.world.name, tip: full ? "배부른 용은 첫 불꽃이 커요!" : "먹이를 먹은 용은 첫 불꽃이 커져요", enemies: lv >= 3 ? game.world.enemies.concat("shield") : game.world.enemies });
    if (lost) game.callout = { text: "둥지를 더 튼튼하게 고쳤어요!", t: 0 };
    [D.NEST.crow.src, "art/nest.webp?v=1"].forEach(image);
  }
  function nestLeft() { return Math.ceil(100 * game.nest.hp / game.nest.maxHp); }
  // 둥지를 동시에 노리는 적은 셋까지. 나머지는 하던 대로 영웅에게 간다.
  function nestTarget(e) {
    var n = game.nest;
    if (!e.slot) {
      if (game.enemies.filter(function (o) { return o.slot && o.st !== "dead"; }).length >= 3) return null;
      e.slot = ++n.slotN;
    }
    return { nest: true, x: n.x + (e.x < n.x ? -60 : 60), y: n.y + [-26, 14, 36][e.slot % 3] };
  }
  function hitNest(dmg, x) {
    var n = game.nest;
    if (!n || game.over) return;
    var side = x < n.x ? -1 : 1;
    if (n.shield > 0) { floatText(n.x + side * 100, n.y - 130, "튕!", "#9fe8ff", 34); burst(n.x + side * 110, n.y - 70, "#9fe8ff", 8, 260); Sfx.block(); return; }
    n.hp = Math.max(0, n.hp - dmg); n.flash = 0.14;
    floatText(n.x + side * 60, n.y - 150, "-" + dmg, "#ff8a8a", dmg > 40 ? 44 : 28);
    Sfx.thud(dmg > 40 ? 0.6 : 0.3); if (dmg > 40) { shake(12); Sfx.caw(); }
    if (!n.low && n.hp > 0 && n.hp < n.maxHp * 0.35) { n.low = true; game.callout = { text: "알이 위험해! 둥지로!", t: 0 }; Sfx.warn(); }
    if (n.hp <= 0) endMission();
  }
  function updateNest(dt) {
    var n = game.nest, p = game.player;
    n.t += dt; n.flash -= dt; n.shield -= dt;
    if (game.over) return;
    if (!game.boss && !n.raid && game.time <= 62) callCrow(true);        // 한 번 기습하고 달아났다가
    if (!game.boss && n.raid === 2 && game.time <= 32) callCrow(false);  // 마지막 30초에 다시 온다
    if (game.quizMade === 2 && !n.right && !game.quizStars.length && game.time <= 12 && !n.last) { n.last = true; game.quizMade = 1; n.again = true; }   // 별을 둘 다 놓쳤으면 한 번 더
    if ((game.quizMade === 0 && game.time <= 67) || (game.quizMade === 1 && (game.time <= 30 || n.again))) {
      n.again = false;
      var sx = p.x + (p.x < n.x ? -230 : 230); if (sx < 130 || sx > W - 130) sx = p.x + (p.x < n.x ? 200 : -200);   // 둥지와 겹치지 않게 바깥쪽에
      if (spawnQuizStar(sx, p.y + rand(-20, 20))) game.callout = { text: "❓별을 먹고 맞히면 둥지 보호막!", t: 0 };
    }
  }
  // 까악: 주인공이 없는 쪽 둥지 옆으로 가서 → 빨간 띠 → 곧장 돌진. 주인공이 그 길목에 서서 때려야만 어지러워 멈춘다(동료·용은 못 막는다).
  function callCrow(raid) {
    var n = game.nest, b = game.boss = makeBoss("crow");
    b.raid = raid; b.maxHp = n.rule.hp; b.hp = n.crowHp; b.hits = 0; b.y = n.y; b.sortY = GROUND_TOP - 1; n.walk = 0;
    b.side = game.player.x < n.x ? 1 : -1; b.x = n.x + b.side * 440; b.facing = -b.side;
    game.maxEnemies = Math.max(2, n.rule.cap - 3);
  }
  function crowNext(b) {
    if (b.raid) { b.st = "flee"; b.t = 0; Sfx.caw(); game.callout = { text: "까악! 곧 다시 온다!", t: 0 }; return; }
    b.side = game.player.x < game.nest.x ? 1 : -1; b.st = "idle"; b.t = 0; game.nest.walk = 0;
  }
  function updateCrow(b, dt) {
    var n = game.nest, def = b.def, rule = n.rule, young = D.HEROES[game.player.kid].age <= 5;   // 다섯 살은 예고가 길고 덜 아프다
    if (b.st === "flee") {
      b.facing = b.side; b.x += b.side * 760 * dt; b.z += 260 * dt;
      if (b.x < -200 || b.x > W + 200) { n.crowHp = b.hp; n.raid = 2; game.boss = null; game.maxEnemies = n.rule.cap; }
      return;
    }
    if (b.st === "idle") {
      var gx = n.x + b.side * 440, far = Math.abs(gx - b.x);
      if (far > 12) b.x += Math.sign(gx - b.x) * Math.min(far, def.speed * dt);
      b.y += clamp(n.y - b.y, -1, 1) * 90 * dt;
      b.facing = b.x < n.x ? 1 : -1;
      if (b.t > 0.9 && far < 40) {
        b.st = "tele"; b.t = 0; b.move = null; b.hits = 0; b.hitSet = []; Sfx.warn();
        if (!n.told) { n.told = true; game.callout = { text: "까악이 돌진한다! 빨간 길에서 막아요!", t: 0 }; }
        else if ((game.player.x - n.x) * b.side < 60) floatText(b.x, b.y - def.size, "이쪽이다!", "#ffd0a0", 36);
      }
    } else if (b.st === "tele") {
      if (b.t > rule.tele + (young ? 0.5 : 0)) { b.st = "charge"; b.t = 0; Sfx.whoosh(); }
    } else if (b.st === "charge") {
      b.x += -b.side * rule.dash * dt;
      heroesAlive().forEach(function (h) {
        if (b.hitSet.indexOf(h) < 0 && Math.abs(h.x - b.x) < 80 && Math.abs(h.y - b.y) < 55) { b.hitSet.push(h); hurtHero(h, def.damage, b); }
      });
      if ((n.x - b.x) * b.side > -90) {
        if (n.shield > 0) { hitNest(0, b.x); dizzyCrow(b, "보호막에 튕겼다!"); }
        else {
          hitNest(Math.round(rule.peck * (young ? 0.75 : 1)), b.x); floatText(b.x, b.y - def.size, "까악! 알 내놔!", "#ffd0a0", 32);
          if (!game.over) crowNext(b);
        }
      }
    } else if (b.st === "dizzy" && b.t > 2) crowNext(b);
    b.x = clamp(b.x, 90, W - 90);
  }
  function dizzyCrow(b, text) {
    b.st = "dizzy"; b.t = 0; shake(12); Sfx.combo();
    burst(b.x, b.y - 150, "#ffe45c", 18, 380); floatText(b.x, b.y - b.def.size, text, "#ffe45c", 36);
  }
  // 까악이 노리는 쪽 길목에 제 발로 나와 있는가(까악은 늘 주인공 없는 쪽으로 오니, 걸어가지 않은 제자리 연타로는 막히지 않는다)
  function inCrowLane(b, p) {
    return !!(game.nest && b && b.id === "crow" && (b.st === "charge" || b.st === "tele") && game.nest.walk > 0.15 && (p.x - game.nest.x) * b.side > 60);
  }
  function staggerCrow(b) {
    if (!inCrowLane(b, game.player)) return;
    b.hits++;
    if (b.st === "charge" || b.hits >= 4) { game.nest.blocks++; dizzyCrow(b, "막았다! 지금이야!"); }
  }
  // 정답 보상에 얹는 것: 둥지에서는 보호막 8초(한 번에 맞히면 큰 불꽃), 깨어난 용이 있으면 먹이 1개(하루 3개까지).
  function dragonQuizReward(g, first, lines) {
    if (g.nest) { g.nest.shield = 8; g.nest.right++; lines.unshift("둥지 보호막 8초!"); if (first && g.dragon) { g.dragon.big = true; g.dragon.cd = 0; } }
    if (!g.dragon) return;
    var r = Dr.feed(dragons, g.dragon.kid, Dr.dayKey());
    if (!r.ok) return;
    Dr.save(dragons);
    lines.push(r.stage > r.before ? "용이 자랐다!" : "용 먹이 +1");
    g.dragon.stage = r.stage; g.dragon.def = D.NEST.dragon[r.stage - 1]; g.dragon.src = petSrc(r.stage, g.dragon.kid);
    if (r.stage > r.before) Sfx.cry(r.stage);
  }
  function endNest() {
    var n = game.nest, b = game.boss;
    game.won = n.hp > 0; n.flash = 0;
    n.prize = Dr.nestEnd(dragons, state.hero, n.lv, nestLeft(), n.right > 0, Dr.dayKey());   // 끝나는 순간 먼저 저장
    Dr.save(dragons);
    nestLost[state.hero + n.lv] = game.won ? 0 : (nestLost[state.hero + n.lv] || 0) + 1;
    if (!game.won) return;
    if (b && b.st !== "dead") { b.st = "dead"; b.t = 0; flame(game.dragon, null, b.x, b.y - 140, true); }   // 용의 마지막 불꽃에 까악이 나가떨어진다
  }
  function mouth(d) { return { x: d.x + d.facing * d.def.h * 0.42, y: d.y - d.z - d.def.h * 0.55 }; }
  function flame(d, target, x, y, big) {
    var m = mouth(d);
    if (d.flames.length > 7) d.flames.shift();
    d.flames.push({ x0: m.x, y0: m.y, x1: x, y1: y, target: target, big: big, t: 0, dur: target ? 0.3 : 0.26 });
    d.recoil = 0.25;
  }
  function flameHit(d, f) {
    var o = f.target, def = d.def;
    if (!o || o.st === "dead" || game.over) return;
    var dmg = def.dmg * (f.big ? 3 : 1), wide = f.big ? 340 : def.splash, color = d.stage >= 5 ? "#c9a6ff" : "#ff9a3c";
    hurtTarget(o, dmg, null, { big: f.big || d.stage >= 3, kb: 0, breakGuard: true, color: color });
    if (d.stage >= 4 || f.big) Sfx.boom();
    if (!wide) return;
    game.hazards.push({ kind: "ring", owner: "fx", x: o.x, y: o.y, r: 10, maxR: wide, t: 0, dur: 0.35, dmg: 0, hit: [], color: color, thick: 14 });
    game.enemies.forEach(function (e) { if (e !== o && e.st !== "dead" && Math.hypot(e.x - o.x, (e.y - o.y) * 2) < wide) hurtTarget(e, Math.round(dmg * 0.8), null, { big: d.stage >= 5, kb: 0, breakGuard: true, color: color }); });
  }
  function updateDragon(d, dt) {
    var p = game.player, n = game.nest, aim = null;
    d.t += dt; d.recoil -= dt;
    d.flames.forEach(function (f) { f.t += dt; if (f.target) { f.x1 = f.target.x; f.y1 = f.target.y - f.target.z - f.target.def.size * 0.45; } if (!f.done && f.t >= f.dur) { f.done = true; flameHit(d, f); } });
    d.flames = d.flames.filter(function (f) { return f.t < f.dur + 0.22; });
    if (n && !game.over) {
      var bd = 620;
      game.enemies.concat(game.boss && game.boss.st !== "enter" ? [game.boss] : []).forEach(function (e) {
        if (e.st === "dead" || e.x < 30 || e.x > W - 30) return;
        var q = Math.abs(e.x - n.x) + (e.kind === "boss" ? 150 : 0);
        if (q < bd) { bd = q; aim = e; }
      });
      d.cd -= dt;
      if (d.cd <= 0 && aim && game.running) {
        d.facing = aim.x < d.x ? -1 : 1;
        flame(d, aim, aim.x, aim.y - 60, d.big); if (d.big) { shake(10); Sfx.cry(d.stage); }
        Sfx.swing(d.stage >= 3 ? 2 : 0);
        d.shots++; d.big = false; d.cd = d.def.cd;
      }
    } else if (!n) {
      d.puff -= dt;                                         // 보통 미션: 주인공 주먹에 맞춰 불꽃 그림만
      if (p.st === "attack" && p.t < 0.06 && d.puff <= 0 && !game.over) { d.puff = 0.7; d.facing = p.facing; flame(d, null, d.x + d.facing * (150 + d.def.h * 0.8), d.y - d.z + 30, false); }
    }
    var gx = n ? n.x + (aim ? clamp((aim.x - n.x) * 0.3, -150, 150) : 0) : p.x - p.facing * (100 + d.def.h * 0.45);
    var gy = n ? n.y - 46 : p.y - 14, gz = n ? 210 : 200, k = Math.min(1, dt * 3.5);
    if (n && view.portrait) gx = clamp(gx, view.camX + 150, view.camX + view.visW - 150);   // 폰 세로: 큰 용이 화면 밖으로 나가지 않게
    if (Math.abs(gx - d.x) > 30 && d.recoil <= 0) d.facing = gx > d.x ? 1 : -1; else if (d.recoil <= 0 && !aim) d.facing = p.facing;
    d.x += (gx - d.x) * k; d.y += (gy - d.y) * k; d.z += (gz + Math.sin(d.t * 3.2) * 12 - d.z) * k;
    if (d.stage >= 5) { d.trail.unshift([d.x, d.y - d.z]); if (d.trail.length > 14) d.trail.pop(); }
  }
  function drawDragon(g, d, t) {
    var im = image(d.src), h = d.def.h, y = d.y - d.z;
    if (!ready(im)) return;
    var w = h * im.naturalWidth / im.naturalHeight, flap = Math.sin(d.t * 11), rc = d.recoil > 0 ? d.recoil / 0.25 : 0;
    shadow(g, d.x, d.y, h * 0.26);
    function body(src, x, yy, k, a) {
      g.save(); g.translate(x, yy - h / 2); g.scale(d.facing, 1); g.rotate(flap * 0.035 - rc * 0.16); g.scale(k * (1 + rc * 0.1), k * (1 + flap * 0.035)); g.globalAlpha = a;
      g.drawImage(src, -w / 2, -h / 2, w, h); g.restore();
    }
    if (d.stage >= 5) {
      if (!calm()) [13, 7].forEach(function (i, n) { if (d.trail[i]) body(tintOf(im, "#c9a6ff"), d.trail[i][0], d.trail[i][1], 1, 0.16 + n * 0.1); });
      var gr = g.createRadialGradient(d.x, y - h / 2, 10, d.x, y - h / 2, h * 0.8);
      gr.addColorStop(0, "rgba(255,226,120,.6)"); gr.addColorStop(1, "rgba(255,226,120,0)"); g.fillStyle = gr; g.beginPath(); g.arc(d.x, y - h / 2, h * 0.8, 0, Math.PI * 2); g.fill();
    }
    if (d.stage >= 4) body(tintOf(im, "#ffd84a"), d.x, y, 1.045, 0.9);
    body(im, d.x, y, 1, 1);
    if (d.stage >= 5) for (var i = 0; i < 5; i++) { var a = t * 1.6 + i * 1.257; star(g, d.x + Math.cos(a) * h * 0.62, y - h * 0.5 + Math.sin(a) * h * 0.3, 11 + 3 * Math.sin(t * 6 + i), "#ffe98a"); }
  }
  // 불꽃: 단계가 오를수록 굵고, 다 큰 용은 보랏빛 심지가 있다.
  function drawFlames(g, d) {
    var big = [15, 20, 28, 35, 44][d.stage - 1];
    d.flames.forEach(function (f) {
      var k = Math.min(1, f.t / f.dur), r = big * (f.big ? 1.8 : 1), after = f.t - f.dur;
      if (after > 0) {
        g.globalAlpha = Math.max(0, 1 - after / 0.22); g.fillStyle = d.stage >= 5 ? "#e3ccff" : "#ffd36b";
        g.beginPath(); g.arc(f.x1, f.y1, r * (1 + after * 7), 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; return;
      }
      for (var i = 6; i >= 0; i--) {
        var q = Math.max(0, k - i * 0.06), rr = r * (1 - i * 0.12), x = f.x0 + (f.x1 - f.x0) * q, y = f.y0 + (f.y1 - f.y0) * q - Math.sin(q * Math.PI) * 24;
        g.globalAlpha = 0.85 - i * 0.09; g.fillStyle = i > 3 ? "#ff5a2a" : i > 1 ? "#ff9a3c" : d.stage >= 5 ? "#b48cff" : "#ffd84a";
        g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill();
        if (!i) { g.globalAlpha = 1; g.fillStyle = "#fffbe0"; g.beginPath(); g.arc(x, y, rr * 0.5, 0, Math.PI * 2); g.fill(); }
      }
      g.globalAlpha = 1;
    });
  }
  function drawNest(g, n, t) {
    var im = image("art/nest.webp?v=1"), w = 250, sx = n.flash > 0 ? Math.sin(t * 70) * 6 : 0, top = n.y - 150;
    shadow(g, n.x, n.y, 120);
    if (ready(im)) {
      var h = w * im.naturalHeight / im.naturalWidth; top = n.y + 26 - h;
      if (game.over && n.hp <= 0) g.globalAlpha = 0.5;
      g.drawImage(im, n.x - w / 2 + sx, top, w, h);
      if (n.flash > 0) { g.globalAlpha = Math.min(0.8, n.flash * 6); g.drawImage(whiteOf(im), n.x - w / 2 + sx, top, w, h); }
      g.globalAlpha = 1;
    }
    if (n.shield > 0 && (n.shield > 2 || Math.floor(t * 8) % 2)) {
      var pop = Math.max(0.05, popIn((8 - n.shield) / 0.35)), gr = g.createRadialGradient(n.x, n.y - 60, 40, n.x, n.y - 60, 165);
      gr.addColorStop(0, "rgba(150,230,255,.08)"); gr.addColorStop(1, "rgba(120,215,255,.55)");
      g.fillStyle = gr; g.strokeStyle = "#e6fbff"; g.lineWidth = 6; g.beginPath(); g.ellipse(n.x, n.y - 56, 165 * pop, 122 * pop, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    var k = n.hp / n.maxHp;
    bar(g, n.x - 80, top - 26, 160, 16, k, k < 0.35 ? (Math.floor(t * 6) % 2 ? "#ff3b3b" : "#ffb0a0") : "#ffd84a");
    if (n.t < 7 && !game.over) { g.font = "900 26px PlayNunito, PlayRound, system-ui"; g.textAlign = "center"; g.lineWidth = 6; g.strokeStyle = "rgba(0,0,0,.6)"; g.fillStyle = "#fff"; g.strokeText("알을 지켜요!", n.x, top - 40); g.fillText("알을 지켜요!", n.x, top - 40); }
  }
  function drawCrowLane(g, b, t) {
    if (b.st !== "tele" && b.st !== "charge") return;
    var n = game.nest, dir = b.x < n.x ? 1 : -1, len = Math.abs(n.x - b.x) - 70;
    if (len < 20) return;
    var lx = Math.min(b.x, b.x + dir * len);
    g.fillStyle = endFade(g, lx, lx + len, "255,60,60", 0.34 + 0.16 * Math.sin(t * 20), 0.12, 0.12); g.strokeStyle = endFade(g, lx, lx + len, "255,90,90", 1, 0.12, 0.12); g.lineWidth = 5;
    roundRect(g, Math.min(b.x, b.x + dir * len), n.y - 34, len, 68, 34); g.fill(); g.stroke();
    g.fillStyle = "#fff0e8";
    for (var x = 60 + (t * 260) % 90; x < len - 20; x += 90) { var ax = b.x + dir * x; g.beginPath(); g.moveTo(ax + dir * 20, n.y); g.lineTo(ax - dir * 8, n.y - 18); g.lineTo(ax - dir * 8, n.y + 18); g.closePath(); g.fill(); }
  }
  function showNestResult() {
    var n = game.nest, win = game.won, pr = n.prize, k = Dr.of(dragons, state.hero), st = dragonStage(state.hero), row = $("resultStars"), box = $("resultText"), i;
    $("controls").hidden = true;
    row.replaceChildren();
    for (i = 0; i < 3; i++) {
      var s = iconSpan("⭐", i >= pr.stars ? "off" : "");
      s.style.animationDelay = (0.15 + i * 0.25) + "s"; row.appendChild(s);
    }
    $("resultTitle").className = win ? "is-win" : "";
    $("resultTitle").textContent = win ? "둥지를 지켰어요!" : "아깝다! 알을 빼앗겼어요";
    box.replaceChildren();
    var small = document.createElement("span"); small.className = "nest-small";
    function line(text, cls) { var el = document.createElement("span"); el.className = "nest-line" + (cls ? " " + cls : ""); el.textContent = text; box.appendChild(el); return el; }
    if (win) {
      line(n.lv + "단계 · 둥지 힘 " + nestLeft() + "%", "big");
      small.append(line(pr.record ? (pr.best ? "최고 기록! (전에는 " + pr.best + "%)" : "첫 기록이에요!") : "최고 기록은 " + pr.best + "%"));
    } else line("까악은 내가 없는 쪽으로 와요. 빨간 길에 서서 때리면 막을 수 있어요!");
    small.append(line("까악 막기 " + n.blocks + "번 · 용 불꽃 " + game.dragon.shots + "번"));
    var medals = line("", "medals");
    for (i = 1; i <= 5; i++) { medals.appendChild(iconSpan("🏅", (k.medals.indexOf(i) < 0 ? "off" : "") + (pr.medal && i === n.lv ? " fresh" : ""))); }
    if (pr.medal) line(n.lv + "단계 훈장을 받았어요!", "gold");
    else if (win && k.medals.indexOf(n.lv) < 0) line("❓별 문제를 맞히고 이기면 훈장을 받아요!", "gold");
    if (pr.stamp) line("황금 용 도장 +1 (모두 " + k.stamps + "개)", "gold");
    if (st < 5) small.append(line(Dr.leftToday(dragons, state.hero, Dr.dayKey()) ? "먹이를 주면 용이 더 세져요!" : "내일 먹이를 주면 용이 더 커져요!"));
    box.append(small);
    ["resultPrize", "resultWear", "nextBtn", "resultCapsule"].forEach(function (id) { $(id).hidden = true; });
    $("resultDragon").hidden = false;
    paintResultHero(win);
    showScreen("result", true);
    if (win) resultSounds(pr.stars, pr.medal || pr.stamp);
  }

  // 첫 화면의 용 카드
  function petSrc(st, kid) { return "art/dragon/" + (kid || state.hero) + "-" + st + ".webp?v=1"; }   // 0 = 알
  function paintDragon() {
    var kid = state.hero, k = Dr.of(dragons, kid), st = Dr.stage(k.fed), left = Dr.leftToday(dragons, kid, Dr.dayKey());
    var card = $("dragonCard"), next = Dr.STEPS[st];
    card.className = "dragon-card s" + st + (st && !left ? " is-full" : "");
    $("dragonImg").src = petSrc(st); $("dragonNew").hidden = st > 0; $("dragonSay").hidden = true;
    $("dragonBtn").setAttribute("aria-label", st ? "용에게 먹이 주기" : "알 깨우기");
    $("dragonName").textContent = st ? D.HEROES[kid].name + "의 용 " + st + "단계" + (k.stamps ? "  🐲" + k.stamps : "") : "신기한 알이 왔어요!";
    $("dragonHint").textContent = !st ? "톡! 문제를 맞히면 깨어나요" : !left ? "배불러! 내일 또 줘요" : st < 5 ? "먹이 " + (next - k.fed) + "개면 더 커져요. 톡!" : "먹이 주면 첫 불꽃이 커요";
    var food = $("dragonFood"), steps = $("dragonSteps"); food.replaceChildren(); steps.replaceChildren();
    food.hidden = !st;
    for (var i = 0; i < Dr.DAILY; i++) { var f = document.createElement("span"); f.textContent = "🍖"; if (i >= Dr.DAILY - left) f.className = "off"; food.appendChild(f); }
    for (var j = 1; j <= 5; j++) { var im = document.createElement("img"); im.src = petSrc(j); im.alt = ""; im.className = j <= st ? "on" : ""; im.style.height = 22 + j * 5 + "px"; steps.appendChild(im); }
    $("goNest").classList.toggle("is-locked", !st);
    $("goNestText").textContent = st ? "둥지 지키기" + (k.medals.length ? " 🏅" + k.medals.length : "") : "🔒 알을 깨우면 열려요";
    $("nestNew").hidden = !st || k.plays > 0;
  }
  function dragonSay(text) { var el = $("dragonSay"); el.textContent = text; el.hidden = false; replay(el, "pop"); replay($("dragonImg"), "wiggle"); }
  $("dragonBtn").addEventListener("click", function () {
    var kid = state.hero, before = dragonStage(kid), Q = window.GameQuiz, res = null;
    if (dragonBusy) return;
    if (before && !Dr.leftToday(dragons, kid, Dr.dayKey())) { Sfx.press(); dragonSay("배불러! 내일 또 줘"); return; }
    if (!Q || typeof Q.ask !== "function") { dragonSay("지금은 문제를 못 불러와요"); return; }
    dragonBusy = true; Sfx.press();
    var req;
    try {
      if (Q.setKid) Q.setKid(kid);
      req = Q.ask({ kid: kid, voice: !muted, title: before ? "맞히면 용이 먹이를 먹어요!" : "맞히면 알이 깨어나요!",
        theme: { bg: "rgba(27,22,64,.96)", accent: "#ffd84a", button: "#fff6d6", buttonText: "#2a1a5c" },
        onCorrect: function () {
          if (res) return "";
          res = Dr.feed(dragons, kid, Dr.dayKey()); Dr.save(dragons); dragonBusy = "fed";   // 맞힌 순간 먼저 저장
          return before ? "냠냠! 먹이 +1" : "알이 움직여요!";
        } });
    } catch (e) { dragonBusy = false; return; }
    Promise.resolve(req).then(function () {
      dragonBusy = false; paintDragon();
      if (!res || !res.ok) return;
      if (res.stage > res.before) showHatch(res.before, res.stage);
      else { Sfx.coin(); Sfx.cry(res.stage); dragonSay("냠냠! 맛있다!"); }
    }, function () { dragonBusy = false; });
  });
  // 부화·성장 장면: 흔들흔들(1.1초) → 번쩍 → 새 모습. 단추는 다 나온 뒤에만 눌린다.
  function showHatch(before, st) {
    var box = $("hatch"), born = !before;
    $("hatchEgg").src = petSrc(before); $("hatchPet").src = petSrc(st);
    $("hatchTitle").textContent = born ? "아기 용이 태어났어요!" : "용이 자랐어요! " + st + "단계";
    $("hatchText").textContent = born ? "이제 어디든 따라다녀요. 둥지 지키기도 열렸어요!" : "불꽃이 더 세졌어요!";
    box.className = "hatch s" + st; box.hidden = false; $("hatchOk").disabled = true;
    Sfx.warn();
    setTimeout(function () { box.classList.add("is-open"); Sfx.free(); Sfx.gem(); Sfx.cry(st); }, calm() ? 200 : 1100);
    setTimeout(function () { $("hatchOk").disabled = false; Sfx.cheer(); }, calm() ? 700 : 1900);
  }
  $("hatchOk").addEventListener("click", function () { $("hatch").hidden = true; Sfx.press(); replay($("goNest"), "glow"); });
  $("goNest").addEventListener("click", function () {
    if (dragonBusy) return;
    if (!dragonStage(state.hero)) { Sfx.press(); dragonSay("나를 먼저 깨워 줘!"); return; }
    if (Dr.of(dragons, state.hero).plays) { enterMission("nest", 0, this); return; }
    Sfx.press(); $("howDragon").src = petSrc(dragonStage(state.hero)); $("nestHow").hidden = false;   // 처음이면 놀이 방법부터
  });
  $("howGo").addEventListener("click", function () { if (warping) return; enterMission("nest", 0, this); setTimeout(function () { $("nestHow").hidden = true; }, calm() ? 0 : 340); });
  $("howBack").addEventListener("click", function () { Sfx.press(); $("nestHow").hidden = true; });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && !$("home").hidden && !dragonBusy) paintDragon(); });   // 켜 둔 채 날이 바뀌면 먹이 칸도 새로

  // ---------- 반복 ----------
  var last = 0;
  // 영웅·적·보스·닫힌 철창이 공격·필살기 단추 자리로 들어오면 단추를 비치게 한다(누르는 자리는 그대로). 자리는 판·화면 크기가 바뀔 때 한 번 재고, DOM 은 상태가 바뀔 때만 건드린다.
  function clearButtons() {
    if (!view.btn) { var a = $("attackBtn").getBoundingClientRect(), b = $("specialBtn").getBoundingClientRect(); view.btn = { l: b.left, t: Math.min(a.top, b.top) }; }
    var l = view.btn.l + (view.see ? -14 : 0), t = view.btn.t;
    function under(o, half) { return view.ox + (o.x + half) * view.scale > l && view.ox + (o.x - half) * view.scale < view.cw && view.oy + (o.y + 10) * view.scale > t; }
    var over = under(game.player, 55) || under(game.buddy, 45) || !!(game.boss && game.boss.st !== "dead" && under(game.boss, game.boss.def.size * 0.3)) ||
      game.enemies.some(function (e) { return e.st !== "dead" && under(e, e.def.size * 0.3); }) || game.cages.some(function (c) { return !c.freed && Math.abs(c.x - game.player.x) < 260 && under(c, 50); });   // 철창은 때리러 갔을 때만(늘 서 있어서 단추가 내내 흐려지지 않게)
    if (over !== view.see) { view.see = over; $("controls").classList.toggle("is-over", over); }
  }
  function frame(now) {
    var dt = clamp((now - last) / 1000 || 0, 0, 0.05);   // 문제에서 돌아온 직후엔 now 가 last 보다 조금 이를 수 있다(음수면 고리 반지름이 음수가 되어 화면이 멈춘다)
    last = now;
    if (game && game.running && !game.paused) { update(dt); if (game && !game.over) clearButtons(); }
    if (game || !$("home").hidden === false) render();
    if (!$("wardrobe").hidden) renderPreview(now / 1000);
    requestAnimationFrame(frame);
  }

  // ---------- 화면 ----------
  var screens = ["home", "map", "intro", "result", "pause", "wardrobe", "capsule"];
  // 화면이 막 바뀐 0.35초 동안은 단추를 잠근다. 연타하던 손가락이 새로 뜬 단추(다음·미션)를 누르지 않게.
  var freshTimer = 0;
  function guardTaps(id) {
    clearTimeout(freshTimer);
    ["home", "map", "result"].forEach(function (s) { $(s).classList.toggle("is-fresh", s === id); });
    freshTimer = setTimeout(function () { ["home", "map", "result"].forEach(function (s) { $(s).classList.remove("is-fresh"); }); }, 350);
  }
  function showScreen(id, keepGame) {
    if (id) skillVoices.stop();
    guardTaps(id); stopResultSounds();
    screens.forEach(function (s) { $(s).hidden = s !== id; });
    // 화면이 바뀌면(멈춤·결과·지도) 끌던 막대기와 눌린 키를 놓는다.
    resetStick(); keys = {};
    if (!keepGame && id && id !== "pause" && id !== "result" && id !== "intro") {
      cancelQuiz();
      game = null; $("controls").hidden = true;
      stopHeat(); if (bgm) bgm.setTrack("avengers");
    }
    if (id === "home") paintHome();
    if (id === "map") paintMap();
    if (id === "wardrobe") paintWardrobe();
    if (id === "capsule") paintCapsule();
  }
  document.querySelectorAll("[data-go]").forEach(function (b) {
    b.addEventListener("click", function () { showScreen(b.getAttribute("data-go")); });
  });

  function paintStars() {
    ["starCount", "mapStars", "wardrobeStars", "capsuleStars"].forEach(function (id) { $(id).replaceChildren(iconSpan("⭐"), " " + state.stars); });
  }
  // 네 명 중 주인공 한 명, 동료 한 명을 고른다. 주인공을 바꾸면 동료는 짝꿍으로 돌아간다.
  function paintHome() {
    paintStars();
    var pickBox = $("heroPick"), buddyBox = $("buddyPick");
    pickBox.replaceChildren(); buddyBox.replaceChildren();
    D.HERO_ORDER.forEach(function (kid) {
      var def = D.HEROES[kid];
      var card = document.createElement("button");
      card.type = "button"; card.className = "hero-card" + (kid === state.hero ? " is-on" : "");
      card.setAttribute("data-kid", kid);
      card.setAttribute("aria-pressed", String(kid === state.hero));
      var img = document.createElement("img"); img.src = def.poses.idle.src; img.alt = "";
      var name = document.createElement("strong"); name.textContent = def.name;
      var age = document.createElement("small"); age.textContent = def.age + "살";
      card.append(img, name, age);
      card.addEventListener("click", function () {
        if (dragonBusy === "fed") return;             // 방금 맞혔다: 곧 이 영웅의 부화·먹이 장면이 나온다
        if (kid !== state.hero) cancelQuiz();         // 앞 영웅의 알·용 문제는 닫는다
        state.hero = kid; state.buddy = D.BUDDY[kid]; persist(); paintHome(); Sfx.coin();
      });
      pickBox.appendChild(card);
      if (kid === state.hero) return;
      var chip = document.createElement("button");
      chip.type = "button"; chip.className = "buddy-chip" + (kid === other(state.hero) ? " is-on" : "");
      chip.setAttribute("data-kid", kid);
      var face = document.createElement("img"); face.src = def.poses.idle.src; face.alt = "";
      var label = document.createElement("span"); label.textContent = def.name;
      chip.append(face, label);
      chip.addEventListener("click", function () { state.buddy = kid; persist(); paintHome(); Sfx.coin(); });
      buddyBox.appendChild(chip);
    });
    $("buddyNote").textContent = "같이 갈 동료: " + D.HEROES[other(state.hero)].name + " (컴퓨터가 조종해요)";
    $("muteBtn").textContent = muted ? "🔇" : "🔊";
    paintDragon();
  }
  document.querySelectorAll("[data-go], #goMap, #goWardrobe, #goCapsule, #againBtn, #nextBtn, #resumeBtn, #quitBtn").forEach(function (b) {
    b.addEventListener("click", function () { Sfx.press(); });
  });
  $("goMap").addEventListener("click", function () { showScreen("map"); });
  $("goWardrobe").addEventListener("click", function () { wardrobeKid = state.hero; showScreen("wardrobe"); });
  $("goCapsule").addEventListener("click", function () { showScreen("capsule"); });
  $("muteBtn").addEventListener("click", function () {
    muted = !muted;
    if (muted) skillVoices.stop();
    try { localStorage.setItem("mv2_muted", muted ? "1" : "0"); } catch (e) {}
    if (bgm) bgm.setMuted(muted);
    paintHome();
  });

  function paintMap() {
    paintStars();
    var list = $("worldList");
    list.replaceChildren();
    D.WORLDS.forEach(function (w, wi) {
      var card = document.createElement("div");
      card.className = "world";
      card.style.backgroundImage = "url(" + w.bg + ")";
      var open0 = Save.missionOpen(state, D, wi, 0);
      if (!open0) card.classList.add("is-locked");
      var title = document.createElement("h3");
      title.textContent = w.name + (open0 ? "" : " ");
      if (!open0) title.appendChild(iconSpan("🔒"));
      var row = document.createElement("div");
      row.className = "missions";
      D.MISSIONS.forEach(function (m, mi) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "mission-btn";
        var best = state.best[w.id + ":" + m.id] || 0;
        var open = Save.missionOpen(state, D, wi, mi);
        b.disabled = !open;
        b.innerHTML = "";
        var ic = iconSpan(open ? m.icon : "🔒", "m-icon");
        var nm = document.createElement("span"); nm.textContent = m.id === "boss" ? D.BOSSES[w.boss].name : missionInfo(w, m).name;
        var st = document.createElement("span"); st.className = "m-stars"; st.textContent = "★★★".slice(0, best) + "☆☆☆".slice(0, 3 - best);
        b.append(ic, nm, st);
        b.setAttribute("aria-label", w.name + " " + missionInfo(w, m).name + (open ? "" : " 잠김"));
        b.addEventListener("click", function () { enterMission(wi, mi, b); });
        row.appendChild(b);
      });
      card.append(title, row);
      list.appendChild(card);
    });
  }

  function showResult() {
    game.banner = null;                                  // 결과 판이 같은 말을 하니 캔버스 큰 글씨는 지운다
    if (game.nest) { showNestResult(); return; }
    $("resultDragon").hidden = true;
    var rec = Save.recordMission(state, game.world.id, game.mission.id, game.stars);
    state = rec.state;
    // 문제 보너스: 배지 3개를 채운 판을 성공하면 캡슐 별 +1(저장 필드는 그대로, 별 수만 더한다).
    game.quizBonus = game.stars > 0 && game.quizBadges >= 3 && game.quizFirsts > 0 ? 1 : 0;   // 배지 3개 상태로 이번 판에도 한 번에 맞혔어야
    if (game.quizBonus) state.stars += game.quizBonus;
    // 보스 선물: 이길 때마다 아직 없는 선물 조각 하나.
    game.prize = null;
    if (game.boss && game.won) {
      var drop = Save.bossDrop(state, D, game.boss.id);
      state = drop.state; game.prize = drop.item;
    }
    persist();
    $("controls").hidden = true;
    var st = $("resultStars");
    st.replaceChildren();
    for (var i = 0; i < 3; i++) {
      var s = iconSpan("⭐", i >= game.stars ? "off" : "");
      s.style.animationDelay = (0.15 + i * 0.25) + "s";
      st.appendChild(s);
    }
    $("resultTitle").className = game.stars > 0 ? "is-win" : "";
    $("resultTitle").textContent = game.stars > 0 ? "미션 성공!" : "아깝다! 다시 해 볼까?";
    if (game.stars > 0) {
      var total = document.createElement("span"); countUp(total, state.stars - rec.earned - game.quizBonus, state.stars);
      $("resultText").replaceChildren("별 " + rec.earned + "개를 받았어요! (모은 별 ", total, "개)");
    } else $("resultText").textContent = resultHint();
    if (game.quizBonus) {
      var qline = document.createElement("strong"); qline.className = "quiz-bonus"; qline.textContent = "문제 보너스 별 +" + game.quizBonus;
      $("resultText").append(document.createElement("br"), qline);
    }
    var lastWorld = game.worldIndex === D.WORLDS.length - 1;
    if (game.won && game.boss && lastWorld) $("resultTitle").textContent = "멀티버스를 다 구했어요!";
    $("resultPrize").hidden = !game.prize; $("resultWear").hidden = !game.prize;
    if (game.prize) {
      $("resultPrizeIcon").replaceChildren(itemBadge(game.prize, true));
      $("resultPrizeName").textContent = game.boss.def.name + " 선물: " + game.prize.name + "!";
    }
    var next = nextMission();
    $("nextBtn").hidden = !(game.stars > 0 && next);
    $("resultCapsule").hidden = state.stars < D.CAPSULE_COST || Save.capsuleDone(state, D);
    paintResultHero(game.stars > 0);
    showScreen("result", true);
    if (game.stars > 0) resultSounds(game.stars, !!game.prize);
  }
  // 글자만 0.4초 동안 올라간다(저장은 이미 끝났다).
  function countUp(el, from, to) {
    var t0 = performance.now();
    el.textContent = calm() ? to : from;
    if (calm() || from >= to) { el.textContent = to; return; }
    var id = setInterval(function () { var k = clamp((performance.now() - t0 - 450) / 400, 0, 1); el.textContent = Math.round(from + (to - from) * k); if (k >= 1) clearInterval(id); }, 40);
  }
  // 결과 판 위에 올라앉은 내 영웅: 이기면 만세, 지면 주저앉은 영웅과 동료, 둥지에서는 내 용과 함께.
  function paintResultHero(win) {
    var c = $("resultHero"), g = c.getContext("2d"), kid = game.player.kid, pal = game.buddy.kid, pose = win ? "special" : "hurt";
    c.hidden = !ready(image(D.HEROES[kid].poses[pose].src));
    if (c.hidden) return;
    var pet = win && game.nest && game.dragon ? image(game.dragon.src) : null;
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 360, 216); g.translate(0, 36);   // 위 36은 머리 위로 든 무기 자리
    g.save(); g.translate(180, 90); g.scale(1.9, 1);         // 캔버스 안에서 다 풀리는 둥근 빛
    var gr = g.createRadialGradient(0, 0, 4, 0, 0, 88);
    gr.addColorStop(0, win ? "rgba(255,216,90,.8)" : "rgba(150,170,255,.5)"); gr.addColorStop(1, win ? "rgba(255,216,90,0)" : "rgba(150,170,255,0)");
    g.fillStyle = gr; g.fillRect(-94, -90, 188, 180); g.restore();
    function kidAt(k, p, x, h, f) { shadow(g, x, 170, h * 0.24); drawHero(g, k, p, x, 172, h * (D.HEROES[k].scale || 1), f, state.outfit[k], 0.4, {}); }
    if (pet && ready(pet)) {
      var ph = [84, 100, 124, 138, 150][game.dragon.stage - 1], pw = ph * pet.naturalWidth / pet.naturalHeight;
      if (pw > 178) { ph *= 178 / pw; pw = 178; }
      shadow(g, 246, 170, pw * 0.3); g.save(); g.translate(246, 166 - ph / 2); g.scale(-1, 1); g.drawImage(pet, -pw / 2, -ph / 2, pw, ph); g.restore();
      kidAt(kid, pose, 112, 156, 1);
    } else if (!win) { kidAt(pal, "idle", 234, 122, -1); kidAt(kid, pose, 146, 146, 1); }
    else kidAt(kid, pose, 180, 158, 1);
  }
  // 결과 카드: 별이 튀어나올 때마다 도·미·솔, 세 개면 마무리 소리, 보스 선물은 보석 소리.
  var resultTimers = [];
  function resultSounds(stars, prize) {
    function later(sec, f) { resultTimers.push(setTimeout(f, sec * 1000)); }
    for (var i = 0; i < stars; i++) (function (n) { later(0.25 + n * 0.25, function () { Sfx.note([0, 4, 7][n]); }); })(i);
    if (stars >= 3) later(1.02, Sfx.combo);
    if (prize) later(1.35, Sfx.gem);
  }
  function stopResultSounds() { resultTimers.forEach(clearTimeout); resultTimers = []; }
  function resultHint() {
    if (game.boss && game.boss.def.phases) return "빨간 띠가 번쩍이면 위아래로 피해요! 티라노를 용암 분수 위로 꾀어도 좋아요.";
    if (game.world.tip && game.mission.id !== "boss") return game.world.tip;
    if (game.mission.id === "rescue") return "철창을 계속 때리면 열려요. 태오·재이도 같이 도와줘요!";
    if (game.mission.id === "treasure") return "반짝이 20개만 모아도 별을 받아요. 로봇을 물리치면 반짝이가 튀어나와요!";
    return "보스가 벽에 부딪혀 어지러울 때 마구 때려요!";
  }
  function nextMission() {
    var wi = game.worldIndex, mi = game.missionIndex + 1;
    if (mi >= D.MISSIONS.length) { wi++; mi = 0; }
    if (wi >= D.WORLDS.length) return null;
    return Save.missionOpen(state, D, wi, mi) ? [wi, mi] : null;
  }
  $("againBtn").addEventListener("click", function () { if (game.nest) enterMission("nest", 0, this); else enterMission(game.worldIndex, game.missionIndex, this); });
  $("nextBtn").addEventListener("click", function () { var n = nextMission(); if (n) enterMission(n[0], n[1], this); });
  $("resultCapsule").addEventListener("click", function () { showScreen("capsule"); });
  $("resultWear").addEventListener("click", function () {
    var it = game && game.prize; if (!it) return;
    wardrobeKid = state.hero; wardrobeSlot = it.slot;
    state = Save.equip(state, D, wardrobeKid, it.id); persist();
    showScreen("wardrobe");
  });

  function pauseGame() {
    if (!game || !game.running || game.over || game.quizOpen) return;   // 문제 중엔 이미 멈춰 있다
    game.paused = true; $("quitBtn").textContent = game.nest ? "🥚 그만하기" : "🗺️ 그만하기"; showScreen("pause", true);
  }
  $("resumeBtn").addEventListener("click", function () { if (game) { game.paused = false; showScreen(null, true); last = performance.now(); } });
  $("quitBtn").addEventListener("click", function () { showScreen(nestMode() ? "home" : "map"); });   // 둥지는 첫 화면에서 들어오니 첫 화면으로
  document.addEventListener("visibilitychange", function () { if (document.hidden) { stopResultSounds(); pauseGame(); } });

  // ---------- 옷장 ----------
  var wardrobeKid = "jaei", wardrobeSlot = "cape";
  var pctx = $("previewCanvas").getContext("2d");
  function paintWardrobe() {
    paintStars();
    var kidTabs = $("kidTabs");
    kidTabs.replaceChildren();
    D.HERO_ORDER.forEach(function (kid) {
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("data-kid", kid);
      b.textContent = D.HEROES[kid].name;
      b.classList.toggle("is-on", kid === wardrobeKid);
      b.addEventListener("click", function () { wardrobeKid = kid; paintWardrobe(); });
      kidTabs.appendChild(b);
    });
    var tabs = $("slotTabs");
    tabs.replaceChildren();
    D.SLOTS.forEach(function (s) {
      var b = document.createElement("button"); b.type = "button";
      var sn = document.createElement("span"); sn.className = "s-name"; sn.textContent = s.name;
      b.append(sn); b.setAttribute("aria-label", s.name);
      b.classList.toggle("is-on", s.id === wardrobeSlot);
      b.addEventListener("click", function () { wardrobeSlot = s.id; paintWardrobe(); });
      tabs.appendChild(b);
    });
    var grid = $("itemGrid");
    grid.replaceChildren();
    var none = document.createElement("button"); none.type = "button"; none.className = "item";
    none.innerHTML = "<span class='i-none' aria-hidden='true'></span><span>안 입기</span>";
    none.classList.toggle("is-on", !state.outfit[wardrobeKid][wardrobeSlot]);
    none.addEventListener("click", function () { state = Save.equip(state, D, wardrobeKid, null, wardrobeSlot); persist(); paintWardrobe(); });
    grid.appendChild(none);
    D.ITEMS.filter(function (it) { return it.slot === wardrobeSlot; }).forEach(function (it) {
      var owned = state.owned.indexOf(it.id) >= 0;
      var b = document.createElement("button"); b.type = "button"; b.className = "item" + (owned ? "" : " is-locked");
      b.appendChild(itemBadge(it, owned));
      if (owned || it.drop) { var name = document.createElement("span"); name.textContent = owned ? it.name : D.BOSSES[it.drop].name + " 선물"; b.appendChild(name); }
      if (!owned) { b.appendChild(iconSpan("🔒", "i-lock")); b.setAttribute("aria-label", it.drop ? D.BOSSES[it.drop].name + " 선물" : "아직 없는 조각"); }
      b.disabled = !owned;
      b.classList.toggle("is-on", state.outfit[wardrobeKid][wardrobeSlot] === it.id);
      b.addEventListener("click", function () { state = Save.equip(state, D, wardrobeKid, it.id); persist(); Sfx.coin(); paintWardrobe(); });
      grid.appendChild(b);
    });
    $("collectCount").textContent = "모은 조각 " + state.owned.length + " / " + D.ITEMS.length;
  }
  // 조각 그림 한 칸: 망토·무기·마크는 시트, 마스크는 쓰는 모양 그대로, 필살기는 그 색 빛. 없는 조각은 그림자(style.css)로.
  function itemBadge(it, owned) {
    if (!owned && it.drop) { var bi = document.createElement("img"); bi.src = D.BOSSES[it.drop].src; bi.alt = ""; bi.className = "i-boss"; return bi; }
    var c = document.createElement("canvas"), g = c.getContext("2d"), ok = true, i; c.width = c.height = 160; c.className = "i-art" + (it.slot === "emblem" ? " is-badge" : "");
    if (it.slot === "cape") {
      var art = capeArt(it, false); ok = !!art;
      if (ok) g.drawImage(art, 80 - 78 * art.width / art.height, 2, 156 * art.width / art.height, 156);
    } else if (it.slot === "mask") {
      var band = wearArt(it.antenna ? "bug" : "dino"); ok = !!band;
      if (ok && (it.antenna || it.crest)) { i = 148 / band.width; g.drawImage(band, 6, 80 - band.height * i / 2, 148, band.height * i); }
      else { i = it.ears ? 46 : 54; g.translate(80 - i * 0.38, it.ears ? 126 : 84); drawMask(g, it, i); }
    }
    else if (it.slot === "fx") {
      var gr = g.createRadialGradient(80, 80, 0, 80, 80, 78); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.25, tone(it.color, 1)); gr.addColorStop(0.6, tone(it.color, 0.45)); gr.addColorStop(1, tone(it.color, 0));
      g.fillStyle = gr; g.fillRect(0, 0, 160, 160);
      for (i = 0; i < 12; i++) { var a = i * Math.PI / 6 - Math.PI / 2, r = i % 3 ? 48 : 76, q = 0.16; g.beginPath(); g.moveTo(80 + Math.cos(a - q) * 22, 80 + Math.sin(a - q) * 22); g.lineTo(80 + Math.cos(a) * r, 80 + Math.sin(a) * r); g.lineTo(80 + Math.cos(a + q) * 22, 80 + Math.sin(a + q) * 22); g.closePath(); g.fill(); }
      g.fillStyle = "#fff"; g.beginPath(); g.arc(80, 80, 19, 0, Math.PI * 2); g.fill();
    } else ok = gearCell(g, it.slot, gearIndex(it), 4, 4, 152, 152);
    if (ok) return c;
    var sw = document.createElement("span");              // 시트를 못 받았으면 예전 모양
    if (it.icon) { sw.className = "i-icon"; sw.textContent = it.icon; return sw; }
    sw.className = "swatch"; sw.style.background = it.color === "rainbow" ? "linear-gradient(135deg,#ff5e7a,#ffe45c,#5ee07a,#58b8ff,#9b5cff)"
      : it.color === "lava" ? "linear-gradient(180deg,#ffd84a,#ff7a2f 45%,#b8231a)" : it.color;
    return sw;
  }
  function renderPreview(t) {
    var c = $("previewCanvas");
    pctx.setTransform(1, 0, 0, 1, 0, 0);
    pctx.clearRect(0, 0, c.width, c.height);
    var grd = pctx.createRadialGradient(260, 340, 30, 260, 340, 258);
    grd.addColorStop(0, "rgba(255,207,74,0.35)"); grd.addColorStop(1, "rgba(255,207,74,0)");
    pctx.fillStyle = grd; pctx.fillRect(0, 0, c.width, c.height);
    pctx.save(); pctx.translate(260, 584); pctx.scale(1, 0.15);   // 발밑 받침 빛
    grd = pctx.createRadialGradient(0, 0, 20, 0, 0, 230); grd.addColorStop(0, "rgba(255,240,170,0.95)"); grd.addColorStop(0.55, "rgba(255,207,74,0.55)"); grd.addColorStop(0.8, "rgba(185,156,255,0.5)"); grd.addColorStop(1, "rgba(185,156,255,0)");
    pctx.fillStyle = grd; pctx.beginPath(); pctx.arc(0, 0, 230, 0, Math.PI * 2); pctx.fill(); pctx.restore();
    pctx.fillStyle = "rgba(40,20,70,0.45)"; pctx.beginPath(); pctx.ellipse(260, 586, 112, 15, 0, 0, Math.PI * 2); pctx.fill();
    drawHero(pctx, wardrobeKid, "idle", 260, 588, 540 * Math.min(1, (D.HEROES[wardrobeKid].scale || 1) / 1.06), 1, state.outfit[wardrobeKid], t, { mv: { dx: 0, rot: 0, sy: calm() ? 1 : 1.0075 + 0.0075 * Math.sin(t * Math.PI) } });
  }

  // ---------- 캡슐 ----------
  var lastPrize = null;
  function paintCapsule() {
    paintStars();
    $("capsulePrize").hidden = true; $("wearPrize").hidden = true;
    $("capsuleBall").className = "capsule";
    var done = Save.capsuleDone(state, D);
    $("openCapsule").disabled = done || state.stars < D.CAPSULE_COST;
    $("capsuleHint").textContent = done ? "모든 조각을 다 모았어요!" : state.stars < D.CAPSULE_COST
      ? "별이 " + (D.CAPSULE_COST - state.stars) + "개 더 있으면 열 수 있어요. 미션을 깨요!" : "별 3개로 새 꾸미기 조각이 나와요!";
  }
  // 뽑은 조각을 지금 영웅이 입은 모습으로 한 번 그린다(저장된 옷차림은 안 바뀐다). 그림을 못 받았으면 예전 아이콘.
  function prizeView(it) {
    var kid = state.hero, pose = it.slot === "fx" ? "special" : "idle", outfit = Object.assign({}, state.outfit[kid]);
    if (!ready(image(D.HEROES[kid].poses[pose].src))) return itemBadge(it, true);
    var c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 520; c.height = 620; c.className = "prize-wear";
    outfit[it.slot] = it.id;
    if (it.slot === "fx") { var gr = g.createRadialGradient(260, 340, 20, 260, 340, 255); gr.addColorStop(0, it.color + "ee"); gr.addColorStop(1, it.color + "00"); g.fillStyle = gr; g.fillRect(0, 0, 520, 620); }
    drawHero(g, kid, pose, 260, 600, 500 * Math.min(1, (D.HEROES[kid].scale || 1) / 1.06), 1, outfit, 0, {});
    if (!it.icon) return c;
    var box = document.createElement("span"), chip = itemBadge(it, true); box.className = "prize-both"; chip.className = "prize-chip" + (it.slot === "weapon" ? " is-left" : ""); box.append(c, chip);
    return box;
  }
  $("openCapsule").addEventListener("click", function () {
    var res = Save.openCapsule(state, D);
    if (!res.item) { paintCapsule(); return; }
    state = res.state; persist(); lastPrize = res.item;
    $("openCapsule").disabled = true;
    var ball = $("capsuleBall");
    ball.className = "capsule is-shaking"; Sfx.warn();
    setTimeout(function () {
      ball.className = "capsule is-open"; Sfx.free();
      $("prizeIcon").replaceChildren(prizeView(lastPrize));
      $("prizeName").textContent = lastPrize.name + "!";
      $("capsulePrize").hidden = false; $("wearPrize").hidden = false;
      $("capsuleHint").textContent = "새 조각이에요! 옷장에서 입혀 봐요.";
      paintStars();
      setTimeout(function () { $("openCapsule").disabled = state.stars < D.CAPSULE_COST || Save.capsuleDone(state, D); }, 400);
    }, 1050);
  });
  $("wearPrize").addEventListener("click", function () {
    if (!lastPrize) return;
    wardrobeKid = state.hero; wardrobeSlot = lastPrize.slot;
    state = Save.equip(state, D, wardrobeKid, lastPrize.id); persist();
    showScreen("wardrobe");
  });

  // ---------- 시작 ----------
  preload();
  showScreen("home");
  requestAnimationFrame(frame);

  // 점검용: 자동 브라우저 검사에서 상태를 읽고 미션을 바로 시작한다.
  window.__MV = {
    get state() { return state; }, get game() { return game; }, data: D,
    start: startMission, setState: function (s) { state = Save.normalise(s, D); persist(); showScreen("home"); },
    // 내 용 점검: 먹이 수를 넣고(다음 화면부터 반영) 저장값을 읽는다.
    dragon: { get: function () { return Dr.load(); }, stage: function (kid) { return dragonStage(kid || state.hero); },
      setFed: function (n, kid) { var k = Dr.of(dragons, kid || state.hero); k.fed = n; dragons.kids[kid || state.hero] = k; Dr.save(dragons); if (!$("home").hidden) paintDragon(); },
      set: function (rec, kid) { dragons = Dr.normalise({ v: 1, kids: Object.assign({}, dragons.kids, (function (o) { o[kid || state.hero] = rec; return o; })({})) }); Dr.save(dragons); if (!$("home").hidden) paintDragon(); },
      nest: function () { startMission("nest", 0); } },
    vent: function (x, y, warn) { if (game) spawnVent(x, y, warn); },
    // ? 별 끄고 켜기(자동 검사는 기본으로 꺼짐): __MV.quiz(false) / __MV.quiz(true) / __MV.quiz() -> 지금 켜졌는지
    quiz: function (on) { if (on !== undefined) { quizForce = on === null ? null : !!on; if (!quizReady()) cancelQuiz(); } return quizReady(); },
    quizStar: function (x, y) { if (game) { game.quizMade = Math.min(game.quizMade, 1); spawnQuizStar(x, y); } },
    step: function (sec) { for (var i = 0; i < sec * 60; i++) { if (game && game.running && !game.paused) update(1 / 60); } },
    // 화면 배치 점검: 글자 판 영역(px), 주인공 크기(px), 땅 아래 끝(px) 등
    layout: function () {
      var L = hudLayout(), u = view.phone ? view.hudU : view.scale;
      var hx = view.phone ? view.safe.l : view.ox, hy = view.phone ? view.safe.t : Math.min(view.oy, 0);
      var box = function (l, t, r, b) { return { l: hx + l * u, t: hy + t * u, r: hx + r * u, b: hy + b * u }; };
      var left = box(16, 14, quizReady() ? 424 : 336, 94), parts = [left, box(L.tx - 40, 12, L.tx + 40, L.ty + 12)];
      if (game && game.mission.id !== "boss") parts.push(box(L.gx - 95, L.gy - 30, L.gx + 95, L.gy + 8));
      if (game && game.boss) parts.push(box(L.cx - L.bw / 2, L.bny - 24, L.cx + L.bw / 2, L.bby + 24));
      if (quizReady()) parts.push(box(L.tagX, L.tagY - 20, L.tagX + 230, L.tagY + 6));
      var hud = parts.reduce(function (a, c) { return { l: Math.min(a.l, c.l), t: Math.min(a.t, c.t), r: Math.max(a.r, c.r), b: Math.max(a.b, c.b) }; });
      return { phone: view.phone, portrait: view.portrait, scale: view.scale, hudU: u, hud: hud, hudLeft: left, hudFont: 22 * u,
        heroPx: game ? heroHeight(game.player.kid) * view.scale : 0, groundBottom: view.oy + GROUND_BOTTOM * view.scale,
        camX: view.camX, visW: view.visW || W, parts: parts };
    }
  };
})();
