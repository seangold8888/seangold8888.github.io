/* 궁금해요 · Wonder Cards 화면.
 * 주제 목록 → 카드 목록 → 카드 한 장(그림·쉬운 글·더 알아보기·듣기·OX 퀴즈).
 * 소리는 미리 만든 mp3 만 튼다(브라우저 내장 음성 합성 금지: 다른 게임에서 아이패드 마이크를 망가뜨림).
 * 오답이라는 말은 쓰지 않는다. 놓치면 "아쉬워요! 다시 볼까요?" 와 까닭을 보여 준다.
 */
(function (root) {
  "use strict";

  var LANG_KEY = "wonder_lang";
  var TEXT = {
    ko: {
      homeTitle: "무엇이 궁금해요?",
      homeSub: "주제를 골라 카드를 읽어요. OX 퀴즈를 맞히면 별을 받아요!",
      stars: function (n, total) { return "⭐ 모은 별 " + n + " / " + total; },
      allSets: "← 모든 주제",
      backToSet: function (name) { return "← " + name; },
      more: "더 알아보기 ▼",
      less: "접기 ▲",
      listen: "🔊 듣기",
      stop: "⏸ 멈춤",
      listenFail: "소리를 불러오지 못했어요. 인터넷을 확인해 주세요.",
      quizLabel: "OX 퀴즈 — 맞을까요?",
      yes: "⭕ 맞아요",
      no: "❌ 아니에요",
      right: ["딩동댕! 맞아요! 🌟", "와, 정답이에요! 별을 받았어요! 🌟", "최고예요! 🌟"],
      miss: "아쉬워요! 다시 볼까요?",
      prev: "◀ 이전",
      next: "다음 ▶",
      done: "다 읽고 맞혔어요",
      toCards: "⚔️ 카드 대결로 돌아가기",
      gateBefore: function (names) { return "⚔️ 이 카드를 읽고 퀴즈를 맞히면 카드 대결에서 " + names + "의 필살기 관문이 열려요."; },
      gateOpen: function (names) { return "⚔️ 카드 대결에서 " + names + "의 필살기 관문이 열렸어요!"; },
      gateGo: "카드 대결로 가기 ▶",
      topicDone: function (name, n) { return name + " 카드 " + n + "장을 모두 모았어요!"; },
      otherTopics: "다른 주제 보기 ▶",
      count: function (i, n) { return i + " / " + n; }
    },
    en: {
      homeTitle: "What do you wonder about?",
      homeSub: "Pick a topic and read the cards. Get the O/X quiz right to win a star!",
      stars: function (n, total) { return "⭐ Stars " + n + " / " + total; },
      allSets: "← All topics",
      backToSet: function (name) { return "← " + name; },
      more: "More ▼",
      less: "Less ▲",
      listen: "🔊 Listen",
      stop: "⏸ Stop",
      listenFail: "The sound could not load. Please check the internet.",
      quizLabel: "O/X Quiz — Is it true?",
      yes: "⭕ True",
      no: "❌ Not true",
      right: ["Yes! You got it! 🌟", "Great job! You won a star! 🌟", "Super! 🌟"],
      miss: "So close! Let's look again.",
      prev: "◀ Back",
      next: "Next ▶",
      done: "Read and solved",
      toCards: "⚔️ Back to the Card Battle",
      gateBefore: function (names) { return "⚔️ Read this card and solve the quiz to open the super move gate for " + names + " in the Card Battle."; },
      gateOpen: function (names) { return "⚔️ The super move gate for " + names + " is open in the Card Battle!"; },
      gateGo: "Go to the Card Battle ▶",
      topicDone: function (name, n) { return "You collected all " + n + " " + name + " cards!"; },
      otherTopics: "More topics ▶",
      count: function (i, n) { return i + " / " + n; }
    }
  };

  // 카드 대결 카드 이름(필살기 관문 안내용).
  var GAME_NAMES = {
    zeus: ["제우스", "Zeus"], poseidon: ["포세이돈", "Poseidon"], hermes: ["헤르메스", "Hermes"],
    apollo: ["아폴론", "Apollo"], hades: ["하데스", "Hades"], athena: ["아테나", "Athena"],
    artemis: ["아르테미스", "Artemis"], prometheus: ["프로메테우스", "Prometheus"], orpheus: ["오르페우스", "Orpheus"],
    heracles: ["헤라클레스", "Heracles"], hydra: ["히드라", "Hydra"], cerberus: ["케르베로스", "Cerberus"],
    perseus: ["페르세우스", "Perseus"], medusa: ["메두사", "Medusa"], odysseus: ["오디세우스", "Odysseus"],
    polyphemus: ["폴리페모스", "Polyphemus"], theseus: ["테세우스", "Theseus"], minotaur: ["미노타우로스", "Minotaur"],
    achilles: ["아킬레우스", "Achilles"], atalanta: ["아탈란테", "Atalanta"], midas: ["미다스", "Midas"],
    sphinx: ["스핑크스", "Sphinx"]
  };

  function gameNames(card, lang) {
    var i = lang === "en" ? 1 : 0;
    var names = (card.cards || []).map(function (id) { return (GAME_NAMES[id] || [id, id])[i]; });
    if (lang === "en") return names.join(", ");
    return names.map(function (name) { return "「" + name + "」"; }).join(", ");
  }

  function answerIsRight(card, saidTrue) { return Boolean(card.quiz.answer) === Boolean(saidTrue); }

  var helpers = { TEXT: TEXT, GAME_NAMES: GAME_NAMES, gameNames: gameNames, answerIsRight: answerIsRight, LANG_KEY: LANG_KEY };
  if (typeof module === "object" && module.exports) module.exports = helpers;
  if (typeof document === "undefined") return;

  var Data = root.WonderData;
  var Progress = root.WonderProgress;
  var $ = function (id) { return document.getElementById(id); };
  var lang = "ko";
  try { lang = localStorage.getItem(LANG_KEY) === "en" ? "en" : "ko"; } catch (_) {}
  var view = { screen: "home", set: null, card: null };
  var audio = null;
  var rightIndex = 0;
  var won = { star: false, gate: false, topic: false };   // 이번에 펼친 카드에서 방금 받은 것
  var lockedUntil = 0, turning = false;
  var tapped = null;   // 방금 답을 누른 자리 { x, y, until }
  var calm = root.matchMedia ? root.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var params = new URLSearchParams(location.search);
  var fromCards = params.get("from") === "cards";

  function t(key) { return TEXT[lang][key]; }
  function setCards(setId) { return Data.cards.filter(function (c) { return c.set === setId; }); }
  function setById(id) { return Data.sets.filter(function (s) { return s.id === id; })[0] || null; }
  function doneCount(list) { return list.filter(function (c) { return Progress.isDone(c.id); }).length; }

  // 화면이 움직이는 동안의 두 번째 탭은 버린다(밑에서 올라온 다른 단추가 눌리지 않게).
  function lock(ms) { lockedUntil = performance.now() + ms; }

  function stopAudio() {
    if (audio) { try { audio.pause(); } catch (_) {} audio = null; }
    var btn = $("listen");
    if (btn) { btn.textContent = t("listen"); btn.classList.remove("playing"); }
  }

  function updateUrl() {
    var q = new URLSearchParams();
    if (view.screen === "card" && view.card) q.set("card", view.card.id);
    else if (view.screen === "set" && view.set) q.set("set", view.set.id);
    if (fromCards) q.set("from", "cards");
    var s = q.toString();
    try { history.replaceState(null, "", s ? "?" + s : location.pathname); } catch (_) {}
  }

  function show(screen) {
    view.screen = screen;
    document.body.dataset.screen = screen;
    $("home").hidden = screen !== "home";
    $("set").hidden = screen !== "set";
    $("card").hidden = screen !== "card";
    updateUrl();
    scrollTo(0, 0);
  }

  function artInto(img, emojiEl, card) {
    var box = img.parentElement;
    box.classList.remove("has-art");
    emojiEl.textContent = card.emoji;
    img.onload = function () { box.classList.add("has-art"); };
    img.onerror = function () { box.classList.remove("has-art"); img.removeAttribute("src"); };
    img.alt = card.title[lang];
    img.src = Data.artPath(card.id);
  }

  // 옆 카드 그림을 미리 받아 둔다. 넘길 때는 이미 풀린 그림을 통째로 끼워 이모지가 비치지 않게 한다.
  var near = {};
  function nearArt(card) {
    var img = new Image(), entry = { img: img, ok: false };
    img.id = "picImg";
    img.src = Data.artPath(card.id);
    entry.wait = (img.decode ? img.decode() : new Promise(function (ok, no) { img.onload = ok; img.onerror = no; }))
      .then(function () { entry.ok = true; }, function () {});
    return entry;
  }
  function loadNear() {
    var list = setCards(view.card.set), i = list.indexOf(view.card), old = near;
    near = {};
    [list[i + 1], list[i - 1]].forEach(function (c) { if (c) near[c.id] = old[c.id] && old[c.id].ok ? old[c.id] : nearArt(c); });
  }

  function renderLangButtons() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    });
  }

  function renderHome() {
    $("homeTitle").textContent = t("homeTitle");
    $("homeSub").textContent = t("homeSub");
    $("starsTotal").textContent = TEXT[lang].stars(doneCount(Data.cards), Data.cards.length);
    var box = $("sets");
    box.replaceChildren();
    Data.sets.forEach(function (set) {
      var list = setCards(set.id);
      var b = document.createElement("button");
      b.type = "button";
      b.className = "set-tile set-" + set.id;
      b.dataset.set = set.id;
      var e = document.createElement("span"); e.className = "set-emoji"; e.textContent = set.emoji; e.setAttribute("aria-hidden", "true");
      var n = document.createElement("strong"); n.textContent = set.title[lang];
      var p = document.createElement("small"); p.textContent = "⭐ " + doneCount(list) + " / " + list.length;
      b.append(e, n, p);
      if (doneCount(list) === list.length) {
        b.classList.add("done");
        var star = document.createElement("span"); star.className = "set-star"; star.textContent = "⭐"; star.setAttribute("aria-hidden", "true");
        b.appendChild(star);
      }
      b.addEventListener("click", function () { openSet(set.id); });
      box.appendChild(b);
    });
  }

  function openSet(setId) {
    stopAudio();
    view.set = setById(setId) || Data.sets[0];
    renderSet();
    show("set");
  }

  function renderSet() {
    var set = view.set, list = setCards(set.id);
    $("setBack").textContent = t("allSets");
    $("setTitle").textContent = set.emoji + " " + set.title[lang];
    $("setStars").textContent = "⭐ " + doneCount(list) + " / " + list.length;
    var box = $("tiles");
    box.replaceChildren();
    list.forEach(function (card) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "tile";
      b.dataset.card = card.id;
      var pic = document.createElement("span"); pic.className = "tile-pic";
      var img = document.createElement("img"); img.alt = ""; img.loading = "lazy"; img.decoding = "async";
      var em = document.createElement("span"); em.className = "pic-emoji"; em.setAttribute("aria-hidden", "true");
      pic.append(img, em);
      artInto(img, em, card);
      img.alt = "";
      var name = document.createElement("strong"); name.textContent = card.title[lang];
      b.append(pic, name);
      if (Progress.isDone(card.id)) {
        b.classList.add("done");
        var star = document.createElement("span"); star.className = "tile-star"; star.textContent = "⭐"; star.setAttribute("aria-label", t("done"));
        b.appendChild(star);
      }
      b.addEventListener("click", function () { openCard(card.id); });
      box.appendChild(b);
    });
  }

  function openCard(id, art) {
    var card = Data.byId(id);
    if (!card) return;
    stopAudio();
    clearTimeout(later);
    document.querySelector(".sheet").classList.remove("turn-next", "turn-prev");
    view.card = card;
    view.set = setById(card.set);
    Progress.markRead(card.id);
    renderCard(true, art);
    show("card");
    loadNear();
  }

  function renderCard(fresh, art) {
    var card = view.card, list = setCards(card.set), index = list.indexOf(card);
    $("cardBack").textContent = TEXT[lang].backToSet(view.set.title[lang]);
    $("cardCount").textContent = TEXT[lang].count(index + 1, list.length);
    if (art) {
      art.alt = card.title[lang];
      $("picEmoji").textContent = card.emoji;
      $("picImg").replaceWith(art);
      $("pic").classList.add("has-art");
    } else artInto($("picImg"), $("picEmoji"), card);
    $("doneBadge").hidden = !Progress.isDone(card.id);
    $("cardTitle").textContent = card.title[lang];
    $("cardEasy").textContent = card.body[lang].easy;
    $("cardMore").textContent = card.body[lang].more;
    if (fresh) { $("cardMore").hidden = true; }
    $("moreToggle").textContent = $("cardMore").hidden ? t("more") : t("less");
    $("moreToggle").setAttribute("aria-expanded", String(!$("cardMore").hidden));
    $("listen").textContent = audio ? t("stop") : t("listen");
    $("listenNote").textContent = "";
    $("quizLabel").textContent = t("quizLabel");
    $("quizQ").textContent = card.quiz[lang];
    $("answerO").textContent = t("yes");
    $("answerX").textContent = t("no");
    if (fresh) {
      won = { star: false, gate: false, topic: false };
      $("quizResult").textContent = "";
      $("quizResult").className = "quiz-result";
      $("quizWhy").hidden = true;
      $("answerO").className = "o"; $("answerX").className = "x";
    } else if (!$("quizWhy").hidden) {
      $("quizWhy").textContent = card.quiz.why[lang];
      if ($("quizResult").classList.contains("is-right")) renderRight(false);
      else if ($("quizResult").classList.contains("is-miss")) $("quizResult").textContent = t("miss");
    }
    renderGameNote();
    renderTopicDone(list);
    var last = index >= list.length - 1;
    $("prevCard").textContent = t("prev");
    $("nextCard").textContent = last ? t("otherTopics") : t("next");
    $("nextCard").classList.toggle("to-topics", last);
    $("prevCard").disabled = index <= 0;
  }

  // 맞힌 글. 이번에 별을 받았으면 글 끝의 작은 별 대신 큰 별을 앞에 세운다.
  function renderRight(pop) {
    var text = TEXT[lang].right[rightIndex % TEXT[lang].right.length], result = $("quizResult");
    if (!won.star) { result.textContent = text; return; }
    var star = document.createElement("span");
    star.className = "won-star" + (pop ? " pop" : "");
    star.textContent = "⭐";
    star.setAttribute("aria-hidden", "true");
    result.replaceChildren(star, " " + text.replace(/ 🌟$/, ""));
  }

  // 주제를 다 모은 순간의 판. 자리는 답을 누른 때 바로 잡아 두고(단추가 나중에 밀리지 않게) 0.6초 뒤 떠오른다(style.css).
  function renderTopicDone(list) {
    var box = $("topicDone"), minis = $("topicDoneMinis");
    box.hidden = !won.topic;
    if (!won.topic) { minis.replaceChildren(); return; }
    $("topicDoneText").textContent = TEXT[lang].topicDone(view.set.title[lang], list.length);
    if (minis.childElementCount) return;
    list.forEach(function (card, i) {
      var pic = document.createElement("span"), img = document.createElement("img"), em = document.createElement("span");
      pic.className = "mini"; pic.style.setProperty("--i", i);
      em.className = "pic-emoji";
      pic.append(img, em);
      artInto(img, em, card);
      img.alt = "";
      minis.appendChild(pic);
    });
  }

  function renderGameNote() {
    var card = view.card, note = $("gameNote");
    note.hidden = !(card.cards && card.cards.length);
    if (note.hidden) return;
    var names = gameNames(card, lang);
    var open = Progress.isDone(card.id);
    note.classList.toggle("is-open", open);
    note.classList.toggle("just-open", won.gate);
    note.textContent = open ? TEXT[lang].gateOpen(names) : TEXT[lang].gateBefore(names);
    if (!open) return;
    var go = document.createElement("a");
    go.className = "gate-go";
    go.href = "../cards/";
    go.textContent = t("gateGo");
    note.append(" ", go);
  }

  function toggleMore() {
    var more = $("cardMore");
    more.hidden = !more.hidden;
    $("moreToggle").textContent = more.hidden ? t("more") : t("less");
    $("moreToggle").setAttribute("aria-expanded", String(!more.hidden));
  }

  function toggleListen() {
    if (audio) { stopAudio(); return; }
    quiet();
    var card = view.card;
    var player = new Audio(Data.audioPath(card.id, lang));
    audio = player;
    var btn = $("listen");
    btn.textContent = t("stop");
    btn.classList.add("playing");
    $("listenNote").textContent = "";
    player.addEventListener("ended", function () { if (audio === player) stopAudio(); });
    player.addEventListener("error", function () {
      if (audio !== player) return;
      stopAudio();
      $("listenNote").textContent = t("listenFail");
    });
    var started = player.play();
    if (started && typeof started.catch === "function") started.catch(function () {
      if (audio !== player) return;
      stopAudio();
      $("listenNote").textContent = t("listenFail");
    });
  }

  // 짧은 효과음(녹음 파일). 소리 장치 하나를 이어 쓰고, 마지막 소리 뒤에 닫아서 돌려준다(아이패드 마이크 보호).
  var snd = null, later = 0;
  var kit = root.GameSfx ? root.GameSfx.create({ ctx: function () { return snd && snd.ctx; }, out: function () { return snd.out; }, names: ["correct", "no", "medal", "unlock", "page"] }) : null;
  function sound(name, vol) {
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC || !kit) return;
    try {
      if (!snd) {
        var ctx = new AC();
        snd = { ctx: ctx, out: ctx.createGain(), end: 0 };
        snd.out.connect(ctx.destination);
      }
      if (snd.ctx.state !== "running") { var woke = snd.ctx.resume(); if (woke && woke.catch) woke.catch(function () {}); }
      kit.play(name, { vol: vol });
      clearTimeout(snd.end);
      snd.end = setTimeout(quiet, 1800);
    } catch (_) {}
  }
  // 효과음을 거둔다. 낭독을 시작할 때도 불러서 두 소리가 겹치지 않게 한다.
  function quiet() {
    clearTimeout(later);
    if (!snd) return;
    var old = snd;
    snd = null;
    clearTimeout(old.end);
    try { old.out.gain.setTargetAtTime(0, old.ctx.currentTime, 0.015); } catch (_) {}
    setTimeout(function () { try { old.ctx.close(); } catch (_) {} }, 1000);
  }

  function burst() {
    var box = $("burst");
    box.replaceChildren();
    ["⭐", "🌟", "✨", "⭐", "🎉", "✨", "🌟", "⭐"].forEach(function (s, i) {
      var span = document.createElement("span");
      var angle = (Math.PI * 2 * i) / 8;
      span.textContent = s;
      span.style.setProperty("--dx", Math.round(Math.cos(angle) * 120) + "px");
      span.style.setProperty("--dy", Math.round(Math.sin(angle) * 90) + "px");
      box.appendChild(span);
    });
    setTimeout(function () { box.replaceChildren(); }, 1100);
  }

  // 결과·까닭·관문 안내·다음 단추까지 보일 만큼만 내린다. 문제 글은 화면에 남긴다.
  function showResult() {
    var want = $("nextCard").getBoundingClientRect().bottom + 14 - root.innerHeight;
    var room = $("quizQ").getBoundingClientRect().top - 12;
    var by = Math.min(want, room);
    if (by > 0) root.scrollTo({ top: root.scrollY + by, behavior: calm.matches ? "auto" : "smooth" });
  }

  function answer(saidTrue, button, e) {
    var card = view.card, list = setCards(card.set);
    var right = answerIsRight(card, saidTrue), had = Progress.isDone(card.id);
    stopAudio();
    Progress.markQuiz(card.id, right);
    var result = $("quizResult");
    $("answerO").className = "o"; $("answerX").className = "x";
    void button.offsetWidth;   // 같은 단추를 또 눌러도 움직임이 다시 돈다
    button.classList.add(right ? "picked-right" : "picked-miss");
    result.className = "quiz-result " + (right ? "is-right" : "is-miss");
    lock(450);
    if (right) {
      // 축하와 소리는 별을 처음 받을 때 한 번만.
      if (!had) {
        rightIndex += 1;
        won.star = true;
        won.gate = Boolean(card.cards && card.cards.length);
        won.topic = doneCount(list) === list.length;
        sound("correct", 0.6);
        burst();
        if (won.topic || won.gate) {
          lock(1000);   // 관문 링크와 판이 다 뜬 뒤부터 누를 수 있다
          if (kit) kit.load();
          later = setTimeout(function () { sound(won.topic ? "medal" : "unlock", 0.55); }, 600);
        }
      } else if (!won.star) rightIndex = 0;   // 0번 글에는 "별을 받았어요"가 없다
      renderRight(!had);
    } else {
      result.textContent = t("miss");
      sound("no", 0.35);
    }
    $("quizWhy").textContent = card.quiz.why[lang];
    $("quizWhy").hidden = false;
    $("doneBadge").hidden = !Progress.isDone(card.id);
    renderGameNote();
    renderTopicDone(list);
    showResult();
    tapped = e.detail ? { x: e.clientX, y: e.clientY, until: performance.now() + 1600 } : null;   // 글자판으로 누르면 자리가 없다
  }

  function goHome() { stopAudio(); renderHome(); show("home"); }

  function step(delta) {
    var list = setCards(view.card.set), next = list[list.indexOf(view.card) + delta];
    if (!next) { if (delta > 0) { lock(700); sound("page", 0.35); goHome(); } return; }
    stopAudio();
    clearTimeout(later);
    sound("page", 0.35);
    turning = true;
    var art = near[next.id] || nearArt(next), wait = 0;
    // 그림이 다 풀렸으면 바로, 늦으면 0.3초까지만 기다렸다가 이모지로 넘긴다.
    function go() {
      if (!turning) return;
      turning = false;
      clearTimeout(wait);
      lock(500);
      openCard(next.id, art.ok ? art.img : null);
      var sheet = document.querySelector(".sheet");
      void sheet.offsetWidth;
      sheet.classList.add(delta > 0 ? "turn-next" : "turn-prev");
    }
    wait = setTimeout(go, 300);
    art.wait.then(go);
  }

  function setLang(next) {
    if (next === lang) return;
    lang = next;
    try { localStorage.setItem(LANG_KEY, lang); } catch (_) {}
    stopAudio();
    renderAll();
  }

  function renderAll() {
    renderLangButtons();
    var to = $("toCards");
    to.hidden = !fromCards;
    to.textContent = t("toCards");
    renderHome();
    if (view.set) renderSet();
    if (view.card) renderCard(false);
  }

  document.querySelectorAll("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.lang); });
  });
  document.querySelector("main").addEventListener("click", function (e) {
    var now = performance.now();
    // 답을 누른 바로 그 자리를 조금 뒤 또 누른 것도 버린다(화면이 내려가 이전/다음 단추가 손가락 밑에 와 있다).
    var again = tapped && now < tapped.until && !e.target.closest(".ox") && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 40;
    if (!turning && now >= lockedUntil && !again) return;
    lockedUntil = Math.max(lockedUntil, now + 300);   // 연달아 두드리는 동안에는 계속 막는다
    e.preventDefault();
    e.stopPropagation();
  }, true);
  $("setBack").addEventListener("click", goHome);
  $("cardBack").addEventListener("click", function () { stopAudio(); renderSet(); show("set"); });
  $("moreToggle").addEventListener("click", toggleMore);
  $("listen").addEventListener("click", toggleListen);
  $("answerO").addEventListener("click", function (e) { answer(true, $("answerO"), e); });
  $("answerX").addEventListener("click", function (e) { answer(false, $("answerX"), e); });
  $("prevCard").addEventListener("click", function () { step(-1); });
  $("nextCard").addEventListener("click", function () { step(1); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) { stopAudio(); quiet(); } });
  window.addEventListener("pagehide", function () { stopAudio(); quiet(); });
  // 허브와 같은 뿌리 서비스 워커(오프라인용). 이미 있으면 그대로 쓴다.
  var nav = window.navigator;
  if ("serviceWorker" in nav && window.location.protocol === "https:") {
    var swScope = new URL("../", window.location.href).href;
    nav.serviceWorker.getRegistration(swScope).then(function (r) { return r || nav.serviceWorker.register(new URL("../sw.js", window.location.href), { scope: swScope }); }).catch(function () {});
  }

  renderAll();
  var wantCard = params.get("card"), wantSet = params.get("set");
  if (wantCard && Data.byId(wantCard)) openCard(wantCard);
  else if (wantSet && setById(wantSet)) openSet(wantSet);
  else show("home");
})(typeof self !== "undefined" ? self : this);
