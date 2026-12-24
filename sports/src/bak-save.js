// 박 터뜨리기 응원 깃발 기록(새 키 sports_bak_v1, 아이별). sports_save_v1 은 건드리지 않는다. DOM 없음 → Node 테스트.
//   { v:1, kids:{ <kidId>:{ flags:["cheddar1", …], day:"YYYY-MM-DD"(마지막으로 받은 날, 기기 날짜), stars:0 } } }
// 깃발 수가 다음 수비수를 정한다: 0 체다 → 1 올리브 → 2 로니 → 3 도우 → 4~7 둘째 바퀴(금색 깃발) → 8장 뒤는 황금 박(날마다 수비수가 섞이고 별만 쌓임).
export const BAK_KEY = "sports_bak_v1";
export const FLAGS = ["cheddar1", "olive1", "roni1", "dough1", "cheddar2", "olive2", "roni2", "dough2"];
const DOG_IDS = ["cheddar", "olive", "roni", "dough"];
export const dogOf = flag => flag.slice(0, -1);
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

let memory = null;          // 저장이 막힌 기기(개인 정보 보호 모드 등)에서도 이번에 받은 깃발은 화면에 남는다
export function readBak(storage = globalThis.localStorage) {
  let raw = null; try { raw = JSON.parse(storage.getItem(BAK_KEY) || "null"); } catch (_) {}
  if (memory) raw = memory;
  const out = { v: 1, kids: {} }, kids = raw && typeof raw === "object" && raw.kids && typeof raw.kids === "object" ? raw.kids : {};
  for (const [id, k] of Object.entries(kids)) out.kids[id] = cleanKid(k);
  return out;
}
function cleanKid(k) {
  k = k && typeof k === "object" ? k : {};
  const n = Array.isArray(k.flags) ? new Set(k.flags.filter(f => FLAGS.includes(f))).size : 0;
  return { flags: FLAGS.slice(0, n), day: typeof k.day === "string" && /^\d{4}-\d\d-\d\d$/.test(k.day) ? k.day : "", stars: Number.isFinite(k.stars) && k.stars > 0 ? Math.floor(k.stars) : 0 };
}
export const kidBak = (kidId, storage) => readBak(storage).kids[kidId] || cleanKid(null);

const mix = day => { let h = 7; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0; return DOG_IDS[((h ^ (h >>> 7)) >>> 0) % 4]; };
function slot(n, day) { return n < 8 ? { flag: FLAGS[n], dog: dogOf(FLAGS[n]), lap: n < 4 ? 1 : 2, gold: false } : { flag: null, dog: mix(day), lap: 2, gold: true }; }
// 오늘의 상대. done = 오늘 것을 이미 받음(점수·메달 도전만). next = 다음 날 상대("내일의 수비수와 연습").
export function planFor(k, day = dayOf()) {
  const n = k.flags.length, done = k.day === day, t = new Date(day + "T12:00:00"); t.setDate(t.getDate() + 1);
  const next = dayOf(t);
  // 마지막 깃발을 받은 날(n = 8, 별 0)은 아직 도우 판, 황금 박은 다음 날부터
  const today = done ? (n >= 8 && k.stars > 0 ? slot(8, day) : slot(Math.max(0, n - 1), day)) : slot(n, day);
  return { ...today, day, done, next: slot(n, next) };
}
// 박이 터진 순간 먼저 저장한다. 시작할 때의 계획(plan)으로 하루 한 번만. 돌려주는 값 = 받은 것(없으면 null)
export function award(kidId, plan, storage = globalThis.localStorage) {
  if (!plan || plan.done || plan.practice) return null;
  const all = readBak(storage), k = all.kids[kidId] || (all.kids[kidId] = cleanKid(null));
  if (k.day === plan.day) return null;
  let got;
  if (k.flags.length < 8) { got = { flag: FLAGS[k.flags.length] }; k.flags = FLAGS.slice(0, k.flags.length + 1); }
  else { k.stars++; got = { star: k.stars }; }
  k.day = plan.day; got.count = k.flags.length;
  try { storage.setItem(BAK_KEY, JSON.stringify(all)); memory = null; } catch (_) { memory = all; }
  return got;
}
