// 기록: localStorage "onecard:v1". 저장소가 막힌 기기(사생활 보호 모드 등)에서도 게임은 그냥 돈다.
// v1 그대로 두고 칸만 늘렸다(옛 기록도 그대로 읽힌다): stars 별, theme 고른 테마, daily 오늘의 도전.
const KEY = "onecard:v1";
const KIDS = ["jaei", "taeo"];

function fresh() {
  return {
    v: 1, sound: true, opp: 1, last: "", wins: { jaei: 0, taeo: 0 }, games: { jaei: 0, taeo: 0 },
    stars: { jaei: 0, taeo: 0 }, theme: { jaei: "night", taeo: "night" },
    daily: { day: "", jaei: { n: 0, done: false }, taeo: { n: 0, done: false } },
  };
}

const num = x => (Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);

export function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { s = null; }
  const f = fresh();
  if (!s || typeof s !== "object" || s.v !== 1) return f;
  f.sound = s.sound !== false;
  f.opp = s.opp === 2 ? 2 : 1;
  f.last = s.last === "jaei" || s.last === "taeo" ? s.last : "";
  for (const k of KIDS) {
    f.wins[k] = num(s.wins && s.wins[k]);
    f.games[k] = num(s.games && s.games[k]);
    f.stars[k] = num(s.stars && s.stars[k]);
    const t = s.theme && s.theme[k];
    if (typeof t === "string" && /^[a-z]{2,12}$/.test(t)) f.theme[k] = t;
  }
  if (s.daily && typeof s.daily.day === "string") {
    f.daily.day = s.daily.day;
    for (const k of KIDS) {
      const d = s.daily[k] || {};
      f.daily[k] = { n: num(d.n), done: d.done === true };
    }
  }
  return f;
}

export function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 저장 못 해도 계속 */ }
}
