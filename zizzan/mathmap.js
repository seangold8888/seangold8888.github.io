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
      ["Same fences, the widest yard", "같은 둘레로 가장 넓게", "With the same fences, which shape holds the most blankets?", "같은 울타리로 이불이 가장 많이 들어가는 모양은 무엇일까요?"],
      ["The missing side", "모르는 변의 길이", "The area and one side are known. Divide to find the other side.", "넓이와 한 변을 알면 나눗셈으로 다른 변을 구할 수 있어요.", 9],
      ["Square yards", "정사각형 마당", "All four sides are equal: 4 × 4 = 16, and 16 is a square number.", "네 변의 길이가 같아요. 한 변이 4칸이면 넓이는 4 × 4 = 16칸이에요.", 10],
      ["Yards in metres", "미터로 재는 마당", "If a square is 2 m long, its area is 2 m × 2 m = 4 m².", "한 칸의 길이가 2 m이면 한 칸의 넓이는 2 m × 2 m = 4 m²예요.", 10],
      ["Same area, fewest fences", "같은 넓이, 다른 둘레", "Yards of the same area can need more fences or fewer.", "넓이가 같아도 모양에 따라 둘레가 달라져요.", 11],
      ["How the two sides compare", "두 변 사이의 관계", "One side is 2 longer, or twice as long. Find both sides.", "한 변이 2칸 더 길거나 2배예요. 두 변의 길이를 찾아요.", 11],
      ["Ratio, at most and at least", "비, 이상과 이하", "Keep the sides in a ratio, or stay inside two limits.", "두 변의 비를 맞추거나 이상과 이하를 함께 지켜요.", 12]] },
    { act: "pizzeria", api: "ZPizza", h: ["Fractions · Pizza shop", "분수 · 피자 가게"], steps: [
      ["Sharing fairly", "똑같이 나누기", "Find the pizza whose slices are all the same size.", "조각 크기가 모두 같은 피자를 찾아 나눠요."],
      ["Parts of a whole", "전체 가운데 몇 조각", "Give only some of the equal slices. That is a fraction.", "똑같은 조각 가운데 몇 조각만 줘요. 이것이 분수예요."],
      ["Equal fractions", "크기가 같은 분수", "Other slices can make the very same amount.", "다른 조각으로도 똑같은 양을 만들 수 있어요."],
      ["Comparing fractions", "분수의 크기 비교", "Which is bigger? More cuts make smaller slices.", "어느 쪽이 클까요? 많이 자를수록 한 조각은 작아져요."],
      ["Adding unlike fractions", "분모가 다른 분수 더하기", "Join two different parts and name them in one kind of slice.", "크기가 다른 두 조각을 이어 한 가지 조각으로 나타내요."],
      ["More than one whole", "1보다 큰 분수", "More than one pizza: five quarters are one pizza and a quarter.", "한 판이 넘는 분수예요. 4분의 5는 한 판하고 4분의 1이에요."],
      ["Taking away, same slices", "분모가 같은 분수의 뺄셈", "The slices are the same size, so just count what is left.", "조각 크기가 같으니 남은 조각 수만 세면 돼요.", 9],
      ["Taking away, unlike slices", "분모가 다른 분수의 뺄셈", "Cut both into the same slices first, then take away.", "먼저 같은 크기의 조각으로 바꾼 다음 빼요.", 10],
      ["How much more", "얼마나 더 많을까", "The difference between two amounts is the bigger one minus the smaller one.", "두 양의 차이는 큰 쪽에서 작은 쪽을 뺀 만큼이에요.", 10],
      ["A fraction times a whole number", "분수와 자연수의 곱셈", "Two lots of two thirds are four thirds: more slices of the same size.", "3분의 2의 2배는 3분의 4예요. 조각 크기는 그대로, 조각 수만 늘어나요.", 11],
      ["A part of a part", "분수의 곱셈과 나눗셈", "Half of three quarters: cut again, then take the share.", "4분의 3의 반은 얼마일까요? 더 잘게 잘라 그 몫만큼 가져와요.", 11],
      ["Decimals, percent and ratio", "소수, 백분율, 비", "0.25, 25% and 1 part out of 4 are all the same amount.", "0.25, 25%, 4칸 중 1칸은 모두 같은 양이에요.", 12]] },
    { act: "ovenclock", api: "ZClock", h: ["Telling the time · Oven clock", "시계와 시간 · 오븐 시계"], steps: [
      ["O'clock", "몇 시", "The short hand shows the hour. At o'clock the long hand is on 12.", "짧은바늘이 시를 가리켜요. 정각에는 긴바늘이 12에 있어요."],
      ["Half past", "몇 시 반", "At half past the long hand is on 6, and the short hand is half way to the next number.", "30분에는 긴바늘이 6에 있고, 짧은바늘은 다음 숫자까지 반쯤 가 있어요."],
      ["Five minutes, and minutes to", "5분 단위와 몇 분 전", "Each number is five minutes for the long hand. Ten to three is ten minutes before 3.", "긴바늘에게 숫자 하나는 5분이에요. 3시 10분 전은 3시가 되기 10분 전이에요."],
      ["Single minutes", "1분 단위", "Each small mark is one minute.", "작은 눈금 한 칸이 1분이에요."],
      ["So many minutes later", "몇 분 뒤", "Sixty minutes make an hour: past 12 the hour moves on.", "60분이 모이면 한 시간이에요. 12를 지나면 시가 넘어가요."],
      ["The 24-hour clock, and counting back", "24시간제와 거꾸로 세기", "16:20 is 4:20 in the afternoon. Count back across the hour.", "16:20은 오후 4시 20분이에요. 시를 넘어 거꾸로 세어 봐요."],
      ["Hours and minutes together", "몇 시간 몇 분 뒤와 전", "Move the hours first, then the minutes. 60 minutes make one more hour.", "시간을 먼저 옮기고 분을 옮겨요. 60분이 모이면 1시간이 늘어요.", 9],
      ["One job after another", "이어지는 일의 시간 더하기", "Add the minutes of all the jobs, then go on from the start.", "일마다 걸리는 시간을 모두 더한 다음, 시작한 때부터 세어요.", 10],
      ["When must we start?", "언제 시작해야 할까", "Add up the jobs, then count back from the time to be ready.", "걸리는 시간을 모두 더해, 끝나야 하는 때에서 거꾸로 세어요.", 10],
      ["Parts of an hour", "분수와 소수로 나타낸 시간", "An hour is 60 minutes, so 3/4 of an hour is 45 minutes and 1.5 hours is 90.", "1시간은 60분이라서 3/4시간은 45분, 1.5시간은 90분이에요.", 11],
      ["So many minutes for each", "하나에 몇 분씩", "4 pizzas at 12 minutes each take 4 × 12 minutes. Divide to find the time for one.", "한 판에 12분이면 4판은 12 × 4분이에요. 한 판의 시간은 나눗셈으로 찾아요.", 11],
      ["Past midnight, and sharing the work", "자정 넘기기와 일 나누기", "At midnight 24:00 becomes 0:00. Two equal ovens need half the time.", "자정에는 24:00이 0:00이 돼요. 똑같은 오븐 2대로 나누면 시간은 절반이에요.", 12]] },
    { act: "toppingmachine", api: "ZMachine", h: ["Patterns and rules · Topping machine", "규칙과 대응 · 토핑 기계"], steps: [
      ["The same, one more, two more", "같게, 하나 더, 둘 더", "Look at two trays, then lay the toppings that must come out next.", "두 판을 보고, 다음 판에 나올 토핑을 놓아요."],
      ["Always so many more", "언제나 몇 개 더", "The machine always adds the same number.", "기계는 언제나 같은 수를 더해요."],
      ["So many times", "몇 배", "Each ball of dough makes the same number of toppings.", "반죽 하나마다 토핑이 똑같은 수만큼 나와요."],
      ["Times, and then more", "몇 배 하고 더", "First so many for each ball, then a few more.", "반죽마다 몇 개씩, 그다음에 몇 개 더예요."],
      ["A tray further on", "멀리 있는 판 맞히기", "Find the rule, then use it for a bigger number.", "규칙을 찾아 더 큰 수에 써 봐요."],
      ["Ratio", "비와 비율", "For every 2 balls, 3 toppings. Keep the ratio.", "반죽 2개마다 토핑 3개예요. 비를 그대로 지켜요."],
      ["Backwards: what went in?", "거꾸로 찾기: 반죽은 몇 개", "The toppings are there. Undo the rule to find the balls.", "나온 토핑을 보고 규칙을 거꾸로 되돌려 넣은 반죽 수를 찾아요.", 9],
      ["A rule that shrinks", "줄어드는 규칙", "Every ball uses some toppings, so more balls leave fewer.", "반죽마다 토핑을 써서, 많이 넣을수록 적게 나와요.", 10],
      ["The far tray: times, then take away", "먼 접시: 곱하고 빼기", "Find the rule from trays 1, 2 and 3, then jump ahead to tray 10.", "1, 2, 3번째 접시에서 규칙을 찾아 10번째 접시로 건너뛰어요.", 10],
      ["Growing shapes", "커지는 모양의 규칙", "Squares go 1, 4, 9 and triangles 1, 3, 6. What grows is the jump.", "정사각형은 1, 4, 9, 삼각형은 1, 3, 6. 늘어나는 수가 점점 커져요.", 11],
      ["Equal ratios", "비례식", "4 to 6 is the same as 10 to 15. Find the smallest ratio first.", "4 : 6과 10 : 15는 같은 비예요. 먼저 가장 작은 비로 나타내 봐요.", 11],
      ["Two rules in a row, there and back", "두 규칙을 이어서, 거꾸로", "Do them in order. To undo them, start with the last one.", "차례대로 계산하고, 되돌릴 때는 나중 규칙부터 풀어요.", 12]] },
    { act: "orderbook", api: "ZOrders", h: ["Data and graphs · Order book", "자료와 그래프 · 주문 장부"], steps: [
      ["Sort and count", "나누어 세기", "Sort the pizzas by kind and fill the row.", "피자를 종류대로 나누어 세고 줄을 채워요."],
      ["Sticker graph", "스티커 그래프", "One sticker for one order.", "주문 하나에 스티커 하나예요."],
      ["Picture graph", "그림그래프", "One picture can stand for 2, 5 or 10 orders.", "그림 하나가 주문 2판, 5판, 10판을 나타내요."],
      ["Bar graph", "막대그래프", "Read the scale, then pull the bar to the right length.", "눈금을 읽고 막대를 알맞은 길이로 당겨요."],
      ["The mean", "평균", "Share the slices so that every pup has the same. That is the mean.", "모두 똑같이 갖도록 나누면 그 수가 평균이에요."],
      ["Percent", "백분율", "Think of all the orders as 100 parts.", "전체 주문을 100으로 보고 얼마인지 나타내요."],
      ["A missing bar", "빠진 막대 찾기", "Use the difference or the total to work out the bar that is not there.", "차이나 합계를 써서 빠진 막대의 길이를 구해요.", 9],
      ["Halves on a graph", "그래프의 반 칸", "Half a picture is half its number, and a bar can end between two lines.", "그림 반 개는 그 수의 반이에요. 막대는 두 눈금 사이에서 끝날 수도 있어요.", 10],
      ["The mean, backwards", "평균으로 거꾸로 구하기", "The mean times the number of days is the total. Take away the days you know.", "평균에 날수를 곱하면 합계예요. 아는 날의 수를 빼요.", 10],
      ["Percent of an amount", "전체의 몇 %는 얼마", "Find 10% first, then build the percent you need.", "먼저 10%를 구하고, 필요한 만큼 모아요.", 11],
      ["Percent more, percent less", "몇 % 늘고 줄기", "The change is a part of the old amount. Then add it or take it away.", "처음 양의 몇 %인지 구한 다음 더하거나 빼요.", 11],
      ["The same share", "같은 비율로 비교하기", "Compare shares, not counts: 12 of 30 and 20 of 50 are both 40%.", "개수가 아니라 비율로 비교해요. 30판 중 12판과 50판 중 20판은 둘 다 40%예요.", 12]] },
    { act: "pizzastreet", api: "ZStreet", h: ["Number line · Pizza Street", "수직선 · 피자 골목"], steps: [
      ["Hop left and right", "왼쪽 오른쪽으로 뛰기", "Count the hops, not the house you stand at.", "서 있는 집은 빼고, 뛴 칸을 세요."],
      ["Past the tens", "십의 자리 넘어가기", "From 48, three more hops go past 50.", "48에서 세 칸 가면 50을 넘어가요."],
      ["Every house 2, 5, 10 or 100 more", "2씩, 5씩, 10씩, 100씩", "Two houses show how much each hop is worth.", "두 집을 보면 한 칸이 얼마인지 알 수 있어요."],
      ["Find what one hop is worth", "한 칸이 얼마인지 찾기", "Two houses are not next door: share the way between them.", "떨어진 두 집 사이를 칸 수로 똑같이 나눠요."],
      ["Decimals and fractions", "소수와 분수", "There are numbers between 0 and 1 too.", "0과 1 사이에도 수가 있어요."],
      ["Below zero", "0보다 작은 수", "Left of 0 the numbers have a minus sign.", "0의 왼쪽에는 −가 붙은 수가 있어요."],
      ["Decimals past a whole", "자연수를 넘어가는 소수", "Ten hops of 0.1 make 1, so 2.9 + 0.1 = 3.", "0.1씩 10칸이면 1이에요. 그래서 2.9 + 0.1 = 3이에요.", 9],
      ["Past ten thousand", "만을 넘어가는 큰 수", "Steps of 250, 500, 1,000 or 2,500: 9,500 + 1,000 = 10,500.", "250, 500, 1,000, 2,500씩 뛰어요. 9,500 + 1,000 = 10,500이에요.", 10],
      ["Mixed numbers", "대분수로 뛰기", "3/3 make a whole, so 1 2/3 + 2/3 = 2 1/3.", "3/3이 모이면 1이에요. 그래서 1 2/3 + 2/3 = 2 1/3이에요.", 10],
      ["Fractions and decimals on one street", "분수와 소수가 함께 있는 골목", "3/4 and 0.75 are the same number, so they are the same house.", "3/4과 0.75는 같은 수예요. 그래서 같은 집이에요.", 11],
      ["Sums across zero", "0을 넘나드는 계산", "From −7, 7 steps reach 0 and 5 more reach 5: −7 + 12 = 5.", "−7에서 7만큼 가면 0, 5만큼 더 가면 5예요. −7 + 12 = 5예요.", 11],
      ["Between two far houses", "멀리 떨어진 두 집 사이", "From −2.4 to 1.2 is 3.6. Share it by 6 hops: 0.6 each.", "−2.4에서 1.2까지는 3.6이에요. 6칸으로 나누면 한 칸은 0.6이에요.", 12]] }
  ];
  /* 12-23 The street on top of the map: seven houses, one for each kind of maths, so all activities stand in one place.
     A house shows how far the child has come; tapping it says what comes next there, and one button goes in. */
  var HOUSES = [["bridge", "today_bridge", "Sums", "셈"], ["yard", "today_yard", "Area", "넓이"], ["toppingmachine", "today_machine", "Rules", "규칙"], ["pizzeria", "today_pizza", "Parts", "분수"], ["ovenclock", "today_clock", "Time", "시계"], ["orderbook", "today_orders", "Data", "표"], ["pizzastreet", "today_street", "Line", "수직선"]], at = 0;
  function strandOf(act) { return STRANDS.filter(function (x) { return x.act === act; })[0]; }
  function from(S, i) { return S.steps[i - 1][4] || i + 5; }   // the age a step is meant for: its own fifth entry, else steps 1 to 6 are ages 6 to 11
  function years() { return parseInt(get("zizzan:age"), 10) || 8; }
  function comes(S) {   // the next step at this house: the first one not done yet up to the child's age, then the age's top one again. Steps for older children stay open in the list, but are not put forward
    var done = window[S.api].done(), age = years(), top = 1, i;
    for (i = 1; i <= S.steps.length; i++) if (from(S, i) <= age) { if (done.indexOf(i) < 0) return i; top = i; }
    return top;
  }
  function town() {
    var today = window.ZToday && ZToday.get(), first = today ? today.mode : "bridge";
    if (!modal.open) HOUSES.forEach(function (h, i) { if (h[0] === first) at = i; });   // drawn again while open: the chosen house stays
    return '<div class="mm-town"><div class="mm-row" role="group" aria-label="' + t("Seven houses, one for each kind of maths", "수학 집 일곱 채") + '">' + HOUSES.map(function (h, i) {
      var S = strandOf(h[0]), lv = level();
      if (S && !window[S.api]) return "<span></span>";   // that activity did not load: an empty house, not a broken map
      var all = S ? S.steps.length : 27, got = S ? window[S.api].done().length + "/" + all : lv ? lv + "/27" : "", part = S ? window[S.api].done().length / all : lv / 27;
      return '<button type="button" data-house="' + i + '" aria-label="' + esc(t(h[2], h[3]) + ". " + (S ? t(S.h[0], S.h[1]) + ". " + t(got + " steps done", all + "단계 가운데 " + window[S.api].done().length + "단계 해 봤어요") : t("Bridge", "다리 놓기") + (lv ? ". " + t("Step " + lv + " of 27", "27단계 가운데 " + lv + "단계") : ""))) + '"><i><img src="village/' + h[1] + '.webp" alt="">' + "<b>" + (S && got === all + "/" + all ? "★" : "") + t(h[2], h[3]) + '</b><u><s style="width:' + Math.round(part * 100) + '%"></s></u>' + "</i></button>";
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
      var next = comes(S), age = years();
      html += '</ol></section><section data-of="' + S.act + '" hidden><h3>' + esc(t(S.h[0], S.h[1])) + "</h3><ol>";
      S.steps.forEach(function (n, i) {
        var got = done.indexOf(i + 1) >= 0;
        html += '<li class="' + (got ? "medal" : from(S, i + 1) > age ? "later" : "open") + '"><button type="button" class="mm-step" data-act="' + S.act + '" data-step="' + (i + 1) + '" aria-expanded="false"><b>' + (got ? "★" : i + 1) +
          "</b><span>" + esc(t(n[0], n[1])) + "</span><small>" + (i + 1 === next ? "<em>" + t("Next", "다음") + "</em>" : "") + (got ? i + 1 === next ? "" : t("Done", "해 봤어요") : t("Age " + from(S, i + 1) + " and up", from(S, i + 1) + "살부터")) + '</small></button><div class="mm-lesson" hidden></div></li>';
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
    // A keyboard arrow also clicks. After adopting from the picture, the first arrow
    // ends first-visit mode. Unfold before that happens so the next radio can take focus.
    if (!e.isTrusted && $("ageStatus").hidden && document.querySelector(".app.first-visit") && window.ZMyPup?.has()) fold(false);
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
