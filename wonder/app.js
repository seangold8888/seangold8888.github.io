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
  var params = new URLSearchParams(location.search);
  var fromCards = params.get("from") === "cards";

  function t(key) { return TEXT[lang][key]; }
  function setCards(setId) { return Data.cards.filter(function (c) { return c.set === setId; }); }
  function setById(id) { return Data.sets.filter(function (s) { return s.id === id; })[0] || null; }
  function doneCount(list) { return list.filter(function (c) { return Progress.isDone(c.id); }).length; }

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

  function openCard(id) {
    var card = Data.byId(id);
    if (!card) return;
    stopAudio();
    view.card = card;
    view.set = setById(card.set);
    Progress.markRead(card.id);
    renderCard(true);
    show("card");
  }

  function renderCard(fresh) {
    var card = view.card, list = setCards(card.set), index = list.indexOf(card);
    $("cardBack").textContent = TEXT[lang].backToSet(view.set.title[lang]);
    $("cardCount").textContent = TEXT[lang].count(index + 1, list.length);
    artInto($("picImg"), $("picEmoji"), card);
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
      $("quizResult").textContent = "";
      $("quizResult").className = "quiz-result";
      $("quizWhy").hidden = true;
      $("answerO").className = "o"; $("answerX").className = "x";
    } else if (!$("quizWhy").hidden) {
      $("quizWhy").textContent = card.quiz.why[lang];
      if ($("quizResult").classList.contains("is-right")) $("quizResult").textContent = TEXT[lang].right[rightIndex % TEXT[lang].right.length];
      else if ($("quizResult").classList.contains("is-miss")) $("quizResult").textContent = t("miss");
    }
    renderGameNote();
    $("prevCard").textContent = t("prev");
    $("nextCard").textContent = t("next");
    $("prevCard").disabled = index <= 0;
    $("nextCard").disabled = index >= list.length - 1;
  }

  function renderGameNote() {
    var card = view.card, note = $("gameNote");
    note.hidden = !(card.cards && card.cards.length);
    if (note.hidden) return;
    var names = gameNames(card, lang);
    var open = Progress.isDone(card.id);
    note.classList.toggle("is-open", open);
    note.textContent = open ? TEXT[lang].gateOpen(names) : TEXT[lang].gateBefore(names);
  }

  function toggleMore() {
    var more = $("cardMore");
    more.hidden = !more.hidden;
    $("moreToggle").textContent = more.hidden ? t("more") : t("less");
    $("moreToggle").setAttribute("aria-expanded", String(!more.hidden));
  }

  function toggleListen() {
    if (audio) { stopAudio(); return; }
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

  // 짧은 "딩동" 소리(Web Audio). 쓰고 나면 닫아서 오디오 장치를 돌려준다.
  function chime() {
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    try {
      var ctx = new AC();
      [[880, 0], [1318.5, 0.13]].forEach(function (note) {
        var osc = ctx.createOscillator(), gain = ctx.createGain(), at = ctx.currentTime + note[1];
        osc.type = "sine"; osc.frequency.value = note[0];
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(at); osc.stop(at + 0.5);
      });
      setTimeout(function () { try { ctx.close(); } catch (_) {} }, 900);
    } catch (_) {}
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

  function answer(saidTrue, button) {
    var card = view.card;
    var right = answerIsRight(card, saidTrue);
    Progress.markQuiz(card.id, right);
    var result = $("quizResult");
    $("answerO").className = "o"; $("answerX").className = "x";
    button.classList.add(right ? "picked-right" : "picked-miss");
    result.className = "quiz-result " + (right ? "is-right" : "is-miss");
    if (right) {
      rightIndex += 1;
      result.textContent = TEXT[lang].right[rightIndex % TEXT[lang].right.length];
      chime();
      burst();
    } else {
      result.textContent = t("miss");
    }
    $("quizWhy").textContent = card.quiz.why[lang];
    $("quizWhy").hidden = false;
    $("doneBadge").hidden = !Progress.isDone(card.id);
    renderGameNote();
  }

  function step(delta) {
    var list = setCards(view.card.set), index = list.indexOf(view.card) + delta;
    if (index >= 0 && index < list.length) openCard(list[index].id);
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
  $("setBack").addEventListener("click", function () { stopAudio(); renderHome(); show("home"); });
  $("cardBack").addEventListener("click", function () { stopAudio(); renderSet(); show("set"); });
  $("moreToggle").addEventListener("click", toggleMore);
  $("listen").addEventListener("click", toggleListen);
  $("answerO").addEventListener("click", function () { answer(true, $("answerO")); });
  $("answerX").addEventListener("click", function () { answer(false, $("answerX")); });
  $("prevCard").addEventListener("click", function () { step(-1); });
  $("nextCard").addEventListener("click", function () { step(1); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) stopAudio(); });
  window.addEventListener("pagehide", stopAudio);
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
