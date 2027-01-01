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
  function ready(rows, last, now = new Date(), ops = ["+", "−"]) {
    const today = dateNumber(day(now));
    const list = (Array.isArray(rows) ? rows : []).slice(-200).filter(r => {
      if (!r || r.helped || r.moved === false || (r.ok !== 0 && r.ok !== 1)) return false;
      const age = today - dateNumber(r.d);
      return age >= 0 && age < 14;
    });
    // Count and swap can span both operations. Rank only work the child may practise.
    const sums = list.map(r => ({ r, s: parse(r.q) })).filter(x => x.s && ops.includes(x.s.op));
    // A correct addition cannot clear a subtraction slip. Prefer the most recent operation on a tie.
    const recent = new Set(sums.map(x => x.s.op).reverse()), found = [];
    for (const kind of KINDS) for (const op of recent) {
      const mine = sums.filter(x => x.s.op === op && fits(kind, x.s)), end = mine[mine.length - 1];
      if (!end || end.r.ok !== 1) continue;
      const slips = mine.filter(x => x.r.ok === 0 && window.ZSlips?.kind(x.r.q, x.r.w)?.kind === kind).length;
      if (slips || mine.slice(-5).filter(x => x.r.ok === 1).length > 2) found.push({ kind, slips, op, two: end.s.b > 9 });
    }
    // A slip that was really made comes first; the kind taught last time goes to the back.
    return found.sort((x, y) => (x.kind === last) - (y.kind === last) || y.slips - x.slips)[0] || null;
  }

  const slip = (kind, ans) => kind === "carry" ? ans - 10 : kind === "borrow" ? ans + 10 : ones(ans) * 10 + tens(ans);

  // Number Fetch already offers near misses. Give it the other teachable choices when the curriculum has none.
  function choices({ q, op, type, a }) {
    const kind = { carry2: "carry", borrow2: "borrow", twoOne: "swap", twoTwo: "swap" }[type];
    if (!kind || !Number.isInteger(a) || a < 10 || a > 99) return;
    const pick = slip(kind, a), observed = window.ZSlips?.kind(q, pick, op);
    if (pick >= 10 && pick <= 99 && observed?.kind === kind && observed.answer === a) return [pick];
  }

  function shuffle(choices, rnd) {
    for (let k = choices.length - 1; k > 0; --k) {
      const j = Math.floor(rnd() * (k + 1));
      [choices[k], choices[j]] = [choices[j], choices[k]];
    }
  }

  // The stored delivery uses this same sum generator. Board-only draws happen later.
  function makeSum(want, good, rnd) {
    const pick = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1)), { kind } = want;
    for (let i = 0; i < 4000; i++) {
      const op = kind === "carry" ? "+" : kind === "borrow" ? "−" : want.op;
      const a = pick(op === "+" ? 12 : 22, 89), b = want.two ? pick(11, 69) : pick(2, 9), ans = op === "+" ? a + b : a - b;
      const s = { a, b, op, ans };
      if (ans < 12 || ans > 98 || a === b || !fits(kind, s)) continue;
      const wrong = kind === "count" ? ans + (rnd() < .5 ? -1 : 1) : slip(kind, ans);
      if (wrong < 10 || wrong > 99 || kind === "count" && tens(wrong) !== tens(ans)) continue;
      if (window.ZSlips.kind(a + " " + op + " " + b, wrong)?.kind !== kind) continue;   // the planted slip must read as exactly this one
      const cell = { carry: "mark", borrow: "mark", count: "ones", swap: "tens" }[kind];
      const right = kind === "carry" ? 1 : kind === "borrow" ? tens(a) - 1 : kind === "count" ? ones(ans) : tens(ans);
      const choices = [right];
      if (kind === "carry") choices.push(ones(ans) === 1 ? 2 : ones(ans), ones(a) + ones(b));
      if (kind === "swap") {
        const near = right + 1 === ones(ans) ? right + 2 : right + 1;
        choices.push(ones(ans), near > 9 ? near - 4 : near);
        if (new Set(choices).size !== 3) continue;
      }
      return { kind, a, b, op, ans, wrong, good: !!good, cell, right, choices,
        where: kind === "count" ? ["ones"] : kind === "swap" ? ["tens", "ones"] : ["tens"] };
    }
    return null;
  }

  function make(want, good, rnd = Math.random) {
    const p = makeSum(want, good, rnd);
    if (!p) return null;
    if (p.kind === "borrow" || p.kind === "count") {
      // Keep the pup's counting slip. Vary the other digit so neither the
      // smallest nor the middle button gives away the answer on every board.
      const n = p.right, step = p.kind === "count" ? p.wrong - p.ans : rnd() < .5 ? -1 : 1;
      const near = [n - step, n + 2 * step].filter(d => d >= 0 && d <= 9);
      p.choices.push(n + step, near[Math.floor(rnd() * near.length)]);
    }
    shuffle(p.choices, rnd);   // Once per board. A retry keeps every number in place.
    return p;
  }

  // Keep the original string for the final comparison. A lesson must not undo a reset in another tab.
  function load() {
    let raw;
    try { raw = localStorage.getItem(KEY); } catch { return null; }
    try {
      const s = raw === null ? {} : JSON.parse(raw);
      if (s && typeof s === "object" && !Array.isArray(s)) return { raw, s };
    } catch {}
    return { raw, s: {}, damaged: true };
  }
  function store(snapshot) {
    try {
      if (!snapshot || localStorage.getItem(KEY) !== snapshot.raw) return false;
      if (snapshot.damaged && !window.ZActivityProgress?.preserve?.(KEY, snapshot.raw)) return false;
      const value = JSON.stringify(snapshot.s);
      localStorage.setItem(KEY, value);
      return localStorage.getItem(KEY) === value;
    } catch { return false; }
  }
  function current() { try { return window.ZMyPup?.current(); } catch {} }
  // Restoring another child’s save may keep the breed and replace the adoption.
  // Compare fixed adoption details in memory only. Growth can change while the lesson is open.
  const adoption = id => Number.isInteger(id) && id >= 0 && id < 4 ? window.ZMyPup?.state?.()?.pups?.[id] : undefined;
  const ownerKey = pet => JSON.stringify([
    typeof pet?.name === "string" ? pet.name : null,
    Number.isInteger(pet?.base) ? pet.base : null, Number.isInteger(pet?.start) ? pet.start : null
  ]);
  function sameAdoption(id, born, key) {
    const pet = adoption(id);
    return current() === id && pet?.born === born && ownerKey(pet) === key;
  }
  function allowedOps() {
    try {
      if (Number(localStorage.getItem("zizzan:level")) > 17) return [];
      const only = (localStorage.getItem("zizzan:ops") || "").split(",").filter(k => /^(add|sub|mul|div)$/.test(k));
      return ["+", "−"].filter(op => !only.length || only.includes(op === "+" ? "add" : "sub"));
    } catch { return []; }
  }
  // Count local calendar dates, even when a day is shorter or longer than 24 hours.
  function dateNumber(d) {
    const m = typeof d === "string" && /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(d);
    if (!m || +m[1] < 1970) return NaN;   // a restored date cannot give the generator a negative day
    const x = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return x.getUTCMonth() + 1 === +m[2] && x.getUTCDate() === +m[3] ? x.getTime() / 86400000 : NaN;
  }
  // Old saves had no adoption date. A recorded date must match, even after reopening the street.
  const validBorn = born => born === undefined || Number.isFinite(dateNumber(born));
  const belongs = (m, pup, born) => m.pup === pup && (m.born === undefined || m.born === born);
  // Teaching today before going to Pizza Street keeps yesterday's lesson.
  function validLesson(m) {
    if (!m || !Number.isInteger(m.pup) || m.pup < 0 || m.pup > 3 || !KINDS.includes(m.kind) ||
        !Number.isFinite(dateNumber(m.d)) || !["+", "−"].includes(m.op) ||
        !Number.isInteger(m.a) || m.a < (m.op === "+" ? 12 : 22) || m.a > 89 ||
        !Number.isInteger(m.b) || m.b < 2 || m.b === 10 || m.b > 69 || m.a === m.b) return false;
    const p = parse(m.a + m.op + m.b);
    return p && p.ans >= 12 && p.ans <= 98 && fits(m.kind, p);
  }
  function lessons(s) {
    return Array.isArray(s?.lessons) ? s.lessons.slice(-8).filter(validLesson) : [];
  }
  function previous(mine, now) {
    return mine.filter(m => dateNumber(m.d) < now).sort((a, b) => dateNumber(b.d) - dateNumber(a.d))[0];
  }
  function remember(s, pup, born, { kind, a, b, op }) {
    const list = lessons(s), mine = list.filter(m => belongs(m, pup, born)), now = dateNumber(s.d);
    // A corrected device clock can put the first lesson ahead of the new one.
    const last = previous(mine, now) || mine.find(m => dateNumber(m.d) > now);
    s.lessons = list.filter(m => !belongs(m, pup, born));
    if (last) s.lessons.push(last);
    const row = { pup, born, d: s.d, kind, a, b, op, choice: 0 };   // older boards never tracked attempts
    const route = variant(n => house(row, n));
    if (route) row.route = route;
    s.lessons.push(row);
    s.lessons = s.lessons.slice(-8);
  }
  // Freeze a variant when the board is saved, then another when the pizza arrives. Keep only
  // a small index, never copy the answer history. Reopening a ticket must not change its houses.
  function variant(draw) {
    let log;
    try { log = JSON.parse(localStorage.getItem("zizzan:log")); } catch { return 0; }
    if (!Array.isArray(log) || !log.length) return 0;
    const key = (a, op, b) => op === "+" && a < b ? b + "+" + a : a + op + b;
    const seen = new Set();
    for (const row of log.slice(-200)) {
      if (typeof row?.q !== "string") continue;
      const m = /^\s*(\d{1,2})\s*([+−-])\s*(\d{1,2})\s*(?:=\s*[?□]?)?\s*$/.exec(row.q);
      if (m) seen.add(key(+m[1], m[2] === "+" ? "+" : "−", +m[3]));
    }
    for (let n = 0; n < 32 && seen.size; n++) {
      const p = draw(n);
      if (p && !seen.has(key(p.a, p.op, p.b))) return n;
    }
    return 0;
  }
  function sequence(d, a, b, index) {
    const step = Number.isInteger(index) && index > 0 && index < 32 ? index : 0;
    let seed = dateNumber(d) + a * 100 + b + step * 10000;
    return () => (seed = seed * 16807 % 2147483647) / 2147483647;
  }
  // A fresh order with the same skill, operation and number of digits. Reopening it never rolls an easier one.
  function order(s) {
    if (!s?.lessons?.length) return null;
    const id = current(), pet = adoption(id), born = pet?.born, now = dateNumber(day());
    if (!validBorn(born)) return null;
    const m = previous(lessons(s).filter(row => belongs(row, id, born)), now);
    if (!m || !allowedOps().includes(m.op) || !window.ZSlips?.kind) return null;
    const p = house(m, m.route);
    return p && { ...p, born, ownerKey: ownerKey(pet), yesterday: now - dateNumber(m.d) === 1 };
  }
  function house(m, index) {
    const { kind, pup, d, a, b, op } = m, old = parse(a + op + b);
    const rnd = sequence(d, a, b, index);
    for (let i = 0; i < 32; ++i) {
      const p = makeSum({ kind, op, two: b > 9 }, false, rnd);
      if (!p || p.a === a || p.b === b || p.ans === old.ans || p.wrong === old.ans || !ones(p.a) || !ones(p.b) ||
          ones(p.a) === ones(a) && ones(p.b) === ones(b)) continue;
      // Mix nearby houses, a ten away and reversed digits. Choosing the middle number must not solve the order.
      const side = Math.sign(p.wrong - p.ans) * (rnd() < 1 / 3 ? -1 : 1);
      const near = [p.ans + side, p.ans + 2 * side, p.ans + 10 * side, p.wrong + side,
        p.wrong + 10 * side, ones(p.ans) * 10 + tens(p.ans)].filter(n =>
          n >= 10 && n <= 99 && n !== old.ans && n !== p.wrong && (n - p.ans) * side > 0 &&
          Math.max(n, p.ans, p.wrong) - Math.min(n, p.ans, p.wrong) > 2);
      if (!near.length) continue;
      const choices = [p.ans, p.wrong, near[Math.floor(rnd() * near.length)]];
      shuffle(choices, rnd);
      return { pup, d, kind, a: p.a, b: p.b, op, ans: p.ans, wrong: p.wrong, choices, taught: { a, b, op } };
    }
    return null;
  }
  // Re-read before every edit. The first miss belongs to the original lesson, even if today's
  // board or a different pup's order has been saved in another tab since the street opened.
  const sameOrder = (p, t) => p && t && ["pup", "born", "ownerKey", "d", "kind", "a", "b", "op", "ans"].every(k => t[k] === p[k]) &&
    p.taught.a === t.taught?.a && p.taught.b === t.taught?.b && p.op === t.taught?.op;
  let unsavedMiss = null;
  function pending(ticket, snapshot = load()) {
    const p = order(snapshot?.s);
    if (!sameOrder(p, ticket)) return null;
    const list = lessons(snapshot.s);
    const rows = list.filter(m => belongs(m, p.pup, p.born) && m.d === p.d && m.kind === p.kind &&
      m.op === p.op && m.a === p.taught.a && m.b === p.taught.b);
    // A duplicate restored lesson cannot prove that no other choice was made.
    const row = rows.find(m => missed(p, m.choice)) || rows[0];
    if (!row) return null;
    const choice = missed(p, row.choice) ? row.choice :
      sameOrder(p, unsavedMiss?.ticket) && missed(p, unsavedMiss.n) ? unsavedMiss.n : null;
    return { snapshot, p, list, row, choice, fresh: rows.length === 1 && row.choice === 0 };
  }
  const missed = (p, n) => n !== p.ans && p.choices.includes(n);
  function tried(ticket) {
    return pending(ticket)?.choice ?? null;
  }
  function retry(ticket, n) {
    const snapshot = load(), open = pending(ticket, snapshot);
    // Reading the level, allowed operations or adoption can fail independently of the notebook.
    if (!open && Array.isArray(ticket?.choices) && missed(ticket, n) &&
        (!snapshot || lessons(snapshot.s).some(m => m.d === ticket.d && belongs(m, ticket.pup, ticket.born))))
      unsavedMiss = { ticket, n };
    if (!open || !missed(open.p, n)) return false;
    if (missed(open.p, open.row.choice)) return true;
    open.row.choice = open.choice ?? n;
    if (store(snapshot)) {
      if (sameOrder(open.p, unsavedMiss?.ticket)) unsavedMiss = null;
      return true;
    }
    unsavedMiss = { ticket, n: open.row.choice };   // same tab only, never recreate a cleared notebook
    return false;
  }
  // A single solved pair per pup, in the same write that consumes the ticket. Keep the actual sums
  // so a future change to the generator cannot change a completed delivery. No names or owner keys.
  function deliver(ticket, helped = false) {
    const open = pending(ticket);
    if (!open) return false;
    const { snapshot, p, list, choice, fresh } = open, s = snapshot.s;
    s.lessons = list.filter(m => !belongs(m, p.pup, p.born) || dateNumber(m.d) > dateNumber(p.d));
    const attempt = helped || choice !== null ? "retry" : fresh ? "first" : "unknown";
    const { pup, born, kind, a, b, op, taught } = p;
    s.deliveries = Array.isArray(s.deliveries) ? s.deliveries.slice(0, 4) : [];
    const card = { born, d: day(), lesson: p.d, kind, a, b, op, taught, attempt };
    if (Number.isInteger(open.row.route)) card.route = open.row.route;
    const extra = variant(n => newSum(p, n));
    if (extra) card.extra = extra;
    s.deliveries[pup] = card;
    if (!store(snapshot)) return false;
    if (sameOrder(p, unsavedMiss?.ticket)) unsavedMiss = null;
    return true;
  }
  function memory(snapshot = load()) {
    const pup = current(), book = snapshot?.s?.deliveries;
    if (!Array.isArray(book) || !Number.isInteger(pup) || pup < 0 || pup > 3) return null;
    const card = book[pup];
    if (!card || !validBorn(card.born) || card.born !== adoption(pup)?.born) return null;
    const { d, lesson, kind, a, b, op, taught, attempt } = card;
    if (!(dateNumber(lesson) < dateNumber(d) && dateNumber(d) <= dateNumber(day())) ||
        !["first", "retry", "unknown"].includes(attempt) || taught?.op !== op ||
        !validLesson({ pup, d, kind, a, b, op }) || !validLesson({ pup, d: lesson, kind, a: taught.a, b: taught.b, op })) return null;
    const old = parse(taught.a + op + taught.b), delivery = parse(a + op + b), ans = delivery.ans;
    if (!different(delivery, [old])) return null;
    const result = { d, lesson, kind, a, b, op, ans, taught: { a: taught.a, b: taught.b, op }, attempt };
    if (card.turn) {
      const { a: x, b: y, first, solved } = card.turn;
      if (typeof first === "boolean" && typeof solved === "boolean" && (!first || solved) &&
          validLesson({ pup, d, kind, a: x, b: y, op }) && different(parse(x + op + y), [old, delivery]))
        result.turn = { a: x, b: y, first, solved };
    }
    return result;
  }
  function different(q, previous) {
    return ones(q.a) && ones(q.b) && previous.every(r =>
      (q.b > 9) === (r.b > 9) && q.ans !== r.ans && q.a !== r.a && q.b !== r.b &&
      !(q.a === r.b && q.b === r.a) && !(ones(q.a) === ones(r.a) && ones(q.b) === ones(r.b)));
  }
  // The invitation is always optional. The child gets one different sum, no house numbers.
  function turn(ticket, snapshot = load()) {
    const card = memory(snapshot);
    if (!ticket || !card || card.d !== day() || card.turn?.solved || ticket.pup !== current()) return null;
    const { lesson, kind, a, b, taught } = card;
    const saved = snapshot.s.deliveries[ticket.pup];
    if ("turn" in saved && !card.turn) return null;
    const { route, extra } = saved;
    const p = order({ lessons: [{ ...taught, kind, d: lesson, pup: ticket.pup, born: ticket.born, route }] });
    return sameOrder(p, ticket) && p.a === a && p.b === b ? newSum(p, extra) : null;
  }
  function newSum(p, index) {
    const { d, a, b, kind, op, taught } = p;
    const rnd = sequence(d, a, b, index), old = parse(taught.a + op + taught.b);
    for (let i = 0; i < 64; i++) {
      const q = makeSum({ kind, op, two: b > 9 }, false, rnd);
      if (!q || !different(q, [old, p]) || p.choices.includes(q.ans)) continue;
      return { a: q.a, b: q.b, op, kind, ans: q.ans };
    }
    return null;
  }
  function answer(ticket, value, retried = false, shown) {
    if (!Number.isInteger(value) || value < 10 || value > 99) return false;
    const snapshot = load(), q = turn(ticket, snapshot);
    if (!q || shown && ["a", "b", "op", "kind", "ans"].some(k => shown[k] !== q[k])) return false;
    const card = snapshot.s.deliveries[ticket.pup], last = card.turn;
    if (last && (last.a !== q.a || last.b !== q.b || last.first !== false || last.solved !== false)) return false;
    const solved = value === q.ans;
    if (last && !solved) return true;   // keep the first result, never the digits the child entered
    card.turn = { a: q.a, b: q.b, first: !last && !retried && solved, solved };
    return store(snapshot);
  }

  const api = window.ZTeach = { ready, make, parse, choices, due: () => null, recall: () => order(load()?.s), retry, tried, deliver, memory, turn, answer, sameAdoption };
  if (!window.HTMLDialogElement || !document.body) return;

  /* ---------- the board ---------- */
  const ko = () => document.documentElement.lang === "ko", t = (en, kr) => ko() ? kr : en;
  // Use the same short label on the corrected board and in tomorrow's delivery feedback.
  api.method = kind => ({
    carry: t("Carry a ten", "받아올림"), borrow: t("Borrow a ten", "받아내림"),
    count: t("Count ones", "일의 자리"), swap: t("Place value", "자릿값")
  })[kind];
  // A family can revisit the last delivery this week. This is never a score or an assessment.
  api.parent = host => {
    if (!host) return;
    const old = host.querySelector("#teMemory"), next = old?.nextSibling;
    old?.remove();
    const card = memory();
    if (!card || dateNumber(day()) - dateNumber(card.d) >= 7 || !window.ZBridge) return;
    const pup = window.ZBridge.pup();
    if (pup.id !== current()) return;
    const { d, kind, taught, op, turn } = card;
    const el = document.createElement("details");
    el.id = "teMemory"; el.lang = ko() ? "ko" : "en"; el.setAttribute("data-noko", "");
    const add = (parent, name, text) => {
      const child = document.createElement(name);
      if (text) child.textContent = text;
      parent.append(child); return child;
    };
    const top = add(el, "summary"), photo = add(top, "img");
    photo.alt = ""; photo.onerror = () => { photo.hidden = true; }; photo.src = pup.happy;
    const title = add(top, "span");
    const date = new Date(dateNumber(d) * 86400000).toLocaleDateString(ko() ? "ko-KR" : "en-US",
      { timeZone: "UTC", month: "short", day: "numeric" });
    add(title, "small", date + " · " + api.method(kind));
    add(title, "strong", t(pup.name + "’s delivery", pup.name + "의 피자 배달"));
    const route = card.attempt === "retry" ? t("After a hint", "힌트 후 도착") :
      card.attempt === "first" ? t("First pick", "첫 선택에 도착") : t("Delivered", "배달 완료");
    const result = turn?.first ? t("First answer right", "첫 답이 맞았어요") :
      turn?.solved ? t("Solved with a hint", "힌트 후 맞혔어요") : t("Gave it a try", "새 식에 도전했어요");
    add(top, "b", turn ? t("Without choices · ", "보기 없이 · ") + result : t("House numbers · ", "집 번호 고르기 · ") + route);
    const steps = add(el, "dl");
    function step(label, row, solved) {
      const value = solved ? row.a + (op === "+" ? row.b : -row.b) : "?";
      add(steps, "dt", label);
      add(steps, "dd", row.a + " " + op + " " + row.b + " = " + value);
    }
    step(t("Taught the pup", "가르친 식"), taught, true);
    step(route, card, true);
    if (turn) step(t("Without choices", "보기 없이"), turn, turn.solved);
    const prompt = kind === "carry" ? t("Where did that extra ten come from?", "십의 자리에 올린 1은 어디서 왔어?") :
      kind === "borrow" ? t("How many ones do we have after borrowing a ten?", "십을 하나 빌리면 일은 몇 개가 돼?") :
      kind === "swap" ? t("Which digit tells us how many tens there are?", "십이 몇 개인지 어떤 숫자를 보면 알까?") :
      t("Which digits did you use to find the ones?", "일의 자리는 어떤 숫자끼리 계산했어?");
    add(el, "p", "“" + prompt + "”");
    add(el, "small", t("Outside the weekly accuracy rate.", "주간 정답률에는 포함되지 않아요."));
    host.insertBefore(el, next || null);
  };
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const count = s => Number.isSafeInteger(s.n) && s.n > 0 ? s.n : 0;
  const box = document.createElement("dialog");
  box.id = "teach"; box.setAttribute("aria-labelledby", "teTitle"); box.setAttribute("data-noko", "");
  box.innerHTML = '<header><button type="button" class="te-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg></button><h2 id="teTitle" tabindex="-1" autofocus></h2></header>' +
    '<div class="te-view"><p class="te-say" role="status" aria-live="polite"></p><div class="te-board" role="group"></div><img class="te-pup" alt=""></div><div class="te-desk"></div>';
  document.body.append(box);
  const q = s => box.querySelector(s), board = q(".te-board"), desk = q(".te-desk"), say = q(".te-say"), img = q(".te-pup");
  let g = null, timer = 0, unsaved = null;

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
    board.innerHTML = `<p class="te-whose">${g.invite ? api.method(p.kind) : step === "done" ? p.good ? t("Right!", "맞았어요!") : t("Fixed!", "고쳤어요!") : t(g.pup.name + "'s try", g.pup.name + "의 풀이")}</p><div class="te-sum${step === "find" ? " find" : ""}" aria-hidden="true">` +
      cell("te-m t" + (open === "mark" ? " open" : ""), open === "mark" ? "?" : mark) + cell("te-m o", up && !add ? ones(p.a) + 10 : "") +
      cell("t" + (up && !add && (done || open === "mark") ? " cut" : ""), tens(p.a)) + cell("o" + (up && !add ? " cut" : ""), ones(p.a)) +
      cell("te-op", p.op) + cell("t", tens(p.b) || "") + cell("o", ones(p.b)) + '<i></i>' +
      cell("te-a t" + (open === "tens" ? " open" : done && step !== "ask" ? " yes" : off("tens")), open === "tens" ? "?" : tens(shown)) +
      cell("te-a o" + (open === "ones" ? " open" : done && step !== "ask" ? " yes" : off("ones")), open === "ones" ? "?" : ones(shown)) + "</div>";
    const who = step === "ask" || step === "find" ? t(g.pup.name + "'s work: ", g.pup.name + "의 풀이: ") : "";
    board.setAttribute("aria-label", who + p.a + " " + p.op + " " + p.b + (step === "fix" ? "" : " = " + shown));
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
    const snapshot = load(); if (!snapshot) return false;
    const s = snapshot.s, good = count(s) > 0 && Math.random() < 1 / 3;   // the first one always has a slip to find
    const p = make(want, good); if (!p) return false;
    const owner = current(), pet = adoption(owner);
    g = { p, step: "ask", tries: 0, fixed: false, pup: window.ZBridge.pup(), owner, born: pet?.born, ownerKey: ownerKey(pet), s, snapshot };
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
      g.tries++; sound("no1", .3);
      // Keep the numbers in place. Only the latest miss sits out, never leave one answer by elimination.
      for (const key of desk.children) {
        key.disabled = key === b;
        key.classList.toggle("off", key.disabled);
      }
      tell(p.kind === "carry" ? t(`${ones(p.a) + ones(p.b)} is one ten and ${ones(p.ans)}. Try again!`, `${ones(p.a) + ones(p.b)}은 십 하나와 ${ones(p.ans)}이에요. 다시 알려 주세요!`) :
        p.kind === "borrow" ? t(`Take one away from ${tens(p.a)}.`, `${tens(p.a)}에서 하나를 빼면 돼요.`) :
        p.kind === "swap" ? t("I swapped the digits. Check the tens.", "두 자리를 바꿔 썼어요. 십의 자리는요?") :
        t("I was off by one. Check the ones.", "제가 일의 자리를 하나 잘못 셌어요."), "no");
      if (g.keys) desk.querySelector("button:enabled").focus({ preventScroll: true });
      return;
    }
    const up = p.kind === "carry" ? 1 : 0, sum = p.kind === "borrow" ? tens(p.a) - 1 + (tens(p.b) ? " − " + tens(p.b) : "") : tens(p.a) + (tens(p.b) ? " + " + tens(p.b) : "") + (up ? " + 1" : "");
    finish((p.kind === "carry" || p.kind === "borrow" && tens(p.b) ? sum + " = " + tens(p.ans) + ". " : "") + t(`Aha! It's ${p.ans}!`, `아하! 답은 ${p.ans}!`));
  }
  function save() {
    if (g.saved) return; g.saved = true;
    if (!g.snapshot || !sameAdoption(g.owner, g.born, g.ownerKey)) return;
    const s = g.s; s.d = day(); s.kind = g.p.kind; if (g.thanked) s.n = count(s) + 1;
    // Only an actual correction teaches a rule. Checking a correct sum or leaving early never does.
    const taught = g.thanked && !g.p.good && g.owner === g.pup.id && validBorn(g.born);
    if (taught) remember(s, g.owner, g.born, g.p);
    g.stored = store(g.snapshot);
    g.invite = taught && g.stored && allowedOps().includes(g.p.op);
  }
  function finish(text) {
    g.fixed = true; g.step = "done"; g.thanked = true; save(); draw(); img.src = g.pup.happy; box.classList.add("happy");
    tell(text, "yes"); sound("win1"); try { window.PupSounds?.bark(g.pup.id, { volume: .5 }); } catch {}
    const n = g.stored ? count(g.s) : 0;
    buttons([[t("Good job, " + g.pup.name + "!", "잘했어, " + g.pup.name + "!"), "bye", "main"]], "one");
    const p = document.createElement("p"); p.textContent = n > 1 ? t(`Thank you, teacher! You have helped ${n} times.`, `고마워요, 선생님! 벌써 ${n}번째 가르쳐 줬어요.`) : t("Thank you, teacher!", "고마워요, 선생님!");
    if (!g.stored) {
      // Only a failed save can suppress the next prompt for this adoption.
      if (g.stored === false) unsaved = { pup: g.owner, born: g.born, ownerKey: g.ownerKey, d: day() };
      p.setAttribute("role", "status");
      p.textContent = t("Thanks! I couldn’t save this lesson.", "고마워요! 이번 풀이는 저장하지 못했어요.");
    } else if (g.invite) p.textContent = (n > 1 ? t(`Thanks for helping ${n} times! `, `벌써 ${n}번째! 고마워요. `) : t("Thanks, teacher! ", "고마워요, 선생님! ")) +
      t("I’ll use it on Pizza Street tomorrow!", "내일 피자 골목에서 써 볼게요!");
    p.id = "teThanks"; desk.prepend(p);
    const bye = desk.querySelector("button");
    bye.setAttribute("aria-describedby", "teThanks"); bye.focus({ preventScroll: true });
  }
  // Leaving early: the board is mended first, so the wrong sum is never the last thing seen.
  function leave() {
    if (!g || g.step === "done" || g.p.good) return box.close();
    g.fixed = true; g.step = "done"; save(); draw(); buttons([]);
    tell(t(`It's ${g.p.ans}! See you next time.`, `답은 ${g.p.ans}이에요! 다음에 또 봐요.`), "yes");
    clearTimeout(timer); timer = setTimeout(() => box.close(), calm.matches ? 2200 : 1800);
  }
  box.addEventListener("keydown", e => {
    if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
  });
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

  // A first lesson has no previous string to compare. Clearing the profile in
  // another tab must invalidate that lesson even if the same pup is adopted again.
  addEventListener("storage", e => {
    if (e.key === null || e.key === KEY || e.newValue === null && e.key === "zizzan:mypup:v1") {
      if (g) g.snapshot = null;
      unsaved = null;
      if (e.key === null || e.newValue === null) unsavedMiss = null;
    }
  });

  api.due = () => {
    const s = load()?.s, today = day(), now = dateNumber(today);
    if (!s || !window.ZBridge || dateNumber(s.d) === now) return null;
    const pup = current(), pet = adoption(pup), born = pet?.born;
    if (unsaved?.d === today && unsaved.pup === pup && unsaved.born === born && unsaved.ownerKey === ownerKey(pet)) return null;
    if (lessons(s).some(m => dateNumber(m.d) === now && belongs(m, pup, born))) return null;
    let rows; try { rows = JSON.parse(read("zizzan:log")); } catch {}
    return ready(rows, s.kind, new Date(), allowedOps());
  };
  api.open = () => { const want = api.due(); if (!want || box.open || !start(want)) return false; box.showModal(); return true; };
  api.round = () => g;   // read by the browser test
})();
