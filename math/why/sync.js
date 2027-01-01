/* 구글 로그인과 기록 맞추기. 로그인한 기기에서만 구글 도구를 불러온다. */
import config from "./firebase-config.js";
const V = "https://www.gstatic.com/firebasejs/12.6.0/", ON = "why_sync_v1", MEM = window.WhyMemory;
let kit = null;
export const ready = !!config;
export function wasOn() { try { return localStorage.getItem(ON) === "1"; } catch (e) { return false; } }
function flag(v) { try { if (v) localStorage.setItem(ON, "1"); else localStorage.removeItem(ON); } catch (e) {} }
export async function load() {
  if (kit) return kit;
  const [app, auth, fs] = await Promise.all([import(V + "firebase-app.js"), import(V + "firebase-auth.js"), import(V + "firebase-firestore-lite.js")]);
  const a = app.initializeApp(config), au = auth.getAuth(a); await au.authStateReady();
  kit = { auth, fs, au, db: fs.getFirestore(a) }; return kit;
}
export async function user() { const k = await load(); return k.au.currentUser; }
// 단추를 누른 바로 그때 부른다(먼저 load() 를 끝내 두어야 창이 막히지 않는다)
export async function signIn() { const p = new kit.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" }); const r = await kit.auth.signInWithPopup(kit.au, p); return r.user; }
export async function signOut() { const k = await load(); await k.auth.signOut(k.au); flag(false); }
function ref(k) { return k.fs.doc(k.db, "why", k.au.currentUser.uid); }
export async function peek() { const k = await load(), d = await k.fs.getDoc(ref(k)); return d.exists() ? d.data().kids || [] : []; }
/* 이 기기에만 있는 아이 기록 중 구글 쪽 어느 아이 것인지 물어야 하는 것 */
export function strangers(cloud) { return cloud.some((x) => !x.del) ? MEM.live().filter((x) => !cloud.some((y) => y.id === x.id) && (MEM.hasWork(x) || x.name)) : []; }
/* 이 기기의 아이 from 을 구글의 아이 to 로 합친다 */
export function join(from, to, cloud) {
  const s = MEM.snapshot(), a = s.list.find((x) => x.id === from), b = cloud.find((x) => x.id === to);
  s.list = s.list.filter((x) => x.id !== from && x.id !== to).concat(MEM.merge([Object.assign({}, a, { id: to, name: b.name, t: b.t })], [b]));
  if (s.cur === from) s.cur = to; MEM.restore(s);
}
/* 양쪽을 합쳐 두 곳에 똑같이 적는다. 바뀐 것이 있으면 true */
export async function sync() {
  const k = await load(); if (!k.au.currentUser) { flag(false); return false; }
  const r = ref(k), before = JSON.stringify(MEM.snapshot().list); let kids;
  await k.fs.runTransaction(k.db, async (t) => {
    const d = await t.get(r), cloud = d.exists() ? d.data().kids || [] : [];
    // 아무것도 안 한 이름 없는 아이는 올리지 않는다
    const here = MEM.snapshot().list.filter((x) => x.del || x.name || MEM.hasWork(x));
    kids = MEM.merge(here, cloud); if (JSON.stringify(kids) !== JSON.stringify(cloud)) t.set(r, { kids: JSON.parse(JSON.stringify(kids)), at: Date.now() });
  });
  // 기다리는 동안 이 기기에서 또 한 것이 있으면 그것까지 합친다
  const now = MEM.snapshot(); let list = MEM.merge(now.list.filter((x) => x.name || MEM.hasWork(x) || kids.some((y) => y.id === x.id)), kids);
  if (!list.some((x) => !x.del)) list = MEM.merge(now.list, kids);
  const alive = list.filter((x) => !x.del);
  MEM.restore({ cur: alive.some((x) => x.id === now.cur) ? now.cur : alive[0].id, list }); flag(true);
  return JSON.stringify(list) !== before;
}
/* 구글에 저장한 기록과 가입 정보를 지운다. 이 기기의 기록은 남는다 */
export async function erase() { const k = await load(); await k.fs.deleteDoc(ref(k)); try { await k.auth.deleteUser(k.au.currentUser); } catch (e) { await k.auth.signOut(k.au); } flag(false); }
