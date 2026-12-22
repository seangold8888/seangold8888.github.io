// 효과음은 모두 녹음 파일이다(assets/sfx, 공용 재생기 kit.js). 음성 합성은 쓰지 않는다.
const KIT = typeof window !== "undefined" ? window.GameSfx : null;
let ac = null, master = null, muted = false;
const kit = KIT && KIT.create({ ctx: () => ac, out: () => master, names: [
  "tap", "pop", "star", "coin", "no", "splash", "splashbig", "whoosh", "jump", "stamp", "levelup", "firework", "boom", "charge",
  "thud", "tick", "fanfare", "count", "go", "hurt", "note_marimba", "note_harp", "note_box"] });

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ac = new AC(); } catch (e) { return null; }
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ac.destination);
    if (kit) kit.load();
  }
  if (ac.state === "suspended") ac.resume().catch(() => {});
  return ac;
}

export function unlock() { ctx(); }
export function setMuted(m) { muted = !!m; if (master) master.gain.value = muted ? 0 : 0.55; }
export function now() { return ac ? ac.currentTime : 0; }

function play(name, vol = 0.6, o = {}) { if (!muted && kit && ctx()) kit.play(name, { vol, ...o }); }
function note(midi, vol = 0.4, o = {}) { if (!muted && kit && ctx()) kit.note(N(midi), { vol, ...o }); }

const N = n => 440 * Math.pow(2, (n - 69) / 12); // MIDI → Hz

export const sfx = {
  N,
  tap() { play("tap", 0.4); },
  chime(midi, vol = 0.2) { note(midi, Math.min(1, vol * 3)); },
  pop() { play("pop", 0.7); },
  star() { play("star", 0.45); },
  coin() { play("coin", 0.5); },
  wrong() { play("no", 0.5); },
  splash(big) { play(big ? "splashbig" : "splash", big ? 0.9 : 0.65); },
  whoosh() { play("whoosh", 0.45); },
  jump() { play("jump", 0.55); },
  build() { play("stamp", 0.6); },
  level() { play("levelup", 0.6); },
  boom() { play("boom", 0.55); play("firework", 0.75); },
  launch() { play("charge", 0.3, { dur: 0.7 }); },
  kick() { play("thud", 0.6); },
  hat() { play("tick", 0.18, { rate: 1.5 }); },
  pad(midis, dur) { midis.forEach(m => note(m, 0.13, { dur, kind: "harp" })); },
  bass(midi, dur) { note(midi, 0.4, { dur, kind: "marimba" }); },
  fanfare() { play("fanfare", 0.7); },
  count(go) { play(go ? "go" : "count", 0.55); },
  hit() { play("hurt", 0.65); },
};
