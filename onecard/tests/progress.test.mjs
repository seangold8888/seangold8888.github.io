// 별·테마·오늘의 도전 + 옛 기록(onecard:v1) 읽기. 실행: node --test onecard/tests/progress.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as P from "../src/progress.js";

const mem = {};
globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
const Save = await import("../src/save.js");

test("옛 기록(11-14판)을 그대로 읽고 새 칸은 기본값", () => {
  mem["onecard:v1"] = JSON.stringify({ v: 1, sound: false, opp: 2, last: "taeo", wins: { jaei: 4, taeo: 2 }, games: { jaei: 9, taeo: 3 } });
  const s = Save.load();
  assert.equal(s.sound, false);
  assert.equal(s.opp, 2);
  assert.equal(s.last, "taeo");
  assert.deepEqual(s.wins, { jaei: 4, taeo: 2 });
  assert.deepEqual(s.games, { jaei: 9, taeo: 3 });
  assert.deepEqual(s.stars, { jaei: 0, taeo: 0 });
  assert.deepEqual(s.theme, { jaei: "night", taeo: "night" });
  assert.equal(s.v, 1);
});

test("새 칸 저장·읽기, 이상한 값은 버린다", () => {
  const s = Save.load();
  s.stars.jaei = 77; s.theme.jaei = "forest";
  s.daily = { day: "2026-12-01", jaei: { n: 2, done: true }, taeo: { n: 1, done: false } };
  Save.save(s);
  const t = Save.load();
  assert.equal(t.stars.jaei, 77);
  assert.equal(t.theme.jaei, "forest");
  assert.deepEqual(t.daily.jaei, { n: 2, done: true });
  mem["onecard:v1"] = JSON.stringify({ v: 1, stars: { jaei: -5, taeo: "x" }, theme: { jaei: "<script>" }, daily: { day: 3 } });
  const u = Save.load();
  assert.deepEqual(u.stars, { jaei: 0, taeo: 0 });
  assert.equal(u.theme.jaei, "night");
  assert.equal(u.daily.day, "");
});

test("테마 선물: 별 문턱과 다음 선물", () => {
  assert.equal(P.THEMES[0].need, 0);
  assert.ok(P.THEMES.every((t, i) => i === 0 || t.need > P.THEMES[i - 1].need));
  const nx = P.nextGift(10);
  assert.equal(nx.theme.id, "sea");
  assert.equal(nx.left, 30);
  assert.ok(nx.frac > 0 && nx.frac < 1);
  assert.equal(P.nextGift(9999), null);
  assert.deepEqual(P.newlyUnlocked(20, 130).map(t => t.id), ["sea", "forest"]);
  assert.ok(P.unlocked(40, "sea") && !P.unlocked(39, "sea"));
  assert.ok(P.unlocked(0, "없는테마"));
});

test("오늘의 도전: 날짜마다 하나, 날 바뀌면 새로, 목표 채우면 한 번만 성공", () => {
  const day = "2026-12-01";
  assert.equal(P.challengeFor(day).id, P.challengeFor(day).id);
  const ids = new Set();
  for (let d = 1; d <= 28; d++) ids.add(P.challengeFor(`2026-02-${String(d).padStart(2, "0")}`).id);
  assert.ok(ids.size >= 4, "여러 도전이 돌아가며 나온다");
  const S = Save.load();
  const ch = P.rollDaily(S, P.today());
  assert.equal(P.bumpDaily(S, "jaei", ch.id === "win" ? "seven" : "win"), null, "오늘 도전이 아닌 일은 세지 않는다");
  let r;
  for (let i = 0; i < ch.goal.taeo; i++) r = P.bumpDaily(S, "taeo", ch.id);
  assert.ok(r.done);
  assert.equal(P.bumpDaily(S, "taeo", ch.id), null, "끝낸 도전은 다시 안 센다");
  S.daily.day = "1999-01-01";
  P.rollDaily(S, P.today());
  assert.deepEqual(S.daily.taeo, { n: 0, done: false });
});
