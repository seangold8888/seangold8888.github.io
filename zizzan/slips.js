/* Parent report: group matching first picks by the calculation worth checking.
   A number can come from different strategies. Only describe the observable pattern. */
(() => {
  const swap = n => n > 9 && n < 100 ? (n % 10) * 10 + Math.floor(n / 10) : -1;
  const tens = n => Math.floor(n / 10) % 10;
  const operation = { "+": "add", "−": "sub", "×": "mul", "÷": "div" };
  // An observed answer is still useful after a verified correction, even when no pattern fits.
  function choice(q, w, k) {
    if (typeof q !== "string" || q.length > 40 || !Number.isSafeInteger(w) || w < 0 || w > 9999) return null;
    const m = /^\s*(\d{1,3})\s*([+\-−×÷])\s*(\d{1,3})\s*(?:=\s*[?□]?)?\s*$/.exec(q);
    if (!m) return null;
    const a = +m[1], b = +m[3], op = m[2] === "-" ? "−" : m[2];
    if (k !== undefined && k !== operation[op]) return null;
    const ans = op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : a / b;
    if (!Number.isSafeInteger(ans) || ans < 0 || ans > 9999 || ans === w) return null;
    const observed = { sum: `${a} ${op} ${b}`, answer: ans, pick: w };
    const found = new Set();
    if (op === "+") {
      // No thousands prompt here. 500 + 500 → 0 could also match subtraction.
      if (ans - w === 1000) return observed;
      const carry = a % 10 + b % 10 > 9;
      if (ans - w === 10 && carry || ans - w === 100 && tens(a) + tens(b) + Number(carry) > 9) found.add("carry");
      if (w === Math.abs(a - b)) found.add("sign");
    }
    if (op === "−") {
      // 52 − 27 → 35 fits two strategies. Both call for checking the same exchange.
      // 403 − 156 → 353 matches all three absolute column differences.
      const gap = b % 10 - a % 10, borrow = gap > 0;
      const columns = (Math.floor(a / 100) - Math.floor(b / 100)) * 100 + Math.abs(tens(a) - tens(b)) * 10 + Math.abs(gap);
      const checkOnes = borrow && (w - ans === 10 || w - ans === 2 * gap || w === columns);
      const checkTens = tens(a) - Number(borrow) < tens(b) && (w - ans === 100 || w === columns);
      if (checkOnes || checkTens) found.add("borrow");
      if (w === a + b) found.add("sign");
    }
    if (op === "×") {
      if (a > 1 && b > 1 && [a, b].includes(Math.abs(w - ans))) found.add("group");
      if (w === a + b) found.add("sign");
    }
    if (op === "÷" && Math.abs(w - ans) === 1) found.add("group");
    if ((op === "+" || op === "−") && Math.abs(w - ans) === 1) found.add("count");
    if (w >= 10 && swap(ans) === w) found.add("swap");
    return found.size === 1 ? { kind: [...found][0], ...observed } : observed;
  }
  function kind(q, w, k) {
    const s = choice(q, w, k);
    return s?.kind ? s : null;
  }
  const TEXT = {
    carry: ["받아올림이 있는 덧셈", "Addition with regrouping"],
    borrow: ["받아내림이 있는 뺄셈", "Subtraction with regrouping"],
    sign: ["다른 연산의 결과와 같은 답", "Matches a different operation"],
    group: ["한 묶음 차이", "One group apart"],
    count: ["정답과 1 차이", "One away from the answer"],
    swap: ["십의 자리와 일의 자리가 바뀐 답", "Tens and ones swapped"],
  };
  // A question to ask aloud, based only on the verified expression and pick.
  function question(s, ko) {
    if (!s) return "";
    const [left, op, right] = s.sum.split(" "), a = +left, b = +right;
    if (s.kind === "carry") {
      if (s.answer - s.pick === 10) {
        const ones = a % 10 + " + " + b % 10;
        return ko ? ones + "에서 생긴 십 한 묶음은 어디에 더할까?" : "Where does the new ten from " + ones + " go?";
      }
      const parts = tens(a) + " + " + tens(b) + (a % 10 + b % 10 > 9 ? " + 1" : "");
      return ko ? "십의 자리 계산(" + parts + ")에서 백이 몇 개 생길까?" : "Adding " + parts + " in the tens column, how many hundreds do you make?";
    }
    if (s.kind === "borrow") {
      if (!tens(a) || a % 10 >= b % 10 || s.pick - s.answer === 100)
        return ko ? a + "에서 100짜리 하나를 풀면 10짜리는 모두 몇 묶음일까?" : "In " + a + ", how many tens will you have after trading one hundred for tens?";
      return ko ? a + "에서 10짜리 묶음 하나를 풀면 십의 자리는 몇이 될까?" : "In " + a + ", what is the tens digit after trading one ten for ten ones?";
    }
    if (s.kind === "sign") return ko ? "두 수 사이의 기호를 읽고 어떤 셈인지 말해 줄래?" : "Can you read the sign between the numbers and tell me what to do?";
    if (s.kind === "group") {
      if (op === "÷") return ko ? a + "개를 " + b + "개씩 묶으면 몇 묶음이 될까?" : "How many groups of " + b + " can you make with " + a + " objects?";
      const size = Math.abs(s.pick - s.answer), n = size === a ? b : a;
      return ko ? size + "개씩 " + n + "묶음을 놓으면 모두 몇 개일까?" : "How many objects are in " + n + " groups of " + size + "?";
    }
    if (s.kind === "count") return ko ? a + "에서 " + (op === "+" ? "앞으로 " : "뒤로 ") + b + "칸 가면 어디에 도착할까?"
      : "Starting at " + a + ", where do you land if you move " + (op === "+" ? "forward " : "back ") + b + (b === 1 ? " step?" : " steps?");
    return ko ? "답을 말로 먼저 읽으면 십의 자리와 일의 자리에 어떤 숫자를 쓸까?" : "If you say the number aloud, which digits belong in the tens and ones places?";
  }
  function coach(q, w, ko) { return question(kind(q, w), ko); }
  // The newest 20 first wrong picks. A slip is shown from its second time, at most three kinds.
  function list(rows, ko) {
    const picks = (Array.isArray(rows) ? rows : []).filter(r => r && r.ok === 0 && Number.isSafeInteger(r.w) && r.w >= 0 && r.w <= 9999).slice(-20), by = {};
    for (const r of picks) { const s = kind(r.q, r.w, r.k); if (s) (by[s.kind] ||= []).push(s); }
    return Object.entries(by).filter(([, a]) => a.length > 1).sort((x, y) => y[1].length - x[1].length).slice(0, 3)
      .map(([k, a]) => ({ kind: k, n: a.length, of: picks.length, last: a[a.length - 1], name: TEXT[k][ko ? 0 : 1], help: question(a[a.length - 1], ko) }));
  }
  const times = (s, ko) => ko ? s.n + "번" : s.n + " times";
  // The parent report's own section, and the one-line version for the summary on top.
  function html(rows, ko, esc) {
    const found = list(rows, ko);
    return found.length ? "<h3>" + (ko ? "반복해서 나온 오답 유형" : "Patterns in first answers") + '</h3><div class="rslip" data-noko>' + found.map(s =>
      "<div><b>" + esc(s.name) + "<small>" + times(s, ko) + "</small></b><p>" + (ko ? "예: " : "For example, ") + "<em>" + esc(s.last.sum) + "</em>" +
      (ko ? "에서 " + s.last.pick + " 선택 · 정답 " + s.last.answer : ": picked " + s.last.pick + ", answer " + s.last.answer) + "</p><p>" + esc(s.help) + "</p></div>").join("") +
      '</div><p class="rnote" data-noko>' + (ko ? "최근에 처음 고른 오답 " + found[0].of + "개에서 같은 특징이 두 번 이상 보일 때만 알려 드려요." :
        "From the last " + found[0].of + " first wrong picks. Only patterns seen at least twice are shown.") + "</p>" : "";
  }
  function top(rows, ko) { const s = list(rows, ko)[0]; return s ? s.name + " (" + times(s, ko) + ")" : ""; }
  window.ZSlips = { choice, kind, list, html, top, coach };
})();
