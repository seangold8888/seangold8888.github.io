/* 궁금해요 카드 진행 기록 — 이 기기 localStorage 에만 저장.
 *
 * 저장 형식(카드 대결 cards/js/app.js 가 같은 형식을 읽는다. 바꾸면 거기도 같이 바꾼다):
 *   localStorage["wonder_progress_v1"] = {"version":1,"cards":{"zeus":{"read":1,"quiz":1,"tries":2}}}
 *   read: 카드를 펼쳐 읽음, quiz: OX 퀴즈를 맞힘(한 번 맞히면 계속 맞힌 것으로 남는다).
 *   "다 했어요(done)" = read 와 quiz 가 모두 1.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.WonderProgress = api;
})(typeof self !== "undefined" ? self : this, function (root) {
  "use strict";

  var KEY = "wonder_progress_v1";
  var ID = /^[a-z0-9]{1,32}$/;

  function defaultStore() {
    try { return root && root.localStorage ? root.localStorage : null; } catch (_) { return null; }
  }

  function load(store) {
    store = store || defaultStore();
    try {
      var saved = store ? JSON.parse(store.getItem(KEY) || "null") : null;
      if (saved && saved.version === 1 && saved.cards && typeof saved.cards === "object" && !Array.isArray(saved.cards)) {
        var cards = {};
        Object.keys(saved.cards).forEach(function (id) {
          var entry = saved.cards[id];
          if (!ID.test(id) || !entry || typeof entry !== "object") return;
          cards[id] = { read: entry.read ? 1 : 0, quiz: entry.quiz ? 1 : 0, tries: Math.max(0, Math.min(999, Number(entry.tries) | 0)) };
        });
        return { version: 1, cards: cards };
      }
    } catch (_) {}
    return { version: 1, cards: {} };
  }

  function save(state, store) {
    store = store || defaultStore();
    try { if (store) { store.setItem(KEY, JSON.stringify(state)); return true; } } catch (_) {}
    return false;
  }

  function entryFor(state, id) {
    if (!state.cards[id]) state.cards[id] = { read: 0, quiz: 0, tries: 0 };
    return state.cards[id];
  }

  function markRead(id, store) {
    if (!ID.test(id)) return false;
    var state = load(store);
    var entry = entryFor(state, id);
    if (entry.read) return true;
    entry.read = 1;
    return save(state, store);
  }

  // 맞혔으면 true 를 돌려준다. 틀려도 기록은 지우지 않고 시도 횟수만 센다.
  function markQuiz(id, correct, store) {
    if (!ID.test(id)) return false;
    var state = load(store);
    var entry = entryFor(state, id);
    entry.read = 1;
    entry.tries = Math.min(999, entry.tries + 1);
    if (correct) entry.quiz = 1;
    save(state, store);
    return Boolean(entry.quiz);
  }

  function get(id, store) {
    var entry = load(store).cards[id];
    return entry ? { read: !!entry.read, quiz: !!entry.quiz, tries: entry.tries } : { read: false, quiz: false, tries: 0 };
  }

  function isRead(id, store) { return get(id, store).read; }
  function isDone(id, store) { var e = get(id, store); return e.read && e.quiz; }
  function doneIds(store) {
    var cards = load(store).cards;
    return Object.keys(cards).filter(function (id) { return cards[id].read && cards[id].quiz; }).sort();
  }

  return { KEY: KEY, load: load, markRead: markRead, markQuiz: markQuiz, get: get, isRead: isRead, isDone: isDone, doneIds: doneIds };
});
