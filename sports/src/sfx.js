// 운동회 효과음: 전부 녹음 파일(assets/sfx, 공용 재생기 kit.js). speechSynthesis 는 절대 쓰지 않는다(아이패드 마이크가 죽는다).
// AudioContext 는 첫 손가락 입력 때 하나만 만들고 깨운다(iOS 는 입력 처리 안에서 만들어야 소리가 난다).
// Node·자동 검증 브라우저(navigator.webdriver)에서는 아무것도 안 한다.
// 해설(아나운서) 목소리 자리: voice(key) — 지금은 VOICE_CLIPS 가 비어 있어 효과음만 난다. 녹음 클립이 생기면 표에 주소만 넣는다.
const OK = typeof window !== "undefined" && !(typeof navigator !== "undefined" && navigator.webdriver);
const VOICE_MAX = 28;
let ac = null, master = null, on = true;
const NAMES = ["tap", "jump", "bigjump", "whoosh", "note_harp", "note_box", "sparkle", "combo", "no", "shield", "turn", "thud", "correct", "count", "go", "whistle", "cheer", "applause", "gem", "fanfare", "medal", "drumroll", "pop"];
const kit = OK && window.GameSfx ? window.GameSfx.create({ ctx: () => ac, out: () => master, names: NAMES, max: VOICE_MAX }) : null;
const last = {};
export const VOICE_CLIPS = {};   // 예: { nice: "audio/nice.mp3" } — 비어 있으면 무음
const clipCache = {};

export function setOn(v) { on = !!v; if (master) master.gain.value = on ? 0.6 : 0; }
export function isOn() { return on; }
export function context() { return ac; }
export function output() { return master; }
export function unlock() {
  if (!OK) return null;
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try {
      ac = new AC();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.2;
      master = ac.createGain(); master.gain.value = on ? 0.6 : 0;
      master.connect(comp); comp.connect(ac.destination);
      if (kit) kit.load();
    } catch (_) { ac = null; return null; }
  }
  if (ac.state === "suspended") ac.resume().catch(() => {});
  return ac;
}
const ready = () => (OK && on && ac && ac.state === "running" ? ac : null);
function gap(k, ms) { const now = performance.now(); if (now - (last[k] || 0) < ms) return false; last[k] = now; return true; }
// 다른 종목 파일도 이 두 함수로 소리를 낸다. 소리 끔·자동 검증이면 조용.
export function play(name, vol = 0.6, o = {}) { return ready() && kit ? kit.play(name, { vol, ...o }) : null; }
export function note(freq, vol = 0.4, o = {}) { return ready() && kit ? kit.note(freq, { vol, ...o }) : null; }
export function loadSounds(names) { if (kit && ac) kit.load(names); }
const C = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319, 1397, 1568, 1760, 2093];

export const sfx = {
  click: () => { play("tap", 0.35); },
  jump: () => { if (!gap("jump", 60)) return; play("jump", 0.5); },
  bigjump: () => { play("bigjump", 0.55); },
  whoosh: (fast = 1) => { if (!gap("whoosh", 120)) return; play("whoosh", 0.4, { rate: Math.max(0.8, Math.min(1.6, fast)) }); },
  ok: (combo = 0) => { note(C[Math.min(C.length - 1, combo % 10)], 0.45); },
  perfect: () => { play("sparkle", 0.6); },
  combo: n => { play("combo", 0.7, { rate: 1 + Math.min(6, Math.floor(n / 5)) * 0.05 }); },
  miss: () => { play("no", 0.5); },
  save: () => { play("shield", 0.45); },
  double: () => { sfx.bigjump(); play("correct", 0.55, { at: 0.08 }); sfx.crowd(1.2); },
  enter: () => { play("turn", 0.4); },
  bonk: () => { play("thud", 0.6); },
  join: () => { play("correct", 0.45); },
  beep: (hi = false) => { play(hi ? "go" : "count", 0.55); },
  whistle: () => { play("whistle", 0.4); },
  crowd: (power = 1) => { if (!gap("crowd", 250)) return; play(power >= 1 ? "cheer" : "applause", Math.min(0.75, 0.45 * power)); },
  rainbow: () => { play("gem", 0.6); play("sparkle", 0.45, { at: 0.12 }); },
  fanfare: () => { play("fanfare", 0.7); },
  medal: (kind = "gold") => { play("medal", 0.65, { rate: kind === "gold" ? 1 : kind === "silver" ? 0.89 : 0.79 }); },
  drumroll: (dur = 1.2) => { play("drumroll", 0.6, { dur }); },
  turn: () => { play("turn", 0.45); },
  pop: () => { play("pop", 0.45); },
  // 해설 목소리 자리(지금은 클립 없음 → 무음). key 예: "ready", "go", "nice", "perfect", "double", "gold", "teamWin"
  voice: key => {
    const url = VOICE_CLIPS[key]; if (!url || !OK || !on) return;
    try { const el = clipCache[key] || (clipCache[key] = new Audio(url)); el.currentTime = 0; el.play().catch(() => {}); } catch (_) {}
  },
};
