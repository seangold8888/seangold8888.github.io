// 축구 전용 효과음(녹음 파일). 공용 sfx.js 의 재생기를 같이 쓴다: 소리 끔·자동 검증이면 조용. speechSynthesis 는 쓰지 않는다.
import { play, loadSounds } from "../sfx.js?v=2";

export const load = () => loadSounds(["kickball", "whooshbig", "fire", "net", "post", "glove", "win", "winbig", "ooh", "charge", "lose", "tick"]);
export const ssfx = {
  // 뻥! 공 차는 소리(세기에 따라)
  kick: (p = 1) => { play("kickball", Math.min(1, 0.55 + p * 0.35), { rate: 1.08 - Math.min(1, p) * 0.12 }); },
  // 슝~ 공 날아가는 바람(불꽃 슛은 길게)
  fly: (T = 0.6, fire = false) => { play(fire ? "whooshbig" : "whoosh", fire ? 0.6 : 0.3, { dur: T + 0.2 }); if (fire) play("fire", 0.45, { rate: 0.8 }); },
  // 출렁! 그물
  net: () => { play("net", 0.65); },
  // 땡! 골대
  post: () => { play("post", 0.6); },
  // 퍽! 골키퍼 장갑
  save: () => { play("glove", 0.75); },
  // 골! 팡파르(짧고 신나게)
  goal: (big = false) => { play(big ? "winbig" : "win", 0.6); },
  // 우와아~(아까울 때 관중)
  ooh: () => { play("ooh", 0.5); },
  // 불꽃 붙는 소리
  ignite: () => { play("fire", 0.7, { rate: 0.7 }); play("charge", 0.3, { dur: 0.7 }); },
  // 느림보(내려가는 소리)
  slow: () => { play("lose", 0.4, { dur: 0.9 }); },
  // 조준 틱(미끄럼 과녁·쓱 조준)
  tick: () => { play("tick", 0.25); },
};
