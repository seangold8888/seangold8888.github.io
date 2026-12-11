/* ZIZZAN home: game tiles, shared age (localStorage "zizzan:age"), sound switch ("zizzan:sound"), parent gate. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  var GAMES = window.ZZ_GAMES || [];
  var BUILD = window.ZZ_BUILD || {};

  /* ---------- tiles ---------- */
  var TD_ART = '<svg class="td-art" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<defs><linearGradient id="tdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs>' +
    '<rect width="320" height="180" fill="url(#tdSky)"/>' +
    '<g fill="#fde68a" opacity=".85"><circle cx="40" cy="30" r="2"/><circle cx="90" cy="18" r="1.5"/><circle cx="250" cy="26" r="2"/><circle cx="290" cy="56" r="1.5"/><circle cx="200" cy="14" r="1.5"/></g>' +
    '<path d="M0 150 Q80 120 160 140 T320 132 V180 H0Z" fill="#166534"/>' +
    '<g transform="translate(46 70)"><rect x="0" y="22" width="70" height="62" fill="#a8a29e"/><rect x="-6" y="10" width="20" height="74" fill="#d6d3d1"/><rect x="56" y="10" width="20" height="74" fill="#d6d3d1"/>' +
    '<path d="M-6 10h4v-6h4v6h4v-6h4v6h4V0H-6zM56 10h4v-6h4v6h4v-6h4v6h4V0H56z" fill="#e7e5e4"/><path d="M26 84V58a9 9 0 0 1 18 0v26z" fill="#57534e"/></g>' +
    '<g transform="translate(206 44)"><path d="M0 0h52M0 96h52" stroke="#fbbf24" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M6 4c0 26 40 30 40 44S6 70 6 92h40C46 70 6 62 6 48S46 30 46 4z" fill="#fef3c7" stroke="#fbbf24" stroke-width="4"/>' +
    '<path d="M14 18h24l-12 22zM12 88c4-12 24-12 28 0z" fill="#f59e0b"/></g></svg>';

  function coverHTML(g) {
    var c = g.cover || {};
    if (c.svg === "td") return TD_ART;
    var h = "";
    if (c.full) return '<img class="blur" src="' + c.full + '" alt="" draggable="false"><img class="full" src="' + c.full + '" alt="" draggable="false">';   /* 12-11: whole picture always visible, blurred copy fills the rest */
    if (c.bg) h += '<img class="bg" src="' + c.bg + '" alt="" draggable="false">';
    (c.sprites || []).forEach(function (s) {
      h += '<img class="spr" src="' + s.src + '" alt="" draggable="false" style="left:' + s.x + '%;bottom:' + s.y + '%;height:' + s.h + '%;' + (s.flip ? "transform:scaleX(-1);" : "") + '">';
    });
    return h;
  }
  var games = $("games");
  games.innerHTML = GAMES.map(function (g, i) {
    return '<a class="tile t' + i + (g.ready ? "" : " soon") + '" id="tile-' + g.id + '" href="' + g.href + '" data-game="' + g.id + '">' +
      '<span class="cover">' + coverHTML(g) + (g.ready ? "" : '<span class="badge">Coming soon</span>') + '</span>' +
      '<span class="label"><span class="txt"><span class="name">' + g.title + '</span>' + (g.how ? '<span class="how">' + g.how + '</span>' : '') + '</span>' +
      '<span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="#fff"/></svg></span></span></a>';
  }).join("");

  /* ---------- age ---------- */
  var agesEl = $("ages");
  var age = parseInt(get("zizzan:age"), 10);
  if (!(age >= 5 && age <= 13)) age = null;
  function drawAges() {
    var h = "";
    for (var a = 5; a <= 13; a++) h += '<button type="button" role="radio" class="age' + (a === age ? " on" : "") + '" data-age="' + a + '" aria-checked="' + (a === age) + '" aria-label="Age ' + a + '">' + a + "</button>";
    agesEl.innerHTML = h;
    document.body.classList.toggle("noage", age === null);
  }
  agesEl.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-age]"); if (!b) return;
    age = +b.dataset.age; set("zizzan:age", String(age)); drawAges(); blip(520 + (age - 5) * 40);
  });
  drawAges();

  /* ---------- sound ---------- */
  var soundOn = get("zizzan:sound") !== "0";
  var soundBtn = $("soundBtn");
  function drawSound() { soundBtn.setAttribute("aria-pressed", String(soundOn)); soundBtn.classList.toggle("muted", !soundOn); soundBtn.setAttribute("aria-label", soundOn ? "Sound on" : "Sound off"); }
  soundBtn.addEventListener("click", function () { soundOn = !soundOn; set("zizzan:sound", soundOn ? "1" : "0"); drawSound(); blip(660); });
  drawSound();

  var ac = null;
  function blip(f) {
    if (!soundOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.09);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.18);
    } catch (e) {}
  }

  /* Coming-soon tile: wiggle, still opens the placeholder page */
  games.addEventListener("click", function (e) {
    var t = e.target.closest(".tile"); if (!t) return;
    blip(t.classList.contains("soon") ? 300 : 880);
  });

  /* ---------- parent gate: multiplication + keypad ---------- */
  var gate = $("gate"), parent = $("parent"), qEl = $("gateQ"), typedEl = $("gateTyped"), pad = $("gatePad");
  var answer = 0, typed = "";
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function newQ() {
    var a = rnd(3, 9), b = rnd(4, 9); answer = a * b; typed = "";
    qEl.textContent = a + " × " + b + " = ?"; qEl.dataset.a = a; qEl.dataset.b = b;
    drawTyped();
  }
  function drawTyped() { typedEl.innerHTML = typed ? typed : "&nbsp;"; }
  pad.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, "del", 0, "ok"].map(function (k) {
    var label = k === "del" ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h10a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 18H9l-5.5-6z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path d="m11.5 9.5 5 5m0-5-5 5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>'
      : k === "ok" ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' : k;
    var aria = k === "del" ? ' aria-label="Delete"' : k === "ok" ? ' aria-label="OK"' : "";
    return '<button type="button" class="key k-' + k + '" data-k="' + k + '"' + aria + ">" + label + "</button>";
  }).join("");
  pad.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-k]"); if (!b) return;
    var k = b.dataset.k;
    if (k === "del") typed = typed.slice(0, -1);
    else if (k === "ok") return check();
    else if (typed.length < 3) typed += k;
    drawTyped();
    if (typed.length === String(answer).length) check();
  });
  function check() {
    if (+typed === answer && typed !== "") { gate.hidden = true; openParent(); return; }
    var s = gate.querySelector(".sheet"); s.classList.remove("shake"); void s.offsetWidth; s.classList.add("shake");
    setTimeout(newQ, 350);
  }
  function openGate() { newQ(); gate.hidden = false; }
  $("parentBtn").addEventListener("click", openGate);
  $("gateClose").addEventListener("click", function () { gate.hidden = true; });

  /* ---------- parent area ---------- */
  var resetBtn = $("resetBtn"), resetArmed = 0;
  function openParent() { drawReport(); drawPractice(); parent.hidden = false; resetBtn.textContent = "Reset all progress"; resetArmed = 0; }
  $("parentClose").addEventListener("click", function () { parent.hidden = true; });
  resetBtn.addEventListener("click", function () {
    if (Date.now() - resetArmed > 4000) { resetArmed = Date.now(); resetBtn.textContent = "Tap again to erase everything"; return; }
    var keepSound = get("zizzan:sound");
    try { localStorage.clear(); } catch (e) {}
    if (keepSound !== null) set("zizzan:sound", keepSound);
    resetBtn.textContent = "All progress erased";
    age = null; drawAges(); drawBank(); resetArmed = 0;
  });
  $("ver").textContent = BUILD.version ? "Version " + BUILD.version : "";

  /* Opened with #parent (from privacy/credits Back): reopen the parent area without a new gate in this visit */
  if (location.hash === "#parent" && sessionStorage.getItem("zizzan:parentOk") === "1") openParent();
  parent.addEventListener("click", function (e) { if (e.target.closest("a.pbtn")) { try { sessionStorage.setItem("zizzan:parentOk", "1"); } catch (_) {} } });
  [gate, parent].forEach(function (m) { m.addEventListener("click", function (e) { if (e.target === m) m.hidden = true; }); });
  document.addEventListener("keydown", function (e) {
    if (gate.hidden) return;
    if (/^[0-9]$/.test(e.key) && typed.length < 3) { typed += e.key; drawTyped(); if (typed.length === String(answer).length) check(); }
    else if (e.key === "Backspace") { typed = typed.slice(0, -1); drawTyped(); }
    else if (e.key === "Enter") check();
    else if (e.key === "Escape") gate.hidden = true;
  });
  /* ---------- 12-07 shared rewards: bones bank, sticker album, pup closet ----------
     Bank/closet keys are Pizza Parade's app-edition keys, so Parade's own shop and this closet are the same.
     Pups and Time Defenders pay bones + stickers through ZIZZAN.earn() in zizzan-bridge.js. */
  var BANK = "tp_coin_app", ACC_OWN = "tp_accs_app", ACC_ON = "tp_acc_app";
  var PG = "parade/art/g/";
  var PAGES = [
    { id: "parade", name: "Pizza Parade", key: "tp_book_app", hint: "Win stars in Pizza Parade to get stickers.", list: [
      ["olive", PG + "dog_olive_1", "Olive"], ["dough", PG + "dog_dough_1", "Dough"], ["roni", PG + "dog_roni_1", "Roni"], ["cheddar", PG + "dog_cheddar_1", "Cheddar"],
      ["cheeseball", PG + "dish_broccoli_cheeseball", "Broccoli Cheese Ball"], ["carrotcake", PG + "dish_carrot_cake", "Carrot Cake"], ["eggpizza", PG + "dish_eggplant_pizza", "Eggplant Pizza"],
      ["t1", "parade/art/treat1", "Bone Biscuit"], ["t2", "parade/art/treat2", "Paw Cookie"], ["t3", "parade/art/treat3", "Meaty Bone"], ["t4", "parade/art/treat4", "Heart Cookie"],
      ["pizza", PG + "boss_pizza", "Giant Pizza"], ["pot", PG + "boss_pot", "Veggie Pot"],
      ["g_bath", PG + "good_bath", "Shiny Duck"], ["b_bath", PG + "boss_bath", "Bubble King"], ["g_bed", PG + "good_bed", "Dream Star"], ["b_bed", PG + "boss_bed", "Nightmare Cloud"],
      ["g_teeth", PG + "good_teeth", "Sparkly Tooth"], ["b_teeth", PG + "boss_teeth", "Captain Cavity"], ["g_toys", PG + "good_toys", "Toy Box"], ["b_toys", PG + "boss_toys", "Toy Monster"],
      ["g_neon", PG + "good_neon", "Neon Star"], ["b_neon", PG + "boss_neon", "Lord Boredom"]] },
    { id: "pups", name: "Pizza Top Pups", key: "zizzan:book:pups", hint: "3 right answers in one flight = 1 new sticker.", list: [
      ["olivehero", "pups/art/olivehero", "Pilot Olive"], ["ronihero", "pups/art/ronihero", "Pilot Roni"], ["cheddarhero", "pups/art/cheddarhero", "Pilot Cheddar"], ["doughhero", "pups/art/doughhero", "Pilot Dough"],
      ["squirrelboss", "pups/art/squirrelboss", "Squirrel Boss"], ["snowking", "pups/art/snowking", "Bubble Tub"], ["boss", "pups/art/boss", "Storm King"], ["cat", "pups/art/cat", "Rival Cat"],
      ["tornado", "pups/art/tornado", "Vacuum Bot"], ["dryer", "pups/art/dryer", "Hair Dryer"], ["cloud", "pups/art/cloud", "Grumpy Cloud"], ["zig", "pups/art/zig", "Squirrel Thief"]] },
    { id: "time-defenders", name: "Pizza Defenders", key: "zizzan:book:time-defenders", hint: "3 right answers in one game = 1 new sticker.", list: [
      ["hero_olive", "time-defenders/art/hero_olive", "Olive"], ["hero_roni", "time-defenders/art/hero_roni", "Roni"], ["hero_cheddar", "time-defenders/art/hero_cheddar", "Cheddar"], ["hero_dough", "time-defenders/art/hero_dough", "Dough"],
      ["owl", "time-defenders/art/owl", "Wise Owl"], ["boss", "time-defenders/art/boss", "Goblin Boss"], ["troll", "time-defenders/art/troll", "Troll"], ["slime", "time-defenders/art/slime", "Goblin"],
      ["ghost", "time-defenders/art/ghost", "Ghost"], ["imp", "time-defenders/art/imp", "Sneaky Imp"], ["bat", "time-defenders/art/bat", "Bat Goblin"], ["shell", "time-defenders/art/shell", "Shield Goblin"]] }
  ];
  var ACCS = [["cap", "Backward Cap", 30], ["headphones", "Gamer Headphones", 50], ["ninja", "Ninja Headband", 60], ["viking", "Viking Helmet", 80],
    ["cape", "Hero Cape", 100], ["helmet", "Space Helmet", 120], ["wings", "Rainbow Wings", 150], ["crown", "Golden Crown", 200],
    /* 12-11 topping hats: no price, unlocked by saving the topping in Pizza Defenders (zizzan-bridge.js earnTopping) */
    ["pepperoni", "Pepperoni Beret", 0], ["mushroom", "Mushroom Cap", 0], ["olive", "Olive Headband", 0], ["cheese", "Cheese Hat", 0], ["pineapple", "Pineapple Crown", 0], ["tomato", "Tomato Hat", 0]];
  /* where each outfit sits on Dough (dog_dough_1, head = x 61%, y 14-34% of the square view): [top %, width %, centre x %, behind dog] */
  var WEAR = { cap: [5, 26, 62], headphones: [11, 30, 62], ninja: [10, 24, 62], viking: [3, 28, 62], cape: [30, 30, 50], helmet: [9, 40, 62], wings: [22, 62, 42, 1], crown: [1, 22, 62],
    pepperoni: [5, 26, 62], mushroom: [3, 28, 62], olive: [4, 26, 62], cheese: [3, 26, 62], pineapple: [-6, 22, 62], tomato: [4, 26, 62] };
  function jget(k) { try { return JSON.parse(get(k) || "[]"); } catch (e) { return []; } }
  function bones() { return Math.max(0, parseInt(get(BANK), 10) || 0); }
  var bankN = $("bankN"), lastBank = null;
  function drawBank() {
    var n = bones(); bankN.textContent = n;
    if (lastBank !== null && n !== lastBank) { var b = $("bank"); b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); }
    lastBank = n;
  }
  drawBank();
  window.addEventListener("pageshow", drawBank);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) drawBank(); });

  /* album */
  var album = $("album"), tab = 0;
  function owned(pg) { var o = jget(pg.key); return pg.list.filter(function (x) { return o.indexOf(x[0]) >= 0; }).length; }
  function drawAlbum() {
    var total = 0, have = 0;
    PAGES.forEach(function (pg) { total += pg.list.length; have += owned(pg); });
    $("albumN").textContent = have + " / " + total;
    $("albumTabs").innerHTML = PAGES.map(function (pg, i) {
      return '<button type="button" role="tab" aria-selected="' + (i === tab) + '" class="' + (i === tab ? "on" : "") + '" data-tab="' + i + '">' + pg.name + "<small>" + owned(pg) + "/" + pg.list.length + "</small></button>";
    }).join("");
    var pg = PAGES[tab], own = jget(pg.key);
    $("albumHint").textContent = owned(pg) === pg.list.length ? "Page complete! Great job!" : pg.hint;
    $("albumGrid").innerHTML = pg.list.map(function (x, i) {
      var has = own.indexOf(x[0]) >= 0;
      return '<div class="stk' + (has ? " own" : "") + '" style="--tilt:' + ((i * 37 % 7) - 3) + 'deg"><img src="' + x[1] + '.webp" alt="" loading="lazy"><span>' + (has ? x[2] : "?") + "</span></div>";
    }).join("");
  }
  $("albumTabs").addEventListener("click", function (e) { var b = e.target.closest("[data-tab]"); if (!b) return; tab = +b.dataset.tab; drawAlbum(); blip(700); });
  $("stickerBtn").addEventListener("click", function () { drawAlbum(); album.hidden = false; blip(780); });
  $("albumClose").addEventListener("click", function () { album.hidden = true; });

  /* closet */
  var closet = $("closet");
  function drawCloset() {
    var own = jget(ACC_OWN), on = get(ACC_ON) || "", n = bones();
    $("closetN").textContent = n;
    var w = $("closetWear");
    if (on && WEAR[on]) { w.src = PG + "acc_" + on + ".webp"; w.style.setProperty("--wy", WEAR[on][0] + "%"); w.style.setProperty("--ww", WEAR[on][1] + "%"); w.style.setProperty("--wx", WEAR[on][2] + "%"); w.classList.toggle("back", !!WEAR[on][3]); w.hidden = false; } else w.hidden = true;
    $("accGrid").innerHTML = ACCS.map(function (a) {
      var has = own.indexOf(a[0]) >= 0, eq = on === a[0];
      var top = !a[2], tag = eq ? "Wearing" : has ? "Wear" : top ? "🍕 Pizza Defenders" : "🦴 " + a[2];
      return '<button type="button" class="acc' + (eq ? " on" : "") + (top && !has ? " locked" : "") + '" data-acc="' + a[0] + '"' + (!has && (top || n < a[2]) ? " disabled" : "") + '><img src="' + PG + "acc_" + a[0] + '.webp" alt=""><b>' + a[1] + "</b><span>" + tag + "</span></button>";
    }).join("");
  }
  $("accGrid").addEventListener("click", function (e) {
    var b = e.target.closest("[data-acc]"); if (!b || b.disabled) return;
    var id = b.dataset.acc, a = ACCS.filter(function (x) { return x[0] === id; })[0], own = jget(ACC_OWN);
    if (own.indexOf(id) < 0) { if (!a[2] || bones() < a[2]) return; set(BANK, String(bones() - a[2])); own.push(id); set(ACC_OWN, JSON.stringify(own)); blip(990); }
    else blip(660);
    set(ACC_ON, get(ACC_ON) === id ? "" : id);
    drawCloset(); drawBank();
  });
  $("closetBtn").addEventListener("click", function () { drawCloset(); closet.hidden = false; blip(780); });
  $("bank").addEventListener("click", function () { drawCloset(); closet.hidden = false; blip(780); });
  $("closetClose").addEventListener("click", function () { closet.hidden = true; });
  [album, closet].forEach(function (m) { m.addEventListener("click", function (e) { if (e.target === m) m.hidden = true; }); });
  /* ---------- 12-07 parent report: last 7 days, from zizzan:log / zizzan:runs written by zizzan-bridge.js ---------- */
  function dayKey(dt) { return dt.getFullYear() + "-" + (dt.getMonth() + 1) + "-" + dt.getDate(); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function drawReport() {
    var el = $("report"); if (!el) return;
    var L = [], R = {};
    try { L = JSON.parse(get("zizzan:log") || "[]"); } catch (e) {}
    try { R = JSON.parse(get("zizzan:runs") || "{}"); } catch (e) {}
    var days = [], now = new Date();
    for (var i = 6; i >= 0; i--) { var dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); days.push({ k: dayKey(dt), name: i === 0 ? "Today" : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dt.getDay()], n: 0, ok: 0 }); }
    var inWeek = {}; days.forEach(function (d) { inWeek[d.k] = d; });
    var W = L.filter(function (a) { return inWeek[a.d]; });
    if (!W.length) { el.innerHTML = '<h3>This week</h3><p class="empty">No questions answered yet this week. After your child plays, their progress shows here.</p>'; return; }
    W.forEach(function (a) { var d = inWeek[a.d]; d.n++; d.ok += a.ok; });
    var runs = 0; days.forEach(function (d) { var r = R[d.k] || {}; for (var g in r) runs += r[g]; });
    var ok = W.reduce(function (s, a) { return s + a.ok; }, 0), pct = Math.round(100 * ok / W.length), played = days.filter(function (d) { return d.n; }).length;
    var max = Math.max.apply(null, days.map(function (d) { return d.n; }));
    var h = '<h3>This week</h3><div class="rtiles">' +
      '<div class="rtile"><b>' + W.length + '</b><span>questions</span></div>' +
      '<div class="rtile"><b>' + pct + '%</b><span>right first try</span></div>' +
      '<div class="rtile"><b>' + runs + '</b><span>games played</span></div>' +
      '<div class="rtile"><b>' + played + '/7</b><span>days played</span></div></div>';
    h += '<h3>Questions each day</h3><div class="rdays">' + days.map(function (d) {
      var p = d.n ? Math.round(100 * d.ok / d.n) : 0, cls = !d.n ? "" : p >= 80 ? "good" : p >= 60 ? "mid" : "low";
      return '<div class="rday"><em>' + (d.n ? d.n : "") + '</em><i class="' + cls + '" style="height:' + (d.n ? Math.max(6, Math.round(70 * d.n / max)) : 3) + 'px" title="' + p + '% right"></i>' + d.name + "</div>";
    }).join("") + "</div>";
    var OPS = [["add", "Adding"], ["sub", "Taking away"], ["mul", "Times"], ["div", "Sharing (÷)"], ["other", "Other"]];
    h += '<h3>By type</h3><div class="rops">' + OPS.map(function (o) {
      var A = W.filter(function (a) { return a.k === o[0]; }); if (!A.length) return "";
      var p = Math.round(100 * A.reduce(function (s, a) { return s + a.ok; }, 0) / A.length);
      return '<div class="rop"><span>' + o[1] + '</span><div class="bar"><i style="width:' + p + '%"></i></div><small>' + p + "% of " + A.length + "</small></div>";
    }).join("") + "</div>";
    var miss = {}; W.forEach(function (a) { if (!a.ok && a.q) miss[a.q] = (miss[a.q] || 0) + 1; });
    var top = Object.keys(miss).sort(function (a, b) { return miss[b] - miss[a]; }).slice(0, 6);
    if (top.length) h += '<h3>Worth practising</h3><div class="rmiss">' + top.map(function (q) { return "<span>" + esc(q) + (miss[q] > 1 ? "<small>×" + miss[q] + "</small>" : "") + "</span>"; }).join("") + "</div>";
    h += '<p class="rnote">Green = 80%+ right first try · yellow = 60–79% · red = below 60%. Kept only on this device.</p>';
    el.innerHTML = h;
  }
  /* ---------- 12-08 practice ops: which kinds of sums the games ask (zizzan:ops, read by zizzan-bridge.js ops()) ---------- */
  function drawPractice() {
    var POPS = [["add", "Adding +"], ["sub", "Taking away −"], ["mul", "Times ×"], ["div", "Sharing ÷"]];   // inside: openParent() can run (#parent reopen) before later top-level lines
    var el = $("practice"); if (!el) return;
    var on = {}, v = get("zizzan:ops");
    (v ? v.split(",") : POPS.map(function (o) { return o[0]; })).forEach(function (k) { on[k] = 1; });
    var all = POPS.every(function (o) { return on[o[0]]; });
    el.innerHTML = '<h3>Practice</h3><p>' + (all ? "All kinds of sums, picked for your child's age." : "Games only ask the ticked kinds.") + '</p><div class="pops">' +
      POPS.map(function (o) { return '<button type="button" class="pop" data-op="' + o[0] + '" aria-pressed="' + (on[o[0]] ? "true" : "false") + '">' + o[1] + "</button>"; }).join("") + "</div>";
    el.querySelectorAll(".pop").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-op");
        if (on[k] && Object.keys(on).filter(function (x) { return on[x]; }).length === 1) return;   // keep at least one
        on[k] = on[k] ? 0 : 1;
        var list = POPS.map(function (o) { return o[0]; }).filter(function (x) { return on[x]; });
        if (list.length === 4) del("zizzan:ops"); else set("zizzan:ops", list.join(","));
        drawPractice();
      });
    });
  }
})();
