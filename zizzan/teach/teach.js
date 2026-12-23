/* 12-23 "I'm the teacher" (Neon wide -> Astra and Fable agreed): the pup shows its own column sum and asks if it is right.
   The child says right or wrong, taps the place that slipped, and gives the digit that mends it. About 25 seconds, no score.
   Offered once a day by the lounge's one big button, and only for a slip the child has just grown out of (slips.js), or a
   kind of sum that is going well. Nothing here is written to zizzan:log: checking a pup is not a test of the child.
   A wrong sum never leaves the screen unmended, however the child leaves. */
(() => {
  "use strict";
  const KEY = "zizzan:teach:v1", KINDS = ["carry", "borrow", "count", "swap"];
  const day = (d = new Date()) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  const tens = n => Math.floor(n / 10), ones = n => n % 10;
  const parse = q => {
    const m = /^\s*(\d{2})\s*([+\-−])\s*(\d{1,2})\s*(?:=\s*[?□]?)?\s*$/.exec(String(q || ""));
    if (!m) return null;
    const a = +m[1], b = +m[3], op = m[2] === "+" ? "+" : "−", ans = op === "+" ? a + b : a - b;
    return ans < 10 || ans > 99 ? null : { a, b, op, ans };
  };
  const crosses = s => s.op === "+" ? ones(s.a) + ones(s.b) > 9 : ones(s.a) < ones(s.b);
  // Is this a sum in which that slip can happen?
  const fits = (kind, s) => kind === "carry" ? s.op === "+" && crosses(s) : kind === "borrow" ? s.op === "−" && crosses(s) :
    !crosses(s) && (kind === "count" || tens(s.ans) !== ones(s.ans) && ones(s.ans) > 0);

  /* Which slip is the child ready to teach? The newest sum of that kind was right first try, and it was missed that way
     before, or it has gone right three times in the last five. */
  function ready(rows, last, now = new Date()) {
    const old = new Date(now); old.setDate(old.getDate() - 14);
    const list = (Array.isArray(rows) ? rows : []).slice(-200).filter(r => {
      const m = r && (r.ok === 0 || r.ok === 1) && /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(r.d);
      if (!m) return false;
      const d = new Date(+m[1], m[2] - 1, +m[3]); return d >= old && d <= now;
    });
    const found = [];
    for (const kind of KINDS) {
      const mine = list.map(r => ({ r, s: parse(r.q) })).filter(x => x.s && fits(kind, x.s)), end = mine[mine.length - 1];
      if (!end || end.r.ok !== 1) continue;
      const slips = mine.filter(x => x.r.ok === 0 && window.ZSlips?.kind(x.r.q, x.r.w)?.kind === kind).length;
      if (slips || mine.slice(-5).filter(x => x.r.ok === 1).length > 2) found.push({ kind, slips, op: end.s.op, two: end.s.b > 9 });
    }
    // A slip that was really made comes first; the kind taught last time goes to the back.
    return found.sort((x, y) => (x.kind === last) - (y.kind === last) || y.slips - x.slips)[0] || null;
  }

  function make(want, good, rnd = Math.random) {
    const pick = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1)), { kind } = want;
    for (let i = 0; i < 4000; i++) {
      const op = kind === "carry" ? "+" : kind === "borrow" ? "−" : want.op;
      const a = pick(op === "+" ? 12 : 22, 89), b = want.two ? pick(11, 69) : pick(2, 9), ans = op === "+" ? a + b : a - b;
      const s = { a, b, op, ans };
      if (ans < 12 || ans > 98 || a === b || !fits(kind, s)) continue;
      const wrong = kind === "carry" ? ans - 10 : kind === "borrow" ? ans + 10 : kind === "swap" ? ones(ans) * 10 + tens(ans) : ans + (rnd() < .5 ? -1 : 1);
      if (wrong < 10 || wrong > 99 || kind === "count" && tens(wrong) !== tens(ans)) continue;
      if (window.ZSlips.kind(a + " " + op + " " + b, wrong)?.kind !== kind) continue;   // the planted slip must read as exactly this one
      const cell = { carry: "mark", borrow: "mark", count: "ones", swap: "tens" }[kind];
      const right = kind === "carry" ? 1 : kind === "borrow" ? tens(a) - 1 : kind === "count" ? ones(ans) : tens(ans);
      const near = kind === "carry" ? [ones(ans) === 1 ? 2 : ones(ans), ones(a) + ones(b)] : kind === "borrow" ? [right + 1, right + 2] :
        kind === "count" ? [ones(wrong), ones(ans) * 2 - ones(wrong)] : [ones(ans), right + 1 === ones(ans) ? right + 2 : right + 1];
      const choices = [right, ...near.map(n => n < 0 ? n + 4 : kind !== "carry" && n > 9 ? n - 4 : n)];
      if (new Set(choices).size !== 3) continue;
      return { kind, a, b, op, ans, wrong, good: !!good, cell, right, choices: choices.sort((x, y) => x - y),
        where: kind === "count" ? ["ones"] : kind === "swap" ? ["tens", "ones"] : ["tens"] };
    }
    return null;
  }

  const api = window.ZTeach = { ready, make, parse, due: () => null };
  if (!window.HTMLDialogElement || !document.body) return;

  /* ---------- the board ---------- */
  const ko = () => document.documentElement.lang === "ko", t = (en, kr) => ko() ? kr : en;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  function load() { let s; try { s = JSON.parse(read(KEY)); } catch {} return s && typeof s === "object" && !Array.isArray(s) ? s : {}; }
  const count = s => Number.isSafeInteger(s.n) && s.n > 0 ? s.n : 0;
  const box = document.createElement("dialog");
  box.id = "teach"; box.setAttribute("aria-labelledby", "teTitle"); box.setAttribute("data-noko", "");
  box.innerHTML = '<header><button type="button" class="te-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg></button><h2 id="teTitle" tabindex="-1" autofocus></h2></header>' +
    '<div class="te-view"><p class="te-say" role="status" aria-live="polite"></p><div class="te-board" role="group"></div><img class="te-pup" alt=""></div><div class="te-desk"></div>';
  document.body.append(box);
  const q = s => box.querySelector(s), board = q(".te-board"), desk = q(".te-desk"), say = q(".te-say"), img = q(".te-pup");
  let g = null, timer = 0;

  const clips = {};
  function sound(file, vol = .5) {
    if (read("zizzan:sound") === "0") return;
    try { const a = (clips[file] ||= new Audio("time-defenders/sfx/" + file + ".mp3")).cloneNode(); a.volume = vol; a.play().catch(() => {}); } catch {}
  }
  const tell = (s, mood = "") => { say.textContent = s; say.className = "te-say " + mood; };
  const part = (s, place) => { const f = place === "ones" ? ones : tens; return f(s.a) + (s.op === "−" ? " − " : " + ") + f(s.b); };

  // The working is drawn as a child writes it: small digits above, the sum, a line, the answer.
  function draw() {
    const { p, fixed, step } = g, done = fixed || p.good, shown = done ? p.ans : p.wrong, up = crosses(p), add = p.op === "+";
    const cell = (cls, s) => `<span class="${cls}">${s}</span>`;
    const mark = up && add ? (done ? 1 : "") : up && done ? tens(p.a) - 1 : "";
    const open = step === "fix" ? p.cell : "", slip = !done && step === "fix";
    // Once the slip is found, the pup's wrong digits are crossed out: a wrong sum never stands there looking true.
    const off = place => slip && open !== place && (place === "ones" ? ones(p.wrong) !== ones(p.ans) : tens(p.wrong) !== tens(p.ans)) ? " off" : "";
    board.innerHTML = `<p class="te-whose">${step === "done" ? p.good ? t("Right!", "맞았어요!") : t("Fixed!", "고쳤어요!") : t(g.pup.name + "'s try", g.pup.name + "의 풀이")}</p><div class="te-sum${step === "find" ? " find" : ""}" aria-hidden="true">` +
      cell("te-m t" + (open === "mark" ? " open" : ""), open === "mark" ? "?" : mark) + cell("te-m o", up && !add ? ones(p.a) + 10 : "") +
      cell("t" + (up && !add && (done || open === "mark") ? " cut" : ""), tens(p.a)) + cell("o" + (up && !add ? " cut" : ""), ones(p.a)) +
      cell("te-op", p.op) + cell("t", tens(p.b) || "") + cell("o", ones(p.b)) + '<i></i>' +
      cell("te-a t" + (open === "tens" ? " open" : done && step !== "ask" ? " yes" : off("tens")), open === "tens" ? "?" : tens(shown)) +
      cell("te-a o" + (open === "ones" ? " open" : done && step !== "ask" ? " yes" : off("ones")), open === "ones" ? "?" : ones(shown)) + "</div>";
    board.setAttribute("aria-label", step === "ask" || step === "find" ? t(g.pup.name + "'s work: ", g.pup.name + "의 풀이: ") + p.a + " " + p.op + " " + p.b + " = " + shown : p.a + " " + p.op + " " + p.b);
    if (step === "find") for (const place of ["tens", "ones"]) {
      const b = document.createElement("button"); b.type = "button"; b.className = "te-zone " + place; b.dataset.place = place;
      b.setAttribute("aria-label", t(place === "tens" ? "The tens place" : "The ones place", place === "tens" ? "십의 자리" : "일의 자리"));
      board.lastChild.append(b);
    }
    board.lastChild.toggleAttribute("aria-hidden", step !== "find");
    if (step !== "find") board.lastChild.setAttribute("aria-hidden", "true");
  }
  function buttons(list, cls = "") {
    desk.className = "te-desk " + cls;
    desk.replaceChildren(...list.map(([label, value, look = ""]) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.dataset.v = value; b.className = look; return b;
    }));
  }
  function start(want) {
    const s = load(), good = count(s) > 0 && Math.random() < 1 / 3;   // the first one always has a slip to find
    const p = make(want, good); if (!p) return false;
    g = { p, step: "ask", tries: 0, fixed: false, pup: window.ZBridge.pup(), s };
    img.src = g.pup.sit; q("h2").textContent = t("I'm the teacher", "내가 선생님"); q(".te-x").setAttribute("aria-label", t("Close", "닫기"));
    draw(); tell(t("Teacher, is this right?", "선생님, 이거 맞아요?"));
    buttons([[t("Right", "맞아요"), "right", "yes"], [t("Wrong", "틀려요"), "wrong", "no"]]);
    return true;
  }
  function judge(v) {
    const { p } = g, add = p.op === "+";
    if (p.good) {   // nothing to mend: say why it is right, whichever button was pressed
      const why = crosses(p) ? add ? t(`${part(p, "ones")} = ${ones(p.a) + ones(p.b)}, so one ten goes up.`, `${part(p, "ones")} = ${ones(p.a) + ones(p.b)}이라서 십을 하나 올렸어요.`) :
        t(`I borrowed a ten: ${ones(p.a) + 10} − ${ones(p.b)} = ${ones(p.ans)}.`, `십을 하나 빌려서 ${ones(p.a) + 10} − ${ones(p.b)} = ${ones(p.ans)}이에요.`) :
        t(`Ones: ${part(p, "ones")} = ${ones(p.ans)}. Tens match too.`, `일의 자리는 ${part(p, "ones")} = ${ones(p.ans)}, 십의 자리도 맞아요.`);
      return finish((v === "right" ? t("Yes, it's right! ", "딩동댕! ") : t("This one is right. ", "이건 맞는 풀이예요. ")) + why);
    }
    g.step = "find"; g.tries = v === "right" ? 1 : 0; draw(); buttons([[t("Tens", "십의 자리"), "tens"], [t("Ones", "일의 자리"), "ones"]]);
    tell(v === "right" ? t("Hmm, something slipped. Check each place with me!", "음, 어딘가 틀렸어요. 한\u00a0자리씩 같이 봐 주세요!") : t("Oh! Where did I slip? Tap the place.", "앗! 어느 자리가 틀렸어요?"));
    sound("tap1", .4); if (g.keys) desk.firstChild.focus({ preventScroll: true });
  }
  function find(place) {
    const { p } = g;
    if (!p.where.includes(place)) {
      g.tries++; sound("no1", .3);
      const n = place === "ones" ? ones(p.a) + (p.op === "+" ? ones(p.b) : -ones(p.b)) + (p.op === "−" && crosses(p) ? 10 : 0) : tens(p.ans);
      const sum = place === "ones" && p.op === "−" && crosses(p) ? ones(p.a) + 10 + " − " + ones(p.b) : part(p, place);
      tell(t(`${sum} = ${n}. That place is fine. Look at the other one!`, `${sum} = ${n}. 여기는 맞아요. 다른 자리를 봐 주세요!`), "no");
      board.querySelector(".te-zone:not(." + place + ")").classList.add("glow"); return;
    }
    g.step = "fix"; g.tries = 0; sound("tap1", .4); draw(); ask();
    buttons(p.choices.map(n => [n, n]), "three"); if (g.keys) desk.firstChild.focus({ preventScroll: true });
  }
  function ask() {
    const { p } = g, s = ones(p.a) + ones(p.b);
    tell(p.kind === "carry" ? t(`${part(p, "ones")} = ${s}. How many tens go up?`, `${part(p, "ones")} = ${s}. 십의 자리로 몇을 올려요?`) :
      p.kind === "borrow" ? t(`I borrowed a ten from ${tens(p.a)}. What is left there?`, `${tens(p.a)}에서 십을 하나 빌렸어요. 이제 몇이 남아요?`) :
      p.kind === "count" ? t(`What is ${part(p, "ones")}?`, `${part(p, "ones")}은 얼마예요?`) :
      t(`What goes in the tens place? ${part(p, "tens")}`, `십의 자리에는 뭐가 와요? ${part(p, "tens")}`));
  }
  function mend(n, b) {
    const { p } = g;
    if (n !== p.right) {
      g.tries++; sound("no1", .3); b.disabled = true; b.classList.add("off");
      tell(p.kind === "carry" ? t(`${ones(p.a) + ones(p.b)} is one ten and ${ones(p.ans)}. Try again!`, `${ones(p.a) + ones(p.b)}은 십 하나와 ${ones(p.ans)}이에요. 다시 알려 주세요!`) :
        p.kind === "borrow" ? t(`Take one away from ${tens(p.a)}.`, `${tens(p.a)}에서 하나를 빼면 돼요.`) :
        t("Count it once more with me!", "저랑 한 번 더 세어 봐요!"), "no");
      if (g.keys) desk.querySelector("button:enabled").focus({ preventScroll: true });
      return;
    }
    const up = p.kind === "carry" ? 1 : 0, sum = p.kind === "borrow" ? tens(p.a) - 1 + (tens(p.b) ? " − " + tens(p.b) : "") : tens(p.a) + (tens(p.b) ? " + " + tens(p.b) : "") + (up ? " + 1" : "");
    finish((p.kind === "carry" || p.kind === "borrow" && tens(p.b) ? sum + " = " + tens(p.ans) + ". " : "") + t(`Aha! It's ${p.ans}!`, `아하! 답은 ${p.ans}!`));
  }
  function save() {
    if (g.saved) return; g.saved = true;
    const s = g.s; s.d = day(); s.kind = g.p.kind; if (g.thanked) s.n = count(s) + 1;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }
  function finish(text) {
    g.fixed = true; g.step = "done"; g.thanked = true; save(); draw(); img.src = g.pup.happy; box.classList.add("happy");
    tell(text, "yes"); sound("win1"); try { window.PupSounds?.bark(g.pup.id, { volume: .5 }); } catch {}
    const n = count(g.s);
    buttons([[t("Good job, " + g.pup.name + "!", "잘했어, " + g.pup.name + "!"), "bye", "main"]], "one");
    const p = document.createElement("p"); p.textContent = n > 1 ? t(`Thank you, teacher! You have helped ${n} times.`, `고마워요, 선생님! 벌써 ${n}번째 가르쳐 줬어요.`) : t("Thank you, teacher!", "고마워요, 선생님!");
    desk.prepend(p); desk.querySelector("button").focus({ preventScroll: true });
  }
  // Leaving early: the board is mended first, so the wrong sum is never the last thing seen.
  function leave() {
    if (!g || g.step === "done" || g.p.good) return box.close();
    g.fixed = true; g.step = "done"; save(); draw(); buttons([]);
    tell(t(`It's ${g.p.ans}! See you next time.`, `답은 ${g.p.ans}이에요! 다음에 또 봐요.`), "yes");
    clearTimeout(timer); timer = setTimeout(() => box.close(), calm.matches ? 2200 : 1800);
  }
  box.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || !g) return;
    g.keys = e.detail === 0;
    if (b.classList.contains("te-x")) return leave();
    if (b.dataset.place) return find(b.dataset.place);
    if (b.dataset.v === "bye") return box.close();
    if (g.step === "ask") return judge(b.dataset.v);
    if (g.step === "find") return find(b.dataset.v);
    if (g.step === "fix") mend(+b.dataset.v, b);
  });
  box.addEventListener("cancel", e => { e.preventDefault(); leave(); });
  box.addEventListener("close", () => {
    if (box.open) return;
    clearTimeout(timer); if (g) save(); g = null; box.classList.remove("happy"); document.dispatchEvent(new CustomEvent("teachdone"));
  });

  api.due = () => {
    const s = load(); if (s.d === day() || !window.ZBridge) return null;
    if (Number(read("zizzan:level")) > 17) return null;   // past two-digit sums (fractions and up) this would feel like a baby game
    let rows; try { rows = JSON.parse(read("zizzan:log")); } catch {}
    const only = (read("zizzan:ops") || "").split(",").filter(k => /^(add|sub|mul|div)$/.test(k)), want = ready(rows, s.kind);
    return want && (!only.length || only.includes(want.op === "+" ? "add" : "sub")) ? want : null;
  };
  api.open = () => { const want = api.due(); if (!want || box.open || !start(want)) return false; box.showModal(); return true; };
  api.round = () => g;   // read by the browser test
})();
