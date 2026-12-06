// 스카이 샷 화면 글자(11-29). 가족판 = 한국어 기본(edition.js lang:"ko"), 공개판 Zap Aces = 영어 기본(lang:"en").
// 바꾸는 법: ?lang=en|ko 또는 localStorage plane_lang_v1. 글자는 한국어 원문을 열쇠로 영어를 찾는다(L) — 원문을 바꾸면 여기도 같이.
import { EDITION } from "./edition.js?v=1";
const G = typeof window !== "undefined" ? window : null;
export const LANG = (() => {
  try { const q = new URLSearchParams(G.location.search).get("lang"); if (q === "en" || q === "ko") return q; } catch (_) {}
  try { const s = G.localStorage.getItem("plane_lang_v1"); if (s === "en" || s === "ko") return s; } catch (_) {}
  return EDITION.lang || "ko";
})();
export const EN = LANG === "en";
export function setLang(l) { try { G.localStorage.setItem("plane_lang_v1", l); } catch (_) {} try { G.location.reload(); } catch (_) {} }
const D = {
  // 무기(logic.js)
  "콩알탄": "Pea Shot", "쌍둥이탄": "Twin Shot", "레이저": "Laser", "쭉 뚫는 빛": "Beams go through", "레이저 빔": "Laser Beam", "굵은 레이저": "Big Laser",
  "쌍둥이 레이저": "Twin Laser", "세 줄 레이저": "Triple Laser", "왕 레이저": "Mega Laser", "무지개 레이저": "Rainbow Laser",
  "미사일": "Missiles", "따라가서 펑!": "Chase and boom!", "꼬마 미사일": "Mini Missiles", "펑펑 미사일": "Pop Missiles", "미사일 넷": "Quad Missiles",
  "미사일 떼": "Missile Swarm", "왕 미사일": "Mega Missiles", "미사일 폭풍": "Missile Storm",
  "번개": "Lightning", "옆 적까지 찌릿": "Zaps the next one too", "찌릿 번개": "Zap Bolt", "번쩍 번개": "Flash Bolt", "세 갈래 번개": "Triple Bolt",
  "천둥 번개": "Thunder Bolt", "왕 번개": "Mega Bolt", "번개 폭풍": "Lightning Storm",
  "빙글 구슬": "Spin Orbs", "몸을 지켜요": "Guards your plane", "쾅 폭탄": "Boom Bomb", "한꺼번에 쾅!": "Big blast!", "부메랑": "Boomerang", "갔다가 돌아와요": "Comes back to you",
  "먹구름 대장": "Captain Rain Cloud", "눈보라 대왕": "Blizzard King", "태풍 대장": "Typhoon Boss",
  "반짝이": "Sparkle", "하트": "Heart", "별": "Star", "꽃": "Flower", "음표": "Music Note", "무지개": "Rainbow",
  // 효과(fx.js)
  "싹쓸이!": "Clean sweep!", "와르르! 5개!": "Wow! 5 at once!", "3개 한꺼번에!": "3 at once!", "굉장해요!": "Incredible!", "대단해요!": "Awesome!",
  "최고예요!": "The best!", "멋져요!": "Nice!", "파워 업!": "POWER UP!", "번개 소나기": "Lightning Shower", "하트 그네 바람": "Heart Swing Breeze",
  "불꽃 로켓 돌진": "Rocket Rush", "공룡 쿵쿵 발자국": "Dino Stomp", "작은 필살기!": "Mini super move!", "싹 다 펑! 최고예요!": "All gone! Amazing!",
  "조심! 대장이 와요": "Watch out! A boss is coming", " 콤보": " combo", "필살기!": "SUPER!",
  // main.js
  "간식을 되찾았어요!": "Treats recovered!", "맞히면 별 보너스!": "Get it right for a star bonus!", "맞히면 파워 업! 공격 +15%": "Get it right for even more power!",
  "맞히면 새 무기를 골라요! ": "Get it right to pick a new weapon! ", "맞히면 곁무기를 골라요! ": "Get it right to add a side weapon! ", "맞히면 무기가 세져요 → ": "Get it right to power up → ",
  "새 무기를 골라요!": "Pick a new weapon!", "곁무기를 하나 더 달아요!": "Add a side weapon!", "어떤 무기가 좋아요?": "Which weapon do you want?", "무엇을 더 달까요?": "What should we add?",
  "필살기": "Super", "별을 잡아요!": "Grab the star!", "가득!": "Full!", "필살기 별!": "Super star!", "어려운 문제! 맞히면 필살기!": "Super question! Get it right for a super move!",
  "정답! 필살기 발사!": "Correct! Super move!", "정답! 작은 필살기!": "Correct! Mini super move!",
  "기관총 +": "Blasters +", "호위기 +": "Wingmen +", "보호막 +1": "Shield +1", "파워 최대! 공격 2.5배": "Max power! Attack ×2.5", "파워 업! 공격 +": "Power up! Attack +",
  " · 보호막 +1": " · Shield +1", "정답! 보호막 +1 · 한 번 더 맞히면 무기 강화": "Shield +1! One more to power up",
  "새 무기를 고를 수 있어요!": "You can pick a new weapon!", "곁무기를 고를 수 있어요!": "You can add a side weapon!", "보호막이 막아 줬어요": "Your shield saved you!",
  "좋아요! 조금만 더!": "Great! Keep going!", "거의 다 왔어요!": "Almost there!", "대장이 도망갔어요": "The boss got away",
  // 화면(index.html)
  "멈춤": "Paused", "계속하기": "Resume", "그만 날기": "End flight", "부모님": "Parents", "닫기": "Close",
};
export const L = s => (EN && D[s] != null ? D[s] : s);
// 숫자·이름이 끼는 글
export const T = {
  wlabel: (lv, name, side) => (EN ? "Lv " + lv + " " : lv + "단계 ") + name + (side ? " + " + side : ""),
  lvShort: lv => (EN ? "Lv " + lv : lv + "단계"),
  mathUp: lv => "",   // 12-06 9th review: "Math level 13!"은 아이에게 뜻 없는 숫자(개발자 말) → 안 보임
  bossBeat: (name, heart) => (EN ? name + " defeated!" + (heart ? " Heart +1" : "") : name + "을 물리쳤어요!" + (heart ? " 하트 +1" : "")),
  go: name => (EN ? "Go, " + name + "!" : name + " 출발!"),
  overTitle: name => (EN ? "Great flight, Captain " + name + "!" : name + " 조종사, 잘 날았어요!"),
  over: o => EN
    ? "You flew <b>" + o.d + "m</b>" + (o.record ? " · New record!" : " · Best " + o.best + "m") +
      "<br>You solved " + o.solved + " problems, " + o.first + " on the first try.<br>Last weapon: <b>" + o.weapon + "</b>" +
      "<br>⭐ Stars <b>+" + o.run + "</b> · Total " + o.stars + (o.trail ? "<br><b>New trail unlocked: " + o.trail + "!</b>" : "")
    : "<b>" + o.d + "m</b> 날았어요" + (o.record ? " · 새 기록!" : " · 최고 " + o.best + "m") +
      "<br>문제 " + o.solved + "개 풀고, 그중 " + o.first + "개를 한 번에 맞혔어요.<br>마지막 무기: <b>" + o.weapon + "</b>" +
      "<br>⭐ 별 <b>+" + o.run + "</b> · 모은 별 " + o.stars + "개" + (o.trail ? "<br><b>새 꼬리 ‘" + o.trail + "’가 열렸어요!</b>" : ""),
  decoAria: (stars, next) => EN ? "Plane trails, " + stars + " stars" + (next ? ", " + (next.need - stars) + " more for " + next.name : ", all trails unlocked")
    : "꼬리 꾸미기, 별 " + stars + "개" + (next ? ", 다음 꼬리 " + next.name + "까지 " + (next.need - stars) + "개" : ", 꼬리를 다 열었어요"),
  trailAria: (name, need, locked) => (EN ? name + " trail" + (locked ? ", unlocks at " + need + " stars" : "") : name + " 꼬리" + (locked ? ", 별 " + need + "개 모으면 열려요" : "")),
  bestAria: m => (EN ? "Best distance " + m + " meters" : "최고 기록 " + m + "미터"),
  lvAria: lv => (EN ? "Best weapon level " + lv : "가장 센 무기 " + lv + "단계"),
};
// 판 설정 이름(조종사·대장): 영어판이면 nameEn
export const nm = o => (o ? (EN && o.nameEn ? o.nameEn : o.name) : "");
// 영어 문제·패널 글(공통 GameQuiz). quiz-en.js(window.QuizEN)가 있으면 문제 글을 영어로, 없으면 □ 만 ? 로.
export const QUIZ_UI = { retry: "That's okay. Try again!", ok: "Correct!", okRetry: "Correct! Nice work.", aria: "Math question" };
