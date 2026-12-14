const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// 2026-12-11: 이야기 극장(story/)이 없어졌다.
//   그리스 신화 카드 → 궁금해요 카드(wonder/) 관문 "wonder:<id>"
//   옛 동화 카드 → 관문 없음(OPEN_GATE_CARDS, 필살기가 처음부터 열림)
//   legend:/family:/game: 관문 → 그대로
const PLAYABLE_CARD_IDS = [
  "yunchan", "yungeon", "taeppul", "chanppul", "geonppul",
  "jaewing",
  "sejong", "jangyeongsil", "heojun", "shinsaimdang", "jeongyakyong", "kimhongdo", "yugwansun", "kimgu",
  "jaei", "taeo", "appa", "eomma",
  "arthur", "beanstalkgiant", "bremen", "sunwukong", "witch", "heracles", "honggildong", "perseus",
  "jack", "threepigs", "odysseus", "cinderella", "tortoisehare", "redhood", "pinocchio",
  "fairygodmother", "genie", "snowqueen", "mermaid", "polyphemus", "wolf", "medusa", "midas", "tiger",
  "zeus", "poseidon", "hades", "apollo", "minotaur", "cerberus", "hydra", "sphinx",
  "achilles", "theseus", "artemis", "atalanta", "athena", "hermes", "orpheus", "prometheus",
  "guanyu", "zhangfei", "zhaoyun", "zhugeliang", "caocao", "simayi", "nezha", "erlangshen",
  "wumawang", "honghaier", "baigujing",
  "yisunshin", "euljimundeok", "ganggamchan", "kwonyul",
  "sherlockholmes", "doctorwatson", "arsenelupin", "moriarty",
  "gearwing", "starshield", "thunderguard", "redknot",
  "walllizard", "neonjumper", "moonmoth", "ppungdetective",
  "circe", "siren", "scylla", "helios", "sseugumi"
];

const EXPECTED_WONDER = {
  zeus: "zeus", poseidon: "poseidon", hermes: "hermes", apollo: "apollo", hades: "hades",
  athena: "athena", artemis: "artemis", prometheus: "prometheus", orpheus: "orpheus",
  heracles: "heracles", hydra: "heracles", cerberus: "heracles",
  perseus: "perseus", medusa: "perseus",
  odysseus: "odysseus", polyphemus: "odysseus",
  theseus: "theseus", minotaur: "theseus",
  achilles: "achilles", atalanta: "atalanta", midas: "midas", sphinx: "sphinx"
};
const EXPECTED_OPEN = [
  "honggildong", "jack", "threepigs", "cinderella", "tortoisehare", "redhood", "pinocchio",
  "fairygodmother", "genie", "snowqueen", "mermaid", "wolf", "tiger", "arthur", "bremen",
  "witch", "beanstalkgiant", "sunwukong"
];

const siteRoot = path.join(__dirname, "..", "..");
function loadStoryGates(withWonder = true) {
  const sandbox = { window: {} };
  if (withWonder) {
    vm.runInNewContext(fs.readFileSync(path.join(siteRoot, "wonder", "data.js"), "utf8"), sandbox, { filename: "wonder/data.js" });
    sandbox.window.WonderData = sandbox.WonderData;
  }
  vm.runInNewContext(fs.readFileSync(path.join(siteRoot, "cards", "js", "story-gates.js"), "utf8"), sandbox, { filename: "cards/js/story-gates.js" });
  return sandbox.window.CardStoryGates;
}

test("every playable card has a gate or is an open (gate-free) card", function () {
  const gates = loadStoryGates();
  const mapped = Object.keys(gates.cardStories);
  const open = Array.from(gates.OPEN_GATE_CARDS);
  assert.deepEqual(open.slice().sort(), EXPECTED_OPEN.slice().sort());
  assert.deepEqual(mapped.concat(open).sort(), PLAYABLE_CARD_IDS.slice().sort());
  open.forEach(function (cardId) {
    assert.equal(mapped.includes(cardId), false, cardId);
    assert.equal(gates.isOpenGate(cardId), true, cardId);
    assert.equal(gates.isOpenGate({ id: cardId }), true, cardId);
    assert.equal(gates.storyIdForCard(cardId), null, cardId);
    assert.equal(gates.getForCard(cardId, function () { return 0; }), null, cardId);
  });
  mapped.forEach(function (cardId) {
    assert.equal(gates.isOpenGate(cardId), false, cardId);
    assert.ok(gates.countForCard(cardId) >= 1, cardId + " needs a question");
    const question = gates.getForCard(cardId, function () { return 0; });
    assert.equal(question.cardId, cardId);
    assert.equal(question.storyId, gates.storyIdForCard(cardId));
    assert.equal(gates.storyIdForCard({ id: cardId }), gates.storyIdForCard(cardId));
  });
  assert.equal(new Set(Array.from(gates.all, function (q) { return q.id; })).size, gates.all.length, "문항 id는 유일해야 한다");
  assert.equal(gates.isOpenGate("not-a-card"), false);
});

test("legend, family and game gates keep their original ids and 5 questions", function () {
  const gates = loadStoryGates();
  Object.keys(gates.cardStories).forEach(function (cardId) {
    const storyId = gates.cardStories[cardId];
    if (storyId.indexOf("wonder:") === 0) return;
    assert.match(storyId, /^(legend|family|game):/, cardId);
    assert.ok(gates.countForCard(cardId) >= 5, cardId + " needs 5+ questions");
  });
  assert.equal(gates.storyIdForCard("guanyu"), "game:sanguo/hulao");
  assert.equal(gates.storyIdForCard("circe"), "game:odyssey/circe");
  assert.equal(gates.storyIdForCard("jaei"), "family:jaei");
  assert.equal(gates.storyIdForCard("sejong"), "legend:sejong");
});

test("Greek myth cards point at their hero's Wonder card (monsters follow their hero)", function () {
  const gates = loadStoryGates();
  const wonder = require("../../wonder/data.js");
  assert.deepEqual(Object.assign({}, gates.WONDER_GATES), EXPECTED_WONDER);
  // wonder/data.js 의 cards 목록과 관문 표가 서로 맞아야 한다.
  const fromData = {};
  wonder.cards.forEach(function (card) { (card.cards || []).forEach(function (id) { fromData[id] = card.id; }); });
  assert.deepEqual(fromData, EXPECTED_WONDER);
  Object.keys(EXPECTED_WONDER).forEach(function (cardId) {
    const wonderId = EXPECTED_WONDER[cardId];
    const card = wonder.byId(wonderId);
    assert.ok(card, wonderId);
    assert.equal(card.set, "myth", wonderId);
    assert.equal(gates.storyIdForCard(cardId), "wonder:" + wonderId);
    assert.equal(gates.wonderIdForCard(cardId), wonderId);
    assert.equal(gates.countForCard(cardId), 1);
    const question = gates.getForCard(cardId, function () { return 0.5; });
    assert.equal(question.prompt, card.quiz.ko);
    assert.deepEqual(Array.from(question.choices, function (c) { return c.id; }), ["o", "x"]);
    assert.equal(question.correctChoiceId, card.quiz.answer ? "o" : "x");
    assert.deepEqual(Array.from(question.source.refs), ["wonder/data.js#" + wonderId]);
  });
  assert.equal(gates.wonderIdForCard("guanyu"), null);
  assert.equal(gates.wonderIdForCard("cinderella"), null);
});

test("every question has unique choices (3 for story banks, O/X for Wonder cards) and a valid answer", function () {
  const gates = loadStoryGates();
  Array.from(gates.all).forEach(function (question) {
    assert.equal(typeof question.prompt, "string");
    assert.ok(question.prompt.trim(), question.id + " has an empty prompt");
    const wonderGate = question.storyId.indexOf("wonder:") === 0;
    assert.equal(question.choices.length, wonderGate ? 2 : 3, question.id);
    const choiceIds = Array.from(question.choices, function (choice) {
      assert.ok(String(choice.id).trim(), question.id + " has an empty choice ID");
      assert.ok(String(choice.text).trim(), question.id + " has empty choice text");
      return choice.id;
    });
    assert.equal(new Set(choiceIds).size, question.choices.length, question.id + " repeats a choice ID");
    assert.equal(new Set(question.choices.map(function (c) { return c.text.trim(); })).size, question.choices.length, question.id);
    assert.ok(choiceIds.includes(question.correctChoiceId), question.id + " has an invalid correctChoiceId");
    assert.equal(question.storyId, gates.storyIdForCard(question.cardId), question.id + " disagrees with cardStories");
  });
});

test("without Wonder data loaded the Greek gates never invent a question", function () {
  const gates = loadStoryGates(false);
  assert.equal(gates.storyIdForCard("zeus"), "wonder:zeus");
  assert.equal(gates.countForCard("zeus"), 0);
  assert.equal(gates.getForCard("zeus", function () { return 0; }), null);
  assert.ok(gates.countForCard("guanyu") >= 5);
});

test("getForCard uses the supplied rng and returns a deep clone", function () {
  const gates = loadStoryGates();
  let calls = 0;
  const rng = function () { calls += 1; return 0.75; };
  const first = gates.getForCard("guanyu", rng);
  const second = gates.getForCard({ id: "guanyu" }, function () { return 0.75; });
  const third = gates.getForCard("guanyu", function () { return 0.75; });

  assert.equal(calls, 1);
  assert.equal(first.id, second.id);
  assert.notStrictEqual(first, second);
  assert.notStrictEqual(first.choices, second.choices);
  assert.notStrictEqual(first.choices[0], second.choices[0]);
  assert.notStrictEqual(first.source, second.source);
  assert.notStrictEqual(first.source.refs, second.source.refs);

  first.prompt = "바뀐 질문";
  first.choices[0].text = "바뀐 선택지";
  first.source.refs[0] = "바뀐 출처";
  assert.notEqual(third.prompt, first.prompt);
  assert.notEqual(third.choices[0].text, first.choices[0].text);
  assert.notEqual(third.source.refs[0], first.source.refs[0]);

  const bankIds = Array.from(gates.all).filter(function (q) { return q.cardId === "guanyu"; }).map(function (q) { return q.id; });
  assert.ok(bankIds.includes(gates.getForCard("guanyu", function () { return -1; }).id));
  assert.ok(bankIds.includes(gates.getForCard("guanyu", function () { return 1; }).id));
  assert.ok(bankIds.includes(gates.getForCard("guanyu", function () { return NaN; }).id));
  // 궁금해요 관문 문제도 복사본을 준다.
  const zeusA = gates.getForCard("zeus", function () { return 0; });
  zeusA.choices[0].text = "바뀜";
  assert.notEqual(gates.getForCard("zeus", function () { return 0; }).choices[0].text, "바뀜");
});

test("unknown or malformed card inputs return null", function () {
  const gates = loadStoryGates();
  assert.equal(gates.getForCard("not-a-card"), null);
  assert.equal(gates.getForCard(null), null);
  assert.equal(gates.getForCard({}), null);
  assert.equal(gates.getForCard("guanyu", null), null);
  assert.equal(gates.storyIdForCard("not-a-card"), null);
  assert.equal(gates.storyIdForCard(null), null);
});

test("getForCard skips recently asked questions when others remain", function () {
  const gates = loadStoryGates();
  const pick = function (cardId, avoid) {
    return gates.getForCard(cardId, function () { return 0; }, { avoidIds: avoid });
  };
  const first = pick("guanyu", []);
  const second = pick("guanyu", [first.id]);
  assert.notEqual(second.id, first.id);
  const allIds = Array.from(gates.all).filter(function (q) { return q.cardId === "guanyu"; }).map(function (q) { return q.id; });
  assert.ok(pick("guanyu", allIds), "모두 피하면 전체에서 다시 고른다");
  // 궁금해요 관문은 문제가 하나라 피해도 같은 문제를 다시 준다.
  const zeus = pick("zeus", []);
  assert.equal(pick("zeus", [zeus.id]).id, zeus.id);
});
