import * as L from "./logic.js?v=myee4jlj";
{ const names = (window.ZIZZAN?.nicknames || {}); for (const p of L.PILOTS) if (names[p.kid]) p.name = names[p.kid]; }
import * as E from "./engine.js?v=myee4jlj";
import * as S from "./share.js?v=myee4jlj";
import { createParticles, createSynth, P_GLOW, P_STREAK, P_SPIN, P_RING, P_GEM } from "./juice.js?v=myee4jlj";
const $ = id => document.getElementById(id);
const PL_KO = { gem: n => "보석 " + n + "개", thief: n => String(n), slice: n => "피자 " + n + "조각", wave: n => n + "번", star: n => "별 " + n + "개", win: n => n + "승" };
const plural = (n, one, many) => window.__TD_KO && PL_KO[one] ? PL_KO[one](n) : n + " " + (n === 1 ? one : many || one + (window.__TD_KO ? "" : "s"));
const canvas = $("map"), ctx = canvas.getContext("2d", { alpha: false });
const QS = new URLSearchParams(location.search), QA = QS.get("qa") === "1";
let GameQuiz = QA && QS.get("noquiz") === "1" ? null : window.GameQuiz || null;
if (window.GameQuiz && window.GameQuiz.configure) window.GameQuiz.configure({
  textFor: p => (window.QuizEN && window.QuizEN.text(p)) || String(p.text).replace(/□/g, "?"),
  ui: { retry: __k("That's okay. Try again!"), ok: __k("Correct!"), okRetry: __k("Correct! Nice work."), aria: __k("Math question") },
});
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const realm = window.ZRealm;
const FONT = realm ? "PlayNunito, PlayRound, Fredoka, system-ui, sans-serif" : "PlayNunito, PlayRound, 'Pretendard Variable', system-ui, sans-serif";
let save = L.defaultSave();
try { save = L.normalizeSave(localStorage.getItem(L.SAVE_KEY)); } catch (_) {}
function writeSave() { try { localStorage.setItem(L.SAVE_KEY, JSON.stringify(save)); } catch (_) {} }
let pilot = 1;
try { const v = parseInt(localStorage.getItem(L.WIZ_KEY), 10); if (v >= 0 && v < L.PILOTS.length) pilot = v; } catch (_) {}
try { const k = GameQuiz && GameQuiz.currentKid(); const i = L.PILOTS.findIndex(p => p.kid === k); if (i >= 0) pilot = i; } catch (_) {}
let mapId = save.map || "stone";
const ART = {}, WHITE = {}, TINT = {};
const MON_ART = L.MONSTER_IDS;
const MON_FR = L.MONSTER_IDS.flatMap(k => [k + "_1", k + "_2", k + "_3"]);
let MONFRAME = 0;
const MON_ERA = L.MAPS.filter(m => m.monArt).flatMap(m => L.MONSTER_IDS.flatMap(k => [k + "_" + m.id, k + "_" + m.id + "_1", k + "_" + m.id + "_2", k + "_" + m.id + "_3"]));
const ART_NAMES = [...L.PILOTS.map(p => p.art), ...L.TOWER_IDS.map(k => "tower_" + k), ...L.TOWER_IDS.map(k => "tower_" + k + "_big"), ...MON_ART, ...MON_FR,
  "castle", "cake", "crystal", "owl", "pad", "bubble", "tree", "mushroom", "rock", "snowpine", "ground",
  "cactus", "palm", "lolli", "candycane", "lavarock", "flowerbush", "bones", "cavepaint", "portal",
  ...L.MAP_IDS.map(id => "ground_" + id), ...L.MAP_IDS.map(id => "path_" + id), ...L.MAP_IDS.map(id => "bg_" + id), ...L.MAP_IDS.map(id => "bgp_" + id),
  ...L.MAPS.filter(m => m.towerArt).flatMap(m => L.TOWER_IDS.map(k => "tw_" + m.id + "_" + k)), ...L.ERAS.map(e => "era_" + e.id),
  ...L.MAPS.filter(m => m.kidArt).flatMap(m => L.PILOTS.map(p => p.art + "_" + m.id)), ...MON_ERA];
function whiten(im, col = "#fff") {
  const sc = Math.min(1, 128 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.width * sc)); c.height = Math.max(1, Math.round(im.height * sc));
  const x = c.getContext("2d"); x.drawImage(im, 0, 0, c.width, c.height); x.globalCompositeOperation = "source-in"; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
  return c;
}
let artTimer = 0;
const pendingArt = new Set(ART_NAMES);
function loadOpenArt() {
  const open = L.openMapsOf(save), locked = L.MAP_IDS.filter(id => !open.includes(id));
  for (const n of pendingArt) {
    if (!n.startsWith("era_") && locked.some(id => n.split("_").includes(id))) continue;
    pendingArt.delete(n);
    loadArt(n);
  }
}
loadOpenArt();
function loadArt(n) {
  const im = new Image();
  im.onload = () => {
    ART[n] = im; if (MON_ART.includes(n) || MON_FR.includes(n) || MON_ERA.includes(n)) { WHITE[n] = whiten(im); if (!/_[123]$/.test(n)) TINT[n] = { fire: whiten(im, "#ff8a2a"), ice: whiten(im, "#7fdcff"), zap: whiten(im, "#fff27a") }; }
    if (n === "crystal") paintGemTex();
    clearTimeout(artTimer); artTimer = setTimeout(() => { bgKey = ""; towerCache.clear(); monCache.clear(); iconCache.clear(); }, 60);
  };
  im.src = "art/" + n + ".webp?v=" + (MON_ART.includes(n) || MON_FR.includes(n) ? 2 : 1);
}
const aspect = n => (ART[n] ? ART[n].height / ART[n].width : 1);
function canvasOf(w, h, draw) { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); draw(c.getContext("2d"), c.width, c.height); return c; }
const rgbOf = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255); };
const glowTex = (rgb, size = 64) => canvasOf(size, size, (x, w) => {
  const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, "rgba(" + rgb + ",.95)"); g.addColorStop(0.4, "rgba(" + rgb + ",.45)"); g.addColorStop(1, "rgba(" + rgb + ",0)");
  x.fillStyle = g; x.fillRect(0, 0, w, w);
});
const LV_GLOW = L.LV_COLORS.map(c => glowTex(rgbOf(c), 128));
const GLOW = { fire: glowTex("255,140,60"), phoenix: glowTex("255,90,60"), volcano: glowTex("255,190,80", 96), gold: glowTex("255,226,120", 128), owl: glowTex("255,240,170", 128), purple: glowTex("190,140,255", 128), white: glowTex("255,255,255") };
const auraTex = rgb => canvasOf(128, 128, (x, w) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(" + rgb + ",.55)"); g.addColorStop(0.55, "rgba(" + rgb + ",.22)"); g.addColorStop(0.82, "rgba(" + rgb + ",.32)"); g.addColorStop(0.9, "rgba(" + rgb + ",.08)"); g.addColorStop(1, "rgba(" + rgb + ",0)");
  x.fillStyle = g; x.fillRect(0, 0, w, w);
});
const ringDots = col => canvasOf(128, 128, (x) => { x.fillStyle = col; for (let i = 0; i < 18; i++) { const a = i * TAU / 18; x.beginPath(); x.arc(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58, i % 3 ? 2.6 : 4, 0, TAU); x.fill(); } });
const RING_DOTS = { fire: ringDots("#d8d2c6"), ice: ringDots("#b07a42"), bolt: ringDots("#ff7a2a"), wind: ringDots("#fff0cc"), light: ringDots("#c89a5a") };
const AURA = { fire: auraTex("170,166,158"), ice: auraTex("140,90,45"), bolt: auraTex("255,90,30"), wind: auraTex("255,236,190"), light: auraTex("200,150,90") };
const decalTex = (kind) => canvasOf(96, 96, (x) => {
  const rg = (c0, c1) => { const g = x.createRadialGradient(48, 48, 0, 48, 48, 46); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; };
  if (kind === "fire") { x.fillStyle = rg("rgba(150,140,125,.7)", "rgba(120,110,100,0)"); x.beginPath(); x.arc(48, 48, 46, 0, TAU); x.fill(); x.fillStyle = "rgba(90,40,20,.35)"; x.beginPath(); x.ellipse(48, 50, 26, 18, 0, 0, TAU); x.fill(); x.fillStyle = "rgba(255,230,140,.8)"; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(48 + Math.cos(i) * 20, 48 + Math.sin(i * 1.7) * 14, 2.5, 0, TAU); x.fill(); } }
  else if (kind === "ice") { x.fillStyle = rg("rgba(120,72,30,.8)", "rgba(110,70,30,0)"); x.beginPath(); x.arc(48, 48, 46, 0, TAU); x.fill(); x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = 3; x.lineCap = "round"; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(48, 48); x.lineTo(48 + Math.cos(a) * 36, 48 + Math.sin(a) * 36); x.moveTo(48 + Math.cos(a) * 22, 48 + Math.sin(a) * 22); x.lineTo(48 + Math.cos(a + 0.4) * 30, 48 + Math.sin(a + 0.4) * 30); x.stroke(); } }
  else if (kind === "bolt") { x.fillStyle = rg("rgba(255,120,40,.75)", "rgba(255,60,0,0)"); x.beginPath(); x.arc(48, 48, 46, 0, TAU); x.fill(); x.strokeStyle = "rgba(255,255,220,.95)"; x.lineWidth = 2.5; for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3; x.beginPath(); x.moveTo(48, 48); x.lineTo(48 + Math.cos(a) * 16 + 5, 48 + Math.sin(a) * 16); x.lineTo(48 + Math.cos(a) * 34, 48 + Math.sin(a) * 34); x.stroke(); } }
  else if (kind === "light") { x.fillStyle = rg("rgba(255,255,240,.85)", "rgba(255,184,255,0)"); x.beginPath(); x.arc(48, 48, 46, 0, TAU); x.fill(); }
  else { x.fillStyle = rg("rgba(200,255,220,.6)", "rgba(150,255,190,0)"); x.beginPath(); x.arc(48, 48, 46, 0, TAU); x.fill(); x.strokeStyle = "rgba(255,255,255,.7)"; x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(48, 48, 14 + i * 9, i * 2, i * 2 + 2.6); x.stroke(); } }
});
const DECAL = { fire: decalTex("fire"), ice: decalTex("ice"), bolt: decalTex("bolt"), light: decalTex("light"), wind: decalTex("wind") };
const decals = [];
function decalAt(sx, sy, kind, size, T = 1.1, a = 0.45) { if (decals.length >= 40) decals.shift(); decals.push({ x: sx, y: sy, t: 0, T, im: DECAL[kind], s: size * AS, a }); }
const KIND_GLOW = { fire: glowTex("255,140,60", 96), ice: glowTex("140,220,255", 96), bolt: glowTex("255,236,110", 96), wind: glowTex("150,255,190", 96), light: glowTex("255,246,200", 96) };
function bubbleTex() {
  return canvasOf(96, 96, (x) => {
    const g = x.createRadialGradient(38, 34, 6, 48, 48, 46);
    g.addColorStop(0, "rgba(255,255,255,.35)"); g.addColorStop(0.7, "rgba(190,230,255,.18)"); g.addColorStop(0.92, "rgba(255,190,240,.55)"); g.addColorStop(1, "rgba(255,255,255,.9)");
    x.fillStyle = g; x.beginPath(); x.arc(48, 48, 45, 0, TAU); x.fill();
    x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = 3; x.beginPath(); x.arc(48, 48, 44, 0, TAU); x.stroke();
    x.fillStyle = "rgba(255,255,255,.95)"; x.beginPath(); x.ellipse(32, 28, 11, 6, -0.6, 0, TAU); x.fill();
  });
}
const BUBBLE = bubbleTex();
function starTex(color, size = 48) {
  return canvasOf(size, size, (x, w) => {
    x.drawImage(glowTex(rgbOf(color), w), 0, 0);
    star5(x, w / 2, w / 2, w * 0.3, "#ffffff");
  });
}
const STAR = { gold: starTex("#ffd24a"), pink: starTex("#ff9ee0"), blue: starTex("#8fe0ff"), green: starTex("#8fffb0") };
const STAR_LIST = [STAR.gold, STAR.pink, STAR.blue, STAR.green];
function swirlTex(c1, c2) {
  return canvasOf(64, 64, (x) => {
    x.lineCap = "round";
    for (let i = 0; i < 3; i++) { x.strokeStyle = i % 2 ? c2 : c1; x.lineWidth = 7 - i * 1.5; x.beginPath(); x.arc(32, 32, 24 - i * 7, i * 2.1, i * 2.1 + 3.6); x.stroke(); }
  });
}
const SWIRL = L.LV_COLORS.map(c => canvasOf(64, 64, (x) => { for (let i = 0; i < 3; i++) { x.strokeStyle = i === 1 ? c : "#fff4d6"; x.lineWidth = 6 - i * 1.4; x.beginPath(); x.arc(32, 32, 26 - i * 8, 0, TAU); x.stroke(); } x.strokeStyle = "rgba(90,60,30,.6)"; x.lineWidth = 1.5; x.beginPath(); x.arc(32, 32, 29, 0, TAU); x.stroke(); }));
function star5(x, cx, cy, r, color, n = 5) {
  x.fillStyle = color; x.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  x.closePath(); x.fill();
}
const GRASS = canvasOf(256, 256, (x, w, h) => {
  x.fillStyle = "#8fcf6a"; x.fillRect(0, 0, w, h);
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? "rgba(40,110,40,.16)" : "rgba(255,255,220,.18)"; x.beginPath(); x.ellipse(r() * w, r() * h, 2 + r() * 4, 1 + r() * 2, r() * 3, 0, TAU); x.fill(); }
});
const PCAP_DESK = 480, PCAP_PHONE = 300;
const SKIP = {};
const parts = createParticles(PCAP_DESK);
let pcap = PCAP_DESK, quality = 1;
let RM = false;
try { const mq = matchMedia("(prefers-reduced-motion: reduce)"); RM = mq.matches; mq.addEventListener && mq.addEventListener("change", e => { RM = e.matches; }); } catch (_) {}
const QN = n => Math.max(1, Math.round(n * quality * 0.75));
function shardTex(size = 40) {
  return canvasOf(size, size, (x, w) => {
    x.drawImage(glowTex("150,225,255", w), 0, 0);
    x.fillStyle = "#e9fbff"; x.strokeStyle = "#7fd0ff"; x.lineWidth = 2;
    x.beginPath(); x.moveTo(w / 2, w * 0.08); x.lineTo(w * 0.66, w / 2); x.lineTo(w / 2, w * 0.92); x.lineTo(w * 0.34, w / 2); x.closePath(); x.fill(); x.stroke();
  });
}
function flakeTex(size = 36) {
  return canvasOf(size, size, (x, w) => {
    x.drawImage(glowTex("180,235,255", w), 0, 0);
    x.strokeStyle = "#ffffff"; x.lineWidth = 2.4; x.lineCap = "round";
    for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(w / 2 - Math.cos(a) * w * 0.34, w / 2 - Math.sin(a) * w * 0.34); x.lineTo(w / 2 + Math.cos(a) * w * 0.34, w / 2 + Math.sin(a) * w * 0.34); x.stroke(); }
  });
}
function confettiTex(col) { return canvasOf(16, 16, (x) => { x.fillStyle = col; x.beginPath(); x.ellipse(8, 8, 7, 3.6, 0, 0, TAU); x.fill(); x.fillStyle = "rgba(255,255,255,.55)"; x.fillRect(5, 6, 4, 2); }); }
function leafTex() { return canvasOf(24, 24, (x) => { x.fillStyle = "#7fe08a"; x.beginPath(); x.ellipse(12, 12, 10, 5, 0.5, 0, TAU); x.fill(); x.strokeStyle = "#3f9a4a"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(4, 16); x.lineTo(20, 8); x.stroke(); }); }
function heartTex(col) { return canvasOf(24, 24, (x) => { x.fillStyle = col; x.beginPath(); x.moveTo(12, 21); x.bezierCurveTo(1, 13, 3, 3, 12, 8); x.bezierCurveTo(21, 3, 23, 13, 12, 21); x.fill(); }); }
const GEM_TEX = canvasOf(40, 40, () => {});
function paintGemTex() { const x = GEM_TEX.getContext("2d"); x.clearRect(0, 0, 40, 40); x.drawImage(glowTex("200,150,255", 40), 0, 0); gemIcon(x, 20, 20, 30); }
const SHARD_IMG = shardTex(), FLAKE_IMG = flakeTex();
const TX = {
  gFire: parts.reg(glowTex("255,140,50")), gEmber: parts.reg(glowTex("255,200,90")), gPink: parts.reg(glowTex("255,120,200")), gIce: parts.reg(glowTex("150,95,45")),
  gBolt: parts.reg(glowTex("255,110,30")), gWind: parts.reg(glowTex("255,236,190")), gLight: parts.reg(glowTex("220,180,120")), gWhite: parts.reg(glowTex("255,255,255")),
  gGold: parts.reg(glowTex("255,214,90")), gPurple: parts.reg(glowTex("190,140,255")), gSky: parts.reg(glowTex("120,200,255")),
  cFire: parts.reg("#ffb04a"), cYellow: parts.reg("#ffb050"), cIce: parts.reg("#a8743c"), cWhite: parts.reg("#ffffff"), cWind: parts.reg("#fff0cc"),
  cGold: parts.reg("#ffd24a"), cPink: parts.reg("#ff9ee0"), cPurple: parts.reg("#c8a0ff"), cOrange: parts.reg("#ff7a3c"), cSky: parts.reg("#8a5a2b"),
  star: STAR_LIST.map(s => parts.reg(s)), shard: parts.reg(confettiTex("#6b4320")), flake: parts.reg(confettiTex("#8a5a2b")), leaf: parts.reg(leafTex()), gem: parts.reg(GEM_TEX),
  conf: ["#ff6fa8", "#ffd24a", "#6fd0ff", "#7fe08a", "#c08cff", "#ff9f43"].map(c => parts.reg(confettiTex(c))), heart: parts.reg(heartTex("#ff8fc8")),
};
TX.lv = L.LV_COLORS.map(c => parts.reg(c));
TX.lvGlow = LV_GLOW.map(c => parts.reg(c));
TX.kind = { fire: TX.gFire, ice: TX.gIce, bolt: TX.gBolt, wind: TX.gWind, light: TX.gLight };
TX.gDust = parts.reg(glowTex("255,244,220"));
TX.miniBubble = parts.reg(canvasOf(24, 24, (x) => { x.fillStyle = "rgba(255,182,193,.25)"; x.beginPath(); x.arc(12, 12, 10, 0, TAU); x.fill(); x.strokeStyle = "rgba(224,255,255,.9)"; x.lineWidth = 2; x.stroke(); x.fillStyle = "#fff"; x.beginPath(); x.arc(8, 8, 2.5, 0, TAU); x.fill(); }));
TX.pastel = ["#ff9aa2", "#ffdac1", "#e2f0cb", "#b5ead7", "#c7ceea"].map(c => parts.reg(c));
paintGemTex();
const rr = () => Math.random();
function pa(ty, tex, x, y, vx, vy, life, s0, s1, g = 0, drag = 0, add = 0, rot = 0, vr = 0, alpha = 1) {
  if (parts.count >= ((spell && spell.on) || clock < bossFinU ? Math.min(pcap, 320) : pcap)) return -1;
  return parts.add(ty, tex, x, y, vx, vy, life, s0, s1, g, drag, add, rot, vr, alpha);
}
function glowAt(sx, sy, tex, s0, s1, life, add = 1, alpha = 1) { return pa(P_GLOW, tex, sx, sy, 0, 0, life, s0, s1, 0, 0, add, 0, 0, alpha); }
function ringAt(sx, sy, col, r0, r1, life, width) { return pa(P_RING, col, sx, sy, 0, 0, AS < 1 ? Math.min(life, 0.25) : life, r0, r1, 0, 0, 0, 0, width); }
function sparks(sx, sy, n, col, spd, width, len, g = 0, dir = null, spread = TAU, add = 0) {
  for (let i = 0; i < n; i++) {
    const a = dir == null ? rr() * TAU : dir + (rr() - 0.5) * spread, s = spd * (0.45 + rr() * 0.8);
    pa(P_STREAK, col, sx, sy, Math.cos(a) * s, Math.sin(a) * s, 0.22 + rr() * 0.22, width, len, g, 2.5, add);
  }
}
function spinBurst(sx, sy, n, texs, spd, size, life = 0.6, g = 0, up = 0) {
  for (let i = 0; i < n; i++) {
    const a = rr() * TAU, s = spd * (0.4 + rr() * 0.8), tx = Array.isArray(texs) ? texs[i % texs.length] : texs;
    pa(P_SPIN, tx, sx, sy, Math.cos(a) * s, Math.sin(a) * s - up, life * (0.7 + rr() * 0.5), size * (0.7 + rr() * 0.5), size * 0.3, g, 1.6, 0, rr() * TAU, (rr() - 0.5) * 14);
  }
}
let gemHud = { x: 120, y: 0 }, cakeHud = { x: 40, y: 0 }, waveHud = { x: 260, y: 0 };
function measureHud() {
  const at = (id, o) => { const el = $(id); if (!el) return; const r = el.getBoundingClientRect(); if (!r.width) return; o.x = (r.left + r.width / 2 - mapX) / mapS; o.y = (r.top + r.height / 2 - mapY) / mapS; };
  at("gems", gemHud); at("cake", cakeHud); at("wave", waveHud);
}
let gemBudget = 0;
function gemsToHud(sx, sy, n) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rr() - 0.5) * 2.4, s = 160 + rr() * 160;
    const id = pa(P_GEM, TX.gem, sx, sy, Math.cos(a) * s, Math.sin(a) * s, 0.75 + rr() * 0.3, 20 * VS, 20 * VS, 0, 5, 0, rr() * TAU, (rr() - 0.5) * 8);
    parts.target(id, gemHud.x, gemHud.y);
  }
}
function confetti(sx, sy, n, spd = 220) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rr() - 0.5) * 2.6, s = spd * (0.5 + rr() * 0.8);
    pa(P_SPIN, TX.conf[i % TX.conf.length], sx, sy, Math.cos(a) * s, Math.sin(a) * s, 0.8 + rr() * 0.5, 13 * VS, 11 * VS, 520, 1.2, 0, rr() * TAU, (rr() - 0.5) * 18);
  }
}
let trauma = 0, hitStop = 0, slowT = 0, zoomP = 0, lastFlashAt = -9;
const shake = a => { trauma = Math.min(1, trauma + a); };
function flashFx(a, col) {
  if (RM) a *= 0.5;
  if (clock - lastFlashAt < 0.34 && a <= flash) return;
  if (clock - lastFlashAt < 0.34) a = Math.min(a, flash + 0.05);
  flash = Math.min(0.3, a); flashCol = col; lastFlashAt = clock;
}
const callouts = [];
const hitWords = [], HIT_WORDS = [__k("POP!"), __k("BOP!"), __k("PING!")];
function hitWord(wx, wy, h, big) {
  if (!big) return;
  if (realm && (hitWords.length >= 2 || hitWords.some(a => Math.hypot(wx-a.wx, wy-a.wy)<145))) return;
  if (hitWords.length >= 8) hitWords.shift(); hitWords.push({ text: big ? __k("POP!") : HIT_WORDS[(Math.random() * 3) | 0], wx, wy, h, big, dx: (Math.random() - 0.5) * 24, t: 0, T: big ? 0.6 : 0.45 }); }
function callout(text, { size = 34, col = "#ffe27a", x = null, y = null, wx = null, wy = null, T = 1.3, rise = 30, top = false } = {}) {
  if (callouts.length >= 6) callouts.shift();
  for (const c of callouts) if (c.t > 0.15) c.t = Math.max(c.t, c.T * 0.78);
  callouts.push({ text, size, col, x, y, wx, wy, t: 0, T, rise, top });
}
let ac = null, soundOn = true, quiet = false;
try { soundOn = localStorage.getItem(L.SOUND_KEY) !== "0"; } catch (_) {}
function audio() {
  if (!soundOn || quiet || window.ZIZZAN?.sound === false) return null;
  if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; try { ac = new AC(); } catch (_) { return null; } }
  if (ac.state === "suspended") ac.resume().catch(() => {});
  return ac;
}
function beep(freq, dur, type = "sine", vol = 0.1, slide = 0) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
const lastSfx = {};
const once = (k, gap, fn) => { const now = performance.now(); if (now - (lastSfx[k] || 0) < gap) return; lastSfx[k] = now; fn(); };
const SFX_N = { fire: 5, ice: 5, bolt: 5, wind: 5, light: 5, fhit: 3, freeze: 3, pop: 3, blast: 1, tap: 1, spark: 1, build: 1, up: 1, no: 1, steal: 1, wave: 1, boss: 1, win: 1, owl: 1, multi: 1, lvup: 1, bossph: 1, bossdn: 1, card: 1, gem: 1, comet: 1 };
const synth = createSynth(audio, { base: "sfx/", map: Object.fromEntries(Object.entries(SFX_N).map(([k, n]) => [k, Array.from({ length: n }, (_, i) => k + (i + 1) + ".mp3")])) });
const sfx = {
  home: step => once("home", 55, () => synth.pop(step || 0)),
  fire: (lv = 1, br) => once("fire", 120, () => synth.fire(lv, br)),
  ice: (lv = 1) => once("ice", 260, () => synth.ice(lv)),
  bolt: (lv = 1, br) => once("bolt", 150, () => synth.bolt(lv, br)),
  wind: (lv = 1) => once("wind", 280, () => synth.wind(lv)),
  light: (lv = 1, br) => once("light", 200, () => synth.light(lv, br)),
  owl: () => { if (synth.smp("owl", 0.6)) return; beep(520, 0.16, "sine", 0.07, 440); setTimeout(() => beep(440, 0.22, "sine", 0.07, 380), 200); },
  tap: () => synth.smp("tap", 0.45) || beep(880, 0.06, "sine", 0.06),
  sparkle: () => once("spark", 60, () => synth.smp("spark", 0.3) || beep(rnd(1400, 1900), 0.07, "triangle", 0.05)),
  build: () => synth.smp("build", 0.55) || [392, 523, 659].forEach((f, i) => setTimeout(() => beep(f, 0.12, "triangle", 0.09), i * 70)),
  up: () => synth.smp("up", 0.55) || [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.15, "triangle", 0.11), i * 85)),
  no: () => synth.smp("no", 0.5) || beep(220, 0.18, "sine", 0.09, 160),
  steal: () => synth.smp("steal", 0.55) || beep(330, 0.25, "triangle", 0.07, 200),
  wave: () => { if (synth.smp("wave", 0.55)) return; beep(392, 0.15, "square", 0.04); setTimeout(() => beep(523, 0.2, "square", 0.04), 160); },
  boss: () => { if (synth.smp("boss", 0.7)) return; beep(130, 0.5, "square", 0.06, 90); setTimeout(() => beep(110, 0.6, "square", 0.05, 70), 300); },
  blast: (big, hit) => synth.stinger(big, hit),
  win: () => synth.smp("win", 0.6) || [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => beep(f, 0.2, "triangle", 0.11), i * 110)),
};
const HUD_H = 58, SAFE_L = { x0: -60, y0: -40, x1: 958, y1: 596 }, SAFE_R = { x0: 8, y0: -20, x1: 572, y1: 955 };
let AS = 1, vw = 1, vh = 1, dpr = 1, mapS = 1, mapX = 0, mapY = 0, portrait = false, VS = 1.25, ROT = false, PHONE = false, FX_MAX = 40, HUD_SAFE = 64;
const SX = (x, y) => (ROT ? L.MAP_H - y : x), SY = (x, y) => (ROT ? x : y);
const SCR_W = () => (ROT ? L.MAP_H : L.MAP_W), SCR_H = () => (ROT ? L.MAP_W : L.MAP_H);
function setWorldTf(k, ox, oy) { if (ROT) ctx.setTransform(0, k, -k, 0, ox + L.MAP_H * k, oy); else ctx.setTransform(k, 0, 0, k, ox, oy); }
function safeTop() { try { const d = document.createElement("div"); d.style.cssText = "position:fixed;top:0;height:env(safe-area-inset-top);visibility:hidden"; document.body.appendChild(d); const h = d.offsetHeight; d.remove(); return h || 0; } catch (e) { return 0; } }
function resize() {
  if (guide) guide.dir = null;
  const vv = window.visualViewport?.scale > 1.01 ? null : window.visualViewport;
  vw = Math.max(1, Math.round(vv && vv.width ? vv.width : innerWidth)); vh = Math.max(1, Math.round(vv && vv.height ? vv.height : innerHeight));
  dpr = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
  canvas.style.width = vw + "px"; canvas.style.height = vh + "px";
  portrait = ROT = vh > vw * 1.1;
  const S = ROT ? SAFE_R : SAFE_L, sw = S.x1 - S.x0, sh = S.y1 - S.y0;
  const small = Math.min(vw, vh) < 500, padT = (small ? 60 : 72) + safeTop(), padB = ROT ? (small ? 66 : 80) : 0, ah = Math.max(200, vh - padT - padB);
  mapS = Math.min(vw / sw, ah / sh); mapX = vw / 2 - (S.x0 + S.x1) / 2 * mapS; mapY = padT + ah / 2 - (S.y0 + S.y1) / 2 * mapS;
  VS = ROT ? 1.35 : vh < 500 ? 1.4 : 1.25;
  PHONE = Math.min(vw, vh) < 500;
  AS = ROT || PHONE ? 0.72 : 1;
  FX_MAX = PHONE ? 28 : 40;
  HUD_SAFE = PHONE ? 50 : 64;
  pcap = Math.round((PHONE ? PCAP_PHONE : PCAP_DESK) * quality);
  layoutCtrl(); measureHud();
  bgKey = ""; groundKey = ""; coverKey = ""; towerCache.clear(); monCache.clear();
  if (focusPad >= 0 && world && (mode === "build" || mode === "info")) placeDock($(mode), focusPad);
}
function layoutCtrl() {
  const c = $("ctrl"), tip = $("tip");
  if (portrait) { c.style.top = "auto"; c.style.bottom = "calc(12px + env(safe-area-inset-bottom))"; }
  else { c.style.top = ""; c.style.bottom = ""; }
  tip.hidden = true;
}
function toMap(cx, cy) { const sx = (cx - mapX) / mapS, sy = (cy - mapY) / mapS; return ROT ? { x: sy, y: L.MAP_H - sx } : { x: sx, y: sy }; }
const toScreen = (x, y) => ({ x: mapX + SX(x, y) * mapS, y: mapY + SY(x, y) * mapS });
let bgCanvas = null, bgKey = "";
function decorShape(x, kind, cx, cy, w) {
  if (kind === "cactus") { x.fillStyle = "#4caf50"; x.beginPath(); x.roundRect(cx - w * 0.12, cy - w * 0.45, w * 0.24, w * 0.75, w * 0.12); x.fill(); x.beginPath(); x.roundRect(cx - w * 0.36, cy - w * 0.2, w * 0.14, w * 0.3, w * 0.07); x.roundRect(cx + w * 0.22, cy - w * 0.3, w * 0.14, w * 0.3, w * 0.07); x.fill(); x.fillStyle = "#ff7ab0"; x.beginPath(); x.arc(cx, cy - w * 0.47, w * 0.07, 0, TAU); x.fill(); return; }
  if (kind === "palm") { x.strokeStyle = "#a0703e"; x.lineWidth = w * 0.1; x.beginPath(); x.moveTo(cx, cy + w * 0.3); x.quadraticCurveTo(cx + w * 0.15, cy, cx, cy - w * 0.35); x.stroke(); x.fillStyle = "#3fae54"; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.6; x.beginPath(); x.ellipse(cx + Math.cos(a) * w * 0.25, cy - w * 0.35 + Math.sin(a) * w * 0.12, w * 0.25, w * 0.08, a, 0, TAU); x.fill(); } return; }
  if (kind === "lolli") { x.fillStyle = "#fff"; x.fillRect(cx - w * 0.04, cy - w * 0.1, w * 0.08, w * 0.42); const cols = ["#ff6b9a", "#ffd23c", "#5fd894", "#5fc8ff"]; for (let i = 4; i > 0; i--) { x.fillStyle = cols[i % 4]; x.beginPath(); x.arc(cx, cy - w * 0.3, w * 0.07 * i, 0, TAU); x.fill(); } return; }
  if (kind === "candycane") { x.lineCap = "round"; x.lineWidth = w * 0.14; x.strokeStyle = "#fff"; x.beginPath(); x.moveTo(cx, cy + w * 0.35); x.lineTo(cx, cy - w * 0.2); x.arc(cx + w * 0.14, cy - w * 0.2, w * 0.14, Math.PI, 0); x.stroke(); x.strokeStyle = "#e8333c"; x.setLineDash([w * 0.08, w * 0.1]); x.stroke(); x.setLineDash([]); return; }
  if (kind === "lavarock") { x.fillStyle = "#3a2c2a"; x.beginPath(); x.ellipse(cx, cy, w * 0.45, w * 0.32, 0, 0, TAU); x.fill(); x.strokeStyle = "#ff8a2a"; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - w * 0.2, cy - w * 0.05); x.lineTo(cx, cy + w * 0.05); x.lineTo(cx + w * 0.18, cy - w * 0.1); x.stroke(); return; }
  if (kind === "flowerbush") { x.fillStyle = "#4f9a4a"; x.beginPath(); x.arc(cx, cy, w * 0.35, 0, TAU); x.fill(); for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? "#ff8fc0" : "#ffd23c"; x.beginPath(); x.arc(cx + Math.cos(i) * w * 0.2, cy + Math.sin(i * 1.7) * w * 0.18, w * 0.06, 0, TAU); x.fill(); } return; }
  if (kind === "rock") { x.fillStyle = "#9a97a8"; x.beginPath(); x.ellipse(cx, cy, w * 0.45, w * 0.3, 0, 0, TAU); x.fill(); x.fillStyle = "rgba(255,255,255,.35)"; x.beginPath(); x.ellipse(cx - w * 0.12, cy - w * 0.1, w * 0.15, w * 0.08, 0, 0, TAU); x.fill(); return; }
  if (kind === "mushroom") { x.fillStyle = "#f4ead8"; x.fillRect(cx - w * 0.12, cy - w * 0.1, w * 0.24, w * 0.4); x.fillStyle = "#e8505a"; x.beginPath(); x.ellipse(cx, cy - w * 0.12, w * 0.45, w * 0.3, 0, Math.PI, 0); x.fill(); x.fillStyle = "#fff"; for (const [a, b] of [[-0.2, -0.25], [0.15, -0.3], [0.05, -0.18]]) { x.beginPath(); x.arc(cx + a * w, cy + b * w, w * 0.05, 0, TAU); x.fill(); } return; }
  const snow = kind === "snowpine";
  x.fillStyle = "#7a5638"; x.fillRect(cx - w * 0.07, cy + w * 0.1, w * 0.14, w * 0.3);
  x.fillStyle = snow ? "#3f7a63" : "#4f9a4a";
  for (let i = 0; i < 3; i++) { const yy = cy + w * 0.15 - i * w * 0.22, ww = w * (0.5 - i * 0.12); x.beginPath(); x.moveTo(cx - ww, yy); x.lineTo(cx + ww, yy); x.lineTo(cx, yy - w * 0.35); x.closePath(); x.fill(); if (snow) { x.fillStyle = "#ffffff"; x.beginPath(); x.moveTo(cx - ww * 0.4, yy - w * 0.21); x.lineTo(cx + ww * 0.4, yy - w * 0.21); x.lineTo(cx, yy - w * 0.35); x.closePath(); x.fill(); x.fillStyle = "#3f7a63"; } }
}
function castleShape(x, cx, cy) {
  x.fillStyle = "#d9d2e8"; x.fillRect(cx - 44, cy - 40, 88, 70);
  x.fillStyle = "#c4bcd8"; x.fillRect(cx - 56, cy - 62, 24, 92); x.fillRect(cx + 32, cy - 62, 24, 92);
  x.fillStyle = "#7d5ad6"; for (const tx of [cx - 44, cx + 44]) { x.beginPath(); x.moveTo(tx - 16, cy - 62); x.lineTo(tx + 16, cy - 62); x.lineTo(tx, cy - 96); x.closePath(); x.fill(); }
  x.fillStyle = "#ff7aa8"; x.beginPath(); x.moveTo(cx - 30, cy - 40); x.lineTo(cx + 30, cy - 40); x.lineTo(cx, cy - 74); x.closePath(); x.fill();
  x.fillStyle = "#6b4a2e"; x.beginPath(); x.moveTo(cx - 16, cy + 30); x.lineTo(cx - 16, cy + 4); x.arc(cx, cy + 4, 16, Math.PI, 0); x.lineTo(cx + 16, cy + 30); x.closePath(); x.fill();
}
function padShape(x, cx, cy, r) {
  x.fillStyle = "rgba(60,50,40,.25)"; x.beginPath(); x.ellipse(cx, cy + 4, r * 1.05, r * 0.62, 0, 0, TAU); x.fill();
  x.fillStyle = "#b9b2a6"; x.beginPath(); x.ellipse(cx, cy, r, r * 0.6, 0, 0, TAU); x.fill();
  x.strokeStyle = "#8a8377"; x.lineWidth = 3; x.stroke();
  x.fillStyle = "#d8d2c6"; x.beginPath(); x.ellipse(cx, cy - 2, r * 0.72, r * 0.38, 0, 0, TAU); x.fill();
}
const PAD_R = 30;
function buildBg() {
  const k = mapS * dpr, map = world ? world.map : L.mapOf(mapId), key = map.id + ":" + k.toFixed(3) + (ROT ? "r" : "");
  if (bgCanvas && bgKey === key && !!bgCanvas.decor === !!realm?.decor && !!bgCanvas.realm === !!realm?.ready) return bgCanvas;
  const W0 = SCR_W(), H0 = SCR_H();
  bgCanvas = canvasOf(W0 * k, H0 * k, (x) => {
    x.setTransform(k, 0, 0, k, 0, 0);
    if (realm?.ready) {
      x.canvas.realm = true; x.canvas.decor = !!realm.decor;
      realm.board(x,map,k,ROT,SX,SY,ART.portal);
      return;
    }
    const gArt = ART["ground_" + map.id] || ART.ground, src = gArt || GRASS, tile = 320;
    const pat = x.createPattern(canvasOf(tile * k, tile * k * (src.height / src.width), (y, w, h) => y.drawImage(src, 0, 0, w, h)), "repeat");
    const hasBg = !!(ROT ? ART["bgp_" + map.id] : ART["bg_" + map.id]);
    if (!hasBg) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = pat; x.fillRect(0, 0, W0 * k, H0 * k); x.restore(); }
    if (!gArt) { x.fillStyle = map.ground; x.globalAlpha = 0.45; x.fillRect(0, 0, W0, H0); x.globalAlpha = 1; }
    if (map.tint && !ART["ground_" + map.id]) { x.fillStyle = map.tint; x.fillRect(0, 0, W0, H0); }
    if (map.artTint && ART["ground_" + map.id]) { x.fillStyle = map.artTint; x.fillRect(0, 0, W0, H0); }
    if (ROT) x.setTransform(0, k, -k, 0, L.MAP_H * k, 0);
    const bgP = ROT && ART["bgp_" + map.id];
    if (bgP) {
      x.save(); x.setTransform(k, 0, 0, k, 0, 0);
      x.drawImage(featherOf(bgP, L.MAP_H, L.MAP_W, k), 0, 0, L.MAP_H, L.MAP_W); x.restore();
    } else if (ART["bg_" + map.id]) {
      x.drawImage(featherOf(ART["bg_" + map.id], L.MAP_W, L.MAP_H, k), 0, 0, L.MAP_W, L.MAP_H);
    }
    x.lineJoin = "miter"; x.lineCap = "square";
    const stroke = (pts, wdt, col) => { x.strokeStyle = col; x.lineWidth = wdt; x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke(); };
    x.lineJoin = "round";
    const DH = 11, shift = (pts, d) => pts.map(([px, py]) => (ROT ? [px + d, py] : [px, py + d]));
    const cut = L.mapPaths(map).cuts.find(Boolean);
    if (cut) {
      stroke(shift(cut.ends, 6), 26, map.edge); stroke(shift(cut.ends, 6), 26, "rgba(0,0,0,.25)"); stroke(cut.ends, 26, map.edge); stroke(cut.ends, 19, map.dirt);
      x.setLineDash([2, 15]); stroke(cut.ends, 7, "rgba(90,60,30,.5)"); x.setLineDash([]);
    }
    x.save(); x.shadowColor = "rgba(0,0,0,.4)"; x.shadowBlur = 16 * k; x.shadowOffsetY = 6 * k;
    for (const p of map.paths) stroke(shift(p, DH), 40, map.edge);
    x.restore();
    for (const p of map.paths) for (let d = DH; d > 0; d -= 2) stroke(shift(p, d), 40, map.edge);
    for (const p of map.paths) { stroke(shift(p, DH * 0.55), 40, "rgba(0,0,0,.30)"); stroke(shift(p, DH), 40, "rgba(0,0,0,.22)"); }
    for (const p of map.paths) { x.setLineDash([3, 19]); stroke(shift(p, DH * 0.5), 40, "rgba(0,0,0,.22)"); x.setLineDash([]); }
    for (const p of map.paths) stroke(p, 40, map.edge);
    for (const p of map.paths) stroke(p, 40, "rgba(255,255,255,.12)");
    const pArt = ART["path_" + map.id];
    if (pArt) { const pat = x.createPattern(canvasOf(160, 160 * pArt.height / pArt.width, (y, w, h) => y.drawImage(pArt, 0, 0, w, h)), "repeat"); pat.setTransform && pat.setTransform(new DOMMatrix().scale(0.45)); for (const p of map.paths) stroke(p, 30, pat); }
    else { for (const p of map.paths) stroke(p, 30, map.dirt); for (const p of map.paths) { x.setLineDash([6, 18]); stroke(p, 4, "rgba(255,255,255,.35)"); x.setLineDash([]); } }
    if (map.id === "snow") {
      const [a, b] = [map.paths[0][0], map.paths[0][1]];
      x.fillStyle = "#8a6440"; x.fillRect(a[0] + 60, a[1] - 30, b[0] - a[0] - 140, 8); x.fillRect(a[0] + 60, a[1] + 22, b[0] - a[0] - 140, 8);
      x.strokeStyle = "rgba(90,60,30,.55)"; x.lineWidth = 3; x.lineCap = "butt";
      for (let px = a[0] + 70; px < b[0] - 80; px += 16) { x.beginPath(); x.moveTo(px, a[1] - 22); x.lineTo(px, a[1] + 22); x.stroke(); }
    }
    const st = map.paths[0][1];
    if (ART.portal) { const pw = 96, ph = pw * aspect("portal"); x.drawImage(ART.portal, 50 - pw / 2, map.paths[0][0][1] - ph / 2, pw, ph); } else { x.fillStyle = "rgba(40,30,50,.55)"; x.beginPath(); x.ellipse(8, map.paths[0][0][1], 26, 36, 0, 0, TAU); x.fill(); }
    x.setTransform(k, 0, 0, k, 0, 0);
    for (const [kind, wx, wy, dw] of map.decor) {
      const dx = SX(wx, wy), dy = SY(wx, wy);
      if (ART[kind]) { const h = dw * aspect(kind); x.drawImage(ART[kind], dx - dw / 2, dy - h * 0.6, dw, h); } else decorShape(x, kind, dx, dy, dw);
    }
    for (const [wx, wy] of map.pads) {
      const px = SX(wx, wy), py = SY(wx, wy);
      if (ART.pad) { const w = PAD_R * 2.6, h = w * aspect("pad"); x.drawImage(ART.pad, px - w / 2, py - h / 2, w, h); } else padShape(x, px, py, PAD_R);
    }
    const c = map.castle, cx = SX(c.x, c.y), cy = SY(c.x, c.y);
    if (map.bg && ART["bg_" + map.id]) {   }
    else if (ART.castle) { const w = 136, h = w * aspect("castle"); x.drawImage(ART.castle, cx - w / 2, cy + 36 - h, w, h); } else castleShape(x, cx, cy);
    void st;
  });
  bgKey = key;
  return bgCanvas;
}
let factT = 0;
function showFact(f, kind) {
  if (moving >= 0) { factQ.push([f, kind]); return; }   // a late history line covered the words about moving
  if (!f || !$("fact")) return;
  if (wandT > 0) { factQ.push([f, kind]); return; }
  $("factEn").textContent = f.en; $("factKo").textContent = f.ko;
  const im = $("factImg"); if (kind && towerArt(kind, false)) { im.src = towerArt(kind, false).src; im.hidden = false; } else im.hidden = true;
  $("fact").hidden = false; $("fact").classList.remove("in", "low"); void $("fact").offsetWidth; $("fact").classList.add("in");
  clearTimeout(factT); factT = setTimeout(() => { $("fact").hidden = true; }, 3500);
}
let factQ = [];
function factForBuild(kind) {
  if (!world || !world.map || !world.map.facts) return;
  world.factSeen = world.factSeen || {};
  if (world.factSeen[kind]) return; world.factSeen[kind] = 1;
  const f = world.map.facts[kind];
  if (world.phase !== "prep") { factQ.push([f, kind]); return; }
  setTimeout(() => { if (mode === "play" && world && world.phase === "prep" && !(window.GameQuiz && GameQuiz.isOpen && GameQuiz.isOpen())) showFact(f, kind); else factQ.push([f, kind]); }, 1800);
}
function factBreak() {
  if (!world || !world.map) return;
  if (factQ.length) { const [f, k] = factQ.shift(); showFact(f, k); return; }
  const more = world.map.more || []; world.moreI = world.moreI || 0;
  if (world.moreI < more.length) showFact(more[world.moreI++], null);
}
function hideFact() { clearTimeout(factT); if ($("fact")) $("fact").hidden = true; }
const towerCache = new Map();
const KIND_COL = { fire: "#9a968e", ice: "#8a5a2b", bolt: "#ff5a1e", wind: "#f4e2b8", light: "#b88a50" };
function kidArtName(i) { const m = world ? world.map : L.mapOf(mapId), a = L.PILOTS[i].art; return m.kidArt && ART[a + "_" + m.id] ? a + "_" + m.id : a; }
function paintFaces() {
  const m = L.mapOf(mapId);
  [...pilotBox.children].forEach((b, i) => { const im = b.querySelector("img.face"); if (im) { const n = m.kidArt ? L.PILOTS[i].art + "_" + m.id : L.PILOTS[i].art; const src = "art/" + n + ".webp?v=1"; if (!im.src.endsWith(src)) im.src = src; } });
}
function artEra() { const m = world ? world.map : L.mapOf(mapId); if (realm?.ready) return "quest|" + m.id + "|"; return m.towerArt ? m.id + "|" : ""; }
function towerArt(kind, big) {
  const m = world ? world.map : L.mapOf(mapId);
  if (m.towerArt && ART["tw_" + m.id + "_" + kind]) return ART["tw_" + m.id + "_" + kind];
  return (big && ART["tower_" + kind + "_big"]) || ART["tower_" + kind] || null;
}
const BRANCH_MARK = { "fire:a": "R", "fire:b": "B", "ice:a": "W", "ice:b": "S", "bolt:a": "W", "bolt:b": "B", "wind:a": "T", "wind:b": "H", "light:a": "3", "light:b": "L" };
function towerShape(x, kind, lv, branch, W) {
  const D = L.TOWER_DECOR[lv - 1], lc = L.LV_COLORS[lv - 1], kc = KIND_COL[kind];
  const big = lv >= 3;
  const im = (realm?.ready && (world ? world.map.id : mapId) === "stone" && realm.towers[kind]) || towerArt(kind, big);
  let top;
  if (im) { const h = W * im.height / im.width; x.drawImage(im, -W / 2, -h + 6, W, h); top = -h + 6; }
  else {
    const bw = W * 0.5, bh = W * (0.9 + lv * 0.06);
    x.fillStyle = big ? "#efe8ff" : "#d9d2c4"; x.fillRect(-bw / 2, -bh, bw, bh);
    x.strokeStyle = "rgba(0,0,0,.18)"; x.lineWidth = 2; x.strokeRect(-bw / 2, -bh, bw, bh);
    x.fillStyle = "rgba(0,0,0,.08)"; for (let i = 1; i < 4; i++) x.fillRect(-bw / 2, -bh * i / 4, bw, 2);
    x.fillStyle = kc; x.fillRect(-bw / 2 - 3, -bh * 0.18, bw + 6, 8);
    x.fillStyle = "#3a2c55"; x.beginPath(); x.arc(0, -bh * 0.55, bw * 0.17, Math.PI, 0); x.lineTo(bw * 0.17, -bh * 0.45); x.lineTo(-bw * 0.17, -bh * 0.45); x.fill();
    x.fillStyle = lv === 1 ? "#8a7bb0" : lc; x.beginPath(); x.moveTo(-bw * 0.75, -bh); x.lineTo(bw * 0.75, -bh); x.lineTo(0, -bh - W * (0.55 + lv * 0.05)); x.closePath(); x.fill();
    x.strokeStyle = "rgba(0,0,0,.2)"; x.stroke();
    top = -bh - W * (0.55 + lv * 0.05);
    x.fillStyle = kc; x.beginPath(); x.arc(0, top, 5 + lv, 0, TAU); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 2; x.stroke();
  }
  for (let i = 0; i < D.flags; i++) {
    const fx = (i ? 1 : -1) * W * (D.flags === 1 ? 0 : 0.3), fy = top + (D.flags === 1 ? -2 : W * 0.25);
    x.strokeStyle = "#5a4630"; x.lineWidth = 2; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx, fy - 20); x.stroke();
    x.fillStyle = i ? lc : kc; x.beginPath(); x.moveTo(fx, fy - 20); x.lineTo(fx + 15, fy - 15); x.lineTo(fx, fy - 10); x.closePath(); x.fill();
  }
  for (let i = 0; i < D.crystals; i++) {
    const cx = [-W * 0.42, W * 0.42, 0][i], cy = i < 2 ? -W * 0.25 : -W * 0.05, s = 7;
    x.fillStyle = "#c08cff"; x.beginPath(); x.moveTo(cx, cy - s * 1.6); x.lineTo(cx + s, cy); x.lineTo(cx, cy + s * 1.2); x.lineTo(cx - s, cy); x.closePath(); x.fill();
    x.strokeStyle = "#fff"; x.lineWidth = 1.5; x.stroke();
  }
  if (D.crown) {
    const cy = top - (D.flags ? 26 : 8);
    x.fillStyle = "#ffd24a"; x.beginPath(); x.moveTo(-14, cy); x.lineTo(-14, cy - 12); x.lineTo(-7, cy - 5); x.lineTo(0, cy - 16); x.lineTo(7, cy - 5); x.lineTo(14, cy - 12); x.lineTo(14, cy); x.closePath(); x.fill();
    x.strokeStyle = "#a8780a"; x.lineWidth = 1.5; x.stroke();
  }
  if (branch) {
    const bx = W * 0.4, by = -12;
    x.fillStyle = lc; x.beginPath(); x.arc(bx, by, 11, 0, TAU); x.fill(); x.strokeStyle = "#3a2c55"; x.lineWidth = 2; x.stroke();
    x.fillStyle = "#2a1c50"; x.font = "900 13px " + FONT; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(BRANCH_MARK[kind + ":" + branch] || "", bx, by + 1);
  }
  return top;
}
function gemRow(x, lv, y) {
  for (let i = 0; i < L.MAX_LV; i++) {
    const gx = (i - 2) * 11;
    x.fillStyle = i < lv ? L.LV_COLORS[lv - 1] : "rgba(30,20,60,.55)"; x.beginPath(); x.arc(gx, y, 4.6, 0, TAU); x.fill();
    x.strokeStyle = i < lv ? "#fff" : "rgba(255,255,255,.45)"; x.lineWidth = 1.4; x.stroke();
  }
}
function towerSprite(kind, lv, branch, k0 = mapS * dpr, withGems = true) {
  const k = k0 * VS, key = artEra() + kind + lv + (branch || "") + ":" + k.toFixed(3) + (withGems ? "g" : "");
  let s = towerCache.get(key);
  if (s) return s;
  const W = L.TOWER_W[lv - 1], cw = W * 1.6, ch = W * 2.6 + 30;
  let gemY = 0;
  const c = canvasOf(cw * k, ch * k, (x) => {
    x.setTransform(k, 0, 0, k, cw / 2 * k, (ch - 8) * k);
    const top = towerShape(x, kind, lv, branch, W);
    gemY = Math.max(-ch + 16, top - (L.TOWER_DECOR[lv - 1].crown ? 36 : L.TOWER_DECOR[lv - 1].flags ? 26 : 10));
    if (withGems) gemRow(x, lv, gemY);
  });
  s = { c, ox: -cw / 2 * VS, oy: -(ch - 8) * VS, w: cw * VS, h: ch * VS, gemY: gemY * VS };
  towerCache.set(key, s);
  return s;
}
const monCache = new Map();
const MON_COL = { slime: "#7fe08a", imp: "#ff8a5c", shell: "#5fb3a0", bat: "#9b7bd8", ghost: "#e8f0ff", troll: "#b0a070", boss: "#ff6fa8" };
function monShape(x, kind, r, white) {
  const col = white ? "#ffffff" : MON_COL[kind];
  x.fillStyle = col; x.beginPath();
  if (kind === "slime") { x.moveTo(-r, r * 0.6); x.quadraticCurveTo(-r, -r * 0.9, 0, -r * 0.9); x.quadraticCurveTo(r, -r * 0.9, r, r * 0.6); x.closePath(); }
  else if (kind === "bat") { x.ellipse(0, 0, r * 0.6, r * 0.55, 0, 0, TAU); x.moveTo(-r * 0.4, 0); x.lineTo(-r * 1.4, -r * 0.6); x.lineTo(-r * 1.1, r * 0.2); x.closePath(); x.moveTo(r * 0.4, 0); x.lineTo(r * 1.4, -r * 0.6); x.lineTo(r * 1.1, r * 0.2); x.closePath(); }
  else if (kind === "ghost") { x.arc(0, -r * 0.1, r * 0.8, Math.PI, 0); x.lineTo(r * 0.8, r * 0.7); for (let i = 0; i < 4; i++) x.lineTo(r * (0.6 - i * 0.4), r * (i % 2 ? 0.7 : 0.45)); x.lineTo(-r * 0.8, r * 0.7); x.closePath(); }
  else if (kind === "shell") { x.ellipse(0, -r * 0.1, r * 1.05, r * 0.7, 0, Math.PI, 0); x.lineTo(r * 1.05, r * 0.3); x.lineTo(-r * 1.05, r * 0.3); x.closePath(); x.moveTo(-r * 0.9, 0); x.arc(-r * 1.1, 0, r * 0.35, 0, TAU); }
  else x.ellipse(0, 0, r * 0.9, r, 0, 0, TAU);
  x.fill();
  if (white) return;
  if (kind === "shell") { x.strokeStyle = "#2f7a68"; x.lineWidth = 2; x.beginPath(); x.moveTo(-r * 0.5, -r * 0.6); x.lineTo(-r * 0.2, r * 0.2); x.moveTo(r * 0.4, -r * 0.6); x.lineTo(r * 0.2, r * 0.2); x.stroke(); }
  if (kind === "imp") { x.fillStyle = "#ffd24a"; x.beginPath(); x.moveTo(-r * 0.5, -r * 0.8); x.lineTo(-r * 0.3, -r * 1.3); x.lineTo(-r * 0.1, -r * 0.85); x.moveTo(r * 0.1, -r * 0.85); x.lineTo(r * 0.3, -r * 1.3); x.lineTo(r * 0.5, -r * 0.8); x.fill(); }
  if (kind === "boss") { x.fillStyle = "#ffd24a"; x.beginPath(); x.moveTo(-r * 0.5, -r * 0.85); x.lineTo(-r * 0.5, -r * 1.3); x.lineTo(-r * 0.25, -r * 1.05); x.lineTo(0, -r * 1.4); x.lineTo(r * 0.25, -r * 1.05); x.lineTo(r * 0.5, -r * 1.3); x.lineTo(r * 0.5, -r * 0.85); x.closePath(); x.fill(); }
  const ex = -r * 0.35, ey = kind === "bat" ? -r * 0.1 : -r * 0.2;
  x.fillStyle = "#fff"; x.beginPath(); x.arc(ex, ey, r * 0.22, 0, TAU); x.arc(ex + r * 0.42, ey, r * 0.18, 0, TAU); x.fill();
  x.fillStyle = "#2a1c50"; x.beginPath(); x.arc(ex - r * 0.04, ey, r * 0.11, 0, TAU); x.arc(ex + r * 0.38, ey, r * 0.09, 0, TAU); x.fill();
  x.strokeStyle = "#2a1c50"; x.lineWidth = Math.max(1.5, r * 0.1); x.beginPath(); x.moveTo(ex - r * 0.1, ey + r * 0.4); x.quadraticCurveTo(ex + r * 0.15, ey + r * 0.6, ex + r * 0.4, ey + r * 0.38); x.stroke();
}
function eraMon(kind) { const m = world ? world.map : L.mapOf(mapId); return m.monArt && ART[kind + "_" + m.id] ? kind + "_" + m.id : kind; }
function monSprite(kind0, white = false) {
  const actor = eraMon(kind0) === kind0 && realm?.actor(kind0, MONFRAME, white);
  if (actor) return actor;
  let kind = eraMon(kind0); const art = ART[kind];
  if (art) { const fn = MONFRAME ? kind + "_" + MONFRAME : kind; if (MONFRAME && ART[fn]) return white ? (WHITE[fn] || WHITE[kind]) : ART[fn]; return white ? WHITE[kind] : art; }
  kind = kind0;
  const key = kind + (white ? "w" : "") + ":" + (mapS * dpr).toFixed(2);
  let c = monCache.get(key);
  if (!c) {
    const M = L.MONSTERS[kind], W = M.w, k = Math.max(1, mapS * dpr) * 1.2;
    c = canvasOf(W * k, W * k, (x) => { x.setTransform(k, 0, 0, k, W * k / 2, W * k / 2); monShape(x, kind, W * 0.36, white); });
    monCache.set(key, c);
  }
  return c;
}
const aspectOf = kind => { const s = monSprite(kind); return s ? s.height / s.width : 1; };
function drawMon(kind, x, y, w, faceRight, white, alpha = 1, foot = false) {
  if (white) { drawMonSrc(monSprite(kind, true), x, y, w, faceRight, alpha, foot); return; }
  const src = monSprite(kind, false);
  if (eraMon(kind) === kind && realm?.actor(kind,MONFRAME,false)) { drawMonSrc(src,x,y,w,faceRight,alpha,foot); return; }
  const o = rimmed(src); if (!o) return;
  drawMonSrc(o, x, y, w * o.width / src.width, faceRight, alpha, foot);
}
const OUTL = new Map();
function rimmed(src) {
  if (!src || !src.width) return src;
  let c = OUTL.get(src); if (c) return c;
  const t = Math.max(2, Math.round(src.width * 0.03)), W = src.width + t * 2, H = src.height + t * 2;
  const sil = canvasOf(W, H, x => { for (let a = 0; a < 8; a++) x.drawImage(src, t + Math.round(Math.cos(a * Math.PI / 4) * t), t + Math.round(Math.sin(a * Math.PI / 4) * t)); x.globalCompositeOperation = "source-in"; x.fillStyle = "#1c1026"; x.fillRect(0, 0, W, H); });
  c = canvasOf(W, H, x => { x.drawImage(sil, 0, 0); x.drawImage(src, t, t); });
  OUTL.set(src, c); return c;
}
let SQX = 1, SQY = 1;
function drawMonSrc(src, x, y, w0, faceRight, alpha = 1, foot = false) {
  if (!src) return;
  const w = w0 * SQX, h = w0 * src.height / src.width * SQY, top = foot ? -h : -h / 2;
  if (alpha !== 1) ctx.globalAlpha = alpha;
  if (faceRight) { ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); ctx.drawImage(src, -w / 2, top, w, h); ctx.restore(); }
  else ctx.drawImage(src, x - w / 2, y + top, w, h);
  if (alpha !== 1) ctx.globalAlpha = 1;
}
const iconCache = new Map();
function cakeIcon(x, cx, cy, s) {
  if (ART.cake) { const h = s * aspect("cake"); x.drawImage(ART.cake, cx - s / 2, cy - h / 2, s, h); return; }
  x.fillStyle = "#fff3e0"; x.beginPath(); x.moveTo(cx - s * 0.4, cy + s * 0.25); x.lineTo(cx + s * 0.4, cy + s * 0.25); x.lineTo(cx + s * 0.4, cy - s * 0.05); x.lineTo(cx - s * 0.4, cy - s * 0.25); x.closePath(); x.fill();
  x.fillStyle = "#ff8fb4"; x.fillRect(cx - s * 0.4, cy + s * 0.02, s * 0.8, s * 0.08);
  x.fillStyle = "#e8505a"; x.beginPath(); x.arc(cx - s * 0.1, cy - s * 0.25, s * 0.08, 0, TAU); x.fill();
}
function gemIcon(x, cx, cy, s) {
  if (ART.crystal) { const h = s * aspect("crystal"); x.drawImage(ART.crystal, cx - s / 2, cy - h / 2, s, h); return; }
  x.fillStyle = "#b07cff"; x.beginPath(); x.moveTo(cx, cy - s * 0.45); x.lineTo(cx + s * 0.3, cy - s * 0.1); x.lineTo(cx, cy + s * 0.45); x.lineTo(cx - s * 0.3, cy - s * 0.1); x.closePath(); x.fill();
  x.fillStyle = "rgba(255,255,255,.6)"; x.beginPath(); x.moveTo(cx, cy - s * 0.45); x.lineTo(cx + s * 0.12, cy - s * 0.1); x.lineTo(cx, cy + s * 0.2); x.closePath(); x.fill();
}
function iconFor(c, w = 96, h = 112) {
  const key = artEra() + (c.type || "t") + ":" + (c.kind || c.id) + ":" + (c.lv || 1) + ":" + (c.branch || "") + ":" + w;
  let im = iconCache.get(key);
  if (!im) {
    im = canvasOf(w, h, (x) => {
      if (c.kind) {
        const lv = c.lv || 1, br = lv >= 3 ? (c.branch || "a") : null;
        if (lv >= 3) x.drawImage(LV_GLOW[lv - 1], w * 0.05, h * 0.05, w * 0.9, w * 0.9);
        const W = L.TOWER_W[lv - 1], sc = Math.min(w / (W * 1.25), h / (W * (lv >= 3 ? 1.95 : 1.75)));
        x.setTransform(sc, 0, 0, sc, w / 2, h - 6);
        towerShape(x, c.kind, lv, br, W);
        x.setTransform(1, 0, 0, 1, 0, 0);
        if (c.type === "branch" && br) {
          const bx = w * 0.78, by = h * 0.2, R = w * 0.17;
          x.lineWidth = 3; x.strokeStyle = "#ffffff";
          if (br === "a") { x.fillStyle = "#7fd8ff"; for (const [dx, dy] of [[-0.55, 0.45], [0, -0.1], [0.55, -0.65]]) { x.beginPath(); x.arc(bx + dx * R, by + dy * R + R * 0.1, R * 0.38, 0, TAU); x.fill(); x.stroke(); } }
          else { x.fillStyle = "#ff8a3c"; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, rr = i % 2 ? R * 0.5 : R * 1.05; x.lineTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr); } x.closePath(); x.fill(); x.stroke(); }
        }
      } else if (c.type === "spell") {
        x.drawImage(GLOW.gold, 0, 4, w, w);
        x.strokeStyle = "#ffe27a"; x.lineWidth = 7; x.beginPath(); x.arc(w / 2, h / 2, w * 0.28, -Math.PI / 2, Math.PI * 1.15); x.stroke();
        x.fillStyle = "#fff"; x.beginPath(); x.moveTo(w / 2 + 6, h / 2 - 22); x.lineTo(w / 2 - 12, h / 2 + 4); x.lineTo(w / 2, h / 2 + 4); x.lineTo(w / 2 - 6, h / 2 + 24); x.lineTo(w / 2 + 14, h / 2 - 4); x.lineTo(w / 2 + 2, h / 2 - 4); x.closePath(); x.fill();
      } else { x.drawImage(GLOW.white, 4, 8, w - 8, w - 8); cakeIcon(x, w / 2, h / 2, w * 0.7); }
    });
    iconCache.set(key, im);
  }
  const out = document.createElement("canvas"); out.width = w; out.height = h; out.getContext("2d").drawImage(im, 0, 0);
  return out;
}
let mode = "start";
let waveFx = null;
let world = null, clock = 0, banner = "", bannerKo = "", bannerT = 0, bannerBig = false, flash = 0, flashCol = "255,255,255";
let moving = -1, planT = 0, told = 0;   // the plan before a wave: tower being moved, seconds spent, last wave explained
let speed = 1, resumeT = 0, runSaved = false, saidOwl = false, saidPad = false, wandT = 0, focusPad = -1;
const PILOT_COLOR = L.PILOTS.map(p => p.color);
let DEMO = false, guide = null, coach = null;
function say(text, big, ko) { banner = text; bannerKo = ko || ""; bannerT = big ? 3.2 : 2.6; bannerBig = !!big; }
const hudEls = { cake: $("cake"), gems: $("gems"), wave: $("wave"), go: $("goBtn"), stars: $("lstars"), next: $("nextWave") };
let hudStars = -1;
let hudKey = "";
function hud() {
  if (!world) return;
  const prep = world.phase === "prep", left = Math.ceil(Math.max(0, world.prepT)), haste = E.hasteOn(world);
  const spell = wandT > 0;
  const k = world.cake + "/" + world.shield + "/" + world.gems + "/" + world.wave + "/" + prep + "/" + left + "/" + haste + "/" + spell + "/" + mode;
  if (k === hudKey) return; hudKey = k;
  hudEls.cake.textContent = world.cake + (world.shield ? " 🛡" : "");
  const st = L.starsFor("win", world.cake, world.cakeMax);
  if (hudEls.stars && st !== hudStars) {
    hudEls.stars.innerHTML = "★".repeat(st) + '<i class="st0">' + "☆".repeat(3 - st) + "</i>";
    hudEls.stars.parentElement.setAttribute("aria-label", __k("Pizza slices left: ") + world.cake + __k(" · Stars if you win now: ") + st);
    if (hudStars > st && !DEMO) { hudEls.stars.classList.remove("drop"); void hudEls.stars.offsetWidth; hudEls.stars.classList.add("drop"); }
    hudStars = st;
  }
  hudEls.gems.textContent = world.gems;
  hudEls.wave.textContent = (prep && !spell ? __k("Wave ") + world.wave + "/" + L.WAVES + (world.hold ? "" : " · ⏱" + left) : __k("Wave ") + world.wave + "/" + L.WAVES) + (haste ? __k(" · Quick Spell") : "");
  hudEls.wave.classList.toggle("prep", prep); hudEls.wave.classList.toggle("haste", haste);
  hudEls.go.hidden = !prep || spell;
  if (world.hold) hudEls.go.textContent = ZTDRoads.words.go;
  nextWaveChip(prep && !spell && (mode === "play" || mode === "build"));
}
let nextKey = "";
function nextWaveChip(on) {
  const el = hudEls.next; if (!el) return;
  if (!on || DEMO) { el.hidden = true; nextKey = ""; return; }
  const s = E.waveSummary(world), key = world.wave + JSON.stringify(s);
  el.hidden = world.hold && !s.fly && !s.boss;   // the signs say the rest
  if (key === nextKey) return; nextKey = key;
  el.innerHTML = "";
  const k = document.createElement("span"); k.className = "k"; k.textContent = __k("Next:"); el.appendChild(k);
  if (!world.hold) for (const id of L.ELEM_IDS) { const n = s.els[id]; if (!n) continue; const b = document.createElement("span"); b.className = "e"; b.style.setProperty("--el", L.ELEM_COLOR[id]); b.textContent = L.ELEM_ICON[id] + "\u00d7" + n; el.appendChild(b); }
  if (s.fly) { const b = document.createElement("span"); b.className = "e"; b.style.setProperty("--el", "#9aa6c8"); b.textContent = "\ud83e\udd87\u00d7" + s.fly; el.appendChild(b); }
  if (s.boss) { const b = document.createElement("span"); b.className = "e"; b.style.setProperty("--el", "#ffd24a"); b.textContent = "\ud83d\udc51"; el.appendChild(b); }
  el.setAttribute("aria-label", __k("Next wave: ") + L.ELEM_IDS.filter(id => s.els[id]).map(id => s.els[id] + " " + L.ELEM_NAME[id]).join(", ") + (s.fly ? ", " + s.fly + __k(" flying") : "") + (s.boss ? __k(", Raccoon Boss") : ""));
}
const LOCK_MS = 700;
let guard = null, freshKeyAt = 0;
function armChoices(panel, buttons, onPick) {
  if (guard && guard.panel !== panel) guard.panel.classList.remove("locked");
  const g = guard = { armAt: performance.now() + LOCK_MS, buttons, onPick, panel, down: null };
  panel.classList.add("locked");
  setTimeout(() => { if (guard === g) panel.classList.remove("locked"); }, LOCK_MS);
  buttons.forEach((b, i) => {
    b.onpointerdown = e => { g.down = guard === g && performance.now() >= g.armAt ? { b, id: e.pointerId } : null; };
    b.onpointerup = e => {
      const d = g.down; g.down = null;
      if (guard !== g || !d || d.b !== b || d.id !== e.pointerId || performance.now() < g.armAt || b.disabled) return;
      const at = document.elementFromPoint(e.clientX, e.clientY);
      if (at && !b.contains(at)) return;
      onPick(b, i);
    };
    b.onpointercancel = () => { g.down = null; };
    b.onclick = e => { if (e.detail === 0 && guard === g && freshKeyAt >= g.armAt && performance.now() - freshKeyAt < 1500 && !b.disabled) onPick(b, i); };
  });
}
function disarm() { if (guard) guard.panel.classList.remove("locked"); guard = null; }
addEventListener("keydown", e => {
  if (e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "Escape" || e.key === "p") { if (mode === "play") pause(); else if (mode === "paused") unpause(); else if (mode === "build" || mode === "info") closeDock(); else if (mode === "buildquiz") cancelBuildQuiz(); }
  if (!guard || performance.now() < guard.armAt) return;
  freshKeyAt = performance.now();
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= guard.buttons.length && !guard.buttons[n - 1].disabled) { e.preventDefault(); guard.onPick(guard.buttons[n - 1], n - 1); }
});
let mapPress = null;
addEventListener("pointerdown", e => { if (!e.isPrimary) mapPress = null; }, true);
canvas.addEventListener("pointercancel", () => { mapPress = null; });
canvas.addEventListener("pointerdown", e => {
  audio();
  if (e.pointerType !== "touch") { useMap(e); return; }
  if (e.isPrimary) mapPress = { id:e.pointerId, x:e.clientX, y:e.clientY, mode, world };
});
canvas.addEventListener("pointerup", e => {
  const p = mapPress;
  mapPress = null;
  if (!p || p.id !== e.pointerId || p.mode !== mode || p.world !== world) return;
  if (Math.hypot(p.x-e.clientX,p.y-e.clientY)*(window.visualViewport?.scale || 1) <= 12) useMap(e);
});
// Cancel the compatibility mouse click on a newly opened question only.
canvas.addEventListener("touchend", e => {
  if (e.cancelable && (mode === "buildquiz" || mode === "quiz")) e.preventDefault();
}, { passive:false });
// A successful tower tap also opens the quiz on pointerup. Its synthetic
// mousedown would land on the map and take focus from the numeric choices.
$("build").addEventListener("touchend", e => {
  if (e.cancelable && !e.touches.length && mode === "buildquiz" && e.target.closest?.(".tbtn.ok")) e.preventDefault();
}, { passive:false });
function useMap(e) {
  if (spell && spell.on && mode === "reward") { skipSpell(); return; }
  if (mode !== "play" || !world) return;
  const p = toMap(e.clientX, e.clientY);
  tapAt(p.x, p.y);
  if (e.cancelable && (mode === "buildquiz" || mode === "quiz")) e.preventDefault();
}
function stopMove() { if (moving >= 0) { moving = -1; focusPad = -1; } }
function startMove(pad) { closeDock(); hideFact(); moving = focusPad = pad; sfx.tap(); say(ZTDRoads.words.pick, true, ""); }
function roadSignTap(road) {
  if (!world || mode !== "play") return;
  stopMove();
  if (E.toggleFence(world, road)) { if (world.closed === road) sfx.build(); else sfx.tap(); }
  else if (world.broken === road) say(ZTDRoads.words.broken, true, "");
}
// Four short lines, one before a wave, the first time anyone meets the signs (also a child who knows the old game).
function planTips(dt) {
  planT = world.phase === "prep" ? planT + dt : 0;
  hudEls.go.classList.toggle("ready", world.hold && planT > 6 && world.towers.length > 0);
  if (!world.hold || world.phase !== "prep" || planT < 1.6 || !$("fact").hidden || told >= world.wave || world.wave < 2) return;
  told = world.wave;
  const n = +(lsGet("zizzan:td:plan") || 0), line = [ZTDRoads.words.look, ZTDRoads.words.move, ZTDRoads.words.fence, ZTDRoads.words.small][n];
  if (line) { lsSet("zizzan:td:plan", String(n + 1)); say(line, true, ""); }
}
function tapAt(x, y) {
  if (moving >= 0) {
    const from = moving, near = Math.max(PAD_R + 10, 40 / mapS);
    let to = -1, d0 = near * near;
    for (const p of world.pads) { const d = (p.x - x) ** 2 + (p.y - 8 - y) ** 2; if (d < d0) { d0 = d; to = p.i; } }
    stopMove();
    if (to >= 0 && E.moveTower(world, from, to)) {
      for (const i of [from, to]) if (world.pads[i].tower) { world.pads[i].tower.grow = 0.6; padFx(i); }
      sfx.build(); say(ZTDRoads.words.moved, false, "");
    }
    return "move";
  }
  if (world.owl) {
    const o = E.owlPos(world.owl), R = Math.max(L.OWL_HIT_R * VS * 0.9, 44 / mapS);
    if ((x - o.x) ** 2 + (y - o.y) ** 2 <= R * R) { E.tapOwl(world); sfx.tap(); openQuiz(); return "owl"; }
  }
  const PR = Math.max(PAD_R + 10, 40 / mapS);
  let best = -1, bd = PR * PR;
  for (const p of world.pads) { const d = (p.x - x) ** 2 + (p.y - 8 - y) ** 2; if (d < bd) { bd = d; best = p.i; } }
  if (best >= 0) { sfx.tap(); if (world.pads[best].tower) openInfo(best); else openBuild(best); return "pad"; }
  const hit = E.sparkle(world, x, y);
  if (hit) sfx.sparkle();
  return hit ? "sparkle" : "none";
}
addEventListener("blur", () => { if (mode === "play") pause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && mode === "play") pause(); });
function openBuild(padIdx, chooseAnother = false) {
  mode = "build"; focusPad = padIdx;
  const rec = E.recommendKind(world, padIdx);
  const quiz = !!GameQuiz && E.buildNeedsQuiz(world);
  const first = !chooseAnother && !!guide && !world.towers.length && !!rec;
  if (first && quiz && E.canBuild(world, padIdx, rec)) { sfx.tap(); openBuildQuiz(padIdx, rec); return; }
  $("build").classList.toggle("first", first);
  $("buildKicker").textContent = first ? (quiz ? __k("Tap the shiny tower · Answer right to build it") : __k("Tap the shiny tower!")) : world.freeTower ? __k("Magic badge: your first tower is free!") : __k("You have ") + plural(world.gems, "gem") + (quiz ? __k(" · Pick one to get a question") : "");
  const row = $("buildRow"); row.innerHTML = "";
  const kinds = L.TOWER_IDS;
  if (!first) {
    const arrivals = [...new Set(L.waveList(world.wave, world.tune, () => 0.5).map(e => e.kind))];
    $("buildKicker").textContent = __k("Wave ") + world.wave + ": " + arrivals.slice(0, 3).map(k => L.MONSTERS[k].name).join(" / ");
  }
  if (realm) {
    const near = kinds.some(kind => E.linkPartners(world,padIdx,kind).length);
    $("build").querySelector(".cards-title").textContent = near ? __k("Link two towers for 20% more speed!") : __k("Choose a tower");
  }
  const buttons = kinds.map(kind => {
    const T = L.TOWERS[kind], b = document.createElement("button"), cost = E.buildCost(world, kind);
    b.type = "button"; b.className = "tbtn" + (kind === rec ? " rec" : "");
    b.disabled = !E.canBuild(world, padIdx, kind);
    const name = document.createElement("b"); name.textContent = T.name;
    const price = document.createElement("span"); price.innerHTML = cost ? '<i class="ic ic-gem"></i>' + cost : __k("Free!");
    const el = L.ELEM[kind], tag = document.createElement("em"); tag.className = "eltag"; tag.style.setProperty("--el", L.ELEM_COLOR[el]); tag.textContent = L.ELEM_ICON[el] + " " + L.ELEM_NAME[el] + (T.air ? " \u00b7 \ud83e\udd87" : "");
    if (E.elemFitW(world, kind) >= 1.25) b.classList.add("strong");
    const role = document.createElement("small"); role.className = "tower-role";
    role.textContent = { fire: __k("Fast hits"), ice: __k("Slow enemies"), bolt: __k("Chain + sky"), wind: __k("Push back"), light: __k("Long range + sky") }[kind];
    b.setAttribute("aria-label", T.name + ". " + role.textContent + ". " + cost + __k(" gems."));
    b.append(iconFor({ kind, lv: 1 }, 96, 114), name, role, tag, price);
    if (realm) {
      b.dataset.kind = kind;
      tag.textContent = L.ELEM_ICON[el];
      tag.title = L.ELEM_NAME[el];
      const mates = E.linkPartners(world,padIdx,kind);
      if (mates.length) {
        const speed = document.createElement("strong");
        speed.textContent = __k("Link +20%");
        b.appendChild(speed);
        b.setAttribute("aria-label", b.getAttribute("aria-label") + __k(" Link with ") + L.TOWERS[mates[0].kind].name + __k(" for 20% more speed."));
      }
    }
    row.appendChild(b); return b;
  });
  if (!buttons.some(b => !b.disabled)) $("buildKicker").textContent = __k("Not enough gems · Send thieves home or answer Roni’s ? to get more");
  placeDock($("build"), padIdx);
  $("build").hidden = false; $("info").hidden = true;
  armChoices($("build"), buttons, (b, i) => {
    if (mode !== "build" || focusPad !== padIdx) return;
    const kind = kinds[i];
    if (!E.canBuild(world, padIdx, kind)) return;
    if (GameQuiz && E.buildNeedsQuiz(world)) { disarm(); b.classList.add("ok"); sfx.tap(); openBuildQuiz(padIdx, kind); return; }
    const t = E.build(world, padIdx, kind);
    if (!t) return;
    disarm(); b.classList.add("ok"); sfx.build(); factForBuild(kind);
    say(__k("You built a ") + L.TOWERS[kind].name + "!", false, (L.TOWERS[kind].ko || { fire: "", ice: "", bolt: "", wind: "", light: "" }[kind] || "") + "");
    hudKey = ""; hud();
    setTimeout(closeDock, 180);
  });
}
function openInfo(padIdx) {
  mode = "info"; focusPad = padIdx;
  const t = E.towerOf(world, padIdx), s = L.towerStats(t.kind, t.lv, t.branch);
  const ic = $("infoIcon"), x = ic.getContext("2d"); x.clearRect(0, 0, 96, 96); x.drawImage(iconFor({ kind: t.kind, lv: t.lv, branch: t.branch }, 96, 112), 8, -4, 80, 93);
  $("infoName").textContent = s.name + __k(" Lv ") + t.lv;
  $("infoGems").textContent = "●".repeat(t.lv) + "○".repeat(L.MAX_LV - t.lv);
  $("infoSay").textContent = t.branch ? L.TOWERS[t.kind].branches[t.branch].say : L.TOWERS[t.kind].say + (L.TOWERS[t.kind].air ? __k(" · Hits pigeons too") : "");
  const cost = E.upgradeCost(world, padIdx), up = $("upBtn");
  if (cost != null) {
    up.hidden = false; up.disabled = world.gems < cost;
    up.innerHTML = __k("Lv ") + (t.lv + 1) + __k(" for ") + '<i class="ic ic-gem"></i>' + cost;
    $("infoNote").textContent = world.gems < cost ? __k("You need ") + plural(cost - world.gems, __k("more gem"), __k("more gems")) : t.lv === 2 ? __k("Next, you choose what it turns into!") : __k("Right answers bring lots of gems");
  } else {
    up.hidden = true;
    $("infoNote").textContent = __k("Lv 5 · the strongest!");
  }
  if (t.partners?.length) $("infoSay").textContent += __k(" · Linked! +20% speed");
  placeDock($("info"), padIdx);
  $("info").hidden = false; $("build").hidden = true;
  const mv = $("moveBtn"), can = E.canMove(world) && world.hold;
  mv.hidden = !can; mv.disabled = !can; mv.textContent = ZTDRoads.words.moveBtn;
  armChoices($("info"), [up, mv], b => {
    if (b === mv) { startMove(padIdx); return; }
    if (t.lv === 2) { openGrow(padIdx); return; }
    if (!E.upgradeWithGems(world, padIdx)) return;
    handleEvents();
    disarm(); towerUpFx(t, false);
    say(L.towerName(t.kind, t.lv, t.branch) + __k(" Lv ") + t.lv + "! " + L.upgradeGain(t.kind, t.lv, t.branch), true);
    hudKey = ""; hud();
    setTimeout(closeDock, 200);
  });
}
function placeDock(panel, padIdx) { const p = world.pads[padIdx]; panel.classList.toggle("top", toScreen(p.x, p.y).y > vh * 0.5); }
function closeDock() {
  disarm(); $("build").hidden = true; $("info").hidden = true; focusPad = -1;
  if (mode === "build" || mode === "info") { mode = "play"; last = performance.now(); }
}
let pressed = null;
addEventListener("pointerdown", e => { pressed = e.target; }, true);
const closeTap = e => { if (e.detail === 0 || e.currentTarget.contains(pressed)) closeDock(); };
$("buildClose").addEventListener("click", closeTap);
$("infoClose").addEventListener("click", closeTap);
let buildAsk = null;
const backBtn = $("quizBack");
backBtn.addEventListener("touchend", e => e.preventDefault(), { passive: false });
let backArmAt = 0, backDown = null;
function showBack(on) {
  backBtn.hidden = !on;
  if (on) { backArmAt = performance.now() + LOCK_MS; backBtn.classList.add("locked"); setTimeout(() => backBtn.classList.remove("locked"), LOCK_MS); }
}
backBtn.addEventListener("pointerdown", e => { e.stopPropagation(); backDown = performance.now() >= backArmAt ? e.pointerId : null; });
backBtn.addEventListener("pointerup", e => { const d = backDown; backDown = null; if (d === null || d !== e.pointerId || performance.now() < backArmAt) return; cancelBuildQuiz(); });
backBtn.addEventListener("pointercancel", () => { backDown = null; });
backBtn.addEventListener("click", e => { if (e.detail === 0 && performance.now() >= backArmAt) cancelBuildQuiz(); });
function openBuildQuiz(padIdx, kind) {
  const T = L.TOWERS[kind], cost = E.buildCost(world, kind);
  $("build").hidden = true; mode = "buildquiz"; focusPad = padIdx;
  world.pending = "build";
  const ba = buildAsk = { pad: padIdx, kind, wrong: false, done: false, t: null };
  showBack(true);
  GameQuiz.ask({
    kid: L.PILOTS[pilot].kid, voice: soundOn, title: __k("First try = Lv 2 tower!"), retryTitle: PG?.has(0) ? PG.line(window.__TD_KO ? "한 번 더 기회! 맞히면 2단계 탑!" : "Second chance! Lv 2 tower!") : window.__TD_KO ? "다시 맞히면 1단계 탑!" : "Try again for a Lv 1 tower!", pace: window.TDAge && window.TDAge.get() >= 7 ? undefined : "quick",
    hint: T.name + " · " + plural(cost, "gem"),     theme: QUIZ_THEME, closeDelay: 520,
    onWrong: () => { sfx.no(); if (buildAsk === ba) { ba.wrong = true; showBack(false); } },
    onCorrect: r => {
      if (buildAsk !== ba || !world) return "";
      showBack(false);
      E.recordQuiz(world, r.firstTry);
      if (!r.firstTry && PG?.use(0)) { ba.kept = true; r = { ...r, firstTry: true }; }   // the answer above is recorded as it was
      const t = E.buildByQuiz(world, padIdx, kind, r.firstTry);
      ba.done = true; ba.t = t; ba.firstTry = r.firstTry;
      handleEvents();
      if (r.firstTry) sfx.up(); else sfx.build();
      hudKey = ""; hud();
      return t ? (r.firstTry ? __k("Lv 2 ") + T.name + "!" : T.name + __k(" built!")) : "";
    },
    onDone: () => { if (buildAsk !== ba) return; buildAsk = null; if (mode !== "buildquiz" || !world) return; towerBorn(ba); },
  });
}
function towerBorn(ba) {
  const t = ba.t, T = L.TOWERS[ba.kind];
  if (t) factForBuild(ba.kind);
  if (t) { birthFx(t, !!ba.firstTry); say(ba.kept ? PG.line(window.__TD_KO ? "한 번 더 기회! 2단계 " : "Second chance! Lv 2 ") + T.name + "!" : ba.firstTry ? __k("First try! Lv 2 ") + T.name + "!" : __k("You built a ") + T.name + "!", !!ba.firstTry); }
  startResume();
}
function birthFx(t, big) {
  t.grow = 1; t.bigGrow = big; t.flash = big ? 1.6 : 1;
  world.fx.grow.push({ x: t.x, y: t.y, t: 0, lv: t.lv, big }); if (world.fx.grow.length > 8) world.fx.grow.shift();
  if (big) {
    addFx("mega", t.x, t.y, 300 * VS, { dur: 0.8, oy: -40 * VS });
    lightAt(t.x, t.y, 200, -60 * VS);
    flashFx(0.22, "255,236,150"); shake(0.35); wandT = 1.2; hideFact();
    towerUpFx(t, false, true);
  } else { padFx(t.pad); flashFx(0.1, "255,255,255"); towerUpFx(t, false, true, true); }
}
function cancelBuildQuiz() {
  const ba = buildAsk;
  if (!ba || ba.done || ba.wrong || mode !== "buildquiz") return false;
  buildAsk = null; showBack(false);
  if (GameQuiz) GameQuiz.close();
  E.resumeAfter(world); mode = "play"; last = performance.now();
  sfx.tap(); openBuild(ba.pad, true);
  return true;
}
function dropBuildQuiz() { buildAsk = null; showBack(false); }
let cardsShown = null;
const QUIZ_THEME = { top: 60, bg: "rgba(34,20,78,.97)", accent: "#ffe27a" };
function openQuiz() {
  mode = "quiz"; closePanels();
  if (!GameQuiz) { rewardBlast(false); afterReward(false, true); return; }
  GameQuiz.ask({
    kid: L.PILOTS[pilot].kid, voice: soundOn, title: __k("Answer for a big spell + lots of gems!"), retryTitle: PG?.has(0) ? PG.line(window.__TD_KO ? "한 번 더 기회! 맞히면 큰 마법!" : "Second chance! Big spell!") : window.__TD_KO ? "다시 맞히면 작은 마법!" : "Try again for a little spell!", pace: "challenge",
    hint: __k("First try: the 5 thieves nearest the pizza float away · +") + L.BLAST_GEMS + __k(" gems"), theme: QUIZ_THEME,
    onWrong: () => sfx.no(),
    onCorrect: r => { E.recordQuiz(world, r.firstTry); solvedSum = window.ZSumSpell?.of(r.problem); return rewardBlast(r.firstTry || !!PG?.use(0), true); },
    onDone: r => { if (mode !== "quiz") return; startSpell(); afterReward(r.firstTry, false); },
  });
}
function rewardBlast(firstTry, hold = false) {
  const snap = prepSpell();
  const r = E.quizBlast(world, firstTry);
  armSpell(snap, firstTry, null);
  handleEvents();
  wandT = firstTry ? 2.2 : 1.2; hideFact();
  hudKey = ""; hud();
  if (!hold) startSpell();
  const msg = (firstTry ? __k("Big spell! ") : __k("Little spell! ")) + (r.n ? __k("Sent ") + plural(r.n, "thief", "thieves") + __k(" away in bubbles") : __k("The path is clear")) + " · +" + r.gems + __k(" gems") + (r.cake ? __k(" · +1 pizza slice") : "");
  say(msg, true);
  return msg;
}
let rewardNext = null;
function afterReward(firstTry, noQuiz) {
  mode = "reward"; rewardNext = { firstTry, noQuiz };
}
function showCardRow(cards, onPick) {
  const row = $("cardRow"); row.innerHTML = ""; row.style.setProperty("--n", String(cards.length));
  const buttons = cards.map(c => {
    const t = c.text || L.cardText(c), b = document.createElement("button");
    b.type = "button"; b.className = "card r" + (c.rarity || 1) + (c.recommend ? " rec" : "");
    if (t.tag) { const em = document.createElement("em"); em.textContent = t.tag; b.appendChild(em); }
    const name = document.createElement("b"); name.textContent = t.name;
    const tip = document.createElement("span"); tip.textContent = t.say;
    b.append(iconFor(c.icon || c), name, tip); row.appendChild(b); return b;
  });
  $("cards").hidden = false; placeCards(cards);
  armChoices($("cards"), buttons, (b, i) => { disarm(); buttons.forEach(x => { x.disabled = true; }); b.classList.add("ok"); pickedCardBtn = b; onPick(cards[i], b); });
}
function placeCards(cards) {
  const el = $("cards"); el.classList.remove("low");
  if (!world || !world.towers.length) return;
  const kind = cards[0] && cards[0].kind, ts = world.towers.filter(t => !kind || t.kind === kind).map(t => toScreen(t.x, t.y));
  if (!ts.length) return;
  const r = el.getBoundingClientRect(), h = r.height, under = (top, bot) => ts.filter(q => q.y + 8 > top && q.y - 70 * mapS < bot && q.x > r.left - 20 && q.x < r.right + 20).length;
  const nTop = under(r.top, r.bottom), nLow = under(vh - 10 - h, vh - 10);
  if (nTop > 0 && nLow < nTop) el.classList.add("low");
}
function openGrow(padIdx) {
  const t = E.towerOf(world, padIdx), T = L.TOWERS[t.kind];
  closeDock(); mode = "cards";
  $("cardKicker").textContent = T.name + __k(" Lv ") + 3 + __k("! Pick how it changes");
  $("cardTitle").textContent = __k("What should it turn into?");
  cardsShown = ["a", "b"].map(br => ({ type: "branch", kind: t.kind, lv: 3, branch: br, rarity: 2, text: { name: T.branches[br].name, tag: save.branches[t.kind + ":" + br] ? "" : __k("New find!"), say: T.branches[br].say } }));
  showCardRow(cardsShown, o => applyChosen(t, o));
}
let pickedCardBtn = null, cardFlying = 0;
function applyChosen(t, o) {
  cardFlying++;
  const ok = E.upgradeWithGems(world, t.pad, o.branch);
  handleEvents();
  cardFlying--;
  hudKey = ""; hud();
  if (ok) {
    say(L.towerName(t.kind, t.lv, t.branch) + __k(" Lv ") + t.lv + "! " + L.upgradeGain(t.kind, t.lv, t.branch), true); bannerT = 3;
    t.grow = 0; t.flash = 0; world.fx.grow = world.fx.grow.filter(g => g.x !== t.x || g.y !== t.y);
    flyCard(pickedCardBtn, o, t, () => { if (world) towerUpFx(t, true, false); });
  }
  pickedCardBtn = null;
  setTimeout(() => { $("cards").hidden = true; cardsShown = null; startResume(); }, 380);
}
function startResume() { mode = "resume"; resumeT = 1; closePanels(); }
function closePanels() { disarm(); ["build", "info", "cards"].forEach(id => { $(id).hidden = true; }); focusPad = -1; }
function openRescue() {
  mode = "quiz"; closePanels(); say(__k("The thieves took all the pizza!"), true, "");
  const done = () => { const snap = prepSpell(); E.rescue(world); armSpell(snap, true, __k("Rescue Spell!")); handleEvents(); startSpell(); wandT = 2.2; hudKey = ""; hud(); say(__k("Rescue Spell! +") + plural(L.RESCUE_CAKE, __k("pizza slice")) + __k(" · All thieves float away"), true, "" + L.RESCUE_CAKE + ""); startResume(); };
  if (!GameQuiz) { done(); return; }
  GameQuiz.ask({
    kid: L.PILOTS[pilot].kid, voice: soundOn, title: __k("All the pizza is gone · Answer to get ") + plural(L.RESCUE_CAKE, "slice") + __k(" back!"), hint: __k("Answer right and every thief floats away in a bubble"), theme: QUIZ_THEME, pace: "quick",
    onWrong: () => sfx.no(),
    onCorrect: r => { E.recordQuiz(world, r.firstTry); return __k("Rescue Spell!"); },
    onDone: () => { if (mode !== "quiz") return; done(); },
  });
}
function begin(opts = {}) {
  $("loseProgress")?.remove();
  factQ = []; hideFact();
  DEMO = false;
  disarm(); dropBuildQuiz(); if (GameQuiz) { GameQuiz.close(); GameQuiz.setKid(L.PILOTS[pilot].kid); }
  if (opts.kid != null) pilot = opts.kid;
  if (opts.map) mapId = opts.map;
  if (!L.openMapsOf(save).includes(mapId)) mapId = "stone";
  L.setEra(mapId);
  const tk = S.takeShield(lsGet(S.SHIELD_KEY)); if (tk.shield) lsSet(S.SHIELD_KEY, JSON.stringify(tk.store));
  world = E.createWorld({ kid: pilot, map: mapId, badges: L.openBadges(save.solved), shield: tk.shield ? 1 : 0 });
  { const kit=window.ZGear.start("cake"); world.shield+=kit.shields; world.gems+=kit.extra*10; } pupStart(); if (realm) world.teamPlay = true;
  if (window.TDAge) world.tune = { ...world.tune, hp: world.tune.hp * L.ageSoft(TDAge.get(), L.PILOTS[pilot].kid) };
  world.hold = !!window.ZTDRoads; moving = -1; planT = 0; told = 0;
  { const __zb = window.ZIZZAN?.takeBuff?.("time-defenders"); if (__zb) { world.cakeMax += __zb > 1 ? 2 : 1; world.cake += __zb > 1 ? 2 : 1; } }
  if (tk.shield) setTimeout(() => { if (mode === "play" && world && world.shield) say(__k("Cheer shield is on! ") + (tk.shield.from ? __k("From ") + tk.shield.from + " " : "") + "🛡", true, (tk.shield.from ? tk.shield.from + "" : "") + ""); }, 3400);
  ["start", "over", "cards", "pause", "dex", "build", "info"].forEach(id => { $(id).hidden = true; });
  $("hud").hidden = false; $("ctrl").hidden = false; hudKey = ""; hud();
  runSaved = false; banner = ""; bannerT = 0; speed = 1; fxList = []; flash = 0; paintFast(); saidOwl = false; saidPad = false;
  resetJuice();
  audio(); last = performance.now(); mode = "play"; layoutCtrl(); measureHud();
  $("tip").textContent = "";
  const b = save.best[L.PILOTS[pilot].kid], veteran = !!(b && b.runs);
  guide = { pad: guidePad(), t: 0, wait: veteran ? 4 : 0, n: 0 };
  coach = { on: +(lsGet("zizzan:td:grad") || 0) < 2, idle: 0, nudges: 0 };
  if (guide.pad < 0) guide = null;
  if (!guide || veteran) say(__k("Save the ") + world.map.name + __k("! Tap an empty stone to build a tower"), true, "");
  if (world.map.intro) setTimeout(() => { if (mode === "play") showFact(world.map.intro, null); }, 900);
}
const GUIDE_AT = 0.55;
function guidePad() {
  const P = world.paths[0].pts; let tot = 0; for (let i = 1; i < P.length; i++) tot += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  let s = P[P.length - 1], acc = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (acc + d >= tot * GUIDE_AT) { const k = (tot * GUIDE_AT - acc) / d; s = [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; break; } acc += d; }
  let best = -1, bd = Infinity;
  for (const p of world.pads) { if (p.tower) continue; const d = (p.x - s[0]) ** 2 + (p.y - s[1]) ** 2; if (d < bd) { bd = d; best = p.i; } }
  return best;
}
function startDemo() {
  DEMO = true; guide = null; L.setEra(mapId);
  resetJuice(); fxList = []; waveFx = null; flash = 0; bannerT = 0; banner = ""; speed = 1; focusPad = -1; wandT = 0;
  world = E.createWorld({ kid: pilot, map: mapId });
  world.owl = null; world.gems = 0; world.events.length = 0;
  for (const [k, lv] of [["fire", 2], ["bolt", 1]]) { const i = E.bestPad(world, k); if (i >= 0) E.placeTower(world, i, k, lv); }
  world.wave = 2; world.phase = "wave"; world.queue = [{ at: 1e9, kind: "slime" }]; world.midOwl = true;
  demoSpawnT = 0.2;
}
const DEMO_KINDS = ["slime", "slime", "imp", "shell", "bat", "imp", "slime", "ghost"];
let demoSpawnT = 0, demoSpawnN = 0;
function demoStep(dt) {
  const w = world, n = Math.max(1, Math.ceil(dt / 0.034));
  quiet = true;
  try {
    for (let i = 0; i < n && world === w; i++) {
      demoSpawnT -= dt / n;
      if (demoSpawnT <= 0) {
        demoSpawnT = w.monsters.length < 3 ? 0.55 : 1.1;
        if (w.monsters.length < 6) { const e = E.spawnMonster(w, DEMO_KINDS[demoSpawnN++ % DEMO_KINDS.length]); if (e) { e.hp = e.max = e.max * 2.2; } }
      }
      w.waveT = 0;
      E.stepWorld(w, dt / n);
      for (const e of w.events) {
        if (e.type === "hit") hitEffect(e);
        else if (e.type === "shot") onShot(e);
        else if (e.type === "home" && e.via !== "storm") killFx(e.x, e.y, e.kind);
      }
      w.events.length = 0;
      w.pending = null; w.cake = w.cakeMax; w.owl = null; w.gems = 0;
    }
  } finally { quiet = false; }
  if (w.over || w.phase !== "wave") startDemo();
}
const AGE_ERAS = L.ERAS.filter(e => e.map);
const allAgesDone = s => !!s && !!s.maps && AGE_ERAS.every(e => L.eraCleared(s, e.map));
function endRun(quit) {
  if (DEMO || runSaved || !world) return null;
  runSaved = true;
  const rec = E.runRecord(world);
  if (quit) rec.result = "quit";
  const was = allAgesDone(save);
  const r = L.applyRun(save, rec);
  save = r.save; save.map = mapId; writeSave(); if (r.newMaps.length) loadOpenArt();
  r.firstAllAges = !was && rec.result === "win" && allAgesDone(save);
  streak = S.logRun(lsGet(S.STREAK_KEY), rec); lsSet(S.STREAK_KEY, JSON.stringify(streak));
  return { rec, r };
}
function showOver() {
  mode = "over"; disarm(); dropBuildQuiz(); if (GameQuiz) GameQuiz.close();
  closePanels(); $("pause").hidden = true; $("ctrl").hidden = true; layoutCtrl();
  const out = endRun(false); if (!out) return;
  const { rec, r } = out, win = rec.result === "win";
  if (win) { if (world.dex.boss) window.ZBook.finish("time-defenders",String(mapId)); sfx.win(); window.ZGrowth.win(window.ZGrowth.partner,"time-defenders",true); }
  if (window.ZIZZAN && window.ZIZZAN.earn) window.ZIZZAN.earn(rec.solved || 0);
  $("overTitle").textContent = win ? __k("You saved the pizza! All ") + L.WAVES + __k(" waves done") : (window.__TD_KO ? "도둑이 피자를 다 가져갔어요. 공격 " + rec.wave + "번을 막아 냈어요!" : __k("The thieves took all the pizza. You held back ") + plural(rec.wave, "wave") + "!");
  const quizBox = rec.solved
    ? __k('<div class="quizwin"><p class="qw-title">What your answers won</p><div class="qw-row"><span><b>') + rec.solved + __k('</b>answers</span><span><b>') + (rec.quizTowers || 0) + __k('</b>towers</span><span><b>') + rec.blasts + '</b>' + (rec.blasts === 1 ? __k("big spell") : __k("big spells")) + '</span><span><b>' + rec.cards + __k('</b>cards</span><span><b>') + rec.blastSent + __k("</b>bubbled</span></div>") + (rec.blastSent ? __k('<p class="qw-sub">Big spells sent ') + (window.__TD_KO ? rec.blastSent : plural(rec.blastSent, "thief", "thieves")) + __k(" away at once</p>") : "") + "</div>"
    : __k('<div class="quizwin dim"><p class="qw-title">Next time, tap Roni’s ?</p><p class="qw-sub">Right answers make big spells and bring lots of gems</p></div>');
  const lines = [quizBox,
    win ? '<p class="stars">' + "★".repeat(r.stars) + "☆".repeat(3 - r.stars) + "</p>" : "", shareBoxHtml(rec, r, win)];
  const news = [];
  if (window.ZIZZAN && win && r.firstAllAges) {
    $("overTitle").textContent = __k("Pizza hero! You finished all ") + AGE_ERAS.length + __k(" ages!");
    news.push(__k('<b class="newera">🎉 First full journey complete!<small>') + AGE_ERAS.map(e => e.en).join(" · ") + "</small></b>");
    try { const c0 = world.map.castle, gx = SX(c0.x, c0.y), gy = SY(c0.x, c0.y) - 40; confetti(gx, gy, QN(24), 340); spinBurst(gx, gy, QN(8), TX.star, 260, 22, 0.8, 200); } catch (_) {}
  }
  for (const m of r.newMaps) { const E2 = L.ERAS.find(e => e.map === m); if (!window.ZIZZAN) news.push(__k('<b class="newera">🎉 The ') + L.mapOf(m).name + __k(" is open!") + "" + "</b>"); }
  if (r.newMaps.length) { mapId = r.newMaps[r.newMaps.length - 1]; save.map = mapId; L.setEra(mapId); writeSave(); bgKey = ""; }
  for (const b of r.newBadges) { const B = L.BADGES.find(x => x.id === b); if (B) news.push(__k("Magic badge: ") + B.name); }
  for (const k of r.newTowers) news.push(__k("New find! ") + L.TOWERS[k].name);
  for (const k of r.newBranches) { const [kind, br] = k.split(":"); news.push(__k("New find! ") + L.TOWERS[kind].branches[br].name); }
  if (r.newMonsters.length) news.push(__k("New in your collection: ") + r.newMonsters.map(k => L.MONSTERS[k].name).join(" · "));
  $("againBtn").textContent = r.newMaps.length ? __k("Go to the ") + L.mapOf(r.newMaps[r.newMaps.length - 1]).name + " ▶" : __k("Play again");
  $("overText").innerHTML = lines.join("") + (news.length ? '<p class="news">' + news.join("<br>") + "</p>" : "") + (win ? nextGoalBox(win, r.stars, rec.cakeMax) : "");
  if (!win) {
    const young = window.TDAge.get() <= 6, ko = window.__TD_KO;
    if (young) $("overTitle").textContent = ko ? "다시 해 볼까?" : "Nice try!";
    $("againBtn").before(window.ZLoseProgress({
      key: "ages_progress_v1", stage: rec.map, held: rec.wave, waves: L.WAVES, young, ko
    }));
  }
  window.ZVictory?.({ win, solved: rec.solved || 0, hero: kidArtName(world.kid), finale: r.firstAllAges, next: r.newMaps.length ? L.mapOf(r.newMaps[r.newMaps.length - 1]).name : "" });
  PG?.card($("overText")); factQ = []; hideFact();   // a late history card covered the end buttons
  if (coach && coach.on && world.towers.length >= 4) lsSet("zizzan:td:grad", String(+(lsGet("zizzan:td:grad") || 0) + 1));
  $("over").hidden = false; nextWaveChip(false);
  const sb = $("shareBtn"); if (sb) sb.addEventListener("click", () => { sfx.tap(); openShareGate(); });
  paintStart();
}
function nextGoalBox(win, stars, cakeMax) {
  const g = L.eraGoal(save), need = L.booksFor3(cakeMax || 10);
  let en, ko;
  if (g.kind === "soon" && window.ZIZZAN && allAgesDone(save)) {
    const st = AGE_ERAS.reduce((n, e) => n + ((save.maps[e.map] || {}).stars || 0), 0), got = L.BADGES.filter(b => save.solved >= b.need).length;
    const low = AGE_ERAS.find(e => ((save.maps[e.map] || {}).stars || 0) < 3), nb = L.BADGES.find(b => save.solved < b.need);
    const goal = low ? __k("Next: ★★★ in the ") + low.en : nb ? __k("Next: ") + plural(nb.need - save.solved, __k("more question")) + __k(" for a magic badge") : __k("Next: win again with every slice safe");
    return '<div class="nextgoal">' + eraRoadHtml(g, true) + __k('<p class="ng-en">All ') + AGE_ERAS.length + __k(" ages cleared · ") + plural(save.solved, __k("question")) + __k(" solved · ★") + st + "/" + AGE_ERAS.length * 3 + __k(" · Badges ") + got + "/" + L.BADGES.length + '</p><p class="ng-en">' + goal + "</p></div>";
  }
  if (g.kind === "soon") { en = "★★★! " + (g.era ? __k("The ") + g.era.en + __k(" is being built — coming next") : __k("You cleared every age!")); ko = g.era ? g.era.ko + "" : ""; }
  else if (!win) { en = __k("Next: clear all ") + L.WAVES + __k(" waves for a ★");     ko = L.WAVES + "" + g.winsLeft + "" + (g.next ? g.next.ko : ""); }
  else { en = plural(g.winsLeft, __k("more win")) + " → " + (g.next ? g.next.en : __k("all ages cleared!"));     ko = g.era.ko + "" + g.winsLeft + "" + (g.next ? g.next.ko : ""); }
  return '<div class="nextgoal">' + eraRoadHtml(g, true) + '<p class="ng-en">' + en + '</p></div>';
}
function eraRoadHtml(g, small) {
  let h = '<div class="eras' + (small ? " small" : "") + '" aria-hidden="true">';
  L.ERAS.forEach((e, i) => {
    const st = e.map ? (save.maps[e.map] || {}).stars || 0 : 0;
    const cls = i < g.at ? "done" : i === g.at ? (e.map ? "cur" : "next") : "lock";
    const pic = '<img src="art/era_' + e.id + '.webp?v=1" alt="" draggable="false">';
    const open = e.map && L.openMapsOf(save).includes(e.map), sel = open && e.map === mapId;
    h += '<span class="era ' + cls + (open ? __k(" open") : "") + (sel ? " sel" : "") + '"' + (open && !small ? ' data-map="' + e.map + '" role="button" tabindex="0" aria-label="Play ' + e.en + '"' : "") + "><b>" + pic + "</b>" + (e.map ? '<i class="es">' + "★".repeat(st) + '<u>' + "☆".repeat(3 - st) + "</u></i>" : i === g.at || (i === g.at + 1 && e && g.kind === "stars") ? '<i class="lk">🔒</i>' : "") + "</span>";
  });
  return h + "</div>";
}
function paintEras() {
  const g = L.eraGoal(save), box = $("eras"), line = $("eraGoal"); if (!box || !line) return;
  const restoreEra = box.contains(document.activeElement);
  box.outerHTML = eraRoadHtml(g).replace('<div class="eras" aria-hidden="true"', '<div class="eras" id="eras"');
  const road = $("eras");
  for (const el of road.querySelectorAll("[data-map]")) {
    el.setAttribute("aria-pressed", String(el.dataset.map === mapId));
    el.setAttribute("aria-label", L.mapOf(el.dataset.map).name);
    el.addEventListener("keydown", e => {
      if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      if (!e.repeat) el.click();
    });
  }
  if (restoreEra) road.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  road.querySelectorAll("[data-map]").forEach(el => el.addEventListener("click", () => {
    const id = el.dataset.map; if (id === mapId) return;
    mapId = id; save.map = id; L.setEra(mapId); writeSave(); paintMaps(); paintChips(); paintEras(); paintFaces(); sfx.tap(); bgKey = "";
    if (mode === "start") startDemo();
  }));
  const need = L.booksFor3(L.tuning(pilot).cake);
  if (g.kind === "soon") line.innerHTML = "★★★! " + (g.era ? __k("The ") + g.era.en + __k(" is coming next") : __k("Every age cleared!")) + '<small>' + (g.era ? g.era.ko + "" : "") + "</small>";
  else line.innerHTML = (g.stars ? "★".repeat(g.stars) + " · " : "") + __k("★★★ or ") + (window.__TD_KO ? g.winsLeft + "승" : plural(g.winsLeft, "win")) + " → " + (g.next ? g.next.en : __k("all ages cleared!"));
  $("eraGoalWrap") && $("eraGoalWrap").setAttribute("aria-label", __k("Ages: ") + L.ERAS.map(e => e.en).join(", "));
}
function pause() {
  if (mode !== "play") return;
  mode = "paused"; $("pause").hidden = false;
}
function unpause() { if (mode !== "paused") return; $("pause").hidden = true; mode = "play"; last = performance.now(); }
function toMenu() { nextWaveChip(false);
  if (world && mode !== "over" && mode !== "start") endRun(true);
  disarm(); dropBuildQuiz(); if (GameQuiz) GameQuiz.close();
  mode = "start"; world = null; resetJuice();
  ["over", "cards", "pause", "dex", "build", "info"].forEach(id => { $(id).hidden = true; });
  $("hud").hidden = true; $("ctrl").hidden = true; layoutCtrl(); paintStart(); $("start").hidden = false; bgKey = "";
  startDemo();
}
const lsGet = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
let streak = S.normalizeStreak(lsGet(S.STREAK_KEY));
let lastCard = null;
const fam = document.createElement("section");
fam.className = "panel fam"; fam.hidden = true; fam.setAttribute("role", "dialog"); fam.setAttribute("aria-modal", "true");
document.body.appendChild(fam);
const escHtml = v => String(v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function famShow(kind, html) { fam.dataset.kind = kind; fam.innerHTML = html; fam.hidden = false; }
function famHide() { fam.hidden = true; fam.innerHTML = ""; }
fam.addEventListener("click", e => { const b = e.target.closest("[data-close]"); if (b) { sfx.tap(); famHide(); } });
const ko = s => (S.HAS_KO && s ? "<small>" + s + "</small>" : "");
function shareBoxHtml(rec, r, win) {
  const n = S.liveStreak(streak) || 1, sl = S.streakLine(n);
  lastCard = { sent: rec.sent || 0, solved: rec.solved || 0, solvedToday: streak.solved, stars: r.stars || 0, win, wave: rec.wave || 0, waves: L.WAVES, streak: n, kid: world ? world.kid : pilot, map: mapId };
  return '<div class="sharebox"><p class="sb-line">' + (n >= 2 ? "🔥 " : "⭐ ") + escHtml(sl.en) + ko(sl.ko) + "</p>" +
    (rec.shieldUsed ? __k('<p class="sb-shield">🛡 The cheer shield blocked a thief') + ko("") + "</p>" : "") +
    __k('<button class="ghost wide sharebtn" id="shareBtn" type="button">📤 Share today\'s card') + ko("") + "</button></div>";
}
function openShareGate(tries = 0) {
  const a = 3 + Math.floor(Math.random() * 7), b = 12 + Math.floor(Math.random() * 8);
  famShow("gate", __k('<h2>For grown-ups</h2>') + ko("") + '<p class="fg-q">' + a + " × " + b + ' = ?</p><input id="fgIn" class="fam-in" inputmode="numeric" autocomplete="off" aria-label="Answer"' + (tries ? __k(' placeholder="Try again"') : "") + '><button class="go" id="fgOk" type="button">OK</button><button class="ghost wide" data-close type="button">Back</button>');
  const inp = $("fgIn"), ok = () => { if (+inp.value === a * b && inp.value !== "") openShare(); else { sfx.no(); openShareGate(tries + 1); } };
  $("fgOk").addEventListener("click", ok); inp.addEventListener("keydown", e => { if (e.key === "Enter") ok(); }); setTimeout(() => inp.focus(), 50);
}
const shareCv = document.createElement("canvas");
function cardArt(c) { const m = c.map, a = L.PILOTS[c.kid] ? L.PILOTS[c.kid].art : "wiz1"; return { hero: ART[a + "_" + m] || ART[a] || null, item: ART.cake || null, bg: ART["bg_" + m] || null }; }
const shareBase = S.publicBase(location);
function drawShareCard(name) { const d = Object.assign({}, lastCard, { name, link: !!shareBase }); S.drawCard(shareCv, d, cardArt(lastCard), FONT); return d; }
function openShare() {
  if (!lastCard) return famHide();
  const name = lsGet(S.NAME_KEY) || "";
  famShow("share", __k('<h2>Share today\'s card</h2>') + ko("") +
    '<input id="fsName" class="fam-in" maxlength="12" autocomplete="off" placeholder="Child\'s name (optional)" aria-label="Child\'s name" value="' + escHtml(name) + '">' +
    '<img id="fsImg" class="fam-card" alt="Result card">' +
    '<button class="go" id="fsSend" type="button">📤 Send</button>' +
    (shareBase ? __k('<button class="ghost wide" id="fsCopy" type="button">🔗 Copy the cheer link</button>') +
    __k('<p class="fam-note" id="fsNote">The link lets family send a cheer: your next game gets a shield 🛡') + ko("") + "</p>" : '<p class="fam-note" id="fsNote"></p>') +
    __k('<button class="ghost wide" data-close type="button">Close</button>'));
  const img = $("fsImg"), inp = $("fsName"), note = $("fsNote");
  let data = null, tm = 0, blob = null;
  const paint = () => { data = drawShareCard(inp.value.trim()); img.src = shareCv.toDataURL("image/jpeg", 0.85); blob = null; shareCv.toBlob(b => { blob = b; }, "image/png"); };
  paint();
  inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => { lsSet(S.NAME_KEY, inp.value.trim()); paint(); }, 250); });
  const link = () => (shareBase ? S.cheerLink(shareBase, inp.value.trim()) : "");
  $("fsSend").addEventListener("click", async () => {
    clearTimeout(tm); lsSet(S.NAME_KEY, inp.value.trim());
    const url = link(); if (url) S.copyText(url);
    try {
      const how = await S.shareFiles({ blob, text: S.shareText(data), url, title: S.TITLE });
      if (how === "none") note.innerHTML = url ? __k("Press and hold the card to save it, then paste the link (copied).") + ko("") : __k("Press and hold the card to save it.") + ko("");
      else note.innerHTML = url ? __k("Sent! The link is copied too.") + ko("") : __k("Sent!") + ko("");
    } catch (_) { note.innerHTML = __k("Not sent. Try again any time.") + ko(""); }
  });
  if ($("fsCopy")) $("fsCopy").addEventListener("click", async () => { const ok = await S.copyText(S.shareText(drawShareCard(inp.value.trim())) + " " + link()); note.innerHTML = ok ? __k("Link copied!") + ko("") : escHtml(link()); });
}
function handleHash(h) {
  const q = S.parseHash(h);
  if (!q) return null;
  try { history.replaceState(null, "", location.pathname + location.search); } catch (_) {}
  if (q.type === "cheer") openCheer(q.n);
  else {
    const r = S.receiveShield(lsGet(S.SHIELD_KEY), q); lsSet(S.SHIELD_KEY, JSON.stringify(r.store));
    const from = q.from ? escHtml(q.from) : __k("Your family");
    const msg = r.status === "new" ? "<h2>🛡 " + from + " sent a cheer!</h2>" + ko((q.from ? escHtml(q.from) + "" : "") + "") + __k("<p>Your next game starts with a cheer shield. It blocks one thief at the castle.</p>") + ko("")
      : r.status === "waiting" ? __k("<h2>🛡 A shield is already waiting</h2><p>Play a game to use it, then open this cheer again.</p>") + ko("")
      : __k("<h2>This cheer was used</h2><p>Each cheer link gives one shield.</p>") + ko("");
    famShow("shield", msg + '<button class="go" data-close type="button">OK</button>');
  }
  return q;
}
function openCheer(n) {
  const who = n ? escHtml(n) : "";
  famShow("cheer", "<h2>" + (who ? __k("Send ") + who + __k(" a cheer!") : __k("Send a cheer!")) + "</h2>" + ko((who ? who + "" : "") + "") +
    __k("<p>Your cheer gives the next game a shield 🛡 that blocks one thief.</p>") + ko("") +
    '<input id="fcFrom" class="fam-in" maxlength="12" autocomplete="off" placeholder="Your name (e.g. Grandma)" aria-label="Your name">' +
    __k('<button class="go" id="fcSend" type="button">🛡 Send a cheer</button><p class="fam-note" id="fcNote"></p>') +
    __k('<button class="ghost wide" data-close type="button">▶ Play the game too</button>'));
  $("fcSend").addEventListener("click", async () => {
    const from = $("fcFrom").value.trim(), url = S.shieldLink(shareBase || location.origin + location.pathname, S.makeCode(), from, n), note = $("fcNote");
    const text = (from ? from + " sent " : __k("A cheer for ")) + (n || "you") + __k("! Open this on the game device for a shield 🛡") + (S.HAS_KO ? " / " + (from ? from + "" : "") + "" : "");
    S.copyText(text + " " + url);
    try { const how = await S.shareFiles({ blob: null, text, url, title: S.TITLE }); note.innerHTML = how === "none" ? __k("Cheer link copied. Paste it to the family chat.") + ko("") : __k("Cheer sent! 💌") + ko(""); }
    catch (_) { note.innerHTML = __k("Cheer link copied.") + ko(""); }
  });
}
const FX = {}, FX_NAMES = ["fire", "ice", "bolt", "wind", "light", "mega", "burst", "nova"], FXI = {};
const KIND_TINT = { fire: [150, 146, 140], ice: [130, 82, 40], bolt: [255, 80, 20], wind: [255, 238, 200], light: [190, 140, 80] };
function prepareFx(task, delay) {
  // Keep one-off pixel conversions out of the start and guide taps when possible.
  if (window.requestIdleCallback) window.requestIdleCallback(task, { timeout: 1000 + delay });
  else setTimeout(task, delay);
}
function keyBlack(im, maxW = 0, tint = null) {
  try {
    const sc = maxW && im.width > maxW ? maxW / im.width : 1;
    const c = document.createElement("canvas"); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
    const x = c.getContext("2d", {willReadFrequently: true}); x.drawImage(im, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const a = Math.max(p[i], p[i + 1], p[i + 2]);
      if (a < 6) { p[i + 3] = 0; continue; }
      const k = 255 / a; p[i] = Math.min(255, p[i] * k); p[i + 1] = Math.min(255, p[i + 1] * k); p[i + 2] = Math.min(255, p[i + 2] * k); p[i + 3] = a;
      if (tint) { const l = (p[i] + p[i + 1] + p[i + 2]) / 765; p[i] = Math.min(255, tint[0] * (0.75 + l * 0.3)); p[i + 1] = Math.min(255, tint[1] * (0.75 + l * 0.3)); p[i + 2] = Math.min(255, tint[2] * (0.75 + l * 0.3)); }
    }
    x.putImageData(d, 0, 0);
    return c;
  } catch (_) { return null; }
}
function settle(c, done) {
  if (window.createImageBitmap) createImageBitmap(c).then(done, () => done(copyCanvas(c)));
  else done(copyCanvas(c));
}
function copyCanvas(c) { const d = document.createElement("canvas"); d.width = c.width; d.height = c.height; d.getContext("2d").drawImage(c, 0, 0); return d; }
FX_NAMES.forEach((n, i) => {
  const im = new Image();
  im.onload = () => prepareFx(() => { const c = keyBlack(im, n === "mega" ? 1024 : 768, KIND_TINT[n] || null); if (c) settle(c, b => { FX[n] = { c: b, cell: b.width / 4 }; }); }, 40 + i * 30);
  im.src = "art/fx_" + n + ".webp?v=1";
});
["circle", "comet", "flare"].forEach((n, i) => {
  const im = new Image();
  im.onload = () => prepareFx(() => { const c = keyBlack(im); if (c) settle(c, b => { FXI[n] = b; if (n === "flare") TX.flare = parts.reg(b); }); }, 320 + i * 40);
  im.src = "art/fx_" + n + ".webp?v=1";
});
let fxList = [];
function addFx(name, x, y, size, { dur = 0.4, rot = 0, screen = false, alpha = 1, oy = 0, f0 = 0 } = {}) {
  if (!FX[name]) return null;
  const cap = Math.max(10, Math.round(FX_MAX * (0.25 + quality * 0.75)));
  if (fxList.length >= cap) { const i = fxList.findIndex(f => !f.screen); fxList.splice(i >= 0 ? i : 0, 1); }
  const f = { name, x, y, size, t: 0, dur, rot, screen, alpha, oy, f0 };
  fxList.push(f); return f;
}
function drawFxItem(f) {
  const S = FX[f.name]; if (!S) return;
  const fr = Math.min(7, f.f0 + Math.floor(f.t / f.dur * (8 - f.f0))), cell = S.cell, sx = (fr % 4) * cell, sy = Math.floor(fr / 4) * cell, h = f.size / 2;
  const px = f.screen ? f.x : SX(f.x, f.y), py = f.screen ? f.y : SY(f.x, f.y) + f.oy;
  if (f.rot) { ctx.save(); ctx.translate(px, py); ctx.rotate(f.rot); }
  const dx = f.rot ? -h : px - h, dy = f.rot ? -h : py - h;
  ctx.globalAlpha = f.alpha; ctx.drawImage(S.c, sx, sy, cell, cell, dx, dy, f.size, f.size);
  if (quality >= 0.6 || f.screen) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = f.alpha * 0.42; ctx.drawImage(S.c, sx, sy, cell, cell, dx, dy, f.size, f.size); }
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  if (f.rot) ctx.restore();
}
function hitEffect(e) {
  if (spellBusy() || clock < bossFinU) return;
  const lvK = 1.2 + (Math.max(1, e.lv) - 1) * 0.3, evo = e.lv >= 3 && e.br;
  let size = 46 * VS * lvK * (evo ? 1.18 : 1);
  if (e.kind === "ice") size = Math.max(size, e.R * 1.7);
  if (e.kind === "fire" && e.R) size = Math.max(size, e.R * 2.4);
  addFx(e.kind, e.x, e.y, size * (e.kind === "bolt" ? 0.65 : 1.2) * (e.kind === "ice" || e.R ? AS : 1), { oy: -12, dur: e.kind === "ice" ? 0.55 : 0.45, rot: evo ? (e.br === "a" ? 0.5 : -0.5) + Math.random() * 0.4 : 0, alpha: e.kind === "ice" ? 0.85 : 1 });
  onHit(e);
}
const topOf = lv => L.TOWER_W[lv - 1] * 1.15 * VS;
const sdir = (dx, dy) => (ROT ? Math.atan2(dx, -dy) : Math.atan2(dy, dx));
const spellBusy = () => !!(spell && spell.on && spell.big && spell.t < spell.T);
function monAt(x, y) { for (const m of world.monsters) if (Math.abs(m.x - x) < 0.6 && Math.abs(m.y - y) < 0.6) return m; return null; }
function onShot(e) {
  if (sfx[e.kind]) sfx[e.kind](e.lv, e.br);
  const t = world.pads[e.pad] && world.pads[e.pad].tower; if (t) t._kick = clock;
  if (spellBusy()) return;
  const lv = e.lv || 1, bx = SX(e.x, e.y), by = SY(e.x, e.y), sx = bx, sy = by - topOf(lv);
  if (e.kind === "fire") {
    const a = t ? sdir(Math.cos(t.aim), Math.sin(t.aim)) : -Math.PI / 2;
    glowAt(sx, sy, e.br === "a" ? TX.gPink : TX.gFire, 20 + lv * 6, 56 + lv * 16, 0.16);
    glowAt(sx, sy, TX.gWhite, 8, 24 + lv * 5, 0.09);
    sparks(sx, sy, QN(2 + lv), lv >= 3 ? TX.cGold : TX.cFire, 240 + lv * 30, 2.5 + lv * 0.5, 0.05, 0, a, 0.9, 1);
  } else if (e.kind === "ice") {
    glowAt(sx, sy, TX.gIce, 30, 70 + lv * 16, 0.32);
    spinBurst(sx, sy, QN(2 + lv), TX.flake, 90, 14 + lv * 2, 0.6, 0, 40);
  } else if (e.kind === "bolt") {
    const fb = world.fx.bolts; if (fb.length && !fb[fb.length - 1]._e) { fb[fb.length - 1]._e = 1; addEcho(fb[fb.length - 1]); }
    glowAt(sx, sy, TX.gBolt, 30, 80 + lv * 18, 0.2);
    glowAt(sx, sy, TX.gWhite, 10, 30 + lv * 6, 0.1);
    sparks(sx, sy, QN(3 + lv), TX.cYellow, 260, 2 + lv * 0.4, 0.04, 0, null, TAU, 1);
  } else if (e.kind === "wind") {
    const cy = by - 18 * VS;
    ringAt(bx, cy, TX.cWind, 14 * VS, (52 + lv * 12) * VS, 0.45, 6 + lv);
    for (let i = 0, n = QN(3 + lv); i < n; i++) { const a = rr() * TAU, r = 22 * VS; pa(P_SPIN, TX.leaf, bx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.5, -Math.sin(a) * 190, Math.cos(a) * 90 - 70, 0.6, 16, 8, 0, 1.4, 0, rr() * TAU, 12); }
    for (const g of world.fx.gusts) {
      if (g._s) continue; g._s = 1;
      const x0 = SX(g.x0, g.y0), y0 = SY(g.x0, g.y0), x1 = SX(g.x1, g.y1), y1 = SY(g.x1, g.y1), a = Math.atan2(y1 - y0, x1 - x0), d = Math.hypot(x1 - x0, y1 - y0);
      for (let i = 0, n = QN(2 + lv); i < n; i++) { const k = rr() * 0.5, s = d / 0.3; pa(P_STREAK, TX.cWind, x0 + (x1 - x0) * k + (rr() - 0.5) * 16, y0 + (y1 - y0) * k + (rr() - 0.5) * 16, Math.cos(a) * s, Math.sin(a) * s, 0.28, 3 + lv * 0.6, 0.06, 0, 1.5, 0); }
    }
  } else if (e.kind === "light") {
    glowAt(sx, sy, TX.gLight, 20, 50 + lv * 10, 0.18);
    for (const b of world.fx.beams) {
      if (b._s) continue; b._s = 1;
      const x0 = SX(b.x0, b.y0), y0 = SY(b.x0, b.y0), x1 = SX(b.x1, b.y1), y1 = SY(b.x1, b.y1);
      for (let i = 0, n = QN(4 + lv); i < n; i++) { const k = 0.1 + rr() * 0.9; pa(P_SPIN, TX.star[(i + lv) % 4], x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, (rr() - 0.5) * 60, -40 - rr() * 60, 0.5 + rr() * 0.3, 12 + lv * 2.5, 4, 0, 1, 0, rr() * TAU, 6); }
    }
  }
}
function onHit(e) {
  if (spellBusy()) return;
  const lv = e.lv || 1, sx = SX(e.x, e.y), sy = SY(e.x, e.y) - 12, m = e.kind === "ice" ? null : monAt(e.x, e.y);
  if (m) m._hk = TX.kind[e.kind];
  if (e.kind === "fire") decalAt(sx, sy + 14, "fire", e.R ? e.R * 1.7 : 44 + lv * 7, lv >= 4 ? 1.5 : 1.1, 0.5);
  else if (e.kind === "ice") decalAt(sx, sy + 12, "ice", (e.R || 100) * 1.5, 1.1, 0.3);
  else decalAt(sx, sy + 14, e.kind, 40 + lv * 6, 1.0, e.kind === "wind" ? 0.4 : 0.5);
  if (e.kind === "light" && lv >= 4) { if (cols.length >= 16) cols.shift(); cols.push({ x: sx, y: sy + 14, t: 0, T: 0.4, w: 20 * VS, tex: GLOW.gold }); }
  const pt = e.kind === "fire" ? (e.br === "a" ? TX.gPink : TX.gEmber) : e.kind === "bolt" ? TX.gBolt : e.kind === "wind" ? TX.gWind : e.kind === "light" ? TX.gLight : 0;
  if (pt) for (let i = 0, n = QN(1 + (lv >> 1)); i < n; i++) pa(P_GLOW, pt, sx + (rr() - 0.5) * 16, sy + (rr() - 0.5) * 10, (rr() - 0.5) * 30, -15 - rr() * 20, 0.5 + rr() * 0.3, 14 + lv * 3, 40 + lv * 9, 0, 1, 0, 0, 0, 0.55);
  if (e.kind === "fire") {
    glowAt(sx, sy, e.br === "a" ? TX.gPink : TX.gFire, 30, 64 + lv * 18, 0.22);
    glowAt(sx, sy, TX.gWhite, 10, 30 + lv * 7, 0.1);
    sparks(sx, sy, QN(4 + lv * 2), lv >= 3 ? TX.cGold : TX.cFire, 200 + lv * 40, 2.5 + lv * 0.5, 0.045, 380);
    for (let i = 0, n = QN(1 + lv); i < n; i++) pa(P_GLOW, TX.gEmber, sx + (rr() - 0.5) * 14, sy, (rr() - 0.5) * 80, -40 - rr() * 70, 0.5, 14 + lv * 3, 3, -30, 1.5, 1);
    if (m) m._burnU = clock + 0.6 + lv * 0.12;
    if (e.R) {
      ringAt(sx, sy + 8, TX.cOrange, e.R * 0.3, e.R * 1.15, 0.45, 10 + lv);
      ringAt(sx, sy + 8, TX.cGold, e.R * 0.2, e.R * 0.8, 0.3, 6);
      for (let i = 0, n = QN(5 + lv * 2); i < n; i++) { const a = rr() * TAU, s = 120 + rr() * 200; pa(P_GLOW, TX.gFire, sx, sy, Math.cos(a) * s, Math.sin(a) * s - 120, 0.55, 22 + lv * 3, 4, 420, 1, 0); }
      if (lv >= 4) once("volcShake", 400, () => shake(0.05 + (lv - 3) * 0.03));
      once("fhitB", 260, () => synth.fireHit(lv, true));
    } else if (lv >= 2) once("fhit", 110, () => synth.fireHit(lv, false));
  } else if (e.kind === "ice") {
    const R = e.R || 100, cy = sy + 12;
    glowAt(sx, cy, TX.gIce, R * 0.5, R * 2.1, 0.45, 0, 0.42);
    ringAt(sx, cy, TX.cWhite, R * 0.2, R, 0.4, 4 + lv);
    ringAt(sx, cy, TX.cSky, R * 0.1, R * 0.75, 0.5, 3 + lv * 0.6);
    for (let i = 0, n = QN(5 + lv * 2); i < n; i++) { const a = rr() * TAU, s = R / 0.42; pa(P_SPIN, TX.shard, sx, cy, Math.cos(a) * s, Math.sin(a) * s * 0.62, 0.42, 18 + lv * 2.5, 10, 0, 1.4, 0, a + Math.PI / 2, 0); }
    for (let i = 0, n = QN(2 + lv); i < n; i++) { const a = rr() * TAU, r = rr() * R; pa(P_SPIN, TX.flake, sx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.6, (rr() - 0.5) * 30, -20 - rr() * 30, 0.8, 16 + lv * 2, 6, 0, 0.5, 0, rr() * TAU, 3); }
    if (e.br === "a") for (let i = 0, n = QN(6 + lv * 2); i < n; i++) { const a = rr() * TAU, r = R * (0.4 + rr() * 0.6), sp = 220; pa(P_SPIN, TX.flake, sx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.6, -Math.sin(a) * sp, Math.cos(a) * sp * 0.6, 0.6, 14 + lv * 2, 6, 0, 1, 0, 0, 8); }
  } else if (e.kind === "bolt") {
    glowAt(sx, sy, TX.gBolt, 24, 64 + lv * 16, 0.17);
    glowAt(sx, sy, TX.gWhite, 10, 30 + lv * 7, 0.1);
    sparks(sx, sy, QN(3 + lv * 2), (lv & 1) ? TX.cYellow : TX.cWhite, 280 + lv * 30, 2 + lv * 0.45, 0.035, 0, null, TAU, 1);
    if (m) m._zapU = clock + 0.4;
    if (e.br === "b") { ringAt(sx, sy, TX.cYellow, 10, 60 + lv * 12, 0.3, 8); once("stormShake", 300, () => shake(0.08 + lv * 0.01)); }
  } else if (e.kind === "wind") {
    let dir = -Math.PI / 2;
    for (const g of world.fx.gusts) if (Math.abs(g.x1 - e.x) < 0.6 && Math.abs(g.y1 - e.y) < 0.6) { dir = sdir(g.x1 - g.x0, g.y1 - g.y0); break; }
    glowAt(sx, sy, TX.gWind, 20, 60 + lv * 16, 0.3, 0, 0.7);
    ringAt(sx, sy, TX.cWind, 8, 40 + lv * 9, 0.3, 5);
    for (let i = 0, n = QN(3 + lv); i < n; i++) { const a = dir + (rr() - 0.5) * 1.2, s = 160 + rr() * 160; pa(P_SPIN, TX.leaf, sx, sy, Math.cos(a) * s, Math.sin(a) * s, 0.6, 15, 7, 0, 2, 0, rr() * TAU, 12); }
    sparks(sx, sy, QN(3 + lv), TX.cWind, 320, 3 + lv * 0.5, 0.06, 0, dir, 0.7, 0);
    if (m) { m._pushU = clock + 0.4; m._pdir = dir; }
  } else if (e.kind === "light") {
    glowAt(sx, sy, TX.gLight, 20, 46 + lv * 10, 0.18);
    spinBurst(sx, sy, QN(2 + lv), TX.shard, 140, 10 + lv, 0.45);
    if (m) m._litU = clock + 0.25;
  }
}
let combo = 0, comboAt = -9, comboPop = 0, multiShown = 0, multiAt = -9, multiText = "", multiCol = "#fff", multiPop = 0;
const killTimes = new Float32Array(16).fill(-9); let killIdx = 0;
function comboStep(x, y) {
  if (clock - comboAt > 1.8) combo = 0;
  combo++; comboAt = clock; comboPop = 1;
  killTimes[killIdx++ & 15] = clock;
  let c = 0; for (let i = 0; i < 16; i++) if (clock - killTimes[i] < 0.5) c++;
  if (clock - multiAt > 0.7) multiShown = 0;
  const th = c >= 8 ? 8 : c >= 5 ? 5 : c >= 3 ? 3 : 0;
  if (th && th > multiShown) {
    multiShown = th; multiAt = clock;
    multiText = c + __k(" at once!"); multiCol = th >= 8 ? "#ff9ee0" : th >= 5 ? "#ffd24a" : "#ffffff"; multiPop = 1;
    once("multi", 250, () => synth.multi(th)); shake(0.08 + th * 0.02);
    if (th >= 5) hitStop = Math.max(hitStop, 0.05);
  }
}
function killFx(x, y, kind) {
  const sx = SX(x, y), sy = SY(x, y) - 14 * VS, M = L.MONSTERS[kind];
  if (!DEMO) comboStep(x, y);
  addFx("burst", x, y, 118 * VS, { oy: -14 * VS, dur: 0.42, f0: 3 });
  glowAt(sx, sy, TX.gWhite, 20, 74 * VS, 0.18);
  ringAt(sx, sy, TX.cWhite, 8, 48 * VS, 0.35, 5);
  confetti(sx, sy, QN(6));
  spinBurst(sx, sy, QN(3), TX.star, 210, 16, 0.6, 300, 60);
  if (!DEMO) { hitWord(x, y, M.r * 1.4 + 30, true); ringAt(sx, sy, TX.cPink, 14, 92 * VS, 0.32, 4); }
  if (!DEMO) gemsToHud(sx, sy, M.gem > 4 ? 3 : M.gem > 2 ? 2 : 1);
  if (!DEMO && M.gem > 2) { hitStop = Math.max(hitStop, M.gem > 4 ? 0.06 : 0.035); shake(M.gem > 4 ? 0.22 : 0.12); }
  sfx.home(combo);
}
let bossFinU = -9;
const sched = [];
function later(d, fn) { sched.push({ at: clock + d, fn }); }
function bossPhaseFx(e) {
  const sx = SX(e.x, e.y), sy = SY(e.x, e.y) - 40 * VS;
  addFx("nova", e.x, e.y, 250 * VS, { oy: -40 * VS, dur: 0.6 });
  ringAt(sx, sy, TX.cPink, 20, 170 * VS, 0.6, 14); ringAt(sx, sy, TX.cWhite, 10, 120 * VS, 0.45, 8);
  confetti(sx, sy, QN(12), 300); spinBurst(sx, sy, QN(8), TX.star, 260, 22, 0.8, 200);
  shake(0.4); hitStop = Math.max(hitStop, 0.07); flashFx(0.12, "255,220,240"); synth.bossPhase();
  callout(e._ph === 1 ? __k("The Boss is wobbling!") : __k("Almost there!"), { wx: e.x, wy: e.y, size: 36, col: "#ff9ee0", rise: 70, T: 1.4 });
}
function checkBoss() {
  for (const e of world.monsters) {
    if (e.kind !== "boss" || e.gone) continue;
    const r = e.hp / e.max, ph = r < 0.34 ? 2 : r < 0.67 ? 1 : 0;
    if ((e._ph || 0) < ph) { e._ph = ph; bossPhaseFx(e); }
  }
}
function bossDownFx(x, y) {
  if (mode === "play") slowT = 0.9;
  hitStop = Math.max(hitStop, 0.12); shake(0.7); flashFx(0.2, "255,236,170"); synth.bossDown(); bossFinU = clock + 1.8;
  callout(__k("You sent the Raccoon Boss home!"), { size: 36, T: 2.2, rise: 0, top: true });
  const sx = SX(x, y), sy = SY(x, y) - 40 * VS;
  [0, 0.25, 0.5, 0.8].forEach((d, i) => later(d, () => {
    const ox = (rr() - 0.5) * 70, oy = (rr() - 0.5) * 50;
    addFx("nova", x + ox, y + oy, (150 + i * 40) * VS * AS, { oy: -40 * VS, dur: 0.5, alpha: 0.7 });
    ringAt(sx + ox, sy + oy, i & 1 ? TX.cGold : TX.cPink, 20, (150 + i * 50) * VS * AS, 0.6, 10);
    confetti(sx + ox, sy + oy, QN(10), 340); spinBurst(sx + ox, sy + oy, QN(6), TX.star, 280, 24, 0.9, 200, 80);
    shake(0.3);
  }));
  later(0.9, () => gemsToHud(sx, sy, QN(24)));
}
const cols = [];
function towerUpFx(t, evo, birth = false, small = false) {
  if (!world) return;
  const gx = SX(t.x, t.y), gy = SY(t.x, t.y), cy = gy - 34 * VS, lc = TX.lv[t.lv - 1];
  if (cols.length >= 16) cols.shift();
  cols.push({ x: gx, y: gy, t: 0, T: evo ? 1.1 : small ? 0.6 : 0.85, w: (evo ? 64 : small ? 34 : 48) * VS, tex: evo ? GLOW.gold : LV_GLOW[t.lv - 1] });
  ringAt(gx, cy, lc, 10, (evo ? 200 : small ? 90 : 140) * VS * AS, 0.6, evo ? 16 : 10);
  ringAt(gx, cy, TX.cWhite, 10, (evo ? 150 : small ? 60 : 100) * VS * AS, 0.45, 8);
  for (let i = 0, n = QN(evo ? 28 : small ? 8 : 16); i < n; i++) { const a = i / n * TAU; pa(P_SPIN, TX.star[i % 4], gx + Math.cos(a) * 30, gy - 10 + Math.sin(a) * 12, Math.cos(a) * 130, -170 - rr() * 220, 0.9, 22, 6, 170, 1, 0, rr() * TAU, 6); }
  sparks(gx, cy, QN(evo ? 16 : 8), TX.cGold, 400, 3, 0.05, 0, -Math.PI / 2, 1.4, 1);
  if (!birth) {
    addFx(evo ? "nova" : "mega", t.x, t.y, (evo ? 300 : 210) * VS * AS, { oy: -50 * VS, dur: 0.7, alpha: 0.85 });
    world.fx.grow.push({ x: t.x, y: t.y, t: 0, lv: t.lv }); if (world.fx.grow.length > 8) world.fx.grow.shift();
    t.grow = 1; t.flash = 1.2;
    callout(evo ? __k("Transform!") : __k("Lv ") + t.lv + "!", { wx: t.x, wy: t.y, size: evo ? 46 : 38, col: evo ? "#ffd24a" : L.LV_COLORS[t.lv - 1], rise: 60, T: 1.2 });
  }
  shake(evo ? 0.4 : small ? 0.1 : 0.22); if (!small) flashFx(evo ? 0.2 : 0.12, "255,240,180");
  synth.levelUp(t.lv, evo);
}
function cardBurst(c) {
  if (c.type === "spell") {
    for (const t of world.towers) { const gx = SX(t.x, t.y), gy = SY(t.x, t.y) - 34 * VS; ringAt(gx, gy, TX.cGold, 10, 110 * VS, 0.55, 10); glowAt(gx, gy, TX.gGold, 30, 150 * VS, 0.5, 0, 0.8); sparks(gx, gy, QN(6), TX.cYellow, 320, 3, 0.05, 0, -Math.PI / 2, 1.2, 1); }
    callout(__k("Quick Spell!"), { size: 40, col: "#ffd24a", T: 1.3 });
  } else {
    const c0 = world.map.castle, gx = SX(c0.x, c0.y), gy = SY(c0.x, c0.y) - 40;
    confetti(gx, gy, QN(24), 340); spinBurst(gx, gy, QN(8), TX.heart, 240, 22, 0.9, 200, 80); ringAt(gx, gy, TX.cPink, 10, 140 * VS, 0.6, 12);
  }
  shake(0.2); flashFx(0.12, "255,240,180"); synth.levelUp(2, false);
}
let cardTrail = null;
function flyCard(b, c, t, done) {
  if (!b || !b.animate) { done(); return; }
  const r = b.getBoundingClientRect(); if (!r.width) { done(); return; }
  let tx, ty;
  if (t) { const p = toScreen(t.x, t.y); tx = p.x; ty = p.y - 40 * VS * mapS; }
  else { const q = $(c.type === "cake" ? "cake" : "wave").getBoundingClientRect(); tx = q.left + q.width / 2; ty = q.top + q.height / 2; }
  b.classList.add("fly"); b.style.left = r.left + "px"; b.style.top = r.top + "px"; b.style.width = r.width + "px"; b.style.height = r.height + "px";
  document.body.appendChild(b);
  const dx = tx - (r.left + r.width / 2), dy = ty - (r.top + r.height / 2);
  synth.cardFly();
  let anim = null;
  try {
    anim = b.animate([
      { transform: "translate(0px,0px) scale(1) rotate(0deg)", opacity: 1 },
      { offset: 0.28, transform: "translate(" + (dx * 0.04) + "px," + (dy * 0.04 - 40) + "px) scale(1.15) rotate(-8deg)", opacity: 1 },
      { transform: "translate(" + dx + "px," + dy + "px) scale(.16) rotate(25deg)", opacity: 0.85 },
    ], { duration: RM ? 300 : 620, easing: "cubic-bezier(.55,0,.8,.25)", fill: "forwards" });
  } catch (_) { anim = null; }
  cardTrail = b;
  let fin = false;
  const end = () => { if (fin) return; fin = true; b.remove(); if (cardTrail === b) cardTrail = null; done(); };
  if (anim) anim.onfinish = end;
  setTimeout(end, RM ? 450 : 800);
}
const SPELL_NAMES = [__k("Rocket Rush"),__k("Heart Swing Breeze"),__k("Lightning Shower"),__k("Dino Stomp")];
const KID_GLOW = () => [TX.gSky, TX.gPink, TX.gFire, TX.gGold];
const KID_COL = () => [TX.cSky, TX.cPink, TX.cOrange, TX.cGold];
let spell = null, comets = [];
const PT2 = { x: 0, y: 0, dx: 0, dy: 0 };
function prepSpell() {
  return world.monsters.filter(e => !e.gone).sort((a, b) => E.progress(b) - E.progress(a)).map(e => ({ x: e.x, y: e.y, kind: e.kind, boss: e.kind === "boss" }));
}
let solvedSum = null;
function armSpell(snap, big, name) {
  window.ZSuper?.reset();
  world.fx.storm = null;
  const fresh = world.fx.homes.filter(h => h.t === 0 && !h._sp), targets = [];
  for (const s of snap) {
    const h = fresh.find(q => !q._sp && q.x === s.x && q.y === s.y) || null;
    if (h) { h._sp = true; h.delay = 999; }
    if (h || s.boss) targets.push({ x: s.x, y: s.y, kind: s.kind, boss: s.boss, h, at: 0, done: false, comet: false });
  }
  const n = targets.length, c0 = big ? 0.85 : 0.3, span = big ? Math.min(0.62, 0.07 * n) : Math.min(0.4, 0.045 * n);
  targets.forEach((g, i) => { g.at = c0 + (n > 1 ? span * i / (n - 1) : 0); });
  const deco = [];
  if (big) for (let i = 0, m = QN(12); i < m; i++) {
    const p = world.paths[i % world.paths.length]; L.pathPoint(p, rr() * p.len, PT2);
    deco.push({ x: PT2.x, y: PT2.y, at: 0.62 + rr() * 0.8, done: false, comet: false, deco: true });
  }
  const kid = world.kid;
  spell = { t: 0, on: false, big, name: name || SPELL_NAMES[kid] + "!", who: L.PILOTS[kid].name, kid, art: kidArtName(kid), targets, deco, T: big ? 2.15 : 1.15, sum: solvedSum, painted: !!window.ZSuper?.ready, boom: false, glow: false, pops: 0 };
  solvedSum = null;
  gemBudget = big ? 22 : 10;
}
function startSpell() {
  if (!spell || spell.on) return;
  spell.on = true; spell.t = spell.sum ? -ZSumSpell.T : 0;
  if (spell.sum) sfx.sparkle(); else castSpell();
}
function castSpell() {
  spell.cast = true;
  if (bannerT > 0) bannerT = Math.max(bannerT, spell.T + 1.6);
  sfx.blast(spell.big, spell.big ? 0.82 : 0.3);
  shake(spell.big ? 0.15 : 0.1); zoomP = Math.max(zoomP, 0.02);
  const c0 = world.map.castle, cx = SX(c0.x, c0.y), cy = SY(c0.x, c0.y) - 70, kg = KID_GLOW()[spell.kid];
  for (let i = 0, n = QN(spell.big ? 32 : 12); i < n; i++) { const a = rr() * TAU, r = 200 + rr() * 160, life = 0.35 + rr() * 0.15; pa(P_GLOW, i & 1 ? kg : TX.gGold, cx + Math.cos(a) * r, cy + Math.sin(a) * r, -Math.cos(a) * r / life, -Math.sin(a) * r / life, life, 26, 8, 0, 0, 1); }
}
function skipSpell() {
  const s = spell; if (!s || !s.on || s.t >= s.T - 0.4) return;
  if (!s.cast) castSpell();
  for (const g of s.targets) if (!g.done) { g.done = true; g.comet = true; if (g.h) g.h.delay = g.h.t; }
  for (const g of s.deco) { g.done = true; g.comet = true; }
  s.boom = true; s.glow = true; s.t = s.T - 0.4; comets.length = 0;
}
function launchComet(g, travel) {
  if (spell && spell.painted) return;
  const x1 = SX(g.x, g.y), y1 = SY(g.x, g.y) - 14 * VS;
  if (comets.length >= 40) comets.shift();
  comets.push({ x0: x1 + 240 + rr() * 140, y0: y1 - 560 - rr() * 140, x1, y1, t: 0, T: travel, big: !g.deco });
}
function spellImpact(g, i) {
  const s = spell, sx = SX(g.x, g.y), sy = SY(g.x, g.y) - 14 * VS, kg = KID_GLOW()[s.kid], kc = KID_COL()[s.kid];
  if (g.deco) {
    glowAt(sx, sy, kg, 20, 90 * VS, 0.28); ringAt(sx, sy, kc, 6, 50 * VS, 0.35, 5);
    sparks(sx, sy, QN(5), TX.cGold, 260, 2.5, 0.04, 200, null, TAU, 1);
    return;
  }
  if (g.h) g.h.delay = g.h.t;
  if (s.painted) { const at = toScreen(g.x, g.y); ZSuper.pop(s.kid, at.x, at.y - 14 * VS * mapS, g.boss); }
  else addFx("burst", g.x, g.y, (g.boss ? 240 : 115) * VS * AS, { oy: -14 * VS, dur: 0.45, f0: 3 });
  glowAt(sx, sy, kg, 24, (g.boss ? 200 : 96) * VS * AS, 0.3, 1, 0.8);
  if (!s.painted) ringAt(sx, sy, TX.cWhite, 10, (g.boss ? 140 : 66) * VS * AS, 0.35, 6);
  sparks(sx, sy, QN(5), TX.cGold, 300, 3, 0.045, 260, null, TAU, 1);
  confetti(sx, sy, QN(3), 260);
  if (gemBudget > 0) { gemBudget--; gemsToHud(sx, sy, 1); }
  once("spop", 38, () => synth.pop(s.pops++));
  if (g.boss) shake(0.4);
}
function updateSpell(dt) {
  window.ZSuper?.step(dt);
  for (const c of comets) c.t += dt;
  if (comets.length) comets = comets.filter(c => c.t < c.T);
  const s = spell; if (!s || !s.on) return;
  s.t += dt;
  if (s.t < 0) return;
  if (!s.cast) castSpell();
  const travel = s.big ? 0.26 : 0.18;
  for (let i = 0; i < s.targets.length; i++) { const g = s.targets[i]; if (!g.comet && s.t >= g.at - travel) { g.comet = true; launchComet(g, travel); } if (!g.done && s.t >= g.at) { g.done = true; spellImpact(g, i); } }
  for (const g of s.deco) { if (!g.comet && s.t >= g.at - travel) { g.comet = true; launchComet(g, travel); } if (!g.done && s.t >= g.at) { g.done = true; spellImpact(g, 0); } }
  if (!s.boom && s.t >= (s.big ? 0.82 : 0.3)) {
    s.boom = true;
    shake(s.big ? 0.7 : 0.3); zoomP = Math.max(zoomP, s.big ? 0.06 : 0.025);
    flashFx(s.big ? 0.24 : 0.12, ["210,235,255", "255,220,240", "255,225,190", "255,245,190"][s.kid]);
    const c0 = world.map.castle, wx = s.big ? SCR_W() / 2 : SX(c0.x, c0.y), wy = s.big ? SCR_H() / 2 : SY(c0.x, c0.y), R = (s.big ? Math.max(SCR_W(), SCR_H()) * 0.62 : 260) * AS;
    if (!s.painted) for (let i = 0; i < TX.pastel.length; i++) pa(P_RING, TX.pastel[i], wx, wy, 0, 0, 0.6 + i * 0.09, 20 + i * 10, R * (0.45 + i * 0.14), 0, 0, 1, 0, s.big ? 7 - i * 0.8 : 5, 0.36);
    glowAt(wx, wy, TX.gWhite, 60, R * 0.5, 0.3, 1, 0.35);
  }
  if (!s.glow && s.t >= (s.big ? 1.35 : 0.75)) {
    s.glow = true;
    const kg = KID_GLOW()[s.kid], W = SCR_W(), H = SCR_H();
    for (let i = 0, n = QN(s.big ? 40 : 14); i < n; i++) pa(P_GLOW, i & 1 ? kg : TX.gGold, rr() * W, H * (0.2 + rr() * 0.8), (rr() - 0.5) * 30, -40 - rr() * 60, 1 + rr() * 0.6, 10 + rr() * 16, 4, -10, 0.3, 1, 0, 0, 0.9);
    for (let i = 0, n = QN(s.big ? 14 : 5); i < n; i++) pa(P_SPIN, TX.star[i % 4], rr() * W, H * (0.2 + rr() * 0.8), (rr() - 0.5) * 30, -50 - rr() * 50, 1.1, 18, 6, 0, 0.3, 0, rr() * TAU, 3);
  }
  if (s.t >= s.T + 0.45) spell = null;
}
function drawSpellUnder(k, ox, oy) {
  const s = spell; if (!s || !s.on || s.t < 0) return;
  const t = s.t, T = s.T, big = s.big;
  const dimA = (big ? 0.5 : 0.25) * (t < 0.15 ? t / 0.15 : t > T - 0.5 ? Math.max(0, (T - t) / 0.5) : 1);
  if (dimA > 0 && !SKIP.dim) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = dimA; ctx.fillStyle = "#180a3c"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.globalAlpha = 1; }
  ctx.setTransform(k, 0, 0, k, ox, oy);
  const c0 = world.map.castle, cx = big ? SCR_W() / 2 : SX(c0.x, c0.y), cy = big ? SCR_H() / 2 + 20 : SY(c0.x, c0.y);
  const a0 = big ? 0.28 : 0.05, kk = Math.max(0, Math.min(1, (t - a0) / 0.4));
  if (kk > 0) {
    const back = 1 + 2.2 * Math.pow(kk - 1, 3) + 1.2 * Math.pow(kk - 1, 2);
    const R = (big ? Math.min(SCR_W(), SCR_H()) * 0.62 : 150) * back, al = (t > T - 0.6 ? Math.max(0, (T - t) / 0.6) : 1) * (big ? 1 : 0.75);
    const rot = clock * (big ? 0.7 : 1.2), c = Math.cos(rot), sn = Math.sin(rot), sq = 0.58;
    ctx.setTransform(c * k, sn * k * sq, -sn * k, c * k * sq, ox + cx * k, oy + cy * k);
    if (FXI.circle) {
      const back2 = big ? (t < 0.55 ? 1 : t < 0.75 ? 1 - (t - 0.55) / 0.2 * 0.61 : 0.39) : 0.7;
      ctx.globalAlpha = al * 0.9 * back2; ctx.drawImage(FXI.circle, -R, -R, R * 2, R * 2);
      if (back2 > 0.9 && quality >= 0.6) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = al * 0.45; ctx.drawImage(FXI.circle, -R, -R, R * 2, R * 2); ctx.globalCompositeOperation = "source-over"; }
    } else {
      ctx.globalAlpha = al; ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, R * 0.95, 0, TAU); ctx.stroke();
      ctx.strokeStyle = PILOT_COLOR[s.kid]; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, R * 0.7, 0, TAU); ctx.stroke();
      ctx.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * TAU * 3 / 8; if (i) ctx.lineTo(Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.7); else ctx.moveTo(Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.7); } ctx.stroke();
    }
    ctx.setTransform(Math.cos(-rot * 1.6) * k, Math.sin(-rot * 1.6) * k * sq, -Math.sin(-rot * 1.6) * k, Math.cos(-rot * 1.6) * k * sq, ox + cx * k, oy + cy * k);
    ctx.globalAlpha = al * (t > 0.6 && big ? 0.35 : 0.8); ctx.strokeStyle = "#fff6c0"; ctx.lineWidth = 5; ctx.setLineDash([18, 22]); ctx.beginPath(); ctx.arc(0, 0, R * 1.08, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 1; ctx.setTransform(k, 0, 0, k, ox, oy);
  }
  const pa_ = Math.max(0, 1 - Math.abs(t - 0.55) / 0.55);
  if (pa_ > 0) { const px = SX(c0.x, c0.y), py = SY(c0.x, c0.y) - 70, pw = 46 * VS; ctx.globalAlpha = pa_; ctx.drawImage(GLOW.purple, px - pw, py - 420, pw * 2, 480); ctx.drawImage(GLOW.white, px - pw * 0.4, py - 380, pw * 0.8, 420); ctx.globalAlpha = 1; }
}
function drawComets() {
  for (const c of comets) {
    const q = c.t / c.T, e = q * q, x = c.x0 + (c.x1 - c.x0) * e, y = c.y0 + (c.y1 - c.y0) * e, a = Math.atan2(c.y1 - c.y0, c.x1 - c.x0);
    const len = (c.big ? 230 : 160) * VS;
    if (FXI.comet) {
      const im = FXI.comet, h = len * im.height / im.width, cs = Math.cos(a), sn = Math.sin(a), k = mapS * dpr;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.globalAlpha = 1; ctx.drawImage(im, -len * 0.88, -h * 0.48, len, h);
      if (quality >= 0.6) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.22; ctx.drawImage(im, -len * 0.88, -h * 0.48, len, h); }
      ctx.restore(); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; void cs; void sn; void k;
    } else {
      ctx.globalAlpha = 0.9; ctx.strokeStyle = "#fff3a0"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a) * len * 0.7, y - Math.sin(a) * len * 0.7); ctx.stroke();
      ctx.drawImage(STAR.gold, x - 18, y - 18, 36, 36); ctx.globalAlpha = 1;
    }
  }
}
function drawCutIn() {
  if (spell && spell.on && spell.t < 0) {
    const c = world.map.castle, p = toScreen(c.x, c.y);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ZSumSpell.draw(ctx, spell.sum, spell.t + ZSumSpell.T, vw, vh, p.x, p.y - 60 * mapS);
    return;
  }
  const s = spell; if (!s || !s.on) return;
  if (s.painted) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ZSuper.move(ctx, { t: s.t, W: vw, H: vh, kid: s.kid, big: s.big, calm: RM, rich: quality >= 0.6, shake });
    if (s.big) ZSuper.cutIn(ctx, { t: s.t, W: vw, H: vh, kid: s.kid, name: s.name, label: __k("SUPER!"), calm: RM, font: FONT });
    return;
  }
  if (!s.big || s.t > 0.9) return;
  const t = s.t, W = vw, H = vh, bandH = Math.min(H * 0.34, 210), cy = H * (portrait ? 0.36 : 0.44);
  const easeBack = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const inK = Math.min(1, t / 0.22), inK2 = Math.min(1, Math.max(0, (t - 0.05) / 0.24)), outK = t > 0.72 ? Math.min(1, (t - 0.72) / 0.16) : 0;
  const off = (1 - easeBack(inK)) * -W * 1.1 + outK * W * 1.3;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.save(); ctx.translate(W / 2 + off, cy); ctx.rotate(-0.07);
  ctx.fillStyle = "rgba(24,10,60,.92)"; ctx.fillRect(-W * 0.8, -bandH / 2 - 9, W * 1.6, bandH + 18);
  ctx.globalAlpha = 0.92; ctx.fillStyle = PILOT_COLOR[s.kid]; ctx.fillRect(-W * 0.8, -bandH / 2, W * 1.6, bandH); ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineCap = "round";
  for (let i = 0, nLn = quality >= 0.6 ? 12 : 6; i < nLn; i++) { const ly = (((i * 53) % 100) / 100 - 0.5) * bandH * 0.9, lx = ((clock * 2200 + i * 311) % (W * 1.6)) - W * 0.8, ll = 60 + (i * 37) % 120; ctx.lineWidth = 2 + (i % 3); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + ll, ly); ctx.stroke(); }
  const im = ART[s.art], hh = bandH * (W < 600 ? 1.15 : 1.45), ww = im ? hh * im.width / im.height : hh * 0.8;
  const wx0 = Math.max(-W / 2 + 4, -W * 0.3 - ww / 2), wx = wx0 + (1 - easeBack(inK2)) * -W * 0.5, wy = bandH / 2 + 6 - hh;
  for (let i = 0, nStar = quality >= 0.6 ? 18 : 8; i < nStar; i++) {
    const sx2 = (((i * 97) % 160) / 160 - 0.5) * W * 1.5 - off * 0.2, sy2 = (((i * 61) % 100) / 100 - 0.5) * bandH * 0.85, tw = 0.5 + 0.5 * Math.sin(clock * 9 + i * 1.7), ss = (6 + (i % 4) * 4) * (0.6 + tw * 0.6);
    ctx.globalAlpha = 0.35 + tw * 0.6; ctx.drawImage(STAR_LIST[i % 4], sx2 - ss, sy2 - ss, ss * 2, ss * 2);
  }
  const fcx = wx + ww / 2, fcy = wy + hh * 0.45;
  if (FXI.flare && quality >= 0.6) { ctx.save(); ctx.translate(fcx, fcy); ctx.rotate(clock * 0.8); ctx.globalAlpha = 0.75; ctx.drawImage(FXI.flare, -hh * 0.85, -hh * 0.85, hh * 1.7, hh * 1.7); ctx.restore(); }
  ctx.globalAlpha = 0.85; ctx.drawImage(GLOW.white, wx - ww * 0.3, wy + hh * 0.05, ww * 1.6, ww * 1.6); ctx.globalAlpha = 1;
  if (im) ctx.drawImage(im, wx, wy, ww, hh);
  const tx0 = wx0 + ww + 12, tx = tx0 + (1 - easeBack(inK)) * W * 0.12;
  let big = Math.min(bandH * 0.3, 52); ctx.font = "900 " + Math.round(big) + "px " + FONT;
  const tw = ctx.measureText(s.name).width, room = Math.max(80, W / 2 - tx0 - 14);
  if (tw > room) { big = Math.max(16, big * room / tw); ctx.font = "900 " + Math.round(big) + "px " + FONT; }
  ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  const small = Math.max(14, Math.round(big * 0.5));
  ctx.globalAlpha = outK > 0 ? Math.max(0, 1 - outK * 12) : inK;
  outlined(s.who + "'s", tx, -big * 0.62, small, "#ffffff", "left", 1, 800, 5);
  outlined(s.name, tx, big * 0.38, Math.round(big), "#ffe27a", "left", 1, 900, 8);
  ctx.restore();
}
function resetJuice() {
  parts.clear(); comets.length = 0; decals.length = 0; echoes.length = 0; ribbons.length = 0; bossFinU = -9; multiText = ""; spell = null; rewardNext = null; cols.length = 0; callouts.length = 0; hitWords.length = 0; sched.length = 0;
  trauma = 0; hitStop = 0; slowT = 0; zoomP = 0; combo = 0; comboAt = -9; cardTrail = null;
}
function megaFx(k = 1.4, dur = 0.7) {
  const S = Math.min(SCR_W() * mapS, SCR_H() * mapS) * dpr * k;
  addFx("mega", (mapX + SCR_W() * mapS / 2) * dpr, (mapY + SCR_H() * mapS / 2) * dpr, S, { dur, screen: true });
}
const lightAt = (x, y, size = 80, oy = 0) => addFx("light", x, y, size * VS, { dur: 0.45, oy });
function padFx(pad) { const p = world && world.pads[pad]; if (p) lightAt(p.x, p.y, 96, -36 * VS); }
const PG = window.ZGrow, PUP_GEMS = 20;
let pupSolved = 0, pupHello = 0, pupNews = 0;
function pupStart() {
  pupSolved = 0; pupNews = 0; PG?.start("time-defenders", window.ZGrowth.partner); pupHello = PG?.hello() ? 3.4 : 0;
  world.gems += PUP_GEMS * (PG?.left(3) || 0);
}
function pupTick(dt) {
  if (!PG || DEMO || !world || mode !== "play") return;
  if (pupHello > 0 && (pupHello -= dt) <= 0) say(PG.hello(), true, "");
  if (world.solved !== pupSolved) {
    pupSolved = world.solved;
    if (PG.grew()) { pupNews = 1.2; if (PG.has(3)) { world.gems += PUP_GEMS; hudKey = ""; hud(); } }
  }
  if (pupNews > 0 && (pupNews -= dt) <= 0) { const c = world.map.castle; say(PG.news(), true, ""); sfx.up(); confetti(SX(c.x, c.y), SY(c.x, c.y) - 30, QN(18), 260); }
  if (PG.has(2)) for (const m of world.monsters) if (m.kind === "boss" && !m.gone && !m.nipped && m.s > 70 && PG.use(2)) {
    m.nipped = true; m.hp = Math.max(1, m.hp - m.max * 0.2); m.fl = 0.08; addFx("mega", m.x, m.y, 150 * VS, { dur: 0.5 }); shake(0.25); sfx.up();
    say(PG.line(window.__TD_KO ? "대장 앙!" : "Boss nip!"), true, ""); break;
  }
}
function handleEvents() {
  const ev = world.events; if (!ev.length) return;
  for (const e of ev) {
    if (e.type === "hit") hitEffect(e);
    else if (e.type === "home") {
      if (e.kind === "boss") bossDownFx(e.x, e.y);
      if (e.via !== "storm") killFx(e.x, e.y, e.kind);
    }
    else if (e.type === "build" || e.type === "upgrade") padFx(e.pad);
    else if (e.type === "card") { if (e.pad >= 0 && !cardFlying) padFx(e.pad); }
    else if (e.type === "shot") onShot(e);
    else if (e.type === "owl") { sfx.owl(); if (!saidOwl && !guide) { saidOwl = true; say(__k("Roni has a ? for you! Tap it!"), true, ""); } }
    else if (e.type === "shield") { sfx.sparkle(); flashFx(0.14, "150,210,255"); shake(0.15); say(__k("The cheer shield blocked a thief! 🛡"), true, ""); hudKey = ""; }
    else if (e.type === "pupblock") { sfx.sparkle(); flashFx(0.14, "150,210,255"); shake(0.15); say(PG.line(window.__TD_KO ? "내가 도둑을 막았어!" : "I stopped a thief!"), true, ""); }
    else if (e.type === "steal") { sfx.steal(); flashFx(0.12, "255,150,170"); const thief = L.MONSTERS[e.kind].name; say(document.documentElement.lang === "ko" ? thief + ((thief.charCodeAt(thief.length - 1) - 44032) % 28 > 0 ? "이" : "가") + " 피자 " + e.n + "조각을 훔쳐 갔어요!" : thief + __k(" stole ") + plural(e.n, __k("pizza slice")) + "!", false); }
    else if (e.type === "wave") { if (e.boss) { sfx.boss(); megaFx(1.0, 0.8); shake(0.35); say(__k("Wave ") + e.n + __k(" · The Raccoon Boss is coming!"), true, ""); } else { sfx.wave(); if (e.n === 2 && !DEMO) say(__k("Match colours! \ud83c\udf33 > \u26f0\ufe0f > \ud83d\udca7 > \ud83d\udd25 > \u2694\ufe0f > \ud83c\udf33 \u00b7 Bats: \ud83d\udd25 \u2694\ufe0f"), true, "\uc0c9\uc744 \ub9de\ucdb0\uc694! \ubc15\uc950\ub294 \ud83d\udd25 \u2694\ufe0f \ud0d1\ub9cc"); } waveFx = { n: e.n, boss: !!e.boss, t: 0 }; hideFact(); }
    else if (e.type === "wave-clear") { if (e.n < L.WAVES) { say(__k("Wave ") + e.n + __k(" done! +") + L.WAVE_GEMS + __k(" gems"), false, e.n + "" + L.WAVE_GEMS); setTimeout(() => { if (mode === "play" && world && world.phase === "prep") factBreak(); }, 1400); } }
    else if (e.type === "meet" && e.kind === "ghost") say(__k("Hide-and-seek chameleon! Tap it to find it with sparkle dust"), false, "");
    else if (e.type === "meet" && e.kind === "bat") { const air = L.TOWER_IDS.filter(k => L.TOWERS[k].air); say(window.__TD_KO ? air.map(k => L.TOWERS[k].name).join(", ") + "만 비둘기를 맞힐 수 있어요!" : __k("Only ") + air.slice(0, -1).map(k => L.TOWERS[k].name).join(", ") + __k(" and ") + L.TOWERS[air[air.length - 1]].name + __k(" can hit flying pigeons"), false, "" + air.map(k => L.TOWERS[k].ko || { bolt: "", wind: "", light: "" }[k]).join("·") + ""); }
  }
  ev.length = 0;
}
const flowing = () => !(window.ZIZZAN && window.ZIZZAN.thinkTime) && !!world && !world.over && (mode === "buildquiz" || mode === "quiz") && (world.pending === "build" || world.pending === "quiz");
function flowUpdate(dt) {
  const total = dt * L.QUIZ_FLOW, n = Math.max(1, Math.ceil(total / 0.034));
  for (let i = 0; i < n; i++) { E.stepFlow(world, total / n); handleEvents(); }
  hud();
}
function update(dt) {
  if (hitStop > 0) { hud(); return; }
  const total = dt * speed * (slowT > 0 ? 0.3 : 1), n = Math.max(1, Math.ceil(total / 0.034));
  for (let i = 0; i < n && mode === "play"; i++) {
    E.stepWorld(world, total / n);
    handleEvents();
    if (world.over) { hud(); showOver(); return; }
    if (world.pending === "rescue") { hud(); openRescue(); return; }
  }
  checkBoss();
  planTips(dt);
  if (guide && guide.nudge && world.hold && world.phase === "prep") guide = null;
  const canPay = pad => pad >= 0 && L.TOWER_IDS.some(kind => E.canBuild(world, pad, kind));
  if (guide) {
    if (world.towers.length > guide.n) {
      guide.n = world.towers.length;
      const more = coach && coach.on && !guide.nudge && guide.n < 3 ? guidePad() : -1;
      if (canPay(more)) { guide.pad = more; guide.t = 0; guide.wait = 0.5; guide.dir = null; guide.more = 1; guide.hold = 12; }
      else {
        const told = guide.more === 1; guide = null; if (coach) coach.idle = 0;
        if (told) coach.tip = 0.001;
        else if (world.owl && world.owl.life - world.owl.t > 4 && !saidOwl) { saidOwl = true; say(__k("Roni has a ? for you! Tap it!"), true, ""); }
      }
    } else {
      guide.t += dt;
      if (world.phase === "prep" && world.wave === 1 && (!guide.more || (guide.hold -= dt) > 0)) world.prepT = Math.max(world.prepT, L.PREP_TIME);
      if (guide.more && (guide.t > 20 || !canPay(guide.pad))) { guide = null; if (coach) coach.idle = 0; }   // never nags for long, never points at what cannot be paid
    }
  } else if (coach && coach.on && !DEMO && coach.nudges < 3 && world.towers.length && world.towers.length < 6) {
    const pad = guidePad();
    coach.idle = canPay(pad) && !(world.hold && world.phase === "prep") ? coach.idle + dt : 0;
    if (coach.idle > 7) { coach.idle = 0; coach.nudges++; guide = { pad, t: 0, wait: 0, n: world.towers.length, more: 2, nudge: true, hold: 0 }; }
  }
  if (coach && coach.tip) {   // what gems are for, said once the words about the new tower have been read; the first wave waits for it
    coach.tip += dt;
    if (world.phase === "prep" && world.wave === 1) world.prepT = Math.max(world.prepT, 1);
    if (coach.tip > 1.8 && !coach.said) { coach.said = true; say(__k("Great! Gems build more towers!"), true, ""); }
    if (coach.tip > 5) coach.tip = 0;
  }
  if (!saidPad && !guide && world.t > 9 && !world.towers.length) { saidPad = true; say(__k("Tap an empty round stone to build a tower!"), true, ""); }
  hud();
}
let groundPat = null, groundKey = "", coverCv = null, coverKey = "", coverOX = 0, coverOY = 0;
const featherOf = (img, w, h, k) => canvasOf(w * k, h * k, (y, cw, ch) => {
  y.drawImage(img, 0, 0, cw, ch); y.globalCompositeOperation = "destination-in";
  const b = 0.025, gx = y.createLinearGradient(0, 0, cw, 0), gy = y.createLinearGradient(0, 0, 0, ch);
  for (const g of [gx, gy]) { g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(b, "#000"); g.addColorStop(1 - b, "#000"); g.addColorStop(1, "rgba(0,0,0,0)"); }
  y.fillStyle = gx; y.fillRect(0, 0, cw, ch); y.fillStyle = gy; y.fillRect(0, 0, cw, ch);
});
function fillGround(ox, oy, k, prepareOnly = false) {
  const map = world ? world.map : L.mapOf(mapId), gArt = ART["ground_" + map.id] || ART.ground, key = map.id + ":" + k.toFixed(3) + (gArt ? "a" : "g") + (ART["ground_" + map.id] ? "m" : "");
  if (!groundPat || groundKey !== key) {
    const src = gArt || GRASS, tile = 320;
    groundPat = ctx.createPattern(canvasOf(tile * k, tile * k * (src.height / src.width), (y, w, h) => y.drawImage(src, 0, 0, w, h)), "repeat"); groundKey = key;
  }
  const bgArt = ROT ? (ART["bgp_" + map.id] || null) : (ART["bg_" + map.id] || null);
  if (bgArt) {
    const ckey = key + ":" + canvas.width + "x" + canvas.height + (ROT ? "r" : "");
    if (!coverCv || coverKey !== ckey) {
      const mw = SCR_W() * k, mh = SCR_H() * k;
      coverCv = canvasOf(canvas.width, canvas.height, (y, w, h) => {
        const tiles = canvasOf(w, h, (t) => {
          for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
            const x0 = ox + i * mw, y0 = oy + j * mh;
            if (x0 > w || y0 > h || x0 + mw < 0 || y0 + mh < 0) continue;
            t.save(); t.translate(x0 + (i & 1 ? mw : 0), y0 + (j & 1 ? mh : 0)); t.scale(i & 1 ? -1 : 1, j & 1 ? -1 : 1);
            t.drawImage(bgArt, 0, 0, mw, mh); t.restore();
          }
        });
        y.drawImage(tiles, 0, 0);
        try { y.filter = "blur(" + Math.round(3 * dpr) + "px) brightness(0.8) saturate(1.05)"; } catch (e) {}
        y.drawImage(tiles, 0, 0);
        y.filter = "none";
        const g = y.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75);
        g.addColorStop(0, "rgba(10,20,5,0)"); g.addColorStop(1, "rgba(10,20,5,.3)"); y.fillStyle = g; y.fillRect(0, 0, w, h);
      });
      coverKey = ckey; coverOX = ox; coverOY = oy;
    }
    if (!prepareOnly) ctx.drawImage(coverCv, ox - coverOX, oy - coverOY);
    return;
  }
  if (prepareOnly) return;
  ctx.save(); ctx.translate(ox, oy); ctx.fillStyle = groundPat; ctx.fillRect(-ox, -oy, canvas.width, canvas.height);
  if (!gArt) { ctx.globalAlpha = 0.45; ctx.fillStyle = map.ground; ctx.fillRect(-ox, -oy, canvas.width, canvas.height); ctx.globalAlpha = 1; }
  if (map.tint && !ART["ground_" + map.id]) { ctx.fillStyle = map.tint; ctx.fillRect(-ox, -oy, canvas.width, canvas.height); }
  if (map.artTint && ART["ground_" + map.id]) { ctx.fillStyle = map.artTint; ctx.fillRect(-ox, -oy, canvas.width, canvas.height); }
  ctx.restore();
}
let solidBoard = false;
function render() {
  window.ZTDRoads?.show(DEMO ? null : world, E, L, !!world && world.phase === "prep" && mode === "play" && moving < 0 && !guide && !(spell && spell.on), toScreen, roadSignTap);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const tr = trauma * trauma * (RM ? 0.3 : 1), sh = tr * 8 * dpr, z = 1 + (RM ? 0 : zoomP);
  const k0 = mapS * dpr, k = k0 * z, cxs = canvas.width / 2, cys = canvas.height / 2;
  const ox = cxs - (cxs - mapX * dpr) * z + (sh ? Math.sin(clock * 71.3) * sh + Math.sin(clock * 37.1) * sh * 0.5 : 0);
  const oy = cys - (cys - mapY * dpr) * z + (sh ? Math.cos(clock * 63.7) * sh + Math.sin(clock * 29.3) * sh * 0.5 : 0);
  if (realm?.ready) realm.land(ctx,(world ? world.map.id : mapId),ROT);
  else fillGround(ox, oy, k0);
  ctx.setTransform(k,0,0,k,ox,oy);
  solidBoard = !!(world && realm?.ready && window.ZDepth?.defend?.(ctx,SCR_W(),SCR_H(),world,SX,SY,L.MONSTERS,VS,RM?0:clock,screenFace,L.ELEM_COLOR,L.ELEM));
  ctx.setTransform(1,0,0,1,0,0);
  if (!solidBoard) {
  const bgc = buildBg();
  if (z !== 1) ctx.drawImage(bgc, ox, oy, bgc.width * z, bgc.height * z); else ctx.drawImage(bgc, ox, oy);
  }
  if (!world) { ctx.fillStyle = "rgba(30,18,70,.45)"; ctx.fillRect(0, 0, canvas.width, canvas.height); return; }
  const w = world, fx = w.fx, setScr = () => ctx.setTransform(k, 0, 0, k, ox, oy);
  curK = k; curOX = ox; curOY = oy;
  setWorldTf(k, ox, oy);
  if (w.teamPlay) realm.links(ctx,w.towers,clock,focusPad,RM);
  if (focusPad >= 0) { const p = w.pads[focusPad], t = p.tower; if (t) { const s = L.towerStats(t.kind, t.lv, t.branch); ctx.globalAlpha = 0.14; ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(p.x, p.y, s.range, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } }
  for (const r of fx.rings) {
    const kk = r.t / r.T;
    if (r.k === "ice") { r.color = r.color === "#ffffff" ? "#5a3412" : "#8a5a2b"; ctx.globalAlpha = (1 - kk) * 0.3; ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(r.x, r.y, r.R * (0.4 + kk * 0.6), 0, TAU); ctx.fill(); ctx.globalAlpha = 1 - kk; ctx.strokeStyle = r.color; ctx.lineWidth = 4 + r.lv * 1.6; ctx.stroke(); ctx.globalAlpha = (1 - kk) * 0.8; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, r.R * (0.25 + kk * 0.5), 0, TAU); ctx.stroke(); }
    else { ctx.globalAlpha = (1 - kk) * 0.5; ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(r.x, r.y, r.R * (0.3 + kk * 0.7), 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  setScr();
  if (realm?.ready) realm.enchant(ctx,w.map,SX,SY,clock,RM,guideOn()?w.pads[guide.pad]:null,solidBoard);
  if (w.hold && w.phase === "prep" && mode === "play") {
    const plan = E.roadPlan(w), put = [], step = 46, at = {};
    ctx.fillStyle = "#fff6d8"; ctx.globalAlpha = 0.85;
    [...plan.ways].forEach((p, i) => {
      for (let s = 70 + (RM ? 0 : (clock * 34) % step); s < p.len - 30; s += step) {
        L.pathPoint(p, s, at);
        if (put.some(q => q[2] !== i && Math.hypot(q[0] - at.x, q[1] - at.y) < 24)) continue;
        put.push([at.x, at.y, i]);
        ctx.save(); ctx.translate(SX(at.x, at.y), SY(at.x, at.y)); ctx.rotate(Math.atan2(SY(at.dx, at.dy) - SY(0, 0), SX(at.dx, at.dy) - SX(0, 0)));
        ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -7); ctx.lineTo(-2, 0); ctx.lineTo(-5, 7); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    });
    ctx.globalAlpha = 1;
  }
  if (moving >= 0) {
    ctx.strokeStyle = "#8dffb0"; ctx.lineWidth = 5; ctx.globalAlpha = RM ? 0.9 : 0.65 + Math.sin(clock * 6) * 0.3;
    for (const p of w.pads) if (p.i !== moving) { ctx.beginPath(); ctx.ellipse(SX(p.x, p.y), SY(p.x, p.y), PAD_R + 8, (PAD_R + 8) * 0.62, 0, 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  if (focusPad >= 0) { const p = w.pads[focusPad], px = SX(p.x, p.y), py = SY(p.x, p.y); ctx.globalAlpha = 0.6 + Math.sin(clock * 8) * 0.3; ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(px, py, PAD_R + 8, (PAD_R + 8) * 0.62, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  if (!w.towers.length || (w.t < 30 && w.gems >= 70)) { ctx.globalAlpha = 0.25 + Math.sin(clock * 4) * 0.2; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; for (const p of w.pads) if (!p.tower) { ctx.beginPath(); ctx.ellipse(SX(p.x, p.y), SY(p.x, p.y), PAD_R + 4, (PAD_R + 4) * 0.62, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; }
  if (!SKIP.decals && quality >= 0.45) for (const d of decals) { const q = d.t / d.T, a = d.a * (q < 0.06 ? q / 0.06 : 1 - q); if (a <= 0.01) continue; ctx.globalAlpha = a; const sw2 = d.s * (1 + q * 0.15); ctx.drawImage(d.im, d.x - sw2 / 2, d.y - sw2 * 0.31, sw2, sw2 * 0.62); }
  ctx.globalAlpha = 1;
  if (!realm?.ready && !SKIP.books && ART.cake) {
    const c = w.map.castle, bx = SX(c.x, c.y), by = SY(c.x, c.y) + 22 * VS, n = Math.max(0, Math.min(10, w.cake)), bw = 30 * VS, bh = bw * aspect("cake");
    ctx.globalAlpha = 0.35 + Math.sin(clock * 2.4) * 0.12; ctx.drawImage(GLOW.gold, bx - bw * 1.6, by - bh * 2.6, bw * 3.2, bw * 3.2); ctx.globalAlpha = 1;
    const rows = [4, 3, 2, 1]; let k = 0;
    for (let r = 0; r < rows.length && k < n; r++) for (let i = 0; i < rows[r] && k < n; i++, k++) {
      const x0 = bx + (i - (rows[r] - 1) / 2) * bw * 0.78, y0 = by - r * bh * 0.55 + (k === n - 1 ? Math.sin(clock * 3) * 1.5 : 0);
      ctx.drawImage(ART.cake, x0 - bw / 2, y0 - bh / 2, bw, bh);
    }
  }
  if (w.shield > 0) {
    const c = w.map.castle, bx = SX(c.x, c.y), by = SY(c.x, c.y) - 28 * VS, R = 96 * VS * (1 + Math.sin(clock * 3) * 0.03);
    ctx.globalAlpha = 0.16; ctx.fillStyle = "#9fd4ff"; ctx.beginPath(); ctx.arc(bx, by, R, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.75; ctx.lineWidth = 4 * VS; ctx.strokeStyle = "#cdeeff"; ctx.stroke(); ctx.globalAlpha = 1;
  }
  const items = [];
  for (const t of w.towers) items.push({ o: t, tw: true, sx: SX(t.x, t.y), sy: SY(t.x, t.y) });
  for (const e of w.monsters) items.push({ o: e, tw: false, sx: SX(e.x, e.y), sy: SY(e.x, e.y) });
  items.sort((a, b) => a.sy - b.sy);
  for (const it of items) { if (it.tw) drawTower(it.o, it.sx, it.sy); else drawMonster(it.o, it.sx, it.sy, screenFace(it.o, it.sx)); }
  if (!SKIP.under) drawSpellUnder(k, ox, oy);
  setWorldTf(k, ox, oy);
  if (!SKIP.shots) { drawRibbons(); drawShots(w); }
  if (!SKIP.beams) { drawStandingBeams(w); drawBeams(fx); }
  if (!SKIP.bolts) drawBolts();
  if (!SKIP.gusts) drawGusts(fx);
  ctx.globalAlpha = 1;
  setScr();
  if (!DEMO && mode !== "start") {
    const c=w.map.castle, x=SX(c.x,c.y), y=SY(c.x,c.y);
    const danger=w.monsters.some(m=>!m.gone && (m.kind==="boss" || Math.hypot(m.x-c.x,m.y-c.y)<110));
    window.ZField?.guard(ctx,window.ZGrowth.partner,Math.max(25,Math.min(SCR_W()-25,x+(x>SCR_W()/2?-1:1)*52*VS)),Math.min(SCR_H()-12,y+8*VS),78*VS,clock,danger,false);
  }
  if (!SKIP.homes) for (const h of fx.homes) {
    const hx = SX(h.x, h.y), hy = SY(h.x, h.y), hf = ROT ? 1 : h.face;
    const t = h.t - h.delay;
    if (t < 0) {
      const W0 = L.MONSTERS[h.kind].w * VS;
      if (!solidBoard) drawMon(h.kind, hx, hy, W0, hf > 0, false, 1);
      if (!solidBoard) drawMon(h.kind, hx, hy, W0, hf > 0, true, 0.35 + Math.sin(clock * 14 + h.x) * 0.2);
      continue;
    }
    const W = L.MONSTERS[h.kind].w * VS, rise = t * t * 60 + t * 50, x = hx + Math.sin(t * 5) * 8 + h.vx * t, y = hy - rise, a = t < 0.55 ? 1 : Math.max(0, 1 - (t - 0.55) / 0.4);
    if (y < -SCR_H() || a <= 0) continue;
    const bs = W * 0.86 * Math.min(1, 0.5 + t * 2.5) * (1 - Math.min(0.45, t * 0.45)), see = a * (t < 0.5 ? 0.8 : 0.6);
    ctx.globalAlpha = see;
    if (solidBoard) ctx.globalAlpha = a * 0.32; if (ART.bubble) { const bh = bs * aspect("bubble"); ctx.drawImage(ART.bubble, x - bs / 2, y - bh / 2 - 4, bs, bh); } else ctx.drawImage(BUBBLE, x - bs / 2, y - bs / 2 - 4, bs, bs);
    if (!solidBoard) drawMon(h.kind, x, y, W * 0.7, hf > 0, false, see);
    ctx.globalAlpha = a * 0.5; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y - 4, bs * 0.46, 0, TAU); ctx.stroke();
    if (quality >= 0.6) { const hr = clock * 3 + h.x * 0.05; ctx.globalAlpha = a * 0.9; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(x, y - 4, bs * 0.38, hr, hr + 1.1); ctx.stroke(); } ctx.globalAlpha = a;
    if (rdt > 0 && t > 0.05 && a > 0.3 && quality >= 0.5 && rr() < rdt * 10) { if (rr() < 0.75) pa(P_SPIN, TX.miniBubble, x + (rr() - 0.5) * bs * 0.6, y + bs * 0.35, (rr() - 0.5) * 30, 20, 0.65, 7 + rr() * 9, 5, -60, 0.5, 0, 0, 0, 0.9); else pa(P_SPIN, TX.star[(h.x | 0) % 4], x + (rr() - 0.5) * bs * 0.5, y + bs * 0.3, (rr() - 0.5) * 40, 10, 0.5, 10, 3, -40, 0.5, 0, rr() * TAU, 6); }
  }
  ctx.globalAlpha = 1;
  for (const s of fx.steals) { const kk = s.t / 1.4, x = SX(s.x, s.y) + kk * 30, y = SY(s.x, s.y) - kk * 10; ctx.globalAlpha = 1 - kk; drawMon(s.kind, x, y, L.MONSTERS[s.kind].w * 0.8 * VS, true, false); cakeIconCtx(x, y - 34 * VS - kk * 20, 28 * VS); }
  ctx.globalAlpha = 1;
  for (const c of cols) {
    const kk = c.t / c.T, a = kk < 0.12 ? kk / 0.12 : 1 - (kk - 0.12) / 0.88, wv = c.w * (1 + Math.sin(clock * 30) * 0.06) * (1 - kk * 0.4);
    ctx.globalAlpha = Math.max(0, a); ctx.drawImage(c.tex, c.x - wv, c.y - 460 * VS, wv * 2, 520 * VS);
    ctx.drawImage(GLOW.white, c.x - wv * 0.4, c.y - 420 * VS, wv * 0.8, 470 * VS);
  }
  ctx.globalAlpha = 1;
  for (const g of fx.grow) {
    if (g.big) { drawBigBirth(g); continue; }
    const kk = g.t / 1.2, R = (30 + kk * 90) * VS, gx = SX(g.x, g.y), gy = SY(g.x, g.y) - 40 * VS;
    ctx.globalAlpha = (1 - kk); ctx.drawImage(LV_GLOW[g.lv - 1], gx - R, gy - 10 - R, R * 2, R * 2);
    ctx.strokeStyle = L.LV_COLORS[g.lv - 1]; ctx.lineWidth = 8 * (1 - kk) + 2; ctx.beginPath(); ctx.arc(gx, gy, R * 0.8, 0, TAU); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + kk * 2, rr = (20 + kk * 80) * VS; ctx.drawImage(STAR_LIST[i % 4], gx + Math.cos(a) * rr - 10, gy + Math.sin(a) * rr - 10, 20, 20); }
  }
  ctx.globalAlpha = 1;
  for (const s of fx.sparks) { const kk = s.t / 0.5, px = SX(s.x, s.y), py = SY(s.x, s.y); ctx.globalAlpha = 1 - kk; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + kk, r = 6 + kk * 34, sz = s.hit ? 22 : 14; ctx.drawImage(s.hit ? STAR.gold : STAR.blue, px + Math.cos(a) * r - sz / 2, py + Math.sin(a) * r - sz / 2, sz, sz); } }
  ctx.globalAlpha = 1;
  if (!SKIP.sheets) for (const f of fxList) if (!f.screen) drawFxItem(f);
  if (!SKIP.parts) parts.draw(ctx, k, ox, oy, quality < 0.6);
  if (!SKIP.comets) drawComets();
  setScr();
  drawOwl();
  drawWizard();
  ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  const quietTxt = textQuiet();
  for (const n of fx.nums) {
    if ((n.icon === "strong" || n.icon === "weak") && !quietTxt && !DEMO) {
      const kk = n.t / 0.8, nx = SX(n.x, n.y), y = SY(n.x, n.y) - 22 * Math.min(1, kk * 2), st = n.icon === "strong", s = (st ? 22 : 16) * (PHONE ? 0.9 : 1);
      ctx.globalAlpha = Math.max(0, kk < 0.6 ? 1 : (1 - kk) / 0.4); ctx.textAlign = "center";
      ctx.font = "900 " + Math.round(s) + "px " + FONT; ctx.lineWidth = 5; ctx.strokeStyle = "rgba(40,20,60,.95)"; ctx.strokeText(n.text, nx, y);
      ctx.fillStyle = st ? "#ffe066" : "#c9c3d6"; ctx.fillText(n.text, nx, y); ctx.textAlign = "left"; continue;
    }
    if (n.small || quietTxt || DEMO) continue;
    const dur = n.small ? 0.8 : 1.6, kk = n.t / dur, nx = SX(n.x, n.y) + owlDodge(SX(n.x, n.y), SY(n.x, n.y)), y = SY(n.x, n.y) - (n.small ? 26 : 50) * Math.min(1, kk * 1.6), a = kk < 0.7 ? 1 : (1 - kk) / 0.3, s = (n.small ? 16 : 30 * (kk < 0.15 ? 0.6 + kk * 2.7 : 1)) * (VS > 1.3 ? 1.15 : 1);
    ctx.globalAlpha = Math.max(0, a);
    if (n.icon === "cake") cakeIconCtx(nx - s * 0.5, y, s * 1.2); else gemIconCtx(nx - s * 0.5, y, s * 1.1);
    ctx.font = "900 " + Math.round(s) + "px " + FONT; ctx.lineWidth = n.small ? 3 : 6; ctx.strokeStyle = "rgba(40,20,80,.9)"; ctx.strokeText(n.text, nx + s * 0.2, y + 1);
    ctx.fillStyle = n.icon === "cake" ? "#ffb3cf" : "#e3c8ff"; ctx.fillText(n.text, nx + s * 0.2, y + 1);
  }
  ctx.globalAlpha = 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!SKIP.ambient) drawAmbient(w, k, ox, oy);
  if (DEMO) { ctx.fillStyle = "rgba(28,16,64,.24)"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  if (fx.storm) drawStorm(fx.storm);
  if (!SKIP.screenfx) for (const f of fxList) if (f.screen) drawFxItem(f);
  if (!SKIP.cut) drawCutIn();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (flash > 0) { ctx.fillStyle = "rgba(" + flashCol + "," + Math.min(PHONE || ROT ? 0.2 : 0.42, flash * 1.6).toFixed(2) + ")"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  if (waveFx && !SKIP.wavefx) drawWaveFx();
  if (!SKIP.bossbar) drawBossBar();
  drawCallouts();
  drawGuide();
  if (realm && hudEls.next) {
    const visibility = mode==="build" || (bannerT > 0 && mode === "play" && !quietTxt) ? "hidden" : "";
    if (hudEls.next.style.visibility !== visibility) hudEls.next.style.visibility = visibility;
  }
  if (bannerT > 0 && mode !== "over" && mode !== "cards" && !quietTxt && (!realm || (mode === "play" && !waveFx && !world.monsters.some(m=>m.kind==="boss")))) {
    const by = mode === "cards" || mode === "quiz" ? vh * 0.86 : realm && ROT ? vh * 0.885 : topRow();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let size = bannerBig ? Math.min(30, Math.max(16, Math.floor(vw * 0.9 / Math.max(1, banner.length) * 1.05))) : Math.min(21, Math.max(14, Math.floor(vw * 0.9 / Math.max(1, banner.length) * 1.05)));
    ctx.globalAlpha = Math.min(1, bannerT * 2); ctx.font = (bannerBig ? "900 " : "800 ") + size + "px " + FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    { const wide = ctx.measureText(banner).width; if (wide > vw - 24) { size = Math.max(11, size * (vw - 24) / wide); ctx.font = "800 " + size + "px " + FONT; } }
    outlined(banner, vw / 2, by, size, bannerBig ? "#ffe27a" : "#ffffff", "center", 1, bannerBig ? 900 : 800, 6);
    if (bannerKo && !window.ZIZZAN) { const ks = Math.min(18, Math.max(13, Math.floor(vw * 0.9 / Math.max(1, bannerKo.length) * 0.62))); ctx.font = "800 " + ks + "px " + FONT; outlined(bannerKo, vw / 2, by + size * 0.62 + ks * 0.75, ks, "#dff3ff", "center", 1, 800, 5); }
    ctx.globalAlpha = 1;
  }
}
const easeOutBack = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
let rdt = 0, curK = 1, curOX = 0, curOY = 0;
const WPN = {};
for (const n of ["arrow", "stone", "spear"]) { const im = new Image(); im.src = "art/wpn_" + n + ".webp"; WPN[n] = im; }
function drawShots(w) {
  for (const s of w.shots) {
    const lv = s.lv, ph = s.br === "a", vo = s.br === "b";
    const g = vo ? GLOW.volcano : ph ? GLOW.phoenix : GLOW.fire, sz = s.size * (4.2 + lv * 0.3);
    if (rdt > 0) {
      const sx = SX(s.x, s.y), sy = SY(s.x, s.y), n = lv >= 3 ? 2 : 1;
      for (let i = 0; i < n; i++) pa(P_GLOW, ph ? TX.gPink : TX.gEmber, sx + (rr() - 0.5) * 5, sy + (rr() - 0.5) * 5, (rr() - 0.5) * 30, (rr() - 0.5) * 30 - 24, 0.22 + lv * 0.04, s.size * 2.7, s.size * 0.4, 0, 0, i & 1);
      if (lv >= 3 && rr() < 0.45) pa(P_SPIN, TX.star[lv % 4], sx, sy, (rr() - 0.5) * 60, (rr() - 0.5) * 60, 0.35, 10 + lv * 2, 2, 0, 0, 0, rr() * TAU, 8);
      if (lv >= 4) { const sd = sdir(s.tx - s.x, s.ty - s.y), ph2 = clock * 26 + (s.tx | 0), off = s.size * 1.6; for (let k2 = 0; k2 < 2; k2++) { const o2 = Math.sin(ph2 + k2 * Math.PI) * off; pa(P_GLOW, k2 ? TX.gPink : TX.gGold, sx - Math.sin(sd) * o2, sy + Math.cos(sd) * o2, (rr() - 0.5) * 20, -20, 0.4, 10 + lv, 2, 0, 0, 1); } }
    }
    if (w.map.arrow) {
      const ang = Math.atan2(s.ty - s.y, s.tx - s.x), L2 = s.size * (vo ? 5.2 : 3.8), th = vo ? 5 : 3.2;
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(ang);
      if (WPN.arrow.naturalWidth) { const wd = L2 * 3, ht = wd * WPN.arrow.naturalHeight / WPN.arrow.naturalWidth; ctx.drawImage(WPN.arrow, -wd * 0.6, -ht / 2, wd, ht); ctx.restore(); continue; }
      ctx.strokeStyle = "#3e2a14"; ctx.lineWidth = th + 2.5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-L2, 0); ctx.lineTo(L2 * 0.55, 0); ctx.stroke();
      ctx.strokeStyle = "#c9944e"; ctx.lineWidth = th; ctx.beginPath(); ctx.moveTo(-L2, 0); ctx.lineTo(L2 * 0.55, 0); ctx.stroke();
      ctx.fillStyle = "#ffcf5a"; ctx.strokeStyle = "#5a3a10"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(L2, 0); ctx.lineTo(L2 * 0.45, -th * 1.9); ctx.lineTo(L2 * 0.45, th * 1.9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f4f0e6"; ctx.beginPath(); ctx.moveTo(-L2, 0); ctx.lineTo(-L2 - th * 2, -th * 2.2); ctx.lineTo(-L2 * 0.7, 0); ctx.lineTo(-L2 - th * 2, th * 2.2); ctx.closePath(); ctx.fill();
      ctx.restore(); continue;
    }
    const rs = s.size * (1.85 + (vo ? 0.6 : 0)), ang = clock * 14 + (s.tx | 0);
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(ang);
    if (WPN.stone.naturalWidth) { const d = rs * 2.6; ctx.drawImage(WPN.stone, -d / 2, -d / 2, d, d); ctx.restore(); if (lv >= 3) { ctx.strokeStyle = L.LV_COLORS[lv - 1]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, rs * 1.6, 0, TAU); ctx.stroke(); } continue; }
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(-rs + 2, -rs + 3, rs * 2, rs * 2);
    ctx.fillStyle = vo ? "#7d7a74" : "#a8a49c"; ctx.strokeStyle = "#3e3a34"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-rs, -rs, rs * 2, rs * 2, rs * 0.45) : ctx.rect(-rs, -rs, rs * 2, rs * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(-rs * 0.6, -rs * 0.6, rs * 0.7, rs * 0.45);
    ctx.restore();
    if (lv >= 3) { ctx.strokeStyle = L.LV_COLORS[lv - 1]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, rs * 1.6, 0, TAU); ctx.stroke(); }
  }
  for (const q of world.fx.pops) { const kk = q.t / 0.3; ctx.globalAlpha = 1 - kk; ctx.drawImage(GLOW.fire, q.x - 22 - kk * 16, q.y - 22 - kk * 16, 44 + kk * 32, 44 + kk * 32); }
  ctx.globalAlpha = 1;
}
const ribbons = [];
let ribbonFrame = 0;
function syncRibbons(dt) {
  if (!world) { ribbons.length = 0; return; }
  ribbonFrame++;
  for (const s of world.shots) {
    s._seen = ribbonFrame;
    if (!s._rb) { if (ribbons.length >= 30) ribbons.shift(); s._rb = { s, px: new Float32Array(10), py: new Float32Array(10), n: 0, dead: false, t: 0, lv: s.lv, br: s.br, size: s.size }; ribbons.push(s._rb); }
    const rb = s._rb;
    if (rdt > 0) { for (let i = Math.min(9, rb.n); i > 0; i--) { rb.px[i] = rb.px[i - 1]; rb.py[i] = rb.py[i - 1]; } rb.px[0] = s.x; rb.py[0] = s.y; rb.n = Math.min(10, rb.n + 1); }
  }
  for (const rb of ribbons) if (!rb.dead && rb.s._seen !== ribbonFrame) { rb.dead = true; rb.px[0] = rb.s.tx; rb.py[0] = rb.s.ty; }
  for (const rb of ribbons) if (rb.dead) rb.t += dt;
  for (let i = ribbons.length - 1; i >= 0; i--) if (ribbons[i].dead && ribbons[i].t > 0.34) ribbons.splice(i, 1);
}
const RIB_COL = () => "#d8c4a0";
function ribbonPoly(rb, wmul) {
  const n = rb.n; if (n < 2) return false;
  const W = (rb.size * 1.3 + 4) * wmul;
  ctx.beginPath();
  for (let i = 0; i < n; i++) { const j = Math.min(n - 1, i + 1), i0 = Math.max(0, i - 1), dx = rb.px[i0] - rb.px[j], dy = rb.py[i0] - rb.py[j], l = Math.hypot(dx, dy) || 1, w2 = W * (1 - i / n) * 0.5; const x = rb.px[i] - dy / l * w2, y = rb.py[i] + dx / l * w2; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  for (let i = n - 1; i >= 0; i--) { const j = Math.min(n - 1, i + 1), i0 = Math.max(0, i - 1), dx = rb.px[i0] - rb.px[j], dy = rb.py[i0] - rb.py[j], l = Math.hypot(dx, dy) || 1, w2 = W * (1 - i / n) * 0.5; ctx.lineTo(rb.px[i] + dy / l * w2, rb.py[i] - dx / l * w2); }
  ctx.closePath(); return true;
}
function drawRibbons() {
  for (const rb of ribbons) {
    const a = rb.dead ? Math.max(0, 1 - rb.t / 0.34) : 1; if (a <= 0) continue;
    if (!ribbonPoly(rb, 1)) continue;
    ctx.globalAlpha = 0.45 * a; ctx.fillStyle = RIB_COL(rb); ctx.fill();
    if (quality >= 0.6 && ribbonPoly(rb, 0.45)) { ctx.globalAlpha = 0.5 * a; ctx.fillStyle = "#f4ead6"; ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}
function drawStandingBeams(w) {
  for (const t of w.towers) {
    if (t.kind !== "light" || t.lv < 4 || !t._s) continue;
    const s = t._s, ox2 = t.x, oy2 = t.y - s.w * 0.6, L2 = s.range * 0.85, x1 = ox2 + Math.cos(t.aim) * L2, y1 = oy2 + Math.sin(t.aim) * L2;
    const pul = 0.22 + Math.sin(clock * 4 + t.id) * 0.08, wv = s.size * 0.35, col = t.branch === "b" ? "#ffd24a" : RAINBOW[((clock * 2) | 0) % 3];
    ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(ox2, oy2); ctx.lineTo(x1, y1);
    ctx.globalAlpha = pul; ctx.strokeStyle = col; ctx.lineWidth = wv * 2.2; ctx.stroke();
    ctx.globalAlpha = pul + 0.2; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(1.5, wv * 0.5); ctx.stroke();
    for (let i = 0; i < 2; i++) { const p = (clock * 0.9 + i * 0.5 + t.id * 0.13) % 1, x = ox2 + (x1 - ox2) * p, y = oy2 + (y1 - oy2) * p, r = wv * 2.2; ctx.globalAlpha = 0.8 * (1 - p); ctx.drawImage(GLOW.white, x - r, y - r, r * 2, r * 2); }
  }
  ctx.globalAlpha = 1;
}
const RAINBOW = ["#ff9ee0", "#8fe0ff", "#b8ff9a"];
function drawBeams(fx) {
  ctx.lineCap = "round";
  for (const b of fx.beams) {
    const kk = b.t / b.T, a = 1 - kk, lv = b.lv, big = b.size >= 26;
    const dx = b.x1 - b.x0, dy = b.y1 - b.y0, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    const fly = Math.min(1, kk * 3.2), hx = b.x0 + dx * fly, hy = b.y0 + dy * fly, sl = 46 + lv * 6, tx0 = hx - ux * sl, ty0 = hy - uy * sl;
    ctx.globalAlpha = a * 0.35; ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x0, b.y0); ctx.lineTo(tx0, ty0); ctx.stroke();
    if (WPN.spear.naturalWidth) { const wd = sl + 13 + lv * 1.5, ht = Math.max(6, wd * WPN.spear.naturalHeight / WPN.spear.naturalWidth) * (big ? 1.4 : 1); ctx.save(); ctx.globalAlpha = a; ctx.translate(hx, hy); ctx.rotate(Math.atan2(uy, ux)); if (lv >= 4 || big) { ctx.shadowColor = "#ffd24a"; ctx.shadowBlur = 10; } ctx.drawImage(WPN.spear, -wd * 0.85, -ht / 2, wd, ht); ctx.restore(); continue; }
    ctx.globalAlpha = a; ctx.strokeStyle = "#3b2410"; ctx.lineWidth = 5 + lv * 0.8 + (big ? 2 : 0); ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = "#a8743c"; ctx.lineWidth = 2.6 + lv * 0.6 + (big ? 1.5 : 0); ctx.stroke();
    const tl = 13 + lv * 1.5, tw = 6 + lv * 0.7, px = -uy, py = ux;
    ctx.fillStyle = lv >= 4 || big ? "#ffd24a" : "#8f8c86"; ctx.strokeStyle = "#2c2a26"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hx + ux * tl, hy + uy * tl); ctx.lineTo(hx + px * tw, hy + py * tw); ctx.lineTo(hx - px * tw, hy - py * tw); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
const BOLT_GLOW = ["#ff5a14", "#ff4a0a", "#ff3a00", "#ff2a00", "#ff1e00"], BOLT_RIM = [null, "#ffb020", "#ffb020", "#ffd040", "#ffe060"], RAINBOW5 = ["#ff3a00", "#ff7a00", "#ff3a00", "#ffb000", "#ff5a00"];
const echoes = [];
function addEcho(z) {
  if (echoes.length >= 16) echoes.shift();
  const pts = z.pts.map(p => [p[0], p[1]]);
  echoes.push({ pts, t: 0, T: 0.42, lv: z.lv, size: z.size, seed: z.seed, sky: z.lv >= 4 });
}
function boltPath(pts, seed, J, upto, forks, lv) {
  const segs = pts.length - 1;
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const x = pts[i][0], y = pts[i][1];
    if (!i) { ctx.moveTo(x, y); continue; }
    const frac = upto - (i - 1); if (frac <= 0) break;
    const px = pts[i - 1][0], py = pts[i - 1][1], dx = x - px, dy = y - py, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    const nSeg = Math.max(4, Math.min(14, Math.round(len / 13)));
    for (let s = 1; s < nSeg; s++) { if (s / nSeg > frac) break; const hsh = Math.sin(seed * 12.9898 + i * 78.233 + s * 37.719) * 43758.5453, rnd = hsh - Math.floor(hsh); const j = (s & 1 ? 1 : -1) * (0.35 + rnd * 0.65) * J; ctx.lineTo(px + dx * s / nSeg + nx * j, py + dy * s / nSeg + ny * j); }
    if (frac < 1) break;
    ctx.lineTo(x, y);
    if (forks) {
      const fa = Math.atan2(dy, dx) + Math.sin(seed * 3 + i * 1.7) * 1.3, fl = 16 + lv * 6, j2 = Math.sin(seed + i) * 7;
      ctx.lineTo(x + Math.cos(fa) * fl * 0.5 - Math.sin(fa) * j2, y + Math.sin(fa) * fl * 0.5 + Math.cos(fa) * j2); ctx.lineTo(x + Math.cos(fa) * fl, y + Math.sin(fa) * fl); ctx.moveTo(x, y);
    }
  }
}
const SKYP = [[0, 0], [0, 0]];
function drawBolts() {
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  for (const z of echoes) {
    const q = z.t / z.T, segs = z.pts.length - 1, upto = Math.min(1, z.t / 0.05) * segs;
    const fl = z.t < 0.07 ? 1 : (((z.t * 40) | 0) % 3 === 1 ? 0.35 : 0.9), a = fl * (1 - q * 0.8);
    const seed = z.seed + ((z.t * 20) | 0) * 1.37, J = 4 + z.size * 0.4, lv = z.lv;
    const glow = lv >= 5 ? RAINBOW5[((clock * 12) | 0) % 5] : BOLT_GLOW[lv - 1], rim = BOLT_RIM[lv - 1];
    const layers = (wide) => {
      ctx.lineJoin = "miter"; ctx.miterLimit = 3;
      if (quality >= 0.6) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = a * 0.35; ctx.strokeStyle = glow; ctx.lineWidth = z.size * 2.6 + 8 + wide; ctx.stroke(); ctx.globalCompositeOperation = "source-over"; }
      if (rim) { ctx.globalAlpha = a * 0.85; ctx.strokeStyle = rim; ctx.lineWidth = z.size * 1.5 + 3 + wide * 0.4; ctx.stroke(); }
      ctx.globalAlpha = a; ctx.strokeStyle = glow; ctx.lineWidth = z.size * 0.95 + 2; ctx.stroke();
      ctx.strokeStyle = "#ffe8a0"; ctx.lineWidth = Math.max(1.8, z.size * 0.42); ctx.stroke();
      ctx.lineJoin = "round";
    };
    boltPath(z.pts, seed, J, upto, lv >= 3, lv); layers(0);
    if (false && z.sky && segs >= 1) { const p = z.pts[1]; SKYP[0][0] = p[0] + 30; SKYP[0][1] = p[1] - 300; SKYP[1][0] = p[0]; SKYP[1][1] = p[1]; boltPath(SKYP, seed * 1.7, J * 1.6, Math.min(1, z.t / 0.04), false, lv); layers(4); }
    ctx.globalAlpha = a;
    for (let i = 1; i <= Math.min(segs, Math.floor(upto)); i++) { const r = z.size * 3 + 12; ctx.drawImage(GLOW.fire, z.pts[i][0] - r, z.pts[i][1] - r, r * 2, r * 2); }
  }
  ctx.globalAlpha = 1;
}
function drawGusts(fx) {
  for (const g of fx.gusts) {
    const kk = g.t / 0.4, a = 1 - kk, sw = SWIRL[g.lv - 1], sz = g.size * (2.3 + g.lv * 0.15);
    for (let i = quality >= 0.6 ? 3 : 0; i >= 0; i--) {
      const m = Math.max(0, Math.min(1, kk * 1.5) - i * 0.1), x = g.x0 + (g.x1 - g.x0) * m, y = g.y0 + (g.y1 - g.y0) * m, s2 = sz * (1 - i * 0.15);
      ctx.globalAlpha = a * (i ? 0.3 * (1 - i / 4) : 1);
      ctx.save(); ctx.translate(x, y); ctx.rotate(-clock * 12 - i); ctx.drawImage(sw, -s2 / 2, -s2 / 2, s2, s2);
      if (!i) { ctx.rotate(clock * 22); ctx.drawImage(sw, -s2 * 0.3, -s2 * 0.3, s2 * 0.6, s2 * 0.6); }
      ctx.restore();
      if (!i && g.size >= 30) { const an = Math.atan2(g.y1 - g.y0, g.x1 - g.x0); ctx.strokeStyle = "rgba(255,240,200,.9)"; ctx.lineWidth = 7 * a + 2; ctx.beginPath(); ctx.arc(x, y, sz * 0.62, an - 1.0, an + 1.0); ctx.stroke(); }
    }
  }
  ctx.globalAlpha = 1;
}
const topRow = () => HUD_SAFE + (PHONE ? 16 : 22);
const textQuiet = () => !!(spell && spell.on && spell.t < spell.T) || clock < bossFinU;
let bannerShown = false;
const textCache = new Map();
function textSprite(text, px, fill, weight, lw) {
  const key = text + "|" + px + "|" + fill + "|" + weight + "|" + lw + "|" + dpr;
  let c = textCache.get(key);
  if (!c) {
    if (textCache.size > 80) textCache.clear();
    const font = weight + " " + px + "px " + FONT, m = document.createElement("canvas").getContext("2d"); m.font = font;
    const tw = m.measureText(text).width, W = tw + lw * 2 + 4, H = px * 1.5 + lw * 2;
    c = document.createElement("canvas"); c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
    const x = c.getContext("2d"); x.scale(dpr, dpr); x.font = font; x.textBaseline = "middle"; x.lineJoin = "round";
    x.lineWidth = lw; x.strokeStyle = "rgba(30,14,70,.92)"; x.strokeText(text, lw + 2, H / 2); x.fillStyle = fill; x.fillText(text, lw + 2, H / 2);
    c._w = W; c._h = H; c._ox = lw + 2; c._tw = tw; textCache.set(key, c);
  }
  return c;
}
try { document.fonts && document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", () => textCache.clear()); } catch (_) {}
function outlined(text, x, y, px, fill, align, scale, weight, lw) {
  const c = textSprite(text, Math.round(px), fill, weight || 900, lw || 7), w = c._w * scale, h = c._h * scale;
  const left = align === "left" ? x - c._ox * scale : x - w / 2;
  ctx.drawImage(c, left, y - h / 2, w, h);
  return c._tw * scale;
}
function pillPath(x, y, w, h) { const r = h / 2; ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x + r, y + h); ctx.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); }
function drawArrow(x, y, dir, k) {
  const hl = 34 * k, hw = 30 * k, sw = 12 * k, len = 80 * k;
  ctx.drawImage(GLOW.gold, x - 70 * k, y - dir * len * 0.5 - 70 * k, 140 * k, 140 * k);
  const outline = (ox, oy) => {
    ctx.beginPath(); ctx.moveTo(x + ox, y + oy);
    ctx.lineTo(x + ox + hw, y + oy - dir * hl); ctx.lineTo(x + ox + sw, y + oy - dir * hl); ctx.lineTo(x + ox + sw, y + oy - dir * len);
    ctx.lineTo(x + ox - sw, y + oy - dir * len); ctx.lineTo(x + ox - sw, y + oy - dir * hl); ctx.lineTo(x + ox - hw, y + oy - dir * hl); ctx.closePath();
  };
  const m = ctx.getTransform(), det = m.a * m.d - m.b * m.c || 1, lx = (m.d * 3 - m.c * 6) / det, ly = (m.a * 6 - m.b * 3) / det, ln = Math.hypot(lx, ly) || 1;
  const ex = lx / ln * 6.7 * k, ey = ly / ln * 6.7 * k;
  ctx.lineJoin = "round";
  outline(ex * 2.2, ey * 2.2); ctx.fillStyle = "rgba(26,15,42,.28)"; ctx.fill();
  outline(ex, ey); ctx.lineWidth = 7 * k; ctx.strokeStyle = "#3a2500"; ctx.stroke(); ctx.fillStyle = "#b9781a"; ctx.fill();
  outline(0, 0); ctx.lineWidth = 7 * k; ctx.strokeStyle = "#3a2500"; ctx.stroke();
  const face = ctx.createLinearGradient(x - hw, 0, x + hw, 0);
  face.addColorStop(0, "#fff3b0"); face.addColorStop(0.45, "#ffe27a"); face.addColorStop(1, "#e7a93a");
  ctx.fillStyle = face; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + hw, y - dir * hl); ctx.lineTo(x, y - dir * hl); ctx.closePath();
  ctx.fillStyle = "rgba(160,92,10,.35)"; ctx.fill();
  ctx.lineWidth = 2.5 * k; ctx.strokeStyle = "#fff8d0"; ctx.beginPath(); ctx.moveTo(x - sw * 0.35, y - dir * (len - 8 * k)); ctx.lineTo(x - sw * 0.35, y - dir * (hl + 4 * k)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - hw * 0.7, y - dir * hl * 0.9); ctx.lineTo(x - 2 * k, y - dir * 6 * k); ctx.stroke();
}
const GUIDE_TEXT = __k("Tap here to build a tower!");
const GUIDE_MORE = __k("One more tower here!"), GUIDE_GEMS = __k("Gems ready! Build here!");
function guideOn() { return !!(guide && mode === "play" && world && world.towers.length === guide.n && guide.t >= guide.wait && world.pads[guide.pad] && !world.pads[guide.pad].tower); }
function drawGuide() {
  if (!guideOn() || (spell && spell.on)) return;
  const p = world.pads[guide.pad], c = toScreen(p.x, p.y), k = vh < 360 ? 0.70 : PHONE ? 0.78 : 1, a = Math.min(1, (guide.t - guide.wait) / 0.35);
  const r = Math.max(36, (PAD_R + 10) * mapS), pul = 1 + Math.sin(clock * 6) * 0.08, q = (clock * 0.9) % 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = a * 0.55; ctx.lineWidth = 7; ctx.strokeStyle = "#3a2500";
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 3, r * pul, r * 0.62 * pul, 0, 0, TAU); ctx.stroke();
  ctx.globalAlpha = a; ctx.lineWidth = 5; ctx.strokeStyle = "#ffe27a";
  ctx.beginPath(); ctx.ellipse(c.x, c.y, r * pul, r * 0.62 * pul, 0, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1.6; ctx.strokeStyle = "#fff8d0";
  ctx.beginPath(); ctx.ellipse(c.x, c.y - 1.2, r * pul, r * 0.62 * pul, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.globalAlpha = a * (1 - q); ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff";
  ctx.beginPath(); ctx.ellipse(c.x, c.y, r * (1 + q), r * 0.62 * (1 + q), 0, 0, TAU); ctx.stroke();
  ctx.globalAlpha = a;
  const yg = !!(window.TDAge && window.TDAge.get() <= 6), GT = yg ? "👆" : guide.more === 2 ? GUIDE_GEMS : guide.more ? GUIDE_MORE : GUIDE_TEXT;
  const fs = Math.round((yg ? 34 : 22) * k); ctx.font = "900 " + fs + "px " + FONT;
  const tw = ctx.measureText(GT).width + 30 * k, th = fs + 20 * k, gap = r * 0.7 + 4, len = 80 * k, bob = Math.abs(Math.sin(clock * 5)) * 16 * k;
  const reach = gap + len + 16 * k + 10 + th;
  const ks = Math.round(16 * k), sub = yg ? 0 : ks * 1.6, gx = r + 4, wide = gx + len + 10 + tw;
  if (guide.dir == null) {
    const segs = world.paths.map(pp => pp.pts.map(q => toScreen(q[0], q[1]))), RH = 20 * mapS + 8, PR = PAD_R * mapS * 1.3;
    const pads = world.pads.filter((_, i) => i !== guide.pad).map(q => toScreen(q.x, q.y));
    const hit = (x, y) => { let n = 0;
      for (const S of segs) { let on = false; for (let j = 1; j < S.length && !on; j++) { const A = S[j - 1], B = S[j], dx = B.x - A.x, dy = B.y - A.y, t = Math.max(0, Math.min(1, ((x - A.x) * dx + (y - A.y) * dy) / (dx * dx + dy * dy || 1))); on = Math.hypot(A.x + dx * t - x, A.y + dy * t - y) < RH; } if (on) { n += 1; break; } }
      for (const q of pads) if (Math.hypot(q.x - x, (q.y - y) * 1.5) < PR) { n += 3; break; }
      return n; };
    const score = (x0, y0, x1, y1, bx, by) => { let n = 0;
      const pup = guide.pup;
      if (pup) {
        const hits = (x, y, w, h) => Math.abs(pup.x - x) * 2 < pup.w + w + 8 && Math.abs(pup.y - y) * 2 < pup.h + h + 8;
        const labelX = Math.max(tw / 2 + 8, Math.min(vw - tw / 2 - 8, bx));
        if (hits(labelX, by, tw, th) || hits((x0+x1)/2, (y0+y1)/2, Math.abs(x1-x0)+12, Math.abs(y1-y0)+12)) n += 100;
      }
      for (let i = 0; i <= 8; i++) n += hit(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); for (const [ox, oy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) n += hit(bx + ox * tw / 2, by + oy * th / 2); return n; };
    const C = [];
    if (c.y - reach - sub > HUD_SAFE + 6) C.push(["u", score(c.x, c.y - gap, c.x, c.y - reach, c.x, c.y - reach + th / 2)]);
    if (c.y + reach + sub < vh - 84) C.push(["d", score(c.x, c.y + gap, c.x, c.y + reach, c.x, c.y + reach - th / 2)]);
    if (c.x - wide > 8 && c.y - th / 2 - sub > HUD_SAFE + 6) C.push(["l", score(c.x - gx, c.y, c.x - wide, c.y, c.x - wide + tw / 2, c.y)]);
    if (c.x + wide < vw - 8 && c.y - th / 2 - sub > HUD_SAFE + 6) C.push(["r", score(c.x + gx, c.y, c.x + wide, c.y, c.x + wide - tw / 2, c.y)]);
    guide.dir = C.length ? C.reduce((m, e) => (e[1] < m[1] ? e : m))[0] : (c.y - reach > HUD_SAFE + 6 ? "u" : "d");
  }
  const D = guide.dir;
  let cx, cy;
  if (D === "u" || D === "d") {
    const dir = D === "u" ? 1 : -1;
    drawArrow(c.x, c.y - dir * (gap + bob), dir, k);
    cy = c.y - dir * (gap + len + 16 * k + 10 + th / 2); cx = Math.max(tw / 2 + 8, Math.min(vw - tw / 2 - 8, c.x));
  } else {
    const sd = D === "l" ? -1 : 1, tx = c.x + sd * (gx + bob);
    ctx.save(); ctx.translate(tx, c.y); ctx.rotate(sd * Math.PI / 2); drawArrow(0, 0, 1, k); ctx.restore();
    cx = c.x + sd * (gx + len + 10 + tw / 2); cy = c.y;
  }
  pillPath(cx - tw / 2, cy - th / 2, tw, th); ctx.fillStyle = solidBoard ? "#102427f2" : "rgba(34,20,78,.94)"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#ffe2ad"; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(GT, cx, cy + 1);
  const ky = D === "d" ? cy + th / 2 + ks * 0.8 : cy - th / 2 - ks * 0.8;
  ctx.globalAlpha = 1;
  const fe = $("fact");
  if (fe && !fe.hidden && !fe.classList.contains("low")) {
    const fr = fe.getBoundingClientRect(), gTop = Math.min(c.y - r * 1.2, cy - th / 2 - ks * 1.4), gBot = Math.max(c.y + r * 0.8, cy + th / 2 + ks * 1.4);
    const gL = Math.min(c.x - r * 1.2, cx - tw / 2), gR = Math.max(c.x + r * 1.2, cx + tw / 2);
    if (fr.top < gBot && fr.bottom > gTop && fr.left < gR && fr.right > gL) { fe.classList.add("low"); fe.classList.remove("in"); void fe.offsetWidth; fe.classList.add("in"); }
  }
}
function drawCallouts() {
  bannerShown = bannerT > 0 && mode !== "over" && mode !== "cards" && mode !== "quiz" && !textQuiet();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cut = textQuiet();
  if (!cut && mode !== "paused") for (const w of hitWords) {
    const q = w.t / w.T, sc = q < 0.18 ? 0.5 + 0.7 * easeOutBack(q / 0.18) : 1.2 - 0.2 * Math.min(1, (q - 0.18) / 0.3), a = q > 0.6 ? (1 - q) / 0.4 : 1;
    const p = toScreen(w.wx, w.wy), base = Math.round((w.big ? 30 : 21) * (PHONE ? 0.85 : 1));
    ctx.globalAlpha = Math.max(0, a); outlined(w.text, p.x + w.dx, p.y - w.h * VS * mapS - 26 * q, base, w.big ? "#ff9ee0" : "#ffffff", "center", sc);
  }
  ctx.globalAlpha = 1;
  for (const c of callouts) {
    if (cut && !c.top) continue;
    const q = c.t / c.T, sc = q < 0.12 ? 0.4 + 0.6 * easeOutBack(q / 0.12) : 1, a = q > 0.75 ? (1 - q) / 0.25 : 1;
    let x, y;
    if (c.wx != null) { const p = toScreen(c.wx, c.wy); x = p.x; y = p.y - 70 * VS * mapS - c.rise * q; }
    else { x = vw / 2; y = (c.top ? topRow() + 40 : c.y != null ? c.y : vh * (portrait ? 0.24 : 0.3)) - c.rise * q; }
    const base = Math.round(c.size * (PHONE ? 0.78 : 1)), sp = textSprite(c.text, base, c.col, 900, 7);
    const hw = sp._w * sc / 2; x = Math.max(hw, Math.min(vw - hw, x)); y = Math.max(HUD_SAFE + base * sc / 2, y);
    ctx.globalAlpha = Math.max(0, a); outlined(c.text, x, y, base, c.col, "center", sc);
  }
  if ((!realm || (!waveFx && !bannerShown && !world?.monsters.some(m=>m.kind==="boss"))) && combo >= 3 && clock - comboAt < 1.8 && mode !== "over" && mode !== "quiz" && mode !== "buildquiz" && mode !== "cards" && world) {
    const a = Math.min(1, (1.8 - (clock - comboAt)) / 0.4), sc = 1 + comboPop * 0.45, base = PHONE ? 22 : 28;
    const tx = "x" + combo + __k(" combo!"), x = 14, y = topRow() + (realm && ROT ? 22 : 0) + (bannerShown && !(realm && ROT) ? (PHONE ? 30 : 36) : 0);
    ctx.globalAlpha = a;
    const tw = outlined(tx, x, y, base, combo >= 20 ? "#ff9ee0" : combo >= 10 ? "#ffd24a" : "#ffffff", "left", sc);
    if ((!realm || !PHONE) && multiText && clock - multiAt < 1.3) {
      const mq = (clock - multiAt) / 1.3;
      ctx.globalAlpha = a * (mq > 0.75 ? (1 - mq) / 0.25 : 1);
      outlined(multiText, x + tw + 12, y, PHONE ? 18 : 24, multiCol, "left", 1 + multiPop * 0.35);
    }
  }
  ctx.globalAlpha = 1;
}
function drawBigBirth(g) {
  const kk = Math.min(1, g.t / 1.8), gx = SX(g.x, g.y), gy = SY(g.x, g.y) - 40 * VS, a = kk < 0.1 ? kk / 0.1 : 1 - (kk - 0.1) / 0.9;
  const pa = Math.max(0, 1 - kk * 1.6), pw = (46 + Math.sin(clock * 30) * 4) * VS;
  if (pa > 0) { ctx.globalAlpha = pa; ctx.drawImage(GLOW.gold, gx - pw, gy - 420 * VS, pw * 2, 520 * VS); ctx.drawImage(GLOW.white, gx - pw * 0.45, gy - 380 * VS, pw * 0.9, 460 * VS); }
  const R = (40 + kk * 170) * VS;
  ctx.globalAlpha = Math.max(0, a); ctx.drawImage(LV_GLOW[1], gx - R * 1.1, gy - R * 1.1, R * 2.2, R * 2.2);
  ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = 14 * (1 - kk) + 3; ctx.beginPath(); ctx.arc(gx, gy, R, 0, TAU); ctx.stroke();
  const R2 = (20 + Math.max(0, kk - 0.15) * 200) * VS;
  ctx.strokeStyle = L.LV_COLORS[1]; ctx.lineWidth = 10 * (1 - kk) + 2; ctx.beginPath(); ctx.arc(gx, gy, R2, 0, TAU); ctx.stroke();
  for (let i = 0; i < 16; i++) { const an = i * TAU / 16 + kk * 3, rr = (24 + kk * 150) * VS * (i % 2 ? 0.75 : 1), sz = (i % 2 ? 22 : 34) * VS * (1 - kk * 0.4); ctx.drawImage(STAR_LIST[i % 4], gx + Math.cos(an) * rr - sz / 2, gy + Math.sin(an) * rr - sz / 2, sz, sz); }
  const ny = gy - 60 * VS - kk * 50 * VS, ns = Math.round(44 * VS * (kk < 0.12 ? 0.5 + kk * 4.2 : 1));
  ctx.font = "900 " + ns + "px " + FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  if (false) { ctx.lineWidth = 7; ctx.strokeStyle = "rgba(40,20,80,.95)"; ctx.strokeText(__k("Lv 2!"), gx, ny); ctx.fillStyle = "#ffe27a"; ctx.fillText(__k("Lv 2!"), gx, ny); }
  ctx.globalAlpha = 1;
}
function cakeIconCtx(x, y, s) { cakeIcon(ctx, x, y, s); }
function gemIconCtx(x, y, s) { gemIcon(ctx, x, y, s); }
const RIM = canvasOf(96, 96, y => { const g = y.createRadialGradient(48, 48, 14, 48, 48, 48); g.addColorStop(0, "rgba(18,10,30,.75)"); g.addColorStop(0.6, "rgba(18,10,30,.4)"); g.addColorStop(1, "rgba(18,10,30,0)"); y.fillStyle = g; y.fillRect(0, 0, 96, 96); });
const faceMem = new Map();
function screenFace(e, sx) {
  if (!ROT) return e.face;
  const m = faceMem.get(e.id);
  if (!m) { if (faceMem.size > 300) faceMem.clear(); faceMem.set(e.id, { x: sx, f: -1 }); return -1; }
  if (Math.abs(sx - m.x) > 0.4) { m.f = sx > m.x ? 1 : -1; m.x = sx; }
  return m.f;
}
function drawOrb(t, x, y, lv) {
    const key = t.lv + (t.branch || "");
    if (t._sk !== key) { t._sk = key; t._s = L.towerStats(t.kind, t.lv, t.branch); }
    const ch = Math.max(0, Math.min(1, 1 - t.cd / t._s.every)), oy2 = y - topOf(lv) * 0.92, pul = 1 + Math.sin(clock * 9 + t.id) * 0.08;
    const R = (12 + ch * 16 + lv * 3) * VS * pul, gtex = KIND_GLOW[t.kind];
    ctx.globalAlpha = 0.45 + ch * 0.5; ctx.drawImage(gtex, x - R, oy2 - R, R * 2, R * 2);
    if (quality >= 0.6) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.25 + ch * 0.45; ctx.drawImage(GLOW.white, x - R * 0.45, oy2 - R * 0.45, R * 0.9, R * 0.9); ctx.globalCompositeOperation = "source-over"; }
    if (ch > 0.92) { const n = lv, rr2 = R * 0.9, ss = (8 + lv * 1.5) * VS; ctx.globalAlpha = 0.95; for (let i = 0; i < n; i++) { const a = clock * 4 + i * TAU / n; ctx.drawImage(STAR_LIST[(i + lv) % 4], x + Math.cos(a) * rr2 - ss / 2, oy2 + Math.sin(a) * rr2 * 0.5 - ss / 2, ss, ss); } }
    if (ch > 0.7 && quality >= 0.6 && rr() < rdt * (8 + lv * 2)) { const a = rr() * TAU, r = (30 + lv * 3) * VS, life = 0.42; pa(P_GLOW, TX.kind[t.kind], x + Math.cos(a) * r, oy2 + Math.sin(a) * r * 0.7, -Math.cos(a) * r / life, -Math.sin(a) * r * 0.7 / life, life, 14, 5, 0, 0, 1); }
    if (lv >= 4) { const n = quality >= 0.6 ? lv - 2 : 1, orR = 38 * VS, oyc = y - topOf(lv) * 0.5, os = (lv >= 5 ? 26 : 20) * VS;
      for (let i = 0; i < n; i++) { const a = clock * 2.2 + i * TAU / n + t.id; ctx.globalAlpha = 0.9; ctx.drawImage(gtex, x + Math.cos(a) * orR - os / 2, oyc + Math.sin(a) * orR * 0.38 - os / 2, os, os); ctx.drawImage(GLOW.white, x + Math.cos(a) * orR - os * 0.2, oyc + Math.sin(a) * orR * 0.38 - os * 0.2, os * 0.4, os * 0.4); } }
    ctx.globalAlpha = 1;
}
function drawTower(t, x, y) {
  const lv = t.lv, sp = towerSprite(t.kind, lv, t.branch, mapS * dpr, false);
  { const el = L.ELEM[t.kind]; if (!solidBoard && el) { const rx = 40 * VS, ry = rx * 0.5; ctx.lineWidth = 6 * VS; ctx.strokeStyle = "#1c1026"; ctx.beginPath(); ctx.ellipse(x, y + 6, rx, ry, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 3.6 * VS; ctx.strokeStyle = L.ELEM_COLOR[el]; ctx.stroke(); } }
  if (!solidBoard && world && !SKIP.aura && quality >= 0.45) { const br2 = 1 + Math.sin(clock * 3.49 + t.id) * 0.12, aw = (56 + lv * 4) * VS * br2, ah = aw * 0.52; ctx.globalAlpha = Math.min(1, 0.8 + lv * 0.05); ctx.drawImage(AURA[t.kind], x - aw, y + 4 - ah, aw * 2, ah * 2);
    if (quality >= 0.6) { const rt = clock * 0.6 + t.id, k2 = curK, c2 = Math.cos(rt), s2 = Math.sin(rt), ringW = aw * 0.8; ctx.globalAlpha = 0.6; ctx.setTransform(c2 * k2, s2 * k2 * 0.52, -s2 * k2, c2 * k2 * 0.52, curOX + x * k2, curOY + (y + 4) * k2); ctx.drawImage(RING_DOTS[t.kind], -ringW, -ringW, ringW * 2, ringW * 2); ctx.setTransform(k2, 0, 0, k2, curOX, curOY); }
    ctx.globalAlpha = 1; }
  if (!solidBoard && lv >= 3) { const R = (34 + lv * 8 + Math.sin(clock * 3 + t.id) * 4) * VS; ctx.globalAlpha = 0.55; ctx.drawImage(LV_GLOW[lv - 1], x - R, y - 30 * VS - R, R * 2, R * 2); ctx.globalAlpha = 1; }
  if (world && E.hasteOn(world)) { ctx.globalAlpha = 0.3 + Math.sin(clock * 10) * 0.15; ctx.drawImage(GLOW.gold, x - 40 * VS, y - 60 * VS, 80 * VS, 80 * VS); ctx.globalAlpha = 1; }
  if (t.grow <= 0) t.bigGrow = false;
  const kick = t._kick != null && clock - t._kick < 0.14 ? 1 + 0.07 * (1 - (clock - t._kick) / 0.14) : 1;
  if (lv >= 4 && quality >= 0.6 && rr() < rdt * (lv - 2) * 1.2) pa(P_SPIN, TX.star[(t.id + lv) % 4], x + (rr() - 0.5) * 40 * VS, y - topOf(lv) + rr() * 30, (rr() - 0.5) * 20, -40 - rr() * 30, 0.9, 12 + lv * 2, 3, 0, 0, 0, rr() * TAU, 3, 0.9);
  const g = (t.grow > 0 ? 1 + Math.sin(t.grow * Math.PI) * (t.bigGrow ? 0.6 : 0.35) : 1) * kick;
  if (!solidBoard && g !== 1) { ctx.save(); ctx.translate(x, y); ctx.scale(g, g); ctx.drawImage(sp.c, sp.ox, sp.oy, sp.w, sp.h); ctx.restore(); }
  else if (!solidBoard) ctx.drawImage(sp.c, x + sp.ox, y + sp.oy, sp.w, sp.h);
  if (!solidBoard && world && !SKIP.orb) drawOrb(t, x, y, lv);
  let gy = y + sp.gemY;
  if (mapY + gy * mapS < HUD_SAFE) gy = y + 26 * VS;
  if (t._seenLv !== lv) { t._seenLv = lv; t._dotU = clock + 2.5; }
  const dotA = DEMO ? 0 : focusPad === t.pad || (world && world.phase === "prep") ? 1 : t._dotU > clock ? Math.min(1, (t._dotU - clock) / 0.4) : 0;
  if(solidBoard && dotA>0 && lv<L.MAX_LV){
    ctx.save();ctx.globalAlpha=dotA;ctx.translate(x,gy);
    ctx.fillStyle="#12232cf2";pillPath(-20,-8,40,16,6);ctx.fill();
    for(let n=0;n<5;n++){ctx.fillStyle=n<lv?"#ffe1a3":"#657070";ctx.fillRect(n*7-16,-3,4,6);}
    ctx.restore();
  }
  if (!solidBoard && lv < L.MAX_LV && dotA > 0) { ctx.save(); ctx.globalAlpha = dotA; ctx.translate(x, gy); ctx.scale(VS, VS); gemRow(ctx, lv, 0); ctx.restore(); }
  if (t.flash > 0) { ctx.globalAlpha = Math.min(0.8, t.flash); ctx.drawImage(GLOW.white, x - 46 * VS, y - 90 * VS, 92 * VS, 92 * VS); ctx.globalAlpha = 1; }
}
let ambKey = "", ambSun = null, ambCloud = null, ambSmoke = null, ambMote = null;
const hash01 = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function ambTex() {
  const key = canvas.width + "x" + canvas.height;
  if (ambKey === key) return; ambKey = key;
  const W = canvas.width, H = canvas.height;
  ambSun = canvasOf(W, H, (y) => { const g = y.createRadialGradient(W * 0.08, -H * 0.1, 0, W * 0.08, -H * 0.1, Math.max(W, H) * 0.95); g.addColorStop(0, "rgba(255,236,170,.30)"); g.addColorStop(0.45, "rgba(255,220,150,.10)"); g.addColorStop(1, "rgba(255,220,150,0)"); y.fillStyle = g; y.fillRect(0, 0, W, H); });
  ambCloud = canvasOf(256, 160, (y) => { y.translate(128, 80); y.scale(1.6, 1); const g = y.createRadialGradient(0, 0, 0, 0, 0, 78); g.addColorStop(0, "rgba(10,30,20,.22)"); g.addColorStop(0.6, "rgba(10,30,20,.12)"); g.addColorStop(1, "rgba(10,30,20,0)"); y.fillStyle = g; y.beginPath(); y.arc(0, 0, 78, 0, TAU); y.fill(); });
  ambSmoke = canvasOf(64, 64, (y) => { const g = y.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(235,232,225,.9)"); g.addColorStop(0.55, "rgba(215,210,205,.5)"); g.addColorStop(1, "rgba(200,195,190,0)"); y.fillStyle = g; y.fillRect(0, 0, 64, 64); });
  ambMote = glowTex("255,246,200", 32);
}
function drawAmbient(w, k, ox, oy) {
  ambTex();
  const W = canvas.width, H = canvas.height, t = clock, s = mapS * dpr, lo = quality < 0.5;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const CR = Math.max(W, H) * 0.42;
  for (let i = 0; i < 3; i++) {
    const sp = (10 + i * 4) * dpr, span = W + CR * 3.2, cx = ((t * sp + i * span / 3) % span) - CR * 1.6, cy = H * (0.18 + i * 0.32) + Math.sin(t * 0.05 + i) * H * 0.05;
    ctx.drawImage(ambCloud, cx - CR * 1.6, cy - CR, CR * 3.2, CR * 2);
  }
  const A = !ROT && w.map.ambient;
  if (A) {
    ctx.setTransform(k, 0, 0, k, ox, oy);
    for (const [fx0, fy0] of A.smoke || []) {
      for (let i = 0; i < 7; i++) {
        const ph = (t * 0.28 + i / 7) % 1, r = 7 + ph * 22, x = fx0 + Math.sin(ph * 5 + i) * 6 + ph * 18, y = fy0 - ph * 95;
        ctx.globalAlpha = 0.5 * Math.sin(ph * Math.PI) * (1 - ph * 0.4); ctx.drawImage(ambSmoke, x - r, y - r, r * 2, r * 2);
      }
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < (lo ? 3 : 6); i++) {
        const ph = (t * 0.9 + hash01(i) ) % 1, x = fx0 + (hash01(i + 9) - 0.5) * 16 + Math.sin(t * 6 + i) * 4, y = fy0 + 10 - ph * 60, r = 4 * (1 - ph) + 1;
        ctx.globalAlpha = 1 - ph; ctx.fillStyle = ph < 0.4 ? "#ffe08a" : "#ff8a3a"; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    }
    const R = A.river;
    if (R) {
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < (lo ? 6 : 12); i++) {
        const u = hash01(i * 3.1), v = (hash01(i * 7.7) - 0.5) * 50, x = R[0][0] + (R[1][0] - R[0][0]) * u + v * 0.55, y = R[0][1] + (R[1][1] - R[0][1]) * u - v * 0.8;
        const tw = Math.max(0, Math.sin(t * (1.6 + hash01(i) * 1.5) + i * 2.3)); if (tw < 0.2) continue;
        const r = 6 * tw; ctx.globalAlpha = tw * 0.9; ctx.fillStyle = "#ffffff";
        ctx.fillRect(x - r, y - 0.8, r * 2, 1.6); ctx.fillRect(x - 0.8, y - r * 0.7, 1.6, r * 1.4);
      }
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.85 + Math.sin(t * 0.4) * 0.15; ctx.drawImage(ambSun, 0, 0);
  const nm = lo ? 10 : 22;
  for (let i = 0; i < nm; i++) {
    const sp = (8 + hash01(i + 40) * 14) * dpr, y = H + 20 - ((t * sp + hash01(i + 1) * (H + 40)) % (H + 40)), x = hash01(i + 70) * W + Math.sin(t * 0.6 + i) * 30 * dpr;
    const r = (3 + hash01(i + 5) * 4) * s, tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.3 + i));
    ctx.globalAlpha = tw * 0.8; ctx.drawImage(ambMote, x - r, y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = "source-over";
  const LC = ["#7cc94e", "#5fae3c", "#e8a33a", "#d9742e", "#9bd65a"];
  for (let i = 0; i < (lo ? 4 : 8); i++) {
    const per = 9 + hash01(i + 20) * 7, ph = ((t / per) + hash01(i + 30)) % 1, x = -40 * dpr + ph * (W + 80 * dpr) + Math.sin(ph * 9 + i) * 30 * dpr, y = (hash01(i + 50) * 0.6 - 0.1) * H + ph * H * 0.55;
    const sz = (5 + hash01(i) * 3) * s, rot = t * (2 + hash01(i + 3) * 2) + i, flip = Math.cos(t * 3 + i);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, Math.max(0.2, Math.abs(flip)));
    ctx.globalAlpha = 0.9; ctx.fillStyle = LC[i % LC.length]; ctx.beginPath(); ctx.ellipse(0, 0, sz, sz * 0.45, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = "rgba(40,60,20,.5)"; ctx.lineWidth = Math.max(1, sz * 0.12); ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.lineTo(sz, 0); ctx.stroke(); ctx.restore();
  }
  const bp = t % 20, dur = 8;
  if (bp < dur) {
    const q = bp / dur, dir = Math.floor(t / 20) % 2 ? -1 : 1, bx = dir > 0 ? -120 * dpr + q * (W + 240 * dpr) : W + 120 * dpr - q * (W + 240 * dpr), by = H * 0.16 + Math.sin(q * 3) * 20 * dpr;
    const flock = [[0, 0], [-34, 18], [-34, -16], [-66, 32], [-62, -30]];
    for (const pass of [1, 0]) for (let i = 0; i < flock.length; i++) {
      const [fx, fy] = flock[i], x = bx + fx * dir * s, y = by + fy * s + Math.sin(t * 3 + i) * 3 * s, flap = Math.sin(t * 11 + i * 1.7), wsz = 14 * s;
      const X = pass ? x : x + 30 * s, Y = pass ? y : y + H * 0.28;
      ctx.globalAlpha = pass ? 0.95 : 0.18; ctx.strokeStyle = pass ? "#3b2a1e" : "#0a1a08"; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(X - wsz, Y - flap * wsz * 0.6); ctx.quadraticCurveTo(X - wsz * 0.4, Y - wsz * 0.3, X, Y); ctx.quadraticCurveTo(X + wsz * 0.4, Y - wsz * 0.3, X + wsz, Y - flap * wsz * 0.6); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}
let bossShown = 0, bossTrail = 1;
function drawBossBar() {
  const b = world && world.monsters.find(e => e.kind === "boss" && e.hp > 0);
  if (waveFx && waveFx.boss) {
    const a = 0.35 * Math.abs(Math.sin(waveFx.t * 7)) * (1 - waveFx.t / 1.9);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineWidth = 26 * dpr; ctx.strokeStyle = "rgba(230,20,40," + a.toFixed(3) + ")"; ctx.strokeRect(0, 0, canvas.width, canvas.height);
  }
  if (!b || mode === "over") { bossShown = Math.max(0, bossShown - (rdt || 0) * 4); bossTrail = 1; if (bossShown <= 0) return; }
  else bossShown = Math.min(1, bossShown + (rdt || 0) * 3);
  const r = b ? Math.max(0, b.hp / b.max) : 0;
  bossTrail = r > bossTrail ? r : bossTrail - Math.min(bossTrail - r, (rdt || 0) * 0.35);
  const W = Math.min(vw * 0.62, 520), H = PHONE ? 16 : 20, x = vw / 2 - W / 2, y = topRow() + (PHONE ? 14 : 20) - (1 - bossShown) * 30;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = bossShown;
  ctx.fillStyle = "rgba(20,8,30,.75)"; rrect(x - 4, y - 4, W + 8, H + 8, (H + 8) / 2); ctx.fill();
  ctx.fillStyle = "#3a0d18"; rrect(x, y, W, H, H / 2); ctx.fill();
  if (bossTrail > r) { ctx.fillStyle = "#fff4d0"; rrect(x, y, W * bossTrail, H, H / 2); ctx.fill(); }
  if (r > 0) { const g = ctx.createLinearGradient(0, y, 0, y + H); g.addColorStop(0, "#ff8a8a"); g.addColorStop(0.5, "#e8243c"); g.addColorStop(1, "#a80e24"); ctx.fillStyle = g; rrect(x, y, Math.max(H, W * r), H, H / 2); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.3)"; rrect(x + 4, y + 2, Math.max(0, W * r - 8), H * 0.3, H * 0.15); ctx.fill(); }
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,.8)"; rrect(x, y, W, H, H / 2); ctx.stroke();
  const fs = PHONE ? 13 : 16; ctx.font = "900 " + fs + "px " + FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.strokeStyle = "#3a0d18"; const nm = "👑 " + L.MONSTERS.boss.name;
  ctx.strokeText(nm, vw / 2, y + H / 2 + 1); ctx.fillStyle = "#ffe27a"; ctx.fillText(nm, vw / 2, y + H / 2 + 1);
  ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function drawWaveFx() {
  const f = waveFx; f.t += rdt || 0; const T = realm ? 1.18 : 1.9;
  if (f.t >= T || mode === "over") { waveFx = null; return; }
  const q = f.t, ein = Math.min(1, q / 0.35), back = 1 + 2.7 * Math.pow(ein - 1, 3) + 1.7 * Math.pow(ein - 1, 2);
  const out = q > T - 0.35 ? (q - (T - 0.35)) / 0.35 : 0, sc = (RM ? 1 : back) * (1 + out * 0.15), a = 1 - out;
  const big = Math.min(vw, vh), fs = Math.round(Math.min(64, big * 0.11)), sub = f.boss ? __k("BOSS!") : (world ? world.wave + " / " + (L.WAVES ? L.WAVES : 8) : "");
  const cx = vw / 2, cy = vh * 0.36, txt = __k("WAVE ") + f.n, bw = fs * 5.4, bh = fs * 1.5;
  ctx.setTransform(dpr * sc, 0, 0, dpr * sc, cx * dpr * (1 - sc), cy * dpr * (1 - sc)); ctx.globalAlpha = a;
  const tail = (dir) => { ctx.fillStyle = f.boss ? "#7a1020" : "#8a4a10"; ctx.beginPath(); const x0 = cx + dir * bw * 0.42, x1 = cx + dir * bw * 0.62; ctx.moveTo(x0, cy - bh * 0.32 + 10); ctx.lineTo(x1, cy - bh * 0.32 + 10); ctx.lineTo(x1 - dir * bh * 0.25, cy + 10 + bh * 0.05); ctx.lineTo(x1, cy + bh * 0.42 + 10); ctx.lineTo(x0, cy + bh * 0.42 + 10); ctx.closePath(); ctx.fill(); };
  tail(-1); tail(1);
  const g = ctx.createLinearGradient(0, cy - bh / 2, 0, cy + bh / 2);
  if (f.boss) { g.addColorStop(0, "#ff7a7a"); g.addColorStop(0.5, "#e2283c"); g.addColorStop(1, "#9a1024"); } else { g.addColorStop(0, "#ffe9a0"); g.addColorStop(0.5, "#ffb52e"); g.addColorStop(1, "#d97a0a"); }
  ctx.fillStyle = "rgba(0,0,0,.3)"; rrect(cx - bw / 2, cy - bh / 2 + 6, bw, bh, bh * 0.3); ctx.fill();
  ctx.fillStyle = g; rrect(cx - bw / 2, cy - bh / 2, bw, bh, bh * 0.3); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.28)"; rrect(cx - bw / 2 + 8, cy - bh / 2 + 5, bw - 16, bh * 0.32, bh * 0.16); ctx.fill();
  const sx = cx - bw / 2 + ((q * 1.4) % 1.4) / 1.4 * bw * 1.4 - bw * 0.2;
  ctx.save(); rrect(cx - bw / 2, cy - bh / 2, bw, bh, bh * 0.3); ctx.clip(); ctx.globalAlpha = a * 0.45; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(sx, cy - bh / 2); ctx.lineTo(sx + fs * 0.5, cy - bh / 2); ctx.lineTo(sx + fs * 0.1, cy + bh / 2); ctx.lineTo(sx - fs * 0.4, cy + bh / 2); ctx.closePath(); ctx.fill(); ctx.restore(); ctx.globalAlpha = a;
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "900 " + fs + "px " + FONT;
  ctx.lineWidth = Math.max(4, fs * 0.14); ctx.lineJoin = "round"; ctx.strokeStyle = f.boss ? "#4a0610" : "#5a2e04"; ctx.strokeText(txt, cx, cy + 2);
  ctx.fillStyle = "#ffffff"; ctx.fillText(txt, cx, cy + 2);
  if (f.boss) { ctx.font = "900 " + Math.round(fs * 0.42) + "px " + FONT; ctx.lineWidth = 5; ctx.strokeStyle = "#4a0610"; ctx.strokeText(sub, cx, cy + bh * 0.78); ctx.fillStyle = "#ffe27a"; ctx.fillText(sub, cx, cy + bh * 0.78); }
  ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawMonster(e, ex, ey, face) {
  const out = Math.max(0, (e.s - (49 - e.path.pts[0][0]) + 14) / 26);   // small inside the portal, never invisible: towers can already hit it
  const lag = realm ? Math.max(0, 44 - e.path.pts[0][0] - e.s) : 0; if (ROT) ey += lag; else ex += lag;   // wait inside the portal, not above it
    const M = L.MONSTERS[e.kind], hidden = e.hidden && e.revealT <= 0, bob = M.fly ? Math.sin(e.t * 8) * 4 : Math.abs(Math.sin(e.t * 6)) * -3;
  const y = M.fly ? ey + bob - 18 : ey + M.r * 0.7 + bob, foot = !M.fly;
  if (!solidBoard && !M.fly) { ctx.fillStyle = "rgba(30,20,40,.34)"; ctx.beginPath(); ctx.ellipse(ex, ey + M.r * 0.6, M.r * 1.15 * VS, M.r * 0.4 * VS, 0, 0, TAU); ctx.fill(); }
  const alpha = hidden ? 0.16 : e.kind === "ghost" ? 0.85 : 1;
  if (!solidBoard && e.el && !hidden) { const rx = M.r * 1.2 * VS, ry = M.r * 0.46 * VS, ry0 = M.fly ? ey + 14 : ey + M.r * 0.6; ctx.lineWidth = 4 * VS; ctx.strokeStyle = "#1c1026"; ctx.beginPath(); ctx.ellipse(ex, ry0, rx, ry, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 2.6 * VS; ctx.strokeStyle = L.ELEM_COLOR[e.el]; ctx.stroke(); }
  const MW = M.w * VS * (e.kind === "boss" ? 1 : e.buddy ? 1.12 : realm ? 1.42 : 1.3) * Math.min(1, 0.45 + out * 0.55) * (e.kind === "boss" ? 1 : 1 - Math.min(1, Math.max(0, world.monsters.length - 5) / 9) * 0.26);   // 12-23 a crowd is drawn smaller, so each thief can be told apart
  if (e.fl > 0) { if (!e._flS) { e._flS = true; e._hitT = clock; if (!DEMO && !hidden && !(e._wT > clock - 0.35)) { e._wT = clock; hitWord(e.x, e.y, M.r * 1.4 + 22, false); ringAt(ex, y - M.r * 0.5 * VS, TX.cWhite, 6, (M.r + 18) * VS, 0.2, 3); } } } else e._flS = false;
  const hk = e._hitT != null ? (clock - e._hitT) / 0.22 : 9;
  if (hk < 1 && !hidden && !SKIP.squash) { const c2 = Math.cos(hk * Math.PI * 1.5) * (1 - hk); SQX = 1 + 0.3 * c2; SQY = 1 - 0.26 * c2; ex -= face * 12 * VS * Math.sin(Math.min(1, hk * 2.2) * Math.PI) * (1 - hk); }
  const MWd = realm && e.kind==="slime" ? MW*.84 : MW;
  MONFRAME = e.freezeT > 0 ? 0 : Math.floor(e.t * (M.fly ? 10 : 5 + (e.sp || M.speed) / 12)) % 4;
  if (!solidBoard && !hidden && RIM && quality >= 0.45) { ctx.globalAlpha = 0.5; const rw = MWd * 0.62; ctx.drawImage(RIM, ex - rw, (foot ? y - MWd * aspectOf(e.kind) * 0.5 : y) - rw, rw * 2, rw * 2); ctx.globalAlpha = 1; }
  if (!solidBoard || hidden) drawMon(e.kind, ex, y, MWd, face > 0, false, alpha, foot);
  if (!solidBoard && e.fl > 0 && !hidden && clock - (e._hitT || 0) < 0.09) drawMon(e.kind, ex, y, MWd, face > 0, true, 0.5, foot);
  if (!hidden && rdt > 0 && !SKIP.dust) {
    if (!M.fly && quality >= 0.6 && e.freezeT <= 0 && clock > (e._dustT || 0)) { e._dustT = clock + 0.42 + rr() * 0.12; pa(P_GLOW, TX.gDust, ex + (rr() - 0.5) * M.r, ey + M.r * 0.55, (rr() - 0.5) * 24, -12 - rr() * 10, 0.38, 8, 16, 0, 1, 0, 0, 0, 0.55); }
    if (e._hk && clock - e._hitT < 0.8 && rr() < rdt * 6) pa(P_GLOW, e._hk, ex + (rr() - 0.5) * MW * 0.4, y - MW * 0.4, (rr() - 0.5) * 20, -30 - rr() * 20, 0.5, 10, 3, 0, 0, 1);
  }
  const cy = foot ? y - MW * aspectOf(e.kind) * 0.5 : y, T = !solidBoard && (eraMon(e.kind) !== e.kind || !realm?.actor(e.kind, 0, false)) && TINT[eraMon(e.kind)];
  if (!hidden && !SKIP.status) {
    if (T && e._burnU > clock && quality >= 0.6) { drawMonSrc(T.fire, ex, y, MWd, face > 0, 0.12 + Math.sin(clock * 24 + e.id) * 0.05, foot); if (rr() < rdt * 9) pa(P_GLOW, TX.gFire, ex + (rr() - 0.5) * MW * 0.5, cy + (rr() - 0.3) * MW * 0.4, (rr() - 0.5) * 20, -50 - rr() * 40, 0.45, 14, 3, 0, 0, 1); }
    if (e.freezeT > 0) {
      if (T) drawMonSrc(T.ice, ex, y, MWd, face > 0, 0.55, foot);
      if (!e._fz) { e._fz = true; spinBurst(ex, cy, QN(6), TX.shard, 140, 18, 0.45); glowAt(ex, cy, TX.gIce, 20, MW * 1.8, 0.3); once("freeze", 200, () => synth.freeze()); }
      ctx.globalAlpha = 0.9;
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.3, r = MW * 0.42, s = MW * (0.34 + (i & 1) * 0.12); ctx.drawImage(SHARD_IMG, ex + Math.cos(a) * r - s / 2, cy + Math.sin(a) * r * 0.8 - s / 2, s, s); }
      ctx.globalAlpha = 1;
    } else {
      e._fz = false;
      if (e.slowT > 0) {
        if (T && quality >= 0.6) drawMonSrc(T.ice, ex, y, MWd, face > 0, 0.22, foot);
        for (let i = 0; i < 3; i++) { const a = clock * 4 + i * 2.1, s = 12 * VS; ctx.drawImage(FLAKE_IMG, ex + Math.cos(a) * M.r * VS - s / 2, ey + 4 + Math.sin(a) * M.r * 0.35 - s / 2, s, s); }
      }
    }
    if (e._zapU > clock) {
      if (T && ((clock * 30) | 0) % 2) drawMonSrc(T.zap, ex, y, MWd, face > 0, 0.16, foot);
      ctx.strokeStyle = "#fff6a0"; ctx.lineWidth = 2.5; ctx.beginPath();
      for (let i = 0; i < 2; i++) { const a = clock * 20 + i * 3 + e.id, r = MW * 0.45; ctx.moveTo(ex + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.lineTo(ex + Math.cos(a + 0.5) * r * 0.7 + 4, cy + Math.sin(a + 0.5) * r * 0.7); ctx.lineTo(ex + Math.cos(a + 0.9) * r, cy + Math.sin(a + 0.9) * r); }
      ctx.stroke();
    }
    if (e._pushU > clock) {
      const d = e._pdir || 0, k2 = (e._pushU - clock) / 0.4; ctx.strokeStyle = "rgba(235,255,240," + (0.9 * k2).toFixed(2) + ")"; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath();
      for (let i = -1; i <= 1; i++) { const px = ex - Math.sin(d) * i * MW * 0.28, py = cy + Math.cos(d) * i * MW * 0.28, back = MW * (0.45 + (i & 1) * 0.15); ctx.moveTo(px - Math.cos(d) * back, py - Math.sin(d) * back); ctx.lineTo(px - Math.cos(d) * (back + MW * 0.5), py - Math.sin(d) * (back + MW * 0.5)); }
      ctx.stroke();
    }
    if (!solidBoard && e._litU > clock) drawMon(e.kind, ex, y, MWd, face > 0, true, 0.2 * (e._litU - clock) / 0.25, foot);
  }
  SQX = 1; SQY = 1; MONFRAME = 0;
  if (e.hp < e.max && !hidden) {
    const bw = e.kind === "boss" ? 90 * VS : Math.max(26, MW * 0.6), by = cy - MW * aspectOf(e.kind) * 0.5 - 10;
    ctx.fillStyle = "rgba(30,20,60,.6)"; ctx.fillRect(ex - bw / 2, by, bw, e.kind === "boss" ? 9 : 5);
    ctx.fillStyle = e.kind === "boss" ? "#ff8fd0" : "#b0f0a0"; ctx.fillRect(ex - bw / 2, by, bw * Math.max(0, e.hp / e.max), e.kind === "boss" ? 9 : 5);
  }
}function drawWizard() {
  const c = world.map.castle, art = kidArtName(world.kid), up = wandT > 0 ? Math.min(1, wandT) : 0;
  const x = SX(c.x, c.y) + (realm?.ready ? (ROT ? 68 : -69) : 0), y = SY(c.x, c.y) - (realm?.ready ? 20 : 62) - up * 14 + Math.sin(clock * 2) * 1.5;
  const ZA = !!window.ZIZZAN;
  if (ZA) {
    const bob = Math.sin(clock * 2) * 1.5, hh = ART[art] ? 22 * VS * aspect(art) : 24, fy = y - bob + up * 14 + hh, dir = ROT ? 1 : -1;
    const br = RM ? 0 : Math.sin(clock * 2.2) * 0.022, act = Math.max(up, typeof trauma === "number" ? Math.min(1, trauma) : 0), GR = hh * 2.3;
    ctx.globalAlpha = 0.62 + act * 0.25; ctx.drawImage(GLOW.gold, x - GR, fy - hh * 1.25 - GR, GR * 2, GR * 2);
    ctx.globalAlpha = 1; ctx.fillStyle = "rgba(20,12,30,.36)"; ctx.beginPath(); ctx.ellipse(x, fy + 1, hh * 0.72 * (1 - up * 0.2), hh * 0.17, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(x + (RM ? 0 : dir * act * 3), fy); if (!RM) ctx.rotate(dir * act * 0.07);
    ctx.scale(1.2 * (1 - br * 0.6), 1.2 * (1 + br)); ctx.translate(-x, -fy - bob);
  }
  if (up > 0) { const R = 50 + Math.sin(clock * 12) * 6; ctx.globalAlpha = up; ctx.drawImage(GLOW.purple, x - R, y - R, R * 2, R * 2); ctx.globalAlpha = 1; }
  ctx.strokeStyle = "#7a5638"; ctx.lineWidth = 4; ctx.lineCap = "round";
  const wa = -0.5 - up * 0.9, wx = x + 12, wy = y;
  ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(wa) * 34, wy + Math.sin(wa) * 34); ctx.stroke();
  ctx.drawImage(up > 0 ? STAR.gold : STAR.pink, wx + Math.cos(wa) * 34 - 11, wy + Math.sin(wa) * 34 - 11, 22, 22);
  if (guide && (guide.dir == null || guide.pup?.painted !== !!ART[art])) {
    const m = ctx.getTransform(), painted = !!ART[art];
    const w = painted ? 44 * VS : 28, h = painted ? w * aspect(art) : 60, cy = painted ? y : y - 6;
    guide.pup = { painted, x: (m.a * x + m.c * cy + m.e) / dpr, y: (m.b * x + m.d * cy + m.f) / dpr,
      w: (Math.abs(m.a) * w + Math.abs(m.c) * h) / dpr, h: (Math.abs(m.b) * w + Math.abs(m.d) * h) / dpr };
    guide.dir = null;
  }
  if (ART[art]) { const w = 44 * VS, h = w * aspect(art), ZW = window.ZIZZAN && window.ZIZZAN.wear;
    if (ZW) ZW(ctx, ART[art], x - w / 2, y - h / 2, w, h, "back", art);
    ctx.drawImage(ART[art], x - w / 2, y - h / 2, w, h);
    if (ZW) ZW(ctx, ART[art], x - w / 2, y - h / 2, w, h, "front", art); }
  else {
    ctx.fillStyle = PILOT_COLOR[world.kid]; ctx.beginPath(); ctx.ellipse(x, y + 8, 14, 16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#ffe0c2"; ctx.beginPath(); ctx.arc(x, y - 6, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = PILOT_COLOR[world.kid]; ctx.beginPath(); ctx.moveTo(x - 14, y - 10); ctx.lineTo(x + 14, y - 10); ctx.lineTo(x + 2, y - 36); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2a1c50"; ctx.beginPath(); ctx.arc(x - 3, y - 6, 1.8, 0, TAU); ctx.arc(x + 4, y - 6, 1.8, 0, TAU); ctx.fill();
  }
  if (ZA) ctx.restore();
}
function owlDodge(x, y) {
  const o = world && world.owl; if (!o) return 0;
  const wp = E.owlPos(o), bx = SX(wp.x, wp.y) + 30, by = SY(wp.x, wp.y) - 29;
  return Math.abs(x - bx) < 80 && Math.abs(y - 30 - by) < 70 ? (x < bx ? -90 : 60) : 0;
}
function drawOwl() {
  const o = world.owl; if (!o) return;
  const wp = E.owlPos(o), p = { x: SX(wp.x, wp.y), y: SY(wp.x, wp.y) }, flap = Math.sin(clock * 9), s = Math.max(66 * VS, 76 / mapS);
  const fade = o.life - o.t < 1.5 ? (o.life - o.t) / 1.5 : Math.min(1, o.t / 0.5);
  ctx.globalAlpha = fade * (wandT > 0 ? 0.3 : 1);
  const R = s * (1.1 + Math.sin(clock * 5) * 0.1);
  ctx.drawImage(GLOW.owl, p.x - R, p.y - R, R * 2, R * 2);
  if (ART.owl) { const h = s * aspect("owl"); ctx.save(); ctx.translate(p.x, p.y); if (o.dir < 0 && !ROT) ctx.scale(-1, 1); ctx.scale(1, 1 + flap * 0.06); ctx.drawImage(ART.owl, -s / 2, -h / 2, s, h); ctx.restore(); }
  else {
    ctx.fillStyle = "#a07850"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 20, 24, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(p.x - 16, p.y - 4); ctx.lineTo(p.x - 44, p.y - 10 - flap * 14); ctx.lineTo(p.x - 18, p.y + 12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(p.x + 16, p.y - 4); ctx.lineTo(p.x + 44, p.y - 10 - flap * 14); ctx.lineTo(p.x + 18, p.y + 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(p.x - 8, p.y - 8, 7, 0, TAU); ctx.arc(p.x + 8, p.y - 8, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = "#2a1c50"; ctx.beginPath(); ctx.arc(p.x - 8, p.y - 8, 3, 0, TAU); ctx.arc(p.x + 8, p.y - 8, 3, 0, TAU); ctx.fill();
    ctx.fillStyle = "#fff6e0"; ctx.fillRect(p.x - 12, p.y + 8, 24, 16);
  }
  ctx.fillStyle = "#ffe27a"; ctx.beginPath(); ctx.arc(p.x + 30, p.y - 30, 15, 0, TAU); ctx.fill(); ctx.strokeStyle = "#7a4ad0"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#5a2fb0"; ctx.font = "900 22px " + FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", p.x + 30, p.y - 29);
  ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 46, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - o.t / o.life)); ctx.stroke();
  ctx.globalAlpha = 1;
}
function drawStorm(st) {
  const kk = st.t / st.T, k = mapS * dpr, cx = mapX * dpr + SX(st.x, st.y) * k, cy = mapY * dpr + SY(st.x, st.y) * k;
  const W = canvas.width, H = canvas.height, a = kk < 0.15 ? kk / 0.15 : 1 - (kk - 0.15) / 0.85;
  ctx.globalAlpha = Math.max(0, a) * (st.big ? 0.32 : 0.16); ctx.fillStyle = st.big ? "#7a4ad0" : "#a0d8ff"; ctx.fillRect(0, 0, W, H);
  const R = Math.hypot(W, H) * kk * 1.1;
  ctx.globalAlpha = Math.max(0, 1 - kk); ctx.strokeStyle = st.big ? "#ffe27a" : "#ffffff"; ctx.lineWidth = (st.big ? 40 : 18) * (1 - kk) + 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  if (st.big) { ctx.strokeStyle = "#ff9ee0"; ctx.lineWidth = 16 * (1 - kk) + 1; ctx.beginPath(); ctx.arc(cx, cy, R * 0.75, 0, TAU); ctx.stroke(); }
  const n = st.big ? 46 : 18, base = Math.min(W, H);
  ctx.globalAlpha = Math.max(0, a);
  for (let i = 0; i < n; i++) {
    const ang = i * 2.399 + st.t * (2 + (i % 3)), rr = base * (0.12 + ((i * 37) % 100) / 100 * 0.62) * (0.4 + kk * 0.8);
    const x = W / 2 + Math.cos(ang) * rr * 1.3, y = H / 2 + Math.sin(ang) * rr, sz = (14 + (i % 4) * 8) * dpr * (st.big ? 1.2 : 0.8);
    ctx.drawImage(STAR_LIST[i % 4], x - sz / 2, y - sz / 2, sz, sz);
  }
  ctx.globalAlpha = 1;
}
let last = performance.now(), lastUpdateMs = 0, lastRenderMs = 0, frozen = false;
function ui(dt) {
  clock += dt; rdt = mode === "paused" ? 0 : dt; if (bannerT > 0) bannerT -= dt; if (flash > 0) flash -= dt; if (wandT > 0) wandT -= dt;
  trauma = trauma > 0.001 ? trauma * Math.exp(-dt * 4.5) - dt * 0.15 : 0; if (trauma < 0) trauma = 0;
  if (hitStop > 0) hitStop -= dt; if (slowT > 0) slowT -= dt; zoomP *= Math.exp(-dt * 5); if (zoomP < 0.001) zoomP = 0;
  if (comboPop > 0) comboPop = Math.max(0, comboPop - dt * 5); if (multiPop > 0) multiPop = Math.max(0, multiPop - dt * 6);
  if (mode !== "paused") {
    parts.update(dt);
    if (parts.arrived) { parts.arrived = 0; once("gemTing", 45, () => synth.smp("gem", 0.3) || synth.tone(1568 * (1 + rr() * 0.06), 2093, 0.08, "sine", 0.03)); bumpChip("gems"); }
    for (const c of cols) c.t += dt; for (let i = cols.length - 1; i >= 0; i--) if (cols[i].t >= cols[i].T) cols.splice(i, 1);
    for (const d of decals) d.t += dt; while (decals.length && decals[0].t >= decals[0].T) decals.shift();
    for (const z of echoes) z.t += dt; while (echoes.length && echoes[0].t >= echoes[0].T) echoes.shift();
    syncRibbons(dt);
    for (const c of callouts) c.t += dt; while (callouts.length && callouts[0].t >= callouts[0].T) callouts.shift();
    for (const w of hitWords) w.t += dt; while (hitWords.length && hitWords[0].t >= hitWords[0].T) hitWords.shift();
    for (let i = sched.length - 1; i >= 0; i--) if (clock >= sched[i].at) { const f = sched[i].fn; sched.splice(i, 1); if (world) f(); }
    updateSpell(dt);
    if (cardTrail) { const r = cardTrail.getBoundingClientRect(); if (r.width) { const sx = (r.left + r.width / 2 - mapX) / mapS, sy = (r.top + r.height / 2 - mapY) / mapS; glowAt(sx, sy, TX.gGold, 30, 90, 0.3, 1, 0.8); pa(P_SPIN, TX.star[(clock * 30 | 0) % 4], sx, sy, (rr() - 0.5) * 80, (rr() - 0.5) * 80, 0.5, 22, 6, 0, 1, 0, rr() * TAU, 6); } }
  }
  if (mode === "reward" && rewardNext && world && (!spell || !spell.on || spell.t >= spell.T)) { rewardNext = null; startResume(); }
  if (fxList.length) { for (const f of fxList) f.t += dt; fxList = fxList.filter(f => f.t < f.dur); }
  if (world && mode !== "play" && mode !== "paused" && mode !== "over" && mode !== "start") {
    if (!flowing()) E.stepFx(world, dt);
    for (const t of world.towers) { if (t.grow > 0) t.grow -= dt * 1.6; if (t.flash > 0) t.flash -= dt; }
  }
  pupTick(dt);
  if (mode === "resume") { resumeT -= dt; if (resumeT <= 0) { E.resumeAfter(world); mode = "play"; last = performance.now(); } }
}
const ivBuf = new Float32Array(30); let ivN = 0, ivSum = 0, lastNow = 0, qCool = 0, fastAcc = 0;
function tuneQuality(now) {
  const iv = now - lastNow; lastNow = now;
  if (frozen || document.hidden || iv > 200 || iv <= 0) return;
  const i = ivN++ % 30; ivSum += iv - ivBuf[i]; ivBuf[i] = iv;
  if (ivN < 30) return;
  const avg = ivSum / 30;
  if (qCool > 0) qCool -= iv / 1000;
  if (avg > 20 && qCool <= 0 && quality > 0.35) { quality = Math.max(0.35, quality * 0.7); qCool = 0.5; fastAcc = 0; pcap = Math.round((PHONE ? PCAP_PHONE : PCAP_DESK) * quality); }
  else if (avg < 17.5) { fastAcc += iv / 1000; if (fastAcc > 6 && quality < 1) { quality = Math.min(1, quality + 0.1); fastAcc = 0; pcap = Math.round((PHONE ? PCAP_PHONE : PCAP_DESK) * quality); } }
  else fastAcc = 0;
}
let bumpAt = 0;
function bumpChip(id) { const now = performance.now(); if (now - bumpAt < 90) return; bumpAt = now; const el = $(id) && $(id).parentElement; if (!el) return; el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
function frame(now) {
  tuneQuality(now);
  if (ac && window.ZScore) {
    const live = soundOn && !DEMO && world && mode !== "paused" && mode !== "start" && mode !== "over";
    const boss = live && world.monsters.some(e => e.kind === "boss" && !e.gone && e.hp > 0);
    window.ZScore.cue(ac, live ? (boss ? "boss" : "main") : "", mode === "play" ? 1 : .32);
  }
  const dt = frozen ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  ui(dt);
  const t0 = performance.now();
  if (mode === "play" && world && !document.hidden && !frozen) update(dt);
  else if (flowing() && !document.hidden && !frozen) flowUpdate(dt);
  else if (mode === "start" && DEMO && world && !document.hidden && !frozen) demoStep(dt);
  const t1 = performance.now();
  if (mode !== "start" || $("start").hidden) render();
  lastUpdateMs = t1 - t0; lastRenderMs = performance.now() - t1;
  requestAnimationFrame(frame);
}
const pilotBox = $("pilots"), mapBox = $("maps");
function pickPilot(i) {
  if (!(i >= 0 && i < L.PILOTS.length)) return;
  pilot = i; try { localStorage.setItem(L.WIZ_KEY, String(i)); } catch (_) {}
  if (GameQuiz) GameQuiz.setKid(L.PILOTS[i].kid);
  [...pilotBox.children].forEach((c, k) => c.setAttribute("aria-pressed", String(k === i)));
  if (DEMO && world) world.kid = i;
  paintBest();
}
L.PILOTS.forEach((p, i) => {
  const b = document.createElement("button"); b.type = "button"; b.className = "pilot"; b.setAttribute("aria-pressed", String(i === pilot));
  const img = document.createElement("img"); img.className = "face"; img.alt = ""; img.draggable = false; img.src = "art/" + p.art + ".webp?v=1";
  img.onerror = () => { const hat = document.createElement("i"); hat.className = "hat"; hat.style.background = p.color; img.replaceWith(hat); };
  const name = document.createElement("span"); name.textContent = p.name;
  b.append(img, name);
  b.addEventListener("click", () => { pickPilot(i); sfx.tap(); });
  pilotBox.appendChild(b);
});
function paintMaps() {
  const restoreMap = mapBox.contains(document.activeElement);
  mapBox.innerHTML = "";
  const open = L.openMapsOf(save);
  for (const m of L.MAPS) {
    if (!open.includes(m.id)) continue;
    const st = save.maps[m.id].stars;
    const b = document.createElement("button"); b.type = "button"; b.className = "zone"; b.setAttribute("aria-pressed", String(m.id === mapId));
    b.innerHTML = m.name + "<small>" + "★".repeat(st) + "☆".repeat(3 - st) + "</small>";
    b.addEventListener("click", () => {
      const changed = mapId !== m.id;
      mapId = m.id; save.map = m.id; L.setEra(mapId); writeSave(); paintMaps(); paintChips(); paintEras(); paintFaces(); sfx.tap(); bgKey = "";
      if (changed && mode === "start") startDemo();
    });
    mapBox.appendChild(b);
    if (restoreMap && m.id === mapId) b.focus({preventScroll:true});
  }
  const next = L.MAPS.find(m => !open.includes(m.id)), stars = L.MAPS.reduce((n, m) => n + save.maps[m.id].stars, 0);
  $("nextMap").textContent = __k("Stars ") + stars + "/" + L.MAPS.length * 3 + __k(" · Maps open ") + open.length + "/" + L.MAPS.length + (next ? __k(" · Next ‘") + next.name + "’: " + (next.after ? __k("★★★ or 3 wins in ") + L.mapOf(next.after).name : __k("win ") + plural(next.need - save.wins, __k("more time"))) : "");
}
function paintBest() {
  const b = save.best[L.PILOTS[pilot].kid];
  $("bestLine").textContent = b && b.runs ? L.PILOTS[pilot].name + __k("'s best · Farthest wave ") + b.wave + __k(" · Most answers in one game ") + b.solved : "";
}
const mapChip = $("mapChip"), goalChip = $("goalChip"), dexChip = $("dexBtn");
function dexCount() {
  let n = 0, all = 0;
  for (const k of L.MONSTER_IDS) { all++; if (save.monsters[k]) n++; }
  for (const k of L.TOWER_IDS) { all += 3; if (save.towers[k]) n++; if (save.branches[k + ":a"]) n++; if (save.branches[k + ":b"]) n++; }
  return { n, all };
}
function paintChips() {
  const m = L.mapOf(mapId), st = save.maps[mapId].stars, d = dexCount();
  mapChip.innerHTML = "<span>" + m.name + '</span><span class="st">' + "★".repeat(st) + '<i class="st0">' + "☆".repeat(3 - st) + '</i></span><span class="cv">▼</span>';
  mapChip.setAttribute("aria-label", __k("Map: ") + m.name + ", " + plural(st, "star") + __k(" · Tap to pick another map"));
  dexChip.innerHTML = __k("Collection <b>") + d.n + "/" + d.all + "</b>";
  const next = L.BADGES.find(g => save.solved < g.need), got = L.BADGES.filter(g => save.solved >= g.need).length;
  goalChip.innerHTML = '<i class="ic ic-gem"></i>' + (next ? plural(next.need - save.solved, __k("question")) + __k(" to badge") : __k("Badges ") + got + "/" + L.BADGES.length);
  goalChip.hidden = !!window.ZIZZAN;
  goalChip.setAttribute("aria-label", __k("Magic badges: ") + got + (next ? (window.__TD_KO ? " · 문제 " + (next.need - save.solved) + "개 더 풀면 " + next.name : __k(" · Answer ") + plural(next.need - save.solved, __k("more question")) + __k(" for ") + next.name) : ""));
}
function toggleDrawer(chip, id) {
  const el = $(id), open = el.hidden;
  ["mapDrawer", "goalDrawer"].forEach(k => { $(k).hidden = true; });
  [mapChip, goalChip].forEach(c => c.setAttribute("aria-expanded", "false"));
  el.hidden = !open; chip.setAttribute("aria-expanded", String(open));
  sfx.tap();
}
mapChip.addEventListener("click", () => toggleDrawer(mapChip, "mapDrawer"));
goalChip.addEventListener("click", () => toggleDrawer(goalChip, "goalDrawer"));
function paintStart() {
  if (!L.openMapsOf(save).includes(mapId)) mapId = "stone";
  L.setEra(mapId);
  paintMaps(); paintBest(); paintChips(); paintEras(); paintFaces();
  const open = L.BADGES.filter(g => save.solved >= g.need), next = L.BADGES.find(g => save.solved < g.need);
  $("badgeLine").textContent = (open.length ? __k("Magic badges: ") + open.map(g => g.name).join(" · ") : "") + (next ? (open.length ? " / " : "") + (window.__TD_KO ? "문제 " + (next.need - save.solved) + "개 더 풀면 ‘" + next.name + "’" : __k("Answer ") + plural(next.need - save.solved, __k("more question")) + " for ‘" + next.name + "’") : "");
}
function paintDex() {
  const g1 = $("dexMon"); g1.innerHTML = "";
  for (const k of L.MONSTER_IDS) {
    const n = save.monsters[k] || 0, box = document.createElement("div");
    box.className = "friend" + (n ? "" : __k(" locked"));
    const c = document.createElement("canvas"); c.width = c.height = 96; const x = c.getContext("2d");
    if (n) { const src = monSprite(k); const h = 80 * src.height / src.width; x.drawImage(src, 8, 48 - h / 2, 80, h); }
    else { x.fillStyle = "rgba(255,255,255,.3)"; x.font = "900 48px " + FONT; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("?", 48, 50); }
    const name = document.createElement("div"); name.textContent = n ? L.MONSTERS[k].name : "???";
    const cnt = document.createElement("span"); cnt.textContent = n ? n + __k(" sent home") : __k("Not met yet");
    box.append(c, name, cnt); g1.appendChild(box);
  }
  const g2 = $("dexTow"); g2.innerHTML = "";
  for (const k of L.TOWER_IDS) {
    const T = L.TOWERS[k], used = save.towers[k] || 0, box = document.createElement("div");
    box.className = "friend" + (used ? "" : __k(" locked"));
    const ic = iconFor({ kind: k, lv: 1 }, 96, 112);
    const name = document.createElement("div"); name.textContent = T.name;
    const br = document.createElement("span");
    br.textContent = ["a", "b"].map(b => save.branches[k + ":" + b] ? T.branches[b].name : "???").join(" · ");
    box.append(ic, name, br); g2.appendChild(box);
  }
  $("dexNote").textContent = __k("Family answers: ") + save.solved + __k(" · Wins: ") + save.wins;
}
$("dexBtn").addEventListener("click", () => { paintDex(); $("start").hidden = true; $("dex").hidden = false; });
$("dexClose").addEventListener("click", () => { $("dex").hidden = true; $("start").hidden = false; });
$("startBtn").addEventListener("click", () => {
  if (!window.ZTDCoach?.intro(() => begin())) begin();
  else if (window.requestIdleCallback) window.requestIdleCallback(() => {
    if (!$("zHow") || document.hidden || mode !== "start" || !DEMO || realm?.ready || world?.map.id !== mapId) return;
    if (!ART[(ROT ? "bgp_" : "bg_") + mapId]) return;
    fillGround(mapX * dpr, mapY * dpr, mapS * dpr, true);
  });
});
$("againBtn").addEventListener("click", () => begin());
$("menuBtn").addEventListener("click", toMenu);
$("pauseBtn").addEventListener("click", () => { if (mode === "play") pause(); else if (mode === "paused") unpause(); });
$("resumeBtn").addEventListener("click", unpause);
$("quitBtn").addEventListener("click", toMenu);
$("goBtn").addEventListener("click", () => { if (world && mode === "play") {
  sfx.tap();
  if (world.hold && !world.towers.length) { say(ZTDRoads.words.tower, true, ""); return; }
  if (world.hold) { guide = null; if (coach) coach.tip = 0; stopMove(); }
  E.startWaveNow(world);
} });
const fastBtn = $("fastBtn");
function paintFast() { fastBtn.setAttribute("aria-pressed", String(speed === 2)); fastBtn.textContent = speed === 2 ? "×2" : "▶▶"; }
fastBtn.addEventListener("click", () => { speed = speed === 2 ? 1 : 2; paintFast(); sfx.tap(); });
const soundBtn = $("sound");
function paintSound() { soundBtn.setAttribute("aria-pressed", String(soundOn)); soundBtn.textContent = soundOn ? "♪" : "♪×"; }
soundBtn.addEventListener("click", () => { soundOn = !soundOn; if (soundOn) audio(); try { localStorage.setItem(L.SOUND_KEY, soundOn ? "1" : "0"); } catch (_) {} paintSound(); });
paintSound();
paintStart();
addEventListener("resize", resize);
addEventListener("orientationchange", () => setTimeout(resize, 150));
if (window.visualViewport) visualViewport.addEventListener("resize", () => { if (visualViewport.scale <= 1.01) resize(); });
resize();
startDemo();
handleHash(location.hash);
if (QA) {
  const tapMapPx = (x, y) => { const p = toScreen(x, y); return { clientX: p.x, clientY: p.y }; };
  window.__towers = {
    begin, toMenu, pause, unpause, tapAt: (x, y) => (world && mode === "play" ? tapAt(x, y) : null), tapMapPx,
    tapClient: (cx, cy) => { if (!world || mode !== "play") return null; const p = toMap(cx, cy); return tapAt(p.x, p.y); },
    padScreen: i => (world ? toScreen(world.pads[i].x, world.pads[i].y) : null), focusPad: () => focusPad, guidePad: () => (guide ? guide.pad : -1),
    tick: (dt = 1 / 60, n = 1) => { for (let i = 0; i < n && mode === "play"; i++) update(dt); },
    step: (dt = 1 / 60, n = 1) => { for (let i = 0; i < n; i++) { ui(dt); if (mode === "play") update(dt); render(); } },
    get s() { if (DEMO) return { mode, pilot, map: mapId, demo: true, monsters: world ? world.monsters.length : 0, towers: world ? world.towers.map(t => t.kind + t.lv + "@" + t.pad) : [] }; return world ? { mode, t: +world.t.toFixed(2), wave: world.wave, phase: world.phase, cake: world.cake, gems: world.gems, monsters: world.monsters.length, shots: world.shots.length, towers: world.towers.map(t => t.kind + t.lv + (t.branch || "") + "@" + t.pad), owl: !!world.owl, sent: world.sent, solved: world.solved, streak: world.streak, blasts: world.blasts, cards: world.cards, quizTowers: world.quizTowers, prepT: +world.prepT.toFixed(2), waveT: +world.waveT.toFixed(2), pending: world.pending, over: world.over, rescueUsed: world.rescueUsed, pilot, map: mapId, speed, haste: E.hasteOn(world) } : { mode, pilot, map: mapId }; },
    get save() { return save; },
    world: () => world, E, L,
    build: (pad, kind) => { const t = world && E.build(world, pad, kind); hudKey = ""; hud(); return !!t; },
    setLevel: (pad, lv, branch = "a") => { const t = world && E.towerOf(world, pad); if (!t) return false; t.lv = lv; t.branch = lv >= 3 ? branch : null; return true; },
    owlTap: () => { if (world && world.owl && mode === "play") { E.tapOwl(world); openQuiz(); return true; } return false; },
    owlHere: () => { if (world) { world.owl = { x: 0, y: L.OWL_Y, dir: 1, t: L.OWL_LIFE * 0.45, life: L.OWL_LIFE }; } return world && E.owlPos(world.owl); },
    spawn: (kind, n = 1, path = null) => { for (let i = 0; i < n; i++) { const e = E.spawnMonster(world, kind, path); if (e) { e.s = Math.random() * e.path.len * 0.8; } } },
    gems: n => { if (world) { world.gems = n; hudKey = ""; hud(); } },
    cake: n => { if (world) { world.cake = n; hudKey = ""; hud(); } },
    setWave: n => { if (world) { world.wave = n; world.phase = "prep"; world.prepT = 0.01; } },
    win: () => { if (world) { world.wave = L.WAVES; world.phase = "wave"; world.queue = []; world.monsters = []; hud(); } },
    setPilot: pickPilot, cards: () => cardsShown, quiz: () => (GameQuiz ? GameQuiz.peek() : null),
    answer: () => { const q = GameQuiz && GameQuiz.peek(); return q && q.kind === "ask" ? q.answer : null; },
    guard: () => { if (guard) return { panel: guard.panel.id, armIn: Math.round(guard.armAt - performance.now()) }; const q = GameQuiz && GameQuiz.peek(); return q ? { panel: "quiz", armIn: q.armIn } : null; },
    pick: i => { if (!guard) return false; const b = guard.buttons[i]; if (!b || b.disabled) return false; guard.onPick(b, i); return true; },
    noQuiz: () => { GameQuiz = null; },
    hasQuiz: () => !!GameQuiz,
    buildAsk: () => (buildAsk ? { pad: buildAsk.pad, kind: buildAsk.kind, wrong: buildAsk.wrong, done: buildAsk.done, back: !backBtn.hidden } : null),
    cancelBuild: () => cancelBuildQuiz(),
    freeTower: (on = true) => { if (world) world.freeTower = on; },
    grow: () => (world ? world.fx.grow.map(g => ({ lv: g.lv, big: !!g.big, t: +g.t.toFixed(2) })) : []),
    openGrow: pad => { if (world && mode === "play") openGrow(pad); return cardsShown; },
    freeze: (on = true) => { frozen = on; },
    blast: (firstTry = true) => (world ? rewardBlast(firstTry) : null),
    timing: () => ({ update: lastUpdateMs, render: lastRenderMs }),
    bench: (n = 60) => { const t0 = performance.now(); let up = 0, rd = 0, mx = 0; for (let i = 0; i < n; i++) { const a = performance.now(); if (mode === "play") update(1 / 60); const b = performance.now(); render(); const c = performance.now(); up += b - a; rd += c - b; mx = Math.max(mx, c - a); } return { frames: n, updateMs: +(up / n).toFixed(2), renderMs: +(rd / n).toFixed(2), totalMs: +((performance.now() - t0) / n).toFixed(2), maxMs: +mx.toFixed(2) }; },
    fxCount: () => fxList.length, fxLoaded: () => Object.keys(FX).concat(Object.keys(FXI)),
    juice: () => ({ particles: parts.count, pcap, quality, fx: fxList.length, trauma: +trauma.toFixed(2), hitStop: +Math.max(0, hitStop).toFixed(2), slowT: +Math.max(0, slowT).toFixed(2), combo, callouts: callouts.map(c => c.text), spell: spell ? { t: +spell.t.toFixed(2), on: spell.on, T: spell.T, targets: spell.targets.length, done: spell.targets.filter(g => g.done).length } : null, comets: comets.length, echoes: echoes.length, ribbons: ribbons.length, decals: decals.length }),
    setQuality: q => { quality = q; pcap = Math.round((PHONE ? PCAP_PHONE : PCAP_DESK) * quality); },
    skipSpell: () => skipSpell(), skip: (k, on = true) => { SKIP[k] = on; return SKIP; }, fxList: () => fxList.map(f => f.name + ":" + Math.round(f.size)),
    snap: (scale = 1) => { const c = document.createElement("canvas"); c.width = Math.round(canvas.width * scale); c.height = Math.round(canvas.height * scale); c.getContext("2d").drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.85); },
    demo: () => DEMO, startDemo,
    guide: () => (guide ? { pad: guide.pad, t: +guide.t.toFixed(2), wait: guide.wait, on: guideOn() } : null),
    buildFirst: () => $("build").classList.contains("first"),
    share: { card: () => lastCard, streak: () => streak, gate: () => openShareGate(), open: () => openShare(), hash: h => handleHash(h), shield: () => S.normalizeShield(lsGet(S.SHIELD_KEY)), panel: () => (fam.hidden ? null : fam.dataset.kind) },
    art: () => Object.keys(ART), view: () => ({ vw, vh, mapS, mapX, mapY, dpr, portrait }),
  };
}
requestAnimationFrame(frame);
