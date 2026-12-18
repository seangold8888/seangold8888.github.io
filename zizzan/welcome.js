/* ZIZZAN welcome: the first 60 seconds for a new player, and a small daily greeting for a returning one.
   One in-flow card next to the age picker. Never a modal, never opens anything by itself, never hides a home control.
   Reads existing saves only (zizzan:age, zizzan:log, ZMyPup). Own key: zizzan:welcome:v1 (3-answer mini goal). */
(function () {
  "use strict";
  var KEY = "zizzan:welcome:v1", GOAL = 3;
  var FILE = ["olive", "dough", "roni", "cheddar"], GROWN = ["olive_sit", "dough_wag", "roni_nip", "cheddar_sit"];
  var $ = function (id) { return document.getElementById(id); };
  var ko = function () { return document.documentElement.lang === "ko"; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"'`]/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };

  /* ---------- strings (English is the default; Korean when <html lang="ko">) ---------- */
  var T = {
    en: {
      region: "Welcome",
      askTitle: "Welcome! How old are you?", askHint: "Tap your age and a puppy will come to say hi.",
      boxTitle: "A puppy is waiting in a pizza box!", boxHint: "Open the box, pick your pup and give it a name.", boxGo: "Meet my puppy",
      fetchTitle: function (n) { return "Play Number Fetch with " + n; }, fetchHint: "Get 3 answers right. Take your time.", fetchGo: "Play now",
      goalLabel: function (g) { return g + " of " + GOAL + " answers"; },
      doneTitle: function (n) { return "3 right answers! " + n + " is wagging."; }, doneHint: "Every right answer helps your pup grow.", again: "Play again",
      hi: ["Good morning", "Hello again", "Good evening"],
      hiPup: function (h, n) { return h + "! " + n + " is happy to see you."; },
      last: function (g) { return "Last time: " + g; }, lastPlain: "Welcome back",
      week: function (n) { return n + " right " + (n === 1 ? "answer" : "answers") + " this week"; },
      today: function (n) { return n + " right " + (n === 1 ? "answer" : "answers") + " today"; },
      grow: function (n, left) { return left + " more right " + (left === 1 ? "answer" : "answers") + " and " + n + " grows"; },
      play: "Number Fetch", visit: function (n) { return "Visit " + n; },
      trickyYT: function (q) { return "Yesterday’s tricky sum solved today: " + q; },
      trickyT: function (q) { return "A tricky sum from before, solved today: " + q; },
      trickyY: function (q) { return "Tricky sum solved yesterday: " + q; },
      games: { village: "Number Fetch" }
    },
    ko: {
      region: "환영",
      askTitle: "반가워요! 몇 살이에요?", askHint: "나이를 누르면 강아지가 인사하러 와요.",
      boxTitle: "피자 상자 안에서 강아지가 기다려요!", boxHint: "상자를 열고 강아지를 골라 이름을 지어 주세요.", boxGo: "강아지 만나기",
      fetchTitle: function (n) { return n + ": 숫자 공놀이 한 판!"; }, fetchHint: "정답 3개를 맞혀 보세요. 천천히 해도 돼요.", fetchGo: "지금 하기",
      goalLabel: function (g) { return "정답 " + GOAL + "개 중 " + g + "개"; },
      doneTitle: function (n) { return "정답 3개! " + n + ": 꼬리 살랑살랑"; }, doneHint: "정답을 맞힐 때마다 강아지가 자라요.", again: "한 번 더",
      hi: ["좋은 아침", "다시 만나 반가워요", "좋은 저녁"],
      hiPup: function (h, n) { return h + "! " + n + ": 만나서 신나요"; },
      last: function (g) { return "지난번: " + g; }, lastPlain: "다시 만나 반가워요",
      week: function (n) { return "이번 주 정답 " + n + "개"; },
      today: function (n) { return "오늘 정답 " + n + "개"; },
      grow: function (n, left) { return left + "문제 더 맞히면 " + n + " 쑥쑥!"; },
      play: "숫자 공놀이", visit: function (n) { return n + " 만나러 가기"; },
      trickyYT: function (q) { return "어제 어려웠던 문제를 오늘 풀었어요: " + q; },
      trickyT: function (q) { return "전에 어려웠던 문제를 오늘 풀었어요: " + q; },
      trickyY: function (q) { return "어려웠던 문제를 어제 풀었어요: " + q; },
      games: { village: "숫자 공놀이" }
    }
  };
  var t = function () { return ko() ? T.ko : T.en; };

  /* ---------- reading existing saves ---------- */
  function age() { var a = parseInt(get("zizzan:age"), 10); return a >= 6 && a <= 12 ? a : null; }
  function pup() {
    var M = window.ZMyPup; if (!M) return null;
    try {
      if (!M.has()) return null;
      var id = M.current(), p = M.progress(id); if (!p) return null;
      var st = Math.max(0, Math.min(2, p.stage | 0));
      return { id: id, name: p.name, stage: st, left: p.goal > 0 ? Math.max(0, p.goal - p.sums) : 0,
        src: st < 2 ? "village/mypup/" + FILE[id] + "_" + (st ? "junior" : "baby") + ".webp" : "village/" + GROWN[id] + ".webp" };
    } catch (e) { return null; }
  }
  function dayMs(d) {   // "2026-12-18" or "2026-12-8" -> local midnight ms (0 = unreadable)
    var a = String(d || "").split("-").map(Number);
    return a.length === 3 && a.every(isFinite) ? new Date(a[0], a[1] - 1, a[2]).getTime() : 0;
  }
  function facts() {
    var L = []; try { L = JSON.parse(get("zizzan:log") || "[]"); } catch (e) {}
    if (!Array.isArray(L)) L = [];
    var n = new Date(), today = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(), DAY = 864e5;
    var f = { rows: 0, todayRight: 0, weekRight: 0, villageToday: 0, earlier: false, last: "", tricky: null }, miss = {};
    for (var i = 0; i < L.length; i++) {
      var r = L[i]; if (!r) continue;
      var d = dayMs(r.d); if (!d) continue;
      f.rows++; f.last = r.g || f.last;
      var ago = Math.round((today - d) / DAY);
      if (ago > 0) f.earlier = true;
      if (r.ok && ago >= 0 && ago < 7) f.weekRight++;
      if (ago === 0) { if (r.ok) f.todayRight++; if (r.g === "village" && r.ok) f.villageToday++; }
      var q = typeof r.q === "string" && r.q.length && r.q.length <= 32 ? r.q : "";
      if (!q) continue;
      if (!r.ok) { miss[q] = d; if (f.tricky && f.tricky.q === q) f.tricky = null; }
      else if (q in miss && miss[q] < d && ago >= 0 && ago <= 1) f.tricky = { q: q, okAgo: ago, missAgo: Math.round((today - miss[q]) / DAY) };
    }
    return f;
  }
  /* mini goal: answers given in Number Fetch since the goal started (counted from zizzan:log village rows of the day) */
  function goal(f, start) {
    var s = null; try { s = JSON.parse(get(KEY)); } catch (e) {}
    var d = new Date(), day = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
    if (!s || typeof s !== "object") {
      if (!start) return null;
      /* a player who already has history skips the tutorial goal */
      s = (f.earlier || f.villageToday >= GOAL) ? { got: GOAL, done: 1, d: day, n: f.villageToday } : { got: 0, done: 0, d: day, n: f.villageToday };
      set(KEY, JSON.stringify(s)); return s;
    }
    if (s.done) return s;
    var add = s.d === day ? Math.max(0, f.villageToday - (s.n | 0)) : f.villageToday;
    if (add || s.d !== day) {
      s.got = Math.min(GOAL, (s.got | 0) + add); s.d = day; s.n = f.villageToday;
      if (s.got >= GOAL) { s.done = 1; s.fresh = 1; }
      set(KEY, JSON.stringify(s));
    }
    return s;
  }

  /* ---------- drawing ---------- */
  var box = document.createElement("section"); box.id = "zwHero"; box.className = "zw";
  var lastHtml = "", justDone = false, asked = false;
  function img(src, cls) { return '<img class="zw-pic' + (cls ? " " + cls : "") + '" src="' + src + '" alt="" width="56" height="56" decoding="async">'; }
  function card(kind, pic, title, sub, btns, extra) {
    return '<div class="zw-card zw-' + kind + '">' + pic + '<div class="zw-txt"><p class="zw-title">' + title + '</p>' +
      (sub ? '<p class="zw-sub">' + sub + '</p>' : "") + (extra || "") + '</div>' + (btns ? '<div class="zw-acts">' + btns + '</div>' : "") + '</div>';
  }
  function gameName(g, s) {
    if (s.games[g]) return s.games[g];
    var el = null; try { el = document.querySelector('#games [data-game="' + String(g).replace(/[^\w-]/g, "") + '"]'); } catch (e) {}
    var h = el && el.querySelector("h2,h3,.name,b,strong"); return h ? h.textContent.trim().slice(0, 28) : "";
  }
  function render() {
    var s = t(), a = age(), bar = document.querySelector(".agebar"), row = document.querySelector(".journey-row");
    if (!bar || !bar.parentNode) return;
    var html, where = "after", f = facts(), p = a === null ? null : pup();
    if (a === null) {
      where = "before";
      html = card("ask", '<span class="zw-pack" aria-hidden="true">' + FILE.map(function (n) { return img("village/mypup/" + n + "_baby.webp"); }).join("") + "</span>",
        esc(s.askTitle), esc(s.askHint));
    } else if (!p) {
      html = card("box", img("village/mypup/dough_baby.webp", "zw-bob"), esc(s.boxTitle), esc(s.boxHint),
        '<button type="button" class="zw-go" data-zw="village">' + esc(s.boxGo) + "</button>");
    } else {
      var g = goal(f, true), name = esc(p.name);
      if (g && !g.done) {
        var dots = ""; for (var i = 0; i < GOAL; i++) dots += '<i class="' + (i < g.got ? "on" : "") + '"></i>';
        html = card("fetch", img(p.src, "zw-bob"), esc(s.fetchTitle(p.name)), esc(s.fetchHint),
          '<button type="button" class="zw-go" data-zw="fetch">' + esc(s.fetchGo) + "</button>",
          '<span class="zw-dots" role="img" aria-label="' + esc(s.goalLabel(g.got)) + '">' + dots + "</span>");
      } else if (g && g.fresh || justDone) {
        if (g && g.fresh) { justDone = true; delete g.fresh; set(KEY, JSON.stringify(g)); }
        html = card("done", img(p.src, "zw-hop"), esc(s.doneTitle(p.name)), esc(s.doneHint),
          '<button type="button" class="zw-go" data-zw="fetch">' + esc(s.again) + "</button>",
          '<span class="zw-dots" aria-hidden="true"><i class="on"></i><i class="on"></i><i class="on"></i></span>');
      } else {
        var h = new Date().getHours(), hi = s.hi[h < 12 ? 0 : h < 18 ? 1 : 2];
        var lg = f.last ? gameName(f.last, s) : "", bits = [];
        bits.push(lg ? s.last(lg) : s.lastPlain);
        if (f.todayRight) bits.push(s.today(f.todayRight)); else if (f.weekRight) bits.push(s.week(f.weekRight));
        var k = f.tricky, proof = k ? (k.okAgo === 0 ? (k.missAgo === 1 ? s.trickyYT(k.q) : s.trickyT(k.q)) : s.trickyY(k.q)) : "";
        var main = p.left > 0
          ? '<button type="button" class="zw-go" data-zw="fetch" title="' + esc(s.grow(p.name, p.left)) + '">' + esc(s.play) + "</button>"
          : '<button type="button" class="zw-go" data-zw="village">' + esc(s.visit(p.name)) + "</button>";
        html = card("back", img(p.src), esc(s.hiPup(hi, p.name)),
          esc(bits.join(" · ")) + (p.left > 0 ? ' <span class="zw-next">' + esc(s.grow(p.name, p.left)) + "</span>" : ""), main,
          proof ? '<p class="zw-proof"><span aria-hidden="true">✓</span> ' + esc(proof) + "</p>" : "");
      }
    }
    box.setAttribute("aria-label", s.region);
    if (where === "before") { if (bar.previousElementSibling !== box) bar.parentNode.insertBefore(box, bar); }
    else { var ref = row && row.parentNode === bar.parentNode ? row : bar.nextSibling; if (ref !== box.nextSibling || box.parentNode !== bar.parentNode) bar.parentNode.insertBefore(box, ref); }
    bar.classList.toggle("zw-ask-bar", a === null);
    if (html !== lastHtml) { box.innerHTML = lastHtml = html; }
    /* focus the age picker once for a brand-new player, only when nothing else has focus and no dialog is open */
    if (a === null && !asked) {
      asked = true;
      var ae = document.activeElement, first = $("ages") && $("ages").querySelector("button");
      if (first && (!ae || ae === document.body) && !document.querySelector("dialog[open],.modal:not([hidden])")) {
        try { first.focus({ preventScroll: true }); } catch (e) {}
      }
    }
  }
  var queued = 0;
  function later() { if (queued) return; queued = setTimeout(function () { queued = 0; render(); }, 60); }

  box.addEventListener("error", function (e) { if (e.target && e.target.tagName === "IMG") e.target.style.visibility = "hidden"; }, true);
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-zw]"); if (!b) return;
    justDone = false;
    if (b.dataset.zw === "fetch" && age() !== null) document.dispatchEvent(new Event("pupmailplay"));   // village.js opens Number Fetch
    else { var v = $("villageOpen"); if (v) v.click(); }
  });

  function start() {
    render();
    var ages = $("ages"); if (ages) ages.addEventListener("click", later);           // runs after home.js saved the age
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#vBalls,#myPup,.mp-go")) later(); });
    document.addEventListener("close", later, true);                                  // village dialog closed: pup adopted / answers given
    window.addEventListener("storage", later);
    window.addEventListener("focus", later);
    window.addEventListener("progressreset", function () { try { localStorage.removeItem(KEY); } catch (e) {} justDone = false; asked = true; later(); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) later(); });
    new MutationObserver(later).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });   // korean.js loads after this file
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
