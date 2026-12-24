// 별 구조 작전 규칙: node --test plane/tests/rescue.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../src/rescue.js";

const seeded = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rate = (p, little, n = 1000) => { const r = seeded(7); let w = 0; for (let i = 0; i < n; i++) if (R.simulate(p, little, r).phase === "win") w++; return 100 * w / n; };

test("정답률에 따라 승패가 갈린다(1,000판)", () => {
  const a = rate(0.8), b = rate(0.7), c = rate(1 / 3), d = rate(0.7, true), e = rate(1 / 3, true);
  console.log("승률% 80:", a, "70:", b, "찍기:", c, "/ 6세 이하 70:", d, "찍기:", e);
  assert.ok(a >= 80 && a <= 90); assert.ok(b >= 60 && b <= 70); assert.ok(c <= 7); assert.ok(d >= 75); assert.ok(e <= 10);
});
test("정답 없이는 방패가 안 깨지고, 속살이 아니면 이길 수 없다", () => {
  const m = R.newRescue(false);
  for (let i = 0; i < 3; i++) R.answer(m, false);
  R.enterBoss(m); R.strike(m); assert.equal(m.shield, 5); R.finish(m); assert.equal(m.phase, "boss");
  for (let i = 0; i < 9; i++) R.answer(m, false);
  assert.equal(m.asked, 7); assert.equal(m.phase, "flee"); assert.equal(m.saved, 0);
});
test("셋 다 맞히면 폭탄 셋이 방패 셋을 깨고, 두 문제 더 맞히면 속살", () => {
  const m = R.newRescue(false); for (let i = 0; i < 3; i++) R.answer(m, true);
  R.enterBoss(m); R.strike(m); R.strike(m); R.strike(m); assert.equal(m.shield, 2);
  R.answer(m, true); R.answer(m, true); assert.equal(m.phase, "soft"); assert.equal(R.finish(m).phase, "win");
});
test("지도: 깨진 값이면 기본값, 하루 6개, 날짜가 바뀌면 다시, 남는 별은 다음 별자리로", () => {
  for (const bad of [null, "", "{", "[]", '{"v":9}', '{"v":1,"cons":"x","cur":99}']) assert.deepEqual(R.readMap(bad, "2026-12-25").cons, [0, 0, 0, 0, 0, 0, 0]);
  const m = R.readMap(null, "2026-12-25"), got = []; for (let i = 0; i < 8; i++) got.push(R.addStar(m));
  assert.deepEqual(m.cons.slice(0, 2), [5, 1]); assert.equal(m.today, 6); assert.equal(got[4].done, true); assert.equal(got[6], null);
  assert.equal(R.readMap(JSON.stringify(m), "2026-12-25").today, 6);
  const n = R.readMap(JSON.stringify(m), "2026-12-26"); assert.equal(n.today, 0); assert.deepEqual(n.cons, m.cons); assert.equal(n.cur, 1);
});
test("별자리는 모두 채워지고 그 뒤에는 멈춘다", () => {
  const m = R.readMap(null, "d"); let k = 0; for (let i = 0; i < 99; i++) { m.today = 0; if (R.addStar(m)) k++; }
  assert.equal(k, 53); assert.deepEqual(m.cons, R.SIZES); for (let i = 0; i < 7; i++) assert.equal(R.shapeOf(i).p.length, R.SIZES[i]);
});
test("정답률 70% 아이는 두 판 안에 토끼(별 5개)를 90% 이상 완성", () => {
  const r = seeded(3); let ok = 0;
  for (let i = 0; i < 1000; i++) { let n = 0; for (let g = 0; g < 2; g++) { const m = R.simulate(0.7, false, r); n += m.saved + (m.phase === "win" ? 1 : 0); } if (n >= 5) ok++; }
  console.log("두 판 안 토끼 완성%", ok / 10); assert.ok(ok >= 900);
});
test("첫 별자리는 토끼로 고정, 그 뒤에는 못 구한 셋 가운데 고른다. 잠긴 것은 못 고른다", () => {
  const m = R.readMap(null, "2026-12-25"); assert.deepEqual(R.choices(m), [0]); R.pick(m, 3); assert.equal(m.cur, 0);
  for (let i = 0; i < 5; i++) R.addStar(m);
  assert.equal(m.friend, 0); assert.deepEqual(R.choices(m), [1, 2, 3]);
  R.pick(m, 3); assert.equal(m.cur, 3); R.addStar(m); assert.equal(m.cons[3], 1); R.pick(m, 6); assert.equal(m.cur, 3);
  R.pickFriend(m, 3); assert.equal(m.friend, 0); R.pickFriend(m, 0); assert.equal(m.friend, -1); R.pickFriend(m, 0); assert.equal(m.friend, 0);
});
test("완성하지 않은 친구·꽉 찬 별자리를 가리키는 저장값은 바로잡는다", () => {
  const m = R.readMap(JSON.stringify({ v: 1, day: "a", today: 2, cons: [5, 7, 0, 0, 0, 0, 0], cur: 1, friend: 4, wins: 2, seen: 1 }), "a");
  assert.equal(m.cur, 2); assert.equal(m.friend, -1); assert.equal(m.today, 2);
  const f = R.readMap(JSON.stringify({ v: 1, day: "a", today: 0, cons: R.SIZES, cur: 6, friend: 6, wins: 9, seen: 1 }), "a");
  assert.ok(R.allDone(f)); assert.equal(R.addStar(f), null); assert.deepEqual(R.choices(f), []); assert.equal(f.friend, 6);
});
test("날마다 6개씩이면 아홉째 날에 모두 완성, 둘째 친구는 3일째 안에", () => {
  let raw = null, done = 0, second = 0;
  for (let d = 1; d <= 12 && !done; d++) { const m = R.readMap(raw, "day" + d); for (let k = 0; k < 9; k++) R.addStar(m); assert.ok(m.today <= 6); raw = JSON.stringify(m); if (!second && R.friends(m).length >= 2) second = d; if (R.allDone(m)) done = d; }
  assert.ok(second <= 3); assert.equal(done, 9);
});
