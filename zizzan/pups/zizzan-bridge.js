/* ZIZZAN bridge: loaded first in every game's index.html by tools/build-app.mjs.
 * - Shares the ZIZZAN home settings with the game (age, sound) without changing game code.
 * - Adds a small floating home button that goes back to the ZIZZAN home (../index.html).
 * Script tag attributes (set by the build):
 *   data-game  game id (parade | pups | time-defenders)
 *   data-show  CSS selector; the home button shows only while it matches (empty = always)
 *   data-pos   "tl" (top-left, default) | "tr" | "bl" | "br"
 * Games may also use window.ZIZZAN: { age, sound, goHome(), hideHome(bool), earn(rightAnswers) }.
 */
/* 12-10 대표님 "아이패드에서 피자퍼레이드 나이를 눌렀는데 반응이 없어": iPadOS 15 이하 사파리에는 canvas roundRect 가 없다.
 * 퍼레이드는 시작할 때 roundRect 로 그림을 미리 만들어서, 없으면 거기서 스크립트가 멈추고 나이 버튼에 손이 안 붙었다.
 * 세 게임 모두 이 파일을 먼저 읽으므로 여기서 한 번 채운다(있는 기기에서는 아무것도 안 함). */
(function () {
  if (typeof CanvasRenderingContext2D === "undefined" || CanvasRenderingContext2D.prototype.roundRect) return;
  function roundRect(x, y, w, h, r) {
    var rr = Array.isArray(r) ? r : [r === undefined ? 0 : r];
    var tl = +(rr[0] && rr[0].x !== undefined ? rr[0].x : rr[0]) || 0;
    var tr = rr.length > 1 ? +rr[1] || 0 : tl, br = rr.length > 2 ? +rr[2] || 0 : tl, bl = rr.length > 3 ? +rr[3] || 0 : tr;
    if (rr.length === 2) { br = tl; bl = tr; }
    if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    var k = Math.min(1, w / Math.max(1e-6, Math.max(tl + tr, bl + br)), h / Math.max(1e-6, Math.max(tl + bl, tr + br)));
    tl *= k; tr *= k; br *= k; bl *= k;
    this.moveTo(x + tl, y);
    this.lineTo(x + w - tr, y); this.arcTo(x + w, y, x + w, y + tr, tr);
    this.lineTo(x + w, y + h - br); this.arcTo(x + w, y + h, x + w - br, y + h, br);
    this.lineTo(x + bl, y + h); this.arcTo(x, y + h, x, y + h - bl, bl);
    this.lineTo(x, y + tl); this.arcTo(x, y, x + tl, y, tl);
    this.closePath();
  }
  CanvasRenderingContext2D.prototype.roundRect = roundRect;
  if (typeof Path2D !== "undefined" && !Path2D.prototype.roundRect) Path2D.prototype.roundRect = roundRect;
})();
(function () {
  "use strict";
  var me = document.currentScript;
  var GAME = (me && me.getAttribute("data-game")) || "";
  var SHOW = (me && me.getAttribute("data-show")) || "";
  var POS = (me && me.getAttribute("data-pos")) || "tl";
  var HOME = "../index.html";
  /* 12-18: iPhone/iPad Safari only shows :active (the button press look) once the page has a touchstart listener. */
  document.addEventListener("touchstart", function () {}, { passive: true });

  // An absent key is null. Keep repeated read failures distinct from a new save.
  function get(k) { try { return medalValue(k) ?? null; } catch (e) {} }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function saveSame(k, before, value) {
    if (before === undefined || get(k) !== before) return false;
    if (value === null) { try { localStorage.removeItem(k); } catch (e) {} }
    else if (before !== value) set(k, value);
    return get(k) === value;
  }

  var age = parseInt(get("zizzan:age"), 10);
  if (age === 5) age = 6; else if (age === 13) age = 12;   /* 12-15: ages 6-12 */
  if (!(age >= 6 && age <= 12)) age = null;
  var soundOn = get("zizzan:sound") !== "0";

  /* Per-game keys. A value is written only when the ZIZZAN setting changed since the last
     launch of that game, so a choice made inside the game is kept until the home setting changes. */
  var MAP = {
    parade: {
      age: function (a) { return [["tp_age_app", String(a)]]; }
    },
    pups: {
      age: function (a) {
        var tier = a <= 6 ? 0 : a <= 9 ? 1 : 2;           /* Rookie 5-6 · Ace 7-9 · Turbo 10+ */
        return [["plane_tier_v1", String(tier)], ["plane_age_v1", String(Math.min(10, Math.max(5, a)))]];
      },
      sound: function (on) { return [["plane_sound_v1", on ? "1" : "0"]]; }
    },
    "time-defenders": {   /* 12-04: home age was not passed on (a 5-year-old got "10 groups of 10") */
      age: function (a) { return [["td_age_v1", String(a)]]; }
    }
  };
  var m = MAP[GAME] || {};
  function sync(kind, value, fn, tag) {
    if (!fn || value === null) return;
    var mark = "zizzan:bridged:" + GAME + ":" + kind, now = String(value) + (tag || "");
    if (get(mark) === now) return;
    var pairs = fn(value);
    for (var i = 0; i < pairs.length; i++) set(pairs[i][0], pairs[i][1]);
    set(mark, now);
  }
  sync("age", age, m.age);
  sync("sound", soundOn, m.sound);
  /* 12-14 one math level for every game: zizzan:level = curriculum step 1-19. Top Pups and Pizza Defenders move it (their
     quiz climbs when sums get easy and drops when they get hard); the parent screen can set it. Parade and Number Fetch
     have no curriculum steps, so they get the matching age / tier. Written only when the level changed since that game's
     last launch, so a choice made inside a game (or a new age on the home screen) still holds until the level moves. */
  function ageForLv(l) { return l <= 2 ? 5 : l <= 4 ? 6 : l <= 10 ? 7 : l <= 14 ? 8 : 9; }
  var LVTOP = 27;   // 12-16 steps 20-27 (grades 4-6, game-only: Curriculum.UPPER) open for home ages 10-12; the quiz caps them by age
  var lvl = parseInt(get("zizzan:level"), 10); if (!(lvl >= 1 && lvl <= LVTOP)) lvl = null;
  /* 12-16 Parade only: steps 17/18/19 open ages 10/11/12 (its upper-grade stage-2 sums), never past the home age.
     The mark gets ":age" only then, so a save already synced at step 19 as age 9 is applied once more on re-entry,
     and a choice made inside Parade at the same step is still kept afterwards. */
  function paradeAge(l) { return Math.max(ageForLv(l), Math.min(l - 7, age || 9)); }
  var paradeTag = GAME === "parade" && lvl && paradeAge(lvl) > 9 ? ":" + paradeAge(lvl) : "";
  MAP.parade.level = function (l) { return [["tp_age_app", String(paradeAge(l))]]; };
  MAP.pups.level = function (l) { return [["plane_tier_v1", String(age >= 10 || l > 14 ? 2 : age >= 7 || l > 4 ? 1 : 0)], ["plane_age_v1", String(age || ageForLv(l))]]; };
  MAP["time-defenders"].level = function (l) { return [["td_age_v1", String(Math.max(age || 0, ageForLv(l)))]]; };
  // Reapply the updated age bands once to older saves, without touching solved work.
  var bandTag = GAME === "parade" ? paradeTag : ":bands2:" + (age || 0);
  sync("level", lvl, m.level, bandTag);

  /* Sound off: route all Web Audio to a silent node and keep media elements muted.
     Works for games that have no own sound switch. */
  if (!soundOn) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      var Muted = function () {
        var ctx = new (Function.prototype.bind.apply(AC, [null].concat([].slice.call(arguments))))();
        try {
          var g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination);
          Object.defineProperty(ctx, "destination", { value: g, configurable: true });
        } catch (e) {}
        return ctx;
      };
      Muted.prototype = AC.prototype;
      window.AudioContext = Muted;
      if (window.webkitAudioContext) window.webkitAudioContext = Muted;
    }
    if (window.HTMLMediaElement) {
      var play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { this.muted = true; return play.apply(this, arguments); };
    }
  }

  // Display names only. IDs still select the pilot, abilities, outfit and save slot.
  var nicknames = Object.create(null);
  var puppyNamesKO = ["올리브","도우","로니","체다"];
  function nickname(value, name, id) {
    if (typeof value !== "string") return "";
    var text = value.replace(/[^A-Za-z\uAC00-\uD7A3 ]/g, "").replace(/\s+/g, " ").trim().slice(0, 12);
    return text === name || text === puppyNamesKO[id] ? "" : text;
  }
  try {
    var savedPups = JSON.parse(get("zizzan:mypup:v1"))?.pups;
    ["Olive", "Dough", "Roni", "Cheddar"].forEach(function (name, i) {
      var text = nickname(savedPups?.[i]?.name, name, i);
      if (text) nicknames[name.toLowerCase()] = text;
    });
  } catch (_) {}
  var hidden = false;
  window.ZIZZAN = {
    nicknames: nicknames,
    age: age, sound: soundOn, game: GAME, thinkTime: get("zizzan:thinkTime") !== "0",
    goHome: function () { location.href = HOME; },
    hideHome: function (h) { hidden = !!h; update(); },
    earn: earn,
    wear: wear,
    logAnswer: logAnswer,
    logRun: logRun,
    ops: ops,
    settle: settle,
    takeBuff: takeBuff,
    level: level,
    noteLevel: noteLevel,
    practice: practice,
    slices: slices,
    badges: badges,
    skills: SKILL,
    wearAs: function (id) { FORCE = id !== undefined && id !== null; FORCE_ID = id || ""; },   /* QA / preview: same outfit on every pup; wearAs(null) = per-pup again */
    setWear: setWear,
    wearMap: wearMap,
  };

  /* ---------- 12-07 outfits in every game ----------
     The outfit bought in the Closet (or Parade's shop) = tp_acc_app. Games call
       ZIZZAN.wear(ctx, img, x, y, w, h, "back")   before drawing the pup sprite, and
       ZIZZAN.wear(ctx, img, x, y, w, h, "front")  after it,
     with the sprite's draw rect in the current transform. The pup's head is found once per sprite from its
     alpha (top opaque rows), so any front-facing pup picture works without hand-tuned numbers. */
  var OUTFIT = get("tp_acc_app") || "", OUT_IMG = null;
  /* [layer, size, centre y]: head items = size x head width, centre at headTop + y x head width;
     back items = size x sprite width, centre at y x sprite height */
  var FIT = { cap: ["front", 0.95, 0.12], headphones: ["front", 1.2, 0.42], ninja: ["front", 0.92, 0.2], viking: ["front", 1.05, 0.1],
    helmet: ["front", 1.3, 0.5], crown: ["front", 0.72, -0.08], cape: ["back", 0.95, 0.58], wings: ["back", 1.55, 0.45],
    /* 12-11 topping hats: won in Pizza Defenders, worn in every game */
    pepperoni: ["front", 1.0, 0.1], mushroom: ["front", 1.05, 0.06], olive: ["front", 1.0, 0.22], cheese: ["front", 0.95, 0.08], pineapple: ["front", 0.8, -0.2], tomato: ["front", 0.95, 0.1] };
  if (OUTFIT && FIT[OUTFIT]) { OUT_IMG = new Image(); OUT_IMG.src = "../parade/art/g/acc_" + OUTFIT + ".webp"; }
  /* 12-14 token loop stage C: each pup wears its own outfit. zizzan:wear = {0: Olive, 1: Dough, 2: Roni, 3: Cheddar} -> outfit id.
     The pup is read from the sprite file name (dog_olive_1, olivehero, hero_olive ...); unknown sprites use the active pup.
     Before the first per-pup choice, every pup wears the old shared outfit (tp_acc_app). Parade's lead pup is the active
     pup, so tp_acc_app is kept = the active pup's outfit (Parade reads that key). */
  var FORCE_ID = "", WEARK = "zizzan:wear", PUPN = ["olive", "dough", "roni", "cheddar"], FORCE = false, ACC_IMG = {};
  function activePup() {
    var raw = get("zizzan:pack:v1:active"), v = parseInt(raw, 10);
    return raw === undefined ? null : v >= 0 && v < 4 ? v : 0;
  }
  /* 12-17 which pup grows from this answer: the pup that is out if the kid adopted it, else the kid's own pup.
     Before, a Pup Club buddy that was never adopted took the answers and the kid's pup stopped growing in all three
     games without a word (found by review, reproduced: 5 right answers, own pup +0, no chip). */
  function growPup(a) {
    if (a === null) return null;
    try { var s = JSON.parse(get("zizzan:mypup:v1") || "null"), ps = s && s.pups;
      if (ps && typeof ps === "object" && !(ps[a] && typeof ps[a] === "object") && ps[s.cur] && typeof ps[s.cur] === "object") return +s.cur; } catch (e) {}
    return a;
  }
  var WM = null;   // cached: wear() runs every frame
  function savedWear(raw) {
    if (raw === null) {
      var old = get("tp_acc_app");
      if (old !== undefined) return { 0: old || "", 1: old || "", 2: old || "", 3: old || "" };
    }
    try { var m = JSON.parse(raw); if (runMap(m)) return m; } catch (e) {}
  }
  function wearMap() { return WM || (WM = savedWear(get(WEARK)) || {}); }
  window.addEventListener("storage", function (e) { if (!e.key || e.key === WEARK || e.key === "tp_acc_app") WM = null; });
  function setWear(pup, id) {
    // Never turn a temporary display fallback into a replacement for every pup's outfit.
    var raw = get(WEARK), m = savedWear(raw);
    if (!m) return;
    m[pup] = id || "";
    if (!saveSame(WEARK, raw, JSON.stringify(m))) return;
    WM = m;
    if (pup === activePup()) set("tp_acc_app", id || "");
  }
  if (GAME === "parade") {
    var worn = get(WEARK), outfits = worn && savedWear(worn);
    var wearing = outfits && activePup();
    if (outfits && wearing !== null) set("tp_acc_app", outfits[wearing] || "");
  }
  function pupOf(img) {
    var s = String((img && (img.currentSrc || img.src || (img.dataset && img.dataset.pup))) || "").toLowerCase();
    for (var i = 0; i < 4; i++) if (s.indexOf(PUPN[i]) >= 0) return i;
    return -1;
  }
  function accImg(id) {
    if (!id || !FIT[id]) return null;
    if (!ACC_IMG[id]) { ACC_IMG[id] = new Image(); ACC_IMG[id].src = "../parade/art/g/acc_" + id + ".webp"; }
    return ACC_IMG[id];
  }
  var HEAD = typeof WeakMap === "function" ? new WeakMap() : null;
  function headOf(img) {
    var h = HEAD && HEAD.get(img); if (h) return h;
    h = { cx: 0.5, top: 0, w: 0.4 };
    try {
      var W = 96, H = Math.max(1, Math.round(96 * img.height / img.width)), c = document.createElement("canvas"); c.width = W; c.height = H;
      var x = c.getContext("2d"); x.drawImage(img, 0, 0, W, H); var d = x.getImageData(0, 0, W, H).data, top = -1;
      for (var yy = 0; yy < H && top < 0; yy++) for (var xx = 0; xx < W; xx++) if (d[(yy * W + xx) * 4 + 3] > 120) { top = yy; break; }
      if (top >= 0) {
        var row = Math.min(H - 1, top + Math.round(H * 0.14)), a = -1, b = -1;
        for (xx = 0; xx < W; xx++) if (d[(row * W + xx) * 4 + 3] > 120) { if (a < 0) a = xx; b = xx; }
        if (a >= 0) h = { cx: (a + b) / 2 / W, top: top / H, w: Math.max(0.18, (b - a) / W) };
      }
    } catch (e) {}
    if (HEAD) HEAD.set(img, h);
    return h;
  }
  function wear(ctx, img, x, y, w, h, layer, pup) {
    var OUTFIT, OUT_IMG;
    if (FORCE) { OUTFIT = FORCE_ID; OUT_IMG = accImg(OUTFIT); }
    else { var p = typeof pup === "string" ? pupOf({ src: pup }) : pup >= 0 && pup < 4 ? pup : pupOf(img); if (p < 0) p = pupOf(img); if (p < 0) p = activePup(); OUTFIT = wearMap()[p] || ""; OUT_IMG = accImg(OUTFIT); }
    if (!OUT_IMG || !OUT_IMG.complete || !OUT_IMG.naturalWidth || !img || !img.width) return;
    var f = FIT[OUTFIT]; if (f[0] !== layer) return;
    var ar = OUT_IMG.naturalHeight / OUT_IMG.naturalWidth, ow, cx, cy;
    if (layer === "back") { ow = w * f[1]; cx = x + w / 2; cy = y + h * f[2]; }
    else { var hd = headOf(img), hw = hd.w * w; ow = hw * f[1]; cx = x + hd.cx * w; cy = y + hd.top * h + hw * f[2]; }
    if(TOPPINGS.indexOf(OUTFIT)>=0 && !matchMedia("(prefers-reduced-motion: reduce)").matches){
      const step=performance.now()*.006;
      ctx.save();ctx.translate(cx,cy-Math.abs(Math.sin(step))*ow*.084);ctx.rotate(.12*Math.sin(step*.83));
      ctx.drawImage(OUT_IMG,-ow/2,-ow*ar/2,ow,ow*ar);ctx.restore();
    }else ctx.drawImage(OUT_IMG, cx - ow / 2, cy - ow * ar / 2, ow, ow * ar);
  }

  /* ---------- 12-07 shared rewards: one bone bank + sticker pages for all three games ----------
     Bank = Pizza Parade's app-edition coin key, so bones from any game buy the same pup outfits
     (Parade shop or ZIZZAN home Closet). Parade pays its own bones; Pups and Time Defenders call
     ZIZZAN.earn(rightAnswers) on their end screen. */
  var BANK = "tp_coin_app";
  var PAGE = {   /* sticker ids; pictures and names live in home.js */
    pups: ["olivehero", "ronihero", "cheddarhero", "doughhero", "squirrelboss", "snowking", "boss", "cat", "tornado", "dryer", "cloud", "zig"],
    "time-defenders": ["hero_olive", "hero_roni", "hero_cheddar", "hero_dough", "owl", "boss", "troll", "slime", "ghost", "imp", "bat", "shell"]
  };
  var STK_SRC = { pups: "art/", "time-defenders": "art/" };
  /* ---------- 12-07 parent report data (stays on this device) ----------
     zizzan:log  = last 800 answers [{d: day, g: game, q: question text, k: add|sub|mul|div|other, ok: 1 first try / 0}]
     zizzan:runs = { day: { game: runs } } */
  /* 12-08 practice ops chosen on the parent screen: zizzan:ops = "add,sub,mul,div" subset.
     ops() -> null when all four (games run as usual), else {add:1, mul:1, ...}; games then only ask those. */
  var knownOps;
  function ops() {
    var v = get("zizzan:ops");
    if (v !== undefined) knownOps = v; else v = knownOps;
    if (!v) return null;
    var m = {}, n = 0; v.split(",").forEach(function (k) { if (/^(add|sub|mul|div)$/.test(k) && !m[k]) { m[k] = 1; n++; } });
    return n && n < 4 ? m : null;
  }
  function kindOf(q) { return /[×*]/.test(q) ? "mul" : /÷/.test(q) ? "div" : /[−-]/.test(q) ? "sub" : /\+/.test(q) ? "add" : "other"; }
  var historyWarned = false;
  function saveWarning(ko, en) {
    var warning = document.createElement("div");
    warning.className = "zz-toast zz-chase"; warning.setAttribute("role", "status");
    warning.textContent = document.documentElement.lang === "ko" ? ko : en;
    show(warning, 2600);
  }
  function appendAnswer(row) {
    var key = "zizzan:log";
    try {
      var raw = medalValue(key), rows = JSON.parse(raw ?? "[]");
      if (!Array.isArray(rows)) {
        // Only a legacy empty object is safe to initialize.
        if (!rows || typeof rows !== "object" || Object.keys(rows).length) return;
        rows = [];
      }
      // Check before trimming. One damaged row must not displace a healthy answer.
      if (!rows.every(window.ZPlacement?.validLogRow || (r => answerDate(r) !== undefined))) return;
      rows.push(row);
      if (rows.length > 800) rows = rows.slice(-800);
      var value = JSON.stringify(rows);
      // Retry only an unchanged snapshot. Never replay growth, rewards or a confirmed append.
      for (var i = 0; i < 2; i++) {
        if (medalValue(key) !== raw) return;
        set(key, value);
        var stored = medalValue(key);
        if (stored === value) return rows;
        if (stored !== raw) return;
      }
    } catch (e) {}
  }
  function logAnswer(a) {
    // An unattended gate can score in the game but tells us nothing about the child's maths.
    if (!a || (GAME === "parade" && a.moved === false)) return;
    runN++;
    if (a.ok) { runFT++; runOk++; }
    var hot = streakStep(!!a.ok);   // first-try right answers in a row, kept all day
    var prompt = String(a?.q || "").replace(/□/g, "?"), en = a?.en || prompt;
    // The quiz also labels fraction bars as division. Its actual division sign is ÷.
    var kind = !a?.k || (a.k === "div" && prompt.includes("/")) ? kindOf(prompt) : a.k;
    // Keep the old English lookup key and the original wording for Korean review.
    if (GAME !== "parade" && (!a.ok || (!a.en && /[가-힣]/.test(prompt)))) {
      var misses = "zizzan:misses", saved = false;
      var keep = !a.ok && en && en.length <= 110 && Number.isInteger(a.a) && a.a >= 0;
      // Retry the queue operation independently of the answer, streak and practice credit.
      for (var attempt = 0; attempt < 2; attempt++) try {
        var before = localStorage.getItem(misses), M = JSON.parse(before ?? "[]");
        if (!Array.isArray(M) || M.some(m => !m || typeof m.d !== "string" || typeof m.q !== "string" ||
          !m.q.trim() || !Number.isSafeInteger(m.a) || m.a < 0)) break;
        if (!a.en) en = M.find(m => m.ko === prompt && (!Number.isSafeInteger(a.a) || m.a === a.a))?.q || prompt;
        if (!keep) break;
        var prior = M.find(m => m.a === a.a && m.q === en && typeof m.ko === "string" && m.ko);
        var translated = prompt && prompt !== en ? prompt : prior?.ko;
        M = M.filter(m => m.a !== a.a || m.q !== en && m.q !== prompt);
        var c = Array.isArray(a.c) ? a.c.filter(Number.isFinite).slice(0, 4) : [];
        M.push({ d: today(), q: en, ko: translated?.slice(0, 110),
          a: a.a, c: c, l: a.lv | 0, g: GAME, k: kind, model: a.model });
        var value = JSON.stringify(M.slice(-40));
        if (before === value) { saved = true; break; }
        if (localStorage.getItem(misses) !== before) continue;
        localStorage.setItem(misses, value);
        if (localStorage.getItem(misses) === value) { saved = true; break; }
      } catch (e) {}
      if (keep && !saved && document.body) saveWarning("복습 목록에 안 보일 수 있어요.", "This may not appear in Review.");
    }
    /* 12-16 my pup grows on first-try right answers only (mypup.js p.ok). A pup from before this rule keeps what it had
       (p.kept, same sum as mypup.js keepOld; done here too because a game page does not load mypup.js). Runs before
       ZPack.record so the old count does not include this answer twice. */
    // Resolve the buddy once for this answer. An unread selection must never credit pup zero.
    var buddy = window.ZPack ? ZPack.active(null) : activePup(), gid = growPup(buddy);
    if (gid !== null && window.ZPack) {
      try {
        var source = get("zizzan:mypup:v1"), gs = JSON.parse(source || "null"), gp = gs && gs.pups && gs.pups[gid], dirty = false;
        if (gp && typeof gp === "object") {
          if (!gp.fx) {
            var old = ZPack.read(gid, true);
            if (!old) buddy = gid = null;   // Never freeze an incomplete total into a legacy save.
            else { gp.kept = Math.max(0, old.total - (gp.base | 0)) + (gp.extra | 0); gp.ok = 0; gp.fx = 1; dirty = true; }
          }
          var grew = gid !== null && a.ok && (gp.ok | 0) < 999999;
          if (grew) { gp.ok = (gp.ok | 0) + 1; dirty = true; }
          if (dirty && saveSame("zizzan:mypup:v1", source, JSON.stringify(gs)) && grew) runGrown++;
        }
      } catch (e) {}
    }
    if (a.ok) window.ZBook?.answer(true);
    // Award practice even after a retry. Results and rerenders pay nothing extra.
    if (window.ZPack && ZPack.record(GAME, buddy) && btn && ZPack.read(buddy).fresh) {
      btn.classList.add("zz-earned");
      btn.setAttribute("aria-label",document.documentElement?.lang==="ko"?"ZIZZAN 홈, 강아지 보상 도착":"ZIZZAN home, new pup reward");
    }
    /* 12-16 Parade practice badges (mypup.js): a right gate pick counts for the pup that is out, kept with that pup for
       ever. Wrong picks take nothing away. A game may pass moved:false for a right-by-standing-still pick to leave it out. */
    if (GAME === "parade" && a.ok && gid !== null) {
      try {
        var ms = JSON.parse(get("zizzan:mypup:v1") || "null"), mp0 = ms && ms.pups && ms.pups[gid];
        if (mp0 && typeof mp0 === "object") { mp0.pp = Math.min(999999, (mp0.pp | 0) + 1); set("zizzan:mypup:v1", JSON.stringify(ms)); }
      } catch (e) {}
    }
    try { if (gid !== null) window.ZGrowth?.answer(gid, GAME, { ...a, en: en, k: kind }); } catch (e) {}   // 12-17 a damaged journal must not stop the answer log below
    try {
      var row = { d: today(), g: GAME, q: prompt.slice(0, 40), k: kind, ok: a.ok ? 1 : 0, h: window.ZGrowth?.keyOf?.(en) };
      if (a.filtered) row.filtered = 1;
      if (!a.ok && Number.isSafeInteger(a.pick) && a.pick >= 0) row.w = a.pick;   // the first wrong pick, for the parent report (slips.js)
      if (GAME !== "parade" && a.moved !== false && Number.isInteger(a.lv) && a.lv >= 1 && a.lv <= LVTOP) row.l = a.lv;
      var L = appendAnswer(row);
      if (!L) {
        if (document.body && !historyWarned && !(keep && !saved)) {
          historyWarned = true;
          var warn = function () { saveWarning("답이 저장되지 않았을 수 있어요.", "Answer may not be saved."); };
          if (hot) setTimeout(warn, 2100); else warn();
        }
        return;
      }
      historyWarned = false;
      // The latest ten answers form a moving window. A right answer may replace an earlier right one.
      if (a.ok && row.l && !badges()[row.l]) {
        var mp = medalAt(stepRows(L), row.l);
        if (mp.ok >= 9) checkBadges(medalHistory()).forEach(function (lv, i) { runMedal++; scheduleNotice(function () { badgeToast(lv); }, 400 + i * 4200); });
        else if ((mp.ok === 7 || mp.ok === 8) && !hot) chaseToast(row.l, mp, false);   // a streak toast owns the bottom spot
      }
    } catch (e) {}
  }
  // Run dates accept the same calendar spellings as dated answers. Keep the original storage keys.
  function runDate(day) { return answerDate({ d: day, ok: 0 }); }
  function runMap(v) { return v && typeof v === "object" && !Array.isArray(v); }
  // A failed append must not let every following game reuse yesterday's or an earlier tier.
  var runUnconfirmed = false;
  function logRun() {
    runUnconfirmed = true;
    try {
      var key = "zizzan:runs", raw = medalValue(key), R = JSON.parse(raw ?? "{}");
      if (!runMap(R)) return;
      var days = Object.keys(R), dates = days.map(runDate), d = today(), date = runDate(d);
      if (date === undefined || days.some((k,i) => dates[i] === undefined || !runMap(R[k]) ||
        Object.values(R[k]).some(n => !Number.isSafeInteger(n) || n < 0))) return;
      var target = R[d] ? d : days[dates.indexOf(date)];
      if (!target) {
        // Rotate only on a new day. Several keys can belong to one calendar day.
        if (new Set(dates).size >= 60) days.forEach((k,i) => { if (dates[i] === dates[0]) delete R[k]; });
        target = d;
        R[target] = {};
      }
      var count = (R[target][GAME] ?? 0) + 1;
      if (!Number.isSafeInteger(count)) return;
      R[target][GAME] = count;
      var value = JSON.stringify(R);
      // Retry the same value only if the original snapshot is still present.
      for (var i = 0; i < 2; i++) {
        if (medalValue(key) !== raw) return;
        set(key, value);
        var stored = medalValue(key);
        if (stored === value) runUnconfirmed = false;
        if (stored !== raw) return;
      }
    } catch (e) {}
  }
  /* 12-11 Pizza Defenders -> toppings: a game with 2+ right answers saves one new topping (6 in all).
     Each topping is a hat in the shared closet (tp_accs_app = owned outfits), so it can be worn in Parade, Pups and Pizza Defenders. */
  var TOPPINGS = ["pepperoni", "mushroom", "olive", "cheese", "pineapple", "tomato"];
  function earnItem(key, ids) {
    var raw = get(key);
    try {
      var own = raw === null ? [] : JSON.parse(raw);
      if (!Array.isArray(own)) return null;
      var left = ids.filter(function (x) { return own.indexOf(x) < 0; });
      if (!left.length) return null;
      var item = left[Math.floor(Math.random() * left.length)];
      own.push(item);
      return saveSame(key, raw, JSON.stringify(own)) ? item : null;
    } catch (e) { return null; }
  }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }

  /* ---------- 12-14 token loop, stage A (review/plan_1214/선순환_계획.md v3) ----------
     - Every finished run with 1+ right answer = 1 pizza slice (+1 more for 8+ right). Slices are baked in the Pizza Lounge.
     - Bones per run by today's run number across all games: runs 1-3 full, 4-5 half, 6+ none ("Pups are full!").
     - Pups / Pizza Defenders: first-try answers pay 2 bones, answers found after a retry pay 1.
     - Cheer slot (zizzan:buff): the pup fed a pizza in the Lounge cheers in the next run of its game. */
  var SLICES = "zizzan:slices", BUFF = "zizzan:buff", SLICE_MAX = 6, runFT = 0;
  /* ---------- 12-14 stage B (v2, same day): the RIGHT level pays, not the hardest ----------
     - "Just right" run: 4+ answers and 60-90% right on the first try = bones x1.25. Too easy or too hard = x1.
       (v1 paid harder levels more, which made picking an older age pay; dropped.)
     - Level up: the shared level (zizzan:level) passes its best ever = +10 bones per new step.
     - Every 5 first-try answers in a row = +3 bones.
     - Skill badge: the last 10 answers at a curriculum level, 9+ right first try = badge + 30 bones (once, not halved). */
  var runMedal = 0, BADGES = "zizzan:badges", BADGE_BONES = 30, runN = 0, runOk = 0, runGrown = 0, runUp = 0, streak = 0, runStreak = 0, LEVEL = "zizzan:level";
  function level() { var v = parseInt(get(LEVEL), 10); return v >= 1 && v <= LVTOP ? v : 0; }
  /* First shared-level placement is not growth: pups adopted while the level was empty (start 0) start from it, once.
     Pups with a positive start, and every other field, stay untouched. */
  function seedPupStart(lv) {
    try {
      var raw = get("zizzan:mypup:v1"); if (!raw) return;
      var s = JSON.parse(raw), ps = s && typeof s === "object" ? s.pups : null, hit = false;
      if (!ps || typeof ps !== "object") return;
      Object.keys(ps).forEach(function (k) {
        var p = ps[k];
        if (p && typeof p === "object" && p.start === 0) { p.start = lv; hit = true; }
      });
      if (hit) set("zizzan:mypup:v1", JSON.stringify(s));
    } catch (e) {}
  }
  /* Called by the quiz after each answer with its level before and after. The shared level follows the quiz only when the
     quiz was at the shared level (a game clamped to an easier tier must not drag it down). */
  function noteLevel(before, after, placing) {
    if (!Number.isInteger(after) || after < 1 || after > LVTOP) return;
    try {
      var raw = medalValue(LEVEL) ?? null, cur = Number(raw);
      if (raw !== null && (!/^\d+$/.test(raw) || cur > LVTOP)) return;
      if (cur && (after === before || cur !== before)) return;
      // With a shared check, only completing it or a parent choice sets the first step.
      if (!cur && window.ZPlacement?.answer) return;
      if ((medalValue(LEVEL) ?? null) !== raw) return;
      set(LEVEL, String(after));
      if (medalValue(LEVEL) !== String(after)) return;
    } catch (e) { return; }
    if (!cur) seedPupStart(before >= 1 && before <= LVTOP && before % 1 === 0 ? before : after);
    try {
      var key = LEVEL + "Best", previous = medalValue(key) ?? null, best = Number(previous);
      if ((previous === null || /^\d+$/.test(previous)) && after > best && (medalValue(key) ?? null) === previous) {
        set(key, String(after));
        if (best && !placing && after > before && medalValue(key) === String(after)) runUp++;
      }
    } catch (e) {}
    if (cur && !placing && after > before && level() === after) {
      try { window.ZGrowth?.celebrateStep?.(before, after); } catch (e) {}
    }
  }
  var SKILL = ["", "Make 5", "Make 9", "Add & take to 9", "Make 10", "Numbers to 100", "Teen sums", "Two-digit + one",
    "Tens & two-digit", "Carry over 10", "Borrow from 10", "Two-digit carry", "Two-digit borrow", "Times 2·3·4·5",
    "Times 6·7·8·9", "Three-digit sums", "Sharing ÷", "Two-digit × one", "Remainders", "Fractions & big numbers",
    /* 12-19 대표님 "추천안대로": steps 20-27 (grades 4-6) earn medals too (10-12 year olds had none). Same names as home.js UPSK. */
    "Two-digit × and ÷", "Fraction & decimal sums", "Order of operations", "Factors & multiples", "Unlike fractions",
    "Fraction & decimal ×, averages", "Fraction & decimal ÷, percent", "Ratios"];
  // Cached pages can still load a placement script without the shared checks.
  function answerDate(r) {
    if (!r || (r.ok !== 0 && r.ok !== 1) || typeof r.d !== "string" || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(r.d)) return;
    var p = r.d.split("-").map(Number), date = new Date(Date.UTC(p[0], p[1]-1, p[2]));
    if (date.getUTCFullYear() === p[0] && date.getUTCMonth()+1 === p[1] && date.getUTCDate() === p[2]) return +date;
  }
  function stepRows(rows) {
    if (typeof window.ZPlacement?.stepRows === "function") return window.ZPlacement.stepRows(rows);
    // Older game pages may have cached placement.js before it exposed stepRows.
    if (!Array.isArray(rows)) return [];
    var now = new Date(), limit = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return rows.slice(-800).filter(function (r) {
      return answerDate(r) <= limit && r.moved !== false && Number.isInteger(r.l) && r.l >= 1 && r.l <= LVTOP &&
        ["village","tryout","wish","pups","time-defenders"].includes(r.g);
    });
  }
  function medalValue(key) {
    try { return localStorage.getItem(key); } catch (e) { return localStorage.getItem(key); }
  }
  function medalHistory() {
    try { return stepRows(JSON.parse(medalValue("zizzan:log"))); } catch (e) { return []; }
  }
  function badgeMap(raw) {
    var b = raw === null ? {} : JSON.parse(raw);
    return b && typeof b === "object" && !Array.isArray(b) ? b : null;
  }
  function badges() { try { return badgeMap(medalValue(BADGES)) || {}; } catch (e) { return {}; } }
  function checkBadges(L) {
    if (L.length < 9) return [];
    try {
      var saved = medalValue(BADGES), own = badgeMap(saved), got = [];
      if (!own) return [];
      for (var lv = 1; lv < SKILL.length; lv++) {
        if (!own[lv] && medalAt(L, lv).ok >= 9) { own[lv] = today(); got.push(lv); }
      }
      if (!got.length) return [];
      return creditBones(BADGE_BONES * got.length, BADGES, saved, JSON.stringify(own)) ? got : [];
    } catch (e) { return []; }
  }
  function countValue(raw) {
    if (raw === null) return 0;
    if (/^\d+$/.test(raw) && Number.isSafeInteger(+raw)) return +raw;
  }
  // The existing medal check also protects streak, weekly and end-of-run credits.
  // Save a one-time receipt before paying. Do not roll it back on an unknown outcome.
  // true = confirmed, null = not written, false = outcome unknown. Only a definite failure frees a bonus.
  function creditBones(amount, key, saved, updated) {
    var before = get(BANK), balance = countValue(before) + amount;
    if (!Number.isSafeInteger(balance) || (key && get(key) !== saved) || get(BANK) !== before) return null;
    if (key) {
      set(key, updated);
      // The receipt may already be stored. Recheck a brief outage without replaying either write.
      var receipt = get(key);
      if (receipt === undefined) receipt = get(key);
      if (receipt !== updated) return null;
      var held = get(BANK);
      if (held === undefined && get(key) === updated) held = get(BANK);
      if (held !== before) return null;
    }
    set(BANK, String(balance));
    var after = get(BANK);
    if (after === String(balance)) return true;
    if (key && after === before && get(key) === updated) {
      if (saved === null) { try { localStorage.removeItem(key); } catch (e) {} }
      else set(key, saved);
    }
    return after === before ? null : false;
  }
  function medalAt(L, lv) {
    var last = L.filter(function (r) { return r.l === lv; }).slice(-10);
    return { n: last.length, ok: last.reduce(function (s, r) { return s + r.ok; }, 0) };
  }
  function nearMedal(L) {
    var own = badges(), best = null;
    for (var lv = 1; lv < SKILL.length; lv++) {
      if (own[lv]) continue;
      var mp = medalAt(L, lv);
      if (mp.ok >= 7 && mp.ok < 9 && (!best || mp.ok > best.ok)) best = { lv: lv, ok: mp.ok, n: mp.n };
    }
    return best;
  }
  /* 12-18 gentle practice plan (advice only, writes nothing): target 75-85% right on the first try.
     Window = today's last 8 logged first tries at the shared level or one step under it (Parade / unlevelled games: that
     game's own rows), inside the parent's ops choice. The quiz still owns climbing and dropping (zizzan:level); this only says
     how much help to show and whether to practise one step easier for now. zizzan:level / levelBest are never touched, so
     earned levels and the parent's choice stay. help 0 none · 1 hint (2 misses in a row or under 75%) · 2 more help and one
     step easier (3 in a row or under 60%). ready = full window at 85%+ (a climb before that is early).
     Kept free of outer names so tests/practice.test.cjs can run this block alone. */
  /*practice:start*/
  function practicePlan(L, o) {
    o = o || {};
    var top = o.top || 27, cap = o.schoolTop || Math.min(top, o.age >= 12 ? 27 : o.age === 11 ? 25 : o.age === 10 ? 22 : o.age ? 19 : top);   // steps 20+ are for home ages 10-12
    var set = o.level >= 1 && o.level <= top ? o.level | 0 : 0, cur = Math.min(set, cap);
    // Only strip a leading zero from a two-digit component, as in the weekly report.
    var dayKey = d => typeof d === "string" ? d.replace(/-0(?=\d(?:-|$))/g,"-") : "";
    var day = dayKey(o.day);
    var w = (Array.isArray(L) ? L : []).filter(function (r) {
      if (!r || !day || (r.d !== day && dayKey(r.d) !== day) || r.moved === false || (r.ok !== 0 && r.ok !== 1)) return false;
      if (o.ops && (typeof r.k !== "string" || !Object.hasOwn(o.ops,r.k) || !o.ops[r.k])) return false;
      return cur ? r.l === cur || (cur > 1 && r.l === cur - 1) : r.g === o.game && !r.l;
    }).slice(-8);
    var n = w.length, ok = 0, run = 0, i;
    for (i = 0; i < n; i++) if (w[i].ok) ok++;
    for (i = n - 1; i >= 0 && !w[i].ok; i--) run++;
    var rate = n ? ok / n : null;
    var help = run >= 3 || (n >= 6 && rate < 0.6) ? 2 : run >= 2 || (n >= 4 && rate < 0.75) ? 1 : 0;
    return { level: help === 2 && cur > 1 ? cur - 1 : cur, help: help, ready: n >= 8 && rate >= 0.85,
      n: n, rate: rate, misses: run, earned: Math.max(o.best | 0, set) };
  }
  /*practice:end*/
  function practice() {
    var L = []; try { L = JSON.parse(get("zizzan:log") || "[]"); } catch (e) {}
    return practicePlan(L, { level: GAME === "parade" ? 0 : level(), best: parseInt(get(LEVEL + "Best"), 10) || 0, age: age, game: GAME, day: today(), ops: ops(), top: LVTOP, schoolTop: Math.max(window.ZPlacement?.band()?.top||0,level()) });
  }
  /* 12-15 cycle 8 Streak Fever (Gemini pick): the 5-in-a-row bonus existed but was invisible.
     zizzan:streak {d, n}: right first tries in a row, carried across runs the same day (wrong answer or new day = 0).
     Every 5th: +5 bones paid at once (so quitting the run cannot lose it), scaled like the run bones (4th-5th game half,
     6th+ none), and a small toast at the bottom. Wrong answers show nothing. */
  // Gemini review: runsToday() only grows at the end of a run, so quitting runs early could farm streak bones past the
  // daily run tiers -> streak bones also stop at STREAK_DAY a day (p = paid today).
  var STREAK = "zizzan:streak", STREAK_BONES = 5, STREAK_DAY = 30;
  function streakRow() {
    var raw = get(STREAK), day = today();
    if (raw === null) return { raw, d: day, n: 0, p: 0 };
    try {
      var s = JSON.parse(raw), date = runDate(s?.d);
      if (date === undefined || !Number.isSafeInteger(s.n) || s.n < 0 ||
        (s.p !== undefined && (!Number.isSafeInteger(s.p) || s.p < 0))) return;
      return date === runDate(day) ? { raw, d: day, n: s.n, p: s.p || 0 } : { raw, d: day, n: 0, p: 0 };
    } catch (e) {}
  }
  function streakPay(s) {   // the run being played = runs logged + 1
    if (!s) return 0;
    var count = runsToday();
    if (count === undefined) return 0;
    var k = count + 1, left = Math.max(0, STREAK_DAY - s.p);
    return Math.min(left, Math.round(STREAK_BONES * (k <= 3 ? 1 : k <= 5 ? 0.5 : 0)));
  }
  function streakStep(ok) {
    var s = streakRow();
    if (!s) return 0;
    var n = ok ? s.n + 1 : 0, pay = n && !(n % 5) ? streakPay(s) : 0;
    if (!Number.isSafeInteger(n)) return 0;
    if (pay && !creditBones(pay, STREAK, s.raw, JSON.stringify({ d: s.d, n, p: s.p + pay }))) pay = 0;
    if (!pay && !saveSame(STREAK, s.raw, JSON.stringify({ d: s.d, n, p: s.p }))) return 0;
    if (!n || n % 5) return 0;
    runStreak += pay;
    streakToast(n, pay, false);
    return n;
  }
  // Parade keeps its pup count at the bottom, so its toast sits in the sky.
  function chase() { return " zz-chase" + (GAME === "parade" ? " zz-high" : ""); }
  function streakToast(n, pay, end) {
    toastCss();
    var t = document.createElement("div"); t.className = "zz-toast zz-badge" + (end ? "" : chase()); t.setAttribute("role", "status");
    var need = 5 - n % 5;
    var ko = document.documentElement.lang === "ko";
    var title = ko ? n + "문제 연속 정답!" : n + " in a row!";
    var note = ko ? (end ? need + "문제 더 맞히면 뼈다귀 +" + pay : pay ? "뼈다귀 +" + pay : "잘하고 있어요!") :
      (end ? need + " more for +" + pay + " bones" : pay ? "+" + pay + " bones" : "keep going!");
    t.innerHTML = '<span class="b">🔥</span><span>' + title + '</span><small>' + note + '</small>';
    show(t, end ? 3600 : 1800);
  }
  function chaseToast(lv, progress, end) {
    toastCss();
    var ko = document.documentElement.lang === "ko";
    var t = document.createElement("div"); t.className = "zz-toast zz-badge zz-medal" + (end ? "" : chase()); t.setAttribute("role", "status");
    t.innerHTML = '<span class="b">🏅</span><span>' + (ko ? lv + "단계 · 첫 시도 " : "Step " + lv + " · First try ") +
      progress.ok + "/" + progress.n + "</span><small>" + (ko ? "목표 9개" : "Goal 9") + "</small>";
    show(t, end ? 3600 : 1800);
  }
  function badgeToast(lv) {
    var t = document.createElement("div"); t.className = "zz-toast zz-badge"; t.setAttribute("role", "status");
    var ko = document.documentElement.lang === "ko";
    t.innerHTML = '<span class="b">🏅</span><span>' + (ko ? lv + "단계 메달" : "Step " + lv + " medal") +
      '</span><small><img src="../village/bone.webp" alt="' + (ko ? "뼈다귀" : "bones") + '" style="height:1em;width:auto;vertical-align:-.15em">+' + BADGE_BONES + "</small>";
    show(t, 3800);
  }
  var CHEER = {
    0: { name: "Olive", game: "parade", pic: "olive_sit", text: "+3 pups!" },
    1: { name: "Dough", game: "time-defenders", pic: "dough_wag", text: "+1 cake!" },
    2: { name: "Roni", game: "pups", pic: "roni_nip", text: "+1 heart!" },
    3: { name: "Cheddar", game: "*", pic: "cheddar_sit", text: "bones x1.2!" }
  };
  function slices() { return Math.max(0, parseInt(get(SLICES), 10) || 0); }
  function runsToday() {
    if (runUnconfirmed) return;
    try {
      var R = JSON.parse(medalValue("zizzan:runs") ?? "{}"), date = runDate(today()), n = 0;
      if (!runMap(R)) return;
      for (var day of Object.keys(R)) if (runDate(day) === date) {
        if (!runMap(R[day])) return;
        for (var count of Object.values(R[day])) {
          if (!Number.isSafeInteger(count) || count < 0) return;
          n += count;
        }
      }
      return n;
    } catch (e) {}
  }
  function buff(raw) { try { var b = JSON.parse(raw); return b && CHEER[b.pup] ? b : null; } catch (e) { return null; } }
  /* 12-14 cycle 6 pizza recipes (zizzan:buff.r): mushroom = stronger cheer (takeBuff returns 2), pineapple = 2 games
     (left: 2), golden cheese = a second pup cheers too (also), pepperoni = +5 bones after the cheered run. */
  var runRecipe = "";
  function useBuff(raw, b, who) {
    if (who === b.pup) {
      if (b.left > 1) b.left--;
      else if (b.also != null && CHEER[b.also]) { b.pup = b.also; delete b.also; b.left = 1; }
      else b = null;
    } else delete b.also;
    // A full store can still allow removals. Reserve Cheddar with a write first,
    // so a failed payment does not silently delete the last cheer.
    var next = b ? JSON.stringify(b) : who === 3 ? "null" : null;
    return saveSame(BUFF, raw, next) ? { raw, next } : null;
  }
  function takeBuff(game) {
    notices = [];
    if (clearNotice) clearNotice();
    // Every game calls this once when a run starts (Parade newGame, Pups play, TD realm start): a fresh run starts counting
    // here, so a run quit without a result screen does not carry its streak / level weight into the next one (12-14 Gemini review).
    runFT = runN = runOk = runGrown = runUp = streak = runStreak = runMedal = 0;
    runRecipe = "";
    var raw = get(BUFF), b = buff(raw); if (!b) return false;
    var who = CHEER[b.pup].game === game ? b.pup : b.also != null && CHEER[b.also] && CHEER[b.also].game === game ? b.also : -1;
    if (who < 0 || !useBuff(raw, b, who)) return false;
    runRecipe = b.r || "";
    scheduleNotice(function () { cheer(who); }, 900);
    return runRecipe === "mushroom" ? 2 : 1;
  }
  /* Called once per run after logRun(). base = the game's own bones for this run. opts.bank=false: the game saves the bones itself. */
  function settle(base, right, opts) {
    return settleRun(base, right, opts, runsToday());
  }
  function settleRun(base, right, opts, n, firstRun) {
    opts = opts || {};
    var rate = runN ? runOk / runN : 0, zone = runN >= 4 && rate >= 0.6 && rate <= 0.9, mult = zone ? 1.25 : 1,
      up = runUp * 10, paid = runStreak, extra = up;   // streak bones were already paid as they happened (streakStep)
    var solved = runGrown;   // Only show growth credited to a known pup.
    runN = runOk = runGrown = runUp = streak = runStreak = 0;
    var tier = n <= 3 ? 1 : n <= 5 ? 0.5 : 0, bones = Math.round((Math.max(0, base) * mult + extra) * tier), cheddar = false;
    var beforeBuff = get(BUFF), b = buff(beforeBuff), receipt;
    var usingCheer = b && (b.pup === 3 || b.also === 3) && bones > 0;
    var beforeBank = usingCheer && opts.bank !== false ? get(BANK) : null;
    if (usingCheer) {
      if (countValue(beforeBank) !== undefined) receipt = useBuff(beforeBuff, b, 3);
      if (receipt) { bones = Math.round(bones * (b.r === "mushroom" ? 1.3 : 1.2)); cheddar = true; runRecipe = b.r || ""; }
    }
    if (runRecipe === "pepperoni" && tier > 0) bones += 5;
    runRecipe = "";
    var credit = opts.bank !== false && bones > 0 ? creditBones(bones) : true;
    var creditFailed = !credit;
    if (creditFailed) {
      // Restore only this payment's reservations, before an independent weekly credit changes the balance.
      if (credit === null) {
        if (receipt) saveSame(BUFF, receipt.next, receipt.raw);
        if (firstRun) saveSame(firstRun.key, firstRun.date, firstRun.last);
      }
      bones = up = 0; cheddar = false;
    } else if (receipt?.next === "null") saveSame(BUFF, "null", null);
    var raw = right >= 1 && tier > 0 ? (right >= 8 ? 2 : 1) : 0, shelf = get(SLICES), have = countValue(shelf);
    var got = have === undefined ? 0 : Math.max(0, Math.min(raw, SLICE_MAX - have));
    // A blocked shelf does not mean it is full. Only verified overflow can be shared.
    var shared = have === undefined ? 0 : shareSlices(raw - got), week = weekBonus(right);
    if (got && !saveSame(SLICES, shelf, String(have + got))) got = 0;
    var history = medalHistory(), won = checkBadges(history);
    var r = { bones: bones, slices: got, tier: tier, cheddar: cheddar, mult: mult, zone: zone, up: up, streak: paid, badges: won, shared: shared, week: week };
    if (n === undefined) r.runUnknown = true;
    if (creditFailed) r.creditFailed = true;
    if (opts.toast) queueReceipt(null, false, null, null, r, opts.delay || 1200);
    if (cheddar) scheduleNotice(function () { cheer(3); }, (opts.delay || 1200) + 1800);
    won.forEach(function (lv, i) { scheduleNotice(function () { badgeToast(lv); }, (opts.delay || 1200) + (cheddar ? 5400 : 1800) + i * 4200); });
    var medalRun = won.length || runMedal, near = medalRun ? null : nearMedal(history); runMedal = 0;
    if (near) scheduleNotice(function () { chaseToast(near.lv, near, true); }, (opts.delay || 1200) + (cheddar ? 5400 : 3800));
    else if (!medalRun) { var row = streakRow(), sn = row?.n || 0, np = streakPay(row); if (sn % 5 >= 3 && np) scheduleNotice(function () { streakToast(sn, np, true); }, (opts.delay || 1200) + (cheddar ? 5400 : 3800)); }   // next run's payout
    r.near = near;
    pupChip(solved, (opts.delay || 1200) + 3900 + won.length * 4200);   // after the bones toast and any medal toasts (same spot)
    return r;
  }
  /* 12-19 대표님 "추천안대로" (review/econ_1219/MEETING_RESULT.md, Codex x Gemini x Muse):
     - A full slice shelf no longer throws slices away: they go to the village pals, every 2 shared = 1 Dog Book star treat.
     - Week goal: math on 3 different days of a week (Mon-Sun, any run with 1+ right) = +150 bones once. Not a streak:
       missing a day loses nothing, and the count starts fresh each Monday. */
  var SHARED = "zizzan:shared", WEEK = "zizzan:week", WEEK_BONES = 150;
  function shareSlices(n) {
    if (!(n > 0)) return 0;
    // The Dog Book accepts at most 99 treats per call. Keep any backlog.
    var raw = get(SHARED), tot = countValue(raw) + n, st = Math.min(99, Math.floor(tot / 2));
    if (!Number.isSafeInteger(tot)) return 0;
    if (st && window.ZBook?.treat) {
      var remainder = String(tot - st * 2);
      if (!saveSame(SHARED, raw, remainder)) return 0;
      var granted = window.ZBook.treat(st);
      if (granted) return n;
      if (granted === null) return 0;   // Unknown result: a refund could pay the same pair twice.
      raw = remainder;
    }
    return saveSame(SHARED, raw, String(tot)) ? n : 0;
  }
  function weekId() { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function weekBonus(right) {
    if (!(right >= 1)) return 0;
    var raw = get(WEEK), w, monday = weekId();
    if (raw !== null) {
      try { w = JSON.parse(raw); } catch (e) { return 0; }
      if (runDate(w?.w) === undefined || !Array.isArray(w.days) || w.days.some(d => runDate(d) === undefined)) return 0;
    }
    if (!w || runDate(w.w) !== runDate(monday)) w = { w: monday, days: [], paid: 0 };
    var days = new Set(w.days.map(runDate)), day = today();
    if (!days.has(runDate(day))) { days.add(runDate(day)); w.days.push(day); }
    if (!w.paid && days.size >= 3 && creditBones(WEEK_BONES, WEEK, raw, JSON.stringify({ ...w, paid: 1 }))) return WEEK_BONES;
    saveSame(WEEK, raw, JSON.stringify(w));
    return 0;
  }
  /* 12-16 the game endings never mentioned the kid's own pup (a full play-through grew it up unseen). After every run:
     "Roni +23 · 7 more to Junior", a chip that can be tapped to go and see the pup (home opens the village).
     Sums are counted as mypup.js counts them: right on the first try with this pup out (p.kept + p.ok). */
  function pupMessage(path, p, total, news, ko) {
    if (news) return ko ? "새 소식이 있어요!" : "See what’s new!";
    if (path.stage === 0) {
      var left = Math.max(1, 30 - total);
      return ko ? "어린이까지 " + left + "문제" : left + " more to Junior";
    }
    if (path.stage === 1) {
      if (total < 300) return total + (ko ? " / 300문제 해결" : " / 300 to Grown");
      var more = Math.max(1, 60 - (p.pp | 0));
      return ko ? "수학 " + path.growLevel + "단계 또는 퍼레이드 정답 " + more + "개 더" :
        "Reach Step " + path.growLevel + " or get " + more + " more right in Parade";
    }
    if (!ko) return path.title + " · " + path.hint;
    var titles = ["다 큰","스카우트","레인저","캡틴","챔피언","레전드"];
    var next = titles[path.rank + 1], count = path.goal - path.points;
    var hint = path.rank === 5 ? "아기 강아지 가르치기" : count > 0 ? next + "까지 새 문제 " + count + "개" :
      path.learn > path.rank ? "내일은 " + next + "!" : "새 유형 도전 또는 복습";
    return titles[path.rank] + " · " + hint;
  }
  function pupChip(n, delay) {
    if (!(n > 0) || !window.ZPack) return;
    var s = null; try { s = JSON.parse(get("zizzan:mypup:v1")); } catch (e) {}
    var id = growPup(ZPack.active(null)), p = id !== null && s && s.pups && s.pups[id];
    if (!p || typeof p !== "object" || !CHEER[id] || !window.ZGrowth) return;
    try { window.ZGrowth.refresh(); } catch (e) {}   // the level may have moved after the last answer was counted
    var tot = p.fx ? (p.kept | 0) + (p.ok | 0) : Math.max(0, ZPack.read(id).total - (p.base | 0)) + (p.extra | 0);
    var path; try { path = window.ZGrowth.view(id); } catch (e) { return; }
    var news = path.stage > (p.seen|0) || path.rank > Math.max(p.rank|0,p.journal?.legacy||0);
    var ko = document.documentElement?.lang === "ko";
    var msg = pupMessage(path, p, tot, news, ko);
    var file = ["olive", "dough", "roni", "cheddar"][id], pic = path.stage === 0 ? "mypup/" + file + "_baby" : path.stage === 1 ? "mypup/" + file + "_junior" : CHEER[id].pic;   // 12-17 by stage, not by sums
    scheduleNotice(function () {
      toastCss();
      var t = document.createElement("button"); t.type = "button"; t.className = "zz-toast zz-pup" + (news ? " zz-news" : "");
      var im = document.createElement("img"); im.alt = ""; im.src = "../village/" + pic + ".webp"; im.onerror = function () { im.onerror = null; im.src = "../village/" + CHEER[id].pic + ".webp"; };
      var name = nickname(p.name, CHEER[id].name, id) || (ko ? puppyNamesKO[id] : CHEER[id].name);
      var a = document.createElement("span"), label = document.createElement("b"), count = document.createElement("span");
      label.className = "zz-name"; label.textContent = name;
      count.textContent = " +" + n;
      a.appendChild(label); a.appendChild(count);
      var b = document.createElement("small"); b.textContent = msg + " ▶";
      t.appendChild(im); t.appendChild(a); t.appendChild(b);
      t.setAttribute("aria-label", ko ? name + ", " + n + "문제 해결. " + msg + ". 내 강아지 보러 가기" :
        name + " +" + n + (n === 1 ? " sum. " : " sums. ") + msg + ". Go to your pup");
      t.addEventListener("click", function () { location.href = HOME; });
      show(t, news ? 9000 : 6000);
    }, delay);
  }
  function cheer(id) {
    var c = CHEER[id]; if (!c) return;
    var t = document.createElement("div"); t.className = "zz-toast zz-cheer"; t.setAttribute("role", "status");
    var ko = document.documentElement.lang === "ko";
    var name = nicknames[c.name.toLowerCase()] || (ko ? puppyNamesKO[id] : c.name);
    var effect = ko ? ["친구 +3", "피자 +1", "하트 +1", "뼈다귀 ×1.2"][id] : c.text;
    t.innerHTML = '<img alt="" src="../village/' + c.pic + '.webp"><span></span><small>' + effect + "</small>";
    t.querySelector("span").textContent = name + (ko ? " 응원!" : " cheers!");
    show(t, 3400);
  }
  function earn(right, opts) {
    if (window.ZZRead) window.ZZRead.hush();   // run over (game over / win): stop reading, hide the 🔊 button
    right = Math.max(0, right | 0);
    logRun();
    if (GAME !== "parade") window.ZBook?.finish(GAME,null);
    var dkey = "zizzan:daily:" + GAME, last = get(dkey), n = runsToday(), date = today();
    var daily = n !== undefined && last !== undefined && runDate(last) !== runDate(date) && saveSame(dkey, last, date);
    var ft = Math.min(runFT, right); runFT = 0;
    var r = settleRun(right ? (ft * 2 + (right - ft) + 5) * (daily ? 2 : 1) : 0, right, {}, n,
      daily && {key:dkey, date, last});   // 0 right = 0 bones (no quit-farming)
    if (r.creditFailed) daily = false;
    var bones = r.bones;
    var ids = PAGE[GAME];
    var sticker = ids && right >= 3 ? earnItem("zizzan:book:" + GAME, ids) : null;
    var topping = GAME === "time-defenders" && right >= 2 ? earnItem("tp_accs_app", TOPPINGS) : null;
    queueReceipt(bones, daily, sticker, topping, r, (opts && opts.delay) || 900);
    return { bones: bones, daily: daily, sticker: sticker, topping: topping, slices: r.slices, tier: r.tier, mult: r.mult, zone: r.zone, up: r.up, streak: r.streak, badges: r.badges, shared: r.shared, week: r.week };
  }
  function queueReceipt(bones, daily, sticker, topping, r, delay) {
    // A quick replay may dismiss rewards, but must not swallow save failures.
    if (r.runUnknown) saveWarning("이번 판 기록을 확인하지 못했어요.", "Could not verify this game.");
    else if (r.creditFailed) saveWarning("뼈다귀 저장을 확인하지 못했어요.", "Could not verify your bones.");
    scheduleNotice(function () { toast(bones, daily, sticker, topping, r); }, delay);
  }
  function toast(bones, daily, sticker, topping, r) {
    toastCss();
    /* 12-18 playtest: this line was English on Korean screens ("+65 🍕+2 new topping hat!") */
    var KO = document.documentElement.lang === "ko", k = function (en, ko) { return KO ? ko : en; };
    var t = document.createElement("div"); t.className = "zz-toast"; t.setAttribute("role", "status");
    r = r || { slices: 0, tier: 1 };
    if (r.runUnknown) {
      if (r.week) {
        t.textContent = k("3 days this week! +", "이번 주 3일 공부! +") + r.week;
        show(t, 3600);
      }
      return;
    }
    var pizza = r.slices ? '<span class="b">🍕</span><span>+' + r.slices + "</span>" : "";
    if (bones === null) {   // Parade shows its own bones; this toast only adds the slice / daily-limit line
      var note = r.week ? k("3 days this week! +", "이번 주 3일 공부! +") + r.week : r.tier === 0 ? k("Pups are full! Bones come back tomorrow", "강아지들이 배불러요! 뼈다귀는 내일 다시 받아요") : r.tier < 1 ? k("half bones after 3 games", "3판부터는 뼈다귀 절반") : "";
      if (!note && r.shared) note = k("pizza shared with pals", "친구들과 피자 나눔");
      if (!pizza && !note) return;
      t.innerHTML = pizza + (note ? "<small>" + note + "</small>" : "");
      show(t, 3600); return;
    }
    // one short line (12-08: 3-line toast covered the top buttons)
    var sub = r.week ? k("3 days this week! +", "이번 주 3일 공부! +") + r.week : topping ? k("new topping hat!", "새 토핑 모자!") : r.tier === 0 ? k("Pups are full! Bones tomorrow", "배불러요! 뼈다귀는 내일") : r.tier < 1 ? k("half bones", "뼈다귀 절반") :
      [r.up ? k("level up! +", "레벨 업! +") + r.up : "", r.zone && !r.creditFailed ? k("just right x1.25", "딱 맞는 난이도 ×1.25") : "", daily && bones ? k("x2 first game", "오늘 첫 판 ×2") : "", r.streak ? k("streak +", "연속 +") + r.streak : "", sticker ? k("new sticker", "새 스티커") : "", r.shared ? k("pizza shared with pals", "친구들과 피자 나눔") : ""].filter(Boolean).slice(0, 2).join(" · ");
    var amount = r.creditFailed ? "" : '<span class="b"><img src="../village/bone.webp" alt="' + k("bones", "뼈다귀") + '" style="height:1em;width:auto;vertical-align:-.15em"></span><span>+' + bones + "</span>";
    t.innerHTML = amount + pizza + (sub ? "<small>" + sub + "</small>" : "") +
      (sticker && !topping ? '<img alt="" src="' + STK_SRC[GAME] + sticker + ".webp" + (GAME === "pups" && /^(boss|snowking|squirrelboss)$/.test(sticker) ? "?v=1221" : "") + '">' : "") +
      (topping ? '<img alt="" src="../parade/art/g/acc_' + topping + '.webp">' : "");
    if (!t.innerHTML) return;
    show(t, 3600);
    if(topping && t.querySelector("img")?.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      t.querySelector("img").animate([{transform:"translateY(-18px) rotate(-28deg)"},{transform:"translateY(4px) rotate(12deg)"},{transform:"translateY(-6px) rotate(-7deg)"},{transform:"none"}],{duration:680,delay:300});
  }
  // Share one place for end-of-game news. In-play cues and save warnings are immediate.
  var notices = [], clearNotice;
  function scheduleNotice(fn, ms) {
    var run = notices;
    setTimeout(function () { if (run === notices) fn(); }, ms);
  }
  function show(t, ms) {
    var immediate = t.className.includes("zz-chase");
    var run = notices, timer, watch, started;
    if (immediate || run.push(enter) === 1) enter();
    function enter() {
      toastCss();
      document.body.appendChild(t);
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        if (t.isConnected) t.classList.add("in");
      }); });
      if (!immediate) clearNotice = remove;
      if (immediate || !window.MutationObserver) {
        timer = setTimeout(leave, ms);
        return;
      }
      // Count only time outside the panels that hide the reward in play-ui.css.
      watch = new MutationObserver(sync);
      document.querySelectorAll("#parent,#dex,#shop,#book,.fam").forEach(function (panel) {
        watch.observe(panel, { attributes: true, attributeFilter: ["hidden", "class", "aria-modal"] });
      });
      document.addEventListener("visibilitychange", sync);
      sync();
    }
    function sync() {
      if (document.hidden || document.querySelector(':is(#parent,#dex,#shop,#book,.fam[aria-modal="true"]):not([hidden],.hide)')) {
        if (started === undefined) return;
        clearTimeout(timer);
        ms = Math.max(0, ms - (performance.now() - started));
        started = undefined;
      } else if (started === undefined) {
        started = performance.now();
        timer = setTimeout(leave, ms);
      }
    }
    function unwatch() {
      if (!watch) return;
      watch.disconnect();
      document.removeEventListener("visibilitychange", sync);
      watch = null;
    }
    function remove() {
      unwatch();
      if (clearNotice === remove) clearNotice = null;
      window.clearTimeout?.(timer);
      if (t.parentNode) t.parentNode.removeChild(t);
    }
    function leave() {
      unwatch();
      if (document.activeElement === t) {
        t.addEventListener("blur", leave, { once: true });
        return;
      }
      t.classList.remove("in");
      timer = setTimeout(function () {
        remove();
        if (!immediate && run === notices) {
          run.shift();
          if (run.length) run[0]();
        }
      }, 350);
    }
  }
  function toastCss() {
    if (!document.getElementById("zzToastCss")) {
      var c = document.createElement("style"); c.id = "zzToastCss";
      c.textContent = ".zz-toast{position:fixed;left:50%;top:calc(66px + env(safe-area-inset-top));z-index:2147483001;transform:translate(-50%,-30px);opacity:0;" +
        "display:flex;align-items:center;gap:10px;padding:4px 14px 4px 8px;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;white-space:nowrap;border-radius:999px;border:1px solid #f3cf91;" +
        "background:#122b2f;box-shadow:0 6px 18px rgba(0,0,0,.4);color:#fff;font:900 18px/1.1 Pretendard,system-ui,sans-serif;" +
        "pointer-events:none;transition:transform .45s cubic-bezier(.2,1.6,.4,1),opacity .3s}" +
        ".zz-toast.in{transform:translate(-50%,0);opacity:1}.zz-toast .b{font-size:22px}.zz-toast small{font:800 13px/1 Pretendard,system-ui,sans-serif;color:#fde68a;white-space:nowrap}" +
        ".zz-toast img{width:32px;height:32px;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))}" +
        ".zz-cheer{background:#3b1f5e;border-color:#ffd66b}.zz-cheer img{width:48px;height:48px;margin:-8px 0}" +
        ".zz-badge{background:#5a3b06;border-color:#ffd66b}.zz-badge .b{font-size:26px}" +
        ".zz-medal{flex-wrap:wrap;justify-content:center;row-gap:3px;border-radius:22px}" +
        ".zz-pup{pointer-events:auto;cursor:pointer;background:#1d4a3f;border-color:#bff3e2;font-size:17px}.zz-pup img{width:40px;height:40px;margin:-4px 0}.zz-pup small{font-size:14px}.zz-news{background:#7a3a12;border-color:#ffd66b}" +
        ".zz-chase{top:auto!important;bottom:calc(14px + env(safe-area-inset-bottom));transform:translate(-50%,30px);opacity:0;font-size:15px;padding:2px 12px 2px 6px}.zz-chase.in{transform:translate(-50%,0);opacity:.92}.zz-chase .b{font-size:20px}.zz-chase.zz-high{top:21vh!important;bottom:auto}" +
        "@media (max-height:600px){.zz-toast{top:calc(10px + env(safe-area-inset-top))}}";   /* 12-11: on short screens the toast sat on the result title; the top row has room between the home and sound buttons */
      document.head.appendChild(c);
    }
  }

  /* Floating home button */
  var btn = null;
  var PLACE = {
    tl: "top:calc(10px + env(safe-area-inset-top));left:calc(10px + env(safe-area-inset-left));",
    tr: "top:calc(10px + env(safe-area-inset-top));right:calc(10px + env(safe-area-inset-right));",
    bl: "bottom:calc(10px + env(safe-area-inset-bottom));left:calc(10px + env(safe-area-inset-left));",
    br: "bottom:calc(10px + env(safe-area-inset-bottom));right:calc(10px + env(safe-area-inset-right));"
  };
  function update() {
    if (!btn) return;
    var show = !hidden;
    if (show && SHOW) { try { show = !!document.querySelector(SHOW); } catch (e) { show = true; } }
    if (btn.hidden === show) btn.hidden = !show;
  }
  function addButton() {
    var css = document.createElement("style");
    css.textContent =
      ".zz-home{position:fixed;" + (PLACE[POS] || PLACE.tl) + "z-index:2147483000;width:52px;height:52px;border-radius:50%;" +
      "display:flex;align-items:center;justify-content:center;box-sizing:border-box;border:3px solid #fff;" +
      "background:linear-gradient(#8b5cf6,#5b21b6);box-shadow:0 4px 0 #3b0f80,0 8px 14px rgba(0,0,0,.35);" +
      "-webkit-tap-highlight-color:transparent;touch-action:manipulation;text-decoration:none;cursor:pointer}" +
      ".zz-home[hidden]{display:none}.zz-home:active{transform:translateY(3px);box-shadow:0 1px 0 #3b0f80}" +
      ".zz-home svg{width:28px;height:28px;display:block}" +
      ".zz-home.zz-earned:after{content:'★';position:absolute;right:-6px;bottom:-6px;color:#44215d;background:#ffde60;border:2px solid white;border-radius:50%;font:700 17px/22px system-ui;width:22px;text-align:center}";
    document.head.appendChild(css);
    btn = document.createElement("a");
    btn.className = "zz-home"; btn.href = HOME; btn.setAttribute("aria-label", document.documentElement?.lang==="ko"?"ZIZZAN 홈":"ZIZZAN home"); btn.id = "zzHome";
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.2 12 3.5l9 7.7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M5.5 10v9.5a1 1 0 0 0 1 1H10v-5.5h4v5.5h3.5a1 1 0 0 0 1-1V10" fill="#fff"/></svg>';
    btn.addEventListener("pointerdown", function (e) { e.stopPropagation(); }, true);
    btn.addEventListener("touchstart", function (e) { e.stopPropagation(); }, { passive: true });
    document.body.appendChild(btn);
    update();
    // Menu visibility changes on these panels. Reflect it before the next paint
    // so the home link cannot cover the new playfield or capture a quick tap.
    if (SHOW && window.MutationObserver) {
      var menus = new MutationObserver(update);
      document.querySelectorAll("body,#start,#over,#pause,#result").forEach(function (panel) {
        menus.observe(panel, { attributes: true, attributeFilter: ["hidden", "class"] });
      });
    } else if (SHOW) setInterval(update, 300);
  }
  if (document.body) addButton(); else document.addEventListener("DOMContentLoaded", addButton);
})();
