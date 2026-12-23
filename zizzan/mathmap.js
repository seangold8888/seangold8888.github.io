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
      ["Percent", "백분율", "Think of all the orders as 100 parts.", "전체 주문을 100으로 보고 얼마인지 나타내요."]] },
    { act: "pizzastreet", api: "ZStreet", h: ["Number line · Pizza Street", "수직선 · 피자 골목"], steps: [
      ["Hop left and right", "왼쪽 오른쪽으로 뛰기", "Count the hops, not the house you stand at.", "서 있는 집은 빼고, 뛴 칸을 세요."],
      ["Past the tens", "십의 자리 넘어가기", "From 48, three more hops go past 50.", "48에서 세 칸 가면 50을 넘어가요."],
      ["Every house 2, 5, 10 or 100 more", "2씩, 5씩, 10씩, 100씩", "Two houses show how much each hop is worth.", "두 집을 보면 한 칸이 얼마인지 알 수 있어요."],
      ["Find what one hop is worth", "한 칸이 얼마인지 찾기", "Two houses are not next door: share the way between them.", "떨어진 두 집 사이를 칸 수로 똑같이 나눠요."],
      ["Decimals and fractions", "소수와 분수", "There are numbers between 0 and 1 too.", "0과 1 사이에도 수가 있어요."],
      ["Below zero", "0보다 작은 수", "Left of 0 the numbers have a minus sign.", "0의 왼쪽에는 −가 붙은 수가 있어요."]] }
  ];
  /* 12-23 The street on top of the map: seven houses, one for each kind of maths, so all activities stand in one place.
     A house shows how far the child has come; tapping it says what comes next there, and one button goes in. */
  var HOUSES = [["bridge", "today_bridge", "Sums", "셈"], ["yard", "today_yard", "Area", "넓이"], ["toppingmachine", "today_machine", "Rules", "규칙"], ["pizzeria", "today_pizza", "Parts", "분수"], ["ovenclock", "today_clock", "Time", "시계"], ["orderbook", "today_orders", "Data", "표"], ["pizzastreet", "today_street", "Line", "수직선"]], at = 0;
  function strandOf(act) { return STRANDS.filter(function (x) { return x.act === act; })[0]; }
  function comes(S) {   // the next step at this house: the first one not done yet up to the child's age, then the first one beyond it, then the age's own again
    var done = window[S.api].done(), top = Math.max(1, Math.min(6, (parseInt(get("zizzan:age"), 10) || 8) - 5)), i;
    for (i = 1; i <= 6; i++) if (done.indexOf(i) < 0) return i;
    return top;
  }
  function town() {
    var today = window.ZToday && ZToday.get(), first = today ? today.mode : "bridge";
    if (!modal.open) HOUSES.forEach(function (h, i) { if (h[0] === first) at = i; });   // drawn again while open: the chosen house stays
    return '<div class="mm-town"><div class="mm-row" role="group" aria-label="' + t("Seven houses, one for each kind of maths", "수학 집 일곱 채") + '">' + HOUSES.map(function (h, i) {
      var S = strandOf(h[0]), lv = level();
      if (S && !window[S.api]) return "<span></span>";   // that activity did not load: an empty house, not a broken map
      var got = S ? window[S.api].done().length + "/6" : lv ? lv + "/27" : "", part = S ? window[S.api].done().length / 6 : lv / 27;
      return '<button type="button" data-house="' + i + '" aria-label="' + esc(t(h[2], h[3]) + ". " + (S ? t(S.h[0], S.h[1]) + ". " + t(got + " steps done", "6단계 가운데 " + window[S.api].done().length + "단계 해 봤어요") : t("Bridge", "다리 놓기") + (lv ? ". " + t("Step " + lv + " of 27", "27단계 가운데 " + lv + "단계") : ""))) + '"><i><img src="village/' + h[1] + '.webp" alt="">' + "<b>" + (got === "6/6" ? "★" : "") + t(h[2], h[3]) + '</b><u><s style="width:' + Math.round(part * 100) + '%"></s></u>' + "</i></button>";
    }).join("") + '</div><img class="mm-me" src="' + esc(window.ZBridge.pup().sit) + '" alt=""></div><div class="mm-house"></div>';
  }
  function visit(i) {
    var S = strandOf(HOUSES[at = i][0]), box = body.querySelector(".mm-house"), lv = level();
    if (S && !window[S.api]) return visit(0);
    var n = S && comes(S);
    body.querySelectorAll("[data-house]").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.house === i)); });
    body.querySelectorAll("[data-of]").forEach(function (s) { s.hidden = s.dataset.of !== HOUSES[i][0]; });   // only the steps of this house: sixty in one list were too many
    var next = body.querySelector(S ? '[data-act="' + S.act + '"][data-step="' + n + '"]' : '[aria-current="step"]') || body.querySelector(".mm-step");
    if (next.getAttribute("aria-expanded") !== "true") toggle(next, true);
    body.querySelector(".mm-me").style.left = (i + .5) / HOUSES.length * 100 + "%";
    box.innerHTML = "<p><strong>" + esc(S ? t(S.h[0], S.h[1]) : t("Sums · Bridge", "셈 · 다리 놓기")) + "</strong><span>" +
      esc(S ? n + ". " + t(S.steps[n - 1][0], S.steps[n - 1][1]) : lv ? lv + ". \u0001" + names()[lv - 1] : t("Add, take away, times and share", "더하기, 빼기, 곱하기, 나누기")).replace(/\u0001(.*)/, "<i>$1</i>") + '</span></p><button type="button" class="mm-enter">' + t("Go in", "들어가기") + "</button>";
    box.querySelector("button").onclick = function () { modal.close(); if (!S) ZBridge.open(); else { var api = window[S.api]; api.open(api.kinds ? api.kinds(n) : n); } };
  }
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
      if (g !== last) { html += (last === null ? "" : "</ol>\u0002") + "<h3>" + esc(g) + '</h3><ol start="' + lv + '">'; last = g; }
      html += '<li class="' + (s.medal ? "medal" : here ? "here" : now && lv < now ? "past" : "ahead") + '"><button type="button" class="mm-step" data-step="' + lv +
        '" aria-expanded="false"' + (here ? ' aria-current="step"' : "") + "><b>" + (s.medal ? "★" : lv) + "</b><span>" + esc(names()[lv - 1]) + "</span><small>" +
        (s.medal ? t("Medal", "메달") : here ? t("You are here", "지금 여기") : s.right ? t(s.right + " right", s.right + "개 정답") : "") +
        '</small></button><div class="mm-lesson" hidden></div></li>';
    }
    var grades = html.split("\u0002"), mine = Math.max(0, grades.findIndex(function (x) { return x.indexOf('aria-current="step"') >= 0; }));
    grades[grades.length - 1] += "</ol>";
    html = grades.slice(mine).concat(grades.slice(0, mine)).join("").replace(/<\/ol>$/, "");   // the child's own grade first, the easier ones at the end
    STRANDS.forEach(function (S) {
      var api = window[S.api], done = api && api.done ? api.done() : null;
      if (!done) return;
      html += '</ol></section><section data-of="' + S.act + '" hidden><h3>' + esc(t(S.h[0], S.h[1])) + "</h3><ol>";
      S.steps.forEach(function (n, i) {
        var got = done.indexOf(i + 1) >= 0;
        html += '<li class="' + (got ? "medal" : "open") + '"><button type="button" class="mm-step" data-act="' + S.act + '" data-step="' + (i + 1) + '" aria-expanded="false"><b>' + (got ? "★" : i + 1) +
          "</b><span>" + esc(t(n[0], n[1])) + "</span><small>" + (got ? t("Done", "해 봤어요") : t("Age " + (i + 6) + " and up", (i + 6) + "살부터")) + '</small></button><div class="mm-lesson" hidden></div></li>';
      });
    });
    body.innerHTML = town() + '<section data-of="bridge" hidden><p class="mm-sum">' + (now
      ? t("You are on step " + now + " of 27." + (medals ? " Medals: " + medals + "." : ""), "27단계 가운데 " + now + "단계예요." + (medals ? " 메달 " + medals + "개를 모았어요." : ""))
      : t("Play a few questions to find your step.", "문제를 몇 개 풀면 내 단계를 찾아요.")) +
      " " + t("Tap a step to see how it works.", "단계를 누르면 푸는 방법이 나와요.") + "</p>" + html + "</ol></section>";
    visit(at);
    $("mapTitle").textContent = t("My math map", "내 수학 지도");
    $("mapClose").setAttribute("aria-label", t("Close", "닫기"));
  }
  /* For parents: how often the first try was right in the six other kinds of maths, and the one step to do together. */
  window.ZMathHow = function () {
    var all = window.ZBridge && ZBridge.how ? ZBridge.how() : {}, rows = "", low = null;
    STRANDS.forEach(function (S) {
      var list = (Array.isArray(all[S.act]) ? all[S.act] : []).filter(function (x) { return Array.isArray(x) && S.steps[x[0] - 1]; });
      if (list.length < 3) return;
      var ok = list.filter(function (x) { return x[1]; }).length, name = t(S.h[0], S.h[1]).split(" · ")[0];
      rows += '<div role="listitem"' + (ok / list.length < .8 ? ' class="low"' : "") + "><span>" + esc(name) + '</span><i aria-hidden="true"><i style="width:' + Math.round(100 * ok / list.length) + '%"></i></i><b>' + ok + "/" + list.length + "</b></div>";
      S.steps.forEach(function (n, i) {
        var at = list.filter(function (x) { return x[0] === i + 1; }), good = at.filter(function (x) { return x[1]; }).length;
        if (at.length >= 3 && good / at.length < .7 && (!low || good / at.length < low.r)) low = { r: good / at.length, good: good, n: at.length, name: name, step: t(n[0], n[1]), tip: t(n[2], n[3]) };
      });
    });
    return rows && '<section class="z-week zw-how" data-noko' + (ko() ? ' lang="ko"' : "") + '><b class="zw-howh">' + t("Right at the first try, last 20 of each", "첫 시도에 맞힌 수, 최근 20번까지") + '</b><div class="zw-skills" role="list">' + rows + "</div>" +
      (low ? '<div class="zw-goal"><b>' + t("Try this one together", "이걸 같이 해 보세요") + "</b><div>" + esc(low.name + " · " + low.step + " (" + low.good + "/" + low.n + ")") + "</div><div>" + esc(low.tip) + "</div></div>" : "") + "</section>";
  };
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
    var house = e.target.closest("[data-house]");
    if (house) visit(+house.dataset.house);
  });
  chip.addEventListener("click", function () {
    draw(); modal.showModal();
    modal.scrollTop = 0; body.querySelector('[data-house="' + at + '"]').focus({ preventScroll: true });
  });
  $("mapClose").addEventListener("click", function () { modal.close(); });
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.close(); });
  modal.addEventListener("close", function () {
    if (modal.open) return;
    body.textContent = ""; open = 0;
    if (bar.classList.contains("folded")) chip.focus({ preventScroll: true });   // closed to change the age: the ages have the focus
  });
  window.addEventListener("storage", function (e) {   // played, or the age changed, in another tab
    if (!modal.open) return;
    if (e.key === null || e.newValue === null && e.key === "zizzan:age") return modal.close();
    if (!/^zizzan:(?:age|level|yard:v1|machine:v1|pizza:v1|clock:v1|orders:v1|street:v1)$/.test(e.key)) return;
    var had = body.contains(document.activeElement); draw();
    if (had) body.querySelector('[data-house="' + at + '"]').focus({ preventScroll: true });
  });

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
