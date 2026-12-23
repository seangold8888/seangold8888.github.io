// 효과음은 모두 녹음 파일이다(assets/sfx, 공용 재생기 kit.js). 음성 합성은 쓰지 않는다: 다른 게임의 아이패드 마이크가 죽는다.
const KIT = typeof window !== "undefined" ? window.GameSfx : null;
let ac = null, master = null, muted = false;
const kit = KIT && KIT.create({ ctx: () => ac, out: () => master, names: [
  "tap", "cardflick", "carddraw", "no", "sparkle", "turn", "pop", "correct", "magnet", "warn", "win", "lose", "star", "unlock", "note_harp", "note_box",
  "whoosh", "tick", "note_marimba", "whooshbig", "hitbig", "cheer", "firework", "applause"] });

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
  if (ac.state === "suspended" && !document.hidden) ac.resume().catch(() => {});
  return ac;
}
// 화면이 가려지면(앱 전환·잠금) 소리 장치를 통째로 멈추고, 돌아오면 그 자리에서 잇는다(배경음악 포함)
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
  if (!ac) return;
  try { const p = document.hidden ? ac.suspend() : ac.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* 옛 브라우저 */ }
});

export function unlock() { ctx(); }
export function setMuted(m) { muted = !!m; if (master) master.gain.value = muted ? 0 : 0.55; bgmSync(); }

// 가려진 동안에는 소리를 예약하지 않는다(돌아올 때 한꺼번에 터지지 않게)
const live = () => !muted && kit && !document.hidden && ctx();
function play(name, vol = 0.6, o = {}) { if (live()) kit.play(name, { vol, ...o }); }
const N = n => 440 * Math.pow(2, (n - 69) / 12); // MIDI → Hz

// ---------- 배경음악 ----------
// 공용 곡(assets/bgm/cards-menu.mp3: 부드러운 첼레스타·하프, 40초 반복본)을 그대로 쓴다.
// 공용 GameSfx.loop 에는 빠르기 손잡이가 없어서 여기서 직접 반복한다(1장 남으면 조금 빨라짐). 같은 master 를 지나므로 🔇 이면 같이 꺼진다.
const BGM_URL = (KIT ? KIT.base : "../assets/sfx/") + "../bgm/cards-menu.mp3", BGM_VOL = 0.35;
let bgmBuf = null, bgmLoad = null, bgmSrc = null, bgmGain = null, bgmLevel = 0, bgmRate = 1;
function bgmSync() {
  if (!bgmLevel) {
    if (bgmSrc) { const s = bgmSrc, t = ac.currentTime; bgmSrc = null; bgmGain.gain.cancelScheduledValues(t); bgmGain.gain.setTargetAtTime(0.0001, t, 0.08); try { s.stop(t + 0.4); } catch (e) {} }
    return;
  }
  if (bgmSrc) { const t = ac.currentTime; bgmGain.gain.cancelScheduledValues(t); bgmGain.gain.setTargetAtTime(BGM_VOL * bgmLevel, t, 0.15); return; }
  if (muted || !ctx()) return; // 꺼 둔 동안에는 파일도 받지 않는다(켜는 순간 setMuted 가 다시 부른다)
  if (!bgmBuf) {
    if (!bgmLoad) bgmLoad = fetch(BGM_URL).then(r => { if (!r.ok) throw new Error("bgm " + r.status); return r.arrayBuffer(); })
      .then(a => new Promise((ok, no) => ac.decodeAudioData(a, ok, no)))
      .then(b => { bgmBuf = b; bgmSync(); }).catch(() => { bgmLoad = null; });
    return;
  }
  // mp3 앞뒤에 붙는 짧은 무음(수십 ms)은 반복 구간에서 뺀다 → 이음매가 끊기지 않게
  const d = bgmBuf.getChannelData(0), sr = bgmBuf.sampleRate, lim = Math.min(d.length >> 1, sr >> 2);
  let a = 0, z = d.length - 1;
  while (a < lim && Math.abs(d[a]) < 0.002) a++;
  while (z > d.length - lim && Math.abs(d[z]) < 0.002) z--;
  const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime;
  s.buffer = bgmBuf; s.loop = true; s.loopStart = a / sr; s.loopEnd = (z + 1) / sr; s.playbackRate.value = bgmRate;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(BGM_VOL * bgmLevel, t + 0.8); // 0.8초에 걸쳐 들어온다
  s.connect(g); g.connect(master); s.start(t, s.loopStart);
  bgmSrc = s; bgmGain = g;
}
// level: 0 = 끔, 1 = 게임 중, 그 사이 = 작게(결과 화면)
export function music(level) { bgmLevel = level; bgmSync(); }
// 빠르기: sec 초에 걸쳐 바뀐다(누가 1장 남으면 1.12배)
export function musicRate(rate, sec = 0.5) { bgmRate = rate; if (bgmSrc) bgmSrc.playbackRate.setTargetAtTime(rate, ac.currentTime, sec / 3); }
export const musicState = () => ({ level: bgmLevel, rate: bgmRate, playing: !!bgmSrc, muted });

export const sfx = {
  tap() { play("tap", 0.35); },
  // 낼 카드에 손가락이 닿는 순간: 작게·높게
  press() { play("tap", 0.22, { rate: 1.5 }); },
  // 손을 떼는 순간 던지는 소리: 연속으로 낼수록 조금씩 높게(1.0 → 1.25)
  throwCard(n) { play("whoosh", 0.5, { rate: 1 + Math.min(n, 5) * 0.05 }); },
  // 카드 착
  flick() { play("cardflick", 0.8); },
  // 여러 장이 빠르게 이어지므로 한 장은 짧게
  deal() { play("cardflick", 0.3, { dur: 0.1, rate: 0.95 + Math.random() * 0.15 }); },
  draw() { play("carddraw", 0.7); },
  wrong() { play("no", 0.5); },
  suit() { play("sparkle", 0.5); },
  turn() { play("turn", 0.3); },
  pop() { play("pop", 0.7); },
  // 원카드 단추가 떠 있는 동안 째깍(끝으로 갈수록 높게)
  tick(rate) { play("tick", 0.45, { rate }); },
  // 뽑았는데 못 낼 때: 마림바 두 음이 살짝 내려간다(조용히 넘어가지 않게, 혼나는 소리는 아님)
  noPlay() { if (live()) [64, 60].forEach((m, i) => kit.note(N(m), { vol: 0.2, at: i * 0.13, kind: "marimba" })); },
  // 상대가 고민할 때 아주 작은 마림바 한 음
  think() { if (live()) kit.note(N([57, 60, 62, 64][Math.floor(Math.random() * 4)]), { vol: 0.16, kind: "marimba" }); },
  // 원카드! 외침(안전)
  oneCard() { play("correct", 0.65); },
  // 잡았다! (아이가 컴퓨터를 잡음)
  caught() { play("magnet", 0.5, { dur: 0.4 }); play("correct", 0.65, { at: 0.2 }); },
  // 벌칙(부드럽게)
  oops() { play("no", 0.45, { rate: 0.85 }); },
  // 마지막 한 장: 느리고 큰 바람 → 쾅(보통 카드에는 쓰지 않는다)
  lastThrow() { play("whooshbig", 0.6); },
  bigHit() { play("hitbig", 0.9); },
  win() { play("win", 0.75); },
  // 승리 화면: 환호 → 폭죽 두 발(높이·좌우 다르게) → 결과 창 박수(작게)
  cheer() { play("cheer", 0.5, { at: 0.15 }); },
  firework(i) { play("firework", 0.42, { rate: i ? 1.18 : 0.94, pan: i ? 0.5 : -0.5 }); },
  applause() { play("applause", 0.3); },
  lose() { play("lose", 0.5); },
  // 별 하나: 짧은 반짝
  star() { play("star", 0.3, { rate: 1.15 }); },
  // 연속 내기: 횟수만큼 음이 올라간다
  streak(n) { if (!live()) return; const b = 72 + Math.min(n, 6) * 2; [0, 4, 7].forEach((d, i) => kit.note(N(b + d), { vol: 0.35, at: i * 0.05, kind: "harp" })); },
  // 선물·도전 성공 팡파르
  unlock() { play("unlock", 0.7); },
};
