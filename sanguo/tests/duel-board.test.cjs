const test = require('node:test');
const assert = require('node:assert/strict');
const load = () => import('../src/game/duelBoard.js');
const fresh = (m) => m.parseBoard('{"kids":{"a":{}}}').kids.a;

test('첫날 두 장, 날짜가 바뀌면 한 장씩, 밀린 도전장은 두 장까지', async () => {
  const m = await load(), k = fresh(m);
  assert.deepEqual(m.openDay(k, '2026-12-25'), ['ganning', 'xuchu']);
  assert.deepEqual(m.openDay(k, '2026-12-25'), [], '같은 날 다시 열어도 그대로');
  assert.deepEqual(m.openDay(k, '2026-12-26'), [], '두 장이 밀려 있으면 더 오지 않는다');
  k.cut.ganning = 2; assert.equal(m.settle(k, 'ganning', true, '2026-12-26'), true);
  assert.deepEqual(m.openDay(k, '2026-12-27'), ['taishici']);
  assert.deepEqual(m.openDay(k, '2026-12-20'), [], '시계가 뒤로 가면 무시'); assert.equal(k.lastDay, '2026-12-27');
});
test('마지막 도전자는 여섯을 다 이긴 다음 날에만 온다', async () => {
  const m = await load(), k = fresh(m); let day = 1, arrivedOn = 0;
  for (; day < 12; day++) {
    const today = '2027-01-' + String(day).padStart(2, '0');
    if (m.openDay(k, today).includes('lvbu')) { arrivedOn = day; break; }
    for (let foe; (foe = m.currentFoe(k));) { k.cut[foe.id] = 2; m.settle(k, foe.id, true, today); }
  }
  assert.equal(arrivedOn, 6); assert.equal(m.stampCount(k), 6);
});
test('인장은 봉인 두 줄을 끊고 이겼을 때 한 번만', async () => {
  const m = await load(), k = fresh(m); m.openDay(k, '2026-12-25');
  assert.equal(m.settle(k, 'ganning', true, '2026-12-25'), false, '문제를 안 풀면 인장 없음');
  assert.equal(m.cutSeal(k, 'ganning'), 1); assert.equal(m.cutSeal(k, 'ganning'), 0); assert.equal(m.cutSeal(k, 'ganning'), 0);
  assert.equal(m.settle(k, 'ganning', true, '2026-12-25'), true);
  assert.equal(m.settle(k, 'ganning', true, '2026-12-25'), false, '재대결은 연습');
  assert.equal(m.currentFoe(k).id, 'xuchu');
});
test('두 번 지면 그 상대만 약해지고 봉인은 그대로', async () => {
  const m = await load(), k = fresh(m); m.openDay(k, '2026-12-25'); k.cut.ganning = 2;
  m.settle(k, 'ganning', false, '2026-12-25'); assert.equal(k.eased.ganning, undefined);
  m.settle(k, 'ganning', false, '2026-12-25'); assert.equal(k.eased.ganning, true); assert.equal(k.eased.xuchu, undefined);
  assert.equal(m.sealsLeft(k, 'ganning'), 0);
});
test('깨진 값은 빈 판, 아이마다 따로 저장', async () => {
  const m = await load();
  for (const bad of [null, '', '{', '[]', '5', '{"kids":[1]}']) assert.deepEqual(m.parseBoard(bad).kids, {});
  const k = m.parseBoard(JSON.stringify({ kids: { a: { arrived: 'x', lastDay: 5, cut: { ganning: 9, nobody: 1 }, stamps: { xuchu: true }, losses: [], eased: { xuchu: 1 } } } })).kids.a;
  assert.deepEqual(k, { arrived: 0, lastDay: '', cut: {}, stamps: {}, losses: {}, eased: {} });
  const store = new Map(); globalThis.localStorage = { getItem: (x) => store.get(x) ?? null, setItem: (x, v) => store.set(x, String(v)) };
  const a = m.loadKid('a'); m.openDay(a, '2026-12-25'); m.cutSeal(a, 'ganning'); m.saveKid('a', a);
  assert.equal(m.loadKid('b').arrived, 0); assert.equal(m.loadKid('a').cut.ganning, 1); assert.deepEqual([...store.keys()], ['sanguo_duel_v1']);
  delete globalThis.localStorage;
});
test('일곱 도전자 모두 실제로 싸울 수 있고, 예고는 아이가 보고 피할 만큼 길다', async () => {
  const m = await load(), fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname, '..');
  const battle = fs.readFileSync(path.join(root, 'src/game/sideScroller.js'), 'utf8');
  assert.equal(m.DUEL_FOES.length, 7);
  for (const foe of m.DUEL_FOES) {
    for (const key of ['name', 'title', 'taunt', 'move', 'tip']) assert.ok(foe[key], foe.id + ' ' + key);
    const p = foe.profile; assert.ok(p.moves.length && p.moves.every((move) => ['slash', 'thrust', 'rush', 'wave'].includes(move)), foe.id);
    assert.ok(p.windup >= 450 && p.damage > 0 && p.hitRange > 0 && p.gap > 0 && p.breather > 0, foe.id);
    if (p.moves.some((move) => move === 'thrust' || move === 'rush')) assert.ok(p.reach > p.hitRange, foe.id);
    if (foe.rage || p.chain) assert.ok(p.chainWindup >= 500, foe.id + ' 이어 치기 예고');
    for (const file of [foe.art, foe.sfx].filter(Boolean)) assert.ok(fs.existsSync(path.join(root, file)), file);
    for (const file of ['eleven-v3/' + foe.id + '-musou-e3.mp3', 'gemini-v1/' + foe.id + '-musou-g1.mp3']) assert.ok(fs.existsSync(path.join(root, 'audio/hero-callouts-' + file)), foe.id + ' 외침');
  }
  assert.ok(new Set(m.DUEL_FOES.map((foe) => foe.profile.moves.join() + (foe.profile.chain || 0) + (foe.profile.windup > 600))).size >= 6, '싸움 모양이 서로 다르다');
  for (const file of ['art/duel/arena.webp', 'audio/duel-drums-v1.mp3']) { assert.ok(battle.includes(file)); assert.ok(fs.existsSync(path.join(root, file))); }
});
test('깃발은 일곱을 다 이겨야 걸리고, 그 뒤 연습 상대는 날마다 바뀐다', async () => {
  const m = await load(), k = fresh(m); k.arrived = 7;
  for (const foe of m.DUEL_FOES) { assert.equal(m.isChampion(k), false); k.cut[foe.id] = 2; assert.equal(m.settle(k, foe.id, true, '2027-01-07'), true); }
  assert.equal(m.isChampion(k), true); assert.equal(m.currentFoe(k), null);
  const week = [...Array(7)].map((_, i) => m.practiceFoe('2027-01-0' + (i + 1)).id); assert.equal(new Set(week).size, 7);
  const before = JSON.stringify(k); m.settle(k, 'xuchu', false, '2027-01-08'); assert.equal(JSON.stringify(k), before, '연습에서 져도 인장판은 그대로');
});
