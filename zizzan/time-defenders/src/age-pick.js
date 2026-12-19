/* ZIZZAN Time Defenders: __k("How old are you?") picker (classic script, loaded after game-quiz.js and before src/main.js).
   Math questions follow the chosen age (GameQuiz age bands; one quiz record per age, id "age<n>").
   Stores only the chosen age number on this device (localStorage "td_age_v1"). */
(function () {
  "use strict";
  var ED = window.TD_EDITION || {}, A = ED.ages || { min: 5, max: 13, def: 8 };
  var KEY = "td_age_v1";
  function read() {
    var v = NaN;
    try { v = parseInt(localStorage.getItem(KEY), 10); } catch (_) {}
    return v >= A.min && v <= A.max ? v : A.def;
  }
  function apply(age) {
    /* 12-04 2nd review "too much text for a 5-year-old": html.young hides fact cards and the wordy end-screen parts (zizzan.css) */
    document.documentElement.classList.toggle("young", age <= 6);
    var Q = window.GameQuiz; if (!Q || !Q.configure) return;
    var id = "age" + age;
    var START = { 8: 11, 9: 12, 10: 13 };   // 12-06 9th review "8살 TD 문제가 1학년 수준(seventy=70, 더 작은 수)" → Pups Ace처럼 8살은 11단계(받아올림 두 자리)부터
    Q.configure({ profiles: [{ id: id, name: __k("Player"), age: age, start: ((window.ZPlacement && window.ZPlacement.band && window.ZPlacement.band(age)) || {}).start || START[age] }], voice: false, playPass: false });
    Q.setKid(id);
  }
  var age = read();
  apply(age);

  function ui() {
    var chips = document.querySelector("#start .mchips"), start = document.getElementById("start");
    if (!chips || !start || document.getElementById("ageChip")) return;
    var chip = document.createElement("button");
    chip.type = "button"; chip.className = "mchip"; chip.id = "ageChip";
    chip.setAttribute("aria-expanded", "false"); chip.setAttribute("aria-controls", "ageDrawer");
    var drawer = document.createElement("div");
    drawer.className = "drawer"; drawer.id = "ageDrawer"; drawer.hidden = true;
    var title = document.createElement("p"); title.className = "agetitle"; title.textContent = __k("How old are you? Math questions match your age.");
    var row = document.createElement("div"); row.className = "ages"; row.setAttribute("role", "group"); row.setAttribute("aria-label", __k("Your age"));
    for (var n = A.min; n <= A.max; n++) (function (n) {
      var b = document.createElement("button"); b.type = "button"; b.className = "agebtn"; b.textContent = n === A.max ? n + "+" : String(n);
      b.setAttribute("aria-label", __k("Age ") + n);
      b.addEventListener("click", function () {
        age = n; try { localStorage.setItem(KEY, String(n)); } catch (_) {}
        apply(n); paint(); drawer.hidden = true; chip.setAttribute("aria-expanded", "false");
      });
      row.appendChild(b);
    })(n);
    drawer.appendChild(title); drawer.appendChild(row);
    function paint() {
      chip.innerHTML = __k("<span>Age ") + age + (age === A.max ? "+" : "") + '</span><span class="cv">▼</span>';
      chip.setAttribute("aria-label", __k("Age ") + age + __k(" · Tap to change"));
      [].forEach.call(row.children, function (b, i) { b.setAttribute("aria-pressed", String(A.min + i === age)); });
    }
    paint();
    chip.addEventListener("click", function () {
      var open = drawer.hidden;
      ["mapDrawer", "goalDrawer"].forEach(function (id) { var d = document.getElementById(id); if (d) d.hidden = true; });
      ["mapChip", "goalChip"].forEach(function (id) { var c = document.getElementById(id); if (c) c.setAttribute("aria-expanded", "false"); });
      drawer.hidden = !open; chip.setAttribute("aria-expanded", String(open));
    });
    ["mapChip", "goalChip"].forEach(function (id) {
      var c = document.getElementById(id);
      if (c) c.addEventListener("click", function () { drawer.hidden = true; chip.setAttribute("aria-expanded", "false"); });
    });
    chips.insertBefore(chip, chips.firstChild);
    var after = document.getElementById("goalDrawer") || chips;
    after.parentNode.insertBefore(drawer, after.nextSibling);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ui); else ui();
  /* 12-05 2nd review "5살 결과 제목이 길다": html.young 이면 끝 화면 제목을 한 줄 짧은 말로 바꾼다 */
  function shortTitle() {
    var el = document.getElementById("overTitle"); if (!el) return;
    new MutationObserver(function () {
      var v = el.textContent, want;
      /* 12-05 3rd review: 8+ title was two lines - drop the __k("All 8 waves done") tail */
      if (!document.documentElement.classList.contains("young")) want = /^You saved.*!\s*All \d+ waves/.test(v) ? v.replace(/\s*All \d+ waves.*$/, "") : null;
      else want = /^You saved/.test(v) ? __k("You did it!") : /^The goblins/.test(v) ? __k("Good try! Again?") : null;
      if (want && v !== want) el.textContent = want;
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", shortTitle); else shortTitle();
  window.TDAge = { get: function () { return age; } };
})();
