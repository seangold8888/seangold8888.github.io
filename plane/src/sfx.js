// 스카이 샷 소리 — 효과음은 전부 녹음 파일(sfx/ + 공용 assets/sfx). 조종사 외침은 카드게임·삼국지의 기존 함성 클립.
// 지킬 것: speechSynthesis 금지(아이패드 마이크가 죽는다). AudioContext 는 손가락이 닿을 때(사용자 동작 안에서)만 만들고 깨운다.
// 연사 안전: 소리마다 최소 간격, 동시에 울리는 소리 12개까지, 압축기로 찢어지지 않게. 문제 화면이 떠 있는 동안은 정답 축하음만.
// Node·자동화 브라우저(navigator.webdriver)에서는 소리를 내지 않는다(기록만 남는다).
import { EDITION } from "./edition.js?v=3";

const W = typeof window !== "undefined" ? window : null;
const SILENT = !W || !!(W.navigator && W.navigator.webdriver) || !(W.AudioContext || W.webkitAudioContext);
const now = () => (W && W.performance ? W.performance.now() : Date.now());
const MAX_VOICES = 12;
const VOL = 1.0;                         // 전체 볼륨(압축기 뒤). 최고값이 0.5 안팎에 머문다
const SHOUT_GAP = 4500;                 // 무기를 쓸 때 나오는 외침은 4.5초에 한 번까지

/* ---------- 소리 목록 ----------
   무기·맞는 소리(shot laser missile missileHit bolt orb bomb boom hit pop bossHit shieldOn shieldBreak)는 sfx/ 의 녹음(아래 SFX_N),
   나머지는 공용 녹음(assets/sfx, kit.js)을 겹쳐 쓴다. p(이름, 크기, { rate, at, dur }) */
const R = {
  bombDrop: p => p("whiff", 0.4),
  bigPop: p => { p("boom", 0.45); p("pop", 0.35); },
  // 무기 강화 장면
  levelBlast: p => { p("boombig", 0.4); p("whooshbig", 0.35); p("golden", 0.35, { at: 0.12 }); },
  // 필살기 시작(조종사마다 높이가 조금 다르다)
  ultStart: (p, i) => { p("boombig", 0.5); p("charge", 0.35, { dur: 0.7 }); p("unlock", 0.55, { at: 0.35, rate: [1, 1.12, 1.06, 0.92][i | 0] || 1 }); },
  // 필살기가 적을 터뜨림: 조종사마다 다른 결(번개 / 반짝 / 불꽃 / 쿵)
  ultHit: (p, i) => { i = i | 0; if (i === 0) p("zap", 0.55); else if (i === 1) { p("gem", 0.45); p("pop", 0.35); } else if (i === 2) p("fire", 0.6); else p("hitbig", 0.6); },
  ultStar: p => p("golden", 0.5),
  ultStarGet: p => { p("coin", 0.5); p("whoosh", 0.35); },
  bossRumble: p => p("storm", 0.55),
  bossPhase: p => { p("boombig", 0.45); p("warn", 0.3, { at: 0.1 }); },
  // 대장 물리침 연쇄 폭발(차례로 펑펑펑)
  chainBoom: p => { for (let i = 0; i < 8; i++) p("boom", 0.4, { at: i * 0.13, rate: 1.15 - i * 0.03 }); p("boombig", 0.7, { at: 1.15, rate: 0.85 }); p("sparkle", 0.35, { at: 1.35 }); },
  bossDown: p => { p("boombig", 0.6, { rate: 0.9 }); p("winbig", 0.55, { at: 0.3 }); },
  playerHit: p => p("hurt", 0.65),
  star: p => p("star", 0.45),
  levelup: p => p("levelup", 0.6),
  correct: p => { p("correct", 0.55); p("shield", 0.3, { at: 0.1 }); },
  fork: p => { p("turn", 0.5); p("whoosh", 0.3); },
  bossWarn: p => p("siren", 0.4),
  warn: p => p("warn", 0.35),
  wrong: p => p("no", 0.45),
  tap: p => p("tap", 0.35),
  // 12-23 콤보·위기·끝 화면·출발(전부 공용 녹음 assets/sfx)
  // 콤보 3부터 처치마다 마림바 한 음이 5음 음계(도 레 미 솔 라)로 올라가 10·20·30… 고비에서 두 옥타브 위 도에 닿고, 다음 고비까지 다시 올라간다. n = 지금 콤보 수
  comboNote: (p, n) => { n |= 0; const i = n % 10 === 0 ? 10 : n < 10 ? Math.max(0, n - 3) : n % 10; p("note_marimba", 0.5, { rate: Math.pow(2, (12 * Math.floor(i / 5) + [0, 2, 4, 7, 9][i % 5]) / 12) }); },
  comboUp: p => p("combo", 0.55),                                                    // 콤보 10·20·30… 고비
  multiKill: (p, n) => p("coin", 0.45, { rate: n >= 8 ? 1.26 : n >= 5 ? 1.12 : 1 }),   // 3·5·8마리 한꺼번에
  lowHeart: p => { p("thud", 0.7, { rate: 0.8, at: 0.1 }); p("thud", 0.7, { rate: 0.8, at: 0.32 }); },   // 하트 1개: 쿵-쿵 한 번만(다친 소리 0.1초 뒤)
  planeBoom: p => p("boombig", 0.7, { rate: 0.9 }),
  lose: p => p("lose", 0.5),
  fanfare: p => p("fanfare", 0.55),
  medal: p => p("medal", 0.5),
  go: p => { p("go", 0.5); p("whoosh", 0.35, { at: 0.04 }); },
};
// 12-25 별 구조 작전
Object.assign(R, {
  rescueCage: p => { p("golden", 0.4); p("whirl", 0.3); },
  rescueBreak: p => { p("m_glass", 0.65); p("boombig", 0.45); p("gem", 0.4, { at: 0.12 }); },     // 별 우리·방패 와장창
  rescueStar: p => { p("golden", 0.5); p("coin", 0.4, { at: 0.15 }); },
  rescueBomb: p => { p("whooshbig", 0.5); p("charge", 0.3, { dur: 0.5 }); },
  rescueWin: p => { p("fanfare", 0.55); p("cheer", 0.45, { at: 0.35 }); },
});
const KIT_NAMES = ["whiff", "boom", "boombig", "pop", "whoosh", "whooshbig", "golden", "charge", "unlock", "zap", "gem", "fire", "hitbig", "coin", "storm", "warn", "sparkle", "winbig", "hurt", "star", "levelup", "correct", "shield", "turn", "siren", "no", "tap", "note_marimba", "combo", "thud", "lose", "fanfare", "medal", "go"];
KIT_NAMES.push("m_glass", "whirl", "cheer", "m_metal");
const kit = W && W.GameSfx ? W.GameSfx.create({ ctx: () => ac, out: () => sfxBus, names: KIT_NAMES, max: 40 }) : null;
// 소리마다 최소 간격(ms). 바탕 탄은 1초에 8번까지.
const GAP = { shot: 120, laser: 180, missile: 200, missileHit: 90, bolt: 120, orb: 140, bombDrop: 300, bomb: 150, boom: 250, hit: 70, pop: 45, bossHit: 200, bossDown: 0, playerHit: 200, shieldOn: 300, shieldBreak: 200, star: 80, levelup: 300, correct: 300, fork: 200, bossWarn: 1000, warn: 400, wrong: 300, tap: 80, bigPop: 90, levelBlast: 300, ultStart: 800, ultHit: 70, bossRumble: 1200, bossPhase: 300, chainBoom: 1000, ultStar: 800, ultStarGet: 500, comboNote: 80, comboUp: 400, multiKill: 150, lowHeart: 600, planeBoom: 500, lose: 1000, fanfare: 1000, medal: 1000, go: 300 };
Object.assign(GAP, { rescueCage: 500, rescueBreak: 150, rescueStar: 300, rescueBomb: 200, rescueWin: 1000 });
// 꽉 찼을 때 오래된 소리를 밀어내고라도 꼭 나는 소리
const PRIO = new Set(["levelup", "correct", "fork", "bossDown", "playerHit", "shieldBreak", "shieldOn", "bossWarn", "bomb", "star", "levelBlast", "ultStart", "bossPhase", "chainBoom", "bossRumble", "ultStar", "ultStarGet", "comboUp", "lowHeart", "planeBoom", "lose", "fanfare", "medal", "go"]);
for (const n of ["rescueCage", "rescueBreak", "rescueStar", "rescueBomb", "rescueWin"]) PRIO.add(n);
// 문제 화면이 떠 있을 때도 나는 소리(정답 축하)
const GATE_OK = new Set(["levelup", "correct", "fork", "levelBlast", "ultStarGet"]);

/* ---------- 엔진 ---------- */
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
// 손가락이 닿을 때마다 부른다(첫 번째에 만들고, 잠들어 있으면 깨운다).
export function unlock() {
  if (SILENT || !enabled) return;
  const c = ensure(); if (!c) return;
  try {
    if (c.state !== "running") c.resume().catch(() => {});
    if (!unlocked) { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); }   // 옛 iOS 깨우기
  } catch (_) {}
  unlocked = true;
  loadSfx(); loadMusic();
  if (pilotId) loadPilot(pilotId);
  loadGuide();
}
// gesture: 손가락·클릭 처리 안에서 부를 때만 true(그때만 AudioContext 를 만들거나 깨운다).
export function setEnabled(on, gesture = false) {
  enabled = !!on;
  if (ac && master) { try { master.gain.setTargetAtTime(enabled ? VOL : 0, ac.currentTime, 0.02); } catch (_) {} }
  if (enabled && gesture) unlock();
  if (!enabled && shoutSrc) { try { shoutSrc.stop(); } catch (_) {} shoutSrc = null; }
  record({ name: "toggle", on: enabled });
}
export const isEnabled = () => enabled;

/* ---------- 대장 음악(12-09 대표님 "대장이 나오면 분위기가 바뀌어야 돼, 음악도 긴장되는 음악으로") ----------
   sfx/music/boss_theme.mp3 = Juhani Junkala "Epic Boss Battle [Seamlessly Looping]" (CC0, OpenGameArt). 평소엔 음악 없음 → 대장이 나오면 들어오고, 사라지면 천천히 빠진다. */
const MUSIC_URL = W ? new URL("../sfx/music/boss_theme.mp3", import.meta.url).href : null;
const MUSIC_VOL = 0.34, MUSIC_LOOP_END = 5443201 / 44100;   // 원본 wav 길이(mp3 끝 여백을 빼고 돈다)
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
// 문제·갈림길 화면이 떠 있는 동안 true. 그동안은 정답 축하음만 난다.
export function gate(on) { gated = !!on; }

function prune(t) { for (let i = voices.length - 1; i >= 0; i--) if (voices[i].end <= t) voices.splice(i, 1); }
export function play(name, lv = 1) {
  const recipe = R[name]; if (!recipe && !SFX_N[name]) return false;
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
      g = ac.createGain(); g.connect(sfxBus); dur = DUR[name] || 0.3;
      if (recipe) { if (kit) recipe((n, vol, o) => kit.play(n, { vol, out: g, ...o }), lv); }
      else dur = playSmp(name, g, ac.currentTime + 0.005, lv) || dur;
      setTimeout(() => { try { g.disconnect(); } catch (_) {} }, (dur + (recipe ? 2.2 : 0.3)) * 1000); }
    catch (_) { g = null; }
  } else { e.silent = true; dur = DUR[name] || 0.3; }
  voices.push({ name, end: t + dur * 1000, gain: g, prio: PRIO.has(name) });
  e.voices = voices.length;
  record(e);
  return true;
}
const DUR = { shot: 0.1, laser: 0.17, missile: 0.42, missileHit: 0.32, bolt: 0.42, orb: 0.28, bombDrop: 0.2, bomb: 0.85, boom: 0.72, hit: 0.04, pop: 0.08, bossHit: 0.1, bossDown: 1.65, playerHit: 0.38, shieldOn: 0.46, shieldBreak: 0.32, star: 0.38, levelup: 0.98, correct: 0.6, fork: 0.42, bossWarn: 1.0, warn: 0.36, wrong: 0.22, tap: 0.07, bigPop: 0.28, levelBlast: 0.62, ultStart: 1.15, ultHit: 0.3, bossRumble: 1.5, bossPhase: 0.5, chainBoom: 2.3, ultStar: 0.9, ultStarGet: 0.45, comboNote: 0.25, comboUp: 0.6, multiKill: 0.3, lowHeart: 0.6, planeBoom: 0.8, lose: 1.2, fanfare: 1.4, medal: 0.9, go: 0.7 };

Object.assign(DUR, { rescueCage: 0.8, rescueBreak: 1, rescueStar: 0.7, rescueBomb: 0.6, rescueWin: 2 });

/* ---------- 녹음 효과음(12-08 대표님 "무기 사운드가 1차원적") ----------
   sfx/ 의 CC0 녹음 소리. 이름마다 여러 개 중 무작위 한 개, 높낮이 ±6%, 단계가 오르면 조금 낮고 크게. */
const SFX_N = { shot: 3, laser: 3, missile: 3, missileHit: 2, bolt: 3, orb: 3, bomb: 2, boom: 2, hit: 3, pop: 3, bossHit: 2, shieldOn: 1, shieldBreak: 1 };   // 출처 sfx/CREDITS.txt (전부 CC0)
const SFX_FILES = W ? { base: new URL("../sfx/", import.meta.url).href, map: Object.fromEntries(Object.entries(SFX_N).map(([k, n]) => [k, Array.from({ length: n }, (_, i) => k + (i + 1) + ".mp3")])),
  vol: { shot: 0.45, laser: 0.5, missile: 0.55, missileHit: 0.6, bolt: 0.5, orb: 0.5, bomb: 0.8, boom: 0.75, hit: 0.35, pop: 0.5, bossHit: 0.6, shieldOn: 0.6, shieldBreak: 0.7 } } : null;
const smpBufs = {}; let sfxLoading = false;
function loadSfx() {
  if (kit && ac) kit.load();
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

/* ---------- 조종사 외침: 표는 판 설정(edition.js voices)에 있다 ----------
   가족판: 공통 표(edition voices.lookup)를 먼저, 못 읽으면 edition voices.table 의 옛 목록. shouts=false 인 판은 외침이 없다(효과음만).
   재생은 이 파일의 AudioContext 로 한다(효과음과 같은 압축기·덕킹). */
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
      .then(b => {                                                  // 클립마다 크기가 달라(최고 -9~0dB) 최고값을 맞춘다
        let p = 0; const d = b.getChannelData(0); for (let k = 0; k < d.length; k += 2) p = Math.max(p, Math.abs(d[k]));
        clips[id][i] = { buf: b, gain: Math.min(2.5, 0.85 / Math.max(0.05, p)) };
      }).catch(() => {});                                           // 없거나 못 읽으면 조용히 넘어간다
  });
}
// 같은 클립이 두 번 연달아 나오지 않게 무작위로 고른다.
function pick(id) {
  const n = VOICE[id] ? VOICE[id].length : 0; if (!n) return -1;
  let i = Math.floor(Math.random() * n);
  if (n > 1 && i === lastPick[id]) i = (i + 1 + Math.floor(Math.random() * (n - 1))) % n;
  lastPick[id] = i; return i;
}
// event: 무엇 때문에 외치는가(upgrade·fork·shield·bomb·bossDown·boss 등, 기록용).
// force: 정답 보상(무기 강화·갈래 고르기·보호막)과 대장 물리침 — 4.5초 간격을 건너뛰고 문제 화면 중에도 난다. 하던 외침은 끊는다(겹치지 않음).
// 그 밖(폭탄 터짐·대장 등장)은 4.5초에 한 번까지, 다른 외침이 끝난 뒤에만.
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
      sfxBus.gain.cancelScheduledValues(at); sfxBus.gain.setTargetAtTime(0.5, at, 0.03); sfxBus.gain.setTargetAtTime(1, at + dur, 0.08);   // 외침이 잘 들리게 효과음을 잠깐 줄인다
    } catch (_) { e.silent = true; }
  } else e.silent = true;
  e.clip = !!clip; e.dur = Math.round(dur * 1000) / 1000;
  lastShoutAt = t; shoutUntil = t + dur * 1000;
  record(e);
  return true;
}

/* ---------- 음성 안내(11-29, 공개판만 — edition.voiceGuide) ----------
   글 못 읽는 아이용 짧은 안내(녹음 mp3). 판마다 같은 말은 maxN 번까지, 앞 안내가 끝난 뒤에만, 외침과 같은 목소리 통로(voiceBus). */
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

/* ---------- 화면이 가려지면 쉬기 ---------- */
if (W && W.document) W.document.addEventListener("visibilitychange", () => {
  if (!ac) return;
  try { if (W.document.hidden) { hiddenPaused = true; ac.suspend(); } else { hiddenPaused = false; if (enabled) ac.resume().catch(() => {}); } } catch (_) {}
});

/* ---------- 점검용(?qa=1) ---------- */
export const qa = {
  log: () => log.slice(),
  clear: () => { log.length = 0; },
  voices: () => { prune(now()); return voices.length; },
  state: () => ({ silent: SILENT, ctx: ac ? ac.state : null, enabled, gated, unlocked, pilot: pilotId, loaded: Object.keys(clips[pilotId] || {}).length }),
  voiceTable: () => JSON.parse(JSON.stringify(VOICE)),
  names: () => Object.keys(R),
  // 소리 하나를 OfflineAudioContext 로 실제 만들어 최고값을 잰다(같은 압축기·볼륨 사슬을 거친다).
  async render(name, lv = 1) {
    const OAC = W && (W.OfflineAudioContext || W.webkitOfflineAudioContext); if (!OAC || !R[name]) return null;
    const c = new OAC(1, 44100 * 2, 44100), ch = chain(c), g = c.createGain(); g.connect(ch.sfxBus);
    const dur = R[name](c, g, 0.01, lv), buf = await c.startRendering(), d = buf.getChannelData(0);
    let peak = 0, sum = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; }
    return { name, lv, dur, peak: +peak.toFixed(4), rms: +Math.sqrt(sum / d.length).toFixed(5) };
  },
  // 조종사 클립을 받아 풀어 본다(길이·최고값).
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

/* ---------- 12-25 별 구조 작전 음악 ----------
   sfx/music/rescue_theme.mp3 = 일레븐랩스 음악으로 만든 곡. 작전이 시작될 때 처음 받는다. 못 받으면 공용 assets/bgm/story.mp3. 47초를 한 번 지나면 16.95~46.96초(16마디)를 돈다(이음새는 파일에 구워 둠). */
const RESCUE_URLS = W ? ["../sfx/music/rescue_theme.mp3?v=1", "../../assets/bgm/story.mp3"].map(u => new URL(u, import.meta.url).href) : [];
let resBuf = null, resTry = 0, resLoading = false, resSrc = null, resGain = null, resWant = false, resRate = 1, resPos = 0, resAt = 0;   // resPos = 곡의 어디까지 들었나(멈췄다 이으면 거기서)
export function loadRescue() {   // 지도 판을 열 때 미리 받는다(출동하자마자 음악이 나오게)
  if (SILENT || !ac || resLoading || resBuf || resTry >= RESCUE_URLS.length) return; resLoading = true;
  const own = resTry === 0;
  fetch(RESCUE_URLS[resTry]).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => new Promise((res, rej) => ac.decodeAudioData(b, res, rej)))
    .then(buf => { resBuf = { buf, own }; resLoading = false; if (resWant) startRescue(); }).catch(() => { resLoading = false; resTry++; if (resWant) loadRescue(); });
}
function markRescue() {   // 지금까지 들은 자리를 적는다(되돌이 구간을 넘었으면 안으로 접는다)
  if (!resSrc) return; const t = ac.currentTime, a = resSrc.loopStart, z = resSrc.loopEnd || resSrc.buffer.duration;
  resPos += (t - resAt) * resRate; resAt = t; if (resPos >= z) resPos = a + (resPos - a) % (z - a);
}
function startRescue() {
  if (!ac || !resBuf || resSrc || !enabled) return;
  try {
    resGain = ac.createGain(); resGain.gain.value = 0; resGain.connect(master);
    const src = ac.createBufferSource(); src.buffer = resBuf.buf; src.loop = true; if (resBuf.own) { src.loopStart = 16.950567; src.loopEnd = 46.955646; }
    src.playbackRate.value = resRate; src.connect(resGain); src.start(0, resPos); resSrc = src; resAt = ac.currentTime;
    resGain.gain.setTargetAtTime(resBuf.own ? 0.6 : 0.3, ac.currentTime, 0.3);
  } catch (_) { resSrc = null; }
}
// on: 작전 중. rate: 대장전은 조금 빠르게(1.06), 속살 마무리는 더 빠르게(1.14)
// fresh: 새 판(곡을 처음부터)
export function rescueMusic(on, rate = 1, fresh = false) {
  on = !!on; if (rate !== resRate) { markRescue(); resRate = rate; if (resSrc) try { resSrc.playbackRate.setTargetAtTime(rate, ac.currentTime, 0.3); } catch (_) {} }
  if (on === resWant) return; resWant = on; record({ name: "rescueMusic", on });
  if (on) { if (fresh) resPos = 0; loadRescue(); startRescue(); return; }
  if (!resSrc) return; markRescue(); const src = resSrc, g = resGain; resSrc = null; resGain = null;
  try { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.15); src.stop(t + 1); } catch (_) {}
}
// 별 친구가 생기는 순간
R.rescueFriend = p => { p("unlock", 0.55); p("gem", 0.4, { at: 0.2 }); p("cheer", 0.35, { at: 0.3 }); };
R.whirlShot = p => p("whirl", 0.35);
R.rescueFull = p => { p("m_metal", 0.4); p("charge", 0.35, { dur: 0.4 }); };     // 방패가 다 흔들려 별 우리를 뱉는다
Object.assign(GAP, { rescueFriend: 1000, rescueFull: 500 }); Object.assign(DUR, { rescueFriend: 1.4, rescueFull: 0.6 });
PRIO.add("rescueFriend"); PRIO.add("rescueFull"); GATE_OK.add("rescueFriend"); GATE_OK.add("rescueStar"); GATE_OK.add("rescueBreak");
