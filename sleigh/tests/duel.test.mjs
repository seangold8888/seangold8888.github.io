// 얼음성 결투 + 우리 트리 검사: node --test sleigh/tests/duel.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import * as T from "../tree.js";

// 진짜 main.js 를 화면 없이(가짜 DOM) 돌린다
const read = f => fs.readFileSync(new URL(f, import.meta.url), "utf8");
const src = read("../tree.js").replace(/^export /gm, "") + "\n" + read("../main.js").replace(/^import .*tree\.js.*$/m, "");
function load(store = {}, day = [2026, 11, 25, 9]) {
  const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k in t ? t[k] : any(), set: (t, k, v) => (t[k] = v, true), apply: () => any() });
  const els = {}, el = id => els[id] || (els[id] = { id, on: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener(t, f) { this.on[t] = f; }, setAttribute() {}, getContext: () => any(), offsetWidth: 0, style: {} });
  const clock = { day };
  class FakeDate extends Date { constructor(...a) { a.length ? super(...a) : super(...clock.day); } }
  const G = { console, Math, JSON, Date: FakeDate, performance, URLSearchParams, setTimeout() {}, requestAnimationFrame() {}, addEventListener() {}, innerWidth: 1180, innerHeight: 820, devicePixelRatio: 1, location: { search: "?qa=1" }, navigator: { webdriver: true }, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); } }, document: { hidden: false, addEventListener() {}, getElementById: el, createElement: () => el("x") }, Image: function () { this.complete = false; } };
  G.window = G; vm.createContext(G); vm.runInContext(src, G);
  return { S: G.__sleigh, U: G.__sleigh.duel, els, store, clock };
}
// 한 판: acc 정답률, how "play"(답을 고르고, 틀리면 빛나는 방패를 톡) | "mash"(던지기 단추만 연타)
function play(g, kid, acc, { how = "play", think = 2, dt = 0.05, max = 200 } = {}) {
  const { S, U } = g; S.setKid(kid); U.start(); let t = 0, asked = 0, shots = 0, bad = 0, right = 0, want = null, was = 0, fixes = 0, power = 0;
  while (S.s.mode === "duel" && t < max) {
    const d = U.d;
    if (how === "mash") U.throw();
    else if (d.phase === "ask" && d.asked !== asked && d.pt >= 1.45 + think) {
      asked = d.asked; const ok = Math.random() < acc, c = d.sh.map((s, j) => j).filter(j => (d.sh[j].num === d.q.answer) === ok);
      U.aim(c[Math.floor(Math.random() * c.length)]); want = d.sh[d.aim]; was = d.right; U.throw(); U.throw();
    } else if (d.phase === "fix" && d.pt > 0.8 && !d.shot && !d.want) { U.aim(d.sh.findIndex(s => s.num === d.q.answer)); U.throw(); }
    const q = d.q, lf = d.left, fx = d.fixes, bn = d.bonus; U.tick(dt); t += dt;
    if (d.left < lf && want) { shots++; if ((d.right > was) !== (want.num === q.answer) || d.asked !== 7 - d.left) bad++; want = null; }
    fixes += d.fixes - fx; if (d.bonus > bn) power++;
  }
  return { won: !!U.d.won, d: U.d, t, shots, bad, fixes, power, done: S.s.mode === "result" };
}

test("날짜는 기기 로컬 날짜, 하루에 장식 하나, 받은 날 수로 이어짐, 7개면 끝", () => {
  assert.equal(T.dayOf(new Date(2026, 11, 25, 0, 5)), "2026-12-25"); assert.equal(T.dayOf(new Date(2026, 11, 25, 23, 59)), "2026-12-25");
  const s = T.readTree(null), k = T.kidTree(s, "a");
  assert.equal(T.award(k, "2026-12-25"), 0); assert.equal(k.wear.trail, "ice"); assert.equal(T.award(k, "2026-12-25"), -1);
  assert.equal(T.award(k, "2026-12-28"), 1);   // 이틀 걸러도 이어진다
  for (let i = 2; i < 7; i++) assert.equal(T.award(k, "2027-01-0" + i), i);
  assert.equal(k.wear.sleigh, "ice"); assert.equal(T.canGet(k, "2027-02-01"), false); assert.equal(T.award(k, "2027-02-01"), -1); assert.equal(T.nextOrn(k), -1);
  assert.equal(T.kidTree(s, "b").orn.length, 0);   // 아이마다 따로
});
test("깨진 저장값도 빈 트리로 시작하고, 모르는 칸은 지우지 않는다", () => {
  for (const raw of [null, "", "{", "[]", "3", '{"kids":[1]}', '{"kids":{"a":5}}', '{"kids":{"a":{"days":"x","orn":[9,"b",0,0],"wear":1}}}']) { const k = T.kidTree(T.readTree(raw), "a"); assert.ok(Array.isArray(k.days)); assert.ok(k.orn.length <= 1); assert.ok(T.canGet(k, "2026-12-25")); }
  assert.equal(T.readTree('{"later":1,"kids":{}}').later, 1);
});
test("사흘 동안 하루 한 개, 같은 날 두 번 이겨도 하나. 기존 저장값은 별만 늘고 그대로", () => {
  const old = { kid: 2, best: { jaei: [3, 2] }, score: { jaei: [900, 700] }, stars: 5, coins: { jaei: 40 }, own: { jaei: ["gold"] }, equip: { jaei: { sleigh: "gold", trail: "heart" } }, endless: {}, chap: {}, how: 1 };
  const g = load({ sleigh_v2: JSON.stringify(old) }); let stars = 40, power = 0;
  for (const [i, d] of [25, 26, 28].entries()) { g.clock.day = [2026, 11, d, 9]; for (let r = 0; r < 2; r++) { const x = play(g, 2, 1); assert.ok(x.won); stars += x.d.earn; power += x.power; assert.equal(JSON.parse(g.store.sleigh_tree_v1).kids.jaei.orn.length, i + 1); } }
  assert.ok(power > 0, "3개째부터 되받아치기");
  const s = JSON.parse(g.store.sleigh_v2); assert.equal(s.coins.jaei, stars); for (const k of ["best", "score", "own", "equip", "stars", "how"]) assert.deepEqual(s[k], old[k]);
  assert.deepEqual(JSON.parse(g.store.sleigh_tree_v1).kids.jaei.days, ["2026-12-25", "2026-12-26", "2026-12-28"]);
});
test("아이가 고른 꾸미기가 있으면 얼음 꼬리·썰매를 저절로 끼우지 않는다(없으면 끼워 준다)", () => {
  for (const [equip, days, want] of [[{ trail: "heart" }, 0, undefined], [{ sleigh: "gold" }, 0, "ice"], [{ sleigh: "gold" }, 4, undefined], [{}, 4, "ice"]]) {
    const kind = days ? "sleigh" : "trail", ds = ["a", "b", "c", "d"].slice(0, days), g = load({ sleigh_v2: JSON.stringify({ kid: 2, how: 1, own: { jaei: ["gold", "heart"] }, equip: { jaei: equip } }), sleigh_tree_v1: JSON.stringify({ v: 1, kids: { jaei: { days: ds, orn: ds.map((_, i) => i), wear: {} } } }) });
    assert.ok(play(g, 2, 1).won); assert.equal(JSON.parse(g.store.sleigh_tree_v1).kids.jaei.wear[kind], want); assert.deepEqual(JSON.parse(g.store.sleigh_v2).equip.jaei, equip);
  }
});
test("트리 완성 뒤에는 하루 첫 격파에 선물 상자 하나(완성한 날·같은 날 둘째 판·진 판은 없음)", () => {
  const ds = ["a", "b", "c", "d", "e", "f"], g = load({ sleigh_tree_v1: JSON.stringify({ v: 1, kids: { jaei: { days: ds, orn: [0, 1, 2, 3, 4, 5], wear: {} } } }) }), k = () => JSON.parse(g.store.sleigh_tree_v1).kids.jaei;
  assert.ok(play(g, 2, 1).won); assert.equal(k().orn.length, 7); assert.equal(k().gifts, undefined); play(g, 2, 1); assert.equal(k().gifts, undefined);
  g.clock.day = [2026, 11, 26, 9]; assert.ok(!play(g, 2, 0).won); assert.equal(k().gifts, undefined); play(g, 2, 1); play(g, 2, 1); assert.equal(k().gifts, 1);
  g.clock.day = [2026, 11, 29, 9]; play(g, 2, 1); assert.equal(k().gifts, 2); assert.equal(k().orn.length, 7);
});
test("지면 장식이 없고 별은 정답 수만큼", () => { const g = load(), x = play(g, 2, 0); assert.ok(x.done && !x.won); assert.equal(x.d.earn, 0); assert.ok(!g.store.sleigh_tree_v1 || JSON.parse(g.store.sleigh_tree_v1).kids.jaei.orn.length === 0); assert.ok(x.fixes === 3, "틀린 문제마다 정답 방패를 다시 톡"); });
test("던지기 단추 연타만으로는 5살 칸도 200판에 10판 넘게 못 이긴다", () => { const g = load(); let w = 0; for (let i = 0; i < 200; i++) w += play(g, 0, 0, { how: "mash", max: 25 }).won; assert.ok(w <= 10, "이긴 판 " + w); });
test("겨냥한 방패에만 맞는다(20·60fps, 방패가 움직일 때 포함). 되받아치기를 가져도 필요한 정답 수는 같다", () => {
  for (const dt of [0.05, 1 / 60]) { const g = load({ sleigh_tree_v1: JSON.stringify({ v: 1, kids: { jaei: { days: ["a", "b", "c"], orn: [0, 1, 2], wear: {} } } }) }); let n = 0; for (let i = 0; i < 40; i++) { const x = play(g, 2, 0.75, { think: i % 5, dt }); n += x.shots; assert.equal(x.bad, 0); assert.ok(x.done); assert.equal(x.won, x.d.right === 5); } assert.ok(n > 180); }
});
test("초록 안내는 5살 칸만", () => { assert.match(read("../main.js"), /const good = K\.id === "taeo" &&/); });
test("새로 부르는 그림·음악 파일이 있다", () => { for (const f of ["boss_hit", "cloud", "cloud_hit", "fx_ring", "deer_b", "ic_scarf", "bg_castle", "king", "king_hit", "shield", "tree", "sleigh_ice", ...T.ORN.map((_, i) => "orn" + i), ...read("../main.js").match(/const EMO = \{(.*?)\};/)[1].match(/: "\w+"/g).map(x => x.slice(3, -1)), "ic_boss"]) assert.ok(fs.existsSync(new URL("../art/" + f + ".webp", import.meta.url)), f); assert.ok(fs.existsSync(new URL("../snd/duel.mp3", import.meta.url))); });
