/* 12-22 Math map: the 27 steps every game and the village share, by school grade, with one worked example per step.
   Read-only. Uses zizzan:level, zizzan:badges and the first tries in zizzan:log. Never moves a level or records an answer. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var read = function (k) { try { return JSON.parse(get(k)); } catch (e) { return null; } };
  var ko = function () { return document.documentElement.lang === "ko"; };
  var t = function (en, kr) { return ko() ? kr : en; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var chip = $("mapOpen"), modal = $("mathMap"), body = $("mapBody"), turns = {}, open = 0;
  if (!chip || !modal || !body) return;

  function level() { var n = Number(get("zizzan:level")); return Number.isInteger(n) && n >= 1 && n <= 27 ? n : 0; }
  function names() { return window.ZSkillNames || []; }
  function grade(lv) {
    var g = window.ZPlacement && window.ZPlacement.gradeOf ? window.ZPlacement.gradeOf(lv) : null;
    return g === null ? "" : g ? t("Grade " + g, g + "학년") : t("Kindergarten", "유치원");
  }
  function progress() {
    var medals = read("zizzan:badges") || {}, rows = read("zizzan:log"), by = {};
    rows = window.ZPlacement && window.ZPlacement.stepRows && Array.isArray(rows) ? window.ZPlacement.stepRows(rows) : [];
    rows.forEach(function (r) { (by[r.l] = by[r.l] || []).push(r.ok); });
    return function (lv) {
      return { medal: !!medals[lv], right: (by[lv] || []).slice(-10).reduce(function (a, b) { return a + b; }, 0) };
    };
  }
  function drawChip() {
    var lv = level();
    chip.hidden = !window.Curriculum || !names().length;
    chip.lastElementChild.textContent = lv ? t("Math map · " + lv + "/27", "수학 지도 · " + lv + "/27") : t("Math map", "수학 지도");
  }

  /* The same example every time a step opens. "Another" moves on to the next one. */
  function example(lv) {
    var C = window.Curriculum, seed = lv * 7919 + (turns[lv] || 0) * 104729;
    var rng = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (var i = 0; i < 60; i++) {
      var p = C.makeProblem(lv, rng), q = ko() ? p.text : window.QuizEN && window.QuizEN.text(p);
      var h = q && window.ZMathHint && window.ZMathHint(Object.assign({}, p, { q: q }));
      if (h && (h.frame || h.tens || h.groups || h.parts || h.base || h.array || h.line || i > 30)) return { p: p, q: q.replace(/□/g, "?"), h: h };
    }
    return null;
  }
  function lesson(lv, box) {
    var x = example(lv);
    if (!x) { box.textContent = t("This example didn’t load.", "보기 문제를 불러오지 못했어요."); return; }
    box.innerHTML = '<p class="mm-q" data-noko>' + esc(window.ZMathHint.display ? window.ZMathHint.display(x.q) : x.q) + '</p><div class="mm-how gq-hint" data-noko></div>' +
      '<p class="mm-a" data-noko role="status"></p><div class="mm-acts"><button type="button" data-mm="answer">' + t("Show the answer", "답 보기") +
      '</button><button type="button" data-mm="next">' + t("Another one", "다른 문제") + "</button></div>";
    window.ZMathHint.show(box.querySelector(".mm-how"), x.h);
    box.querySelector('[data-mm="answer"]').onclick = function () {
      var why = ko() && window.Curriculum.explain ? window.Curriculum.explain(x.p) : "";
      box.querySelector(".mm-a").textContent = t("Answer: " + x.p.answer, "답: " + x.p.answer) + (why ? " · " + why : "");
      this.hidden = true;
      box.querySelector('[data-mm="next"]').focus();
    };
    box.querySelector('[data-mm="next"]').onclick = function () {
      turns[lv] = (turns[lv] || 0) + 1; lesson(lv, box);
      box.querySelector('[data-mm="answer"]').focus();
    };
  }
  function draw() {
    var now = level(), of = progress(), last = null, html = "", medals = 0;
    for (var lv = 1; lv <= 27; lv++) {
      var g = grade(lv), s = of(lv), here = lv === now;
      if (s.medal) medals++;
      if (g !== last) { html += (last === null ? "" : "</ol>") + "<h3>" + esc(g) + '</h3><ol start="' + lv + '">'; last = g; }
      html += '<li class="' + (s.medal ? "medal" : here ? "here" : now && lv < now ? "past" : "ahead") + '"><button type="button" class="mm-step" data-step="' + lv +
        '" aria-expanded="false"' + (here ? ' aria-current="step"' : "") + "><b>" + (s.medal ? "★" : lv) + "</b><span>" + esc(names()[lv - 1]) + "</span><small>" +
        (s.medal ? t("Medal", "메달") : here ? t("You are here", "지금 여기") : s.right ? t(s.right + " right", s.right + "개 정답") : "") +
        '</small></button><div class="mm-lesson" hidden></div></li>';
    }
    body.innerHTML = '<p class="mm-sum">' + (now
      ? t("You are on step " + now + " of 27. Medals: " + medals + ".", "27단계 가운데 " + now + "단계예요. 메달 " + medals + "개를 모았어요.")
      : t("Play a few questions to find your step.", "문제를 몇 개 풀면 내 단계를 찾아요.")) +
      " " + t("Tap a step to see how it works.", "단계를 누르면 푸는 방법이 나와요.") + "</p>" + html + "</ol>";
    $("mapTitle").textContent = t("My math map", "내 수학 지도");
    $("mapClose").setAttribute("aria-label", t("Close", "닫기"));
  }
  // For parents: where the child stands among the 27 steps, by school grade.
  window.ZMathStrip = function (box) {
    var now = level(), of = progress(), groups = [], lv;
    box.hidden = !now || !names().length;
    if (box.hidden) { box.textContent = ""; return; }
    for (lv = 1; lv <= 27; lv++) {
      var g = grade(lv), last = groups[groups.length - 1];
      if (!last || last.g !== g) groups.push(last = { g: g, html: "", n: 0 });
      last.html += '<i class="' + (of(lv).medal ? "medal" : lv === now ? "here" : lv < now ? "past" : "") + '"></i>'; last.n++;
    }
    var line = function (label, i) { return '<p><b>' + label + "</b> <span>" + esc(names()[i]) + "</span></p>"; };
    box.innerHTML = "<h3>" + t("Math step " + now + " of 27 · " + grade(now), "수학 27단계 중 " + now + "단계 · " + grade(now)) + '</h3><div class="ss-bar" aria-hidden="true">' +
      groups.map(function (x) { return '<div style="flex:' + x.n + '"><div>' + x.html + "</div><small>" + esc(x.g.replace(/^Grade /, "G").replace("Kindergarten", "K").replace("유치원", "유").replace("학년", "")) + "</small></div>"; }).join("") + "</div>" +
      line(t("Now", "지금"), now - 1) + (now < 27 ? line(t("Next", "다음"), now) : "") +
      "<small>" + t("Grades are a rough guide. The step moves with your child’s answers.", "막대 아래 숫자는 학년이에요(대략의 기준). 아이의 답에 따라 단계가 움직여요.") + "</small>";
  };
  function toggle(button, show) {
    var box = button.nextElementSibling;
    if (show) body.querySelectorAll('.mm-step[aria-expanded="true"]').forEach(function (b) { toggle(b, false); });
    button.setAttribute("aria-expanded", String(show));
    box.hidden = !show; box.textContent = "";
    open = show ? +button.dataset.step : 0;
    if (show) lesson(open, box);
  }
  body.addEventListener("click", function (e) {
    var b = e.target.closest(".mm-step");
    if (b) toggle(b, b.getAttribute("aria-expanded") !== "true");
  });
  chip.addEventListener("click", function () {
    draw(); modal.showModal();
    var here = body.querySelector('[aria-current="step"]') || body.querySelector(".mm-step");
    if (here) { toggle(here, true); here.scrollIntoView({ block: "start" }); here.focus({ preventScroll: true }); }
  });
  $("mapClose").addEventListener("click", function () { modal.close(); });
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.close(); });
  modal.addEventListener("close", function () { body.textContent = ""; open = 0; chip.focus({ preventScroll: true }); });

  /* After the first pup the seven ages fold away. The button to bring them back waits in the map, or on the home screen when there is no map. */
  var ageChip = $("ageChip"), bar = document.querySelector(".agebar");
  function fold(shut) {
    if (bar.classList.contains("folded") !== shut) bar.classList.toggle("folded", shut);
    ageChip.setAttribute("aria-expanded", String(!shut));
  }
  function drawAge() {
    var home = chip.hidden ? chip.parentNode : $("mapClose").parentNode;
    if (ageChip.parentNode !== home) home.insertBefore(ageChip, chip.hidden ? chip : $("mapClose"));
    var a = parseInt(get("zizzan:age"), 10), text = t("Age " + a, a + "살");
    if (ageChip.firstElementChild.textContent !== text) ageChip.firstElementChild.textContent = text;
    ageChip.setAttribute("aria-label", t("Age " + a + ". Change age", a + "살. 나이 바꾸기"));
  }
  ageChip.addEventListener("click", function () {
    var shut = !bar.classList.contains("folded"); fold(shut);
    if (modal.open) { shut = false; fold(false); modal.close(); }
    if (!shut) setTimeout(function () { var on = $("ages").querySelector('[tabindex="0"]'); if (on) on.focus({ preventScroll: true }); });
  });
  $("ages").addEventListener("click", function (e) {
    drawAge();   // home.js saved the age before this listener ran
    // A keyboard arrow also clicks. Keep the row open while arrows move through it.
    if (!e.detail || !document.querySelector(".app:not(.first-visit)") || !$("ageStatus").hidden) return;
    fold(true); (chip.hidden ? ageChip : chip).focus({ preventScroll: true });
  });
  function refresh() { drawChip(); drawAge(); }
  fold(true); refresh();
  ["pageshow", "focus", "storage", "progressreset"].forEach(function (n) { window.addEventListener(n, refresh); });
  document.addEventListener("click", function () { setTimeout(refresh, 80); });
  document.addEventListener("close", refresh, true);
  new MutationObserver(function () { refresh(); if (modal.open) draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
