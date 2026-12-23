const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname, "../..");
const W = require("../words.js");
const S = require("../game.js");
const byWord = (w) => W.cards.find((c) => c.word === w);
const seq = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

test("every card has a native recording, a picture and a known question", () => {
  const seen = new Set();
  for (const c of W.cards) {
    assert.ok(!seen.has(c.word), "duplicate " + c.word); seen.add(c.word);
    assert.ok(fs.existsSync(path.join(root, "assets/study/words", (c.clip || c.word) + ".mp3")), c.word + " clip");
    assert.ok(c.pic && c.ko, c.word);
    assert.ok(W.ask[c.ask], c.word + " ask");
    assert.ok(c.tier >= 1 && c.tier <= 4);
  }
  for (let t = 1; t <= 4; t++) assert.ok(W.cards.filter((c) => c.tier === t).length >= 20, "tier " + t);
});

test("a picture's name is accepted alone, in a phrase, as a plural or as a common near-miss", () => {
  assert.ok(S.textMatches(byWord("cat"), "cat"));
  assert.ok(S.textMatches(byWord("cat"), "It's a cat!"));
  assert.ok(S.textMatches(byWord("cat"), "cats"));
  assert.ok(S.textMatches(byWord("ant"), "and"));
  assert.ok(S.textMatches(byWord("sunflower"), "sun flower"));
  assert.ok(S.textMatches(byWord("backpack"), "back pack"));
  assert.ok(S.textMatches(byWord("swim"), "he is swimming"));
  assert.ok(S.textMatches(byWord("crying"), "cry"));
  assert.ok(S.textMatches(byWord("birthday"), "birthday cake"));
  assert.ok(S.anyMatches(byWord("dog"), ["dark", "dug", "dog"]));
});

test("a different picture's name is not accepted", () => {
  assert.ok(!S.textMatches(byWord("cat"), "dog"));
  assert.ok(!S.textMatches(byWord("cat"), "hat"));
  assert.ok(!S.textMatches(byWord("mad"), "sad"));
  assert.ok(!S.textMatches(byWord("sad"), "mad"));
  assert.ok(!S.textMatches(byWord("duck"), "dog"));
  assert.ok(!S.textMatches(byWord("bear"), "bird"));
  assert.ok(!S.textMatches(byWord("cow"), "car"));
  assert.ok(!S.textMatches(byWord("apple"), ""));
  assert.ok(!S.anyMatches(byWord("lion"), []));
});

test("hint shows the first letter only", () => {
  assert.equal(S.hintText("cat"), "c _ _");
});

test("each child gets ten cards from their own tier, with a little review and challenge", () => {
  for (const kid of W.kids) {
    const store = { kids: {} };
    const r = S.pickRound(kid.id, store, seq(7));
    assert.equal(r.cards.length, S.ROUND, kid.id);
    assert.equal(new Set(r.cards.map((c) => c.word)).size, S.ROUND);
    const own = r.cards.filter((c) => c.tier === kid.tier).length;
    assert.ok(own >= 6, kid.id + " own " + own);
    assert.ok(r.cards.every((c) => Math.abs(c.tier - kid.tier) <= 1));
    assert.ok(r.cards.slice(0, 2).every((c) => c.tier <= kid.tier), "first two are not challenge cards");
  }
});

test("strong recent answers bring more challenge cards; struggling brings more review and none above", () => {
  const strong = { kids: { yungeon: { words: {}, recent: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], stars: 0 } } };
  assert.equal(S.roundPlan(S.kidById("yungeon"), S.kidRecord(strong, "yungeon")).up, 3);
  const weak = { kids: { yungeon: { words: {}, recent: [0, 0, 0, 1, 0, 0, 0, 0], stars: 0 } } };
  const plan = S.roundPlan(S.kidById("yungeon"), S.kidRecord(weak, "yungeon"));
  assert.equal(plan.up, 0); assert.equal(plan.down, 4);
  const teo = S.pickRound("taeo", weak, seq(3));
  assert.ok(teo.cards.every((c) => c.tier <= 2));
});

test("results are remembered per child and a pass never counts as a star", () => {
  const store = { kids: {} };
  const rec = S.kidRecord(store, "jaei");
  S.recordResult(rec, "dinosaur", "first");
  S.recordResult(rec, "dinosaur", "pass");
  S.recordResult(rec, "honey", "retry");
  assert.equal(rec.stars, 2);
  assert.deepEqual(rec.words.dinosaur, { seen: 2, first: 1, later: 0, pass: 1 });
  assert.deepEqual(rec.recent, [1, 0, 0]);
  const mem = { v: null, getItem() { return this.v; }, setItem(k, v) { this.v = v; } };
  S.saveStore(mem, store);
  assert.equal(S.loadStore(mem).kids.jaei.stars, 2);
  assert.deepEqual(S.loadStore({ getItem() { return "{bad"; } }), { kids: {} });
});

test("fallback choices include the answer and two other words with different first letters", () => {
  const c = byWord("rabbit");
  const ch = S.choicesFor(c, seq(11));
  assert.equal(ch.length, 3);
  assert.ok(ch.includes("rabbit"));
  assert.equal(ch.filter((w) => w[0] === "r").length, 1);
});

test("page wiring: no speech synthesis, fresh recognizer with five alternatives, music held while playing, no scolding words", () => {
  const js = fs.readFileSync(path.join(__dirname, "../game.js"), "utf8");
  const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  assert.doesNotMatch(js, /speechSynthesis\s*\.|SpeechSynthesisUtterance/);
  assert.match(js, /maxAlternatives = 5/);
  assert.match(js, /new Recognition\(\)/);
  assert.match(js, /setHeld\(screen === "play"\)/);
  for (const src of [js, html]) {
    assert.doesNotMatch(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""), /틀렸|틀린|오답|땡/);
    assert.doesNotMatch(src, /별빛/);
  }
  assert.match(html, /english-reading\.js\?v=27/);
  assert.match(html, /bgm-player\.js\?v=66/);
});

test("reward sounds and the end-screen kid art exist, and every sound goes through the one context the mic closes", () => {
  const js = fs.readFileSync(path.join(__dirname, "../game.js"), "utf8");
  const names = /names: \[([^\]]+)\]/.exec(js)[1].match(/[a-z_]+/g);
  for (const n of names) assert.ok(fs.existsSync(path.join(root, "assets/sfx", n + ".mp3")), n);
  for (const [, n] of js.matchAll(/sfx\("([a-z]+)"/g)) assert.ok(names.includes(n), n);
  for (const k of W.kids) assert.ok(fs.existsSync(path.join(root, "multiverse/art", k.id + "-special.webp")), k.id);
  assert.equal((js.match(/new AC\(\)/g) || []).length, 2, "only prime() and playSeq() open a context");
  assert.doesNotMatch(js, /new Audio\(|createOscillator/);
});

test("photo cards have a small webp that the worker saves for offline play", () => {
  const sw = require("../../sw.js");
  const all = [...sw.CORE_SHELL, ...sw.OPTIONAL_SHELL];
  for (const c of W.cards.filter((c) => c.img)) {
    const file = path.join(root, "sayit/art", c.word + ".webp");
    assert.ok(fs.existsSync(file), c.word + " photo");
    assert.ok(fs.statSync(file).size < 160 * 1024, c.word + " photo size");
    assert.ok(all.some((p) => p.startsWith("./sayit/art/" + c.word + ".webp")), c.word + " precache");
  }
});

test("tiers follow the US grade plan with fifty words each and a curriculum source", () => {
  for (let t = 1; t <= 4; t++) assert.equal(W.cards.filter((c) => c.tier === t).length, 50, "tier " + t);
  for (const c of W.cards) assert.match(c.src || "", /PreK|K |K\b|G1|G2|G3/, c.word);
});

test("kid pronunciation and recognizer slips are accepted, more loosely after a miss", () => {
  assert.ok(S.textMatches(byWord("grasshopper"), "grass hoper", 1));
  assert.ok(S.textMatches(byWord("butterfly"), "butterfli", 1));
  assert.ok(S.textMatches(byWord("rabbit"), "rabbi", 1));
  assert.ok(S.textMatches(byWord("dog"), "dork", 2));
  assert.ok(!S.textMatches(byWord("dog"), "hello", 2));
  assert.ok(!S.textMatches(byWord("sandcastle"), "sand", 1), "another picture's exact name stays wrong");
  assert.ok(!S.textMatches(byWord("fish"), "bird", 2));
});

test("after the native clip, any attempt to repeat counts unless it is another picture's name", () => {
  assert.ok(S.repeatedAfterClip(byWord("scissors"), ["sizzle"]));
  assert.ok(S.repeatedAfterClip(byWord("scissors"), ["uh huh"]));
  assert.ok(!S.repeatedAfterClip(byWord("fish"), ["banana"]));
  assert.ok(!S.repeatedAfterClip(byWord("fish"), [""]));
});
