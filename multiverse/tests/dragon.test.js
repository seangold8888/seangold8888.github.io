const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const Dr = require("../dragon.js");
const store = init => { const m = Object.assign({}, init); return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; }, m }; };

test("하루 3개까지, 다음 날 다시 3개, 5일이면 다 큰다", () => {
  const d = Dr.normalise(null), stages = [];
  for (let day = 1; day <= 5; day++) {
    const key = "2026-12-2" + day;
    for (let i = 0; i < 4; i++) assert.equal(Dr.feed(d, "jaei", key).ok, i < 3);
    stages.push(Dr.stage(Dr.of(d, "jaei").fed));
  }
  assert.deepEqual(stages, [1, 2, 3, 4, 5]);
  assert.equal(Dr.of(d, "taeo").fed, 0);
  assert.equal(Dr.leftToday(d, "jaei", "2026-12-25"), 0);
  assert.equal(Dr.leftToday(d, "jaei", "2026-12-26"), 3);
});
test("없는·깨진·옛 저장값도 안전하다", () => {
  for (const raw of [null, "{깨짐", "[]", "5", '{"v":2,"kids":{"jaei":{"fed":9}}}']) assert.equal(Dr.of(Dr.load(store(raw === null ? {} : { [Dr.KEY]: raw })), "jaei").fed, 0);
  const old = Dr.of(Dr.load(store({ [Dr.KEY]: '{"v":1,"kids":{"jaei":{"fed":4,"day":"2026-12-24","today":3,"medals":[1,1,9],"stamps":0,"stampDay":""}}}' })), "jaei");
  assert.deepEqual(old, { fed: 4, day: "2026-12-24", today: 3, medals: [1], stamps: 0, stampDay: "", best: {}, plays: 0 });
  const bad = Dr.of(Dr.normalise({ v: 1, kids: { jaei: { fed: -3, today: 99, best: { 1: 500, 2: "x", 9: 50 }, plays: 1.5 } } }), "jaei");
  assert.deepEqual([bad.fed, bad.today, bad.best, bad.plays], [0, 3, { 1: 100 }, 0]);
});
test("훈장은 그 판에서 문제를 맞히고 이겼을 때만", () => {
  const d = Dr.normalise(null); Dr.feed(d, "jaei", "2026-12-24");
  let r = Dr.nestEnd(d, "jaei", 1, 55, false, "2026-12-24");
  assert.deepEqual([r.medal, r.record, r.stars], [false, true, 2]);
  r = Dr.nestEnd(d, "jaei", 1, 0, true, "2026-12-24");
  assert.deepEqual([r.medal, r.record, r.stars, r.best], [false, false, 0, 55]);
  r = Dr.nestEnd(d, "jaei", 1, 30, true, "2026-12-24");
  assert.deepEqual([r.medal, r.record, r.stars], [true, false, 1]);
  r = Dr.nestEnd(d, "jaei", 1, 80, true, "2026-12-24");
  assert.deepEqual([r.medal, r.record, r.best, r.stars], [false, true, 55, 3]);
  const k = Dr.of(d, "jaei"); assert.deepEqual([k.medals, k.best, k.plays, k.stamps], [[1], { 1: 80 }, 4, 0]);
});
test("황금 도장은 다 큰 용 + 문제를 맞힌 승리, 하루 한 번", () => {
  const d = Dr.normalise({ v: 1, kids: { taeo: { fed: 13 } } }), got = (s, day) => Dr.nestEnd(d, "taeo", 5, 50, s, day).stamp;
  assert.deepEqual([got(false, "2026-12-24"), got(true, "2026-12-24"), got(true, "2026-12-24"), got(true, "2026-12-25")], [false, true, false, true]);
});
test("별은 남은 힘 70·40 에서 갈린다", () => assert.deepEqual([0, 1, 39, 40, 69, 70, 100].map(Dr.nestStars), [0, 1, 1, 2, 2, 3, 3]));
test("저장이 막혀도 멈추지 않고, 새 키 말고는 쓰지 않는다", () => {
  assert.equal(Dr.save(Dr.normalise(null), { setItem() { throw new Error("full"); } }), false);
  const s = store({ mv2_save: "그대로" }); Dr.save(Dr.normalise(null), s); assert.deepEqual(Object.keys(s.m), ["mv2_save", Dr.KEY]); assert.equal(s.m.mv2_save, "그대로");
});
test("영웅 넷의 알·용 그림과 둥지 소리 파일이 다 있고, 판이 오를수록 어렵다", () => {
  global.window = global.window || {}; require("../data.js"); const D = global.window.MV_DATA, root = path.join(__dirname, "..");
  for (const kid of D.HERO_ORDER) for (let i = 0; i <= 5; i++) assert.ok(fs.existsSync(path.join(root, "art/dragon", kid + "-" + i + ".webp")), kid + i);
  for (const f of ["nest", "crow-caw", "dragon-cry"]) assert.ok(fs.existsSync(path.join(root, "audio", f + ".mp3")), f);
  const L = D.NEST.levels; assert.equal(L.length, 5);
  for (let i = 1; i < 5; i++) assert.ok(L[i].foe > L[i - 1].foe && L[i].peck > L[i - 1].peck && L[i].hp > L[i - 1].hp && L[i].tele < L[i - 1].tele);
});
