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

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  var age = parseInt(get("zizzan:age"), 10);
  if (!(age >= 5 && age <= 13)) age = null;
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
  function sync(kind, value, fn) {
    if (!fn || value === null) return;
    var mark = "zizzan:bridged:" + GAME + ":" + kind, now = String(value);
    if (get(mark) === now) return;
    var pairs = fn(value);
    for (var i = 0; i < pairs.length; i++) set(pairs[i][0], pairs[i][1]);
    set(mark, now);
  }
  sync("age", age, m.age);
  sync("sound", soundOn, m.sound);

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

  var hidden = false;
  window.ZIZZAN = {
    age: age, sound: soundOn, game: GAME,
    goHome: function () { location.href = HOME; },
    hideHome: function (h) { hidden = !!h; update(); },
    earn: earn,
    wear: wear,
    logAnswer: logAnswer,
    logRun: logRun,
    ops: ops,
    wearAs: function (id) { OUTFIT = id || ""; OUT_IMG = null; if (FIT[OUTFIT]) { OUT_IMG = new Image(); OUT_IMG.src = "../parade/art/g/acc_" + OUTFIT + ".webp"; } }   /* QA / preview */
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
  function wear(ctx, img, x, y, w, h, layer) {
    if (!OUT_IMG || !OUT_IMG.complete || !OUT_IMG.naturalWidth || !img || !img.width) return;
    var f = FIT[OUTFIT]; if (f[0] !== layer) return;
    var ar = OUT_IMG.naturalHeight / OUT_IMG.naturalWidth, ow, cx, cy;
    if (layer === "back") { ow = w * f[1]; cx = x + w / 2; cy = y + h * f[2]; }
    else { var hd = headOf(img), hw = hd.w * w; ow = hw * f[1]; cx = x + hd.cx * w; cy = y + hd.top * h + hw * f[2]; }
    ctx.drawImage(OUT_IMG, cx - ow / 2, cy - ow * ar / 2, ow, ow * ar);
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
  function ops() {
    var v = get("zizzan:ops"); if (!v) return null;
    var m = {}, n = 0; v.split(",").forEach(function (k) { if (/^(add|sub|mul|div)$/.test(k) && !m[k]) { m[k] = 1; n++; } });
    return n && n < 4 ? m : null;
  }
  function kindOf(q) { q = String(q || ""); return /[×*]/.test(q) ? "mul" : /[÷\/]/.test(q) ? "div" : /[−\-]/.test(q) ? "sub" : /\+/.test(q) ? "add" : "other"; }
  function logAnswer(a) {
    try {
      var L = []; try { L = JSON.parse(get("zizzan:log") || "[]"); } catch (e) {}
      L.push({ d: today(), g: GAME, q: String(a.q || "").slice(0, 40), k: a.k || kindOf(a.q), ok: a.ok ? 1 : 0 });
      if (L.length > 800) L = L.slice(L.length - 800);
      set("zizzan:log", JSON.stringify(L));
    } catch (e) {}
  }
  function logRun() {
    try {
      var R = {}; try { R = JSON.parse(get("zizzan:runs") || "{}"); } catch (e) {}
      var d = today(); R[d] = R[d] || {}; R[d][GAME] = (R[d][GAME] || 0) + 1;
      var days = Object.keys(R); if (days.length > 60) delete R[days[0]];
      set("zizzan:runs", JSON.stringify(R));
    } catch (e) {}
  }
  /* 12-11 Pizza Defenders -> toppings: a game with 2+ right answers saves one new topping (6 in all).
     Each topping is a hat in the shared closet (tp_accs_app = owned outfits), so it can be worn in Parade, Pups and Pizza Defenders. */
  var TOPPINGS = ["pepperoni", "mushroom", "olive", "cheese", "pineapple", "tomato"];
  function earnTopping(right) {
    if (GAME !== "time-defenders" || right < 2) return null;
    var own = []; try { own = JSON.parse(get("tp_accs_app") || "[]"); } catch (e) {}
    var left = TOPPINGS.filter(function (x) { return own.indexOf(x) < 0; });
    if (!left.length) return null;
    var t = left[Math.floor(Math.random() * left.length)]; own.push(t); set("tp_accs_app", JSON.stringify(own));
    return t;
  }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function earn(right, opts) {
    right = Math.max(0, right | 0);
    logRun();
    var dkey = "zizzan:daily:" + GAME, daily = get(dkey) !== today();
    var bones = (right * 2 + 5) * (daily ? 2 : 1);
    if (daily) set(dkey, today());
    set(BANK, String((parseInt(get(BANK), 10) || 0) + bones));
    var sticker = null, ids = PAGE[GAME];
    if (ids && right >= 3) {                      /* 3+ right answers in a run = one new sticker */
      var bk = "zizzan:book:" + GAME, own = [];
      try { own = JSON.parse(get(bk) || "[]"); } catch (e) {}
      var left = ids.filter(function (x) { return own.indexOf(x) < 0; });
      if (left.length) { sticker = left[Math.floor(Math.random() * left.length)]; own.push(sticker); set(bk, JSON.stringify(own)); }
    }
    var topping = earnTopping(right);
    setTimeout(function () { toast(bones, daily, sticker, topping); }, (opts && opts.delay) || 900);
    return { bones: bones, daily: daily, sticker: sticker, topping: topping };
  }
  function toast(bones, daily, sticker, topping) {
    if (!document.getElementById("zzToastCss")) {
      var c = document.createElement("style"); c.id = "zzToastCss";
      c.textContent = ".zz-toast{position:fixed;left:50%;top:calc(66px + env(safe-area-inset-top));z-index:2147483001;transform:translate(-50%,-30px);opacity:0;" +
        "display:flex;align-items:center;gap:10px;padding:4px 14px 4px 8px;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;white-space:nowrap;border-radius:999px;border:3px solid #fde68a;" +
        "background:linear-gradient(#7c3aed,#4c1d95);box-shadow:0 6px 18px rgba(0,0,0,.4);color:#fff;font:900 18px/1.1 Pretendard,system-ui,sans-serif;" +
        "pointer-events:none;transition:transform .45s cubic-bezier(.2,1.6,.4,1),opacity .3s}" +
        ".zz-toast.in{transform:translate(-50%,0);opacity:1}.zz-toast .b{font-size:22px}.zz-toast small{font:800 13px/1 Pretendard,system-ui,sans-serif;color:#fde68a;white-space:nowrap}" +
        ".zz-toast img{width:32px;height:32px;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))}" +
        "@media (max-height:600px){.zz-toast{top:calc(10px + env(safe-area-inset-top))}}";   /* 12-11: on short screens the toast sat on the result title; the top row has room between the home and sound buttons */
      document.head.appendChild(c);
    }
    var t = document.createElement("div"); t.className = "zz-toast"; t.setAttribute("role", "status");
    var sub = topping ? "new topping hat!" : [daily ? "x2 first game" : "", sticker ? "new sticker" : ""].filter(Boolean).join(" · ");   // one short line (12-08: 3-line toast covered the top buttons)
    t.innerHTML = '<span class="b">🦴</span><span>+' + bones + "</span>" + (sub ? "<small>" + sub + "</small>" : "") +
      (sticker && !topping ? '<img alt="" src="' + STK_SRC[GAME] + sticker + '.webp">' : "") +
      (topping ? '<img alt="" src="../parade/art/g/acc_' + topping + '.webp">' : "");
    document.body.appendChild(t);
    requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add("in"); }); });
    setTimeout(function () { t.classList.remove("in"); }, 3600);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 4200);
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
      ".zz-home svg{width:28px;height:28px;display:block}";
    document.head.appendChild(css);
    btn = document.createElement("a");
    btn.className = "zz-home"; btn.href = HOME; btn.setAttribute("aria-label", "ZIZZAN home"); btn.id = "zzHome";
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.2 12 3.5l9 7.7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M5.5 10v9.5a1 1 0 0 0 1 1H10v-5.5h4v5.5h3.5a1 1 0 0 0 1-1V10" fill="#fff"/></svg>';
    btn.addEventListener("pointerdown", function (e) { e.stopPropagation(); }, true);
    btn.addEventListener("touchstart", function (e) { e.stopPropagation(); }, { passive: true });
    document.body.appendChild(btn);
    update();
    setInterval(update, 300);
  }
  if (document.body) addButton(); else document.addEventListener("DOMContentLoaded", addButton);
})();
