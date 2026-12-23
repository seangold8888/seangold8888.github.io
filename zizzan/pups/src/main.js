import { dps, weapon, weaponLabel, forkAt, MAINS, SIDES, MAIN_IDS, SIDE_IDS, playerYRange, MAX_WEAPON, enemyHp, bossHp, enemySpeed, formation, isBossWave, BOSS_STAY, SHIELD_LEVELS, bossOf, tuning, TRAILS, unlockedTrails, POWER_HP, chaseHpDps, GATE_TRICKLE, gateHazard } from "./logic.js?v=my0ih28u";
import * as S from "./sfx.js?v=my0ih28u";
import * as FX from "./fx.js?v=my0ih28u";
import { EDITION } from "./edition.js?v=my0ih28u";
import { EN, LANG, L, T, nm as baseName, setLang, QUIZ_UI } from "./i18n.js?v=my0ih28u";
const $ = id => document.getElementById(id);
const canvas = $("sky"), ctx = canvas.getContext("2d", { alpha: false });
const flight = window.ZizzanFlight || null;
FX.init(ctx); FX.loadSheets("art/", 1); FX.loadUltArt("art/");
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => FX.prewarm(["#ffb627", "#ff5aa8", "#2fbfff", "#ff9ec4", "#ff7a9c", "#ffd95a", "#7dffb0", "#6fd3ff", "#fff6c8", "#fff2c0", "#ffb24a", "#ffcf5a", "#9fe8ff", "#8fe8ff", "#7fe8ff", "#ff9b3d", "#ffd23a", "#ff60aa", "#46d7ff", "#ffc83c", "#6fdcff", "#4fd0ff", "#ff7ab8", "#ffcc00", "#ff6a00", "#ffffff", "#ffe45c"], Object.values(SHOT_LOOK).map(l => [l.c, l.tl]).concat(RAINBOW4.map(c => [c, 92])))).catch(() => {});
let FW = 360;
let FH = 640, scale = 1, offX = 0, vw = 0, vh = 0, dpr = 1, bg = null, dprCap = 1.5;
const BEST_KEY = "plane_best_v1", SOUND_KEY = "plane_sound_v1", PILOT_KEY = "plane_pilot_v1", STAR_KEY = "plane_stars_v1", TRAIL_KEY = "plane_trail_v1", BEST_LV_KEY = "plane_bestlv_v1";
if (EN && window.GameQuiz && window.GameQuiz.configure) window.GameQuiz.configure({ textFor: p => (window.QuizEN && window.QuizEN.text(p)) || String(p.text).replace(/□/g, "?"), ui: QUIZ_UI });
if (EDITION.quizProfiles && window.GameQuiz && window.GameQuiz.configure) window.GameQuiz.configure({ profiles: EDITION.quizProfiles, voice: EDITION.shouts !== false, playPass: EDITION.playTimer !== false });
const CALM_KEY = "plane_calm_v1";
let calmUser = false; try { calmUser = localStorage.getItem(CALM_KEY) === "1"; } catch (_) {}
const AGE_KEY = "plane_age_v1", AGES = [5, 6, 7, 8, 9, 10];
let age = EDITION.defaultAge || 7;
try { const a = parseInt(localStorage.getItem(AGE_KEY), 10); if (AGES.includes(a)) age = a; } catch (_) {}
function applyAge() {
  if (!EDITION.agePick || !window.GameQuiz || !window.GameQuiz.configure) return;
  const id = "age" + age;
  window.GameQuiz.configure({ profiles: [{ id, name: EN ? "Player" : "플레이어", age }] });
  EDITION.pilots.forEach(p => { p.kid = id; });
  try { window.GameQuiz.setKid(id); } catch (_) {}
}
const TIER_KEY = "plane_tier_v1";
const TIERS = [
  { id: "rookie", en: "Rookie", ko: "루키", sub: "5-6", icon: "🐣", profile: { age: 6 }, gate: 46 },
  { id: "ace", en: "Ace", ko: "에이스", sub: "7-9", icon: "⭐", profile: { age: 8, start: 11, max: 14 }, gate: 64 },
  { id: "turbo", en: "Turbo", ko: "터보", sub: "10+", icon: "🔥", profile: { age: 10, start: 13, max: 16 }, gate: 72,
    fight: { speed: 1.1, hp: 1.15, meteorFrom: 4, gap: 0.9, wave0: 0, extra: true, fill: [1.2, 1.9] } },
];
let tier = 1; try { const t = parseInt(localStorage.getItem(TIER_KEY), 10); if (t >= 0 && t < TIERS.length) tier = t; } catch (_) {}
const young = () => !!EDITION.tiers && tier === 0;
function applyTier() {
  if (!applyTier.done) { applyTier.done = 1; document.body.classList.toggle("young", young()); }
  if (!EDITION.tiers || !window.GameQuiz || !window.GameQuiz.configure) return;
  const T0 = TIERS[tier];
  const zAge = window.ZIZZAN && tier === 1 ? +window.ZIZZAN.age : 0;
  const zTop = window.ZIZZAN && tier === 2 ? +window.ZIZZAN.age : 0;
  const zCB = window.ZIZZAN && window.ZPlacement?.band ? window.ZPlacement.band() : null;
  const zFit = zCB && tier === (zCB.age >= 10 ? 2 : zCB.age >= 7 ? 1 : 0) ? Object.assign(zAge === 7 || zAge === 8 ? { age: zAge } : {}, { start: zCB.start, max: zCB.top }) : zAge === 7 ? { age: 7, start: 3, max: 10 } : zAge === 8 ? { age: 8, start: 6, max: 14 } : zTop === 11 ? { max: 20 } : zTop >= 12 ? { max: 22 } : null;
  window.GameQuiz.configure({ profiles: [Object.assign({ id: T0.id, name: EN ? T0.en : T0.ko }, T0.profile, zFit)] });
  EDITION.pilots.forEach(p => { p.kid = T0.id; });
  try { window.GameQuiz.setKid(T0.id); } catch (_) {}
  gqInst = null;
}
let gqInst = null;
const quizInst = () => (gqInst || (gqInst = window.GameQuiz.forKid(PILOTS[pilot].kid)));
if (EDITION.tiers) applyTier(); else applyAge();
const PILOTS = EDITION.pilots;
const nm = o => (o?.nameEn && (window.ZIZZAN?.nicknames || {})[o.nameEn.toLowerCase()]) || baseName(o);
const PILOT_ART = new Set(PILOTS.map(p => p.art));
const BOSS_LIST = EDITION.bosses || undefined;
const bossInfo = who => (BOSS_LIST && BOSS_LIST.find(b => b.id === who)) || {};
const bossArt = who => bossInfo(who).art || who, bossAct = who => bossInfo(who).act || who;
const BOSS_EXTRA_ART = (BOSS_LIST || []).flatMap(b => [bossArt(b.id), ...(b.shot ? [b.shot] : []), ...(b.spill || [])]);
const tuneOf = i => (i === adoptIdx && adoptName === "Roni" ? 1 : PILOTS[i] && PILOTS[i].tune != null ? PILOTS[i].tune : i);
const ultOf = i => (PILOTS[i] && PILOTS[i].ult != null ? PILOTS[i].ult : i);
const beatenNow = () => { try { const t = JSON.parse(localStorage.getItem("plane_totals_v1") || "null"); return (t && Array.isArray(t.beaten)) ? t.beaten : []; } catch (_) { return []; } };
const ADOPT_KEY = "plane_adopt_v1";
let adoptName = "", adoptIdx = -1;
try { if (window.ZIZZAN) { const a = localStorage.getItem("zizzan:pack:v1:active"); let own = false; try { const m = JSON.parse(localStorage.getItem("zizzan:mypup:v1")); own = !!(m && m.pups && m.pups[+a]); } catch (_) {}
    if (a !== null && a !== "" && own) { adoptName = ["Olive", "Dough", "Roni", "Cheddar"][+a] || ""; adoptIdx = adoptName ? PILOTS.findIndex(p => p.nameEn === adoptName) : -1; } } } catch (_) {}
const pilotLocked = i => i !== adoptIdx && !!(PILOTS[i] && PILOTS[i].unlock && !beatenNow().includes(PILOTS[i].unlock));
let newPilotRun = null;
let pilot = EDITION.defaultPilot != null ? EDITION.defaultPilot : 1;
try { const saved = parseInt(localStorage.getItem(PILOT_KEY), 10); if (saved >= 0 && saved < PILOTS.length && !pilotLocked(saved)) pilot = saved; } catch (_) {}
try { if (adoptIdx >= 0) { const prev = localStorage.getItem(ADOPT_KEY); if (localStorage.getItem(PILOT_KEY) === null || (prev !== null && prev !== adoptName)) { pilot = adoptIdx; localStorage.setItem(PILOT_KEY, String(adoptIdx)); } if (prev !== adoptName) localStorage.setItem(ADOPT_KEY, adoptName); } } catch (_) {}
try { const k = window.GameQuiz && window.GameQuiz.currentKid(); const i = PILOTS.findIndex(p => p.kid === k); if (i >= 0 && !(PILOTS[pilot] && PILOTS[pilot].kid === k)) pilot = i; } catch (_) {}
let stars = 0, trail = 0, tune = tuning(tuneOf(pilot)), runStars = 0, starsAtStart = 0;
try { stars = Math.max(0, parseInt(localStorage.getItem(STAR_KEY) || "0", 10) || 0); const t = parseInt(localStorage.getItem(TRAIL_KEY), 10); if (t >= 0 && t < unlockedTrails(stars)) trail = t; } catch (_) {}
const ART = {}, WHITE = {};
let skyTile = null, skyY = 0;
function whiten(im) {
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const x = c.getContext("2d"); x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  return c;
}
const DARK = {};
function darken(im) { const c = whiten(im), x = c.getContext("2d"); x.globalCompositeOperation = "source-in"; x.fillStyle = "rgba(16,14,60,.78)"; x.fillRect(0, 0, c.width, c.height); return c; }
const EXTRA = EDITION.extraEnemies ? ["dryer", "cat"] : [];
const RIM = {}, RIM_ART = new Set([...EXTRA, "cloud", "zig", "bolt", "tornado", "hail", "baby", "acorn"]);
const FLASHY = new Set([...EXTRA, ...PILOT_ART, "cloud", "zig", "bolt", "gift", "boss", "tornado", "hail", "baby", "snowking", "typhoon", ...BOSS_EXTRA_ART]);
for (const n of new Set([...EXTRA, ...PILOT_ART, "cloud", "zig", "bolt", "gift", "boss", "star", "drop", "sky", "gun", "helper", "pellet", "candy", "comet", "rainbow", "pop", "meteor", "tornado", "hail", "baby", "flake", "snowking", "typhoon", "heart", ...BOSS_EXTRA_ART])) {
  const im = new Image();
  im.onload = () => { ART[n] = im; if (n === "sky") skyTile = null; else if (FLASHY.has(n)) WHITE[n] = whiten(im); if (PILOT_ART.has(n)) DARK[n] = darken(im); if (RIM_ART.has(n)) RIM[n] = darken(im); };
  im.src = "art/" + n + ".webp?v=" + (PILOT_ART.has(n) ? EDITION.pilotArtV : ["boss", "snowking", "typhoon", "squirrelboss"].includes(n) ? 1221 : 1);   // new boss art must not come from an old cache
}
// 12-21 대표님 "대장 소개 그림이 옛날거": the fight draws the new crowned cloud (skyline/king.png via flight.king); the intro card uses it too.
const ZZ_KING = new Image(); ZZ_KING.src = "skyline/king.png";
const ZZ_PILOT = new Image(); ZZ_PILOT.src = "skyline/pilot.png";
// 12-21 jagged lightning path (midpoint displacement); pushes points after (x1,y1) up to (x2,y2)
function zzJag(x1, y1, x2, y2, d, out) { if (d < 4) { out.push([x2, y2]); return; } const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * d, my = (y1 + y2) / 2 + (Math.random() - 0.5) * d; zzJag(x1, y1, mx, my, d / 2, out); zzJag(mx, my, x2, y2, d / 2, out); }   // the same 2x2 hero sheet the player plane uses (buddy pups)
function sprite(n, x, y, w, hit) {
  if (flight && n === "boss" && flight.king(ctx, x, y, w, hit)) return true;
  const im = ART[n]; if (!im) return false;
  if (hit) w *= 1.12;
  const h = w * im.height / im.width;
  if (!hit && RIM[n]) { const rw = w * 1.1, rh = h * 1.1; ctx.drawImage(RIM[n], x - rw / 2, y - rh / 2 + 1.5, rw, rh); }
  const own = hit && PILOT_ART.has(n);   // the pup glows over its own flying picture
  if (!own) ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
  if (hit && WHITE[n]) { const a = ctx.globalAlpha; ctx.globalAlpha = own ? a : a * .45; ctx.drawImage(WHITE[n], x - w / 2, y - h / 2, w, h); ctx.globalAlpha = a; }
  return true;
}
function prerender(size, draw) { const c = document.createElement("canvas"); c.width = c.height = size; draw(c.getContext("2d"), size / 2); return c; }
const bubble = prerender(184, (x, r) => {
  const g = x.createRadialGradient(r, r, r * 0.55, r, r, r - 3);
  g.addColorStop(0, "rgba(140,235,255,0)"); g.addColorStop(0.8, "rgba(140,235,255,.30)"); g.addColorStop(1, "rgba(235,255,255,.95)");
  x.fillStyle = g; x.beginPath(); x.arc(r, r, r - 3, 0, 7); x.fill();
  x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = 5; x.lineCap = "round"; x.beginPath(); x.arc(r, r, r * 0.74, 3.7, 4.5); x.stroke();
});
const aura = prerender(208, (x, r) => {
  const colors = ["#ff7a9c", "#ffb24a", "#ffe45c", "#7dffb0", "#6fd3ff", "#b9a2ff"];
  x.lineWidth = 9; x.lineCap = "round"; x.globalAlpha = 0.85;
  for (let i = 0; i < 12; i++) { x.strokeStyle = colors[i % 6]; x.beginPath(); x.arc(r, r, r - 8, i * Math.PI / 6 + 0.08, (i + 1) * Math.PI / 6 - 0.08); x.stroke(); }
});
function canvasOf(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; }
function beamTex(rgb) {
  return canvasOf(32, 4, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(" + rgb + ",0)"); g.addColorStop(0.28, "rgba(" + rgb + ",.55)"); g.addColorStop(0.42, "rgba(" + rgb + ",1)");
    g.addColorStop(0.5, "#ffffff"); g.addColorStop(0.58, "rgba(" + rgb + ",1)"); g.addColorStop(0.72, "rgba(" + rgb + ",.55)"); g.addColorStop(1, "rgba(" + rgb + ",0)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
}
const BEAM = {
  pink: beamTex("255,96,170"), cyan: beamTex("70,215,255"), gold: beamTex("255,200,60"),
  rainbow: canvasOf(32, 4, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0), cs = ["255,122,156", "255,178,74", "255,228,92", "255,255,255", "125,255,176", "111,211,255", "185,162,255"];
    cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), "rgba(" + c + "," + (i === 0 || i === cs.length - 1 ? 0.15 : 0.95) + ")"));
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }),
};
const RAINBOW4 = ["#ff7a9c", "#ffd95a", "#7dffb0", "#6fd3ff"];
const beamHex = { pink: "#ff60aa", cyan: "#46d7ff", gold: "#ffc83c", rainbow: "#ff9ec4" };
const STREAM = 2, WING_W = 0.5, SHOT_CAP = 120, WING_GUNS = [[-17, -6, 0], [17, -6, 0], [-25, -1, -0.05], [25, -1, 0.05]];
var volley = 0;
const SHOT_LOOK = { pellet: { c: "#ffb627", s: 17, tl: 70 }, candy: { c: "#ff5aa8", s: 21, tl: 74 }, comet: { c: "#2fbfff", s: 20, tl: 84 }, rainbow: { c: "#ff9ec4", s: 25, tl: 92 } };
const CREAM = "#fff6dc";
const missileTex = canvasOf(24, 56, (x) => {
  x.lineJoin = "round"; x.lineWidth = 3; x.strokeStyle = CREAM;
  x.fillStyle = "#4a6bd8"; x.beginPath(); x.moveTo(3, 46); x.lineTo(12, 36); x.lineTo(21, 46); x.lineTo(21, 52); x.lineTo(3, 52); x.closePath(); x.stroke(); x.fill();
  x.fillStyle = "#f4f6ff"; x.beginPath(); x.moveTo(12, 3); x.quadraticCurveTo(19, 12, 18, 22); x.lineTo(18, 46); x.lineTo(6, 46); x.lineTo(6, 22); x.quadraticCurveTo(5, 12, 12, 3); x.closePath(); x.stroke(); x.fill();
  x.fillStyle = "#ff5a6e"; x.beginPath(); x.moveTo(12, 4); x.quadraticCurveTo(17.5, 11, 17.6, 17); x.lineTo(6.4, 17); x.quadraticCurveTo(6.5, 11, 12, 4); x.fill();
  x.fillStyle = "#ffb24a"; x.fillRect(6, 28, 12, 4);
});
const bombTex = canvasOf(48, 52, (x) => {
  x.lineWidth = 4; x.strokeStyle = CREAM; x.fillStyle = "#ff8a3d";
  x.beginPath(); x.arc(24, 30, 18, 0, 7); x.stroke(); x.fill();
  x.fillStyle = "rgba(255,255,255,.35)"; x.beginPath(); x.arc(17, 23, 6, 0, 7); x.fill();
  x.fillStyle = "#6b6f9e"; x.fillRect(19, 8, 10, 6);
  x.strokeStyle = "#c9a26b"; x.lineWidth = 3; x.beginPath(); x.moveTo(24, 8); x.quadraticCurveTo(28, 2, 34, 4); x.stroke();
  x.fillStyle = "#ffe45c"; x.beginPath(); x.arc(35, 4, 4, 0, 7); x.fill();
});
const boomTex = canvasOf(48, 48, (x) => {
  x.lineJoin = "round"; x.lineCap = "round";
  const path = () => { x.beginPath(); x.moveTo(6, 40); x.quadraticCurveTo(10, 8, 42, 8); x.quadraticCurveTo(20, 16, 16, 42); x.closePath(); };
  path(); x.lineWidth = 6; x.strokeStyle = CREAM; x.stroke();
  path(); x.fillStyle = "#ff9b3d"; x.fill();
  x.strokeStyle = "#ffe08a"; x.lineWidth = 3; x.beginPath(); x.moveTo(13, 34); x.quadraticCurveTo(16, 16, 34, 12); x.stroke();
});
const orbTex = prerender(40, (x, r) => {
  const g = x.createRadialGradient(r, r, 2, r, r, r);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, "rgba(150,240,255,1)"); g.addColorStop(0.62, "rgba(90,170,255,.55)"); g.addColorStop(1, "rgba(90,170,255,0)");
  x.fillStyle = g; x.beginPath(); x.arc(r, r, r, 0, 7); x.fill();
});
const skyTinted = {};
function sky(tint) {
  const im = ART.sky; if (!im) return null;
  if (!skyTile) {
    for (const k in skyTinted) delete skyTinted[k];
    const w = Math.max(1, Math.round(FW * scale * dpr)), h = Math.round(w * im.height / im.width);
    skyTile = document.createElement("canvas"); skyTile.width = w; skyTile.height = h * 2;
    const x = skyTile.getContext("2d"); x.drawImage(im, 0, 0, w, h); x.translate(0, h * 2); x.scale(1, -1); x.drawImage(im, 0, 0, w, h);
  }
  if (!tint) return skyTile;
  let t = skyTinted[tint];
  if (!t) { t = skyTinted[tint] = document.createElement("canvas"); t.width = skyTile.width; t.height = skyTile.height; const x = t.getContext("2d"); x.drawImage(skyTile, 0, 0); x.fillStyle = "rgba(15,35,80," + tint + ")"; x.fillRect(0, 0, t.width, t.height); }
  return t;
}
let soundOn = true;
try { soundOn = localStorage.getItem(SOUND_KEY) !== "0"; } catch (_) {}
S.setEnabled(soundOn);
function audio() { S.unlock(); }
for (const ev of ["pointerdown", "touchend", "keydown", "click"]) addEventListener(ev, audio, { capture: true, passive: true });
addEventListener("pointerdown", () => { if (mode === "start" && EDITION.voiceGuide) setTimeout(() => S.guide("start", 1), 250); }, { passive: true });
const sfx = {
  pop: () => S.play("pop"),
  star: () => S.play("star"),
  no: () => S.play("wrong"),
  hit: () => S.play("playerHit"),
  boss: () => S.play("bossWarn"),
  zap: () => S.play("bolt", level),
  boom: () => S.play("bomb", level),
  kill: big => S.play(big ? "bigPop" : "pop", level),
  warn: () => S.play("warn"),
};
const GameQuiz = window.GameQuiz;
let mode = "start";
let demo = false, demoY = 0, demoT = 0, demoAimT = 0;
let player, bullets, enemies, drops, rain, sparks, clouds, pops, rings, warns, smoke, zaps, bombs, booms;
let over = 0, level, hearts, dist, wave, queue, waveGap, fireT, solved, firstTries, shield, shake, banner, bannerT, halfStep, flash = 0, trailT = 0, clock = 0, bannerBig = false;
let path = {}, missileT = 0, boltT = 0, bombT = 0, boomT = 0, boomSide = 1, orbAng = 0, yr = null;
let spill = [];
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
let wCache = null, wKey = "";
let wLv = -1, wMain, wSide;
function W() { if (level !== wLv || path.main !== wMain || path.side !== wSide) { wLv = level; wMain = path.main; wSide = path.side; wCache = weapon(level, path); } return wCache; }
function reset() {
  flight?.reset();
  player = { x: FW / 2, y: yr.home, tx: FW / 2, ty: yr.home, inv: 0, tilt: 0 };
  bullets = []; enemies = []; drops = []; rain = []; sparks = []; pops = []; rings = []; warns = []; smoke = []; zaps = []; bombs = []; booms = []; spill = []; snacks = []; flyers = []; pizzaTold = false; fillT = 0.3; snackT = 2.5; flash = 0;
  tune = tuning(tuneOf(pilot)); runStars = 0; starsAtStart = stars;
  flightTier = tier === 2 && beatenNow().length < 4 ? 1 : tier;
  { const TF = fightOf(); if (TF) tune = Object.assign({}, tune, { speed: tune.speed * TF.speed, hp: tune.hp * TF.hp, meteorFrom: Math.min(tune.meteorFrom, TF.meteorFrom) }); }
  level = 1; hearts = tune.hearts; bumps = 0; dist = 0; wave = (fightOf() && fightOf().wave0) || 0; queue = []; waveGap = 1.2; fireT = 0;
  path = {}; missileT = 0; boltT = 0; bombT = 1; boomT = 0.5; ultAt = -1; ultMini = false; gauge = 0; ultStar = null; ultQueued = false; ultTries = 0; ultEarned = 0; FX.reset();
  zone = 0; runDone = []; runIds = []; runBeat = []; runCombo = 0; if (!demo) { S.guideReset(["start"]); setTimeout(() => say2("star", 1), 3600); }
  gate = null; gqInst = null; newPilotRun = null; hpDps = 0; trickleT = 0;
  stealth = null; stealthEarned = 0; droneT = 0; over = 0; solved = 0; firstTries = 0; shield = 0; shake = 0; banner = ""; bannerT = 0; halfStep = 0; quizCool = 0; gateWait = 0;
  if (!demo) drops.push({ x: FW / 2, y: yr.home - 300, vy: 70, t: 0, first: true });
  hud();
}
function hud() {
  $("hearts").textContent = (shield ? "🛡" : "") + "♥".repeat(Math.max(0, hearts)) + "♡".repeat(Math.max(0, tune.hearts - hearts));
  const full = weaponLabel(level, path), w = W();
  const plus = over ? " ⚡+" + over : "";
  const wn = weapon(level, path); $("weaponName").textContent = (innerWidth < 520 ? (EN ? "Lv" + level + " " + (wn.name.length > 12 ? wn.name.replace(/ Laser$/, "") : wn.name) : T.wlabel(level, wn.name)) : full) + plus;
  $("weaponName").title = full;
  $("pips").innerHTML = Array.from({ length: MAX_WEAPON }, (_, i) => '<i class="' + (i < level ? "on" : "") + '"></i>').join("");
  $("dist").textContent = Math.floor(dist) + "m";
}
function say(text, big) { banner = text; bannerT = big ? 2.4 : 1.8; bannerBig = !!big; }
function resize() {
  vw = Math.max(1, innerWidth); vh = Math.max(1, innerHeight);
  dpr = Math.min(devicePixelRatio || 1, dprCap);
  canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
  const land = vw > vh * 0.9;
  let fieldPx;
  const PF = EDITION.padField || { h: 620, maxW: 860 };
  if (land) { scale = vh / PF.h; FW = Math.round(clamp(vw / scale, 360, PF.maxW)); fieldPx = FW * scale; }
  else { FW = 360; fieldPx = Math.min(vw, vh * 360 / 640); scale = fieldPx / FW; }
  offX = (vw - fieldPx) / 2; FH = vh / scale;
  if (player) { player.tx = clamp(player.tx, 30, FW - 30); player.x = clamp(player.x, 30, FW - 30); }
  FX.setField(FW, FH);
  try {
    const hb = document.querySelector(".hud").getBoundingClientRect().bottom; FX.setHud(Math.max(0, hb / scale)); hudBottom = Math.max(0, hb / scale);
    const g = $("ultBar"); g.style.top = Math.round(hb + 36) + "px";     g.style.left = Math.round(offX + 8) + "px";
  } catch (_) {}
  if (player) hud();
  const oldYr = yr; yr = playerYRange(FH);
  if (player && oldYr) { const f = clamp((player.ty - oldYr.min) / Math.max(1, oldYr.max - oldYr.min), 0, 1); player.ty = player.y = yr.min + f * (yr.max - yr.min); }
  if (flight && gate) {
    const prevY = gate.row[0].y, prevStart = gate.startY;
    flight.layout(gate, FW, FH, hudY(), enemies.some(e => e.kind === "boss"));
    resetSteering(gate);
    const progress = gate.still ? 0 : clamp((prevY - prevStart) / Math.max(1, gate.room), 0, 1);
    gate.room = FH + 50 - gate.startY;
    gate.row.forEach((d, i) => { d.x = FW * (0.2 + i * 0.3); d.y = gate.startY + progress * gate.room; });
    grab = null;
  }
  skyTile = null;
  bg = document.createElement("canvas"); bg.width = canvas.width; bg.height = canvas.height;
  const b = bg.getContext("2d"), g = b.createLinearGradient(0, 0, 0, bg.height);
  g.addColorStop(0, "#131f5c"); g.addColorStop(0.55, "#3b5fc4"); g.addColorStop(1, "#8fd0f4");
  b.fillStyle = g; b.fillRect(0, 0, bg.width, bg.height);
  b.fillStyle = "rgba(8,12,40,.38)";
  b.fillRect(0, 0, offX * dpr, bg.height); b.fillRect((offX + fieldPx) * dpr, 0, bg.width, bg.height);
  clouds = Array.from({ length: 9 }, () => ({ x: rnd(0, FW), y: rnd(0, FH), r: rnd(22, 46), v: rnd(18, 46) }));
}
let grab = null;
const toField = clientX => (clientX - offX) / scale, toFieldY = clientY => clientY / scale;
$("flightBoard").addEventListener("pointerdown", e => { if (!e.isPrimary) { grab = null; if (gate) resetSteering(gate); return; } if (e.target !== canvas) e.preventDefault(); audio(); if (mode !== "play") return; grab = { id: e.pointerId, dx: player.tx - toField(e.clientX), dy: player.ty - toFieldY(e.clientY) };
  if (flight && gate && !demo && e.isPrimary && e.button === 0) {
    const x = toField(e.clientX), y = toFieldY(e.clientY);
    const target = gate.row.find(d => !d.dead && Math.hypot(d.x - x, d.y - y) <= gate.radius + 3);
    if (target) grab.tap = { target, x: e.clientX, y: e.clientY, at: performance.now() };
  }
});
$("flightBoard").addEventListener("pointermove", e => {
  if (mode !== "play" || !grab || grab.id !== e.pointerId) return;
  if (grab.tap && Math.hypot(e.clientX - grab.tap.x, e.clientY - grab.tap.y) > 12) grab.tap = null;
  if (gate && !demo && e.pointerType === "touch" && window.visualViewport?.scale > 1.01) return;
  player.tx = clamp(toField(e.clientX) + grab.dx, 30, FW - 30);
  player.ty = clamp(toFieldY(e.clientY) + grab.dy, yr.min, yr.max);
  if (flight && gate && !demo && !grab.tap && Math.hypot(player.tx - gate.originX, player.ty - gate.originY) >= 8) gate.steered = true;
});
const release = e => { if (grab && (!e || grab.id === e.pointerId)) grab = null; };
$("flightBoard").addEventListener("pointerup", e => {
  const tap = grab && grab.id === e.pointerId && grab.tap;
  release(e);
  if (tap && mode === "play" && gate && gate.row.includes(tap.target) && !tap.target.dead &&
      (gate.still || performance.now() - tap.at < 420) && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) <= 12) {
    chooseBubble(tap.target);
  }
}); $("flightBoard").addEventListener("pointercancel", e => { if (gate && grab?.id === e.pointerId) resetSteering(gate); release(e); });
addEventListener("blur", () => { release(); for (const k in keys) keys[k] = false; });
const keys = {};
addEventListener("keydown", e => {
  keys[e.key] = true;
  if (flight && gate && !demo && mode === 'play' && !e.repeat && !e.isComposing && !e.altKey && !e.ctrlKey && !e.metaKey && !e.target?.closest?.('input, textarea, select, [contenteditable]')) {
    if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|[wasd])$/i.test(e.key)) gate.steered = true;
    if (/^[123]$/.test(e.key)) {
      const bubble = gate.row[Number(e.key) - 1];
      e.preventDefault();
      if (bubble && !bubble.dead) chooseBubble(bubble);
      return;
    }
  }
  if (e.repeat || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || !guard || !guard.panel.contains(document.activeElement) || performance.now() < guard.armAt) return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= guard.buttons.length) { e.preventDefault(); guard.onPick(guard.buttons[n - 1], n - 1); }
});
addEventListener("keyup", e => { keys[e.key] = false; });
const LOCK_MS = 700;
let guard = null;
function armChoices(panel, buttons, onPick) {
  if (guard && guard.panel !== panel) guard.panel.classList.remove("locked");
  const g = guard = { armAt: performance.now() + LOCK_MS, buttons, onPick, panel, down: null };
  panel.classList.add("locked");
  panel.setAttribute("aria-labelledby", "forkTitle");
  buttons[0]?.focus({preventScroll:true});
  setTimeout(() => { if (guard === g) panel.classList.remove("locked"); }, LOCK_MS);
  buttons.forEach((b, i) => {
    b.setAttribute("aria-keyshortcuts", String(i+1));
    b.addEventListener("keydown", e => {
      if ((e.key === "Enter" || e.key === " ") && (e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || performance.now() < g.armAt)) e.preventDefault();
    });
    b.addEventListener("pointerdown", e => { g.down = guard === g && performance.now() >= g.armAt ? { b, id: e.pointerId } : null; });
    b.addEventListener("pointerup", e => {
      const d = g.down; g.down = null;
      if (guard !== g || !d || d.b !== b || d.id !== e.pointerId || performance.now() < g.armAt) return;
      const at = document.elementFromPoint(e.clientX, e.clientY);
      if (at && !b.contains(at)) return;
      onPick(b, i);
    });
    b.addEventListener("pointercancel", () => { g.down = null; });
    b.addEventListener("click", e => {
      if (e.detail === 0 && guard === g && !b.disabled && performance.now() >= g.armAt) onPick(b, i);
    });
  });
}
function disarm() { if (guard) guard.panel.classList.remove("locked"); guard = null; }
function bossBar(e) {
  const w = 160, h = 14, x = Math.max(8, Math.min(FW - w - 8, e.x - w / 2)), y = e.y + 86, k = Math.max(0, e.hp / e.max);
  ctx.fillStyle = "rgba(20,14,50,.75)"; ctx.beginPath(); ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 10); ctx.fill();
  ctx.fillStyle = k > 0.34 ? "#ff5f8a" : "#ffb02e"; ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * k), h, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 10); ctx.stroke();
}
let flightTier = tier;
function fightOf() { return EDITION.tiers && !demo && flightTier === 2 ? TIERS[tier].fight || null : null; }
function startWave() {
  if (demo && wave >= DEMO_LAST_WAVE) { wave = 1; demoWeapon(); }
  wave++;
  queue = formation(wave, Math.random, tune, BOSS_LIST).map(f => Object.assign({}, f));
  if (!demo && wave <= 1 && !isBossWave(wave)) { let k = 0; queue = queue.filter(f => f.kind === "gift" || (k++ % 3) !== 1); }
  if (EXTRA.length && !isBossWave(wave)) {
    if (wave >= 3 && Math.random() < 0.45) queue.push({ kind: "dryer", x: 0.2 + Math.random() * 0.6, delay: 0.7 });
    if (EDITION.zones && zone === 3) queue.push({ kind: "dryer", x: 0.25 + Math.random() * 0.2, delay: 0.4 }, { kind: "dryer", x: 0.55 + Math.random() * 0.2, delay: 1.6 });
    if (wave >= 5 && Math.random() < 0.35) queue.push({ kind: "cat", x: Math.random() < 0.5 ? 0 : 1, delay: 1.4 });
    if (FW > 560) { const add = []; for (const f of queue) if (f.kind === "cloud" || f.kind === "zig") add.push(Object.assign({}, f, { x: Math.min(0.97, f.x + 0.1), delay: f.delay + 0.3 })); queue.push(...add); }
    if (fightOf() && fightOf().extra) {
      if (wave >= 3) queue.push({ kind: "zig", x: 0.2 + Math.random() * 0.25, delay: 0.9 }, { kind: "zig", x: 0.55 + Math.random() * 0.25, delay: 1.3 });
      if (wave >= 4) { const gap = Math.floor(Math.random() * 5); for (let i = 0; i < 5; i++) if (i !== gap) queue.push({ kind: "cloud", x: (i + 0.5) / 5, delay: 1.8 }); }
      if (wave >= 3 && Math.random() < 0.4) queue.push({ kind: "dryer", x: 0.2 + Math.random() * 0.6, delay: 2.4 });
    }
    if (wave >= 6 && Math.random() < 0.5) { const gap = Math.floor(Math.random() * 5); for (let i = 0; i < 5; i++) if (i !== gap) queue.push({ kind: "cloud", x: (i + 0.5) / 5, delay: 2.2 }); }
  }
  if (!demo && BOSS_LIST && wave === 6 * BOSS_LIST.length + 1 && FX.zoneBanner) FX.zoneBanner(EN ? "ROUND 2!" : "2회전!", storyTxt("round2") || (EN ? "Bosses are back, stronger!" : "대장들이 더 세져서 돌아왔어요!"), "#ff9ec4");
  if (isBossWave(wave)) { const bo = bossOf(wave, BOSS_LIST); say2("boss", 9, 0.5); FX.bossIntro(nm(bo), flight && bossArt(bo.id) === "boss" && ZZ_KING.naturalWidth ? ZZ_KING : ART[bossArt(bo.id)], EN ? bo.lineEn : bo.line); sfx.boss(); S.play("bossRumble"); setTimeout(() => S.shout("boss"), 1100); addGauge(ULT_RULES.gaugeBossIntro); }
}
function spawn(f) {
  const x = 26 + f.x * (FW - 52), hp = Math.max(1, Math.round(enemyHp(wave) * tune.hp), powerHp(POWER_HP.k)), speed = enemySpeed(wave) * tune.speed;
  if (f.kind === "boss") { const bh = Math.max(Math.round(bossHp(wave) * tune.hp), bossPowerHp(POWER_HP.boss)); enemies.push({ kind: "boss", who: f.who || "boss", x: FW / 2, y: spawnY() - 40, r: 54, hp: bh, max: bh, vy: 110, t: 0, shot: 1.5 }); }
  else if (f.kind === "tornado") enemies.push({ kind: "tornado", x, y: spawnY(), r: 19, hp, max: hp, vy: speed * 0.85, vx: (Math.random() < 0.5 ? -1 : 1) * 105 * tune.speed, t: 0 });
  else if (f.kind === "hail") { const hh = Math.ceil(hp * 2.5); enemies.push({ kind: "hail", x, y: spawnY() - 4, r: 27, hp: hh, max: hh, vy: speed * 0.6, t: rnd(0, 6) }); }
  else if (f.kind === "gift") enemies.push({ kind: "gift", x, y: spawnY(), r: 20, hp: Math.max(1, Math.ceil(hp * 0.5)), max: Math.max(1, Math.ceil(hp * 0.5)), vy: 62, t: rnd(0, 6) });
  else if (f.kind === "meteor") { warns.push({ x: Math.min(FW - 24, Math.max(24, player.x)), t: 1.2 }); sfx.warn(); }
  else if (f.kind === "zig") enemies.push({ kind: "zig", x, y: spawnY(), r: 20, hp, max: hp, vy: speed * 1.2, t: 0, bx: x });
  else if (f.kind === "dryer") { const dh = Math.ceil(hp * 1.4); enemies.push({ kind: "dryer", x, y: spawnY(), r: 22, hp: dh, max: dh, vy: speed * 0.9, t: 0, stopY: FH * rnd(0.22, 0.34), ph: 0, hold: 0 }); }
  else if (f.kind === "cat") { const ch = Math.ceil(hp * 1.6), dir = f.x < 0.5 ? 1 : -1, cy = FH * rnd(0.2, 0.32); enemies.push({ kind: "cat", x: dir > 0 ? -40 : FW + 40, y: cy, by: cy, r: 24, hp: ch, max: ch, vy: 0, vx: dir * 95 * tune.speed, t: 0 }); }
  else if (f.kind === "bolt") enemies.push({ kind: "bolt", x, y: spawnY(), r: 16, hp: Math.ceil(hp * 0.6), max: Math.ceil(hp * 0.6), vy: 150, t: 0 });
  else enemies.push({ kind: "cloud", x, y: spawnY(), r: 24, hp, max: hp, vy: speed, t: rnd(0, 6) });
  if (f.intro) { const e = enemies[enemies.length - 1]; e.hp = e.max = hp; e.vy = Math.min(e.vy, speed); e.intro = true; }
}
function burst(x, y, color, n = 8) {
  for (let i = 0; i < n && sparks.length < 90; i++) sparks.push({ x, y, vx: rnd(-120, 120), vy: rnd(-140, 80), life: rnd(0.25, 0.55), color });
}
const SQ = { wind: 0.55, every: 1.8, fanV: 100, spread: 0.3, aimMax: 0.6, bigV: 85, bigWarn: 0.75, splitV: 105, splitA: 0.55 };
const sqLater = () => wave > 6 * ((BOSS_LIST && BOSS_LIST.length) || 3);
function squirrelThrow(e) {
  const art = bossInfo(e.who).shot || "acorn", x0 = e.x, y0 = e.y + 40;
  e.throwN = (e.throwN || 0) + 1;
  FX.ring(x0, y0, 70, "#ffd36b", 0.35, 6); S.play("pop");
  if (e.throwN % 3 === 0) { if (rain.length < 30) rain.push({ x: x0, y: y0, vx: 0, vy: SQ.bigV * tune.speed, art, big: true, rot: 0, spin: 3, burstY: Math.max(y0 + 90, FH * 0.42) }); return; }
  const n = sqLater() ? 5 : 3, sp = n === 5 ? SQ.spread * 0.8 : SQ.spread, v = SQ.fanV * tune.speed;
  const a = Math.PI / 2 + clamp(Math.atan2(player.y - y0, player.x - x0) - Math.PI / 2, -SQ.aimMax, SQ.aimMax);
  for (let i = 0; i < n && rain.length < 30; i++) { const ai = a + (i - (n - 1) / 2) * sp; rain.push({ x: x0, y: y0, vx: Math.cos(ai) * v, vy: Math.sin(ai) * v, art, rot: rnd(0, 6), spin: (Math.random() < 0.5 ? -1 : 1) * rnd(5, 8) }); }
}
function acornSplit(r) {
  r.dead = true; S.play("bigPop"); FX.ring(r.x, r.y, 90, "#ffb24a", 0.4, 7); FX.sparkleBurst(r.x, r.y, 10, ["#ffd36b", "#c98a4a", "#ffffff"]);
  for (const k of [-1, 0, 1]) if (rain.length < 30) { const a = Math.PI / 2 + k * SQ.splitA, v = SQ.splitV * tune.speed; rain.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, art: r.art, rot: rnd(0, 6), spin: k * 7 || 6 }); }
}
function squirrelSpill(who, x, y) {
  const arts = bossInfo(who).spill || ["gift"], y0 = Math.max(y, hudBottom + 90);
  for (let i = 0; i < 8; i++) spill.push({ x: x + rnd(-24, 24), y: y0 + rnd(-8, 12), vx: rnd(-150, 150), vy: rnd(-230, -90), rot: rnd(0, 6), spin: rnd(-5, 5), w: rnd(28, 38), t: 0, life: rnd(1.4, 1.8), delay: 0.45 + i * 0.05, art: arts[i % arts.length], fx: i === 0 });
  for (const k of [-1, 1]) drops.push({ x: clamp(x + k * 50, 30, FW - 30), y: y + 10, vy: 70, t: 0 });
}
function updSpill(dt) {
  for (const s of spill) {
    if (s.delay > 0) { if ((s.delay -= dt) > 0) continue; if (s.fx) { FX.sparkleBurst(s.x, s.y, 24); FX.ring(s.x, s.y, 200, "#ffd95a", 0.6, 10); FX.callout(L("간식을 되찾았어요!"), 5, "#ffe45c", 1.8); S.play("pop"); } }
    s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 480 * dt; s.rot += s.spin * dt;
    if (s.x < 18 || s.x > FW - 18) { s.x = clamp(s.x, 18, FW - 18); s.vx = -s.vx * 0.8; }
    if (!s.hop && s.vy > 0 && s.y > FH * 0.58) { s.hop = true; s.vy = -s.vy * 0.42; s.spin = -s.spin; }
  }
  spill = spill.filter(s => s.t < s.life && s.y < FH + 40);
}
function drawAcorn(r) {
  const w = r.big ? 40 : 24, warn = r.warn > 0, blink = warn && Math.floor(r.warn * 10) % 2 === 1;
  if (warn) {
    const k = 1 - r.warn / SQ.bigWarn;
    ctx.save(); ctx.strokeStyle = "rgba(255,90,90,.8)"; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.setLineDash([6, 7]); ctx.beginPath();
    for (const s of [-1, 0, 1]) { const a = Math.PI / 2 + s * SQ.splitA; ctx.moveTo(r.x + Math.cos(a) * 28, r.y + Math.sin(a) * 28); ctx.lineTo(r.x + Math.cos(a) * 96, r.y + Math.sin(a) * 96); }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(255,244,190," + (0.95 - k * 0.5).toFixed(2) + ")"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(r.x, r.y, 52 - k * 26, 0, 7); ctx.stroke(); ctx.restore();
  }
  ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(warn ? Math.sin(r.warn * 40) * 0.35 : r.rot || 0);
  if (warn) { const s = 1 + (1 - r.warn / SQ.bigWarn) * 0.25; ctx.scale(s, s); }
  if (!sprite(r.art, 0, 0, w, blink)) { ctx.fillStyle = blink ? "#ffffff" : "#b8783a"; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.4, w * 0.5, 0, 0, 7); ctx.fill(); }
  ctx.restore();
}
let quiz = null, quizCool = 0, gateWait = 0;
function openQuiz() {
  if (EDITION.quizGates && GameQuiz && GameQuiz.forKid) return openGate();
  say2("quiz", 1);
  mode = "quiz"; grab = null; S.gate(true);
  const nextFork = forkAt(level + 1);
  const title = level >= MAX_WEAPON ? (over >= 10 ? L("맞히면 별 보너스!") : L("맞히면 파워 업! 공격 +15%"))
    : nextFork === "main" ? L("맞히면 새 무기를 골라요! ") + MAIN_IDS.map(id => MAINS[id].name).join(" · ")
    : nextFork === "side" ? L("맞히면 곁무기를 골라요! ") + SIDE_IDS.map(id => SIDES[id].name).join(" · ")
    : L("맞히면 무기가 세져요 → ") + weapon(level + 1, path).name;
  if (!GameQuiz) { quiz = { firstTry: true }; const r = solve(true, null); resume(r.msg, r.leveled, r.fork); return; }
  quiz = { firstTry: true };
  let outcome = null;
  GameQuiz.ask({
    kid: PILOTS[pilot].kid, title, voice: false,
    pace: warmPace(),
    theme: { top: 62, bg: "rgb(12,18,58)", accent: "#ffd95a" },
    onWrong: () => sfx.no(),
    onCorrect: r => { outcome = solve(r.firstTry, r.growth); return outcome.msg; },
    onDone: () => { if (mode !== "quiz" || !outcome) return; resume(outcome.msg, outcome.leveled, outcome.fork); },
  });
}
let gate = null;
function warmPace() { const older = EDITION.tiers ? tier >= 1 : age >= 7; return solved < 2 && !older ? "quick" : undefined; }
function littleKid() {
  if (EDITION.tiers) return tier === 0;
  const GQ = window.GameQuiz, k = GQ && GQ.kidById && PILOTS[pilot] ? GQ.kidById(PILOTS[pilot].kid) : null;
  return k && k.age > 0 ? k.age <= 6 : age <= 6;
}
function gateHidden(e) { return !!gate && e.kind !== "boss" && e.y < gate.qy; }
function gateBump(from, wrongBubble) {
  const c = gateHazard({ shield, little: littleKid(), wrongBubble });
  if (c === "shield") { shield--; player.inv = Math.max(player.inv, 1.0); S.play("shieldBreak"); if (!wrongBubble) FX.callout(L("보호막이 막아 줬어요"), 6, "#9ff0ff", 1.4, true); hud(); return c; }
  if (c !== "stun") return c;
  player.stun = GATE_TRICKLE.stun; player.inv = Math.max(player.inv, 1.0);
  player.kbx = (player.x < from ? -1 : 1) * 170; player.kby = 230;
  shake = Math.max(shake || 0, 0.25); FX.shake(0.2); S.play("bossHit");
  if (!wrongBubble) FX.callout(EN ? "Bonk! Dizzy pup!" : "쿵! 어지러워요!", 5, "#ffb3b3", 1.0, true);
  return c;
}
function gateTrickle(dt) {
  if (enemies.some(e => e.kind === "boss")) return;
  const little = littleKid();
  if ((trickleT -= dt) > 0) return;
  if (enemies.filter(e => e.trickle && !e.dead).length >= (little ? GATE_TRICKLE.maxLittle : GATE_TRICKLE.max)) { trickleT = 0.5; return; }
  trickleT = little ? GATE_TRICKLE.littleEvery : GATE_TRICKLE.every;
  spawn({ kind: "cloud", x: rnd(0.06, 0.94) });
  const e = enemies[enemies.length - 1], hp = Math.max(1, Math.round(enemyHp(wave) * tune.hp * GATE_TRICKLE.hpK));
  e.trickle = true; e.hp = e.max = hp; e.vy *= GATE_TRICKLE.speedK;
}
var trickleT = 0;
function openGate(pace, ult) {
  if (FX.clearBanner) FX.clearBanner();
  const q = quizInst(), p = q.next({ pace: pace || warmPace(), recall: !demo && !ult && !!flight?.recall?.() });
  const promptText = (EN && window.QuizEN && (() => { try { return window.QuizEN.text(p); } catch (_) { return null; } })()) || String(p.text).replace(/□/g, "?");
  const text = window.ZMathHint?.display?.(promptText) ?? promptText;
  const nextFork = forkAt(level + 1);
  const title = ult ? L("어려운 문제! 맞히면 필살기!") : level >= MAX_WEAPON ? L("맞히면 별 보너스!") : nextFork ? (nextFork === "main" ? L("맞히면 새 무기를 골라요! ").trim() : L("맞히면 곁무기를 골라요! ").trim()) : L("맞히면 무기가 세져요 → ") + weapon(level + 1, path).name;
  const lines = wrapGate(text, FW < 400 ? 24 : 34);
  const GQ = window.GameQuiz, kid = GQ && GQ.kidById ? GQ.kidById(PILOTS[pilot].kid) : null;
  const pic = GQ && GQ.picTokens && kid ? GQ.picTokens(text, kid.age) : null;
  gate = { p, q, text, lines, title, pic, t: 0, first: true, rows: 0, row: [], speed: (EDITION.tiers ? TIERS[flightTier].gate : 58), hint: littleKid(), ult: !!ult, at: performance.now() };
  clearShots(); say2("quiz", 1); S.play("star");
  if (!demo) {
    const g = gate;
    g.resetSteering = () => resetSteering(g);
    g.activate = d => { if (gate === g && mode === "play" && !demo && g.row.includes(d) && !d.dead) chooseBubble(d); };
    g.readTimer = setTimeout(() => {
      if (gate !== g || mode !== "play" || g.readTimer == null) return;
      g.readTimer = null; window.ZZRead?.say(text);
    }, 900);
  }
   gateWait = 0; trickleT = GATE_TRICKLE.first;
  spawnGateRow();
}
function resetSteering(g) { g.steered = false; g.originX = player.tx; g.originY = player.ty; }
function spawnGateRow() {
  resetSteering(gate);
  const g = gate, lanes = [0.2, 0.5, 0.8].map(f => f * FW), y0 = hudY() + 152 + g.lines.length * 30 + (g.pic ? PIC_H : 0);
  if (!g.qy) g.qy = y0 + 40;
  if (flight) {
    flight.layout(g, FW, FH, hudY(), enemies.some(e => e.kind === "boss"));
    g.room = FH + 50 - g.startY;
  }
  g.rows++; if (g.rows > 1) g.speed *= 0.82;
  g.row = g.p.choices.map((v, i) => ({ x: lanes[i], y: flight ? g.startY : y0, v, ok: Number(v) === Number(g.p.answer), dead: false, pop: 0 }));
}
function updGate(dt) {
  if (flight?.holdAnswers(gate)) return;
  const g = gate; g.t += dt;
  if (flight && g.retryTime > 0) g.retryTime -= dt;
  const go = g.t > 0.9;
  let alive = 0;
  for (const d of g.row) {
    if (d.dead) { d.pop += dt; continue; }
    if (go && !(g.retryTime > 0)) d.y += g.speed * dt * (d.y < player.y - 240 ? 2.2 : 1);
    alive++;
    if ((!flight || (g.steered && go && !(g.retryTime > 0))) && Math.abs(player.x - d.x) < 50 && Math.abs(player.y - d.y) < 46) {
      chooseBubble(d);
      if (!gate) return;
    }
  }
  if (!alive || g.row.every(d => d.dead || d.y > FH + 50)) {
    if (g.rows >= 2) { window.ZZRead?.hush(); flight?.miss(); gate = null; quizCool = 3; FX.callout(g.ult ? (EN ? "Super star comes back!" : "필살기 별이 다시 와요!") : EN ? "Next star, next try!" : "다음 별에서 또!", 5, "#cfd8ff", 1.4); return; }
    g.first = false; spawnGateRow();
  }
}
function chooseBubble(d) {
  tapped = true;
  const g = gate;
  if (!demo && !g.answered) {
    g.answered = true;
    g.growth = g.q.record(g.p, d.ok, { ms: performance.now() - g.at, pick: Number(d.v) });
  }
  if (d.ok) return passGate(d);
  d.dead = true; g.first = false; sfx.no(); FX.hit(d.x, d.y, "#ff6b6b", 3); const cost = gateBump(d.x, true); const hadCombo = FX.comboNow && FX.comboNow() >= 2; if (FX.breakCombo) FX.breakCombo(); shake = Math.max(shake || 0, 0.25);
  FX.callout(cost === "shield" ? (EN ? "Oops! Shield popped · pick another bubble!" : "앗! 보호막이 터졌어요 · 다른 방울로!") : hadCombo ? (EN ? "Oops! Combo lost · pick another bubble!" : "앗! 콤보가 끊겼어요 · 다른 방울로!") : (EN ? "Oops! Pick another bubble!" : "앗! 다른 방울로!"), 5, "#ffb3b3", 1.4, true);
  if (flight) { resetSteering(g); flight.retry(g, window.QuizEN, d.v); }
}
function passGate(d) {
  const g = gate; gate = null; window.ZZRead?.hush();
  if (FX.clearCallout) FX.clearCallout();
  const growth = g.growth;
  if (flight && !demo) {
    player.inv = Math.max(player.inv, 1.2);
    flight.reward(g, d, () => {
      const before = gauge;
      addGauge(20);
      return Math.round(gauge - before);
    });
  }
  FX.sparkleBurst(d.x, d.y, 26); FX.hit(d.x, d.y, "#7dffb0", 4);
  player.stun = 0;
  if (g.ult) return ultReward(g.first);
  quiz = { firstTry: g.first };
  const r = solve(g.first, growth);
  mode = "quiz";
  resume(r.msg, r.leveled, r.fork);
}
const PIC_H = 46;
function drawPic(toks, cx, cy, maxW) {
  const parts = toks.map(t => /^\d+$/.test(t) ? { n: +t } : t === "?" ? { q: 1 } : { o: t });
  let d = flight ? 16 : 13, gap = 3;
  const wOf = p => p.n != null ? Math.min(p.n, 5) * (d + gap) + 6 : p.q ? 36 : 22;
  let tw = parts.reduce((a, p) => a + wOf(p) + 6, -6);
  if (tw > maxW) { const k = maxW / tw; d *= k; gap *= k; tw = parts.reduce((a, p) => a + wOf(p) + 6, -6); }
  let x = cx - tw / 2;
  for (const p of parts) {
    const w = wOf(p);
    if (p.n != null) {
      const rows = p.n > 5 ? 2 : 1;
      for (let i = 0; i < p.n; i++) {
        const r = Math.floor(i / 5), c = i % 5, px = x + 3 + c * (d + gap) + d / 2, py = cy + (rows === 2 ? (r ? 1 : -1) * (d + gap) / 2 : 0);
        ctx.fillStyle = "#ffc531"; ctx.beginPath(); ctx.arc(px, py, d / 2, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.beginPath(); ctx.arc(px - d * 0.15, py - d * 0.15, d * 0.18, 0, 7); ctx.fill();
      }
    } else if (p.q) {
      ctx.setLineDash([5, 4]); ctx.strokeStyle = "#ffd95a"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, cy - 16, w, 32, 8) : ctx.rect(x, cy - 16, w, 32); ctx.stroke(); ctx.setLineDash([]);
      FX.label("?", x + w / 2, cy + 1, 22, "#ffd95a");
    } else FX.label(p.o, x + w / 2, cy + 1, 24, "#ffffff");
    x += w + 6;
  }
}
function wrapGate(t, n) { if (t.length <= n) return [t]; const out = []; let cur = ""; for (const w of t.split(" ")) { if ((cur + " " + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim(); } if (cur) out.push(cur); return out; }
function drawGate() {
  if (flight) return flight.question(ctx, gate, FW, drawPic, calmUser || FX.reduced());
  const g = gate, n = g.lines.length, big = n === 1 && g.text.length <= 18, fs = big ? 28 : 19, ty = hudY() + 74;
  const ph = 30 + n * (fs + 6) + (g.pic ? PIC_H : 0), pw = Math.min(FW - 20, 360);
  if (!g.pic) FX.label(g.title, FW / 2, ty - 6, 13, "#ffd95a");
  g.lines.forEach((ln, i) => {
    const y = ty + 18 + i * (fs + 6) + (big ? 14 : 0), toks = /^[\d\s+\-−×÷=?.,()]+$/.test(ln) ? ln.split(/\s+/).filter(Boolean) : null;
    if (!toks) { const k = clamp((g.t - i * 0.12) / 0.3, 0, 1), sc = 0.6 + 0.4 * (1 - Math.pow(1 - k, 3)) + (k < 1 ? Math.sin(k * Math.PI) * 0.12 : 0); if (k <= 0) return; ctx.save(); ctx.globalAlpha = k; ctx.translate(FW / 2, y); ctx.scale(sc, sc); FX.label(ln, 0, 0, fs, "#ffffff"); ctx.restore(); ctx.globalAlpha = 1; return; }
    let fz = big ? 48 : fs + 8; const tw0 = toks.reduce((a, t) => a + t.length * fz * 0.6 + 10, 0); if (tw0 > FW - 40) fz *= (FW - 40) / tw0;
    const wOf = t => t.length * fz * 0.6 + 10, tw = toks.reduce((a, t) => a + wOf(t), 0);
    let x = FW / 2 - tw / 2;
    toks.forEach((t, j) => {
      const w = wOf(t), k = clamp((g.t - j * 0.04) / 0.2, 0, 1); x += w;
      const pop = k < 1 ? 0.8 + 0.2 * k + Math.sin(k * Math.PI) * 0.18 : 1, idle = Math.sin(clock * 3 + j * 1.3) * 2;
      const q = t === "?", op = /^[+\-−×÷=]$/.test(t), sc = (q ? 1 + Math.sin(clock * 7) * 0.12 : 1) * pop;
      ctx.save(); ctx.translate(x - w / 2, y + idle); ctx.rotate(Math.sin(clock * 2 + j) * 0.04); ctx.scale(sc, sc);
      FX.label(t, 0, 0, op ? Math.round(fz * 0.85) : fz, q ? "#ffd95a" : op ? "#ff9ec4" : "#ffffff"); ctx.restore();
    });
  });
  if (g.pic) drawPic(g.pic, FW / 2, ty + 18 + n * (fs + 6) + PIC_H / 2 - 4, pw - 24);
  for (const d of g.row) {
    const near = !d.dead && Math.abs(player.x - d.x) < 90 && Math.abs(player.y - d.y) < 80;
    const a = d.dead ? Math.max(0, 1 - d.pop * 3) : near ? 0.8 : 1;     if (a <= 0) continue;
    const glow = g.hint && !g.first && d.ok ? 0.5 + 0.5 * Math.sin(clock * 8) : 0;
    ctx.globalAlpha = a;
    const r = 34 * (d.dead ? 1 + d.pop * 1.5 : 1);
    if (glow) ctx.drawImage(FX.glow("#7dffb0"), d.x - r * 2, d.y - r * 2, r * 4, r * 4);
    const ix = g.row.indexOf(d), wob = d.dead ? 0 : Math.sin(clock * 4 + ix * 2.1), bx = d.x, by = d.y + wob * 3, rx = r * (1 + wob * 0.04), ry = r * (1 - wob * 0.04);
    const gr = ctx.createRadialGradient(bx - r * 0.35, by - r * 0.4, r * 0.1, bx, by, r);
    if (d.dead) { gr.addColorStop(0, "#ff9aa2"); gr.addColorStop(1, "#b0303c"); } else if (g.ult) { gr.addColorStop(0, "#d9b8ff"); gr.addColorStop(0.55, "#8a3fd6"); gr.addColorStop(1, "#47157a"); }   else { gr.addColorStop(0, "#8fd0ff"); gr.addColorStop(0.55, "#3a6fe0"); gr.addColorStop(1, "#1d2f8c"); }
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(bx, by, rx, ry, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = d.dead ? "#ffb3b3" : glow ? "#7dffb0" : "#ffd95a"; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.beginPath(); ctx.ellipse(bx - r * 0.38, by - r * 0.45, r * 0.32, r * 0.16, -0.6, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(bx + r * 0.42, by + r * 0.4, r * 0.09, 0, 7); ctx.fill();
    if (!d.dead) for (let k = 0; k < 4; k++) { const an = clock * 1.8 + k * 1.571 + ix, sr = r + 9; FX.label("✦", bx + Math.cos(an) * sr, by + Math.sin(an) * sr * 0.9, 11, k % 2 ? "#fff6a8" : "#ffd95a"); }
    FX.label(String(d.v), bx, by + 1, String(d.v).length > 3 ? 22 : 32, "#ffffff");
    ctx.globalAlpha = 1;
  }
}
function drawIcon(x, id, s) {
  x.lineJoin = "round"; x.lineCap = "round";
  if (id === "laser") { x.drawImage(BEAM.pink, s / 2 - 16, 4, 32, s - 18); x.fillStyle = "#fff"; x.beginPath(); x.arc(s / 2, s - 14, 8, 0, 7); x.fill(); }
  else if (id === "missile") {
    for (const [cx, a] of [[s * 0.32, -0.25], [s * 0.68, 0.25]]) {
      x.fillStyle = "rgba(233,238,252,.7)"; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(cx - Math.sin(a) * (16 + i * 9), s * 0.55 + Math.cos(a) * (16 + i * 9), 4 + i * 2, 0, 7); x.fill(); }
      x.save(); x.translate(cx, s * 0.42); x.rotate(a); x.drawImage(missileTex, -10, -23, 20, 46); x.restore();
    }
  } else if (id === "bolt") {
    const pts = [[s * 0.5, s - 8], [s * 0.38, s * 0.7], [s * 0.6, s * 0.55], [s * 0.3, s * 0.32], [s * 0.55, s * 0.24], [s * 0.78, s * 0.12]];
    x.strokeStyle = "rgba(120,220,255,.6)"; x.lineWidth = 9; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke();
    x.strokeStyle = "#fff"; x.lineWidth = 3; x.stroke();
    x.fillStyle = "#b9a2ff"; for (const p of [pts[3], pts[5]]) { x.beginPath(); x.arc(p[0], p[1], 7, 0, 7); x.fill(); }
  } else if (id === "orb") {
    x.strokeStyle = "rgba(150,240,255,.5)"; x.lineWidth = 2; x.setLineDash([4, 5]); x.beginPath(); x.arc(s / 2, s / 2, s * 0.32, 0, 7); x.stroke(); x.setLineDash([]);
    x.fillStyle = "#fff"; x.beginPath(); x.arc(s / 2, s / 2, 7, 0, 7); x.fill();
    for (let i = 0; i < 3; i++) { const a = i * 2.094 - 0.5; x.drawImage(orbTex, s / 2 + Math.cos(a) * s * 0.32 - 13, s / 2 + Math.sin(a) * s * 0.32 - 13, 26, 26); }
  } else if (id === "bomb") {
    x.fillStyle = "#ffe45c"; for (let i = 0; i < 8; i++) { const a = i * 0.785; x.beginPath(); x.moveTo(s / 2, s / 2); x.lineTo(s / 2 + Math.cos(a - 0.18) * s * 0.48, s / 2 + Math.sin(a - 0.18) * s * 0.48); x.lineTo(s / 2 + Math.cos(a + 0.18) * s * 0.48, s / 2 + Math.sin(a + 0.18) * s * 0.48); x.fill(); }
    x.drawImage(bombTex, s / 2 - 24, s / 2 - 28, 48, 52);
  } else {
    x.strokeStyle = "rgba(255,255,255,.6)"; x.lineWidth = 3; x.setLineDash([5, 5]); x.beginPath(); x.ellipse(s / 2, s / 2, s * 0.28, s * 0.4, 0, 0, 7); x.stroke(); x.setLineDash([]);
    x.save(); x.translate(s * 0.72, s * 0.4); x.rotate(0.6); x.drawImage(boomTex, -20, -20, 40, 40); x.restore();
  }
}
function openFork(kind, onDone) {
  say2("fork", 2);
  mode = "quiz"; grab = null; S.gate(true); FX.clearText();
  const table = kind === "main" ? MAINS : SIDES, ids = Object.keys(table);
  $("forkKicker").textContent = kind === "main" ? L("새 무기를 골라요!") : L("곁무기를 하나 더 달아요!");
  $("forkTitle").textContent = kind === "main" ? L("어떤 무기가 좋아요?") : L("무엇을 더 달까요?");
  const box = $("forks"); box.innerHTML = "";
  const buttons = ids.map(id => {
    const b = document.createElement("button"); b.type = "button"; b.className = "fork";
    const c = document.createElement("canvas"); c.width = c.height = 84; drawIcon(c.getContext("2d"), id, 84);
    const name = document.createElement("b"); name.textContent = table[id].name;
    const tip = document.createElement("span"); tip.textContent = table[id].say;
    b.append(c, name, tip); box.appendChild(b); return b;
  });
  $("fork").hidden = false;
  armChoices($("fork"), buttons, (b, i) => {
    path = Object.assign({}, path, { [kind]: ids[i] }); disarm();
    buttons.forEach(x => { x.disabled = true; }); b.classList.add("ok"); S.play("fork"); S.shout("fork", true);
    setTimeout(() => { $("fork").hidden = true; onDone(); }, 380);
  });
}
function resume(msg, leveled, fork) {
  if (fork && mode === "quiz") { openFork(fork.kind, () => resume(fork.levelMsg(), true)); return; }
  quizCool = 4;
  player.inv = Math.max(player.inv, 1.2);
  if (leveled) { FX.levelUp(player.x, player.y, msg, weaponColor(), enemies.some(e => e.kind === "boss")); S.play("levelBlast", level); clearShots(player.x, player.y, 150); say2("levelup", 2, 0.4); }
  else say(msg, false);
  hud(); if (mode === "quiz") mode = "play"; if (mode === "play") S.gate(false); last = performance.now();
  if (leveled) levelUpAt = playT;
}
function clearShots(x, y, r) {
  for (const d of rain) { if (d.dead || (r && (d.x - x) ** 2 + (d.y - y) ** 2 > r * r)) continue; d.dead = true; FX.sparkleBurst(d.x, d.y, 3); }
}
const ULT_RULES = {
  popEnemies: true,
  clearShots: true,
  bossDamagePct: 30,
  invuln: true,
  miniRadius: 130,
  miniInvuln: 1.2,
  gaugeMax: 100,
  gaugePerSec: 0.55,
  gaugePerKill: 1.3,
  gaugeComboBonus: 0.6,
  gaugeBossIntro: 40,
  pickupSpeed: 26,
  pickupSway: 46,
  pickupMagnet: 1.7,
  pickupLife: 0,
  holdAfterLevelUp: 1.4,
};
let playT = 0, gauge = 0, ultStar = null, ultQueued = false, ultAt = -1, ultMini = false, levelUpAt = -9, ultTries = 0, ultEarned = 0, gaugeShown = -1;
const ultOn = () => !!GameQuiz;
function addGauge(n) {
  if (demo || !ultOn() || ultStar || FX.ultActive() || ultAt >= 0 || gauge >= ULT_RULES.gaugeMax) return;
  gauge = Math.min(ULT_RULES.gaugeMax, gauge + n);
}
function paintGauge() {
  const el = $("ultBar"); if (!el) return;
  if (!ultOn()) { el.hidden = true; return; }
  const live = mode === "play" || mode === "quiz";
  const pct = gauge >= ULT_RULES.gaugeMax ? 100 : Math.floor(gauge / ULT_RULES.gaugeMax * 20) * 5;
  const away = !!gate || FX.ultActive(), bossOn = enemies.some(e => e.kind === "boss");
  const v = pct + (ultStar ? 1000 : 0) + (live ? 0 : 2000) + (away ? 4000 : 0) + (bossOn ? 8000 : 0);
  if (v === gaugeShown) return; gaugeShown = v;
  el.hidden = !live; el.classList.toggle("full", gauge >= ULT_RULES.gaugeMax);
  $("ultFill").style.width = Math.min(100, v % 1000) + "%";
  $("ultBar").classList.toggle("boss", bossOn);
  $("ultBar").classList.toggle("away", away);
  $("ultText").textContent = ultStar ? L("별을 잡아요!") : gauge >= ULT_RULES.gaugeMax ? L("가득!") : L("필살기");
}
function updUlt(dt, rdt) {
  if (demo) return;
  playT += rdt;
  if (!ultOn()) return;
  addGauge(ULT_RULES.gaugePerSec * dt);
  if (gauge >= ULT_RULES.gaugeMax && !ultStar) {
    const busy = FX.ultActive() || (FX.bossIntroOn && FX.bossIntroOn()) || ultAt >= 0 || playT - levelUpAt < ULT_RULES.holdAfterLevelUp || drops.length > 0;
    ultQueued = busy;
    if (!busy && !gate) { ultStar = { x: FW / 2, bx: rnd(FW * 0.22, FW * 0.38), y: hudY() + 96, t: 0 }; S.play("ultStar"); say2("ultStar", 2); FX.callout(L("필살기 별!"), 3, "#ffd23a", 1.6); }
  }
  if (ultStar) {
    const u = ultStar; u.t += dt;
    let d = Math.hypot(player.x - u.x, player.y - u.y);
    const mag = tune.magnet * ULT_RULES.pickupMagnet;
    if (d < mag) u.held = true;
    if (u.held) { u.x += (player.x - u.x) * Math.min(1, dt * 5); u.y += (player.y - u.y) * Math.min(1, dt * 5); }
    else {
      u.y += ULT_RULES.pickupSpeed * dt; u.x = clamp(u.bx + Math.sin(u.t * 1.2) * ULT_RULES.pickupSway, 30, FW - 30);
      if (u.y > FH + 40) u.y = hudY() + 30;
    }
    d = Math.hypot(player.x - u.x, player.y - u.y);
    if (d < 34 && mode === "play" && !gate && !FX.ultActive() && ultAt < 0) openUltQuiz();
  }
  if (ultAt >= 0) { ultAt -= rdt; if (ultAt < 0) startUlt(ultMini); }
}
let hudBottom = 50;
const hudY = () => hudBottom;
const spawnY = () => Math.max(-30, hudBottom - 34);
function dashLane(x, y0, t) {
  ctx.save(); const g = ctx.createLinearGradient(0, y0, 0, FH); g.addColorStop(0, "rgba(255,40,80,.42)"); g.addColorStop(1, "rgba(255,40,80,0)");
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 18); ctx.fillStyle = g; ctx.fillRect(x - 26, y0, 52, FH - y0);
  ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (let i = 0; i < 4; i++) { const yy = y0 + 26 + i * 48 + (t * 110) % 48; ctx.beginPath(); ctx.moveTo(x - 15, yy - 9); ctx.lineTo(x, yy + 6); ctx.lineTo(x + 15, yy - 9); ctx.stroke(); }
  ctx.restore();
}
const bossHoverY = () => Math.max(138, Math.min(hudBottom + 140, yr.min - 110));
function openUltQuiz() {
  if (EDITION.quizGates && GameQuiz && GameQuiz.forKid) { S.play("ultStarGet"); ultTries++; FX.clearCallout(); ultStar = null; openGate("challenge", true); return; }
  mode = "quiz"; grab = null; S.gate(true); S.play("ultStarGet"); ultTries++; FX.clearCallout();
  let res = null;
  GameQuiz.ask({
    kid: PILOTS[pilot].kid, title: L("어려운 문제! 맞히면 필살기!"), pace: "challenge", voice: false, quiz: EDITION.quizGates ? quizInst() : undefined,
    theme: { top: 62, bg: "rgb(58,24,110)", accent: "#ffd23a", button: "#ffffff", buttonText: "#3a1870" },
    onWrong: () => sfx.no(),
    onCorrect: r => {
      res = r; solved++; if (r.firstTry) firstTries++; stars++; runStars++; try { localStorage.setItem(STAR_KEY, String(stars)); } catch (_) {}
      S.play("levelup", 8);
      return r.firstTry ? L("정답! 필살기 발사!") : L("정답! 작은 필살기!");
    },
    onDone: () => {
      if (mode !== "quiz") return;
      armUlt(!(res && res.firstTry));
      mode = "play"; S.gate(false); last = performance.now(); hud();
    },
  });
}
function ultReward(first) {
  solved++; if (first) firstTries++; stars++; runStars++; try { localStorage.setItem(STAR_KEY, String(stars)); } catch (_) {}
  S.play("levelup", 8);
  FX.callout(first ? L("정답! 필살기 발사!") : L("정답! 작은 필살기!"), 5, "#ffd23a", 1.4);
  armUlt(!first); quizCool = 3; hud();
}
function armUlt(mini) {
  ultStar = null; gauge = 0; gaugeShown = -1; ultEarned++;
  ultMini = mini; ultAt = 0.2;
  player.inv = Math.max(player.inv, 1.2);
}
function startUlt(mini) {
  say2("ult", 2);
  const R = ULT_RULES, u = ultOf(pilot);
  const killOne = e => { if (!e.dead) { damage(e, e.hp + 1); S.play("ultHit", u); } };
  if (mini) {
    player.inv = Math.max(player.inv, R.miniInvuln);
    S.play("ultHit", u); S.shout("ult", true);
    const api = { player: () => player };
    FX.miniUltimate(u, api, R.miniRadius);
    clearShots();
    for (const e of enemies) if (targetable(e) && e.kind !== "boss" && e.kind !== "gift" && (e.x - player.x) ** 2 + (e.y - player.y) ** 2 < R.miniRadius * R.miniRadius) killOne(e);
    return;
  }
  if (R.invuln) player.inv = Math.max(player.inv, 2.8);
  { const live = enemies.filter(e => targetable(e) && e.kind !== "boss" && e.kind !== "gift").length;
    if (live < 6 && !enemies.some(e => e.kind === "boss")) for (let i = 0; i < 8 - live; i++) { spawn({ kind: "cloud", x: 0.06 + 0.88 * ((i * 0.381 + 0.13) % 1) }); const e = enemies[enemies.length - 1]; e.y = hudY() + 110 + (i % 3) * 64 + rnd(0, 26); e.vy *= 0.25; FX.ring(e.x, e.y, 40, "#ffffff", 0.3, 3); } }
  S.play("ultStart", u); S.shout("ult", true);
  FX.ultimate(u, ART[PILOTS[pilot].art], {
    targets: () => (R.popEnemies ? enemies.filter(e => targetable(e) && e.kind !== "boss" && e.kind !== "gift") : []),
    kill: killOne,
    bossHit: () => { const b = enemies.find(e => e.kind === "boss" && !e.dead); if (b && R.bossDamagePct > 0) damage(b, b.max * R.bossDamagePct / 100); S.play("ultHit", u); },
    clearShots: () => { if (R.clearShots) clearShots(); },
    player: () => player,
  });
}
function drawUltStar() {
  const u = ultStar; if (!u) return;
  const s = 64 + Math.sin(clock * 5) * 5;
  ctx.drawImage(FX.glow("#ffd23a"), u.x - s, u.y - s, s * 2, s * 2);
  ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(clock * 1.5); ctx.globalAlpha = 0.8; ctx.drawImage(ultRays, -s * 0.95, -s * 0.95, s * 1.9, s * 1.9); ctx.restore(); ctx.globalAlpha = 1;
  if (!sprite("star", u.x, u.y, 58)) star(u.x, u.y, 24, "#ffd23a");
  for (let i = 0; i < 4; i++) { const a = clock * 3 + i * 1.57, r = 38; star(u.x + Math.cos(a) * r, u.y + Math.sin(a) * r, 5, "#fff6a8"); }
  FX.label(L("필살기"), u.x, u.y + 40, 15, "#ffe45c");
}
const ultRays = prerender(128, (x, r) => { x.translate(r, r); for (let i = 0; i < 10; i++) { x.rotate(Math.PI / 5); const g = x.createLinearGradient(0, 0, 0, -r); g.addColorStop(0, "rgba(255,240,170,.95)"); g.addColorStop(1, "rgba(255,200,60,0)"); x.fillStyle = g; x.beginPath(); x.moveTo(-7, 0); x.lineTo(0, -r); x.lineTo(7, 0); x.fill(); } });
function weaponColor() {
  const w = W();
  if (w.laser) return beamHex[w.laser.color] || "#ff60aa";
  if (w.missile) return "#ff9b3d";
  if (w.bolt) return "#6fdcff";
  return level >= 7 ? "#4fd0ff" : level >= 4 ? "#ff7ab8" : "#ffd23a";
}
// 12-21 대표님 "주위에 드론이 날아다니던지 ... 필살기로 스텔스같은 비행기가 와서 쓸어주는": buddy drones from level 3 (two from 6)
// orbit the plane and shoot the nearest enemy; every 3 right answers call a stealth jet that sweeps the screen once.
let droneT = 0, droneVolley = 0, stealth = null, stealthEarned = 0;
const ZZ_IMG = {}; for (const n of ["doughjet", "missile"]) { const im = new Image(); im.src = new URL("../art/zz_" + n + ".webp", import.meta.url).href; ZZ_IMG[n] = im; }
// 12-21 대표님 "드론말고 강아지 관련된거": the buddies are the other pups (not the pilot, not Dough who flies the jet) in their hero capes.
function buddies() { return PILOTS.filter((o, k) => k !== pilot && o.art !== "doughhero").slice(0, 2); }
function droneCount() { return demo || gate ? 0 : Math.max(level >= 6 ? 2 : level >= 3 ? 1 : 0, Math.min(2, PG?.left(3) || 0)); }
function dronePos(i, n) { const side = n === 1 || i ? 1 : -1, a = clock * 2.4 + i * 1.7; return { x: player.x + side * (64 + Math.sin(a) * 12), y: player.y + 8 + Math.sin(a * 2) * 18 }; }
function updDrones(dt) {
  const n = droneCount(); if (!n || mode !== "play") return;
  if ((droneT -= dt) > 0) return;
  droneT = 0.45;
  const dmg = dps(level, path) * tierHpK() * 0.1; let shot = false;
  for (let i = 0; i < n; i++) {
    const p = dronePos(i, n); let best = null, bd = 1e12;
    for (const e of enemies) if (targetable(e) && !gateHidden(e) && e.kind !== "mini" && e.y < p.y) { const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2; if (d < bd) { bd = d; best = e; } }
    if (!best) continue;
    const a = Math.atan2(best.y - p.y, best.x - p.x);
    bullets.push({ x: p.x, y: p.y - 8, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg, pierce: false, beam: false, art: "pellet", hitT: 0, wing: true, drone: true });
    shot = true;
  }
  if (shot && (++droneVolley & 1)) S.play("drone", level);
}
function drawDrones() {
  const n = droneCount(), b = buddies(); if (!n) return;
  for (let i = 0; i < n; i++) { const k = ["ronihero", "olivehero", "cheddarhero", "doughhero"].indexOf(b[i]?.art), sh = ZZ_PILOT; if (flight && k >= 0 && sh.naturalWidth) { const seam = Math.round(sh.height * .481), sw = sh.width / 2, sH = k < 2 ? seam : sh.height - seam, p = dronePos(i, n), w = 56, h = w * sH / sw; ctx.drawImage(sh, k % 2 * sw, k < 2 ? 0 : seam, sw, sH, p.x - w / 2, p.y - h / 2 + Math.sin(clock * 9 + i) * 1.5, w, h); continue; } const im = ART[b[i]?.art]; if (!im || !im.width) continue; const p = dronePos(i, n), w = 42, h = w * im.height / im.width; ctx.drawImage(im, p.x - w / 2, p.y - h / 2 + Math.sin(clock * 9 + i) * 1.5, w, h); }
}
function updStealth(dt) {
  if (!stealth) {
    if (stealthEarned >= 3 && mode === "play" && !gate && !demo && !quiz && !FX.ultActive()) {
      stealthEarned -= 3; stealth = { t: 0, y: FH + 140, id: Math.random(), boomT: 0 };
      S.play("stealth"); { const d = PILOTS.find(o => o.art === "doughhero"), dn = d ? nm(d) : (EN ? "Dough" : "도우"); say(EN ? dn + "'s jet incoming!" : dn + " 전투기 출동!", true); } FX.flash("#9fe8ff", 0.14);
    }
    return;
  }
  stealth.t += dt; stealth.y = FH + 140 - stealth.t * 640;
  const y = stealth.y;
  if (y < FH + 20 && y > hudY() - 40) {
    for (const e of enemies) {
      if (e.sw === stealth.id || !targetable(e) || gateHidden(e) || e.kind === "mini" || Math.abs(e.y - y) > 60) continue;
      e.sw = stealth.id;
      damage(e, e.kind === "boss" ? e.max * 0.12 / powerMul() : e.hp / powerMul() + 1);
    }
    if ((stealth.boomT -= dt) <= 0) { stealth.boomT = 0.11; for (const fx of [0.18, 0.5, 0.82]) FX.blast(FW * fx + rnd(-16, 16), y - 20, 52, "#ffcf5a", 0.18); S.play("sweep"); FX.shake(0.22); }
  }
  if (y < -220) stealth = null;
}
function drawStealth() {
  const im = ZZ_IMG.doughjet; if (!stealth || !im.naturalWidth) return;
  const w = Math.min(230, FW * 0.58), h = w * im.naturalHeight / im.naturalWidth;
  ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = "#06121c"; ctx.beginPath(); ctx.ellipse(FW / 2 + 18, stealth.y + 34, w * 0.4, h * 0.22, 0, 0, 7); ctx.fill(); ctx.restore();
  ctx.drawImage(im, FW / 2 - w / 2, stealth.y - h / 2, w, h);
}
function solve(firstTry, growth) {
  quiz = quiz || { firstTry };
  quiz.firstTry = firstTry;
  solved++; if (quiz.firstTry) firstTries++; if (!demo) stealthEarned++;
  stars++; runStars++; try { localStorage.setItem(STAR_KEY, String(stars)); } catch (_) {}
  let msg;
  const slowNow = EDITION.slowGrowthFrom && level >= EDITION.slowGrowthFrom && level < MAX_WEAPON;
  const kept = !demo && !firstTry && !slowNow && level < MAX_WEAPON && halfStep < 1 && !!PG?.use(0);
  if (!quiz.firstTry || slowNow) halfStep++;
  let leveled = false;
  const shoutLater = (ev, ms) => setTimeout(() => S.shout(ev, true), ms);
  const gains = [], pre = kept ? PG.line(EN ? "Second chance! " : "한 번 더 기회! ") : growth && growth.promoted ? T.mathUp(growth.level) : "";
  if (level < MAX_WEAPON && (slowNow ? halfStep >= 2 : (quiz.firstTry || kept || halfStep >= 2))) {
    if (!quiz.firstTry || slowNow) halfStep = 0; level++; leveled = true;
    S.play("levelup", level); if (!forkAt(level)) shoutLater("upgrade", 550);
    const before = weapon(level - 1, path), now = weapon(level, path);
    if ((now.guns || 0) > (before.guns || 0)) gains.push(L("기관총 +") + (now.guns - (before.guns || 0)));
    if ((now.helpers || 0) > (before.helpers || 0)) gains.push(L("호위기 +") + now.helpers);
    if (SHIELD_LEVELS.includes(level)) { shield = Math.min(2, shield + 1); gains.push(L("보호막 +1")); }
  }
  else if (level >= MAX_WEAPON) {
    over = Math.min(10, over + 1); S.play("levelup", level); shoutLater("upgrade", 550);
    if (over % 3 === 0) shield = Math.min(2, shield + 1);
    msg = over >= 10 ? L("파워 최대! 공격 2.5배") : L("파워 업! 공격 +") + Math.round(over * 15) + "%" + (over % 3 === 0 ? L(" · 보호막 +1") : "");
  }
  else { shield = Math.min(2, shield + 1); msg = quiz.firstTry && !slowNow ? L("보호막 +1") : L("정답! 보호막 +1 · 한 번 더 맞히면 무기 강화"); S.play("correct"); shoutLater("shield", 450); }
  const fork = leveled ? forkAt(level) : null;
  const levelMsg = () => pre + weaponLabel(level, path) + "!" + (gains.length ? " " + gains.join(" · ") : "");
  msg = leveled ? (fork ? pre + (fork === "main" ? L("새 무기를 고를 수 있어요!") : L("곁무기를 고를 수 있어요!")) : levelMsg()) : pre + msg;
  quiz = null;
  return { msg, leveled, fork: fork ? { kind: fork, levelMsg } : null };
}
var bumps = 0;
function bumpMini(e) {
  e.dead = true; FX.kill(e.x, e.y, e.r, { silentCombo: true }); FX.breakCombo();
  bumps++; shake = 0.2; FX.shake(0.25); S.play("bossHit");
  if (bumps >= 3) { bumps = 0; hurt(); }
  else { player.inv = 0.5; FX.callout(EN ? "Bonk! " + bumps + "/3" : "쿵! " + bumps + "/3", 5, "#ffb3b3", 1.0); }
}
const PG = window.ZGrow, pupId = () => ["olivehero", "doughhero", "ronihero", "cheddarhero"].indexOf(PILOTS[pilot].art);
let pupSolved = 0, pupHello = 0, pupNews = 0;
function pupStart() { pupSolved = 0; pupNews = 0; PG?.start("pups", pupId()); pupHello = PG?.hello() ? 0.7 : 0; }
function pupTick(dt) {
  if (!PG || demo) return;
  if (pupHello > 0 && !gate && (pupHello -= dt) <= 0) FX.callout(PG.hello(), 4, "#ffe45c", 2.4);
  if (solved !== pupSolved) { pupSolved = solved; if (PG.grew()) pupNews = 1.8; }
  if (pupNews > 0 && !gate && (pupNews -= dt) <= 0) { FX.callout(PG.news(), 7, "#ffe45c", 2.6); FX.blast(player.x, player.y, 90, "#ffe45c", 0.3); S.play("levelup", level); }
  if (PG.has(2)) for (const e of enemies) if (e.kind === "boss" && !e.dead && e.t > 2.4 && !e.nipped && PG.use(2)) {
    e.nipped = true; FX.hit(e.x, e.y + 20, "#fff3a8", 4); S.play("bossHit"); FX.callout(PG.line(EN ? "Boss nip!" : "대장 앙!"), 6, "#ffe45c", 1.8);
    damage(e, Math.min(e.hp - 1, e.max * 0.2)); break;
  }
}
function hurt(from) {
  if (demo || player.inv > 0 || hearts <= 0 || mode === "over") return;
  if (gate && gateBump(from == null ? player.x : from, false) !== "heart") return;
  if (shield > 0) { shield--; player.inv = 1.2; FX.callout(L("보호막이 막아 줬어요"), 6, "#9ff0ff", 1.6); S.play("shieldBreak"); return; }
  if (PG?.use(1)) { bumps = 0; player.inv = 1.4; FX.blast(player.x, player.y, 80, "#9ff0ff", 0.25); FX.callout(PG.line(EN ? "I blocked it!" : "내가 막았어!"), 6, "#9ff0ff", 1.8); S.play("shieldBreak"); return; }
  hearts--; bumps = 0; player.inv = 1.8; shake = 0.35; FX.shake(0.45); sfx.hit(); hud();
  if (hearts === 1) say2("lowHeart", 2, 0.3);
  if (hearts <= 0) gameOver();
}
function gameOver() {
  gate = null;
  mode = "over"; grab = null; disarm(); S.gate(false); document.body.classList.add("ended"); if (GameQuiz) GameQuiz.close(); $("fork").hidden = true;
  let best = 0; try { best = parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0; } catch (_) {}
  const d = Math.floor(dist), record = d > best;
  if (record) { try { localStorage.setItem(BEST_KEY, String(d)); } catch (_) {} }
  checkMissions(); say2(record && best > 0 ? "record" : "over", 1, 0.6);
  if (window.ZIZZAN && window.ZIZZAN.earn) window.ZIZZAN.earn(solved);
  try { if (level > (parseInt(localStorage.getItem(BEST_LV_KEY) || "0", 10) || 0)) localStorage.setItem(BEST_LV_KEY, String(level)); } catch (_) {}
  FX.clearText(); bannerT = 0;
  { const R = EN ? { dist: "Distance", stars: "Total", solved: "Solved", rec: "New record!", best: "Best ", trail: "New trail: " }
      : { dist: "날아간 거리", stars: "모은 별", solved: "푼 문제", rec: "새 기록!", best: "최고 ", trail: "새 꼬리: " };
    const tr = unlockedTrails(stars) > unlockedTrails(starsAtStart) ? TRAILS[unlockedTrails(stars) - 1].name : "";
    $("overText").innerHTML = '<div class="ostats"><div><b>' + d + 'm</b><span>' + R.dist + '</span></div><div><b>⭐+' + runStars + '</b><span>' + R.stars + ' ' + stars + '</span></div><div><b>' + solved + '</b><span>' + R.solved + '</span></div></div>' +
      '<p class="orec' + (record ? " hit" : "") + '">' + [record ? "🏆 " + R.rec : R.best + best + "m", tr ? "✨ " + R.trail + tr : "", newPilotRun ? "🐶 " + (EN ? "New pilot: " : "새 조종사: ") + newPilotRun + "!" : "",
        adoptIdx >= 0 ? '<img src="art/' + PILOTS[adoptIdx].art + '.webp?v=' + EDITION.pilotArtV + '" alt="" style="height:1.6em;vertical-align:middle"> ' + (pilot === adoptIdx ? (EN ? "High paw, " + nm(PILOTS[adoptIdx]) + "!" : nm(PILOTS[adoptIdx]) + ", 하이파이브!") : (EN ? nm(PILOTS[adoptIdx]) + " cheers for you!" : nm(PILOTS[adoptIdx]) + "도 응원해요!")) + " 🐾" : ""].filter(Boolean).join(" · ") + '</p>'; }
  paintTrails(); paintGoals(); paintMissions();
  { const nz = ZONES[zone + 1]; const compact = !!EDITION.ranks;
    const doneHtml = !runDone.length ? "" : compact ? '<p class="omiss1">✅ ' + (EN ? runDone.length + (runDone.length > 1 ? " missions" : " mission") + " done! ⭐+" + runDone.length * 3 : "미션 " + runDone.length + "개 성공! ⭐+" + runDone.length * 3) + "</p>" : '<div class="omiss">' + runDone.map(x => "<div>✅ " + x + "</div>").join("") + "</div>";
    const zmap = compact ? '<div class="ozmap" aria-hidden="true">' + ZONES.map((z, i) => '<i class="' + (i < zone ? "on" : i === zone ? "on cur" : "") + '"></i>').join("") + "<b>🐿️</b></div>" : "";
    if (doneHtml) $("overText").innerHTML += '<div class="ocol2">' + doneHtml + zmap + (nz ? '<p class="onext">' + (EN ? "Next zone: " + zoneName(nz) + " · " + nz.at + "m" : "다음 구역: " + zoneName(nz) + " · " + nz.at + "m") + "</p>" : "") +
    (missions.length ? '<p class="onext">🎯 ' + MPOOL[missions[0].id].txt(target(missions[0])) + "</p>" : "") + "</div>"; }
  $("overTitle").textContent = storyTxt("overTitle", { name: nm(PILOTS[pilot]) }) || T.overTitle(nm(PILOTS[pilot]));
  if (STORY) {
    const hide = ZONES[ZONES.length - 1].at, d = Math.floor(dist);
    const line = runBeat.includes(STORY.finalBoss) ? storyTxt("win") : d >= hide ? storyTxt("found") : storyTxt("chase", { m: hide - d });
    if (line) $("overText").insertAdjacentHTML("afterbegin", '<p class="ostory">' + line + "</p>");
  }
  if (EDITION.ranks) {
    const pts = d + (firstTries || 0) * 60, R = [[0, "🥉", "Cadet", "훈련생"], [700, "🥈", "Pilot", "조종사"], [1800, "🥇", "Ace Pilot", "에이스 조종사"], [3500, "🏅", "Top Pup", "톱 퍼프"], [6000, "👑", "Legend", "전설"]];
    let k = 0; for (let i = 0; i < R.length; i++) if (pts >= R[i][0]) k = i;
    const nx = R[k + 1], rk = R[k];
    $("overText").insertAdjacentHTML("afterbegin", '<p class="orank">' + rk[1] + " " + (EN ? "Rank: <b>" + rk[2] + "</b>" : "등급: <b>" + rk[3] + "</b>") + ('<small>' + (EN ? "Score <b>" + pts + "</b> pts" : "점수 <b>" + pts + "</b>점") + (nx ? (EN ? " · Next: " + nx[2] + " in " + (nx[0] - pts) : " · 다음 " + nx[3] + "까지 " + (nx[0] - pts) + "점") : "") + "</small>") + "</p>");
  }
  { const GQ = window.GameQuiz, kid = GQ && GQ.kidById ? GQ.kidById(PILOTS[pilot].kid) : null; $("over").classList.toggle("young", !!(kid && kid.age <= 6)); }
  PG?.card($("overText"));
  $("over").hidden = false;
}
function beamGeo(b) { const a = b[0]; return { ox: player.x + b[1], oy: player.y - 60, sx: Math.sin(a), sy: -Math.cos(a), a }; }
const targetable = e => e.kind !== "meteor" && e.y > -10 && !e.dead;
function explode(x, y, r, dmg, direct, big) {
  for (const m of enemies) if (targetable(m) && (m.x - x) ** 2 + (m.y - y) ** 2 < (r + m.r) ** 2) damage(m, m === direct ? dmg : dmg * 0.6);
  if (big) FX.blast(x, y, r, "#ffcf5a", 0.3); else { FX.blast(x, y, r * 1.05, "#ff8a2a", 0.16); FX.hit(x, y, "#ffe45c", 2); }
}
function arms(dt, w) {
  if (w.laser) {
    const L = w.laser;
    for (const b of L.beams) {
      const g = beamGeo(b), reach = L.w / 2;
      for (const e of enemies) {
        if (!targetable(e)) continue;
        const rx = e.x - g.ox, ry = e.y - g.oy, along = rx * g.sx + ry * g.sy;
        if (along < -e.r || Math.abs(rx * g.sy - ry * g.sx) > e.r + reach) continue;
        damage(e, L.dps * dt); if (e.kind === "boss" && !e.dead) S.play("bossHit");
        if (Math.random() < dt * 14) FX.hit(e.x + rnd(-6, 6), e.y + e.r * 0.5, beamHex[L.color] || "#ffffff", L.w > 12 ? 2 : 1);
      }
    }
  }
  if (w.missile) {
    const M = w.missile; missileT -= dt;
    if (missileT <= 0) {
      missileT = M.every; S.play("missile", w.level);
      for (let i = 0; i < M.n && bullets.length < 140; i++) {
        const k = i % 2 ? 1 : -1, row = i >> 1;
        bullets.push({ kind: "missile", x: player.x + k * (14 + row * 8), y: player.y + 2, vx: k * (110 + row * 50), vy: -120 - row * 30, dmg: M.dmg, splash: M.splash, life: 3, smokeT: 0 });
      }
    }
  }
  if (w.bolt) {
    const B = w.bolt; boltT -= dt;
    if (boltT <= 0) {
      const hit = []; let from = { x: player.x, y: player.y - 24 }, range = 520;
      while (hit.length < B.chain) {
        let best = null, bd = range * range;
        for (const e of enemies) { if (!targetable(e) || hit.includes(e) || e.y > player.y + 10) continue; const d = (e.x - from.x) ** 2 + (e.y - from.y) ** 2; if (d < bd) { bd = d; best = e; } }
        if (!best) break;
        hit.push(best); from = best; range = 130;
      }
      if (hit.length) {
        boltT = B.every;
        const pts = [[player.x, player.y - 24]];
        let px = player.x, py = player.y - 24;
        for (const e of hit) {
          const dx = e.x - px, dy = e.y - py, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
          for (let s = 1; s <= 3; s++) { const j = rnd(-11, 11); pts.push([px + dx * s / 4 + nx * j, py + dy * s / 4 + ny * j]); }
          pts.push([e.x, e.y]); px = e.x; py = e.y;
          damage(e, B.dmg); FX.zapAt(e.x, e.y, B.chain >= 4 ? 1.3 : 1);
        }
        if (zaps.length < 8) zaps.push({ pts, echo: pts.map((p, i) => (i && i < pts.length - 1 ? [p[0] + rnd(-9, 9), p[1] + rnd(-9, 9)] : p)), t: 0.36, big: B.chain >= 4 });
        sfx.zap();
      } else boltT = 0.1;
    }
  }
  if (w.orb) {
    const O = w.orb; orbAng += dt * 3.4;
    for (let i = 0; i < O.n; i++) {
      const a = orbAng + i * Math.PI * 2 / O.n, ox = player.x + Math.cos(a) * 46, oy = player.y + Math.sin(a) * 46;
      for (const e of enemies) if (targetable(e) && !(e.cdOrb > 0) && (e.x - ox) ** 2 + (e.y - oy) ** 2 < (e.r + 10) ** 2) { damage(e, O.dmg); e.cdOrb = O.cd; FX.hit(ox, oy, "#9ff0ff", 2); S.play("orb", w.level); }
      for (const r of rain) if (!r.dead && (r.x - ox) ** 2 + (r.y - oy) ** 2 < 15 * 15) { r.dead = true; FX.sparkleBurst(r.x, r.y, 4, ["#d8f6ff", "#9ff0ff"]); S.play("orb", w.level); }
    }
  }
  if (w.bomb) {
    const K = w.bomb; bombT -= dt;
    if (bombT <= 0 && bombs.length < 4) { bombT = K.every; S.play("bombDrop", w.level); bombs.push({ x: player.x, y: player.y - 24, vy: -320, top: Math.max(70, player.y - 250), dmg: K.dmg, r: K.r, t: 0 }); }
  }
  if (w.boom) {
    const R = w.boom; boomT -= dt;
    if (boomT <= 0 && booms.length < 4) {
      boomT = R.every; S.play("boom", w.level);
      const sides = R.n >= 2 ? [-1, 1] : [boomSide = -boomSide];
      for (const k of sides) booms.push({ k, t: 0, T: 1.15, dmg: R.dmg, x: player.x, y: player.y });
    }
  }
  for (const m of bombs) {
    m.t += dt; m.y += m.vy * dt;
    let go = m.y <= m.top;
    if (!go) for (const e of enemies) if (targetable(e) && (e.x - m.x) ** 2 + (e.y - m.y) ** 2 < (e.r + 12) ** 2) { go = true; break; }
    if (go) { m.dead = true; explode(m.x, m.y, m.r, m.dmg, null, true); sfx.boom(); S.shout("bomb"); }
  }
  for (const m of booms) {
    m.t += dt; const th = m.t / m.T * Math.PI * 2; m.px = m.x; m.py = m.y;
    m.x = player.x + m.k * 58 * Math.sin(th); m.y = player.y - 26 - 120 * (1 - Math.cos(th));
    if (m.t >= m.T) { m.dead = true; continue; }
    for (const e of enemies) if (targetable(e) && !(e.cdBoom > 0) && (e.x - m.x) ** 2 + (e.y - m.y) ** 2 < (e.r + 13) ** 2) { damage(e, m.dmg); e.cdBoom = 0.2; FX.hit(m.x, m.y, "#ffb24a", 2); }
  }
  bombs = bombs.filter(m => !m.dead); booms = booms.filter(m => !m.dead);
  for (const z of zaps) z.t -= dt; zaps = zaps.filter(z => z.t > 0);
  for (const s of smoke) s.t += dt; smoke = smoke.filter(s => s.t < 0.5);
}
function fire() {
  const w = W();
  S.play(w.laser ? "laser" : "shot", w.level);
  const look = SHOT_LOOK[w.bullet] || SHOT_LOOK.pellet, mz = 16 + w.level * 2.4;
  FX.recoil();
  for (const [, dx] of w.shots) FX.muzzle(player.x + dx, player.y - 30, look.c, Math.max(w.shots.length > 1 ? 40 : 56, mz));
  if (FX.qualityNow() >= 0.9) {
    if (w.guns >= 2) for (const k of [-1, 1]) FX.muzzle(player.x + k * 17, player.y - 6, look.c, mz * 0.7);
    if (w.guns >= 4) for (const k of [-1, 1]) FX.muzzle(player.x + k * 25, player.y - 1, look.c, mz * 0.6);
  }
  const loud = (++volley % STREAM) === 0, outer = w.guns >= 4 && loud, nW = (w.guns >= 2 ? 2 : 0) + (outer ? 2 : 0);
  const per = w.dmg * w.shots.length / STREAM / (w.shots.length + nW * WING_W);
  for (const [angle, dx] of w.shots) {
    if (bullets.length >= SHOT_CAP) break;
    bullets.push({ x: player.x + dx, y: player.y - 22, vx: Math.sin(angle) * 520, vy: -Math.cos(angle) * 520, dmg: per, pierce: !!w.pierce, beam: !!w.beam, art: w.bullet, hitT: 0 });
  }
  if (nW) for (const [wx, wy, wa] of WING_GUNS) {
    if ((Math.abs(wx) > 20 && !outer) || bullets.length >= SHOT_CAP) continue;
    bullets.push({ x: player.x + wx, y: player.y + wy - 16, vx: Math.sin(wa) * 520, vy: -Math.cos(wa) * 520, dmg: per * WING_W, pierce: !!w.pierce, beam: false, art: w.bullet, hitT: 0, wing: true });
  }
  if (w.homing && loud) for (let i = 0; i < w.homing && bullets.length < 140; i++) bullets.push({ x: player.x + (i ? 48 : -48), y: player.y + 4, vx: i ? 60 : -60, vy: -380, dmg: w.dmg, home: true, life: 2.2, hist: new Float32Array(16).fill(NaN), hi: 0 });
}
const powerMul = () => 1 + 0.15 * over;
const tierHpK = () => EDITION.tiers ? [0.6, 1, 1.15][flightTier] || 1 : 1;
const powerNow = () => dps(level, path) * powerMul() * tierHpK();
var hpDps = 0;
const powerHp = k => demo ? 0 : Math.round((hpDps || powerNow()) * k);
const bossPowerHp = k => demo ? 0 : Math.round(powerNow() * k);
const BOSS_STAY_NOW = BOSS_STAY + 10;
function damage(e, amount) {
  amount *= powerMul();
  const before = e.hp;
  e.hp -= amount; if (!(e.flash > -0.14)) { e.flash = 0.06; if (e.hp > 0 && e.kind !== "mini" && e.kind !== "boss") { if (e.y > hudY() + 60) e.y -= 2; if (!demo) { FX.ring(e.x, e.y, e.r * 1.5 + 8, "#ffffff", 0.16, 4, e.r * 0.8); FX.sparkleBurst(e.x, e.y - e.r * 0.4, 3, ["#ffffff", "#fff3a0"]); } } }
  if (e.kind === "boss" && e.hp > 0 && !demo && !((e.numT || 0) > clock - 0.12)) { e.numT = clock; pops.push({ x: e.x + rnd(-44, 44), y: e.y - 30 + rnd(-10, 10), t: -0.5, w: 0, txt: String(Math.max(1, Math.round(amount))) }); }
  if (e.kind === "boss" && e.hp > 0) for (const f of [2 / 3, 1 / 3]) if (before > e.max * f && e.hp <= e.max * f) { FX.bossPhase(e.x, e.y, f > 0.5 ? L("좋아요! 조금만 더!") : L("거의 다 왔어요!")); S.play("bossPhase"); }
  if (e.hp > 0) return;
  e.dead = true;
  if (!demo) { if (e.kind === "boss") { FX.stop(0.26); FX.flash("#ffffff", 0.36); FX.zoom(0.03); FX.shake(0.6); } else if (e.r >= 26) { FX.stop(0.045); FX.zoom(0.008); } }
  if (e.kind === "boss") { if (!demo) { bossBeaten(e.who); window.ZBook.finish("pups",String(e.who)); window.ZGrowth.win(window.ZGrowth.partner,"pups",true); say2("bossDown", 9, 0.8); } S.play("bossDown"); setTimeout(() => S.shout("bossDown", true), 900); FX.bossDefeat(e.x, e.y, 170); S.play("chainBoom"); }
  else { sfx.kill(e.r >= 26); if (!FX.ultActive() && e.kind !== "mini") addGauge(ULT_RULES.gaugePerKill + (FX.comboNow() >= 10 ? ULT_RULES.gaugeComboBonus : 0)); FX.kill(e.x, e.y, e.r, { silentCombo: demo, color: e.kind === "gift" ? "#ffd95a" : e.kind === "zig" ? "#c3a8ff" : e.kind === "tornado" ? "#9fe8ff" : "#ffb347" }); }
  if (e.kind === "gift") burst(e.x, e.y, "#ffd95a", 8);
  if (e.kind === "gift") drops.push({ x: e.x, y: e.y, vy: 70, t: 0 });
  if (e.kind === "cat") drops.push({ x: e.x, y: e.y, vy: 70, t: 0 });
  if (e.kind === "hail") for (const k of [-1, 1]) { const bh = Math.max(1, Math.ceil(e.max * 0.15)); enemies.push({ kind: "baby", x: e.x + k * 14, y: e.y, r: 13, hp: bh, max: bh, vy: e.vy * 1.9, vx: k * 70, t: 0 }); }
  if (e.kind === "boss") { drops.push({ x: e.x, y: e.y, vy: 70, t: 0 }); if (bossAct(e.who) === "squirrel") squirrelSpill(e.who, e.x, e.y); const name = nm(bossOf(wave, BOSS_LIST)); if (hearts < tune.hearts) { hearts++; pops.push({ x: e.x, y: e.y - 20, t: -0.5, w: 60, art: "heart" }); say(T.bossBeat(name, true), true); } else say(T.bossBeat(name, false), true); rain = []; for (const m of enemies) if (m.kind === "tornado") m.hp = 0, m.dead = true; hud(); }
}
let missionT = 0;
function update(dt, rdt = dt) {
  const thinking = flight && gate && !demo;
  if (!thinking) dist += dt * (9 + wave * 0.6);
  if (!demo) { updZone(); if ((missionT -= rdt) <= 0) { missionT = 0.5; checkMissions(); } if (tutT > 0) { tutT -= rdt; if (grab || level >= 2 || gate) tutT = Math.min(tutT, 0.6); }
    if (stillT >= 0) { if (Math.hypot(player.tx - stillX, player.ty - stillY) > 12) stillT = -1; else if (!gate && (stillT += rdt) > 5) { stillT = 0; tutT = 4; say2("drag", 1); } } }
  const kx = (keys.ArrowRight || keys.d || keys.D ? 1 : 0) - (keys.ArrowLeft || keys.a || keys.A ? 1 : 0);
  const ky = (keys.ArrowDown || keys.s || keys.S ? 1 : 0) - (keys.ArrowUp || keys.w || keys.W ? 1 : 0);
  if (kx) player.tx = clamp(player.tx + kx * 300 * rdt, 30, FW - 30);
  if (ky) player.ty = clamp(player.ty + ky * 260 * rdt, yr.min, yr.max);
  if (!demo) player.ty = clamp(player.ty, yr.min, yr.max);
  const stun = player.stun > 0, follow = stun ? 2.5 : 18;
  if (stun) { player.stun -= rdt; const kd = Math.exp(-6 * rdt); player.x = clamp(player.x + (player.kbx || 0) * rdt, 30, FW - 30); player.y = clamp(player.y + (player.kby || 0) * rdt, yr.min, yr.max); player.kbx = (player.kbx || 0) * kd; player.kby = (player.kby || 0) * kd; }
  const dx = player.tx - player.x; player.x += dx * Math.min(1, rdt * follow); player.tilt += (Math.max(-1, Math.min(1, dx / 30)) - player.tilt) * Math.min(1, rdt * 10);
  player.y += (player.ty - player.y) * Math.min(1, rdt * follow);
  if (thinking) {
    updGate(rdt);
    if (!gate) player.inv = Math.max(1.2,player.inv);
    return;
  }
  if (player.inv > 0) player.inv -= dt;
  if (!demo) hpDps = chaseHpDps(hpDps, powerNow(), dt);
  FX.setPlayer(player.x, player.y); FX.engine(player.x, player.y, level, rdt);
  updUlt(dt, rdt);
  fireT -= dt; if (fireT <= 0) { fire(); fireT = W().every / STREAM; }
  if (gate) updGate(dt);
  if (!gate && !queue.length && !enemies.some(e => e.kind !== "mini") && !warns.length) { waveGap -= dt; if (waveGap <= 0) { startWave(); waveGap = (fightOf() ? fightOf().gap : 1.1) + (wave <= 2 ? 0.4 : 0); } }
  if (SKYFILL && !gate) skyFill(dt);
  if (!gate) for (const f of queue) f.delay -= dt;
  else if (!demo) gateTrickle(dt);
  while (queue.length && queue[0].delay <= 0) spawn(queue.shift());
  queue = queue.filter(f => { if (f.delay <= 0) { spawn(f); return false; } return true; });
  for (const b of bullets) {
    if (b.kind === "missile") {
      b.life -= dt; if (b.life <= 0) b.dead = true;
      let target = null, bestD = 1e9;
      for (const e of enemies) { if (!targetable(e)) continue; const d = (e.x - b.x) ** 2 + (e.y - b.y) ** 2; if (d < bestD) { bestD = d; target = e; } }
      const sp = 440, turn = Math.min(1, dt * 4.5);
      if (target) { const a = Math.atan2(target.y - b.y, target.x - b.x); b.vx += (Math.cos(a) * sp - b.vx) * turn; b.vy += (Math.sin(a) * sp - b.vy) * turn; }
      else { b.vx *= 1 - turn; b.vy += (-sp - b.vy) * turn; }
      b.smokeT -= dt; if (b.smokeT <= 0 && smoke.length < 150) { b.smokeT = 0.022; smoke.push({ x: b.x - b.vx * 0.03, y: b.y - b.vy * 0.03, t: 0 }); }
    }
    else if (b.home) {
      b.life -= dt;
      let target = null, bestD = 1e9;
      for (const e of enemies) { const d = (e.x - b.x) ** 2 + (e.y - b.y) ** 2; if (e.y > 0 && e.kind !== "meteor" && d < bestD) { bestD = d; target = e; } }
      if (target) { const a = Math.atan2(target.y - b.y, target.x - b.x); b.vx += (Math.cos(a) * 420 - b.vx) * Math.min(1, dt * 6); b.vy += (Math.sin(a) * 420 - b.vy) * Math.min(1, dt * 6); }
      if (b.life <= 0) b.dead = true;
      if (b.hist && dt > 0) { b.hist[b.hi * 2] = b.x; b.hist[b.hi * 2 + 1] = b.y; b.hi = (b.hi + 1) & 7; }
    }
    b.x += b.vx * dt; b.y += b.vy * dt; if (b.hitT > 0) b.hitT -= dt;
    if (level <= 4 && !b.kind && !b.home && dt > 0 && (b.wk = (b.wk || 0) - dt) <= 0) { b.wk = level <= 3 ? 0.06 : 0.2; FX.wake(b.x, b.y); }
    if (b.y < -20 || b.x < -20 || b.x > FW + 20 || b.y > FH + 20) b.dead = true;
  }
  for (const e of enemies) {
    e.t += dt; e.age = (e.age || 0) + dt; e.flash = (e.flash || 0) - dt; if (e.cdOrb > 0) e.cdOrb -= dt; if (e.cdBoom > 0) e.cdBoom -= dt;
    if (e.kind === "boss") {
      if (e.t > BOSS_STAY_NOW) { e.y -= 90 * dt; if (e.y < -90) { e.dead = true; rain = []; say(L("대장이 도망갔어요")); } }
      else if (e.y < bossHoverY()) e.y += e.vy * dt; else { const lo = FW > 400 ? Math.min(FW / 2, 170 / scale + 90) : 70, hi = FW - 70; e.x = (lo + hi) / 2 + Math.sin(e.t * (bossAct(e.who) === "typhoon" ? 1.5 : 0.9)) * (hi - lo) / 2; }
      e.shot -= dt;
      if (e.shot <= 0 && e.y >= bossHoverY() - 1 && e.t <= BOSS_STAY_NOW) {
        e.shot = Math.max(1.1, 1.8 - wave * 0.02) / Math.max(0.75, tune.speed) * (e.hp < e.max * 0.5 ? 0.7 : 1);
        if (bossAct(e.who) === "snowking") { for (const k of [-1, 0, 1]) if (rain.length < 30) rain.push({ x: e.x + k * 44, y: e.y + 44, vx: 0, vy: 92 * tune.speed, art: "flake", sway: rnd(0, 6), bx: e.x + k * 44 }); e.shot *= 1.25; }
        else if (bossAct(e.who) === "squirrel") { e.wind = SQ.wind; e.shot *= SQ.every; }
        else if (bossAct(e.who) === "typhoon") { if (enemies.filter(m => m.kind === "tornado").length < 3) { const mh = Math.max(1, Math.round(enemyHp(wave) * tune.hp * 0.6), powerHp(POWER_HP.k * 0.5)); enemies.push({ kind: "tornado", x: e.x, y: e.y + 40, r: 19, hp: mh, max: mh, vy: 70 * tune.speed, vx: (Math.random() < 0.5 ? -1 : 1) * 105 * tune.speed, t: 0 }); } e.shot *= 1.5; }
        else for (const k of [-1, 1]) if (rain.length < 30) rain.push({ x: e.x + k * 34, y: e.y + 40, vx: k * 22, vy: 118 * tune.speed });
      }
      if (e.wind > 0 && (e.wind -= dt) <= 0 && e.t <= BOSS_STAY_NOW) squirrelThrow(e);
    } else {
      e.y += e.vy * dt;
      if (e.kind === "zig") e.x = Math.min(FW - 24, Math.max(24, e.bx + Math.sin(e.t * 2.6) * 70));
      if (e.kind === "tornado") { e.x += e.vx * dt; if (e.x < 24) { e.x = 24; e.vx = Math.abs(e.vx); } else if (e.x > FW - 24) { e.x = FW - 24; e.vx = -Math.abs(e.vx); } }
      if (e.kind === "dryer") { if (e.ph === 0 && e.y >= e.stopY) { e.ph = 1; e.vy = 0; e.hold = 1.1; } else if (e.ph === 1 && (e.hold -= dt) <= 0) { e.ph = 2; e.vy = 290 * tune.speed; } }
      if (e.kind === "cat") { e.x += e.vx * dt; e.y = e.by + Math.sin(e.t * 2.2) * 26; if (e.x < -60 || e.x > FW + 60) e.dead = true; }
      if (e.kind === "baby") { e.x = Math.min(FW - 16, Math.max(16, e.x + e.vx * dt)); e.vx *= Math.max(0, 1 - dt * 2.5); }
      if (e.kind === "cloud" || e.kind === "gift") e.x += Math.sin(e.t * 1.7) * 10 * dt;
      if (e.kind === "mini") e.x = clamp(e.bx + Math.sin(e.t * 2.2) * 18, 16, FW - 16);
      if (e.y > FH + 40) e.dead = true;
    }
    if (e.kind !== "meteor") for (const b of bullets) {
      if (b.dead || b.hitT > 0) continue;
      const rr = e.r + (b.beam ? 7 : b.kind === "missile" ? 6 : 4);
      if ((b.x - e.x) ** 2 + (b.y - e.y) ** 2 > rr * rr) continue;
      if (b.kind === "missile") { b.dead = true; explode(b.x, b.y, b.splash, b.dmg, e); S.play("missileHit", level); if (e.dead) break; continue; }
      damage(e, b.dmg);
      FX.hit(b.x, b.y - 4, b.home ? "#fff3a8" : (SHOT_LOOK[b.art] || SHOT_LOOK.pellet).c, b.pierce ? 3 : 2);
      if (!e.dead && e.kind !== "boss" && e.y > hudY() + 60) e.y -= 3;
      if (!e.dead) S.play(e.kind === "boss" ? "bossHit" : "hit");
      if (b.pierce) b.hitT = 0.12; else b.dead = true;
      if (e.dead) break;
    }
    if (!e.dead && e.kind === "mini" && player.inv <= 0 && !gate && (player.x - e.x) ** 2 + (player.y - e.y) ** 2 < (e.r + 14) ** 2) bumpMini(e);
    if (!e.dead && e.kind !== "gift" && e.kind !== "mini" && player.inv <= 0 && !gateHidden(e) && (player.x - e.x) ** 2 + (player.y - e.y) ** 2 < (e.r + 12) ** 2) { hurt(e.x);     if (e.kind !== "boss") { e.dead = true; FX.kill(e.x, e.y, e.r, { silentCombo: true }); } }
  }
  arms(dt, W()); pupTick(dt); updDrones(dt); updStealth(dt);
  for (const r of rain) {
    if (r.dead) continue;
    if (r.warn > 0) { if ((r.warn -= dt) <= 0) { acornSplit(r); continue; } }
    else { r.x += r.vx * dt; r.y += r.vy * dt; }
    if (r.art === "flake") r.x = r.bx + Math.sin(r.y * 0.035 + r.sway) * 26;
    if (r.spin) r.rot += r.spin * dt;
    if (r.big && r.vy && r.y >= r.burstY) { r.vy = 0; r.warn = SQ.bigWarn; S.play("warn"); }
    const hr = r.big ? 20 : r.spin ? 13 : 15;
    if (r.y > FH + 20) r.dead = true; else if ((player.x - r.x) ** 2 + (player.y - r.y) ** 2 < hr * hr) { r.dead = true; hurt(r.x); }
  }
  if (spill.length) updSpill(dt);
  if (flyers.length) updFlyers(rdt);
  for (const s of snacks) {
    s.t += dt; s.y += s.vy * dt; s.x += Math.sin(s.t * 1.6) * 16 * dt;
    const sd = Math.hypot(player.x - s.x, player.y - s.y);
    if (sd < tune.magnet * 0.8) { s.x += (player.x - s.x) * Math.min(1, dt * 5); s.y += (player.y - s.y) * Math.min(1, dt * 5); }
    if (sd < 30) { s.dead = true; sfx.star(); eatPizza(s); burst(s.x, s.y, "#ffd95a", 6); }
    else if (s.y > FH + 30) s.dead = true;
  }
  if (snacks.length) snacks = snacks.filter(s => !s.dead);
  for (const d of drops) {
    d.t += dt; d.y += d.vy * dt;
    const dd = Math.hypot(player.x - d.x, player.y - d.y);
    if (dd < tune.magnet) { d.x += (player.x - d.x) * Math.min(1, dt * 6); d.y += (player.y - d.y) * Math.min(1, dt * 6); }
    if (dd < 26) {
      d.dead = true; sfx.star();
      if (mode === "play" && quizCool <= 0 && !gate) openQuiz();
      else if (mode === "play") { addGauge(15); pops.push({ x: d.x, y: d.y - 20, t: -0.5, w: 46, art: "star" }); }
    }
    else if (d.y > FH + 30) d.dead = true;
  }
  for (const s of sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; if (!s.shape) s.vy += 260 * dt; }
  for (const c of clouds) { c.y += c.v * dt; if (c.y - c.r > FH) { c.y = -c.r; c.x = rnd(0, FW); } }
  skyY += dt * (42 + Math.min(60, wave * 2));
  for (const w of warns) { w.t -= dt; if (w.t <= 0) { w.dead = true; enemies.push({ kind: "meteor", x: w.x, y: spawnY() - 10, r: 15, hp: 1e9, max: 1e9, vy: 430, t: 0 }); } }
  warns = warns.filter(w => !w.dead);
  for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < 0.3);
  for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < 0.6); if (rings.length > 8) rings.splice(0, rings.length - 8);
  if (flash > 0) flash -= dt;
  trailT -= dt;
  if (trailT <= 0 && sparks.length < 80) { trailT = 0.14 - level * 0.012; sparks.push({ x: player.x + rnd(-7, 7), y: player.y + 40, vx: rnd(-25, 25), vy: rnd(40, 110), life: rnd(0.35, 0.6), shape: TRAILS[trail].id, color: TRAILS[trail].id === "rainbow" ? ["#ff7a9c", "#ffb24a", "#ffe45c", "#7dffb0", "#6fd3ff", "#b9a2ff"][Math.floor(Math.random() * 6)] : TRAILS[trail].id === "heart" ? "#ff6f9c" : TRAILS[trail].id === "flower" ? "#ffb7e0" : TRAILS[trail].id === "note" ? "#ffffff" : ["#ffe45c", "#ff9ec4", "#6fd3ff", "#7dffb0", "#b9a2ff"][level >= 8 ? Math.floor(Math.random() * 5) : level >= 6 ? 2 : level >= 4 ? 1 : 0] }); }
  bullets = bullets.filter(b => !b.dead); enemies = enemies.filter(e => !e.dead); drops = drops.filter(d => !d.dead);
  rain = rain.filter(r => !r.dead); sparks = sparks.filter(s => s.life > 0);
  if (shake > 0) shake -= dt; if (bannerT > 0) bannerT -= dt;
  if (!demo) $("dist").textContent = Math.floor(dist) + "m";
}
const SKYFILL = !!EDITION.skyFill, SNACK_ART = (EDITION.skyFill && EDITION.skyFill.snacks) || [];
const MINI_LOOK = ["baby", "bubble", "dust", "ember", "spark", "baby", "acorn"];
let fillT = 2, snackT = 4, snacks = [], flyers = [], pizzaTold = false;
const PIZZA_GAUGE = 12;
function gaugeSpot() {
  const el = $("ultFill"), bar = $("ultBar");
  if (el && bar && !bar.hidden && !bar.classList.contains("away")) { const r = el.getBoundingClientRect(); if (r.width) return { x: toField(r.left + Math.min(r.width, 60) * 0.5), y: toFieldY(r.top + r.height / 2) }; }
  return { x: 60, y: hudY() + 14 };
}
function eatPizza(s) {
  const can = mode === "play" && !FX.ultActive() && ultOn() && !ultStar && gauge < ULT_RULES.gaugeMax;
  flyers.push({ x: s.x, y: s.y, sx: s.x, sy: s.y, t: 0, art: s.art, give: can });
  if (!pizzaTold && can) { pizzaTold = true; FX.callout(EN ? "Pizza fills your SUPER!" : "피자를 먹으면 필살기가 차요!", 4, "#ffd95a", 2.2, !!gate); }
}
function updFlyers(rdt) {
  for (const f of flyers) {
    f.t += rdt; const k = Math.min(1, f.t / 0.5), e = k * k, T = gaugeSpot();
    f.x = f.sx + (T.x - f.sx) * e; f.y = f.sy + (T.y - f.sy) * e - Math.sin(k * Math.PI) * 60;
    if (k >= 1 && !f.done) {
      f.done = true;
      if (f.give) { addGauge(PIZZA_GAUGE); const b = $("ultBar"); if (b) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); } S.play("ultStarGet"); }
      FX.sparkleBurst(T.x, T.y, 8, ["#ffd95a", "#ffb24a", "#ffffff"]);
      pops.push({ x: T.x + 46, y: T.y + 4, t: -0.5, w: 0, txt: f.give ? "+" + PIZZA_GAUGE : (ultStar || gauge >= ULT_RULES.gaugeMax ? (EN ? "FULL" : "가득") : "") });
    }
  }
  if (flyers.length) flyers = flyers.filter(f => !f.done);
}
function drawFlyers() {
  for (const f of flyers) { const k = Math.min(1, f.t / 0.5), w = 40 * (1 - k * 0.45); ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.t * 9); sprite(f.art, 0, 0, w); ctx.restore(); }
}
function skyFill(dt) {
  if (enemies.some(e => e.kind === "boss") || isBossWave(wave)) return;
  if (!demo && wave < 2) return;
  let minis = 0; for (const e of enemies) if (e.kind === "mini") minis++;
  if ((fillT -= dt) <= 0) {
    fillT = (fightOf() ? rnd(fightOf().fill[0], fightOf().fill[1]) : rnd(1.3, 2.1)) * 0.7 + (wave < 3 ? 1.2 : wave < 4 ? 0.5 : 0.2);
    const busy = !demo && wave >= 4, rowN = busy ? 6 : wave >= 3 ? 5 : 4;
    if (enemies.length + rowN <= (busy ? 20 : 16) && minis + rowN <= (busy ? 14 : 11)) {
      const look = MINI_LOOK[Math.min(zone, MINI_LOOK.length - 1)], hp0 = Math.max(1, Math.ceil(enemyHp(wave) * tune.hp * 0.3), powerHp(0.035)), hp = Math.max(1, Math.round(hp0 * 0.6 * 2) / 2);
      const shape = Math.random(), dir = Math.random() < 0.5 ? -1 : 1, sp = 0.12, half = (rowN - 1) / 2;
      const x0 = shape < 0.4 ? rnd(0.15, 0.85) : rnd(0.12 + half * sp, 0.88 - half * sp), hole = shape >= 0.4 && shape < 0.7 ? Math.floor(rnd(0, rowN)) : -1;
      for (let i = 0; i < rowN; i++) {
        if (i === hole) continue;
        const fx = shape < 0.4 ? x0 + dir * i * 0.09 : x0 + (i - half) * sp, fy = shape < 0.4 ? i * 34 : shape < 0.7 ? 0 : Math.abs(i - half) * 30;
        const x = 26 + clamp(fx, 0.04, 0.96) * (FW - 52); enemies.push({ kind: "mini", look, x, bx: x, y: spawnY() - fy, r: 14, hp, max: hp, vy: 78, t: shape < 0.4 ? i * 0.6 : 0 });
      }
    }
  }
  if (SNACK_ART.length && (snackT -= dt) <= 0) {
    const early = wave <= 2, n = early ? 3 : 1, x0 = rnd(80, FW - 80), art = SNACK_ART[Math.floor(Math.random() * SNACK_ART.length)];
    snackT = early ? rnd(4.5, 6.5) : rnd(9, 13);
    for (let i = 0; i < n; i++) snacks.push({ x: clamp(x0 + (i - (n - 1) / 2) * 46, 30, FW - 30), y: spawnY() - Math.abs(i - (n - 1) / 2) * 28, vy: 58, t: rnd(0, 6), art });
  }
}
function drawMini(e, hit) {
  const x = e.x, y = e.y + Math.sin(e.t * 4) * 2, L = e.look;
  ctx.fillStyle = "rgba(24,30,84,.55)"; ctx.beginPath(); ctx.arc(x, y + 3, 19, 0, 7); ctx.fill();
  if (L === "baby" || L === "acorn") { ctx.save(); ctx.translate(x, y); if (L === "acorn") ctx.rotate(e.t * 2); const ok = sprite(L, 0, 0, L === "acorn" ? 28 : 34, hit); ctx.restore(); if (ok) return; }
  if (L === "bubble") {
    ctx.fillStyle = hit ? "rgba(255,255,255,.9)" : "rgba(170,235,255,.45)"; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.ellipse(x - 5, y - 6, 4, 2.5, -0.6, 0, 7); ctx.fill();
    ctx.fillStyle = "#1c2350"; ctx.beginPath(); ctx.arc(x - 4, y + 1, 1.6, 0, 7); ctx.arc(x + 4, y + 1, 1.6, 0, 7); ctx.fill(); return;
  }
  if (L === "spark") { ctx.drawImage(FX.glow("#ff9ef0"), x - 22, y - 22, 44, 44); ctx.save(); ctx.translate(x, y); ctx.rotate(e.t * 3); star(0, 0, 12, hit ? "#ffffff" : "#ffd0f6"); ctx.restore(); return; }
  puff(x, y, 15, hit ? "#ffffff" : L === "dust" ? "#c9c0b2" : L === "ember" ? "#ffb48a" : "#a9b6e6", "smile");
}
function puff(x, y, r, body, face) {
  ctx.fillStyle = body;
  ctx.beginPath();
  for (const [cx, cy, cr] of [[x - r * 0.55, y + r * 0.1, r * 0.62], [x + r * 0.55, y + r * 0.1, r * 0.62], [x, y - r * 0.25, r * 0.78]]) { ctx.moveTo(cx + cr, cy); ctx.arc(cx, cy, cr, 0, Math.PI * 2); }
  ctx.fill();
  if (!face) return;
  ctx.fillStyle = "#1c2350";
  ctx.beginPath(); ctx.arc(x - r * 0.26, y - r * 0.12, r * 0.09, 0, 7); ctx.arc(x + r * 0.26, y - r * 0.12, r * 0.09, 0, 7); ctx.fill();
  ctx.strokeStyle = "#1c2350"; ctx.lineWidth = 2; ctx.lineCap = "round";
  ctx.beginPath();
  if (face === "grump") { ctx.moveTo(x - r * 0.2, y + r * 0.2); ctx.quadraticCurveTo(x, y + r * 0.08, x + r * 0.2, y + r * 0.2); ctx.moveTo(x - r * 0.42, y - r * 0.34); ctx.lineTo(x - r * 0.14, y - r * 0.24); ctx.moveTo(x + r * 0.42, y - r * 0.34); ctx.lineTo(x + r * 0.14, y - r * 0.24); }
  else { ctx.moveTo(x - r * 0.18, y + r * 0.1); ctx.quadraticCurveTo(x, y + r * 0.28, x + r * 0.18, y + r * 0.1); }
  ctx.stroke();
}
function star(x, y, r, color) {
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.46 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
let solidFlight=false;
function drawFlightLayer(focus) {
  if(!flight || !window.ZDepth?.fly)return false;
  const visible = mode !== "start" || demo;
  return window.ZDepth.fly(ctx,FW,FH,player,clock,PILOTS[pilot].art,FX.planeFlash,enemies,focus,calmUser||FX.reduced(),level,visible,skyY,snacks,drops);
}
function drawPlane() {
  if (!demo && mode === "play" && !gate) window.ZField?.flight(ctx, window.ZGrowth.partner, player.x, player.y, 64, clock, bossMood > .2, false);
  const w = W();
  if (!solidFlight && !FX.OFF.plane) FX.engineGlow(player.x, player.y);
  if (!solidFlight && !FX.OFF.plane && !(flight && gate)) FX.muzzleAura(player.x, player.y - 34, level, weaponColor());
  const blink = !(flight && gate) && player.inv > 0 && !FX.ultActive() && FX.planeFlash <= 0 && Math.floor(player.inv * 7) % 2;
  ctx.save(); ctx.translate(player.x, player.y); if (blink) ctx.globalAlpha = 0.72;
  if (w.aura && !(flight && gate)) { ctx.save(); ctx.rotate(clock * 1.8); ctx.drawImage(aura, -52, -50, 104, 104); ctx.restore(); }
  if (w.helpers && !(flight && gate)) for (const k of [-1, 1]) sprite("helper", k * 48, 12 + Math.sin(clock * 4 + k) * 3, 30);
  const sq = FX.squash;
  ctx.save(); ctx.translate(0, sq.dy); ctx.rotate(player.tilt * 0.2); ctx.scale((1 - Math.abs(player.tilt) * 0.16) * sq.sx, sq.sy);
  if (solidFlight && !window.ZDepth.paintedPlane) {
    const wear=window.ZIZZAN?.wear, im=ART[PILOTS[pilot].art];
    if(wear&&im&&!window.ZDepth.pilotHat)for(const side of ["back","front"])wear(ctx,im,-25,-42,50,51,side,PILOTS[pilot].art);
    if(blink){ctx.globalAlpha=.8;ctx.drawImage(bubble,-43,-45,86,86);}
  } else if (!(flight && flight.pilot(ctx, PILOTS[pilot].art, window.ZIZZAN?.wear, demo, !!gate, clock, calmUser || FX.reduced(), FX.planeFlash,player.tilt))) {
  const PS = EDITION.pilotScale || 1;
  const dk = EDITION.pilotDark === false ? null : DARK[PILOTS[pilot].art]; if (dk && !FX.OFF.plane) {
   const im = ART[PILOTS[pilot].art], hw = 64 * PS, hh = hw * im.height / im.width; ctx.drawImage(dk, -hw / 2, -hh / 2, hw, hh); }
  const ZW = window.ZIZZAN && window.ZIZZAN.wear, PIM = ART[PILOTS[pilot].art], PW = 56 * PS, PH = PIM ? PW * PIM.height / PIM.width : 0;
  if (ZW && PIM) ZW(ctx, PIM, -PW / 2, -PH / 2, PW, PH, "back", PILOTS[pilot].art);
  if (!sprite(PILOTS[pilot].art, 0, 0, 56 * PS)) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(0, 0, 10, 24, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#ff8fb4"; ctx.fillRect(-30, 4, 60, 9); }
  if (ZW && PIM) ZW(ctx, PIM, -PW / 2, -PH / 2, PW, PH, "front", PILOTS[pilot].art);
  if (FX.planeFlash > 0 && WHITE[PILOTS[pilot].art]) { ctx.globalAlpha = Math.min(1, FX.planeFlash * 4); sprite(PILOTS[pilot].art, 0, 0, 56 * PS * (1 + FX.planeFlash * 0.5), true); ctx.globalAlpha = 1; }
  }
  const GUNS = EDITION.pilotGuns !== false;
  if (GUNS && w.guns >= 2) for (const k of [-1, 1]) sprite("gun", k * 17, 2, 15);
  if (GUNS && w.guns >= 4) for (const k of [-1, 1]) sprite("gun", k * 25, 7, 13);
  ctx.restore();
  if (shield > 0 && !(flight && gate)) { ctx.drawImage(bubble, -46, -44, 92, 92); if (shield > 1) { ctx.globalAlpha = 0.7; ctx.drawImage(bubble, -54, -52, 108, 108); ctx.globalAlpha = 1; } }
  ctx.restore();
}
let paneled = false;
function render() {
  if (FX.setHideCombo) FX.setHideCombo(!!gate || warns.length > 0);     { const pn = mode === "quiz" || mode === "pause"; if (pn !== paneled) { paneled = pn; document.body.classList.toggle("paneled", pn); } } if (mode === "over") FX.clearCallout();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const focus = flight && gate && !demo;
  const scenery = flight && flight.sea(ctx, canvas.width, canvas.height, player.x / FW, skyY, calmUser || FX.reduced(),focus);
  if (!scenery && bg) ctx.drawImage(bg, 0, 0);
  const k = scale * dpr, cz = focus ? 1 : FX.cam.z, cx = FW / 2, cy = FH / 2;
  ctx.setTransform(k * cz, 0, 0, k * cz, offX * dpr + k * (cx * (1 - cz) + (focus ? 0 : FX.cam.x)), k * (cy * (1 - cz) + (focus ? 0 : FX.cam.y)));
  solidFlight=drawFlightLayer(!!focus);
  if (offX > 4) {
    const side = offX / scale + 30, st = !scenery && sky(0.4);
    if (st) { const tw = FW + 24, th = tw * st.height / st.width; for (let y = (skyY % th) - th; y < FH + 12; y += th) for (let x = -tw; x > -side - tw; x -= tw) { ctx.drawImage(st, x, y, tw, th + 0.5); ctx.drawImage(st, FW - x - tw, y, tw, th + 0.5); } }
    for (const [from, to, x] of [[0, -side, -side], [FW, FW + side, FW]]) { const g = ctx.createLinearGradient(from, 0, to, 0); g.addColorStop(0, "rgba(8,12,40,0)"); g.addColorStop(Math.min(1, 150 / side), "rgba(8,12,40,.42)"); g.addColorStop(1, "rgba(8,12,40,.5)"); ctx.fillStyle = g; ctx.fillRect(x, 0, side, FH); }
  }
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, FW, FH); ctx.clip();
  if (!solidFlight && !scenery) {
  const tile = sky(FX.OFF.tint ? 0 : isBossWave(wave) && enemies.length ? 0.36 : level >= 7 ? 0.32 : 0.24);
  if (tile) { const th = FW * tile.height / tile.width; for (let y = (skyY % th) - th; y < FH + 12; y += th) ctx.drawImage(tile, -12, y, FW + 24, th + 0.5); }
  else { ctx.fillStyle = "#2a4f8f"; ctx.fillRect(-12, 0, FW + 24, FH); ctx.globalAlpha = 0.16; for (const c of clouds) puff(c.x, c.y, c.r, "#ffffff"); ctx.globalAlpha = 1; }
  }
  if (flight) flight.thinking(!!focus && mode === "play");
  if (focus) {
    const boss = enemies.find(e => e.kind === "boss");
    flight.scene(ctx, FW, FH, gate, hudY(), !solidFlight && boss && bossArt(boss.who || "boss"), sprite);
    drawPlane();
    drawGate(); drawTut(); ctx.globalAlpha = 1;
    ctx.restore();
    return;
  }
  if(!solidFlight)drawZoneTint();
  if(!solidFlight)FX.drawBack(42 + Math.min(60, (wave || 0) * 2), lastRdt);
  if(!solidFlight)for (const s of snacks) { ctx.globalAlpha = 0.8; ctx.fillStyle = "rgba(255,170,40,.4)"; ctx.beginPath(); ctx.arc(s.x, s.y, 16, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(120,50,10,.6)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.sin(s.t * 2) * 0.25); sprite(s.art, 0, 0, 24); ctx.restore(); ctx.globalAlpha = 1; }
  const solidStars = solidFlight && window.ZDepth?.starPickups;
  for (const d of drops) {
    if (solidStars) {
      const pulse = FX.reduced() ? 0 : Math.sin(d.t * 6);
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(FX.glow("#ffd36b"), d.x - 30, d.y - 30, 60, 60);
      ctx.globalAlpha = 0.55 + 0.25 * pulse; ctx.strokeStyle = "#fff0a0"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(d.x, d.y, 25 + pulse * 3, 0, 7); ctx.stroke();
      ctx.restore();
      continue;
    }
    ctx.fillStyle = "rgba(255,240,150,.38)"; ctx.beginPath(); ctx.arc(d.x, d.y, 24 + Math.sin(d.t * 6) * 3, 0, 7); ctx.fill(); if (!sprite("star", d.x, d.y, 38)) star(d.x, d.y, 15, "#ffd95a");
  }
  for (const e of enemies) {
    if(solidFlight && window.ZDepth.storm(e)){
      ctx.globalAlpha=1;
      if(e.kind==="dryer" && e.ph===1)dashLane(e.x,e.y+34,e.t);
      if(e.kind==="boss"){
        if(e.wind>0){
          const k=1-e.wind/SQ.wind;
          ctx.drawImage(FX.glow("#ffd36b"),e.x-30,e.y+10,60,60);
          sprite(bossInfo(e.who).shot||"acorn",e.x,e.y+40-k*6,12+k*14);
        }
        bossBar(e);
      }
      continue;
    }
    const hit = e.flash > 0 && mode !== "over";
    ctx.globalAlpha = (e.age || 0) < 0.3 ? Math.max(0, (e.age || 0) / 0.3) : 1;
    if (e.kind !== "boss" && e.y < hudBottom + 44) ctx.globalAlpha *= 0.3;
    if (gateHidden(e)) ctx.globalAlpha *= 0.22;
    const bob = Math.sin(e.t * 3) * 1.5;
    if (e.kind === "boss" && e.wind > 0) {
      const k = 1 - e.wind / SQ.wind, wx = e.x + Math.sin(e.wind * 60) * 5, art = bossInfo(e.who).shot || "acorn";
      if (!sprite(bossArt(e.who), wx, e.y + bob, bossInfo(e.who).size || 160, hit)) puff(wx, e.y, e.r, "#8a5a3a", "grump");
      ctx.drawImage(FX.glow("#ffd36b"), e.x - 30, e.y + 10, 60, 60); sprite(art, e.x, e.y + 40 - k * 6, 12 + k * 14);
      bossBar(e);
    }
    else if (e.kind === "boss") { if (!sprite(bossArt(e.who || "boss"), e.x, e.y + bob, bossInfo(e.who).size || (e.who === "boss" || !e.who ? 176 : 160), hit)) puff(e.x, e.y, e.r, hit ? "#ffffff" : "#4a4f7c", "grump"); bossBar(e); }
    else if (e.kind === "tornado" && sprite("tornado", e.x + Math.sin(e.t * 14) * 1.5, e.y, 46, hit)) {}
    else if (e.kind === "hail" && sprite("hail", e.x, e.y + bob, 76, hit)) {}
    else if (e.kind === "baby" && sprite("baby", e.x, e.y, 36, hit)) {}
    else if (e.kind === "dryer") { if (e.ph === 1) dashLane(e.x, e.y + 34, e.t);   if (!sprite("dryer", e.x + (e.ph === 1 ? Math.sin(e.t * 40) * 2.5 : 0), e.y + (e.ph === 0 ? bob : 0), 64, hit)) puff(e.x, e.y, e.r, hit ? "#ffffff" : "#f3c9a8", "grump"); }
    else if (e.kind === "cat") { ctx.save(); ctx.translate(e.x, e.y); if (e.vx < 0) ctx.scale(-1, 1); const ok = sprite("cat", 0, 0, 74, hit); ctx.restore(); if (!ok) puff(e.x, e.y, e.r, hit ? "#ffffff" : "#b59cff", "smile"); }
    else if (e.kind === "tornado" || e.kind === "hail" || e.kind === "baby") puff(e.x, e.y, e.r, hit ? "#ffffff" : "#bcd3ee", "grump");
    else if (e.kind === "mini") drawMini(e, hit);
    else if (e.kind === "meteor") continue;
    else if (e.kind === "gift" && sprite("gift", e.x, e.y + 24 + bob, 44, hit)) {}
    else if (e.kind === "bolt" && sprite("bolt", e.x, e.y, 36, hit)) {}
    else if ((e.kind === "cloud" || e.kind === "zig") && sprite(e.kind, e.x, e.y + bob, e.kind === "zig" ? 60 : 68, hit)) {}
    else if (e.kind === "gift") { ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(e.x, e.y + e.r); ctx.lineTo(e.x, e.y + e.r + 16); ctx.stroke(); ctx.fillStyle = hit ? "#ffffff" : "#ff9ec4"; ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r * 0.86, e.r, 0, 0, 7); ctx.fill(); star(e.x, e.y, 10, "#ffd95a"); }
    else if (e.kind === "bolt") { ctx.fillStyle = hit ? "#ffffff" : "#ffe45c"; ctx.beginPath(); ctx.moveTo(e.x + 4, e.y - 18); ctx.lineTo(e.x - 10, e.y + 2); ctx.lineTo(e.x - 1, e.y + 2); ctx.lineTo(e.x - 5, e.y + 18); ctx.lineTo(e.x + 10, e.y - 3); ctx.lineTo(e.x + 1, e.y - 3); ctx.closePath(); ctx.fill(); }
    else puff(e.x, e.y, e.r, hit ? "#ffffff" : e.kind === "zig" ? "#b9a2ff" : "#8f9bd6", e.kind === "zig" ? "smile" : "grump");
  }
  ctx.globalAlpha = 1;
  FX.drawDim();
  if (smoke.length) { ctx.fillStyle = "#eef2ff"; for (const s of smoke) { const k = s.t / 0.5; ctx.globalAlpha = (1 - k) * 0.6; ctx.beginPath(); ctx.arc(s.x, s.y, 3.5 + k * 11, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  const wNow = mode !== "start" || demo ? W() : null;
  const hiQ = FX.qualityNow() >= 0.6, topQ = FX.qualityNow() >= 0.9;
  const soft = flight && (level >= 7 || demo || flight.rewarding());
  if (wNow && wNow.laser && !(mode === "quiz" && !$("fork").hidden)) {
    const L = wNow.laser, tex = BEAM[L.color] || BEAM.pink, flick = 0.82 + Math.sin(clock * 40) * 0.12, hx = beamHex[L.color] || "#ff60aa";
    for (const b of L.beams) {
      const cw = calmUser ? 0.62 : soft ? 0.85 : 1, ca = calmUser ? 0.5 : soft ? 0.75 : 1;
      const g = beamGeo(b), len = (g.oy + 20) / Math.max(0.3, -g.sy), half = 1.15 * cw * L.w * (1.1 + Math.sin(clock * 9 + b[1]) * 0.05);
      ctx.save(); ctx.translate(g.ox, g.oy); ctx.rotate(g.a);
      if (hiQ && !calmUser) { ctx.globalAlpha = 0.85 * ca; ctx.drawImage(FX.darkStrip, -half * 2.6, -len, half * 5.2, len); }
      ctx.globalCompositeOperation = "lighter";
      if (hiQ) { ctx.globalAlpha = 0.28 * ca; ctx.drawImage(tex, -half * 2.4, -len, half * 4.8, len); }
      ctx.globalAlpha = 0.85 * ca; ctx.drawImage(tex, -half, -len, half * 2, len);
      ctx.globalAlpha = ca; ctx.fillStyle = "#ffffff"; const core = Math.max(3, L.w * 0.42); ctx.fillRect(-core / 2, -len, core, len);
      if (hiQ) { ctx.globalAlpha = 0.5 * ca; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.lineCap = "round";
        for (let i = 0; i < 5; i++) { const yy = -((clock * 900 + i * len / 5) % len); ctx.beginPath(); ctx.moveTo(-half * 0.6, yy); ctx.lineTo(0, yy - 22); ctx.lineTo(half * 0.6, yy); ctx.stroke(); } }
      ctx.globalAlpha = 1; const mz = L.w * (hiQ ? 3.2 : 2) + Math.sin(clock * 12) * 2; ctx.drawImage(FX.glow(hx), -mz, -mz, mz * 2, mz * 2);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 0, L.w * 0.75, 0, 7); ctx.fill();
      ctx.restore();
      ctx.globalCompositeOperation = "lighter";
      for (const e of enemies) {
        if (!targetable(e)) continue;
        const rx = e.x - g.ox, ry = e.y - g.oy, along = rx * g.sx + ry * g.sy;
        if (along < -e.r || Math.abs(rx * g.sy - ry * g.sx) > e.r + L.w / 2) continue;
        const d = Math.max(0, along - e.r * 0.5), px = g.ox + g.sx * d, py = g.oy + g.sy * d, fs = L.w * 3.4 * cw * (1 + Math.sin(clock * 11 + e.x) * 0.08);
        ctx.globalAlpha = 0.9 * ca; ctx.drawImage(FX.glow(hx), px - fs, py - fs, fs * 2, fs * 2);
        ctx.globalAlpha = ca; ctx.drawImage(FX.glow("#ffffff"), px - fs * 0.45, py - fs * 0.45, fs * 0.9, fs * 0.9);
      }
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    }
  }
  for (const b of bullets) {
    ctx.globalAlpha = b.y < hudBottom + 8 ? 0.25 : 1;
    if (b.kind === "missile") {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
      const fl = 1 + Math.sin(clock * 14 + b.x * 0.1) * 0.12; ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(FX.glow("#ff6a1a"), -17, 8, 34, 52 * fl); ctx.drawImage(FX.glow("#ffd24a"), -10, 12, 20, 30 * fl);
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(0, 21, 3.4, 8 * fl, 0, 0, 7); ctx.fill(); ctx.globalCompositeOperation = "source-over";
      const mi = ZZ_IMG.missile; if (mi && mi.width) { const mh = 50, mw = mh * mi.width / mi.height; ctx.drawImage(mi, -mw / 2, -mh * 0.62, mw, mh); } else ctx.drawImage(missileTex, -8, -18, 16, 36);
      ctx.restore();
    }
    else if (b.home) {
      if (b.hist) { ctx.lineCap = "round"; let px = b.x, py = b.y; for (let i = 1; i < 8; i++) { const j = ((b.hi - i) & 7) * 2, qx = b.hist[j], qy = b.hist[j + 1]; if (qx !== qx) break; ctx.globalAlpha = 0.75 * (1 - i / 8); ctx.strokeStyle = i & 1 ? "#ffe45c" : "#ff9ec4"; ctx.lineWidth = 7 * (1 - i / 9); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(qx, qy); ctx.stroke(); px = qx; py = qy; } ctx.globalAlpha = 1; }
      const hs = EDITION.calmFx || calmUser ? 15 : 20; ctx.drawImage(FX.glow("#ffe45c"), b.x - hs * 0.8, b.y - hs * 0.8, hs * 1.6, hs * 1.6);
      if (!sprite("star", b.x, b.y, hs)) star(b.x, b.y, hs * 0.4, "#fff3a8");
    }
    else {
      const look = SHOT_LOOK[b.art] || SHOT_LOOK.pellet, c = b.art === "rainbow" ? RAINBOW4[Math.floor((b.y + b.x) / 24) & 3] : look.c, s = look.s;
      const bs = solidFlight ? (b.wing ? .5 : .68) : soft ? 1.05 : b.wing ? 1 : 1.35;
      if (soft) ctx.globalAlpha *= .88;
      if (!solidFlight && hiQ) { const ga = ctx.globalAlpha; ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = ga * 0.55; ctx.drawImage(FX.glow(c), b.x - 13 * bs, b.y - 18 * bs, 26 * bs, 34 * bs); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = ga; }
      if (!FX.OFF.bglow) { if (hiQ) { const im = FX.bullet(c, look.tl); ctx.drawImage(im, b.x - 16 * bs, b.y - 32 * bs, 32 * bs, im.height * bs); } else ctx.drawImage(FX.capsule(c), b.x - 9 * bs, b.y - 20 * bs, 18 * bs, 32 * bs); }
      if (!solidFlight && b.art !== "pellet" && b.art && topQ && !b.wing) sprite(b.art, b.x, b.y - 6, s * 0.8);
    }
  }
  ctx.globalAlpha = 1;
  for (const m of bombs) { ctx.drawImage(FX.glow("#ffd23a"), m.x - 22, m.y - 22, 44, 44); ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.t * 5); ctx.drawImage(bombTex, -15, -16, 30, 32); ctx.restore(); }
  for (const m of booms) {
    for (let i = 3; i >= 1; i--) { const tt = Math.max(0, m.t - i * 0.035), th = tt / m.T * Math.PI * 2, gx = player.x + m.k * 58 * Math.sin(th), gy = player.y - 26 - 120 * (1 - Math.cos(th)); ctx.globalAlpha = 0.22 * (4 - i) / 3; ctx.save(); ctx.translate(gx, gy); ctx.rotate(tt * 16 * m.k); ctx.drawImage(boomTex, -15, -15, 30, 30); ctx.restore(); }
    ctx.globalAlpha = 1; ctx.drawImage(FX.glow("#ffb24a"), m.x - 24, m.y - 24, 48, 48);
    ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.t * 16 * m.k); ctx.drawImage(boomTex, -17, -17, 34, 34); ctx.restore();
  }
  for (const z of zaps) {
    const still = FX.reduced();
    if (!z.path || (!still && clock - z.rt > 0.06)) {   // re-roll the jagged path a few times while it lives: real lightning crackles
      z.rt = clock; const nodes = z.pts.filter((p, i) => i % 4 === 0), path = [nodes[0]];
      for (let i = 1; i < nodes.length; i++) { const [x1, y1] = nodes[i - 1], [x2, y2] = nodes[i]; zzJag(x1, y1, x2, y2, Math.min(70, Math.hypot(x2 - x1, y2 - y1) * 0.3), path); }
      z.path = path; z.br = [];
      for (let k = 0; k < (z.big ? 4 : 2) && path.length > 3; k++) {
        const q = path[1 + Math.floor(Math.random() * (path.length - 2))], an = -Math.PI / 2 + rnd(-1.4, 1.4), l = rnd(22, z.big ? 60 : 42), br = [q];
        zzJag(q[0], q[1], q[0] + Math.cos(an) * l, q[1] + Math.sin(an) * l, l * 0.45, br); z.br.push(br);
      }
    }
    const life = Math.min(1, z.t / 0.12), fl = still ? 1 : 0.78 + 0.22 * Math.random();
    const line = (pts) => { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); };
    ctx.save(); ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.globalAlpha = 0.28 * life; ctx.strokeStyle = "#140a3c"; ctx.lineWidth = z.big ? 11 : 8; line(z.path);   // faint shadow so it reads on a bright sky
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.2 * life * fl; ctx.strokeStyle = "#3d8bff"; ctx.lineWidth = z.big ? 24 : 17; line(z.path);
    ctx.globalAlpha = 0.55 * life * fl; ctx.strokeStyle = "#7fe6ff"; ctx.lineWidth = z.big ? 8 : 6; line(z.path);
    for (const br of z.br) { ctx.globalAlpha = 0.45 * life * fl; ctx.strokeStyle = "#7fe6ff"; ctx.lineWidth = 4; line(br); }
    ctx.globalAlpha = life; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = z.big ? 3 : 2.2; line(z.path);
    for (const br of z.br) { ctx.globalAlpha = 0.85 * life * fl; ctx.lineWidth = 1.2; line(br); }
    if (hiQ) { const g = FX.glow("#9fe8ff"); z.pts.forEach((q, i) => { if (i % 4) return; const r = (i ? (z.big ? 34 : 26) : 18) * fl; ctx.globalAlpha = 0.85 * life; ctx.drawImage(g, q[0] - r, q[1] - r, 2 * r, 2 * r); }); }
    ctx.restore();
  } ctx.globalAlpha = 1;
  for (const s of sparks) {
    ctx.globalAlpha = Math.min(1, s.life * 3); ctx.fillStyle = s.color;
    if (s.shape === "heart") { ctx.beginPath(); ctx.moveTo(s.x, s.y + 5); ctx.bezierCurveTo(s.x - 9, s.y - 2, s.x - 4, s.y - 8, s.x, s.y - 3); ctx.bezierCurveTo(s.x + 4, s.y - 8, s.x + 9, s.y - 2, s.x, s.y + 5); ctx.fill(); }
    else if (s.shape === "star") star(s.x, s.y, 6, s.color);
    else if (s.shape === "flower") { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566; ctx.moveTo(s.x + Math.cos(a) * 3.5 + 3, s.y + Math.sin(a) * 3.5); ctx.arc(s.x + Math.cos(a) * 3.5, s.y + Math.sin(a) * 3.5, 3, 0, 7); } ctx.fill(); ctx.fillStyle = "#ffe45c"; ctx.beginPath(); ctx.arc(s.x, s.y, 2.2, 0, 7); ctx.fill(); }
    else if (s.shape === "note") { ctx.font = "900 15px PlayNunito, PlayRound, 'Pretendard Variable', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("♪", s.x, s.y + 5); }
    else if (s.shape === "rainbow") { ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, 7); ctx.fill(); }
    else ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
  } ctx.globalAlpha = 1;
  for (const p of pops) { if (p.txt !== undefined) { if (p.txt) { const k = (p.t + 0.5) / 0.8; ctx.globalAlpha = Math.min(1, (1 - k) * 2.5); FX.label(p.txt, p.x, p.y - k * 18, 20, "#ffe45c"); } continue; } if (p.art) { const k = (p.t + 0.5) / 0.8; ctx.globalAlpha = Math.min(1, (1 - k) * 2.5); sprite(p.art, p.x, p.y - k * 50, p.w); continue; } const k = p.t / 0.3; ctx.globalAlpha = 1 - k * k; sprite("pop", p.x, p.y, p.w * (0.45 + k * 0.75)); } ctx.globalAlpha = 1;
  if (flyers.length) drawFlyers();
  FX.drawWorld();
  for (const s of spill) { if (s.delay > 0) continue; ctx.globalAlpha = Math.min(1, (s.life - s.t) * 2.5, s.t * 8); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot); sprite(s.art, 0, 0, s.w); ctx.restore(); } ctx.globalAlpha = 1;
  for (const w of warns) {
    if (Math.floor(w.t * 8) % 2) continue;
    ctx.fillStyle = "rgba(255,90,90,.16)"; ctx.fillRect(w.x - 18, 0, 36, FH);
    ctx.fillStyle = "#ff5a5a"; ctx.beginPath(); ctx.arc(w.x, hudBottom + 62, 15, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "900 22px PlayNunito, PlayRound, 'Pretendard Variable', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("!", w.x, hudBottom + 70);
  }
  if (mode !== "start" || demo) { drawPlane(); drawDrones(); drawStealth(); }
  if (wNow && wNow.orb) {
    ctx.lineCap = "round";
    for (let i = 0; i < wNow.orb.n; i++) {
      const a = orbAng + i * Math.PI * 2 / wNow.orb.n;
      if (hiQ) { ctx.globalAlpha = 0.45; ctx.strokeStyle = "#7fe8ff"; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(player.x, player.y, 46, a - 0.85, a); ctx.stroke();
        ctx.globalAlpha = 0.8; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(player.x, player.y, 46, a - 0.5, a); ctx.stroke(); ctx.globalAlpha = 1; }
      const ox = player.x + Math.cos(a) * 46, oy = player.y + Math.sin(a) * 46;
      ctx.drawImage(FX.glow("#7fe8ff"), ox - 22, oy - 22, 44, 44); ctx.drawImage(orbTex, ox - 14, oy - 14, 28, 28);
    }
  }
  for (const r of rings) { const k = r.t / 0.6; ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.color || "#ffe45c"; ctx.lineWidth = 7 * (1 - k) + 1; ctx.beginPath(); ctx.arc(r.x, r.y, 20 + k * (r.max || 330), 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
  drawUltStar();
  if (player.stun > 0 && !demo) for (let k = 0; k < 3; k++) { const an = clock * 6 + k * 2.094; FX.label("✦", player.x + Math.cos(an) * 22, player.y - 52 + Math.sin(an) * 7, 15, "#fff6a8"); }
  for (const r of rain) { FX.drawDanger(r.x, r.y, r.big ? 24 : 14); if (r.spin) { drawAcorn(r); continue; } if (r.art !== "flake") { ctx.fillStyle = "rgba(20,30,80,.55)"; ctx.beginPath(); ctx.arc(r.x, r.y + 1, 11, 0, 7); ctx.fill(); }
    if (r.art === "flake" ? sprite("flake", r.x, r.y, 24) : sprite("drop", r.x, r.y, 20)) continue; ctx.fillStyle = "#9fe2ff"; ctx.beginPath(); ctx.ellipse(r.x, r.y, 5, 8, 0, 0, 7); ctx.fill(); }
  for (const e of enemies) if (e.kind === "meteor") { FX.drawDanger(e.x, e.y - 6, 24); if (!sprite("meteor", e.x, e.y - 12, 36)) { ctx.fillStyle = "#c9762f"; ctx.beginPath(); ctx.arc(e.x, e.y, 15, 0, 7); ctx.fill(); } }
  if (gate) drawGate();
  FX.drawTop();
  drawBossBar(); drawTut();
  if (bannerT > 0 && mode === "play") { ctx.globalAlpha = Math.min(1, bannerT * 4);
    ctx.font = (bannerBig ? "900 22px" : "800 19px") + " PlayNunito, PlayRound, 'Pretendard Variable', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(16,26,80,.85)"; ctx.fillStyle = bannerBig ? "#ffe45c" : "#ffffff";
    const lines = []; let cur = ""; for (const w of String(banner).split(" ")) { const t = cur ? cur + " " + w : w; if (cur && ctx.measureText(t).width > FW - 28) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur);
    const lh = bannerBig ? 27 : 24, y0 = FH * 0.56 - (lines.length - 1) * lh / 2;
    lines.forEach((ln, i) => { ctx.strokeText(ln, FW / 2, y0 + i * lh); ctx.fillText(ln, FW / 2, y0 + i * lh); }); ctx.globalAlpha = 1; }
  if (flight && !demo && mode === "play") flight.celebrate(ctx, FW, FH, hudY(), player, calmUser || FX.reduced());
  ctx.restore();
}
let last = performance.now(), lastRdt = 0, lastFrameAt = 0;
function advance(rdt) {
  lastRdt = rdt;
  if (flight && mode === "play") flight.tick(rdt);
  updBossMood(rdt);
  const playing = (mode === "play" || demo) && !document.hidden;
  const ts = playing ? FX.timeScale() : 0, dt = rdt * ts;
  if (playing && quizCool > 0) quizCool -= dt;
  if (playing && !demo && mode === "play" && EDITION.quizGates && !gate && !FX.ultActive() && bossMood < 0.05) { gateWait += dt;     if (gateWait > 20 && quizCool <= 0) openQuiz(); }
  if (playing && demo) {
    demoPilot(rdt); S.gate(true);
    try { update(dt, rdt); } finally { S.gate(false); }
  } else if (playing) {
    if (!FX.ultActive()) FX.speedLines(window.ZDepth ? 0 : level >= 8 ? 0.6 : level >= 5 ? 0.3 : 0);
    if (bossMood > 0.3) FX.edgeGlow("#ff3355", 0.4 + 0.25 * Math.sin(clock * 3)); else FX.edgeGlow(weaponColor(), level >= 8 ? 1 : level >= 7 ? 0.5 : 0);
    update(dt, rdt);
  } else if (mode !== "play" && mode !== "pause") { skyY += rdt * 42; for (const c of clouds) { c.y += c.v * rdt; if (c.y - c.r > FH) { c.y = -c.r; c.x = rnd(0, FW); } } }
  FX.update(mode === "quiz" || mode === "pause" ? 0 : dt || (mode === "play" || demo ? 0 : rdt), rdt);
  paintGauge();
}
function frame(now) {
  const rdt = Math.min(0.034, Math.max(0, (now - last) / 1000)); last = now; clock += rdt;
  const t0 = performance.now();
  advance(rdt);
  render();
  if (lastFrameAt && now - lastFrameAt < 100) FX.frameTime(now - lastFrameAt); lastFrameAt = now;
  if (dprCap > 1 && FX.qualityNow() < 0.6 && (devicePixelRatio || 1) > 1) { dprCap = 1; resize(); }
  workMs += (performance.now() - t0 - workMs) * 0.05;
  requestAnimationFrame(frame);
}
let workMs = 0;
function begin() {
  document.body.classList.remove("at-start");
  let tut = false; try { tut = !localStorage.getItem(TUT_KEY); localStorage.setItem(TUT_KEY, "1"); } catch (_) {}
  tutT = tut ? 6 : young() ? 3.5 : 0; stillT = -1; tapped = false; if (tut) setTimeout(() => { say2("drag", 1); stillT = 0; stillX = player.tx; stillY = player.ty; }, 500);
  demo = false; document.body.classList.remove("attract", "ended"); disarm(); if (GameQuiz) { GameQuiz.close(); GameQuiz.setKid(PILOTS[pilot].kid); } quiz = null; $("start").hidden = true; $("over").hidden = true; $("fork").hidden = true; reset(); { const kit=window.ZGear.start("hearts"); shield=kit.shields; gauge=kit.extra*15; tune={...tune,magnet:tune.magnet*(1+(kit.level-1)*.05)}; hud(); } { const __zb = window.ZIZZAN?.takeBuff?.("pups"); if (__zb) { hearts += __zb > 1 ? 2 : 1; hud(); } } pupStart(); mode = "play"; last = performance.now(); S.gate(false); document.body.classList.toggle("turbo", !!fightOf()); if (fightOf() && FX.zoneBanner) setTimeout(() => { if (mode === "play") FX.zoneBanner("🔥 TURBO", EN ? "Faster, tougher, harder math!" : "더 빠르고 더 세고 더 어려운 문제!", "#ff9d3c"); }, 400); S.setPilot(PILOTS[pilot].kid); audio(); }
$("startBtn").addEventListener("click", begin);
$("againBtn").addEventListener("click", begin);
{ const cb = $("changeBtn"); if (cb) { cb.textContent = (EDITION.story && EDITION.story[EN ? "changeEn" : "changeKo"]) || (EN ? "Change pilot" : "조종사 바꾸기");
  cb.addEventListener("click", () => { if (mode !== "over") return; $("over").hidden = true; document.body.classList.remove("ended"); mode = "start"; $("start").hidden = false; startDemo(); }); } }
const soundBtn = $("sound");
function paintSound() { soundBtn.setAttribute("aria-pressed", String(soundOn)); soundBtn.textContent = soundOn ? "♪" : "♪×"; }
soundBtn.addEventListener("click", () => { soundOn = !soundOn; try { localStorage.setItem(SOUND_KEY, soundOn ? "1" : "0"); } catch (_) {} S.setEnabled(soundOn, true); paintSound(); if (soundOn) S.play("tap"); });
paintSound();
if (EDITION.title) document.title = EDITION.title;
{ const h = document.querySelector("#start h1"); if (h && EDITION.heading) h.textContent = EDITION.heading; }
if (EDITION.padArt) { const mk = (cls, srcs) => { const d = document.createElement("div"); d.className = "padart " + cls; d.setAttribute("aria-hidden", "true"); d.innerHTML = srcs.map(s => '<img alt="" src="' + s + '">').join(""); document.body.appendChild(d); };
  mk("left", PILOTS.filter((p, i) => !pilotLocked(i)).map(p => "art/" + p.art + ".webp?v=" + EDITION.pilotArtV)); mk("right", [EDITION.padArt]); }
{ const h = document.querySelector("#start h1"); if (h && EDITION.brand) { const b = document.createElement("p"); b.className = "brand"; b.textContent = EDITION.brand; h.before(b); } }
for (const a of document.querySelectorAll("a.back, a.home")) {
  if (!EDITION.home) { a.remove(); continue; }
  a.setAttribute("href", EDITION.home.href);
  if (a.classList.contains("back")) a.setAttribute("aria-label", EDITION.home.aria); else a.textContent = EDITION.home.label;
}
const pilotBox = $("pilots");
function pickPilot(i) {
  if (!(i >= 0 && i < PILOTS.length)) return;
  if (pilotLocked(i)) { const bo = bossInfo(PILOTS[i].unlock); FX.callout(EN ? "Beat " + (bo.nameEn || bo.name || "the last boss") + " to unlock!" : (bo.name || "마지막 대장") + "을 이기면 열려요!", 6, "#ffd95a", 1.8); sfx.no(); return; }
  pilot = i; try { localStorage.setItem(PILOT_KEY, String(i)); } catch (_) {}
  if (GameQuiz) GameQuiz.setKid(PILOTS[i].kid);
  S.setPilot(PILOTS[i].kid);
  [...pilotBox.children].forEach((c, k) => c.setAttribute("aria-pressed", String(k === i)));
  paintGo();
}
function paintGo() { $("startBtn").textContent = T.go(nm(PILOTS[pilot])); }
if ((EDITION.pilotScale || 1) > 1) document.body.classList.add("wide-pilots");
function paintPilots() {
  pilotBox.innerHTML = "";
  PILOTS.forEach((p, i) => {
    const lock = pilotLocked(i), b = document.createElement("button"); b.type = "button"; b.className = "pilot" + (lock ? " locked" : ""); b.setAttribute("aria-pressed", String(i === pilot));
    b.innerHTML = '<img src="art/' + p.art + '.webp?v=' + EDITION.pilotArtV + '" alt="" draggable="false"><span>' + (lock ? "🔒 ???" : nm(p) + (i === adoptIdx ? " 🐾" : "")) + "</span>";
    if (lock) b.setAttribute("aria-label", EN ? "Locked pilot" : "잠긴 조종사");
    b.addEventListener("click", () => { pickPilot(i); if (!pilotLocked(i)) sfx.star(); });
    pilotBox.appendChild(b);
  });
}
paintPilots();
function paintTrails() {
  const box = $("trails"), open = unlockedTrails(stars);
  const next = TRAILS[open], prevNeed = TRAILS[open - 1] ? TRAILS[open - 1].need : 0;
  $("starCount").textContent = "⭐ " + stars + (next ? "/" + next.need : "");
  $("decoFill").style.width = (next ? Math.round(100 * (stars - prevNeed) / Math.max(1, next.need - prevNeed)) : 100) + "%";
  $("decoBtn").setAttribute("aria-label", T.decoAria(stars, next));
  box.innerHTML = "";
  TRAILS.forEach((t, i) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "trail"; b.disabled = i >= open; b.setAttribute("aria-pressed", String(i === trail));
    b.setAttribute("aria-label", T.trailAria(t.name, t.need, i >= open));
    b.innerHTML = "<i>" + t.icon + "</i><span>" + (i >= open ? "⭐" + t.need : t.name) + "</span>";
    b.addEventListener("click", () => { trail = i; try { localStorage.setItem(TRAIL_KEY, String(i)); } catch (_) {} paintTrails(); sfx.star(); });
    box.appendChild(b);
  });
}
paintTrails();
$("decoBtn").addEventListener("click", () => {
  const box = $("trails"), open = box.hidden; box.hidden = !open; $("decoBtn").setAttribute("aria-expanded", String(open)); sfx.star();
  if (demo) measureDemo();
});
function paintGoals() {
  let best = 0, lv = 0;
  try { best = parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0; lv = parseInt(localStorage.getItem(BEST_LV_KEY) || "0", 10) || 0; } catch (_) {}
  const b = $("goalBest"), l = $("goalLv");
  b.hidden = !best; b.textContent = "🏆 " + best + "m"; b.setAttribute("aria-label", T.bestAria(best));
  l.hidden = !lv; l.textContent = "⚡ " + T.lvShort(Math.min(lv, MAX_WEAPON)); l.setAttribute("aria-label", T.lvAria(Math.min(lv, MAX_WEAPON)));
}
paintGoals(); paintGo();
S.setPilot(PILOTS[pilot].kid);
const DEMO_LAST_WAVE = 4;
function demoWeapon() { level = 4 + (Math.random() < 0.5 ? 1 : 0); path = { main: MAIN_IDS[Math.floor(Math.random() * MAIN_IDS.length)] }; }
function measureDemo() {
  let top = vh;
  try { const r = $("start").getBoundingClientRect(); if (r.height) top = r.top; } catch (_) {}
  demoY = clamp(top / scale - 78, Math.min(yr.home, hudBottom + 150), yr.home);
  const ka = document.getElementById("keyart");
  if (ka && ka.style.display !== "none" && !$("start").hidden && !document.body.classList.contains("ka-side")) { const r = ka.getBoundingClientRect(); if (r.height > 0) demoY = flight ? (r.bottom+top)/(2*scale) : Math.max(yr.min, (r.top + r.height * 0.55) / scale); }
}
function startDemo() {
  document.body.classList.add("at-start");
  reset(); demo = true; demoT = 0; demoAimT = 0; demoWeapon(); wave = 1; waveGap = 0.3;
  measureDemo(); player.y = player.ty = demoY;
  document.body.classList.add("attract");
}
function demoPilot(rdt) {
  demoT += rdt;
  if ((demoAimT -= rdt) <= 0) { demoAimT = 0.5; measureDemo(); }
  let best = null, bd = 1e9;
  for (const e of enemies) { if (!targetable(e) || e.y > player.y - 40) continue; const d = Math.abs(e.x - player.x) + (player.y - e.y) * 0.3; if (d < bd) { bd = d; best = e; } }
  const want = best ? best.x : FW / 2 + Math.sin(demoT * 0.7) * FW * 0.3, gap = want - player.tx;
  player.tx = clamp(player.tx + Math.sign(gap) * Math.min(Math.abs(gap), 170 * rdt), 24, FW - 24);
  player.ty = demoY + Math.sin(demoT * 1.3) * 10;
}
const GUIDE_KEYS = ["start", "drag", "star", "quiz", "levelup", "fork", "boss", "bossDown", "ultStar", "ult", "lowHeart", "zone", "mission", "record", "over"];
if (EDITION.voiceGuide) S.setGuide(EDITION.voiceGuide.base + LANG + "_", GUIDE_KEYS);
const say2 = (k, n = 1, d = 0) => { if (!demo && EDITION.voiceGuide) S.guide(k, n, d); };
const ZONES = EDITION.zones || [
  { at: 0, ko: "맑은 하늘", en: "Sunny Sky", tint: null },
  { at: 400, ko: "구름 골짜기", en: "Cloud Valley", tint: "rgba(255,190,120,.16)" },
  { at: 1000, ko: "노을 섬", en: "Sunset Isles", tint: "rgba(255,120,80,.26)" },
  { at: 1800, ko: "무지개 만", en: "Rainbow Bay", tint: "rgba(200,120,255,.22)" },
  { at: 2800, ko: "달빛 바다", en: "Moonlight Sea", tint: "rgba(20,30,90,.38)" },
  { at: 4000, ko: "은하수 길", en: "Milky Way Road", tint: "rgba(10,10,60,.46)" },
  { at: 5500, ko: "우주 끝", en: "Edge of Space", tint: "rgba(0,0,30,.54)" },
];
const zoneName = z => (EN ? z.en : z.ko);
const zoneAt = d => { let i = 0; for (let k = 0; k < ZONES.length; k++) if (d >= ZONES[k].at) i = k; return i; };
let zone = 0;
function updZone() {
  if (demo) return;
  const z = zoneAt(dist); if (z <= zone) return;
  zone = z; if (FX.clearText) FX.clearText(); if (FX.zoneBanner) FX.zoneBanner((EN ? "Zone " : "구역 ") + (z + 1), zoneName(ZONES[z])); else FX.callout((EN ? "Zone " : "구역 ") + (z + 1) + " · " + zoneName(ZONES[z]), 6, "#9fe8ff", 2.2); S.play("star"); say2("zone", 9);
}
function drawZoneTint() { const z = ZONES[demo ? 0 : zone]; if (z && z.tint) { ctx.fillStyle = z.tint; ctx.fillRect(0, 0, FW, FH); } if (bossMood > 0.01) drawBossSky(); }
let bossMood = 0, bossMusicOn = false, thunderT = 3, thunder = null;
const RAIN = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), v: 0.9 + Math.random() * 0.6, l: 14 + Math.random() * 16 }));
function updBossMood(rdt) {
  const bossOn = !demo && (mode === "play" || mode === "quiz") && (enemies.some(e => e.kind === "boss") || (FX.bossIntroOn && FX.bossIntroOn()));
  bossMood += ((bossOn ? 1 : 0) - bossMood) * Math.min(1, rdt * (bossOn ? 1.6 : 0.9));
  const want = bossOn && soundOn;
  if (window.ZScore) S.score(!demo && (mode === "play" || mode === "quiz") ? (bossOn ? "boss" : "main") : "", mode === "quiz" || gate ? .32 : 1); else if (want !== bossMusicOn) { bossMusicOn = want; S.bossMusic(want, mode !== "play" && mode !== "quiz"); }
  if (bossMood > 0.5 && !FX.reduced() && (thunderT -= rdt) <= 0) { thunderT = rnd(3, 6.5); thunder = { t: 0, x: rnd(FW * 0.1, FW * 0.9), seed: Math.random() * 99 }; }
  if (thunder && (thunder.t += rdt) > 0.5) thunder = null;
  for (const r of RAIN) { r.y += r.v * rdt * 1.4; r.x -= rdt * 0.18; if (r.y > 1.05) { r.y = -0.05; r.x = Math.random() * 1.2; } if (r.x < -0.05) r.x += 1.1; }
}
function drawBossSky() {
  const m = bossMood, g = ctx.createLinearGradient(0, 0, 0, FH);
  g.addColorStop(0, "rgba(34,8,58," + (0.62 * m).toFixed(3) + ")"); g.addColorStop(0.55, "rgba(70,14,60," + (0.42 * m).toFixed(3) + ")"); g.addColorStop(1, "rgba(120,24,40," + (0.34 * m).toFixed(3) + ")");
  ctx.fillStyle = g; ctx.fillRect(0, 0, FW, FH);
  if (thunder) {
    const k = thunder.t / 0.5, a = (k < 0.12 ? 1 : k < 0.2 ? 0.3 : k < 0.3 ? 0.8 : 1 - k) * m;
    ctx.fillStyle = "rgba(220,200,255," + (0.22 * a).toFixed(3) + ")"; ctx.fillRect(0, 0, FW, FH);
    if (!thunder.path) { const ex = thunder.x + rnd(-60, 60), ey = FH * rnd(0.42, 0.6); thunder.path = [[thunder.x, 0]]; zzJag(thunder.x, 0, ex, ey, 90, thunder.path);
      thunder.br = []; for (let k = 0; k < 3; k++) { const q = thunder.path[2 + Math.floor(Math.random() * (thunder.path.length - 4))], an = Math.PI / 2 + rnd(-0.9, 0.9), l = rnd(50, 120), br = [q]; zzJag(q[0], q[1], q[0] + Math.cos(an) * l, q[1] + Math.sin(an) * l, l * 0.4, br); thunder.br.push(br); } }
    const tl = (pts) => { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); };
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(150,120,255," + (0.25 * a).toFixed(3) + ")"; ctx.lineWidth = 16; tl(thunder.path);
    ctx.strokeStyle = "rgba(200,180,255," + (0.6 * a).toFixed(3) + ")"; ctx.lineWidth = 5; tl(thunder.path); for (const br of thunder.br) tl(br);
    ctx.strokeStyle = "rgba(255,255,255," + (0.95 * a).toFixed(3) + ")"; ctx.lineWidth = 2; tl(thunder.path); ctx.lineWidth = 1; for (const br of thunder.br) tl(br);
    ctx.restore();
  }
  ctx.strokeStyle = "rgba(200,190,255," + (0.28 * m).toFixed(3) + ")"; ctx.lineWidth = 1.5; ctx.beginPath();
  for (const r of RAIN) { const x = r.x * FW, y = r.y * FH; ctx.moveTo(x, y); ctx.lineTo(x - r.l * 0.3, y + r.l); } ctx.stroke();
}
function drawBossBar() {
  if (demo || mode === "over") return;
  if (enemies.some(e => e.kind === "boss") || (FX.bossIntroOn && FX.bossIntroOn())) return;
  const k = isBossWave(wave) ? 1 : (wave % 6) / 6, w = Math.min(150, FW * 0.36), x = FW / 2 - w / 2, y = hudY() + 14;
  ctx.fillStyle = "rgba(10,16,52,.55)"; ctx.beginPath(); ctx.roundRect(x - 4, y - 6, w + 36, 14, 7); ctx.fill();
  ctx.fillStyle = isBossWave(wave) ? (Math.sin(clock * 10) > 0 ? "#ff7a9c" : "#ffd95a") : "#ffd95a"; ctx.beginPath(); ctx.roundRect(x, y - 3, Math.max(4, w * k), 8, 4); ctx.fill();
  const nb = bossOf(isBossWave(wave) ? wave : (Math.floor(wave / 6) + 1) * 6, BOSS_LIST); sprite(bossArt(nb.id), x + w + 16, y + 1, 26);
}
const MISSION_KEY = "plane_missions_v1", TOTAL_KEY = "plane_totals_v1";
const MPOOL = {
  dist: { tiers: [300, 800, 1500, 2500, 4000, 6000], txt: n => (EN ? "Fly " + n + "m in one flight" : "한 판에 " + n + "m 날기") },
  first: { tiers: [5, 10, 15, 25, 40], txt: n => (EN ? "Get " + n + " right on the first try in one flight" : "한 판에 " + n + "문제 한 번에 맞히기") },
  boss: { tiers: [1, 3, 6, 10, 20], txt: n => (n === 1 && storyTxt("bossOne", { n })) || storyTxt("boss", { n }) || (EN ? "Defeat " + n + (n === 1 ? " boss" : " bosses") + " in all" : "대장 모두 " + n + "번 물리치기") },
  level: { tiers: [4, 6, 8], txt: n => (EN ? "Reach weapon Lv " + n : "무기 " + n + "단계 만들기") },
  stars: { tiers: [20, 50, 100, 200, 400], txt: n => (EN ? "Collect " + n + " stars in all" : "별 모두 " + n + "개 모으기") },
  combo: { tiers: [10, 20, 40, 60], txt: n => (EN ? "Get a " + n + " combo" : n + " 콤보 만들기") },
};
let totals = { boss: 0, beaten: [] }, missions = [], runDone = [], runIds = [], runBeat = [];
const STORY = EDITION.story || null;
const storyTxt = (k, v) => { const s = STORY && STORY[k + (EN ? "En" : "Ko")]; return s == null ? null : String(s).replace(/\{(\w+)\}/g, (_, n) => (v && v[n] != null ? v[n] : "")); };
try { const t = JSON.parse(localStorage.getItem(TOTAL_KEY) || "null"); if (t) totals = Object.assign(totals, t); } catch (_) {}
try { missions = JSON.parse(localStorage.getItem(MISSION_KEY) || "null") || []; } catch (_) { missions = []; }
if (!Array.isArray(missions) || missions.length !== 3) missions = [{ id: "dist", t: 0 }, { id: "first", t: 0 }, { id: "boss", t: 0 }];
const saveM = () => { try { localStorage.setItem(MISSION_KEY, JSON.stringify(missions)); localStorage.setItem(TOTAL_KEY, JSON.stringify(totals)); } catch (_) {} };
const target = m => MPOOL[m.id].tiers[Math.min(m.t, MPOOL[m.id].tiers.length - 1)];
let runCombo = 0;
function mValue(m) {
  switch (m.id) {
    case "dist": return Math.floor(dist || 0); case "first": return firstTries || 0; case "boss": return totals.boss;
    case "level": return level || 0; case "stars": return stars; case "combo": return runCombo;
  }
  return 0;
}
function checkMissions() {
  if (demo || mode === "start") return;
  runCombo = Math.max(runCombo, FX.comboNow ? FX.comboNow() : 0);
  missions.forEach((m, i) => {
    if (runIds.includes(m.id) || mValue(m) < target(m)) return;
    runIds.push(m.id);
    runDone.push(MPOOL[m.id].txt(target(m)));
    stars += 3; runStars += 3; try { localStorage.setItem(STAR_KEY, String(stars)); } catch (_) {}
    FX.callout((EN ? "Mission complete! ⭐+3" : "미션 성공! ⭐+3"), 7, "#7dffb0", 2.2); S.play("levelup", 6); say2("mission", 9, 0.3);
    const P = MPOOL[m.id];
    if (m.t + 1 < P.tiers.length) { m.t++; while (m.t + 1 < P.tiers.length && P.tiers[m.t] <= mValue(m)) m.t++; }
    else { const used = missions.map(x => x.id), free = Object.keys(MPOOL).filter(k => !used.includes(k)); missions[i] = { id: free.length ? free[Math.floor(Math.random() * free.length)] : m.id, t: 0 }; }
    saveM();
  });
}
function bossBeaten(who) {
  const first = !totals.beaten.includes(who); runBeat.push(who);
  totals.boss++; if (first) totals.beaten.push(who); saveM();
  if (first) { const i = PILOTS.findIndex(p => p.unlock === who); if (i >= 0) { newPilotRun = nm(PILOTS[i]); setTimeout(() => { if (FX.zoneBanner) FX.zoneBanner(EN ? "NEW PILOT!" : "새 조종사!", (EN ? "Unlocked: " : "열렸어요: ") + newPilotRun, "#ffd95a"); S.play("levelup", 8); }, 2600); paintPilots(); } }
}
function paintMissions() {
  const box = $("missions"); if (!box) return;
  const list = BOSS_LIST || [{ id: "boss" }, { id: "snowking" }, { id: "typhoon" }];
  box.innerHTML = '<p class="mtitle">' + (storyTxt("missionTitle") || (EN ? "🎯 Missions · ⭐+3 each" : "🎯 미션 · 하나에 ⭐+3")) + "</p>" +
    missions.map(m => { const v = Math.min(mValue(m), target(m)), k = Math.round(100 * v / target(m)); return '<div class="mrow"><span>' + MPOOL[m.id].txt(target(m)) + '</span><i class="meter"><i style="width:' + k + '%"></i></i></div>'; }).join("") +
    '<p class="mtitle">' + (storyTxt("book") || (EN ? "👑 Boss Book " : "👑 대장 도감 ")) + totals.beaten.filter(b => list.some(x => x.id === b)).length + "/" + list.length + '</p><div class="bossbook">' +
    list.map(b => '<img src="art/' + bossArt(b.id) + '.webp" alt="" class="' + (totals.beaten.includes(b.id) ? "" : "unseen") + '">').join("") + "</div>";
  const chip = $("missionBtn"); if (chip) chip.textContent = EN ? "🎯 Missions" : "🎯 미션";
}
const missionBtn = $("missionBtn");
paintMissions();
if (missionBtn) missionBtn.addEventListener("click", () => { const b = $("missions"), open = b.hidden; b.hidden = !open; missionBtn.setAttribute("aria-expanded", String(open)); paintMissions(); sfx.star(); if (demo) measureDemo(); });
const TUT_KEY = "plane_tut_v1";
let tutT = 0, stillT = -1, stillX = 0, stillY = 0, tapped = false;
function drawTut() {
  if (gate && stillT >= 0 && !tapped && !demo && mode === "play" && gate.row.length) {
    const b = gate.row[Math.floor(clock / 0.9) % gate.row.length], k = clock / 0.9 % 1;
    ctx.globalAlpha = 1; ctx.fillStyle = "#fff"; ctx.font = "44px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("👆", b.x + 8, b.y + 44 + Math.abs(k - 0.5) * 24); return;
  }
  if (tutT <= 0 || demo || mode !== "play" || gate) return;
  const a = Math.min(1, tutT), x = clamp(player.x, 86, FW - 86) + Math.sin(clock * 3) * 60;
  const y = Math.min(player.y + 70, FH - 32);
  ctx.globalAlpha = a; ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill(); ctx.fillStyle = "#fff";
  ctx.font = "40px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("👆", x, y + 6);
  if (!young()) FX.label(EN ? "Drag to fly!" : "끌어서 날아요!", clamp(player.x, 66, FW - 66), player.y + 118 > FH - 16 ? player.y - 84 : player.y + 118, 16, "#ffffff");
}
(function applyTexts() {
  if (EDITION.tagEn || EDITION.tagKo) document.body.classList.add("has-story");
  if (EDITION.keyArt) {
    const st = $("start"), ka = document.createElement("img");
    ka.id = "keyart"; ka.className = "keyart"; ka.alt = ""; ka.decoding = "async";
    ka.src = "art/" + EDITION.keyArt + ".webp?v=" + (EDITION.keyArtV || 1);
    st.parentNode.insertBefore(ka, st);
    const fit = () => {
      if (st.hidden) return;
      const land = innerWidth >= 900 && innerHeight >= 600 && innerWidth > innerHeight * 1.15;
      document.body.classList.toggle("ka-side", land);
      if (land) {
        const sr = st.getBoundingClientRect(), room = sr.left - 48, w = Math.min(room, 820, (innerHeight * 0.82) * 16 / 9);
        ka.style.display = w < 260 ? "none" : ""; ka.style.width = Math.round(w) + "px";
        ka.style.left = Math.round(24 + (room - w) / 2) + "px"; ka.style.top = Math.round((innerHeight - w * 9 / 16) / 2) + "px"; ka.style.transform = "none";
        return;
      }
      ka.style.left = ""; ka.style.transform = "";
      const top = 10 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat")) || 0);
      const room = st.getBoundingClientRect().top - top - 10, w = Math.min(innerWidth * 0.92, 640);
      const h = Math.min(w * 9 / 16, room);
      ka.style.display = h < 110 ? "none" : "";
      ka.style.width = Math.round(h * 16 / 9) + "px"; ka.style.top = top + "px";
    };
    addEventListener("resize", fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(st);
    new MutationObserver(fit).observe(st, { attributes: true, attributeFilter: ["hidden"] });
    fit();
  }
  if (!EN) { const h = document.querySelector("#start h1"); if (h) h.textContent = "피자 탑 퍼피"; }
  if (!EN && EDITION.tagKo) { const t = document.querySelector("#start .tag"); if (t) t.innerHTML = EDITION.tagKo; }
  if (!EN) return;
  const set = (sel, txt, html) => { const el = document.querySelector(sel); if (el) el[html ? "innerHTML" : "textContent"] = txt; };
  set("#start .tag", EDITION.tagEn || "Grab <b>⭐ stars</b> and answer to power up!", true);
  const deco = $("decoBtn"); if (deco && deco.firstChild && deco.firstChild.nodeType === 3) deco.firstChild.textContent = "✨ Trails ";
  set("#forkKicker", "Pick a new weapon!"); set("#forkTitle", "Which weapon do you want?");
  set("#overTitle", "Great flight!"); set("#againBtn", "Fly again");
  set("#ultText", "Super");
  $("sky").setAttribute("aria-label", (EDITION.heading || "Sky Shot") + ". Drag to fly. Grab stars and answer math questions to power up.");
  $("hearts").setAttribute("aria-label", "Hearts left");
})();
const pauseBtn = $("pauseBtn"), pausePanel = $("pause");
function pauseGame() {
  if (mode !== "play" || demo) return;
  mode = "pause"; grab = null; S.gate(true); pausePanel.hidden = false;
  if (gate) { clearTimeout(gate.readTimer); gate.readTimer = null; window.ZZRead?.hush(); }
}
function resumeGame() {
  if (mode !== "pause") return;
  pausePanel.hidden = true; mode = "play"; S.gate(false);
  if (gate) window.ZZRead?.replayOnly?.(gate.text);
   last = performance.now(); player.inv = Math.max(player.inv, 0.8);
}
if (pauseBtn) {
  pauseBtn.setAttribute("aria-label", L("멈춤"));
  pauseBtn.addEventListener("click", () => (mode === "pause" ? resumeGame() : pauseGame()));
  $("pauseTitle").textContent = L("멈춤"); $("resumeBtn").textContent = L("계속하기"); $("quitBtn").textContent = L("그만 날기");
  $("resumeBtn").addEventListener("click", resumeGame);
  $("quitBtn").addEventListener("click", () => { if (mode !== "pause") return; pausePanel.hidden = true; mode = "play"; gameOver(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pauseGame(); });
}
const agesEl = $("ages");
if (agesEl) {
  if (EDITION.tiers) {
    const drawTiers = () => { agesEl.innerHTML = TIERS.map((T0, i) => '<button type="button" class="age tier' + (i === tier ? " on" : "") + '" data-tier="' + i + '" aria-pressed="' + (i === tier) + '"><span>' + T0.icon + " " + (EN ? T0.en : T0.ko) + "</span><small>" + T0.sub + "</small></button>").join(""); };
    agesEl.setAttribute("aria-label", EN ? "Choose your level" : "난이도 고르기");
    drawTiers(); agesEl.hidden = false;
    agesEl.addEventListener("click", e => { const b = e.target.closest("button[data-tier]"); if (!b) return; tier = +b.dataset.tier; try { localStorage.setItem(TIER_KEY, String(tier)); } catch (_) {} applyTier(); drawTiers(); });
  } else if (EDITION.agePick) {
    const drawAges = () => { agesEl.innerHTML = '<span class="alabel">' + (EN ? "Age" : "나이") + '</span>' + AGES.map(a => '<button type="button" class="age' + (a === age ? " on" : "") + '" data-age="' + a + '" aria-pressed="' + (a === age) + '">' + (a === 10 ? "10+" : a) + "</button>").join(""); };
    agesEl.setAttribute("aria-label", EN ? "How old are you?" : "몇 살이에요?");
    drawAges(); agesEl.hidden = false;
    agesEl.addEventListener("click", e => { const b = e.target.closest("button[data-age]"); if (!b) return; age = +b.dataset.age; try { localStorage.setItem(AGE_KEY, String(age)); } catch (_) {} applyAge(); drawAges(); });
  } else agesEl.remove();
}
const langBtn = $("langBtn");
if (langBtn) { langBtn.textContent = EN ? "🌐 English" : "🌐 한국어"; langBtn.addEventListener("click", () => setLang(EN ? "ko" : "en")); }
const DIGW = EN ? ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"] : ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
const PTXT = EN ? { title: "For Parents", ask: "Grown-ups: tap these numbers", wrong: "Not quite — try again",
  note: "No ads · No tracking · No accounts · No purchases in this version.<br>Progress is saved only on this device.", lang: "🌐 한국어로 보기", reset: "🗑️ Erase all progress",
  resetQ: "Erase all stars, records and trails on this device? This can't be undone.", close: "Close", calmOff: "✨ Reduce effects: off", calmOn: "✨ Reduce effects: on" }
  : { title: "부모님 확인", ask: "어른만: 아래 숫자를 차례로 눌러 주세요", wrong: "다시 해 주세요",
  note: "광고 없음 · 추적 없음 · 계정 없음 · 이 판엔 결제 없음.<br>기록은 이 기기 안에만 저장돼요.", lang: "🌐 View in English", reset: "🗑️ 기록 모두 지우기",
  resetQ: "이 기기의 별·기록·꼬리를 모두 지울까요? 되돌릴 수 없어요.", close: "닫기", calmOff: "✨ 효과 줄이기: 꺼짐", calmOn: "✨ 효과 줄이기: 켜짐" };
FX.setReduced(calmUser);
function openParent() {
  const box = $("parent"); let code = [1 + Math.floor(Math.random() * 9), Math.floor(Math.random() * 10), Math.floor(Math.random() * 10)], typed = "", wrong = false;
  const close = () => { box.hidden = true; };
  const draw = () => {
    box.innerHTML = '<h1>👪 ' + PTXT.title + '</h1><p>' + (wrong ? '<span style="color:#fca5a5">' + PTXT.wrong + '</span><br>' : "") + PTXT.ask + '<br><b class="pcode">' + code.map(d => DIGW[d]).join(", ") + '</b></p>' +
      '<p class="pin">' + ("●".repeat(typed.length) || "&nbsp;") + '</p><div class="pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, "✕", 0, "⌫"].map(k => '<button type="button" data-k="' + k + '">' + k + '</button>').join("") + '</div>';
    box.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => {
      const k = b.dataset.k;
      if (k === "✕") return close();
      if (k === "⌫") typed = typed.slice(0, -1); else typed += k;
      if (typed.length === 3) { if (typed === code.join("")) return menu(); wrong = true; typed = ""; code = [1 + Math.floor(Math.random() * 9), Math.floor(Math.random() * 10), Math.floor(Math.random() * 10)]; }
      draw();
    }));
  };
  const menu = () => {
    box.innerHTML = '<h1>👪 ' + PTXT.title + '</h1><p>' + PTXT.note + '</p><div class="pmenu"><button type="button" id="pCalm">' + (calmUser ? PTXT.calmOn : PTXT.calmOff) + '</button><button type="button" id="pLang">' + PTXT.lang + '</button><button type="button" id="pReset" class="warn">' + PTXT.reset + '</button></div><button class="go" type="button" id="pClose">' + PTXT.close + '</button>';
    $("pClose").addEventListener("click", close);
    $("pCalm").addEventListener("click", () => { calmUser = !calmUser; FX.setReduced(calmUser); try { localStorage.setItem(CALM_KEY, calmUser ? "1" : "0"); } catch (_) {} $("pCalm").textContent = calmUser ? PTXT.calmOn : PTXT.calmOff; });
    $("pLang").addEventListener("click", () => setLang(EN ? "ko" : "en"));
    $("pReset").addEventListener("click", () => { if (!confirm(PTXT.resetQ)) return; try { Object.keys(localStorage).filter(k => k.startsWith("plane_") && k !== "plane_lang_v1").forEach(k => localStorage.removeItem(k)); } catch (_) {} location.reload(); });
  };
  draw(); box.hidden = false;
}
const parentBtn = $("parentBtn");
if (parentBtn) { if (EDITION.parentGate) { parentBtn.hidden = false; parentBtn.textContent = "👪 " + L("부모님"); parentBtn.addEventListener("click", openParent); } else parentBtn.remove(); }
addEventListener("resize", () => { resize(); if (demo) measureDemo(); });
resize(); startDemo();
if (new URLSearchParams(location.search).get("qa") === "1") window.__plane = { begin, kinds: () => enemies.map(e => e.kind + (e.ph != null ? ":" + e.ph : "")), count: () => ({ n: enemies.filter(e => e.kind !== "boss" && e.kind !== "gift").length, wave, dist: Math.round(dist || 0), mode }), immortal: () => { try { player.inv = 1e9; } catch (_) {} }, step: dt => { advance(dt); render(); }, tick: dt => { advance(dt); }, render, fx: () => Object.assign(FX.qa(), { workMs: +workMs.toFixed(2) }), ult: () => startUlt(false), miniUlt: () => startUlt(true), fxApi: FX, ultRules: ULT_RULES, ultState: () => ({ gauge, star: ultStar ? { x: ultStar.x, y: ultStar.y } : null, queued: ultQueued, at: ultAt, tries: ultTries, earned: ultEarned, on: ultOn() }), fillGauge: v => { gauge = v; }, catchUltStar: () => { if (ultStar) { ultStar.x = player.x; ultStar.y = player.y; ultStar.held = true; } }, kill: e => damage(e, e.hp + 1), power: () => ({ over, mul: powerMul(), shield }), solveAt: (lv, first = true) => { level = lv; quiz = { firstTry: first }; return solve(first, null); }, demo: () => ({ on: demo, y: demoY, top: yr.min, wave, level, path, enemies: enemies.length, hearts }), get s() { return { mode, demo, level, hearts, wave, dist, solved, enemies: enemies.length, bullets: bullets.length, drops: drops.length, shield, pilot, stars, trail }; }, set: o => { if (o.level) level = o.level; if (o.main || o.side) path = Object.assign({}, path, o.main ? { main: o.main } : {}, o.side ? { side: o.side } : {}); if (o.shield != null) shield = o.shield; if (o.wave) wave = o.wave; if (o.dist) dist = o.dist; if (o.stars != null) { stars = o.stars; paintTrails(); } if (o.trail != null) trail = o.trail; hud(); }, spawn, player: () => player, answer: () => { const q = GameQuiz && GameQuiz.peek(); return q && q.kind === "ask" ? q.answer : null; }, quiz: () => (GameQuiz ? GameQuiz.peek() : null), setPilot: i => pickPilot(i), world: () => ({ enemies, drops, rain }), pizza: () => eatPizza({ x: player.x, y: player.y - 40, art: SNACK_ART[0] || "pop" }), drop: () => drops.push({ x: player.x, y: player.y - 60, vy: 70, t: 0 }), hurt, path: () => path, yr: () => yr, openQuiz, openFork: kind => openFork(kind, () => resume(weaponLabel(level, path) + "!", true)), guard: () => { if (guard) return { panel: guard.panel.id, armIn: Math.round(guard.armAt - performance.now()) }; const q = GameQuiz && GameQuiz.peek(); return q ? { panel: "quiz", armIn: q.armIn } : null; }, extra: () => ({ smoke: smoke.length, zaps: zaps.length, bombs: bombs.length, booms: booms.length }), gate: () => gate && { text: gate.text, row: gate.row.map(d => ({ x: d.x, y: d.y, v: d.v, ok: d.ok, dead: d.dead })) }, sfxLog: () => S.qa.log(), sfx: S.qa, solve: firstTry => { const r = solve(firstTry !== false, null); return r; } };
requestAnimationFrame(frame);
