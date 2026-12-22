// 야구 전용 효과음(녹음 파일). 공용 sfx.js 의 재생기를 같이 쓴다: 소리 끔·자동 검증이면 조용.
// 딱!(방망이) · 퍽(포수 미트) · 펑(불꽃놀이) · 쉭(공이 날아감)
import { play, loadSounds } from "../sfx.js?v=2";

export const load = () => loadSounds(["bat", "glove", "whiff", "firework", "boom", "charge", "golden"]);
export const bb = {
  // 딱! power 0~1(장외 홈런 = 1: 더 크고 낮게 울림)
  crack(power = 0.6) { play("bat", 0.6 + power * 0.4, { rate: 1.12 - power * 0.16 }); if (power > 0.8) play("boom", 0.25, { at: 0.03 }); },
  // 퍽(공이 미트에)
  mitt() { play("glove", 0.7); },
  // 쉭(던진 공)
  pitch(fast = 1) { play("whoosh", 0.3, { rate: Math.max(0.8, Math.min(1.5, fast)) }); },
  // 붕(헛스윙)
  whiff() { play("whiff", 0.55); },
  // 펑! 불꽃놀이(조금씩 늦게)
  boom(at = 0) { play("firework", 0.6, { at, rate: 0.92 + Math.random() * 0.2 }); },
  // 휘이잉(공이 하늘 높이)
  soar(dur = 1.4) { play("charge", 0.3, { dur, rate: 0.95 }); },
  // 황금 방망이 반짝
  golden() { play("golden", 0.6); },
};
