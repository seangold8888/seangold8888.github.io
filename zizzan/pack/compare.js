/* ZCompare: one comparison question for two Dog Book cards.
   make(i, j, age) -> {q, a, opts, help, metric} or null (same dog / unknown index).
   Plain data only: the caller draws the cards, the numbers and the answer buttons.
   Ages: 6 larger, 7 smaller, 8 difference, 9 sum, 10 difference in g / mm, 11 mean (in g / mm when kg / cm would give .5), 12 percent or ratio. */
(() => {
"use strict";
const W = {
  kg: { i: 3, more: "heavier", less: "lighter", noun: "weight", f: 1000, small: "g", smalls: "grams" },
  cm: { i: 2, more: "taller", less: "shorter", noun: "height", f: 10, small: "mm", smalls: "millimetres" }
};
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { for (let k = a.length - 1; k > 0; k--) { const r = rnd(k + 1); [a[k], a[r]] = [a[r], a[k]]; } return a; };
const gcd = (a, b) => b ? gcd(b, a % b) : a;

// answer + 2 wrong numbers: positive, different from each other and from the answer
function options(a, pool, step = 1) {
  const out = [];
  for (const v of shuffle(pool)) if (out.length < 2 && Number.isFinite(v) && v > 0 && v !== a && !out.includes(v)) out.push(v);
  for (let k = 1; out.length < 2; k++) if (!out.includes(a + k * step)) out.push(a + k * step);
  return shuffle([a, ...out]);
}
// whole-number percent: small of big first, else big of small (up to 500%)
function percent(x, y) {
  const lo = Math.min(x, y), hi = Math.max(x, y);
  if (100 * lo % hi === 0) return { p: 100 * lo / hi, partIsLow: true };
  if (100 * hi % lo === 0 && 100 * hi / lo <= 500) return { p: 100 * hi / lo, partIsLow: false };
  return null;
}

function make(i, j, age) {
  const D = window.ZBreeds && window.ZBreeds.dogs, A = D && D[i], B = D && D[j];
  if (!A || !B || i === j) return null;
  age = Math.min(12, Math.max(6, Math.round(+age) || 6));
  // random metric, but avoid ties, half-number means and non-whole percents when the other metric is cleaner
  const bad = k => {
    const x = A[W[k].i], y = B[W[k].i];
    return x === y ? 2 : age === 11 ? (x + y) % 2 : age === 12 ? (percent(x, y) ? 0 : 1) : 0;
  };
  const m = shuffle(["kg", "cm"]).sort((p, q) => bad(p) - bad(q))[0], w = W[m];
  const x = A[w.i], y = B[w.i], hi = Math.max(x, y), lo = Math.min(x, y), d = hi - lo;
  const hiN = x >= y ? A[0] : B[0], loN = x >= y ? B[0] : A[0], both = A[0] + " and " + B[0];
  let q, a, opts, help;

  if (age <= 7) {
    if (!d) {   // same number on both cards: nothing to compare, so read it
      q = both + " have the same " + w.noun + ". How many " + m + " is each dog?";
      a = x; opts = options(a, [a + 1, a - 1, a + 2]);
      help = "Read the " + m + " number on a card.";
    } else {
      const word = age === 6 ? w.more : w.less;
      q = "Which dog is " + word + ", " + A[0] + " or " + B[0] + "? Choose its " + w.noun + " in " + m + ".";
      a = age === 6 ? hi : lo; opts = [x, y];   // same order as the two cards
      help = "Look at the " + m + " numbers. The " + (age === 6 ? "bigger" : "smaller") + " number is the " + word + " dog.";
    }
  } else if (age === 8) {
    q = d ? "How many " + m + " " + w.more + " is " + hiN + " than " + loN + "?" : "What is the difference between the two " + w.noun + "s, in " + m + "?";
    a = d;
    const slip = Math.abs(Math.floor(hi / 10) - Math.floor(lo / 10)) * 10 + Math.abs(hi % 10 - lo % 10);   // forgot to borrow
    opts = options(a, [slip, a + 10, a - 10, a + 1, a - 1, a + 2]);
    help = "Take the smaller number away from the bigger one: " + hi + " − " + lo + ".";
  } else if (age === 9) {
    q = "Add the two " + w.noun + "s of " + both + ". How many " + m + " in all?";
    a = x + y; opts = options(a, [a - 10, a + 10, a + 1, a - 1, d]);
    help = "Add the ones first, then the tens: " + x + " + " + y + ".";
  } else if (age === 10) {
    q = d ? "How many " + w.smalls + " " + w.more + " is " + hiN + " than " + loN + "?" : "What is the difference between the two " + w.noun + "s, in " + w.smalls + "?";
    a = d * w.f; opts = options(a, [d, d * w.f / 10, d * w.f * 10, (d + 1) * w.f, (d - 1) * w.f], w.f);
    help = "Subtract first, then change the unit: 1 " + m + " = " + w.f + " " + w.small + ".";
  } else if (age === 11) {
    if ((x + y) % 2 === 0) {
      q = "What is the mean (average) " + w.noun + " of " + both + ", in " + m + "?";
      a = (x + y) / 2; opts = options(a, [a + 1, a - 1, a + 2, a - 2, x + y]);
      help = "Add the two numbers, then divide by 2.";
    } else {   // 12-18: an odd total gives a .5 mean in kg / cm, so ask in g / mm (always a whole number)
      q = "What is the mean (average) " + w.noun + " of " + both + ", in " + w.smalls + "?";
      a = (x + y) * w.f / 2; opts = options(a, [a + w.f / 2, a - w.f / 2, (x + y) * w.f, (x + y) / 2 * 10 === a ? a + w.f : Math.floor((x + y) / 2) * w.f], w.f / 2);
      help = "Change to " + w.smalls + " first (1 " + m + " = " + w.f + " " + w.small + "), add them, then divide by 2.";
    }
  } else {
    const r = percent(x, y);
    if (r) {
      const part = r.partIsLow ? lo : hi, whole = r.partIsLow ? hi : lo;
      const partN = d ? (r.partIsLow ? loN : hiN) : A[0], wholeN = d ? (r.partIsLow ? hiN : loN) : B[0];
      q = partN + "'s " + w.noun + " is what percent of " + wholeN + "'s " + w.noun + "?";
      a = r.p; opts = options(a, [a + 10, a - 10, a + 20, a - 20, 100 - a, a - 100], 10);
      help = "Divide " + part + " by " + whole + ", then multiply by 100.";
    } else {
      const g = gcd(hi, lo), k = 2 + rnd(3), head = "The " + w.noun + "s of " + hiN + " and " + loN + " are in the ratio " + hi + " : " + lo + ". ";
      if (g > 1) {
        q = head + "In simplest form that is " + hi / g + " : ?"; a = lo / g;
        help = "Divide both numbers of the ratio by the same number.";
      } else {
        q = head + "Keep the same ratio: " + hi * k + " : ?"; a = lo * k;
        help = "Find what " + hi + " was multiplied by. Multiply " + lo + " by the same number.";
      }
      opts = options(a, [a + 1, a - 1, a + 2, a - 2, lo]);
    }
  }
  return { q, a, opts, help, metric: m };
}
window.ZCompare = { make };
})();
