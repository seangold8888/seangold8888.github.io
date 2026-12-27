/* 왜 그럴까? 기억하기: 끝낸 주를 1일, 3일, 7일 뒤에 다시 만나게 하고, 아이마다 기록을 따로 둔다.
   지금 하는 아이의 기록은 늘 why_progress_v1(끝낸 횟수)과 why_memory_v1(다시 만날 날)에 있고, 다른 아이 것은 why_kids_v1 에 접어 둔다. */
(function (root) {
  "use strict";
  const P = "why_progress_v1", M = "why_memory_v1", K = "why_kids_v1", GAPS = [1, 3, 7];
  let store = null; try { store = root.localStorage; } catch (e) {}
  function read(k, d) { try { const v = JSON.parse(store.getItem(k)); return v && typeof v === "object" ? v : d; } catch (e) { return d; } }
  function write(k, v) { try { store.setItem(k, JSON.stringify(v)); } catch (e) {} }
  // 날짜는 기기의 오늘(YYYY-MM-DD)
  function day(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function add(s, n) { const a = s.split("-").map(Number); return day(new Date(a[0], a[1] - 1, a[2] + n)); }

  /* 한 주를 끝냈을 때. old = 전 기록, miss = [눈으로, 견주기]에서 다시 고른 횟수
     s = 몇 번 다시 만났나(3이면 끝), due = 다시 만날 날, last = 마지막으로 한 날, w = 마지막에 다시 고른 횟수, t = 적은 때 */
  function next(old, miss, today, now) {
    miss = miss || [0, 0]; const hard = miss[0] + miss[1] >= 4, r = { s: 0, due: add(today, GAPS[0]), last: today, w: miss, t: now };
    if (!old) return r;
    if (old.s >= GAPS.length) { r.s = old.s; r.due = ""; return r; }
    if (old.due > today) { r.s = old.s; r.due = old.due; return r; }          // 미리 또 해 본 것: 약속한 날은 그대로
    r.s = hard ? old.s : old.s + 1;                                            // 많이 헷갈렸으면 같은 간격으로 한 번 더
    r.due = r.s >= GAPS.length ? "" : add(today, GAPS[r.s]); return r;
  }
  // 이 기능이 생기기 전에 끝낸 주는 하루에 하나씩 차례로 다시 만난다
  function seed(p, m, today, now) {
    let i = 0, changed = false;
    Object.keys(p).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) { if (p[n] && !m[n]) { m[n] = { s: 0, due: add(today, ++i), last: "", w: [0, 0], t: now }; changed = true; } });
    return changed;
  }
  // 오늘 다시 만날 주(오래 기다린 것부터, 하루에 둘까지)
  function due(m, today, max) { return Object.keys(m).filter(function (n) { return m[n].due && m[n].due <= today; }).sort(function (a, b) { return m[a].due < m[b].due ? -1 : m[a].due > m[b].due ? 1 : a - b; }).slice(0, max || 2).map(Number); }

  /* 아이들 */
  function id() { return "k" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function kids() { let k = read(K, null); if (!k || !Array.isArray(k.list) || !k.list.length) { k = { cur: id(), list: [] }; k.list = [{ id: k.cur, name: "", t: 0, p: {}, m: {} }]; write(K, k); } if (!k.list.some(function (x) { return x.id === k.cur && !x.del; })) { const live = k.list.find(function (x) { return !x.del; }); if (live) k.cur = live.id; } return k; }
  // 모든 아이의 기록을 한 덩어리로(지금 아이 것은 두 열쇠에서 읽는다)
  function snapshot() { const k = kids(); return { cur: k.cur, list: k.list.map(function (x) { return x.id === k.cur ? Object.assign({}, x, { p: read(P, {}), m: read(M, {}) }) : x; }) }; }
  function restore(s) { const c = s.list.find(function (x) { return x.id === s.cur; }); write(P, c.p); write(M, c.m); write(K, s); }
  function change(fn) { const s = snapshot(); fn(s); restore(s); }
  function live(s) { return (s || snapshot()).list.filter(function (x) { return !x.del; }); }
  function pick(kid) { change(function (s) { if (live(s).some(function (x) { return x.id === kid; })) s.cur = kid; }); }
  function addKid(name) { const n = id(); change(function (s) { s.list.push({ id: n, name: name, t: Date.now(), p: {}, m: {} }); s.cur = n; }); return n; }
  function rename(kid, name) { change(function (s) { s.list.forEach(function (x) { if (x.id === kid) { x.name = name; x.t = Date.now(); } }); }); }
  function removeKid(kid) { change(function (s) { if (live(s).length < 2) return; s.list.forEach(function (x) { if (x.id === kid) { x.del = true; x.name = ""; x.p = {}; x.m = {}; x.t = Date.now(); } }); if (s.cur === kid) s.cur = live(s)[0].id; }); }

  /* 두 기기의 기록 합치기: 끝낸 횟수는 큰 쪽, 다시 만날 날은 나중에 적은 쪽, 지운 아이는 지운 채로 */
  function mergeKid(a, b) {
    if (a.del || b.del) return { id: a.id, name: "", del: true, t: Math.max(a.t || 0, b.t || 0), p: {}, m: {} };
    const p = {}, m = {}, nm = (b.t || 0) > (a.t || 0) ? b : a;
    [a.p, b.p].forEach(function (x) { for (const n in x) p[n] = Math.max(p[n] || 0, x[n]); });
    [a.m, b.m].forEach(function (x) { for (const n in x) if (!m[n] || (x[n].t || 0) > (m[n].t || 0)) m[n] = x[n]; });
    return { id: a.id, name: nm.name, t: nm.t || 0, p: p, m: m };
  }
  function merge(here, there) { const out = here.map(function (x) { const y = there.find(function (z) { return z.id === x.id; }); return y ? mergeKid(x, y) : x; }); there.forEach(function (y) { if (!here.some(function (x) { return x.id === y.id; })) out.push(y); }); return out; }
  function hasWork(x) { return Object.keys(x.p || {}).length > 0; }

  const api = {
    GAPS: GAPS, day: day, add: add, next: next, seed: seed, due: due, merge: merge, hasWork: hasWork,
    finish: function (n, miss) { const m = read(M, {}); m[n] = next(m[n], miss, day(), Date.now()); write(M, m); },
    today: function () { const m = read(M, {}); if (seed(read(P, {}), m, day(), Date.now())) write(M, m); return due(m, day()); },
    snapshot: snapshot, restore: restore, live: live, pick: pick, addKid: addKid, rename: rename, removeKid: removeKid, all: function () { return read(M, {}); }
  };
  root.WhyMemory = api; if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
