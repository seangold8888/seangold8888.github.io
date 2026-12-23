"use strict";
// 첫 화면 정답·오답 단추 손맛(12-23). 화면 없이 pick() 과 작은 판단 함수만 돌린다.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const html = fs.readFileSync(path.join(__dirname, "../../game/index.html"), "utf8").replace(/\r/g, "");
function fn(name) {
  const start = html.indexOf("  function " + name + "(");
  assert.ok(start >= 0, name);
  return html.slice(start, html.indexOf("\n  }", start) + 4);
}
function setup(initial = {}, withFx = true) {
  const stored = new Map(Object.entries({ hub2_date: "2026-9-6", hub2_parent_mode: "0", ...initial }));
  const calls = [];
  const ctx = {
    window: { EnglishReading: require("../../assets/study/english-reading.js"), PrincessGrowth: require("../../assets/study/princess-growth.js") },
    readingLevel: { level: 1, passes: 0 }, recordReadingPass: () => false,
    BOOK_MAX: 24, BANK_SIZES: { reading: 16 }, SKILL_INFO: { reading: { name: "영어 읽기" } }, missRow: 0, MISS_DOWN: 2,
    todayKey: () => "2026-9-6", dayNum: () => 100, MASTER_AT: 9, CHEERS: ["정답"], OOPS: ["다시"],
    localStorage: { getItem: k => stored.get(k) ?? null, setItem: (k, v) => stored.set(k, v) },
    cheerEl: {}, drawSetStars() {}, drawDaily() {}, applyState() {}, renderProblem() {}, celebrateRound() {},
    stopReading() {}, annotatePlays() {}, setTimeout: () => 1, mathProfile: null, mathState: null, studyAge: 7,
  };
  if (withFx) ctx.hubFx = {
    right: (btn, first) => calls.push(["right", btn, first]),
    wrong: btn => calls.push(["wrong", btn]),
    ticket: (btn, free) => calls.push(["ticket", btn, free, ctx.state.credit, ctx.state.solved]),
  };
  vm.createContext(ctx);
  vm.runInContext(html.match(/var SET = \d+, DAILY = \d+;/)[0] + "\n" +
    ["loadState", "saveState", "isFree", "hasTicket", "playTimeLeft", "consumeGameTicket", "restoreStudyProgress", "loadPlays", "skillOf", "bookKey", "addToBook", "pick"].map(fn).join("\n"), ctx);
  ctx.state = ctx.loadState();
  ctx.setCorrect = ctx.state.solved % ctx.SET;
  ctx.ask = () => { ctx.current = { answer: "yes", seed: { type: "reading", idx: 0 } }; };
  return { ctx, calls };
}

test("정답이면 누른 단추와 '한 번에 맞혔는지'를 연출에 알리고, 오답이면 그 단추를 알린다", () => {
  const { ctx, calls } = setup();
  const a = { style: {} }, b = { style: {} };
  ctx.ask(); ctx.pick("no", a);
  assert.deepEqual(calls, [["wrong", a]]);
  assert.equal(a.disabled, true); assert.equal(a.style.opacity, "0.4");
  ctx.pick("yes", b);
  assert.deepEqual(calls[1], ["right", b, false], "틀렸다가 맞히면 한 번에 맞힌 것이 아니다");
  ctx.ask(); ctx.pick("yes", b);
  assert.deepEqual(calls[2], ["right", b, true]);
  ctx.pick("yes", b);
  assert.equal(calls.length, 3, "이미 푼 문제를 또 눌러도 연출이 다시 나오지 않는다");
  assert.equal(ctx.state.solved, 2);
});

test("연출이 없거나(null 단추) 꺼져 있어도 문제 수와 티켓은 똑같이 계산된다", () => {
  const withFx = setup({}, true).ctx, noFx = setup({}, false).ctx;
  for (const ctx of [withFx, noFx]) {
    for (let i = 0; i < 15; i++) { ctx.ask(); if (i % 4 === 0) ctx.pick("no", { style: {} }); ctx.pick("yes", null); }
  }
  assert.equal(withFx.state.solved, 15); assert.equal(noFx.state.solved, 15);
  assert.equal(withFx.state.credit, 1); assert.equal(noFx.state.credit, 1);
  assert.equal(withFx.setCorrect, noFx.setCorrect);
});

test("연속 정답 글은 3·5·10(그 뒤 5마다)에만, 막판 글은 남은 수에 맞게 영어로 나온다", () => {
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext([fn("fxRowText"), fn("fxNearText")].join("\n"), ctx);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 9, 10, 12, 15].map(ctx.fxRowText).map(t => t ? t.replace(/ in a row.*/, "") : ""), ["", "", "3", "", "5", "", "", "10", "", "15"]);
  assert.match(ctx.fxRowText(3), /^3 in a row!/);
  assert.match(ctx.fxNearText(3), /^3 more/); assert.match(ctx.fxNearText(2), /^2 more/); assert.match(ctx.fxNearText(1), /^Last one!/);
});

test("새 효과음: 조용 모드·손가락 입력 밖에서는 끄고, 공부 중 소리는 아이패드·아이폰에서 끈다", () => {
  const ctx = {}; vm.createContext(ctx); vm.runInContext(fn("fxSoundOk"), ctx);
  const ok = ctx.fxSoundOk;   // (공부 중인가, 조용 모드, 아이패드·아이폰, 손가락 입력 안)
  assert.equal(ok(true, false, false, true), true, "데스크톱·안드로이드 정답 소리");
  assert.equal(ok(true, false, true, true), false, "아이패드 공부 중에는 마이크를 지킨다");
  assert.equal(ok(false, false, true, true), true, "티켓을 얻은 뒤·게임에 들어갈 때는 아이패드도 소리");
  assert.equal(ok(false, true, false, true), false, "조용 모드");
  assert.equal(ok(true, true, false, true), false, "조용 모드");
  assert.equal(ok(false, false, false, false), false, "손가락 입력 밖(마이크로 읽어서 통과)");
});

test("연출 호출은 typeof 로 감싸고, 타이머·금지 소리 규칙은 그대로다", () => {
  const pick = fn("pick"), render = fn("renderProblem");
  assert.equal((pick.match(/hubFx\./g) || []).length, (pick.match(/if \(typeof hubFx !== 'undefined' && hubFx\) hubFx\./g) || []).length);
  assert.ok((pick.match(/hubFx\./g) || []).length >= 4);
  assert.match(render, /if \(typeof hubFx !== 'undefined' && hubFx\) hubFx\.next\(\);/);
  assert.match(pick, /answerTimer = setTimeout\(renderProblem, current\.reading \? 0 : 750\);/);
  assert.equal((pick.match(/answerTimer = setTimeout\(applyState, current\.reading \? 0 : 650\);/g) || []).length, 2);
  const start = html.indexOf("/* hub-fx:start */"), end = html.indexOf("/* hub-fx:end */");
  assert.ok(start > 0 && end > start, "연출 코드 구역 표시");
  const code = html.slice(start, end);
  assert.doesNotMatch(code, /createOscillator|speechSynthesis|new Audio\(|<audio/);
  assert.match(code, /GameSfx\.create/); assert.match(code, /noteListen/);
  const shown = code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:'"])\/\/.*$/gm, "$1");
  assert.doesNotMatch(shown, /[가-힣]/, "새로 보이는 글은 영어");
  assert.doesNotMatch(html, /별빛/);
});

test("소리 장치: 수학 문제 동안은 열어 두고, 마이크 문제가 뜨면 닫고, 닫힌 것을 또 닫지 않는다", () => {
  const code = html.slice(html.indexOf("/* hub-fx:start */"), html.indexOf("/* hub-fx:end */"));
  assert.match(code, /function lingering\(\) \{ return !ios && !\(current && current\.reading\); \}/, "아이패드·아이폰과 읽기 문제에서는 열어 두지 않는다");
  assert.match(code, /if \(current && current\.reading\) settle\(\); else setTimeout\(warm, 250\);/);
  assert.match(code, /if \(!lingering\(\) \|\| !touched \|\| \(act && !act\.hasBeenActive\) \|\| document\.hidden \|\| quietToday\(\)/, "아이패드·마이크 문제·첫 터치 전·조용 모드에서는 미리 열지 않는다");
  assert.match(code, /if \(old\.state === 'closed'\) return;\s*try \{ closing = old\.close\(\); \} catch \(_\) \{\}/, "마이크 쪽이 이미 닫았으면 또 닫지도, 끝을 또 알리지도 않는다");
  assert.match(code, /visibilitychange', function \(\) \{ if \(document\.hidden\) hush\(\); \}/);
  assert.equal((code.match(/new AC\(\)/g) || []).length, 1, "소리 장치를 여는 곳은 한 곳");
});

test("칭찬 알약은 다음 문제가 뜰 때 작은 글로 돌아간다(새 문제의 정답 표시처럼 보이지 않게)", () => {
  const code = html.slice(html.indexOf("/* hub-fx:start */"), html.indexOf("/* hub-fx:end */"));
  assert.match(code, /pillTimer = setTimeout\(function \(\) \{ cheerEl\.classList\.add\('fx-calm'\); \}, btn \? 750 : 1200\);/);
  assert.match(html, /#study \.cheer\.fx-calm \.fx-pill:not\(\.row\):not\(\.bad\) \{[^}]*background: none;/);
  assert.match(code, /cheerEl\.classList\.remove\('fx-calm'\);\s*cheerEl\.textContent = '';/, "새 알약을 만들 때 작은 글 표시를 지운다");
});

test("연출을 다시 틀 때 화면 계산을 억지로 시키지 않는다(아직 도는 중일 때만)", () => {
  const code = html.slice(html.indexOf("/* hub-fx:start */"), html.indexOf("/* hub-fx:end */"));
  assert.match(code, /if \(el\.classList\.contains\(cls\)\) \{ el\.classList\.remove\(cls\); void el\.offsetWidth; \}/);
  assert.match(code, /if \(pressAt && pressAt\.el === btn && Date\.now\(\) - pressAt\.t < 1500\) \{ stars\(pressAt\.x, pressAt\.y\); return; \}/, "별은 손가락이 닿은 자리에서(단추 위치를 재지 않는다)");
  assert.equal((code.match(/getBoundingClientRect\(\)/g) || []).length, 1, "위치를 재는 곳은 자판으로 눌렀을 때 한 곳뿐");
  assert.match(code, /addEventListener\('animationend'/);
});
