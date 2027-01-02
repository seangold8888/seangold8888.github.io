import * as L from "./logic.js?v=myee4jlj";
const TAU = Math.PI * 2;
const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const cap = (arr, n) => { if (arr.length > n) arr.splice(0, arr.length - n); };
const emit = (w, type, data) => { if (w.events.length < 160) w.events.push(Object.assign({ type }, data)); };
const hitFx = (w, kind, x, y, lv, br, R = 0) => { if (w.events.length < 120) w.events.push({ type: "hit", kind, x, y, lv, br, R }); };
export function createWorld({ kid = 1, map = "stone", rng = Math.random, badges = [], shield = 0 } = {}) {
  const tune = L.tuning(kid), m = L.mapOf(map), { paths: full, cuts, fly } = L.mapPaths(m), paths = full.map((p, i) => cuts[i] || p);
  const cakeMax = tune.cake + (badges.includes("cake1") ? 1 : 0);
  const w = {
    kid, tune, map: m, paths, fly, rng, badges: badges.slice(), t: 0, nextId: 1,
    pads: m.pads.map(([x, y], i) => ({ i, x, y, tower: null })), towers: [],
    monsters: [], shots: [],
    fx: { homes: [], pops: [], bolts: [], beams: [], rings: [], gusts: [], nums: [], steals: [], sparks: [], storm: null, grow: [] },
    gems: L.START_GEMS + (badges.includes("gems20") ? 20 : 0) + (badges.includes("gems40") ? 40 : 0),
    freeTower: badges.includes("freeTower"),
    cake: cakeMax, cakeMax,
    wave: 1, phase: "prep", prepT: L.PREP_TIME, waveT: 0, queue: [], spawnedAll: false, midOwl: false, owl: null, owlsShown: 0,
    haste: 0,
    sparkCd: 0,
    sent: 0, dex: {}, solved: 0, firstTries: 0, streak: 0, blasts: 0, blastSent: 0, cards: 0, stolen: 0, rescueUsed: false, quizTowers: 0,
    towersUsed: new Set(), branchesUsed: new Set(),
    pending: null, over: null, events: [],
    hold: false, closed: -1, broken: -1,
    shield: Math.max(0, shield | 0), shieldUsed: 0,
  };
  w.next = planWave(w);
  spawnOwl(w);
  return w;
}
export function canBuild(w, padIdx, kind) {
  const p = w.pads[padIdx], T = L.TOWERS[kind];
  return !!(p && T && !p.tower && !w.over && (w.freeTower || w.gems >= buildCost(w, kind)));
}
export const buildCost = (w, kind) => (w.freeTower ? 0 : w.towers.length < L.STARTER.n ? Math.round(L.TOWERS[kind].cost * L.STARTER.k / 5) * 5 : L.TOWERS[kind].cost);
export const starterPrice = w => !w.freeTower && w.towers.length < L.STARTER.n;
export function linkPartners(w, pad, kind) {
  const p = w.pads[pad];
  return w.teamPlay && p ? w.towers.filter(t => t.kind !== kind && t.pad !== pad && d2(t.x,t.y,p.x,p.y) <= 205 ** 2) : [];
}
export function placeTower(w, padIdx, kind, lv = 1) {
  const p = w.pads[padIdx];
  const t = { id: w.nextId++, pad: padIdx, kind, lv, branch: null, x: p.x, y: p.y, cd: 0.3, fcd: 1.5, flash: 0, aim: Math.PI, grow: 0 };
  if (w.teamPlay) {
    const near = linkPartners(w, padIdx, kind);
    t.partners = near.map(a => a.pad);
    for (const a of near) a.partners.push(padIdx);
  }
  p.tower = t; w.towers.push(t); w.towersUsed.add(kind);
  return t;
}
export function build(w, padIdx, kind) {
  if (!canBuild(w, padIdx, kind)) return null;
  const c = buildCost(w, kind);
  if (w.freeTower) w.freeTower = false; else w.gems -= c;
  const t = placeTower(w, padIdx, kind);
  t.grow = 0.6;
  emit(w, "build", { kind, pad: padIdx });
  return t;
}
export const buildNeedsQuiz = w => !w.freeTower;
export function buildByQuiz(w, padIdx, kind, firstTry) {
  const p = w.pads[padIdx], T = L.TOWERS[kind];
  if (!p || !T || p.tower || w.over) return null;
  const c = buildCost(w, kind);
  if (w.freeTower) w.freeTower = false; else w.gems -= Math.min(w.gems, c);
  const lv = firstTry ? 2 : 1, t = placeTower(w, padIdx, kind, lv);
  t.grow = 0.6; w.quizTowers++;
  emit(w, "build", { kind, pad: padIdx, lv, quiz: true, firstTry: !!firstTry });
  return t;
}
export function upgradeCost(w, padIdx) { const t = w.pads[padIdx] && w.pads[padIdx].tower; return t && t.lv < L.GEM_MAX_LV ? Math.round(L.TOWERS[t.kind].up * L.UP_STEP[t.lv - 1] / 5) * 5 : null; }
export function upgradeWithGems(w, padIdx, branch = null) {
  const t = w.pads[padIdx] && w.pads[padIdx].tower, c = upgradeCost(w, padIdx);
  if (!t || c == null || w.gems < c) return false;
  w.gems -= c; setLevel(w, t, t.lv + 1, branch);
  emit(w, "upgrade", { kind: t.kind, lv: t.lv, pad: t.pad });
  return true;
}
function setLevel(w, t, lv, branch) {
  t.lv = L.clampLv(lv);
  if (t.lv >= 3 && !t.branch) t.branch = branch === "b" ? "b" : "a";
  if (t.branch) w.branchesUsed.add(t.kind + ":" + t.branch);
  t.flash = 1.2; t.grow = 1;
  w.fx.grow.push({ x: t.x, y: t.y, t: 0, lv: t.lv });
  cap(w.fx.grow, 8);
}
export function towerOf(w, padIdx) { return w.pads[padIdx] ? w.pads[padIdx].tower : null; }
export function bestPad(w, kind) {
  const s = L.towerStats(kind, 1); let best = -1, bv = -1;
  for (const p of w.pads) {
    if (p.tower) continue;
    const c = L.padCoverage(w.map, p.i, s.range), v = c.ground + (s.air ? c.air * 0.5 : 0);
    if (v > bv) { bv = v; best = p.i; }
  }
  return best;
}
export function recommendKind(w, padIdx) {
  const owned = new Set(w.towers.map(t => t.kind));
  const airSoon = w.wave >= 2, needAir = airSoon && !w.towers.some(t => L.TOWERS[t.kind].air);
  let best = null, bv = -1;
  for (const kind of L.TOWER_IDS) {
    if (!canBuild(w, padIdx, kind)) continue;
    if (!w.towers.length && !w.freeTower && buildCost(w, kind) > Math.min(100, w.gems - 70)) continue;
    const s = L.towerStats(kind, 1), c = L.padCoverage(w.map, padIdx, s.range);
    let v = L.towerDps(kind, 1) * (c.ground + (s.air ? c.air * 0.6 : 0)) / Math.max(30, buildCost(w, kind));
    if (!owned.has(kind)) v *= 1.35;
    if (needAir && s.air) v *= 1.6;
    v *= elemFitW(w, kind);
    if (v > bv) { bv = v; best = kind; }
  }
  return best;
}
export function cardState(w) {
  return { towers: w.towers.map(t => ({ pad: t.pad, kind: t.kind, lv: t.lv, branch: t.branch })), freePads: w.pads.filter(p => !p.tower).length, cake: w.cake, cakeMax: w.cakeMax };
}
export function drawCardsFor(w, { firstTry = true, noQuiz = false, rng = w.rng } = {}) {
  const easyHero = w.tune.cards === 2, count = firstTry && !noQuiz ? w.tune.cards : 2;
  const rare = firstTry && !noQuiz && w.streak > 0 && w.streak % 3 === 0;
  return { cards: L.drawCards(cardState(w), { count, low: !firstTry || noQuiz, rare, recommend: easyHero, rng }), rare };
}
export function applyCard(w, c, branch = null) {
  w.cards++;
  let pad = -1;
  if (c.type === "up" || c.type === "legend") {
    const t = towerOf(w, c.pad) && towerOf(w, c.pad).kind === c.kind ? towerOf(w, c.pad) : w.towers.find(x => x.kind === c.kind && x.lv < L.MAX_LV);
    if (t) { setLevel(w, t, Math.min(L.MAX_LV, t.lv + (c.type === "legend" ? 2 : 1)), branch); pad = t.pad; }
  } else if (c.type === "new") {
    const i = bestPad(w, c.kind);
    if (i >= 0) { const t = placeTower(w, i, c.kind); t.flash = 1.2; t.grow = 1; w.fx.grow.push({ x: t.x, y: t.y, t: 0, lv: 1 }); pad = i; }
  } else if (c.type === "spell") {
    w.haste = w.phase === "wave" ? w.wave + 1 : w.wave;
  } else if (c.type === "cake") {
    w.cake += L.CAKE_CARD; num(w, w.map.castle.x, w.map.castle.y - 40, "+" + L.CAKE_CARD, "cake");
  }
  emit(w, "card", { card: c, pad });
  return { text: L.gainText(c, branch), pad };
}
export const hasteOn = w => w.haste > 0 && w.haste >= w.wave;
export function spawnMonster(w, kind, pathIdx = null, buddy = false, hpK = 1, lane = null, el = undefined) {
  const M = L.MONSTERS[kind]; if (!M) return null;
  let n = 0; for (const e of w.monsters) if (e.kind !== "boss") n++;
  if (n >= L.MAX_MONSTERS && kind !== "boss") return null;
  const path = M.fly ? w.fly : wayOf(w, kind, w.paths[pathIdx] ? pathIdx : Math.floor(w.rng() * w.paths.length));
  const hp = Math.max(1, Math.round(L.monsterHp(kind, w.wave, w.tune, w.map.hp * (w.map.bal || 1)) * hpK));
  const e = { id: w.nextId++, kind, buddy, path, s: 0, x: 0, y: 0, face: 1, hp, max: hp, sp: L.monsterSpeed(kind, w.wave, w.tune), r: M.r,
    slowT: 0, slowK: 1, freezeT: 0, fl: -1, lane: M.fly || kind === "boss" ? 0 : lane != null ? lane : ((w.nextId * 0.618) % 1 - 0.5) * 2, t: w.rng() * 6, hideT: kind === "ghost" ? 2 + w.rng() * 2 : 0, hidden: false, revealT: 0,
    el: el !== undefined ? el : kind === "boss" ? null : L.MON_ELEM[kind] || L.ELEM_IDS[Math.floor(w.rng() * L.ELEM_IDS.length)], strongT: 0, weakT: 0 };
  if (w.teamPlay && (kind === "slime" || kind === "imp")) e.lane *= 1.65;
  posOf(e);
  w.monsters.push(e);
  w.dexSeen = w.dexSeen || {}; if (!w.dexSeen[kind]) { w.dexSeen[kind] = true; emit(w, "meet", { kind }); }
  return e;
}
const PT = {};
const LANE = 7;
function posOf(e) { L.pathPoint(e.path, e.s, PT); const o = (e.lane || 0) * LANE; e.x = PT.x - PT.dy * o; e.y = PT.y + PT.dx * o; if (Math.abs(PT.dx) > 0.2) e.face = PT.dx < 0 ? -1 : 1; }
export const progress = e => e.s / e.path.len;
const targetable = (e, air) => e.hp > 0 && !e.gone && (air || !L.MONSTERS[e.kind].fly) && !(e.hidden && e.revealT <= 0);
export function damage(w, e, amount, src = null) {
  if (e.hp <= 0 || e.gone) return;
  if (src) {
    const k = L.elemMul(src, e.el); amount *= k;
    if (k > 1 && (e.strongT || 0) <= 0) { e.strongT = 0.9; if (w.fx.nums.length < 30) num(w, e.x, e.y - 34, __k("Strong!"), "strong", true); }
    else if (k < 1 && (e.weakT || 0) <= 0) { e.weakT = 1.4; if (w.fx.nums.length < 30) num(w, e.x, e.y - 34, __k("Weak"), "weak", true); }
  }
  e.hp -= amount; if (e.fl <= -0.12) e.fl = 0.08;
  if (e.hp > 0) return;
  sendHome(w, e);
}
function sendHome(w, e, via = null) {
  if (e.gone) return;
  e.gone = true; e.hp = 0; w.sent++; w.dex[e.kind] = (w.dex[e.kind] || 0) + 1;
  const g = e.buddy ? 0 : L.MONSTERS[e.kind].gem; w.gems += g;
  if (w.fx.homes.length >= 60) w.fx.homes.shift();
  w.fx.homes.push({ kind: e.kind, el: e.el, x: e.x, y: e.y, t: 0, face: e.face, vx: (w.rng() - 0.5) * 40, delay: via === "storm" ? w.rng() * 0.35 : 0 });
  if (via !== "storm" && g) num(w, e.x, e.y - 20, "+" + g, "gem", true);
  emit(w, "home", { kind: e.kind, x: e.x, y: e.y, via });
}
function num(w, x, y, text, icon, small = false) { if (w.fx.nums.length >= 30) w.fx.nums.shift(); w.fx.nums.push({ x, y, text, icon, t: 0, small }); }
function reachCastle(w, e) {
  e.gone = true;
  const c = e.buddy ? 0 : L.MONSTERS[e.kind].cake;
  if (c > 0 && globalThis.ZGrow?.use(1)) { emit(w, "pupblock", { kind: e.kind, x: e.x, y: e.y }); return; }
  if (c > 0 && w.shield > 0) { w.shield--; w.shieldUsed++; emit(w, "shield", { kind: e.kind, x: e.x, y: e.y }); return; }
  w.cake = Math.max(0, w.cake - c); w.stolen += c;
  if (w.fx.steals.length >= 12) w.fx.steals.shift();
  w.fx.steals.push({ kind: e.kind, x: e.x, y: e.y, t: 0, n: c });
  emit(w, "steal", { kind: e.kind, n: c });
  if (w.cake <= 0) {
    if (w.flowing) { w.rescueDue = true; return; }
    if (!w.rescueUsed) { w.pending = "rescue"; emit(w, "nocake"); }
    else finish(w, "lose");
  }
}
function firstTarget(w, t, s, skip) {
  let best = null, bp = -1; const r2 = s.range * s.range;
  for (const e of w.monsters) {
    if (!targetable(e, s.air) || (skip && skip.includes(e))) continue;
    if (d2(e.x, e.y, t.x, t.y) > r2) continue;
    const p = progress(e); if (p > bp) { bp = p; best = e; }
  }
  return best;
}
function fireTower(w, t, s) {
  const e = firstTarget(w, t, s); if (!e) return false;
  t.aim = Math.atan2(e.y - t.y, e.x - t.x);
  if (w.shots.length < L.MAX_SHOTS) w.shots.push({ x: t.x, y: t.y - s.w * 0.55, target: e, tx: e.x, ty: e.y, sp: 460, dmg: s.dmg, splash: s.splash || 0, size: s.size, lv: s.lv, br: s.branch });
  emit(w, "shot", { kind: "fire", x: t.x, y: t.y, lv: s.lv, br: s.branch, pad: t.pad });
  return true;
}
function iceTower(w, t, s) {
  let any = false; const r2 = s.range * s.range;
  for (const e of w.monsters) if (targetable(e, false) && d2(e.x, e.y, t.x, t.y) <= r2) { any = true; break; }
  if (!any) return false;
  const freeze = s.freezeEvery && t.fcd <= 0;
  if (freeze) t.fcd = s.freezeEvery;
  for (const e of w.monsters) {
    if (!targetable(e, false) || d2(e.x, e.y, t.x, t.y) > r2) continue;
    e.slowK = Math.min(e.slowT > 0 ? e.slowK : 1, s.slow); e.slowT = Math.max(e.slowT, s.slowT);
    if (freeze) e.freezeT = Math.max(e.freezeT, s.freezeT * (e.kind === "boss" ? 0.4 : e.kind === "troll" ? 0.7 : 1));
    damage(w, e, s.dmg, "ice");
  }
  if (w.fx.rings.length < 24) w.fx.rings.push({ x: t.x, y: t.y, t: 0, T: 0.5, R: s.range, color: freeze ? "#ffffff" : s.color, k: "ice", lv: s.lv });
  hitFx(w, "ice", t.x, t.y, s.lv, s.branch, s.range);
  emit(w, "shot", { kind: "ice", x: t.x, y: t.y, lv: s.lv, br: s.branch, pad: t.pad });
  return true;
}
function boltTower(w, t, s) {
  const first = firstTarget(w, t, s); if (!first) return false;
  const hit = [first]; let from = first;
  while (hit.length < s.chain) {
    let best = null, bd = 115 * 115;
    for (const e of w.monsters) { if (!targetable(e, true) || hit.includes(e)) continue; const d = d2(e.x, e.y, from.x, from.y); if (d < bd) { bd = d; best = e; } }
    if (!best) break; hit.push(best); from = best;
  }
  const pts = [[t.x, t.y - s.w * 0.7]];
  for (const e of hit) { pts.push([e.x, e.y]); hitFx(w, "bolt", e.x, e.y, s.lv, s.branch); damage(w, e, s.dmg, "bolt"); }
  if (w.fx.bolts.length >= 14) w.fx.bolts.shift();
  w.fx.bolts.push({ pts, t: 0.25, lv: s.lv, size: s.size, seed: w.rng() * 100 });
  emit(w, "shot", { kind: "bolt", x: t.x, y: t.y, lv: s.lv, br: s.branch, pad: t.pad });
  return true;
}
function windTower(w, t, s) {
  const hit = [];
  while (hit.length < s.n) { const e = firstTarget(w, t, s, hit); if (!e) break; hit.push(e); }
  if (!hit.length) return false;
  for (const e of hit) {
    const resist = e.kind === "boss" ? 0.2 : e.kind === "troll" ? 0.5 : 1;
    if (w.fx.gusts.length < 20) w.fx.gusts.push({ x0: t.x, y0: t.y - 20, x1: e.x, y1: e.y, t: 0, size: s.size, lv: s.lv });
    hitFx(w, "wind", e.x, e.y, s.lv, s.branch);
    e.s = Math.max(0, e.s - s.push * resist * (e.path.pace || 1)); posOf(e);
    damage(w, e, s.dmg, "wind");
  }
  emit(w, "shot", { kind: "wind", x: t.x, y: t.y, lv: s.lv, br: s.branch, pad: t.pad });
  return true;
}
function lightTower(w, t, s) {
  const e = firstTarget(w, t, s); if (!e) return false;
  const base = Math.atan2(e.y - t.y, e.x - t.x); t.aim = base;
  const ox = t.x, oy = t.y - s.w * 0.6;
  const angles = s.beams === 3 ? [base - 0.3, base, base + 0.3] : [base];
  const hitIds = new Set();
  for (const a of angles) {
    const x1 = ox + Math.cos(a) * s.range, y1 = oy + Math.sin(a) * s.range;
    for (const m of w.monsters) {
      if (m.hp <= 0 || m.gone || hitIds.has(m.id)) continue;
      if (L.distToSeg(m.x, m.y, ox, oy, x1, y1) <= s.size * 0.5 + m.r) { hitIds.add(m.id); m.revealT = Math.max(m.revealT, 1); hitFx(w, "light", m.x, m.y, s.lv, s.branch); damage(w, m, s.dmg, "light"); }
    }
    if (w.fx.beams.length < 18) w.fx.beams.push({ x0: ox, y0: oy, x1, y1, t: 0, T: 0.32, size: s.size, lv: s.lv });
  }
  emit(w, "shot", { kind: "light", x: t.x, y: t.y, lv: s.lv, br: s.branch, pad: t.pad });
  return true;
}
function towersStep(w, dt) {
  const buff = hasteOn(w) ? L.HASTE : 1;
  for (const t of w.towers) {
    if (t.flash > 0) t.flash -= dt; if (t.grow > 0) t.grow -= dt * 1.6;
    const s = L.towerStats(t.kind, t.lv, t.branch, buff);
    if (s.freezeEvery && t.fcd > 0) t.fcd -= dt;
    if (t.kind === "light") {
      const r2 = s.reveal * s.reveal;
      for (const e of w.monsters) if (e.hidden && d2(e.x, e.y, t.x, t.y) <= r2) e.revealT = Math.max(e.revealT, 0.3);
    }
    t.cd -= dt * (t.partners?.length ? 1.2 : 1); if (t.cd > 0) continue;
    let fired = false;
    if (t.kind === "fire") fired = fireTower(w, t, s);
    else if (t.kind === "ice") fired = iceTower(w, t, s);
    else if (t.kind === "bolt") fired = boltTower(w, t, s);
    else if (t.kind === "wind") fired = windTower(w, t, s);
    else if (t.kind === "light") fired = lightTower(w, t, s);
    t.cd = fired ? s.every : 0.1;
  }
}
function spawnOwl(w) {
  const dir = w.owlsShown % 2 ? -1 : 1;
  w.owl = { x: dir > 0 ? -50 : L.MAP_W + 50, y: L.OWL_Y + (w.rng() - 0.5) * 20, dir, t: 0, life: L.OWL_LIFE };
  w.owlsShown++;
  emit(w, "owl");
}
export function owlPos(o) {
  const k = o.t / o.life, span = L.MAP_W - 140;
  return { x: o.dir > 0 ? 70 + span * k : L.MAP_W - 70 - span * k, y: o.y + Math.sin(o.t * 2.2) * 10 };
}
export function tapOwl(w, x, y) {
  if (!w.owl || w.pending || w.over) return false;
  const p = owlPos(w.owl);
  if (x != null && d2(x, y, p.x, p.y) > L.OWL_HIT_R * L.OWL_HIT_R) return false;
  w.owl = null; w.pending = "quiz";
  emit(w, "owl-tap");
  return true;
}
export function sparkle(w, x, y) {
  if (w.over || w.pending || w.sparkCd > 0) return null;
  w.sparkCd = L.SPARKLE_CD;
  let best = null, bd = L.SPARKLE_R * L.SPARKLE_R;
  for (const e of w.monsters) { if (e.gone) continue; const rr = L.SPARKLE_R + e.r * 0.5, d = d2(e.x, e.y, x, y); if (d < rr * rr && d < bd + e.r * e.r) { bd = d; best = e; } }
  if (w.fx.sparks.length >= 16) w.fx.sparks.shift();
  w.fx.sparks.push({ x, y, t: 0, hit: !!best });
  if (best) {
    if (best.kind === "ghost") best.revealT = L.REVEAL_T;
    damage(w, best, L.SPARKLE_DMG);
    emit(w, "sparkle", { hit: true });
  }
  return best;
}
export function startWaveNow(w) { if (w.phase === "prep" && !w.over) w.prepT = 0; }
function planWave(w) {
  const q0 = L.waveList(w.wave, w.tune, w.rng, (w.map.span || 1) * (w.wave === 1 && typeof window !== "undefined" && window.ZIZZAN ? 0.65 : 1));
  mainGoblin(w, q0);
  const any = L.ELEM_IDS[Math.floor(w.rng() * L.ELEM_IDS.length)];   // speedy thieves wear one element a wave, or a sign would list all five
  const road = kindRoads(w, q0);
  for (const q of q0) if (road[q.kind] != null) q.path = road[q.kind];
  for (const q of q0.slice()) {
    const C = L.CROWD[q.kind]; if (!C) continue;
    q.hpK = (q.hpK || 1) * C.lead; q.path = road[q.kind]; q.grp = []; q.lane = 0; q.el = L.MON_ELEM[q.kind] || any;
    for (let i = 1; i <= C.buddies; i++) { const b = { kind: q.kind, at: +(q.at + i * L.CROWD_GAP).toFixed(2), buddy: true, wait: q, hpK: q.hpK / C.lead * C.buddy, path: q.path, el: q.el, lane: i % 2 ? 1.5 : -1.5 }; q.grp.push(b); q0.push(b); }
  }
  for (const q of q0) if (q.el === undefined && q.kind !== "boss") q.el = L.MON_ELEM[q.kind] || any;
  q0.sort((a, b) => a.at - b.at);
  return q0;
}
function beginWave(w) {
  w.phase = "wave"; w.waveT = 0; w.queue = w.next || planWave(w); for (const q of w.queue) if (q.path === w.closed && w.closed >= 0) q.path = openRoad(w); w.next = null; w.spawnedAll = false; w.midOwl = false;
  emit(w, "wave", { n: w.wave, boss: L.isBossWave(w.wave) });
}
export function upcoming(w) { return w.phase === "prep" ? (w.next || []) : [...w.queue, ...w.monsters.filter(e => !e.gone)]; }
export function waveSummary(w) {
  const els = {}, r = { els, fly: 0, boss: false, n: 0 };
  for (const q of upcoming(w)) { if (q.kind === "boss") { r.boss = true; continue; } r.n++; if (L.MONSTERS[q.kind].fly) r.fly++; if (q.el) els[q.el] = (els[q.el] || 0) + 1; }
  return r;
}
export function elemFitW(w, kind) {
  const air = L.TOWERS[kind].air; let sum = 0, n = 0;
  for (const q of upcoming(w)) { if (q.kind === "boss" || (L.MONSTERS[q.kind].fly && !air)) continue; sum += L.elemMul(kind, q.el); n++; }
  return n ? sum / n : L.elemFit(w.wave, kind);
}
function endWave(w) {
  w.gems += L.WAVE_GEMS;
  { const c = w.map.castle, op = w.owl ? owlPos(w.owl) : null, near = op && Math.abs(op.x - c.x) < 120 && Math.abs(op.y - (c.y - 60)) < 90;
    num(w, near ? c.x + (op.x > c.x ? -90 : 90) : c.x, c.y - 60, "+" + L.WAVE_GEMS, "gem"); }
  emit(w, "wave-clear", { n: w.wave });
  if (w.wave >= L.WAVES) { finish(w, "win"); return; }
  w.broken = w.closed; setFence(w, -1); w.wave++; w.phase = "prep"; w.prepT = L.PREP_TIME; w.next = planWave(w);
  if (!w.owl) spawnOwl(w);
}
function finish(w, result) {
  if (w.over) return;
  w.over = { result, wave: w.wave };
  w.pending = null;
  emit(w, "over", { result });
}
export function stepWorld(w, dt) {
  if (w.over || w.pending) return;
  w.t += dt;
  if (w.sparkCd > 0) w.sparkCd -= dt;
  if (w.owl && !(w.hold && w.phase === "prep" && Math.abs(owlPos(w.owl).x - 168) < 10)) { w.owl.t += dt; if (w.owl.t >= w.owl.life) w.owl = null; }
  if (w.phase === "prep") {
    if (!w.hold || w.prepT <= 0) w.prepT -= dt;
    if (w.prepT <= 0) beginWave(w);
  } else {
    w.waveT += dt;
    while (w.queue.length && w.queue[0].at <= w.waveT) {
      const q = w.queue[0];
      if (q.wait) { q.at = q.wait.at + 0.01; w.queue.sort((a, b) => a.at - b.at); continue; }
      if (!q.buddy && !L.MONSTERS[q.kind].fly && q.kind !== "boss" && w.monsters.some(m => !m.buddy && !L.MONSTERS[m.kind].fly && m.s < 30)) { q.at = w.waveT + 0.2; w.queue.sort((a, b) => a.at - b.at); break; }
      if (!spawnMonster(w, q.kind, q.path != null ? q.path : null, !!q.buddy, q.hpK || 1, q.lane != null ? q.lane : null, q.el)) { q.at = w.waveT + 0.5; w.queue.sort((a, b) => a.at - b.at); break; }
      w.queue.shift();
      if (q.grp) { q.grp.forEach((b, i) => { b.wait = null; b.at = +(w.waveT + (i + 1) * L.CROWD_GAP).toFixed(2); }); w.queue.sort((a, b) => a.at - b.at); }
    }
    if (!w.midOwl && w.wave >= 4 && w.wave % 2 === 0 && w.waveT >= L.waveSpan(w.wave) * (w.map.span || 1) * 0.45) { w.midOwl = true; if (!w.owl) spawnOwl(w); }
  }
  for (const e of w.monsters) {
    if (e.gone) continue;
    e.t += dt; if (e.fl > -1) e.fl -= dt; if (e.revealT > 0) e.revealT -= dt; if (e.strongT > 0) e.strongT -= dt; if (e.weakT > 0) e.weakT -= dt;
    if (e.kind === "ghost") {
      e.hideT -= dt;
      if (e.hideT <= 0) { e.hidden = !e.hidden; e.hideT = e.hidden ? 2.6 : 2.4; }
    }
    if (e.freezeT > 0) { e.freezeT -= dt; continue; }
    let sp = e.sp;
    if (e.slowT > 0) { e.slowT -= dt; sp *= e.slowK; } else e.slowK = 1;
    e.s += sp * dt * (e.path.pace || 1); posOf(e);
    if (e.s >= e.path.len) reachCastle(w, e);
    if (w.pending || w.over) break;
  }
  if (!w.pending && !w.over) towersStep(w, dt);
  for (const s of w.shots) {
    if (s.dead) continue;
    if (s.target && !s.target.gone) { s.tx = s.target.x; s.ty = s.target.y; }
    const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy) || 1, step = s.sp * dt;
    if (d <= step + 6) {
      s.dead = true;
      hitFx(w, "fire", s.tx, s.ty, s.lv, s.br, s.splash || 0);
      if (s.target && !s.target.gone) damage(w, s.target, s.dmg, "fire");
      if (s.splash) {
        for (const e of w.monsters) if (e !== s.target && targetable(e, false) && d2(e.x, e.y, s.tx, s.ty) <= s.splash * s.splash) damage(w, e, s.dmg * 0.6, "fire");
        if (w.fx.rings.length < 24) w.fx.rings.push({ x: s.tx, y: s.ty, t: 0, T: 0.4, R: s.splash, color: "#ffb04a", k: "boom", lv: s.lv });
      } else if (w.fx.pops.length < 40) w.fx.pops.push({ x: s.tx, y: s.ty, t: 0, lv: s.lv });
    } else { s.x += dx / d * step; s.y += dy / d * step; }
  }
  w.shots = w.shots.filter(s => !s.dead);
  w.monsters = w.monsters.filter(e => !e.gone);
  stepFx(w, dt);
  if (w.pending || w.over) return;
  if (!w.flowing && w.phase === "wave" && !w.queue.length && (!w.monsters.length || (!w.hold && w.wave < L.WAVES && w.waveT >= L.waveSpan(w.wave) * (w.map.span || 1) + L.WAVE_TAIL))) endWave(w);
}
export function stepFx(w, dt) {
  const fx = w.fx;
  for (const f of fx.homes) f.t += dt; fx.homes = fx.homes.filter(f => f.t < 1.8 + f.delay);
  for (const q of fx.pops) q.t += dt; fx.pops = fx.pops.filter(q => q.t < 0.3);
  for (const b of fx.bolts) b.t -= dt; fx.bolts = fx.bolts.filter(b => b.t > 0);
  for (const b of fx.beams) b.t += dt; fx.beams = fx.beams.filter(b => b.t < b.T);
  for (const r of fx.rings) r.t += dt; fx.rings = fx.rings.filter(r => r.t < r.T);
  for (const g of fx.gusts) g.t += dt; fx.gusts = fx.gusts.filter(g => g.t < 0.4);
  for (const n of fx.nums) n.t += dt; fx.nums = fx.nums.filter(n => n.t < (n.small ? 0.8 : 1.6));
  for (const s of fx.steals) s.t += dt; fx.steals = fx.steals.filter(s => s.t < 1.4);
  for (const s of fx.sparks) s.t += dt; fx.sparks = fx.sparks.filter(s => s.t < 0.5);
  for (const g of fx.grow) g.t += dt; fx.grow = fx.grow.filter(g => g.t < (g.big ? 1.8 : 1.2));
  if (fx.storm) { fx.storm.t += dt; if (fx.storm.t > fx.storm.T) fx.storm = null; }
}
export function quizBlast(w, firstTry) {
  let n = 0, cake = 0;
  const alive = w.monsters.filter(e => !e.gone);
  const list = alive.sort((a, b) => progress(b) - progress(a)).slice(0, firstTry ? L.BLAST_N : L.SMALL_N);
  for (const e of list) {
    if (e.kind === "boss") { damage(w, e, e.max * (firstTry ? L.BOSS_BLAST : L.BOSS_SMALL)); if (e.gone) n++; }
    else { sendHome(w, e, "storm"); n++; }
  }
  w.monsters = w.monsters.filter(e => !e.gone);
  w.shots = w.shots.filter(s => s.target && !s.target.gone);
  const gems = firstTry ? L.BLAST_GEMS : L.SMALL_GEMS;
  w.gems += gems;
  if (firstTry && w.cake < w.cakeMax) { w.cake++; cake = 1; }
  const c = w.map.castle;
  num(w, c.x - 30, c.y - 70, "+" + gems, "gem");
  if (cake) num(w, c.x + 20, c.y - 100, "+1", "cake");
  w.fx.storm = { t: 0, T: firstTry ? 2.2 : 1.0, big: firstTry, x: c.x, y: c.y };
  w.blasts++; w.blastSent += n;
  emit(w, "blast", { n, firstTry, cake, gems });
  return { n, cake, gems };
}
export function recordQuiz(w, firstTry) {
  w.solved++;
  if (firstTry) { w.firstTries++; w.streak++; } else w.streak = 0;
}
export function rescue(w) {
  w.rescueUsed = true; w.cake = L.RESCUE_CAKE;
  for (const e of w.monsters) {
    if (e.gone) continue;
    if (e.kind === "boss") { damage(w, e, e.max * 0.3); if (!e.gone) { e.s = Math.max(0, e.s - e.path.len * 0.4); posOf(e); } }
    else sendHome(w, e, "storm");
  }
  w.monsters = w.monsters.filter(e => !e.gone);
  w.fx.storm = { t: 0, T: 1.6, big: true, x: w.map.castle.x, y: w.map.castle.y };
  num(w, w.map.castle.x, w.map.castle.y - 90, "+" + L.RESCUE_CAKE, "cake");
  resumeAfter(w);
}
export function resumeAfter(w) {
  if (w.pending) w.pending = null;
  if (w.rescueDue && !w.over) { w.rescueDue = false; if (!w.rescueUsed) { w.pending = "rescue"; emit(w, "nocake"); } else finish(w, "lose"); }
}
export function stepFlow(w, dt) {
  if (w.over || !w.pending || w.pending === "rescue") return;
  const p = w.pending; w.pending = null; w.flowing = true;
  stepWorld(w, dt);
  w.flowing = false;
  if (!w.over) w.pending = p;
}
export function giveUp(w) { finish(w, "lose"); }
export function runRecord(w) {
  const pilot = L.PILOTS[w.kid] || L.PILOTS[1];
  return { kid: pilot.kid, map: w.map.id, result: w.over ? w.over.result : "quit", wave: w.over && w.over.result === "win" ? L.WAVES : Math.max(0, w.wave - 1),
    cake: w.cake, cakeMax: w.cakeMax, solved: w.solved, firstTries: w.firstTries, blasts: w.blasts, blastSent: w.blastSent, cards: w.cards, quizTowers: w.quizTowers,
    sent: w.sent, stolen: w.stolen, shieldUsed: w.shieldUsed, dex: Object.assign({}, w.dex), towersUsed: [...w.towersUsed], branchesUsed: [...w.branchesUsed] };
}

/* ---------- the plan before a wave ---------- */
const openRoad = w => w.paths.findIndex((_, i) => i !== w.closed);
// Seven in ten of the smaller thieves become the wave's main kind. The health of the whole wave stays the same.
function mainGoblin(w, list) {
  if (w.wave < 2) return;
  const hp = () => small.reduce((a, q) => a + L.MONSTERS[q.kind].hp * (q.hpK || 1), 0);
  const small = list.filter(q => q.kind !== "boss" && q.kind !== "troll"), before = hp();
  // Never bats: nobody would walk the roads, and a child without a tower that reaches the sky could do nothing.
  const walk = [...new Set(small.map(q => q.kind))].filter(k => !L.MONSTERS[k].fly), other = walk.filter(k => k !== w.main);
  const kinds = other.length ? other : walk;
  if (!kinds.length) return;
  w.main = kinds[Math.floor(w.rng() * kinds.length)];
  for (const q of small) if (q.kind !== w.main && w.rng() < 0.7) q.kind = w.main;
  const k = before / hp();
  for (const q of small) q.hpK = k;
}
// The biggest group picks a road, the next one takes the emptier road.
function kindRoads(w, list) {
  const n = {}, load = w.paths.map(() => 0), road = {};
  for (const q of list) if (!L.MONSTERS[q.kind].fly) n[q.kind] = (n[q.kind] || 0) + L.MONSTERS[q.kind].hp;
  const first = Math.floor(w.rng() * load.length);
  Object.keys(n).sort((a, b) => n[b] - n[a]).forEach((k, i) => {
    const r = i ? load.indexOf(Math.min(...load)) : first;
    road[k] = r; load[r] += n[k];
  });
  return road;
}
// Who walks each road in the coming wave: [{ els: { fire: 3 }, n, boss }], and in .cut who would take the shortcut
export function roadPlan(w) {
  const none = () => ({ els: {}, n: 0, boss: false }), out = w.paths.map(none), { cuts } = L.mapPaths(w.map);
  out.cut = none(); out.ways = new Set();   // the ways that will be walked
  if (w.phase !== "prep") return out;
  for (const q of w.next || []) {
    if (q.path == null || q.buddy) continue;   // a little one behind its leader is not counted
    const road = q.path === w.closed ? openRoad(w) : q.path, r = out[road];
    out.ways.add(wayOf(w, q.kind, road));
    if (cuts[road] && !BIG.has(q.kind)) { out.cut.n++; out.cut.els[q.el] = (out.cut.els[q.el] || 0) + 1; }
    if (q.kind === "boss") r.boss = true;
    else { r.n++; r.els[q.el] = (r.els[q.el] || 0) + 1; }
  }
  return out;
}
const BIG = new Set(["shell", "troll", "boss"]);   // too big for the shortcut
export const wayOf = (w, kind, road) => (BIG.has(kind) ? L.mapPaths(w.map).paths : w.paths)[road];
// The fence stands at road 0, at road 1, at the shortcut (CUT) or nowhere (-1).
export const CUT = 2;
export function setFence(w, at) {
  const { paths, cuts } = L.mapPaths(w.map);
  w.closed = at;
  w.paths = paths.map((p, i) => (at !== CUT && cuts[i]) || p);
}
// Put the fence there, or take it away again.
export function toggleFence(w, at) {
  if (w.phase !== "prep" || w.over || w.wave < 2 || w.paths.length < 2 || at === w.broken || !(w.paths[at] || (at === CUT && w.map.cut))) return false;
  setFence(w, w.closed === at ? -1 : at);
  return true;
}
export const canMove = w => w.phase === "prep" && !w.over && w.towers.length > 0;
export function moveTower(w, from, to) {
  const a = w.pads[from], b = w.pads[to];
  if (!canMove(w) || !a || !b || a === b || !a.tower) return false;
  [a.tower, b.tower] = [b.tower, a.tower];
  for (const p of [a, b]) if (p.tower) Object.assign(p.tower, { pad: p.i, x: p.x, y: p.y });
  if (w.teamPlay) for (const t of w.towers) t.partners = linkPartners(w, t.pad, t.kind).map(o => o.pad);
  return true;
}
// Where the sign of each road may stand: points along the stretch that belongs to that road alone.
export function roadSigns(w) {
  const { paths, cuts } = L.mapPaths(w.map), cut = cuts.find(Boolean);
  const signs = paths.map((p, i) => {
    const own = [], at = {};
    for (let s = 0; s <= p.len; s += 10) {
      L.pathPoint(p, s, at);
      if (at.x > 20 && paths.every((o, j) => j === i || L.distToPath(o, at.x, at.y) > 34)) own.push([at.x, at.y]);
    }
    return { road: i, at: own.length ? own : [p.pts[1]] };
  });
  if (cut) { const [a, b] = cut.ends; signs.push({ road: CUT, at: [0.4, 0.5, 0.6].map(k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]) }); }
  return signs;
}
