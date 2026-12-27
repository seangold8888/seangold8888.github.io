const test = require("node:test"), assert = require("node:assert");
const M = require("../why/memory.js"), T = "2026-12-27", z = [0, 0];
test("처음 끝내면 하루 뒤, 그다음 사흘, 일주일, 그리고 끝", () => {
  let r = M.next(null, z, T, 1); assert.deepStrictEqual([r.s, r.due], [0, "2026-12-28"]);
  r = M.next(r, z, "2026-12-28", 2); assert.deepStrictEqual([r.s, r.due], [1, "2026-12-31"]);
  r = M.next(r, z, "2027-01-02", 3); assert.deepStrictEqual([r.s, r.due], [2, "2027-01-09"]);
  r = M.next(r, z, "2027-01-09", 4); assert.deepStrictEqual([r.s, r.due], [3, ""]);
  assert.strictEqual(M.next(r, z, "2027-02-01", 5).due, "");
});
test("약속한 날보다 먼저 또 하면 약속한 날은 그대로", () => { const r = M.next({ s: 1, due: "2026-12-31", last: T, w: z, t: 1 }, z, "2026-12-28", 2); assert.deepStrictEqual([r.s, r.due], [1, "2026-12-31"]); });
test("네 번 넘게 다시 고르면 같은 간격으로 한 번 더", () => { const r = M.next({ s: 1, due: T, last: T, w: z, t: 1 }, [2, 2], T, 2); assert.deepStrictEqual([r.s, r.due], [1, "2026-12-30"]); });
test("전에 끝낸 주는 하루에 하나씩, 오늘은 둘까지", () => {
  const m = {}; assert.ok(M.seed({ 3: 1, 1: 2, 12: 1 }, m, T, 1)); assert.deepStrictEqual([m[1].due, m[3].due, m[12].due], ["2026-12-28", "2026-12-29", "2026-12-30"]);
  assert.ok(!M.seed({ 1: 1 }, m, T, 2)); assert.deepStrictEqual(M.due(m, T), []); assert.deepStrictEqual(M.due(m, "2027-01-05"), [1, 3]);
});
test("합치기: 횟수는 큰 쪽, 날은 나중 것, 이름은 나중 것, 지운 아이는 지운 채", () => {
  const a = [{ id: "a", name: "하나", t: 1, p: { 1: 2, 2: 1 }, m: { 1: { t: 5, due: "x" } } }, { id: "d", name: "", del: true, t: 9, p: {}, m: {} }];
  const b = [{ id: "a", name: "둘", t: 2, p: { 1: 1, 3: 1 }, m: { 1: { t: 9, due: "y" } } }, { id: "d", name: "옛", t: 1, p: { 1: 1 }, m: {} }, { id: "c", name: "셋", t: 1, p: {}, m: {} }];
  const r = M.merge(a, b); assert.deepStrictEqual(r[0], { id: "a", name: "둘", t: 2, p: { 1: 2, 2: 1, 3: 1 }, m: { 1: { t: 9, due: "y" } } }); assert.ok(r[1].del && !M.hasWork(r[1])); assert.strictEqual(r.length, 3);
  assert.deepStrictEqual(M.merge(b, a).find((x) => x.id === "a"), r[0]);
});
