"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const Engine = require("../js/engine.js");
const root = path.join(__dirname, "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "cards.json"), "utf8"));
// Compare historical content excluding only the approved five-element migration.
// HP, skills, art and all other fields must retain their original fingerprints.
function legacyJson(cards) {
  return JSON.stringify(require("./approved-card-baseline.cjs").beforeMidasRollback(cards).map(card => {
    const copy = structuredClone(card);
    delete copy.element;
    if (copy.id === "perseus") copy.passive.desc = "약점 ×2를 받지 않는다";
    return copy;
  }));
}
const g1Ids = ["zeus", "poseidon", "hades", "apollo"];
const g2Ids = ["minotaur", "cerberus", "hydra", "sphinx"];
const g3Ids = ["achilles", "theseus", "artemis", "atalanta"];
const g4Ids = ["athena", "hermes", "orpheus", "prometheus"];
const laterIds = g3Ids.concat(g4Ids);
const eastIds = ["guanyu", "zhangfei", "zhaoyun", "zhugeliang", "caocao", "simayi", "nezha", "erlangshen", "wumawang", "honghaier", "baigujing"];
const familyIds = ["jaei", "taeo", "appa", "eomma"];
const legendIds = [
  "yisunshin", "euljimundeok", "ganggamchan", "kwonyul",
  "sherlockholmes", "doctorwatson", "arsenelupin", "moriarty",
  "gearwing", "starshield", "thunderguard", "redknot",
  "walllizard", "neonjumper", "moonmoth", "ppungdetective"
];
const odysseyIds = ["circe", "siren", "scylla", "helios"];
const campaignIds = ["sseugumi", "sejong", "jangyeongsil", "heojun", "shinsaimdang", "jeongyakyong", "kimhongdo", "yugwansun", "kimgu", "jaewing", "yunchan", "yungeon", "taeppul", "chanppul", "geonppul"];
const ids = g1Ids.concat(g2Ids, laterIds);
const get = id => data.cards.find(card => card.id === id);
function appRuntime(hostname = "seangold8888.github.io", search = "") {
  const store = new Map();
  const dom = Object.fromEntries(["lockedArt", "lockedTitle", "lockedDescription", "lockedDialog"].map(id => [id, {style: {}, textContent: "", showModal() { this.open = true; }}]));
  const dialogAction = {hidden: false};
  dom.lockedDialog.querySelector = () => dialogAction;
  const sandbox = {window: {CardEngine: Engine, CardView: {artPosition: {}}}, document: {addEventListener() {}, getElementById(id) { return dom[id]; }}, location: {hostname, search}, URLSearchParams, localStorage: {getItem(key) { return store.get(key) || null; }}};
  const source = fs.readFileSync(path.join(root, "js/app.js"), "utf8").replace('document.addEventListener("DOMContentLoaded", init);', 'window.GreekQa = {isUnlocked, unlockLeadPhrase, openLockedDialog, cacheDom, getUnlockSnapshot, setCards(value) { cards = value; }};');
  vm.runInNewContext(source, sandbox);
  const api = sandbox.window.GreekQa;
  api.cacheDom(); api.setCards(data.cards);
  return {api, store, dom, sandbox};
}
function gatesRuntime() {
  const sandbox = {window: {}};
  vm.runInNewContext(fs.readFileSync(path.join(root, "js/story-gates.js"), "utf8"), sandbox);
  return sandbox.window.CardStoryGates;
}
test("G1 stays byte-for-byte stable after G4 except the deliberate Sun Wukong C1 activation", () => {
  const afterG1Ids = g2Ids.concat(laterIds, eastIds, familyIds, legendIds, odysseyIds, campaignIds);
  const g1Data = data.cards.filter(card => !afterG1Ids.includes(card.id));
  const g1Collection = data.collection.filter(id => !afterG1Ids.includes(id));
  assert.equal(g1Data.length, 28);
  assert.deepEqual(g1Collection.slice(-4), g1Ids);
  const old = g1Data.filter(card => !g1Ids.includes(card.id) && card.id !== "sunwukong");
  assert.equal(old.length, 23);
  assert.equal(crypto.createHash("sha256").update(legacyJson(old)).digest("hex"), "8df8852572868c0eef4d58af7af734687f43ebc6dbc0f05386ad9a15a193d858");
  assert.equal(crypto.createHash("sha256").update(legacyJson(g1Data)).digest("hex"), "26fc1feeec0443ad690ee084a8e30b53a1593328da55e4d991ee55f6481c9b05");
  assert.deepEqual(g1Data.reduce((counts, card) => { counts[card.type] = (counts[card.type] || 0) + 1; return counts; }, {}), {brave: 6, wise: 6, magic: 10, monster: 6});
  for (const id of g1Ids) {
    const card = get(id);
    assert.equal(Engine.isBattleCard(card), true, id);
    assert.equal(card.type, "magic");
    assert.ok(!["coin_evade", "heal_40"].includes(card.passive?.fx));
    for (const attack of card.attacks) {
      assert.equal(attack.dmg % 10, 0);
      assert.notEqual(attack.fx, "heal_40");
      if (attack.fx === "skip_next_enemy") assert.ok(attack.dmg > 0);
    }
    const max = Math.max(...card.attacks.map(a => a.dmg));
    const attack = (max <= 20 ? 1 : max === 30 ? 2 : max === 40 ? 3 : max <= 60 ? 4 : 5) + (card.passive?.fx === "boost_20_below_half" ? 1 : 0);
    const defense = (card.hp <= 40 ? 1 : card.hp <= 60 ? 2 : card.hp === 70 ? 3 : card.hp <= 100 ? 4 : 5) + (["reduce_dmg_10", "first_hit_zero"].includes(card.passive?.fx) ? 1 : 0);
    const spirit = 2 + card.attacks.filter(a => ["steal_star_1", "weaken_next_20"].includes(a.fx)).length;
    assert.deepEqual(card.stats, {attack: Math.min(5, attack), defense: Math.min(5, defense), spirit: Math.min(5, spirit)});
  }
});

test("G2 adds exactly four playable monster cards and preserves the C1-adjusted first 28 cards", () => {
  const g2Data = data.cards.filter(card => !laterIds.concat(eastIds, familyIds, legendIds, odysseyIds, campaignIds).includes(card.id));
  const g2Collection = data.collection.filter(id => !laterIds.concat(eastIds, familyIds, legendIds, odysseyIds, campaignIds).includes(id));
  assert.equal(g2Data.length, 32);
  assert.equal(g2Collection.length, 32);
  assert.equal(new Set(g2Collection).size, 32);
  assert.deepEqual(g2Collection.slice(-4), g2Ids);
  const earlier = g2Data.filter(card => !g2Ids.includes(card.id));
  assert.equal(crypto.createHash("sha256").update(legacyJson(earlier)).digest("hex"), "26fc1feeec0443ad690ee084a8e30b53a1593328da55e4d991ee55f6481c9b05");
  assert.deepEqual(g2Data.reduce((counts, card) => { counts[card.type] = (counts[card.type] || 0) + 1; return counts; }, {}), {brave: 6, wise: 6, magic: 10, monster: 10});
  const utilities = new Set(["heal_40", "weaken_next_20", "skip_next_enemy", "steal_star_1", "gain_star_1", "dmg_half_enemy_hp", "dmg_stack_10"]);
  for (const id of g2Ids) {
    const card = get(id);
    assert.equal(Engine.isBattleCard(card), true, id);
    assert.equal(card.type, "monster");
    assert.ok(!["coin_evade", "heal_40"].includes(card.passive?.fx));
    for (const attack of card.attacks) {
      assert.equal(attack.dmg % 10, 0);
      assert.notEqual(attack.fx, "heal_40");
      if (attack.fx === "skip_next_enemy") assert.ok(attack.dmg > 0);
    }
    const max = Math.max(...card.attacks.map(a => a.dmg));
    const attack = (max <= 20 ? 1 : max === 30 ? 2 : max === 40 ? 3 : max <= 60 ? 4 : 5) +
      (["boost_20_below_half"].includes(card.passive?.fx) ? 1 : 0) +
      (card.attacks.some(a => a.fx === "dmg_stack_10") ? 1 : 0);
    const defense = (card.hp <= 40 ? 1 : card.hp <= 60 ? 2 : card.hp === 70 ? 3 : card.hp <= 100 ? 4 : 5) +
      (["reduce_dmg_10", "first_hit_zero", "revive_half_once"].includes(card.passive?.fx) ? 1 : 0);
    const spirit = 1 + card.attacks.filter(a => utilities.has(a.fx)).length;
    assert.deepEqual(card.stats, {attack: Math.min(5, attack), defense: Math.min(5, defense), spirit: Math.min(5, spirit)});
  }
});
test("G3 and G4 keep their first 40 cards byte-stable and balanced after the East expansion", () => {
  assert.equal(data.cards.length, 90);
  assert.equal(data.collection.length, 90);
  assert.equal(new Set(data.collection).size, 90);
  assert.deepEqual(data.collection.slice(32, 40), laterIds);
  assert.equal(crypto.createHash("sha256").update(legacyJson(data.cards.slice(0, 32))).digest("hex"), "5c30e745e82d360ddf18ae42b697a0bc2ca57bfcc0cd59b78806f6b549fe8abb");
  assert.equal(crypto.createHash("sha256").update(JSON.stringify(data.collection.slice(0, 32))).digest("hex"), "708ddca5dc2c6c7819274763b496bdc8c23960d856b3fbf1e6050169aa5182c6");
  assert.deepEqual(data.cards.slice(0, 40).reduce((counts, card) => { counts[card.type] = (counts[card.type] || 0) + 1; return counts; }, {}), {brave: 10, wise: 10, magic: 10, monster: 10});
  const utilities = new Set(["heal_40", "weaken_next_20", "skip_next_enemy", "steal_star_1", "gain_star_1", "dmg_half_enemy_hp", "dmg_stack_10"]);
  for (const id of laterIds) {
    const card = get(id);
    assert.equal(Engine.isBattleCard(card), true, id);
    assert.ok(!["coin_evade", "heal_40"].includes(card.passive?.fx));
    for (const attack of card.attacks) {
      assert.equal(attack.dmg % 10, 0);
      assert.notEqual(attack.fx, "heal_40");
      if (attack.fx === "skip_next_enemy") assert.ok(attack.dmg > 0);
    }
    const max = Math.max(...card.attacks.map(a => a.dmg));
    const attack = (max <= 20 ? 1 : max === 30 ? 2 : max === 40 ? 3 : max <= 60 ? 4 : 5) +
      (card.passive?.fx === "boost_20_below_half" ? 1 : 0) +
      (card.attacks.some(a => a.fx === "dmg_stack_10") ? 1 : 0);
    const defense = (card.hp <= 40 ? 1 : card.hp <= 60 ? 2 : card.hp === 70 ? 3 : card.hp <= 100 ? 4 : 5) +
      (["reduce_dmg_10", "first_hit_zero", "revive_half_once"].includes(card.passive?.fx) ? 1 : 0);
    const spirit = (card.type === "wise" ? 2 : 1) + card.attacks.filter(a => utilities.has(a.fx)).length;
    assert.deepEqual(card.stats, {attack: Math.min(5, attack), defense: Math.min(5, defense), spirit: Math.min(5, spirit)}, id);
  }
});
test("all 16 completion combinations honor AND unlocks, not OR, without changing saved progress", () => {
  const {api, store} = appRuntime();
  const stories = ["heracles", "perseus", "odyssey_cyclops", "midas"];
  for (let mask = 0; mask < 16; mask++) {
    store.clear();
    stories.forEach((story, index) => { if (mask & (1 << index)) store.set("story_done_" + story, "1"); });
    const before = [...store];
    assert.equal(api.isUnlocked(get("zeus")), (mask & 3) === 3);
    assert.equal(api.isUnlocked(get("hades")), (mask & 5) === 5);
    assert.equal(api.isUnlocked(get("poseidon")), !!(mask & 4));
    assert.equal(api.isUnlocked(get("apollo")), !!(mask & 8));
    assert.equal(api.isUnlocked(get("minotaur")), (mask & 5) === 5);
    assert.equal(api.isUnlocked(get("cerberus")), !!(mask & 1));
    assert.equal(api.isUnlocked(get("hydra")), !!(mask & 1));
    assert.equal(api.isUnlocked(get("sphinx")), (mask & 6) === 6);
    assert.equal(api.isUnlocked(get("achilles")), (mask & 7) === 7);
    assert.equal(api.isUnlocked(get("theseus")), (mask & 3) === 3);
    assert.equal(api.isUnlocked(get("artemis")), (mask & 10) === 10);
    assert.equal(api.isUnlocked(get("atalanta")), (mask & 9) === 9);
    assert.equal(api.isUnlocked(get("athena")), !!(mask & 2));
    assert.equal(api.isUnlocked(get("hermes")), !!(mask & 2));
    assert.equal(api.isUnlocked(get("orpheus")), (mask & 10) === 10);
    assert.equal(api.isUnlocked(get("prometheus")), (mask & 9) === 9);
    assert.equal(api.isUnlocked(get("redhood")), true);
    assert.equal(api.isUnlocked(get("heracles")), !!(mask & 1));
    assert.deepEqual([...store], before);
  }
  store.clear(); store.set("story_done_heracles", "true"); store.set("story_done_perseus", "1");
  assert.equal(api.isUnlocked(get("zeus")), false, "only the existing exact value 1 counts");
});
test("local preview can unlock G1 through G4, but a public preview query cannot bypass listening", () => {
  for (const id of ids) {
    assert.equal(appRuntime("127.0.0.1", "?preview=all").api.isUnlocked(get(id)), true);
    assert.equal(appRuntime("seangold8888.github.io", "?preview=all").api.isUnlocked(get(id)), false);
  }
  const {api, sandbox} = appRuntime();
  sandbox.localStorage.getItem = () => { throw Error("storage unavailable"); };
  assert.equal(api.isUnlocked(get("zeus")), false);
  assert.equal(api.isUnlocked(get("redhood")), true);
});
// 2026-12-11: 이야기 극장이 없어져 그리스 이야기 4편 대신 같은 영웅의 궁금해요 카드(wonder/)를 읽고 퀴즈를 맞히면 된다.
const wonderDone = (...wonderIds) => JSON.stringify({version: 1, cards: Object.fromEntries(wonderIds.map(id => [id, {read: 1, quiz: 1, tries: 1}]))});
test("locked dialog names every required Wonder card and refresh snapshot sees the final completion", () => {
  const {api, store, dom} = appRuntime();
  api.openLockedDialog(get("zeus"));
  assert.equal(dom.lockedDialog.open, true);
  assert.match(dom.lockedDescription.textContent, /「헤라클레스」/);
  assert.match(dom.lockedDescription.textContent, /「페르세우스」/);
  assert.match(dom.lockedDescription.textContent, /궁금해요 카드를 모두 읽고/);
  assert.doesNotMatch(dom.lockedDescription.textContent, /들으면|이야기 극장/);
  api.openLockedDialog(get("hades"));
  assert.match(dom.lockedDescription.textContent, /「헤라클레스」/);
  assert.match(dom.lockedDescription.textContent, /「오디세우스」/);
  api.openLockedDialog(get("apollo"));
  assert.match(dom.lockedDescription.textContent, /「미다스 왕」/);
  assert.doesNotMatch(dom.lockedDescription.textContent, /모두/);
  api.openLockedDialog(get("minotaur"));
  assert.match(dom.lockedDescription.textContent, /「헤라클레스」/);
  assert.match(dom.lockedDescription.textContent, /「오디세우스」/);
  assert.match(dom.lockedDescription.textContent, /모두 읽고/);
  api.openLockedDialog(get("sphinx"));
  assert.match(dom.lockedDescription.textContent, /「페르세우스」/);
  assert.match(dom.lockedDescription.textContent, /「오디세우스」/);
  api.openLockedDialog(get("achilles"));
  assert.match(dom.lockedDescription.textContent, /「헤라클레스」/);
  assert.match(dom.lockedDescription.textContent, /「페르세우스」/);
  assert.match(dom.lockedDescription.textContent, /「오디세우스」/);
  api.openLockedDialog(get("artemis"));
  assert.match(dom.lockedDescription.textContent, /「페르세우스」/);
  assert.match(dom.lockedDescription.textContent, /「미다스 왕」/);
  api.openLockedDialog(get("athena"));
  assert.match(dom.lockedDescription.textContent, /「페르세우스」/);
  assert.doesNotMatch(dom.lockedDescription.textContent, /모두 읽고/);
  assert.equal(api.unlockLeadPhrase({unlockAll: ["heracles", "perseus", "midas"]}).split(", ").length, 3);
  // 옛 동화 토큰만 있으면 이미 완료라 안내에서 빠진다.
  assert.equal(api.unlockLeadPhrase({unlock: "cinderella"}), "");
  store.set("wonder_progress_v1", wonderDone("heracles"));
  const before = api.getUnlockSnapshot();
  store.set("wonder_progress_v1", wonderDone("heracles", "perseus"));
  assert.notEqual(api.getUnlockSnapshot(), before);
  assert.match(api.getUnlockSnapshot(), /zeus:1/);
});
test("Wonder Card progress opens the same Greek cards as the old story flags (AND, not OR)", () => {
  const {api, store} = appRuntime();
  const wonders = ["heracles", "perseus", "odysseus", "midas"];
  for (let mask = 0; mask < 16; mask++) {
    store.clear();
    store.set("wonder_progress_v1", wonderDone(...wonders.filter((_, index) => mask & (1 << index))));
    assert.equal(api.isUnlocked(get("zeus")), (mask & 3) === 3);
    assert.equal(api.isUnlocked(get("hades")), (mask & 5) === 5);
    assert.equal(api.isUnlocked(get("poseidon")), !!(mask & 4));
    assert.equal(api.isUnlocked(get("apollo")), !!(mask & 8));
    assert.equal(api.isUnlocked(get("sphinx")), (mask & 6) === 6);
    assert.equal(api.isUnlocked(get("achilles")), (mask & 7) === 7);
    assert.equal(api.isUnlocked(get("heracles")), !!(mask & 1));
  }
  // 읽기만 하고 퀴즈를 아직 못 맞혔으면 완료가 아니다.
  store.clear();
  store.set("wonder_progress_v1", JSON.stringify({version: 1, cards: {heracles: {read: 1, quiz: 0}}}));
  assert.equal(api.isUnlocked(get("heracles")), false);
  store.set("wonder_progress_v1", "broken");
  assert.equal(api.isUnlocked(get("heracles")), false);
  // 옛 동화만 필요하던 카드는 관문이 사라져 바로 열린다.
  store.clear();
  for (const id of ["cinderella", "mermaid", "wolf", "tiger", "beanstalkgiant", "fairygodmother"]) assert.equal(api.isUnlocked(get(id)), true, id);
});
const WONDER_GATE_EXPECTED = {
  zeus: "zeus", poseidon: "poseidon", hades: "hades", apollo: "apollo",
  minotaur: "theseus", cerberus: "heracles", hydra: "heracles", sphinx: "sphinx",
  achilles: "achilles", theseus: "theseus", artemis: "artemis", atalanta: "atalanta",
  athena: "athena", hermes: "hermes", orpheus: "orpheus", prometheus: "prometheus"
};
test("G1 through G4 special-move gates ask their matching Wonder card's O/X quiz", () => {
  const sandbox = {window: {}};
  vm.runInNewContext(fs.readFileSync(path.join(root, "..", "wonder", "data.js"), "utf8"), sandbox);
  sandbox.window.WonderData = sandbox.WonderData;
  vm.runInNewContext(fs.readFileSync(path.join(root, "js/story-gates.js"), "utf8"), sandbox);
  const gates = sandbox.window.CardStoryGates;
  const wonder = require("../../wonder/data.js");
  for (const id of ids) {
    const wonderId = WONDER_GATE_EXPECTED[id];
    assert.equal(gates.storyIdForCard(id), "wonder:" + wonderId, id);
    assert.equal(gates.wonderIdForCard(id), wonderId, id);
    assert.equal(gates.countForCard(id), 1, id);
    const question = gates.getForCard(id, () => 0);
    const card = wonder.byId(wonderId);
    assert.equal(question.prompt, card.quiz.ko);
    assert.deepEqual(Array.from(question.choices, choice => choice.id), ["o", "x"]);
    assert.deepEqual(Array.from(question.source.refs), ["wonder/data.js#" + wonderId]);
    assert.equal(question.correctChoiceId, card.quiz.answer ? "o" : "x");
  }
  // 궁금해요 데이터를 못 불러오면 문제를 지어내지 않는다.
  assert.equal(gatesRuntime().countForCard("zeus"), 0);
});
test("Zeus breaks a new first-hit barrier instead of waiting behind it", () => {
  const make = () => {
    const state = Engine.createGame(get("zeus"), get("fairygodmother"));
    state.sides.enemy.hp = 70;
    return state;
  };
  const healthy = make();
  assert.deepEqual(Engine.chooseAiAction(healthy, () => 0.49), {type: "attack", attackIndex: 0});
  const fragile = make(); fragile.sides.player.hp = 10;
  assert.notDeepEqual(Engine.chooseAiAction(fragile, () => 0.49), {type: "rest"});
  const ordinary = Engine.createGame(get("zeus"), get("apollo"));
  assert.deepEqual(Engine.chooseAiAction(ordinary, () => 0.49), {type: "attack", attackIndex: 0});
});


test("the four gods vs Greek heroes finish in 480 seeded, alternating-first-player AI matches", () => {
  let matches = 0;
  for (const id of g1Ids) {
    for (const heroId of ["heracles", "perseus", "odysseus"]) {
      for (let seed = 1; seed <= 20; seed++) {
        for (const godFirst of [true, false]) {
          let value = seed;
          const rng = () => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value / 4294967296; };
          let state = Engine.createGame(get(godFirst ? id : heroId), get(godFirst ? heroId : id));
          let actions = 0;
          while (!state.winner && actions < 120) {
            state = Engine.performAction(state, Engine.chooseAiAction(state, rng) || {type: "rest"}, rng);
            assert.equal(state.events.some(event => event.type === "invalid_action"), false);
            actions++;
          }
          assert.ok(state.winner, id + " vs " + heroId + " seed " + seed);
          matches++;
        }
      }
    }
  }
  assert.equal(matches, 480);
});

test("G2 monsters finish 1600 seeded alternating-first matches without always winning or losing", () => {
  const opponents = ["heracles", "perseus", "odysseus", "polyphemus", "medusa", "midas", ...g1Ids];
  let matches = 0;
  let longest = 0;
  for (const id of g2Ids) {
    let wins = 0;
    for (const opponentId of opponents) {
      for (let seed = 1; seed <= 20; seed++) {
        for (const monsterFirst of [true, false]) {
          let value = seed;
          const rng = () => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value / 4294967296; };
          let state = Engine.createGame(get(monsterFirst ? id : opponentId), get(monsterFirst ? opponentId : id));
          let actions = 0;
          while (!state.winner && actions < 120) {
            state = Engine.performAction(state, Engine.chooseAiAction(state, rng) || {type: "rest"}, rng);
            assert.equal(state.events.some(event => event.type === "invalid_action"), false);
            actions++;
          }
          assert.ok(state.winner, id + " vs " + opponentId + " seed " + seed);
          if (state.winner === (monsterFirst ? "player" : "enemy")) wins++;
          longest = Math.max(longest, actions);
          matches++;
        }
      }
    }
    assert.ok(wins > 0 && wins < 400, id + " should have both wins and losses");
  }
  assert.equal(matches, 1600);
  // 방어형 카드 강화 뒤에도 40행동 안에는 반드시 승패가 난다.
  assert.ok(longest <= 40, "G2 match should finish quickly; longest was " + longest);
});

test("G3 and G4 finish 2240 seeded alternating-first matches without a stall", () => {
  const opponents = ["heracles", "perseus", "odysseus", "polyphemus", "medusa", "midas", ...g1Ids, ...g2Ids];
  let matches = 0;
  let longest = 0;
  for (const id of laterIds) {
    let wins = 0;
    for (const opponentId of opponents) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const newCardFirst of [true, false]) {
          let value = seed;
          const rng = () => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value / 4294967296; };
          let state = Engine.createGame(get(newCardFirst ? id : opponentId), get(newCardFirst ? opponentId : id));
          let actions = 0;
          while (!state.winner && actions < 120) {
            state = Engine.performAction(state, Engine.chooseAiAction(state, rng) || {type: "rest"}, rng);
            assert.equal(state.events.some(event => event.type === "invalid_action"), false);
            actions++;
          }
          assert.ok(state.winner, id + " vs " + opponentId + " seed " + seed);
          if (state.winner === (newCardFirst ? "player" : "enemy")) wins++;
          longest = Math.max(longest, actions);
          matches++;
        }
      }
    }
    assert.ok(wins > 0 && wins < 280, id + " should have both wins and losses");
  }
  assert.equal(matches, 2240);
  assert.ok(longest <= 45, "G3/G4 match should finish quickly; longest was " + longest);
});

test("G1 28장의 PNG·WebP 56개 배포 원화는 검증된 매니페스트와 일치한다", () => {
  const files = data.collection.filter(id => !g2Ids.concat(laterIds, eastIds, familyIds, legendIds, odysseyIds, campaignIds).includes(id))
    .flatMap(id => [id + ".png", id + ".webp"]).sort();
  const sha = value => crypto.createHash("sha256").update(value).digest("hex");
  const manifest = files.map(name => name + ":" + sha(fs.readFileSync(path.join(root, "art", name)))).join("\n");
  assert.equal(files.length, 56);
  assert.equal(sha(manifest), "31d27832c5eda556ec7011287920127f54c360d86f7a5375f60d1bae9f93ee5c");
});

test("G2까지 32장의 PNG·WebP 64개 원화가 모두 존재하고 최종 매니페스트와 일치한다", () => {
  const files = data.collection.filter(id => !laterIds.concat(eastIds, familyIds, legendIds, odysseyIds, campaignIds).includes(id))
    .flatMap(id => [id + ".png", id + ".webp"]).sort();
  const sha = value => crypto.createHash("sha256").update(value).digest("hex");
  const manifest = files.map(name => name + ":" + sha(fs.readFileSync(path.join(root, "art", name)))).join("\n");
  assert.equal(files.length, 64);
  assert.equal(sha(manifest), "39ffdb1690caf83cf692ba011ce9d0d446a9f6f8a90a00ef50f4c0e6e4800de8");
});

test("G4 최종 40장의 PNG·WebP 80개 원화가 매니페스트와 일치한다", () => {
  const files = data.collection.slice(0, 40).flatMap(id => [id + ".png", id + ".webp"]).sort();
  const sha = value => crypto.createHash("sha256").update(value).digest("hex");
  const manifest = files.map(name => name + ":" + sha(fs.readFileSync(path.join(root, "art", name)))).join("\n");
  assert.equal(files.length, 80);
  assert.equal(sha(manifest), "632797e4ca0a8ee872f322dfc8cf2c8c487ffad4c26ec688b6dba8f13b8e75a3");
});
