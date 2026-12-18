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
      boxTitle: "Who’s in the pizza box?", boxHint: "Open the box, pick your pup and give it a name.", boxGo: "Meet my puppy",
      fetchTitle: function (n) { return "Play Number Fetch with " + n; }, fetchHint: "Solve 3 questions. You can try again.", fetchGo: "Play now",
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
      boxTitle: "피자 상자에 누가 있을까요?", boxHint: "상자를 열고 강아지를 골라 이름을 지어 주세요.", boxGo: "강아지 만나기",
      fetchTitle: function (n) { return n + ": 숫자 공놀이 한 판!"; }, fetchHint: "세 문제를 풀어 봐요. 다시 해도 돼요.", fetchGo: "지금 하기",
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
    var f = { rows: 0, todayRight: 0, weekRight: 0, plays: 0, villageToday: 0, earlier: false, last: "", tricky: null }, miss = {};
    for (var i = 0; i < L.length; i++) {
      var r = L[i]; if (!r) continue;
      var d = dayMs(r.d); if (!d) continue;
      f.rows++; f.last = r.g || f.last;
      var ago = Math.round((today - d) / DAY);
      if (ago > 0) f.earlier = true;
      if (r.ok && ago >= 0 && ago < 7) f.weekRight++;
      if (ago === 0) { if (r.ok) f.todayRight++; if (r.g === "village" || r.g === "revenge") f.villageToday++; else if (["parade","pups","time-defenders"].includes(r.g)) f.plays++; }
      var q = ZAdventure.sumKey(r.q);
      if (!q) continue;
      if (!r.ok) { miss[q] = d; if (f.tricky && f.tricky.q === q) f.tricky = null; }
      else if (q in miss && miss[q] < d && ago >= 0 && ago <= 1) f.tricky = { q: q, okAgo: ago, missAgo: Math.round((today - miss[q]) / DAY) };
    }
    return f;
  }
  /* mini goal: Number Fetch and pizza reviews both advance the village goal */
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
  function card(kind, title, sub, btns, extra) {
    return '<div class="zw-card zw-' + kind + '"><div class="zw-txt"><p class="zw-title">' + title + '</p>' +
      (sub ? '<p class="zw-sub">' + sub + '</p>' : "") + (extra || "") + '</div>' + (btns ? '<div class="zw-acts">' + btns + '</div>' : "") + '</div>';
  }
  // One chapter per local day. Days away never erase a chapter.
  var tales = [
    [["A scent in the grass","풀밭에 낯선 냄새!"],["Paw prints by the stream","개울 옆 발자국 발견!"],["A lost scarf!","잃어버린 목도리 발견!"],["Scarf delivered!","목도리를 돌려줬어!"],["A trail of crumbs","빵 부스러기를 따라가자!"],["I smell cinnamon!","계피 향이 솔솔!"],["Found the bakery!","빵집을 찾았어!"]],
    [["I heard a tiny cry","작은 울음소리가 들려!"],["A bird under the hedge","울타리 밑에 아기 새가 있어!"],["I’ll stand guard","내가 곁을 지킬게!"],["Mama bird is back!","엄마 새가 돌아왔어!"],["One feather for us","우리에게 깃털을 줬어!"],["I hear singing!","노랫소리가 들려!"],["Our bird can fly!","아기 새가 날았어!"]],
    [["I fit under the gate!","문 밑으로 쏙 들어왔어!"],["A tunnel in the flowers","꽃밭에 비밀 길이 있어!"],["I found a shortcut!","지름길을 찾았어!"],["Race you home!","집까지 달리자!"],["One tiny paw print","작은 발자국이 하나!"],["Someone followed me!","누가 따라왔어!"],["A kitten friend!","고양이 친구가 생겼어!"]],
    [["My ball rolled away!","내 공이 굴러갔어!"],["I see it in the pond","연못에 공이 둥둥!"],["Splash! I can swim!","첨벙! 나 수영해!"],["I brought it back!","공을 물고 돌아왔어!"],["Time to shake dry!","물기 털자! 탈탈탈!"],["Oops, muddy paws!","앗, 진흙 발자국!"],["Bubble bath time!","거품 목욕 하자!"]]
  ];
  function adventure(g,f,p,proof,celebrate) {
    var now=new Date(), day=now.getFullYear()+"-"+(now.getMonth()+1)+"-"+now.getDate();
    var lang=ko()?1:0, choose=function(en,kr){return lang?kr:en;};
    var before=JSON.stringify(g);
    if (!g.trip || g.trip.day!==day) g.trip={day:day, balls:0, games:0};
    var tr=g.trip;
    tr.balls=Math.min(3,Math.max(tr.balls,f.villageToday));
    tr.games=Math.min(3,Math.max(tr.games,f.plays));
    if (!Array.isArray(g.pages)) g.pages=[0,0,0,0];
    var done=tr.balls+tr.games===6;
    if (done && tr.owner==null) {
      tr.owner=p.id;
      g.pages[p.id]++;
    }
    var after=JSON.stringify(g);
    if (after!==before) set(KEY,after);
    var id=done?tr.owner:p.id, chapter=g.pages[id]-(done?1:0);
    var ep=tales[id][chapter%tales[id].length][lang], who=id===p.id?p.name:ZMyPup.progress(id)?.name;
    var mode=tr.balls<3?"fetch":done?"pages":"trail";
    var next=["parade","pups","time-defenders"][chapter%3];
    var label=mode==="fetch"?choose("Fetch","공놀이"):done?choose("My story","추억 보기"):[["Parade","퍼레이드"],["Fly","비행"],["Defend","디펜스"]][chapter%3][lang];
    var title=(celebrate?choose("3 solved! ","세 문제 성공! "):"")+(who||p.name)+" · "+ep;
    var sub=mode==="fetch"?choose("Today · Village ","오늘의 모험 · 마을 ")+tr.balls+"/3":
      done?choose("Chapter ","모험 ")+(chapter+1)+choose(" saved · More tomorrow","화 완성 · 내일 또 만나!"):
      choose("Next · Any game ","다음 · 아무 게임에서 풀기 ")+tr.games+"/3";
    var due=mode==="fetch" && ZVillage.reviewCount();
    if(due){
      mode="review";label=choose("Try again","다시 도전");
      sub=choose("Bake a golden pizza · ","황금 피자 굽기 · ")+due+choose(due===1?" sum":" sums","문제");
    }
    return card(done?"done":"back",esc(title),esc(sub),
      '<button type="button" class="zw-go" data-zw="'+mode+'" data-next="'+next+'">'+label+'</button>',
      proof?'<p class="zw-proof">✓ '+esc(proof)+'</p>':"");
  }
  function pages() {
    var g=JSON.parse(get(KEY)||"{}"), dlg=document.createElement("dialog");
    dlg.id="adventurePages";
    var text="<h2>"+(ko()?"우리의 모험":"Our adventures")+"</h2>";
    (g.pages||[]).forEach(function(n,id){
      if (!n) return;
      text+='<section><img alt="" src="village/mypup/'+FILE[id]+'_baby.webp"><h3>'+esc(ZMyPup.progress(id)?.name)+' · '+n+'</h3><ol>';
      tales[id].slice(0,Math.min(n,tales[id].length)).forEach(function(pair){text+='<li>'+pair[ko()?1:0]+'</li>';});
      text+="</ol></section>";
    });
    dlg.innerHTML=text+'<form method="dialog"><button class="zw-go">'+(ko()?"닫기":"Close")+'</button></form>';
    document.body.append(dlg); dlg.addEventListener("close",function(){dlg.remove();},{once:true});dlg.showModal();
  }
  function render() {
    var s = t(), a = age(), bar = document.querySelector(".agebar"), row = document.querySelector(".journey-row");
    if (!bar || !bar.parentNode) return;
    var html, f = facts(), p = a === null ? null : pup();
    if (a === null) {
      html = card("ask",
        esc(s.askTitle), esc(s.askHint));
    } else if (!p) {
      html = card("box", esc(s.boxTitle), esc(s.boxHint),
        '<button type="button" class="zw-go" data-zw="village">' + esc(s.boxGo) + "</button>");
    } else {
      var g = goal(f, true), name = esc(p.name);
      if (g && !g.done) {
        var dots = ""; for (var i = 0; i < GOAL; i++) dots += '<i class="' + (i < g.got ? "on" : "") + '"></i>';
        html = card("fetch", esc(s.fetchTitle(p.name)), esc(s.fetchHint),
          '<button type="button" class="zw-go" data-zw="fetch">' + esc(s.fetchGo) + "</button>",
          '<span class="zw-dots" role="img" aria-label="' + esc(s.goalLabel(g.got)) + '">' + dots + "</span>");
      } else {
        if (g.trip && g.trip.day !== [new Date().getFullYear(),new Date().getMonth()+1,new Date().getDate()].join("-")) justDone=false;
        if (g.fresh) { justDone=true;delete g.fresh;set(KEY,JSON.stringify(g)); }
        var k = f.tricky, proof = k ? (k.okAgo === 0 ? (k.missAgo === 1 ? s.trickyYT(k.q) : s.trickyT(k.q)) : s.trickyY(k.q)) : "";
        html=adventure(g,f,p,proof,justDone);
      }
    }
    box.setAttribute("aria-label", s.region);
    if (!box.parentNode) row.insertBefore(box, bar);
    // One landscape. The adopted pup takes centre stage as it grows.
    var group = document.querySelector(".field-pups");
    var pose = p ? p.src : "friends";
    if (group && group.dataset.pose !== pose) {
      group.dataset.pose = pose;
      group.innerHTML = p ? img(p.src, "my-pup") : [1, 0, 3, 2].map(function (id) {
        return img("village/mypup/" + FILE[id] + "_baby" + (id === 3 ? "_happy" : "") + ".webp", FILE[id]);
      }).join("");
    }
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
    if (b.dataset.zw==="pages") return pages();
    if (b.dataset.zw==="trail") { var tile=$("tile-"+b.dataset.next); if(tile) return tile.click(); }
    if (b.dataset.zw === "review") return document.dispatchEvent(new CustomEvent("pupmailplay",{detail:"review"}));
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
