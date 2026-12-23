"use strict";
// 첫 화면 게임 타일(12-23): 잠긴 타일·티켓으로 들어가기 연출. 티켓 차감과 놀이 횟수 세기는 그대로.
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

test("타일을 눌렀을 때: 이동 중 두 번째 탭은 무시, 잠긴 타일은 이동 없음, 티켓을 썼으면 도장", () => {
  const ctx = {}; vm.createContext(ctx); vm.runInContext(fn("fxEnterKind"), ctx);
  const kind = ctx.fxEnterKind;   // (기존 처리기가 막았는가, 이미 이동 중인가, 이번 탭으로 티켓을 썼는가)
  assert.equal(kind(false, true, true), "ignore");
  assert.equal(kind(true, true, false), "ignore");
  assert.equal(kind(true, false, false), "locked");
  assert.equal(kind(false, false, true), "ticket");
  assert.equal(kind(false, false, false), "open");
});

test("티켓 차감 줄과 잠김 안내는 그대로이고, 연출은 그 뒤에 덧붙는다", () => {
  assert.match(html, /if \(consumeGameTicket\(\)\) return; \/\/ 이동은 그대로 진행\s*event\.preventDefault\(\);\s*showLockNotice\(card\);\s*if \(typeof hubFx !== 'undefined' && hubFx\) hubFx\.locked\(card\);/);
  const consume = fn("consumeGameTicket");
  assert.doesNotMatch(consume, /hubFx/, "티켓 계산 안에는 연출이 없다");
  assert.match(html, /lockNoticeTimer = setTimeout\(hideLockNotice, 3200\);/);
  assert.match(html, /id="lockNoticeGo"[^>]*>Go study ▲<\/button>/);
});

test("이동을 늦추는 처리기는 티켓 처리기보다 뒤에 등록되고, 뒤로가기로 돌아오면 연출을 치운다", () => {
  const consumeAt = html.indexOf("if (consumeGameTicket()) return;");
  const start = html.indexOf("/* hub-fx:start */"), end = html.indexOf("/* hub-fx:end */");
  assert.ok(consumeAt > 0 && start > consumeAt && end > start);
  const code = html.slice(start, end);
  assert.match(code, /fxEnterKind\(event\.defaultPrevented, /, "잠김/입장은 defaultPrevented 로 가른다");
  assert.match(code, /document\.addEventListener\('click', function \(event\) \{[\s\S]*?\}, true\);/, "두 번째 탭은 캡처 단계에서 막는다");
  assert.match(code, /addEventListener\('pageshow'/);
  assert.doesNotMatch(code, /state\.credit\s*=|hub2_plays|hub_last_game|saveState\(|savePlays\(/, "연출 코드는 티켓·놀이 기록을 쓰지 않는다");
});

test("잠긴 타일은 자물쇠가 크고 표지가 흐리다", () => {
  assert.match(html, /body\.locked \.card \{ opacity: 1; \}/);
  assert.match(html, /\.games\.fx-hold \.card::before \{ filter: saturate\(\.7\)/);
  assert.match(html, /\.lobby-shell \.games \.padlock \{ width: 40px; height: 40px;/);
});

test("놀이 시간이 남은 채 들어갈 때 아이패드·아이폰은 소리를 내지 않는다(돌아와서 누를 마이크 때문)", () => {
  const ctx = {}; vm.createContext(ctx); vm.runInContext(fn("fxSoundOk"), ctx);
  const code = html.slice(html.indexOf("/* hub-fx:start */"), html.indexOf("/* hub-fx:end */"));
  assert.match(code, /if \(fxSoundOk\(!ticket && !isFree\(\), quietToday\(\), ios, true\)\) \{\s*sound\(ticket \? \[\['stamp'/);
  // (공부가 이어지는 중인가, 조용 모드, 아이패드·아이폰, 손가락 입력)
  assert.equal(ctx.fxSoundOk(true, false, true, true), false, "아이패드: 놀이 시간 중 입장 = 소리 없음");
  assert.equal(ctx.fxSoundOk(false, false, true, true), true, "아이패드: 티켓으로 입장·자유 이용 = 소리");
  assert.equal(ctx.fxSoundOk(true, false, false, true), true, "다른 기기는 그대로");
});

test("잠금 겉모습 표시는 게임 줄에 붙인다(body 의 class 를 바꾸면 큰 배너 감시 코드가 매번 깨어난다)", () => {
  const code = html.slice(html.indexOf("/* hub-fx:start */"), html.indexOf("/* hub-fx:end */"));
  assert.doesNotMatch(code, /body\.classList\.(add|remove)\(/);
  assert.match(code, /rail\.classList\.add\('fx-hold'\)/);
  assert.match(html, /\.games\.fx-hold \.padlock, \.games\.fx-unlocking \.padlock \{ display: grid; \}/);
});

test("큰 배너의 Play ▶ 는 그 게임 타일을 누른 것과 같다(주소로 바로 가면 티켓을 안 거쳐 게임 화면이 돌려보낸다)", () => {
  const start = html.indexOf("document.getElementById('chPlay').addEventListener('click', function (e) {");
  const code = html.slice(start, html.indexOf("\n  });", start) + 6);
  for (const locked of [true, false]) {
    let press, tile = 0, stopped = 0, study = 0;
    vm.runInNewContext(code, {
      document: { body: { classList: { contains: () => locked } }, getElementById: id => id === "chPlay" ? { addEventListener: (_, f) => { press = f; } } : { scrollIntoView() { study++; } } },
      cur: { click() { tile++; } },
    });
    press({ preventDefault() { stopped++; } });
    assert.deepEqual([stopped, tile, study], locked ? [1, 0, 1] : [1, 1, 0]);
  }
});
