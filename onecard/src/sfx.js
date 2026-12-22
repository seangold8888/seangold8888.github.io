// 효과음은 모두 녹음 파일이다(assets/sfx, 공용 재생기 kit.js). 음성 합성은 쓰지 않는다: 다른 게임의 아이패드 마이크가 죽는다.
const KIT = typeof window !== "undefined" ? window.GameSfx : null;
let ac = null, master = null, muted = false;
const kit = KIT && KIT.create({ ctx: () => ac, out: () => master, names: [
  "tap", "cardflick", "carddraw", "no", "sparkle", "turn", "pop", "correct", "magnet", "warn", "win", "lose", "star", "unlock", "note_harp", "note_box"] });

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

function play(name, vol = 0.6, o = {}) { if (!muted && kit && ctx()) kit.play(name, { vol, ...o }); }
const N = n => 440 * Math.pow(2, (n - 69) / 12); // MIDI → Hz

export const sfx = {
  tap() { play("tap", 0.35); },
  // 카드 착
  flick() { play("cardflick", 0.8); },
  // 여러 장이 빠르게 이어지므로 한 장은 짧게
  deal() { play("cardflick", 0.3, { dur: 0.1, rate: 0.95 + Math.random() * 0.15 }); },
  draw() { play("carddraw", 0.7); },
  wrong() { play("no", 0.5); },
  suit() { play("sparkle", 0.5); },
  turn() { play("turn", 0.3); },
  pop() { play("pop", 0.7); },
  // 원카드! 외침(안전)
  oneCard() { play("correct", 0.65); },
  // 잡았다! (아이가 컴퓨터를 잡음)
  caught() { play("magnet", 0.5, { dur: 0.4 }); play("correct", 0.65, { at: 0.2 }); },
  // 벌칙(부드럽게)
  oops() { play("no", 0.45, { rate: 0.85 }); },
  win() { play("win", 0.75); },
  lose() { play("lose", 0.5); },
  // 별 하나: 짧은 반짝
  star() { play("star", 0.3, { rate: 1.15 }); },
  // 연속 내기: 횟수만큼 음이 올라간다
  streak(n) { if (muted || !kit || !ctx()) return; const b = 72 + Math.min(n, 6) * 2; [0, 4, 7].forEach((d, i) => kit.note(N(b + d), { vol: 0.35, at: i * 0.05, kind: "harp" })); },
  // 선물·도전 성공 팡파르
  unlock() { play("unlock", 0.7); },
};
