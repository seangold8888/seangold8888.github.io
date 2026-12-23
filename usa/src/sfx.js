// 효과음은 모두 녹음 파일이다(assets/sfx, 공용 재생기 kit.js). 음성 합성은 쓰지 않는다.
const KIT = typeof window !== "undefined" ? window.GameSfx : null;
let ac = null, master = null, muted = false;
const kit = KIT && KIT.create({ ctx: () => ac, out: () => master, names: [
  "tap", "pop", "star", "coin", "no", "splash", "splashbig", "whoosh", "jump", "stamp", "levelup", "firework", "boom", "charge",
  "thud", "tick", "fanfare", "count", "go", "hurt", "whistle", "applause", "unlock", "cheer",
  "drumroll", "boombig", "dash", "whooshbig", "shield", "note_marimba", "note_harp", "note_box"] });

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

// 달리는 동안 이어지는 반복음(엔진·바람). 파일 앞뒤 0.15초는 이음매용 여분이라 가운데 len 초만 돈다.
const LOOPS = { engine: { url: "sfx/engine.mp3?v=1", len: 2.5 }, wind: { url: "sfx/windloop.mp3?v=1", len: 3 } };
function prepLoop(name) {
  const L = LOOPS[name], a = ctx();
  if (!a || L.buf || L.wait || performance.now() < (L.retry || 0)) return;
  L.wait = fetch(L.url).then(r => { if (!r.ok) throw new Error(L.url); return r.arrayBuffer(); })
    .then(b => new Promise((ok, no) => a.decodeAudioData(b, ok, no))).then(b => { L.buf = b; }).catch(() => { L.wait = null; L.retry = performance.now() + 5000; }); // 못 받으면 5초 쉬었다가 다시
}

function stopLoop(name) {
  const L = LOOPS[name], src = L.src, g = L.gain;
  if (!src) return;
  L.src = L.gain = null; L.v = L.r = 0;
  try { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.03); src.stop(ac.currentTime + 0.15); } catch (e) { /* 이미 멈춤 */ }
}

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
  // 끝나는 순간 · 결과 카드 · 지도
  whistle() { play("whistle", 0.6); },
  spark() { play("star", 0.18, { rate: 1.5 }); },
  resultStar(i, at) { play("star", 0.95, { rate: [1, 1.12, 1.26][i], at }); },
  applause(at) { play("applause", 0.5, { at }); },
  stamp(at) { play("stamp", 1, { at, rate: 0.85 }); play("thud", 0.9, { at }); },
  softFanfare() { play("fanfare", 0.32); },
  unlockPin() { play("unlock", 1); play("star", 0.4, { at: 0.12, rate: 1.2 }); },
  cheer(vol = 0.6) { play("cheer", vol); },
  // 모래성
  waveRise() { play("splashbig", 0.25, { rate: 0.6 }); },
  heart(vol = 0.6) { play("thud", vol, { rate: 0.75 }); play("thud", vol * 0.7, { rate: 0.68, at: 0.13 }); },
  drumroll() { play("drumroll", 0.8); },
  bigBoom() { play("boombig", 0.8); play("splashbig", 1); },
  // 놀이기구
  dash() { play("dash", 0.6); },
  whooshBig() { play("whooshbig", 0.6); },
  shield() { play("shield", 0.5); },
  prepLoop(name) { if (kit) prepLoop(name); },
  // 매 프레임 불러도 된다: 없으면 켜고, 있으면 크기·높이만 부드럽게 바꾼다.
  loop(name, vol, rate = 1) {
    const L = LOOPS[name];
    if (muted) { stopLoop(name); return; }
    if (!L.src) {
      if (!L.buf || !ctx()) { prepLoop(name); return; }
      L.gain = ac.createGain(); L.gain.gain.value = 0.0001; L.gain.connect(master);
      L.src = ac.createBufferSource(); L.src.buffer = L.buf;
      L.src.loop = true; L.src.loopStart = 0.15; L.src.loopEnd = 0.15 + L.len;
      L.src.playbackRate.value = rate;
      L.src.connect(L.gain); L.src.start(0, 0.15);
    }
    if (Math.abs(vol - (L.v || 0)) > 0.01) { L.v = vol; L.gain.gain.setTargetAtTime(vol, ac.currentTime, 0.05); }
    if (Math.abs(rate - (L.r || 0)) > 0.01) { L.r = rate; L.src.playbackRate.setTargetAtTime(rate, ac.currentTime, 0.08); }
  },
  stopLoops() { Object.keys(LOOPS).forEach(stopLoop); },
};
