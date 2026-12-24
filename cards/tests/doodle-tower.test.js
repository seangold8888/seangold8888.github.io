"use strict";
// 낙서 탑: 대결 규칙, 하루 한 층·바퀴·금별 기록, 그리고 "기존 기록을 건드리지 않는다"를 지킨다.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const tower = require("../js/doodle-tower.js");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const [first] = tower.FLOORS, boss = tower.FLOORS[6];

// pick(duel) → [큰 공격, 처음에 맞힘, 유리한 카드]
function play(foe, pick, hp) {
  const duel = tower.newDuel(foe, hp);
  while (!duel.over && duel.solved < 99) {
    const [big, right, strong] = pick(duel);
    tower.solve(duel, big && tower.bigOpen(duel), right, strong);
    tower.foeTurn(duel);
    tower.redraw(duel);
  }
  return duel;
}
function withStore(fill, run) {
  const map = new Map(Object.entries(fill));
  globalThis.localStorage = { getItem: k => map.has(k) ? map.get(k) : null, setItem: (k, v) => map.set(k, String(v)) };
  try { return run(map); } finally { delete globalThis.localStorage; }
}
const win = (foe, big = true) => play(foe, () => [big, true, false]);

test("일곱 층: 다 처음에 맞히면 큰 공격을 섞어 5~6문제, 유리한 카드라도 5문제보다 빨리 끝나지 않는다", () => {
  assert.equal(tower.FLOORS.length, 7);
  tower.FLOORS.forEach((foe, i) => {
    assert.equal(foe.floor, i + 1);
    [[true, false], [true, true], [false, true], [false, false]].forEach(([big, strong]) => {
      const duel = play(foe, () => [big, true, strong]);
      assert.equal(duel.over, "win");
      assert.ok(duel.solved >= 5 && duel.solved <= (big ? 6 : foe.boss ? 9 : 8), foe.id + " " + duel.solved);
    });
  });
});
test("찍기(처음 정답률 40%)는 대부분 지고, 진지하게 풀면(80%) 대부분 이긴다", () => {
  let seed = 7;
  const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const rate = (foe, p) => { let won = 0; for (let i = 0; i < 2000; i += 1) won += play(foe, () => [false, rng() < p, false]).over === "win"; return won / 2000; };
  tower.FLOORS.forEach(foe => {
    assert.ok(rate(foe, .4) < .3, foe.id + " 찍기");
    assert.ok(rate(foe, .8) > .88, foe.id + " 진지");
  });
});
test("큰 공격은 틀리면 톡보다 손해: 하나도 못 지우고 하트 한 개를 잃는다", () => {
  const tok = tower.newDuel(first), big = tower.newDuel(first);
  [tok, big].forEach(duel => { tower.solve(duel, false, true); tower.solve(duel, false, true); assert.equal(tower.foeTurn(duel), "shield"); });
  const hp = tok.hp;
  tower.solve(tok, false, false); tower.solve(big, true, false);
  assert.equal(tok.hp, hp - 5); assert.equal(big.hp, hp);
  tower.solve(tok, false, true); tower.solve(big, false, true);
  assert.equal(tower.foeTurn(tok), "hurt"); assert.equal(tower.foeTurn(big), "hurt");
  assert.equal(tok.life, tower.LIFE - 1); assert.equal(big.life, tower.LIFE - 2);
});
test("매번 한 번 틀려도 잘 생각해서 고치면 세 판 안에 오르고, 연달아 누르면 그대로 조금(5)만 지워진다", () => {
  const games = (foe, careful) => { let hp, n = 0, duel; do { duel = tower.newDuel(foe, hp); while (!duel.over) { tower.solve(duel, false, false, false, careful); tower.foeTurn(duel); tower.redraw(duel); } hp = duel.hp; n += 1; } while (duel.over !== "win" && n < 20); return n; };
  tower.FLOORS.forEach(foe => { assert.ok(games(foe, true) >= 2 && games(foe, true) <= 3, foe.id); assert.ok(games(foe, false) > 5, foe.id); });
  const big = tower.newDuel(first); tower.solve(big, true, false, false, true); assert.equal(big.hp, first.hp);
});
test("지면 지운 자국에서 이어 가고, 문제를 안 풀면 아무것도 지워지지 않는다", () => {
  const lost = play(first, () => [false, false]);
  assert.equal(lost.over, "lose"); assert.ok(lost.hp < first.hp);
  const again = tower.newDuel(first, lost.hp);
  assert.equal(again.hp, lost.hp); assert.equal(again.life, tower.LIFE);
  assert.equal(tower.foeTurn(again), ""); assert.equal(tower.redraw(again), 0); assert.equal(again.hp, lost.hp);
});
test("괴물의 꾀: 얼룩이는 틀리면 번지고, 대장은 반쯤 지우면 딱 한 번 다시 그린다", () => {
  const blot = tower.newDuel(tower.FLOORS[1]);
  tower.solve(blot, false, true); tower.solve(blot, false, false);
  assert.equal(blot.hp, blot.max - 20 - 5 + 10);
  let times = 0; const duel = tower.newDuel(boss);
  while (!duel.over) { tower.solve(duel, tower.bigOpen(duel), true); tower.foeTurn(duel); if (tower.redraw(duel)) times += 1; }
  assert.equal(times, 1);
});
test("하루 한 층: 그날 첫 승에만 오르고, 다음 날 이어서 오른다. 빠진 날은 벌이 없다", () => {
  withStore({}, map => {
    const day = (foe, date) => { const t = tower.towerOf("k", date), r = tower.recordWin(t, win(foe), date); tower.saveTower("k", t); return r; };
    assert.equal(day(tower.FLOORS[0], "2026-12-25").up, true);
    assert.equal(day(tower.FLOORS[1], "2026-12-25").up, false);
    assert.equal(day(tower.FLOORS[0], "2026-12-25").up, false);
    assert.equal(day(tower.FLOORS[1], "2026-12-26").up, true);
    assert.equal(day(tower.FLOORS[2], "2027-01-03").up, true);
    const t = tower.towerOf("k", "2027-01-03");
    assert.deepEqual([t.floor, t.stickers], [3, ["squiggle", "blot", "stub"]]);
    assert.equal(tower.towerOf("other", "2027-01-03").floor, 0);
    assert.deepEqual([...map.keys()], [tower.KEY]);
  });
});
test("7층 다음 날은 금빛 탑 1층: 스티커는 남고, 금별은 임무를 해낸 두 바퀴째부터", () => {
  const all = tower.FLOORS.map(foe => foe.id);
  withStore({ [tower.KEY]: JSON.stringify({ version: 1, kids: { k: { lap: 1, floor: 7, climbDay: "2026-12-31", stickers: all, gold: [], bestCombo: 9, seen: true } } }) }, () => {
    assert.equal(tower.towerOf("k", "2026-12-31").floor, 7);
    const t = tower.towerOf("k", "2027-01-01");
    assert.deepEqual([t.lap, t.floor, t.stickers.length], [2, 0, 7]);
    const plain = tower.cleanKid({}); assert.equal(tower.recordWin(plain, win(first), "2027-01-01").gold, false);
    const slow = play(first, duel => [false, duel.solved % 3 !== 2]);
    assert.equal(slow.over, "win"); assert.equal(tower.recordWin(t, slow, "2027-01-01").gold, false);
    assert.equal(tower.recordWin(t, win(first), "2027-01-01").gold, true);
    assert.equal(tower.recordWin(t, win(first), "2027-01-01").gold, false);
  });
});
test("깨진 저장값·막힌 저장소에서도 열린다", () => {
  ["{", "null", "[]", '{"kids":[]}', '{"kids":{"z":7}}', '{"kids":{"z":{"floor":"x","lap":-3,"stickers":"no","gold":["zzz"],"climbDay":5}}}'].forEach(raw => withStore({ [tower.KEY]: raw }, () => {
    const t = tower.towerOf("z", "2026-12-25");
    assert.deepEqual([t.lap, t.floor, t.stickers, t.gold, t.climbDay], [1, 0, [], [], ""], raw);
  }));
  globalThis.localStorage = { getItem() { throw new Error("x"); }, setItem() { throw new Error("x"); } };
  try { const t = tower.towerOf("m", "2026-12-25"); t.floor = 1; tower.saveTower("m", t); assert.equal(tower.towerOf("m", "2026-12-25").floor, 1); }
  finally { delete globalThis.localStorage; }
});
test("콤보 음은 계속 높아지고, 저장은 새 키에만 쓰고, 그림과 소리 파일이 있다", () => {
  tower.COMBO_RATES.forEach((rate, i, all) => { if (i) assert.ok(rate > all[i - 1]); });
  const source = read("js/doodle-tower.js");
  assert.equal((source.match(/setItem\(/g) || []).length, 1); assert.match(source, /setItem\(KEY,/);
  assert.doesNotMatch(source, /createOscillator|speechSynthesis/);
  tower.FLOORS.forEach(foe => assert.ok(fs.existsSync(path.join(__dirname, "..", foe.art)), foe.art));
  assert.ok(fs.existsSync(path.join(__dirname, "../art/doodle/friend.webp")));
  assert.ok(fs.existsSync(path.join(__dirname, "../audio/doodle-tower.mp3")));
});
