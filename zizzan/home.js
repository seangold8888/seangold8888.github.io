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

  // Neither the village nor the family report can run without the adventure module.
  if (!window.ZAdventure) { $("villageOpen").disabled = true; return; }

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
    if (c.full) return '<img class="full" data-cover="' + c.full + '" alt="" draggable="false">';
    if (c.bg) h += '<img class="bg" data-cover="' + c.bg + '" alt="" draggable="false">';
    (c.sprites || []).forEach(function (s) {
      h += '<img class="spr" data-cover="' + s.src + '" alt="" draggable="false" style="left:' + s.x + '%;bottom:' + s.y + '%;height:' + s.h + '%;' + (s.flip ? "transform:scaleX(-1);" : "") + '">';
    });
    return h;
  }
  var games = $("games"), coverWatch;
  function showCovers() {
    if (coverWatch) coverWatch.disconnect();
    games.querySelectorAll("img[data-cover]").forEach(function (img) {
      // Return visits open the village. Let its lesson and language scripts load first.
      if (document.readyState === "loading" && !window.location?.hash) img.fetchPriority = "low";
      img.src = img.dataset.cover;
      img.removeAttribute("data-cover");
    });
  }
  games.innerHTML = GAMES.map(function (g, i) {
    return '<a class="tile t' + i + (g.ready ? "" : " soon") + '" id="tile-' + g.id + '" href="' + g.href + '" data-game="' + g.id + '">' +
      '<span class="cover">' + coverHTML(g) + (g.ready ? "" : '<span class="badge">Coming soon</span>') + '</span>' +
      '<span class="label"><span class="txt"><span class="name">' + g.title + '</span>' + (g.how ? '<span class="how">' + g.how + '</span>' : '') + '</span></span></a>';   // 12-11: no separate play button, the whole card is the button
  }).join("");

  /* ---------- age ---------- */
  function ageNumber(raw) {
    var n = parseInt(raw, 10);
    // Ages 6-12. An old saved 5 or 13 moves to the nearest end.
    if (n === 5) return 6;
    if (n === 13) return 12;
    return n >= 6 && n <= 12 ? n : null;
  }
  var picker = window.ZHomeAge, rawAge = get("zizzan:age"), age = ageNumber(rawAge);
  if (age !== null && rawAge !== String(age)) set("zizzan:age", String(age));
  function drawAges() {
    picker?.draw(age);
    if (age !== null) showCovers();
  }
  if (picker) picker.onPick = function (n) {
    age = n; showCovers(); blip(520 + (age - 6) * 45);
  };
  drawAges();
  // Welcome collapses the first-visit grid at DOMContentLoaded. Legacy saves can show it even without an age.
  if (age === null) window.addEventListener("DOMContentLoaded", function () {
    if (age !== null || !window.ResizeObserver) return showCovers();
    coverWatch = new ResizeObserver(function (entries) {
      if (entries[0].contentRect.height > 0) showCovers();
    });
    coverWatch.observe(games);
  });
  // One Tab stop per group, shared with the early age picker.
  if (picker) [$("albumTabs"), $("closetPups")].forEach(picker.keys);
  if (picker?.fresh) {
    var meadow = document.querySelector(".meadow");
    // If welcome.js was unavailable, restore the ordinary home controls.
    window.addEventListener("DOMContentLoaded", function () {
      if ($("zwHero")) return;
      meadow.classList.remove("first-visit", "brand-new");
      delete document.documentElement.dataset.zwstep;
      if (age === null) {
        meadow.querySelector(".agebar").classList.remove("folded");
        $("ageChip")?.setAttribute("aria-expanded", "true");
      }
    }, { once: true });
  }
  function drawJourney() {
    var day = dayKey(new Date());
    var count = jget("zizzan:log").slice(-800).filter(function (a) {
      return a && (a.ok === 0 || a.ok === 1) && a.moved !== false &&
        typeof a.d === "string" && a.d.replace(/-0(?=\d(?:-|$))/g,"-") === day;
    }).length;
    if (window.ZMyPup) window.ZClub?.renderHome(count);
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
  // Another tab can restore or clear a save while this page is still loading.
  function refreshAge() {
    var current;
    try { current = ageNumber(localStorage.getItem("zizzan:age")); }
    catch (e) { return; }
    if (current !== age) { age = current; drawAges(); }
  }
  document.addEventListener("DOMContentLoaded", refreshAge, { once: true });
  window.addEventListener("storage", function (e) {
    if (e.key === null || e.key === "zizzan:age") refreshAge();
    if (!activeSheet || activeSheet !== parent) return;
    if (e.key === null || e.key === "zizzan:age" && e.newValue === null) return closeSheet();
    if (e.key === "zizzan:log" || e.key === "zizzan:runs") refreshReport(true);
    if (e.key === "zizzan:teach:v1" || e.key === "zizzan:mypup:v1") refreshReport(false);
  });
  function refreshVillageHome() {
    refreshAge();
    drawJourney();
  }
  $("village").addEventListener("close", refreshVillageHome);
  if (window.ZMyPup) window.ZClub?.init(drawJourney,blip);
  // An existing pup can use the outdoor village. A new one needs the delivery in the lounge.
  if (window.ZVillage && window.VillageScene && window.ZPack && window.ZMyPup &&
      (window.PupLounge || ZMyPup.has())) {
    ZVillage.init(refreshVillageHome,blip,dayKey);
  } else $("villageOpen").disabled = true;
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
  var tapBuf = null, tapLoading = false;
  function blip(f) {
    if (!soundOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      // 12-21: ElevenLabs tap (village/ui_tap.mp3) pitched by f; the oscillator below only plays until it has loaded.
      if (tapBuf) {
        var src = ac.createBufferSource(), tg = ac.createGain();
        src.buffer = tapBuf; src.playbackRate.value = Math.max(0.6, Math.min(1.5, f / 700)); tg.gain.value = 0.7;
        src.connect(tg); tg.connect(ac.destination); src.start(); return;
      }
      if (!tapLoading) {
        tapLoading = true;
        fetch("village/ui_tap.mp3").then(function (r) { return r.arrayBuffer(); }).then(function (b) { ac.decodeAudioData(b, function (d) { tapBuf = d; }, function () {}); }).catch(function () {});
      }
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
  var answer = 0, typed = "", retryTimer, activeSheet, opener;
  function showSheet(modal, button) {
    opener = button;
    activeSheet = modal;
    modal.hidden = false;
    document.querySelector(".app").inert = true;
    modal.querySelector(".sheet").scrollTop = 0;
    modal.querySelector(".x").focus({ preventScroll: true });
  }
  function closeSheet() {
    if (!activeSheet) return;
    if (activeSheet === parent) {
      bkCancel(); resetArmed = 0;
      bkText.value = ""; bkText.hidden = true; bkNote.textContent = "";
    }
    clearTimeout(retryTimer);
    retryTimer = null;
    activeSheet.hidden = true;
    activeSheet = null;
    document.querySelector(".app").inert = false;
    opener.focus({ preventScroll: true });
  }
  document.querySelectorAll(".modal").forEach(function (modal) {
    modal.querySelector(".x").addEventListener("click", closeSheet);
    modal.addEventListener("click", function (e) { if (e.target === modal) closeSheet(); });
  });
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
    var b = e.target.closest("button[data-k]"); if (!b || retryTimer || gate.hidden) return;
    $("gateStatus").textContent = "";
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
    $("gateStatus").textContent = "Try the new question.";
    retryTimer = setTimeout(function () { retryTimer = null; newQ(); }, 350);
  }
  function openGate() {
    $("gateStatus").textContent = "";
    newQ();
    showSheet(gate, $("parentBtn"));
  }
  $("parentBtn").addEventListener("click", openGate);

  /* ---------- parent area ---------- */
  var resetBtn = $("resetBtn"), resetArmed = 0;
  $("parentNav").addEventListener("click", function (e) {
    var b = e.target.closest("button"), to = b && $(b.dataset.to), sheet = parent.querySelector(".sheet"); if (!to) return;
    to.tabIndex = -1; to.focus({ preventScroll: true });
    if (to.id === "weekPreview") sheet.scrollTop = 0;
    else { to.scrollIntoView({ block: "start" }); sheet.scrollTop += to.getBoundingClientRect().top - this.getBoundingClientRect().bottom - 8; }   // just under the bar, however tall large text makes it
  });
  function openParent() { drawReport(); drawPractice(); parent.querySelectorAll(".pnav button").forEach(function (b) { b.hidden = !$(b.dataset.to); }); showSheet(parent, $("parentBtn")); resetBtn.textContent = "Reset all progress"; resetArmed = 0;
    var t = $("bkText"); if (t) { bkCancel(); t.hidden = true; t.value = ""; $("bkNote").textContent = ""; $("bkRestore").textContent = "Restore from code"; } }
  resetBtn.addEventListener("click", function () {
    bkCancel();
    bkRestore.textContent = "Restore from code";
    bkText.value = ""; bkText.hidden = true; bkNote.textContent = "";
    if (!resetArmed || Date.now() < resetArmed.at || Date.now() - resetArmed.at > 4000) {
      try { resetArmed = { data: storedProgress(true), at: Date.now() }; }
      catch (e) { resetArmed = 0; resetBtn.textContent = "Could not erase progress. Nothing was changed."; return; }
      bkTimer = setTimeout(function () { resetArmed = 0; resetBtn.textContent = "Reset all progress"; }, 4000);
      resetBtn.textContent = "Tap again to erase everything";
      return;
    }
    var approved = resetArmed; resetArmed = 0;
    writeApproved(null, approved, function (result) {
      if (result !== "ok") {
        resetBtn.textContent = result === "busy" ? progressBusy : result === "changed" ? progressChanged :
          result === "expired" ? "Reset all progress" :
          result === "partial" ? recoveryWarning : "Could not erase progress. Nothing was changed.";
        return;
      }
      resetBtn.textContent = "All progress erased"; window.dispatchEvent(new Event("progressreset"));
      age = null; drawAges(); drawBank(); drawJourney(); drawThinkTime(); drawReport(); drawPractice();
    });
  });
  /* ZZ1 = base64(gzip(JSON)), ZZ0 = base64(JSON). Old backups can contain unrelated
     storage on the same origin. Only transfer this app's progress and settings. */
  var recoveryWarning = "Some progress could not be recovered. Check your saved data.";
  var progressChanged = "Saved progress changed. Check the latest records and try again.";
  var progressBusy = "Progress is in use. Try again in a moment.";
  // A copy must never see a half-finished restore or reset in another parent window.
  // On older devices, keep the snapshot checks and verified writes below.
  async function progressAccess(my, work) {
    function run(lock) {
      if (my !== bkSeq || parent.hidden) return;
      if (!lock) throw new Error("busy");
      return work();
    }
    var locks = window.navigator?.locks;
    if (!locks?.request) return run(true);
    return locks.request("zizzan:backup", {ifAvailable:true}, run);
  }
  function writeApproved(next, approval, finish) {
    var my = bkSeq, reset = next === null;
    progressAccess(my, function () {
      if (!reset && (bkText.hidden || bkText.readOnly || bkNorm(bkText.value) !== approval.code)) return;
      var elapsed = Date.now() - approval.at;
      finish(elapsed < 0 || elapsed > (reset ? 4000 : 6000) ? "expired" : replaceProgress(next, approval.data));
    }).catch(function () {
      if (my === bkSeq && !parent.hidden) finish("busy");
    });
  }
  var deviceSettings = new Set(["zizzan:sound","zizzan:digOff","zizzan:language","zizzan:thinkTime",
    "tp_lang","tp_vo","plane_sound_v1","plane_calm_v1","plane_fxq_v1","plane_lang_v1","ages_sound_v1","td_lang_v1"]);
  var damagedActivity = /^zizzan:(?:yard|pizza|clock|machine|orders|street|teach):v1:corrupt(?::[1-9][0-9]*)?$/;
  function appKey(k) {
    return deviceSettings.has(k) || damagedActivity.test(k) ||
      /^zizzan:(?:age|ageAt|badges|buff|curriculum|dig|fetchSlice|level|levelBest|log|misses|ops|recipe|recipes|revenge|runs|shared|slices|streak|tryDay|wear|week|wishDay|wishOp|village:1|yard:dough)$/.test(k) ||
      /^zizzan:(?:book|bridge|care|clock|lounge|machine|hide|mypup|orders|placement|pizza|practice|strands|street|teach|welcome|yard):v1$/.test(k) ||
      /^zizzan:(?:(?:book|daily):(?:parade|pups|time-defenders)|bridged:(?:parade|pups|time-defenders):(?:age|level|sound)|pack:v1:(?:active|seen:[0-3]|[0-3]:(?:parade|pups|time-defenders)))$/.test(k) ||
      /^pup-board-(?:how|mute)$/.test(k) ||
      /^tp_(?:(?:age|stage|lvl|lvlsel|coin|ups|lbest|progress|daily|accs|acc|book)_app|tier_(?:[5-9]|1[0-3])|tut_done|stars)$/.test(k) ||
      /^(?:plane_(?:adopt|age|best|bestlv|missions|pilot|stars|tier|totals|trail|tut)|ages_(?:save|wizard|streak|shield|progress)|td_age|gq_kid(?:_(?:rookie|ace|turbo|player|age(?:[5-9]|1[0-3])))?)_v1$/.test(k);
  }
  function collectProgress(reset) {
    var data = Object.create(null);
    for (var i = 0, n = localStorage.length; i < n; i++) {
      var k = localStorage.key(i);
      if (k === null) throw new Error("read");
      if (!appKey(k) && !(reset && k === "ages_kidname_v1")) continue;
      data[k] = localStorage.getItem(k);
      if (data[k] === null) throw new Error("read");
    }
    return data;
  }
  function sameProgress(a, b) {
    var keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every(function (k) { return a[k] === b[k]; });
  }
  function storedProgress(reset) {
    // localStorage.key(i) can shift while a different window is writing.
    var first = collectProgress(reset);
    if (!sameProgress(first, collectProgress(reset))) throw new Error("changed");
    return first;
  }
  function replaceProgress(next, expected) {
    var reset = next === null, old, touched = [];
    if (reset) next = Object.create(null);
    try { old = storedProgress(reset); } catch (e) { return e.message === "changed" ? "changed" : "failed"; }
    if (expected && !sameProgress(old, expected)) return "changed";
    // Curriculum travels with the child's math step. An older code may predate it.
    Object.keys(old).forEach(function (k) {
      if (deviceSettings.has(k) || (k === "zizzan:curriculum" && !(k in next))) next[k] = old[k];
    });
    function write(k, value) {
      if (value === undefined) localStorage.removeItem(k);
      else localStorage.setItem(k, value);
      if (localStorage.getItem(k) !== (value === undefined ? null : value)) throw new Error("save");
    }
    function replace(k) {
      if (localStorage.getItem(k) !== (k in old ? old[k] : null)) throw new Error("changed");
      touched.push(k);
      write(k, next[k]);
    }
    try {
      // Keep old keys until replacement writes have succeeded. Never clear the whole origin.
      Object.keys(next).forEach(function (k) { if (next[k] !== old[k]) replace(k); });
      Object.keys(old).forEach(function (k) { if (!(k in next)) replace(k); });
      if (!sameProgress(next, storedProgress(reset))) throw new Error("changed");
      try { localStorage.removeItem("zizzan:new"); } catch (e) {}   // the note belongs to the progress that has just been replaced (ZNewKid)
      return "ok";
    } catch (e) {
      var restored = true;
      touched.reverse().forEach(function (k) {
        // Retry a temporary failure once. Leave newer progress from another window alone.
        for (var attempt = 0; attempt < 2; attempt++) {
          try {
            var current = localStorage.getItem(k);
            if (current === (k in old ? old[k] : null)) return;
            if (current !== (k in next ? next[k] : null)) break;
            write(k, old[k]);
            return;
          } catch (error) {}
        }
        restored = false;
      });
      return !restored ? "partial" : e.message === "changed" ? "changed" : "failed";
    }
  }
  function checkedData(raw, offer) {
    var data = Object.create(null), keys = Object.keys(raw), progress = false;
    if (keys.length > 5000) throw new Error("bad");
    function object(v) { return v && typeof v === "object" && !Array.isArray(v); }
    function whole(n, min, max) { return Number.isSafeInteger(n) && n >= min && n <= max; }
    function validDay(s) {
      if (typeof s !== "string" || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(s)) return false;
      var p = s.split("-").map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
      return d.getUTCFullYear() === p[0] && d.getUTCMonth() + 1 === p[1] && d.getUTCDate() === p[2];
    }
    // Match the room readers before replacing a good save. A valid day ahead of the local clock
    // is portable: the lounge keeps that receipt untouched until the date catches up.
    function validLounge(s) {
      if (!object(s)) return false;
      if (!Object.keys(s).length) return true;
      return validDay(s.day) &&
        (!("greet" in s) || (Array.isArray(s.greet) && s.greet.every(id => whole(id, 0, 3)))) &&
        ["fed","pizza","bonus","out"].every(k => !(k in s) || typeof s[k] === "boolean") &&
        (!("recipe" in s) || typeof s.recipe === "string") &&
        (!("at" in s) || (Number.isSafeInteger(s.at) && s.at >= 0));
    }
    function validCare(s) {
      var kinds = ["water","soap","med"];
      function time(t) { return whole(t, -8.64e15, 8.64e15); }
      // Older v1 kits held three items per kind and used lastGift in place of gifts.
      return object(s) && (!("v" in s) || s.v === 1) &&
        ["poops","water","bath","items","got","credit","next","gifts","lastGift"].some(k => k in s) &&
        (!("items" in s) || (object(s.items) && kinds.every(k => !(k in s.items) || whole(s.items[k], 0, 3)))) &&
        (!("poops" in s) || (Array.isArray(s.poops) && s.poops.length <= 5 &&
          s.poops.every(p => p && Number.isFinite(p.u) && Number.isFinite(p.v)))) &&
        (!("bath" in s) || (object(s.bath) && [0,1,2,3].every(i => !(i in s.bath) || time(s.bath[i])))) &&
        (!("got" in s) || (object(s.got) && Object.values(s.got).every(n => Number.isSafeInteger(n) && n >= 0))) &&
        (!("credit" in s) || whole(s.credit, 0, 9)) &&
        (!("gifts" in s) || (Array.isArray(s.gifts) && s.gifts.every(k => kinds.includes(k)))) &&
        (s.lastGift == null || kinds.includes(s.lastGift)) &&
        ["sick","first"].every(k => !(k in s) || whole(s[k], -1, 3)) &&
        ["water","safe","next"].every(k => !(k in s) || time(s[k])) && !(s.next < 0);
    }
    // Older saves may lack the previous day's score or the list of completed steps.
    // Do not let a damaged field replace a working save and then read back as zero.
    function validActivity(name, s) {
      if (!object(s)) return false;
      function count(k) { return !(k in s) || whole(s[k], 0, Number.MAX_SAFE_INTEGER); }
      function step(n) { return whole(n, 1, 12); }
      if (name === "bridge") return count("n") && (!("miss" in s) || (Array.isArray(s.miss) &&
        s.miss.every(m => object(m) && validDay(m.d) && object(m.p) && Array.isArray(m.p.rows) && Array.isArray(m.p.pieces))));
      if (name === "strands") return ["yard","pizzeria","ovenclock","toppingmachine","orderbook","pizzastreet"].every(k =>
        !(k in s) || (Array.isArray(s[k]) && s[k].every(row => Array.isArray(row) && step(row[0]) && whole(row[1], 0, 1))));
      var total = {yard:"yards", pizza:"orders", clock:"pizzas", machine:"trays", orders:"books", street:"doors"}[name];
      return [total,"n","r","pn","pr"].every(count) &&
        (!("n" in s && "r" in s) || s.r <= s.n) && (!("pn" in s && "pr" in s) || s.pr <= s.pn) &&
        ["d","pd"].every(k => !(k in s) || validDay(s[k])) &&
        (!("done" in s) || (Array.isArray(s.done) && s.done.every(step))) &&
        (name !== "street" || (["walk","shown","seen"].every(count) && (!("last" in s) || validDay(s.last))));
    }
    // Optional fields were added over time. Reject damaged counters before they can
    // replace a healthy journal, while still accepting pre-story welcome records.
    function validStory(s) {
      if (!object(s) || ("pace" in s && !whole(s.pace, 1, 3))) return false;
      if ("familyPromise" in s && !window.ZPromise?.valid?.(s.familyPromise)) return false;
      if ("pages" in s && (!Array.isArray(s.pages) || s.pages.some(n => !Number.isSafeInteger(n) || n < 0))) return false;
      if ("awards" in s && (!object(s.awards) || Object.entries(s.awards).some(([d, r]) =>
        !validDay(d) || !Array.isArray(r) || !whole(r[0], 0, 3) || !Number.isSafeInteger(r[1]) || r[1] < 1 ||
        (r.length > 2 && !whole(r[2], 1, 3))))) return false;
      var t = s.trip;
      return !("trip" in s) || (object(t) && validDay(t.day) && (t.owner == null || whole(t.owner, 0, 3)) &&
        (!("goal" in t) || whole(t.goal, 1, 3)) && ["balls","games"].every(key => !(key in t) || whole(t[key], 0, 3)));
    }
    keys.forEach(function (k) {
      if (!appKey(k)) return;
      var v = raw[k];
      if (typeof v !== "string") throw new Error("bad");
      if (/^(?:zizzan:(?:age|level|levelBest)|tp_coin_app)$/.test(k) && (!/^\d+$/.test(v) || !Number.isSafeInteger(+v))) throw new Error("bad");
      if (k === "zizzan:age" && (+v < 5 || +v > 13)) throw new Error("bad");
      if (k === "zizzan:level" && (+v < 1 || +v > 27)) throw new Error("bad");
      if (k === "zizzan:levelBest" && !whole(+v, 0, 27)) throw new Error("bad");
      if (k === "zizzan:slices" && (!/^\d+$/.test(v) || !whole(+v, 0, 6))) throw new Error("bad");
      if (k.startsWith("zizzan:pack:v1:") && (!/^\d+$/.test(v) || !whole(+v, 0, k.endsWith(":active") ? 3 : 999999))) throw new Error("bad");
      if (k === "zizzan:wishDay" && !validDay(v)) throw new Error("bad");
      if (k === "zizzan:welcome:v1" && !validStory(JSON.parse(v))) throw new Error("bad");
      if (k === "zizzan:lounge:v1" && !validLounge(JSON.parse(v))) throw new Error("bad");
      if (k === "zizzan:care:v1" && !validCare(JSON.parse(v))) throw new Error("bad");
      var activity = /^zizzan:(bridge|yard|pizza|clock|machine|orders|street|strands):v1$/.exec(k);
      if (activity && !validActivity(activity[1], JSON.parse(v))) throw new Error("bad");
      if (k === "zizzan:week") {
        var week = JSON.parse(v);
        if (!object(week) || !validDay(week.w) || !Array.isArray(week.days) || !week.days.every(validDay)) throw new Error("bad");
      }
      if (k === "zizzan:misses") {
        var misses = JSON.parse(v);
        if (!Array.isArray(misses) || misses.some(m => !object(m) || !validDay(m.d) || typeof m.q !== "string" ||
          !m.q.trim() || !Number.isSafeInteger(m.a) || m.a < 0)) throw new Error("bad");
      }
      if (k === "zizzan:curriculum" && !/^(kr|us)$/.test(v)) throw new Error("bad");
      if (k === "zizzan:ops") {
        var chosen = v.split(",");
        if (new Set(chosen).size !== chosen.length || !chosen.every(op => ["add","sub","mul","div"].includes(op))) throw new Error("bad");
        // The current app represents all four by an absent filter so placement is available.
        if (chosen.length === 4) return;
      }
      if (k === "zizzan:placement:v1") {
        // Older assessments predate the curriculum and retest fields.
        var step = JSON.parse(v);
        if (!object(step) || !Number.isInteger(step.age) || step.age < 5 || step.age > 13 ||
            ("c" in step && !["kr", "us"].includes(step.c)) ||
            ("base" in step && (!Number.isInteger(step.base) || step.base < 0 || step.base > 27)) ||
            ("day" in step && !Number.isSafeInteger(step.day)) ||
            !Array.isArray(step.trail) || step.trail.length >= 6 ||
            step.trail.some(function (n) { return !Number.isInteger(n) || !n || Math.abs(n) > 27; })) throw new Error("bad");
      }
      if (k === "zizzan:practice:v1") {
        var track = JSON.parse(v);
        if (!object(track) || !Number.isInteger(track.base) || track.base < 1 || track.base > 27 ||
            ("day" in track && !Number.isSafeInteger(track.day)) ||
            ("streak" in track && !Number.isSafeInteger(track.streak)) ||
            ("support" in track && !whole(track.support, 0, track.base - 1)) ||
            ["stride","retry","probe","low","high","missed"].some(key => key in track && !whole(track[key], 1, 27)) ||
            typeof track.recent !== "string" || !/^[01]{0,10}$/.test(track.recent)) throw new Error("bad");
      }
      if (k === "zizzan:log") {
        var rows = JSON.parse(v);
        if (!Array.isArray(rows)) throw new Error(offer ? "log" : "bad");
        var valid = rows.filter(r => object(r) && validDay(r.d) && (r.ok === 0 || r.ok === 1));
        if (valid.length !== rows.length) {
          // Only an export can offer a separate copy. Imports remain all or nothing.
          if (!offer || !valid.length) throw new Error(offer ? "log" : "bad");
          offer.log = v;
          offer.kept = valid.length;
          offer.omitted = rows.length - valid.length;
          v = JSON.stringify(valid);
        }
      }
      if (k === "zizzan:runs") {
        var runs = JSON.parse(v);
        if (!object(runs) || !Object.keys(runs).every(validDay) || Object.values(runs).some(function (day) {
          return !object(day) || Object.values(day).some(function (n) { return !Number.isSafeInteger(n) || n < 0; });
        })) throw new Error("bad");
      }
      if (k === "zizzan:mypup:v1") {
        var s = JSON.parse(v);
        if (!object(s) || !object(s.pups) || Object.keys(s.pups).some(function (id) {
          var pup = s.pups[id];
          // Old pups can omit these fields. The growth reader uses signed 32-bit counters.
          return !/^[0-3]$/.test(id) || !object(pup) ||
            ["base", "extra", "kept", "ok", "pp"].some(function (key) {
              return key in pup && !whole(pup[key], 0, 0x7fffffff);
            });
        }) || !Number.isInteger(s.cur) || (Object.keys(s.pups).length ? !s.pups[s.cur] : s.cur !== -1)) throw new Error("bad");
      }
      if (/^(?:zizzan:(?:recipes|book:(?:pups|time-defenders))|tp_(?:accs|book)_app|plane_missions_v1)$/.test(k) && !Array.isArray(JSON.parse(v))) throw new Error("bad");
      if (/^(?:zizzan:(?:badges|dig|wear|book:v1|village:1|hide:v1|teach:v1)|ages_(?:save|streak|shield)_v1|tp_(?:ups|lbest)_app|plane_totals_v1|gq_kid_.+_v1)$/.test(k) && !object(JSON.parse(v))) throw new Error("bad");
      if (!deviceSettings.has(k) && !damagedActivity.test(k) && !/^(?:zizzan:(?:curriculum|ops|bridged:.*)|gq_kid_v1)$/.test(k)) progress = true;
      data[k] = v;
    });
    if (!progress) throw new Error("bad");
    return data;
  }
  /* 12-16: the second tap only counts for the very same checked code. bkPending = {code, at, data}; bkSeq drops any read or
     approval that is older than the last edit / close / reopen / tap. */
  var bkText = $("bkText"), bkNote = $("bkNote"), bkRestore = $("bkRestore"), bkPending = null, bkSeq = 0, bkTimer = 0;
  var bkPartial = $("bkPartial"), bkOffer = null;
  // A held key must count as a single activation. Keep native clicks and keyup intact.
  [resetBtn, bkRestore].forEach(function (button) {
    button.addEventListener("keydown", function (e) {
      if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
    });
  });
  // Restoring can wrap the button label and push the confirmation below the sheet.
  new MutationObserver(function () {
    if (!parent.hidden && bkNote.textContent && bkNote.closest(".backup").contains(document.activeElement))
      bkNote.scrollIntoView({ block: "nearest" });
  }).observe(bkNote, { childList: true, subtree: true, characterData: true });
  function bkNorm(v) { return String(v || "").replace(/\s+/g, ""); }
  function bkCancel() {
    bkSeq++; bkPending = null; clearTimeout(bkTimer);
    bkOffer = null;
    bkNote.tabIndex = -1;
    if (bkPartial) bkPartial.hidden = true;
  }
  function b64(bytes) { var s = "", i; for (i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(t) { var s = atob(t), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  async function pipe(bytes, Stream) {
    var reader = new Blob([bytes]).stream().pipeThrough(new Stream("gzip")).getReader(), parts = [], size = 0;
    while (true) {
      var part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 12e6) { await reader.cancel(); throw new Error("bad"); }
      parts.push(part.value);
    }
    return new Uint8Array(await new Blob(parts).arrayBuffer());
  }
  async function makeBackup(offer, approvedLog) {
    var raw = storedProgress(false);
    if (approvedLog && raw["zizzan:log"] !== approvedLog) throw new Error("changed");
    var data = checkedData(raw, offer);
    if (offer && offer.log && !approvedLog) return;
    var copy = { v: 1, at: new Date().toISOString().slice(0, 10), data: data };
    // Keep the count outside the saved settings. Never include a rejected row.
    if (approvedLog && offer?.omitted) copy.omitted = offer.omitted;
    var bytes = new TextEncoder().encode(JSON.stringify(copy));
    if (bytes.length > 12e6) throw new Error("bad");
    var code = typeof CompressionStream === "function" ? "ZZ1." + b64(await pipe(bytes, CompressionStream)) : "ZZ0." + b64(bytes);
    if (code.length > 6e6) throw new Error("bad");
    var latest = storedProgress(false);
    if (approvedLog && latest["zizzan:log"] !== approvedLog) throw new Error("changed");
    if (!sameProgress(raw, latest)) throw new Error("progress");
    return code;
  }
  async function readBackup(code) {
    if (code.length > 6e6) throw new Error("bad");
    var m = /^ZZ([01])\.([A-Za-z0-9+\/=]+)$/.exec(code);
    if (!m) throw new Error("bad");
    if (m[1] === "1" && typeof DecompressionStream !== "function") throw new Error("old");
    var bytes = unb64(m[2]);
    if (m[1] === "1") bytes = await pipe(bytes, DecompressionStream);
    var o = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes));
    if (!o || o.v !== 1 || !o.data || typeof o.data !== "object" || Array.isArray(o.data)) throw new Error("bad");
    var data = checkedData(o.data);
    if ("omitted" in o && (!Number.isSafeInteger(o.omitted) || o.omitted < 1 ||
      !data["zizzan:log"] || !JSON.parse(data["zizzan:log"]).length)) throw new Error("bad");
    return {at:o.at, data, omitted:o.omitted};
  }
  $("bkCopy").addEventListener("click", copyProgress);
  if (bkPartial) bkPartial.addEventListener("click", copyProgress);
  function copyProgress(e) {
    var partial = e.currentTarget === bkPartial;
    if (partial && !bkOffer) return;
    var offer = {}, approvedLog = partial ? bkOffer : null;
    if (partial) $("bkCopy").focus({preventScroll:true});
    bkCancel(); var my = bkSeq;
    resetArmed = 0; resetBtn.textContent = "Reset all progress"; bkRestore.textContent = "Restore from code";
    bkText.hidden = true; bkText.value = ""; bkNote.textContent = "";
    progressAccess(my, function () { return makeBackup(bkPartial ? offer : null, approvedLog); }).then(function (code) {
      if (my !== bkSeq || parent.hidden) return;
      if (!code) {
        bkOffer = offer.log;
        bkNote.textContent = "This copy will include " + offer.kept + (offer.kept === 1 ? " learning record" : " learning records") +
          " and leave out " + offer.omitted + " with unverified dates or results. Records on this device stay unchanged.";
        bkPartial.hidden = false;
        // Focus the explanation first. A held Enter must never approve a partial copy.
        bkNote.tabIndex = 0;
        bkNote.focus({preventScroll:true});
        bkPartial.scrollIntoView({block:"nearest"});
        return;
      }
      bkText.hidden = false; bkText.readOnly = true; bkText.value = code;
      var done = function () {
        if (my !== bkSeq) return;
        if (partial) bkNote.textContent = "Partial backup copied. Store it where only you can access it.";
        else bkNote.textContent = "Backup code copied (" + Math.ceil(code.length / 1024) + " KB of text). Store it where only you can access it.";
      };
      function manual() {
        if (my !== bkSeq) return;
        bkText.select();
        bkNote.textContent = !partial ? "Select the code above and copy it." :
          "This is a partial backup. Select the code above and copy it.";
      }
      try { navigator.clipboard.writeText(code).then(done, manual); } catch (e) { manual(); }
    }, function (error) {
      if (my !== bkSeq) return;
      if (error.message === "busy") bkNote.textContent = progressBusy;
      else if (error.message === "changed" && approvedLog) bkNote.textContent =
        "The answer history changed. Select Copy backup code to check it again.";
      else if (error.message === "changed" || error.message === "progress") bkNote.textContent = progressChanged;
      else if (error.message === "log") bkNote.textContent =
        "We could not verify the answers. No backup was made. Records on this device stay unchanged.";
      else bkNote.textContent = "Could not make a backup on this device.";
    });
  }
  bkRestore.addEventListener("click", function () {
    resetArmed = 0; resetBtn.textContent = "Reset all progress";
    if (bkText.hidden || bkText.readOnly) { bkCancel(); bkText.hidden = false; bkText.readOnly = false; bkText.value = ""; bkText.focus(); bkNote.textContent = "Paste your backup code above, then tap Restore."; bkRestore.textContent = "Restore"; return; }
    var code = bkNorm(bkText.value);
    var confirmed = bkPending && bkPending.code === code && Date.now() >= bkPending.at &&
      Date.now() - bkPending.at <= 6000 && bkPending;
    bkCancel(); var my = bkSeq;   // any older read or approval is void from here
    readBackup(code).then(function (o) {
      if (my !== bkSeq || parent.hidden || bkText.hidden || bkText.readOnly || bkNorm(bkText.value) !== code) return;   // edited, closed or tapped again meanwhile
      var keys = Object.keys(o.data), n = keys.length;
      if (!confirmed) {
        try { bkPending = { code: code, data: storedProgress(false), at: Date.now() }; }
        catch (e) {
          bkRestore.textContent = "Restore";
          bkNote.textContent = e.message === "changed" ? progressChanged : "Could not restore on this device. Nothing was changed.";
          return;
        }
        bkTimer = setTimeout(function () { if (my !== bkSeq) return; bkCancel(); bkRestore.textContent = "Restore"; bkNote.textContent = "Restore was not confirmed. Nothing was changed."; }, 6000);
        bkRestore.textContent = "Tap again to replace this device's progress";
        var when = /^\d{4}-\d{2}-\d{2}$/.test(o.at) ? o.at : "an unknown day";
        bkNote.textContent = o.omitted ?
          "Partial backup from " + when + ". " + o.omitted + (o.omitted === 1 ? " learning record was" : " learning records were") +
          " left out. It replaces your ZIZZAN progress." :
          "Backup from " + when + " (" + n + " saved items). It replaces your ZIZZAN progress.";
        return;
      }
      writeApproved(o.data, confirmed, function (result) {
        if (result !== "ok") {
          bkRestore.textContent = "Restore";
          bkNote.textContent = result === "busy" ? progressBusy : result === "changed" ? progressChanged :
            result === "expired" ? "Restore was not confirmed. Nothing was changed." :
            result === "partial" ? recoveryWarning : "Could not restore on this device. Nothing was changed.";
          return;
        }
        bkRestore.disabled = resetBtn.disabled = $("bkCopy").disabled = true;
        bkNote.textContent = "Restored! Reloading…"; setTimeout(function () { location.reload(); }, 700);
      });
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
  // Prepare the mail draft as soon as the parent area works, even before the last scripts arrive.
  (function () {
    var fb = $("fbLink"); if (!fb) return;
    var v = (BUILD.version || "?") + (BUILD.builtAt ? " build " + String(BUILD.builtAt).slice(0, 16).replace("T", " ") : "");
    var prompt = "What happened?\nPlease do not include names, personal details or your backup code.";
    var body = (window.ZHomeKo ? ZHomeKo.text(prompt) : prompt) + "\n\n\n(ZIZZAN " + v + ")";
    fb.href = "mailto:hello@zoopan.app?subject=" + encodeURIComponent("ZIZZAN feedback (" + v + ")") + "&body=" + encodeURIComponent(body);
  })();

  // Returning from a document also requires a fresh parent check.
  if (location.hash === "#parent") {
    // The village has already seen the return link. Consume it before the browser
    // tries to focus the hidden parent section during the rest of page loading.
    try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) {}
    openGate();
    // Some embedded browsers may disallow history changes.
    window.addEventListener("pageshow", function () {
      if (activeSheet === gate && document.activeElement === document.body) $("gateClose").focus({ preventScroll: true });
    }, { once: true });
  }
  window.addEventListener("pagehide", closeSheet);
  document.addEventListener("keydown", function (e) {
    if (!activeSheet || e.defaultPrevented || e.isComposing || document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") { e.preventDefault(); closeSheet(); return; }
    if (e.key === "Tab") {
      var stops = Array.from(activeSheet.querySelectorAll("button:enabled, a[href], textarea:enabled, input:enabled, select:enabled, summary, [tabindex]"))
        .filter(function (el) { return el.tabIndex >= 0 && el.getClientRects().length; });
      var i = stops.indexOf(document.activeElement);
      if (i < 0 || (e.shiftKey ? i === 0 : i === stops.length - 1)) {
        e.preventDefault();
        stops[e.shiftKey ? stops.length - 1 : 0].focus();
      }
    }
    if (activeSheet !== gate || e.ctrlKey || e.metaKey || e.altKey) return;
    var key = e.key === "Backspace" ? "del" : e.key;
    if (/^(?:[0-9]|del)$/.test(key)) {
      e.preventDefault();
      if (!e.repeat) pad.querySelector('[data-k="' + key + '"]').click();
    }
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
      ["owl", "time-defenders/art/owl", "Roni's Question"], ["boss", "time-defenders/art/boss", "Raccoon Boss"], ["troll", "time-defenders/art/troll", "Big Bear"], ["slime", "time-defenders/art/slime", "Chipmunk"],
      ["ghost", "time-defenders/art/ghost", "Hiding Chameleon"], ["imp", "time-defenders/art/imp", "Speedy Mouse"], ["bat", "time-defenders/art/bat", "Pigeon"], ["shell", "time-defenders/art/shell", "Rock Turtle"]] }
  ];
  /* Skill medals match zizzan-bridge.js. Each saved badge maps a step to its earned day. */
  var SKILLS = ["Make 5", "Make 9", "Add & take to 9", "Make 10", "Numbers to 100", "Teen sums", "Two-digit + one",
    "Tens & two-digit", "Carry over 10", "Borrow from 10", "Two-digit carry", "Two-digit borrow", "Times 2·3·4·5",
    "Times 6·7·8·9", "Three-digit sums", "Sharing ÷", "Two-digit × one", "Remainders", "Fractions & big numbers",
    "Two-digit × and ÷", "Fraction & decimal sums", "Order of operations", "Factors & multiples", "Unlike fractions",   // 12-19 steps 20-27 (zizzan-bridge.js SKILL)
    "Fraction & decimal ×, averages", "Fraction & decimal ÷, percent", "Ratios"];
  window.ZSkillNames = SKILLS;   // mathmap.js
  function medals() { try { var b = JSON.parse(get("zizzan:badges") || "{}"); return b && typeof b === "object" && !Array.isArray(b) ? b : {}; } catch (e) { return {}; } }
  function medalTries(rows) {   // level -> right-first-try count in the last 10 sums at that level
    var by = {};
    rows.forEach(function (r) { (by[r.l] = by[r.l] || []).push(r.ok); });
    var out = {}; for (var k in by) { var a = by[k].slice(-10); out[k] = { n: a.length, ok: a.reduce(function (s, x) { return s + x; }, 0) }; }
    return out;
  }
  PAGES.push({ id: "medals", name: "Medals", medal: true, hint: "Get 9 right on your first try at one step. Up to 10 recent questions count. Finish any game to collect your medal.",
    list: SKILLS.map(function (n, i) { return [String(i + 1), null, n]; }) });
  var ACCS = [["cap", "Backward Cap", 30], ["headphones", "Gamer Headphones", 50], ["ninja", "Ninja Headband", 60], ["viking", "Viking Helmet", 80],
    ["cape", "Hero Cape", 100], ["helmet", "Space Helmet", 120], ["wings", "Rainbow Wings", 150], ["crown", "Golden Crown", 200],
    /* 12-11 topping hats: no price, unlocked by saving the topping in Pizza Defenders (zizzan-bridge.js earnTopping) */
    ["pepperoni", "Pepperoni Beret", 0], ["mushroom", "Mushroom Cap", 0], ["olive", "Olive Headband", 0], ["cheese", "Cheese Hat", 0], ["pineapple", "Pineapple Crown", 0], ["tomato", "Tomato Hat", 0]];
  /* where each outfit sits on Dough (dog_dough_1, head = x 61%, y 14-34% of the square view): [top %, width %, centre x %, behind dog] */
  var WEAR = { cap: [5, 26, 62], headphones: [11, 30, 62], ninja: [10, 24, 62], viking: [3, 28, 62], cape: [30, 30, 50], helmet: [9, 40, 62], wings: [22, 62, 42, 1], crown: [1, 22, 62],
    pepperoni: [5, 26, 62], mushroom: [3, 28, 62], olive: [4, 26, 62], cheese: [3, 26, 62], pineapple: [-6, 22, 62], tomato: [4, 26, 62] };
  function jget(k) {
    try { var data = JSON.parse(get(k) || "[]"); return Array.isArray(data) ? data : []; }
    catch (e) { return []; }
  }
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
  function owned(pg) {
    var o = pg.medal ? medals() : jget(pg.key);
    return pg.list.filter(function (x) { return pg.medal ? !!o[x[0]] : o.indexOf(x[0]) >= 0; }).length;
  }
  function medalProgress() {
    var now = new Date(), keys = [], last;
    for (var j = 13; j >= 0; j--) keys.push(dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - j)));
    // Use only dated attempts at real steps. Reviews borrow the skill of the original miss.
    var rows=jget("zizzan:log"), steps=window.ZPlacement?.stepRows?.(rows) || [];
    if (steps.length) last=steps[steps.length-1].l;
    var week=ZAdventure.reportWeek(rows,keys), tries=medalTries(steps);
    var t=tries[last], retry=week.retryByStep[last], text="";
    if (t) {
      text='<b>'+SKILLS[last-1]+'</b><span>Latest step · '+t.ok+'/'+t.n+' right first try</span>';
      if (retry) {
        text+='<span>Last 7 days · First review · '+retry.firstRight+' of '+retry.tried+' correct</span>';
        if (retry.later) text+='<span>'+ZAdventure.reviewGain(retry,document.documentElement.lang==="ko")+'</span>';
      }
    } else text='<b>Try a few questions to see your progress.</b>';
    var action="", label="";
    if (!age) text+='<span>Choose your age on the home screen to start.</span>';
    else if ($("villageOpen").disabled) text+="<span>Reload on the home screen to open Puppy Village.</span>";
    else if (!window.ZMyPup.has()) { action="adopt"; label="Meet my puppy"; }
    else if (window.ZPlacement?.next()) { action="tryout"; label="Find my level"; }
    else if (ZVillage.reviewCount()) { action="review"; label="Review with my pup"; }
    else { action="fetch"; label="Play Number Fetch"; }
    var button=action?'<button type="button" id="medalPlay" data-play="'+action+'">'+label+'</button>':"";
    return {tries:tries,html:'<div class="medal-plan"><div>'+text+'</div>'+button+'</div>'};
  }
  $("albumGrid").addEventListener("click",function(e){
    var b=e.target.closest("#medalPlay");
    if (!b || activeSheet!==album) return;
    closeSheet();
    if (b.dataset.play==="adopt") $("villageOpen").click();
    else document.dispatchEvent(new CustomEvent("pupmailplay",{detail:b.dataset.play}));
  });
  function drawAlbum() {
    var total = 0, have = 0;
    PAGES.forEach(function (pg) { total += pg.list.length; have += owned(pg); });
    $("albumN").textContent = have + " / " + total;
    $("albumTabs").innerHTML = PAGES.map(function (pg, i) {
      return '<button type="button" role="tab" tabindex="' + (i === tab ? 0 : -1) + '" aria-selected="' + (i === tab) + '" class="' + (i === tab ? "on" : "") + '" data-tab="' + i + '">' + pg.name + "<small>" + owned(pg) + "/" + pg.list.length + "</small></button>";
    }).join("");
    var pg = PAGES[tab], own = pg.medal ? [] : jget(pg.key);
    $("albumHint").textContent = owned(pg) === pg.list.length ? "Page complete! Great job!" : pg.hint;
    if (pg.medal) {
      var M = medals(), progress = medalProgress();
      $("albumGrid").innerHTML = progress.html + pg.list.map(function (x) {
        var has = !!M[x[0]], t = progress.tries[x[0]], prog = t ? '<em>First try · ' + t.ok + "/" + t.n + "</em>" : "";
        return '<div class="stk medal' + (has ? " own" : "") + '"><b>' + x[0] + "</b><span>" + x[2] + "</span>" + prog + "</div>";
      }).join("");
      return;
    }
    $("albumGrid").innerHTML = pg.list.map(function (x, i) {
      var has = own.indexOf(x[0]) >= 0;
      return '<div class="stk' + (has ? " own" : "") + '" style="--tilt:' + ((i * 37 % 7) - 3) + 'deg"><img src="' + x[1] + ".webp" + (/^pups\/art\/(boss|snowking|squirrelboss)$/.test(x[1]) ? "?v=1221" : "") + '" alt="" loading="lazy"><span>' + (has ? x[2] : "?") + "</span></div>";
    }).join("");
  }
  $("albumTabs").addEventListener("click", function (e) { var b = e.target.closest("[data-tab]"); if (!b) return; tab = +b.dataset.tab; drawAlbum(); this.children[tab].focus(); blip(700); });
  /* 12-24 every judge: eleven things to tap on the first home screen. A child who has just met the first pup sees the stickers
     and the closet when there is something in them, or after three days. (The math map stays: the age is changed there.) Earlier players have no "zizzan:new" note
     and keep the whole screen. The note is "start|what has appeared", so nothing that has appeared goes away again. */
  window.ZNewKid = function () {
    var home = document.querySelector(".meadow"), note = String(get("zizzan:new") || "").split("|"), since = Date.now() - Number(note[0]), seen = (note[1] || "").split(",").filter(Boolean);
    var early = Number(note[0]) > 0 && since >= 0 && since < 3 * 864e5, can = !early ? {} : {
      stickers: PAGES.some(function (pg) { return owned(pg) > 0; }),
      closet: bones() >= ACCS[0][2] || jget(ACC_OWN).length > 0
    };
    var fresh = Object.keys(can).filter(function (k) { return can[k] && seen.indexOf(k) < 0; });
    if (fresh.length) { seen = seen.concat(fresh); set("zizzan:new", note[0] + "|" + seen.join(",")); }
    ["stickers", "closet"].forEach(function (k) { home.classList.toggle("wait-" + k, early && seen.indexOf(k) < 0); });
  };
  $("stickerBtn").addEventListener("click", function () { drawAlbum(); showSheet(album, this); blip(780); });

  /* closet: 12-14 token loop stage C = each pup has its own outfit (zizzan:wear {0..3: id}, same as zizzan-bridge.js).
     The outfit is fitted to the pup's head found from the picture's outline (same rule as the games), so all four pups work. */
  var closet = $("closet"), PUPS4 = [["olive", "Olive"], ["dough", "Dough"], ["roni", "Roni"], ["cheddar", "Cheddar"]];
  /* 12-19: the closet tabs show the kid's own name for an adopted pup (ZMyPup.label gives cleaned text), else the default */
  function pupLabel(i) { try { var n = window.ZMyPup && window.ZMyPup.label && window.ZMyPup.label(i); if (n) return n; } catch (e) {} return PUPS4[i][1]; }
  var FIT = { cap: ["front", 0.95, 0.12], headphones: ["front", 1.2, 0.42], ninja: ["front", 0.92, 0.2], viking: ["front", 1.05, 0.1],
    helmet: ["front", 1.3, 0.5], crown: ["front", 0.72, -0.08], cape: ["back", 0.95, 0.58], wings: ["back", 1.55, 0.45],
    pepperoni: ["front", 1.0, 0.1], mushroom: ["front", 1.05, 0.06], olive: ["front", 1.0, 0.22], cheese: ["front", 0.95, 0.08], pineapple: ["front", 0.8, -0.2], tomato: ["front", 0.95, 0.1] };
  function activePup(read = get) { var v = parseInt(read("zizzan:pack:v1:active"), 10); return v >= 0 && v < 4 ? v : 0; }
  var closetPup = null, WORN = ["cap", "headphones", "ninja", "viking", "cape", "helmet", "wings", "crown"];
  function wearMap(read = get) {
    var raw = read("zizzan:wear");
    if (raw === null) { var o = read(ACC_ON) || ""; return { 0: o, 1: o, 2: o, 3: o }; }
    try { var m = JSON.parse(raw); if (m && typeof m === "object" && !Array.isArray(m)) return m; } catch (e) {}
  }
  // Save the item and selection before spending bones. Roll back the successful writes on an error.
  function saveChoice(listKey, id, cost, selection, removeOnly) {
    var previous = {}, written = [], status = $("closetStatus");
    // Only a missing map may inherit the old shared outfit. A failed read must stop checkout.
    function snapshot(k) {
      try { previous[k] = localStorage.getItem(k); }
      catch (e) { previous[k] = localStorage.getItem(k); }
      return previous[k];
    }
    status.hidden = true;
    try {
      var own = JSON.parse(snapshot(listKey) ?? "[]");
      if (!Array.isArray(own)) throw new Error("Bad inventory");
      if (!removeOnly && !cost && id && !own.includes(id)) {
        // A different window can replace the collection after the button showed Wear or Use.
        status.hidden = false;
        status.textContent = "Items changed. Check the price before buying.";
        return true; // Refresh the list and keep focus on the same item.
      }
      if (listKey === ACC_OWN) {
        var worn = wearMap(snapshot);
        if (!worn) throw new Error("Bad outfits");
        if (removeOnly && worn[closetPup] !== id) return true; // Another window changed this outfit.
        worn[closetPup] = removeOnly ? "" : id;
        selection = {"zizzan:wear": JSON.stringify(worn)};
        if (closetPup === activePup(snapshot)) {
          if (!(ACC_ON in previous)) snapshot(ACC_ON);
          selection[ACC_ON] = worn[closetPup];
        }
      }
      var buying = cost > 0 && !own.includes(id);
      if (buying) {
        var raw = snapshot(BANK), balance = Number(raw);
        if (!/^\d+$/.test(raw ?? "0") || !Number.isSafeInteger(balance)) throw new Error("Bad balance");
        if (balance < cost) { drawCloset(); drawBank(); return false; }
        selection[listKey] = JSON.stringify(own.concat(id));
        selection[BANK] = String(balance - cost);
      }
      for (var key of Object.keys(previous)) {
        if (!(key in selection) && localStorage.getItem(key) !== previous[key]) throw new Error("Changed");
      }
      for (var k of Object.keys(selection)) {
        var current = localStorage.getItem(k);
        if (k in previous && current !== previous[k]) throw new Error("Changed");
        previous[k] = current;
        if (previous[k] === selection[k]) continue;
        written.push(k);
        localStorage.setItem(k, selection[k]);
        if (localStorage.getItem(k) !== selection[k]) throw new Error("Save did not persist");
      }
      blip(buying ? 990 : 660);
      return true;
    } catch (e) {
      var restored = true;
      written.reverse().forEach(function (k) {
        try {
          var now = localStorage.getItem(k);
          if (now === previous[k]) return;
          if (now !== selection[k]) { restored = false; return; }
          if (previous[k] === null) localStorage.removeItem(k);
          else localStorage.setItem(k, previous[k]);
          if (localStorage.getItem(k) !== previous[k]) restored = false;
        } catch (error) { restored = false; }
      });
      status.hidden = false;
      status.textContent = restored ? "Could not save. Your bones were not spent." :
        "Could not confirm the save. Check your items and bones before trying again.";
      return false;
    }
  }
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
    $("recGrid").innerHTML = RECIPES.map(function (r,i) {
      var has = !r[2] || own.indexOf(r[0]) >= 0, eq = on === r[0];
      return '<button type="button" class="acc rec' + (eq ? " on" : "") + '" data-rec="' + r[0] + '"' + (has ? ' aria-pressed="' + eq + '" aria-describedby="recAction' + i + '"' : ' data-buy="1"') + (!has && n < r[2] ? " disabled" : "") +
        ' aria-label="' + r[1] + ": " + r[4] + (has ? "" : ", " + r[2] + " bones") + '"><i aria-hidden="true">' + r[3] + "</i><b>" + r[1] + "</b><small>" + r[4] + '</small><span id="recAction' + i + '">' +
        (eq ? "Baking next" : has ? "Use" : '<img class="zb" src="village/bone.webp" alt="bones"> ' + r[2]) + "</span></button>";
    }).join("");
  }
  $("recGrid").addEventListener("click", function (e) {
    var b = e.target.closest("[data-rec]"); if (!b || b.disabled) return;
    var id = b.dataset.rec, r = RECIPES.filter(function (x) { return x[0] === id; })[0];
    if (!r || !saveChoice("zizzan:recipes", id, b.dataset.buy === "1" ? r[2] : 0, {"zizzan:recipe": id})) return;
    drawCloset(); drawBank();
    this.querySelector('[data-rec="' + id + '"]').focus({ preventScroll: true });
  });
  function drawCloset() {
    drawRecipes();
    if (closetPup === null) closetPup = activePup();
    var own = jget(ACC_OWN), M = wearMap() || {}, on = M[closetPup] || "", n = bones();
    $("closetN").textContent = n;
    $("closetPups").innerHTML = PUPS4.map(function (p, i) {
      return '<button type="button" role="tab" tabindex="' + (i === closetPup ? 0 : -1) + '" aria-selected="' + (i === closetPup) + '" class="cpup' + (i === closetPup ? " on" : "") + '" data-pup="' + i + '"><img src="' + PG + "dog_" + p[0] + '_1.webp" alt="">' +
        (M[i] && FIT[M[i]] ? '<i style="background-image:url(' + PG + "acc_" + M[i] + '.webp)"></i>' : "") + "<span>" + pupLabel(i) + "</span></button>";
    }).join("");
    // 12-21 (floating sticker looked wrong on the tablet): bone items show an AI picture of the pup actually wearing it (closet/<pup>_<item>.webp).
    var drawn = WORN.indexOf(on) >= 0;
    var pupImg = $("closetPup"), src = drawn ? "closet/" + PUPS4[closetPup][0] + "_" + on + ".webp" : PG + "dog_" + PUPS4[closetPup][0] + "_1.webp";
    if (pupImg.getAttribute("src") !== src) { pupImg.src = src; pupImg.alt = pupLabel(closetPup); }
    pupImg.classList.toggle("drawn", drawn);
    var w = $("closetWear");
    if (drawn) { w.hidden = true; w.dataset.id = ""; }
    else if (on && FIT[on]) { w.dataset.id = on; w.style.visibility = "hidden"; w.hidden = false; var ws = PG + "acc_" + on + ".webp"; if (w.getAttribute("src") !== ws) w.src = ws; else requestAnimationFrame(fitWear); }
    else { w.hidden = true; w.dataset.id = ""; }
    $("accGrid").innerHTML = ACCS.map(function (a) {
      var has = own.indexOf(a[0]) >= 0, eq = on === a[0];
      var top = !a[2], tag = eq && !has ? "Take off" : eq ? "Wearing" : has ? "Wear" : top ? "🍕 Pizza Defenders" : '<img class="zb" src="village/bone.webp" alt="bones"> ' + a[2];
      return '<button type="button" class="acc' + (eq ? " on" : "") + (top && !has && !eq ? " locked" : "") + '" data-acc="' + a[0] + '"' + (eq ? ' data-remove="1"' : !has && !top ? ' data-buy="1"' : "") + (!has && !eq && (top || n < a[2]) ? " disabled" : "") + '><img src="' + PG + "acc_" + a[0] + '.webp" alt=""><b>' + a[1] + "</b><span>" + tag + "</span></button>";
    }).join("");
  }
  $("accGrid").addEventListener("click", function (e) {
    var b = e.target.closest("[data-acc]"); if (!b || b.disabled) return;
    var id = b.dataset.acc, a = ACCS.filter(function (x) { return x[0] === id; })[0];
    if (!a || !saveChoice(ACC_OWN, id, b.dataset.buy === "1" ? a[2] : 0, null, b.dataset.remove === "1")) return;
    drawCloset(); drawBank();
    this.querySelector('[data-acc="' + id + '"]').focus({ preventScroll: true });
  });
  $("closetPups").addEventListener("click", function (e) { var b = e.target.closest("[data-pup]"); if (!b) return; closetPup = +b.dataset.pup; drawCloset(); this.children[closetPup].focus(); blip(620 + closetPup * 60); });
  function openCloset() { closetPup = null; $("closetStatus").hidden = true; drawCloset(); showSheet(closet, this); blip(780); }
  $("closetBtn").addEventListener("click", openCloset);
  $("bank").addEventListener("click", openCloset);
  /* ---------- 12-07 parent report: last 7 days, from zizzan:log / zizzan:runs written by zizzan-bridge.js ---------- */
  function dayKey(dt) { return dt.getFullYear() + "-" + (dt.getMonth() + 1) + "-" + dt.getDate(); }
  function weeklyRuns(days) {
    try {
      var runs = JSON.parse(localStorage.getItem("zizzan:runs") ?? "{}"), count = 0;
      if (!runs || typeof runs !== "object" || Array.isArray(runs)) return null;
      for (var [key, games] of Object.entries(runs)) {
        // A restored day and a new game can use different zero padding.
        if (!Object.hasOwn(days, key.replace(/-0(?=\d(?:-|$))/g, "-"))) continue;
        if (!games || typeof games !== "object" || Array.isArray(games)) return null;
        for (var n of Object.values(games)) {
          if (!Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(count + n)) return null;
          count += n;
        }
      }
      return count;
    } catch (e) { return null; }
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var rNote = { cur: "", chk: "", level: "" };
  var saveWarning = "Could not save. Please check your storage and try again.";
  function redrawReportAt(control, selector) {
    var focused = document.activeElement === control;
    drawReport();
    if (!focused) return;
    var next = $("report").querySelector(selector + ":enabled") || $("report").querySelector("[data-lv]:enabled");
    if (next) next.focus();
  }
  // Grades are estimates. The actual challenge depends on the entry step and the next practice plan.
  function challengeGuide(band, track, limited) {
    if (!band) return [];
    var lines = ["The starting point for this age and curriculum is step " + band.start + "."];
    if (limited) lines.push("Practising selected operations keeps the saved step unchanged.");
    if (!track || limited) return lines;
    var s = track.state || {}, early = track.base < band.start && !s.settled;
    if (track.slot === "builder") lines.push("Practice is on step " + track.lv + ". The saved step stays the same.");
    else if (track.slot === "up") lines.push(s.probe === track.lv ?
      "One more correct first try in the step " + track.lv + " challenge moves your child up." :
      "The next challenge is step " + track.lv + ". Two correct first tries in a row move your child up.");
    else if (track.base === 27) lines.push("This is the last step. Your child can keep practising here.");
    else {
      if (early && s.retry) lines.push("One correct first try here opens a closer challenge.");
      else lines.push(early ? "A challenge usually opens after 5 correct first tries in a row." :
        "A challenge usually opens with 9 of the last 10 questions right on the first try.");
      lines.push("Getting both challenge questions right on the first try moves your child up.");
      if (track.base > 1) lines.push("Two misses in a row can bring easier practice without lowering the saved step.");
    }
    return lines;
  }
  // Keep the open report consistent across tabs without resetting a family activity or a backup in progress.
  function refreshReport(historyChanged) {
    var control = document.activeElement, details = ["#teMemory", "#weekPreview .zw-more", "#report .rmore"];
    var expanded = details.filter(function (s) { return parent.querySelector(s)?.open; });
    var reading = details.find(function (s) { return parent.querySelector(s)?.contains(control); });
    if (historyChanged) drawReport(true);
    else window.ZTeach?.parent?.($("weekPreview"));
    expanded.forEach(function (s) { var el = parent.querySelector(s); if (el) el.open = true; });
    if (!control || control.isConnected) return;
    var next = reading ? parent.querySelector(reading + " summary") : control.id && $(control.id);
    for (var k of ["lv", "cur", "chk", "note"]) {
      if (control.dataset[k]) next = parent.querySelector('[data-' + k + '="' + control.dataset[k] + '"]:enabled');
    }
    (next || $("parentClose")).focus({ preventScroll: true });
  }
  function drawReport(historyChanged) {
    var el = $("report"); if (!el) return;
    var L = ZAdventure.readReportLog();
    var days = [], now = new Date();
    var keys = [];
    for (var j=13;j>=0;j--) keys.push(dayKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-j)));
    var ko = document.documentElement.lang === "ko", week = ZAdventure.reportWeek(L,keys);
    var focus = ZAdventure.weeklyFocus(week, ko, get("zizzan:ops"));
    var notice = "", recoverable = false;
    if (week.damaged) {
      recoverable = L?.some(r => r?.d && window.ZPlacement?.validLogRow?.(r));
      var warning = recoverable ?
        "The history is incomplete. These totals use readable answers only. Backup shows how many answers would be left out." :
        "We couldn't read the answer history. Keep your previous backup safe.";
      notice = '<div class="history-notice"><p id="historyWarning" role="status">' + warning + '</p>' +
        (recoverable ? '<button type="button" id="historyBackup" class="pbtn" aria-describedby="historyWarning">' +
          'Go to backup</button>' : "") + '</div>';
    }
    var recent = week.limited ? "" : window.ZSlips?.top(window.ZPlacement?.stepRows?.(week.current) || [], ko);
    $("weekPreview").innerHTML = notice + (week.damaged && !week.current.length ? "" : weeklySnapshot(L,keys,ko,week,focus,esc(recent || "")));
    // 12-23 yards, pizza orders, oven pizzas, machine trays and book pages keep their own counts: the sum log never sees them.
    var six = ["ZYard", "ZPizza", "ZClock", "ZMachine", "ZOrders", "ZStreet"], totals = six.map(function (k) { return window[k]?.total?.() || 0; });   // read once: the bars below go with these numbers
    var beyond = window.ZAdventure?.beyond?.(...totals, ko);
    // 12-24 a bar under each line: how many of that activity's six steps are done. Same order as beyond(), only those that have been played.
    var played6 = six.filter(function (k, i) { return totals[i] > 0; });
    if (beyond) $("weekPreview").insertAdjacentHTML("beforeend", '<p class="zw-beyond" data-noko' + (ko ? ' lang="ko"' : "") + ">" + esc(beyond).split(" · ").map(function (line, i) {
      var n = i && window[played6[i - 1]]?.done?.().length, of = i && window[played6[i - 1]]?.stepCount || 6;   // an activity with more than six steps says so
      return "<span>" + line + (i ? '<u data-of="' + ZAdventure.sixth(n, ko, of) + '" style="--of:' + Math.round(n / of * 100) + '%"></u>' : "") + "</span>";
    }).join("<i> · </i>") + "</p>");
    window.ZTeach?.parent?.($("weekPreview"));
    if (window.ZMathHow) $("weekPreview").insertAdjacentHTML("beforeend", window.ZMathHow());
    window.ZHide?.parent($("parentNote"), week.current.length > 0);
    if (!historyChanged) window.ZPromise?.parent($("familyPromise"));
    if (window.ZMathStrip) window.ZMathStrip($("stepStrip"));
    if (recoverable) $("historyBackup").onclick = function () {
      $("bkCopy").focus({preventScroll:true});
      $("bkCopy").scrollIntoView({block:"center"});
    };
    var period = "Last 7 days";
    el.setAttribute("aria-label",period);
    var weeklyTitle = "<h3>" + period + "</h3>" + (week.partial && !week.damaged ? '<p class="rnote">' +
      "Answer counts and accuracy use the latest 800 saved answers. Earlier practice days may be missing.</p>" : "");
    for (var i = 6; i >= 0; i--) { var dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); days.push({ k: dayKey(dt), name: i === 0 ? "Today" : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dt.getDay()], n: 0, ok: 0 }); }
    var inWeek = {}; days.forEach(function (d) { inWeek[d.k] = d; });
    var W = week.current;
    /* 12-14 one math level for all games (zizzan:level). Parent can nudge it with - / +. */
    /* 12-19 the ladder is always steps 1-27. The grade shown next to a step and the usual range for the age follow the
       curriculum chosen here (ZPlacement, Korea or US), not the app language. Grade of a step: Korean units 1-10 / 11-14 /
       15-19 / 20-21 / 22-25 / 26-27 = grades 1-6; US Common Core by the first step each grade reaches (placement.js):
       kindergarten 1-2, then grades 1-6 from steps 3 / 9 / 13 / 17 / 20 / 23. */
    var ALLSK = SKILLS;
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
    var steps = ZP.stepRows?.(L) || [];
    var atLv = steps.filter(function (a) { return LV && a.l === LV; }).slice(-20), lvPct = atLv.length >= 5 ? Math.round(100 * atLv.reduce(function (s, a) { return s + a.ok; }, 0) / atLv.length) : null;
    var track = null;
    try { if (LV && !nx && has("plan")) track = ZP.plan(); } catch (e) {}
    var guide = challengeGuide(band, track, !!get("zizzan:ops"));
    if (lvPct !== null) guide.push("First-try accuracy over the last " + atLv.length + " answers at this step was " + lvPct + "%.");
    if (atLv.some(function (a) { return a.similar === 1; })) guide.push("Extra questions count toward medals but do not change the step.");
    var lvH = '<h3 id="pLevel">Math level</h3><div class="rlv"><button type="button" data-lv="-1" aria-label="Easier"' + (LV === 1 ? " disabled" : "") + '>−</button><div>' +
      (LV ? "<b>Step " + LV + " of 27</b><span>" + esc(ALLSK[LV - 1]) + "</span><small>" + (cur === "kr" ? "Korean" : "US") + " curriculum: about " + (gradeOf(LV) ? "grade " + gradeOf(LV) : "kindergarten") + "</small>"
        : "<b>Not set yet</b><span>" + (get("zizzan:ops") ? "Turn on all practice types below to start a level check." : "Choose Level check in the village to answer 6 short questions.") + "</span>") +
      '</div><button type="button" data-lv="1" aria-label="Harder"' + (LV >= LVTOP ? " disabled" : "") + ">+</button></div>" +
      (rNote.level ? '<p class="rnote rwarn" role="status">' + rNote.level + "</p>" : "") +
      (guide.length ? '<details class="rmore"><summary>How the level moves</summary><p class="rnote"><span>' + guide.map(esc).join("</span> <span>") + "</span></p></details>" : "");
    var curH = "", chkH = "";
    if (has("choose")) {
      var gr = band ? +band.grade : 0;
      curH = '<h3>Curriculum</h3><div class="rcur" role="group" aria-label="Curriculum">' + [["kr", "Korea"], ["us", "United States"]].map(function (c) {
        return '<button type="button" data-cur="' + c[0] + '" aria-describedby="courseEffect" aria-pressed="' + (cur === c[0]) + '">' + c[1] + "</button>"; }).join("") + '</div><p class="rnote" id="courseEffect">' +
        (band ? "Estimated placement at age " + band.age + " is " + (gr ? "grade " + gr : "kindergarten") + ". " : "") + "Switching keeps your language, saved step and answers. It ends an unfinished level check and resets the practice plan." + "</p>" + (rNote.cur ? '<p class="rnote rwarn" role="status">' + rNote.cur + "</p>" : "");
    }
    if (has("restart") && has("cancel")) {
      var retest = !!(nx && nx.retest);
      var why = get("zizzan:ops") ? "Turn every Practice kind back on below to check the level again." : !age ? "Choose an age on the home screen first." : !LV ? "Six level-check questions set the first step. The daily adventure has a separate goal." : "";
      chkH = '<h3>Level check</h3><div class="rchk">' + (retest
        ? "<p><b>Level check in progress</b><span>" + Math.min(6, Math.max(0, nx.n | 0)) + ' of 6 answered</span></p><button type="button" data-chk="cancel">Cancel level check</button>'
        : '<button type="button" data-chk="start"' + (why ? " disabled" : "") + ">Check the level again</button>") + '</div><p class="rnote">' +
        (retest ? "The level check continues in games and the village. Only the first answer to each question counts. Cancelling keeps the saved level. High scores and progress are never reset."
          : why || "The level check uses the first answer to each of 6 questions in games or the village. High scores and progress are never reset. Cancelling keeps the saved level.") + "</p>" +
        (rNote.chk ? '<p class="rnote rwarn" role="status">' + rNote.chk + "</p>" : "");
    }
    rNote.cur = rNote.chk = rNote.level = "";
    /* 12-19 strengths and needs by step (free report): first tries in the zizzan:log rows that carry a step (l), the last 20
       at each step. Nothing is rated under 8 tries. The later-day review and the weekly guide stay with Family. */
    var byL = {}; steps.forEach(function (r) { (byL[r.l] = byL[r.l] || []).push(r.ok); });
    var SN = Object.keys(byL).map(function (k) { var a = byL[k].slice(-20), ok = a.reduce(function (s, x) { return s + x; }, 0); return { l: +k, n: a.length, ok: ok, p: ok / a.length }; });
    var hi = function (a, b) { return b.l - a.l; }, rated = SN.filter(function (s) { return s.n >= 8; });
    var snRow = function (cls, name, a, few) {
      return a.length ? '<div class="rsn-row ' + cls + '"><b>' + name + "</b><div>" + a.slice(0, 4).map(function (s) {
        return "<span><i>" + esc(ALLSK[s.l - 1]) + "</i><small>" + (few ? s.n + (s.n === 1 ? " try" : " tries") : s.ok + "/" + s.n) + "</small></span>"; }).join("") + "</div></div>" : "";
    };
    var snH = "<h3 id=\"pNeeds\">Strengths and needs</h3>" + (SN.length ? '<div class="rsn">' +
      snRow("good", "Going well", rated.filter(function (s) { return s.p >= 0.85; }).sort(hi)) +
      snRow("mid", "Getting there", rated.filter(function (s) { return s.p >= 0.65 && s.p < 0.85; }).sort(hi)) +
      snRow("need", "Needs practice", rated.filter(function (s) { return s.p < 0.65; }).sort(function (a, b) { return a.p - b.p || b.l - a.l; })) +
      snRow("few", "Too early to say", SN.filter(function (s) { return s.n < 8; }).sort(function (a, b) { return b.n - a.n || b.l - a.l; }), 1) +
      '</div><p class="rnote">We use the last 20 first tries at each step. After 8 tries, 85% or more counts as going well and below 65% needs practice.</p>'
      : '<p class="empty">No step answers yet. A step is rated after 8 first tries.</p>');
    /* 12-23 what the wrong picks have in common: the number the child tapped, not only that it was wrong. */
    /* 12-23 what the child needs comes before the controls. */
    lvH = (week.damaged ? "" : snH + (window.ZSlips?.html(steps, ko, esc) || "")) + lvH + curH + chkH;
    var MD = medals(), MT = medalTries(steps);
    var mk = SKILLS.map(function (_, i) { return i + 1; }).filter(function (k) { return MD[k]; });
    var near = Object.keys(MT).map(Number).filter(function (k) { return !MD[k]; }).sort(function (a, b) { return MT[b].ok - MT[a].ok; }).slice(0, 2);
    if (mk.length || near.length) lvH += '<h3>Skill medals ' + mk.length + '/' + SKILLS.length + '</h3><p class="rnote">' +
      (mk.length ? "Earned: " + mk.map(function (k) { return esc(ALLSK[k - 1] || "Step " + k); }).join(", ") + ". " : "") +
      (near.length ? "Working on: " + near.map(function (k) { return esc(ALLSK[k - 1] || "Step " + k) + " (" + MT[k].ok + "/" + MT[k].n + ")"; }).join(", ") + ". " : "") +
      "For a medal, get 9 right on the first try at one step. Up to 10 recent questions count.</p>";
    el.onclick = function (e) {
      var pick = e.target.closest("[data-cur]"), chk = e.target.closest("[data-chk]");
      if (pick) {
        if (pick.dataset.cur === cur) return;
        var set1 = false; try { set1 = ZP.choose(pick.dataset.cur); } catch (e3) {}
        if (!set1) rNote.cur = ZP.incomplete?.() ? recoveryWarning : "The curriculum could not be changed.";
        redrawReportAt(pick, '[data-cur="' + pick.dataset.cur + '"]'); return;
      }
      if (chk) {
        var go = chk.dataset.chk === "start", done = false;
        try { done = go ? ZP.restart() : ZP.cancel(); } catch (e4) {}
        rNote.chk = go ? (done ? "" : "The level check could not start.") : done ? "Level check cancelled. Nothing was changed." : saveWarning;
        redrawReportAt(chk, "[data-chk]"); return;
      }
      var b = e.target.closest("[data-lv]"); if (!b) return;
      var at = parseInt(get("zizzan:level"), 10); if (!(at >= 1 && at <= 27)) at = 0;
      /* one step from the saved level, wherever it is: a level below the usual range is not pulled up into it, and one above
         it is not pulled down. With no level yet, start from the first step of the range. */
      var n = Math.min(Math.max(at, BTOP), Math.max(1, (at || (band && band.start >= 1 ? band.start | 0 : 5)) + parseInt(b.dataset.lv, 10)));
      if (!ZP.setLevel?.(n)) rNote.level = ZP.incomplete?.() ? recoveryWarning : saveWarning;
      else window.dispatchEvent(new Event("practicechange"));
      redrawReportAt(b, '[data-lv="' + b.dataset.lv + '"]');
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
    if (week.damaged && !W.length) { el.innerHTML = lvH + dogH; return; }
    if (!W.length) { el.innerHTML = lvH + weeklyTitle + '<p class="empty">' +
      "No answers recorded in the last 7 days. Dog Book practice is shown separately.</p>" + dogH; return; }
    W.forEach(function (a) { var d = inWeek[a.d]; d.n++; d.ok += a.ok; });
    var runs = weeklyRuns(inWeek);
    var ok = W.reduce(function (s, a) { return s + a.ok; }, 0), pct = ZAdventure.weeklyRate(ok,W.length), played = days.filter(function (d) { return d.n; }).length;
    var max = Math.max.apply(null, days.map(function (d) { return d.n; }));
    var h = lvH + weeklyTitle + '<div class="rtiles">' +
      '<div class="rtile"><b>' + W.length + '</b><span>' + (week.partial ? "saved answers" : "questions") + '</span></div>' +
      '<div class="rtile"><b>' + pct + '%</b><span>right first try</span></div>' +
      '<div class="rtile"><b>' + (runs ?? "–") + '</b><span>games played</span></div>' +
      '<div class="rtile"><b>' + (week.partial && played<7 ? "≥" : "") + played + '/7</b><span>days played</span></div></div>';
    if (runs === null) h += '<p class="rnote rwarn">The game count is unavailable. Your answers are shown separately.</p>';
    h += '<h3>Questions each day</h3><div class="rdays">' + days.map(function (d) {
      var p = d.n ? ZAdventure.weeklyRate(d.ok,d.n) : 0, cls = !d.n ? "" : p >= 80 ? "good" : p >= 60 ? "mid" : "low";
      return '<div class="rday"><em>' + (d.n ? d.n : "") + '</em><i class="' + cls + '" style="height:' + (d.n ? Math.max(6, Math.round(70 * d.n / max)) : 3) + 'px"' + (d.n ? ' title="' + p + '% right"' : "") + '></i>' + d.name + "</div>";
    }).join("") + "</div>";
    var OPS = [["add", "Adding"], ["sub", "Taking away"], ["mul", "Times"], ["div", "Sharing (÷)"], ["other", "Other"]];
    h += '<h3>By type</h3><div class="rops">' + OPS.map(function (o) {
      var A = W.filter(function (a) { return a.k === o[0]; }); if (!A.length) return "";
      var p = ZAdventure.weeklyRate(A.reduce(function (s, a) { return s + a.ok; }, 0),A.length);
      return '<div class="rop"><span>' + o[1] + '</span><div class="bar"><i style="width:' + p + '%"></i></div><small>' + p + "% of " + A.length + "</small></div>";
    }).join("") + "</div>";
    h += '<h3>How to help</h3><p class="rnote" id="practiceTip" data-noko>' + esc(focus.action) + '</p>';
    var queue = W.some(r=>!r.ok&&(r.l===15||r.g==="revenge")&&r.q?.length===40) ?
      jget("zizzan:misses").slice(-40) : [];
    var missed = ZAdventure.recentMisses(W,ko,queue,week.previous);
    if (missed.items.length || missed.incomplete) h += '<h3>Missed at least once in the last 7 days</h3>';
    if (missed.items.length) h += '<div class="rmiss">' + missed.items.map(function (item) {
      var title = item.cards ? "<em>" + esc(item.cards) + "</em> " : "";
      var repeat = item.count > 1 ? " <small>" + item.count + " misses</small>" : "";
      var cue = item.cue ? '<em class="story-cue" data-noko>' + esc(item.cue) + '</em>' : "";
      return "<span>" + title + esc(window.ZMathHint.display(item.label)) + repeat + cue + "</span>";
    }).join("") + "</div>";
    if (missed.incomplete) h += '<p class="rnote">' + missed.incomplete +
      (missed.incomplete === 1 ? " question has" : " questions have") +
      " incomplete text. Included in totals only.</p>";
    h += dogH;
    h += '<p class="rnote">Green = 80%+ right first try · yellow = 60–79% · red = below 60%. Kept only on this device.</p>';
    el.innerHTML = h;
  }
  /* ---------- 12-08 practice ops: which kinds of sums the games ask (zizzan:ops, read by zizzan-bridge.js ops()) ---------- */
  function drawPractice(warning) {
    var POPS = [["add", "Adding +"], ["sub", "Taking away −"], ["mul", "Times ×"], ["div", "Sharing ÷"]];   // inside: openParent() can run (#parent reopen) before later top-level lines
    var el = $("practice"); if (!el) return;
    var on = {}, v = get("zizzan:ops");
    (v ? v.split(",") : POPS.map(function (o) { return o[0]; })).forEach(function (k) { on[k] = 1; });
    var all = POPS.every(function (o) { return on[o[0]]; });
    el.innerHTML = '<h3>Practice</h3><p>' + (all ? "All kinds of sums, picked for your child's age." : "Games only ask the ticked kinds.") + '</p><div class="pops">' +
      POPS.map(function (o) { return '<button type="button" class="pop" data-op="' + o[0] + '" aria-pressed="' + (on[o[0]] ? "true" : "false") + '">' + o[1] + "</button>"; }).join("") + "</div>" +
      (warning ? '<p class="rnote rwarn" role="status">' + saveWarning + "</p>" : "");
    el.querySelectorAll(".pop").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-op");
        if (on[k] && Object.keys(on).filter(function (x) { return on[x]; }).length === 1) return;   // keep at least one
        on[k] = on[k] ? 0 : 1;
        var list = POPS.map(function (o) { return o[0]; }).filter(function (x) { return on[x]; });
        var next = list.length === 4 ? null : list.join(",");
        var saved = false;
        try {
          if (next === null) localStorage.removeItem("zizzan:ops");
          else localStorage.setItem("zizzan:ops", next);
          saved = localStorage.getItem("zizzan:ops") === next;
        } catch (e) {}
        drawPractice(!saved); drawReport();
        if (saved) window.dispatchEvent(new Event("practicechange"));
        el.querySelector('[data-op="' + k + '"]').focus({ preventScroll: true });
      });
    });
  }
  document.querySelector(".top[data-loading]")?.removeAttribute("data-loading");
})();
