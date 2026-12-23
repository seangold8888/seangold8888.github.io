"use strict";
// 보상 연출(정답 순간 · 캡슐 · 결과 · 파티)이 지켜야 하는 약속: 소리는 설정을 따르고, 새 소리를 코드로 만들지 않고, 공부 규칙을 건드리지 않는다.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const app = read("app.js"), html = read("index.html"), css = read("reward.css"), party = read("party/party.js"), partyCss = read("party/party.css");

test("new main-game sounds follow the parent sound setting and are recordings only", () => {
  assert.match(app, /function sfx\(name, o\) \{\s*if \(!state\.sound \|\| !window\.GameSfx\) return;/, "every effect goes through the sound setting");
  assert.match(app, /function ding\(ok, rate\) \{ sfx\(/, "the answer chime uses the same gate");
  assert.doesNotMatch(app + party, /createOscillator|speechSynthesis/, "no synthesized sound");
  const names = JSON.parse(app.match(/const SFX = (\[[^\]]+\])/)[1]);
  for (const n of names) assert.ok(fs.existsSync(path.join(__dirname, "../../assets/sfx", n + ".mp3")), n + ".mp3 exists");
  assert.doesNotMatch(app, /sfx\("no"/, "a wrong answer stays quiet");
});

test("streak is counted from this session's results, without a new storage key", () => {
  assert.match(app, /function streakRun\(\) \{ let n = 0; for \(let i = results\.length - 1; i >= 0 && results\[i\]\.firstTry; i--\) n\+\+; return n; \}/);
  assert.doesNotMatch(app, /state\.(combo|streakRun|bestRun)/);
  assert.match(app, /const run = firstTry \? streakRun\(\) \+ 1 : 0/, "a helped or retried answer resets quietly");
});

test("the keypad keeps its place while locked after a correct answer", () => {
  assert.match(app, /\$\("keypad"\)\.hidden=true; \$\("hintBtn"\)\.hidden=true; \$\("togetherBtn"\)\.hidden=true; \$\("quiz"\)\.classList\.add\("solved-wait"\);/, "input lock (hidden) is unchanged");
  assert.match(css, /#quiz\.solved-wait \.keypad\[hidden\] \{[^}]*pointer-events: none/);
  assert.match(html, /reward\.css\?v=\d+/);
});

test("capsule prize is decided and saved before the reveal animation, and reduced motion skips it", () => {
  const click = app.slice(app.indexOf('cap.addEventListener("click"'), app.indexOf("box.appendChild(cap);"));
  assert.ok(click.indexOf("S.save(storage, state);") < click.indexOf("capTimer = setTimeout"), "save comes first");
  assert.match(click, /if \(calm\(\)\) \{ img\.src = openSrc; capTimer = setTimeout\(function \(\) \{ renderResult\(prize\); \}, 450\); return; \}/);
});

test("party reactions only decorate: rules stay in the engine and motion can be turned off", () => {
  assert.match(party, /const result=E\.act\(state,action,value\);if\(result==='ignored'\)return;persist\(\);render\(\);/);
  assert.doesNotMatch(party.slice(party.indexOf("function react("), party.indexOf("function dispatch(")), /state\.[a-zA-Z.]+\s*(=[^=]|\+\+|--|\.push)/, "react() never changes party state");
  assert.match(partyCss, /@media\(prefers-reduced-motion:reduce\)\{\.balloon\.fly:before\{display:none\}\}/);
});

test("placement check keeps the keypad place too, and leaving stops the pending next question", () => {
  const fn = app.slice(app.indexOf("function placementAnswer("), app.indexOf("function finishPlacement("));
  assert.match(fn, /\$\("keypad"\)\.hidden = true; \$\("quiz"\)\.classList\.add\("check-wait"\);/, "input lock is unchanged");
  assert.match(fn, /nextTimer = setTimeout\(placementNext, r\.ok \? 550 : 750\);/, "quitBtn clears nextTimer");
  assert.match(app, /classList\.remove\("solved-wait", "check-wait"\)/);
  assert.match(css, /#quiz\.check-wait \.keypad\[hidden\] \{[^}]*pointer-events: none/);
  assert.doesNotMatch(css, /check-wait \.help-btn/, "hint buttons stay hidden during the check");
});
