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
    chip.hidden = !window.Curriculum || !names().length;
    chip.lastElementChild.textContent = t("Math map", "수학 지도");   // 12-23 the step number stays inside the map: the home screen showed too many counters
  }

  /* 12-23 strands beside the 27 steps of sums: shapes, fractions, the clock, patterns and data.
     They are not sums, so they have no level. Each step tells what it is about and opens its activity at that step. */
  var STRANDS = [
    { act: "yard", api: "ZYard", h: ["Shapes and measuring · Pup yard", "도형과 측정 · 강아지 마당"], steps: [
      ["Area: lay and count blankets", "넓이: 이불을 세어 깔기", "Pull the corner until every blanket has a place.", "모서리를 끌어 이불이 다 깔리는 마당을 만들어요."],
      ["Area: so many in each row", "넓이: 몇 장씩 몇 줄", "So many blankets in a row, and so many rows.", "한 줄에 몇 장씩, 몇 줄인지 맞춰요."],
      ["Area: the yard that fits", "넓이: 딱 맞는 마당 찾기", "Find a yard that fits all the blankets, with none left.", "이불이 남지도 모자라지도 않는 마당을 찾아요."],
      ["Perimeter: use all the fences", "둘레: 울타리 다 쓰기", "The fences go all the way round the yard. That is its perimeter.", "울타리로 마당을 한 바퀴 둘러요. 이것이 둘레예요."],
      ["Perimeter and area together", "둘레와 넓이 함께", "The fences and the blankets must both come out right.", "울타리와 이불이 둘 다 딱 맞아야 해요."],
      ["Same fences, the widest yard", "같은 둘레로 가장 넓게", "With the same fences, which shape holds the most blankets?", "같은 울타리로 이불이 가장 많이 들어가는 모양은 무엇일까요?"]] },
    { act: "pizzeria", api: "ZPizza", h: ["Fractions · Pizza shop", "분수 · 피자 가게"], steps: [
      ["Sharing fairly", "똑같이 나누기", "Find the pizza whose slices are all the same size.", "조각 크기가 모두 같은 피자를 찾아 나눠요."],
      ["Parts of a whole", "전체 가운데 몇 조각", "Give only some of the equal slices. That is a fraction.", "똑같은 조각 가운데 몇 조각만 줘요. 이것이 분수예요."],
      ["Equal fractions", "크기가 같은 분수", "Other slices can make the very same amount.", "다른 조각으로도 똑같은 양을 만들 수 있어요."],
      ["Comparing fractions", "분수의 크기 비교", "Which is bigger? More cuts make smaller slices.", "어느 쪽이 클까요? 많이 자를수록 한 조각은 작아져요."],
      ["Adding unlike fractions", "분모가 다른 분수 더하기", "Join two different parts and name them in one kind of slice.", "크기가 다른 두 조각을 이어 한 가지 조각으로 나타내요."],
      ["More than one whole", "1보다 큰 분수", "More than one pizza: five quarters are one pizza and a quarter.", "한 판이 넘는 분수예요. 4분의 5는 한 판하고 4분의 1이에요."]] },
    { act: "ovenclock", api: "ZClock", h: ["Telling the time · Oven clock", "시계와 시간 · 오븐 시계"], steps: [
      ["O'clock", "몇 시", "The short hand shows the hour. At o'clock the long hand is on 12.", "짧은바늘이 시를 가리켜요. 정각에는 긴바늘이 12에 있어요."],
      ["Half past", "몇 시 반", "At half past the long hand is on 6, and the short hand is half way to the next number.", "30분에는 긴바늘이 6에 있고, 짧은바늘은 다음 숫자까지 반쯤 가 있어요."],
      ["Five minutes, and minutes to", "5분 단위와 몇 분 전", "Each number is five minutes for the long hand. Ten to three is ten minutes before 3.", "긴바늘에게 숫자 하나는 5분이에요. 3시 10분 전은 3시가 되기 10분 전이에요."],
      ["Single minutes", "1분 단위", "Each small mark is one minute.", "작은 눈금 한 칸이 1분이에요."],
      ["So many minutes later", "몇 분 뒤", "Sixty minutes make an hour: past 12 the hour moves on.", "60분이 모이면 한 시간이에요. 12를 지나면 시가 넘어가요."],
      ["The 24-hour clock, and counting back", "24시간제와 거꾸로 세기", "16:20 is 4:20 in the afternoon. Count back across the hour.", "16:20은 오후 4시 20분이에요. 시를 넘어 거꾸로 세어 봐요."]] },
    { act: "toppingmachine", api: "ZMachine", h: ["Patterns and rules · Topping machine", "규칙과 대응 · 토핑 기계"], steps: [
      ["The same, one more, two more", "같게, 하나 더, 둘 더", "Look at two trays, then lay the toppings that must come out next.", "두 판을 보고, 다음 판에 나올 토핑을 놓아요."],
      ["Always so many more", "언제나 몇 개 더", "The machine always adds the same number.", "기계는 언제나 같은 수를 더해요."],
      ["So many times", "몇 배", "Each ball of dough makes the same number of toppings.", "반죽 하나마다 토핑이 똑같은 수만큼 나와요."],
      ["Times, and then more", "몇 배 하고 더", "First so many for each ball, then a few more.", "반죽마다 몇 개씩, 그다음에 몇 개 더예요."],
      ["A tray further on", "멀리 있는 판 맞히기", "Find the rule, then use it for a bigger number.", "규칙을 찾아 더 큰 수에 써 봐요."],
      ["Ratio", "비와 비율", "For every 2 balls, 3 toppings. Keep the ratio.", "반죽 2개마다 토핑 3개예요. 비를 그대로 지켜요."]] },
    { act: "orderbook", api: "ZOrders", h: ["Data and graphs · Order book", "자료와 그래프 · 주문 장부"], steps: [
      ["Sort and count", "나누어 세기", "Sort the pizzas by kind and fill the row.", "피자를 종류대로 나누어 세고 줄을 채워요."],
      ["Sticker graph", "스티커 그래프", "One sticker for one order.", "주문 하나에 스티커 하나예요."],
      ["Picture graph", "그림그래프", "One picture can stand for 2, 5 or 10 orders.", "그림 하나가 주문 2판, 5판, 10판을 나타내요."],
      ["Bar graph", "막대그래프", "Read the scale, then pull the bar to the right length.", "눈금을 읽고 막대를 알맞은 길이로 당겨요."],
      ["The mean", "평균", "Share the slices so that every pup has the same. That is the mean.", "모두 똑같이 갖도록 나누면 그 수가 평균이에요."],
      ["Percent", "백분율", "Think of all the orders as 100 parts.", "전체 주문을 100으로 보고 얼마인지 나타내요."]] }
  ];
  function strand(button, box) {
    var S = STRANDS.filter(function (x) { return x.act === button.dataset.act; })[0], step = +button.dataset.step, api = window[S.api];
    box.innerHTML = '<p class="mm-about" data-noko>' + esc(t(S.steps[step - 1][2], S.steps[step - 1][3])) + '</p><div class="mm-acts"><button type="button" data-mm="try">' + t("Try it", "해 보기") + "</button></div>";
    box.querySelector('[data-mm="try"]').onclick = function () { modal.close(); api.open(api.kinds ? api.kinds(step) : step); };   // the yard takes the step itself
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
    STRANDS.forEach(function (S) {
      var api = window[S.api], done = api && api.done ? api.done() : null;
      if (!done) return;
      html += "</ol><h3>" + esc(t(S.h[0], S.h[1])) + "</h3><ol>";
      S.steps.forEach(function (n, i) {
        var got = done.indexOf(i + 1) >= 0;
        html += '<li class="' + (got ? "medal" : "open") + '"><button type="button" class="mm-step" data-act="' + S.act + '" data-step="' + (i + 1) + '" aria-expanded="false"><b>' + (got ? "★" : i + 1) +
          "</b><span>" + esc(t(n[0], n[1])) + "</span><small>" + (got ? t("Done", "해 봤어요") : t("Age " + (i + 6) + " and up", (i + 6) + "살부터")) + '</small></button><div class="mm-lesson" hidden></div></li>';
      });
    });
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
    open = show && !button.dataset.act ? +button.dataset.step : 0;
    if (show) { if (button.dataset.act) strand(button, box); else lesson(open, box); }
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
