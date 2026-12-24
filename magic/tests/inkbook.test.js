'use strict';
// 지워진 주문책(magic_inkbook_v1) 규칙 검사: 날짜·저장·모양·충전 시간·문지르기 막기.
// index.html 의 "ink-rules" 구간만 떼어 돌린다. 실행(사이트 루트): node --test magic/tests/inkbook.test.js
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const rules = html.slice(html.indexOf('/* ink-rules 시작 */'), html.indexOf('/* ink-rules 끝 */'));

function game(day, saved) {
  let now = new Date(day + 'T10:00:00').getTime();
  const store = new Map(saved == null ? [] : [['magic_inkbook_v1', saved]]);
  class D extends Date { constructor(...a) { a.length ? super(...a) : super(now); } }
  const ctx = { TAU: Math.PI * 2, Date: D, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), cleanNumber: (v, d) => Number.isFinite(+v) ? +v : d,
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)) } };
  vm.runInNewContext(rules + '\n;Object.assign(globalThis,{INK_PAGES,inkDay,inkState,inkKeep,inkSave,inkPath,inkTime,inkStray,inkSpots})', ctx);
  ctx.go = d => { now = new Date(d + 'T10:00:00').getTime(); }; ctx.store = store; ctx.raw = () => JSON.parse(store.get('magic_inkbook_v1'));
  return ctx;
}
const list = a => Array.from(a);

test('하루 2쪽, 여섯 날이면 열두 쪽', () => {
  const g = game('2026-12-25');
  for (let d = 0; d < 6; d++) {
    g.go(g.inkDay(new Date(2026, 11, 25 + d)));
    const st = g.inkState('a'); assert.deepEqual(list(st.today), [d * 2 + 1, d * 2 + 2]); assert.equal(st.bonus, 0);
    if (d < 5) assert.deepEqual(list(st.soon), [d * 2 + 3, d * 2 + 4]);
    assert.equal(g.inkKeep('a', d * 2 + 1, 3).friend, false);
    assert.equal(g.inkKeep('a', d * 2 + 2, 2).friend, d === 5);
    assert.deepEqual(list(g.inkState('a').today), []);
  }
  assert.equal(g.inkState('a').stars, 30); assert.equal(g.raw().kids.a.friend, true);
});
test('덜 했거나 쉬었으면 그날 3쪽, 셋째는 덤', () => {
  const g = game('2026-12-25'); g.inkKeep('a', 1, 1);
  g.go('2026-12-26'); let st = g.inkState('a'); assert.deepEqual(list(st.today), [2, 3, 4]); assert.equal(st.bonus, 4);
  g.inkKeep('a', 2, 1); st = g.inkState('a'); assert.deepEqual(list(st.today), [3, 4]); assert.equal(st.bonus, 4);
  g.inkKeep('a', 3, 1); g.inkKeep('a', 4, 1); assert.deepEqual(list(g.inkState('a').today), []);
  g.go('2026-12-29'); assert.equal(g.inkState('a').today.length, 3);
  g.go('2027-01-01'); assert.equal(g.inkState('a').today.length, 3);
});
test('옛 저장·깨진 저장·다른 아이', () => {
  for (const v of [null, '{{{', '[1]', '"x"', '{"kids":[]}', '{"kids":{"a":{"pages":"x","wipe":3}}}', '{"kids":{"b":{"pages":{"1":{"stars":3,"day":"2026-12-25"}}}}}'])
    assert.deepEqual(list(game('2026-12-25', v).inkState('a').today), [1, 2], String(v));
  const g = game('2026-12-25', JSON.stringify({ v: 1, kids: { a: { pages: { 1: { stars: 99, day: '2026-12-24' }, 2: 5, 13: { stars: 3, day: '2026-12-24' } } } } }));
  assert.equal(g.inkState('a').stars, 3); assert.equal(g.inkState('a').fresh.length, 11);
});
test('다시 하면 더 높은 별만, 처음 날짜는 그대로', () => {
  const g = game('2026-12-25'); g.inkKeep('a', 1, 2); g.go('2026-12-27'); g.inkKeep('a', 1, 1);
  assert.deepEqual(g.raw().kids.a.pages[1], { stars: 2, day: '2026-12-25' }); g.inkKeep('a', 1, 3); assert.equal(g.raw().kids.a.pages[1].stars, 3);
  assert.deepEqual(list(g.inkState('a').today), [2, 3, 4]);
});
test('별 36개가 되는 순간은 한 번만', () => {
  const g = game('2026-12-25'); for (let n = 1; n <= 12; n++) g.inkKeep('a', n, n === 5 ? 2 : 3);
  assert.deepEqual({ ...g.inkKeep('a', 5, 3) }, { friend: false, gold: true }); assert.equal(g.inkKeep('a', 5, 3).gold, false);
});
test('열두 모양 × 세 방: 화면 안, 끊김 없음, 서로 다른 모양', () => {
  const g = game('2026-12-25'), first = new Set();
  for (let page = 1; page <= 12; page++) for (let r = 0; r < 3; r++) {
    const pts = g.inkPath(page, r); assert.ok(pts.length >= 30, page + '/' + r);
    if (!r) first.add(pts.map(p => Math.round(p.x) + ',' + Math.round(p.y)).join());
    pts.forEach((p, i) => { assert.ok(p.x > 190 && p.x < 745 && p.y > 95 && p.y < 505, `${page}/${r} ${p.x},${p.y}`); assert.ok(Math.abs(Math.hypot(p.tx, p.ty) - 1) < 1e-6);
      const q = pts[i - 1]; if (q && q.s === p.s) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 32); });
  }
  assert.equal(first.size, 12);
});
test('문어 쪽은 둘째 방에서 좌우가 뒤집힌다', () => {
  const g = game('2026-12-25');
  for (const p of [5, 6, 7, 8]) { const one = g.inkPath(p, 1), spots = g.inkSpots(p, 1); g.INK_PAGES[p - 1].flip = false; const plain = g.inkPath(p, 1); assert.ok(spots.length === 2); assert.ok(Math.abs(one[0].x - (960 - plain[0].x)) < 1e-6); }
});
test('충전 시간: 5살 2배, 큰 아이 0.8배, 뒤쪽일수록 큰 아이만 빨라짐', () => {
  const g = game('2026-12-25'), pts = g.inkPath(1, 0), t = (y, p = 1) => g.inkTime(pts, p, y);
  assert.ok(Math.abs(t(7) - 5) < .1); assert.equal(t(5), t(7) * 2); assert.equal(t(8), t(7) * .8); assert.equal(t(10), t(8));
  assert.ok(t(8, 5) < t(8)); assert.equal(t(5, 5), t(5));
});
// 손가락 흉내: 길을 따라가면 안 끊기고, 가로질러 문지르면 끊긴다
const walk = (g, pts, line, step = 14) => { const s = g.inkStray(() => pts, 34); if (!s.start(...line[0])) return 'far'; let len = 0;
  for (let i = 1; i < line.length; i++) { const [ax, ay] = line[i - 1], [bx, by] = line[i], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / step));
    for (let k = 1; k <= n; k++) { len += L / n; if (s.move(ax + (bx - ax) * k / n, ay + (by - ay) * k / n)) return len; } } return true; };
test('따라 그리는 손은 안 끊기고(떨려도), 마구 문지르는 손은 끊긴다', () => {
  const g = game('2026-12-25');
  for (let page = 1; page <= 12; page++) for (let r = 0; r < 3; r++) { const all = g.inkPath(page, r);
    for (let s = 0; s <= all.at(-1).s; s++) { const pts = all.filter(p => p.s === s), live = g.INK_PAGES[page - 1].seq ? pts : all;
      for (const step of [6, 14, 40]) assert.equal(walk(g, live, pts.map((p, i) => [p.x + Math.sin(i * 1.7) * 9, p.y + Math.cos(i * 2.3) * 9]), step), true, `${page}/${r}/${s} ${step}`); } }
  const pts = g.inkPath(1, 0), rows = [[480, 136]]; for (let y = 136, f = 1; y <= 470; y += 40, f = -f) rows.push([480 + f * 175, y], [480 + f * 175, y + 40]);
  const cut = walk(g, pts, rows); assert.ok(typeof cut === 'number' && cut < 700, String(cut));
  assert.equal(walk(g, pts, [[480, 300], [500, 300]]), 'far');
});
