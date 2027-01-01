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
  var set = function (k, v) { try { localStorage.setItem(k, v); return get(k) === v; } catch (e) { return false; } };

  /* ---------- strings (English is the default; Korean when <html lang="ko">) ---------- */
  var T = {
    en: {
      region: "Welcome",
      askTitle: "How old are you?", askHint: "Math games with your own puppy!", myAge: "My age",
      boxTitle: "Pizza delivery!", boxHint: "Pick and name your pup.", boxGo: "Meet my pup",
      fetchTitle: function (n) { return "Build bridges for " + n + "!"; }, fetchHint: "Try 3 questions at your own pace.", fetchGo: "Let’s build",
      goalLabel: function (g) { return g + " of " + GOAL + " questions tried"; },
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
      games: { village: "Number Fetch" },
      steps: ["Pick your age", "Meet your pup", "Try 3 questions"], stepsLabel: "First steps"
    },
    ko: {
      region: "환영",
      askTitle: "몇 살이에요?", askHint: "내 강아지와 함께하는 수학 놀이!", myAge: "내 나이",
      boxTitle: "피자 상자 도착!", boxHint: "강아지를 골라 이름을 지어요.", boxGo: "강아지 만나기",
      fetchTitle: function (n) { return n + ": 강을 건너고 싶어요!"; }, fetchHint: "천천히 세 문제에 도전해 봐요.", fetchGo: "다리 놓기",
      goalLabel: function (g) { return GOAL + "문제 중 " + g + "문제 도전"; },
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
      games: { village: "숫자 공놀이" },
      steps: ["나이 고르기", "강아지 만나기", "세 문제 도전"], stepsLabel: "처음 할 일"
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
    if (typeof d !== "string" || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(d)) return 0;
    var a = d.split("-").map(Number), date = new Date(a[0], a[1] - 1, a[2]);
    return date.getFullYear() === a[0] && date.getMonth() === a[1] - 1 && date.getDate() === a[2] ? date.getTime() : 0;
  }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  const studyMode = game => ["village","revenge","tryout","wish","bridge"].includes(game);
  // Device dates can run backwards. A goal already complete before the cutoff
  // in the existing attempt log must not print again when that date reappears.
  function predatesPromise(rows, day, goal, promise) {
    if (!promise || promise.state !== "active" || promise.count === 3) return false;
    var cutoff = dayMs(promise.through), target = dayMs(day);
    if (!cutoff || cutoff === target) return false;
    for (var r of rows) {
      if (!r || r.moved === false || (r.ok !== 0 && r.ok !== 1) || !studyMode(r.g)) continue;
      var when = dayMs(r.d);
      if (when === cutoff) return goal <= 0;
      if (when === target) goal--;
    }
    return false;
  }
  function facts() {
    var raw, L = [];
    try { raw = localStorage.getItem("zizzan:log"); } catch (e) { return null; }
    try { L = JSON.parse(raw || "[]"); } catch (e) {}
    if (!Array.isArray(L)) L = [];
    var n = new Date(), today = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(), DAY = 864e5;
    var f = { log: L, rows: 0, todayRight: 0, weekRight: 0, days: {}, villageToday: 0, villageTotal: 0, earlier: false, last: "", tricky: null }, miss = {};
    for (var i = 0; i < L.length; i++) {
      var r = L[i]; if (!r || r.moved===false || (r.ok !== 0 && r.ok !== 1)) continue;
      var d = dayMs(r.d); if (!d || d > today) continue;
      f.rows++; f.last = r.g || f.last;
      var ago = Math.round((today - d) / DAY);
      if (ago > 0) f.earlier = true;
      if (r.ok && ago >= 0 && ago < 7) f.weekRight++;
      var counts = f.days[d] || (f.days[d] = { balls: 0, games: 0 });
      if (studyMode(r.g)) { counts.balls++; f.villageTotal++; }
      else if (["parade","pups","time-defenders"].includes(r.g)) counts.games++;
      if (ago === 0) {
        if (r.ok) f.todayRight++;
        f.villageToday = counts.balls;
      }
      var q = ZAdventure.sumKey(r.q);
      if (!q) continue;
      if (!r.ok) { miss[q] = d; if (f.tricky && f.tricky.q === q) f.tricky = null; }
      else if (q in miss && miss[q] < d && ago >= 0 && ago <= 1) f.tricky = { q: q, okAgo: ago, missAgo: Math.round((today - miss[q]) / DAY) };
    }
    return f;
  }
  // The five activities keep separate ledgers. Street is a walk, not part of daily study.
  function mapAttempts(f) {
    if (f.maps) return f.maps;
    var totals = f.maps = {};
    ["ZYard","ZPizza","ZClock","ZMachine","ZOrders"].forEach(function (key) {
      var activity = window[key];
      if (!activity) return;
      var days = activity.attempts ? activity.attempts() : { [today()]: activity.count(today()) };
      Object.keys(days).forEach(function (day) { totals[day] = (totals[day] || 0) + days[day]; });
    });
    return totals;
  }
  // A parent may have paused the promise in a different tab since this render began.
  function saveStudy(f, value) {
    try {
      if (localStorage.getItem(KEY) !== f.storyRaw || !set(KEY, value)) return false;
      f.storyRaw = value;
      return true;
    } catch (e) { return false; }
  }
  /* The first goal spans days. Today's adventure uses just today's first attempts. */
  function goal(f) {
    var s; try { f.storyRaw = localStorage.getItem(KEY); s = JSON.parse(f.storyRaw); } catch (e) { return null; }
    if (s != null && (typeof s !== "object" || Array.isArray(s))) return null;
    if (s && s.done) return s;
    // A parent can set a promise before the child's first visit with a pup.
    var day = today(), initial = !s || ("familyPromise" in s && Object.keys(s).length === 1), before = JSON.stringify(s);
    if (initial) s = { ...s, got: f.earlier ? GOAL : 0, done: 0 };
    // Retain at most two attempts across days. A ledger can advance even if
    // home never refreshed or its separate save failed.
    var maps = Array.isArray(s.mapDays) ? s.mapDays.filter(dayMs).slice(0, GOAL - 1)
      .map(function (d) { return d.split("-").map(Number).join("-"); }) : [];
    // A log rollover or clock rollback may hide village answers already credited.
    var village = Math.max(f.villageTotal, (s.got | 0) - maps.length);
    var records = mapAttempts(f);
    Object.keys(records).forEach(function (date) {
      if (!dayMs(date) || dayMs(date) > dayMs(day)) return;
      var seen = maps.filter(function (key) { return key === date; }).length;
      for (; seen < records[date] && maps.length < GOAL; seen++) maps.push(date);
    });
    s.got = Math.min(GOAL, village + maps.length);
    s.d = day; s.n = f.villageToday;
    if (s.got >= GOAL) {
      s.done = 1; delete s.mapDays;
      if (!initial) s.fresh = 1;
    } else if (maps.length) s.mapDays = maps;
    if (JSON.stringify(s) !== before) saveStudy(f, JSON.stringify(s));
    return s;
  }

  /* ---------- hide and find (hide.js) ---------- */
  var foundNow = false, hideFailed = false, looked = {}, hintTimer = 0;
  // 12-25 a real search: the chosen place stands among two others, in an order that changes with the day, and only a tail or one ear shows.
  function nooks(h) {
    var day = new Date(), n = day.getFullYear() * 372 + day.getMonth() * 31 + day.getDate(), keys = Object.keys(ZHide.places), rest = keys.filter(function (k) { return k !== h.place; }), out;
    rest.splice(n % 3, 1); out = [rest[0], rest[1]]; if (n % 2) out.reverse();
    out.splice((n * 7 + keys.indexOf(h.place)) % 5 % 3, 0, h.place);
    return out;
  }
  // The bit that gives the pup away, cut out of its own picture: [picture width, height, left, top, right, bottom of the cut in %, turn] for baby, junior and grown.
  var TELL = [
    [[289, 360, 84.5, 65, 100, 81], [212, 360, 0, 68, 18, 86], [465, 620, 6, 73, 19, 88, 90]],
    [[262, 360, 82, 57, 100, 72], [220, 360, 9, 0, 28, 12], [545, 907, 2, 20, 40, 35]],
    [[255, 360, 72, 0, 100, 17], [244, 360, 81, 0, 100, 16], [480, 620, 80, 0, 100, 18]],
    [[307, 360, 90, 73, 100, 85], [256, 360, 84, 72, 100, 88], [519, 620, 89.5, 72, 100, 82]]
  ];
  function tell(p) {
    var c = TELL[p.id][p.stage], w = c[4] - c[2], h = c[5] - c[3];
    return '<span class="tell"><i style="aspect-ratio:' + (c[0] * w / (c[1] * h)).toFixed(3) + '"><b' + (c[6] ? ' style="rotate:' + c[6] + 'deg"' : "") + '><img src="' + p.src + '" alt="" style="width:' + (1e4 / w).toFixed(1) + "%;left:" + (-100 * c[2] / w).toFixed(1) + "%;top:" + (-100 * c[3] / h).toFixed(1) + '%"></b></i></span>';
  }
  var older = function () { return age() >= 10; }, plain = function (s) { return older() ? s.replace(/!/g, ".") : s; };   // from age 10 on: a calmer voice, as in the activities
  var seek = document.createElement("div"); seek.id = "seek"; seek.setAttribute("role", "group");
  function drawSeek(p, h) {
    var lang = ko() ? 1 : 0, prop = function (f) { return '<img class="prop" src="village/hide/' + f + '.webp" alt="">'; };
    looked = {}; seek.className = "";
    seek.setAttribute("aria-label", ko() ? "강아지가 숨은 곳 찾기" : "Find the hiding pup");
    seek.innerHTML = nooks(h).map(function (k) {
      return '<button type="button" class="nook ' + k + (k === h.place ? " here" : "") + '" data-seek="' + k + '" aria-label="' + esc(ZHide.places[k][lang]) + '">' +
        (k === "basket" ? prop(k) : "") + (k === h.place ? tell(p) : "") + prop(k === "basket" ? "basket_front" : k) + "</button>";
    }).join("");
    hintTimer = setTimeout(function () { seek.classList.add("hint"); }, 5000);   // then more of the pup shows: nobody is stuck
  }
  seek.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-seek]"); if (!b) return;
    if (b.classList.contains("here")) return follow("found");
    b.classList.remove("empty"); void b.offsetWidth; b.classList.add("empty");   // nobody there: it shakes, and the right one gives the pup away
    looked[b.dataset.seek] = 1; seek.classList.add("hint"); render();
  });
  var remembers = "", told = "", dayDone = false;   // 12-24 the pup's line about what the two did on an earlier day, the day the lounge showed it, and whether today's adventure is complete
  var greeting = null;   // 12-24 what the pup says first in the lounge: { text, pose }. village.js nextStep shows it, then calls said()
  // 12-24 the room's last line of the day, while the pup waits for tomorrow in the place the child chose
  function promise() {
    var h = window.ZHide ? ZHide.now() : {}, p = h.place && !h.waiting && ZHide.places[h.place];
    if (p && window.ZStreet && ZStreet.delivering()) return ko() ? "내일 " + p[1] + "에서 찾아 줘! 그리고 같이 피자 배달 가자!" : "Find me tomorrow " + p[0].charAt(0).toLowerCase() + p[0].slice(1) + "! Then let’s deliver a pizza, too.";
    return !p ? "" : ko() ? "내일 " + p[1] + "에서 찾아 줘! 골목에 새 발자국도 생길 거야." : "Find me tomorrow " + p[0].charAt(0).toLowerCase() + p[0].slice(1) + "! New paw prints will be on the street, too.";
  }
  function hideRow(who, chapter) {
    var h = ZHide.now(), lang = ko() ? 1 : 0, say = h.place ? ZHide.places[h.place][2 + lang] : ko() ? "다음엔 어디 숨을까?" : "Where shall I hide next?";
    if (hideFailed) say = ko() ? "저장하지 못했어요. 저장 공간을 확인해 주세요." : "Couldn’t save. Check storage.";
    return '<div class="zw-hide"><p role="status">' + esc(say) + '</p><div role="group" aria-label="' + (ko() ? "숨을 곳" : "Hiding place") + '">' +
      ZHide.pair(chapter).map(function (k) {
        return '<button type="button" data-hide="' + k + '" aria-pressed="' + (h.place === k) + '"><img src="village/hide/' + k + '.webp" alt="" width="64" height="44"><span>' + esc(ZHide.places[k][lang]) + "</span></button>";
      }).join("") + "</div></div>";
  }
  function hideCard(p, dayDone) {
    var h = ZHide.now();
    if (h.waiting) {
      var n = Object.keys(looked).length;
      return card("hide", esc(p.name) + (older() ? (ko() ? " · 숨은 곳 찾기" : " · Find the hiding place") : ko() ? " · 나 어디 있게?" : " · Where am I?"),
        n > 1 ? (older() ? (ko() ? "여기도 아니야. 한 곳 남았어." : "Not here either. One place left.") : ko() ? "여기도 없네! 이제 한 곳 남았어!" : "Not here either! One place left!") :
        n ? (older() ? (ko() ? "여기는 아니야. 다른 곳을 찾아봐." : "Not here. Try another place.") : ko() ? "여긴 없네! 다른 곳을 볼까?" : "Not here! Try another place.") :
        older() ? (ko() ? "셋 중 한 곳에 숨어 있어." : "It is one of these three.") : ko() ? "내가 숨은 곳을 톡 눌러 봐!" : "Tap the place where I hide!");
    }
    if (h.note !== undefined && (foundNow || dayDone)) return card("note", ko() ? "집에서 쪽지가 왔어!" : "A note from home!", "",
      '<button type="button" class="zw-go" data-zw="thanks">' + (ko() ? "고마워요" : "Thanks!") + "</button>",
      '<p class="zw-letter"><img src="village/icon_mail.webp" alt="" width="44" height="33"><span>' + esc(ZHide.notes[h.note][ko() ? 1 : 0]) + "</span></p>");
    return "";
  }

  /* ---------- drawing ---------- */
  var box = document.createElement("section"); box.id = "zwHero"; box.className = "zw";
  var lastHtml = "", justDone = false, asked = false;
  function img(src, cls) { return '<img class="zw-pic' + (cls ? " " + cls : "") + '" src="' + src + '" alt="" width="56" height="56" decoding="async">'; }
  // 12-21 (kids did not know what to tap first, tablets worst): numbered first steps, the current one lit.
  function steps(now) {
    var s = t(), li = "";
    for (var i = 0; i < 3; i++) li += '<li class="' + (i + 1 < now ? "done" : i + 1 === now ? "now" : "") + '"' + (i + 1 === now ? ' aria-current="step"' : "") + '><b>' + (i + 1 < now ? "✓" : i + 1) + "</b><span>" + esc(s.steps[i]) + "</span></li>";
    return '<ol class="zw-steps" aria-label="' + esc(s.stepsLabel) + '">' + li + "</ol>";
  }
  function card(kind, title, sub, btns, extra, say) {
    return '<div class="zw-card zw-' + kind + '"><div class="zw-txt"><p class="zw-title">' + title + '</p>' +
      (sub ? '<p class="zw-sub">' + sub + '</p>' : "") + (extra || "") + '</div>' + (btns ? '<div class="zw-acts">' + btns + '</div>' : "") + (say ? sayButton(say) : "") + '</div>';
  }
  /* 12-23 "listen": a recorded voice says what to press now (app/read/today, one clip per state). Recorded clips only: the
     device voice sounded like a machine. It never speaks by itself. */
  var voice = null, voiceKey = "", voiceBtn = null;
  function hush() {
    if (!voice) return;
    voice.pause(); voice = null;
    voiceBtn.setAttribute("aria-pressed", "false");
  }
  function listen(b) {
    var again = voice && voiceBtn === b; hush(); if (again) return;   // the same speaker stops; another one starts at once
    voiceBtn = b;
    var mine = voice = new Audio("pups/vo/today/" + (ko() ? "ko" : "en") + "/" + (voiceKey = b.dataset.say) + ".mp3"), end = function () { if (voice === mine) hush(); };
    mine.onended = mine.onerror = end; b.setAttribute("aria-pressed", "true");
    var started = mine.play(); if (started && started.catch) started.catch(end);
  }
  function sayButton(what) {
    return '<button type="button" class="zw-say" data-say="' + what + '" aria-pressed="false" aria-label="' + (ko() ? "듣기" : "Listen") + '">' +
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 9q3 3 0 6m3-9q6 6 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>';
  }
  /* 12-23 judges could not tell how the story title and the big button belong together. Today's card now reads in one order:
     what to do (big button with its picture), the paws it fills, the book they open. The speaker comes before the button. */
  function studyCard(o) {
    // A saved family message or a lesson delivery has no matching recording.
    var speaker = o.quiet ? "" : sayButton(o.mode);
    // 12-25 the morning after: what yesterday's shadow was, then the one big button. The rest of the card can wait for the first answer.
    if (o.answer) return '<div class="zw-card zw-back zw-mission zw-told"><p class="zw-answer" id="zwAnswer"><svg viewBox="0 0 112 104" aria-hidden="true">' + o.answer.svg + "</svg><span class=\"zw-title\">" + esc(o.answer.line) + (o.answer.said ? " <small>" + esc(o.answer.said) + "</small>" : "") + "</span></p>" +
      speaker + '<div class="zw-acts">' + o.button.replace("<button ", '<button aria-describedby="zwAnswer" ') + "</div></div>";
    return '<div class="zw-card zw-back zw-mission"><div class="zw-head"><p class="zw-kick' + (o.won ? " won" : "") + '">' + o.kick + "</p>" + (o.sub ? '<p class="zw-sub">' + o.sub + "</p>" : "") + "</div>" +
      speaker + '<div class="zw-acts">' + o.button + '</div><div class="zw-txt">' + o.paws + '<p class="zw-title"><em>' + o.prize + "</em> " + o.title + "</p>" + o.proof + "</div></div>";
  }
  // One chapter per local day. Days away never erase a chapter.
  var tales = [
    [["A scent in the grass","풀밭에 낯선 냄새!"],["Paw prints by the stream","개울 옆 발자국 발견!"],["A lost scarf!","잃어버린 목도리 발견!"],["Scarf delivered!","목도리를 돌려줬어!"],["A trail of crumbs","빵 부스러기를 따라가자!"],["I smell cinnamon!","계피 향이 솔솔!"],["Found the bakery!","빵집을 찾았어!"],
     ["Another red thread!","빨간 실을 또 찾았어!"],["Two green lights!","초록 불 두 개가 반짝!"],["Who needs a tray this big?","이렇게 큰 쟁반은 누구 거지?"],["Four cushions, one me!","방석은 넷, 나는 하나!"],["The letters smell like bread!","편지에서 빵집 냄새가 나!"],["Who is behind the table?","탁자 뒤에 누가 있어!"],["I solved it! Shh!","수수께끼를 풀었어, 쉿!"]],
    [["I heard a tiny cry","작은 울음소리가 들려!"],["A bird under the hedge","울타리 밑에 아기 새가 있어!"],["I’ll stand guard","내가 곁을 지킬게!"],["Mama bird is back!","엄마 새가 돌아왔어!"],["One feather for us","우리에게 깃털을 줬어!"],["I hear singing!","노랫소리가 들려!"],["Our bird can fly!","아기 새가 날았어!"],
     ["What is that flapping?","저기서 뭐가 펄럭여!"],["That lamp said peep!","전구가 삐약 했어!"],["Even my paw looks small!","내 발이 콩알만 해 보여!"],["Puff! went the cushion","방석에서 푸슉 소리가 나!"],["The birds have mail!","새들이 편지를 날라!"],["I know that song!","이 노래, 어디서 들었는데!"],["I can keep a secret!","비밀은 내가 지킬게!"]],
    [["I fit under the gate!","문 밑으로 쏙 들어왔어!"],["A tunnel in the flowers","꽃밭에 비밀 길이 있어!"],["I found a shortcut!","지름길을 찾았어!"],["Race you home!","집까지 달리자!"],["One tiny paw print","작은 발자국이 하나!"],["Someone followed me!","누가 따라왔어!"],["A kitten friend!","고양이 친구가 생겼어!"],
     ["I found a tiny red tent!","빨간 천막을 발견했어!"],["I can fix that tangle!","꼬인 줄은 내가 풀게!"],["Race around the tray!","쟁반 한 바퀴, 출발!"],["Hop, hop, where’s the next one?","방석 징검다리를 건너자!"],["I almost bit a letter!","편지를 앙 물 뻔했어!"],["Stop right there, ears!","거기 귀, 꼼짝 마!"],["I know! I know! Shh!","알았다, 알았어! 쉿!"]],
    [["My ball rolled away!","내 공이 굴러갔어!"],["I see it in the pond","연못에 공이 둥둥!"],["Splash! I can swim!","첨벙! 나 수영해!"],["I brought it back!","공을 가져왔어!"],["Time to shake dry!","물기 털자! 탈탈탈!"],["Oops, muddy paws!","앗, 진흙 발자국!"],["Bubble bath time!","거품 목욕 하자!"],
     ["Where did my ball go?","내 공이 어디 숨었지?"],["The lamps are sparkling!","전구가 반짝반짝해!"],["A brand-new pool!","새 수영장이 생겼어!"],["Oops, a muddy cushion!","앗, 방석에 진흙이!"],["Come back, letters!","편지가 도망간다!"],["The table threw it back!","탁자가 공을 돌려줬어!"],["Mmmf! It’s a secret!","읍읍, 이건 비밀이야!"]]
  ];
  var shownPages = [], readingPup = 0, readingChapter = null, guessing = null, answer = null, answered = "";   // answered: the day the room told the answer
  // 12-23 the app opens in the lounge, so the lounge asks here what today's study is (village.js nextStep). null = done, or a review waits.
  var passed = "";   // the day a walk was opened: closed half way, it steps back so that today's study can go on
  var STUDY = ["bridge", "yard", "pizzeria", "ovenclock", "toppingmachine", "orderbook"], study = null;
  var ART = { bridge: "today_bridge", yard: "today_yard", pizzeria: "today_pizza", ovenclock: "today_clock", toppingmachine: "today_machine", orderbook: "today_orders", pizzastreet: "today_street", review: "pizza_golden" };
  function roomAnswer() { return answer && answer.mine && !foundNow && answered !== today(); }   // a guess was made and no hiding place chosen: the day starts in the room, and "I'll tell you tomorrow" still holds
  window.ZToday = {
    // A parent can start a promise before a delayed story save has caught up with practice.
    studied: function (story) {
      var f = facts(), date = today(), tr = story.trip;
      if (!f) throw new Error("study");
      var goal = tr && dayMs(tr.day) === dayMs(date) ? tr.goal : story.done ? story.pace : 3;
      return f.villageToday + (mapAttempts(f)[date] || 0) >= pace(goal);
    },
    settlePromise: render,
    get: function (fresh) { if (fresh) render(); return study; },   // render() keeps it up to date; fresh = something was just answered
    open: function (opener) {   // the page it opened; a game leaves this one
      if (!study) return null;
      var mode = study.mode;
      if (mode === "hide") return hidePick();
      follow(mode, study.next, opener);
      return $(mode === "pages" ? "adventurePages" : mode);
    },
    hiding: function () { render(); return seek.isConnected; },   // yesterday's hiding place is on the home screen, waiting to be found
    hello: function () { return greeting || (roomAnswer() ? { text: answer.text, pose: "happy" } : remembers && told !== today() ? { text: remembers } : null); },
    said: function () { if (greeting) greeting = null; else if (roomAnswer()) answered = today(); else told = today(); },
    done: function () { return dayDone; },
    promise: promise,
    bye: function () {   // the hiding place is chosen: the big button says goodbye until tomorrow
      var line = promise();
      return line ? { mode: "bye", say: "", art: "hide/" + ZHide.now().place, label: ko() ? "내일 만나!" : "See you tomorrow!", note: line } : null;
    },
    listen: listen, hush: hush   // the recorded line for data-say, from the lounge's own speaker
  };
  // 12-25 the question for tomorrow, from pack/chapters.js. That file comes once a day's adventure is complete; until then one fixed question stands in.
  function chapterPages(done, failed) {
    var script=document.createElement("script");
    script.src="pack/chapters.js";
    script.onload=function(){script.remove();done();};
    script.onerror=function(){script.remove();if (failed) failed();};
    document.head.append(script);
  }
  var teasing=false;
  function fetchPages() { if (!teasing) { teasing=true; setTimeout(function(){chapterPages(function(){render();document.dispatchEvent(new Event("pupanswer"));});},0); } }   // after this card is drawn
  // 12-25 the answer to the shadow at the end of the last finished day, until today's first question. A guess is remembered over a weekend.
  function shadow(g,awards,today,lang) {
    var last=0,key;
    Object.keys(awards).forEach(function(k){var d=dayMs(k);if (d<today && d>last) {last=d;key=k;}});
    var r=key && awards[key], id=r && r[0], n=r && r[1];
    if (!r || n>=tales[id].length || g.pages[id]!==n) return null;
    if (!window.ZChapterAnswer) { fetchPages(); return null; }
    var mine=Array.isArray(g.guess) && g.guess[0]===id && g.guess[1]===n && Math.round((today-last)/864e5)<=3 ? g.guess[2] : null;
    var a=ZChapterAnswer(id,n,mine,lang), line=plain((id===ZMyPup.current()?"":storyName(id)+": ")+a.line);
    return { svg: a.svg, line: line, said: a.said, text: line+(a.said?" "+a.said:""), mine: mine!==null };
  }
  // Kept inside this file's own record. Tomorrow's chapter must still be unread.
  function guessed(id,n,pick) {
    var s; try { s=JSON.parse(get(KEY)); } catch (e) {}
    if (!s || !Array.isArray(s.pages) || s.pages[id]!==n) return false;
    s.guess=[id,n,pick];
    return set(KEY,JSON.stringify(s));
  }
  function teaser(id,n,lang) {
    var q=window.ZChapterTease && ZChapterTease(id,n);
    if (!q) fetchPages();
    if (q) return lang ? "내일의 단서 · " + q.ko : "Tomorrow’s clue · " + q.en;
    return lang ? "내일은 뭘 찾게 될까?" : "What will we find tomorrow?";
  }
  function storyName(id) {
    return ZMyPup.progress(id)?.name || ZMyPup.defaultName?.(id) || ZMyPup.names[id];
  }
  function pace(n) { return n===1||n===2?n:3; }
  var familyLine = "";
  function adventure(g,f,p,proof,celebrate) {
    var now=new Date(), day=now.getFullYear()+"-"+(now.getMonth()+1)+"-"+now.getDate();
    var lang=ko()?1:0, choose=function(en,kr){return lang?kr:en;};
    var before=JSON.stringify(g);
    g.pages=FILE.map(function (_,id){
      var count=Array.isArray(g.pages)&&g.pages[id];
      return Number.isSafeInteger(count)&&count>=0?count:0;
    });
    // Local dates in a backup may have leading zeros. Count each day only once.
    var today=dayMs(day), awards={};
    function dateKey(s) { return s.split("-").map(Number).join("-"); }
    if (g.awards && typeof g.awards==="object" && !Array.isArray(g.awards)) {
      Object.keys(g.awards).forEach(function(key){
        var date=dayMs(key), r=g.awards[key];
        if (!date || !Array.isArray(r) || !Number.isInteger(r[0]) || !FILE[r[0]] ||
            !Number.isSafeInteger(r[1]) || r[1]<1) return;
        var local=dateKey(key);
        if (!awards[local] || key===local) awards[local]=r;
      });
    }
    g.awards=awards;
    // Restore a damaged counter from actual past receipts. Future dates may be a clock rollback.
    Object.keys(awards).forEach(function(key){
      var r=awards[key];
      if (dayMs(key)<=today) g.pages[r[0]]=Math.max(g.pages[r[0]],r[1]);
    });
    var studyDays = [];
    function settle(tr) {
      var counts=f.days[dayMs(tr.day)] || {}, receipt=awards[tr.day];
      var goal=tr.goal=pace(receipt?receipt[2]:g.done?tr.goal:3);
      function credit(n,logged) {
        var seen=Number.isInteger(n)&&n>=0&&n<=3?n:0;
        return receipt?goal:Math.min(goal, Math.max(seen,logged||0));
      }
      var attempts = (counts.balls || 0) + (mapAttempts(f)[tr.day] || 0);
      tr.balls=credit(tr.balls, attempts);
      tr.games=credit(tr.games,counts.games);
      // Study earns a print even if the child stops before the optional game.
      // An old story dated ahead of the clock is not a new study day.
      if (tr.balls===goal && !receipt && !predatesPromise(f.log, tr.day, goal, g.familyPromise)) studyDays.push(tr.day);
      if (tr.balls+tr.games!==2*goal) return false;
      if (receipt) tr.owner=receipt[0];
      else if (tr.owner==null) {
        tr.owner=p.id;
        if (g.pages[p.id]<Number.MAX_SAFE_INTEGER) g.pages[p.id]++;
      }
      else if (!Number.isInteger(tr.owner) || !FILE[tr.owner]) tr.owner=p.id;
      g.pages[tr.owner]=Math.max(receipt?receipt[1]:1,g.pages[tr.owner]);
      if (!receipt) {
        awards[tr.day]=[tr.owner,g.pages[tr.owner]];
        if (goal!==3) awards[tr.day].push(goal);
      }
      g.done=1;g.got=GOAL;
      return true;
    }
    if (dayMs(g.trip?.day)) g.trip.day=dateKey(g.trip.day);
    if (g.trip?.day!==day) {
      // Settle yesterday at its own target before starting a new day.
      if (dayMs(g.trip?.day) && dayMs(g.trip.day)<today) settle(g.trip);
      g.trip={day:day,balls:0,games:0,goal:g.done?pace(g.pace):3};
    }
    var tr=g.trip, done=settle(tr);
    // The log holds up to 800 first attempts. At 1 + 1 that's up to 400 earned days.
    Object.keys(awards).filter(function(key){return key!==day;}).slice(0,-400)
      .forEach(function(key){delete awards[key];});
    var previousPromise = g.familyPromise;
    if (previousPromise && window.ZPromise) g.familyPromise = ZPromise.credit(previousPromise, studyDays);
    var after=JSON.stringify(g);
    // The story remains readable for this visit if the device runs out of space.
    shownPages=g.pages;
    var saved=after===before || saveStudy(f,after);
    f.printPending = !saved && previousPromise !== g.familyPromise;
    familyLine = window.ZPromise?.child(saved ? g.familyPromise : previousPromise, pawIcons) || "";
    var id=done?tr.owner:p.id, chapter=done?g.awards[day][1]-1:g.pages[id];
    readingPup=id;
    readingChapter=done?chapter:null;
    var reread=chapter>=tales[id].length;
    var ep=tales[id][chapter%tales[id].length][lang], who=id===p.id?p.name:storyName(id);
    if (reread) ep=choose("Read again · ","다시 읽기 · ")+ep;
    var mode=tr.balls<tr.goal?"bridge":done?"pages":"trail";
    var next=["parade","pups","time-defenders"][chapter%3];
    var label=mode==="bridge"?choose("Build a bridge","다리 놓고 가기"):done?choose("My story","추억 보기"):[["Parade","퍼레이드"],["Fly","비행"],["Defend","디펜스"]][chapter%3][lang];
    var title=(who||p.name)+" · "+ep;
    var sub=mode==="bridge"?"":
      done?choose("Chapter ","모험 ")+(chapter+1)+(saved?choose(" done! ","화 완성! ")+teaser(id,(chapter+1)%tales[id].length,lang):
        choose(" · Could not save. Check storage.","화 · 저장하지 못했어요. 저장 공간을 확인해 주세요.")):
      choose("Now "+(tr.goal-tr.games)+" in any game","이제 아무 게임에서 "+(tr.goal-tr.games)+"문제!");
    if (done && reread && saved) sub=choose("Days together · ","함께한 모험 · ")+(chapter+1)+choose("","일");
    var due=mode==="bridge" && ZVillage.reviewCount();
    if(due){
      mode="review";label=choose("Try again","다시 도전");
      var old=ZVillage.reviewNext?.();
      sub=old?choose("Remember "+old+"? Let’s solve it together!","어려웠던 "+old+", 오늘 같이 풀자!"):
        choose("Bake a golden pizza · ","황금 피자 굽기 · ")+due+choose(due===1?" sum":" sums","문제");
    }
    // 12-23 the day opens with a bridge (numbers), a yard (shapes), the pizza shop (fractions),
    // the oven clock (time), the topping machine (patterns) or the order book (graphs) in turn.
    if (mode==="bridge" && g.done && chapter%6===1 && window.ZYard) { mode="yard"; label=choose("Build a yard","마당 만들기"); }
    else if (mode==="bridge" && g.done && chapter%6===2 && window.ZPizza) { mode="pizzeria"; label=choose("Open the pizza shop","피자 가게 열기"); }
    else if (mode==="bridge" && g.done && chapter%6===3 && window.ZClock) { mode="ovenclock"; label=choose("Bake by the clock","시계 보고 굽기"); }
    else if (mode==="bridge" && g.done && chapter%6===4 && window.ZMachine) { mode="toppingmachine"; label=choose("Run the topping machine","토핑 기계 돌리기"); }
    else if (mode==="bridge" && g.done && chapter%6===5 && window.ZOrders) { mode="orderbook"; label=choose("Fill the order book","주문 장부 채우기"); }
    // 12-23 the morning after a finished adventure there are paw prints on Pizza Street: a short walk before today's study (street/street.js).
    // Yesterday's lesson can send us to Pizza Street even without a prize walk. Only the street awards parcels.
    var morning = !done && STUDY.includes(mode) && passed !== day && !!window.ZStreet;
    var order = morning && ZStreet.order?.(), walk = morning && (!!order || ZStreet.ready(awards));
    var pie = !!window.ZStreet && ZStreet.delivering(), road = order || pie ? choose("Deliver a pizza","피자 배달 가기") : choose("Follow the paws","발자국 따라가기");
    study = walk ? { mode: "pizzastreet", label: road, art: ART.pizzastreet, name: p.name, left: 0, walk: 1 } : !done && STUDY.includes(mode) ? { mode: mode, label: label, art: ART[mode], name: p.name, left: tr.goal - tr.balls } : null;
    if (!g.done && study?.mode === "bridge") {
      // This first goal can span several days. Count the same attempts as the three dots at home.
      study.first = true;
      study.left = GOAL - g.got;
      study.say = "first";
      study.note = !g.got ? choose("Help me cross the river! Let’s try " + GOAL + " questions.", "강을 건너고 싶어! " + GOAL + "문제 같이 풀자.") :
        choose("Help me cross the river! " + (study.left === 1 ? "1 question left." : study.left + " questions left."), "강을 건너고 싶어! 이제 " + study.left + "문제 남았어.");
    }
    if (order) {
      var sum = order.taught.a + " " + order.taught.op + " " + order.taught.b;
      study.note = order.yesterday ? choose("You taught me " + sum + " yesterday. Watch me!", "어제 알려 준 " + sum + ", 기억해!") :
        choose("I remember how you taught me " + sum + "!", "네가 알려 준 " + sum + ", 기억해!");
      study.say = "";
    }
    // 12-24 the lounge leads on to the end of the adventure: the game, the story it earns, the hiding place. A clip says it only where one is recorded.
    var familyNote = mode === "trail" && !tr.games && saved && window.ZPromise?.room?.(g.familyPromise);
    if (familyNote) sub = choose("Want today’s story? Try a game!", "오늘 이야기가 궁금하면 게임을 해 봐!");
    // The first three bridges still work without games.js. Offer recovery only when play is next.
    if (mode === "trail" && !$("tile-" + next)) {
      mode = "reload";
      label = choose("Reload games", "게임 다시 불러오기");
      sub = choose("The games didn’t load.", "게임을 불러오지 못했어요.");
      study = { mode: mode, art: "icon_map", name: p.name, say: "", label: label, note: sub };
    } else if (mode === "trail") study = { mode: mode, next: next, art: "icon_map", pic: $("tile-" + next).querySelector(".cover img")?.getAttribute("src"), name: p.name, say: familyNote ? "" : mode,
      label: [choose("Play Parade","퍼레이드 하기"),choose("Fly a plane","비행기 타기"),choose("Defend the pizza","피자 지키기")][chapter%3],
      note: tr.games ? choose("A little more play and our story is ready!","조금만 더 놀면 오늘 이야기가 완성돼!") :
        familyNote ? familyNote + (g.familyPromise.count === 3 ? choose(". The game can wait.", " 게임은 나중에 해도 돼.") :
          choose(". Want to play a game?", ". 게임도 할까?")) : choose("Study done! Now let’s play!","공부 끝! 이제 게임 하러 가자!") };
    else if (done && !tr.read) study = { mode: "pages", art: "icon_book", name: p.name, say: "pages", label: choose("Today’s story","오늘의 이야기"), note: choose("Our new story is ready! Let’s read it!","우리 이야기가 완성됐어! 같이 보자!") };
    else if (done && saved && window.ZHide && !ZHide.now().place) study = { mode: "hide", art: "hide/" + ZHide.pair(chapter)[0], name: p.name, say: "hide", label: choose("Hide and seek","숨바꼭질"), note: choose("Where shall I hide next? You choose!","다음엔 어디 숨을까? 네가 골라 줘!") };
    // A first goal can finish on a different day from the one it began. Don't claim a full study day yet.
    if (g.done && g.d === day && !chapter && !tr.games && get("zizzan:new")) {
      if (study?.mode === "trail" || study?.mode === "reload") study.first = true;
      if (study?.mode === "bridge") {
        study.first = true;
        sub = choose(study.left + " more for today’s goal.", "오늘 목표까지 " + study.left + "문제 남았어요.");
        study.note = choose("You tried 3! ", "첫 세 문제를 풀었어! ") + sub;
      }
    }
    dayDone = done && !study;
    answer = !done && g.done && !tr.balls && !tr.games ? shadow(g,awards,today,lang) : null;
    guessing = done && saved && !reread && chapter+1<tales[id].length ? { n: chapter+1, say: plain,
      pick: Array.isArray(g.guess) && g.guess[0]===id && g.guess[1]===chapter+1 ? g.guess[2] : null, save: function (pick) { return guessed(id,chapter+1,pick); } } : null;
    progress(tr, mode, next, label, ep, saved, !!g.done);
    var kick=celebrate?choose("You tried 3!","세 문제 도전 완료!"):choose("Today’s study","오늘의 공부");
    // Before the first question the pup remembers what the two did together on an earlier day.
    var last=window.ZBridge?.how?.().last, was=Array.isArray(last) && last[0]!==new Date().toDateString() ? STUDY.indexOf(last[1]) : -1;
    remembers=!order && !done && study && !tr.balls && was>=0 ? [
      choose("I love the bridge we built!","같이 놓은 다리, 최고였어!"),choose("I slept so well in your yard!","네가 만든 마당에서 푹 잤어!"),
      choose("I still dream of your pizza!","네가 준 피자, 또 먹고 싶어!"),choose("Your pizza was baked just right!","네가 구운 피자, 딱 맞게 익었어!"),
      choose("The topping machine was fun!","토핑 기계, 정말 재미있었어!"),choose("Your order book looks great!","주문 장부, 아주 멋졌어!")][was] : "";
    if (remembers && !walk && !celebrate) kick=remembers;
    var prize=choose("Story "+(chapter+1),"이야기 "+(chapter+1)+"화"), praise=proof?'<p class="zw-proof">✓ '+esc(proof)+'</p>':"", art=ART[walk?"pizzastreet":mode];
    if (walk) { kick=choose("Good morning!","좋은 아침!"); sub=order?study.note:pie?choose("A pizza is ready to go!","배달할 피자가 다 됐어!"):choose("Paw prints on Pizza Street!","밤사이 골목에 발자국이 생겼어!"); mode="pizzastreet"; label=road; }
    else if (done && !praise && window.ZStreet) praise='<p class="zw-proof">'+(pie?choose("Tomorrow: let’s deliver a pizza!","내일 아침, 피자 배달 가자!"):choose("Tomorrow: new paw prints on Pizza Street!","내일 아침, 피자 골목에 새 발자국!"))+"</p>";
    var button='<button type="button" class="zw-go" data-zw="'+mode+'" data-next="'+next+'">'+(art?'<img src="village/'+art+'.webp" alt="" width="44" height="44">':"")+label+'</button>';
    if (!done) return studyCard({ answer: answer, quiet: order || familyNote || mode === "reload", won: celebrate, kick: kick, sub: esc(sub), mode: mode, button: button,
      paws: steps6(tr.balls+tr.games,2*tr.goal,prize), prize: prize, title: esc(title), proof: praise });
    return card("done",esc(title),esc(sub),button,steps6(tr.balls+tr.games,2*tr.goal,"")+praise+(saved&&window.ZHide?hideRow(p,chapter):""));
  }
  // The one number for today: a paw print for every question tried, wherever it was played.
  // 12-23 what the paws lead to stands at the end of the row, as a picture: the story book.
  function pawIcons(n,total) {
    var paws="";
    for (var i=0;i<total;i++) paws+='<i class="'+(i<n?"on":"")+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c3 0 6 3 6 6s-3 3-6 2c-3 1-6 1-6-2s3-6 6-6ZM5 13a2.3 2.8 0 1 0-.1 0ZM19 13a2.3 2.8 0 1 0-.1 0ZM9 9a2.3 3 0 1 0-.1 0ZM15 9a2.3 3 0 1 0-.1 0Z"/></svg></i>';
    return paws;
  }
  function steps6(n,total,prize) {
    var paws = pawIcons(n,total);
    return '<span class="zw-paws" role="img" aria-label="'+(ko()?"오늘 "+total+"문제 중 "+n+"문제 도전":n+" of "+total+" questions tried today")+(prize?(ko()?". 다 하면 ":". Next: ")+prize:"")+'">'+paws+'<b>'+n+"/"+total+"</b>"+(prize?'<em><img src="village/icon_book.webp" alt="" width="32" height="32"></em>':"")+"</span>";
  }
  function progress(tr, mode, next, label, ep, saved, canChoose) {
    var choose = function (en, kr) { return ko() ? kr : en; };
    var n=tr.balls+tr.games, total=2*tr.goal, done=n===total;
    var title = choose("Today’s adventure", "오늘의 모험");
    var btn = $("storyOpen");
    if (btn) {
      btn.setAttribute("aria-label", choose("My story. "+n+" of "+total+" adventure questions today.", "내 이야기. 오늘의 모험 "+total+"문제 중 "+n+"문제 도전."));
      var badge = done ? "✓" : n + "/" + total;
      if (btn.dataset.today !== badge) btn.dataset.today = badge;
    }
    var panel = document.querySelector("#pupStory .daily-trail");
    if (!panel) return;
    var havePages = shownPages.some(Boolean);
    var detail=choose("Build "+tr.goal+(tr.goal===1?" bridge":" bridges")+" and try "+tr.goal+" in any game. Village questions count as bridges.",
      "다리 "+tr.goal+"개를 놓고, 아무 게임에서 "+tr.goal+"문제에 도전해요. 마을 문제도 다리로 세요.");
    if (mode === "review") {
      label = choose("Review with my pup", "강아지와 다시 풀기");
      detail = choose("Try an old puzzle again. It counts here too!", "어려웠던 문제를 다시 풀어도 모험이 이어져요.");
    } else if (STUDY.includes(mode) && window.ZPlacement?.next()) {
      mode = "tryout";
      label = choose("Find my level", "내 단계 찾기");
      var left=tr.goal-tr.balls;
      detail=choose("The level check has 6 questions. "+left+" left for today’s village goal.",
        "단계 찾기는 6문제예요. 오늘 마을 목표까지 "+left+"문제 남았어요.");
    } else if (mode === "yard") {
      detail = choose("Today is a yard day! Each yard counts as a bridge.", "오늘은 마당 만드는 날! 마당도 다리로 세요.");
    } else if (mode === "pizzeria") {
      detail = choose("Today is a pizza shop day! Each order counts as a bridge.", "오늘은 피자 가게 날! 주문도 다리로 세요.");
    } else if (mode === "ovenclock") {
      detail = choose("Today is an oven clock day! Each pizza counts as a bridge.", "오늘은 오븐 시계 날! 구운 피자도 다리로 세요.");
    } else if (mode === "toppingmachine") {
      detail = choose("Today is a topping machine day! Each tray counts as a bridge.", "오늘은 토핑 기계 날! 채운 판도 다리로 세요.");
    } else if (mode === "orderbook") {
      detail = choose("Today is an order book day! Each page counts as a bridge.", "오늘은 주문 장부 날! 장부 한 장도 다리로 세요.");
    } else if (mode === "bridge") {
      label = choose("Build a bridge", "다리 놓기 시작");
      if (tr.balls) detail = tr.goal - tr.balls === 1 ?
        choose("One more bridge to finish this stop!", "다리 하나만 더 놓으면 완료예요!") :
        choose("Two more bridges to finish this stop!", "다리 두 개 더 놓으면 완료예요!");
    } else if (mode === "reload") {
      detail = study.note;
    } else if (mode === "trail") {
      label = choose("Play ", "") + label + choose("", " 시작");
      detail = choose("Pick any game. Even a wrong first try counts!", "어떤 게임이든 첫 시도를 세요. 틀려도 괜찮아요!");
    } else if (done) {
      label = choose("Read our adventure", "우리의 모험 읽기");
      detail = saved ? choose("Chapter complete! ", "오늘 모험 완성! ") + ep :
        choose("Read now. There’s no space to save this chapter.", "지금 읽을 수 있어요. 이야기를 저장하지 못했어요.");
    }
    function stop(text, value) {
      return '<span class="daily-stop' + (value === tr.goal ? ' reached' : '') + '">' + text +
        ' <b>' + value + '/' + tr.goal + '</b></span>';
    }
    if (canChoose) title = '<button type="button" class="daily-pace" aria-haspopup="dialog" aria-label="' +
      title + choose(". Choose goal"," 목표 선택") + '">' + title +
      '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"><path d="M4 15 16 3l5 5-12 12-6 1Z M13 6l5 5"/></svg></button>';
    var html = '<div class="daily-top"><h3 id="todayTitle">' + title + '</h3>' +
      (havePages && !done ? '<button type="button" class="daily-read" data-daily="pages">' + choose("Stories", "지난 모험") + ' ›</button>' : '') +
      '</div><div class="daily-route">' + stop(choose("Bridges", "다리"), tr.balls) + stop(choose("Games", "게임"), tr.games) +
      '</div><p>' + esc(detail) + '</p><button class="daily-start" type="button" data-daily="' + mode + '" data-next="' + next + '">' + label + '</button>';
    if (panel._content !== html) {
      var active=document.activeElement;
      var restore=active && panel.contains(active) && (active.classList.contains("daily-pace")?".daily-pace":
        active.classList.contains("daily-read")?".daily-read":".daily-start");
      panel.innerHTML = panel._content = html;
      panel.hidden = false;
      if (restore) (panel.querySelector(restore)||panel.querySelector(".daily-start")).focus({preventScroll:true});
    }
  }
  function choosePace(opener) {
    var choose=function(en,kr){return ko()?kr:en;};
    var snapshot=get(KEY), log, g;
    try { log=localStorage.getItem("zizzan:log"); g=JSON.parse(snapshot); } catch(e) {}
    var current=g?.trip, done=current && current.owner!=null;
    var selected=pace(done?g.pace:current?.goal);
    opener.focus({preventScroll:true});
    var dlg=document.createElement("dialog");
    dlg.id="dailyPlan";
    dlg.setAttribute("aria-labelledby","paceTitle");
    dlg.setAttribute("aria-describedby","paceInfo");
    dlg.setAttribute("data-noko","");
    dlg.innerHTML='<form><header><h2 id="paceTitle">'+choose("My adventure goal","나의 모험 목표")+'</h2>'+
      '<button type="button" class="pace-close" aria-label="'+choose("Cancel","취소")+'">×</button></header>'+
      '<p id="paceInfo">'+(done?choose("Today’s story is yours! Choose a goal for tomorrow.","오늘 모험은 완성했어요! 내일부터 할 목표를 골라요."):
        choose("One step for every question you try, even if you miss.","한 문제에 한 걸음씩! 틀려도 괜찮아요."))+'</p>'+
      '<fieldset><legend>'+choose("Questions per day","하루에 도전할 문제 수")+'</legend>'+
      [1,2,3].map(function(n){
        return '<label><input type="radio" name="pace" value="'+n+'"'+(n===selected?' checked':'')+'>'+
          '<b>'+choose(2*n+" questions",2*n+"문제")+'</b><span>'+
          choose("Bridges "+n+" + games "+n,"다리 "+n+" + 게임 "+n)+'</span></label>';
      }).join("")+'</fieldset><p role="alert" hidden></p>'+
      '<button class="pace-save" type="submit">'+choose("Use this goal","이 목표로 할래요")+'</button>'+
      '<small>'+choose("Keep this goal until you change it.","다음 날에도 이어져요. 언제든 바꿔요.")+'</small></form>';
    dlg.querySelector(".pace-close").onclick=function(){dlg.close();};
    dlg.addEventListener("keydown",function(e){if (e.key==="Enter" && e.repeat) e.preventDefault();});
    dlg.querySelector("form").onsubmit=function(e){
      e.preventDefault();
      var warning=dlg.querySelector("[role=alert]");
      function warn(message) { warning.textContent=message; warning.hidden=false; warning.scrollIntoView({block:"nearest"}); }
      var now=new Date();
      var unchanged=false;
      try { unchanged=localStorage.getItem("zizzan:log")===log; } catch(e) {}
      if (!unchanged || !current || !g.done ||
          dayMs(current.day)!==new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime() || get(KEY)!==snapshot) {
        return warn(choose("Your day or progress changed. Close and choose again.","오늘의 기록이 바뀌었어요. 닫고 다시 골라요."));
      }
      g.pace=Number(dlg.querySelector("input:checked").value);
      if (!done) current.goal=g.pace;
      if (!set(KEY,JSON.stringify(g))) return warn(choose("Couldn’t save. Try again.","저장하지 못했어요. 다시 시도해 주세요."));
      render();
      dlg.close();
    };
    dlg.addEventListener("close",function(){
      dlg.remove();
      if(document.activeElement && document.activeElement!==document.body)return;
      document.querySelector("#pupStory[open] .daily-pace")?.focus({preventScroll:true});
    },{once:true});
    document.body.append(dlg);
    dlg.showModal();
    dlg.querySelector("input:checked").focus({preventScroll:true});
  }
  // A slow chapter load can outlive a day or a restored save. Only credit the story that was shown.
  function opened(day, options) {
    if (options.chapter == null || day !== today()) return;
    var s; try { s = JSON.parse(get(KEY)); } catch (e) {}
    if (s?.trip?.day !== day || s.trip.owner !== options.start || s.trip.read ||
        s.awards?.[day]?.[1] !== options.chapter + 1) return;
    s.trip.read = 1; set(KEY, JSON.stringify(s));
  }
  // The home card's choice of a hiding place, over the lounge.
  function hidePick() {
    var dlg = document.createElement("dialog");
    dlg.id = "hidePick"; dlg.className = "zw"; dlg.setAttribute("data-noko", ""); dlg.setAttribute("aria-label", ko() ? "숨을 곳 고르기" : "Choose a hiding place");
    function draw() {
      dlg.innerHTML = '<button type="button" class="hp-x" aria-label="' + (ko() ? "닫기" : "Close") + '">×</button>' + hideRow(pup(), readingChapter || 0) +
        (ZHide.now().place ? '<button type="button" class="zw-go">' + (ko() ? "다음에 만나!" : "See you!") + "</button>" : "");
    }
    dlg.addEventListener("click", function (e) {
      var place = e.target.closest("button[data-hide]");
      if (!place) { if (e.target.closest(".hp-x,.zw-go")) dlg.close(); return; }
      hideFailed = !ZHide.hide(place.dataset.hide); draw();
      if (!hideFailed) greeting = { text: promise(), pose: "play", stay: 1 };
      (dlg.querySelector(".zw-go") || dlg.querySelector('[data-hide="' + place.dataset.hide + '"]')).focus({ preventScroll: true });
    });
    dlg.addEventListener("close", function () { dlg.remove(); render(); }, { once: true });
    draw(); document.body.append(dlg); dlg.showModal();
    return dlg;
  }
  function pages(opener) {
    var day=today();
    // Pointer clicks on WebKit may leave focus on the enclosing dialog.
    var fromStory=opener.hasAttribute("data-daily");
    opener.focus({preventScroll:true});
    var dlg=document.createElement("dialog");
    dlg.id="adventurePages";
    dlg.setAttribute("aria-labelledby","adventureTitle");
    dlg.setAttribute("data-noko","");
    dlg.innerHTML='<header><h2 id="adventureTitle">'+(ko()?"우리의 모험":"Our adventures")+'</h2>'+
      '<button type="button" data-book-close aria-label="'+(ko()?"닫기":"Close")+'">×</button></header>'+
      '<div class="book-body"><p role="status">'+(ko()?"책을 펼치고 있어요…":"Opening the book…")+'</p></div>';
    dlg.querySelector("[data-book-close]").onclick=function(){dlg.close();};
    dlg.addEventListener("keydown",function(e){
      if (e.key==="Enter" && e.repeat) e.preventDefault();
    });
    var options={counts:shownPages.slice(),tales:tales,files:FILE,start:readingPup,chapter:readingChapter,ko:ko(),name:storyName,guess:guessing};
    // The chapter list is still useful if an older install is missing the illustrations.
    function fallback() {
      if (!dlg.open) return;
      var text='<p role="status">'+(ko()?"지금은 제목만 볼 수 있어요. 다시 열어 보세요.":"Only the titles are available. Try reopening the book.")+"</p>";
      options.counts.forEach(function(n,id){
        if (!n) return;
        text+="<h3>"+esc(storyName(id))+"</h3><ol>";
        tales[id].slice(0,n).forEach(function(pair){text+="<li>"+esc(pair[ko()?1:0])+"</li>";});
        text+="</ol>";
      });
      dlg.querySelector(".book-body").innerHTML=text;
    }
    function illustrate() {
      if (!dlg.open) return;
      if (!window.ZChapterPages) return fallback();
      window.ZChapterPages(dlg,options);
      if (!dlg.querySelector(".episode-copy")?.textContent.trim()) return fallback();
      opened(day,options);
    }
    document.body.append(dlg);
    dlg.addEventListener("close",function(){
      dlg.remove();
      if(document.activeElement && document.activeElement!==document.body)return;
      // Midnight or a restored save can redraw the opener while the book is open.
      var target=opener.isConnected?opener:fromStory?
        document.querySelector("#pupStory[open] [data-daily=pages],#pupStory[open] .daily-start"):box.querySelector(".zw-go");
      target?.focus({preventScroll:true});
    },{once:true});
    dlg.showModal();
    if (window.ZChapterPages) return illustrate();
    chapterPages(illustrate,fallback);
  }
  function render() {
    study = null;
    var s = t(), a = age(), bar = document.querySelector(".agebar"), row = document.querySelector(".journey-row");
    if (!bar || !bar.parentNode) return;
    // The age buttons can precede home.js. Both must be ready before
    // starting adoption or settling a returning story.
    var ages = $("ages"), village = $("villageOpen");
    // A reset in another tab can turn an outdoor visit into a first delivery.
    var missingVillage = village && (village.disabled || (!window.PupLounge && !window.ZMyPup?.has()));
    if (ages && (missingVillage || !window.ZBridge || !window.ZHomeAge?.onPick || ages.querySelectorAll("button[role=radio]").length !== 7)) {
      // Don't send the child to an unavailable bridge through the picture or a queued visit.
      if (village && (missingVillage || !window.ZBridge)) village.disabled = true;
      var issue = !window.ZBridge ? (ko()?"다리 놓기를 불러오지 못했어요.":"The bridge didn’t load.")
        : missingVillage ? (ko()?"강아지 마을을 불러오지 못했어요.":"Pup Village didn’t load.")
        : (ko()?"나이를 고를 수 없어요.":"Age choices didn’t load.");
      var retry = card("back", issue, "",
        '<button type="button" class="zw-go" data-zw="reload">'+(ko()?"새로고침":"Reload")+'</button>');
      if (lastHtml === retry) return;
      bar.style.display = "none";
      box.setAttribute("aria-label", s.region);
      box.setAttribute("aria-live", "polite");
      var wasHere = box.contains(document.activeElement) || bar.contains(document.activeElement);
      box.innerHTML = lastHtml = retry;
      if (box.parentNode !== row) row.appendChild(box);
      if (!document.hidden && (wasHere || !asked && document.activeElement === document.body) &&
          !document.querySelector("dialog[open],.modal:not([hidden])"))
        box.querySelector(".zw-go").focus({preventScroll:true});
      asked = true;
      return;
    }
    if (bar.style?.display === "none") bar.style.removeProperty("display");
    // The picture shortcut can lead to adoption before age selection. Show that pup without starting a lesson.
    var html, f = facts(), portrait = pup(), p = a === null ? null : portrait;
    var g = p && f && goal(f);
    if (!window.ZMyPup) {
      html = card("back", ko()?"강아지를 불러오지 못했어요.":"Couldn’t load your puppy.", "",
        '<button type="button" class="zw-go" data-zw="reload">'+(ko()?"새로고침":"Reload")+'</button>');
    } else if (a === null) {
      html = card("ask", esc(s.askHint), "", "", "", "age");
    } else if (!p) {
      html = card("box", esc(s.boxTitle), esc(s.boxHint),
        '<button type="button" class="zw-go" data-zw="village" aria-haspopup="dialog" aria-controls="village">' + esc(s.boxGo) + "</button>", "", "meet");
    } else if (!g) {
      html = card("back", ko()?"모험 기록을 읽지 못했어요.":"Couldn’t read your stories.", "",
        '<button type="button" class="zw-go" data-zw="retry">'+(ko()?"다시 시도":"Try again")+'</button>');
    } else {
      if (g.trip && g.trip.day !== [new Date().getFullYear(),new Date().getMonth()+1,new Date().getDate()].join("-")) justDone=false;
      if (g.fresh) { justDone=true;delete g.fresh;saveStudy(f,JSON.stringify(g)); }
      var k = f.tricky, item = k && window.ZMathHint.display(k.q);
      var proof = k ? (k.okAgo === 0 ? (k.missAgo === 1 ? s.trickyYT(item) : s.trickyT(item)) : s.trickyY(item)) : "";
      if (foundNow) proof = plain(ko() ? "찾았다! 역시 넌 날 찾아!" : "Found me! You always do!");
      var back = adventure(g, f, p, proof, justDone);
      if (!g.done) {
        var dots = ""; for (var i = 0; i < GOAL; i++) dots += '<i class="' + (i < g.got ? "on" : "") + '"></i>';
        html = card("bridge", esc(s.fetchTitle(p.name)), esc(s.fetchHint),
          '<button type="button" class="zw-go" data-zw="bridge">' + esc(s.fetchGo) + "</button>",
          '<span class="zw-dots" role="img" aria-label="' + esc(s.goalLabel(g.got)) + '">' + dots + "</span>", "first");
      } else {
        html = window.ZHide && hideCard(p, g.trip && g.trip.day === today() && g.trip.owner != null) || back;
      }
      html += familyLine;
    }
    var step = !window.ZMyPup ? 0 : a === null ? 1 : !p ? 2 : g && !g.done ? 3 : 0;
    if (step) html = steps(step) + html;
    var root = document.documentElement; if (root && root.dataset) root.dataset.zwstep = String(step);
    box.setAttribute("aria-label", s.region);
    // Keep the age radios in place. Before adoption, Tab after the age goes straight to Meet.
    row.parentElement.classList.toggle("first-visit", !p);
    row.parentElement.classList.toggle("brand-new", !p && !get("zizzan:log") && !get("tp_coin_app"));
    window.ZNewKid?.();
    var label = bar.querySelector(".agelabel"), ageTitle = a === null ? s.askTitle : s.myAge;
    if (label.textContent !== ageTitle) label.textContent = ageTitle;
    if (!p) {
      box.setAttribute("aria-live", "polite");
      if (box.previousElementSibling !== bar) row.appendChild(box);
    } else {
      box.removeAttribute("aria-live");
      if (box.nextElementSibling !== bar) row.insertBefore(box, bar);
    }
    var hid = p && g && g.done && window.ZHide ? ZHide.now() : {}, spot = hid.place && !hid.waiting ? "peek " + hid.place : "";
    // 12-25 while the pup hides there is only the search: the games, the map and the tabs come when it is found.
    row.parentElement.classList.toggle("seeking", !!hid.waiting);
    if (hid.waiting) {
      box.setAttribute("aria-live", "polite");   // "not here" is read out
      var scene = p.src + hid.place + ko();
      if (!seek.isConnected || seek.dataset.scene !== scene) {
        clearTimeout(hintTimer); drawSeek(p, hid); seek.dataset.scene = scene;
        $("villageOpen").after(seek);
      }
    } else if (seek.isConnected) { clearTimeout(hintTimer); looked = {}; seek.remove(); }
    // One landscape. The adopted pup takes centre stage as it grows.
    var group = document.querySelector(".field-pups");
    // On the day the place is chosen the whole face shows while the pup settles in.
    var pose = portrait ? portrait.src + (spot ? " " + spot : foundNow ? " found" : "") : "friends";
    if (group && group.dataset.pose !== pose) {
      group.dataset.pose = pose;
      group.className = "field-pups" + (spot ? " spot " + spot : p && foundNow ? " found" : "");
      group.innerHTML = spot ? (hid.place === "basket" ? img("village/hide/basket.webp", "prop") : "") + '<div class="hole">' + img(p.src, "my-pup") + "</div>" +
        img("village/hide/" + hid.place + (hid.place === "basket" ? "_front" : "") + ".webp", "prop") : portrait ? img(foundNow && portrait.stage < 2 ? portrait.src.replace(".webp", "_happy.webp") : portrait.src, "my-pup") : window.ZHomeAge.friends();
    }
    if (html !== lastHtml) {
      // The delayed progress redraw may arrive just after Escape restored the home button.
      var refocus = box.querySelector(".zw-go:focus"), relisten = box.querySelector(".zw-say:focus");
      box.innerHTML = lastHtml = html;
      if (refocus) box.querySelector(".zw-go")?.focus({preventScroll:true});
      else if (relisten) (box.querySelector(".zw-say") || box.querySelector(".zw-go"))?.focus({preventScroll:true});
      if (voice && !voiceBtn.isConnected) { var talking = box.querySelector('.zw-say[data-say="' + voiceKey + '"]'); if (talking) (voiceBtn = talking).setAttribute("aria-pressed", "true"); else hush(); }
    }
    // 12-25 today's study is done: the games below are the round it earned. A line over the row, nothing to press and nothing locked.
    var row3 = $("games"), won = p && g && g.done && !hid.waiting && g.trip && g.trip.day === today() && g.trip.balls >= g.trip.goal;
    if (row3) { if (won) row3.dataset.earned = plain(ko() ? "공부 끝! 한 판 어때?" : "Study done! How about a round?"); else delete row3.dataset.earned; }
    // One golden button: the card has it, so the village entrance steps back.
    row.parentElement.classList.toggle("today-first", !!p && !!box.querySelector(".zw-go"));
    // While today's study waits, nothing else on the page is golden: not the game tiles, not the village tag.
    row.parentElement.classList.toggle("study-first", !!box.querySelector(".zw-mission .zw-go:not([data-zw=trail])"));
    /* focus the age picker once for a brand-new player, only when nothing else has focus and no dialog is open */
    if (a === null && !asked) {
      asked = true;
      var ae = document.activeElement, first = $("ages") && $("ages").querySelector("button");
      if (first && (!ae || ae === document.body) && !document.querySelector("dialog[open],.modal:not([hidden])")) {
        first.classList.add("quiet");   // six is where the keyboard starts, not a choice already made: no ring until a key is pressed
        document.addEventListener("keydown", function () { first.classList.remove("quiet"); }, { once: true, capture: true });
        try { first.focus({ preventScroll: true }); } catch (e) {}
      }
    }
    // A parent must not pause past an earned print while the study write is blocked.
    return !!f && (!p || (!!g && !f.printPending));
  }
  var queued = 0;
  function later() { if (queued) return; queued = setTimeout(function () { queued = 0; render(); }, 60); }

  box.addEventListener("error", function (e) { if (e.target && e.target.tagName === "IMG") e.target.style.visibility = "hidden"; }, true);
  function follow(mode, next, opener) {
    hush();
    if (mode === "reload") return location.reload();
    if (mode === "retry") {
      render();
      box.querySelector(".zw-go")?.focus({preventScroll:true});
      return;
    }
    justDone = false;
    if (mode !== "found" && mode !== "thanks" && greeting && !greeting.stay) greeting = null;   // the day has gone on: "you found me" is old news in the room
    if (mode === "found" || mode === "thanks") {
      if (mode === "found") {
        var from = seek.querySelector(".here"), at = from && from.getBoundingClientRect();   // the pup jumps out of the place it was in
        if (at) document.querySelector(".field-pups").style.setProperty("--from", Math.round(at.left + at.width / 2 - innerWidth / 2) + "px");
        document.querySelector(".app").classList.add("revealed");
        foundNow = ZHide.found(); try { window.PupSounds?.bark(pup().id, { volume: .5 }); } catch (e) {}
        greeting = { text: plain(ko() ? "찾았다! 역시 넌 날 찾아!" : "You found me! You always do!"), pose: "play" };
      } else ZHide.read();
      render();
      // 12-24 the pup leads on into the room (village.js), after the note from home if there is one. 12-25 not away from its answer about the shadow.
      if (greeting && !box.querySelector('[data-zw="thanks"],.zw-answer')) setTimeout(function () { document.dispatchEvent(new Event("pupfound")); }, 1000);
      return box.querySelector(".zw-go")?.focus({preventScroll:true});
    }
    if (mode === "pages") return pages(opener);
    if ($("pupStory")?.open) $("pupStory").close();
    if ($("club")?.open) $("club").close();
    if (mode === "trail") {
      var tile = $("tile-" + next);
      return tile ? tile.click() : location.reload();
    }
    if (mode === "yard") return ZYard.open();
    if (mode === "pizzeria") return ZPizza.open();
    if (mode === "ovenclock") return ZClock.open();
    if (mode === "toppingmachine") return ZMachine.open();
    if (mode === "orderbook") return ZOrders.open();
    if (mode === "pizzastreet") { passed = today(); return ZStreet.open(); }
    if (mode === "bridge") return window.ZBridge ? ZBridge.open() : $("villageOpen")?.click();
    if (["fetch","review","tryout"].includes(mode) && age() !== null) {
      document.dispatchEvent(new CustomEvent("pupmailplay", {detail: mode}));
    } else $("villageOpen")?.click();
  }
  box.addEventListener("click", function (e) {
    var say = e.target.closest("button.zw-say");
    if (say) return listen(say);
    var place = e.target.closest("button[data-hide]");
    if (place) {
      hideFailed = !ZHide.hide(place.dataset.hide); render();
      return box.querySelector('[data-hide="' + place.dataset.hide + '"]')?.focus({preventScroll:true});
    }
    var b = e.target.closest("button[data-zw]");
    // Adoption and each new answer can replace the button that opened the village.
    if (b && ["village","fetch","review","tryout"].includes(b.dataset.zw)) $("village").addEventListener("close", function () {
      if ((document.activeElement === document.body || this.contains(document.activeElement)) &&
          !document.querySelector('dialog[open],.modal:not([hidden])'))
        (box.querySelector(".zw-go") || $("villageOpen")).focus({ preventScroll: true });
    }, { once: true });
    if (b && (b.dataset.zw === "pizzastreet" || STUDY.includes(b.dataset.zw))) $(b.dataset.zw)?.addEventListener("close", function () {   // each bridge redraws this card
      render(); box.querySelector(".zw-go")?.focus({ preventScroll: true });
    }, { once: true });
    if (b) follow(b.dataset.zw, b.dataset.next, b);
  });
  $("pupStory")?.addEventListener("click", function (e) {
    var edit = e.target.closest("button.daily-pace");
    if (edit) return choosePace(edit);
    var b = e.target.closest("button[data-daily]");
    if (b) follow(b.dataset.daily, b.dataset.next, b);
  });
  document.addEventListener("storydraw", render);
  document.addEventListener("promisechange", render);

  var midnight;
  function scheduleNewDay() {
    clearTimeout(midnight);
    if (document.hidden) return;
    var d = new Date(), next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    midnight = setTimeout(function () { render(); scheduleNewDay(); }, next - d + 100);
  }
  function start() {
    scheduleNewDay();
    render();
    var ages = $("ages"); if (ages) ages.addEventListener("click", function (e) {
      var firstAge = e.isTrusted && document.documentElement.dataset?.zwstep === "1";
      render();  // The picker already attempted to save the age. Arrow keys restore the radio after click().
      if (firstAge && document.documentElement.dataset?.zwstep === "3" && !document.querySelector("dialog[open]"))
        box.querySelector('[data-zw="bridge"]')?.focus({ preventScroll: true });
    });
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#vBalls,#myPup,.mp-go")) later(); });
    document.addEventListener("close", later, true);                                  // village dialog closed: pup adopted / answers given
    window.addEventListener("storage", later);
    window.addEventListener("focus", later);
    window.addEventListener("progressreset", function () { try { localStorage.removeItem(KEY); } catch (e) {} justDone = false; asked = true; later(); });
    document.addEventListener("visibilitychange", function () { scheduleNewDay(); if (document.hidden) hush(); else later(); });
    new MutationObserver(later).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });   // korean.js loads after this file
  }
  /* 12-23 the judges missed "say it again" inside the activities: the same speaker, with one recorded line per activity that
     tells the first move. It stops when the child presses anything else or leaves. */
  function speakers() {
    ["yard", "toppingmachine", "pizzeria", "ovenclock", "orderbook", "pizzastreet", "bridge"].forEach(function (id) {
      var room = $(id), dots = room && room.querySelector(".br-top .br-dots"); if (!dots) return;
      dots.insertAdjacentHTML("beforebegin", sayButton("do-" + id));
      var b = dots.previousElementSibling, name = function () { b.setAttribute("aria-label", ko() ? "듣기" : "Listen"); };
      new MutationObserver(name).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
      b.addEventListener("click", function (e) { e.stopPropagation(); listen(b); });   // the activity's own click code must not take it for its big button
      ["click", "keydown", "input", "pointerdown"].forEach(function (n) { room.addEventListener(n, function (e) { if (!b.contains(e.target)) hush(); }); });
      room.addEventListener("close", hush);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  if (document.readyState === "complete") speakers(); else window.addEventListener("load", speakers);
})();
