import { EDITION } from "./edition.js?v=mxy0btvt";
const W = typeof window !== "undefined" ? window : null;
const SILENT = !W || !!(W.navigator && W.navigator.webdriver) || !(W.AudioContext || W.webkitAudioContext);
const now = () => (W && W.performance ? W.performance.now() : Date.now());
const MAX_VOICES = 12;
const VOL = 1.0;
const SHOUT_GAP = 4500;
const noiseBufs = new WeakMap();
function noiseBuf(c) {
  let b = noiseBufs.get(c);
  if (!b) { b = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noiseBufs.set(c, b); }
  return b;
}
function env(c, t, vol, attack, dur) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  return g;
}
function tone(c, out, t, { type = "sine", f, f2, dur, vol, attack = 0.004, detune = 0, lfo = 0, lfoDepth = 0 }) {
  const o = c.createOscillator(), g = env(c, t, vol, attack, dur);
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  if (detune) o.detune.setValueAtTime(detune, t);
  if (lfo) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = lfo; lg.gain.value = lfoDepth; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function hiss(c, out, t, { dur, vol, type = "lowpass", f = 1200, f2, q = 0.8, attack = 0.004, lfo = 0, lfoDepth = 0 }) {
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = env(c, t, vol, attack, dur);
  s.buffer = noiseBuf(c); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
  if (lfo) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = lfo; lg.gain.value = lfoDepth; l.connect(lg); lg.connect(fl.frequency); l.start(t); l.stop(t + dur + 0.05); }
  s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.05);
}
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
const lvVol = (lv, base) => base * (0.82 + Math.min(8, lv) * 0.045);
const R = {
  shot(c, o, t, lv) {
    const v = lvVol(lv, 0.09);
    tone(c, o, t, { type: "square", f: 960, f2: 480, dur: 0.06, vol: v * 0.55 });
    tone(c, o, t, { type: "triangle", f: 1440, f2: 720, dur: 0.05, vol: v * 0.5 });
    if (lv >= 2) tone(c, o, t + 0.012, { type: "square", f: 900, f2: 450, dur: 0.06, vol: v * 0.4, detune: 14 });
    if (lv >= 4) tone(c, o, t, { type: "sine", f: 300, f2: 120, dur: 0.09, vol: v * 1.1 });
    if (lv >= 7) tone(c, o, t, { type: "triangle", f: 2600, f2: 1900, dur: 0.05, vol: v * 0.35 });
    return 0.1;
  },
  laser(c, o, t, lv) {
    const v = lvVol(lv, 0.08);
    tone(c, o, t, { type: "sawtooth", f: 2100, f2: 380, dur: 0.13, vol: v * 0.45 });
    tone(c, o, t, { type: "square", f: 1600, f2: 700, dur: 0.1, vol: v * 0.3, detune: 9 });
    if (lv >= 4) tone(c, o, t, { type: "square", f: 1050, f2: 190, dur: 0.14, vol: v * 0.35 });
    if (lv >= 6) tone(c, o, t, { type: "sine", f: 170, f2: 80, dur: 0.16, vol: v * 1.0 });
    if (lv >= 8) tone(c, o, t, { type: "triangle", f: 3200, f2: 1300, dur: 0.12, vol: v * 0.4, lfo: 30, lfoDepth: 300 });
    return 0.17;
  },
  missile(c, o, t, lv) {
    const v = lvVol(lv, 0.11);
    hiss(c, o, t, { type: "bandpass", f: 500, f2: 2600, dur: 0.34, vol: v * 0.9, q: 1.2, attack: 0.04 });
    tone(c, o, t, { type: "triangle", f: 190, f2: 520, dur: 0.28, vol: v * 0.35 });
    if (lv >= 5) tone(c, o, t, { type: "sine", f: 110, f2: 55, dur: 0.18, vol: v * 0.9 });
    if (lv >= 7) hiss(c, o, t + 0.05, { type: "bandpass", f: 300, f2: 1800, dur: 0.4, vol: v * 0.6, q: 1 });
    return 0.42;
  },
  missileHit(c, o, t, lv) {
    const v = lvVol(lv, 0.17);
    tone(c, o, t, { type: "sine", f: 150, f2: 45, dur: 0.24, vol: v });
    hiss(c, o, t, { f: 1800, f2: 220, dur: 0.22, vol: v * 0.6 });
    if (lv >= 6) tone(c, o, t, { type: "sine", f: 75, f2: 35, dur: 0.32, vol: v * 0.8 });
    return 0.32;
  },
  bolt(c, o, t, lv) {
    const v = lvVol(lv, 0.1), n = 4 + lv;
    for (let i = 0; i < n; i++) hiss(c, o, t + Math.random() * 0.14, { type: "highpass", f: 2600 + Math.random() * 2000, dur: 0.018 + Math.random() * 0.02, vol: v * 0.8, attack: 0.001 });
    tone(c, o, t, { type: "square", f: 2300, f2: 600, dur: 0.08, vol: v * 0.35 });
    if (lv >= 5) tone(c, o, t, { type: "sine", f: 95, f2: 60, dur: 0.22, vol: v * 0.9 });
    if (lv >= 7) hiss(c, o, t + 0.04, { f: 420, f2: 120, dur: 0.38, vol: v * 0.6 });
    return 0.42;
  },
  orb(c, o, t, lv) {
    const v = lvVol(lv, 0.075);
    tone(c, o, t, { f: 330, dur: 0.24, vol: v, attack: 0.02, lfo: 9, lfoDepth: 6 });
    tone(c, o, t, { f: 495, dur: 0.2, vol: v * 0.55, attack: 0.02 });
    if (lv >= 7) tone(c, o, t, { f: 165, dur: 0.26, vol: v * 0.8, attack: 0.02 });
    if (lv >= 8) tone(c, o, t, { type: "triangle", f: 990, dur: 0.16, vol: v * 0.3, attack: 0.02 });
    return 0.28;
  },
  bombDrop(c, o, t, lv) { tone(c, o, t, { type: "triangle", f: 700, f2: 240, dur: 0.18, vol: lvVol(lv, 0.05) }); return 0.2; },
  bomb(c, o, t, lv) {
    const v = lvVol(lv, 0.24);
    tone(c, o, t, { type: "sine", f: 120, f2: 34, dur: 0.6, vol: v });
    hiss(c, o, t, { f: 2400, f2: 110, dur: 0.7, vol: v * 0.75, attack: 0.003 });
    tone(c, o, t, { type: "triangle", f: 240, f2: 60, dur: 0.25, vol: v * 0.4 });
    if (lv >= 7) tone(c, o, t + 0.02, { type: "sine", f: 62, f2: 30, dur: 0.8, vol: v * 0.8 });
    if (lv >= 8) for (let i = 0; i < 6; i++) hiss(c, o, t + 0.15 + Math.random() * 0.4, { type: "highpass", f: 3000, dur: 0.03, vol: v * 0.25, attack: 0.001 });
    return 0.85;
  },
  boom(c, o, t, lv) {
    const v = lvVol(lv, 0.1);
    hiss(c, o, t, { type: "bandpass", f: 900, dur: 0.7, vol: v, q: 3, attack: 0.12, lfo: 11, lfoDepth: 550 });
    tone(c, o, t, { type: "triangle", f: 420, dur: 0.6, vol: v * 0.3, attack: 0.1, lfo: 11, lfoDepth: 90 });
    if (lv >= 7) tone(c, o, t, { type: "triangle", f: 840, dur: 0.55, vol: v * 0.18, attack: 0.1, lfo: 11, lfoDepth: 160 });
    return 0.72;
  },
  hit(c, o, t) { tone(c, o, t, { type: "triangle", f: 1500 + Math.random() * 200, f2: 900, dur: 0.03, vol: 0.045 }); return 0.04; },
  pop(c, o, t, lv = 1) {
    const k = 0.9 + Math.random() * 0.2;
    tone(c, o, t, { f: 420 * k, f2: 1000 * k, dur: 0.07, vol: 0.09 });
    hiss(c, o, t, { type: "highpass", f: 2200, dur: 0.05, vol: 0.04 });
    if (lv >= 3) tone(c, o, t, { type: "sine", f: 160, f2: 60, dur: 0.12, vol: 0.06 + Math.min(8, lv) * 0.008 });
    if (lv >= 6) hiss(c, o, t, { f: 1600, f2: 300, dur: 0.12, vol: 0.04 });
    return 0.12;
  },
  bigPop(c, o, t, lv) {
    tone(c, o, t, { type: "sine", f: 130, f2: 45, dur: 0.22, vol: 0.16 });
    hiss(c, o, t, { f: 2600, f2: 300, dur: 0.24, vol: 0.09 });
    tone(c, o, t, { f: 520, f2: 1300, dur: 0.08, vol: 0.08 });
    tone(c, o, t + 0.06, { type: "triangle", f: 2400, f2: 3200, dur: 0.1, vol: 0.03 });
    return 0.28;
  },
  levelBlast(c, o, t, lv) {
    tone(c, o, t, { type: "sine", f: 90, f2: 38, dur: 0.5, vol: 0.26 });
    tone(c, o, t, { type: "triangle", f: 220, f2: 70, dur: 0.3, vol: 0.12 });
    hiss(c, o, t, { type: "bandpass", f: 400, f2: 5200, dur: 0.45, vol: 0.12, q: 0.9, attack: 0.02 });
    for (let i = 0; i < 5 + Math.min(8, lv); i++) tone(c, o, t + 0.12 + i * 0.035, { type: "triangle", f: NOTE(84 + (i * 5) % 24), dur: 0.12, vol: 0.025 });
    return 0.62;
  },
  ultStart(c, o, t, p) {
    const base = [60, 65, 62, 67][p | 0] || 60;
    tone(c, o, t, { type: "sine", f: 70, f2: 32, dur: 0.8, vol: 0.28 });
    hiss(c, o, t, { type: "bandpass", f: 300, f2: 4000, dur: 0.6, vol: 0.12, q: 0.8, attack: 0.05 });
    [0, 4, 7, 12].forEach((n, i) => { tone(c, o, t + 0.08 + i * 0.07, { type: "square", f: NOTE(base + 12 + n), dur: 0.16, vol: 0.04 }); tone(c, o, t + 0.08 + i * 0.07, { type: "triangle", f: NOTE(base + 12 + n), dur: 0.2, vol: 0.07 }); });
    for (const n of [0, 4, 7, 12]) tone(c, o, t + 0.42, { type: "triangle", f: NOTE(base + 24 + n), dur: 0.7, vol: 0.045, attack: 0.02 });
    hiss(c, o, t + 0.42, { type: "highpass", f: 6500, dur: 0.6, vol: 0.04, attack: 0.03 });
    return 1.15;
  },
  ultHit(c, o, t, p) {
    p = p | 0;
    if (p === 0) { for (let i = 0; i < 5; i++) hiss(c, o, t + Math.random() * 0.08, { type: "highpass", f: 2800 + Math.random() * 2000, dur: 0.025, vol: 0.09, attack: 0.001 }); tone(c, o, t, { type: "sine", f: 110, f2: 50, dur: 0.2, vol: 0.14 }); }
    else if (p === 1) { tone(c, o, t, { type: "triangle", f: NOTE(84 + ((Math.random() * 4) | 0) * 3), dur: 0.16, vol: 0.07 }); tone(c, o, t, { f: 500, f2: 1400, dur: 0.1, vol: 0.06 }); }
    else if (p === 2) { tone(c, o, t, { type: "sine", f: 140, f2: 40, dur: 0.24, vol: 0.16 }); hiss(c, o, t, { f: 2000, f2: 200, dur: 0.25, vol: 0.09 }); }
    else { tone(c, o, t, { type: "sine", f: 80, f2: 35, dur: 0.3, vol: 0.22 }); hiss(c, o, t, { f: 700, f2: 120, dur: 0.22, vol: 0.1 }); }
    return 0.3;
  },
  ultStar(c, o, t) {
    [79, 83, 86, 91, 95].forEach((n, i) => { tone(c, o, t + i * 0.08, { type: "triangle", f: NOTE(n), dur: 0.35, vol: 0.07 }); tone(c, o, t + i * 0.08, { f: NOTE(n + 12), dur: 0.2, vol: 0.025 }); });
    hiss(c, o, t + 0.2, { type: "highpass", f: 6500, dur: 0.6, vol: 0.035, attack: 0.05 });
    return 0.9;
  },
  ultStarGet(c, o, t) {
    tone(c, o, t, { type: "sine", f: 90, f2: 45, dur: 0.3, vol: 0.18 });
    tone(c, o, t, { f: 500, f2: 2200, dur: 0.3, vol: 0.07 });
    tone(c, o, t + 0.1, { type: "triangle", f: NOTE(91), dur: 0.35, vol: 0.07 });
    return 0.45;
  },
  bossRumble(c, o, t) {
    hiss(c, o, t, { f: 260, f2: 90, dur: 1.4, vol: 0.14, attack: 0.25, lfo: 7, lfoDepth: 60 });
    tone(c, o, t, { type: "sine", f: 55, f2: 42, dur: 1.4, vol: 0.18, attack: 0.25, lfo: 6, lfoDepth: 4 });
    return 1.5;
  },
  bossPhase(c, o, t) {
    tone(c, o, t, { type: "sine", f: 110, f2: 40, dur: 0.4, vol: 0.22 });
    hiss(c, o, t, { f: 3000, f2: 200, dur: 0.35, vol: 0.1 });
    tone(c, o, t + 0.05, { type: "triangle", f: NOTE(79), dur: 0.12, vol: 0.06 }); tone(c, o, t + 0.15, { type: "triangle", f: NOTE(84), dur: 0.25, vol: 0.06 });
    return 0.5;
  },
  chainBoom(c, o, t) {
    for (let i = 0; i < 8; i++) { const s = t + i * 0.13; tone(c, o, s, { type: "sine", f: 140 - i * 6, f2: 40, dur: 0.22, vol: 0.12 }); hiss(c, o, s, { f: 2400, f2: 250, dur: 0.2, vol: 0.06 }); }
    tone(c, o, t + 1.15, { type: "sine", f: 70, f2: 28, dur: 1.0, vol: 0.26 }); hiss(c, o, t + 1.15, { f: 3000, f2: 90, dur: 1.0, vol: 0.12 });
    for (let i = 0; i < 10; i++) tone(c, o, t + 1.3 + i * 0.05, { type: "triangle", f: NOTE(88 + (i * 7) % 15), dur: 0.15, vol: 0.025 });
    return 2.3;
  },
  bossHit(c, o, t) {
    tone(c, o, t, { type: "square", f: 190, f2: 120, dur: 0.09, vol: 0.06 });
    tone(c, o, t, { type: "triangle", f: 640, f2: 420, dur: 0.07, vol: 0.05 });
    return 0.1;
  },
  bossDown(c, o, t) {
    R.bomb(c, o, t, 8);
    const fan = [72, 76, 79, 84];
    fan.forEach((n, i) => { tone(c, o, t + 0.3 + i * 0.12, { type: "square", f: NOTE(n), dur: 0.14, vol: 0.06 }); tone(c, o, t + 0.3 + i * 0.12, { type: "triangle", f: NOTE(n), dur: 0.16, vol: 0.09 }); });
    for (const n of [84, 88, 91]) tone(c, o, t + 0.8, { type: "triangle", f: NOTE(n), dur: 0.8, vol: 0.07, attack: 0.01 });
    tone(c, o, t + 0.8, { type: "square", f: NOTE(60), dur: 0.6, vol: 0.05, attack: 0.01 });
    return 1.65;
  },
  playerHit(c, o, t) {
    tone(c, o, t, { type: "square", f: 420, f2: 110, dur: 0.32, vol: 0.07 });
    tone(c, o, t, { type: "triangle", f: 300, f2: 80, dur: 0.36, vol: 0.12 });
    hiss(c, o, t, { f: 900, f2: 200, dur: 0.2, vol: 0.08 });
    return 0.38;
  },
  shieldOn(c, o, t) {
    tone(c, o, t, { f: 600, f2: 1500, dur: 0.32, vol: 0.08, attack: 0.02 });
    tone(c, o, t + 0.04, { type: "triangle", f: 900, f2: 2200, dur: 0.3, vol: 0.06, attack: 0.02, detune: 8 });
    tone(c, o, t + 0.2, { f: 1760, dur: 0.25, vol: 0.05 });
    return 0.46;
  },
  shieldBreak(c, o, t) {
    hiss(c, o, t, { type: "highpass", f: 3200, dur: 0.24, vol: 0.09, attack: 0.002 });
    tone(c, o, t, { f: 1300, f2: 320, dur: 0.3, vol: 0.08 });
    tone(c, o, t + 0.03, { type: "triangle", f: 2000, f2: 900, dur: 0.12, vol: 0.05 });
    return 0.32;
  },
  star(c, o, t) {
    tone(c, o, t, { f: 1319, dur: 0.22, vol: 0.09 }); tone(c, o, t, { type: "triangle", f: 2638, dur: 0.12, vol: 0.025 });
    tone(c, o, t + 0.07, { f: 1976, dur: 0.3, vol: 0.09 }); tone(c, o, t + 0.07, { type: "triangle", f: 3952, dur: 0.14, vol: 0.02 });
    return 0.38;
  },
  levelup(c, o, t, lv) {
    const up = [72, 76, 79, 84, 88];
    up.forEach((n, i) => { const s = t + i * 0.07; tone(c, o, s, { type: "square", f: NOTE(n), dur: 0.11, vol: 0.05 }); tone(c, o, s, { type: "triangle", f: NOTE(n), dur: 0.13, vol: 0.085 }); });
    const end = t + 0.36, chord = lv >= 7 ? [84, 88, 91, 96] : [84, 88, 91];
    for (const n of chord) tone(c, o, end, { type: "triangle", f: NOTE(n), dur: 0.6, vol: 0.065, attack: 0.01 });
    if (lv >= 4) tone(c, o, end, { type: "square", f: NOTE(48), dur: 0.5, vol: 0.05, attack: 0.01 });
    hiss(c, o, end, { type: "highpass", f: 6000, dur: 0.5, vol: 0.035, attack: 0.02 });
    return 0.98;
  },
  correct(c, o, t) { tone(c, o, t, { type: "triangle", f: NOTE(79), dur: 0.16, vol: 0.09 }); tone(c, o, t + 0.09, { type: "triangle", f: NOTE(86), dur: 0.3, vol: 0.09 }); R.shieldOn(c, o, t + 0.1); return 0.6; },
  fork(c, o, t) {
    tone(c, o, t, { type: "triangle", f: NOTE(84), dur: 0.14, vol: 0.09 }); tone(c, o, t + 0.1, { type: "triangle", f: NOTE(91), dur: 0.3, vol: 0.09 });
    tone(c, o, t, { f: 500, f2: 1800, dur: 0.22, vol: 0.05 });
    return 0.42;
  },
  bossWarn(c, o, t) { for (const [i, f] of [[0, 220], [1, 165], [2, 220], [3, 165]]) tone(c, o, t + i * 0.24, { type: "square", f, dur: 0.22, vol: 0.05, attack: 0.02 }); return 1.0; },
  warn(c, o, t) { tone(c, o, t, { type: "square", f: 700, dur: 0.12, vol: 0.05 }); tone(c, o, t + 0.22, { type: "square", f: 700, dur: 0.12, vol: 0.05 }); return 0.36; },
  wrong(c, o, t) { tone(c, o, t, { f: 240, f2: 160, dur: 0.2, vol: 0.08 }); return 0.22; },
  tap(c, o, t) { tone(c, o, t, { type: "triangle", f: 1200, f2: 1500, dur: 0.06, vol: 0.06 }); return 0.07; },
};
const GAP = { shot: 120, laser: 180, missile: 200, missileHit: 90, bolt: 120, orb: 140, bombDrop: 300, bomb: 150, boom: 250, hit: 70, pop: 45, bossHit: 200, bossDown: 0, playerHit: 200, shieldOn: 300, shieldBreak: 200, star: 80, levelup: 300, correct: 300, fork: 200, bossWarn: 1000, warn: 400, wrong: 300, tap: 80, bigPop: 90, levelBlast: 300, ultStart: 800, ultHit: 70, bossRumble: 1200, bossPhase: 300, chainBoom: 1000, ultStar: 800, ultStarGet: 500, drone: 300, sweep: 150, stealth: 1500 };
const PRIO = new Set(["levelup", "correct", "fork", "bossDown", "playerHit", "shieldBreak", "shieldOn", "bossWarn", "bomb", "star", "levelBlast", "ultStart", "bossPhase", "chainBoom", "bossRumble", "ultStar", "ultStarGet"]);
const GATE_OK = new Set(["levelup", "correct", "fork", "levelBlast", "ultStarGet"]);
let ac = null, comp = null, master = null, sfxBus = null, voiceBus = null;
let enabled = true, gated = false, unlocked = false, hiddenPaused = false;
const last = {}, voices = [], log = [], t0 = now();
let pilotId = null, clips = {}, loading = {}, shoutUntil = 0, lastShoutAt = -1e9, shoutSrc = null;
function record(e) { e.t = Math.round(now() - t0); log.push(e); if (log.length > 600) log.splice(0, log.length - 600); }
function chain(c) {
  const k = c.createDynamicsCompressor();
  k.threshold.value = -20; k.knee.value = 10; k.ratio.value = 8; k.attack.value = 0.002; k.release.value = 0.18;
  const m = c.createGain(); m.gain.value = VOL;
  const s = c.createGain(), v = c.createGain(); v.gain.value = 1.15;
  s.connect(k); v.connect(k); k.connect(m); m.connect(c.destination);
  return { comp: k, master: m, sfxBus: s, voiceBus: v };
}
function ensure() {
  if (SILENT || ac) return ac;
  try {
    const AC = W.AudioContext || W.webkitAudioContext; ac = new AC();
    ({ comp, master, sfxBus, voiceBus } = chain(ac));
    master.gain.value = enabled ? VOL : 0;
  } catch (_) { ac = null; }
  return ac;
}
export function unlock() {
  if (SILENT || !enabled) return;
  const c = ensure(); if (!c) return;
  try {
    if (c.state !== "running") c.resume().catch(() => {});
    if (!unlocked) { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); }
  } catch (_) {}
  unlocked = true;
  loadSfx(); if (!window.ZScore) loadMusic();
  if (pilotId) loadPilot(pilotId);
  loadGuide();
}
export function setEnabled(on, gesture = false) {
  enabled = !!on;
  if (ac && master) { try { master.gain.setTargetAtTime(enabled ? VOL : 0, ac.currentTime, 0.02); } catch (_) {} }
  if (enabled && gesture) unlock();
  if (!enabled && shoutSrc) { try { shoutSrc.stop(); } catch (_) {} shoutSrc = null; }
  record({ name: "toggle", on: enabled });
}
export const isEnabled = () => enabled;
const MUSIC_URL = W ? new URL("../sfx/music/boss_theme.mp3", import.meta.url).href : null;
const MUSIC_VOL = 0.34, MUSIC_LOOP_END = 5443201 / 44100;
let musicBuf = null, musicLoading = false, musicSrc = null, musicGain = null, musicWant = false;
function loadMusic() {
  if (SILENT || !ac || musicLoading || musicBuf || !MUSIC_URL) return; musicLoading = true;
  fetch(MUSIC_URL).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => new Promise((res, rej) => ac.decodeAudioData(b, res, rej)))
    .then(buf => { musicBuf = buf; if (musicWant) startMusic(); }).catch(() => { musicLoading = false; });
}
function startMusic() {
  if (!ac || !musicBuf || musicSrc || !enabled) return;
  try {
    musicGain = ac.createGain(); musicGain.gain.value = 0; musicGain.connect(master);
    const src = ac.createBufferSource(); src.buffer = musicBuf; src.loop = true; src.loopEnd = Math.min(musicBuf.duration, MUSIC_LOOP_END);
    src.connect(musicGain); src.start(); musicSrc = src;
    musicGain.gain.setTargetAtTime(MUSIC_VOL, ac.currentTime, 0.4);
  } catch (_) { musicSrc = null; }
}
function stopMusic(fast) {
  if (!musicSrc) return; const src = musicSrc, g = musicGain; musicSrc = null; musicGain = null;
  try { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, fast ? 0.05 : 0.6); src.stop(t + (fast ? 0.4 : 3)); } catch (_) {}
}
export function bossMusic(on, fast = false) {
  on = !!on; if (on === musicWant) return; musicWant = on; record({ name: "music", on });
  if (on) { loadMusic(); startMusic(); } else stopMusic(fast);
}
export function gate(on) { gated = !!on; }
function prune(t) { for (let i = voices.length - 1; i >= 0; i--) if (voices[i].end <= t) voices.splice(i, 1); }
export function play(name, lv = 1) {
  const recipe = R[name] || (SFX_N[name] ? () => DUR[name] || 0.5 : null); if (!recipe) return false;
  const t = now(), e = { name, lv };
  if (!enabled) { e.blocked = "off"; record(e); return false; }
  if (gated && !GATE_OK.has(name)) { e.blocked = "gate"; record(e); return false; }
  if (t - (last[name] || -1e9) < (GAP[name] || 60)) { e.blocked = "rate"; record(e); return false; }
  prune(t);
  if (voices.length >= MAX_VOICES) {
    if (!PRIO.has(name)) { e.blocked = "cap"; record(e); return false; }
    const old = voices.findIndex(v => !v.prio); const victim = voices.splice(old >= 0 ? old : 0, 1)[0];
    if (victim && victim.gain && ac) { try { victim.gain.gain.setTargetAtTime(0, ac.currentTime, 0.008); } catch (_) {} }
    e.evicted = victim ? victim.name : null;
  }
  last[name] = t;
  let dur = 0.3, g = null;
  if (ac && ac.state === "running" && !hiddenPaused) {
    try {
      g = ac.createGain(); g.connect(sfxBus); const at = ac.currentTime + 0.005, sd = playSmp(name, g, at, lv);
      if (sd) { const lay = LAYER[name] || 0; dur = sd; if (lay) { const lg = ac.createGain(); lg.gain.value = lay; lg.connect(g); dur = Math.max(sd, recipe(ac, lg, at, lv)); } }
      else dur = recipe(ac, g, at, lv);
      setTimeout(() => { try { g.disconnect(); } catch (_) {} }, (dur + 0.3) * 1000); }
    catch (_) { g = null; }
  } else { e.silent = true; dur = DUR[name] || 0.3; }
  voices.push({ name, end: t + dur * 1000, gain: g, prio: PRIO.has(name) });
  e.voices = voices.length;
  record(e);
  return true;
}
const DUR = { shot: 0.1, laser: 0.17, missile: 0.42, missileHit: 0.32, bolt: 0.42, orb: 0.28, bombDrop: 0.2, bomb: 0.85, boom: 0.72, hit: 0.04, pop: 0.08, bossHit: 0.1, bossDown: 1.65, playerHit: 0.38, shieldOn: 0.46, shieldBreak: 0.32, star: 0.38, levelup: 0.98, correct: 0.6, fork: 0.42, bossWarn: 1.0, warn: 0.36, wrong: 0.22, tap: 0.07, bigPop: 0.28, levelBlast: 0.62, ultStart: 1.15, ultHit: 0.3, bossRumble: 1.5, bossPhase: 0.5, chainBoom: 2.3, ultStar: 0.9, ultStarGet: 0.45 };
const SFX_N = { shot: 3, laser: 3, missile: 3, missileHit: 2, bolt: 3, orb: 3, bomb: 2, boom: 2, hit: 3, pop: 3, bossHit: 2, shieldOn: 1, shieldBreak: 1, bombDrop: 1, bigPop: 1, levelBlast: 1, ultStart: 1, ultHit: 1, ultStar: 1, ultStarGet: 1, bossRumble: 1, bossPhase: 1, chainBoom: 1, bossDown: 1, playerHit: 1, star: 1, levelup: 1, correct: 1, fork: 1, bossWarn: 1, warn: 1, wrong: 1, tap: 1, drone: 1, stealth: 1, sweep: 1 };
const SFX_FILES = W ? { base: new URL("../sfx/", import.meta.url).href, map: Object.fromEntries(Object.entries(SFX_N).map(([k, n]) => [k, Array.from({ length: n }, (_, i) => k + (i + 1) + ".mp3")])),
  vol: { shot: 0.45, laser: 0.5, missile: 0.55, missileHit: 0.6, bolt: 0.5, orb: 0.5, bomb: 0.8, boom: 0.75, hit: 0.35, pop: 0.5, bossHit: 0.6, shieldOn: 0.6, shieldBreak: 0.7, drone: 0.22, sweep: 0.5, stealth: 0.85, bigPop: 0.5, ultHit: 0.45, star: 0.6, tap: 0.45, fork: 0.6, warn: 0.6, wrong: 0.55, correct: 0.7, bombDrop: 0.5 } } : null;
const LAYER = {};
const smpBufs = {}; let sfxLoading = false;
function loadSfx() {
  if (SILENT || !ac || sfxLoading || !SFX_FILES) return;
  sfxLoading = true;
  for (const [k, files] of Object.entries(SFX_FILES.map)) {
    smpBufs[k] = [];
    files.forEach(f => fetch(SFX_FILES.base + f).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then(buf => new Promise((ok, no) => { const p = ac.decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); }))
      .then(b => smpBufs[k].push(b)).catch(() => {}));
  }
}
function playSmp(name, out, t, lv) {
  const L = smpBufs[name]; if (!L || !L.length) return 0;
  const b = L[Math.floor(Math.random() * L.length)], s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = b; s.playbackRate.value = (0.94 + Math.random() * 0.12) * (1 - Math.min(6, lv - 1) * 0.015);
  g.gain.value = (SFX_FILES.vol && SFX_FILES.vol[name] || 0.8) * (0.85 + Math.min(8, lv) * 0.04);
  s.connect(g); g.connect(out); s.start(t);
  return b.duration / s.playbackRate.value;
}
const VOICE = {};
if (EDITION.shouts && EDITION.voices && EDITION.voices.table) for (const id of Object.keys(EDITION.voices.table)) {
  let l = null;
  try { l = EDITION.voices.lookup ? EDITION.voices.lookup(id) : null; } catch (_) { l = null; }
  VOICE[id] = l && l.length ? l : EDITION.voices.table[id];
}
const lastPick = {};
export function setPilot(id) {
  if (id === pilotId) return;
  pilotId = id;
  if (unlocked) loadPilot(id);
}
function loadPilot(id) {
  if (SILENT || !ac || loading[id] || !VOICE[id]) return;
  loading[id] = true; clips[id] = clips[id] || {};
  VOICE[id].forEach(([url], i) => {
    fetch(url).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then(buf => new Promise((ok, no) => { const p = ac.decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); }))
      .then(b => {
        let p = 0; const d = b.getChannelData(0); for (let k = 0; k < d.length; k += 2) p = Math.max(p, Math.abs(d[k]));
        clips[id][i] = { buf: b, gain: Math.min(2.5, 0.85 / Math.max(0.05, p)) };
      }).catch(() => {});
  });
}
function pick(id) {
  const n = VOICE[id] ? VOICE[id].length : 0; if (!n) return -1;
  let i = Math.floor(Math.random() * n);
  if (n > 1 && i === lastPick[id]) i = (i + 1 + Math.floor(Math.random() * (n - 1))) % n;
  lastPick[id] = i; return i;
}
export function shout(event, force = false) {
  const t = now(), e = { name: "shout", event, pilot: pilotId, force };
  if (!enabled) { e.blocked = "off"; record(e); return false; }
  if (!pilotId || !VOICE[pilotId]) { e.blocked = "none"; record(e); return false; }
  if (!force) {
    if (gated) { e.blocked = "gate"; record(e); return false; }
    if (t < shoutUntil) { e.blocked = "busy"; record(e); return false; }
    if (t - lastShoutAt < SHOUT_GAP) { e.blocked = "gap"; record(e); return false; }
  }
  if (shoutSrc) { try { shoutSrc.stop(); } catch (_) {} shoutSrc = null; e.cut = true; }
  const i = pick(pilotId), clip = clips[pilotId] && clips[pilotId][i];
  e.line = VOICE[pilotId][i][1];
  let dur = 1.6;
  if (clip && ac && ac.state === "running" && !hiddenPaused) {
    try {
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = clip.buf; g.gain.value = clip.gain; s.connect(g); g.connect(voiceBus);
      const at = ac.currentTime + 0.01; s.start(at); shoutSrc = s; dur = clip.buf.duration;
      s.onended = () => { if (shoutSrc === s) shoutSrc = null; };
      sfxBus.gain.cancelScheduledValues(at); sfxBus.gain.setTargetAtTime(0.5, at, 0.03); sfxBus.gain.setTargetAtTime(1, at + dur, 0.08);
    } catch (_) { e.silent = true; }
  } else e.silent = true;
  e.clip = !!clip; e.dur = Math.round(dur * 1000) / 1000;
  lastShoutAt = t; shoutUntil = t + dur * 1000;
  record(e);
  return true;
}
const GUIDE = {}; let guideBase = null, guideKeys = [], guideEnd = 0, guideCount = {};
export function setGuide(base, keys) { guideBase = base; guideKeys = keys || []; if (ac && unlocked) loadGuide(); }
function loadGuide() {
  if (!guideBase || !ac) return;
  for (const k of guideKeys) if (!GUIDE[k]) { GUIDE[k] = "loading"; fetch(guideBase + k + ".mp3").then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => ac.decodeAudioData(b)).then(buf => { GUIDE[k] = buf; }).catch(() => { delete GUIDE[k]; }); }
}
export function guide(key, maxN = 1, delay = 0) {
  const buf = GUIDE[key];
  if (!enabled || !ac || ac.state !== "running" || hiddenPaused || !buf || buf === "loading") return false;
  if ((guideCount[key] || 0) >= maxN) return false;
  const at = ac.currentTime + delay; if (at < guideEnd) return false;
  guideCount[key] = (guideCount[key] || 0) + 1;
  try {
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buf; g.gain.value = 1.15; src.connect(g); g.connect(voiceBus); src.start(at);
    sfxBus.gain.cancelScheduledValues(at); sfxBus.gain.setTargetAtTime(0.45, at, 0.03); sfxBus.gain.setTargetAtTime(1, at + buf.duration, 0.08);
  } catch (_) { return false; }
  guideEnd = at + buf.duration + 0.25; record({ name: "guide", key });
  return true;
}
export function guideReset(keep) { for (const k in guideCount) if (!keep || !keep.includes(k)) delete guideCount[k]; }
if (W && W.document) W.document.addEventListener("visibilitychange", () => {
  if (!ac) return;
  try { if (W.document.hidden) { hiddenPaused = true; ac.suspend(); } else { hiddenPaused = false; if (enabled) ac.resume().catch(() => {}); } } catch (_) {}
});
export const qa = {
  log: () => log.slice(),
  clear: () => { log.length = 0; },
  voices: () => { prune(now()); return voices.length; },
  state: () => ({ silent: SILENT, ctx: ac ? ac.state : null, enabled, gated, unlocked, pilot: pilotId, loaded: Object.keys(clips[pilotId] || {}).length }),
  voiceTable: () => JSON.parse(JSON.stringify(VOICE)),
  names: () => Object.keys(R),
  async render(name, lv = 1) {
    const OAC = W && (W.OfflineAudioContext || W.webkitOfflineAudioContext); if (!OAC || !R[name]) return null;
    const c = new OAC(1, 44100 * 2, 44100), ch = chain(c), g = c.createGain(); g.connect(ch.sfxBus);
    const dur = R[name](c, g, 0.01, lv), buf = await c.startRendering(), d = buf.getChannelData(0);
    let peak = 0, sum = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; }
    return { name, lv, dur, peak: +peak.toFixed(4), rms: +Math.sqrt(sum / d.length).toFixed(5) };
  },
  async clipCheck(id) {
    const OAC = W && (W.OfflineAudioContext || W.webkitOfflineAudioContext); if (!OAC) return null;
    const c = new OAC(1, 44100, 44100), out = [];
    for (const [url, line] of VOICE[id] || []) {
      try {
        const r = await fetch(url); if (!r.ok) { out.push({ url, line, error: "missing " + r.status }); continue; }
        const b = await c.decodeAudioData(await r.arrayBuffer()), d = b.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) p = Math.max(p, Math.abs(d[i]));
        out.push({ url, line, dur: +b.duration.toFixed(3), peak: +p.toFixed(3) });
      } catch (err) { out.push({ url, line, error: String(err) }); }
    }
    return out;
  },
};

export function score(theme, duck) { if (ac) window.ZScore.cue(ac, enabled ? theme : '', duck); }
