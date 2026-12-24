// 박 터뜨리기 규칙(DOM 없음 → Node 테스트·모의 실험). 그림은 views/bak-stage.js, 진행·소리·문제는 bak.js.
// 장대 끝 박이 메트로놈처럼 좌우로 흔들리고, 콩주머니는 늘 같은 조준점으로 날아간다. 단상 위의 개가 길목에서 가로챈다.
//  톡 = 1칸, 꾹(0.4초) = 큰 콩주머니 2칸(모으는 동안 개가 눈치챈다). 황금(문제①)·무지개(문제②)는 개가 못 막고 저절로 맞는다.
// 좌표(world): 땅 y 0, 위가 음수. 아이는 왼쪽, 박·단상은 오른쪽.

export const KID_X = -440, HAND = { x: -392, y: -345 }, AIM = { x: 90, y: -650 };
export const POLE = { x: 90, y: -110, L: 540 };          // 장대 아래 끝(회전축)과 박까지 길이
export const GATE = 0.64, STAGE_Y = -120;                  // 콩주머니가 개 앞을 지나는 때(비행 비율), 단상 높이
export const GX = HAND.x + (AIM.x - HAND.x) * GATE;       // 길목 x
export const PATROL = 150, BIG_HOLD = 0.4, HOLD_MAX = 1.6, TIME = 60, READY_LEN = 1.6;
const lerp = (a, b, u) => a + (b - a) * u;

// 아이 난이도 칸(0 = 5살 … 3). cells = [금까지, 벌어질 때까지] 칸 수, period = 흔들림 한 번(초), amp = 단계별 흔들림 폭, r = 맞는 반지름,
// mercy = 이만큼 내리 먹히면 개가 배불러 잠깐 쉰다(계속 막혀 속상하지 않게),
// refill = 콩주머니 한 개가 다시 차는 시간. 어린 칸일수록 천천히 차서 마구 두드려도 놀이가 몇 초 만에 끝나지 않는다.
const LEVELS = [
  { cells: [6, 10], period: [4.4, 4.2, 4.0], amp: [150, 165, 180], r: 132, refill: 1.1, hint: true, walk: 100, wide: 64, chew: 1.1, alert: 1.9, rest: 1.5, mercy: 2 },
  { cells: [8, 12], period: [3.9, 3.6, 3.3], amp: [150, 180, 210], r: 122, refill: 0.85, hint: true, walk: 125, wide: 88, chew: 1.15, alert: 2.2, rest: 1.2, mercy: 2 },
  { cells: [9, 13], period: [3.0, 2.7, 2.4], amp: [140, 185, 225], r: 112, refill: 0.6, hint: false, walk: 165, wide: 84, chew: 1.35, alert: 2.4, rest: 1.0, mercy: 3 },
  { cells: [10, 14], period: [2.7, 2.4, 2.2], amp: [150, 200, 240], r: 105, refill: 0.6, hint: false, walk: 190, wide: 90, chew: 1.2, alert: 2.6, rest: 0.9, mercy: 3 },
];
export const levelOf = level => Math.max(0, Math.min(3, level | 0));
// lap 2(깃발 5장째부터) = 박이 조금 더 빠르고 크게 흔들리고 개도 부지런하다
export function params(level, lap = 1) {
  const P = LEVELS[levelOf(level)]; if (lap < 2) return P;
  return { ...P, period: P.period.map(x => x * 0.9), amp: P.amp.map(x => x * 1.08), walk: P.walk * 1.12 };
}
// 개마다 버릇: speed = 걷는 빠르기 배수, wide = 막는 폭 배수, patrol = 오가는 폭, stop = 끝에서 쉬는 시간, chew = 먹는 시간 배수
export const HABIT = {
  cheddar: { speed: 1, wide: 1, stop: 0.3, chew: 0.75 },
  olive: { speed: 1, wide: 1, stop: 0.3, chew: 1 },
  roni: { speed: 2.1, wide: 0.92, stop: 0.32, chew: 0.4 },
};
export const NAP = 2.6, MODE_LEN = 5.5, MODES = ["cheddar", "olive", "roni"];          // 도우(대장)는 셋의 버릇을 돌아가며 흉내 낸다

// 메달 기준(모의 실험 up1225/sports/sim2.mjs). 문제가 꺼져 있으면 터뜨릴 수 없으므로 낮춘다.
const MEDALS = [[6800, 4600, 1300], [7700, 5000, 1500], [8200, 5600, 2000], [8500, 5400, 2100]];
export function medalTable(level, quizOn = true) {
  const m = MEDALS[levelOf(level)], k = quizOn ? 1 : 0.6;
  return { gold: Math.round(m[0] * k), silver: Math.round(m[1] * k), bronze: Math.round(m[2] * k) };
}
export const quizReward = (step, firstTry) => step === 1 ? { cells: firstTry ? 3 : 2, bonus: firstTry ? 100 : 50 } : { bonus: firstTry ? 200 : 100 };

export function createRun({ level = 2, dog = "cheddar", lap = 1, quizOn = true, rnd = Math.random } = {}) {
  const P = params(level, lap), mode = dog === "dough" ? "cheddar" : dog, patrol = dog === "dough" ? 118 : PATROL;
  return {
    level, lap, P, rnd, quizOn, t: 0, clock: TIME, phase: "ready", phaseT: 0, stage: 0, cells: 0, total: P.cells[0] + P.cells[1],
    ph: rnd() < 0.5 ? 0 : Math.PI, amp: P.amp[0], kick: 0, kickV: 0,
    hand: 3, refill: 0, hold: -1, power: null,           // power = "gold" | "rainbow" : 다음 한 발
    bags: [], nextId: 1, score: 0, combo: 0, dodge: 0, eatRow: 0, idle: 0, events: [],
    dog: { id: dog, mode, modeT: 0, patrol, x: mode === "olive" ? GX : GX + patrol, dir: -1, state: mode === "olive" ? "rest" : "walk", t: 0, hop: 0, full: false },
    stats: { throws: 0, hits: 0, eaten: 0, missed: 0, close: 0, center: 0, big: 0, bestCombo: 0, bestDodge: 0, feints: 0, burst: false },
  };
}
const emit = (s, type, o) => s.events.push({ type, ...o });

/* ---------- 박 ---------- */
export function bakX(s, ahead = 0) { return POLE.x + s.amp * Math.sin(s.ph + phaseRate(s) * ahead); }
const phaseRate = s => (Math.PI * 2) / s.P.period[s.stage];
export const flight = kind => (kind === "big" ? 0.5 : kind === "rainbow" ? 0.95 : 0.42);
export function pathAt(u) { return { x: lerp(HAND.x, AIM.x, u), y: lerp(HAND.y, AIM.y, u) - 34 * 4 * u * (1 - u) }; }
// 지금 던지면 박에 맞을 자리인가 / 개에게 막힐 것 같은가(안내 고리·자동 선수용)
export const onTarget = (s, kind = "tap", lead = 0) => Math.abs(bakX(s, flight(kind) + lead) - AIM.x) <= s.P.r * 0.85;
export const dogSpeed = s => s.P.walk * HABIT[s.dog.mode].speed;
export const dogWide = s => s.P.wide * HABIT[s.dog.mode].wide * (s.dog.id === "dough" ? 1.08 : 1);
export function guarded(s) {
  const d = s.dog;
  if (d.mode === "olive") return d.state === "alert" || d.state === "crouch";
  if (d.full || (d.state !== "walk" && d.state !== "pause")) return false;
  const lead = flight("tap") * GATE; let x = d.x, go = d.state === "walk" ? lead : Math.max(0, lead - Math.max(0, HABIT[d.mode].stop - d.t));          // 콩주머니가 길목에 닿을 때 개가 있을 자리(끝에서는 쉰다)
  x += d.dir * dogSpeed(s) * go; x = Math.max(GX - d.patrol, Math.min(GX + d.patrol, x));
  return Math.abs(x - GX) < dogWide(s) + 8;
}
export const canThrow = s => (s.phase === "play" && (s.hand > 0 || !!s.power)) || s.phase === "rainbow";

/* ---------- 던지기 ---------- */
export function press(s) { if (!canThrow(s) || s.hold >= 0) return false; s.hold = 0; return true; }
export function cancelHold(s) { s.hold = -1; }
export function release(s) {
  if (s.hold < 0) return null;
  const big = s.hold >= BIG_HOLD && !s.power; s.hold = -1;
  return canThrow(s) ? throwBag(s, big) : null;
}
export function throwBag(s, big = false) {
  if (!canThrow(s)) return null;
  const kind = s.phase === "rainbow" ? "rainbow" : s.power || (big ? "big" : "tap");
  if (kind === "rainbow") { if (s.bags.some(b => b.kind === "rainbow")) return null; }
  else if (s.power) s.power = null; else s.hand--;
  const b = { id: s.nextId++, kind, u: 0, dur: flight(kind), passed: false, color: s.nextId % 2 };
  s.bags.push(b); s.stats.throws++; s.idle = 0; if (kind === "big") s.stats.big++;
  emit(s, "throw", { kind, id: b.id });
  return b;
}

/* ---------- 개 ---------- */
function setDog(s, state) { s.dog.state = state; s.dog.t = 0; }
function stepDog(s, dt) {
  const d = s.dog, P = s.P, H = HABIT[d.mode]; d.t += dt; d.hop = Math.max(0, d.hop - dt);
  if (d.id === "dough") {          // 대장: 흉내 바꾸기(먹는 중·콩주머니가 나는 중에는 안 바꾼다)
    d.modeT += dt;
    if (d.modeT >= MODE_LEN && d.state !== "chew" && s.hold < 0 && !s.bags.length) {
      d.mode = MODES[(MODES.indexOf(d.mode) + 1) % 3]; d.modeT = 0; d.full = false; setDog(s, d.mode === "olive" ? "rest" : "walk"); emit(s, "mode", { mode: d.mode }); return;
    }
  }
  if (d.state === "chew") { if (d.t >= P.chew * H.chew) { if (s.eatRow >= P.mercy) { s.eatRow = 0; setDog(s, "nap"); } else setDog(s, d.mode !== "olive" ? "walk" : P.hint ? "rest" : "crouch"); } return; }
  if (d.state === "nap") { if (d.t >= NAP) setDog(s, d.mode === "olive" ? "crouch" : "walk"); return; }
  if (d.mode === "olive") {           // 가만히 있다가 뛰어올라 냠: 노려보기 → (안 던지면) 한눈팔기 → 몸 낮추기(예고 0.35초) → 노려보기
    d.x += (GX - d.x) * Math.min(1, dt * 6);
    if (d.state === "rest" && (d.t >= P.rest || s.hold > 0.12)) setDog(s, "crouch");
    else if (d.state === "crouch" && d.t >= 0.35) setDog(s, "alert");
    else if (d.state === "alert" && d.t >= P.alert && s.hold < 0 && !s.bags.length) setDog(s, "rest");
    return;
  }
  // 체다·로니: 왔다 갔다. 큰 콩주머니를 모으면 길목으로 달려온다.
  if (d.state === "pause") { if (d.t >= H.stop || s.hold > 0.12) setDog(s, "walk"); return; }
  if (s.hold > 0.12 && !d.full) {
    const to = GX - d.x, v = Math.max(dogSpeed(s), P.walk * 1.7) * dt;
    if (Math.abs(to) > 8) d.dir = Math.sign(to);
    d.x += Math.sign(to) * Math.min(Math.abs(to), v);
    return;
  }
  d.x += d.dir * dogSpeed(s) * dt;
  if (Math.abs(d.x - GX) > dogWide(s)) d.full = false;          // 하나 먹으면 길목을 벗어날 때까지는 배가 불러 안 막는다(같은 자리에서 계속 막히지 않게)
  if (Math.abs(d.x - GX) >= d.patrol) { d.x = GX + Math.sign(d.x - GX) * d.patrol; d.dir = -Math.sign(d.x - GX); setDog(s, "pause"); d.t = d.mode === "roni" ? -0.6 * s.rnd() : 0; }          // 로니는 쉬는 시간이 들쭉날쭉
}
function catches(s) {
  const d = s.dog;
  return d.mode === "olive" ? d.state === "alert" : (d.state === "walk" || d.state === "pause") && !d.full && Math.abs(d.x - GX) < dogWide(s);
}
// 아슬아슬하게 비켜 갔나(걷는 개: 코앞, 올리브: 막 뛰어오르려는 참)
function nearly(s) {
  const d = s.dog;
  if (d.mode === "olive") return d.state === "crouch" && d.t > 0.15;
  return d.state !== "chew" && !d.full && Math.abs(d.x - GX) < dogWide(s) + 38;
}

/* ---------- 맞음 ---------- */
function land(s, b) {
  const sure = b.kind === "gold" || b.kind === "rainbow", off = Math.abs(bakX(s) - AIM.x);
  if (!sure && off > s.P.r) { s.combo = 0; s.dodge = 0; s.stats.missed++; emit(s, "miss", { near: off < s.P.r + 40 }); return; }
  s.combo++; s.stats.hits++; s.stats.bestCombo = Math.max(s.stats.bestCombo, s.combo);
  s.kickV += (b.kind === "tap" ? 5 : 9);
  if (b.kind === "rainbow") { burst(s); return; }
  const center = off < 34, cells = b.kind === "gold" ? s.goldCells || 3 : b.kind === "big" ? 2 : 1;
  // 개를 읽은 상: 안 먹히고 이어서 뚫을수록 +40씩(최대 +200), 올리브가 먹는 틈을 노리면 +80
  if (!sure) s.eatRow = 0;
  s.dodge = sure ? s.dodge : s.dodge + 1;
  const dodge = sure ? 0 : 40 * Math.min(5, s.dodge - 1) + (b.feint ? 80 : 0);
  const pts = (100 + 20 * Math.min(5, s.combo - 1)) * cells + (center ? 30 : 0) + (b.close ? 50 : 0) + dodge;
  s.stats.bestDodge = Math.max(s.stats.bestDodge, s.dodge); if (b.feint) s.stats.feints++;
  if (center) s.stats.center++;
  s.score += pts;
  s.cells = Math.min(s.total, s.cells + cells);
  emit(s, "hit", { kind: b.kind, dodge: sure ? 0 : s.dodge, feint: !!b.feint, cells, center, close: !!b.close, combo: s.combo, pts, left: goalCells(s) - s.cells });
  if (s.stage === 0 && s.cells >= s.P.cells[0]) { s.stage = 1; s.score += 200; enter(s, "crack"); emit(s, "crack"); }
  else if (s.stage === 1 && s.cells >= s.total) { s.stage = 2; s.score += 300; enter(s, "open"); emit(s, "open"); }
}
export const goalCells = s => (s.stage === 0 ? s.P.cells[0] : s.total);
function burst(s) {
  const time = Math.round(s.clock) * 50;
  s.score += 800 + time; s.stats.burst = true; s.stats.timeLeft = s.clock;
  enter(s, "burst"); emit(s, "burst", { pts: 800 + time, time });
}
function enter(s, phase) { s.phase = phase; s.phaseT = 0; s.hold = -1; if (phase !== "play") s.bags = s.bags.filter(b => b.kind === "rainbow" && b.u < 1); }

// 문제를 푼 뒤(또는 문제가 꺼져 있을 때 r = null) 다시 시작
export function resume(s, r) {
  if (s.phase === "crack") { if (r) { const q = quizReward(1, r.firstTry); s.power = "gold"; s.goldCells = q.cells; s.score += q.bonus; } enter(s, "play"); }
  else if (s.phase === "open") { if (r) { s.score += quizReward(2, r.firstTry).bonus; enter(s, "rainbow"); } else { enter(s, "timeup"); emit(s, "timeup", { open: true }); } }          // 문제가 꺼져 있으면 터뜨릴 수 없다
  s.hand = 3; s.refill = 0;
}

/* ---------- 한 걸음 ---------- */
export function step(s, dt) {
  s.t += dt; s.phaseT += dt;
  // 박 흔들림(멈춘 동안에도 살랑) + 맞은 충격
  const want = s.P.amp[s.stage]; s.amp += (want - s.amp) * Math.min(1, dt * 2);
  if (s.phase !== "burst") s.ph += phaseRate(s) * dt * (s.phase === "crack" || s.phase === "open" ? 0.25 : 1);
  s.kickV += (-s.kick * 160 - s.kickV * 9) * dt; s.kick += s.kickV * dt;
  if (s.phase === "ready") { if (s.phaseT >= READY_LEN) { enter(s, "play"); emit(s, "go"); } return; }
  if (s.phase !== "play" && s.phase !== "rainbow") return;
  if (s.hold >= 0) { const h = s.hold; s.hold += dt; if (h < BIG_HOLD && s.hold >= BIG_HOLD && !s.power && s.phase === "play") emit(s, "charged"); if (s.hold >= HOLD_MAX) release(s); }
  if (s.hand < 3) { s.refill += dt; if (s.refill >= s.P.refill) { s.refill = 0; s.hand++; } } else s.refill = 0;
  s.idle += dt;
  stepDog(s, dt);
  for (const b of [...s.bags]) {
    b.u += dt / b.dur;
    if (!b.passed && b.u >= GATE) {
      b.passed = true;
      if (b.kind !== "gold" && b.kind !== "rainbow") {
        if (catches(s)) {
          s.bags = s.bags.filter(x => x !== b); s.stats.eaten++;          // 먹혀도 연속 명중은 그대로(미끼 작전을 벌주지 않는다)
          if (s.dog.mode !== "olive") s.dodge = 0;          // 올리브 앞 미끼는 벌이 없다
          s.eatRow++; s.dog.fed = false; setDog(s, "chew"); s.dog.hop = 0.45; s.dog.full = s.dog.mode === "cheddar"; emit(s, "eat", { big: b.kind === "big" }); continue;
        }
        if (s.dog.mode === "olive" && s.dog.state === "chew" && !s.dog.fed) { b.feint = true; s.dog.fed = true; }          // 먹는 틈 한 번에 한 발만 상
        if (nearly(s)) { b.close = true; s.stats.close++; emit(s, "close"); }
      }
    }
    if (b.u >= 1) { s.bags = s.bags.filter(x => x !== b); land(s, b); if (s.phase !== "play" && s.phase !== "rainbow") return; }
  }
  if (s.phase === "play") {
    s.clock = Math.max(0, s.clock - dt);
    if (s.clock <= 0 && !s.bags.length) { enter(s, "timeup"); emit(s, "timeup"); }
  }
}

/* ---------- 자동 선수(검증·모의 실험): think() 가 true 면 지금 톡, "press" 면 꾹 시작 ---------- */
//  naive = 박이 조준점에 올 때마다 톡(개를 안 본다) · smart = 개를 보고 던진다(올리브는 미끼 한 발 + 바로 또 한 발)
//  delay = 반응이 늦은 만큼(5살 0.5초), err = 흔들리는 손(초)
export function createPlayer({ mode = "smart", delay = 0, err = 0.06, rnd = Math.random, useBig = false } = {}) {
  let queue = [], armed = true, cool = 0, bait = false;
  return {
    baits: 0,
    think(s, dt) {
      cool -= dt;
      for (const q of queue) q.t -= dt;
      const due = queue.find(q => q.t <= 0);
      if (due) { queue = queue.filter(q => q !== due); return due.what; }
      if (!canThrow(s) || queue.length) return null;
      if (s.phase === "rainbow" || s.power) { if (cool <= 0) { cool = 1; queue.push({ t: 0.4 + delay, what: "tap" }); } return null; }
      const j = () => (rnd() * 2 - 1) * err;
      const good = onTarget(s, "tap", mode === "late" ? 0 : 0);
      if (mode !== "smart") {          // 조준점에 들어오는 순간 한 번
        const near = Math.abs(bakX(s, flight("tap")) - AIM.x) < 40;
        if (near && armed) { armed = false; queue.push({ t: Math.max(0, delay + j()), what: "tap" }); }
        if (!near) armed = true;
        return null;
      }
      if (cool > 0) return null;
      if (s.dog.mode === "olive" && guarded(s)) {          // 미끼: 박이 곧 조준점에 올 때 한 발, 0.3초 뒤 또 한 발
        if (s.dog.state === "alert" && s.hand >= 2 && onTarget(s, "tap", 0.34) && onTarget(s, "tap", 0.2)) { this.baits++; cool = 0.5; queue.push({ t: 0, what: "tap", bait: true }, { t: 0.3 + Math.max(-0.05, j()), what: "tap" }); }
        return null;
      }
      if (useBig && s.hand > 0 && (s.dog.state === "chew" ? s.dog.t < 0.5 : s.dog.mode === "cheddar" && !guarded(s) && Math.abs(s.dog.x - GX) > s.dog.patrol * 0.8) && onTarget(s, "big", BIG_HOLD + 0.05)) {
        cool = 0.9; queue.push({ t: 0, what: "press" }, { t: BIG_HOLD + 0.05, what: "release" });
      } else if (good && !guarded(s)) { cool = 0.45; queue.push({ t: Math.max(0, delay + j()), what: "tap" }); }
      return null;
    },
  };
}
// 그림용: 지금 날아가는 콩주머니를 개가 물 참이면 뛰어오르는 정도 0~1(길목에 닿을 때 1)
export function leap(s) {
  let k = 0;
  if (catches(s)) for (const b of s.bags) if (!b.passed && b.kind !== "gold" && b.kind !== "rainbow") k = Math.max(k, Math.min(1, Math.max(0, (b.u - 0.2) / (GATE - 0.2))));
  return k;
}
