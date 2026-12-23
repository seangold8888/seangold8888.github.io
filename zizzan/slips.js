/* 12-23 Common slips for the parent report. Each first wrong pick is kept with its answer row (w). A pick counts only when
   it matches exactly ONE known slip for that sum, so a number that could mean two things is left out. It says what the
   picked number looks like, never why the child picked it. */
(() => {
  const swap = n => n > 9 && n < 100 ? (n % 10) * 10 + Math.floor(n / 10) : -1;
  function kind(q, w) {
    const m = /^\s*(\d{1,3})\s*([+\-−×÷])\s*(\d{1,3})\s*(?:=\s*[?□]?)?\s*$/.exec(String(q || ""));
    if (!m || !Number.isSafeInteger(w) || w < 0) return null;
    const a = +m[1], b = +m[3], op = m[2] === "-" ? "−" : m[2];
    const ans = op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : a / b;
    if (!Number.isSafeInteger(ans) || ans < 0 || ans === w) return null;
    const found = new Set(), ones = a % 10 + b % 10 > 9;
    if (op === "+") {
      if (ans - w === 10 && ones || ans - w === 100 && Math.floor(a / 10) % 10 + Math.floor(b / 10) % 10 + (ones ? 1 : 0) > 9) found.add("carry");
      if (w === Math.abs(a - b)) found.add("sign");
    }
    if (op === "−") {
      // 42 − 17 as 35 (the ten was not taken) and 61 − 28 as 47 (the small ones digit taken from the big one).
      if (a % 10 < b % 10 && (w - ans === 10 || w === Math.floor(a / 10) * 10 - Math.floor(b / 10) * 10 + b % 10 - a % 10)) found.add("borrow");
      if (w === a + b) found.add("sign");
    }
    if (op === "×") {
      if (a > 1 && b > 1 && [a, b].includes(Math.abs(w - ans))) found.add("group");
      if (w === a + b) found.add("sign");
    }
    if (op === "÷" && Math.abs(w - ans) === 1) found.add("group");
    if ((op === "+" || op === "−") && Math.abs(w - ans) === 1) found.add("count");
    if (swap(ans) === w) found.add("swap");
    return found.size === 1 ? { kind: [...found][0], sum: `${a} ${op} ${b}`, answer: ans, pick: w } : null;
  }
  const TEXT = {
    carry: ["받아올린 수를 빠뜨린 답", "Left out the carry", "일의 자리를 먼저 더하고, 10이 되면 십의 자리 위에 작은 1을 쓰게 해 보세요.", "Add the ones first. When they make ten, write a small 1 above the tens."],
    borrow: ["받아내림을 빠뜨린 답", "Missed the borrow", "동전으로 해 보세요. 10원짜리 하나를 1원 열 개로 바꾼 뒤에 빼요.", "Try it with coins. Swap one ten for ten ones, then take away."],
    sign: ["다른 기호로 계산한 답", "Used a different sign", "풀기 전에 기호를 소리 내어 읽게 해 보세요.", "Ask your child to read the sign aloud before solving."],
    group: ["한 묶음 더 세거나 덜 센 답", "One group too many or too few", "물건을 같은 수씩 묶어 놓고 묶음 수를 함께 세어 보세요.", "Lay out equal groups and count the groups together."],
    count: ["하나 더 세거나 덜 센 답", "Off by one", "시작하는 수는 빼고 다음 수부터 세게 해 보세요. 8 + 3은 9, 10, 11이에요.", "Start counting from the next number. For 8 + 3, say 9, 10, 11."],
    swap: ["십의 자리와 일의 자리가 바뀐 답", "Tens and ones swapped", "답을 “몇십 몇”으로 소리 내어 읽게 해 보세요.", "Ask your child to say the answer as tens and ones."],
  };
  // The newest 20 first wrong picks. A slip is shown from its second time, at most three kinds.
  function list(rows, ko) {
    const picks = (Array.isArray(rows) ? rows : []).filter(r => r && r.ok === 0 && Number.isSafeInteger(r.w)).slice(-20), by = {};
    for (const r of picks) { const s = kind(r.q, r.w); if (s) (by[s.kind] ||= []).push(s); }
    return Object.entries(by).filter(([, a]) => a.length > 1).sort((x, y) => y[1].length - x[1].length).slice(0, 3)
      .map(([k, a]) => ({ kind: k, n: a.length, of: picks.length, last: a[a.length - 1], name: TEXT[k][ko ? 0 : 1], help: TEXT[k][ko ? 2 : 3] }));
  }
  const times = (s, ko) => ko ? s.n + "번" : s.n + " times";
  // The parent report's own section, and the one-line version for the summary on top.
  function html(rows, ko, esc) {
    const found = list(rows, ko);
    return found.length ? "<h3>" + (ko ? "자주 나오는 실수" : "Common slips") + '</h3><div class="rslip" data-noko>' + found.map(s =>
      "<div><b>" + esc(s.name) + "<small>" + times(s, ko) + "</small></b><p>" + (ko ? "예: " : "For example, ") + "<em>" + esc(s.last.sum) + "</em>" +
      (ko ? "에서 " + s.last.pick + " 선택 · 정답 " + s.last.answer : ": picked " + s.last.pick + ", answer " + s.last.answer) + "</p><p>" + esc(s.help) + "</p></div>").join("") +
      '</div><p class="rnote" data-noko>' + (ko ? "최근에 처음 고른 오답 " + found[0].of + "개에서 같은 모양이 두 번 이상 나온 것만 보여 줘요." :
        "From the last " + found[0].of + " first wrong picks. A slip shows after it happens twice.") + "</p>" : "";
  }
  function top(rows, ko) { const s = list(rows, ko)[0]; return s ? s.name + " (" + times(s, ko) + ")" : ""; }
  window.ZSlips = { kind, list, html, top };
})();
