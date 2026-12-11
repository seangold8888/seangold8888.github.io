"use strict";
// 궁금해요(Wonder Cards) 데이터·진도·소리·화면 글 약속.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const wonderRoot = path.join(__dirname, "..");
const siteRoot = path.join(wonderRoot, "..");
const Data = require("../data.js");
const Progress = require("../progress.js");
const App = require("../app.js");

function memoryStore(initial) {
  const map = new Map(Object.entries(initial || {}));
  return { map, getItem: key => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)) };
}

test("there are about 48 cards across science, history, math and myth sets", () => {
  assert.ok(Data.cards.length >= 44 && Data.cards.length <= 60, String(Data.cards.length));
  const setIds = Data.sets.map(set => set.id);
  assert.deepEqual(setIds, ["sky", "body", "animals", "plants", "space", "history", "math", "myth"]);
  for (const set of Data.sets) {
    assert.ok(set.title.ko && set.title.en && set.emoji, set.id);
    assert.ok(Data.cards.filter(card => card.set === set.id).length >= 4, set.id + " has at least 4 cards");
  }
  assert.equal(new Set(Data.cards.map(card => card.id)).size, Data.cards.length, "ids are unique");
  for (const card of Data.cards) {
    assert.match(card.id, /^[a-z0-9]{1,32}$/, card.id);
    assert.ok(setIds.includes(card.set), card.id);
    assert.equal(Data.byId(card.id), card);
  }
  assert.equal(Data.byId("nope"), null);
});

test("every card has Korean and English title, easy and more text, an O/X quiz with why, and an image prompt", () => {
  for (const card of Data.cards) {
    assert.ok(card.emoji && card.emoji.trim(), card.id);
    for (const lang of ["ko", "en"]) {
      assert.ok(card.title[lang] && card.title[lang].trim(), card.id + " title " + lang);
      assert.ok(card.body[lang].easy.trim().length >= 20, card.id + " easy " + lang);
      assert.ok(card.body[lang].more.trim().length > card.body[lang].easy.trim().length * 0.6, card.id + " more " + lang);
      assert.ok(card.quiz[lang] && card.quiz[lang].trim(), card.id + " quiz " + lang);
      assert.ok(card.quiz.why[lang] && card.quiz.why[lang].trim(), card.id + " why " + lang);
    }
    assert.equal(typeof card.quiz.answer, "boolean", card.id);
    // 쉬운 부분은 두 문장, 더 알아보기는 두세 문장.
    const sentences = text => (text.match(/[.!?](?=\s|$)/g) || []).length;
    assert.equal(sentences(card.body.ko.easy), 2, card.id + " ko easy sentences");
    assert.ok([2, 3].includes(sentences(card.body.ko.more)), card.id + " ko more sentences");
    assert.match(card.body.ko.easy, /요[.!?]/, card.id + " Korean is 해요체");
    // 그림 지시: 글자·실존 인물·브랜드 없이 한 가지 대상.
    assert.ok(card.image.length > 40, card.id + " image prompt");
    assert.match(card.image, /no text/i, card.id);
    assert.match(card.image, /plain|soft/i, card.id);
  }
  assert.ok(Data.cards.some(card => card.quiz.answer) && Data.cards.some(card => !card.quiz.answer), "both O and X answers appear");
  for (const card of Data.cards.filter(card => card.set === "myth")) {
    assert.match(card.image, /painterly/i, card.id + " myths are painterly illustrations");
    assert.ok(card.cards.length >= 1, card.id + " myth cards name their card-game cards");
  }
});

test("each card has a small Korean and English mp3 that matches the current text", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(wonderRoot, "audio", "manifest.json"), "utf8"));
  const hash = text => crypto.createHash("sha256").update(text, "utf8").digest("hex").slice(0, 16);
  let total = 0;
  for (const card of Data.cards) for (const lang of ["ko", "en"]) {
    const rel = Data.audioFile(card.id, lang);
    assert.equal(rel, "audio/" + card.id + "-" + lang + ".mp3");
    assert.equal(Data.audioPath(card.id, lang), rel + "?v=" + Data.AUDIO_REV);
    const file = path.join(wonderRoot, rel);
    assert.ok(fs.existsSync(file), rel);
    const size = fs.statSync(file).size;
    total += size;
    assert.ok(size > 20000 && size < 400000, rel + " " + size);
    const head = fs.readFileSync(file).subarray(0, 3);
    assert.ok(head.toString("latin1") === "ID3" || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0), rel + " is mp3");
    const name = card.id + "-" + lang + ".mp3";
    assert.equal(manifest[name], hash(Data.narration(card, lang)), name + " text changed: run python tools/wonder-audio.py");
  }
  assert.equal(Object.keys(manifest).length, Data.cards.length * 2, "no stale audio in the manifest");
  const onDisk = fs.readdirSync(path.join(wonderRoot, "audio")).filter(name => name.endsWith(".mp3"));
  assert.equal(onDisk.length, Data.cards.length * 2, "no stray mp3 files");
  assert.ok(total < 25 * 1024 * 1024, "all voices stay small: " + total);
  assert.match(Data.narration(Data.byId("zeus"), "ko"), /^제우스/);
});

test("art paths point at art/<id>.webp and the page falls back to the emoji", () => {
  for (const card of Data.cards) {
    assert.equal(Data.artPath(card.id), "art/" + card.id + ".webp?v=" + Data.ART_REV);
    assert.ok(fs.existsSync(path.join(__dirname, "..", Data.artFile(card.id))), "missing art for " + card.id);
  }
  const app = fs.readFileSync(path.join(wonderRoot, "app.js"), "utf8");
  assert.match(app, /onerror/);
  assert.match(app, /has-art/);
});

test("progress keeps read and quiz per card and matches what the card game reads", () => {
  const store = memoryStore();
  assert.equal(Progress.KEY, "wonder_progress_v1");
  assert.equal(Progress.isDone("zeus", store), false);
  assert.equal(Progress.markRead("zeus", store), true);
  assert.equal(Progress.isRead("zeus", store), true);
  assert.equal(Progress.isDone("zeus", store), false);
  assert.equal(Progress.markQuiz("zeus", false, store), false);
  assert.equal(Progress.markQuiz("zeus", true, store), true);
  assert.equal(Progress.markQuiz("zeus", false, store), true, "a later miss never takes the star away");
  assert.deepEqual(Progress.get("zeus", store), { read: true, quiz: true, tries: 3 });
  assert.deepEqual(Progress.doneIds(store), ["zeus"]);
  assert.equal(Progress.markRead("../bad", store), false);
  assert.deepEqual(JSON.parse(store.map.get("wonder_progress_v1")), { version: 1, cards: { zeus: { read: 1, quiz: 1, tries: 3 } } });
  assert.deepEqual(Progress.load(memoryStore({ wonder_progress_v1: "broken" })), { version: 1, cards: {} });

  // 카드 대결(app.js)이 같은 저장을 읽어 관문을 연다.
  const box = { window: { CardEngine: {}, CardView: { artPosition: {} } }, document: { addEventListener() {} }, location: { hostname: "example.test", search: "" }, URLSearchParams, localStorage: store };
  const source = fs.readFileSync(path.join(siteRoot, "cards", "js", "app.js"), "utf8")
    .replace('document.addEventListener("DOMContentLoaded", init);', "window.WonderQa = {isStoryDone, isWonderDone};");
  vm.runInNewContext(source, box);
  assert.equal(box.window.WonderQa.isWonderDone("zeus"), true);
  assert.equal(box.window.WonderQa.isStoryDone("wonder:zeus"), true);
  assert.equal(box.window.WonderQa.isStoryDone("wonder:hades"), false);
  Progress.markRead("hades", store);
  assert.equal(box.window.WonderQa.isStoryDone("wonder:hades"), false, "reading alone is not enough");
  Progress.markQuiz("hades", true, store);
  assert.equal(box.window.WonderQa.isStoryDone("wonder:hades"), true);
});

test("quiz feedback is always kind and the page never uses browser speech synthesis", () => {
  const zeus = Data.byId("zeus");
  assert.equal(App.answerIsRight(zeus, zeus.quiz.answer), true);
  assert.equal(App.answerIsRight(zeus, !zeus.quiz.answer), false);
  assert.equal(App.TEXT.ko.miss, "아쉬워요! 다시 볼까요?");
  assert.ok(App.TEXT.en.miss);
  assert.ok(App.TEXT.ko.right.length >= 2 && App.TEXT.en.right.length >= 2);
  assert.equal(App.gameNames(Data.byId("heracles"), "ko"), "「헤라클레스」, 「히드라」, 「케르베로스」");
  for (const card of Data.cards) for (const id of card.cards || []) assert.ok(App.GAME_NAMES[id], id);
  for (const name of ["app.js", "index.html", "data.js", "style.css", "progress.js"]) {
    const text = fs.readFileSync(path.join(wonderRoot, name), "utf8");
    assert.doesNotMatch(text, /틀렸/, name);
    assert.doesNotMatch(text, /speechSynthesis|SpeechSynthesisUtterance/, name);
    assert.doesNotMatch(text, /별빛/, name);
  }
});

test("the page has a PLAYGROUND back button, language toggle, listen button and versioned scripts", () => {
  const html = fs.readFileSync(path.join(wonderRoot, "index.html"), "utf8");
  assert.match(html, /href="\.\.\/game\/"[^>]*>◀ PLAYGROUND</);
  assert.match(html, /data-lang="ko"/);
  assert.match(html, /data-lang="en"/);
  assert.match(html, /id="listen"/);
  assert.match(html, /id="answerO"/);
  assert.match(html, /id="answerX"/);
  for (const [file, v] of [["data.js", 2], ["progress.js", 1], ["app.js", 1], ["style.css", 1]]) assert.match(html, new RegExp(file.replace(".", "\\.") + "\\?v=" + v), file);
  const sw = require("../../sw.js");
  for (const asset of ["./wonder/", "./wonder/index.html", "./wonder/style.css?v=1", "./wonder/data.js?v=2", "./wonder/progress.js?v=1", "./wonder/app.js?v=1"]) {
    assert.ok(sw.CORE_SHELL.includes(asset), asset);
  }
  const hub = fs.readFileSync(path.join(siteRoot, "game", "index.html"), "utf8");
  assert.match(hub, /class="shop story wonder" href="wonder\/"/);
  assert.doesNotMatch(hub, /href="story\//);
  assert.doesNotMatch(hub, /별빛/);
});
