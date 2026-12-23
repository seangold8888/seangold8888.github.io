import { L } from "./i18n.js?v=my0h71fy";
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const easeOut = k => 1 - (1 - k) * (1 - k) * (1 - k);
const easeBack = k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
let REDUCED = false;
let REDUCED_OS = false, REDUCED_USER = false;
try { const mq = matchMedia("(prefers-reduced-motion: reduce)"); REDUCED_OS = REDUCED = mq.matches; mq.addEventListener && mq.addEventListener("change", e => { REDUCED_OS = e.matches; REDUCED = REDUCED_OS || REDUCED_USER; }); } catch (_) {}
export const reduced = () => REDUCED;
export function setReduced(v) { REDUCED_USER = !!v; REDUCED = REDUCED_OS || REDUCED_USER; }
export const reducedNow = () => REDUCED;
export const CAPS = { particles: 220, sheets: 30, rings: 24, lines: 26, wind: 11 };
let ctx = null, FW = 360, FH = 640;
export function init(c) { ctx = c; }
export function setField(w, h) { FW = w; FH = h; }
function cv(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; }
function hexA(hex, a) {
  if (hex[0] !== "#") return hex;
  const n = parseInt(hex.length === 4 ? hex.slice(1).split("").map(c => c + c).join("") : hex.slice(1, 7), 16);
  return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")";
}
const glowCache = {};
export function glow(color) {
  let g = glowCache[color]; if (g) return g;
  g = glowCache[color] = cv(64, 64, (x) => {
    const r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.22, color); r.addColorStop(0.5, hexA(color, 0.45)); r.addColorStop(1, hexA(color, 0));
    x.fillStyle = r; x.fillRect(0, 0, 64, 64);
  });
  return g;
}
const tailCache = {};
export function tail(color) {
  let t = tailCache[color]; if (t) return t;
  t = tailCache[color] = cv(16, 80, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 80);
    g.addColorStop(0, hexA(color, 0.75)); g.addColorStop(0.45, hexA(color, 0.35)); g.addColorStop(1, hexA(color, 0));
    x.fillStyle = g; x.beginPath(); x.moveTo(1, 0); x.lineTo(15, 0); x.lineTo(9, 80); x.lineTo(7, 80); x.closePath(); x.fill();
    const w = x.createLinearGradient(0, 0, 0, 40); w.addColorStop(0, "rgba(255,255,255,.95)"); w.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = w; x.fillRect(6.5, 0, 3, 40);
  });
  return t;
}
const capCache = {};
export function capsule(color) {
  let c = capCache[color]; if (c) return c;
  c = capCache[color] = cv(32, 56, (x) => {
    const rr = (cx, cy, w, h) => { x.beginPath(); x.moveTo(cx - w / 2, cy - h / 2 + w / 2); x.arc(cx, cy - h / 2 + w / 2, w / 2, Math.PI, 0); x.lineTo(cx + w / 2, cy + h / 2 - w / 2); x.arc(cx, cy + h / 2 - w / 2, w / 2, 0, Math.PI); x.closePath(); x.fill(); };
    x.fillStyle = hexA(color, 0.42); rr(16, 28, 26, 52);
    x.fillStyle = hexA(color, 0.92); rr(16, 26, 15, 36);
    x.fillStyle = "#ffffff"; rr(16, 23, 8, 24);
  });
  return c;
}
const bulCache = {};
export function bullet(color, tl) {
  const key = color + tl; let b = bulCache[key]; if (b) return b;
  b = bulCache[key] = cv(32, 56 + tl, (x) => { x.globalAlpha = 0.9; x.drawImage(tail(color), 8, 36, 16, tl); x.globalAlpha = 1; x.drawImage(capsule(color), 0, 0, 32, 56); });
  return b;
}
const gemCache = {};
function gemTex(color) { let g = gemCache[color]; if (g) return g; g = gemCache[color] = cv(48, 48, (x) => { x.drawImage(glow(color), 0, 0, 48, 48); x.drawImage(starTex(color), 12, 12, 24, 24); }); return g; }
const starCache = {};
function starTex(color) {
  let s = starCache[color]; if (s) return s;
  s = starCache[color] = cv(32, 32, (x) => {
    x.fillStyle = color; x.strokeStyle = "rgba(255,255,255,.95)"; x.lineWidth = 2.5; x.lineJoin = "round"; x.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14; x.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r); }
    x.closePath(); x.stroke(); x.fill();
  });
  return s;
}
const heartPath = (x, s) => { x.beginPath(); x.moveTo(s * 0.5, s * 0.86); x.bezierCurveTo(s * 0.06, s * 0.56, s * 0.12, s * 0.12, s * 0.5, s * 0.33); x.bezierCurveTo(s * 0.88, s * 0.12, s * 0.94, s * 0.56, s * 0.5, s * 0.86); x.closePath(); };
const heartTex = cv(32, 32, (x) => { heartPath(x, 32); x.fillStyle = "#ff3f9a"; x.strokeStyle = "#fff"; x.lineWidth = 2.5; x.stroke(); x.fill(); x.fillStyle = "rgba(255,255,255,.6)"; x.beginPath(); x.arc(11, 13, 3, 0, TAU); x.fill(); });
const bigHeart = cv(220, 220, (x) => {
  const g = x.createRadialGradient(110, 110, 10, 110, 110, 110); g.addColorStop(0, "rgba(255,170,215,.9)"); g.addColorStop(1, "rgba(255,80,170,0)");
  x.fillStyle = g; x.fillRect(0, 0, 220, 220);
  x.save(); x.translate(30, 30); heartPath(x, 160);
  const f = x.createLinearGradient(0, 20, 0, 150); f.addColorStop(0, "#ffd0ea"); f.addColorStop(0.5, "#ff5fb0"); f.addColorStop(1, "#d81b7e");
  x.fillStyle = f; x.lineWidth = 9; x.strokeStyle = "#ffffff"; x.stroke(); x.fill();
  x.fillStyle = "rgba(255,255,255,.7)"; x.beginPath(); x.ellipse(52, 52, 16, 24, -0.6, 0, TAU); x.fill();
  x.restore();
});
const puffCache = {};
function puffOf(color) {
  let p = puffCache[color]; if (p) return p;
  p = puffCache[color] = cv(64, 64, (x) => { const r = x.createRadialGradient(32, 30, 4, 32, 32, 30); r.addColorStop(0, hexA(color, 1)); r.addColorStop(0.6, hexA(color, 0.7)); r.addColorStop(1, hexA(color, 0)); x.fillStyle = r; x.beginPath(); x.arc(32, 32, 30, 0, TAU); x.fill(); });
  return p;
}
const flareTex = cv(64, 64, (x) => {
  const dia = (w, h) => { x.beginPath(); x.moveTo(32 - w, 32); x.lineTo(32, 32 - h); x.lineTo(32 + w, 32); x.lineTo(32, 32 + h); x.closePath(); };
  x.lineJoin = "round"; x.strokeStyle = "rgba(255,136,0,.9)"; x.lineWidth = 2; x.fillStyle = "#ffffff";
  dia(31, 4); x.stroke(); x.fill(); dia(4, 31); x.stroke(); x.fill();
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 12); g.addColorStop(0, "#fff"); g.addColorStop(1, "rgba(255,240,180,0)"); x.fillStyle = g; x.fillRect(16, 16, 32, 32);
});
const diaTex = { w: cv(10, 10, (x) => { x.fillStyle = "#ffffff"; x.beginPath(); x.moveTo(5, 0); x.lineTo(10, 5); x.lineTo(5, 10); x.lineTo(0, 5); x.fill(); }), g: cv(10, 10, (x) => { x.fillStyle = "#ffd166"; x.beginPath(); x.moveTo(5, 0); x.lineTo(10, 5); x.lineTo(5, 10); x.lineTo(0, 5); x.fill(); }) };
const burstTex = cv(160, 160, (x) => {
  x.translate(80, 80);
  for (let i = 0; i < 12; i++) { x.rotate(TAU / 12); const g = x.createLinearGradient(0, 0, 0, -78); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.5, "rgba(255,226,120,.55)"); g.addColorStop(1, "rgba(255,200,80,0)"); x.fillStyle = g; x.beginPath(); x.moveTo(-(i % 2 ? 4 : 7), 0); x.lineTo(0, i % 2 ? -60 : -78); x.lineTo(i % 2 ? 4 : 7, 0); x.fill(); }
  const c = x.createRadialGradient(0, 0, 0, 0, 0, 22); c.addColorStop(0, "#fff"); c.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = c; x.beginPath(); x.arc(0, 0, 22, 0, TAU); x.fill();
});
const plateTex = cv(64, 64, (x) => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(34,8,62,.5)"); r.addColorStop(0.6, "rgba(34,8,62,.3)"); r.addColorStop(1, "rgba(34,8,62,0)"); x.fillStyle = r; x.fillRect(0, 0, 64, 64); });
export const plate = plateTex;
const stripTex = cv(32, 4, (x) => { const g = x.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, "rgba(30,8,60,0)"); g.addColorStop(0.5, "rgba(30,8,60,.42)"); g.addColorStop(1, "rgba(30,8,60,0)"); x.fillStyle = g; x.fillRect(0, 0, 32, 4); });
export const darkStrip = stripTex;
function cone(color, a) { return cv(32, 64, (x) => { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, hexA(color, a)); g.addColorStop(0.7, hexA(color, a * 0.6)); g.addColorStop(1, hexA(color, 0)); x.fillStyle = g; x.beginPath(); x.moveTo(2, 8); x.quadraticCurveTo(2, 0, 16, 0); x.quadraticCurveTo(30, 0, 30, 8); x.quadraticCurveTo(26, 34, 16, 64); x.quadraticCurveTo(6, 34, 2, 8); x.fill(); }); }
const PLUME = [cone("#ff5500", 0.55), cone("#ffcc00", 0.9), cone("#ffffff", 1)];
const cloudTex = cv(220, 110, (x) => {
  x.fillStyle = "rgba(255,255,255,1)";
  for (const [cx, cy, r] of [[60, 70, 36], [105, 52, 46], [152, 66, 38], [185, 78, 24], [32, 82, 22], [110, 84, 34]]) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
});
function dRing(stroke) { return cv(48, 48, (x) => { const g = x.createRadialGradient(24, 24, 9, 24, 24, 23); g.addColorStop(0, "rgba(255,0,51,0)"); g.addColorStop(0.6, "rgba(255,0,51,.32)"); g.addColorStop(1, "rgba(255,0,51,0)"); x.fillStyle = g; x.fillRect(0, 0, 48, 48); x.strokeStyle = stroke; x.lineWidth = 4; x.beginPath(); x.arc(24, 24, 14, 0, TAU); x.stroke(); }); }
const DANGER = [dRing("#ff0033"), dRing("rgba(25,10,40,.95)")];
export const dangerRing = DANGER[0];
export function drawDanger(x, y, r) { const s = r * (2.1 + Math.sin(clockR * 12) * 0.12); ctx.drawImage(DANGER[Math.floor(clockR * 6) & 1], x - s / 2, y - s / 2, s, s); }
const edgeTex = cv(64, 4, (x) => { const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.4, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 4); });
const edgeTint = {};
function edgeOf(color) { let e = edgeTint[color]; if (e) return e; e = edgeTint[color] = cv(64, 4, (x) => { x.drawImage(edgeTex, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, 64, 4); }); return e; }
const hudFade = cv(4, 64, (x) => { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, "rgba(10,14,48,.62)"); g.addColorStop(0.65, "rgba(10,14,48,.3)"); g.addColorStop(1, "rgba(10,14,48,0)"); x.fillStyle = g; x.fillRect(0, 0, 4, 64); });
const SHEET = {}, SHEET_NAMES = ["boom", "hit", "zap", "swing", "flame", "stomp"];
function keyBlack(im) {
  try {
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
    const x = c.getContext("2d"); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const a = Math.max(p[i], p[i + 1], p[i + 2]);
      if (a < 8) { p[i + 3] = 0; continue; }
      const k = 255 / a; p[i] = Math.min(255, p[i] * k); p[i + 1] = Math.min(255, p[i + 1] * k); p[i + 2] = Math.min(255, p[i + 2] * k); p[i + 3] = a;
    }
    x.putImageData(d, 0, 0);
    return c;
  } catch (_) { return null; }
}
export function loadSheets(base, v) {
  SHEET_NAMES.forEach((n, i) => {
    const im = new Image();
    im.onload = () => setTimeout(() => { const c = keyBlack(im); if (c) SHEET[n] = { c, cell: c.width / 4 }; }, 30 + i * 40);
    im.src = base + "fx_" + n + ".webp?v=" + v;
  });
}
export const sheetsReady = () => Object.keys(SHEET).length;
const P = [];
for (let i = 0; i < CAPS.particles; i++) P.push({ on: false, type: 0, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, grow: 0, color: "#fff", drag: 0, grav: 0 });
let pCount = 0;
const T_GLOW = 0, T_STREAK = 1, T_PUFF = 2, T_STAR = 3, T_GEM = 4, T_HEART = 5, T_DIA = 6, T_FLARE = 7, T_IN = 8;
let freeHint = 0;
function part(type, x, y, vx, vy, life, size, color) {
  if (pCount >= capP()) return null;
  for (let n = 0; n < P.length; n++) {
    const i = (freeHint + n) % P.length, p = P[i]; if (p.on) continue;
    freeHint = i + 1;
    p.on = true; p.type = type; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = p.max = life; p.size = size; p.grow = 0; p.color = color; p.drag = 0; p.grav = 0;
    pCount++; return p;
  }
  return null;
}
const SH = []; for (let i = 0; i < CAPS.sheets; i++) SH.push({ on: false, name: "", x: 0, y: 0, w: 0, h: 0, t: 0, dur: 0.4, rot: 0, alpha: 1, plate: 0 });
function sheet(name, x, y, size, dur = 0.42, rot = 0, alpha = 1, h = 0, plate = 0) {
  if (!SHEET[name]) return null;
  if (quality < 0.6) { let n = 0; for (let i = 0; i < SH.length; i++) if (SH[i].on) n++; if (n >= (ult || chain ? 12 : 7)) return null; }
  let s = null;
  for (let i = 0; i < SH.length; i++) if (!SH[i].on) { s = SH[i]; break; }
  if (!s) { let best = 0; for (let i = 1; i < SH.length; i++) if (SH[i].t / SH[i].dur > SH[best].t / SH[best].dur) best = i; s = SH[best]; }
  s.on = true; s.name = name; s.x = x; s.y = y; s.w = size; s.h = h || size; s.t = 0; s.dur = dur; s.rot = rot; s.alpha = alpha; s.plate = plate;
  return s;
}
const RG = []; for (let i = 0; i < CAPS.rings; i++) RG.push({ on: false, x: 0, y: 0, t: 0, dur: 0.5, r0: 10, r1: 100, color: "#fff", w: 8, delay: 0 });
export function ring(x, y, r1, color = "#ffffff", dur = 0.5, w = 8, r0 = 8, delay = 0) {
  let r = null; for (let i = 0; i < RG.length; i++) if (!RG[i].on) { r = RG[i]; break; }
  if (!r) return;
  r.on = true; r.x = x; r.y = y; r.t = 0; r.dur = dur; r.r0 = r0; r.r1 = r1; r.color = color; r.w = w; r.delay = delay;
}
const LN = []; for (let i = 0; i < CAPS.lines; i++) LN.push({ x: Math.random() * 360, y: Math.random() * 800, len: rnd(30, 90), v: rnd(700, 1100), a: rnd(0.25, 0.6) });
const WIND = []; for (let i = 0; i < CAPS.wind; i++) WIND.push({ x: Math.random() * 360, y: Math.random() * 800, len: rnd(90, 140), v: rnd(820, 980) });
const CO = { on: false, text: "", t: 0, dur: 1, pri: 0, color: "#ffe45c", size: 18 };
export function callout(text, pri = 1, color = "#ffe45c", dur = 1.1, mid = false) {
  if (CO.on && CO.t < CO.dur && pri < CO.pri && CO.t < 0.6) return;
  CO.on = true; CO.text = text; CO.t = 0; CO.dur = dur; CO.pri = pri; CO.color = color; CO.mid = !!mid; CO.size = pri >= 4 ? 21 : pri >= 3 ? 19 : 17;
}
export function text(str, x, y, size = 20, color = "#ffe45c", dur = 0.9) { callout(str, 2, color, dur); }
const Q_KEY = "plane_fxq_v1";
let quality = 1, slowFrames = 0, fastFrames = 0, avgMs = 16;
try { const s = parseFloat(localStorage.getItem(Q_KEY)); if (s === 0.45 || s === 0.7) quality = s; } catch (_) {}
function saveQ() { try { localStorage.setItem(Q_KEY, String(quality)); } catch (_) {} }
const capP = () => Math.round(CAPS.particles * (quality < 0.6 ? 0.28 : quality < 0.9 ? 0.75 : 1));
const q = n => Math.max(1, Math.round(n * quality));
export function frameTime(ms) {
  avgMs += (Math.min(60, ms) - avgMs) * 0.08;
  if (avgMs > 20) { slowFrames++; fastFrames = 0; if (slowFrames > 30 && quality > 0.45) { quality = avgMs > 26 || quality < 0.9 ? 0.45 : 0.7; slowFrames = 0; saveQ(); } }
  else if (avgMs < 14.5) { fastFrames++; slowFrames = 0; if (fastFrames > 300 && quality < 1) { quality = quality < 0.6 ? 0.7 : 1; fastFrames = 0; saveQ(); } }
  else { slowFrames = Math.max(0, slowFrames - 1); }
}
export const qualityNow = () => quality;
let shakeA = 0, punch = 0, hitStop = 0, slowT = 0, slowDur = 0, slowScale = 1, flashA = 0, flashColor = "#ffffff", lastFlashAt = -9, clockR = 0;
let dimA = 0, dimTarget = 0, dimColor = "rgba(14,10,48,1)";
export function shake(a) { shakeA = Math.min(1, Math.max(shakeA, a * (REDUCED ? 0.3 : 1))); }
export function zoom(a) { if (!REDUCED) punch = Math.max(punch, a); }
export function stop(sec) { hitStop = Math.max(hitStop, sec); }
export function slow(scale, dur) { slowScale = scale; slowT = 0; slowDur = dur; }
export function flash(color = "#ffffff", a = 0.3) {
  const cap = REDUCED ? 0.14 : 0.42, gap = clockR - lastFlashAt;
  if (gap < 0.34) { flashA = Math.max(flashA, Math.min(cap, a) * 0.35); return; }
  flashColor = color; flashA = Math.max(flashA, Math.min(cap, a)); lastFlashAt = clockR;
}
export function dim(a, color) { dimTarget = a; if (color) dimColor = color; }
export function timeScale() {
  if (hitStop > 0) return 0;
  if (slowT < slowDur) { const k = slowT / slowDur; return slowScale + (1 - slowScale) * (k < 0.7 ? 0 : (k - 0.7) / 0.3); }
  return 1;
}
export const cam = { x: 0, y: 0, z: 1 };
let speedK = 0, speedTarget = 0, edgeColor = null, edgeK = 0, player = { x: 180, y: 500 }, hudTop = 50;
export function setPlayer(x, y) { player.x = x; player.y = y; }
export function setHud(y) { hudTop = y; }
export function speedLines(k) { speedTarget = REDUCED ? 0 : k; }
export function edgeGlow(color, k) { edgeColor = color; edgeK = k; }
let recoilT = 9;
export function recoil() { if (!REDUCED) recoilT = 0; }
export const squash = { sx: 1, sy: 1, dy: 0 };
function updRecoil(rdt) {
  recoilT += rdt; const t = recoilT;
  let k = 0; if (t < 0.04) k = t / 0.04; else if (t < 0.15) k = 1 - easeOut((t - 0.04) / 0.11);
  squash.sx = 1 + 0.08 * k; squash.sy = 1 - 0.08 * k; squash.dy = 4 * k;
}
let hitBudget = 0;
export function hit(x, y, color = "#fff3a0", power = 1) {
  if (hitBudget <= 0 || ult) return; hitBudget--;
  if (quality >= 0.9) { const f = part(T_FLARE, x, y, 0, 0, 0.12, 40 + power * 12, "#fff"); if (f) f.grow = -120; if (power < 2) ring(x, y, 34 + power * 6, "#fff7ae", 0.18, 3.5, 8); }
  if (quality >= 0.6) sheet("hit", x, y, 30 + power * 14, 0.2, 0, 0.9);
  const n = q(1 + power);
  for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, 0) + rnd(-0.6, 0.6), s = rnd(120, 260); const p = part(T_STREAK, x, y, Math.cos(a) * s, Math.sin(a) * s, rnd(0.12, 0.24), rnd(1.6, 2.6), color); if (p) p.drag = 4; }
}
export function muzzle(x, y, color, size) {
  if (ult) return;
  const p = part(T_GLOW, x, y, 0, 0, 0.09, size, color); if (p) p.grow = -size * 7;
  if (size >= 30 && quality >= 0.6) { const f = part(T_FLARE, x, y, 0, 0, 0.07, size * 0.9, "#fff"); if (f) f.grow = -size * 8; }
}
export function wake(x, y) { if (ult || quality < 0.6) return; const p = part(T_DIA, x + rnd(-5, 5), y + 8, rnd(-30, 30), rnd(20, 60), 0.22, 6, Math.random() < 0.5 ? "w" : "g"); if (p) p.grow = -22; }
export function muzzleAura(x, y, level, color) {
  if (level < 4 || quality < 0.6) return;
  if (level < 8) { const s = 34 + Math.sin(clockR * 14) * 4 + (level - 4) * 3; ctx.globalAlpha = 0.85; ctx.drawImage(glow(color), x - s, y - s, s * 2, s * 2); ctx.globalAlpha = 1; return; }
  const s = 58 + Math.sin(clockR * 10) * 5;
  ctx.globalAlpha = 0.9; ctx.drawImage(glow(color), x - s * 0.7, y - s * 0.7, s * 1.4, s * 1.4);
  ctx.save(); ctx.translate(x, y); ctx.rotate(clockR * 2.2); ctx.drawImage(burstTex, -s, -s, s * 2, s * 2); ctx.restore(); ctx.globalAlpha = 1;
}
let combo = 0, comboT = 0, comboPop = 0, multi = 0, multiT = 0, bestShown = 0;
export function kill(x, y, r, opts = {}) {
  if (ult && !opts.silentCombo) { ultBurst(x, y, r); countKill(); return; }
  const big = r >= 26, color = opts.color || "#ffb347", s = r * (big ? 5.6 : 4.9) * (quality < 0.6 ? 0.78 : 1);
  sheet("boom", x, y, s, big ? 0.55 : 0.42, 0, 1, 0, 1.15);
  const g = part(T_GLOW, x, y, 0, 0, 0.12, r * 2.4, "#fff6c8"); if (g) g.grow = r * 9;
  if (big || quality >= 0.9) ring(x, y, r * (big ? 3.4 : 2.6), opts.ring || "#fff1b0", big ? 0.4 : 0.3, big ? 7 : 5);
  const np = q(big ? 6 : 3);
  for (let i = 0; i < np; i++) { const a = rnd(0, TAU), sp = rnd(30, 90); const p = part(T_PUFF, x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4, Math.cos(a) * sp, Math.sin(a) * sp, rnd(0.4, 0.7), rnd(r * 0.5, r * 0.9), "#fff4e0"); if (p) { p.grow = r * 1.2; p.drag = 2.5; } }
  const ns = q(big ? 10 : 6);
  for (let i = 0; i < ns; i++) { const a = rnd(0, TAU), sp = rnd(160, 340); const p = part(T_STREAK, x, y, Math.cos(a) * sp, Math.sin(a) * sp, rnd(0.2, 0.38), rnd(2, 3.2), i % 3 ? color : "#ffffff"); if (p) p.drag = 3.2; }
  gems(x, y, big ? 4 : 2, 1.6);
  if (big) shake(0.22);
  if (!opts.silentCombo) countKill();
}
function gems(x, y, n, life) { const cs = ["#ffe45c", "#ff9ec4", "#7fe3ff", "#9dffb8"]; for (let i = 0; i < q(n); i++) { const a = rnd(0, TAU), sp = rnd(90, 170); const p = part(T_GEM, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 40, life, rnd(9, 12), cs[(Math.random() * 4) | 0]); if (p) p.drag = 2.6; } }
function countKill() {
  combo++; comboT = 2.0; comboPop = 1;
  multi++; multiT = 0.32;
  if (ult) return;
  if (multi === 8) callout(L("싹쓸이!"), 4, "#ff9ec4");
  else if (multi === 5) callout(L("와르르! 5개!"), 3, "#ffb347");
  else if (multi === 3) callout(L("3개 한꺼번에!"), 2, "#7fe3ff");
  if (combo >= 10 && combo % 10 === 0 && combo > bestShown) { bestShown = combo; callout(combo >= 40 ? L("굉장해요!") : combo >= 30 ? L("대단해요!") : combo >= 20 ? L("최고예요!") : L("멋져요!"), 1, "#ffe45c"); }
}
export const comboNow = () => combo;
let hideCombo = false;
const hushed = () => !!window.ZizzanFlight?.rewarding();
export const setHideCombo = v => { hideCombo = !!v; };
export const breakCombo = () => { combo = 0; comboT = 0; };
export function clearText() { combo = 0; comboT = 0; multi = 0; bestShown = 0; CO.on = false; banner = null; }
export function blast(x, y, r, color = "#ffb24a", sh = 0.32) {
  sheet("boom", x, y, r * 2.6, 0.55, 0, 1, 0, 1.1);
  ring(x, y, r * 1.35, color, 0.45, 8); if (sh > 0.25) ring(x, y, r * 0.9, "#ffffff", 0.3, 4);
  const g = part(T_GLOW, x, y, 0, 0, 0.18, r * 1.1, "#fff2c0"); if (g) g.grow = r * 4;
  for (let i = 0; i < q(sh > 0.25 ? 9 : 5); i++) { const a = rnd(0, TAU), sp = rnd(180, 360); const p = part(T_STREAK, x, y, Math.cos(a) * sp, Math.sin(a) * sp, rnd(0.25, 0.4), 3, i % 2 ? color : "#fff"); if (p) p.drag = 3; }
  for (let i = 0; i < q(sh > 0.25 ? 5 : 2); i++) { const a = rnd(0, TAU), sp = rnd(40, 110); const p = part(T_PUFF, x, y, Math.cos(a) * sp, Math.sin(a) * sp, rnd(0.5, 0.8), rnd(14, 22), "#fff4e0"); if (p) { p.grow = 30; p.drag = 2.4; } }
  shake(sh); if (sh > 0.25) zoom(0.012);
}
export function zapAt(x, y, scale = 1) { sheet("zap", x, y - 30 * scale, 70 * scale, 0.22, 0, 0.9, 110 * scale); const g = part(T_GLOW, x, y, 0, 0, 0.14, 26 * scale, "#8fe8ff"); if (g) g.grow = 60; }
export function sparkleBurst(x, y, n = 16, colors = ["#ffe45c", "#ff9ec4", "#7fe3ff", "#9dffb8"]) {
  for (let i = 0; i < q(n); i++) { const a = rnd(0, TAU), sp = rnd(80, 260); const p = part(T_STAR, x, y, Math.cos(a) * sp, Math.sin(a) * sp, rnd(0.5, 0.9), rnd(7, 12), colors[i % colors.length]); if (p) p.drag = 2.2; }
}
let engineT = 0, engineLv = 1;
export function engine(x, y, lv, dt) {
  engineLv = lv; engineT -= dt; if (engineT > 0 || quality < 0.6) return;
  engineT = 0.066 / Math.max(0.5, quality);
  const p = part(T_GLOW, x + rnd(-3, 3), y + 34, rnd(-14, 14), rnd(120, 180), 0.3, 6 + lv * 0.6, Math.random() < 0.5 ? "#ffcc00" : "#ff6a00"); if (p) p.grow = -12;
}
export function engineGlow(x, y) {
  const k = 1 + engineLv * 0.07, fl = Math.sin(clockR * 105) * 0.15;
  const L = [[24, 55], [16, 38], [8, 20]];
  for (let i = quality < 0.6 ? 1 : 0; i < 3; i++) { const w = L[i][0] * k, h = (L[i][1] + Math.sin(clockR * 105 + i) * 8) * k * (1 + fl * (i === 0 ? 1 : 0.5)); ctx.drawImage(PLUME[i], x - w / 2, y + 20, w, h); }
}
let banner = null;
export function levelUp(x, y, title, color = "#ffe45c", low) {
  stop(0.085); shake(0.35); zoom(0.04); flash("#fff6c8", 0.3);
  ring(x, y, 230, color, 0.6, 12); ring(x, y, 150, "#ffffff", 0.42, 6, 8, 0.06); ring(x, y, 320, "#7fe3ff", 0.75, 5, 30, 0.1);
  const g = part(T_GLOW, x, y, 0, 0, 0.35, 80, "#fff6c8"); if (g) g.grow = 400;
  sparkleBurst(x, y, 22);
  for (let i = 0; i < q(14); i++) { const a = i / 14 * TAU, p = part(T_STREAK, x, y, Math.cos(a) * 420, Math.sin(a) * 420, 0.3, 3, i % 2 ? color : "#ffffff"); if (p) p.drag = 2; }
  banner = { kick: L("파워 업!"), title, t: 0, dur: 1.15, color, y: low ? FH * 0.6 : hudTop + 120 };
  planeFlash = 0.32;
}
export function zoneBanner(kick, title, color) { banner = { kick, title, t: 0, dur: 2.4, color: color || "#9fe8ff", y: hudTop + 160, big: true }; sparkleBurst(FW / 2, hudTop + 160, 22); flash(color || "#9fe8ff", 0.16); }
export const clearBanner = () => { banner = null; };
export const clearCallout = () => { CO.on = false; };
export let planeFlash = 0;
let boss = null;
export const bossIntroOn = () => !!boss;
export function bossIntro(name, img, line) { boss = { name, img, line, t: 0, dur: 2.8 }; shake(0.5); flash("#ffd36b", 0.18); }
export function bossPhase(x, y, label) { stop(0.07); shake(0.45); zoom(0.03); flash("#ffffff", 0.24); ring(x, y, 170, "#ffe45c", 0.55, 10); sheet("boom", x, y, 170, 0.5, 0, 1, 0, 1.1); sparkleBurst(x, y, 12); callout(label, 5, "#ffffff", 1.2); }
let chain = null;
export function bossDefeat(x, y, w) {
  slow(0.3, 2.1); stop(0.12); shake(0.8); zoom(0.06);
  chain = { x, y, w, t: 0, next: 0, n: 0, final: false };
  ring(x, y, 140, "#ffffff", 0.4, 10);
}
const CHAIN_C = ["#ff9ec4", "#7fe3ff", "#ffe45c", "#b9a2ff", "#9dffb8", "#ffb24a"];
function updChain(dt) {
  if (!chain) return;
  chain.t += dt; chain.next -= dt;
  if (chain.n < 12 && chain.next <= 0) {
    chain.n++; chain.next = 0.1;
    const px = chain.x + rnd(-chain.w * 0.45, chain.w * 0.45), py = chain.y + rnd(-chain.w * 0.32, chain.w * 0.32), c = CHAIN_C[chain.n % 6], r = rnd(48, 74);
    sheet("boom", px, py, r * 3, 0.6, Math.random() * TAU, 1, 0, 1.25); ring(px, py, r * 1.6, c, 0.5, 9);
    const g = part(T_GLOW, px, py, 0, 0, 0.25, r * 1.4, c); if (g) g.grow = r * 5;
    for (let i = 0; i < q(6); i++) { const a = rnd(0, TAU), sp = rnd(200, 380); const p = part(T_STREAK, px, py, Math.cos(a) * sp, Math.sin(a) * sp, 0.35, 3.2, c); if (p) p.drag = 2.8; }
    shake(0.5);
  }
  if (chain.n >= 12 && chain.t > 1.3 && !chain.final) {
    chain.final = true; chain.ft = 0;
    flash("#ffffff", 0.42); shake(1); zoom(0.09);
    sheet("boom", chain.x, chain.y, 440, 0.8, 0, 1, 0, 1.3);
    ring(chain.x, chain.y, 460, "#ffe45c", 1.0, 16); ring(chain.x, chain.y, 340, "#ffffff", 0.7, 9, 20, 0.08); ring(chain.x, chain.y, 520, "#ff9ec4", 1.1, 7, 40, 0.22);
    sparkleBurst(chain.x, chain.y, 36);
    gems(chain.x, chain.y, 30, 2.4);
  }
  if (chain.final) chain.ft += dt;
  if (chain.t > 2.4) chain = null;
}
export const ULTS = [
  { name: L("번개 소나기"), color: "#4fb8ff", dark: "rgba(8,20,70,1)" },
  { name: L("하트 그네 바람"), color: "#ff5fb0", dark: "rgba(60,10,52,1)" },
  { name: L("불꽃 로켓 돌진"), color: "#ff7a1a", dark: "rgba(60,20,8,1)" },
  { name: L("공룡 쿵쿵 발자국"), color: "#2ec4a0", dark: "rgba(16,40,30,1)" },
];
let ult = null, mini = null;
export const ultActive = () => !!ult || !!mini;
export function ultimate(pilot, art, api) {
  const U = ULTS[pilot] || ULTS[0];
  if (banner) banner.dur = Math.min(banner.dur, banner.t + 0.3);
  ult = { p: pilot, U, art, api, t: 0, list: [], done: new Set(), sweep: -1.05, stomps: 0, strikes: 0, strikeT: 0, ghostY: 0, fired: 0, order: null };
  boss = null;
  stop(0.11); slow(0.3, 2.1); dim(0.38, U.dark); flash(U.color, 0.22); shake(0.25); speedLines(1);
}
export function miniUltimate(pilot, api, radius) {
  const U = ULTS[pilot] || ULTS[0], pl = api.player();
  mini = { t: 0, U, x: pl.x, y: pl.y, r: radius };
  stop(0.06); shake(0.4); zoom(0.03); flash(U.color, 0.2);
  const g = part(T_GLOW, pl.x, pl.y, 0, 0, 0.3, 60, U.color); if (g) g.grow = radius * 4;
  sparkleBurst(pl.x, pl.y, 18, [U.color, "#ffffff", "#ffe45c"]);
  callout(L("작은 필살기!"), 5, U.color, 1.0);
}
function ultKill(e) { if (!ult || ult.done.has(e) || e.dead) return; ult.done.add(e); ult.api.kill(e); }
function ultBurst(x, y, r) {
  const p = ult ? ult.p : 0;
  if (p === 0) {
    const g = part(T_GLOW, x, y, 0, 0, 0.2, r * 2, "#9fe8ff"); if (g) g.grow = r * 10;
    const f = part(T_FLARE, x, y, 0, 0, 0.18, r * 4, "#fff"); if (f) f.grow = -r * 8;
    for (let i = 0; i < q(10); i++) { const a = rnd(0, TAU), sp = rnd(220, 420); const s = part(T_STREAK, x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.3, 2.6, i % 2 ? "#ffffff" : "#5fd8ff"); if (s) s.drag = 3; }
  } else if (p === 1) {
    const g = part(T_GLOW, x, y, 0, 0, 0.22, r * 2, "#ff5fb0"); if (g) g.grow = r * 8;
    for (let i = 0; i < q(8); i++) { const a = rnd(0, TAU), sp = rnd(120, 260); const h = part(T_HEART, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 60, rnd(0.6, 0.9), rnd(14, 20), "#fff"); if (h) { h.grav = 260; h.drag = 1.5; } }
  } else if (p === 2) {
    sheet("flame", x, y, r * 4.4, 0.5, rnd(-0.5, 0.5), 1, 0, 1.1);
    const g = part(T_GLOW, x, y, 0, 0, 0.2, r * 2.2, "#ff4a1a"); if (g) g.grow = r * 8;
    for (let i = 0; i < q(9); i++) { const a = rnd(0, TAU), sp = rnd(160, 320); const s = part(T_STREAK, x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.35, 3, i % 2 ? "#ff3a12" : "#ffb020"); if (s) { s.drag = 2.5; s.grav = -60; } }
  } else {
    for (let i = 0; i < q(7); i++) { const a = rnd(0, TAU), sp = rnd(50, 140); const d = part(T_PUFF, x, y, Math.cos(a) * sp, Math.sin(a) * sp, rnd(0.5, 0.8), rnd(r * 0.7, r * 1.1), "#c79a62"); if (d) { d.grow = r * 1.4; d.drag = 2.4; } }
    for (let i = 0; i < q(5); i++) { const a = rnd(0, TAU), sp = rnd(120, 240); const s = part(T_STAR, x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.7, rnd(10, 14), "#ffd23a"); if (s) s.drag = 2; }
  }
}
function updUlt(dt) {
  if (mini) { mini.t += dt; if (mini.t > 1.0) mini = null; }
  for (const b of ultBolts) b.t += dt;
  if (!ult) { ultBolts.length = 0; return; }
  const u = ult, t0 = u.t; u.t += dt; const t = u.t, A = 0.75, B = 1.85;
  const pl = u.api.player();
  if (t0 < 0.26 && t >= 0.26) { shake(0.35); zoom(0.04); }
  if (t > 0.1 && t < 0.6) for (let i = 0; i < 2; i++) { const a = rnd(0, TAU), r = rnd(120, 170); part(T_IN, pl.x + Math.cos(a) * r, pl.y + Math.sin(a) * r, -Math.cos(a) * r / 0.42, -Math.sin(a) * r / 0.42, 0.4, rnd(10, 18), i ? u.U.color : "#ffffff"); }
  if (t0 < 0.55 && t >= 0.55) { const g = part(T_GLOW, pl.x, pl.y - 10, 0, 0, 0.3, 40, "#ffffff"); if (g) g.grow = 260; ring(pl.x, pl.y, 90, u.U.color, 0.3, 8); zoom(0.06); }
  if (t0 < A && t >= A) { u.list = u.api.targets(); u.order = u.list.slice().sort((a, b) => a.x - b.x); u.api.clearShots(); shake(0.4); flash("#ffffff", 0.2); }
  if (t >= A && t < B + 0.05) {
    const k = Math.min(1, (t - A) / (B - A));
    if (u.p === 0) {
      const order = u.order, want = Math.floor(k * (order.length + 1));
      while (u.strikes < Math.min(want, order.length)) { const e = order[u.strikes++]; if (!e.dead) { strike(e.x, e.y); ultKill(e); } }
      u.strikeT -= dt; if (u.strikeT <= 0) { u.strikeT = quality < 0.6 ? 0.24 : 0.1; strike(rnd(20, FW - 20), rnd(FH * 0.2, FH * 0.7)); }
    } else if (u.p === 1) {
      const G = swingGeo(), ang = Math.sin((k * 1.5 - 0.5) * Math.PI) * G.amp; u.sweep = ang;
      const px = G.px, py = G.py;
      for (const e of u.list) { if (u.done.has(e) || e.dead) continue; const ea = Math.atan2(e.x - px, e.y - py); if ((k < 0.67 && ang > ea) || k >= 0.98) ultKill(e); }
      const L = G.L, bx = px + Math.sin(ang) * L, by = py + Math.cos(ang) * L;
      if (Math.random() < 0.7) { const h = part(T_HEART, bx + rnd(-50, 50), by + rnd(-40, 40), rnd(-90, 90), rnd(-90, 60), 0.7, rnd(12, 18), "#fff"); }
    } else if (u.p === 2) {
      const kk = Math.min(1, k / 0.65), gy = pl.y - (pl.y + 180) * (kk * kk);
      u.ghostY = gy;
      for (const e of u.list) if (!u.done.has(e) && !e.dead && e.y > gy - 10) { ultKill(e); }
      if (kk < 1) {
        for (let i = 0; i < 2; i++) { const e = part(T_GLOW, pl.x + rnd(-FW * 0.4, FW * 0.4), gy + rnd(20, 150), rnd(-50, 50), rnd(60, 220), rnd(0.3, 0.6), rnd(8, 20), i ? "#ff7a1a" : "#ffd24a"); if (e) e.grow = -16; }
      } else for (const e of u.list) ultKill(e);
    } else {
      const n = Math.min(5, Math.floor(k * 5.4) + 1);
      while (u.stomps < n) {
        const i = u.stomps++, sx = i % 2 ? FW * 0.7 : FW * 0.3, sy = FH * 0.1 + (Math.max(FH * 0.3, pl.y - 110) - FH * 0.1) * (i / 4);
        stomps.push({ x: sx, y: sy, t: 0, flip: i % 2 }); if (stomps.length > 6) stomps.shift();
        shake(0.55); zoom(0.025);
        for (let j = 0; j < q(7); j++) { const a = rnd(0, TAU), sp = rnd(60, 160); const p = part(T_PUFF, sx, sy, Math.cos(a) * sp, Math.sin(a) * sp, rnd(0.5, 0.8), rnd(16, 26), "#c79a62"); if (p) { p.grow = 30; p.drag = 2.5; } }
        for (const e of u.list) if (!u.done.has(e) && !e.dead && (e.y < sy + 90 || i === 4)) ultKill(e);
      }
    }
  }
  if (t0 < B && t >= B) {
    for (const e of u.list) ultKill(e);
    u.api.bossHit();
    for (const [c, s, g] of [[u.U.color, 200, 2200], ["#ffffff", 50, 420]]) { const e = part(T_GLOW, FW / 2, FH * 0.42, 0, 0, 0.4, s, c); if (e) e.grow = g; }
    shake(0.6); zoom(0.05);
    dim(0); speedLines(0);
    callout(u.done.size >= 5 ? L("싹 다 펑! 최고예요!") : L("멋져요!"), 6, "#ffe45c", 1.3);
  }
  if (t >= 2.2) ult = null;
}
let stomps = [];
function swingGeo() { const L = FH * 1.35, py = FH * 0.45 - L; return { px: FW / 2, py, L, amp: Math.asin(Math.min(0.95, (FW / 2 + 30) / L)) }; }
export function update(dt, rdt) {
  clockR += rdt; hitBudget = Math.max(hitBudget, q(10));
  if (hitStop > 0) hitStop -= rdt;
  if (slowT < slowDur) slowT += rdt;
  shakeA = Math.max(0, shakeA - rdt * 1.9); punch *= Math.exp(-rdt * 9);
  const s = shakeA * shakeA * 9;
  cam.x = s ? (Math.sin(clockR * 71) + Math.sin(clockR * 43)) * 0.5 * s : 0;
  cam.y = s ? (Math.sin(clockR * 59 + 1) + Math.sin(clockR * 37)) * 0.5 * s : 0;
  cam.z = 1 + punch;
  if (flashA > 0) flashA = Math.max(0, flashA - rdt * 2.6);
  dimA += (dimTarget - dimA) * Math.min(1, rdt * 7);
  speedK += (speedTarget - speedK) * Math.min(1, rdt * 4);
  if (planeFlash > 0) planeFlash -= rdt;
  updRecoil(rdt);
  if (comboT > 0) { comboT -= rdt; if (comboT <= 0) { combo = 0; bestShown = 0; } }
  if (comboPop > 0) comboPop = Math.max(0, comboPop - rdt * 5);
  if (multiT > 0) { multiT -= dt; if (multiT <= 0) multi = 0; }
  if (CO.on && !banner && !hushed()) { CO.t += rdt; if (CO.t >= CO.dur) CO.on = false; }
  updUlt(rdt); updChain(rdt);
  dt = ult ? rdt : Math.max(dt, rdt * 0.35);
  for (let i = 0; i < P.length; i++) {
    const p = P[i]; if (!p.on) continue;
    p.life -= dt; if (p.life <= 0) { p.on = false; pCount--; continue; }
    if (p.type === T_GEM && p.max - p.life > 0.3) {
      const dx = player.x - p.x, dy = player.y - p.y, d = Math.hypot(dx, dy) || 1, sp = 520 + (p.max - p.life) * 400;
      p.vx += (dx / d * sp - p.vx) * Math.min(1, dt * 7); p.vy += (dy / d * sp - p.vy) * Math.min(1, dt * 7);
      if (d < 20) { p.on = false; pCount--; const g = part(T_GLOW, player.x, player.y, 0, 0, 0.12, 22, p.color); if (g) g.grow = 90; continue; }
    } else if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
    p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.size = Math.max(0.5, p.size + p.grow * dt);
  }
  for (let i = 0; i < SH.length; i++) { const s = SH[i]; if (!s.on) continue; s.t += dt; if (s.t >= s.dur) s.on = false; }
  for (let i = 0; i < RG.length; i++) { const r = RG[i]; if (!r.on) continue; if (r.delay > 0) { r.delay -= rdt; continue; } r.t += rdt; if (r.t >= r.dur) r.on = false; }
  for (let i = stomps.length - 1; i >= 0; i--) { stomps[i].t += rdt; if (stomps[i].t > 1.4) stomps.splice(i, 1); }
  if (banner && !hushed()) { banner.t += rdt; if (banner.t >= banner.dur) banner = null; }
  if (boss && !hushed()) { boss.t += rdt; if (boss.t >= boss.dur) boss = null; }
  if (speedK > 0.02) for (let i = 0; i < LN.length; i++) { const l = LN[i]; l.y += l.v * rdt * (0.4 + speedK); if (l.y - l.len > FH) { l.y = -rnd(0, 80); l.x = Math.random() * FW; } }
  for (let i = 0; i < WIND.length; i++) { const w = WIND[i]; w.y += w.v * rdt; if (w.y - w.len > FH) { w.y = -rnd(0, 200); w.x = Math.random() * FW; } }
}
export const OFF = {};
const BACK = []; for (let i = 0; i < 4; i++) BACK.push({ x: Math.random() * 360, y: Math.random() * 900, s: rnd(0.45, 0.7) });
export function drawBack(scrollV, rdt) {
  if (OFF.back || quality < 0.6) return;
  ctx.globalAlpha = 0.28;
  for (const c of BACK) {
    c.y += scrollV * rdt * 0.55;
    const w = 220 * c.s, h = 110 * c.s;
    if (c.y - h > FH) { c.y = -h - rnd(0, 200); c.x = rnd(-40, FW - w + 40); }
    if (!window.ZizzanFlight?.hasClouds?.()) ctx.drawImage(cloudTex, c.x, c.y, w, h);
  }
  ctx.globalAlpha = 1;
  if (speedK > 0.02) {
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.6; ctx.lineCap = "round"; ctx.globalAlpha = speedK * 0.32;
    ctx.beginPath(); for (let i = 0; i < LN.length; i++) { const l = LN[i]; ctx.moveTo(l.x, l.y - l.len * (0.6 + speedK)); ctx.lineTo(l.x, l.y); } ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
export function drawDim() { if (dimA > 0.01) { ctx.globalAlpha = dimA; ctx.fillStyle = dimColor; ctx.fillRect(-20, -20, FW + 40, FH + 40); ctx.globalAlpha = 1; } }
function drawSheet(s) {
  const S = SHEET[s.name]; if (!S) return;
  const fr = Math.min(7, Math.floor(s.t / s.dur * 8)), cell = S.cell, sx = (fr & 3) * cell, sy = (fr >> 2) * cell;
  const fade = s.t / s.dur > 0.85 ? (1 - s.t / s.dur) / 0.15 : 1;
  if (s.rot) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot); }
  const dx = s.rot ? -s.w / 2 : s.x - s.w / 2, dy = s.rot ? -s.h / 2 : s.y - s.h / 2;
  ctx.globalAlpha = s.alpha * fade; ctx.drawImage(S.c, sx, sy, cell, cell, dx, dy, s.w, s.h);
  if (s.rot) ctx.restore();
}
const streakColors = [];
export function drawWorld() {
  if (ult) drawUlt();
  if (!OFF.sheets) {
    if (quality >= 0.9) for (let i = 0; i < SH.length; i++) { const s = SH[i]; if (!s.on || !s.plate || s.w < 90) continue; const k = s.t / s.dur, w = s.w * s.plate; ctx.globalAlpha = 1 - k; ctx.drawImage(plateTex, s.x - w / 2, s.y - w / 2, w, w); }
    for (let i = 0; i < SH.length; i++) if (SH[i].on) drawSheet(SH[i]);
    ctx.globalAlpha = 1;
  }
  for (let i = 0; i < RG.length; i++) {
    const r = RG[i]; if (!r.on || r.delay > 0) continue;
    const k = r.t / r.dur, e = easeOut(k);
    ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = r.color; ctx.lineWidth = Math.max(1, r.w * (1 - k * 0.8));
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * e, 0, TAU); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (OFF.parts) return;
  streakColors.length = 0;
  for (let i = 0; i < P.length; i++) { const p = P[i]; if (p.on && p.type === T_STREAK && streakColors.indexOf(p.color) < 0) streakColors.push(p.color); }
  if (streakColors.length) {
    ctx.lineCap = "round"; ctx.lineWidth = 2.6; ctx.globalAlpha = 0.9;
    for (const c of streakColors) {
      ctx.strokeStyle = c; ctx.beginPath();
      for (let i = 0; i < P.length; i++) { const p = P[i]; if (!p.on || p.type !== T_STREAK || p.color !== c) continue; const sp = Math.hypot(p.vx, p.vy) || 1, len = Math.min(26, 4 + sp * 0.05) * Math.min(1, p.life / p.max * 2); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / sp * len, p.y - p.vy / sp * len); }
      ctx.stroke();
    }
  }
  for (let i = 0; i < P.length; i++) {
    const p = P[i]; if (!p.on || p.type === T_STREAK) continue;
    const k = p.life / p.max, s = p.size;
    if (p.type === T_GLOW || p.type === T_IN) { ctx.globalAlpha = Math.min(1, k * 1.6); ctx.drawImage(glow(p.color), p.x - s / 2, p.y - s / 2, s, s); }
    else if (p.type === T_PUFF) { if (quality < 0.6) continue; ctx.globalAlpha = k * 0.75; ctx.drawImage(puffOf(p.color), p.x - s / 2, p.y - s / 2, s, s); }
    else if (p.type === T_STAR || p.type === T_GEM) {
      const z = s * (p.type === T_GEM ? 1 : 0.6 + k * 0.4);
      ctx.globalAlpha = p.type === T_GEM ? Math.min(1, k * 4) : Math.min(1, k * 2);
      ctx.drawImage(gemTex(p.color), p.x - z, p.y - z, z * 2, z * 2);
    }
    else if (p.type === T_HEART) { ctx.globalAlpha = Math.min(1, k * 2); ctx.drawImage(heartTex, p.x - s / 2, p.y - s / 2, s, s); }
    else if (p.type === T_DIA) { ctx.globalAlpha = 0.85 * Math.min(1, k * 2); ctx.drawImage(p.color === "w" ? diaTex.w : diaTex.g, p.x - s / 2, p.y - s / 2, s, s); }
    else if (p.type === T_FLARE) { ctx.globalAlpha = Math.min(1, k * 1.5); ctx.drawImage(flareTex, p.x - s / 2, p.y - s / 2, s, s); }
  }
  ctx.globalAlpha = 1;
  if (mini) {
    drawMini();
  }
}
// 12-22 대표님 "필살기 효과도 바꿔야겠다 옛날거야": painted super moves. tools/build-app.mjs splices this file into pups/src/fx.js
// in place of the old drawUlt/foot/strike/drawCutIn, so it uses that module's own ctx, FW, FH, quality, glow, ring, part...
const ULT_ART = {};
export function loadUltArt(base) { for (const n of ["cut", "bolt", "wind", "bird", "foot"]) { const im = new Image(); im.onload = () => { ULT_ART[n] = im; }; im.src = base + "zz_ult_" + n + ".webp"; } }
const ULT_CUT = [0, 1, 3, 2];   // panel in zz_ult_cut.webp for each move: Roni, Olive, Dough, Cheddar
function ultSprite(n, x, y, size, rot, alpha, flip) {
  const im = ULT_ART[n]; if (!im || alpha <= 0) return;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(im, -size / 2, -size / 2, size, size);
  if (quality >= 0.6) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = Math.min(1, alpha) * 0.4; ctx.drawImage(im, -size / 2, -size / 2, size, size); }
  ctx.restore();
}
function ultJag(x1, y1, x2, y2, d, out) {
  if (d < 5) { out.push([x2, y2]); return; }
  const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * d, my = (y1 + y2) / 2 + (Math.random() - 0.5) * d * 0.5;
  ultJag(x1, y1, mx, my, d / 2, out); ultJag(mx, my, x2, y2, d / 2, out);
}
let ultBolts = [];
function strike(x, y) {
  const x0 = x + rnd(-70, 70), path = [[x0, -20]], br = [];
  ultJag(x0, -20, x, y, 90, path);
  for (let k = 0; k < (quality < 0.6 ? 1 : 3) && path.length > 4; k++) { const s = path[1 + ((Math.random() * (path.length - 2)) | 0)], a = Math.PI / 2 + rnd(-1, 1), l = rnd(50, 130), b = [s]; ultJag(s[0], s[1], s[0] + Math.cos(a) * l, s[1] + Math.sin(a) * l, l * 0.4, b); br.push(b); }
  ultBolts.push({ x, y, path, br, t: 0, rot: rnd(0, TAU) }); if (ultBolts.length > 9) ultBolts.shift();
  for (let i = 0; i < q(5); i++) { const a = rnd(-Math.PI, 0), sp = rnd(180, 380), p = part(T_STREAK, x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.3, 2.6, "#dff6ff"); if (p) { p.drag = 2.5; p.grav = 500; } }
  shake(0.2);
}
function drawUltBolts() {
  const line = pts => { ctx.beginPath(); pts.forEach((s, i) => (i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]))); ctx.stroke(); };
  for (const b of ultBolts) {
    const k = b.t / 0.36; if (k >= 1) continue;
    const a = 1 - k * k;
    ultSprite("bolt", b.x, b.y, 150 + 60 * k, b.rot, a);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = ctx.lineCap = "round";
    ctx.globalAlpha = a * 0.3; ctx.strokeStyle = "#3d8bff"; ctx.lineWidth = 24; line(b.path);
    ctx.globalAlpha = a * 0.7; ctx.strokeStyle = "#86dcff"; ctx.lineWidth = 8; line(b.path); ctx.lineWidth = 4; b.br.forEach(line);
    ctx.globalAlpha = a; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; line(b.path); ctx.lineWidth = 1.4; b.br.forEach(line);
    ctx.restore();
  }
}
function drawUlt() {
  const u = ult, t = u.t, A = 0.75, B = 1.85, pl = u.api.player();
  if (t < A) return;
  const k = Math.min(1, (t - A) / (B - A)), end = Math.max(0, 1 - Math.max(0, t - B) / 0.35), spin = REDUCED ? 0 : t;
  if (u.p === 0) {
    ultSprite("bolt", FW / 2, FH * 0.16, FW * 1.5, spin * 1.2, end * Math.min(1, k * 6) * 0.9);
    drawUltBolts();
  } else if (u.p === 1) {
    const G = swingGeo(), size = Math.min(FW * 1.05, 460), at = a => [G.px + Math.sin(a) * G.L, G.py + Math.cos(a) * G.L];
    const dir = Math.cos((k * 1.5 - 0.5) * Math.PI) >= 0 ? 1 : -1;
    if (quality >= 0.6) for (let i = 3; i >= 1; i--) { const [x, y] = at(u.sweep - dir * i * G.amp * 0.22); ultSprite("wind", x, y, size * (1 - i * 0.14), -spin * 9 + i, end * 0.34 / i); }
    const [bx, by] = at(u.sweep); ultSprite("wind", bx, by, size, -spin * 9, end);
  } else if (u.p === 2) {
    const gy = u.ghostY, w = Math.min(FW * 1.25, 560) * (REDUCED ? 1 : 1 + Math.sin(t * 26) * 0.03);
    if (gy > -w * 0.6) {
      if (quality >= 0.6) { ultSprite("bird", pl.x, gy + w * 0.3, w * 0.8, 0, 0.22); ultSprite("bird", pl.x, gy + w * 0.15, w * 0.92, 0, 0.35); }
      ultSprite("bird", pl.x, gy, w, 0, 1);
    }
  } else {
    for (const s of stomps) { const hit = Math.min(1, s.t / 0.1), a = s.t < 0.8 ? 1 : Math.max(0, 1 - (s.t - 0.8) / 0.5); ultSprite("foot", s.x, s.y, (REDUCED ? 1 : 1.7 - 0.7 * hit) * Math.min(FW * 0.8, 330), s.flip ? 0.12 : -0.12, a * hit, s.flip); }
  }
  ctx.globalAlpha = 1;
}
const MINI_ART = ["bolt", "wind", "bird", "foot"];
function drawMini() {
  const m = mini, k = Math.min(1, m.t / 0.7), i = ULTS.indexOf(m.U);
  ultSprite(MINI_ART[i] || "bolt", m.x, m.y - (i === 2 ? k * m.r * 0.6 : 0), m.r * 2.3 * (0.45 + 0.55 * easeOut(k)), i < 2 && !REDUCED ? m.t * 5 : 0, k < 0.6 ? 1 : (1 - k) / 0.4);
}
function drawCutIn() {
  const u = ult, t = u.t; if (t > 1.05) return;
  // A slanted full-width picture slams in, holds, then whips away as the move starts.
  const im = ULT_ART.cut, H = Math.min(FW * 0.66, FH * 0.4, 420), cy = FH * 0.4, tilt = H * 0.09;
  const inn = easeOut(Math.min(1, t / 0.18)), out = t > 0.78 ? Math.min(1, (t - 0.78) / 0.24) : 0, open = REDUCED ? 1 - out : inn * (1 - out * out);
  if (open <= 0.01) return;
  const h = H * open, y0 = cy - h / 2, y1 = cy + h / 2, edge = (y, s) => { ctx.beginPath(); ctx.moveTo(-10, y + tilt * s); ctx.lineTo(FW + 10, y - tilt * s); };
  ctx.save(); ctx.beginPath(); ctx.moveTo(-10, y0 + tilt); ctx.lineTo(FW + 10, y0 - tilt); ctx.lineTo(FW + 10, y1 - tilt); ctx.lineTo(-10, y1 + tilt); ctx.closePath();
  ctx.save(); ctx.clip();
  ctx.fillStyle = u.U.color; ctx.fillRect(-10, y0 - tilt, FW + 20, h + tilt * 2);
  if (im) {
    const n = ULT_CUT[u.p] || 0, sw = im.width / 2, sh = im.height / 2, H2 = H + tilt * 2, z = REDUCED ? 1.04 : 1.16 - 0.1 * Math.min(1, t / 0.8), dh = Math.max(H2, (FW + 20) * sh / sw) * z, dw = dh * sw / sh;
    // the pup sits right of centre in every panel, so narrow phones crop the energy side, never the face
    const x = FW / 2 - Math.max(FW / 2 / dw, Math.min(1 - FW / 2 / dw, 0.64)) * dw + (REDUCED ? 0 : (1 - inn) * FW * 0.6);
    ctx.drawImage(im, (n % 2) * sw + 2, (n >> 1) * sh + 2, sw - 4, sh - 4, x, cy - dh / 2, dw, dh);
  }
  if (!REDUCED) { ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "#ffffff"; ctx.lineCap = "round"; for (let i = 0; i < 9; i++) { const y = cy - H / 2 + H * ((i * 0.37) % 1), x = FW * 1.3 - ((t * 1900 + i * 173) % (FW * 1.7)); ctx.globalAlpha = 0.16 + (i % 3) * 0.08; ctx.lineWidth = 1.5 + (i % 3); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 130, y - 22 * tilt / 30); ctx.stroke(); } }
  ctx.restore();
  for (const y of [y0, y1]) { ctx.strokeStyle = u.U.color; ctx.lineWidth = 13; edge(y, 1); ctx.stroke(); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; edge(y, 1); ctx.stroke(); }
  ctx.restore();
  if (t > 0.12 && out < 1) {
    const k = Math.min(1, (t - 0.12) / 0.12), slam = 1 + (REDUCED ? 0 : (1 - k) * (1 - k) * 0.8), big = FW < 420 ? (u.U.name.length > 14 ? 24 : u.U.name.length > 6 ? 28 : 32) : 38;
    ctx.save(); ctx.globalAlpha = (1 - out) * k; ctx.translate(FW / 2, cy + H / 2 - big * 0.2); ctx.rotate(-Math.atan2(tilt * 2, FW + 20)); ctx.scale(slam, slam); outlined(u.U.name, 0, 0, big, "#fff6a8", 900); ctx.restore();
    ctx.save(); ctx.globalAlpha = (1 - out) * k; ctx.translate(FW * 0.24, cy - H / 2 + tilt * 0.6); ctx.rotate(-Math.atan2(tilt * 2, FW + 20)); outlined(L("필살기!"), 0, 0, Math.round(big * 0.8), "#ffffff", 900); ctx.restore();
  }
  ctx.globalAlpha = 1;
}
const FONT = "PlayNunito, PlayRound, 'Pretendard Variable', system-ui, sans-serif";
const txtCache = new Map();
function txtSprite(str, size, fill, weight) {
  const key = str + "|" + size + "|" + fill + "|" + weight; let c = txtCache.get(key); if (c) return c;
  const lw = Math.max(4, size * 0.24), m = document.createElement("canvas").getContext("2d"); m.font = weight + " " + size + "px " + FONT;
  const w = Math.ceil(m.measureText(str).width + lw * 2 + 4), h = Math.ceil(size * 1.5 + lw * 2);
  c = cv(w, h, (x) => { x.font = weight + " " + size + "px " + FONT; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = lw; x.strokeStyle = "rgba(20,18,70,.9)"; x.strokeText(str, w / 2, h / 2); x.fillStyle = fill; x.fillText(str, w / 2, h / 2); });
  if (document.fonts && document.fonts.status !== "loaded") return c;
  if (txtCache.size > 200) txtCache.delete(txtCache.keys().next().value);
  txtCache.set(key, c); return c;
}
const glyphCache = new Map();
function glyph(ch, size, fill) {
  const key = ch + "|" + size + "|" + fill; let g = glyphCache.get(key); if (g) return g;
  const lw = Math.max(4, size * 0.24), font = "900 " + size + "px " + FONT, m = document.createElement("canvas").getContext("2d"); m.font = font;
  const adv = m.measureText(ch).width, w = Math.ceil(adv + lw * 2 + 4), h = Math.ceil(size * 1.5 + lw * 2);
  const mk = stroke => cv(w, h, (x) => { x.font = font; x.textAlign = "left"; x.textBaseline = "middle"; x.lineJoin = "round"; if (stroke) { x.lineWidth = lw; x.strokeStyle = "rgba(20,18,70,.9)"; x.strokeText(ch, lw + 2, h / 2); } else { x.fillStyle = fill; x.fillText(ch, lw + 2, h / 2); } });
  g = { s: mk(true), f: mk(false), adv, pad: lw + 2 };
  if (!(document.fonts && document.fonts.status !== "loaded")) glyphCache.set(key, g);
  return g;
}
function drawCount(n, tailStr, size, fill) {
  const t = txtSprite(tailStr, size, fill, 900), ds = String(n);
  let w = 0; for (let i = 0; i < ds.length; i++) w += glyph(ds[i], size, fill).adv;
  const tPad = Math.max(4, size * 0.24) + 2, x0 = -(t.width - tPad) - w;
  for (let pass = 0; pass < 2; pass++) { let x = x0; for (let i = 0; i < ds.length; i++) { const g = glyph(ds[i], size, fill); ctx.drawImage(pass ? g.f : g.s, x - g.pad, -g.s.height / 2); x += g.adv; } }
  ctx.drawImage(t, x0 + w - tPad, -t.height / 2);
}
function outlined(str, x, y, size, fill, weight = 900, align = "center") {
  const c = txtSprite(String(str), size, fill, weight);
  ctx.drawImage(c, align === "right" ? x - c.width : x - c.width / 2, y - c.height / 2);
}
export const label = (str, x, y, size, fill) => outlined(str, x, y, size, fill);
export function drawTop() {
  if (!OFF.hud) ctx.drawImage(hudFade, -20, -20, FW + 40, hudTop + 46);
  if (!REDUCED && !OFF.wind && quality >= 0.6) {
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.lineCap = "round";
    ctx.globalAlpha = 0.2; ctx.beginPath();
    for (const w of WIND) { if (Math.abs(w.x - player.x) < 34 && w.y > player.y - 160) continue; ctx.moveTo(w.x, w.y - w.len); ctx.lineTo(w.x, w.y); } ctx.stroke();
    ctx.globalAlpha = 0.07; ctx.beginPath();
    for (const w of WIND) { if (!(Math.abs(w.x - player.x) < 34 && w.y > player.y - 160)) continue; ctx.moveTo(w.x, w.y - w.len); ctx.lineTo(w.x, w.y); } ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (edgeColor && edgeK > 0 && !OFF.edge && quality >= 0.6) {
    const e = edgeOf(edgeColor), a = edgeK * (0.55 + Math.sin(clockR * 5) * 0.2), w = 26 + edgeK * 18;
    ctx.globalAlpha = a; ctx.drawImage(e, 0, 0, w, FH);
    ctx.save(); ctx.translate(FW, 0); ctx.scale(-1, 1); ctx.drawImage(e, 0, 0, w, FH); ctx.restore(); ctx.globalAlpha = 1;
  }
  if (boss && !hushed()) {
    const k = boss.t / boss.dur, inK = Math.min(1, boss.t / 0.25), out = k > 0.95 ? (1 - k) / 0.05 : 1, h = 30 * inK * out;
    ctx.fillStyle = "rgba(255,200,40,.92)"; ctx.fillRect(0, hudTop, FW, h); ctx.fillRect(0, FH - h, FW, h);
    ctx.save(); ctx.beginPath(); ctx.rect(0, hudTop, FW, h); ctx.rect(0, FH - h, FW, h); ctx.clip();
    ctx.fillStyle = "rgba(40,30,90,.85)"; const off = (clockR * 60) % 40;
    for (let x = -40 + off; x < FW + 40; x += 40) { ctx.beginPath(); ctx.moveTo(x, hudTop); ctx.lineTo(x + 18, hudTop); ctx.lineTo(x - 2, hudTop + 30); ctx.lineTo(x - 20, hudTop + 30); ctx.fill(); ctx.beginPath(); ctx.moveTo(x, FH - 30); ctx.lineTo(x + 18, FH - 30); ctx.lineTo(x - 2, FH); ctx.lineTo(x - 20, FH); ctx.fill(); }
    ctx.restore();
    const pop = easeBack(Math.min(1, boss.t / 0.35));
    const short = FW > FH;
    ctx.save(); ctx.translate(FW / 2, short ? FH * 0.54 : FH * 0.36); ctx.scale(pop, pop); ctx.globalAlpha = out;
    if (!short && boss.img && boss.img.width) { const bw = Math.min(FW * 0.5, 190), bh = bw * boss.img.height / boss.img.width, bob = Math.sin(boss.t * 6) * 4; ctx.drawImage(boss.img, -bw / 2, 34 + bob, bw, bh); }
    { const pw = Math.min(FW - 24, 360); ctx.fillStyle = "rgba(18,12,58,.78)"; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-pw / 2, -50, pw, 80, 20); else ctx.rect(-pw / 2, -50, pw, 80); ctx.fill(); ctx.strokeStyle = "rgba(255,210,58,.9)"; ctx.lineWidth = 3; ctx.stroke(); }
    outlined(boss.line || L("조심! 대장이 와요"), 0, -24, boss.line ? 20 : 18, "#ffffff", 800); outlined(boss.name, 0, 8, 32, "#ffd23a");
    ctx.restore(); ctx.globalAlpha = 1;
  }
  if (chain && chain.final && chain.ft < 0.9) {
    const k = chain.ft / 0.9, s = 260 + k * 260;
    ctx.save(); ctx.globalAlpha = (1 - k) * 0.85; ctx.translate(chain.x, chain.y); ctx.rotate(chain.ft * 1.6); ctx.drawImage(burstTex, -s / 2, -s / 2, s, s); ctx.restore(); ctx.globalAlpha = 1;
  }
  if (ult) drawCutIn();
  if (banner && !hushed()) {
    const b = banner, k = b.t / b.dur, pop = easeBack(Math.min(1, b.t / 0.25)), out = k > 0.86 ? (1 - k) / 0.14 : 1, y = b.y, H = b.big ? 84 : 56;
    ctx.save(); ctx.globalAlpha = out * 0.92;
    const bandW = Math.min(FW * 0.94, 350) * Math.min(1, b.t / 0.14);
    void bandW;
    ctx.globalAlpha = out; ctx.translate(FW / 2, y); ctx.scale(pop, pop);
    if (b.big) { outlined(b.kick, 0, -18, 18, b.color, 900); outlined(b.title, 0, 14, b.title.length > 18 ? 24 : 30, "#ffffff", 900); }
    else { outlined(b.kick, 0, -11, 15, b.color, 900);
    const size = b.title.length > 24 ? 15 : b.title.length > 16 ? 17 : 20;
    outlined(b.title, 0, 12, size, "#ffffff", 900); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  if (combo >= 3 && !OFF.text && !hideCombo && !banner && !CO.on && !hushed() && !(ult && ult.t <= 1.1)) {
    const sc = 1 + comboPop * 0.45, a = Math.min(1, comboT * 7), size = combo >= 30 ? 28 : combo >= 20 ? 24 : combo >= 10 ? 21 : 18;
    const col = combo >= 30 ? "#ff9ec4" : combo >= 15 ? "#ffb347" : "#ffe45c";
    ctx.save(); ctx.globalAlpha = a; ctx.translate(FW - 12, hudTop + 70); ctx.scale(sc, sc);
    outlined(combo + L(" 콤보"), 0, 0, size, col, 900, "right");
    ctx.restore(); ctx.globalAlpha = 1;
  }
  if (CO.on && !banner && !hushed() && !OFF.text) {
    const k = CO.t / CO.dur, pop = 1 + 0.4 * (1 - easeBack(Math.min(1, CO.t / 0.15))), a = k > 0.88 ? (1 - k) / 0.12 : 1;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(CO.mid ? FW / 2 : FW - 12, CO.mid ? FH * 0.42 : hudTop + 100); ctx.scale(pop, pop);
    outlined(CO.text, 0, 0, CO.size, CO.color, 900, CO.mid ? "center" : "right"); ctx.restore(); ctx.globalAlpha = 1;
  }
  if (flashA > 0.005) { ctx.globalAlpha = flashA; ctx.fillStyle = flashColor; ctx.fillRect(-20, -20, FW + 40, FH + 40); ctx.globalAlpha = 1; }
}
const countOn = a => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i].on) n++; return n; };
export const qa = () => ({ particles: pCount, sheets: countOn(SH), rings: countOn(RG), callout: CO.on ? CO.text : null, quality, avgMs: +avgMs.toFixed(2), ult: ult ? { p: ult.p, t: +ult.t.toFixed(2) } : null, mini: !!mini, combo, scale: timeScale(), sheetsReady: sheetsReady(), reduced: REDUCED });
export function setQuality(v) { quality = v; }
export function prewarm(colors, bullets) {
  const jobs = [];
  for (const c of colors) jobs.push(() => glow(c));
  for (const [c, tl] of bullets) jobs.push(() => { bullet(c, tl); capsule(c); });
  for (const c of ["#ffe45c", "#ff9ec4", "#7fe3ff", "#9dffb8", "#ffd23a"]) jobs.push(() => gemTex(c));
  for (const [size, col] of [[18, "#ffe45c"], [21, "#ffe45c"], [21, "#ffb347"], [24, "#ffb347"], [28, "#ff9ec4"]]) jobs.push(() => { txtSprite(L(" 콤보"), size, col, 900); for (let d = 0; d < 10; d++) glyph(String(d), size, col); });
  const step = () => { const t = performance.now(); while (jobs.length && performance.now() - t < 6) jobs.shift()(); if (jobs.length) setTimeout(step, 30); };
  setTimeout(step, 200);
}
export function reset() {
  for (const p of P) p.on = false; pCount = 0;
  for (const s of SH) s.on = false; for (const r of RG) r.on = false; CO.on = false;
  combo = 0; comboT = 0; multi = 0; bestShown = 0; ult = null; mini = null; chain = null; banner = null; boss = null; stomps = [];
  slowFrames = 0; fastFrames = 0; avgMs = 16;
  dimA = dimTarget = 0; slowT = slowDur = 0; hitStop = 0; flashA = 0; shakeA = 0; punch = 0; planeFlash = 0; speedTarget = speedK = 0;
}
