"use strict";
// 첫 화면 티켓 얻는 순간(12-23). 티켓 계산은 그대로이고 연출만 한 번 불린다.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "../..");
const html = fs.readFileSync(path.join(root, "game/index.html"), "utf8").replace(/\r/g, "");
function fn(name) {
  const start = html.indexOf("  function " + name + "(");
  assert.ok(start >= 0, name);
  return html.slice(start, html.indexOf("\n  }", start) + 4);
}
function setup(initial = {}) {
  const stored = new Map(Object.entries({ hub2_date: "2026-9-6", hub2_parent_mode: "0", ...initial }));
  const tickets = [];
  const ctx = {
    window: { EnglishReading: require("../../assets/study/english-reading.js"), PrincessGrowth: require("../../assets/study/princess-growth.js") },
    readingLevel: { level: 1, passes: 0 }, recordReadingPass: () => false,
    BOOK_MAX: 24, BANK_SIZES: { reading: 16 }, SKILL_INFO: { reading: { name: "영어 읽기" } }, missRow: 0, MISS_DOWN: 2,
    todayKey: () => "2026-9-6", dayNum: () => 100, MASTER_AT: 9, CHEERS: ["정답"],
    localStorage: { getItem: k => stored.get(k) ?? null, setItem: (k, v) => stored.set(k, v) },
    cheerEl: {}, drawSetStars() {}, drawDaily() {}, applyState() {}, renderProblem() {},
    celebrations: 0, celebrateRound() { ctx.celebrations++; },
    stopReading() {}, annotatePlays() {}, setTimeout: () => 1, mathProfile: null, mathState: null, studyAge: 7,
    hubFx: { right() {}, wrong() {}, ticket: (btn, free) => tickets.push({ free, credit: ctx.state.credit, solved: ctx.state.solved, saved: stored.get("hub2_credit") }) },
  };
  vm.createContext(ctx);
  vm.runInContext(html.match(/var SET = \d+, DAILY = \d+;/)[0] + "\n" +
    ["loadState", "saveState", "isFree", "hasTicket", "playTimeLeft", "consumeGameTicket", "restoreStudyProgress", "loadPlays", "skillOf", "addToBook", "pick"].map(fn).join("\n"), ctx);
  ctx.state = ctx.loadState();
  ctx.setCorrect = ctx.state.solved % ctx.SET;
  ctx.answer = () => { ctx.current = { answer: "yes", reading: {}, seed: { type: "reading", idx: 0 } }; ctx.pick("yes", null); };
  return { ctx, tickets, stored };
}

test("티켓 연출은 15번째 정답에서 딱 한 번, 티켓이 저장된 뒤에 불린다", () => {
  const { ctx, tickets } = setup();
  for (let i = 0; i < 14; i++) ctx.answer();
  assert.equal(tickets.length, 0, "14번째까지는 없다");
  ctx.answer();
  assert.deepEqual(tickets, [{ free: false, credit: 1, solved: 15, saved: "1" }]);
  ctx.pick("yes", null); ctx.pick("yes", { style: {} });
  assert.equal(tickets.length, 1, "같은 문제를 또 눌러도 다시 나오지 않는다");
  assert.equal(ctx.celebrations, 1);
});

test("하루 100문제째는 자유 이용 연출로, 그 사이 티켓 연출 횟수는 축하 횟수와 같다", () => {
  const { ctx, tickets } = setup();
  for (let round = 0; round < 7; round++) {
    for (let i = 0; i < (round < 6 ? 15 : 10); i++) ctx.answer();
    if (round < 6) { assert.equal(ctx.consumeGameTicket(), true); ctx.restoreStudyProgress(); }
  }
  assert.equal(ctx.state.solved, 100);
  assert.equal(tickets.length, 7); assert.equal(ctx.celebrations, 7);
  assert.deepEqual(tickets.map(t => t.free), [false, false, false, false, false, false, true]);
});

test("고리·안내 갱신이 끝나면 연출 쪽에도 한 번 알린다(없으면 그냥 지나간다)", () => {
  const source = fn("updateLobbyHud");
  let hud = 0;
  const base = () => ({
    state: { solved: 13, credit: 0 }, DAILY: 100, SET: 15, setCorrect: 13,
    isFree: () => false, hasTicket: () => false, playTimeLeft: () => false, masteredCount: () => 0,
    window: {}, document: { getElementById: () => null },
    hubDailyStat: {}, hubCrownStat: {}, hubTicketStat: {}, questRingLabel: {}, studyEl: { style: { setProperty() {} } },
  });
  const plain = base(); vm.runInNewContext(source + "; updateLobbyHud(0);", plain);
  assert.equal(plain.hubTicketStat.textContent, "2 to go");
  const fx = base(); fx.hubFx = { hud() { hud++; } }; vm.runInNewContext(source + "; updateLobbyHud(0);", fx);
  assert.equal(hud, 1); assert.equal(fx.questRingLabel.textContent, "13/15");
});

test("황금 티켓 그림과 영어 글, 한글 축하 줄 가리기", () => {
  const files = ["assets/hub/ticket-gold.webp", "assets/hub/stamp-paw.webp"];
  let total = 0;
  for (const f of files) { const size = fs.statSync(path.join(root, f)).size; total += size; assert.ok(html.includes(f), f); }
  assert.ok(fs.statSync(path.join(root, files[0])).size <= 60 * 1024, "티켓 그림 60KB 이하");
  assert.ok(total <= 1.5 * 1024 * 1024, "새 파일 합계 1.5MB 이내");
  assert.match(html, /GAME TICKET!/); assert.match(html, /Pick a Game ▶/);
  assert.match(html, /id="fxDone" hidden/);
  assert.match(html, /#studyCelebration \{[^}]*clip-path: inset\(50%\)/, "공용 축하 줄(한글)은 화면에서만 가린다");
  assert.match(html, /function celebrateRound\(\) \{\s*if \(typeof window==='undefined'/, "축하 목소리 코드는 그대로");
});

test("탭 막이: 화면이 움직이는 동안은 멎고 0.3초 뒤까지 늘어나되 상한을 넘지 않고, 끝난 막이는 되살아나지 않는다", () => {
  const ctx = {}; vm.createContext(ctx); vm.runInContext(fn("fxGuardEnd"), ctx);
  const end = ctx.fxGuardEnd;   // (지금, 막이가 끝나는 시각, 상한)
  assert.equal(end(1000, 1700, 3500), 1700, "스크롤이 일찍 멎으면 처음 정한 0.7초");
  assert.equal(end(1600, 1700, 3500), 1900, "0.6초에도 움직이면 0.9초까지");
  assert.equal(end(1850, 1900, 3500), 2150, "계속 움직이면 계속 늘어남");
  assert.equal(end(3400, 3450, 3500), 3500, "상한(누른 뒤 2.5초)을 넘지 않음");
  assert.equal(end(2000, 1700, 3500), 1700, "이미 끝난 막이는 나중 스크롤로 되살아나지 않음");
});

test("Pick a Game 과 티켓 층 닫힘 직후의 탭은 캡처 단계에서 삼킨다(더블탭이 게임 타일로 새지 않게)", () => {
  const code = html.slice(html.indexOf("/* hub-fx:start */"), html.indexOf("/* hub-fx:end */"));
  assert.match(code, /function pickGame\(\) \{\s*closeParty\(true\);\s*guard\(700\);/);
  assert.match(code, /if \(party\) \{ party\.remove\(\); party = null; guard\(400\); \}/);
  assert.match(code, /if \(late \|\| guarded\(event\)\) \{ event\.preventDefault\(\); event\.stopPropagation\(\); return; \}/, "티켓·놀이 횟수 처리기보다 먼저 막는다");
  assert.match(code, /pressGuarded = guarded\(event\) \|\| sameSpot\(event\);\s*if \(!t \|\| pressGuarded\) return;/, "막는 동안 시작한 누름은 늦게 떼어도 삼킨다");
  assert.match(code, /var late = event\.detail > 0 && pressGuarded;/, "자판으로 누른 것은 손가락 누름 표시와 상관없다");
  assert.match(code, /return t > 0 && t <= now \? t : now;/, "탭이 실제로 일어난 시각으로 판단한다(처리가 늦어져도 빠져나가지 못한다)");
  assert.match(code, /document\.addEventListener\('scroll', function \(event\) \{ guardUntil = fxGuardEnd\(when\(event\), guardUntil, guardMax\); \}, true\);/);
  const first = code.indexOf("document.addEventListener('click'"), tile = code.indexOf("card.addEventListener('click'");
  assert.ok(first > 0 && tile > first);
});

test("Pick a Game 을 누른 그 자리를 이어서 또 누르면 삼키고, 다른 자리나 잠깐 멈춘 뒤의 탭은 통과한다", () => {
  const ctx = {}; vm.createContext(ctx); vm.runInContext(fn("fxSpotEnd"), ctx);
  const spot = { x: 245, y: 485, until: 2200 }, end = ctx.fxSpotEnd;   // 1.0초에 눌러 2.2초까지
  assert.equal(end(spot, 245, 485, 1900), 2600, "0.9초 뒤 같은 자리(전에는 Card Deck 에 들어가 티켓을 썼다)");
  assert.equal(end(spot, 270, 460, 1300), 2200, "손가락이 조금 어긋나도 같은 자리");
  assert.equal(end({ ...spot, until: 2600 }, 245, 485, 2500), 3200, "멈추지 않고 이어 누르면 계속 삼킨다");
  assert.equal(end(spot, 245, 485, 2200), 0, "1.2초를 쉬었으면 고른 것으로 본다");
  assert.equal(end(spot, 90, 485, 1900), 0, "옆 타일은 바로 눌린다");
  assert.equal(end(null, 245, 485, 1900), 0, "자판으로 눌렀으면 자리가 없다");
});

test("잠긴 타일 안내의 Go study·✕ 를 두 번 눌러도 밑의 이야기 카드로 새지 않는다", () => {
  const code = html.slice(html.indexOf("/* hub-fx:start */"), html.indexOf("/* hub-fx:end */"));
  assert.match(code, /lockGo\.addEventListener\('click', function \(\) \{\s*hideLockNotice\(\);\s*guard\(700\);/);
  assert.match(code, /lockNoticeClose\.addEventListener\('click', function \(event\) \{\s*if \(event\.detail\) tapSpot = \{ x: event\.clientX, y: event\.clientY, until: performance\.now\(\) \+ 600 \};/);
});

test("조용 모드에서는 15번째 칭찬 목소리를 내지 않고, 아니면 그대로 한 번 낸다", () => {
  for (const [quiet, voices] of [[true, 0], [false, 1]]) {
    let played = 0;
    const ctx = { window: { EnglishReading: { mountCelebration() { played++; return { destroy() {} }; } } }, document: { getElementById: () => ({}) }, celebrationView: null, quietToday: () => quiet };
    vm.createContext(ctx); vm.runInContext(fn("celebrateRound") + "; celebrateRound();", ctx);
    assert.equal(played, voices);
  }
});

test("가로로 든 휴대폰처럼 낮은 화면에서는 티켓·글을 줄여 단추가 화면 안에 들어온다", () => {
  const m = html.match(/@media \(max-height: 520px\) \{([\s\S]*?)\n  \}/);
  assert.ok(m, "낮은 화면용 규칙");
  assert.match(m[1], /\.fx-ticket \{ width: auto; height: min\(36vh, 190px\); \}/);
  assert.match(m[1], /\.fx-party \.fx-go \{/);
});

test("느린 기기에서는 티켓 층을 가볍게: 색종이를 빼고 햇살을 돌리지 않는다", () => {
  const code = html.slice(html.indexOf("/* hub-fx:start */"), html.indexOf("/* hub-fx:end */"));
  assert.match(code, /openParty\(free, Date\.now\(\) - asked > 450\);/, "0.3초 뒤에 뜰 층이 0.45초를 넘겨 뜨면 느린 기기로 본다");
  assert.match(code, /party = make\('div', lite \? 'fx-party fx-lite' : 'fx-party', document\.body\);/);
  assert.match(code, /if \(!calm && !lite\) \{\s*var bits = make\('div', 'fx-confetti', wrap\)/);
  assert.match(html, /\.fx-party\.fx-lite \.fx-rays \{ animation: none; \}/);
  assert.match(html, /\.fx-party \.fx-go:not\(\[hidden\]\) \{ animation: fx-pop-in \.3s ease-out both; \}/, "단추는 보일 때 튀어나온다(가려진 동안 헛도는 애니메이션 없음)");
});
