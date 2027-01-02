export function josa(w, a, b) { const c = (w || "").charCodeAt(w.length - 1) - 0xac00; if (c < 0 || c > 11171) return a; const jong = c % 28; if (a === "" && jong === 8) return b; return jong ? a : b; }
export const MAP_W = 960, MAP_H = 600;
export const WAVES = 8, PREP_TIME = 3, OWL_LIFE = 12, OWL_Y = 100, OWL_HIT_R = 56;
export const MAX_MONSTERS = 50, MAX_SHOTS = 120;
export const START_GEMS = 220, WAVE_GEMS = 20, MAX_LV = 5, GEM_MAX_LV = MAX_LV;
// What a level costs, in the tower's own upgrade price: to level 2, 3, 4, 5.
export const UP_STEP = [1, 1.6, 2.6, 4];
// Younger children meet softer thieves, whichever pup they play. From nine the three easier pups need a plan too.
export const ageSoft = (age, kid) => (age <= 6 ? 0.5 : age <= 8 ? 0.72 : [1, 1.1, 1.2, 1.5][kid] || 1);
export const STARTER = { n: 3, k: 0.6 };
export const QUIZ_FLOW = 0.3;
export const BLAST_GEMS = 60, SMALL_GEMS = 30, BLAST_N = 5, SMALL_N = 2, BOSS_BLAST = 0.2, BOSS_SMALL = 0.08;
export const RESCUE_CAKE = 5, CAKE_CARD = 2;
export const SPARKLE_CD = 0.18, SPARKLE_DMG = 2, SPARKLE_R = 46, REVEAL_T = 3;
export const HASTE = 1.4;
export const PILOTS = [
  { kid: "dough", name: __k("Dough"), art: "hero_dough", color: "#4aa8ff" },
  { kid: "olive", name: __k("Olive"), art: "hero_olive", color: "#ff86b8" },
  { kid: "roni", name: __k("Roni"), art: "hero_roni", color: "#ff9f43" },
  { kid: "cheddar", name: __k("Cheddar"), art: "hero_cheddar", color: "#ffd84a" },
];
export const PILOT_TUNING = [
  { speed: 1.12, hp: 0.92, cake: 10, cards: 3, ghost: true },
  { speed: 1.0, hp: 0.8, cake: 10, cards: 3, ghost: true },
  { speed: 0.95, hp: 0.74, cake: 10, cards: 3, ghost: true },
  { speed: 0.78, hp: 0.62, cake: 12, cards: 2, ghost: false },
];
export const tuning = i => PILOT_TUNING[i] || PILOT_TUNING[1];
export const TOWERS = {
  fire: { name: __k("Sling"), short: __k("Sling"), say: __k("Throws stones fast at one thief"), cost: 70, up: 80, air: false, color: "#ff7a3c",
    tiers: [{ range: 135, every: 0.62, dmg: 12, size: 7 }, { range: 145, every: 0.5, dmg: 17, size: 9 }],
    branches: {
      a: { name: __k("Rapid Sling"), say: __k("Throws twice as fast"), tiers: [{ range: 155, every: 0.25, dmg: 22, size: 10 }, { range: 165, every: 0.21, dmg: 29, size: 12 }, { range: 180, every: 0.17, dmg: 38, size: 14 }] },
      b: { name: __k("Boulder"), say: __k("Boom! Hits thieves nearby too"), tiers: [{ range: 150, every: 0.8, dmg: 43, splash: 62, size: 14 }, { range: 160, every: 0.72, dmg: 60, splash: 74, size: 17 }, { range: 170, every: 0.64, dmg: 82, splash: 88, size: 20 }] },
    } },
  ice: { name: __k("Mud Trap"), short: __k("Mud"), say: __k("Slows down thieves nearby"), cost: 80, up: 85, air: false, color: "#7fd8ff",
    tiers: [{ range: 105, every: 1.0, dmg: 5, slow: 0.6, slowT: 1.5, size: 6 }, { range: 118, every: 0.95, dmg: 7, slow: 0.52, slowT: 1.6, size: 8 }],
    branches: {
      a: { name: __k("Wide Swamp"), say: __k("Slows a really big area"), tiers: [{ range: 160, every: 0.9, dmg: 12, slow: 0.45, slowT: 1.7, size: 10 }, { range: 185, every: 0.85, dmg: 17, slow: 0.42, slowT: 1.8, size: 12 }, { range: 210, every: 0.8, dmg: 24, slow: 0.38, slowT: 1.9, size: 14 }] },
      b: { name: __k("Sticky Trap"), say: __k("Sometimes thieves get stuck!"), tiers: [{ range: 128, every: 0.9, dmg: 14, slow: 0.5, slowT: 1.6, freezeEvery: 3.0, freezeT: 0.9, size: 11 }, { range: 138, every: 0.85, dmg: 22, slow: 0.48, slowT: 1.7, freezeEvery: 2.6, freezeT: 1.0, size: 13 }, { range: 150, every: 0.8, dmg: 31, slow: 0.45, slowT: 1.8, freezeEvery: 2.2, freezeT: 1.1, size: 15 }] },
    } },
  bolt: { name: __k("Torch"), short: __k("Torch"), say: __k("Fire jumps from thief to thief"), cost: 90, up: 90, air: true, color: "#ffe45c",
    tiers: [{ range: 140, every: 1.1, dmg: 14, chain: 3, size: 4 }, { range: 150, every: 1.0, dmg: 19, chain: 4, size: 5 }],
    branches: {
      a: { name: __k("Wildfire"), say: __k("Fire jumps to 3 more thieves"), tiers: [{ range: 160, every: 0.9, dmg: 26, chain: 7, size: 6 }, { range: 170, every: 0.85, dmg: 34, chain: 8, size: 7 }, { range: 180, every: 0.8, dmg: 43, chain: 9, size: 8 }] },
      b: { name: __k("Bonfire"), say: __k("One super strong hit"), tiers: [{ range: 170, every: 1.25, dmg: 110, chain: 2, size: 9 }, { range: 182, every: 1.15, dmg: 154, chain: 2, size: 11 }, { range: 195, every: 1.05, dmg: 211, chain: 3, size: 13 }] },
    } },
  wind: { name: __k("War Drum"), short: __k("Drum"), say: __k("Boom! Pushes thieves back"), cost: 80, up: 85, air: false, color: "#9ff0c0",
    tiers: [{ range: 130, every: 2.4, dmg: 7, push: 55, n: 1, size: 18 }, { range: 140, every: 2.2, dmg: 10, push: 65, n: 2, size: 22 }],
    branches: {
      a: { name: __k("Thunder Drum"), say: __k("Pushes lots of thieves at once"), tiers: [{ range: 150, every: 2.0, dmg: 14, push: 72, n: 4, size: 26 }, { range: 160, every: 1.9, dmg: 19, push: 80, n: 5, size: 29 }, { range: 170, every: 1.8, dmg: 26, push: 90, n: 7, size: 32 }] },
      b: { name: __k("Horn"), say: __k("Pushes thieves really far"), tiers: [{ range: 160, every: 2.1, dmg: 19, push: 140, n: 2, size: 30 }, { range: 170, every: 2.0, dmg: 26, push: 170, n: 2, size: 34 }, { range: 180, every: 1.9, dmg: 36, push: 200, n: 3, size: 38 }] },
    } },
  light: { name: __k("Spear Thrower"), short: __k("Spear"), say: __k("Throws spears really far"), cost: 100, up: 95, air: true, color: "#fff2a0",
    tiers: [{ range: 240, every: 1.45, dmg: 19, beams: 1, reveal: 130, size: 12 }, { range: 255, every: 1.35, dmg: 26, beams: 1, reveal: 140, size: 16 }],
    branches: {
      a: { name: __k("Triple Spear"), say: __k("Three spears at once"), tiers: [{ range: 270, every: 1.25, dmg: 31, beams: 3, reveal: 150, size: 18 }, { range: 285, every: 1.2, dmg: 41, beams: 3, reveal: 160, size: 20 }, { range: 300, every: 1.1, dmg: 53, beams: 3, reveal: 170, size: 22 }] },
      b: { name: __k("Long Spear"), say: __k("A strong spear that finds hidden chameleons"), tiers: [{ range: 280, every: 1.25, dmg: 67, beams: 1, reveal: 230, size: 26 }, { range: 300, every: 1.15, dmg: 89, beams: 1, reveal: 270, size: 31 }, { range: 320, every: 1.05, dmg: 115, beams: 1, reveal: 310, size: 36 }] },
    } },
};
export const TOWER_IDS = Object.keys(TOWERS);
export const BEATS = { wood: "earth", earth: "water", water: "fire", fire: "metal", metal: "wood" };
export const ELEM_IDS = Object.keys(BEATS);
export const ELEM = { fire: "earth", ice: "water", bolt: "fire", wind: "wood", light: "metal" };
export const MON_ELEM = { slime: "wood", shell: "earth", troll: "fire", ghost: "water", bat: "metal", imp: null, boss: null };
export const ELEM_STRONG = 3, ELEM_WEAK = 0.5;
export const ELEM_NAME = { wood: __k("Wood"), fire: __k("Fire"), earth: __k("Earth"), metal: __k("Metal"), water: __k("Water") };
export const ELEM_COLOR = { wood: "#35c24a", fire: "#ff4636", earth: "#f0a830", metal: "#dfe8f2", water: "#2f86ff" };
export function elemMul(towerKind, monEl) {
  const t = ELEM[towerKind]; if (!t || !monEl) return 1;
  return BEATS[t] === monEl ? ELEM_STRONG : BEATS[monEl] === t ? ELEM_WEAK : 1;
}
export const beaterOf = el => TOWER_IDS.find(k => BEATS[ELEM[k]] === el) || null;
export const ELEM_ICON = { wood: "\ud83c\udf33", fire: "\ud83d\udd25", earth: "\u26f0\ufe0f", metal: "\u2694\ufe0f", water: "\ud83d\udca7" };
export function elemFit(wave, kind) {
  const n = Math.min(WAVES, wave + 1), ks = Object.keys(MONSTERS).filter(k => k !== "boss" && MONSTERS[k].from <= n && (!MONSTERS[k].fly || TOWERS[kind].air));
  if (!ks.length) return 1;
  let sum = 0; for (const k of ks) sum += MON_ELEM[k] ? elemMul(kind, MON_ELEM[k]) : 1.1;
  return sum / ks.length;
}
export const LV_COLORS = ["#e8f4ff", "#6fd0ff", "#6ee59a", "#c08cff", "#ffd24a"];
export const TOWER_W = [62, 70, 86, 94, 104];
export const TOWER_DECOR = [
  { flags: 0, crystals: 0, halo: false, crown: false },
  { flags: 1, crystals: 0, halo: false, crown: false },
  { flags: 1, crystals: 1, halo: true, crown: false },
  { flags: 2, crystals: 2, halo: true, crown: false },
  { flags: 2, crystals: 3, halo: true, crown: true },
];
export const clampLv = lv => Math.max(1, Math.min(MAX_LV, lv | 0));
export function towerStats(kind, lv, branch = null, buff = 1) {
  const T = TOWERS[kind]; if (!T) return null;
  const L = clampLv(lv), br = L >= 3 ? (T.branches[branch] ? branch : "a") : null;
  const base = L <= 2 ? T.tiers[L - 1] : T.branches[br].tiers[L - 3];
  const s = Object.assign({ kind, lv: L, branch: br, air: T.air, name: br ? T.branches[br].name : T.name, w: TOWER_W[L - 1], color: LV_COLORS[L - 1] }, base);
  const k = FIRE_RATE[kind]; if (k) { s.every *= k; s.dmg *= k; }
  if (buff !== 1) s.every /= buff;
  return s;
}
export const FIRE_RATE = { fire: 0.75, ice: 0.8, bolt: 0.6, light: 0.6 };
export const towerName = (kind, lv, branch) => (towerStats(kind, lv, branch) || {}).name || "";
export function towerDps(kind, lv, branch = null) {
  const s = towerStats(kind, lv, branch); if (!s) return 0;
  switch (kind) {
    case "fire": return s.dmg / s.every * (s.splash ? 1 + s.splash / 50 : 1);
    case "ice": return s.dmg * 2.2 * (s.range / 105) / s.every + (1 - s.slow) * 6 + (s.freezeEvery ? s.freezeT / s.freezeEvery * 12 : 0);
    case "bolt": return s.dmg * (1 + (s.chain - 1) * 0.45) / s.every;
    case "wind": return (s.dmg * s.n + s.push * s.n * 0.12) / s.every;
    case "light": return s.dmg * s.beams * 1.8 / s.every * (s.size / 12) ** 0.3;
  }
  return 0;
}
export function upgradeGain(kind, lv, branch) {
  if (lv < 2) return "";
  const a = towerStats(kind, lv - 1, branch), b = towerStats(kind, lv, branch), out = [];
  if (lv === 3) { const n = TOWERS[kind].branches[b.branch].name; return __k("Turns into ") + n; }
  if (lv === 5) out.push(__k("Crown tower"));
  if (b.chain > (a.chain || 0)) out.push(__k("Fire hits ") + b.chain + __k(" thieves"));
  if (b.n > (a.n || 0)) out.push(__k("Pushes ") + b.n + __k(" at once"));
  if (b.beams > (a.beams || 0)) out.push(b.beams + __k(" spears"));
  if (b.splash > (a.splash || 0)) out.push(__k("Bigger smash"));
  if (b.range > a.range) out.push(__k("Reaches farther"));
  out.push(__k("Tower grows"));
  return out.slice(0, 2).join(" · ");
}
export const MONSTERS = {
  slime: { name: __k("Chipmunk"), hp: 12, speed: 46, cake: 1, gem: 2, r: 16, from: 1, w: 46 },
  imp: { name: __k("Speedy Mouse"), hp: 8, speed: 80, cake: 1, gem: 2, r: 14, from: 2, w: 42 },
  shell: { name: __k("Rock Turtle"), hp: 34, speed: 33, cake: 1, gem: 4, r: 18, from: 3, w: 52 },
  bat: { name: __k("Pigeon"), hp: 11, speed: 52, cake: 1, gem: 3, r: 15, from: 2, w: 46, fly: true },
  ghost: { name: __k("Hiding Chameleon"), hp: 18, speed: 50, cake: 1, gem: 4, r: 16, from: 5, w: 46 },
  troll: { name: __k("Big Bear"), hp: 90, speed: 30, cake: 2, gem: 6, r: 24, from: 6, w: 70 },
  boss: { name: __k("Raccoon Boss"), hp: 330, speed: 26, cake: 3, gem: 30, r: 34, from: 4, w: 104 },
};
export const MONSTER_IDS = Object.keys(MONSTERS);
export const CROWD = { slime: { buddies: 1, lead: 0.5, buddy: 0.32 }, imp: { buddies: 0, lead: 0.82, buddy: 0 } };
export const CROWD_GAP = 0.7;
const MIX = { slime: 3, imp: 2, shell: 1.4, bat: 1.2, ghost: 1.2, troll: 0.6 };
export const LATE = [1.3, 1.3, 1.7, 2.4, 4.4, 6.6, 9, 10.4], BOSS_LAST = 12;
export const hpMul = n => (1 + 0.16 * (n - 1) + 0.04 * (n - 1) * (n - 1)) * LATE[Math.max(0, Math.min(LATE.length - 1, n - 1))];
export const speedMul = n => 1 + 0.025 * (n - 1);
export const waveCount = n => 11 + 3 * n;
export const waveSpan = n => 9 + n * 1.8;
export const WAVE_TAIL = 12;
export const isBossWave = n => n === 4 || n === WAVES;
export function monsterHp(kind, n, tune = tuning(1), mapHp = 1) {
  const M = MONSTERS[kind]; if (!M) return 1;
  const mul = kind === "boss" ? (n >= WAVES ? BOSS_LAST : 1) : hpMul(n) * (8 + 2 * n) / waveCount(n);
  return Math.max(1, Math.round(M.hp * mul * tune.hp * mapHp));
}
export const monsterSpeed = (kind, n, tune = tuning(1)) => (MONSTERS[kind] ? MONSTERS[kind].speed : 40) * speedMul(n) * tune.speed;
export function waveList(n, tune = tuning(1), rng = Math.random, spanMul = 1) {
  const kinds = Object.keys(MIX).filter(k => MONSTERS[k].from <= n && (k !== "ghost" || tune.ghost));
  const fresh = kinds.filter(k => MONSTERS[k].from === n);
  const out = [];
  let slots = waveCount(n);
  for (const k of fresh) for (let i = 0; i < 2 && slots > 0; i++) { out.push(k); slots -= k === "troll" ? 3 : 1; }
  let sum = 0; for (const k of kinds) sum += MIX[k];
  while (slots > 0) {
    let r = rng() * sum, ch = kinds[0];
    for (const k of kinds) { r -= MIX[k]; if (r <= 0) { ch = k; break; } }
    if (ch === "troll" && slots < 3) ch = "slime";
    out.push(ch); slots -= ch === "troll" ? 3 : 1;
  }
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  const span = waveSpan(n) * spanMul, list = out.map((kind, i) => ({ kind, at: +(i * span / out.length).toFixed(2) }));
  if (isBossWave(n)) list.push({ kind: "boss", at: +(span * 0.75).toFixed(2) });
  return list.sort((a, b) => a.at - b.at);
}
export function makePath(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
export function pathPoint(path, s, out = {}) {
  const { pts, cum, len } = path, t = Math.max(0, Math.min(len, s));
  let i = 1; while (i < cum.length - 1 && cum[i] < t) i++;
  const seg = cum[i] - cum[i - 1] || 1, k = (t - cum[i - 1]) / seg;
  const ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1];
  out.x = ax + (bx - ax) * k; out.y = ay + (by - ay) * k; out.dx = (bx - ax) / seg; out.dy = (by - ay) / seg;
  return out;
}
export function distToSeg(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1;
  const k = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2));
  return Math.hypot(px - ax - vx * k, py - ay - vy * k);
}
export function distToPath(path, x, y) { let d = Infinity; for (let i = 1; i < path.pts.length; i++) d = Math.min(d, distToSeg(x, y, path.pts[i - 1][0], path.pts[i - 1][1], path.pts[i][0], path.pts[i][1])); return d; }
export function coverage(path, x, y, r, step = 8) {
  let n = 0; const p = {};
  for (let s = 0; s <= path.len; s += step) { pathPoint(path, s, p); if ((p.x - x) ** 2 + (p.y - y) ** 2 <= r * r) n++; }
  return n * step;
}
export const MAPS = [
  { id: "stone", name: __k("Stone Age"), en: __k("Stone Age"), need: 0, hp: 1.25, bal: 0.88, span: 1.12, tint: null, ground: "#8fcf6a", dirt: "#d9b07a", edge: "#9a7448", bg: true,
    ambient: { smoke: [[768, 206]], river: [[6, 436], [252, 584]] },
    paths: [[[-40, 270], [290, 270], [290, 160], [500, 160], [500, 440], [700, 440], [700, 260], [855, 260], [855, 185]],
      [[-40, 270], [230, 270], [230, 440], [700, 440], [700, 260], [855, 260], [855, 185]]],
    castle: { x: 862, y: 168 },
    pads: [[140, 350], [395, 262], [395, 355], [600, 230], [600, 340], [780, 350], [600, 520], [400, 510], [310, 360]],
    decor: [],
    intro: { en: __k("Long ago, people lived in caves and hunted with stone tools."), ko: "" },
    facts: {
      fire: { en: __k("People threw stones with slings to hunt animals."), ko: "" },
      ice: { en: __k("Hunters dug pit traps to catch big animals like mammoths."), ko: "" },
      bolt: { en: __k("Learning to control fire kept people warm and safe."), ko: "" },
      wind: { en: __k("Stone Age people made music with drums and bone flutes."), ko: "" },
      light: { en: __k("Spear-throwers helped hunters throw spears much farther."), ko: "" },
    },
    more: [
      { en: __k("People painted animals on cave walls with red and black colors."), ko: "" },
      { en: __k("Woolly mammoths were huge, hairy cousins of elephants."), ko: "" },
      { en: __k("Stone tools were made by chipping one rock with another."), ko: "" },
      { en: __k("Bone needles let people sew warm clothes from animal skins."), ko: "" },
      { en: __k("Dogs were the first animals to become friends with people."), ko: "" },
      { en: __k("People moved with the seasons to follow the animals they hunted."), ko: "" },
    ] },
  { id: "bronze", name: __k("Bronze Age"), en: __k("Bronze Age"), need: 0, after: "stone", hp: 1.35, bal: 1.06, span: 1.1, tint: null, ground: "#b9c86a", dirt: "#e0c48a", edge: "#a07a48", bg: true, towerArt: true, kidArt: false, arrow: true,
    ambient: { smoke: [[905, 262]], river: [[40, 450], [280, 560]] },
    paths: [[[-40, 300], [230, 300], [230, 430], [430, 430], [430, 200], [610, 200], [610, 440], [780, 440], [780, 195]],
      [[-40, 300], [230, 300], [430, 300], [430, 200], [610, 200], [610, 440], [780, 440], [780, 195]]],
    castle: { x: 795, y: 178 },
    pads: [[330, 240], [330, 365], [520, 130], [520, 300], [520, 480], [695, 320], [695, 215]],
    decor: [],
    towers: {
      fire: { name: __k("Bronze Bow"), short: __k("Bow"), ko: "", say: __k("Shoots bronze arrows fast at one thief"), branches: { a: __k("Rapid Bow"), b: __k("Giant Arrow") } },
      ice: { name: __k("Water Canal"), short: __k("Canal"), ko: "", say: __k("Water slows down thieves nearby"), branches: { a: __k("Wide Flood"), b: __k("Deep Mud Canal") } },
      bolt: { name: __k("Bronze Forge"), short: __k("Forge"), ko: "", say: __k("Hot sparks jump from thief to thief"), branches: { a: __k("Spark Storm"), b: __k("Melting Pot") } },
      wind: { name: __k("War Chariot"), short: __k("Chariot"), ko: "", say: __k("Crash! Pushes thieves back"), branches: { a: __k("Chariot Team"), b: __k("Speed Chariot") } },
      light: { name: __k("Ziggurat"), short: __k("Ziggurat"), ko: "", say: __k("Throws spears really far from up high"), branches: { a: __k("Triple Spear"), b: __k("Sky Watch") } },
    },
    intro: { en: __k("People learned to make bronze and built the first cities."), ko: "" },
    facts: {
      fire: { en: __k("Bronze Age soldiers used strong bows to shoot arrows far."), ko: "" },
      ice: { en: __k("Farmers dug canals to bring river water to their fields."), ko: "" },
      bolt: { en: __k("People melted copper and tin together to make bronze."), ko: "" },
      wind: { en: __k("Horses pulled fast two-wheeled chariots."), ko: "" },
      light: { en: __k("Ziggurats were giant step-shaped temples in Mesopotamia."), ko: "" },
    },
    more: [
      { en: __k("The wheel was invented around this time."), ko: "" },
      { en: __k("People in Mesopotamia wrote on clay tablets with pointed sticks."), ko: "" },
      { en: __k("The first cities grew up beside big rivers."), ko: "" },
      { en: __k("Egyptians built huge pyramids for their kings."), ko: "" },
      { en: __k("Sailors traded copper and tin across the seas to make bronze."), ko: "" },
      { en: __k("Bronze tools were harder and sharper than stone tools."), ko: "" },
    ] },
  { id: "ancient", name: __k("Ancient World"), en: __k("Ancient World"), need: 0, after: "bronze", hp: 1.5, bal: 0.72, span: 1.1, tint: null, ground: "#a8d36a", dirt: "#e6d3a8", edge: "#8f8a7a", bg: true, towerArt: true, kidArt: false,
    ambient: { river: [[60, 470], [240, 560]] },
    paths: [[[-40, 360], [180, 360], [180, 170], [400, 170], [400, 430], [620, 430], [620, 265], [850, 265]],
      [[-40, 360], [180, 360], [180, 170], [400, 170], [620, 170], [620, 265], [850, 265]]],
    castle: { x: 860, y: 262 },
    pads: [[290, 265], [510, 300], [560, 228], [735, 360], [830, 375], [100, 450]],
    decor: [],
    towers: {
      fire: { name: __k("Catapult"), short: __k("Catapult"), ko: "", say: __k("Throws big rocks fast at one thief"), branches: { a: __k("Quick Catapult"), b: __k("Boulder Catapult") } },
      ice: { name: __k("Great Wall"), short: __k("Wall"), ko: "", say: __k("The wall slows down thieves nearby"), branches: { a: __k("Long Wall"), b: __k("Gate Trap") } },
      bolt: { name: __k("Sun Mirror"), short: __k("Mirror"), ko: "", say: __k("Sunlight bounces from thief to thief"), branches: { a: __k("Mirror Storm"), b: __k("Burning Beam") } },
      wind: { name: __k("War Elephant"), short: __k("Elephant"), ko: "", say: __k("Stomp! Pushes thieves back"), branches: { a: __k("Elephant Herd"), b: __k("Big Trumpet") } },
      light: { name: __k("Lighthouse"), short: __k("Lighthouse"), ko: "", say: __k("Its light reaches really far"), branches: { a: __k("Triple Beam"), b: __k("Sea Watch") } },
    },
    intro: { en: __k("Greece, Rome and China built big cities, roads and walls."), ko: "" },
    facts: {
      fire: { en: __k("Greeks and Romans used catapults to throw big rocks."), ko: "" },
      ice: { en: __k("China built the Great Wall to keep invaders out."), ko: "" },
      bolt: { en: __k("Archimedes was a Greek genius who studied mirrors and machines."), ko: "" },
      wind: { en: __k("Hannibal crossed the Alps with war elephants."), ko: "" },
      light: { en: __k("The Lighthouse of Alexandria was one of the Seven Wonders."), ko: "" },
    },
    more: [
      { en: __k("The first Olympic Games were held in ancient Greece."), ko: "" },
      { en: __k("Romans built straight stone roads across their land."), ko: "" },
      { en: __k("Paper was invented in ancient China."), ko: "" },
      { en: __k("Romans built arched aqueducts to carry water to cities."), ko: "" },
      { en: __k("Egyptians wrote with picture signs called hieroglyphs."), ko: "" },
      { en: __k("Greeks watched plays in big open-air theaters."), ko: "" },
    ] },
  { id: "medieval", name: __k("Middle Ages"), en: __k("Middle Ages"), need: 0, after: "ancient", hp: 1.6, bal: 1, span: 1.1, tint: null, ground: "#b9c85a", dirt: "#dcc79c", edge: "#8a7a62", bg: true, towerArt: true, kidArt: false, arrow: true,
    ambient: {},
    paths: [[[-40, 300], [230, 300], [230, 410], [430, 410], [430, 190], [640, 190], [640, 400], [785, 400], [785, 265], [850, 265]],
      [[-40, 300], [230, 300], [230, 190], [430, 190], [640, 190], [640, 400], [785, 400], [785, 265], [850, 265]]],
    castle: { x: 860, y: 262 },
    pads: [[330, 300], [535, 285], [130, 385], [535, 395], [712, 300], [330, 105], [735, 190]],
    decor: [],
    towers: {
      fire: { name: __k("Giant Crossbow"), short: __k("Crossbow"), ko: "", say: __k("Shoots big bolts fast at one thief"), branches: { a: __k("Rapid Crossbow"), b: __k("Iron Bolt") } },
      ice: { name: __k("Moat Gate"), short: __k("Moat"), ko: "", say: __k("Moat water slows down thieves nearby"), branches: { a: __k("Wide Moat"), b: __k("Muddy Moat") } },
      bolt: { name: __k("Bell Tower"), short: __k("Bell"), ko: "", say: __k("Ding-dong! The sound jumps from thief to thief"), branches: { a: __k("Many Bells"), b: __k("Great Bell") } },
      wind: { name: __k("Windmill"), short: __k("Windmill"), ko: "", say: __k("Whoosh! Blows thieves back"), branches: { a: __k("Wide Sails"), b: __k("Storm Sails") } },
      light: { name: __k("Trebuchet"), short: __k("Trebuchet"), ko: "", say: __k("Throws stones really far"), branches: { a: __k("Triple Stones"), b: __k("Long Arm") } },
    },
    intro: { en: __k("Kings and knights built strong stone castles with deep moats."), ko: "" },
    facts: {
      fire: { en: __k("A crossbow could be held ready to shoot while the archer took aim."), ko: "" },
      ice: { en: __k("Many castles had a moat, a wide ditch often filled with water."), ko: "" },
      bolt: { en: __k("Town bells told everyone the time and warned of danger."), ko: "" },
      wind: { en: __k("Windmills used the wind to grind grain into flour."), ko: "" },
      light: { en: __k("A trebuchet used a heavy weight to swing its long arm."), ko: "" },
    },
    more: [
      { en: __k("Castle stairs were often spirals inside the towers."), ko: "" },
      { en: __k("Before printing, many books were copied by hand."), ko: "" },
      { en: __k("Goryeo printed books with movable metal type."), ko: "" },
      { en: __k("Knights painted signs on their shields so friends knew them."), ko: "" },
      { en: __k("Blacksmiths heated iron until it glowed, then hammered it."), ko: "" },
      { en: __k("Drawbridges could be pulled up to keep a castle safe."), ko: "" },
    ] },
];
export const MAP_IDS = MAPS.map(m => m.id);
export const ERAS = [
  { id: "stone", en: __k("Stone Age"), ko: "", icon: "🪨", map: "stone" },
  { id: "bronze", en: __k("Bronze Age"), ko: "", icon: "🛡️", map: "bronze" },
  { id: "ancient", en: __k("Ancient World"), ko: "", icon: "🏛️", map: "ancient" },
  { id: "castle", en: __k("Middle Ages"), ko: "", icon: "🏰", map: "medieval" },
];
export const STAR_GOAL = 3, OPEN_WINS = 3;
export const eraCleared = (save, mapId) => { const m = (save.maps || {})[mapId] || {}; return (m.stars || 0) >= STAR_GOAL || (m.wins || 0) >= OPEN_WINS; };
export const booksFor3 = cakeMax => Math.ceil(cakeMax * 0.8);
export function eraGoal(save) {
  let i = 0;
  while (i < ERAS.length && ERAS[i].map && eraCleared(save, ERAS[i].map)) i++;
  const cur = ERAS[i], prev = ERAS[i - 1];
  if (cur && cur.map) { const mm = save.maps[cur.map] || {}; return { at: i, kind: "stars", era: cur, next: ERAS[i + 1] || null, stars: mm.stars || 0, wins: mm.wins || 0, winsLeft: Math.max(0, OPEN_WINS - (mm.wins || 0)) }; }
  return { at: i, kind: "soon", era: cur || null, done: prev || null };
}
export const mapOf = id => MAPS.find(m => m.id === id) || MAPS[0];
export const openMaps = wins => MAPS.filter(m => !m.after && wins >= m.need).map(m => m.id);
export const openMapsOf = save => MAPS.filter(m => (save.wins || 0) >= m.need && (!m.after || eraCleared(save, m.after))).map(m => m.id);
const BASE_NAMES = {};
export function setEra(mapId) {
  const m = mapOf(mapId);
  for (const k of TOWER_IDS) {
    const T = TOWERS[k], b = BASE_NAMES[k] || (BASE_NAMES[k] = { name: T.name, short: T.short, say: T.say, a: T.branches.a.name, b: T.branches.b.name });
    const o = (m.towers || {})[k] || {};
    T.name = o.name || b.name; T.short = o.short || b.short; T.say = o.say || b.say; T.ko = o.ko || null;
    T.branches.a.name = (o.branches || {}).a || b.a; T.branches.b.name = (o.branches || {}).b || b.b;
  }
}
const PATH_CACHE = new Map();
export function mapPaths(map) {
  let o = PATH_CACHE.get(map.id);
  if (!o) {
    const paths = map.paths.map((p, i) => ({ ...makePath(p), pace: makePath(p).len / map.walk[i] })), cuts = paths.map(p => shortcut(p, map.cut)), a = map.paths[0][0], end = map.paths[0][map.paths[0].length - 1];
    o = { paths, cuts, fly: makePath([[a[0], a[1] - 30], [end[0], end[1] - 10]]) };
    PATH_CACHE.set(map.id, o);
  }
  return o;
}
export function padCoverage(map, padIdx, range) {
  const { paths, fly } = mapPaths(map), [x, y] = map.pads[padIdx];
  let g = 0; for (const p of paths) g += coverage(p, x, y, range);
  return { ground: g / paths.length, air: coverage(fly, x, y, range) };
}
function lowestOf(state, kind) {
  let best = null;
  for (const t of state.towers) if (t.kind === kind && t.lv < MAX_LV && (!best || t.lv < best.lv)) best = t;
  return best;
}
export function cardOptions(state, { rare = false } = {}) {
  const out = [], owned = new Set(state.towers.map(t => t.kind));
  for (const kind of TOWER_IDS) {
    const t = lowestOf(state, kind);
    if (t) out.push({ type: "up", kind, pad: t.pad, from: t.lv, lv: t.lv + 1, branch: t.branch || null, rarity: t.lv + 1 >= 3 ? 2 : 1 });
    if (!owned.has(kind) && state.freePads > 0) out.push({ type: "new", kind, lv: 1, rarity: 1 });
    if (rare && t && t.lv <= MAX_LV - 2) out.push({ type: "legend", kind, pad: t.pad, from: t.lv, lv: t.lv + 2, branch: t.branch || null, rarity: 3 });
  }
  out.push({ type: "spell", id: "haste", rarity: 1 });
  out.push({ type: "cake", id: "cake", rarity: 1 });
  return out;
}
export const cardKey = c => c.type + ":" + (c.kind || c.id);
export const needsBranch = c => (c.type === "up" || c.type === "legend") && c.from < 3 && c.lv >= 3 && !c.branch;
export function cardScore(c, state) {
  if (c.type === "legend") return 100;
  if (c.type === "up") return 80 - c.from * 6;
  if (c.type === "new") return state.towers.length < 3 ? 85 : 50;
  if (c.type === "cake") return state.cake <= state.cakeMax / 2 ? 75 : state.cake < state.cakeMax ? 30 : 10;
  return 40;
}
export function drawCards(state, { count = 3, low = false, rare = false, recommend = false, rng = Math.random } = {}) {
  const pool = cardOptions(state, { rare: rare && !low }).filter(c => !low || c.type !== "legend");
  const picked = [], has = c => picked.some(p => cardKey(p) === cardKey(c) || (p.kind && p.kind === c.kind));
  const take = c => { if (c && !has(c) && picked.length < count) picked.push(c); };
  if (rare && !low) take(pool.find(c => c.type === "legend"));
  const ups = pool.filter(c => c.type === "up");
  if (ups.length) take(ups[Math.floor(rng() * ups.length)]);
  const weight = c => c.type === "up" ? 3 : c.type === "new" ? 2 : c.type === "spell" ? 1.2 : c.type === "cake" ? (state.cake < state.cakeMax ? 1.2 : 0.4) : 0;
  let rest = pool.filter(c => c.type !== "legend");
  while (picked.length < count) {
    rest = rest.filter(c => !has(c));
    if (!rest.length) break;
    let sum = 0; for (const c of rest) sum += weight(c);
    let r = rng() * sum, ch = rest[rest.length - 1];
    for (const c of rest) { r -= weight(c); if (r <= 0) { ch = c; break; } }
    take(ch);
  }
  if (recommend && picked.length) {
    let best = 0; picked.forEach((c, i) => { if (cardScore(c, state) > cardScore(picked[best], state)) best = i; });
    picked[best] = Object.assign({}, picked[best], { recommend: true });
  }
  return picked;
}
export function cardText(c) {
  const T = TOWERS[c.kind];
  if (c.type === "up") return { name: T.name, tag: __k("Lv ") + c.lv, say: c.lv === 3 && !c.branch ? __k("Lv 3! Pick how it changes") : upgradeGain(c.kind, c.lv, c.branch) };
  if (c.type === "legend") return { name: T.name, tag: __k("Legend Lv ") + c.lv, say: __k("Two levels at once!") };
  if (c.type === "new") return { name: T.name, tag: __k("New tower!"), say: __k("Builds free on an empty stone") };
  if (c.type === "spell") return { name: __k("Quick Spell"), tag: __k("Special spell"), say: __k("All towers shoot faster next wave") };
  return { name: __k("Bake Pizza"), tag: __k("Pizza"), say: "+" + CAKE_CARD + __k(" pizza slices") };
}
export function gainText(c, branch) {
  const T = TOWERS[c.kind];
  if (c.type === "up" || c.type === "legend") {
    const br = c.branch || branch || "a";
    if (c.from < 3 && c.lv >= 3) return T.name + __k(" Lv ") + c.lv + __k("! Turns into ") + T.branches[br].name;
    return towerName(c.kind, c.lv, br) + __k(" Lv ") + c.lv + "! " + upgradeGain(c.kind, c.lv, br);
  }
  if (c.type === "new") return __k("Ta-da! A new ") + T.name + "!";
  if (c.type === "spell") return __k("Quick Spell! All towers shoot faster");
  return "+" + CAKE_CARD + __k(" pizza slices!");
}
export const BADGES = [
  { id: "gems20", need: 10, name: __k("+20 starting gems") },
  { id: "freeTower", need: 30, name: __k("First tower free") },
  { id: "cake1", need: 60, name: __k("+1 pizza slice") },
  { id: "gems40", need: 100, name: __k("+40 more starting gems") },
];
export const openBadges = solved => BADGES.filter(b => solved >= b.need).map(b => b.id);
export function starsFor(result, cakeLeft, cakeMax) {
  if (result !== "win") return 0;
  const k = cakeLeft / Math.max(1, cakeMax);
  return k >= 0.8 ? 3 : k >= 0.4 ? 2 : 1;
}
export const SAVE_KEY = "ages_save_v1", WIZ_KEY = "ages_wizard_v1", SOUND_KEY = "ages_sound_v1";
export function defaultSave() {
  const maps = {}; for (const m of MAPS) maps[m.id] = { stars: 0, wins: 0 };
  const monsters = {}; for (const k of MONSTER_IDS) monsters[k] = 0;
  const towers = {}; for (const k of TOWER_IDS) towers[k] = 0;
  const branches = {}; for (const k of TOWER_IDS) { branches[k + ":a"] = 0; branches[k + ":b"] = 0; }
  const best = {}; for (const p of PILOTS) best[p.kid] = { wave: 0, solved: 0, runs: 0, wins: 0 };
  return { v: 1, wins: 0, solved: 0, maps, monsters, towers, branches, best, map: "stone" };
}
const nat = v => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, 1e7) : 0; };
export function normalizeSave(raw) {
  let o = raw;
  if (typeof o === "string") { try { o = JSON.parse(o); } catch (_) { o = null; } }
  const s = defaultSave();
  if (!o || typeof o !== "object" || Array.isArray(o)) return s;
  s.wins = nat(o.wins); s.solved = nat(o.solved);
  if (o.maps && typeof o.maps === "object") for (const m of MAPS) { const v = o.maps[m.id]; if (v && typeof v === "object") s.maps[m.id] = { stars: Math.min(3, nat(v.stars)), wins: nat(v.wins) }; }
  for (const key of ["monsters", "towers", "branches"]) if (o[key] && typeof o[key] === "object") for (const k in s[key]) s[key][k] = nat(o[key][k]);
  if (o.best && typeof o.best === "object") for (const p of PILOTS) {
    const b = o.best[p.kid]; if (!b || typeof b !== "object") continue;
    s.best[p.kid] = { wave: Math.min(WAVES, nat(b.wave)), solved: nat(b.solved), runs: nat(b.runs), wins: nat(b.wins) };
  }
  s.map = openMapsOf(s).includes(o.map) ? o.map : "stone";
  return s;
}
export function applyRun(save, run) {
  const s = normalizeSave(save), before = JSON.parse(JSON.stringify(s));
  const win = run.result === "win";
  if (win) s.wins++;
  s.solved = nat(s.solved + nat(run.solved));
  const m = s.maps[run.map];
  const stars = starsFor(run.result, run.cake, run.cakeMax);
  if (m) { m.stars = Math.max(m.stars, stars); if (win) m.wins++; }
  if (run.dex) for (const k of MONSTER_IDS) s.monsters[k] = nat(s.monsters[k] + nat(run.dex[k]));
  if (run.towersUsed) for (const k of run.towersUsed) if (k in s.towers) s.towers[k]++;
  if (run.branchesUsed) for (const k of run.branchesUsed) if (k in s.branches) s.branches[k]++;
  const b = s.best[run.kid];
  if (b) { b.wave = Math.max(b.wave, Math.min(WAVES, nat(run.wave))); b.solved = Math.max(b.solved, nat(run.solved)); b.runs++; if (win) b.wins++; }
  const maps0 = openMapsOf(before), maps1 = openMapsOf(s), badges0 = openBadges(before.solved), badges1 = openBadges(s.solved);
  return {
    save: s, stars, newStars: m ? Math.max(0, stars - before.maps[run.map].stars) : 0,
    newMaps: maps1.filter(x => !maps0.includes(x)),
    newBadges: badges1.filter(x => !badges0.includes(x)),
    newMonsters: MONSTER_IDS.filter(k => !before.monsters[k] && s.monsters[k]),
    newTowers: TOWER_IDS.filter(k => !before.towers[k] && s.towers[k]),
    newBranches: Object.keys(s.branches).filter(k => !before.branches[k] && s.branches[k]),
  };
}

/* ---------- winding roads ---------- */
const WIND = 34, WAVE = 128, CLEAR = 62;   // how far to the side, how long one bend left and right is, how near a tower stone a road may come
export function windRoads(roads, pads) {
  const on = (q, a, b) => distToSeg(q[0], q[1], a[0], a[1], b[0], b[1]) < 1;
  const all = roads.flat(), runs = new Map();
  // A straight stretch between two corners, bent first to one side or to the other. The roads share the stretches where they are one.
  const run = (a, b) => {
    const key = a + ">" + b;
    if (!runs.has(key)) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
      const n = len < 60 ? 0 : Math.max(1, Math.round(len / WAVE * 2)), at = (s, off) => [a[0] + ux * s - uy * off, a[1] + uy * s + ux * off];
      const ways = [1, -1].map(side => {
        const size = Array.from({ length: n }, (_, h) => {
          for (let k = WIND; k > 0; k -= 2) {
            const top = at((h + 0.5) * len / n, (h % 2 ? -k : k) * side);
            if (pads.every(p => Math.hypot(p[0] - top[0], p[1] - top[1]) >= CLEAR)) return (h % 2 ? -k : k) * side;
          }
          return 0;
        });
        const turn = k => Math.atan((k || 0) * Math.PI * n / len), dir = Math.atan2(uy, ux);
        return { size, from: dir + turn(size[0]), to: dir - turn(size[n - 1]), flat: size.filter(k => Math.abs(k) < WIND / 2).length };
      });
      runs.set(key, { len, n, at, ways, way: 0 });
    }
    return runs.get(key);
  };
  const lines = roads.map(road => {
    // Corners of the other road count too.
    const pts = road.flatMap((a, i) => {
      const b = road[i + 1]; if (!b) return [a];
      const far = q => Math.hypot(q[0] - a[0], q[1] - a[1]), end = far(b);
      const mid = [...new Map(all.filter(q => on(q, a, b) && far(q) > 1 && far(q) < end - 1).map(q => [q.join(), q])).values()].sort((p, q) => far(p) - far(q));
      return [a, ...mid];
    });
    return pts.slice(1).map((b, i) => run(pts[i], b));
  });
  // Choose the sides that bend most and turn least sharply at the corners.
  const cost = () => {
    let sum = 0;
    for (const line of lines) line.forEach((r, i) => {
      const w = r.ways[r.way], next = line[i + 1]; sum += w.flat * 3;
      if (next) { const d = next.ways[next.way].from - w.to; sum += Math.atan2(Math.sin(d), Math.cos(d)) ** 4; }
    });
    return sum;
  };
  const list = [...runs.values()];
  for (let low = cost(), better = true; better;) {
    better = false;
    for (const r of list) for (const o of list) {
      const was = [r.way, o.way];
      r.way ^= 1; if (o !== r) o.way ^= 1;
      const c = cost();
      if (c < low - 1e-9) { low = c; better = true; } else [r.way, o.way] = was;
    }
  }
  return lines.map(line => {
    const out = [];
    line.forEach((r, i) => {
      const size = r.ways[r.way].size, steps = Math.max(1, Math.round(r.len / 6));
      for (let j = i ? 1 : 0; j <= steps; j++) {
        const q = j / steps, h = Math.min(r.n - 1, Math.floor(q * r.n));
        out.push(r.at(q * r.len, r.n ? Math.abs(Math.sin(q * r.n * Math.PI)) * size[h] : 0));
      }
    });
    // Round every corner.
    const soft = out.map((p, i) => {
      let x = 0, y = 0, sum = 0; const r = Math.min(7, i, out.length - 1 - i);
      for (let d = -r; d <= r; d++) { const k = Math.exp(-d * d / 14); x += out[i + d][0] * k; y += out[i + d][1] * k; sum += k; }
      return [+(x / sum).toFixed(1), +(y / sum).toFixed(1)];
    });
    return soft.filter((_, i) => i % 2 === 0 || i === soft.length - 1);
  });
}
// Where each map's shortcut leaves the road and comes back. It passes between the tower stones.
const CUTS = { stone: [[480, 285], [690, 288]], bronze: [[421, 308], [590, 398]], ancient: [[202, 337], [424, 330]], medieval: [[666, 223], [788, 264]] };
// The road by way of the shortcut, or null if the shortcut is not on this road.
function shortcut(p, cut) {
  if (!cut) return null;
  const near = q => { let best = 0, low = Infinity; const at = {}; for (let s = 0; s <= p.len; s += 2) { pathPoint(p, s, at); const d = Math.hypot(at.x - q[0], at.y - q[1]); if (d < low) { low = d; best = s; } } return low < 30 ? best : -1; };
  const a = near(cut[0]), b = near(cut[1]);
  if (a < 0 || b < a) return null;
  const point = s => { const o = pathPoint(p, s); return [o.x, o.y]; }, ends = [point(a), point(b)];
  const pts = [...p.pts.filter((_, i) => p.cum[i] < a - 1), ...ends, ...p.pts.filter((_, i) => p.cum[i] > b + 1)];
  return { ...makePath(pts), pace: p.pace, ends };
}
for (const m of MAPS) { m.cut = CUTS[m.id]; m.walk = m.paths.map(p => makePath(p).len); m.paths = windRoads(m.paths, m.pads); }
