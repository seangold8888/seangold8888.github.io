// 별 구조 작전(12-25) — 화면과 무관한 규칙(방패·문제 한도·별 적립·날짜 넘김). Node 테스트가 그대로 읽는다.
// 방패는 "첫 선택 정답"으로만 깨진다. 총알로는 못 깬다 → 문제를 안 풀면 이길 수 없다.
export const FLIGHT_CAGES = 3, SHIELDS = 5, Q_MAX = 7, Q_MAX_LITTLE = 8, DAY_CAP = 6;

// 한 작전의 셈. phase: flight(별 우리 셋) → boss(방패) → soft(속살) → win | flee
export const newRescue = little => ({ little: !!little, phase: "flight", shield: SHIELDS, qMax: little ? Q_MAX_LITTLE : Q_MAX, asked: 0, saved: 0, bombs: 0 });
export function answer(m, ok) {
  if (m.asked >= m.qMax || (m.phase !== "flight" && m.phase !== "boss")) return m;
  m.asked++;
  if (ok) { m.saved++; if (m.phase === "flight") m.bombs++; else m.shield = Math.max(0, m.shield - 1); }
  if (m.phase === "boss") settle(m);
  return m;
}
export function enterBoss(m) { if (m.phase === "flight") m.phase = "boss"; return m; }
// 충전한 빛 폭탄 하나가 방패 한 겹을 깬다
export function strike(m) { if (m.phase === "boss" && m.bombs > 0) { m.bombs--; m.shield = Math.max(0, m.shield - 1); if (!m.bombs) settle(m); } return m; }
function settle(m) { if (m.bombs) return; if (m.shield <= 0) m.phase = "soft"; else if (m.asked >= m.qMax) m.phase = "flee"; }
export function finish(m) { if (m.phase === "soft") m.phase = "win"; return m; }

// 별자리 지도(plane_starmap_v1). 크기 합 53. 하루(기기 날짜)에 여섯 개까지 박히고, 남는 별은 다음 별자리로 넘어간다.
export const SIZES = [5, 7, 7, 8, 8, 9, 9];
export const NAMES = [["토끼", "Rabbit"], ["고래", "Whale"], ["새", "Bird"], ["곰", "Bear"], ["여우", "Fox"], ["사슴", "Deer"], ["거북", "Turtle"]];
export const MAP_KEY = "plane_starmap_v1";   // 가족판은 main.js 가 뒤에 _<아이 id> 를 붙여 아이마다 따로 저장한다
export const dayOf = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const int = (v, lo, hi, def) => (Number.isInteger(v) && v >= lo && v <= hi ? v : def);
const full = (map, i) => map.cons[i] >= SIZES[i], firstOpen = map => SIZES.findIndex((_, i) => !full(map, i));
export function readMap(raw, day) {
  let o = null; try { o = JSON.parse(raw); } catch (_) {}
  if (!o || typeof o !== "object" || o.v !== 1) o = {};
  const c = Array.isArray(o.cons) ? o.cons : [];
  const map = { v: 1, day, today: o.day === day ? int(o.today, 0, DAY_CAP, 0) : 0, cons: SIZES.map((n, i) => int(c[i], 0, n, 0)), cur: int(o.cur, 0, 6, 0), friend: int(o.friend, -1, 6, -1), wins: int(o.wins, 0, 1e9, 0), seen: o.seen ? 1 : 0 };
  if (!full(map, 0)) map.cur = 0;                                          // 첫 별자리(토끼)는 고정
  if (full(map, map.cur)) map.cur = Math.max(0, firstOpen(map));
  if (map.friend >= 0 && !full(map, map.friend)) map.friend = -1;          // 완성하지 않은 친구는 같이 못 난다
  return map;
}
export const allDone = map => firstOpen(map) < 0;
export const friends = map => SIZES.map((_, i) => i).filter(i => full(map, i));
// 별 하나를 박는다. 박혔으면 { con, done }, 오늘 몫을 다 채웠거나 지도가 꽉 찼으면 null. 완성하면 그 별 친구가 바로 같이 난다
export function addStar(map) {
  if (map.today >= DAY_CAP || allDone(map)) return null;
  if (full(map, map.cur)) map.cur = firstOpen(map);
  const con = map.cur; map.cons[con]++; map.today++;
  const done = full(map, con);
  if (done) { map.friend = con; const next = firstOpen(map); if (next >= 0) map.cur = next; }
  return { con, done };
}
// 다음에 구할 친구: 토끼를 완성한 뒤부터 아직 못 구한 별자리 가운데 앞의 셋
export function choices(map) {
  if (!full(map, 0)) return [0];
  return SIZES.map((_, i) => i).filter(i => !full(map, i)).slice(0, 3);
}
export function pick(map, i) { if (choices(map).includes(i)) map.cur = i; return map; }
export function pickFriend(map, i) { if (i >= 0 && i < SIZES.length && full(map, i)) map.friend = map.friend === i ? -1 : i; return map; }

// 별 자리(0~100 칸, 별 친구 그림 위에 맞춘 자리)와 잇는 선
const SHAPES = [
  { p: [[36, 9], [50, 57], [62, 9], [83, 46], [17, 46]], l: [[0, 4], [4, 1], [1, 3], [3, 2], [0, 1], [2, 1]] },
  { p: [[50, 9], [89, 49], [50, 71], [73, 90], [27, 90], [11, 49], [50, 46]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 2], [2, 5], [5, 0]] },
  { p: [[50, 9], [91, 34], [72, 66], [50, 91], [28, 66], [9, 34], [50, 53]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6]] },
  { p: [[30, 12], [70, 12], [90, 45], [73, 74], [62, 91], [38, 91], [27, 74], [10, 45]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]] },
  { p: [[35, 9], [65, 9], [79, 46], [68, 68], [41, 92], [28, 76], [21, 46], [50, 47]], l: [[0, 7], [7, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]] },
  { p: [[39, 8], [61, 8], [79, 24], [80, 47], [58, 91], [42, 91], [20, 47], [21, 24], [50, 53]], l: [[0, 7], [7, 6], [6, 5], [5, 4], [4, 3], [3, 2], [2, 1], [1, 8], [8, 0]] },
  { p: [[50, 8], [90, 42], [76, 62], [72, 92], [50, 83], [28, 92], [24, 62], [10, 42], [50, 51]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [0, 8]] },
];
export const shapeOf = i => SHAPES[i];
// 별자리 그림(글자로 만든 HTML): 뒤에 별 친구 그림자, 위에 별과 선. n = 박힌 별 수, fresh = 이번 판에 새로 박힌 수(통 튀며 켜진다)
export function conSvg(i, n, fresh = 0) {
  const { p, l } = shapeOf(i), s = (x, y, r) => Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.46 : r; return (x + Math.cos(a) * q).toFixed(1) + "," + (y + Math.sin(a) * q).toFixed(1); }).join(" ");
  return '<span class="conbox' + (n >= SIZES[i] ? " done" : "") + (n >= SIZES[i] && fresh ? " just" : "") + '" aria-hidden="true"><i class="fr" style="--f:' + i + '"></i><svg class="con" viewBox="0 0 100 100">' +
    l.map(([a, b]) => '<line class="' + (a < n && b < n ? "on" : "") + '" x1="' + p[a][0] + '" y1="' + p[a][1] + '" x2="' + p[b][0] + '" y2="' + p[b][1] + '"/>').join("") +
    p.map(([x, y], k) => (k < n ? '<polygon class="on' + (k >= n - fresh ? " new" : "") + '"' + (k >= n - fresh ? ' style="animation-delay:' + (0.4 + (k - n + fresh) * 0.35).toFixed(2) + 's"' : "") + ' points="' + s(x, y, 9) + '"/>' : '<circle cx="' + x + '" cy="' + y + '" r="4"/>')).join("") + "</svg></span>";
}

// 정답률 p 인 아이가 한 작전을 끝까지 하면? (규칙만, 격추 없음) → 셈이 끝난 m
export function simulate(p, little, rng = Math.random) {
  const m = newRescue(little);
  for (let i = 0; i < FLIGHT_CAGES; i++) answer(m, rng() < p);
  enterBoss(m); while (m.bombs) strike(m);
  while (m.phase === "boss") answer(m, rng() < p);
  return finish(m);
}
