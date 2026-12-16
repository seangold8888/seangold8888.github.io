// build-app inserts only this page's local files, with beat-matched loop points.
(() => {
"use strict";
const cues = { main:{get:()=>fetch("sfx/music/soar.mp3"),start:5.6,duration:28.82,gain:0.3},
boss:{get:()=>fetch("sfx/music/boss_theme.mp3"),start:5.36,duration:27.76,gain:0.34} };
let context, bus, current, wanted = "", level = 1, preload;
let hidden = document.hidden;
function load(name) {
  const cue = cues[name];
  if (!cue || !context || cue.buffer || cue.pending || performance.now() < cue.retry) return;
  cue.pending = true;
  cue.get().then(response => {
    if (!response.ok) throw Error("Missing local music");
    return response.arrayBuffer();
  }).then(bytes => context.decodeAudioData(bytes)).then(buffer => {
    cue.buffer = buffer;
    cue.pending = false;
    if (name === wanted && !hidden) mix();
  }).catch(() => { cue.pending = false; cue.retry = performance.now() + 5000; });
}
function fadeOut(seconds) {
  if (!current) return;
  const {source, gain} = current, t = context.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setTargetAtTime(0, t, seconds / 5);
  source.stop(t + seconds);
  current = null;
}
function mix() {
  if (!bus) return;
  if (!wanted || hidden) { fadeOut(.09); return; }
  const cue = cues[wanted];
  if (!cue.buffer) { load(wanted); return; }
  if (current?.name === wanted) return;
  const t = context.currentTime, source = context.createBufferSource(), gain = context.createGain();
  source.buffer = cue.buffer;
  source.loop = true;
  source.loopStart = cue.start;
  source.loopEnd = Math.min(cue.duration, cue.buffer.duration);
  gain.gain.value = 0;
  source.connect(gain); gain.connect(bus);
  source.onended = () => { source.disconnect(); gain.disconnect(); };
  fadeOut(wanted === "boss" ? .34 : .65);
  current = {name:wanted, source, gain};
  source.start(t);
  gain.gain.setTargetAtTime(cue.gain, t, wanted === "boss" ? .035 : .14);
  // Leave startup, voice instructions and the first 3D frames a clear runway.
  if (cues.boss && !cues.boss.buffer && !preload) preload = setTimeout(() => {
    preload = null;
    if (!hidden && wanted) load("boss");
  }, 5500);
}
function cue(ac, name, duck = 1) {
  if (!ac || ac.state === "closed") return;
  if (!bus) {
    context = ac; bus = ac.createGain(); bus.connect(ac.destination);
  }
  if (level !== duck) {
    bus.gain.setTargetAtTime(duck, ac.currentTime, duck < level ? .045 : .26);
    level = duck;
  }
  if (wanted === name && (!name || current?.name === name || hidden)) return;
  wanted = name;
  mix();
}
function visibility(value) {
  hidden = value;
  if (hidden) {
    if (preload) clearTimeout(preload);
    preload = null;
  }
  mix();
}
document.addEventListener("visibilitychange", () => visibility(document.hidden));
addEventListener("pagehide", () => visibility(true));
addEventListener("pageshow", () => visibility(document.hidden));
window.ZScore = {cue, get name(){return current?.name || "";}, get loopEnd(){return current?.source.loopEnd || 0;}};
})();
