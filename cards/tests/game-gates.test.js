"use strict";
// 게임 관문(game:sanguo/…, game:odyssey/…)은 그 게임이 실제로 남기는 클리어 기록으로 열린다.
// 예전에는 아무도 저장하지 않는 story_done_game:… 키를 읽어 15장의 필살기 관문이 늘 잠겨 있었다.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const siteRoot = path.join(__dirname, "..", "..");
const appSource = fs.readFileSync(path.join(siteRoot, "cards", "js", "app.js"), "utf8");
const sanguoSource = fs.readFileSync(path.join(siteRoot, "sanguo", "src", "game", "sideScroller.js"), "utf8");
const odysseySource = fs.readFileSync(path.join(siteRoot, "odyssey", "index.html"), "utf8");

function gates() {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(siteRoot, "cards", "js", "story-gates.js"), "utf8"), sandbox);
  return sandbox.window.CardStoryGates;
}
function runtime(initial) {
  const store = new Map(Object.entries(initial || {}));
  const sandbox = {
    window: { CardEngine: {}, CardView: { artPosition: {} } }, document: { addEventListener() {} },
    location: { hostname: "example.test", search: "" }, URLSearchParams,
    localStorage: { getItem: key => (store.has(key) ? store.get(key) : null), setItem: (key, value) => store.set(key, String(value)) }
  };
  vm.runInNewContext(appSource.replace('document.addEventListener("DOMContentLoaded", init);',
    "window.GateQa = {isStoryDone, isUnlockDone, gameGateClearPhrase};"), sandbox);
  return { api: sandbox.window.GateQa, store };
}

const GAME_CARDS = ["guanyu", "zhangfei", "zhaoyun", "zhugeliang", "caocao", "simayi", "nezha", "erlangshen",
  "wumawang", "honghaier", "baigujing", "circe", "siren", "scylla", "helios"];

test("all 15 game-gated cards use a sanguo or odyssey stage", () => {
  const g = gates();
  const gameCards = Object.keys(g.cardStories).filter(id => g.cardStories[id].startsWith("game:")).sort();
  assert.deepEqual(gameCards, GAME_CARDS.slice().sort());
  for (const id of GAME_CARDS) assert.match(g.cardStories[id], /^game:(sanguo|odyssey)\/[a-zA-Z]+$/, id);
});

test("sanguo gates open from the record the sanguo game writes on a win (sanguo_clear_<stage>)", () => {
  // 삼국지 게임 소스: 이기면 sanguo_clear_ + stageKey 에 "1"을 저장한다.
  assert.match(sanguoSource, /if \(win\) \{[\s\S]{0,120}localStorage\.setItem\('sanguo_clear_' \+ stageKey, '1'\)/);
  const g = gates();
  const sanguo = GAME_CARDS.filter(id => g.cardStories[id].startsWith("game:sanguo/"));
  assert.equal(sanguo.length, 11);
  for (const id of sanguo) {
    const storyId = g.cardStories[id], stage = storyId.split("/")[1];
    // 그 스테이지가 삼국지 게임에 실제로 있는 이름인지(진영 표의 키) 확인한다.
    assert.match(sanguoSource, new RegExp("^  " + stage + ": \\{ faction:", "m"), stage);
    const empty = runtime();
    assert.equal(empty.api.isStoryDone(storyId), false, id + " locked before the clear");
    const legacyOnly = runtime({ ["story_done_" + storyId]: "1" });
    assert.equal(legacyOnly.api.isStoryDone(storyId), false, id + " never trusts the unused story_done_game key");
    const other = runtime({ sanguo_clear_nanman: "1" });
    assert.equal(other.api.isStoryDone(storyId), false, id + " another stage does not count");
    const cleared = runtime({ ["sanguo_clear_" + stage]: "1" });
    assert.equal(cleared.api.isStoryDone(storyId), true, id + " opens after the clear");
    assert.equal(cleared.api.isUnlockDone(storyId), true, id);
  }
  const { api } = runtime();
  assert.equal(api.gameGateClearPhrase("game:sanguo/hulao"), "삼국지 「호로관 전투」를 깨면");
  assert.equal(api.gameGateClearPhrase("game:sanguo/guandu"), "삼국지 「관도대전」을 깨면");
  assert.equal(api.gameGateClearPhrase("game:sanguo/heavenpalace"), "서유기 「천궁대전」을 깨면");
});

test("odyssey gates open from ody_progress.stages[<stage>].cleared, as the odyssey game stores it", () => {
  // 오디세이 게임 소스: 스테이지 id 목록과, 깬 스테이지를 ody_progress 에 cleared:true 로 저장하는 코드.
  const stageIds = JSON.parse(odysseySource.match(/const STAGE_IDS = (\[[^\]]+\]);/)[1].replace(/'/g, '"'));
  assert.match(odysseySource, /progress\.stages\[id\] = \{\s*cleared: true/);
  assert.match(odysseySource, /localStorage\.setItem\('ody_progress', JSON\.stringify\(progress\)\)/);
  const g = gates();
  const odyssey = GAME_CARDS.filter(id => g.cardStories[id].startsWith("game:odyssey/"));
  assert.deepEqual(odyssey, ["circe", "siren", "scylla", "helios"]);
  for (const id of odyssey) {
    const storyId = g.cardStories[id], stage = storyId.split("/")[1];
    assert.ok(stageIds.includes(stage), stage + " is a real odyssey stage");
    const progress = stages => JSON.stringify({ version: 3, wisdom: 1, stages });
    assert.equal(runtime().api.isStoryDone(storyId), false, id);
    assert.equal(runtime({ ["story_done_" + storyId]: "1" }).api.isStoryDone(storyId), false, id);
    assert.equal(runtime({ ody_progress: progress({ [stage]: { cleared: false, bestStars: 0 } }) }).api.isStoryDone(storyId), false, id + " not cleared yet");
    assert.equal(runtime({ ody_progress: progress({ cyclops: { cleared: true } }) }).api.isStoryDone(storyId), false, id + " another stage does not count");
    assert.equal(runtime({ ody_progress: "broken" }).api.isStoryDone(storyId), false, id);
    const cleared = runtime({ ody_progress: progress({ [stage]: { cleared: true, bestStars: 2 } }) });
    assert.equal(cleared.api.isStoryDone(storyId), true, id + " opens after the clear");
  }
  const { api } = runtime();
  assert.equal(api.gameGateClearPhrase("game:odyssey/circe"), "오디세이 3장 「키르케의 섬」을 깨면");
  assert.equal(api.gameGateClearPhrase("game:odyssey/sirens"), "오디세이 5장 「세이렌의 바다」를 깨면");
  assert.equal(api.gameGateClearPhrase("wonder:zeus"), null);
  assert.equal(api.gameGateClearPhrase("legend:sejong"), null);
});

test("locked game gates say 깨면, not 들으면, and send the child to the game", () => {
  const status = appSource.slice(appSource.indexOf("function renderStoryGate()"), appSource.indexOf("function showStoryListeningGate()"));
  assert.match(status, /gamePhrase \? gamePhrase \+ " 필살기 관문이 열려요"/);
  assert.match(status, /gamePhrase \? "게임하러 가기"/);
  const dialog = appSource.slice(appSource.indexOf("function showStoryListeningGate()"), appSource.indexOf("function normalizedQuizChoice("));
  assert.match(dialog, /gamePhrase \? "게임을 깨고 관문을 열어요"/);
  assert.match(dialog, /storyId\.startsWith\("game:sanguo\/"\) \? \{href:"\.\.\/sanguo\/"/);
  assert.match(dialog, /storyId\.startsWith\("game:odyssey\/"\) \? \{href:"\.\.\/odyssey\/"/);
});
