"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "..");
const B = require("../../assets/ball/ball.js");
const read = f => fs.readFileSync(path.join(root, f), "utf8");

function store(init) { const m = new Map(init ? [[B.KEY, init]] : []); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)) }; }
const every = n => Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => m >> i & 1));
const kidOf = s => { const x = B.read(s); return x.kids[x.face]; };

test("7일 판은 세 출발 줄 모두 두 묘기를 풀 수 있고, 처음 그대로 던지면 종이 울리지 않는다", () => {
  for (const level of ["easy", "mid", "hard"]) for (let lane = 0; lane < 3; lane++) {
    assert.equal(new Set(B.BOARDS[level][lane].map(x => x.split("|").slice(0, 2).join())).size, 7, "같은 판이 되풀이되지 않는다");
    for (let n = 0; n < 7; n++) {
      const b = B.board(level, lane, n), all = every(b.sw.length).map(on => B.run(b.sw, on, lane)), name = [level, lane, n].join("/");
      assert.equal(b.sw.length, { easy: 2, mid: 3, hard: 4 }[level]); assert.equal(b.bells.length, level === "hard" ? 2 : 1);
      assert.equal(B.goalMet(level, b, 0, B.run(b.sw, b.init, lane)), false, name);
      const first = all.filter(p => B.goalMet(level, b, 0, p)).length, second = all.filter(p => B.goalMet(level, b, 1, p)).length;
      assert.ok(first > 0 && second > 0, name);
      if (level === "hard") assert.ok(first <= 4 && second <= 2, name + " 찍어서 맞히기 어려워야 한다");
    }
    assert.equal(new Set([0, 1, 2, 3, 4, 5, 6].map(n => B.board(level, lane, n).device[0])).size, 7);
  }
});

test("문제 하나에 공 하나, 하루 셋까지. 얼굴을 고르기 전에 푼 문제도 고른 뒤 받는다", () => {
  const s = store();
  B.sync(s, "d1", 2); assert.deepEqual(B.read(s).kids, {});
  B.choose(s, "taeo", "d1", 2); assert.equal(kidOf(s).earned, 2);
  B.sync(s, "d1", 2); assert.equal(kidOf(s).earned, 2, "다시 그려도 늘지 않는다");
  B.sync(s, "d1", 9); assert.equal(kidOf(s).earned, 3);
  B.choose(s, "yunchan", "d1", 9); assert.equal(kidOf(s).earned, 0, "다른 얼굴이 푼 문제는 넘어오지 않는다");
  assert.equal(B.launch(s), null, "공이 없으면 던질 수 없다");
  B.sync(s, "d1", 10); assert.equal(kidOf(s).earned, 1);
  B.choose(s, "taeo", "d1", 10); assert.equal(kidOf(s).earned, 3);
});

test("마지막 공을 받은 개가 다음 날 던지고, 던지던 개는 그 자리로 간다", () => {
  const s = store(); B.choose(s, "jaei", "d1", 3);
  let last; for (let i = 0; i < 3; i++) last = B.launch(s);
  assert.equal(last.done, true); assert.equal(B.launch(s), null);
  const lane = last.path.at(-1), next = B.tomorrow(kidOf(s), "mid");
  B.sync(s, "d9", 0);
  const k = kidOf(s);
  assert.deepEqual([k.thrower, k.lane, k.slots[lane], k.n, k.earned, k.used, k.open], [last.dog, lane, "dough", 1, 0, 0, false]);
  assert.deepEqual(B.board("mid", k.lane, k.n), next, "예고한 판이 그대로 나온다");
  assert.deepEqual([...k.slots, k.thrower].sort(), [...B.DOGS].sort());
  assert.equal(Object.values(k.basket).reduce((a, b) => a + b, 0), 3);
});

test("며칠 빠져도, 던지지 않은 날이 있어도 하던 판과 남은 공이 그대로 있다", () => {
  const s = store(); B.choose(s, "yungeon", "d1", 2);
  B.sync(s, "d5", 0);
  assert.deepEqual([kidOf(s).n, kidOf(s).earned, kidOf(s).thrower], [0, 2, "dough"]);
  B.launch(s); B.sync(s, "d8", 0);
  assert.deepEqual([kidOf(s).n, kidOf(s).earned], [1, 1]);
});

test("묘기는 성공해야 다음으로 넘어가고, 종을 지나면 천이 벗겨진다", () => {
  const s = store(); B.choose(s, "yunchan", "d1", 3);
  const b = B.board("hard", 1, 0), win = goal => every(4).find(on => B.goalMet("hard", b, goal, B.run(b.sw, on, 1)));
  const set = on => on.forEach((v, i) => { if (kidOf(s).on[i] !== v) B.toggle(s, i); });
  assert.equal(B.launch(s).met, false); assert.equal(kidOf(s).step, 0);
  set(win(0)); assert.equal(B.launch(s).met, true); assert.deepEqual([kidOf(s).step, kidOf(s).open], [1, true]);
  set(win(1)); const r = B.launch(s); assert.equal(r.met, true); assert.equal(r.path.at(-1), b.target);
  assert.deepEqual(B.report(s).find(x => x.face === "yunchan"), { face: "yunchan", days: 1, full: 1 });
});

test("망가진 기록은 새로 시작하고 저장이 막혀도 멈추지 않는다", () => {
  for (const bad of ["{", "null", '{"v":2}', '{"v":1,"face":"x","seen":{},"kids":{"taeo":{"slots":["dough"]}}}']) assert.doesNotThrow(() => B.choose(store(bad), "taeo", "d1", 1));
  const full = { getItem: () => null, setItem() { throw new Error("quota"); } };
  assert.doesNotThrow(() => { B.sync(full, "d1", 1); B.launch(full); });
});

test("마지막 공이 빗나가도 노란 표시가 끝난 뒤에 내일 카드가 뜬다", () => {
  const js = read("assets/ball/ball.js"), css = read("assets/ball/ball.css");
  const miss = Number(js.match(/again\(g\.goal, 'nod'\);[\s\S]*?\}, (\d+)\);/)[1]), glow = Number(css.match(/\.bell\.miss[^\n]*miss-glow ([.\d]+)s/)[1]) * 1000;
  const card = js.match(/\}, r\.done && r\.met \? (\d+) : r\.done \? (\d+) : \d+\);/);
  assert.ok(card, "카드 시간"); assert.ok(Number(card[2]) >= miss + glow, card[2] + " < " + (miss + glow));
});

test("허브 연결: 화면·코드·그림·소리가 모두 있고 오프라인 목록에 같은 주소로 들어 있다", () => {
  const html = read("game/index.html"), sw = read("sw.js"), js = read("assets/ball/ball.js"), css = read("assets/ball/ball.css");
  for (const f of ["assets/ball/ball.js?v=2", "assets/ball/ball.css?v=2"]) { assert.ok(html.includes(f), f); assert.ok(sw.includes('"./' + f + '"'), f); }
  assert.match(html, /id="ballStrip"/); assert.ok(html.indexOf('id="ballStrip"') < html.indexOf('id="study"'));
  const pics = [...B.DOGS.flatMap(d => [d + "-wait", d + "-catch"]), ...B.DEVICES.map(d => d[0]), ...Object.keys(B.FACES).map(f => "face-" + f), "jingle", "ball", "cloth", "paw", "basket", "plank", "joint", "lawn"];
  for (const p of pics) { assert.ok(fs.existsSync(path.join(root, "assets/ball", p + ".webp")), p); assert.ok(sw.includes('"./assets/ball/' + p + '.webp?v=1"'), "sw " + p); }
  for (const n of [...B.DEVICES.map(d => d[1]), ...B.DOGS.map(d => "bark_" + d), "tap", "throwit", "correct", "golden", "note_bell", "whoosh", "count", "tick", "m_wood", "dribble", "glove", "land", "stamp", "turn", "levelup"]) {
    assert.ok(fs.existsSync(path.join(root, "assets/sfx", n + ".mp3")), n); assert.ok(sw.includes('"./assets/sfx/' + n + '.mp3?v=1"'), "sw " + n);
  }
  // 구르는 소리(공놀이만 쓰는 녹음 파일)와, 코드가 트는 소리 이름이 모두 미리 받는 목록에 있는지
  assert.ok(fs.existsSync(path.join(root, "assets/ball/roll.mp3")), "roll.mp3"); assert.ok(sw.includes('"./assets/ball/roll.mp3?v=1"'), "sw roll");
  const names = js.match(/names: [^\n]*/)[0];
  for (const m of js.matchAll(/(?:play|beep)\((?:\w+ \? )?'([a-z_]+)'(?: : '([a-z_]+)')?/g)) for (const n of m.slice(1).filter(Boolean)) if (n !== "bark_") { assert.ok(names.includes("'" + n + "'"), "미리 받기 목록에 없음: " + n); assert.ok(fs.existsSync(path.join(root, "assets/sfx", n + ".mp3")), n); }
  assert.doesNotMatch(js + css, /별빛|speechSynthesis|createOscillator|streak|'step'/);
});
