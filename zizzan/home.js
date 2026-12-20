/* ZIZZAN home: game tiles, shared age (localStorage "zizzan:age"), sound switch ("zizzan:sound"), parent gate. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  /* 12-18: iPhone/iPad Safari only shows :active (the button press look) once the page has a touchstart listener. */
  document.addEventListener("touchstart", function () {}, { passive: true });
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
    if (c.full) return '<img class="full" src="' + c.full + '" alt="" draggable="false">';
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
      '<span class="label"><span class="txt"><span class="name">' + g.title + '</span>' + (g.how ? '<span class="how">' + g.how + '</span>' : '') + '</span></span></a>';   // 12-11: no separate play button, the whole card is the button
  }).join("");

  /* ---------- age ---------- */
  var agesEl = $("ages");
  var age = parseInt(get("zizzan:age"), 10);
  /* 12-15 owner decision: ages 6-12 (store target audience). An old saved 5 or 13 moves to the nearest end. */
  if (age === 5) age = 6; else if (age === 13) age = 12;
  if (!(age >= 6 && age <= 12)) age = null; else set("zizzan:age", String(age));
  function drawAges() {
    var h = "";
    for (var a = 6; a <= 12; a++) h += '<button type="button" role="radio" class="age' + (a === age ? " on" : "") + '" data-age="' + a + '" aria-checked="' + (a === age) + '" aria-label="Age ' + a + '">' + a + "</button>";
    agesEl.innerHTML = h;
    document.body.classList.toggle("noage", age === null);
  }
  agesEl.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-age]"); if (!b) return;
    age = +b.dataset.age; set("zizzan:age", String(age)); drawAges(); blip(520 + (age - 6) * 45);
  });
  drawAges();
  function drawJourney() {
    var rows = []; try { rows = JSON.parse(get("zizzan:log") || "[]"); } catch (e) {}
    if (!Array.isArray(rows)) rows = [];
    var count = rows.filter(function (a) { return a && a.d === dayKey(new Date()); }).length;
    ZClub.renderHome(count);
    /* 12-16 Village hero shows the adopted pup (ZMyPup), so it can no longer disagree with the lounge. Display only. */
    var vp = $("villagePup"), g = null;
    try { g = window.ZMyPup && window.ZMyPup.progress(); } catch (e) {}
    if (vp && g) {
      vp.firstChild.textContent = g.name + " · " + (g.rankName || g.label) + " " + window.ZMyPup.classes[g.id][0];
      vp.lastChild.textContent = g.goal ? Math.min(g.sums, g.goal) + " / " + g.goal + " sums to grow" : window.ZGrowth.view(g.id).hint;
    } else if (vp) { vp.firstChild.textContent = ""; vp.lastChild.textContent = "Meet your pup!"; }   // 12-17 after "erase all progress" the old pup's name stayed until a reload
  }
  drawJourney();
  window.addEventListener("pupgrowth",drawJourney);
  $("village").addEventListener("close",drawJourney);
  ZClub.init(drawJourney,blip);
  ZVillage.init(drawJourney,blip,dayKey);
  var thinkBtn = $("thinkTimeBtn");
  function drawThinkTime() { var on = get("zizzan:thinkTime") !== "0"; thinkBtn.setAttribute("aria-pressed", String(on)); thinkBtn.textContent = "Thinking time: " + (on ? "on" : "off"); }
  thinkBtn.addEventListener("click", function () { set("zizzan:thinkTime", get("zizzan:thinkTime") === "0" ? "1" : "0"); drawThinkTime(); });
  drawThinkTime();

  /* ---------- sound ---------- */
  var soundOn = get("zizzan:sound") !== "0";
  var soundBtn = $("soundBtn");
  function drawSound() { soundBtn.setAttribute("aria-pressed", String(soundOn)); soundBtn.classList.toggle("muted", !soundOn); soundBtn.setAttribute("aria-label", soundOn ? "Sound on" : "Sound off"); }
  soundBtn.addEventListener("click", function () { soundOn = !soundOn; set("zizzan:sound", soundOn ? "1" : "0"); drawSound(); blip(660); });
  drawSound();

  var ac = null;
  // Reuse the home audio context. Opening the village automatically still
  // waits for the first real gesture, including a tap inside the lounge.
  const room = $("village");
  function villageScore(gesture) {
    if (!room.open || !soundOn) {
      if (ac) window.ZScore?.cue(ac, "");
      return;
    }
    if (gesture) {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === "suspended") ac.resume().catch(() => {});
      } catch { return; }
    }
    if (ac) window.ZScore?.cue(ac, "main", room.classList.contains("solving") ? .34 : 1);
  }
  new MutationObserver(() => villageScore(false)).observe(room, {attributes:true,attributeFilter:["open","class"]});
  room.addEventListener("pointerdown", () => villageScore(true), {passive:true});
  document.addEventListener("click", () => villageScore(true));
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
  function openParent() { drawReport(); drawPractice(); parent.hidden = false; resetBtn.textContent = "Reset all progress"; resetArmed = 0;
    var t = $("bkText"); if (t) { bkCancel(); t.hidden = true; t.value = ""; $("bkNote").textContent = ""; $("bkRestore").textContent = "Restore from code"; } }
  $("parentClose").addEventListener("click", function () { bkCancel(); parent.hidden = true; });
  parent.addEventListener("click", function (e) { if (e.target === parent) bkCancel(); });   // backdrop close also drops a pending restore
  resetBtn.addEventListener("click", function () {
    if (Date.now() - resetArmed > 4000) { resetArmed = Date.now(); resetBtn.textContent = "Tap again to erase everything"; return; }
    var keepSound = get("zizzan:sound");
    try { localStorage.clear(); } catch (e) {}
    if (keepSound !== null) set("zizzan:sound", keepSound);
    resetBtn.textContent = "All progress erased"; window.dispatchEvent(new Event("progressreset"));
    age = null; drawAges(); drawBank(); drawJourney(); drawThinkTime(); drawReport(); drawPractice(); resetArmed = 0;
  });
  /* ---------- 12-14 token loop stage C: backup code (everything is on this device only) ----------
     Code = "ZZ1." + base64(gzip(JSON {v:1, at, data:{every localStorage key: value}})). Restore replaces all progress
     (asks twice, like Reset). No server: the parent keeps the code wherever they like. */
  /* 12-16: the second tap only counts for the very same checked code. bkPending = {code, at}; bkSeq drops any read or
     approval that is older than the last edit / close / reopen / tap. */
  var bkText = $("bkText"), bkNote = $("bkNote"), bkRestore = $("bkRestore"), bkPending = null, bkSeq = 0, bkTimer = 0;
  function bkNorm(v) { return String(v || "").replace(/\s+/g, ""); }
  function bkCancel() { bkSeq++; bkPending = null; clearTimeout(bkTimer); }
  function b64(bytes) { var s = "", i; for (i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(t) { var s = atob(t), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function pipe(bytes, Stream, mode) { return new Response(new Blob([bytes]).stream().pipeThrough(new Stream(mode))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function makeBackup() {
    var data = {};
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf("__") !== 0) data[k] = localStorage.getItem(k); }
    var raw = new TextEncoder().encode(JSON.stringify({ v: 1, at: new Date().toISOString().slice(0, 10), data: data }));
    if (typeof CompressionStream !== "function") return Promise.resolve("ZZ0." + b64(raw));
    return pipe(raw, CompressionStream, "gzip").then(function (z) { return "ZZ1." + b64(z); });
  }
  function readBackup(code) {
    code = bkNorm(code);
    var m = /^ZZ([01])\.([A-Za-z0-9+\/=]+)$/.exec(code);
    if (!m || code.length > 6e6) return Promise.reject(new Error("bad"));
    if (m[1] === "1" && typeof DecompressionStream !== "function") return Promise.reject(new Error("old"));
    var bytes; try { bytes = unb64(m[2]); } catch (e) { return Promise.reject(new Error("bad")); }
    return (m[1] === "1" ? pipe(bytes, DecompressionStream, "gzip") : Promise.resolve(bytes)).then(function (b) {
      var o = JSON.parse(new TextDecoder().decode(b));
      if (b.length > 12e6) throw new Error("bad");
      if (!o || o.v !== 1 || !o.data || typeof o.data !== "object" || Array.isArray(o.data)) throw new Error("bad");
      // 12-16: an empty, unrelated or odd backup must never wipe this device. Real backups hold only text values and
      // at least one ZIZZAN key ("zizzan:..." or the shared "tp_..." bank keys).
      var keys = Object.keys(o.data), own = false, i;
      if (!keys.length || keys.length > 5000) throw new Error("bad");
      for (i = 0; i < keys.length; i++) {
        if (!keys[i] || keys[i].indexOf("__") === 0 || typeof o.data[keys[i]] !== "string") throw new Error("bad");
        if (/^(zizzan:|tp_)/.test(keys[i])) own = true;
      }
      if (!own) throw new Error("bad");
      return o;
    });
  }
  $("bkCopy").addEventListener("click", function () {
    bkCancel(); bkRestore.textContent = "Restore from code";
    makeBackup().then(function (code) {
      bkText.hidden = false; bkText.readOnly = true; bkText.value = code;
      var done = function () { bkNote.textContent = "Backup code copied (" + Math.ceil(code.length / 1024) + " KB of text). Paste it into a note or an email to yourself."; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, function () { bkText.select(); bkNote.textContent = "Select the code above and copy it."; });
      else { bkText.select(); bkNote.textContent = "Select the code above and copy it."; }
    }, function () { bkNote.textContent = "Could not make a backup on this device."; });
  });
  bkRestore.addEventListener("click", function () {
    if (bkText.hidden || bkText.readOnly) { bkCancel(); bkText.hidden = false; bkText.readOnly = false; bkText.value = ""; bkText.focus(); bkNote.textContent = "Paste your backup code above, then tap Restore."; bkRestore.textContent = "Restore"; return; }
    var code = bkNorm(bkText.value);
    var confirmed = !!bkPending && bkPending.code === code && Date.now() - bkPending.at <= 6000;
    bkCancel(); var my = bkSeq;   // any older read or approval is void from here
    readBackup(code).then(function (o) {
      if (my !== bkSeq || parent.hidden || bkText.hidden || bkText.readOnly || bkNorm(bkText.value) !== code) return;   // edited, closed or tapped again meanwhile
      var keys = Object.keys(o.data), n = keys.length;
      if (!confirmed) {
        bkPending = { code: code, at: Date.now() };
        bkTimer = setTimeout(function () { if (my !== bkSeq) return; bkCancel(); bkRestore.textContent = "Restore"; bkNote.textContent = "Restore was not confirmed. Nothing was changed."; }, 6000);
        bkRestore.textContent = "Tap again to replace this device's progress";
        bkNote.textContent = "Backup from " + (/^\d{4}-\d{2}-\d{2}$/.test(o.at) ? o.at : "an unknown day") + " (" + n + " saved items). It replaces everything on this device.";
        return;
      }
      bkCancel();
      // 12-14 Gemini review: keep a copy of this device's progress and put it back if any write fails (storage full etc.)
      var old = {}, i, k;
      try { for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); old[k] = localStorage.getItem(k); } }
      catch (e0) { bkRestore.textContent = "Restore"; bkNote.textContent = "Could not restore on this device. Nothing was changed."; return; }
      try {
        localStorage.clear();
        for (i = 0; i < n; i++) localStorage.setItem(keys[i], o.data[keys[i]]);
        if (old["zizzan:sound"] != null && !Object.prototype.hasOwnProperty.call(o.data, "zizzan:sound")) localStorage.setItem("zizzan:sound", old["zizzan:sound"]);
      } catch (e) {
        try { localStorage.clear(); for (k in old) localStorage.setItem(k, old[k]); } catch (e2) {}
        bkRestore.textContent = "Restore"; bkNote.textContent = "Could not restore (not enough space). Nothing was changed."; return;
      }
      bkRestore.disabled = true;
      bkNote.textContent = "Restored! Reloading…"; setTimeout(function () { location.reload(); }, 700);
    }, function (err) {
      if (my !== bkSeq) return;
      bkRestore.textContent = "Restore"; bkNote.textContent = err && err.message === "old" ? "This phone's browser is too old to open this code. Update it and try again." : "That code does not look right. Copy the whole code and try again.";
    });
  });
  bkText.addEventListener("input", function () {   // typing or pasting after the first tap = start over
    if (bkText.readOnly) return;
    var had = !!bkPending; bkCancel();
    if (had) { bkRestore.textContent = "Restore"; bkNote.textContent = "The code changed. Tap Restore to check it again."; }
  });
  $("ver").textContent = BUILD.version ? "Version " + BUILD.version : "";
  /* 12-15 closed test: feedback email (parent area only, behind the grown-up check). Subject carries the version so reports can be matched to a build. */
  (function () {
    var fb = $("fbLink"); if (!fb) return;
    var v = (BUILD.version || "?") + (BUILD.builtAt ? " build " + String(BUILD.builtAt).slice(0, 16).replace("T", " ") : "");
    var body = "What happened:\n\n\nChild's age: \nPhone or tablet model: \n\n(ZIZZAN " + v + ")";
    fb.href = "mailto:hello@zoopan.app?subject=" + encodeURIComponent("ZIZZAN feedback (" + v + ")") + "&body=" + encodeURIComponent(body);
  })();

  // Returning from a document also requires a fresh parent check.
  if (location.hash === "#parent") openGate();
  window.addEventListener("pagehide", function () { parent.hidden = true; gate.hidden = true; });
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
  /* 12-14 token loop stage B: skill medals = curriculum levels (same names as zizzan-bridge.js SKILL). Earned in Pups /
     Pizza Defenders: the last 10 sums at a level, 9+ right first try. zizzan:badges = {level: day}. */
  var SKILLS = ["Make 5", "Make 9", "Add & take to 9", "Make 10", "Numbers to 100", "Teen sums", "Two-digit + one",
    "Tens & two-digit", "Carry over 10", "Borrow from 10", "Two-digit carry", "Two-digit borrow", "Times 2·3·4·5",
    "Times 6·7·8·9", "Three-digit sums", "Sharing ÷", "Two-digit × one", "Remainders", "Fractions & big numbers",
    "Two-digit × and ÷", "Fraction & decimal sums", "Order of operations", "Factors & multiples", "Unlike fractions",   // 12-19 steps 20-27 (zizzan-bridge.js SKILL)
    "Fraction & decimal ×, averages", "Fraction & decimal ÷, percent", "Ratios"];
  function medals() { try { var b = JSON.parse(get("zizzan:badges") || "{}"); return b && typeof b === "object" && !Array.isArray(b) ? b : {}; } catch (e) { return {}; } }
  function medalTries() {   // level -> right-first-try count in the last 10 sums at that level
    var L = []; try { L = JSON.parse(get("zizzan:log") || "[]"); } catch (e) {}
    var by = {}; (Array.isArray(L) ? L : []).forEach(function (r) { if (r && r.l) (by[r.l] = by[r.l] || []).push(r.ok ? 1 : 0); });
    var out = {}; for (var k in by) { var a = by[k].slice(-10); out[k] = { n: a.length, ok: a.reduce(function (s, x) { return s + x; }, 0) }; }
    return out;
  }
  PAGES.push({ id: "medals", name: "Medals", medal: true, hint: "Get 9 of 10 sums right on the first try in Top Pups or Pizza Defenders.",
    list: SKILLS.map(function (n, i) { return [String(i + 1), null, n]; }) });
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
  window.addEventListener("zz-bank", drawBank);   // 12-19 dig.js spends bones without leaving the page
  document.addEventListener("visibilitychange", function () { if (!document.hidden) drawBank(); });

  /* album */
  var album = $("album"), tab = 0;
  function owned(pg) { if (pg.medal) return Object.keys(medals()).length; var o = jget(pg.key); return pg.list.filter(function (x) { return o.indexOf(x[0]) >= 0; }).length; }
  function drawAlbum() {
    var total = 0, have = 0;
    PAGES.forEach(function (pg) { total += pg.list.length; have += owned(pg); });
    $("albumN").textContent = have + " / " + total;
    $("albumTabs").innerHTML = PAGES.map(function (pg, i) {
      return '<button type="button" role="tab" aria-selected="' + (i === tab) + '" class="' + (i === tab ? "on" : "") + '" data-tab="' + i + '">' + pg.name + "<small>" + owned(pg) + "/" + pg.list.length + "</small></button>";
    }).join("");
    var pg = PAGES[tab], own = pg.medal ? [] : jget(pg.key);
    $("albumHint").textContent = owned(pg) === pg.list.length ? "Page complete! Great job!" : pg.hint;
    if (pg.medal) {
      var M = medals(), T = medalTries();
      $("albumGrid").innerHTML = pg.list.map(function (x) {
        var has = !!M[x[0]], t = T[x[0]], prog = has ? "" : t ? '<em>' + t.ok + "/10</em>" : "";
        return '<div class="stk medal' + (has ? " own" : "") + '"><b>' + x[0] + "</b><span>" + x[2] + "</span>" + prog + "</div>";
      }).join("");
      return;
    }
    $("albumGrid").innerHTML = pg.list.map(function (x, i) {
      var has = own.indexOf(x[0]) >= 0;
      return '<div class="stk' + (has ? " own" : "") + '" style="--tilt:' + ((i * 37 % 7) - 3) + 'deg"><img src="' + x[1] + '.webp" alt="" loading="lazy"><span>' + (has ? x[2] : "?") + "</span></div>";
    }).join("");
  }
  $("albumTabs").addEventListener("click", function (e) { var b = e.target.closest("[data-tab]"); if (!b) return; tab = +b.dataset.tab; drawAlbum(); blip(700); });
  $("stickerBtn").addEventListener("click", function () { drawAlbum(); album.hidden = false; blip(780); });
  $("albumClose").addEventListener("click", function () { album.hidden = true; });

  /* closet: 12-14 token loop stage C = each pup has its own outfit (zizzan:wear {0..3: id}, same as zizzan-bridge.js).
     The outfit is fitted to the pup's head found from the picture's outline (same rule as the games), so all four pups work. */
  var closet = $("closet"), PUPS4 = [["olive", "Olive"], ["dough", "Dough"], ["roni", "Roni"], ["cheddar", "Cheddar"]];
  /* 12-19: the closet tabs show the kid's own name for an adopted pup (ZMyPup.label gives cleaned text), else the default */
  function pupLabel(i) { try { var n = window.ZMyPup && window.ZMyPup.label && window.ZMyPup.label(i); if (n) return n; } catch (e) {} return PUPS4[i][1]; }
  var FIT = { cap: ["front", 0.95, 0.12], headphones: ["front", 1.2, 0.42], ninja: ["front", 0.92, 0.2], viking: ["front", 1.05, 0.1],
    helmet: ["front", 1.3, 0.5], crown: ["front", 0.72, -0.08], cape: ["back", 0.95, 0.58], wings: ["back", 1.55, 0.45],
    pepperoni: ["front", 1.0, 0.1], mushroom: ["front", 1.05, 0.06], olive: ["front", 1.0, 0.22], cheese: ["front", 0.95, 0.08], pineapple: ["front", 0.8, -0.2], tomato: ["front", 0.95, 0.1] };
  function activePup() { var v = parseInt(get("zizzan:pack:v1:active"), 10); return v >= 0 && v < 4 ? v : 0; }
  var closetPup = null;
  function wearMap() {
    var m = null; try { m = JSON.parse(get("zizzan:wear") || "null"); } catch (e) {}
    if (!m || typeof m !== "object") { var o = get(ACC_ON) || ""; m = { 0: o, 1: o, 2: o, 3: o }; }
    return m;
  }
  function setWear(p, id) { var m = wearMap(); m[p] = id || ""; set("zizzan:wear", JSON.stringify(m)); if (p === activePup()) set(ACC_ON, id || ""); }
  function headOf(img) {
    var h = { cx: 0.5, top: 0, w: 0.4 };
    try {
      var W = 96, H = Math.max(1, Math.round(96 * img.naturalHeight / img.naturalWidth)), c = document.createElement("canvas"); c.width = W; c.height = H;
      var x = c.getContext("2d"); x.drawImage(img, 0, 0, W, H); var d = x.getImageData(0, 0, W, H).data, top = -1, xx, yy;
      for (yy = 0; yy < H && top < 0; yy++) for (xx = 0; xx < W; xx++) if (d[(yy * W + xx) * 4 + 3] > 120) { top = yy; break; }
      if (top >= 0) {
        var row = Math.min(H - 1, top + Math.round(H * 0.14)), a = -1, b = -1;
        for (xx = 0; xx < W; xx++) if (d[(row * W + xx) * 4 + 3] > 120) { if (a < 0) a = xx; b = xx; }
        if (a >= 0) h = { cx: (a + b) / 2 / W, top: top / H, w: Math.max(0.18, (b - a) / W) };
      }
    } catch (e) {}
    return h;
  }
  function fitWear() {   // place #closetWear on #closetPup (both must be loaded)
    var pup = $("closetPup"), w = $("closetWear"), id = w.dataset.id, f = FIT[id];
    if (!f || !pup.naturalWidth || !w.naturalWidth) return;
    var box = pup.getBoundingClientRect(), view = pup.parentNode.getBoundingClientRect();
    var s = Math.min(box.width / pup.naturalWidth, box.height / pup.naturalHeight), dw = pup.naturalWidth * s, dh = pup.naturalHeight * s;
    var ox = box.left - view.left + (box.width - dw) / 2, oy = box.top - view.top + (box.height - dh) / 2, ar = w.naturalHeight / w.naturalWidth, ow, cx, cy;
    if (f[0] === "back") { ow = dw * f[1]; cx = ox + dw / 2; cy = oy + dh * f[2]; }
    else { var hd = headOf(pup), hw = hd.w * dw; ow = hw * f[1]; cx = ox + hd.cx * dw; cy = oy + hd.top * dh + hw * f[2]; }
    w.style.cssText = "left:" + (cx - ow / 2) + "px;top:" + (cy - ow * ar / 2) + "px;width:" + ow + "px;transform:none";
    w.classList.toggle("back", f[0] === "back");
    w.style.visibility = "";
  }
  $("closetPup").addEventListener("load", fitWear); $("closetWear").addEventListener("load", fitWear);
  /* 12-14 cycle 6 pizza recipes (Gemini prices, about 10 days of bones in all). The lounge oven bakes the chosen one
     (zizzan:recipe) and draws its toppings; feeding it gives the stronger cheer (zizzan-bridge.js takeBuff/settle). */
  var RECIPES = [["", "Cheese", 0, "🧀", "Plain cheer"], ["pepperoni", "Pepperoni", 150, "🍕", "+5 bones after the game"],
    ["mushroom", "Mushroom", 250, "🍄", "Stronger cheer"], ["pineapple", "Pineapple", 400, "🍍", "Cheer lasts 2 games"],
    ["golden", "Golden Cheese", 650, "👑", "Two pups cheer"]];
  function drawRecipes() {
    var own = jget("zizzan:recipes"), on = get("zizzan:recipe") || "", n = bones();
    if (own.indexOf(on) < 0) on = "";
    $("recGrid").innerHTML = RECIPES.map(function (r) {
      var has = !r[2] || own.indexOf(r[0]) >= 0, eq = on === r[0];
      return '<button type="button" class="acc rec' + (eq ? " on" : "") + '" data-rec="' + r[0] + '"' + (!has && n < r[2] ? " disabled" : "") +
        ' aria-label="' + r[1] + ": " + r[4] + (has ? "" : ", " + r[2] + " bones") + '"><i aria-hidden="true">' + r[3] + "</i><b>" + r[1] + "</b><small>" + r[4] + "</small><span>" +
        (eq ? "Baking next" : has ? "Use" : '<img class="zb" src="village/bone.webp" alt="bones"> ' + r[2]) + "</span></button>";
    }).join("");
  }
  $("recGrid").addEventListener("click", function (e) {
    var b = e.target.closest("[data-rec]"); if (!b || b.disabled) return;
    var id = b.dataset.rec, r = RECIPES.filter(function (x) { return x[0] === id; })[0], own = jget("zizzan:recipes");
    if (r[2] && own.indexOf(id) < 0) { if (bones() < r[2]) return; set(BANK, String(bones() - r[2])); own.push(id); set("zizzan:recipes", JSON.stringify(own)); blip(990); }
    else blip(660);
    set("zizzan:recipe", id);
    drawCloset(); drawBank();
  });
  function drawCloset() {
    drawRecipes();
    if (closetPup === null) closetPup = activePup();
    var own = jget(ACC_OWN), on = wearMap()[closetPup] || "", n = bones();
    $("closetN").textContent = n;
    var M = wearMap();
    $("closetPups").innerHTML = PUPS4.map(function (p, i) {
      return '<button type="button" role="tab" aria-selected="' + (i === closetPup) + '" class="cpup' + (i === closetPup ? " on" : "") + '" data-pup="' + i + '"><img src="' + PG + "dog_" + p[0] + '_1.webp" alt="">' +
        (M[i] && FIT[M[i]] ? '<i style="background-image:url(' + PG + "acc_" + M[i] + '.webp)"></i>' : "") + "<span>" + pupLabel(i) + "</span></button>";
    }).join("");
    var pupImg = $("closetPup"), src = PG + "dog_" + PUPS4[closetPup][0] + "_1.webp";
    if (pupImg.getAttribute("src") !== src) { pupImg.src = src; pupImg.alt = pupLabel(closetPup); }
    var w = $("closetWear");
    if (on && FIT[on]) { w.dataset.id = on; w.style.visibility = "hidden"; w.hidden = false; var ws = PG + "acc_" + on + ".webp"; if (w.getAttribute("src") !== ws) w.src = ws; else requestAnimationFrame(fitWear); }
    else { w.hidden = true; w.dataset.id = ""; }
    $("accGrid").innerHTML = ACCS.map(function (a) {
      var has = own.indexOf(a[0]) >= 0, eq = on === a[0];
      var top = !a[2], tag = eq ? "Wearing" : has ? "Wear" : top ? "🍕 Pizza Defenders" : '<img class="zb" src="village/bone.webp" alt="bones"> ' + a[2];
      return '<button type="button" class="acc' + (eq ? " on" : "") + (top && !has ? " locked" : "") + '" data-acc="' + a[0] + '"' + (!has && (top || n < a[2]) ? " disabled" : "") + '><img src="' + PG + "acc_" + a[0] + '.webp" alt=""><b>' + a[1] + "</b><span>" + tag + "</span></button>";
    }).join("");
  }
  $("accGrid").addEventListener("click", function (e) {
    var b = e.target.closest("[data-acc]"); if (!b || b.disabled) return;
    var id = b.dataset.acc, a = ACCS.filter(function (x) { return x[0] === id; })[0], own = jget(ACC_OWN);
    if (own.indexOf(id) < 0) { if (!a[2] || bones() < a[2]) return; set(BANK, String(bones() - a[2])); own.push(id); set(ACC_OWN, JSON.stringify(own)); blip(990); }
    else blip(660);
    setWear(closetPup, (wearMap()[closetPup] || "") === id ? "" : id);
    drawCloset(); drawBank();
  });
  $("closetPups").addEventListener("click", function (e) { var b = e.target.closest("[data-pup]"); if (!b) return; closetPup = +b.dataset.pup; drawCloset(); blip(620 + closetPup * 60); });
  $("closetBtn").addEventListener("click", function () { closetPup = null; drawCloset(); closet.hidden = false; blip(780); });
  $("bank").addEventListener("click", function () { closetPup = null; drawCloset(); closet.hidden = false; blip(780); });
  $("closetClose").addEventListener("click", function () { closet.hidden = true; });
  [album, closet].forEach(function (m) { m.addEventListener("click", function (e) { if (e.target === m) m.hidden = true; }); });
  /* ---------- 12-07 parent report: last 7 days, from zizzan:log / zizzan:runs written by zizzan-bridge.js ---------- */
  function dayKey(dt) { return dt.getFullYear() + "-" + (dt.getMonth() + 1) + "-" + dt.getDate(); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var rNote = { cur: "", chk: "" };   // one-time status lines after a curriculum or level-check tap
  function drawReport() {
    var el = $("report"); if (!el) return;
    var L = [], R = {};
    try { L = JSON.parse(get("zizzan:log") || "[]"); } catch (e) {}
    try { R = JSON.parse(get("zizzan:runs") || "{}"); } catch (e) {}
    var days = [], now = new Date();
    var keys = [];
    for (var j=13;j>=0;j--) keys.push(dayKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-j)));
    $("weekPreview").innerHTML = weeklySnapshot(L,keys,document.documentElement.lang === "ko");
    for (var i = 6; i >= 0; i--) { var dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); days.push({ k: dayKey(dt), name: i === 0 ? "Today" : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dt.getDay()], n: 0, ok: 0 }); }
    var inWeek = {}; days.forEach(function (d) { inWeek[d.k] = d; });
    var W = L.filter(function (a) { return inWeek[a.d]; });
    /* 12-14 one math level for all games (zizzan:level). Parent can nudge it with - / +. */
    /* 12-19 the ladder is always steps 1-27. The grade shown next to a step and the usual range for the age follow the
       curriculum chosen here (ZPlacement, Korea or US), not the app language. Grade of a step: Korean units 1-10 / 11-14 /
       15-19 / 20-21 / 22-25 / 26-27 = grades 1-6; US Common Core by the first step each grade reaches (placement.js):
       kindergarten 1-2, then grades 1-6 from steps 3 / 9 / 13 / 17 / 20 / 23. */
    var UPSK = ["Two-digit × and ÷", "Fraction & decimal sums", "Order of operations", "Factors & multiples", "Unlike fractions", "Fraction & decimal ×, averages", "Fraction & decimal ÷, percent", "Ratios"];
    var ALLSK = SKILLS.concat(UPSK);
    var ZP = window.ZPlacement || {}, has = function (k) { return typeof ZP[k] === "function"; };
    var band = null, cur = null, nx = null;
    try { band = has("band") ? ZP.band() : null; } catch (e) {}
    try { cur = has("curriculum") ? ZP.curriculum() : null; } catch (e) {}
    try { nx = has("next") ? ZP.next() : null; } catch (e) {}
    if (cur !== "kr" && cur !== "us") cur = band && (band.curriculum === "kr" || band.curriculum === "us") ? band.curriculum : document.documentElement.lang === "ko" ? "kr" : "us";
    var gradeOf = ZP.gradeOf;
    var LV = parseInt(get("zizzan:level"), 10); if (!(LV >= 1 && LV <= 27)) LV = 0;
    var BTOP = band && band.top >= 1 && band.top <= 27 ? band.top | 0 : 27;
    var LVTOP = Math.max(LV, BTOP);   // a saved level above the usual range for the age is kept as it is
    var atLv = L.filter(function (a) { return LV && a.l === LV; }).slice(-20), lvPct = atLv.length >= 5 ? Math.round(100 * atLv.reduce(function (s, a) { return s + a.ok; }, 0) / atLv.length) : null;
    var lvH = '<h3>Math level</h3><div class="rlv"><button type="button" data-lv="-1" aria-label="Easier"' + (LV === 1 ? " disabled" : "") + '>−</button><div>' +
      (LV ? "<b>Step " + LV + " of 27</b><span>" + esc(ALLSK[LV - 1]) + "</span><small>" + (cur === "kr" ? "Korean" : "US") + " curriculum: about " + (gradeOf(LV) ? "grade " + gradeOf(LV) : "kindergarten") + "</small>"
        : "<b>Not set yet</b><span>Do the Pup Tryout in the village (6 quick sums)</span>") +
      '</div><button type="button" data-lv="1" aria-label="Harder"' + (LV >= LVTOP ? " disabled" : "") + ">+</button></div>" +
      '<p class="rnote">Below grade level, 5 correct first tries in a row unlock a challenge. Two correct challenge answers move you up. At grade level, challenges start at 9 of 10. Two misses in a row give easier practice without lowering the saved step.' +
      (lvPct === null ? "" : " First-try accuracy at this step is " + lvPct + "%.") + "</p>";
    var curH = "", chkH = "";
    if (has("choose")) {
      var gr = band ? +band.grade : 0;
      curH = '<h3>Curriculum</h3><div class="rcur" role="group" aria-label="Curriculum">' + [["kr", "Korea"], ["us", "United States"]].map(function (c) {
        return '<button type="button" data-cur="' + c[0] + '" aria-pressed="' + (cur === c[0]) + '">' + c[1] + "</button>"; }).join("") + '</div><p class="rnote">' +
        (band ? "Estimated placement at age " + band.age + " is " + (gr ? "grade " + gr : "kindergarten") + ". " : "") + "Changing the curriculum keeps your language and saved progress." + "</p>" + (rNote.cur ? '<p class="rnote rwarn" role="status">' + rNote.cur + "</p>" : "");
    }
    if (has("restart") && has("cancel")) {
      var retest = !!(nx && nx.retest);
      var why = get("zizzan:ops") ? "Turn every Practice kind back on below to check the level again." : !age ? "Choose an age on the home screen first." : !LV ? "There is no saved level yet. The first six answers set it." : "";
      chkH = '<h3>Level check</h3><div class="rchk">' + (retest
        ? "<p><b>Level check in progress</b><span>" + Math.min(6, Math.max(0, nx.n | 0)) + ' of 6 answered</span></p><button type="button" data-chk="cancel">Cancel level check</button>'
        : '<button type="button" data-chk="start"' + (why ? " disabled" : "") + ">Check the level again</button>") + '</div><p class="rnote">' +
        (retest ? "It continues with the next first tries in the games and the village tryout. Cancelling keeps the saved level. High scores and progress are never reset."
          : why || "Six first tries in the games and the village tryout set the step again. High scores and progress are never reset, and cancelling keeps the saved level.") + "</p>" +
        (rNote.chk ? '<p class="rnote rwarn" role="status">' + rNote.chk + "</p>" : "");
    }
    rNote.cur = rNote.chk = "";
    /* 12-19 strengths and needs by step (free report): first tries in the zizzan:log rows that carry a step (l), the last 20
       at each step. Nothing is rated under 8 tries. The later-day review and the weekly guide stay with Family. */
    var byL = {}; L.forEach(function (r) { if (r && r.l >= 1 && r.l <= 27) (byL[r.l | 0] = byL[r.l | 0] || []).push(r.ok ? 1 : 0); });
    var SN = Object.keys(byL).map(function (k) { var a = byL[k].slice(-20), ok = a.reduce(function (s, x) { return s + x; }, 0); return { l: +k, n: a.length, ok: ok, p: ok / a.length }; });
    var hi = function (a, b) { return b.l - a.l; }, rated = SN.filter(function (s) { return s.n >= 8; });
    var snRow = function (cls, name, a, few) {
      return a.length ? '<div class="rsn-row ' + cls + '"><b>' + name + "</b><div>" + a.slice(0, 4).map(function (s) {
        return "<span><i>" + esc(ALLSK[s.l - 1]) + "</i><small>" + (few ? s.n + (s.n === 1 ? " try" : " tries") : s.ok + "/" + s.n) + "</small></span>"; }).join("") + "</div></div>" : "";
    };
    var snH = "<h3>Strengths and needs</h3>" + (SN.length ? '<div class="rsn">' +
      snRow("good", "Going well", rated.filter(function (s) { return s.p >= 0.85; }).sort(hi)) +
      snRow("mid", "Getting there", rated.filter(function (s) { return s.p >= 0.65 && s.p < 0.85; }).sort(hi)) +
      snRow("need", "Needs practice", rated.filter(function (s) { return s.p < 0.65; }).sort(function (a, b) { return a.p - b.p || b.l - a.l; })) +
      snRow("few", "Too early to say", SN.filter(function (s) { return s.n < 8; }).sort(function (a, b) { return b.n - a.n || b.l - a.l; }), 1) +
      '</div><p class="rnote">We use the last 20 first tries at each step. After 8 tries, 85% or more counts as going well and below 65% needs practice.</p>'
      : '<p class="empty">No step answers yet. A step is rated after 8 first tries.</p>');
    lvH += curH + chkH + snH;
    el.onclick = function (e) {
      var pick = e.target.closest("[data-cur]"), chk = e.target.closest("[data-chk]");
      if (pick) {
        if (pick.dataset.cur === cur) return;
        var set1 = false; try { set1 = ZP.choose(pick.dataset.cur); } catch (e3) {}
        if (!set1) rNote.cur = "The curriculum could not be changed.";
        drawReport(); return;
      }
      if (chk) {
        var go = chk.dataset.chk === "start", done = false;
        try { if (go) done = ZP.restart(); else { ZP.cancel(); done = true; } } catch (e4) {}
        rNote.chk = go ? (done ? "" : "The level check could not start.") : done ? "Level check cancelled. Nothing was changed." : "";
        drawReport(); return;
      }
      var b = e.target.closest("[data-lv]"); if (!b) return;
      if (has("cancel")) { try { ZP.cancel(); } catch (e5) {} }   // a level set by hand ends a running level check
      var at = parseInt(get("zizzan:level"), 10); if (!(at >= 1 && at <= 27)) at = 0;
      /* one step from the saved level, wherever it is: a level below the usual range is not pulled up into it, and one above
         it is not pulled down. With no level yet, start from the first step of the range. */
      var n = Math.min(Math.max(at, BTOP), Math.max(1, (at || (band && band.start >= 1 ? band.start | 0 : 5)) + parseInt(b.dataset.lv, 10)));
      /* 12-17 a level set by the parent is placement too: pups adopted before any level (start 0) start from it, so it
         does not count as their "2 new math steps" (same rule as the tryout and the games). */
      try { var ms = JSON.parse(get("zizzan:mypup:v1") || "null"), hit = false;
        if (ms && ms.pups && typeof ms.pups === "object") Object.keys(ms.pups).forEach(function (k) { var q = ms.pups[k]; if (q && typeof q === "object" && q.start === 0) { q.start = n; hit = true; } });
        if (hit) set("zizzan:mypup:v1", JSON.stringify(ms)); } catch (e2) {}
      set("zizzan:level", String(n)); if (window.ZGrowth && window.ZGrowth.refresh) window.ZGrowth.refresh(); drawReport();
    };
    /* 12-18 Dog Book: all-time cards, friends and compare questions (ZBook.view()). Shown even before any game is played. */
    var bk = null; try { bk = window.ZBook?.view(); } catch (e) {}
    var cnt = function (a) { var seen = {}, n = 0; (Array.isArray(a) ? a : []).forEach(function (v) { if (v >= 0 && v < 30 && !seen[v]) { seen[v] = 1; n++; } }); return n; };
    var num = function (v) { return Math.max(0, Math.floor(+v) || 0); };
    var st = (bk && bk.study) || {}, tried = num(st.tried), right = Math.min(tried, num(st.right));
    var best = (bk && Array.isArray(bk.bond) ? bk.bond : []).filter(function (p) { return p >= 6; }).length;
    var dogH = '<div id="dogReport"><h3>Dog Book · All time</h3><div class="rtiles">' +
      '<div class="rtile"><b>' + cnt(bk && bk.ids) + '/30</b><span>dogs collected</span></div>' +
      '<div class="rtile"><b>' + cnt(bk && bk.solved) + '/30</b><span>cards solved</span></div>' +
      '<div class="rtile"><b>' + best + '</b><span>best friends</span></div>' +
      '<div class="rtile"><b>' + (tried ? right + "/" + tried : "–") + '</b><span>compare: right first try</span></div></div>' +
      '<p class="rnote">' + (tried ? "Comparing two dogs: " + Math.round(100 * right / tried) + "% right on the first try (weight " + num(st.kg) + ", height " + num(st.cm) + ")."
        : "No compare questions yet. Your child compares the weight and height of two dogs they own.") + "</p></div>";
    if (!W.length) { el.innerHTML = lvH + '<h3>This week</h3><p class="empty">No game rounds recorded this week. Dog Book practice is shown separately.</p>' + dogH; return; }
    W.forEach(function (a) { var d = inWeek[a.d]; d.n++; d.ok += a.ok; });
    var runs = 0; days.forEach(function (d) { var r = R[d.k] || {}; for (var g in r) runs += r[g]; });
    var ok = W.reduce(function (s, a) { return s + a.ok; }, 0), pct = Math.round(100 * ok / W.length), played = days.filter(function (d) { return d.n; }).length;
    var max = Math.max.apply(null, days.map(function (d) { return d.n; }));
    var h = lvH + '<h3>This week</h3><div class="rtiles">' +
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
    var skills = OPS.filter(function (o) { return o[0] !== "other"; }).map(function (o) {
      var a = W.filter(function (r) { return r.k === o[0]; });
      return { name: o[1], n: a.length, p: a.length ? a.reduce(function (s, r) { return s + r.ok; }, 0) / a.length : 0 };
    }).filter(function (o) { return o.n >= 5; }).sort(function (a, b) { return a.p - b.p; });
    var MD = medals(), MT = medalTries(), mk = Object.keys(MD).map(Number).sort(function (a, b) { return a - b; });
    var near = Object.keys(MT).map(Number).filter(function (k) { return !MD[k]; }).sort(function (a, b) { return MT[b].ok - MT[a].ok; }).slice(0, 2);
    if (mk.length || near.length) h += '<h3>Skill medals ' + mk.length + '/' + SKILLS.length + '</h3><p class="rnote">' +
      (mk.length ? "Earned: " + mk.map(function (k) { return esc(ALLSK[k - 1] || "Step " + k); }).join(", ") + ". " : "") +
      (near.length ? "Working on: " + near.map(function (k) { return esc(ALLSK[k - 1] || "Step " + k) + " (" + MT[k].ok + "/10)"; }).join(", ") + ". " : "") +
      "A medal = 9 of the last 10 sums at that step right on the first try.</p>";
    h += '<h3>Next small step</h3><p class="rnote">' + (!skills.length ? 'Try a few more sums of each type before choosing a focus.' : skills[0].p < 0.8 ? 'Practise ' + skills[0].name.toLowerCase() + ' together. Use the Practice buttons below to focus on it.' : 'A strong start this week. Try a mix of sums and explain one answer together.') + ' This is practice feedback, not a school assessment.</p>';
    var miss = {}; W.forEach(function (a) { if (!a.ok && a.q) miss[a.q] = (miss[a.q] || 0) + 1; });
    var top = Object.keys(miss).sort(function (a, b) { return miss[b] - miss[a]; }).slice(0, 6);
    if (top.length) h += '<h3>Worth practising</h3><div class="rmiss">' + top.map(function (q) { return "<span>" + esc(q) + (miss[q] > 1 ? "<small>×" + miss[q] + "</small>" : "") + "</span>"; }).join("") + "</div>";
    h += dogH;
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
        drawPractice(); drawReport();   // the level check is only offered with every kind on
      });
    });
  }
})();
