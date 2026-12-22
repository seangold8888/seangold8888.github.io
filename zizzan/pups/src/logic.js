import { L, T } from "./i18n.js?v=mxz51yad";
const TWIN = [[0, -8], [0, 8]];
const SHELL = [
  null,
  { name: L("콩알탄"), bullet: "pellet", guns: 0, every: 0.30, dmg: 1, shots: [[0, 0]] },
  { name: L("쌍둥이탄"), bullet: "pellet", guns: 2, every: 0.28, dmg: 1, shots: TWIN },
  { bullet: "pellet", guns: 2, every: 0.28, dmg: 1, shots: TWIN },
  { bullet: "candy", guns: 4, every: 0.22, dmg: 1, shots: TWIN },
  { bullet: "candy", guns: 4, every: 0.20, dmg: 1, shots: TWIN },
  { bullet: "candy", guns: 4, every: 0.18, dmg: 1, shots: TWIN },
  { bullet: "comet", guns: 4, helpers: 2, homing: 2, every: 0.18, dmg: 2, pierce: true, shots: TWIN },
  { bullet: "rainbow", guns: 4, helpers: 2, homing: 2, aura: true, every: 0.16, dmg: 3, pierce: true, beam: true, shots: TWIN },
];
export const FORK_MAIN = 3, FORK_SIDE = 6;
export const MAINS = {
  laser: { name: L("레이저"), say: L("쭉 뚫는 빛"), tiers: [
    { name: L("레이저 빔"), beams: [[0, 0]], w: 8, dps: 6, color: "pink" },
    { name: L("굵은 레이저"), beams: [[0, 0]], w: 14, dps: 10, color: "pink" },
    { name: L("쌍둥이 레이저"), beams: [[0, -14], [0, 14]], w: 10, dps: 9, color: "cyan" },
    { name: L("세 줄 레이저"), beams: [[-0.10, -16], [0, 0], [0.10, 16]], w: 10, dps: 10, color: "cyan" },
    { name: L("왕 레이저"), beams: [[-0.10, -16], [0, 0], [0.10, 16]], w: 14, dps: 14, color: "gold" },
    { name: L("무지개 레이저"), beams: [[-0.12, -18], [0, 0], [0.12, 18]], w: 18, dps: 24, color: "rainbow" },
  ] },
  missile: { name: L("미사일"), say: L("따라가서 펑!"), tiers: [
    { name: L("꼬마 미사일"), n: 2, dmg: 2, every: 0.9, splash: 34 },
    { name: L("펑펑 미사일"), n: 2, dmg: 3, every: 0.8, splash: 40 },
    { name: L("미사일 넷"), n: 4, dmg: 3, every: 0.8, splash: 40 },
    { name: L("미사일 떼"), n: 4, dmg: 4, every: 0.7, splash: 46 },
    { name: L("왕 미사일"), n: 4, dmg: 6, every: 0.7, splash: 54 },
    { name: L("미사일 폭풍"), n: 6, dmg: 6, every: 0.6, splash: 60 },
  ] },
  bolt: { name: L("번개"), say: L("옆 적까지 찌릿"), tiers: [
    { name: L("찌릿 번개"), dmg: 2, chain: 2, every: 0.5 },
    { name: L("번쩍 번개"), dmg: 3, chain: 2, every: 0.45 },
    { name: L("세 갈래 번개"), dmg: 3, chain: 3, every: 0.36 },
    { name: L("천둥 번개"), dmg: 4, chain: 3, every: 0.30 },
    { name: L("왕 번개"), dmg: 6, chain: 4, every: 0.38 },
    { name: L("번개 폭풍"), dmg: 8, chain: 5, every: 0.38 },
  ] },
};
export const SIDES = {
  orb: { name: L("빙글 구슬"), say: L("몸을 지켜요"), tiers: [{ n: 2, dmg: 2, cd: 0.25 }, { n: 3, dmg: 3, cd: 0.25 }, { n: 4, dmg: 4, cd: 0.25 }] },
  bomb: { name: L("쾅 폭탄"), say: L("한꺼번에 쾅!"), tiers: [{ dmg: 6, every: 1.6, r: 70 }, { dmg: 12, every: 1.4, r: 80 }, { dmg: 18, every: 1.2, r: 90 }] },
  boom: { name: L("부메랑"), say: L("갔다가 돌아와요"), tiers: [{ n: 1, dmg: 2, every: 1.2 }, { n: 2, dmg: 2.5, every: 1.1 }, { n: 2, dmg: 4, every: 1.1 }] },
};
export const MAIN_IDS = Object.keys(MAINS), SIDE_IDS = Object.keys(SIDES);
export const MAX_WEAPON = SHELL.length - 1;
const clampLevel = level => Math.min(MAX_WEAPON, Math.max(1, level | 0));
export function weapon(level, path = {}) {
  const lv = clampLevel(level), shell = SHELL[lv];
  const w = Object.assign({ level: lv }, shell);
  if (lv >= FORK_MAIN) {
    const id = MAINS[path.main] ? path.main : MAIN_IDS[0], tier = MAINS[id].tiers[lv - FORK_MAIN];
    w.main = id; w.name = tier.name; w[id] = tier;
  }
  if (lv >= FORK_SIDE) {
    const id = SIDES[path.side] ? path.side : SIDE_IDS[0];
    w.side = id; w.sideName = SIDES[id].name; w[id] = SIDES[id].tiers[lv - FORK_SIDE];
  }
  return w;
}
export const weaponLabel = (level, path) => { const w = weapon(level, path); return T.wlabel(w.level, w.name, w.sideName); };
export const forkAt = level => (level === FORK_MAIN ? "main" : level === FORK_SIDE ? "side" : null);
export function dps(level, path) {
  const w = weapon(level, path);
  let v = w.dmg * w.shots.length / w.every + (w.homing ? w.homing * w.dmg / w.every * 0.5 : 0);
  if (w.laser) v += w.laser.beams.length * w.laser.dps;
  if (w.missile) v += w.missile.n * w.missile.dmg / w.missile.every * 1.25;
  if (w.bolt) v += w.bolt.dmg * (1 + (w.bolt.chain - 1) * 0.6) / w.bolt.every;
  if (w.orb) v += w.orb.n * w.orb.dmg / w.orb.cd * 0.35;
  if (w.bomb) v += w.bomb.dmg / w.bomb.every * 1.5;
  if (w.boom) v += w.boom.n * w.boom.dmg * 3 / w.boom.every;
  return v;
}
export const allPaths = () => MAIN_IDS.flatMap(main => SIDE_IDS.map(side => ({ main, side })));
export function playerYRange(fh) {
  const max = Math.round(fh - 56), min = Math.min(max - 60, Math.max(140, Math.round(fh * 0.45)));
  return { min, max, home: Math.min(max, Math.max(min, Math.round(fh * 0.8))) };
}
export const enemyHp = wave => 2 + Math.floor(wave * 1.1 + wave * wave * 0.03);
export const bossHp = wave => 40 + wave * 8;
export const enemySpeed = wave => 56 + Math.min(84, wave * 3.5);
export const SHIELD_LEVELS = [3, 6, 8];
export const METEOR_FROM = 5;
export const BOSS_STAY = 26;
export const isBossWave = wave => wave > 0 && wave % 6 === 0;
export const BOSSES = [{ id: "boss", name: L("먹구름 대장") }, { id: "snowking", name: L("눈보라 대왕") }, { id: "typhoon", name: L("태풍 대장") }];
export const bossOf = (wave, list = BOSSES) => list[(Math.max(1, Math.round(wave / 6)) - 1) % list.length];
export const PILOT_TUNING = [
  { speed: 1.15, hp: 1.3, meteorFrom: 3, hearts: 3, magnet: 90 },
  { speed: 1.0, hp: 1.0, meteorFrom: 5, hearts: 3, magnet: 90 },
  { speed: 0.92, hp: 0.9, meteorFrom: 6, hearts: 3, magnet: 100 },
  { speed: 0.68, hp: 0.55, meteorFrom: Infinity, hearts: 4, magnet: 150 },
];
export const tuning = pilot => PILOT_TUNING[pilot] || PILOT_TUNING[1];
export const TRAILS = [
  { id: "spark", name: L("반짝이"), icon: "✨", need: 0 },
  { id: "heart", name: L("하트"), icon: "♥", need: 5 },
  { id: "star", name: L("별"), icon: "★", need: 12 },
  { id: "flower", name: L("꽃"), icon: "✿", need: 25 },
  { id: "note", name: L("음표"), icon: "♪", need: 40 },
  { id: "rainbow", name: L("무지개"), icon: "🌈", need: 60 },
];
export const unlockedTrails = stars => TRAILS.filter(t => stars >= t.need).length;
export const hasGift = wave => wave === 1 || wave % 2 === 0;
const COLS = 5;
export function formation(wave, rng = Math.random, tune = PILOT_TUNING[1], bosses = BOSSES) {
  if (isBossWave(wave)) return [{ kind: "boss", who: bossOf(wave, bosses).id, x: 0.5, delay: 0 }];
  const out = [], roll = rng(), pick = roll < 0.5 ? 0 : roll < 0.67 ? 1 : roll < 0.84 ? 2 : 3, col = i => (i + 0.5) / COLS;
  if (pick === 0) {
    const gap = Math.floor(rng() * COLS);
    for (let i = 0; i < COLS; i++) if (i !== gap) out.push({ kind: "cloud", x: col(i), delay: 0 });
  } else if (pick === 1) {
    [[2, 0], [1, 0.45], [3, 0.45], [0, 0.9], [4, 0.9]].forEach(([c, d]) => out.push({ kind: "cloud", x: col(c), delay: d }));
  } else if (pick === 2) {
    for (let i = 0; i < 6; i++) out.push({ kind: "zig", x: col(i % 2 ? 3 : 1), delay: i * 0.5 });
  } else {
    for (let i = 0; i < 3; i++) { out.push({ kind: "cloud", x: col(0), delay: i * 0.5 }); out.push({ kind: "cloud", x: col(4), delay: i * 0.5 }); }
  }
  if (wave >= 4 && rng() < 0.5) out.push({ kind: "bolt", x: 0.15 + rng() * 0.7, delay: 1.2 });
  if (wave >= 3 && rng() < 0.4) out.push({ kind: "tornado", x: 0.15 + rng() * 0.7, delay: 1.0 });
  if (wave >= 7 && rng() < 0.38) out.push({ kind: "hail", x: 0.3 + rng() * 0.4, delay: 0.5 });
  if (wave >= tune.meteorFrom && rng() < 0.45) out.push({ kind: "meteor", x: 0.5, delay: 1.6 });
  if (hasGift(wave)) out.push({ kind: "gift", x: 0.2 + rng() * 0.6, delay: 0.8 });
  const intro = wave === 1 ? "zig" : wave === 2 ? "tornado" : wave === 3 ? "hail" : null;
  if (intro && !out.some(e => e.kind === intro)) {
    const candidate = out.find(e => e.kind === "cloud") || out.find(e => e.kind === "zig");
    if (candidate) { candidate.kind = intro; candidate.delay = Math.max(1.2, candidate.delay); candidate.intro = true; }
  }
  return out;
}
export const POWER_HP = { k: 0.18, boss: 12, tau: 30 };
export function chaseHpDps(cur, target, dt, tau = POWER_HP.tau) {
  if (!(cur > 0) || !(target > cur) || !(tau > 0)) return target;
  return cur + (target - cur) * (1 - Math.exp(-Math.max(0, dt) / tau));
}
export const GATE_TRICKLE = { every: 2.8, littleEvery: 3.8, first: 1.6, hpK: 0.5, speedK: 0.75, max: 3, maxLittle: 2, stun: 0.7 };
export function gateHazard({ shield = 0, little = false, wrongBubble = false } = {}) {
  if (shield > 0) return "shield";
  return wrongBubble || little ? "stun" : "heart";
}
