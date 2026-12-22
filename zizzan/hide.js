/* 12-23 "Where shall I hide next?" (Neon wide -> Astra and Fable agreed): when the day's questions are done, the child
   picks where the pup hides, and finds it there on the next visit, whenever that is. A grown-up can send one short note
   with the pup from the parent page. No score, no bones, no timer, nothing lost by staying away.
   Own key zizzan:hide:v1 = { day, place, note }. welcome.js draws it; this file holds the rules and the words. */
(function () {
  "use strict";
  var KEY = "zizzan:hide:v1";
  var PLACES = {
    tent: ["Behind the tent", "텐트 뒤", "I'll hide behind the tent. Come find me!", "텐트 뒤에 숨을게. 다음에 찾아 줘!"],
    blanket: ["Under the blanket", "이불 속", "I'll hide under the blanket. Come find me!", "이불 속에 숨을게. 다음에 찾아 줘!"],
    basket: ["In the basket", "바구니 속", "I'll hide in the basket. Come find me!", "바구니에 숨을게. 다음에 찾아 줘!"],
    leaves: ["In the leaves", "낙엽 속", "I'll hide in the leaves. Come find me!", "낙엽 속에 숨을게. 다음에 찾아 줘!"]
  };
  var PAIRS = [["tent", "blanket"], ["basket", "leaves"], ["tent", "leaves"], ["basket", "blanket"], ["tent", "basket"], ["blanket", "leaves"]];
  var NOTES = [
    ["I saw how hard you worked. Well done!", "열심히 하는 거 다 봤어. 멋지다!"],
    ["I'm proud that you try again.", "틀려도 다시 해 보는 네가 자랑스러워."],
    ["Thank you for today. Love you!", "오늘도 고마워. 사랑해!"]
  ];
  function day() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function load() {
    var s, out = {};
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!s || typeof s !== "object") return out;
    if (Object.prototype.hasOwnProperty.call(PLACES, s.place) && typeof s.day === "string") { out.place = s.place; out.day = s.day; }
    if (Number.isInteger(s.note) && NOTES[s.note]) out.note = s.note;
    return out;
  }
  function save(s) {
    var v = JSON.stringify(s);
    try { localStorage.setItem(KEY, v); return localStorage.getItem(KEY) === v; } catch (e) { return false; }
  }
  window.ZHide = {
    places: PLACES, notes: NOTES,
    pair: function (chapter) { return PAIRS[chapter % PAIRS.length]; },
    now: function () { var s = load(); s.waiting = !!s.place && s.day !== day(); return s; },   // any other date, so a clock set back cannot trap the pup
    hide: function (place) { var s = load(); s.place = place; s.day = day(); return save(s); },
    found: function () { var s = load(); delete s.place; delete s.day; return save(s); },
    send: function (n) { var s = load(); if (s.note !== undefined) return false; s.note = n; return save(s); },
    read: function () { var s = load(); delete s.note; return save(s); }
  };
})();
/* The parent page's own row: one of three notes, one at a time, and only once there is practice to praise. */
(function () {
  "use strict";
  window.ZHide.parent = function (el, practised) {
    if (!el) return;
    var ko = document.documentElement.lang === "ko", t = function (en, kr) { return ko ? kr : en; }, H = window.ZHide;
    function draw(failed) {
      var sent = H.now().note, off = sent !== undefined || !practised;
      el.innerHTML = '<h3 id="hideNoteTitle">' + t("Send a note with the pup", "강아지 편에 쪽지 보내기") + '</h3><div role="group" aria-labelledby="hideNoteTitle">' +
        H.notes.map(function (n, i) {
          return '<button type="button" data-note="' + i + '"' + (i === sent ? ' aria-pressed="true"' : "") + (off ? " disabled" : "") + ">" + t(n[0], n[1]) + "</button>";
        }).join("") + '</div><p class="rnote" role="status">' + (failed ? t("Couldn't save. Check storage.", "저장하지 못했어요. 저장 공간을 확인해 주세요.") :
          sent !== undefined ? t("Sent. The pup will bring it to your child.", "보냈어요. 강아지가 아이에게 가져다줘요.") :
          practised ? t("Your child gets it after today's questions, or when they find the hiding pup.", "오늘 문제를 다 풀거나, 숨은 강아지를 찾으면 아이가 받아요.") :
          t("You can send one once there is practice this week.", "이번 주 연습 기록이 생기면 보낼 수 있어요.")) + "</p>";
    }
    el.hidden = false; draw();
    el.onclick = function (e) {
      var b = e.target.closest("button[data-note]"); if (!b || b.disabled) return;
      draw(!H.send(+b.dataset.note)); el.tabIndex = -1; el.focus({ preventScroll: true });
    };
  };
})();
