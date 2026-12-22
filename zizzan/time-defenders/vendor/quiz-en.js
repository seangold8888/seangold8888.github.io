(function (root) {
  "use strict";
  var HANGUL = /[ᄀ-ᇿ㄰-㆏가-힣]/;
  var ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  var TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  var NOUNS = { "사탕": "candies", "구슬": "marbles", "연필": "pencils", "색종이": "sheets of colored paper", "딸기": "strawberries", "공책": "notebooks" };
  var PLACES4 = ["thousands", "hundreds", "tens", "ones"];
  var PLACES5 = ["ten thousands", "thousands", "hundreds", "tens", "ones"];
  function words(n) {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? "-" + ONES[n % 10] : "");
    return String(n);
  }
  function nums(s) { return (String(s).match(/\d+/g) || []).map(Number); }
  function blank(s) { return String(s).replace(/□/g, "?"); }
  function noun(text) {
    var keys = Object.keys(NOUNS).sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < keys.length; i++) if (String(text).indexOf(keys[i]) === 0) return NOUNS[keys[i]];
    return "things";
  }
  function orList(list) { return list.length === 2 ? list[0] + " or " + list[1] : list.slice(0, -1).join(", ") + ", or " + list[list.length - 1]; }
  var EQUATION = { add: 1, sub: 1, missing: 1, make10: 1, from10: 1, teenAdd: 1, teenSub: 1, three: 1, twoOne: 1, tensTens: 1, twoTwo: 1,
    carry: 1, borrow: 1, carry2: 1, borrow2: 1, mulFact: 1, mulMissing: 1, add3: 1, sub3: 1, divFact: 1, mulTens: 1, mul21: 1, fallback: 1 };
  var BUILD = {
    split: function (p, v) { return v.a + " and ? make " + v.total + "."; },
    join: function (p, v) { return v.a + " and " + (v.total - v.a) + " make ?"; },
    split10: function (p, v) { return v.a + " and ? make 10."; },
    tensCount: function (p) { return (p.answer / 10) + " groups of 10 make ?"; },
    tensOnes: function (p) { return Math.floor(p.answer / 10) + " groups of 10 and " + (p.answer % 10) + " ones make ?"; },
    readKor: function (p) { return "Find " + words(p.answer) + " as a number."; },
    readSino: function (p) { return "What number is \"" + words(p.answer) + "\"? Pick the right number."; },
    nextNum: function (p) { return "What is 1 more than " + (p.answer - 1) + "?"; },
    prevNum: function (p) { return "What is 1 less than " + (p.answer + 1) + "?"; },
    tenMore: function (p) {
      var n = nums(p.text)[0];
      return /큰/.test(p.text) ? "What is 10 more than " + n + "?" : "What is 10 less than " + n + "?";
    },
    seq: function (p) { return "Fill in the missing number: " + blank(p.text).split(" ").join(", "); },
    bigger: function (p) { var list = nums(p.text); return (list.length === 3 ? "Which is largest: " : "Which is bigger: ") + orList(list) + "?"; },
    smaller: function (p) { var list = nums(p.text); return (list.length === 3 ? "Which is smallest: " : "Which is smaller: ") + orList(list) + "?"; },
    hundred: function (p) {
      if (/^99/.test(p.text)) return "What is 1 more than 99?";
      if (/^90/.test(p.text)) return "What is 10 more than 90?";
      return "10 groups of 10 make ?";
    },
    boxes: function (p) { return "You put " + nums(p.text)[0] + " marbles in boxes, 10 in each box. How many boxes are full?"; },
    leftover: function (p) { return "You put " + nums(p.text)[0] + " marbles into groups of 10. How many are left over?"; },
    biggest2: function (p) { var c = nums(p.text).slice(0, 3); return "Number cards: " + c.join(", ") + ". Use 2 cards to make the biggest 2-digit number."; },
    smallest2: function (p) { var c = nums(p.text).slice(0, 3); return "Number cards: " + c.join(", ") + ". Use 2 cards to make the smallest 2-digit number."; },
    evenPick: function (p) { return "Which number is even: " + orList(nums(p.text)) + "?"; },
    oddPick: function (p) { return "Which number is odd: " + orList(nums(p.text)) + "?"; },
    mulGroups: function (p, v) { var n = noun(p.text); return "There are " + v.count + " groups of " + v.size + " " + n + ". How many " + n + " in all?"; },
    mulTimes: function (p, v) { return "What is " + v.count + " times " + v.size + "?"; },
    story3: function (p, v) {
      var a = v.a, b = v.b, t = p.text;
      if (/줄넘기/.test(t)) return "You jumped rope " + a + " times yesterday and " + b + " times today. How many times in all?";
      if (/사과/.test(t)) return "You picked " + a + " apples and " + b + " pears. How many pieces of fruit in all?";
      if (/동화책/.test(t)) return "There are " + a + " storybooks and " + b + " biographies. How many books in all?";
      if (/색종이/.test(t)) return "You had " + a + " sheets of colored paper and used " + b + ". How many sheets are left?";
      if (/쪽/.test(t)) return "A book has " + a + " pages. You read " + b + " pages. How many pages are left?";
      if (/운동장/.test(t)) return "There were " + a + " people on the playground. " + b + " went home. How many people are left?";
      return null;
    },
    divShare: function (p, v) { var n = noun(p.text); return "Share " + (v.count * v.size) + " " + n + " equally among " + v.count + " friends. How many " + (n === "sheets of colored paper" ? "sheets" : n) + " does each friend get?"; },
    divGroups: function (p, v) { var n = noun(p.text); return "Put " + (v.size * v.count) + " " + n + " into groups of " + v.size + ". How many groups are there?"; },
    mul21Story: function (p, v) {
      var a = v.size, b = v.count, t = p.text;
      if (/귤/.test(t)) return "There are " + b + " boxes with " + a + " oranges in each box. How many oranges in all?";
      if (/줄/.test(t)) return a + " kids stand in each row. There are " + b + " rows. How many kids in all?";
      if (/하루/.test(t)) return "You collect " + a + " marbles a day for " + b + " days. How many marbles in all?";
      return null;
    },
    divQuot: function (p, v) { return "What is the quotient of " + (v.size * v.count + v.left) + " ÷ " + v.size + "?"; },
    divRem: function (p, v) { return "What is the remainder of " + (v.size * v.count + v.left) + " ÷ " + v.size + "?"; },
    placeDigit: function (p, v) { return "In " + nums(p.text)[0] + ", which digit is in the " + PLACES4[v.at] + " place?"; },
    bigDigit: function (p, v) {
      var ns = nums(p.text);
      if (/개$/.test(p.text)) return ns[0] + " is how many " + ns[1] + "s?";
      return "In " + ns[0] + ", which digit is in the " + PLACES5[v.at] + " place?";
    },
    fracOf: function (p, v) { return "What is " + v.num + "/" + v.den + " of " + (v.den * v.per) + "?"; },
    fracCount: function (p, v) {
      var t = p.text, d = v.den, b = v.num;
      if (/단위분수/.test(t)) return "The unit fraction with denominator " + d + " is 1/?";
      if (/조각/.test(t)) return "Cut a shape into " + d + " equal pieces. " + b + " pieces is " + b + "/?";
      if (/이면/.test(t)) return b + " pieces of 1/" + d + " make ?/" + d + ".";
      return "How many 1/" + d + " pieces make " + b + "/" + d + "?";
    },
    gcd: function (p) { var n = nums(p.text); return "What is the greatest common factor of " + n[0] + " and " + n[1] + "?"; },
    lcm: function (p) { var n = nums(p.text); return "What is the least common multiple of " + n[0] + " and " + n[1] + "?"; },
    factorCount: function (p) { return "How many factors does " + nums(p.text)[0] + " have?"; },
    average: function (p) { return "What is the average of " + nums(p.text).join(", ") + "?"; },
    percentOf: function (p) { var n = nums(p.text); return "What is " + n[1] + "% of " + n[0] + "?"; },
    ratioShare: function (p) { var n = nums(p.text); return "Share " + n[0] + " in the ratio " + n[1] + " : " + n[2] + ". How much is the " + (/작은/.test(p.text) ? "smaller" : "bigger") + " part?"; },
    percentWhat: function (p) { var n = nums(p.text); return n[1] + " is ?% of " + n[0] + "."; }
  };
  function text(problem) {
    if (!problem) return null;
    var p = problem.raw && problem.raw.type ? problem.raw : problem;
    var type = p.type, v = p.visual || {}, out = null;
    if (typeof p.text !== "string") return null;
    if (BUILD[type]) out = BUILD[type](p, v);
    else if (EQUATION[type] || !HANGUL.test(p.text)) out = HANGUL.test(p.text) ? null : blank(p.text);
    if (typeof out !== "string" || !out || HANGUL.test(out) || out.indexOf("□") >= 0) return null;
    return out;
  }
  function explain(problem) {
    var display = text(problem), m = display && display.match(/^\s*(\d+)\s*([+\-−×*÷/])\s*(\d+)\s*(?:=\s*\?)?\s*$/);
    if (!m) return null;
    var a = +m[1], b = +m[3], op = m[2], n = Number(problem.answer);
    if (a > 1000 || b > 1000) return null;
    if (op === "+" && a + b === n) return "Start at " + a + ". Count on " + b + ".";
    if ((op === "−" || op === "-") && a - b === n) return "Start at " + a + ". Count back " + b + ".";
    if ((op === "×" || op === "*") && a * b === n) return "Think of " + a + " equal groups of " + b + ".";
    if ((op === "÷" || op === "/") && b > 0 && a / b === n) return "Share " + a + " into " + b + " equal groups.";
    return null;
  }
  var api = { text: text, explain: explain, words: words, NOUNS: NOUNS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.QuizEN = api;
})(typeof window !== "undefined" ? window : globalThis);
