// 딥 다이브 효과음: 전부 녹음 파일(assets/sfx, kit.js). 음성 합성 금지 — 아이패드 마이크가 죽는다.
// AudioContext 는 첫 손가락/키 입력 때 하나만 만들고 깨운다. 모든 소리는 master → compressor → 스피커.
// 동시에 울리는 소리는 VOICE_MAX 개까지, 같은 종류는 간격을 둔다. Node·자동 검증 브라우저(navigator.webdriver)에서는 아무것도 안 한다.
const OK = typeof window !== "undefined" && !(typeof navigator !== "undefined" && navigator.webdriver);
const VOICE_MAX = 26;
let ac = null, master = null, on = true, pitch = 1;
const NAMES = ["bubble", "pop", "pop2", "sparkle", "throwit", "star", "levelup", "golden", "charge", "boombig", "splashbig", "winbig", "win", "gem", "thud", "dash", "splash", "bell", "hit", "coin", "no", "hurt", "bossin", "zap", "heal", "warn", "whale", "magnet", "bigjump", "m_hollow", "unlock", "whoosh", "note_harp", "note_marimba", "note_box", "carddraw", "tick", "lose"];
const last = {};
export function setOn(v) { on = !!v; if (master) master.gain.value = on ? 0.55 : 0; }
export function setPitch(p) { pitch = p; }           // 무지개 터보 동안 1.25
// 첫 사용자 입력에서 부른다(iOS 는 입력 처리 안에서 만들어야 소리가 난다).
export function unlock() {
  if (!OK || !on) return null;
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try {
      ac = new AC();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
      master = ac.createGain(); master.gain.value = 0.55;
      master.connect(comp); comp.connect(ac.destination);
      if (kit) kit.load();
    } catch (_) { ac = null; return null; }
  }
  if (ac.state !== "running" && ac.state !== "closed") ac.resume().catch(() => {});   // 아이패드는 전화·앱 전환 뒤 "interrupted" 가 되기도 한다
  loadBgm();
  return ac;
}
const ready = () => (OK && on && ac && ac.state === "running" ? ac : null);
function gap(k, ms) { const now = performance.now(); if (now - (last[k] || 0) < ms) return false; last[k] = now; return true; }
const kit = OK && window.GameSfx ? window.GameSfx.create({ ctx: () => ac, out: () => master, names: NAMES, max: VOICE_MAX }) : null;
// 녹음 하나 / 음 높이 있는 악기 한 음(무지개 터보 동안은 pitch 만큼 높게)
const p = (name, vol, rate = 1, o) => { if (kit && ready()) kit.play(name, { vol, rate: rate * pitch, ...o }); };
const n = (freq, vol, o) => { if (kit && ready()) kit.note(freq * pitch, { vol, ...o }); };
/* 바다 음악 한 곡(bgm/sea.mp3, 120박, 32초 반복). 파일 앞뒤 0.15초는 이음매용 여분.
   켜져 있는 곡은 늘 하나(bg). main 이 프레임마다 music(크기 0~1, 빠르기)를 부르고, 값이 바뀔 때만 움직인다. master 에 물려 소리 끄기를 따른다. */
const BGM = { url: "bgm/sea.mp3?v=1", pad: 0.15, len: 32, vol: 0.2 };
let bgBuf = null, bgWait = null, bg = null;
function loadBgm() {
  if (bgBuf || bgWait) return;
  bgWait = fetch(BGM.url).then(r => { if (!r.ok) throw new Error("bgm " + r.status); return r.arrayBuffer(); })
    .then(a => new Promise((ok, no) => ac.decodeAudioData(a, ok, no))).then(b => { bgBuf = b; })
    .catch(() => { bgWait = null; });   // 다음 손가락 입력 때 다시 받아 본다
}
export function music(lv, rate = 1, sec = 0.4) {
  if (!OK || !ac || !bgBuf) return;
  if (!on) lv = 0;
  const t = ac.currentTime;
  if (!bg) {
    if (!(lv > 0) || ac.state !== "running") return;
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = bgBuf; src.loop = true; src.loopStart = BGM.pad; src.loopEnd = BGM.pad + BGM.len; src.playbackRate.value = rate;
    g.gain.value = 0.0001; g.gain.setTargetAtTime(BGM.vol * lv, t, 0.2);   // 0.6초에 걸쳐 커진다
    src.connect(g); g.connect(master); src.onended = () => { try { g.disconnect(); } catch (_) {} };
    src.start(0, BGM.pad); bg = { src, g, lv, rate };
    return;
  }
  if (lv !== bg.lv) {
    bg.lv = lv; bg.g.gain.cancelScheduledValues(t); bg.g.gain.setTargetAtTime(Math.max(0.0001, BGM.vol * lv), t, sec / 3);
    if (!(lv > 0)) { bg.src.stop(t + sec + 0.15); bg = null; return; }
  }
  if (rate !== bg.rate) { bg.rate = rate; bg.src.playbackRate.cancelScheduledValues(t); bg.src.playbackRate.setTargetAtTime(rate, t, 0.15); }
}
const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
const near = () => 0.94 + Math.random() * 0.12;
export const sfx = {
  // 물방울 총: 뽁뽁. 단계가 오를수록 낮고 크게, 5단계는 반짝이 겹친다
  shot: (lv = 1) => { if (gap("shot", 95)) { p("bubble", 0.16 + lv * 0.02, (1.5 - lv * 0.06) * near(), { dur: 0.16 }); if (lv >= 5) p("sparkle", 0.07, 1.4, { dur: 0.2 }); } },
  shellThrow: (lv = 1) => { if (gap("shell", 200)) p("throwit", 0.28 + lv * 0.03, near()); },
  star: (lv = 1) => { if (gap("star", 160)) p("throwit", 0.2 + lv * 0.02, 1.5 * near(), { dur: 0.2 }); },
  // 카드로 장비를 얻은 순간(5단계·합체는 더 크게)
  equip: (lv = 1, big = false) => { p(big ? "golden" : "levelup", big ? 0.7 : 0.55); if (big) p("bigjump", 0.4); },
  bigPearl: () => { if (gap("big", 400)) p("golden", 0.5); },
  ultCharge: () => p("charge", 0.6),
  ultBlast: () => { p("boombig", 0.6); p("splashbig", 0.6); p("sparkle", 0.35, 1, { at: 0.15 }); },
  victory: () => { p("splashbig", 0.45); p("winbig", 0.7, 1, { at: 0.2 }); },
  // 씻김 '뽁': 콤보가 이어질수록 음이 올라간다(10칸 뒤 처음으로)
  wash: combo => { if (gap("wash", 50)) p("bubble", 0.3, NOTES[Math.floor((combo || 1) / 3) % NOTES.length] / 780 * near(), { dur: 0.22 }); },
  pop: () => { if (gap("pop", 140)) p("pop", 0.4, near()); },
  chain: combo => { if (gap("chain", 70)) p("pop2", 0.22, 0.9 + Math.min(30, (combo || 0) % 40) * 0.025); },
  orb: k => { if (gap("orb", 60)) n(NOTES[((k || 1) - 1) % NOTES.length] * 2, 0.16, { dur: 0.35 }); },
  // 한 번에 여러 마리: 낮은 쿵(단계가 높을수록 크게)
  thud: tier => { p("thud", 0.45 + tier * 0.08, 1 - tier * 0.05); if (tier >= 1) p("sparkle", 0.25, 1, { at: 0.08 }); },
  tier: t => [659, 880, 1175, 1568].slice(0, t + 2).forEach((f, i) => n(f, 0.3, { at: i * 0.06, dur: 0.4 })),
  // 터보 중 통통 리듬
  bass: i => { const k = i % 4; p("m_hollow", k === 0 ? 0.3 : 0.18, k === 2 ? 0.9 : k === 0 ? 0.7 : 1.3, { dur: 0.2 }); },
  dash: () => { p("dash", 0.5); p("splash", 0.3); },
  fever: () => { p("golden", 0.6); p("whoosh", 0.4); },
  feverEnd: () => p("magnet", 0.3, 0.8),
  event: () => p("bell", 0.45),
  bossHit: () => { if (gap("bosshit", 120)) p("hit", 0.35, near()); },
  fanfare: big => p(big ? "winbig" : "win", 0.6),
  pearl: () => p("coin", 0.45),
  up: () => p("levelup", 0.55),
  no: () => p("no", 0.45),
  hurt: () => p("hurt", 0.55),
  boss: () => p("bossin", 0.7),
  zap: (lv = 1) => { if (gap("zap", 120)) p("zap", 0.24 + lv * 0.03, near(), { dur: 0.35 }); },
  light: (lv = 1) => { if (gap("light", 300)) p("heal", 0.3 + lv * 0.03); },
  warn: () => p("warn", 0.4),
  gold: () => p("gem", 0.5),
  whale: () => p("whale", 0.6),
  win: () => p("winbig", 0.65),
  // 문제·카드의 무음 순간
  quizIn: () => p("gem", 0.45),
  right: () => p("levelup", 0.34, 1.12),
  draw: n => { for (let i = 0; i < n; i++) p("carddraw", 0.4, 1 + i * 0.08, { at: i * 0.08 }); },
  // 위기: 두근(낮은 쿵 두 번) · 회복 · 대왕 북 · 끝나기 5초 · 거의 다 씻김
  heart: () => { p("thud", 0.3, 0.62); p("thud", 0.22, 0.54, { at: 0.18 }); },
  healed: () => p("heal", 0.5),
  drum: i => p("thud", i % 2 ? 0.14 : 0.22, i % 2 ? 0.78 : 0.62),
  count: left => { p("tick", 0.6, 1 + (5 - left) * 0.12); n([523, 587, 659, 784, 1047][5 - left], 0.2, { dur: 0.3 }); },
  almost: () => { p("star", 0.4); },
  // 슈웅!: 아직 안 될 때 · 다시 될 때
  dashWait: () => { if (gap("dashwait", 150)) p("m_hollow", 0.34, 0.72, { dur: 0.22 }); },
  dashReady: () => { n(1047, 0.13, { dur: 0.3 }); },
  // 끝맺음
  inkPuff: () => { p("bubble", 0.5, 0.5); p("whoosh", 0.4, 0.8, { at: 0.22 }); },
  sink: () => { p("bubble", 0.35, 0.6); p("lose", 0.3); },
  // 새 친구
  newFriend: () => { p("unlock", 0.42); [523, 659, 784].forEach((f, i) => n(f, 0.3, { at: 0.12 + i * 0.12, dur: 0.7, kind: "harp" })); },
  // 결과 표
  tick: i => p("tick", 0.32, 1 + i * 0.05),
  crew: i => p("pop2", 0.2, 0.9 + i * 0.07, { at: 0.05 + i * 0.07 }),
};
export const stats = () => ({ ctx: ac ? ac.state : "none", on, pitch, bgm: bg ? { lv: bg.lv, rate: bg.rate } : null });
