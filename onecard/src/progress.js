// 모으기: 별(⭐)·테마 선물·오늘의 도전. 화면 없는 순수 모듈(점검하기 쉽게).

// 별을 모으면 탁자·카드 뒷면 테마가 하나씩 열린다
export const THEMES = [
  { id: "night", name: "밤하늘", icon: "🌙", need: 0 },
  { id: "sea", name: "바닷속", icon: "🐠", need: 40 },
  { id: "forest", name: "숲속 소풍", icon: "🍄", need: 120 },
  { id: "candy", name: "사탕 나라", icon: "🍭", need: 240 },
  { id: "space", name: "우주 여행", icon: "🚀", need: 400 },
  { id: "rainbow", name: "무지개 성", icon: "🌈", need: 600 },
];
export const themeById = id => THEMES.find(t => t.id === id) || THEMES[0];
export const unlocked = (stars, id) => stars >= themeById(id).need;
// 다음 선물: 아직 안 열린 첫 테마(다 열었으면 null)
export function nextGift(stars) {
  const t = THEMES.find(x => x.need > stars);
  if (!t) return null;
  const prev = [...THEMES].reverse().find(x => x.need <= stars) || THEMES[0];
  return { theme: t, left: t.need - stars, frac: (stars - prev.need) / (t.need - prev.need) };
}
// 이번 판에 새로 열린 테마들
export const newlyUnlocked = (before, after) => THEMES.filter(t => t.need > before && t.need <= after);

// 별 점수
export const STAR = { play: 1, oneSafe: 2, caught: 2, win: 10, game: 2, daily: 15 };

// 오늘의 도전: 날짜로 하나 고른다. 목표 수는 재이/태오 따로(태오는 더 쉽게).
export const CHALLENGES = [
  { id: "win", icon: "🏆", text: "한 번 이기기", goal: { jaei: 1, taeo: 1 } },
  { id: "seven", icon: "🌈", text: "7로 모양 바꾸기", goal: { jaei: 2, taeo: 1 } },
  { id: "face", icon: "👑", text: "얼굴 카드(J·Q·K) 내기", goal: { jaei: 3, taeo: 2 } },
  { id: "one", icon: "📣", text: "\"원카드!\" 먼저 외치기", goal: { jaei: 1, taeo: 1 } },
  { id: "play", icon: "🃏", text: "카드 내기", goal: { jaei: 12, taeo: 8 } },
  { id: "drawplay", icon: "🎣", text: "뽑은 카드 바로 내기", goal: { jaei: 1, taeo: 1 } },
  { id: "streak", icon: "🔥", text: "3번 연속 내기", goal: { jaei: 1, taeo: 1 } },
];
export function today(d = new Date()) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
export function challengeFor(day) {
  let h = 7;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return CHALLENGES[h % CHALLENGES.length];
}
// 날이 바뀌었으면 오늘 도전을 새로
export function rollDaily(S, day = today()) {
  if (S.daily.day !== day) S.daily = { day, jaei: { n: 0, done: false }, taeo: { n: 0, done: false } };
  return challengeFor(day);
}
// 도전 진행: 이번에 막 끝냈으면 true
export function bumpDaily(S, kid, type, by = 1) {
  const ch = rollDaily(S);
  const d = S.daily[kid];
  if (ch.id !== type || d.done) return null;
  const goal = ch.goal[kid];
  d.n = Math.min(goal, d.n + by);
  if (d.n >= goal) { d.done = true; return { ch, n: d.n, goal, done: true }; }
  return { ch, n: d.n, goal, done: false };
}
