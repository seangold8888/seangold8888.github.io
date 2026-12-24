// 포세이돈의 도전 규칙: 구슬(아이마다 하루 1개)·단계·선물·최고 기록·손상된 저장값.
// 실행: node --test odyssey/tests/poseidon-rules.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const block = html.slice(html.indexOf('/* src/stages/poseidon-rules.js */')).split('</script>')[0];
const box = { window: {} }; box.window.ODY = {}; box.ODY = box.window.ODY;
vm.runInNewContext(block, box);
const R = box.ODY.PoseidonRules, plain = v => JSON.parse(JSON.stringify(v));
const shelf = init => { const m = new Map(Object.entries(init || {})); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); } }; };
const good = { first: 3, total: 3, hearts: 5, rescues: 0 };

test('처음 온 아이: 빈 값, 1단계, 체력 3', () => {
  const d = R.read(shelf());
  assert.equal(d.pearls, 0); assert.equal(R.level(d, 'jaei'), 1); assert.equal(R.hp(1), 3); assert.equal(R.hp(3), 5);
  assert.deepEqual(plain(R.next(d)).left, 3); assert.deepEqual(plain(R.look(d)), {});
});
test('손상된 저장값도 빈 값이나 고친 값으로 읽는다', () => {
  for (const bad of ['', '{', 'null', '[]', '7', '"x"', '{"pearls":-4,"day":[],"wins":"a","best":null,"wear":7}']) assert.equal(R.read(shelf({ [R.KEY]: bad })).pearls, 0, bad);
  const d = R.read(shelf({ [R.KEY]: '{"pearls":"5","day":{"jaei":"어제","taeo":"2026-12-24","__proto__":"x"},"wins":{"jaei":2.9},"wear":{"flag":"yes","head":true},"seen":{"jaei":9}}' }));
  assert.equal(d.pearls, 5); assert.deepEqual(plain(d.day), { taeo: '2026-12-24' }); assert.equal(d.wins.jaei, 2); assert.equal(d.wear.flag, false); assert.equal(d.seen.jaei, 3);
  assert.deepEqual(plain(R.look(d)), {}, '뱃머리는 구슬 7개 전에는 못 단다');
});
test('저장소가 막혀 있어도 오류가 나지 않는다', () => {
  const broken = { getItem() { throw new Error('no'); }, setItem() { throw new Error('full'); } };
  assert.equal(R.read(broken).pearls, 0); assert.equal(R.write(broken, R.clean(null)), false); assert.equal(R.read(null).pearls, 0);
});
test('구슬은 아이마다 하루 한 개, 항아리는 함께', () => {
  const d = R.clean(null);
  assert.equal(R.win(d, 'jaei', '2026-12-24', good).pearl, true);
  assert.equal(R.win(d, 'jaei', '2026-12-24', good).pearl, false);
  assert.equal(R.win(d, 'taeo', '2026-12-24', good).pearl, true);
  assert.equal(d.pearls, 2);
  assert.equal(R.win(d, 'jaei', '2026-12-25', good).pearl, true);
  assert.equal(d.pearls, 3); assert.equal(R.owned(d, 'flag'), true);
});
test('3·7·12개에서 선물이 한 번씩 열리고 부품은 바로 달린다', () => {
  const d = R.clean(null), got = {};
  for (let i = 1; i <= 14; i++) { const r = R.win(d, 'jaei', '2027-01-' + String(i).padStart(2, '0'), good); if (r.gift) got[i] = r.gift.id; }
  assert.deepEqual(got, { 3: 'flag', 7: 'head', 12: 'peace' });
  assert.deepEqual(plain(R.look(d)), { flag: 'flagTrident', head: 'headTrident' }); assert.equal(R.next(d), null);
});
test('단계는 구슬이 아니라 그 아이가 이긴 횟수로 오른다', () => {
  const d = R.clean({ pearls: 9, wins: { jaei: 9 } });
  assert.equal(R.level(d, 'taeo'), 1);
  assert.equal(R.win(d, 'taeo', '2026-12-24', good).levelUp, 2);
  assert.equal(R.win(d, 'taeo', '2026-12-24', good).levelUp, 0);
  assert.equal(R.win(d, 'taeo', '2026-12-24', good).levelUp, 3);
  assert.equal(R.win(d, 'taeo', '2026-12-24', good).levelUp, 0);
});
test('최고 기록과 번개 왕관', () => {
  const d = R.clean(null);
  assert.equal(R.win(d, 'jaei', '2026-12-24', { first: 2, total: 4, hearts: 3, rescues: 0 }).crown, false);
  assert.equal(R.win(d, 'jaei', '2026-12-24', { first: 2, total: 4, hearts: 1, rescues: 0 }).record, false);
  assert.equal(R.win(d, 'jaei', '2026-12-24', { first: 2, total: 4, hearts: 5, rescues: 0 }).record, true);
  assert.equal(R.win(d, 'jaei', '2026-12-24', { first: 4, total: 4, hearts: 5, rescues: 1 }).crown, false);
  assert.equal(R.win(d, 'jaei', '2026-12-24', { first: 4, total: 4, hearts: 5, rescues: 0 }).crown, true);
  assert.equal(d.crown.jaei, 1);
});
test('저장했다 다시 읽으면 같다 · 날짜는 기기 시각', () => {
  const s = shelf(), d = R.clean(null); R.win(d, 'jaei', '2026-12-24', good); R.write(s, d);
  assert.deepEqual(plain(R.read(s)), plain(d)); assert.deepEqual([...s.m.keys()], ['ody_poseidon_v1']);
  assert.equal(R.day(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});
test('새 무대가 8장·보물·배 저장에 끼어들지 않는다', () => {
  assert.match(html, /const STAGE_IDS = \['cyclops', 'windVoyage', 'circe', 'underworld', 'sirens', 'scylla', 'helios', 'ithaca'\];/);
  const stage = html.slice(html.indexOf('/* src/stages/poseidon.js */'), html.indexOf('/* src/main.js */'));
  assert.doesNotMatch(stage, /setItem|saveShip|ody_ship'|ody_daily|ody_progress|createOscillator|speechSynthesis/);
});
