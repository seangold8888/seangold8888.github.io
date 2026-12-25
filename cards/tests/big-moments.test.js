"use strict";
// 큰 순간 연출(필살기·승리·결과 창·보스 등장 소리), 첫 전투 몸풀기, 폰 세로 무대 고정.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { fakeAudio } = require("./fake-audio.js");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const audioSource = read("js/audio.js");
const momentsSource = read("js/big-moments.js");

// 클래스 이름으로만 찾는 아주 작은 가짜 DOM.
class Node {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.parentElement = null; this.className = ""; this.textContent = ""; this.offsetWidth = 0;
    const props = {};
    this.style = { setProperty: (key, value) => { props[key] = value; }, removeProperty: (key) => { delete props[key]; }, props };
    const names = () => this.className.split(/\s+/).filter(Boolean);
    this.classList = {
      add: (...list) => { this.className = [...new Set(names().concat(list))].join(" "); },
      remove: (...list) => { this.className = names().filter((name) => !list.includes(name)).join(" "); },
      contains: (name) => names().includes(name),
      toggle: (name, on) => { on ? this.classList.add(name) : this.classList.remove(name); }
    };
  }
  setAttribute() {}
  getBoundingClientRect() { return this.rect || { left: 0, top: 0, width: 100, height: 100 }; }
  append(...nodes) { nodes.forEach((node) => { node.parentElement = this; this.children.push(node); }); }
  prepend(node) { node.parentElement = this; this.children.unshift(node); }
  replaceChildren(...nodes) { this.children = []; this.textContent = ""; this.append(...nodes); }
  remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter((node) => node !== this); this.parentElement = null; }
  all() { return this.children.flatMap((node) => [node].concat(node.all())); }
  querySelectorAll(selector) {
    const wanted = selector.split(",").map((part) => part.trim().replace(/^\./, ""));
    return this.all().filter((node) => wanted.some((name) => node.classList.contains(name)));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
}

function loadMoments(options) {
  const calls = [];
  const timers = [];
  const sandbox = {
    document: { createElement: (tag) => new Node(tag) },
    matchMedia: () => ({ matches: Boolean(options && options.reduced) }),
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout: (id) => { if (timers[id - 1]) timers[id - 1].fn = null; },
    CardAudio: new Proxy({}, { get: (_, name) => () => calls.push(name) })
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(momentsSource, sandbox, { filename: "cards/js/big-moments.js" });
  const arena = new Node("div");
  const enemySide = new Node("div"), playerSide = new Node("div"), enemySlot = new Node("div"), playerSlot = new Node("div");
  arena.rect = { left: 0, top: 0, width: 800, height: 600 };
  playerSlot.rect = { left: 500, top: 100, width: 200, height: 400 };
  enemySide.append(enemySlot); playerSide.append(playerSlot); arena.append(enemySide, playerSide);
  return { api: sandbox.CardBigMoments, stage: sandbox.CardBigMoments.createStage(arena), arena, enemySlot, playerSlot, playerSide, calls, timers };
}

async function activeAudio() {
  const fake = fakeAudio();
  vm.runInNewContext(audioSource, fake.sandbox, { filename: "cards/js/audio.js" });
  const Audio = fake.window.CardAudio;
  Audio.prime();
  await fake.settle();
  return { Audio, started: fake.started, names: fake.names };
}

test("큰 순간 소리는 전부 공용 녹음이고 음소거면 나지 않는다", async () => {
  const { Audio, started, names } = await activeAudio();
  assert.equal(Audio.ultimateCharge(), true);
  assert.deepEqual(names(), ["charge"]);
  started.length = 0;
  Audio.ultimateImpact();
  assert.deepEqual(names().sort(), ["boombig", "firework"]);
  assert.ok(started.find((voice) => voice.name === "firework").startAt > started.find((voice) => voice.name === "boombig").startAt, "폭죽은 쾅 소리 뒤에");
  started.length = 0;
  Audio.bossEnter();
  assert.deepEqual(names(), ["bossin"]);
  started.length = 0;
  Audio.win();
  assert.deepEqual(names(), ["winbig", "cheer"]);
  assert.ok(started[1].startAt > started[0].startAt, "환호는 승리 음악 조금 뒤에");
  started.length = 0;
  Audio.victoryStars();
  assert.deepEqual(names(), ["star", "star", "star"]);
  const rates = started.map((voice) => voice.playbackRate.value);
  assert.ok(rates[0] < rates[1] && rates[1] < rates[2], "별 소리는 한 음씩 올라간다");
  assert.ok(started[0].startAt < started[1].startAt && started[1].startAt < started[2].startAt);

  const muted = {
    window: {}, document: { hidden: false }, setTimeout, clearTimeout,
    localStorage: { getItem: (key) => (key === "cards_muted" ? "1" : null), setItem() {} }
  };
  vm.runInNewContext(audioSource, muted, { filename: "cards/js/audio.js" });
  ["ultimateCharge", "ultimateImpact", "bossEnter"].forEach((name) => assert.equal(muted.window.CardAudio[name](), null, name));
  assert.doesNotThrow(() => { muted.window.CardAudio.win(); muted.window.CardAudio.victoryStars(); });
});

test("필살기: 누르면 기를 모으고, 닿으면 번쩍·별 조각이 한 번 터진다", () => {
  const { api, stage, arena, enemySlot, playerSlot, playerSide, calls } = loadMoments();
  assert.equal(stage.charge(playerSlot), api.CHARGE_MS);
  assert.ok(arena.classList.contains("is-ultimate-charge"));
  assert.ok(playerSide.classList.contains("is-ultimate-side"));
  assert.equal(arena.querySelector(".ultimate-banner").textContent, "슈퍼 스토리!");
  assert.ok(arena.querySelector(".ultimate-dim"));
  assert.deepEqual(calls, ["ultimateCharge"]);

  stage.impact(enemySlot);
  assert.ok(!arena.classList.contains("is-ultimate-charge"));
  assert.ok(!playerSide.classList.contains("is-ultimate-side"));
  assert.equal(arena.querySelector(".ultimate-banner"), null);
  assert.ok(arena.classList.contains("is-ultimate-hit"));
  assert.ok(arena.querySelector(".ultimate-flash"));
  assert.equal(arena.querySelector(".ultimate-shards").children.length, 12);
  assert.deepEqual(calls, ["ultimateCharge", "ultimateImpact"]);

  // 막힌 필살기: 어둠만 걷고 번쩍·소리는 없다.
  const blocked = loadMoments();
  blocked.stage.charge(blocked.playerSlot);
  blocked.stage.impact(null);
  assert.ok(!blocked.arena.classList.contains("is-ultimate-hit"));
  assert.equal(blocked.arena.querySelector(".ultimate-dim"), null);
  assert.deepEqual(blocked.calls, ["ultimateCharge"]);
});

test("이긴 순간: 색종이는 40조각까지, 보스전은 도장과 겹치지 않게 색종이만", () => {
  const { api, stage, arena, playerSlot } = loadMoments();
  assert.equal(stage.victory(playerSlot, { boss: false }), api.VICTORY_MS);
  assert.equal(api.VICTORY_MS, 1400);
  assert.equal(arena.querySelector(".victory-banner").textContent, "승리!");
  assert.equal(arena.querySelector(".victory-confetti").children.length, 40);
  assert.ok(playerSlot.classList.contains("is-victory-hero"));
  assert.equal(playerSlot.style.props["--win-x"], "-200px", "내 카드는 무대 가운데로 간다");
  stage.reset();
  assert.equal(arena.querySelectorAll(".victory-banner, .victory-confetti").length, 0);
  assert.ok(!playerSlot.classList.contains("is-victory-hero") && !arena.classList.contains("is-victory"));

  const boss = loadMoments();
  boss.stage.victory(boss.playerSlot, { boss: true });
  assert.equal(boss.arena.querySelector(".victory-banner"), null);
  assert.ok(!boss.playerSlot.classList.contains("is-victory-hero"));
  assert.equal(boss.arena.querySelector(".victory-confetti").children.length, 40);
});

test("동작 줄이기: 색종이·번쩍·카드 이동은 빼고 글자와 소리만", () => {
  const { stage, arena, enemySlot, playerSlot, calls } = loadMoments({ reduced: true });
  stage.charge(playerSlot);
  assert.ok(arena.querySelector(".ultimate-banner"));
  stage.impact(enemySlot);
  assert.equal(arena.querySelectorAll(".ultimate-flash, .ultimate-shards").length, 0);
  assert.ok(stage.victory(playerSlot, { boss: false }) < 1400);
  assert.ok(arena.querySelector(".victory-banner"));
  assert.equal(arena.querySelector(".victory-confetti"), null);
  assert.ok(!playerSlot.classList.contains("is-victory-hero"));
  assert.deepEqual(calls, ["ultimateCharge", "ultimateImpact"]);
  const css = read("big-moments.css");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.ultimate-banner,[\s\S]*?animation: none;/);
});

test("결과 창: 이기면 카드 얼굴과 별 셋, 지면 원래 차분한 모양", () => {
  const { api, calls } = loadMoments();
  const dialog = new Node("dialog");
  const stars = new Node("div");
  stars.className = "result-stars";
  dialog.append(stars);
  api.dressResult(dialog, { art: "art/jaei.webp" });
  assert.ok(dialog.classList.contains("is-victory"));
  assert.match(stars.querySelector(".result-hero").style.backgroundImage, /art\/jaei\.webp/);
  assert.equal(stars.querySelector(".result-star-row").children.length, 3);
  assert.equal(dialog.querySelector(".result-confetti").children.length, api.RESULT_CONFETTI);
  assert.deepEqual(calls, ["victoryStars"]);
  // 진 창: 쉬러 가는 카드 얼굴 + 별 하나, 색종이는 없다.
  api.dressResult(dialog, { art: "art/taeo.webp", lost: true });
  assert.match(stars.querySelector(".result-hero").style.backgroundImage, /art\/taeo\.webp/);
  assert.deepEqual(Array.from(stars.querySelector(".result-star-row").children, b => b.textContent), ["✦", "⭐", "✦"]);
  assert.equal(dialog.querySelector(".result-confetti"), null);

  api.dressResult(dialog, null);
  assert.ok(!dialog.classList.contains("is-victory"));
  assert.equal(stars.textContent, "✦ ⭐ ✦");
  assert.equal(dialog.querySelector(".result-confetti"), null);
  assert.deepEqual(calls, ["victoryStars"], "진 판에는 별 소리가 없다");
});

test("전투 흐름에 묶여 있다: 필살기 기 모으기, 턴 표시 유지, 승리 연출 뒤 결과 창, 보스 등장 소리", () => {
  const app = read("js/app.js");
  const html = read("index.html");
  assert.ok(html.indexOf("js/big-moments.js?v=2") > html.indexOf("js/audio.js?v="));
  assert.ok(html.indexOf("js/big-moments.js?v=2") < html.indexOf("js/app.js?v="));
  assert.match(html, /big-moments\.css\?v=2/);
  assert.match(app, /if \(action\.type === "ultimate" && bigMoments\) chargeUltimate\(previousGame\);/);
  assert.match(app, /function chargeUltimate\(previousGame\) \{[\s\S]*?busy = true;[\s\S]*?session === battleSession && game\) animateAction\("player", previousGame\);[\s\S]*?bigMoments\.charge\(dom\.playerCardSlot\)/);
  assert.match(app, /if \(bigMoments && techniquePlan && techniquePlan\.ultimate\) \{\s*bigMoments\.impact\(techniquePlan\.actualImpact/);
  // 내 기술 연출이 끝날 때까지 "나의 턴"·"예고"로 둔다.
  assert.match(app, /const shownTurn = flags\.turnOf \|\| displayGame\.turn;/);
  assert.match(app, /renderEnemyIntent\(shownTurn\)/);
  assert.equal((app.match(/turnOf: actor,/g) || []).length, 2);
  // 필살기 피해 숫자는 맞은 카드 위에 한 번만.
  assert.doesNotMatch(app, /"🌟 -" \+ damage\.amount/);
  assert.match(app, /bigMoments\.victory\(dom\.playerCardSlot, \{ boss: bossWait > 0 \}\)/);
  assert.match(app, /Math\.max\(Math\.max\(350, bossWait\), winWait\)/);
  assert.match(app, /dressResult\(dom\.resultDialog, \{ art: artUrl\(selectedCard\), lost: !victory \}\)/);
  assert.match(app, /if \(bigMoments\) bigMoments\.reset\(\);/);
  assert.match(read("js/boss-stage.js"), /later\(\(\) => \{ slam\(\); sound\("strongHit"\); sound\("bossEnter"\); \}, 380\);/);
});

test("0장(첫 전투)은 몸풀기: 상대는 이야기 조각을 쓰지 않고, 켜진 공격만 눌러도 이긴다", () => {
  const app = read("js/app.js");
  const ui = read("js/campaign-ui.js");
  assert.match(ui, /final: opponent\.boss && progress\.chapter === 7, chapter: progress\.chapter,/);
  assert.match(app, /const warmUp = Boolean\(expedition && expedition\.chapter === 0\);/);
  assert.match(app, /enemyFragments: warmUp \? \[\] : window\.CardEngine\.drawFragments\(fragmentPool, Math\.random, 3\)/);
  // 내 조각·문제·필살기 조건은 그대로다.
  assert.match(app, /playerFragments: window\.CardEngine\.drawFragments\(fragmentPool, Math\.random, 3\),/);
  assert.match(app, /"노란 불이 켜진 기술을 눌러요!"/);
  assert.match(app, /classList\.toggle\("is-first-hint", Boolean\(game && firstTurnHint && !busy && game\.turn === "player"\)\)/);

  const Engine = require("../js/engine.js");
  const Campaign = require("../js/campaign.js");
  const data = JSON.parse(read("cards.json"));
  const seeded = (seed) => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  for (const id of ["jaei", "taeo"]) {
    const me = data.cards.find((card) => card.id === id);
    let wins = 0;
    for (let round = 0; round < 60; round += 1) {
      const rng = seeded(1000 + round * 7919);
      const foe = Campaign.encounter(0, 0, data.cards, {});
      let state = Engine.createGame(me, foe.card, { ...foe.options, playerFragments: Engine.drawFragments(data.fragments, rng, 3), enemyFragments: [] });
      for (let step = 0; !state.winner && step < 150; step += 1) {
        const lit = Engine.getAvailableActions(state).filter((action) => action.type === "attack");
        const action = state.turn === "player" ? (lit[0] || { type: "rest" }) : (Engine.chooseAiAction(state, rng) || { type: "rest" });
        state = Engine.performAction(state, action, rng);
        assert.ok(!(state.events || []).some((event) => event.type === "fragment_used" && event.actor === "enemy"), "상대는 조각을 쓰지 않는다");
      }
      if (state.winner === "player") wins += 1;
    }
    assert.equal(wins, 60, id + " 켜진 공격만 누르기");
  }
});

test("폰 세로: 무대를 위 막대 아래에 붙여 두고, 아이패드 배치는 건드리지 않는다", () => {
  const css = read("big-moments.css");
  const phone = css.match(/@media \(max-width: 680px\) and \(orientation: portrait\) and \(min-height: 600px\) \{[\s\S]*?\n\}/)[0];
  assert.match(phone, /\.in-battle \.arena \{[\s\S]*?position: sticky;[\s\S]*?top: calc\(var\(--topbar-h\) \+ env\(safe-area-inset-top\)\);[\s\S]*?background-color: #17122f;/);
  assert.match(phone, /\.in-battle \.battle-card-slot \.combat-facts \{ display: none; \}/);
  // 무대 고정 규칙은 폰 세로 안에만 있다.
  assert.equal((css.match(/position: sticky/g) || []).length, 1);
  assert.doesNotMatch(css, /별빛/);
});

test("다듬기: 앱을 나갔다 와도 턴 표시가 맞고, 승리 글자·금색 숫자·노란 불 단추가 보인다", () => {
  const app = read("js/app.js");
  const css = read("big-moments.css");
  // 늦게 온 피해 표시(hitStopTimer)가 다음 턴 표시를 덮지 않는다.
  assert.match(app, /actionTimer = setTimeout\(function \(\) \{\s*if \(session !== battleSession \|\| !game\) return;[^;]*?clearTimeout\(hitStopTimer\);\s*renderBattle\(\);/);
  const banner = Number(css.match(/\.victory-banner \{\s*top: 80%;\s*z-index: (\d+);/)[1]);
  const confetti = Number(css.match(/\.victory-confetti \{ z-index: (\d+);/)[1]);
  assert.ok(banner > confetti, "승리 글자가 색종이 위");
  assert.match(css.slice(css.lastIndexOf("@media (prefers-reduced-motion: reduce)")), /\.arena\.is-ultimate-hit \.damage-pop \{ animation: none; opacity: 1;/);
  assert.match(app, /if \(firstTurnHint\) \{[\s\S]*?lit\.scrollIntoView\(\{ block: "nearest"/);
  // 화면이 내려가는 동안 단추 칸을 잠그고, 전투를 떠나면 바로 푼다.
  assert.match(app, /lit\.scrollIntoView[\s\S]*?panel\.style\.pointerEvents = "none";[\s\S]*?if \(session !== battleSession\) return;[\s\S]*?if \(shown < 700\) requestAnimationFrame\(settle\);\s*else panel\.style\.pointerEvents = "";/);
  assert.match(app, /function resetBattleFlow\(\) \{[\s\S]*?firstTurnHint = false;\s*dom\.actionList\.closest\("\.action-panel"\)\.style\.pointerEvents = "";/);
});

test("화면 아이콘과 장마다의 무대 그림이 파일로 있고 html·css 에 묶여 있다", () => {
  const fs = require("node:fs"), path = require("node:path"), root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.ok(html.indexOf("js/ui-icons.js?v=1") > 0 && html.indexOf("js/ui-icons.js?v=1") < html.indexOf("js/card-view.js"));
  for (const file of ["art/ui/icons.webp", ...["home", "village", "temple", "ship", "field", "west"].map(n => "art/bg/arena-" + n + ".webp")]) {
    assert.ok(fs.existsSync(path.join(root, file)), file);
    assert.ok(css.includes(file), file);
  }
});
