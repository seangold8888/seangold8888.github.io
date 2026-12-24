// 탱탱 배구 대회 규칙 검사: node --test topping/tests/volley.test.js
// game.js 는 한 덩어리라 /* vb-rules:start */ ~ /* vb-rules:end */ 구간(화면·저장소를 안 건드리는 함수)만 떼어 본다.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const dir = path.join(__dirname, ".."), src = fs.readFileSync(path.join(dir, "game.js"), "utf8");
const part = src.slice(src.indexOf("/* vb-rules:start"), src.indexOf("/* vb-rules:end */"));
const R = new Function(part + "; return { VB_KEY, VB_CUPS, vbTune, vbDay, vbRec, vbToday, vbSave, vbAim, vbHelp, vbW, vbT };")();
const win = (o = {}) => ({ fresh: true, cup: 1, streak: 7, perf: 3, balls: 7, ...o });

test("값이 없거나 깨져 있으면 빈 선반", () => {
  for (const raw of [null, "", "{깨짐", "null", "[]", "5", '"x"', '{"k1":null}', '{"k1":{"cups":"2026-12-25","streak":"a","balls":-3}}'])
    assert.deepEqual(R.vbRec(raw, "k1"), { cups: [], streak: 0, perf: 0, balls: 0 }, String(raw));
  assert.equal(R.vbRec('{"k1":{"cups":["2026-12-25",7,null,"x"]}}', "k1").cups.length, 1);
});
test("새 컵은 하루에 하나, 다음 날 다음 컵, 최소 5일", () => {
  let raw = null; const days = ["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"];
  days.forEach((d, i) => {
    let td = R.vbToday(R.vbRec(raw, "k2"), d); assert.deepEqual(td, { cup: i + 1, fresh: true });
    raw = R.vbSave(raw, "k2", d, win(td)).json;
    td = R.vbToday(R.vbRec(raw, "k2"), d); assert.deepEqual(td, { cup: i + 1, fresh: false });
    raw = R.vbSave(raw, "k2", d, win(td)).json; assert.equal(R.vbRec(raw, "k2").cups.length, i + 1);   // 같은 날 재경기는 컵을 더 주지 않는다
  });
  assert.deepEqual(R.vbRec(raw, "k2").cups, days);
  assert.deepEqual(R.vbToday(R.vbRec(raw, "k2"), "2027-02-01"), { cup: 5, fresh: false });
});
test("기기 날짜를 앞으로 돌렸다 되돌려도 막히지 않는다", () => assert.deepEqual(R.vbToday({ cups: ["2030-01-01"] }, "2026-12-25"), { cup: 2, fresh: true }));
test("날짜는 기기 로컬 날짜", () => { assert.equal(R.vbDay(new Date(2026, 11, 25, 0, 1)), "2026-12-25"); assert.equal(R.vbDay(new Date(2027, 0, 3, 23, 59)), "2027-01-03"); });
test("아이마다 따로 저장, 다른 아이·모르는 칸 유지", () => {
  const a = R.vbSave('{"zz":{"keep":1}}', "k1", "2026-12-25", win()).json, o = JSON.parse(R.vbSave(a, "k4", "2026-12-25", win({ streak: 2, perf: 1, balls: 9 })).json);
  assert.equal(o.zz.keep, 1); assert.equal(o.k1.streak, 7); assert.deepEqual(o.k4, { cups: ["2026-12-25"], streak: 2, perf: 1, balls: 9 });
});
test("기록은 힘 공 연속이 먼저, 완벽 수는 같은 연속끼리만", () => {
  let r = R.vbSave(null, "k1", "d", win({ streak: 4, perf: 4 })); assert.equal(r.best, true);
  r = R.vbSave(r.json, "k1", "d", win({ streak: 7, perf: 1 })); assert.deepEqual([r.best, r.rec.streak, r.rec.perf], [true, 7, 1]);
  r = R.vbSave(r.json, "k1", "d", win({ streak: 6, perf: 6 })); assert.deepEqual([r.best, r.rec.streak, r.rec.perf], [false, 7, 1]);
  r = R.vbSave(r.json, "k1", "d", win({ streak: 7, perf: 5 })); assert.deepEqual([r.best, r.rec.perf], [true, 5]);
});
test("컵 5개 규칙: 문을 다 맞히고 다 받으면 게이지가 차고, 문 하나 뒤 공만으로는 못 찬다", () => {
  assert.equal(R.VB_CUPS.length, 5);
  for (const c of R.VB_CUPS) { const balls = c.plan.filter(x => x !== "G"); assert.ok(balls.reduce((a, b) => a + b) >= c.max); assert.ok(Math.max(...balls) * 2 < c.max + 2); assert.equal(c.plan[0], "G"); }
  assert.ok(R.VB_CUPS[3].T < R.VB_CUPS[0].T); assert.equal(R.VB_CUPS[2].alt, 1); assert.equal(R.VB_CUPS[4].dbl, true);
});
test("7살부터는 뒤 컵 공이 더 빠르고, 5~6살은 그대로, 가장 빨라도 0.9초", () => {
  for (const c of R.VB_CUPS) { for (const a of [5, 6]) assert.equal(R.vbT(a, c), R.vbTune(a).T * c.T); for (const a of [7, 8, 11]) assert.ok(R.vbT(a, c) >= 0.9); }
  assert.ok(R.vbT(8, R.VB_CUPS[1]) < R.vbT(8, R.VB_CUPS[0]) * 0.85); assert.ok(R.vbT(8, R.VB_CUPS[3]) < R.vbT(8, R.VB_CUPS[1]));
});
test("금컵은 좌우 교차, 공은 늘 닿는 자리(±0.85 안)", () => {
  for (const c of R.VB_CUPS) { let side = 1; for (let i = 0; i < 500; i++) { const a = R.vbAim(c, side, Math.random); assert.ok(Math.abs(a.tx) <= 0.85); if (c.alt === 1) assert.equal(a.side, -side); side = a.side; } }
});
test("놓치면 돕기 3단계까지, 고리는 0.6을 넘지 않는다", () => { const v = { help: 0, w: 0.34 }; for (let i = 0; i < 9; i++) R.vbHelp(v, 1); assert.equal(v.help, 3); assert.ok(R.vbW(v) <= 0.6); for (let i = 0; i < 9; i++) R.vbHelp(v, -1); assert.equal(R.vbW(v), 0.34); });
test("부르는 그림·소리 파일이 모두 있다", () => {
  for (const f of ["bg_volley", "volley_boss", "volley_boss_hit", "volley_boss_dizzy", "volley_ball", "volley_net", "volley_bird", ...[1, 2, 3, 4, 5].map(i => "volley_cup_" + i)]) assert.ok(fs.existsSync(path.join(dir, "art/g", f + ".webp")), f);
  assert.ok(fs.existsSync(path.join(dir, "audio/volley.mp3")));
});
test("새 놀이는 기존 저장 키에 쓰지 않는다", () => { const b = src.slice(src.indexOf("// ---------- 탱탱 배구 대회"), src.indexOf("// ---------- 루프")); assert.deepEqual([...b.matchAll(/lsSet\(([^,]+),/g)].map(m => m[1]), ["VB_KEY"]); assert.ok(!/localStorage/.test(b.slice(b.indexOf("*/")))); });
