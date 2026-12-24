// 박 터뜨리기 검사(규칙·개 버릇·문제 관문·난이도·메달): node --test sports/tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../src/events/bak-rules.js";
import { checkEvent } from "../src/events/index.js";
import bak from "../src/events/bak.js";
import { BAK_KEY, FLAGS, dayOf, readBak, kidBak, planFor, award } from "../src/bak-save.js";

function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function game(rnd, level, dog, o = {}) {
  const s = R.createRun({ level, dog, rnd, lap: o.lap || 1 }), p = R.createPlayer({ rnd, ...o }); let wait = 0, long = 0, openAt = null;
  for (let i = 0; i < 9000 && s.phase !== "burst" && s.phase !== "timeup"; i++) {
    if (o.mash) { if (i % 10 === 0 && R.press(s)) R.release(s); }          // 0.17초마다 마구 톡
    else if (p.think(s, 1 / 60) === "tap") R.throwBag(s);
    if (s.phase === "play") {
      const ok = s.power || (R.onTarget(s) && !R.guarded(s)) || (s.dog.mode === "olive" && s.dog.state === "alert" && s.hand >= 2 && R.onTarget(s, "tap", 0.3));
      if (ok) { if (wait > 3) long++; wait = 0; } else wait += 1 / 60;
    }
    R.step(s, 1 / 60); s.events.length = 0;
    if (s.phase === "open") openAt = R.TIME - s.clock;
    if (s.phase === "crack" || s.phase === "open") R.resume(s, o.noquiz ? null : { firstTry: rnd() < 0.8 });
  }
  return { ...s.stats, score: s.score, used: R.TIME - s.clock, long, openAt, baits: p.baits, phase: s.phase };
}
const many = (level, dog, o, n = 30, seed = 5) => { const r = rng(seed); return Array.from({ length: n }, () => game(r, level, dog, o)); };
const sum = (l, k) => l.reduce((a, x) => a + x[k], 0);

test("종목 약속", () => { assert.deepEqual(checkEvent(bak, "bak"), []); });

const DOGS4 = ["cheddar", "olive", "roni", "dough"];
test("기다림·명중: 네 수비수 모두 3초 넘게 막히는 일이 판당 2번 이하, 8살 판당 12번 이상 명중", () => {
  for (const dog of DOGS4) for (const g of many(2, dog, { mode: "smart", err: 0.08, delay: 0.05 })) { assert.ok(g.long <= 2, dog + g.long); assert.ok(g.hits >= 12); assert.ok(g.openAt != null); }
});

test("5살: 네 수비수 모두 톡만으로 끝까지, 마구 두드려도 15초는 넘게 논다(5살·7살 칸)", () => {
  for (const lap of [1, 2]) for (const dog of DOGS4) {
    assert.ok(many(0, dog, { mode: "naive", delay: 0.5, err: 0.15, lap }, 20).filter(g => g.phase === "burst").length >= 17, `느린 5살 ${dog} ${lap}`);
    for (const level of [0, 1]) for (const g of many(level, dog, { mash: true, lap }, 20)) { assert.ok(g.used >= 15, `${level} ${dog} ${g.used}`); assert.ok(g.score < R.medalTable(level).gold, `마구 톡 금메달 ${level} ${dog} ${g.score}`); }
  }
});

test("메달·점수: 개를 읽으면 어느 칸·어느 개든 금메달이고, 박만 보고 던지는 것보다 점수가 높다", () => {
  for (const level of [0, 1, 2, 3]) for (const dog of DOGS4) {
    const a = many(level, dog, { mode: "smart", err: 0.08, delay: 0.05 }, 12), b = many(level, dog, { mode: "naive", err: 0.1, delay: 0.1 }, 12);
    assert.ok(a.filter(g => g.score >= R.medalTable(level).gold).length >= 11, `금 ${level} ${dog}`);
    assert.ok(sum(a, "score") > sum(b, "score"), `${level} ${dog}`);
  }
});

test("도우는 셋의 버릇을 돌아가며 흉내 내고, 내리 먹히면 개가 배불러 쉰다", () => {
  const s = R.createRun({ dog: "dough", rnd: rng(3) }), seen = new Set(); for (let i = 0; i < 60 * 20; i++) { R.step(s, 1 / 60); seen.add(s.dog.mode); s.clock = 60; } assert.equal(seen.size, 3);
  const q = R.createRun({ dog: "cheddar", level: 0, rnd: rng(4) }); while (q.phase !== "play") R.step(q, 1 / 60);
  let nap = false; for (let i = 0; i < 60 * 30 && !nap; i++) { if (!q.bags.length && q.hand && q.dog.state !== "chew") { q.dog.x = R.GX; q.dog.full = false; q.dog.state = "walk"; R.throwBag(q); } if (q.bags.length) q.dog.x = R.GX; R.step(q, 1 / 60); nap = q.dog.state === "nap"; }
  assert.ok(nap); q.hand = 3; q.stats.eaten = 0; R.throwBag(q); for (let i = 0; i < 40; i++) R.step(q, 1 / 60); assert.equal(q.stats.eaten, 0);
});

/* ---------- 깃발(며칠 목표) ---------- */
const store = init => { const m = new Map(init ? [[BAK_KEY, init]] : []); return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
test("깃발: 하루 1장, 날마다 다음 수비수, 8장 뒤는 황금 별, 아이별로 따로", () => {
  const st = store(), days = Array.from({ length: 11 }, (_, i) => dayOf(new Date(2026, 11, 28 + i))); let seen = [];
  days.forEach((day, i) => {
    const p = planFor(kidBak("jaei", st), day); seen.push(p.dog + p.lap); assert.equal(p.done, false); assert.equal(p.gold, i >= 8);
    const got = award("jaei", p, st); if (i < 8) assert.equal(got.flag, FLAGS[i]); else assert.equal(got.star, i - 7);
    assert.equal(award("jaei", p, st), null, "같은 날 두 번째는 없음");
    const again = planFor(kidBak("jaei", st), day); assert.equal(again.done, true); assert.equal(again.dog, p.dog, "받은 뒤에도 오늘 수비수는 그대로"); assert.equal(again.lap, p.lap);
    assert.equal(again.next.dog, planFor(kidBak("jaei", st), dayOf(new Date(2026, 11, 29 + i))).dog, "내일 예고가 맞다");
    assert.equal(award("jaei", again, st), null);
  });
  assert.deepEqual(seen.slice(0, 8), ["cheddar1", "olive1", "roni1", "dough1", "cheddar2", "olive2", "roni2", "dough2"]);
  assert.equal(kidBak("taeo", st).flags.length, 0); assert.equal(kidBak("jaei", st).stars, 3);
  assert.deepEqual([...st.m.keys()], [BAK_KEY], "새 키 하나만 쓴다");
});
test("황금 박: 3년 치 어느 날이든 오늘·내일 수비수가 있고, 개 넷이 고루 나온다", () => {
  const n = {}, full = { flags: [...FLAGS], day: "", stars: 1 };
  for (let i = 0; i < 1096; i++) {
    const day = dayOf(new Date(2026, 11, 24 + i)), p = planFor(full, day), q = planFor({ ...full, day }, day);          // 아직 안 받은 날 · 이미 받은 날
    for (const d of [p.dog, p.next.dog, q.dog, q.next.dog]) assert.ok(DOGS4.includes(d), `${day} ${d}`);
    n[p.dog] = (n[p.dog] || 0) + 1;
  }
  for (const d of DOGS4) assert.ok(n[d] >= 150, `${d} ${n[d]}`);
});
test("깃발: 연습은 못 받고, 자정을 넘겨 터지면 시작한 날의 것으로, 깨진 값·막힌 저장도 놀이는 이어진다", () => {
  const st = store(); assert.equal(award("jaei", { ...planFor(kidBak("jaei", st), "2026-12-25"), practice: true }, st), null);
  const p = planFor(kidBak("jaei", st), "2026-12-25"); award("jaei", p, st); assert.equal(planFor(kidBak("jaei", st), "2026-12-26").done, false);
  for (const bad of ["{", "null", "[]", '{"kids":5}', '{"v":1,"kids":{"jaei":null,"taeo":{"flags":["x","cheddar1","cheddar1"],"day":5,"stars":-2}}}']) { const b = store(bad); assert.equal(readBak(b).v, 1); assert.equal(kidBak("jaei", b).flags.length, 0); assert.ok(planFor(kidBak("taeo", b), "2026-12-25").dog); }
  assert.deepEqual(kidBak("taeo", store('{"v":1,"kids":{"taeo":{"flags":["x","cheddar1","cheddar1"],"day":5,"stars":-2}}}')), { flags: ["cheddar1"], day: "", stars: 0 });
  const broken = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); } };
  assert.equal(award("jaei", planFor(kidBak("jaei", broken), "2026-12-25"), broken).flag, "cheddar1"); assert.equal(kidBak("jaei", broken).flags.length, 1, "이번에 받은 것은 화면에 남는다");
  award("jaei", planFor(kidBak("jaei", broken), "2026-12-26"), store());
});
test("그림·음악 파일이 다 있다", async () => {
  const { existsSync } = await import("node:fs"); const f = n => existsSync(new URL("../" + n, import.meta.url));
  for (const n of [...FLAGS.map(x => "flag-" + x), "cheddar", "olive", "roni", "dough", "icon", "star", "bakgold", "bak0", "bak1", "bak2", "bak3", "bag-red", "bag-blue", "bag-gold", "bag-rainbow", "pole", "stand"]) assert.ok(f(`art/bak/${n}.webp`), n);
  assert.ok(f("audio/bak-march.mp3"));
});

test("5살: 톡만, 반응이 0.5초 늦어도 60초 안에 벌어짐까지(80% 이상)", () => {
  for (const dog of ["cheddar", "olive"]) assert.ok(many(0, dog, { mode: "naive", delay: 0.5, err: 0.15 }).filter(g => g.openAt != null).length >= 24, dog);
});

test("올리브: 박만 보고 톡하면 40% 이상 먹히고, 두 발 연달아면 미끼 말고는 15% 이하", () => {
  const n = many(2, "olive", { mode: "naive" }), s = many(2, "olive", { mode: "smart", err: 0.08, delay: 0.05 });
  assert.ok(sum(n, "eaten") / sum(n, "throws") >= 0.4);
  assert.ok((sum(s, "eaten") - sum(s, "baits")) / (sum(s, "throws") - sum(s, "baits")) <= 0.15);
});

test("공부 관문: 문제를 안 풀면 황금·무지개가 없고 박이 터지지 않는다", () => {
  for (const g of many(2, "cheddar", { mode: "smart", noquiz: true }, 10)) { assert.equal(g.burst, false); assert.equal(g.phase, "timeup"); }
  const s = R.createRun({ rnd: rng(1) }); s.phase = "open"; s.stage = 2; R.resume(s, null); assert.equal(R.throwBag(s), null);
});

test("꾹 = 큰 콩주머니, 짧게 누르면 1칸짜리, 취소하면 안 던진다", () => {
  const s = R.createRun({ rnd: rng(2) }); while (s.phase !== "play") R.step(s, 1 / 60);
  R.press(s); assert.equal(R.release(s).kind, "tap");
  R.press(s); for (let i = 0; i < 27; i++) R.step(s, 1 / 60); assert.equal(R.release(s).kind, "big");
  const n = s.stats.throws; R.press(s); R.cancelHold(s); assert.equal(R.release(s), null); assert.equal(s.stats.throws, n);
});

test("메달: 서툰 8살도 동메달은 넘는다", () => {
  for (const g of many(2, "olive", { mode: "naive", err: 0.25, delay: 0.15 })) assert.ok(g.score >= R.medalTable(2).bronze);
});
