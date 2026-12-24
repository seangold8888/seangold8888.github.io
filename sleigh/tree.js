// 12-25 우리 트리: 눈사람 대왕을 하루에 처음 이기면 장식 하나(7종). 규칙만 모아 둔다(화면 없음).
// 저장은 새 키 sleigh_tree_v1 하나. 기존 sleigh_v2(기록·별·꾸미기)는 건드리지 않는다.
export const TREE_KEY = "sleigh_tree_v1";
// x, y = 트리 그림 안의 자리(%), w = 크기(트리 너비의 %)
export const ORN = [
  { name: "황금 방울", x: 26, y: 62, w: 20 },
  { name: "사탕 지팡이", x: 74, y: 62, w: 20 },
  { name: "생강 쿠키", x: 50, y: 59, w: 20 },
  { name: "눈꽃 수정", x: 34, y: 42, w: 19 },
  { name: "꼬마 썰매", x: 66, y: 43, w: 20 },
  { name: "파란 장갑", x: 50, y: 26, w: 18 },
  { name: "꼭대기 별", x: 50, y: 4, w: 27 },
];
export const POWERS = { 1: { ic: "🧊", name: "얼음 꼬리" }, 3: { ic: "⚾", name: "눈덩이 되받아치기" }, 5: { ic: "🛷", name: "얼음 썰매" }, 7: { ic: "🌟", name: "트리 완성" } };
// 기기 로컬 날짜(밤 12시가 지나면 새날)
export const dayOf = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
// 저장 글자 → 상태. 없거나 깨졌으면 빈 트리에서 시작(모르는 칸은 버리지 않고 둔다)
export function readTree(raw) {
  let s = null; try { s = JSON.parse(raw || "null"); } catch (_) {}
  return obj(s) ? { ...s, v: 1, kids: obj(s.kids) ? s.kids : {} } : { v: 1, kids: {} };
}
export function kidTree(s, id) {
  const k = obj(s.kids[id]) ? s.kids[id] : (s.kids[id] = {});
  if (!Array.isArray(k.days)) k.days = [];
  k.orn = Array.isArray(k.orn) ? [...new Set(k.orn)].filter(i => Number.isInteger(i) && i >= 0 && i < ORN.length) : [];
  if (!obj(k.wear)) k.wear = {};
  return k;
}
export const canGet = (k, day) => k.orn.length < ORN.length && !k.days.includes(day);
// 7개를 다 모은 뒤: 하루 첫 격파에 트리 아래 선물 상자 하나
export const canGift = (k, day) => k.orn.length >= ORN.length && !k.days.includes(day);
export const giftsOf = k => Number.isInteger(k.gifts) && k.gifts > 0 ? k.gifts : 0;
export function awardGift(k, day) {
  if (!canGift(k, day)) return false;
  k.gifts = giftsOf(k) + 1; k.days.push(day); return true;
}
export const nextOrn = k => { for (let i = 0; i < ORN.length; i++) if (!k.orn.includes(i)) return i; return -1; };
// 이긴 순간: 오늘 아직 안 받았으면 장식 하나. 받은 번호(못 받으면 -1). 날짜를 걸러도 받은 날 수로 이어진다
// chosen = 아이가 꾸미기에서 직접 고른 것(sleigh_v2 의 equip). 고른 것이 있으면 얼음 꼬리·썰매를 저절로 끼우지 않는다
export function award(k, day, chosen = {}) {
  if (!canGet(k, day)) return -1;
  const i = nextOrn(k); k.orn.push(i); k.days.push(day);
  if (k.orn.length === 1 && !chosen.trail) k.wear.trail = "ice";   // 1일째 얼음 꼬리는 바로 달아 준다
  if (k.orn.length === 5 && !chosen.sleigh) k.wear.sleigh = "ice";
  return i;
}
export const hasPower = (k, n) => k.orn.length >= n;
