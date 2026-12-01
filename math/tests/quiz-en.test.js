"use strict";
// English display text for curriculum problems (assets/study/quiz-en.js): node --test math/tests/quiz-en.test.js
const test = require("node:test"), assert = require("node:assert/strict");
const C = require("../curriculum.js");
const EN = require("../../assets/study/quiz-en.js");

function rngFrom(seed) { let s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const HANGUL = /[ᄀ-ᇿ㄰-㆏가-힣]/;
const nums = s => (String(s).match(/\d+/g) || []).map(Number);
// Number-word types: the Korean text spells the number in Hangul (no digits), the English spells it in English words.
const WORD_TYPES = new Set(["readKor", "readSino"]);
const PER_TYPE = 300;

// every (level, type) pair in the LEVELS table
const PAIRS = [];
for (const L of C.LEVELS) for (const t of L.types) PAIRS.push([L.id, t]);

test("every generator type in curriculum.js is listed in a level", () => {
  const listed = new Set(PAIRS.map(p => p[1]));
  for (const g of C.generators) assert.ok(listed.has(g), g);
});

test("text(p) is English for every level and type: non-empty, no Hangul, no □, keeps every Korean number", () => {
  const rng = rngFrom(20261129);
  for (const [lv, type] of PAIRS) {
    for (let i = 0; i < PER_TYPE; i++) {
      const p = C.makeProblem(lv, rng, type);
      const en = EN.text(p);
      assert.equal(typeof en, "string", lv + ":" + type + " " + p.text);
      assert.ok(en.trim().length > 0, p.text);
      assert.ok(!HANGUL.test(en), p.text + " → " + en);
      assert.ok(!en.includes("□"), p.text + " → " + en);
      const have = new Set(nums(en));
      for (const n of nums(p.text)) assert.ok(have.has(n), type + ": " + n + " missing in " + JSON.stringify(en) + " (from " + p.text + ")");
      if (WORD_TYPES.has(type)) {
        assert.equal(nums(p.text).length, 0, "Korean number-word text has no digits");
        assert.equal(nums(en).length, 0, "English asks with words, not the answer digits: " + en);
        assert.match(en, new RegExp("\\b" + EN.words(p.answer) + "\\b"));
      }
    }
  }
});

test("equation types: '?' in the English equation, and putting the answer there makes it true", () => {
  const rng = rngFrom(7);
  const types = new Set(["add", "sub", "missing", "make10", "from10", "teenAdd", "teenSub", "three", "twoOne", "tensTens", "twoTwo", "carry", "borrow", "carry2", "borrow2", "mulFact", "mulMissing", "add3", "sub3", "divFact", "mulTens", "mul21"]);
  for (const [lv, type] of PAIRS) {
    if (!types.has(type)) continue;
    for (let i = 0; i < 100; i++) {
      const p = C.makeProblem(lv, rng, type), en = EN.text(p);
      assert.equal((en.match(/\?/g) || []).length, 1, en);
      const expr = en.replace("?", String(p.answer)).replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/");
      const [l, r] = expr.split("=");
      assert.equal(Function("return " + l)(), Function("return " + r)(), en + " with " + p.answer);
    }
  }
});

test("readKor and readSino use different wording; story problems use English nouns", () => {
  const p = n => ({ type: n, text: "", answer: 82, visual: {} });
  assert.equal(EN.text(p("readKor")), "Find eighty-two as a number.");
  assert.notEqual(EN.text(p("readKor")).replace("eighty-two", ""), EN.text(p("readSino")).replace("eighty-two", ""));
  const rng = rngFrom(99);
  for (let i = 0; i < 200; i++) {
    const g = C.makeProblem(13, rng, "mulGroups"), en = EN.text(g);
    assert.match(en, /candies|marbles|pencils|sheets of colored paper|strawberries|notebooks/, en);
  }
});

test("GameQuiz-shaped problems (original in .raw) and the plain fallback also work; unknown type → null", () => {
  const raw = C.makeProblem(16, rngFrom(3), "divShare");
  assert.equal(EN.text({ text: raw.text, answer: raw.answer, type: raw.type, raw }), EN.text(raw));
  assert.equal(EN.text({ text: "7 + □ = 10", answer: 3, type: "fallback", raw: null }), "7 + ? = 10");
  assert.equal(EN.text({ text: "새 문제 □", answer: 1, type: "nope" }), null);
  assert.equal(EN.text(null), null);
});
